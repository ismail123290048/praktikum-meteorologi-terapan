/* Cakrawala Cuaca — Hero Peta SHP + Modal Peringatan + Ekstrem 24 Jam + 38 Ibu Kota */
(function () {
  "use strict";

  const MAP_SVG_SRC = "img/peta-indonesia-clean.svg?v=20261222-nat2";
  const W = 1600;
  const H = 720;
  const PAD = 28;
  const LON_MIN = 94.0;
  const LON_MAX = 142.0;
  const LAT_MIN = -12.0;
  const LAT_MAX = 7.0;
  const SCALE = Math.min((W - 2 * PAD) / (LON_MAX - LON_MIN), (H - 2 * PAD) / (LAT_MAX - LAT_MIN));
  const OX = (W - (LON_MAX - LON_MIN) * SCALE) / 2.0;
  const OY = (H - (LAT_MAX - LAT_MIN) * SCALE) / 2.0;

  const IBUKOTA_38 = [
    { kota: "Banda Aceh", prov: "Aceh", wilayah: "Sumatra", lat: 5.5556, lon: 95.3264 },
    { kota: "Medan", prov: "Sumatera Utara", wilayah: "Sumatra", lat: 3.5933, lon: 98.6694 },
    { kota: "Padang", prov: "Sumatera Barat", wilayah: "Sumatra", lat: -0.9000, lon: 100.4500 },
    { kota: "Pekanbaru", prov: "Riau", wilayah: "Sumatra", lat: 0.5500, lon: 101.4833 },
    { kota: "Tanjung Pinang", prov: "Kepulauan Riau", wilayah: "Sumatra", lat: 0.9168, lon: 104.4433 },
    { kota: "Jambi", prov: "Jambi", wilayah: "Sumatra", lat: -1.6169, lon: 103.6003 },
    { kota: "Palembang", prov: "Sumatera Selatan", wilayah: "Sumatra", lat: -2.9667, lon: 104.7500 },
    { kota: "Pangkal Pinang", prov: "Kep. Bangka Belitung", wilayah: "Sumatra", lat: -2.1167, lon: 106.1167 },
    { kota: "Bengkulu", prov: "Bengkulu", wilayah: "Sumatra", lat: -3.8333, lon: 102.3167 },
    { kota: "Bandar Lampung", prov: "Lampung", wilayah: "Sumatra", lat: -5.4167, lon: 105.2667 },
    { kota: "Serang", prov: "Banten", wilayah: "Jawa", lat: -6.1256, lon: 106.1500 },
    { kota: "Jakarta Pusat", prov: "DKI Jakarta", wilayah: "Jawa", lat: -6.1833, lon: 106.8333 },
    { kota: "Bandung", prov: "Jawa Barat", wilayah: "Jawa", lat: -6.9167, lon: 107.6333 },
    { kota: "Semarang", prov: "Jawa Tengah", wilayah: "Jawa", lat: -7.0250, lon: 110.3850 },
    { kota: "Yogyakarta", prov: "DI Yogyakarta", wilayah: "Jawa", lat: -7.8000, lon: 110.3750 },
    { kota: "Surabaya", prov: "Jawa Timur", wilayah: "Jawa", lat: -7.2750, lon: 112.7167 },
    { kota: "Denpasar", prov: "Bali", wilayah: "Bali & Nusra", lat: -8.6667, lon: 115.2167 },
    { kota: "Mataram", prov: "Nusa Tenggara Barat", wilayah: "Bali & Nusra", lat: -8.5833, lon: 116.1167 },
    { kota: "Kupang", prov: "Nusa Tenggara Timur", wilayah: "Bali & Nusra", lat: -10.1969, lon: 123.5981 },
    { kota: "Pontianak", prov: "Kalimantan Barat", wilayah: "Kalimantan", lat: 0.0083, lon: 109.3315 },
    { kota: "Palangka Raya", prov: "Kalimantan Tengah", wilayah: "Kalimantan", lat: -1.7698, lon: 113.7313 },
    { kota: "Banjarbaru", prov: "Kalimantan Selatan", wilayah: "Kalimantan", lat: -3.4408, lon: 114.8310 },
    { kota: "Samarinda", prov: "Kalimantan Timur", wilayah: "Kalimantan", lat: -0.5000, lon: 117.1400 },
    { kota: "Tanjung Selor", prov: "Kalimantan Utara", wilayah: "Kalimantan", lat: 2.8375, lon: 117.3653 },
    { kota: "Manado", prov: "Sulawesi Utara", wilayah: "Sulawesi", lat: 1.5139, lon: 124.8819 },
    { kota: "Gorontalo", prov: "Gorontalo", wilayah: "Sulawesi", lat: 0.5345, lon: 123.0431 },
    { kota: "Palu", prov: "Sulawesi Tengah", wilayah: "Sulawesi", lat: -0.8697, lon: 119.9000 },
    { kota: "Mamuju", prov: "Sulawesi Barat", wilayah: "Sulawesi", lat: -2.6770, lon: 118.8878 },
    { kota: "Makassar", prov: "Sulawesi Selatan", wilayah: "Sulawesi", lat: -5.1333, lon: 119.4667 },
    { kota: "Kendari", prov: "Sulawesi Tenggara", wilayah: "Sulawesi", lat: -4.0167, lon: 122.5333 },
    { kota: "Ambon", prov: "Maluku", wilayah: "Maluku & Papua", lat: -3.7000, lon: 128.1833 },
    { kota: "Sofifi", prov: "Maluku Utara", wilayah: "Maluku & Papua", lat: 0.7366, lon: 127.5579 },
    { kota: "Jayapura", prov: "Papua", wilayah: "Maluku & Papua", lat: -2.6465, lon: 140.7778 },
    { kota: "Manokwari", prov: "Papua Barat", wilayah: "Maluku & Papua", lat: -0.8615, lon: 134.0620 },
    { kota: "Sorong", prov: "Papua Barat Daya", wilayah: "Maluku & Papua", lat: -0.8651, lon: 131.2515 },
    { kota: "Nabire", prov: "Papua Tengah", wilayah: "Maluku & Papua", lat: -3.3638, lon: 135.4962 },
    { kota: "Wamena", prov: "Papua Pegunungan", wilayah: "Maluku & Papua", lat: -4.0956, lon: 138.9403 },
    { kota: "Merauke", prov: "Papua Selatan", wilayah: "Maluku & Papua", lat: -8.4932, lon: 140.4018 }
  ];

  const HAZARD_ID = {
    banjir: "Banjir", longsor: "Longsor", petir: "Badai Petir",
    angin: "Angin Kencang", angin_kencang: "Angin Kencang", angin_sangat_kencang: "Angin Sangat Kencang",
    hujan: "Hujan Lebat", hujan_lebat: "Hujan Lebat", hujan_sangat_lebat: "Hujan Sangat Lebat",
    hujan_ekstrem: "Hujan Ekstrem", hujan_harian_lebat: "Hujan Harian Lebat",
    hujan_harian_sangat_lebat: "Hujan Harian Sangat Lebat", hujan_harian_ekstrem: "Hujan Harian Ekstrem"
  };

  const HAZARD_EN = {
    banjir: "Flood", longsor: "Landslide", petir: "Thunderstorm",
    angin: "Strong Wind", angin_kencang: "Strong Wind", angin_sangat_kencang: "Severe Wind",
    hujan: "Heavy Rain", hujan_lebat: "Heavy Rain", hujan_sangat_lebat: "Very Heavy Rain",
    hujan_ekstrem: "Extreme Rain", hujan_harian_lebat: "Heavy Daily Rain",
    hujan_harian_sangat_lebat: "Very Heavy Daily Rain", hujan_harian_ekstrem: "Extreme Daily Rain"
  };

  const REGIONS = ["Semua", "Sumatra", "Jawa", "Bali & Nusra", "Kalimantan", "Sulawesi", "Maluku & Papua"];

  const state = {
    alerts: [],
    alertsLoaded: false,
    filterLv: "ALL",
    modalLv: "all",
    ringkasan: null,
    fallbackOM: null,
    activeModel: "gfs",
    activeRegion: "Semua",
    capQuery: "",
    activeCapTime: null,
    loadingWx: true
  };

  function px(lon) { return OX + (lon - LON_MIN) * SCALE; }
  function py(lat) { return OY + (LAT_MAX - lat) * SCALE; }

  function escHtml(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function normName(s) {
    return String(s || "").trim().toUpperCase().replace(/\s+/g, " ");
  }

  function getLang() {
    const active = document.querySelector(".lang-btn.active");
    if (active) {
      const t = (active.dataset.lang || active.textContent || "").trim().toLowerCase();
      if (t.startsWith("en")) return "en";
    }
    return (document.documentElement.lang || "").toLowerCase().startsWith("en") ? "en" : "id";
  }

  function hazardText(code) {
    const k = String(code || "").trim().toLowerCase();
    if (!k) return "";
    const dict = getLang() === "en" ? HAZARD_EN : HAZARD_ID;
    if (dict[k]) return dict[k];
    return k.replace(/_/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());
  }

  function fmtNum(v, dec) {
    if (v == null || !Number.isFinite(Number(v))) return "—";
    const num = Number(v);
    if (getLang() === "en") return num.toFixed(dec);
    return num.toFixed(dec).replace(".", ",");
  }

  function fmtWib(iso) {
    if (!iso) return "";
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return String(iso);
      return new Intl.DateTimeFormat(getLang() === "en" ? "en-GB" : "id-ID", {
        weekday: "short", day: "numeric", month: "short",
        hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Jakarta"
      }).format(d).replace(/\./g, ":") + " WIB";
    } catch (_) {
      return String(iso);
    }
  }

  function fmtShortWib(iso) {
    if (!iso) return "";
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return String(iso);
      return new Intl.DateTimeFormat("en-GB", {
        hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Jakarta"
      }).format(d) + " WIB";
    } catch (_) {
      return String(iso);
    }
  }

  function pickNearestTime(times) {
    if (!Array.isArray(times) || !times.length) return null;
    const now = Date.now();
    let best = times[0];
    let bestDiff = Infinity;
    for (const t of times) {
      const ms = new Date(t).getTime();
      if (!Number.isFinite(ms)) continue;
      const diff = Math.abs(ms - now);
      if (diff < bestDiff) { bestDiff = diff; best = t; }
    }
    return best;
  }

  function dirText(deg) {
    if (deg == null || !Number.isFinite(Number(deg))) return "";
    const id = ["Utara", "Timur Laut", "Timur", "Tenggara", "Selatan", "Barat Daya", "Barat", "Barat Laut"];
    const en = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
    const idx = Math.round((((Number(deg) % 360) + 360) % 360) / 45) % 8;
    return getLang() === "en" ? en[idx] : id[idx];
  }

  function wxIconSvg(kind) {
    if (kind === "storm") {
      return '<svg class="cc-wx-ico storm" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 12.5h9a3 3 0 0 0 .3-6A4.5 4.5 0 0 0 6.2 5.7 3.2 3.2 0 0 0 5.5 12.5Z"/><path d="M10.5 12.5 8.5 16h2.3l-1 3"/></svg>';
    }
    if (kind === "rain-heavy" || kind === "rain") {
      const drops = kind === "rain-heavy"
        ? '<path d="M6.8 14.2 5.8 17M10.5 14.2 9.5 17M14.2 14.2 13.2 17"/>'
        : '<path d="M8 14.5 7 17M12.5 14.5 11.5 17"/>';
      return `<svg class="cc-wx-ico ${kind}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 12h9a3 3 0 0 0 .3-6A4.5 4.5 0 0 0 6.2 5.2 3.2 3.2 0 0 0 5.5 12Z"/>${drops}</svg>`;
    }
    if (kind === "cloud") {
      return '<svg class="cc-wx-ico cloud" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 14h9a3.2 3.2 0 0 0 .3-6.4 4.8 4.8 0 0 0-9-1A3.4 3.4 0 0 0 5.5 14Z"/></svg>';
    }
    if (kind === "partly") {
      return '<svg class="cc-wx-ico partly" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="7.5" r="2.6"/><path d="M7.5 2.7v1.1M3.2 7.5H2.1M4.4 4.4l-.8-.8"/><path d="M7.8 15h6.7a2.6 2.6 0 0 0 .2-5.2 3.9 3.9 0 0 0-7.2-.8 2.8 2.8 0 0 0 .3 6Z"/></svg>';
    }
    return '<svg class="cc-wx-ico sun" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="10" cy="10" r="3.4"/><path d="M10 2.5v1.8M10 15.7v1.8M2.5 10h1.8M15.7 10h1.8M4.7 4.7l1.3 1.3M14 14l1.3 1.3M15.3 4.7 14 6M6 14l-1.3 1.3"/></svg>';
  }

  function classifyCondition(cap) {
    const lang = getLang();
    const wmo = cap.wmo;
    if (wmo != null && Number.isFinite(Number(wmo))) {
      const c = Number(wmo);
      if (c >= 95) return { label: lang === "en" ? "Thunderstorm" : "Badai Petir", kind: "storm" };
      if (c === 65 || c === 82) return { label: lang === "en" ? "Heavy Rain" : "Hujan Lebat", kind: "rain-heavy" };
      if (c === 63 || c === 81 || c === 55) return { label: lang === "en" ? "Moderate Rain" : "Hujan Sedang", kind: "rain" };
      if (c === 61 || c === 80 || (c >= 51 && c <= 53)) return { label: lang === "en" ? "Light Rain" : "Hujan Ringan", kind: "rain" };
      if (c === 45 || c === 48) return { label: lang === "en" ? "Fog" : "Berkabut", kind: "cloud" };
      if (c === 3) return { label: lang === "en" ? "Overcast" : "Berawan Tebal", kind: "cloud" };
      if (c === 2) return { label: lang === "en" ? "Partly Cloudy" : "Berawan", kind: "partly" };
      if (c === 1) return { label: lang === "en" ? "Mainly Clear" : "Cerah Berawan", kind: "partly" };
      return { label: lang === "en" ? "Clear" : "Cerah", kind: "sun" };
    }
    const r3 = Number(cap.rain_3h || 0);
    const cape = Number(cap.cape || 0);
    const cld = cap.cloud != null ? Number(cap.cloud) : null;
    if (r3 >= 20 || (r3 >= 10 && cape >= 1500)) return { label: lang === "en" ? "Heavy Rain / Storm" : "Hujan Lebat / Badai", kind: "storm" };
    if (r3 >= 5) return { label: lang === "en" ? "Moderate Rain" : "Hujan Sedang", kind: "rain" };
    if (r3 >= 0.5) return { label: lang === "en" ? "Light Rain" : "Hujan Ringan", kind: "rain" };
    if (cld == null) return { label: "—", kind: "cloud" };
    if (cld >= 80) return { label: lang === "en" ? "Overcast" : "Berawan Tebal", kind: "cloud" };
    if (cld >= 45) return { label: lang === "en" ? "Cloudy" : "Berawan", kind: "partly" };
    if (cld >= 20) return { label: lang === "en" ? "Partly Cloudy" : "Cerah Berawan", kind: "partly" };
    return { label: lang === "en" ? "Clear" : "Cerah", kind: "sun" };
  }

  function levelRank(lv) {
    if (lv === "AWAS") return 3;
    if (lv === "SIAGA") return 2;
    return 1;
  }

  function normalizeAlerts(payload) {
    const raw = (payload && Array.isArray(payload.alerts)) ? payload.alerts : [];
    const byRegion = new Map();
    for (const item of raw) {
      const region = String(item.region || item.name || item.nama || "").trim();
      const lat = Number(item.lat);
      const lon = Number(item.lon);
      if (!region || !Number.isFinite(lat) || !Number.isFinite(lon)) continue;
      if (lon < LON_MIN - 0.5 || lon > LON_MAX + 0.5 || lat < LAT_MIN - 0.5 || lat > LAT_MAX + 0.5) continue;
      const level = String(item.level || "WASPADA").toUpperCase();
      const rec = {
        region, lat, lon,
        level: level === "AWAS" || level === "SIAGA" ? level : "WASPADA",
        severity: Number(item.severity) || levelRank(level),
        hazards: Array.isArray(item.hazards) ? item.hazards : (item.hazard ? [item.hazard] : []),
        phenomenon: item.phenomenon || item.phen || "",
        valid_time: item.valid_time || "",
        model: item.model || ""
      };
      const key = normName(region);
      const prev = byRegion.get(key);
      if (!prev || rec.severity > prev.severity) byRegion.set(key, rec);
    }
    return Array.from(byRegion.values()).sort(
      (a, b) => (a.severity - b.severity) || a.region.localeCompare(b.region)
    );
  }

  function getOrCreateTooltip() {
    let tip = document.getElementById("cc-ed-map-tip");
    if (!tip) {
      tip = document.createElement("div");
      tip.id = "cc-ed-map-tip";
      tip.className = "cc-ed-map-tip";
      tip.hidden = true;
      document.body.appendChild(tip);
    }
    return tip;
  }

  function moveTooltip(tip, clientX, clientY) {
    const pad = 12;
    const tw = tip.offsetWidth || 200;
    const th = tip.offsetHeight || 72;
    let left = clientX + 14;
    if (left + tw > window.innerWidth - pad) left = clientX - tw - 14;
    left = Math.max(pad, left);
    let top = clientY - th - 12;
    if (top < pad) top = clientY + 16;
    tip.style.left = `${Math.round(left)}px`;
    tip.style.top = `${Math.round(top)}px`;
  }

  function alertCounts() {
    const c = { AWAS: 0, SIAGA: 0, WASPADA: 0 };
    for (const a of state.alerts) c[a.level] = (c[a.level] || 0) + 1;
    return c;
  }

  function syncModalTabs() {
    const tabs = document.getElementById("cc-al-lv-tabs");
    if (!tabs) return;
    const c = alertCounts();
    const total = state.alerts.length;
    const lang = getLang();
    const defs = [
      { key: "all", label: lang === "en" ? "All" : "Semua", cnt: total, cls: "" },
      { key: "AWAS", label: "Awas", cnt: c.AWAS, cls: "lv-awas" },
      { key: "SIAGA", label: "Siaga", cnt: c.SIAGA, cls: "lv-siaga" },
      { key: "WASPADA", label: "Waspada", cnt: c.WASPADA, cls: "lv-waspada" }
    ];
    tabs.innerHTML = defs.map((d) =>
      `<button type="button" class="cc-lv-tab ${d.cls}${state.modalLv === d.key ? " active" : ""}" data-lv="${d.key}">` +
      `${d.cls ? "<i></i>" : ""}<span>${d.label}</span><b>${state.alertsLoaded ? d.cnt : "–"}</b></button>`
    ).join("");
    tabs.querySelectorAll(".cc-lv-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        const lv = btn.dataset.lv;
        state.modalLv = lv;
        state.filterLv = lv === "all" ? "ALL" : lv;
        renderDotsAndLegend();
        if (typeof window.__ccSetAlertFilter === "function") {
          window.__ccSetAlertFilter({ level: lv, showAll: lv !== "all" });
        }
        syncModalTabs();
      });
    });
  }

  function openAlertsModal(level, searchQuery, showAllFlag) {
    const modal = document.getElementById("cc-al-modal");
    if (!modal) return;
    const lv = level || (state.filterLv === "ALL" ? "all" : state.filterLv);
    state.modalLv = lv;
    if (typeof window.__ccSetAlertFilter === "function") {
      window.__ccSetAlertFilter({
        level: lv,
        haz: "all",
        query: searchQuery != null ? searchQuery : "",
        showAll: showAllFlag != null ? showAllFlag : (lv !== "all")
      });
    }
    syncModalTabs();
    modal.hidden = false;
    document.body.classList.add("cc-modal-open");
    const closeBtn = modal.querySelector(".cc-modal-close");
    if (closeBtn) closeBtn.focus();
  }

  function closeAlertsModal() {
    const modal = document.getElementById("cc-al-modal");
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove("cc-modal-open");
  }

  function setupAlertsModal() {
    const board = document.getElementById("alerts-board");
    if (!board || document.getElementById("cc-al-modal")) return null;

    // Buat penanda posisi asal di main.wrap sebelum #alerts-board dipindahkan ke modal
    const anchor = document.createElement("div");
    anchor.id = "cc-wx-mount";
    board.parentNode.insertBefore(anchor, board);

    const modal = document.createElement("div");
    modal.id = "cc-al-modal";
    modal.className = "cc-al-modal";
    modal.hidden = true;
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-labelledby", "al-title");

    modal.innerHTML =
      `<div class="cc-modal-backdrop" data-close="1"></div>` +
      `<div class="cc-modal-card">` +
        `<div class="cc-modal-topbar">` +
          `<div id="cc-al-lv-tabs" class="cc-al-lv-tabs"></div>` +
          `<button type="button" class="cc-modal-close" aria-label="Tutup">&times;</button>` +
        `</div>` +
        `<div class="cc-modal-body"></div>` +
      `</div>`;

    modal.querySelector(".cc-modal-body").appendChild(board);
    document.body.appendChild(modal);

    modal.querySelector(".cc-modal-backdrop").addEventListener("click", closeAlertsModal);
    modal.querySelector(".cc-modal-close").addEventListener("click", closeAlertsModal);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !modal.hidden) closeAlertsModal();
    });

    syncModalTabs();
    return anchor;
  }

  function renderDotsAndLegend() {
    const svg = document.getElementById("cc-ed-dots-svg");
    const legend = document.getElementById("cc-ed-map-legend");
    if (!svg || !legend) return;

    const lang = getLang();
    const counts = alertCounts();
    const total = state.alerts.length;
    const shown = state.filterLv === "ALL"
      ? state.alerts
      : state.alerts.filter((a) => a.level === state.filterLv);

    const styleMap = {
      WASPADA: { fill: "#d97706", r: 7.4, sw: 1.8 },
      SIAGA: { fill: "#ea580c", r: 9.8, sw: 2.2 },
      AWAS: { fill: "#b91c1c", r: 12.6, sw: 2.6 }
    };

    const parts = [];
    for (let i = 0; i < shown.length; i++) {
      const a = shown[i];
      const x = px(a.lon).toFixed(1);
      const y = py(a.lat).toFixed(1);
      const st = styleMap[a.level] || styleMap.WASPADA;
      const halo = a.level === "AWAS"
        ? `<circle cx="${x}" cy="${y}" r="22" fill="#dc2626" fill-opacity="0.20" stroke="none"/>`
        : "";
      parts.push(
        `<g class="cc-ed-dot-g" data-idx="${i}" tabindex="0" role="button" aria-label="${escHtml(a.region)} ${escHtml(a.level)}">` +
          halo +
          `<circle cx="${x}" cy="${y}" r="${st.r}" fill="${st.fill}" stroke="#ffffff" stroke-width="${st.sw}"/>` +
          `<circle cx="${x}" cy="${y}" r="22" fill="transparent" stroke="none"/>` +
        `</g>`
      );
    }
    svg.innerHTML = parts.join("");

    const tip = getOrCreateTooltip();
    svg.querySelectorAll(".cc-ed-dot-g").forEach((g) => {
      const item = shown[Number(g.dataset.idx)];
      if (!item) return;

      const show = (cx, cy) => {
        const hzUnique = Array.from(new Set((item.hazards || []).map(hazardText).filter(Boolean)));
        const hzTxt = hzUnique.length ? hzUnique.join(" · ") : hazardText(item.phenomenon);
        const timeTxt = item.valid_time ? fmtWib(item.valid_time) : "";
        const modelTxt = item.model ? String(item.model).toUpperCase() : "";
        const meta = [timeTxt, modelTxt].filter(Boolean).join(" · ");
        tip.innerHTML =
          `<div class="cc-tip-head">` +
            `<span class="cc-tip-name">${escHtml(item.region)}</span>` +
            `<span class="cc-tip-lv ${item.level.toLowerCase()}">${escHtml(item.level)}</span>` +
          `</div>` +
          (hzTxt ? `<div class="cc-tip-hz">${escHtml(hzTxt)}</div>` : "") +
          (meta ? `<div class="cc-tip-meta">${escHtml(meta)}</div>` : "") +
          `<div class="cc-tip-hint">${lang === "en" ? "Click for warning details" : "Klik untuk rincian peringatan"}</div>`;
        tip.hidden = false;
        moveTooltip(tip, cx, cy);
      };

      g.addEventListener("pointerenter", (e) => show(e.clientX, e.clientY));
      g.addEventListener("pointermove", (e) => { if (!tip.hidden) moveTooltip(tip, e.clientX, e.clientY); });
      g.addEventListener("pointerleave", () => { tip.hidden = true; });
      g.addEventListener("focus", () => { const r = g.getBoundingClientRect(); show(r.left + r.width / 2, r.top); });
      g.addEventListener("blur", () => { tip.hidden = true; });
      g.addEventListener("click", () => {
        tip.hidden = true;
        openAlertsModal("all", item.region, true);
      });
      g.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          tip.hidden = true;
          openAlertsModal("all", item.region, true);
        }
      });
    });

    const totalLbl = !state.alertsLoaded
      ? (lang === "en" ? "Loading…" : "Memuat…")
      : (state.filterLv === "ALL"
          ? `${total} ${lang === "en" ? "details" : "detail"}`
          : `${shown.length} / ${total} ${lang === "en" ? "shown" : "tampil"}`);

    const makeBtn = (lv, label, color, cnt) => {
      const isOff = state.filterLv !== "ALL" && state.filterLv !== lv;
      const isOn = state.filterLv === lv;
      return `<button type="button" class="cc-ed-lg-btn${isOff ? " is-dim" : ""}${isOn ? " is-on" : ""}" data-lv="${lv}" title="${lang === "en" ? `View ${label} details` : `Lihat rincian ${label}`}">` +
        `<i style="background:${color}"></i><span>${label}</span><b>${state.alertsLoaded ? cnt : "–"}</b>` +
      `</button>`;
    };

    legend.innerHTML =
      `<div class="cc-ed-lg-items">` +
        makeBtn("AWAS", "Awas", "#b91c1c", counts.AWAS) +
        makeBtn("SIAGA", "Siaga", "#ea580c", counts.SIAGA) +
        makeBtn("WASPADA", "Waspada", "#d97706", counts.WASPADA) +
      `</div>` +
      `<button type="button" class="cc-ed-lg-total-btn" id="cc-ed-open-all" title="${lang === "en" ? "Open warning details" : "Buka rincian peringatan dini"}">` +
        `<span>${escHtml(totalLbl)}</span><span class="cc-ed-arr" aria-hidden="true">&#8599;</span>` +
      `</button>`;

    legend.querySelectorAll(".cc-ed-lg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const lv = btn.dataset.lv;
        state.filterLv = lv;
        renderDotsAndLegend();
        openAlertsModal(lv, "", true);
      });
    });

    const openAllBtn = document.getElementById("cc-ed-open-all");
    if (openAllBtn) {
      openAllBtn.addEventListener("click", () => {
        const lv = state.filterLv === "ALL" ? "all" : state.filterLv;
        openAlertsModal(lv, "", true);
      });
    }
    syncModalTabs();
  }

  function applyAlertsPayload(payload) {
    state.alerts = normalizeAlerts(payload);
    state.alertsLoaded = true;
    renderDotsAndLegend();
  }

  // Ambil dataset aktif untuk section #cc-wx-overview
  function getActiveWxDataset() {
    const rk = state.ringkasan;
    if (rk && rk.models) {
      const m = rk.models[state.activeModel];
      if (m && m.available && Array.isArray(m.capitals) && m.capitals.length) {
        const hasFullCap = m.capitals.some((c) => c.temp_c != null);
        if (!hasFullCap && state.fallbackOM && state.fallbackOM.capitals) {
          // Gabungkan ekstrem 514 daerah dari model numerik dengan suhu/RH ibu kota dari Open-Meteo
          return {
            source: "mixed",
            label: m.label || state.activeModel.toUpperCase(),
            run_wib: m.run_wib || "",
            total_regions: rk.total_regions || 514,
            rain_method: m.rain_method || "sum_3h",
            extremes: m.extremes || state.fallbackOM.extremes,
            capitals: state.fallbackOM.capitals
          };
        }
        return {
          source: "pipeline",
          label: m.label || state.activeModel.toUpperCase(),
          run_wib: m.run_wib || "",
          total_regions: rk.total_regions || 514,
          rain_method: m.rain_method || "sum_3h",
          extremes: m.extremes || {},
          capitals_times: Array.isArray(m.capitals_times) ? m.capitals_times : [],
          capitals: m.capitals
        };
      }
    }
    if (state.fallbackOM) return state.fallbackOM;
    return null;
  }

  function renderWxOverview() {
    const sec = document.getElementById("cc-wx-overview");
    if (!sec) return;
    const lang = getLang();
    const ds = getActiveWxDataset();

    const availGfs = !!(state.ringkasan && state.ringkasan.models && state.ringkasan.models.gfs && state.ringkasan.models.gfs.available);
    const availEc = !!(state.ringkasan && state.ringkasan.models && state.ringkasan.models.ecmwf && state.ringkasan.models.ecmwf.available);
    const showSwitch = availGfs && availEc;

    let subText = lang === "en" ? "Loading weather summary…" : "Memuat ringkasan cuaca…";
    let noteText = "";
    if (ds) {
      if (ds.source === "pipeline") {
        subText = lang === "en"
          ? `${ds.total_regions} regions scanned · Model ${ds.label} · Run ${ds.run_wib || "latest"}`
          : `${ds.total_regions} kota/kabupaten dipindai · Model ${ds.label} · Run ${ds.run_wib || "terbaru"}`;
        noteText = lang === "en"
          ? `Extracted directly from ${ds.label} 0.25° numerical model grids. 24-hour rainfall is summed from rain_surface frames.`
          : `Diekstrak langsung dari grid model numerik ${ds.label} (resolusi 0,25°). Hujan 24 jam dihitung dari penjumlahan frame rain_surface` +
            (ds.rain_method === "scaled_6h" ? " (diskalakan sesuai interval 6 jam ECMWF)." : " (akumulasi 3-jaman).");
      } else if (ds.source === "mixed") {
        subText = lang === "en"
          ? `${ds.total_regions} regions (extremes: ${ds.label}) · 38 capitals supplemented by Open-Meteo`
          : `Ekstrem 24 jam dari ${ds.label} (${ds.total_regions} wilayah) · 38 ibu kota dilengkapi Open-Meteo`;
        noteText = lang === "en"
          ? "Capital temperature/humidity uses Open-Meteo until the next GitHub Actions pipeline run exports all scalar fields."
          : "Suhu & kelembapan 38 ibu kota memakai cadangan Open-Meteo sampai run GitHub Actions berikutnya mengekspor seluruh lapisan skalar.";
      } else {
        subText = lang === "en"
          ? `38 provincial capitals · Open-Meteo backup · Updated ${ds.run_wib || "now"}`
          : `38 ibu kota provinsi · Cadangan Open-Meteo · Diperbarui ${ds.run_wib || "saat ini"}`;
        noteText = lang === "en"
          ? "Showing Open-Meteo backup data for 38 provincial capitals while waiting for beranda_ringkasan.json from GitHub Actions."
          : "Menampilkan cadangan Open-Meteo untuk 38 ibu kota provinsi sembari menunggu beranda_ringkasan.json dari jadwal GitHub Actions berikutnya.";
      }
    }

    const ex = (ds && ds.extremes) ? ds.extremes : {};
    const r24 = ex.rain_24h_max;
    const r3 = ex.rain_3h_max;
    const wm = ex.wind_max;
    const tmax = ex.temp_max;
    const tmin = ex.temp_min;
    const cmax = ex.cape_max;

    const topSub = (list, unit) => {
      if (!Array.isArray(list) || list.length < 2) return "";
      const rest = list.slice(1, 3).map((x) => `${escHtml(x.region)} (${fmtNum(x.value, 1)})`).join(" · ");
      return rest ? `<div class="cc-ex-sub">${lang === "en" ? "Next" : "Lainnya"}: ${rest} ${escHtml(unit)}</div>` : "";
    };

    const exCard = (cls, kicker, valHtml, place, meta, subHtml, href) =>
      `<article class="cc-ex-card ${cls}">` +
        `<div class="cc-ex-kicker">${escHtml(kicker)}</div>` +
        `<div class="cc-ex-val">${valHtml}</div>` +
        `<div class="cc-ex-place">${escHtml(place || "—")}</div>` +
        `<div class="cc-ex-meta">${escHtml(meta || "")}</div>` +
        (subHtml || "") +
        (href ? `<a class="cc-ex-link" href="${escHtml(href)}">${lang === "en" ? "Open map" : "Lihat peta"} &rarr;</a>` : "") +
      `</article>`;

    const cardsHtml = state.loadingWx && !ds
      ? `<div class="cc-wx-empty">${lang === "en" ? "Loading 24-hour extremes…" : "Memuat sorotan ekstrem 24 jam…"}</div>`
      : [
          exCard(
            "ex-rain",
            lang === "en" ? "Highest 24h Rain" : "Hujan Ekstrem 24 Jam",
            r24 ? `${fmtNum(r24.value, 1)} <small>mm</small>` : "—",
            r24 ? r24.region : (lang === "en" ? "No rain recorded" : "Belum ada data"),
            r24 ? [r24.window_wib, r24.model_label].filter(Boolean).join(" · ") : "",
            r24 ? topSub(ex.rain_24h_top3, "mm") : "",
            r24 && r24.map_url
          ),
          exCard(
            "ex-r3",
            lang === "en" ? "Peak 3h Rainfall" : "Puncak Hujan 3 Jam",
            r3 ? `${fmtNum(r3.value, 1)} <small>mm/3j</small>` : "—",
            r3 ? r3.region : "—",
            r3 ? [r3.time_wib, r3.model_label].filter(Boolean).join(" · ") : "",
            r3 ? topSub(ex.rain_3h_top3, "mm") : "",
            r3 && r3.map_url
          ),
          exCard(
            "ex-wind",
            lang === "en" ? "Strongest Wind 24h" : "Angin Terkencang 24 Jam",
            wm ? `${fmtNum(wm.value, 1)} <small>m/s</small>` : "—",
            wm ? wm.region : "—",
            wm ? [`${fmtNum(wm.knots, 1)} kt`, wm.dir_deg != null ? dirText(wm.dir_deg) : "", wm.time_wib].filter(Boolean).join(" · ") : "",
            wm ? topSub(ex.wind_top3, "m/s") : "",
            wm && wm.map_url
          ),
          `<article class="cc-ex-card ex-temp">` +
            `<div class="cc-ex-kicker">${lang === "en" ? "Extreme Temperatures" : "Suhu Ekstrem 24 Jam"}</div>` +
            `<div class="cc-ex-dual">` +
              `<div><span class="cc-ex-dtag hot">${lang === "en" ? "Max" : "Maks"}</span><strong>${tmax ? fmtNum(tmax.value, 1) + "°C" : "—"}</strong><small>${escHtml(tmax ? tmax.region : "—")}</small></div>` +
              `<div><span class="cc-ex-dtag cool">${lang === "en" ? "Min" : "Min"}</span><strong>${tmin ? fmtNum(tmin.value, 1) + "°C" : "—"}</strong><small>${escHtml(tmin ? tmin.region : "—")}</small></div>` +
            `</div>` +
            `<div class="cc-ex-meta">${escHtml([tmax && tmax.jam_wib ? (lang === "en" ? "Peak " : "Puncak ") + tmax.jam_wib : "", tmax && tmax.model_label].filter(Boolean).join(" · "))}</div>` +
            (tmax && tmax.map_url ? `<a class="cc-ex-link" href="${escHtml(tmax.map_url)}">${lang === "en" ? "Open map" : "Lihat peta"} &rarr;</a>` : "") +
          `</article>`,
          cmax ? exCard(
            "ex-cape",
            lang === "en" ? "Highest Storm CAPE" : "Potensi Badai (CAPE)",
            `${Math.round(Number(cmax.value))} <small>J/kg</small>`,
            cmax.region,
            [cmax.time_wib, cmax.model_label].filter(Boolean).join(" · "),
            `<div class="cc-ex-sub">${Number(cmax.value) >= 2500 ? (lang === "en" ? "Very strong convection" : "Konveksi sangat kuat") : Number(cmax.value) >= 1000 ? (lang === "en" ? "Moderate–strong convection" : "Konveksi sedang–kuat") : (lang === "en" ? "Weak convection" : "Konveksi lemah")}</div>`,
            cmax.map_url
          ) : ""
        ].filter(Boolean).join("");

    // Filter 38 ibu kota provinsi
    const allCaps = (ds && Array.isArray(ds.capitals)) ? ds.capitals : [];
    const capTimes = (ds && Array.isArray(ds.capitals_times) && ds.capitals_times.length)
      ? ds.capitals_times
      : (allCaps[0] && allCaps[0].steps ? Object.keys(allCaps[0].steps).sort() : []);
    if (capTimes.length && (!state.activeCapTime || capTimes.indexOf(state.activeCapTime) === -1)) {
      state.activeCapTime = pickNearestTime(capTimes);
    }
    const selTime = capTimes.length ? state.activeCapTime : null;
    const firstCapObj = allCaps.find((c) => c && c.valid_time);
    const activeTimeLabel = selTime ? fmtWib(selTime) : (firstCapObj ? fmtWib(firstCapObj.valid_time) : "");
    const capTimeText = !ds
      ? ""
      : capTimes.length
        ? (lang === "en"
            ? `Showing ${ds.label} forecast for ${activeTimeLabel} · 24h rain & min–max temp cover the 24-hour window`
            : `Menampilkan prakiraan ${ds.label} untuk ${activeTimeLabel} · Hujan 24j & rentang suhu mencakup jendela 24 jam`)
        : ds.source === "openmeteo"
          ? (lang === "en"
              ? "Snapshot: latest Open-Meteo conditions · 24h rain & temp range cover the next 24 hours"
              : "Kondisi saat ini (Open-Meteo) · Hujan 24j & rentang suhu berlaku 24 jam ke depan")
          : activeTimeLabel
            ? (lang === "en"
                ? `Valid: ${activeTimeLabel} (initial ${ds.label} step)`
                : `Berlaku: ${activeTimeLabel} (awal run ${ds.label})`)
            : "";

    const timeStripHtml = capTimes.length
      ? `<div class="cc-cap-times" role="tablist" aria-label="Pilih jam prakiraan">` +
          `<span class="cc-ct-lbl">${lang === "en" ? "Time:" : "Jam:"}</span>` +
          capTimes.map((ts) =>
            `<button type="button" class="cc-ct-btn${ts === selTime ? " active" : ""}" data-ts="${escHtml(ts)}">${escHtml(fmtShortWib(ts))}</button>`
          ).join("") +
        `</div>`
      : "";

    const q = state.capQuery.trim().toLowerCase();
    const filteredCaps = allCaps.filter((c) => {
      if (state.activeRegion !== "Semua" && c.wilayah !== state.activeRegion) return false;
      if (q && `${c.kota} ${c.prov} ${c.wilayah}`.toLowerCase().indexOf(q) === -1) return false;
      return true;
    });

    const rowsHtml = !ds && state.loadingWx
      ? `<tr><td colspan="7" class="cc-wx-empty-td">${lang === "en" ? "Loading 38 provincial capitals…" : "Memuat prakiraan 38 ibu kota provinsi…"}</td></tr>`
      : !filteredCaps.length
        ? `<tr><td colspan="7" class="cc-wx-empty-td">${lang === "en" ? "No provincial capitals match the filter." : "Tidak ada ibu kota provinsi yang cocok dengan filter ini."}</td></tr>`
        : filteredCaps.map((c) => {
            const st = (selTime && c.steps && c.steps[selTime]) ? c.steps[selTime] : null;
            const curObj = st ? {
              valid_time: selTime,
              temp_c: st.t != null ? st.t : c.temp_c,
              rain_3h: st.r != null ? st.r : c.rain_3h,
              wind_ms: st.w != null ? st.w : c.wind_ms,
              wind_kt: st.w != null ? st.w * 1.94384 : c.wind_kt,
              wind_dir: st.wd != null ? st.wd : c.wind_dir,
              rh: st.rh != null ? st.rh : c.rh,
              cloud: st.cl != null ? st.cl : c.cloud,
              pressure: st.p != null ? st.p : c.pressure,
              cape: st.cp != null ? st.cp : c.cape,
              wmo: st.wmo != null ? st.wmo : c.wmo
            } : c;

            const cond = classifyCondition(curObj);
            const rStepVal = curObj.rain_3h;
            const rMain = selTime && rStepVal != null
              ? `${fmtNum(rStepVal, 1)} mm`
              : (c.rain_24h != null ? `${fmtNum(c.rain_24h, 1)} mm` : "—");
            const rSub = selTime
              ? (c.rain_24h != null ? `<div class="cc-td-sub">24j: ${fmtNum(c.rain_24h, 1)} mm</div>` : "")
              : ((c.rain_3h_peak != null && c.rain_3h_peak >= 2) ? `<div class="cc-td-sub">${lang === "en" ? "Peak" : "Puncak"} ${fmtNum(c.rain_3h_peak, 1)}/3j</div>` : "");
            const wMain = curObj.wind_ms != null ? `${fmtNum(curObj.wind_ms, 1)} m/s` : "—";
            const wSub = [curObj.wind_kt != null ? `${fmtNum(curObj.wind_kt, 0)} kt` : "", curObj.wind_dir != null ? dirText(curObj.wind_dir) : ""].filter(Boolean).join(" · ");
            const tMain = curObj.temp_c != null ? `${fmtNum(curObj.temp_c, 1)}°C` : "—";
            const tSub = (c.temp_min != null && c.temp_max != null) ? `<div class="cc-td-sub">${fmtNum(c.temp_min, 0)}–${fmtNum(c.temp_max, 0)}°</div>` : "";
            const rhStr = curObj.rh != null ? `${Math.round(Number(curObj.rh))}%` : "—";
            const modQ = state.activeModel === "ecmwf" ? "model=ecmwf&" : "";
            const href = selTime
              ? `peta.html?${modQ}lat=${c.lat}&lon=${c.lon}#l=${(rStepVal || 0) >= 0.5 ? "rain_surface" : "temp_surface"}&t=${selTime}`
              : (c.map_url || `peta.html?lat=${c.lat}&lon=${c.lon}#l=rain_surface`);
            const checkRain = selTime ? Number(rStepVal || 0) : Number(c.rain_24h || 0);
            const rainCls = selTime
              ? (checkRain >= 20 ? "is-heavy" : checkRain >= 5 ? "is-mod" : "")
              : (checkRain >= 50 ? "is-heavy" : checkRain >= 20 ? "is-mod" : "");
            return (
              `<tr>` +
                `<td><div class="cc-cap-city">${escHtml(c.kota)}</div><div class="cc-td-sub">${escHtml(c.prov)}</div></td>` +
                `<td><div class="cc-cond-cell">${wxIconSvg(cond.kind)}<span>${escHtml(cond.label)}</span></div>${curObj.pressure != null ? `<div class="cc-td-sub">${fmtNum(curObj.pressure, 0)} hPa</div>` : ""}</td>` +
                `<td class="cc-num"><div class="cc-val-main">${tMain}</div>${tSub}</td>` +
                `<td class="cc-num ${rainCls}"><div class="cc-val-main">${rMain}</div>${rSub}</td>` +
                `<td class="cc-num"><div class="cc-val-main">${wMain}</div>${wSub ? `<div class="cc-td-sub">${escHtml(wSub)}</div>` : ""}</td>` +
                `<td class="cc-num"><div class="cc-val-main">${rhStr}</div></td>` +
                `<td class="cc-act"><a class="cc-tbl-link" href="${escHtml(href)}">${lang === "en" ? "Map" : "Peta"}</a></td>` +
              `</tr>`
            );
          }).join("");

    const modelSwitchHtml = showSwitch
      ? `<div class="cc-mod-switch" role="group" aria-label="Model prakiraan">` +
          `<button type="button" class="cc-ms-btn${state.activeModel === "gfs" ? " active" : ""}" data-mod="gfs">GFS</button>` +
          `<button type="button" class="cc-ms-btn${state.activeModel === "ecmwf" ? " active" : ""}" data-mod="ecmwf">ECMWF IFS</button>` +
        `</div>`
      : "";

    const regTabsHtml = REGIONS.map((reg) => {
      const lbl = reg === "Semua" && lang === "en" ? "All" : reg;
      return `<button type="button" class="cc-reg-tab${state.activeRegion === reg ? " active" : ""}" data-reg="${escHtml(reg)}">${escHtml(lbl)}</button>`;
    }).join("");

    sec.innerHTML =
      `<div class="cc-wx-head">` +
        `<div>` +
          `<h2>${lang === "en" ? "24-Hour Weather Highlights &amp; Provincial Capitals" : "Sorotan Ekstrem 24 Jam &amp; Prakiraan 38 Ibu Kota Provinsi"}</h2>` +
          `<div class="cc-wx-sub">${escHtml(subText)}</div>` +
        `</div>` +
        modelSwitchHtml +
      `</div>` +
      `<div class="cc-ex-grid">${cardsHtml}</div>` +
      `<div class="cc-cap-block">` +
        `<div class="cc-cap-head">` +
          `<div class="cc-cap-title-wrap">` +
            `<h3>${lang === "en" ? "Weather Forecast — 38 Provincial Capitals" : "Prakiraan Cuaca 38 Ibu Kota Provinsi"}</h3>` +
            `<span class="cc-cap-count">${filteredCaps.length} ${lang === "en" ? "capitals" : "ibu kota"}</span>` +
          `</div>` +
        `</div>` +
        timeStripHtml +
        `<div class="cc-cap-toolbar">` +
          `<div class="cc-reg-tabs" role="tablist">${regTabsHtml}</div>` +
          `<input type="search" id="cc-cap-search" class="cc-cap-search" value="${escHtml(state.capQuery)}" placeholder="${lang === "en" ? "Search province or city..." : "Cari provinsi atau ibu kota..."}" aria-label="Cari ibu kota provinsi" />` +
        `</div>` +
        `<div class="cc-cap-scroll">` +
          `<table class="cc-cap-table">` +
            `<thead><tr>` +
              `<th>${lang === "en" ? "Capital / Province" : "Ibu Kota / Provinsi"}</th>` +
              `<th>${lang === "en" ? "Condition" : "Kondisi"}</th>` +
              `<th class="cc-num">${lang === "en" ? "Temp" : "Suhu"}</th>` +
              `<th class="cc-num">${selTime ? (lang === "en" ? "Rain (3h)" : "Hujan 3j") : (lang === "en" ? "24h Rain" : "Hujan 24j")}</th>` +
              `<th class="cc-num">${lang === "en" ? "Wind" : "Angin"}</th>` +
              `<th class="cc-num">RH</th>` +
              `<th class="cc-act">${lang === "en" ? "Map" : "Peta"}</th>` +
            `</tr></thead>` +
            `<tbody>${rowsHtml}</tbody>` +
          `</table>` +
        `</div>` +
        (noteText ? `<div class="cc-wx-note">${escHtml(noteText)}</div>` : "") +
      `</div>`;

    sec.querySelectorAll(".cc-ms-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeModel = btn.dataset.mod;
        state.activeCapTime = null;
        renderWxOverview();
      });
    });
    sec.querySelectorAll(".cc-ct-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeCapTime = btn.dataset.ts;
        renderWxOverview();
      });
    });
    sec.querySelectorAll(".cc-reg-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeRegion = btn.dataset.reg;
        renderWxOverview();
      });
    });
    const si = document.getElementById("cc-cap-search");
    if (si) {
      si.addEventListener("input", () => {
        state.capQuery = si.value;
        const pos = si.selectionStart;
        renderWxOverview();
        const si2 = document.getElementById("cc-cap-search");
        if (si2) { si2.focus(); try { si2.setSelectionRange(pos, pos); } catch (_) {} }
      });
    }
  }

  function fetchOpenMeteoFallback() {
    const lats = IBUKOTA_38.map((c) => c.lat.toFixed(3)).join(",");
    const lons = IBUKOTA_38.map((c) => c.lon.toFixed(3)).join(",");
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}` +
      `&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,cloud_cover,surface_pressure,wind_speed_10m,wind_direction_10m` +
      `&hourly=precipitation,wind_speed_10m,wind_direction_10m,temperature_2m` +
      `&forecast_days=2&wind_speed_unit=ms&timezone=Asia%2FJakarta`;

    return fetch(url)
      .then((r) => (r.ok ? r.json() : null))
      .then((arr) => {
        if (!Array.isArray(arr) || !arr.length) return;
        const capitals = [];
        let bestR24 = null;
        let bestR3 = null;
        let bestW = null;
        let bestTmax = null;
        let bestTmin = null;
        const r24All = [];
        const r3All = [];
        const wAll = [];

        for (let i = 0; i < IBUKOTA_38.length; i++) {
          const base = IBUKOTA_38[i];
          const item = arr[i];
          if (!item || !item.current) continue;
          const cur = item.current;
          const hr = item.hourly || {};
          const times = Array.isArray(hr.time) ? hr.time : [];
          let startIdx = times.findIndex((t) => t >= cur.time);
          if (startIdx < 0) startIdx = 0;
          const endIdx = Math.min(times.length, startIdx + 24);

          const pArr = (hr.precipitation || []).slice(startIdx, endIdx).map(Number);
          const wArr = (hr.wind_speed_10m || []).slice(startIdx, endIdx).map(Number);
          const wdArr = (hr.wind_direction_10m || []).slice(startIdx, endIdx).map(Number);
          const tArr = (hr.temperature_2m || []).slice(startIdx, endIdx).map(Number);
          const tSlice = times.slice(startIdx, endIdx);

          const rain24 = pArr.filter(Number.isFinite).reduce((a, b) => a + Math.max(0, b), 0);
          let r3Peak = 0;
          let r3Time = "";
          for (let k = 0; k < pArr.length; k++) {
            const win = pArr.slice(k, k + 3).filter(Number.isFinite);
            if (!win.length) continue;
            const s = win.reduce((a, b) => a + Math.max(0, b), 0);
            if (s > r3Peak) {
              r3Peak = s;
              r3Time = tSlice[Math.min(k + 2, tSlice.length - 1)] || "";
            }
          }

          let wMax = 0;
          let wTime = "";
          let wDir = null;
          for (let k = 0; k < wArr.length; k++) {
            if (Number.isFinite(wArr[k]) && wArr[k] > wMax) {
              wMax = wArr[k];
              wTime = tSlice[k] || "";
              wDir = Number.isFinite(wdArr[k]) ? Math.round(wdArr[k]) % 360 : null;
            }
          }

          const tValid = tArr.filter(Number.isFinite);
          const tMaxVal = tValid.length ? Math.max(...tValid) : Number(cur.temperature_2m);
          const tMinVal = tValid.length ? Math.min(...tValid) : Number(cur.temperature_2m);
          const tMaxIdx = tArr.indexOf(tMaxVal);
          const tMinIdx = tArr.indexOf(tMinVal);

          const fmtOmTime = (s) => s ? s.replace("T", " · ").slice(5) + " WIB" : "";
          const mapHref = `peta.html?lat=${base.lat.toFixed(4)}&lon=${base.lon.toFixed(4)}#l=rain_surface`;

          const recR24 = { region: base.kota, value: Number(rain24.toFixed(1)), window_wib: "24 jam ke depan", model_label: "Open-Meteo", map_url: mapHref };
          if (rain24 > 0) { r24All.push(recR24); if (!bestR24 || recR24.value > bestR24.value) bestR24 = recR24; }
          if (r3Peak > 0) {
            const rr = { region: base.kota, value: Number(r3Peak.toFixed(1)), time_wib: fmtOmTime(r3Time), model_label: "Open-Meteo", map_url: mapHref };
            r3All.push(rr);
            if (!bestR3 || rr.value > bestR3.value) bestR3 = rr;
          }
          if (wMax > 0) {
            const rw = {
              region: base.kota, value: Number(wMax.toFixed(1)), knots: Number((wMax * 1.94384).toFixed(1)),
              dir_deg: wDir, time_wib: fmtOmTime(wTime), model_label: "Open-Meteo",
              map_url: `peta.html?lat=${base.lat.toFixed(4)}&lon=${base.lon.toFixed(4)}#l=wind_surface`
            };
            wAll.push(rw);
            if (!bestW || rw.value > bestW.value) bestW = rw;
          }
          if (!bestTmax || tMaxVal > bestTmax.value) {
            bestTmax = {
              region: base.kota, value: Number(tMaxVal.toFixed(1)), jam_wib: tMaxIdx >= 0 && tSlice[tMaxIdx] ? tSlice[tMaxIdx].slice(11, 16) + " WIB" : "",
              model_label: "Open-Meteo", map_url: `peta.html?lat=${base.lat.toFixed(4)}&lon=${base.lon.toFixed(4)}#l=temp_surface`
            };
          }
          if (!bestTmin || tMinVal < bestTmin.value) {
            bestTmin = {
              region: base.kota, value: Number(tMinVal.toFixed(1)), jam_wib: tMinIdx >= 0 && tSlice[tMinIdx] ? tSlice[tMinIdx].slice(11, 16) + " WIB" : "",
              model_label: "Open-Meteo", map_url: `peta.html?lat=${base.lat.toFixed(4)}&lon=${base.lon.toFixed(4)}#l=temp_surface`
            };
          }

          capitals.push({
            kota: base.kota, prov: base.prov, wilayah: base.wilayah, lat: base.lat, lon: base.lon,
            temp_c: Number.isFinite(Number(cur.temperature_2m)) ? Number(Number(cur.temperature_2m).toFixed(1)) : null,
            temp_min: Number.isFinite(tMinVal) ? Number(tMinVal.toFixed(1)) : null,
            temp_max: Number.isFinite(tMaxVal) ? Number(tMaxVal.toFixed(1)) : null,
            rain_3h: Number.isFinite(Number(cur.precipitation)) ? Number(cur.precipitation) : null,
            rain_3h_peak: Number(r3Peak.toFixed(1)),
            rain_24h: Number(rain24.toFixed(1)),
            wind_ms: Number.isFinite(Number(cur.wind_speed_10m)) ? Number(Number(cur.wind_speed_10m).toFixed(1)) : null,
            wind_kt: Number.isFinite(Number(cur.wind_speed_10m)) ? Number((Number(cur.wind_speed_10m) * 1.94384).toFixed(1)) : null,
            wind_dir: Number.isFinite(Number(cur.wind_direction_10m)) ? Math.round(Number(cur.wind_direction_10m)) % 360 : null,
            rh: Number.isFinite(Number(cur.relative_humidity_2m)) ? Math.round(Number(cur.relative_humidity_2m)) : null,
            cloud: Number.isFinite(Number(cur.cloud_cover)) ? Math.round(Number(cur.cloud_cover)) : null,
            pressure: Number.isFinite(Number(cur.surface_pressure)) ? Number(Number(cur.surface_pressure).toFixed(1)) : null,
            wmo: cur.weather_code,
            map_url: mapHref
          });
        }

        r24All.sort((a, b) => b.value - a.value);
        r3All.sort((a, b) => b.value - a.value);
        wAll.sort((a, b) => b.value - a.value);

        state.fallbackOM = {
          source: "openmeteo",
          label: "Open-Meteo",
          run_wib: fmtWib(new Date().toISOString()),
          total_regions: 38,
          extremes: {
            rain_24h_max: bestR24, rain_24h_top3: r24All.slice(0, 3),
            rain_3h_max: bestR3, rain_3h_top3: r3All.slice(0, 3),
            wind_max: bestW, wind_top3: wAll.slice(0, 3),
            temp_max: bestTmax, temp_min: bestTmin, cape_max: null
          },
          capitals
        };
      })
      .catch(() => {});
  }

  function loadRingkasan() {
    const bust = Math.floor(Date.now() / 120000);
    fetch(`data/output/beranda_ringkasan.json?t=${bust}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && d.models) {
          state.ringkasan = d;
          state.activeModel = d.default_model || "gfs";
          const m = d.models[state.activeModel];
          const needsOm = !(m && m.available && Array.isArray(m.capitals) && m.capitals.some((c) => c.temp_c != null));
          if (needsOm) {
            return fetchOpenMeteoFallback();
          }
          return null;
        }
        return fetchOpenMeteoFallback();
      })
      .catch(() => fetchOpenMeteoFallback())
      .finally(() => {
        state.loadingWx = false;
        renderWxOverview();
      });
  }

  function init() {
    document.body.classList.remove("cc-wm-off");

    document.querySelectorAll(
      "#cc-wm-toggle, .cc-wm-toggle, .cc-wm-canvas, .cc-wm-rose-wrap, .cc-hero-eyebrow, .cc-hero-foot, .cc-wm-svg-wrap, .cc-nat-map-wrap"
    ).forEach((el) => el.remove());

    const intro = document.querySelector("main.wrap > section.intro") || document.querySelector("section.intro");
    if (intro) {
      const h1 = intro.querySelector("h1");
      const desc = intro.querySelector('p[data-i18n="heroDesc"], p');
      const actions = intro.querySelector(".actions");
      const spec = intro.querySelector("aside.spec-box");

      if (spec) {
        const dl = spec.querySelector("dl.spec-list");
        if (dl) {
          const terms = Array.from(dl.querySelectorAll("dt, dd"));
          if (terms.length >= 2) {
            const frag = document.createDocumentFragment();
            for (let i = 0; i < terms.length; i += 2) {
              const cell = document.createElement("div");
              cell.className = "cc-nat-meta-item";
              cell.appendChild(terms[i]);
              if (terms[i + 1]) cell.appendChild(terms[i + 1]);
              frag.appendChild(cell);
            }
            dl.innerHTML = "";
            dl.appendChild(frag);
          }
        }
      }

      const inner = document.createElement("div");
      inner.className = "cc-ed-inner";

      const grid = document.createElement("div");
      grid.className = "cc-ed-grid";

      const copyCol = document.createElement("div");
      copyCol.className = "cc-ed-copy";
      if (h1) copyCol.appendChild(h1);
      if (desc) copyCol.appendChild(desc);
      if (actions) copyCol.appendChild(actions);

      const mapCol = document.createElement("div");
      mapCol.className = "cc-ed-map";
      mapCol.innerHTML =
        `<div class="cc-ed-map-stage">` +
          `<img class="cc-ed-map-img" src="${MAP_SVG_SRC}" alt="Peta Indonesia" decoding="async" />` +
          `<svg id="cc-ed-dots-svg" class="cc-ed-dots-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Titik potensi bencana Indonesia"></svg>` +
        `</div>` +
        `<div id="cc-ed-map-legend" class="cc-ed-map-legend"></div>`;

      grid.appendChild(copyCol);
      grid.appendChild(mapCol);
      inner.appendChild(grid);
      if (spec) inner.appendChild(spec);

      intro.innerHTML = "";
      intro.appendChild(inner);
    }

    // Pindahkan #alerts-board ke modal & pasang #cc-wx-overview di posisinya
    const anchor = setupAlertsModal();
    if (anchor && !document.getElementById("cc-wx-overview")) {
      const wxSec = document.createElement("section");
      wxSec.id = "cc-wx-overview";
      wxSec.className = "cc-wx-overview";
      wxSec.setAttribute("aria-label", "Sorotan ekstrem 24 jam dan prakiraan cuaca 38 ibu kota provinsi");
      anchor.replaceWith(wxSec);
    }

    // Sinkronkan perubahan bahasa ID/EN
    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        setTimeout(() => {
          renderDotsAndLegend();
          renderWxOverview();
        }, 60);
      });
    });

    document.addEventListener("cc:alerts-loaded", (e) => {
      if (e && e.detail) applyAlertsPayload(e.detail);
    });

    if (window.__ccAlertsData) {
      applyAlertsPayload(window.__ccAlertsData);
    } else {
      renderDotsAndLegend();
      setTimeout(() => {
        if (state.alertsLoaded) return;
        fetch(`data/output/alerts.json?t=${Math.floor(Date.now() / 120000)}`, { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => { if (!state.alertsLoaded && d && Array.isArray(d.alerts)) applyAlertsPayload(d); })
          .catch(() => {});
      }, 1800);
    }

    renderWxOverview();
    loadRingkasan();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
