"""Penyusun ringkasan beranda (frontend/data/output/beranda_ringkasan.json).

Menghasilkan:
- Sorotan ekstrem 24 jam dari 514 kabupaten/kota (hujan 24 jam dari frame
  rain_surface, puncak hujan 3 jam, angin terkencang + arah, suhu maks/min, CAPE maks).
- Prakiraan cuaca 38 ibu kota provinsi Indonesia (GFS dan ECMWF IFS).
"""

from __future__ import annotations

import datetime as dt
import json
import math
from pathlib import Path
from typing import Any

import numpy as np

# 38 ibu kota provinsi Indonesia (2026) — nama di id_places.json dipakai bila tersedia;
# koordinat fallback dipakai bila di id_places.json hanya ada titik kabupaten/beda kota.
IBUKOTA_38: list[dict[str, Any]] = [
    # Sumatra (10)
    {"kota": "Banda Aceh", "prov": "Aceh", "wilayah": "Sumatra", "place": "Kota Banda Aceh", "lat": 5.5556, "lon": 95.3264},
    {"kota": "Medan", "prov": "Sumatera Utara", "wilayah": "Sumatra", "place": "Kota Medan", "lat": 3.5933, "lon": 98.6694},
    {"kota": "Padang", "prov": "Sumatera Barat", "wilayah": "Sumatra", "place": "Kota Padang", "lat": -0.9000, "lon": 100.4500},
    {"kota": "Pekanbaru", "prov": "Riau", "wilayah": "Sumatra", "place": "Kota Pekanbaru", "lat": 0.5500, "lon": 101.4833},
    {"kota": "Tanjung Pinang", "prov": "Kepulauan Riau", "wilayah": "Sumatra", "place": "Kota Tanjung Pinang", "lat": 0.9168, "lon": 104.4433},
    {"kota": "Jambi", "prov": "Jambi", "wilayah": "Sumatra", "place": "Kota Jambi", "lat": -1.6169, "lon": 103.6003},
    {"kota": "Palembang", "prov": "Sumatera Selatan", "wilayah": "Sumatra", "place": "Kota Palembang", "lat": -2.9667, "lon": 104.7500},
    {"kota": "Pangkal Pinang", "prov": "Kep. Bangka Belitung", "wilayah": "Sumatra", "place": "Kota Pangkal Pinang", "lat": -2.1167, "lon": 106.1167},
    {"kota": "Bengkulu", "prov": "Bengkulu", "wilayah": "Sumatra", "place": "Kota Bengkulu", "lat": -3.8333, "lon": 102.3167},
    {"kota": "Bandar Lampung", "prov": "Lampung", "wilayah": "Sumatra", "place": "Kota Bandar Lampung", "lat": -5.4167, "lon": 105.2667},
    # Jawa (6)
    {"kota": "Serang", "prov": "Banten", "wilayah": "Jawa", "place": "Kota Serang", "lat": -6.1256, "lon": 106.1500},
    {"kota": "Jakarta Pusat", "prov": "DKI Jakarta", "wilayah": "Jawa", "place": "Kota Administrasi Jakarta Pusat", "lat": -6.1833, "lon": 106.8333},
    {"kota": "Bandung", "prov": "Jawa Barat", "wilayah": "Jawa", "place": "Kota Bandung", "lat": -6.9167, "lon": 107.6333},
    {"kota": "Semarang", "prov": "Jawa Tengah", "wilayah": "Jawa", "place": "Kota Semarang", "lat": -7.0250, "lon": 110.3850},
    {"kota": "Yogyakarta", "prov": "DI Yogyakarta", "wilayah": "Jawa", "place": "Kota Yogyakarta", "lat": -7.8000, "lon": 110.3750},
    {"kota": "Surabaya", "prov": "Jawa Timur", "wilayah": "Jawa", "place": "Kota Surabaya", "lat": -7.2750, "lon": 112.7167},
    # Bali & Nusa Tenggara (3)
    {"kota": "Denpasar", "prov": "Bali", "wilayah": "Bali & Nusra", "place": "Kota Denpasar", "lat": -8.6667, "lon": 115.2167},
    {"kota": "Mataram", "prov": "Nusa Tenggara Barat", "wilayah": "Bali & Nusra", "place": "Kota Mataram", "lat": -8.5833, "lon": 116.1167},
    {"kota": "Kupang", "prov": "Nusa Tenggara Timur", "wilayah": "Bali & Nusra", "place": "Kota Kupang", "lat": -10.1969, "lon": 123.5981},
    # Kalimantan (5)
    {"kota": "Pontianak", "prov": "Kalimantan Barat", "wilayah": "Kalimantan", "place": "Kota Pontianak", "lat": 0.0083, "lon": 109.3315},
    {"kota": "Palangka Raya", "prov": "Kalimantan Tengah", "wilayah": "Kalimantan", "place": "Kota Palangka Raya", "lat": -1.7698, "lon": 113.7313},
    {"kota": "Banjarbaru", "prov": "Kalimantan Selatan", "wilayah": "Kalimantan", "place": None, "lat": -3.4408, "lon": 114.8310},
    {"kota": "Samarinda", "prov": "Kalimantan Timur", "wilayah": "Kalimantan", "place": "Kota Samarinda", "lat": -0.5000, "lon": 117.1400},
    {"kota": "Tanjung Selor", "prov": "Kalimantan Utara", "wilayah": "Kalimantan", "place": None, "lat": 2.8375, "lon": 117.3653},
    # Sulawesi (6)
    {"kota": "Manado", "prov": "Sulawesi Utara", "wilayah": "Sulawesi", "place": "Kota Manado", "lat": 1.5139, "lon": 124.8819},
    {"kota": "Gorontalo", "prov": "Gorontalo", "wilayah": "Sulawesi", "place": "Kota Gorontalo", "lat": 0.5345, "lon": 123.0431},
    {"kota": "Palu", "prov": "Sulawesi Tengah", "wilayah": "Sulawesi", "place": "Kota Palu", "lat": -0.8697, "lon": 119.9000},
    {"kota": "Mamuju", "prov": "Sulawesi Barat", "wilayah": "Sulawesi", "place": None, "lat": -2.6770, "lon": 118.8878},
    {"kota": "Makassar", "prov": "Sulawesi Selatan", "wilayah": "Sulawesi", "place": "Kota Makassar", "lat": -5.1333, "lon": 119.4667},
    {"kota": "Kendari", "prov": "Sulawesi Tenggara", "wilayah": "Sulawesi", "place": "Kota Kendari", "lat": -4.0167, "lon": 122.5333},
    # Maluku & Papua (8)
    {"kota": "Ambon", "prov": "Maluku", "wilayah": "Maluku & Papua", "place": "Kota Ambon", "lat": -3.7000, "lon": 128.1833},
    {"kota": "Sofifi", "prov": "Maluku Utara", "wilayah": "Maluku & Papua", "place": None, "lat": 0.7366, "lon": 127.5579},
    {"kota": "Jayapura", "prov": "Papua", "wilayah": "Maluku & Papua", "place": "Kota Jayapura", "lat": -2.6465, "lon": 140.7778},
    {"kota": "Manokwari", "prov": "Papua Barat", "wilayah": "Maluku & Papua", "place": None, "lat": -0.8615, "lon": 134.0620},
    {"kota": "Sorong", "prov": "Papua Barat Daya", "wilayah": "Maluku & Papua", "place": "Kota Sorong", "lat": -0.8651, "lon": 131.2515},
    {"kota": "Nabire", "prov": "Papua Tengah", "wilayah": "Maluku & Papua", "place": None, "lat": -3.3638, "lon": 135.4962},
    {"kota": "Wamena", "prov": "Papua Pegunungan", "wilayah": "Maluku & Papua", "place": None, "lat": -4.0956, "lon": 138.9403},
    {"kota": "Merauke", "prov": "Papua Selatan", "wilayah": "Maluku & Papua", "place": None, "lat": -8.4932, "lon": 140.4018},
]

