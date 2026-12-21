"""
Pemindai potensi bencana hidrometeorologi nasional untuk Cakrawala Cuaca.
1. Mencatat nilai numerik grid GFS & ECMWF IFS pada 514 kabupaten/kota
   (frontend/data/id_places.json) langsung saat pipeline berjalan.
2. Menyusun frontend/data/output/alerts.json dengan klasifikasi AWAS/SIAGA/WASPADA
   mengikuti kriteria BMKG di frontend/app.js dan keterkaitan risiko bencana
   (banjir, banjir bandang, tanah longsor, angin kencang, badai petir).
"""
from __future__ import annotations

import datetime as dt
import json
from pathlib import Path

import numpy as np

AKAR = Path(__file__).resolve().parents[2]
PLACES_FILE = AKAR / "frontend" / "data" / "id_places.json"
SAMPLES_DIR = AKAR / "backend" / "data"
OUTPUT_ROOT = AKAR / "frontend" / "data" / "output"
ALERTS_OUT = OUTPUT_ROOT / "alerts.json"

WIB = dt.timezone(dt.timedelta(hours=7))
HARI_ID = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"]
BULAN_ID = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]

SEV_RANK = {"AWAS": 3, "SIAGA": 2, "WASPADA": 1}
_PLACES_CACHE: list[dict] | None = None


def muat_wilayah() -> list[dict]:
    """Muat daftar 514 kabupaten/kota Indonesia dari id_places.json."""
    global _PLACES_CACHE
    if _PLACES_CACHE is None:
        raw = json.loads(PLACES_FILE.read_text(encoding="utf-8"))
        _PLACES_CACHE = [
            {"n": str(p["n"]).strip(), "lat": float(p["lat"]), "lon": float(p["lon"])}
            for p in raw
            if p.get("n") and "lat" in p and "lon" in p
        ]
    return _PLACES_CACHE


def _fmt_wib(iso_utc: str) -> str:
    d = dt.datetime.fromisoformat(iso_utc.replace("Z", "+00:00")).astimezone(WIB)
    return f"{HARI_ID[d.weekday()]}, {d.day} {BULAN_ID[d.month - 1]} • {d:%H:%M} WIB"


def _fmt_jam_wib(iso_utc: str) -> str:
    d = dt.datetime.fromisoformat(iso_utc.replace("Z", "+00:00")).astimezone(WIB)
    return f"{d:%H:%M} WIB"


def _sampel_array(arr: np.ndarray, bounds: list[float], places: list[dict]) -> list[float | None]:
    """Ambil nilai grid terdekat untuk setiap koordinat kabupaten/kota (orientasi utara->selatan)."""
    a = np.asarray(arr, dtype=float)
    if a.ndim != 2:
        return [None] * len(places)
    ny, nx = a.shape
    west, south, east, north = [float(x) for x in bounds]
    if ny < 2 or nx < 2 or east <= west or north <= south:
        return [None] * len(places)

    lats = np.array([p["lat"] for p in places], dtype=float)
    lons = np.array([p["lon"] for p in places], dtype=float)
    lons_adj = np.where((lons < west) & (west >= 0.0), lons + 360.0, lons)

    valid_mask = (lats >= south) & (lats <= north) & (lons_adj >= west) & (lons_adj <= east)
    cols = np.clip(np.rint((lons_adj - west) / (east - west) * (nx - 1)).astype(int), 0, nx - 1)
    rows = np.clip(np.rint((north - lats) / (north - south) * (ny - 1)).astype(int), 0, ny - 1)

    out: list[float | None] = []
    for ok, r, c in zip(valid_mask, rows, cols):
        if not ok:
            out.append(None)
            continue
        v = a[r, c]
        out.append(round(float(v), 2) if np.isfinite(v) else None)
    return out


def _sample_path(model: str) -> Path:
    SAMPLES_DIR.mkdir(parents=True, exist_ok=True)
    return SAMPLES_DIR / f"alert_samples_{model}.json"


def _load_sample_store(model: str, run_iso: str) -> dict:
    path = _sample_path(model)
    if path.exists():
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
            if data.get("run_time") == run_iso:
                return data
        except Exception:
            pass
    return {"model": model, "run_time": run_iso, "layers": {}}


def _save_sample_store(model: str, data: dict) -> None:
    _sample_path(model).write_text(json.dumps(data), encoding="utf-8")


