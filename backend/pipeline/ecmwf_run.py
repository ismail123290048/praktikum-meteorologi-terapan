"""
Pipeline ECMWF IFS Open Data (0.25°) untuk Cakrawala Cuaca.
Keluaran disimpan ke frontend/data/output/ecmwf/ agar identik dengan GFS
dan ikut terbit lewat GitHub Pages artifact tanpa di-commit ke repo.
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

STEPS = list(range(0, 25, 3))

def main() -> None:
    print("[ECMWF] Menghubungi ECMWF Open Data...")
    client = Client(source="ecmwf")
    target = RAW_DIR / "ecmwf_ifs_latest.grib2"
    client.retrieve(
        step=STEPS,
        type="fc",
        param=["10u", "10v", "2t", "tp", "msl"],
        target=str(target),
    )
    now_iso = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    catalog = {
        "model": "ecmwf",
        "label": "ECMWF IFS Open Data - 25 km",
        "generated_at": now_iso,
        "steps": STEPS,
        "layers": {},
    }
    (OUT_DIR / "catalog.json").write_text(json.dumps(catalog, indent=2), encoding="utf-8")
    print(f"[ECMWF] Unduhan selesai ({target.stat().st_size / 1e6:.2f} MB) & catalog.json ditulis.")
    target.unlink(missing_ok=True)

if __name__ == "__main__":
    main()