_BULAN_ID = ["", "Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]
_HARI_ID = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"]


def _parse_iso(s: str | None) -> dt.datetime | None:
    if not s:
        return None
    try:
        return dt.datetime.fromisoformat(str(s).replace("Z", "+00:00"))
    except Exception:
        return None


def _fmt_wib(iso_utc: str | None) -> str:
    d = _parse_iso(iso_utc)
    if d is None:
        return ""
    w = d.astimezone(dt.timezone(dt.timedelta(hours=7)))
    return f"{_HARI_ID[w.weekday()]}, {w.day} {_BULAN_ID[w.month]} · {w.hour:02d}:{w.minute:02d} WIB"


def _fmt_jam_wib(iso_utc: str | None) -> str:
    d = _parse_iso(iso_utc)
    if d is None:
        return ""
    w = d.astimezone(dt.timezone(dt.timedelta(hours=7)))
    return f"{w.hour:02d}:{w.minute:02d} WIB"


def _cap_sample_path(samples_dir: Path, model: str) -> Path:
    samples_dir.mkdir(parents=True, exist_ok=True)
    return samples_dir / f"capital_samples_{model}.json"


def _resolve_capitals(places: list[dict]) -> list[dict]:
    by_name = {str(p.get("n", "")): p for p in places}
    resolved = []
    for c in IBUKOTA_38:
        p = by_name.get(c["place"]) if c["place"] else None
        resolved.append({
            "kota": c["kota"],
            "prov": c["prov"],
            "wilayah": c["wilayah"],
            "place": c["place"],
            "lat": float(p["lat"]) if p else float(c["lat"]),
            "lon": float(p["lon"]) if p else float(c["lon"]),
        })
    return resolved


def _sampel_kisi(arr: np.ndarray, bounds: list[float], points: list[dict]) -> list[float | None]:
    if arr.ndim != 2 or len(bounds) < 4:
        return [None] * len(points)
    ny, nx = arr.shape
    lo_min, la_min, lo_max, la_max = [float(b) for b in bounds[:4]]
    if nx < 2 or ny < 2:
        return [None] * len(points)
    dx = (lo_max - lo_min) / (nx - 1)
    dy = (la_max - la_min) / (ny - 1)
    out: list[float | None] = []
    for pt in points:
        lat = float(pt["lat"])
        lon = float(pt["lon"])
        if lon < lo_min and lo_min >= 0.0:
            lon += 360.0
        if lon < lo_min or lon > lo_max or lat < la_min or lat > la_max:
            out.append(None)
            continue
        col = int(round((lon - lo_min) / dx))
        row = int(round((la_max - lat) / dy))
        if row < 0 or row >= ny or col < 0 or col >= nx:
            out.append(None)
            continue
        v = float(arr[row, col])
        out.append(round(v, 2) if math.isfinite(v) else None)
    return out


def catat_sampel_ibukota(
    samples_dir: Path,
    model: str,
    kunci: str,
    run_dt: dt.datetime,
    valid_dt: dt.datetime,
    nilai: np.ndarray,
    bounds: list[float],
    scale: float = 1.0,
) -> None:
    """Simpan sampel skalar untuk titik tepat 38 ibu kota provinsi."""
    run_iso = run_dt.strftime("%Y-%m-%dT%H:%M:%SZ")
    valid_iso = valid_dt.strftime("%Y-%m-%dT%H:%M:%SZ")
    path = _cap_sample_path(samples_dir, model)
    store: dict[str, Any] = {"model": model, "run_time": run_iso, "layers": {}}
    if path.exists():
        try:
            old = json.loads(path.read_text(encoding="utf-8"))
            if old.get("run_time") == run_iso:
                store = old
        except Exception:
            pass
    arr = np.asarray(nilai, dtype=float) * float(scale)
    vals = _sampel_kisi(arr, bounds, IBUKOTA_38)
    store.setdefault("layers", {}).setdefault(kunci, {})[valid_iso] = vals
    path.write_text(json.dumps(store), encoding="utf-8")


def _muat_vektor_angin(
    output_root: Path, model: str, points: list[dict]
) -> tuple[dict[str, list[float | None]], dict[str, list[float | None]]]:
    """Baca kecepatan (m/s) & arah dari (derajat meteorologi) dari *_velocity.json."""
    out_dir = output_root / model
    cat_path = out_dir / "catalog.json"
    if not cat_path.exists():
        return {}, {}
    try:
        cat = json.loads(cat_path.read_text(encoding="utf-8"))
    except Exception:
        return {}, {}
    frames = cat.get("layers", {}).get("wind_surface", {}).get("frames", [])
    spd_map: dict[str, list[float | None]] = {}
    dir_map: dict[str, list[float | None]] = {}
    lats = np.array([p["lat"] for p in points], dtype=float)
    lons = np.array([p["lon"] for p in points], dtype=float)

    for fr in frames:
        vname = fr.get("velocity_json")
        vtime = fr.get("valid_time")
        if not vname or not vtime:
            continue
        vf = out_dir / vname
        if not vf.exists():
            continue
        try:
            recs = json.loads(vf.read_text(encoding="utf-8"))
            if not isinstance(recs, list) or len(recs) < 2:
                continue
            hdr = recs[0]["header"]
            nx, ny = int(hdr["nx"]), int(hdr["ny"])
            lo1, la1 = float(hdr["lo1"]), float(hdr["la1"])
            la2 = float(hdr.get("la2", la1))
            dx, dy = abs(float(hdr["dx"])), abs(float(hdr["dy"]))
            u_arr = np.asarray(recs[0]["data"], dtype=float).reshape(ny, nx)
            v_arr = np.asarray(recs[1]["data"], dtype=float).reshape(ny, nx)
            spd_arr = np.hypot(u_arr, v_arr)
            dir_arr = (270.0 - np.degrees(np.arctan2(v_arr, u_arr))) % 360.0

            lo_end = lo1 + dx * (nx - 1)
            lons_adj = np.where((lons < lo1) & (lo1 >= 0.0), lons + 360.0, lons)
            if la1 >= la2:
                rows = np.rint((la1 - lats) / dy).astype(int)
                lat_ok = (lats <= la1) & (lats >= la2)
            else:
                rows = np.rint((lats - la1) / dy).astype(int)
                lat_ok = (lats >= la1) & (lats <= la2)
            cols = np.rint((lons_adj - lo1) / dx).astype(int)
            lon_ok = (lons_adj >= lo1) & (lons_adj <= lo_end)

            s_vals: list[float | None] = []
            d_vals: list[float | None] = []
            for ok, r, c in zip(lat_ok & lon_ok, rows, cols):
                if not ok or r < 0 or r >= ny or c < 0 or c >= nx:
                    s_vals.append(None)
                    d_vals.append(None)
                else:
                    sv = float(spd_arr[r, c])
                    dv = float(dir_arr[r, c])
                    s_vals.append(round(sv, 2) if math.isfinite(sv) else None)
                    d_vals.append(round(dv, 0) % 360 if math.isfinite(dv) else None)
            spd_map[vtime] = s_vals
            dir_map[vtime] = d_vals
        except Exception:
            continue
    return spd_map, dir_map


def _safe_num(arr: list | None, idx: int, max_abs: float | None = None) -> float | None:
    if not arr or idx >= len(arr):
        return None
    v = arr[idx]
    if v is None:
        return None
    try:
        fv = float(v)
    except Exception:
        return None
    if not math.isfinite(fv):
        return None
    if max_abs is not None and abs(fv) > max_abs:
        return None
    return fv


def _map_url(model: str, layer: str, vtime: str | None, lat: float, lon: float) -> str:
    q = f"?model={model}&lat={lat:.4f}&lon={lon:.4f}" if model == "ecmwf" else f"?lat={lat:.4f}&lon={lon:.4f}"
    frag = f"#l={layer}&t={vtime}" if vtime else f"#l={layer}"
    return f"peta.html{q}{frag}"


def _filter_24h(times: list[str], run_iso: str | None, exclude_zero: bool = False) -> list[str]:
    if not times:
        return []
    t_sorted = sorted(set(times))
    t0 = _parse_iso(run_iso) or _parse_iso(t_sorted[0])
    if t0 is None:
        return t_sorted[:8]
    out: list[str] = []
    for ts in t_sorted:
        dt_t = _parse_iso(ts)
        if dt_t is None:
            continue
        dh = (dt_t - t0).total_seconds() / 3600.0
        if exclude_zero and dh <= 0.1:
            continue
        if -0.1 <= dh <= 24.5:
            out.append(ts)
    return out


def _rain_factor(times_24h: list[str]) -> float:
    """rain_surface selalu mm/3 jam. Bila interval frame 6 jam (ECMWF), skalakan x2."""
    if len(times_24h) < 2:
        return 1.0
    dts = [_parse_iso(t) for t in times_24h]
    gaps = [
        (dts[i + 1] - dts[i]).total_seconds() / 3600.0
        for i in range(len(dts) - 1)
        if dts[i] is not None and dts[i + 1] is not None
    ]
    if not gaps:
        return 1.0
    med = float(np.median(gaps))
    if med >= 5.0:
        return min(2.5, med / 3.0)
    return 1.0


def _evaluasi_model(
    model: str, places: list[dict], output_root: Path, samples_dir: Path
) -> dict[str, Any]:
    s_path = samples_dir / f"alert_samples_{model}.json"
    if not s_path.exists():
        return {"available": False, "model": model}
    try:
        store = json.loads(s_path.read_text(encoding="utf-8"))
    except Exception:
        return {"available": False, "model": model}

    run_time = store.get("run_time")
    layers = store.get("layers") or {}
    label = "ECMWF IFS" if model == "ecmwf" else "GFS"

    spd_map, dir_map = _muat_vektor_angin(output_root, model, places)
    if not spd_map and layers.get("wind_surface"):
        spd_map = layers["wind_surface"]

    rain_map = layers.get("rain_surface") or {}
    temp_map = layers.get("temp_surface") or {}
    hum_map = layers.get("humidity_surface") or {}
    cloud_map = layers.get("cloud_surface") or {}
    pres_map = layers.get("pressure_surface") or {}
    cape_map = layers.get("storm_potential") or {}

    rain_24_times = _filter_24h(list(rain_map.keys()), run_time, exclude_zero=True)
    rain_scale = _rain_factor(rain_24_times)
    rain_method = "scaled_6h" if rain_scale > 1.2 else "sum_3h"
    wind_24_times = _filter_24h(list(spd_map.keys()), run_time)
    temp_24_times = _filter_24h(list(temp_map.keys()), run_time)
    cape_24_times = _filter_24h(list(cape_map.keys()), run_time)

    # 1. Hitung ekstrem 24 jam dari 514 kabupaten/kota
    rain_24_list: list[dict] = []
    rain_3h_best: dict | None = None
    rain_3h_list: list[dict] = []
    wind_best: dict | None = None
    wind_list: list[dict] = []
    temp_max_best: dict | None = None
    temp_min_best: dict | None = None
    cape_best: dict | None = None

    for i, p in enumerate(places):
        nama = str(p.get("n", ""))
        lat = float(p["lat"])
        lon = float(p["lon"])

        # Hujan 24 jam & puncak 3 jam
        if rain_24_times:
            total = 0.0
            n_ok = 0
            best_r = -1.0
            best_rt = None
            for ts in rain_24_times:
                rv = _safe_num(rain_map.get(ts), i, max_abs=600.0)
                if rv is None or rv < 0:
                    continue
                total += rv * rain_scale
                n_ok += 1
                if rv > best_r:
                    best_r = rv
                    best_rt = ts
            if n_ok > 0 and total > 0:
                rain_24_list.append({
                    "region": nama, "lat": round(lat, 4), "lon": round(lon, 4),
                    "value": round(total, 1), "unit": "mm/24 jam",
                    "frames_used": n_ok, "method": rain_method,
                    "model": model, "model_label": label,
                    "window_wib": f"{_fmt_jam_wib(rain_24_times[0])}–{_fmt_jam_wib(rain_24_times[-1])}",
                    "map_url": _map_url(model, "rain_surface", best_rt or rain_24_times[-1], lat, lon),
                })
            if best_r > 0 and best_rt:
                rec_r3 = {
                    "region": nama, "lat": round(lat, 4), "lon": round(lon, 4),
                    "value": round(best_r, 1), "unit": "mm/3 jam",
                    "valid_time": best_rt, "time_wib": _fmt_wib(best_rt), "jam_wib": _fmt_jam_wib(best_rt),
                    "model": model, "model_label": label,
                    "map_url": _map_url(model, "rain_surface", best_rt, lat, lon),
                }
                rain_3h_list.append(rec_r3)
                if rain_3h_best is None or rec_r3["value"] > rain_3h_best["value"]:
                    rain_3h_best = rec_r3

        # Angin terkencang 24 jam
        if wind_24_times:
            bw = -1.0
            bwt = None
            bwd = None
            for ts in wind_24_times:
                wv = _safe_num(spd_map.get(ts), i, max_abs=100.0)
                if wv is None or wv < 0:
                    continue
                if wv > bw:
                    bw = wv
                    bwt = ts
                    bwd = _safe_num(dir_map.get(ts), i)
            if bw > 0 and bwt:
                rec_w = {
                    "region": nama, "lat": round(lat, 4), "lon": round(lon, 4),
                    "value": round(bw, 1), "unit": "m/s",
                    "knots": round(bw * 1.94384, 1),
                    "kmh": round(bw * 3.6, 1),
                    "dir_deg": int(round(bwd)) % 360 if bwd is not None else None,
                    "valid_time": bwt, "time_wib": _fmt_wib(bwt), "jam_wib": _fmt_jam_wib(bwt),
                    "model": model, "model_label": label,
                    "map_url": _map_url(model, "wind_surface", bwt, lat, lon),
                }
                wind_list.append(rec_w)
                if wind_best is None or rec_w["value"] > wind_best["value"]:
                    wind_best = rec_w

        # Suhu tertinggi & terendah
        for ts in temp_24_times:
            tv = _safe_num(temp_map.get(ts), i, max_abs=60.0)
            if tv is None or tv < -5.0 or tv > 50.0:
                continue
            if temp_max_best is None or tv > temp_max_best["value"]:
                temp_max_best = {
                    "region": nama, "lat": round(lat, 4), "lon": round(lon, 4),
                    "value": round(tv, 1), "unit": "°C",
                    "valid_time": ts, "time_wib": _fmt_wib(ts), "jam_wib": _fmt_jam_wib(ts),
                    "model": model, "model_label": label,
                    "map_url": _map_url(model, "temp_surface", ts, lat, lon),
                }
            if temp_min_best is None or tv < temp_min_best["value"]:
                temp_min_best = {
                    "region": nama, "lat": round(lat, 4), "lon": round(lon, 4),
                    "value": round(tv, 1), "unit": "°C",
                    "valid_time": ts, "time_wib": _fmt_wib(ts), "jam_wib": _fmt_jam_wib(ts),
                    "model": model, "model_label": label,
                    "map_url": _map_url(model, "temp_surface", ts, lat, lon),
                }

        # CAPE tertinggi
        for ts in cape_24_times:
            cv = _safe_num(cape_map.get(ts), i, max_abs=10000.0)
            if cv is None or cv < 0:
                continue
            if cape_best is None or cv > cape_best["value"]:
                cape_best = {
                    "region": nama, "lat": round(lat, 4), "lon": round(lon, 4),
                    "value": round(cv, 0), "unit": "J/kg",
                    "valid_time": ts, "time_wib": _fmt_wib(ts), "jam_wib": _fmt_jam_wib(ts),
                    "model": model, "model_label": label,
                    "map_url": _map_url(model, "storm_potential", ts, lat, lon),
                }

    rain_24_list.sort(key=lambda x: -x["value"])
    rain_3h_list.sort(key=lambda x: -x["value"])
    wind_list.sort(key=lambda x: -x["value"])

    # 2. Ekstrak prakiraan 38 ibu kota provinsi
    cap_resolved = _resolve_capitals(places)
    cap_spd_map, cap_dir_map = _muat_vektor_angin(output_root, model, cap_resolved)
    cap_store_path = samples_dir / f"capital_samples_{model}.json"
    cap_layers: dict[str, Any] = {}
    if cap_store_path.exists():
        try:
            cs = json.loads(cap_store_path.read_text(encoding="utf-8"))
            if cs.get("run_time") == run_time:
                cap_layers = cs.get("layers") or {}
        except Exception:
            cap_layers = {}

    place_idx_by_name = {str(p.get("n", "")): idx for idx, p in enumerate(places)}

    def pick_layer_map(lkey: str) -> tuple[dict, bool]:
        if cap_layers.get(lkey):
            return cap_layers[lkey], True
        return layers.get(lkey) or {}, False

    c_rain_m, c_rain_exact = pick_layer_map("rain_surface")
    c_temp_m, c_temp_exact = pick_layer_map("temp_surface")
    c_hum_m, c_hum_exact = pick_layer_map("humidity_surface")
    c_cld_m, c_cld_exact = pick_layer_map("cloud_surface")
    c_prs_m, c_prs_exact = pick_layer_map("pressure_surface")
    c_cpe_m, c_cpe_exact = pick_layer_map("storm_potential")

    def first_valid_time(mp: dict) -> str | None:
        if not mp:
            return None
        ts_list = _filter_24h(list(mp.keys()), run_time)
        return ts_list[0] if ts_list else sorted(mp.keys())[0]

    # Pilih timestamp awal (saat ini / frame pertama) untuk suhu/RH/awan/tekanan/angin
    t_now_temp = first_valid_time(c_temp_m)
    t_now_hum = first_valid_time(c_hum_m)
    t_now_cld = first_valid_time(c_cld_m)
    t_now_prs = first_valid_time(c_prs_m)
    t_now_wind = first_valid_time(cap_spd_map)
    t_now_rain3 = first_valid_time({k: v for k, v in c_rain_m.items() if k != run_time}) or first_valid_time(c_rain_m)
    c_rain_24_ts = _filter_24h(list(c_rain_m.keys()), run_time, exclude_zero=True)
    c_rain_scale = _rain_factor(c_rain_24_ts)
    c_wind_24_ts = _filter_24h(list(cap_spd_map.keys()), run_time)
    c_temp_24_ts = _filter_24h(list(c_temp_m.keys()), run_time)
    all_cap_ts = _filter_24h(
        list(set(c_temp_m.keys()) | set(cap_spd_map.keys()) | set(c_rain_m.keys()) | set(c_hum_m.keys()) | set(c_cld_m.keys())),
        run_time,
    )

    capitals_out: list[dict[str, Any]] = []
    for ci, cap in enumerate(cap_resolved):
        p_idx = place_idx_by_name.get(cap["place"]) if cap["place"] else None
        if p_idx is None:
            # Cari titik terdekat dari id_places.json bila suatu layer belum ada di capital_samples
            dists = [
                ((float(p["lat"]) - cap["lat"]) ** 2 + (float(p["lon"]) - cap["lon"]) ** 2, idx)
                for idx, p in enumerate(places)
            ]
            p_idx = min(dists)[1] if dists else 0

        def get_val(mp: dict, ts: str | None, exact: bool, max_abs: float | None = None) -> float | None:
            if not ts or not mp:
                return None
            return _safe_num(mp.get(ts), ci if exact else p_idx, max_abs=max_abs)

        rain_24 = None
        rain_3_peak = None
        if c_rain_24_ts:
            vals_r = [get_val(c_rain_m, ts, c_rain_exact, max_abs=600.0) for ts in c_rain_24_ts]
            valid_r = [v for v in vals_r if v is not None and v >= 0]
            if valid_r:
                rain_24 = round(sum(valid_r) * c_rain_scale, 1)
                rain_3_peak = round(max(valid_r), 1)

        rain_now = get_val(c_rain_m, t_now_rain3, c_rain_exact, max_abs=600.0)
        temp_now = get_val(c_temp_m, t_now_temp, c_temp_exact, max_abs=60.0)
        t_vals = [get_val(c_temp_m, ts, c_temp_exact, max_abs=60.0) for ts in c_temp_24_ts]
        t_ok = [v for v in t_vals if v is not None and -5.0 <= v <= 50.0]

        hum_now = get_val(c_hum_m, t_now_hum, c_hum_exact, max_abs=105.0)
        cld_now = get_val(c_cld_m, t_now_cld, c_cld_exact, max_abs=105.0)
        prs_now = get_val(c_prs_m, t_now_prs, c_prs_exact, max_abs=1100.0)
        cape_now = get_val(c_cpe_m, first_valid_time(c_cpe_m), c_cpe_exact, max_abs=10000.0)

        w_now = _safe_num(cap_spd_map.get(t_now_wind), ci, max_abs=100.0) if t_now_wind else None
        wd_now = _safe_num(cap_dir_map.get(t_now_wind), ci) if t_now_wind else None
        w_vals = [_safe_num(cap_spd_map.get(ts), ci, max_abs=100.0) for ts in c_wind_24_ts]
        w_ok = [v for v in w_vals if v is not None and v >= 0]

        capitals_out.append({
            "kota": cap["kota"],
            "prov": cap["prov"],
            "wilayah": cap["wilayah"],
            "lat": round(cap["lat"], 4),
            "lon": round(cap["lon"], 4),
            "temp_c": round(temp_now, 1) if temp_now is not None else None,
            "temp_min": round(min(t_ok), 1) if t_ok else None,
            "temp_max": round(max(t_ok), 1) if t_ok else None,
            "rain_3h": round(rain_now, 1) if rain_now is not None else None,
            "rain_3h_peak": rain_3_peak,
            "rain_24h": rain_24,
            "wind_ms": round(w_now, 1) if w_now is not None else None,
            "wind_kt": round(w_now * 1.94384, 1) if w_now is not None else None,
            "wind_dir": int(round(wd_now)) % 360 if wd_now is not None else None,
            "wind_max_ms": round(max(w_ok), 1) if w_ok else None,
            "rh": round(hum_now) if hum_now is not None else None,
            "cloud": round(cld_now) if cld_now is not None else None,
            "pressure": round(prs_now, 1) if prs_now is not None else None,
            "cape": round(cape_now) if cape_now is not None else None,
            "valid_time": t_now_temp or t_now_wind or t_now_rain3 or run_time,
            "map_url": _map_url(model, "rain_surface" if (rain_now or 0) >= 0.5 else "temp_surface",
                                t_now_rain3 or t_now_temp, cap["lat"], cap["lon"]),
            "steps": {
                ts: {
                    "t": round(get_val(c_temp_m, ts, c_temp_exact, max_abs=60.0), 1)
                    if get_val(c_temp_m, ts, c_temp_exact, max_abs=60.0) is not None else None,
                    "r": round(get_val(c_rain_m, ts, c_rain_exact, max_abs=600.0), 1)
                    if get_val(c_rain_m, ts, c_rain_exact, max_abs=600.0) is not None else None,
                    "w": round(_safe_num(cap_spd_map.get(ts), ci, max_abs=100.0), 1)
                    if _safe_num(cap_spd_map.get(ts), ci, max_abs=100.0) is not None else None,
                    "wd": int(round(_safe_num(cap_dir_map.get(ts), ci))) % 360
                    if _safe_num(cap_dir_map.get(ts), ci) is not None else None,
                    "rh": round(get_val(c_hum_m, ts, c_hum_exact, max_abs=105.0))
                    if get_val(c_hum_m, ts, c_hum_exact, max_abs=105.0) is not None else None,
                    "cl": round(get_val(c_cld_m, ts, c_cld_exact, max_abs=105.0))
                    if get_val(c_cld_m, ts, c_cld_exact, max_abs=105.0) is not None else None,
                    "p": round(get_val(c_prs_m, ts, c_prs_exact, max_abs=1100.0), 1)
                    if get_val(c_prs_m, ts, c_prs_exact, max_abs=1100.0) is not None else None,
                    "cp": round(get_val(c_cpe_m, ts, c_cpe_exact, max_abs=10000.0))
                    if get_val(c_cpe_m, ts, c_cpe_exact, max_abs=10000.0) is not None else None,
                }
                for ts in all_cap_ts
            },
        })

    return {
        "available": True,
        "model": model,
        "label": label,
        "run_time": run_time,
        "run_wib": _fmt_wib(run_time),
        "rain_method": rain_method,
        "rain_frames_24h": len(rain_24_times),
        "has_temp": bool(temp_map or c_temp_m),
        "has_hum": bool(hum_map or c_hum_m),
        "has_cloud": bool(cloud_map or c_cld_m),
        "has_pressure": bool(pres_map or c_prs_m),
        "extremes": {
            "rain_24h_max": rain_24_list[0] if rain_24_list else None,
            "rain_24h_top3": rain_24_list[:3],
            "rain_3h_max": rain_3h_best,
            "rain_3h_top3": rain_3h_list[:3],
            "wind_max": wind_best,
            "wind_top3": wind_list[:3],
            "temp_max": temp_max_best,
            "temp_min": temp_min_best,
            "cape_max": cape_best,
        },
        "capitals_times": all_cap_ts,
        "capitals": capitals_out,
    }


def bangun_ringkasan_beranda(
    places: list[dict], output_root: Path, samples_dir: Path
) -> dict[str, Any]:
    """Tulis frontend/data/output/beranda_ringkasan.json untuk GFS dan ECMWF IFS."""
    gfs = _evaluasi_model("gfs", places, output_root, samples_dir)
    ec = _evaluasi_model("ecmwf", places, output_root, samples_dir)
    now_iso = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    payload = {
        "generated_at": now_iso,
        "total_regions": len(places),
        "total_capitals": len(IBUKOTA_38),
        "default_model": "gfs" if gfs.get("available") else ("ecmwf" if ec.get("available") else "gfs"),
        "models": {"gfs": gfs, "ecmwf": ec},
    }
    out_file = output_root / "beranda_ringkasan.json"
    output_root.mkdir(parents=True, exist_ok=True)
    out_file.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    return payload
