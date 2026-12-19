"""
Pipeline ECMWF IFS Open Data (0.25°) untuk Cakrawala Cuaca.
Menjalankan setiap mirror (Google -> Azure -> AWS -> ECMWF) di subprocess terpisah
supaya retry 120 detik bawaan library langsung dihentikan dan otomatis lompat mirror.
"""
from __future__ import annotations

import datetime as dt
import json
import os
import subprocess
import sys
import threading
import time
from pathlib import Path

AKAR = Path(__file__).resolve().parents[2]
RAW_DIR = AKAR / "backend" / "data" / "raw_ecmwf"
OUT_DIR = AKAR / "frontend" / "data" / "output" / "ecmwf"
RAW_DIR.mkdir(parents=True, exist_ok=True)
OUT_DIR.mkdir(parents=True, exist_ok=True)

STEPS = [0, 6, 12, 18, 24]
PARAMS = ["10u", "10v", "2t", "tp", "msl"]
SOURCES = ["google", "azure", "aws", "ecmwf"]
PER_MIRROR_TIMEOUT = int(os.environ.get("ECMWF_MIRROR_TIMEOUT", "45"))
ABORT_MARKERS = (
    "Retrying in ",
    "HTTP error [503",
    "HTTP error [429",
    "HTTP error [502",
    "HTTP error [504",
)


def fetch_one(src: str, target_str: str) -> None:
    from ecmwf.opendata import Client

    client = Client(source=src)
    client.retrieve(
        step=STEPS,
        type="fc",
        param=PARAMS,
        target=target_str,
    )


def _last_lines(text: str, n: int = 5) -> str:
    cleaned = [line.strip() for line in text.replace("\r", "\n").splitlines() if line.strip()]
    return "\n    ".join(cleaned[-n:]) if cleaned else "(tidak ada output)"


def run_mirror(src: str, target: Path, timeout_s: int) -> tuple[bool, str]:
    target.unlink(missing_ok=True)
    env = os.environ.copy()
    env["PYTHONUNBUFFERED"] = "1"
    cmd = [sys.executable, "-u", str(Path(__file__).resolve()), "--fetch", src, str(target)]

    proc = subprocess.Popen(
        cmd,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        env=env,
    )

    tail = ""
    reason = ""
    abort_event = threading.Event()
    done_event = threading.Event()

    def _reader() -> None:
        nonlocal tail, reason
        assert proc.stdout is not None
        fd = proc.stdout.fileno()
        try:
            while True:
                chunk = os.read(fd, 1024)
                if not chunk:
                    break
                text = chunk.decode("utf-8", errors="replace")
                tail = (tail + text)[-4000:]
                if any(marker in tail for marker in ABORT_MARKERS):
                    reason = "mirror sibuk/error HTTP (langsung lompat tanpa tunggu retry)"
                    abort_event.set()
                    break
        except OSError:
            pass
        finally:
            done_event.set()

    reader = threading.Thread(target=_reader, daemon=True)
    reader.start()

    deadline = time.monotonic() + timeout_s
    while not done_event.is_set():
        if abort_event.is_set():
            break
        if time.monotonic() >= deadline:
            reason = f"timeout > {timeout_s} detik"
            break
        done_event.wait(0.2)

    if proc.poll() is None:
        proc.kill()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            pass
    reader.join(timeout=2)
    if proc.stdout is not None:
        try:
            proc.stdout.close()
        except OSError:
            pass

    if reason:
        target.unlink(missing_ok=True)
        return False, f"{reason}\n    {_last_lines(tail)}"

    if proc.returncode != 0:
        target.unlink(missing_ok=True)
        return False, f"exit code {proc.returncode}\n    {_last_lines(tail)}"

    if not target.exists() or target.stat().st_size < 1024:
        target.unlink(missing_ok=True)
        return False, "file hasil unduhan kosong atau terlalu kecil"

    with target.open("rb") as f:
        header = f.read(4)
    if header != b"GRIB":
        target.unlink(missing_ok=True)
        return False, f"isi file bukan GRIB2 (header={header!r})"

    return True, f"{target.stat().st_size / 1e6:.2f} MB"


def main() -> None:
    target = RAW_DIR / "ecmwf_ifs_latest.grib2"
    used_source = None
    last_err = None

    for src in SOURCES:
        print(f"[ECMWF] Mencoba mirror: {src} (maks {PER_MIRROR_TIMEOUT}s) ...", flush=True)
        t0 = time.monotonic()
        ok, info = run_mirror(src, target, PER_MIRROR_TIMEOUT)
        elapsed = time.monotonic() - t0
        if ok:
            used_source = src
            print(f"  [OK] Mirror {src} selesai dalam {elapsed:.1f}s ({info})", flush=True)
            break
        print(f"  ! Mirror {src} gagal dalam {elapsed:.1f}s: {info}", flush=True)
        last_err = f"{src}: {info}"

    if not used_source or not target.exists():
        raise RuntimeError(f"Semua mirror ECMWF gagal. Detail terakhir: {last_err}")

    now_iso = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    catalog = {
        "model": "ecmwf",
        "label": "ECMWF IFS Open Data - 25 km",
        "source_mirror": used_source,
        "generated_at": now_iso,
        "steps": STEPS,
        "layers": {},
    }
    (OUT_DIR / "catalog.json").write_text(json.dumps(catalog, indent=2), encoding="utf-8")
    print(f"[ECMWF] Sukses via {used_source} & catalog.json ditulis.", flush=True)
    target.unlink(missing_ok=True)


if __name__ == "__main__":
    if len(sys.argv) == 4 and sys.argv[1] == "--fetch":
        fetch_one(sys.argv[2], sys.argv[3])
    else:
        main()