def catat_sampel_skalar(
    model: str,
    kunci: str,
    run_dt: dt.datetime,
    valid_dt: dt.datetime,
    nilai: np.ndarray,
    bounds: list[float],
    scale: float = 1.0,
) -> None:
    """Simpan sampel skalar (rain_surface, rain_accum_surface, storm_potential) untuk 514 daerah."""
    places = muat_wilayah()
    run_iso = run_dt.strftime("%Y-%m-%dT%H:%M:%SZ")
    valid_iso = valid_dt.strftime("%Y-%m-%dT%H:%M:%SZ")
    arr = np.asarray(nilai, dtype=float) * float(scale)
    vals = _sampel_array(arr, bounds, places)

    store = _load_sample_store(model, run_iso)
    store.setdefault("layers", {}).setdefault(kunci, {})[valid_iso] = vals
    _save_sample_store(model, store)
    try:
        from .ringkasan import catat_sampel_ibukota
        catat_sampel_ibukota(SAMPLES_DIR, model, kunci, run_dt, valid_dt, nilai, bounds, scale=scale)
    except Exception:
        pass


def catat_sampel_angin(
    model: str,
    run_dt: dt.datetime,
    valid_dt: dt.datetime,
    u: np.ndarray,
    v: np.ndarray,
    bounds: list[float],
) -> None:
    """Simpan sampel kecepatan angin 10 m (m/s) untuk 514 daerah."""
    spd = np.hypot(np.asarray(u, dtype=float), np.asarray(v, dtype=float))
    catat_sampel_skalar(model, "wind_surface", run_dt, valid_dt, spd, bounds, scale=1.0)


def _muat_angin_dari_velocity(model: str, places: list[dict]) -> dict[str, list[float | None]]:
    """Fallback pembacaan kecepatan angin (m/s) langsung dari file *_velocity.json."""
    out_dir = OUTPUT_ROOT / model
    cat_path = out_dir / "catalog.json"
    if not cat_path.exists():
        return {}
    cat = json.loads(cat_path.read_text(encoding="utf-8"))
    frames = cat.get("layers", {}).get("wind_surface", {}).get("frames", [])
    result: dict[str, list[float | None]] = {}

    lats = np.array([p["lat"] for p in places], dtype=float)
    lons = np.array([p["lon"] for p in places], dtype=float)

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
            spd = np.hypot(u_arr, v_arr)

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

            vals: list[float | None] = []
            for ok, r, c in zip(lat_ok & lon_ok, rows, cols):
                if not ok or r < 0 or r >= ny or c < 0 or c >= nx:
                    vals.append(None)
                else:
                    val = spd[r, c]
                    vals.append(round(float(val), 2) if np.isfinite(val) else None)
            result[vtime] = vals
        except Exception:
            continue
    return result


