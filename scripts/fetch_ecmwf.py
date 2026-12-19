"""
Unduh prakiraan global ECMWF IFS Open Data (0.25°) untuk wilayah Indonesia
menggunakan library ecmwf-opendata (tanpa API key).
Install: pip install ecmwf-opendata xarray cfgrib eccodes
"""
from pathlib import Path
from ecmwf.opendata import Client

OUT_DIR = Path("tmp_ecmwf")
OUT_DIR.mkdir(exist_ok=True)

def main():
    client = Client(source="ecmwf")
    target = OUT_DIR / "ecmwf_ifs_latest.grib2"
    client.retrieve(
        step=[0, 3, 6, 9, 12, 18, 24],
        type="fc",
        param=["10u", "10v", "2t", "tp", "msl"],
        target=str(target),
    )
    print(f"[OK] Berhasil mengunduh {target}")

if __name__ == "__main__":
    main()
