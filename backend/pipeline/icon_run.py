"""
Pipeline DWD ICON Global (0.125°) untuk Cakrawala Cuaca.
Mengunduh GRIB2 (.bz2) dari opendata.dwd.de, memotong domain ke [62, -33, 180, 33],
lalu merender wind_surface, temp_surface, rain_surface, dan pressure_surface
ke frontend/data/output/icon/ menggunakan palet & fungsi dari render.py.
"""
from __future__ import annotations

import bz2
import datetime as dt
import json
import re
import urllib.request
from pathlib import Path

import eccodes as ec
import numpy as np

from .render import (
    MS_KE_KNOT,
    PALET_ANGIN,
    PALET_HUJAN,
    PALET_SUHU,
    PALET_TEKANAN,
    ke_warna,
    kemas_vektor_png,
    simpan_gambar,
    tulis_velocity_json,
)

AKAR = Path(__file__).resolve().parents[2]
RAW_DIR = AKAR / "backend" / "data" / "raw_icon"
OUT_DIR = AKAR / "frontend" / "data" / "output" / "icon"
RAW_DIR.mkdir(parents=True, exist_ok=True)
OUT_DIR.mkdir(parents=True, exist_ok=True)

BASE_URL = "https://opendata.dwd.de/weather/nwp/icon/grib"
STEPS = [0, 6, 12, 18, 24]
BOUNDS = [62.0, -33.0, 180.0, 33.0]

VAR_CANDIDATES = {
    "u": ["u_10m", "10u"],
    "v": ["v_10m", "10v"],
    "t": ["t_2m", "2t"],
    "tp": ["tot_prec", "tp"],
    "p": ["pmsl", "msl"],
}


def _fetch_text(url: str, timeout: int = 20) -> str | None:
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "CakrawalaCuaca/1.0"})
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            if resp.status != 200:
                return None
            return resp.read().decode("utf-8", errors="replace")
    except Exception:
        return None


def _download_bz2(url: str, dest_grib: Path, timeout: int = 45) -> bool:
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "CakrawalaCuaca/1.0"})
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            if resp.status != 200:
                return False
            raw = resp.read()
        data = bz2.decompress(raw) if url.endswith(".bz2") else raw
        if len(data) < 256:
            return False
        dest_grib.write_bytes(data)
        return True
    except Exception:
        return False


def _latest_run_hour() -> str | None:
    for hh in ("18", "12", "06", "00"):
        listing = _fetch_text(f"{BASE_URL}/{hh}/")
        if listing and ("t_2m" in listing or "u_10m" in listing or "tot_prec" in listing):
            return hh
    return None


def _find_var_file(hh: str, var_name: str, step: int) -> str | None:
    listing = _fetch_text(f"{BASE_URL}/{hh}/{var_name}/")
    if not listing:
        return None
    hrefs = re.findall(r'href="([^"]+\.grib2(?:\.bz2)?)"', listing)
    pat = re.compile(rf"_{step:03d}_", re.IGNORECASE)
    for name in hrefs:
        if pat.search(name):
            return name
    return None


def _crop_grid(arr: np.ndarray, lats: np.ndarray, lons: np.ndarray) -> tuple[np.ndarray, dict]:
    if lons.max() > 180.0:
        lons = ((lons + 180.0) % 360.0) - 180.0
        order = np.argsort(lons)
        lons = lons[order]
        arr = arr[:, order]

    if lats[0] < lats[-1]:
        lats = lats[::-1]
        arr = arr[::-1, :]

    west, south, east, north = BOUNDS
    lat_mask = (lats >= south) & (lats <= north)
    lon_mask = (lons >= west) & (lons <= east)

    lats_c = lats[lat_mask]
    lons_c = lons[lon_mask]
    arr_c = arr[np.ix_(lat_mask, lon_mask)]

    nx_c = int(len(lons_c))
    ny_c = int(len(lats_c))
    kisi = {
        "bounds": [float(lons_c[0]), float(lats_c[-1]), float(lons_c[-1]), float(lats_c[0])],
        "west": float(lons_c[0]),
        "south": float(lats_c[-1]),
        "east": float(lons_c[-1]),
        "north": float(lats_c[0]),
        "nx": nx_c,
        "ny": ny_c,
        "width": nx_c,
        "height": ny_c,
        "dx": float(abs(lons_c[1] - lons_c[0])) if nx_c > 1 else 0.125,
        "dy": float(abs(lats_c[0] - lats_c[1])) if ny_c > 1 else 0.125,
    }
    return arr_c.astype(np.float32), kisi