def _evaluasi_model(model: str, places: list[dict]) -> tuple[dict, list[dict]]:
    cat_path = OUTPUT_ROOT / model / "catalog.json"
    if not cat_path.exists():
        return {"available": False, "run_time": None, "count": 0}, []

    cat = json.loads(cat_path.read_text(encoding="utf-8"))
    run_time = cat.get("run_time")
    model_label = cat.get("model_label") or ("GFS (NOAA)" if model == "gfs" else "ECMWF IFS (25 km)")

    samples_layers: dict[str, dict[str, list[float | None]]] = {}
    spath = _sample_path(model)
    if spath.exists():
        try:
            st = json.loads(spath.read_text(encoding="utf-8"))
            if not run_time or st.get("run_time") == run_time:
                samples_layers = st.get("layers", {})
        except Exception:
            samples_layers = {}

    if "wind_surface" not in samples_layers:
        vel_samples = _muat_angin_dari_velocity(model, places)
        if vel_samples:
            samples_layers["wind_surface"] = vel_samples

    rain_map = samples_layers.get("rain_surface", {})
    racc_map = samples_layers.get("rain_accum_surface", {})
    wind_map = samples_layers.get("wind_surface", {})
    cape_map = samples_layers.get("storm_potential", {})

    all_times = sorted(set(rain_map) | set(racc_map) | set(wind_map) | set(cape_map))
    if not all_times:
        return {"available": False, "run_time": run_time, "count": 0, "label": model_label}, []

    # Simpan ringkasan terbaik per daerah untuk model ini (level tertinggi, lalu waktu terdekat)
    best_per_place: dict[str, dict] = {}
    hits_times: dict[str, set[str]] = {}

    for vtime in all_times:
        r_vals = rain_map.get(vtime)
        ra_vals = racc_map.get(vtime)
        w_vals = wind_map.get(vtime)
        c_vals = cape_map.get(vtime)

        for i, p in enumerate(places):
            nama = p["n"]
            r = r_vals[i] if r_vals and i < len(r_vals) else None
            ra = ra_vals[i] if ra_vals and i < len(ra_vals) else None
            w = w_vals[i] if w_vals and i < len(w_vals) else None
            c = c_vals[i] if c_vals and i < len(c_vals) else None

            candidates: list[dict] = []

            # 1. Hujan per 3 jam (ambang selaras dengan frontend/app.js)
            if r is not None and r >= 10.0:
                if r >= 30.0:
                    lv, phen = "AWAS", "hujan_ekstrem"
                    haz = ["banjir", "longsor"]
                elif r >= 20.0:
                    lv, phen = "SIAGA", "hujan_sangat_lebat"
                    haz = ["banjir", "longsor"]
                else:
                    lv, phen = "WASPADA", "hujan_lebat"
                    haz = ["banjir"]
                if c is not None and c >= 1500.0:
                    haz.append("petir")
                candidates.append({
                    "level": lv,
                    "phenomenon": phen,
                    "layer": "rain_surface",
                    "value": round(float(r), 1),
                    "unit": "mm/3 jam",
                    "rate_1h": round(float(r) / 3.0, 1) if model == "ecmwf" else None,
                    "hazards": haz,
                })

            # 2. Akumulasi hujan harian (GFS 24 jam)
            # Dinonaktifkan sementara di pemindai alert sampai konversi satuan APCP/PRATE di run.py beres
            if False and ra is not None and ra >= 50.0:
                if ra >= 150.0:
                    lv, phen = "AWAS", "hujan_harian_ekstrem"
                    haz = ["banjir", "longsor"]
                elif ra >= 100.0:
                    lv, phen = "SIAGA", "hujan_harian_sangat_lebat"
                    haz = ["banjir", "longsor"]
                else:
                    lv, phen = "WASPADA", "hujan_harian_lebat"
                    haz = ["banjir"]
                candidates.append({
                    "level": lv,
                    "phenomenon": phen,
                    "layer": "rain_accum_surface",
                    "value": round(float(ra), 1),
                    "unit": "mm/hari",
                    "rate_1h": None,
                    "hazards": haz,
                })

            # 3. Angin kencang (ambang dasar >= 10.8 m/s selaras app.js)
            if w is not None and w >= 10.8:
                if w >= 17.2:
                    lv, phen = "AWAS", "angin_sangat_kencang"
                elif w >= 13.9:
                    lv, phen = "SIAGA", "angin_kencang"
                else:
                    lv, phen = "WASPADA", "angin_kencang"
                candidates.append({
                    "level": lv,
                    "phenomenon": phen,
                    "layer": "wind_surface",
                    "value": round(float(w), 1),
                    "unit": "m/s",
                    "knots": round(float(w) * 1.943844, 1),
                    "hazards": ["angin"],
                })

            # 4. Badai petir konvektif (hanya bila didukung hujan >=5 mm/3j atau angin >=8 m/s)
            if (
                not candidates
                and c is not None
                and c >= 2500.0
                and ((r is not None and r >= 5.0) or (w is not None and w >= 8.0))
            ):
                candidates.append({
                    "level": "WASPADA",
                    "phenomenon": "badai_petir",
                    "layer": "storm_potential",
                    "value": round(float(c), 0),
                    "unit": "J/kg",
                    "hazards": ["petir", "banjir"],
                })

            if not candidates:
                continue

            # Gabungkan hazard tambahan bila daerah kena hujan & angin sekaligus
            candidates.sort(key=lambda x: (-SEV_RANK[x["level"]], x["layer"] != "rain_surface"))
            top = candidates[0]
            all_haz: list[str] = []
            for cand in candidates:
                for hz in cand["hazards"]:
                    if hz not in all_haz:
                        all_haz.append(hz)

            # Tentukan tautan langsung ke peta.html
            query = "" if model == "gfs" else f"?model={model}"
            map_url = f"peta.html{query}#l={top['layer']}&t={vtime}"

            rec = {
                "region": nama,
                "lat": round(p["lat"], 4),
                "lon": round(p["lon"], 4),
                "model": model,
                "model_label": model_label,
                "level": top["level"],
                "severity": SEV_RANK[top["level"]],
                "phenomenon": top["phenomenon"],
                "layer": top["layer"],
                "value": top["value"],
                "unit": top["unit"],
                "rate_1h": top.get("rate_1h"),
                "knots": top.get("knots"),
                "wind_ms": round(float(w), 1) if w is not None else None,
                "rain_3h": round(float(r), 1) if r is not None else None,
                "cape": round(float(c), 0) if c is not None else None,
                "hazards": all_haz,
                "valid_time": vtime,
                "time_wib": _fmt_wib(vtime),
                "jam_wib": _fmt_jam_wib(vtime),
                "map_url": map_url,
            }

            hits_times.setdefault(nama, set()).add(vtime)
            prev = best_per_place.get(nama)
            if prev is None or (rec["severity"], - (rec["layer"] != "rain_surface")) > (
                prev["severity"], - (prev["layer"] != "rain_surface")
            ) or (
                rec["severity"] == prev["severity"]
                and rec["layer"] == prev["layer"]
                and rec["value"] > prev["value"]
            ):
                best_per_place[nama] = rec

    alerts: list[dict] = []
    for nama, rec in best_per_place.items():
        rec["frames_flagged"] = len(hits_times.get(nama, ()))
        alerts.append(rec)

    alerts.sort(key=lambda a: (-a["severity"], a["valid_time"], -a["value"], a["region"]))
    meta = {
        "available": True,
        "run_time": run_time,
        "label": model_label,
        "frames_scanned": len(all_times),
        "count": len(alerts),
        "awas": sum(1 for a in alerts if a["level"] == "AWAS"),
        "siaga": sum(1 for a in alerts if a["level"] == "SIAGA"),
        "waspada": sum(1 for a in alerts if a["level"] == "WASPADA"),
    }
    return meta, alerts


