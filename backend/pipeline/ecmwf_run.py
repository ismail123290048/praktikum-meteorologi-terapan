"""
Pipeline ECMWF IFS Open Data (0.25°) untuk Cakrawala Cuaca.
1. Mengunduh GRIB2 via isolasi subprocess multi-mirror (Google -> Azure -> AWS -> ECMWF)
   supaya retry 120 detik bawaan library langsung dihentikan dan otomatis lompat mirror.
2. Merender lapisan wind_surface, temp_surface, rain_surface, pressure_surface,
   humidity_surface, cloud_surface, storm_potential (mucape), dan wind_power
   ke format .webp / .png / .json menggunakan palet & fungsi dari render.py.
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

import eccodes as ec
import numpy as np

from .render import (
    MS_KE_KNOT,
    PALET,
    PALET_ANGIN,
    PALET_AWAN,
    PALET_CAPE,
    PALET_HUJAN,
    PALET_KELEMBAPAN,
    PALET_SUHU,
    PALET_TEKANAN,
    _masker_daratan,
    ke_warna,
    kemas_vektor_png,
    simpan_gambar,
    tulis_velocity_json,
)

AKAR = Path(__file__).resolve().parents[2]
RAW_DIR = AKAR / "backend" / "data" / "raw_ecmwf"
OUT_DIR = AKAR / "frontend" / "data" / "output" / "ecmwf"
RAW_DIR.mkdir(parents=True, exist_ok=True)
OUT_DIR.mkdir(parents=True, exist_ok=True)

STEPS = [0, 6, 12, 18, 24]
PARAMS = ["10u", "10v", "2t", "2d", "tcc", "tp", "msl", "mucape"]
SOURCES = ["google", "azure", "aws", "ecmwf"]
PER_MIRROR_TIMEOUT = int(os.environ.get("ECMWF_MIRROR_TIMEOUT", "90"))
ABORT_MARKERS = (
    "Retrying in ",
    "HTTP error [503",
    "HTTP error [429",
    "HTTP error [502",
    "HTTP error [504",
)

# Domain sama persis dengan GFS: [barat, selatan, timur, utara]
BOUNDS = [62.0, -33.0, 180.0, 33.0]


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
    cmd = [sys.executable, "-u", "-m", "backend.pipeline.ecmwf_run", "--fetch", src, str(target)]

    proc = subprocess.Popen(
        cmd,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        env=env,
        cwd=str(AKAR),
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


def _crop_grid(arr: np.ndarray, lats: np.ndarray, lons: np.ndarray) -> tuple[np.ndarray, dict]:
    """Pastikan baris atas = UTARA, kolom kiri = BARAT, lalu potong ke BOUNDS."""
    # Konversi lon 0..360 ke -180..180 bila perlu
    if lons.max() > 180.0:
        lons = ((lons + 180.0) % 360.0) - 180.0
        order = np.argsort(lons)
        lons = lons[order]
        arr = arr[:, order]

    # Pastikan lat menurun (utara -> selatan)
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
        "dx": float(abs(lons_c[1] - lons_c[0])) if nx_c > 1 else 0.25,
        "dy": float(abs(lats_c[0] - lats_c[1])) if ny_c > 1 else 0.25,
    }
    return arr_c.astype(np.float32), kisi


def render_grib(grib_path: Path, used_source: str) -> dict:
    """Baca pesan GRIB2 langsung dengan eccodes lalu render ke OUT_DIR."""
    # Bersihkan keluaran lama supaya tidak menumpuk
    for old in OUT_DIR.iterdir():
        if old.is_file() and old.name != ".gitkeep":
            old.unlink(missing_ok=True)

    # Kumpulkan data per (step, shortName)
    data: dict[int, dict[str, tuple[np.ndarray, dict]]] = {}
    run_dt: dt.datetime | None = None

    with grib_path.open("rb") as f:
        while True:
            gid = ec.codes_grib_new_from_file(f)
            if gid is None:
                break
            try:
                short = ec.codes_get(gid, "shortName")
                step = int(ec.codes_get(gid, "step"))
                if run_dt is None:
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
                data.setdefault(step, {})[short] = (arr_c, kisi)
            finally:
                ec.codes_release(gid)

    if run_dt is None:
        raise RuntimeError("Tidak ada pesan GRIB2 yang terbaca dari file ECMWF.")

    tag_run = run_dt.strftime("%Y%m%d_%H")
    layers: dict[str, dict] = {
        "wind_surface": {"kind": "vector", "level": "surface", "units": "m/s", "frames": []},
        "temp_surface": {"kind": "scalar", "level": "surface", "units": "°C", "frames": []},
        "rain_surface": {"kind": "scalar", "level": "surface", "units": "mm", "frames": []},
        "pressure_surface": {"kind": "scalar", "level": "surface", "units": "hPa", "frames": []},
        "humidity_surface": {"kind": "scalar", "level": "surface", "units": "%", "frames": []},
        "cloud_surface": {"kind": "scalar", "level": "surface", "units": "%", "frames": []},
        "storm_potential": {"kind": "scalar", "level": "surface", "units": "J/kg", "frames": []},
        "wind_power": {"kind": "scalar", "level": "surface", "units": "W", "frames": []},
    }

    prev_tp: np.ndarray | None = None

    for step in sorted(data.keys()):
        d = data[step]
        valid_dt = run_dt + dt.timedelta(hours=step)
        valid_iso = valid_dt.strftime("%Y-%m-%dT%H:%M:%SZ")
        f_tag = f"f{step:03d}"

        # 1. ANGIN (10u, 10v)
        if "10u" in d and "10v" in d:
            u, kisi = d["10u"]
            v, _ = d["10v"]
            spd_knot = np.hypot(u, v) * MS_KE_KNOT
            rgba = ke_warna(spd_knot, PALET_ANGIN)

            stem = f"wind_surface_{tag_run}_{f_tag}"
            simpan_gambar(rgba, OUT_DIR / f"{stem}_preview.webp")

            u_min, u_max = float(np.nanmin(u)), float(np.nanmax(u))
            v_min, v_max = float(np.nanmin(v)), float(np.nanmax(v))
            unscale = [min(u_min, v_min), max(u_max, v_max)]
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
            try:
                from .alerts import catat_sampel_angin
                catat_sampel_angin("ecmwf", run_dt, valid_dt, u, v, kisi["bounds"])
            except Exception as _e:
                print(f"  ! gagal catat sampel angin ECMWF: {_e}")

        # 2. SUHU (2t: Kelvin -> Celsius)
        if "2t" in d:
            t_k, kisi = d["2t"]
            t_c = t_k - 273.15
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

        # 3. HUJAN (tp: meter akumulasi -> mm per jam)
        if "tp" in d:
            tp_m, kisi = d["tp"]
            tp_mm = tp_m * 1000.0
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
            try:
                from .alerts import catat_sampel_skalar
                catat_sampel_skalar("ecmwf", "rain_surface", run_dt, valid_dt, rain_rate, kisi["bounds"], scale=3.0)
            except Exception as _e:
                print(f"  ! gagal catat sampel hujan ECMWF: {_e}")

        # 4. TEKANAN (msl: Pa -> hPa)
        if "msl" in d:
            msl_pa, kisi = d["msl"]
            msl_hpa = msl_pa / 100.0
            rgba = ke_warna(msl_hpa, PALET_TEKANAN)
            stem = f"pressure_surface_{tag_run}_{f_tag}"
            simpan_gambar(rgba, OUT_DIR / f"{stem}_preview.webp")
            meta = {
                "valid_time": valid_iso,
                "forecast_step_hours": step,
                "preview_image": f"{stem}_preview.webp",
                "image_bounds": kisi["bounds"],
                "max": round(float(np.nanmax(msl_hpa)), 2),
                "min": round(float(np.nanmin(msl_hpa)), 2),
            }
            (OUT_DIR / f"{stem}.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
            layers["pressure_surface"]["frames"].append(meta)
            try:
                from .alerts import catat_sampel_skalar
                catat_sampel_skalar("ecmwf", "pressure_surface", run_dt, valid_dt, msl_hpa, kisi["bounds"])
            except Exception:
                pass

        # 5. KELEMBAPAN RELATIF (2t & 2d -> RH %, rumus Magnus)
        if "2t" in d and "2d" in d:
            t_k, kisi = d["2t"]
            td_k, _ = d["2d"]
            t_c = t_k - 273.15
            td_c = td_k - 273.15
            with np.errstate(over="ignore", invalid="ignore", divide="ignore"):
                rh = 100.0 * np.exp(
                    (17.625 * td_c) / (243.04 + td_c)
                    - (17.625 * t_c) / (243.04 + t_c)
                )
            rh = np.clip(rh, 0.0, 100.0)
            has_val = bool(np.any(np.isfinite(rh)))
            rh_max = round(float(np.nanmax(rh)), 2) if has_val else 0.0
            rh_min = round(float(np.nanmin(rh)), 2) if has_val else 0.0
            rgba = ke_warna(rh, PALET_KELEMBAPAN)
            stem = f"humidity_surface_{tag_run}_{f_tag}"
            simpan_gambar(rgba, OUT_DIR / f"{stem}_preview.webp")
            meta = {
                "valid_time": valid_iso,
                "forecast_step_hours": step,
                "units": "%",
                "preview_image": f"{stem}_preview.webp",
                "image_bounds": kisi["bounds"],
                "max": rh_max,
                "min": rh_min,
                "value_max": rh_max,
            }
            (OUT_DIR / f"{stem}.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
            layers["humidity_surface"]["frames"].append(meta)

        # 6. TUTUPAN AWAN (tcc: 0-1 -> %)
        if "tcc" in d:
            tcc, kisi = d["tcc"]
            cloud_pct = np.clip(tcc * 100.0, 0.0, 100.0)
            has_val = bool(np.any(np.isfinite(cloud_pct)))
            cl_max = round(float(np.nanmax(cloud_pct)), 2) if has_val else 0.0
            cl_min = round(float(np.nanmin(cloud_pct)), 2) if has_val else 0.0
            rgba = ke_warna(cloud_pct, PALET_AWAN)
            stem = f"cloud_surface_{tag_run}_{f_tag}"
            simpan_gambar(rgba, OUT_DIR / f"{stem}_preview.webp")
            meta = {
                "valid_time": valid_iso,
                "forecast_step_hours": step,
                "units": "%",
                "preview_image": f"{stem}_preview.webp",
                "image_bounds": kisi["bounds"],
                "max": cl_max,
                "min": cl_min,
                "value_max": cl_max,
            }
            (OUT_DIR / f"{stem}.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
            layers["cloud_surface"]["frames"].append(meta)

        # 7. CAPE / POTENSI BADAI (mucape: J/kg)
        if "mucape" in d:
            cape, kisi = d["mucape"]
            cape_val = np.maximum(cape, 0.0)
            has_val = bool(np.any(np.isfinite(cape_val)))
            cp_max = round(float(np.nanmax(cape_val)), 2) if has_val else 0.0
            rgba = ke_warna(cape_val, PALET_CAPE)
            stem = f"storm_potential_{tag_run}_{f_tag}"
            simpan_gambar(rgba, OUT_DIR / f"{stem}_preview.webp")
            meta = {
                "valid_time": valid_iso,
                "forecast_step_hours": step,
                "units": "J/kg",
                "preview_image": f"{stem}_preview.webp",
                "image_bounds": kisi["bounds"],
                "max": cp_max,
                "value_max": cp_max,
            }
            (OUT_DIR / f"{stem}.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
            layers["storm_potential"]["frames"].append(meta)
            try:
                from .alerts import catat_sampel_skalar
                catat_sampel_skalar("ecmwf", "storm_potential", run_dt, valid_dt, cape_val, kisi["bounds"])
            except Exception as _e:
                print(f"  ! gagal catat sampel CAPE ECMWF: {_e}")

        # 8. POTENSI ANGIN (turunan 10u/10v, Turbin DIMON DM-1500, daratan saja)
        if "10u" in d and "10v" in d:
            u, kisi = d["10u"]
            v, _ = d["10v"]
            v10 = np.sqrt(u ** 2 + v ** 2)
            p_t = 0.768075 * (v10 ** 3)
            p_out = np.where(v10 < 2.5, 0.0, np.minimum(p_t, 1500.0)).astype("float32")
            p_out = np.where(np.isfinite(v10), p_out, np.nan)
            mask_darat = _masker_daratan(kisi)
            p_out = np.where(mask_darat, p_out, np.nan)
            has_val = bool(np.any(np.isfinite(p_out)))
            wp_max = round(float(np.nanmax(p_out)), 2) if has_val else 0.0
            rgba = ke_warna(p_out, PALET["wind_power"])
            stem = f"wind_power_{tag_run}_{f_tag}"
            simpan_gambar(rgba, OUT_DIR / f"{stem}_preview.webp")
            meta = {
                "valid_time": valid_iso,
                "forecast_step_hours": step,
                "units": "W",
                "preview_image": f"{stem}_preview.webp",
                "image_bounds": kisi["bounds"],
                "max": wp_max,
                "value_max": wp_max,
            }
            (OUT_DIR / f"{stem}.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
            layers["wind_power"]["frames"].append(meta)

    # Hapus layer yang kebetulan kosong
    layers = {k: v for k, v in layers.items() if v["frames"]}
    now_iso = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    catalog = {
        "generated_at": now_iso,
        "model": "ECMWF",
        "model_label": "ECMWF IFS Open Data - 25 km",
        "source_mirror": used_source,
        "run_time": run_dt.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "region": {"bounds": BOUNDS},
        "layers": layers,
    }
    return catalog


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

    try:
        catalog = render_grib(target, used_source)
        (OUT_DIR / "catalog.json").write_text(json.dumps(catalog, indent=2), encoding="utf-8")
        total_frames = sum(len(v["frames"]) for v in catalog["layers"].values())
        print(
            f"[ECMWF] Render selesai via {used_source}: "
            f"{len(catalog['layers'])} lapisan, {total_frames} bingkai -> catalog.json ditulis.",
            flush=True,
        )
    finally:
        target.unlink(missing_ok=True)


if __name__ == "__main__":
    if len(sys.argv) == 4 and sys.argv[1] == "--fetch":
        fetch_one(sys.argv[2], sys.argv[3])
    else:
        main()