def _read_grib_field(grib_path: Path) -> tuple[np.ndarray, dict, dt.datetime | None]:
    run_dt = None
    with grib_path.open("rb") as f:
        gid = ec.codes_grib_new_from_file(f)
        if gid is None:
            raise RuntimeError(f"Tidak ada pesan GRIB2 di {grib_path}")
        try:
            d_str = str(ec.codes_get(gid, "dataDate"))
            t_int = int(ec.codes_get(gid, "dataTime"))
            hh, mm = divmod(t_int, 100)
            run_dt = dt.datetime.strptime(d_str, "%Y%m%d").replace(
                hour=hh, minute=mm, tzinfo=dt.timezone.utc
            )
            ni = int(ec.codes_get(gid, "Ni"))
            nj = int(ec.codes_get(gid, "Nj"))
            vals = ec.codes_get_values(gid).reshape((nj, ni))
            lats = ec.codes_get_array(gid, "distinctLatitudes")
            lons = ec.codes_get_array(gid, "distinctLongitudes")
            arr_c, kisi = _crop_grid(vals, lats, lons)
            return arr_c, kisi, run_dt
        finally:
            ec.codes_release(gid)


def main() -> None:
    hh = _latest_run_hour()
    if not hh:
        raise RuntimeError("Tidak bisa menemukan run aktif DWD ICON di opendata.dwd.de.")

    resolved: dict[str, str] = {}
    for key, candidates in VAR_CANDIDATES.items():
        for cand in candidates:
            if _fetch_text(f"{BASE_URL}/{hh}/{cand}/"):
                resolved[key] = cand
                break

    if "u" not in resolved or "v" not in resolved:
        raise RuntimeError(f"Variabel angin ICON tidak ditemukan (resolved={resolved}).")

    for old in OUT_DIR.iterdir():
        if old.is_file() and old.name != ".gitkeep":
            old.unlink(missing_ok=True)

    run_dt: dt.datetime | None = None
    layers: dict[str, dict] = {
        "wind_surface": {"kind": "vector", "level": "surface", "units": "m/s", "frames": []},
        "temp_surface": {"kind": "scalar", "level": "surface", "units": "°C", "frames": []},
        "rain_surface": {"kind": "scalar", "level": "surface", "units": "mm", "frames": []},
        "pressure_surface": {"kind": "scalar", "level": "surface", "units": "hPa", "frames": []},
    }
    prev_tp: np.ndarray | None = None

    for step in STEPS:
        fields: dict[str, tuple[np.ndarray, dict]] = {}
        for key, var_folder in resolved.items():
            fname = _find_var_file(hh, var_folder, step)
            if not fname:
                continue
            grib_local = RAW_DIR / f"icon_{hh}_{key}_f{step:03d}.grib2"
            ok = _download_bz2(f"{BASE_URL}/{hh}/{var_folder}/{fname}", grib_local)
            if not ok:
                continue
            try:
                arr, kisi, rdt = _read_grib_field(grib_local)
                if run_dt is None and rdt is not None:
                    run_dt = rdt
                fields[key] = (arr, kisi)
            finally:
                grib_local.unlink(missing_ok=True)

        if run_dt is None:
            continue

        tag_run = run_dt.strftime("%Y%m%d_%H")
        valid_iso = (run_dt + dt.timedelta(hours=step)).strftime("%Y-%m-%dT%H:%M:%SZ")
        f_tag = f"f{step:03d}"

        if "u" in fields and "v" in fields:
            u, kisi = fields["u"]
            v, _ = fields["v"]
            spd_knot = np.hypot(u, v) * MS_KE_KNOT
            rgba = ke_warna(spd_knot, PALET_ANGIN)
            stem = f"wind_surface_{tag_run}_{f_tag}"
            simpan_gambar(rgba, OUT_DIR / f"{stem}_preview.webp")
            unscale = [float(min(np.nanmin(u), np.nanmin(v))), float(max(np.nanmax(u), np.nanmax(v)))]
            kemas_vektor_png(u, v, unscale, OUT_DIR / f"{stem}.png")
            tulis_velocity_json(u, v, kisi, run_dt, step, OUT_DIR / f"{stem}_velocity.json")
            meta = {
                "valid_time": valid_iso,
                "forecast_step_hours": step,
                "preview_image": f"{stem}_preview.webp",
                "data_image": f"{stem}.png",
                "velocity_json": f"{stem}_velocity.json",
                "image_bounds": kisi["bounds"],
                "unscale": unscale,
                "speed_knots_max": round(float(np.nanmax(spd_knot)), 1),
            }
            (OUT_DIR / f"{stem}.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
            layers["wind_surface"]["frames"].append(meta)

        if "t" in fields:
            t_c, kisi = fields["t"]
            if np.nanmean(t_c) > 150.0:
                t_c = t_c - 273.15
            rgba = ke_warna(t_c, PALET_SUHU)
            stem = f"temp_surface_{tag_run}_{f_tag}"
            simpan_gambar(rgba, OUT_DIR / f"{stem}_preview.webp")
            meta = {
                "valid_time": valid_iso,
                "forecast_step_hours": step,
                "preview_image": f"{stem}_preview.webp",
                "image_bounds": kisi["bounds"],
                "max": round(float(np.nanmax(t_c)), 2),
                "min": round(float(np.nanmin(t_c)), 2),
            }
            (OUT_DIR / f"{stem}.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
            layers["temp_surface"]["frames"].append(meta)

        if "tp" in fields:
            tp_mm, kisi = fields["tp"]
            if prev_tp is None:
                rain_rate = np.maximum(tp_mm, 0.0)
            else:
                rain_rate = np.maximum((tp_mm - prev_tp) / 6.0, 0.0)
            prev_tp = tp_mm
            rgba = ke_warna(rain_rate, PALET_HUJAN)
            stem = f"rain_surface_{tag_run}_{f_tag}"
            simpan_gambar(rgba, OUT_DIR / f"{stem}_preview.webp")
            meta = {
                "valid_time": valid_iso,
                "forecast_step_hours": step,
                "preview_image": f"{stem}_preview.webp",
                "image_bounds": kisi["bounds"],
                "max": round(float(np.nanmax(rain_rate)), 2),
            }
            (OUT_DIR / f"{stem}.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
            layers["rain_surface"]["frames"].append(meta)

        if "p" in fields:
            p_val, kisi = fields["p"]
            p_hpa = p_val / 100.0 if np.nanmean(p_val) > 2000.0 else p_val
            rgba = ke_warna(p_hpa, PALET_TEKANAN)
            stem = f"pressure_surface_{tag_run}_{f_tag}"
            simpan_gambar(rgba, OUT_DIR / f"{stem}_preview.webp")
            meta = {
                "valid_time": valid_iso,
                "forecast_step_hours": step,
                "preview_image": f"{stem}_preview.webp",
                "image_bounds": kisi["bounds"],
                "max": round(float(np.nanmax(p_hpa)), 2),
                "min": round(float(np.nanmin(p_hpa)), 2),
            }
            (OUT_DIR / f"{stem}.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
            layers["pressure_surface"]["frames"].append(meta)

    layers = {k: v for k, v in layers.items() if v["frames"]}
    if not layers or run_dt is None:
        raise RuntimeError("Tidak ada bingkai ICON yang berhasil dirender.")

    catalog = {
        "generated_at": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "model": "ICON",
        "model_label": "DWD ICON Global - 13 km",
        "run_time": run_dt.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "region": {"bounds": BOUNDS},
        "layers": layers,
    }
    (OUT_DIR / "catalog.json").write_text(json.dumps(catalog, indent=2), encoding="utf-8")
    total_frames = sum(len(v["frames"]) for v in layers.values())
    print(f"[ICON] Render selesai: {len(layers)} lapisan, {total_frames} bingkai -> catalog.json ditulis.")


if __name__ == "__main__":
    main()