def bangun_alerts() -> dict:
    """Gabungkan hasil GFS dan ECMWF IFS ke frontend/data/output/alerts.json."""
    places = muat_wilayah()
    gfs_meta, gfs_alerts = _evaluasi_model("gfs", places)
    ec_meta, ec_alerts = _evaluasi_model("ecmwf", places)

    gabungan = sorted(
        gfs_alerts + ec_alerts,
        key=lambda a: (-a["severity"], a["valid_time"], -a["value"], a["region"], a["model"]),
    )

    # Hitung statistik unik per kabupaten/kota (ambil status tertinggi per daerah)
    highest_by_region: dict[str, int] = {}
    haz_counts = {"banjir": 0, "longsor": 0, "angin": 0, "petir": 0}
    seen_hz: dict[str, set[str]] = {}
    for a in gabungan:
        reg = a["region"]
        highest_by_region[reg] = max(highest_by_region.get(reg, 0), a["severity"])
        s = seen_hz.setdefault(reg, set())
        for hz in a["hazards"]:
            if hz in haz_counts and hz not in s:
                s.add(hz)
                haz_counts[hz] += 1

    now_iso = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    payload = {
        "generated_at": now_iso,
        "total_regions": len(places),
        "summary": {
            "affected_regions": len(highest_by_region),
            "safe_regions": max(0, len(places) - len(highest_by_region)),
            "awas": sum(1 for v in highest_by_region.values() if v == 3),
            "siaga": sum(1 for v in highest_by_region.values() if v == 2),
            "waspada": sum(1 for v in highest_by_region.values() if v == 1),
            "hazards": haz_counts,
        },
        "models": {
            "gfs": gfs_meta,
            "ecmwf": ec_meta,
        },
        "alerts": gabungan,
    }

    OUTPUT_ROOT.mkdir(parents=True, exist_ok=True)
    ALERTS_OUT.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    try:
        from .ringkasan import bangun_ringkasan_beranda
        bangun_ringkasan_beranda(places, OUTPUT_ROOT, SAMPLES_DIR)
        print("Ringkasan beranda (beranda_ringkasan.json) diperbarui.")
    except Exception as exc:
        print(f"Ringkasan beranda dilewati: {exc}")
    return payload


def main() -> None:
    res = bangun_alerts()
    s = res["summary"]
    print(
        f"[ALERTS] Selesai -> {ALERTS_OUT} | Wilayah terdampak: {s['affected_regions']}/{res['total_regions']} "
        f"(AWAS={s['awas']}, SIAGA={s['siaga']}, WASPADA={s['waspada']}) | Total entri={len(res['alerts'])}"
    )


if __name__ == "__main__":
    main()
