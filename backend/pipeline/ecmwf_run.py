"""
Pipeline ECMWF IFS Open Data (0.25°) untuk Cakrawala Cuaca.
Menggunakan fallback multi-mirror (Google -> Azure -> AWS -> ECMWF)
tanpa menunggu retry 120 detik bawaan library.
"""
from __future__ import annotations

import datetime as dt
import json
from pathlib import Path

from ecmwf.opendata import Client

AKAR = Path(__file__).resolve().parents[2]
RAW_DIR = AKAR / "backend" / "data" / "raw_ecmwf"
OUT_DIR = AKAR / "frontend" / "data" / "output" / "ecmwf"
RAW_DIR.mkdir(parents=True, exist_ok=True)
OUT_DIR.mkdir(parents=True, exist_ok=True)

STEPS = [0, 6, 12, 18, 24]
SOURCES = ["google", "azure", "aws", "ecmwf"]


def main() -> None:
    target = RAW_DIR / "ecmwf_ifs_latest.grib2"
    used_source = None
    last_err = None

    for src in SOURCES:
        print(f"[ECMWF] Mencoba mirror: {src} ...", flush=True)
        try:
            client = Client(source=src, maximum_tries=1, sleep_max=2)
            client.retrieve(
                step=STEPS,
                type="fc",
                param=["10u", "10v", "2t", "tp", "msl"],
                target=str(target),
            )
            used_source = src
            break
        except Exception as e:
            print(f"  ! Mirror {src} gagal: {e}", flush=True)
            last_err = e
            target.unlink(missing_ok=True)

    if not used_source or not target.exists():
        raise RuntimeError(f"Semua mirror ECMWF gagal. Error terakhir: {last_err}")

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
    print(f"[ECMWF] Sukses via {used_source} ({target.stat().st_size / 1e6:.2f} MB) & catalog.json ditulis.", flush=True)
    target.unlink(missing_ok=True)


if __name__ == "__main__":
    main()
