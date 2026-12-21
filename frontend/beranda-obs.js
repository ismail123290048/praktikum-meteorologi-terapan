/* Cakrawala Cuaca — Beranda editorial terang + titik potensi bencana di peta SHP */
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

  const HAZARD_ID = {
    banjir: "Banjir",
    longsor: "Longsor",
    petir: "Badai Petir",
    angin: "Angin Kencang",
    angin_kencang: "Angin Kencang",
    angin_sangat_kencang: "Angin Sangat Kencang",
    hujan: "Hujan Lebat",
    hujan_lebat: "Hujan Lebat",
    hujan_sangat_lebat: "Hujan Sangat Lebat",
    hujan_ekstrem: "Hujan Ekstrem",
    hujan_harian_lebat: "Hujan Harian Lebat",
    hujan_harian_sangat_lebat: "Hujan Harian Sangat Lebat",
    hujan_harian_ekstrem: "Hujan Harian Ekstrem"
  };

  const HAZARD_EN = {
    banjir: "Flood",
    longsor: "Landslide",
    petir: "Thunderstorm",
    angin: "Strong Wind",
    angin_kencang: "Strong Wind",
    angin_sangat_kencang: "Severe Wind",
    hujan: "Heavy Rain",
    hujan_lebat: "Heavy Rain",
    hujan_sangat_lebat: "Very Heavy Rain",
    hujan_ekstrem: "Extreme Rain",
    hujan_harian_lebat: "Heavy Daily Rain",
    hujan_harian_sangat_lebat: "Very Heavy Daily Rain",
    hujan_harian_ekstrem: "Extreme Daily Rain"
  };

  let state = {
    alerts: [],
    loaded: false,
    filterLv: "ALL"
  };

  function px(lon) {
    return OX + (lon - LON_MIN) * SCALE;
  }

  function py(lat) {
    return OY + (LAT_MAX - lat) * SCALE;
  }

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

  function fmtWib(iso) {
    if (!iso) return "";
    try {
      const dt = new Date(iso);
      if (isNaN(dt.getTime())) return String(iso);
      return new Intl.DateTimeFormat(getLang() === "en" ? "en-GB" : "id-ID", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
        timeZone: "Asia/Jakarta"
      }).format(dt).replace(/\./g, ":") + " WIB";
    } catch (_) {
      return String(iso);
    }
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
        region,
        lat,
        lon,
        level: level === "AWAS" || level === "SIAGA" ? level : "WASPADA",
        severity: Number(item.severity) || levelRank(level),
        hazards: Array.isArray(item.hazards) ? item.hazards : (item.hazard ? [item.hazard] : []),
        phenomenon: item.phenomenon || item.phen || "",
        valid_time: item.valid_time || "",
        model: item.model || ""
      };
      const key = normName(region);
      const prev = byRegion.get(key);
      if (!prev || rec.severity > prev.severity) {
        byRegion.set(key, rec);
      }
    }
    // Urutkan dari severity rendah -> tinggi agar titik AWAS selalu berada di lapisan paling atas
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

  function focusRegionInBoard(regionName) {
    const input = document.querySelector(
      '#alerts-board input[type="search"], #alerts-board input[type="text"], #alerts-search, input[placeholder*="Cari kota"], input[placeholder*="Search city"]'
    );
    const board = document.getElementById("alerts-board") || (input && input.closest("section")) || null;
    if (input) {
      input.value = regionName;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
    if (board) {
      board.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function renderDotsAndLegend() {
    const svg = document.getElementById("cc-ed-dots-svg");
    const legend = document.getElementById("cc-ed-map-legend");
    if (!svg || !legend) return;

    const lang = getLang();
    const counts = { AWAS: 0, SIAGA: 0, WASPADA: 0 };
    for (const a of state.alerts) counts[a.level] = (counts[a.level] || 0) + 1;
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
        const hz = (item.hazards || []).map(hazardText).filter(Boolean);
        const hzUnique = Array.from(new Set(hz));
        const hzTxt = hzUnique.length ? hzUnique.join(" · ") : hazardText(item.phenomenon);
        const timeTxt = item.valid_time ? fmtWib(item.valid_time) : "";
        const modelTxt = item.model ? String(item.model).toUpperCase() : "";
        const meta = [timeTxt, modelTxt].filter(Boolean).join(" · ");
        const lvCls = item.level.toLowerCase();
        tip.innerHTML =
          `<div class="cc-tip-head">` +
            `<span class="cc-tip-name">${escHtml(item.region)}</span>` +
            `<span class="cc-tip-lv ${lvCls}">${escHtml(item.level)}</span>` +
          `</div>` +
          (hzTxt ? `<div class="cc-tip-hz">${escHtml(hzTxt)}</div>` : "") +
          (meta ? `<div class="cc-tip-meta">${escHtml(meta)}</div>` : "") +
          `<div class="cc-tip-hint">${lang === "en" ? "Click to locate in table" : "Klik untuk lihat di tabel"}</div>`;
        tip.hidden = false;
        moveTooltip(tip, cx, cy);
      };

      g.addEventListener("pointerenter", (e) => show(e.clientX, e.clientY));
      g.addEventListener("pointermove", (e) => {
        if (!tip.hidden) moveTooltip(tip, e.clientX, e.clientY);
      });
      g.addEventListener("pointerleave", () => { tip.hidden = true; });
      g.addEventListener("focus", () => {
        const r = g.getBoundingClientRect();
        show(r.left + r.width / 2, r.top);
      });
      g.addEventListener("blur", () => { tip.hidden = true; });
      g.addEventListener("click", () => {
        tip.hidden = true;
        focusRegionInBoard(item.region);
      });
      g.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          tip.hidden = true;
          focusRegionInBoard(item.region);
        }
      });
    });

    const rightText = !state.loaded
      ? (lang === "en" ? "Loading alerts…" : "Memuat titik…")
      : (state.filterLv === "ALL"
          ? `${total} ${lang === "en" ? "regions" : "wilayah"}`
          : `${shown.length} / ${total} ${lang === "en" ? "shown" : "tampil"}`);

    const makeBtn = (lv, label, color, cnt) => {
      const isOff = state.filterLv !== "ALL" && state.filterLv !== lv;
      const isOn = state.filterLv === lv;
      return `<button type="button" class="cc-ed-lg-btn${isOff ? " is-dim" : ""}${isOn ? " is-on" : ""}" data-lv="${lv}" title="${lang === "en" ? "Filter map dots" : "Saring titik di peta"}">` +
        `<i style="background:${color}"></i><span>${label}</span><b>${state.loaded ? cnt : "–"}</b>` +
      `</button>`;
    };

    legend.innerHTML =
      `<div class="cc-ed-lg-items">` +
        makeBtn("AWAS", "Awas", "#b91c1c", counts.AWAS) +
        makeBtn("SIAGA", "Siaga", "#ea580c", counts.SIAGA) +
        makeBtn("WASPADA", "Waspada", "#d97706", counts.WASPADA) +
      `</div>` +
      `<span class="cc-ed-lg-total">${escHtml(rightText)}</span>`;

    legend.querySelectorAll(".cc-ed-lg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const lv = btn.dataset.lv;
        state.filterLv = state.filterLv === lv ? "ALL" : lv;
        renderDotsAndLegend();
      });
    });
  }

  function applyPayload(payload) {
    state.alerts = normalizeAlerts(payload);
    state.loaded = true;
    renderDotsAndLegend();
  }

  function init() {
    document.body.classList.remove("cc-wm-off");

    document.querySelectorAll(
      "#cc-wm-toggle, .cc-wm-toggle, .cc-wm-canvas, .cc-wm-rose-wrap, .cc-hero-eyebrow, .cc-hero-foot, .cc-wm-svg-wrap, .cc-nat-map-wrap"
    ).forEach((el) => el.remove());

    const intro = document.querySelector("main.wrap > section.intro") || document.querySelector("section.intro");
    if (!intro) return;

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

    // Terima payload langsung dari index.html (tanpa fetch ganda)
    document.addEventListener("cc:alerts-loaded", (e) => {
      if (e && e.detail) applyPayload(e.detail);
    });

    if (window.__ccAlertsData) {
      applyPayload(window.__ccAlertsData);
    } else {
      renderDotsAndLegend();
      // Cadangan bila event belum masuk setelah 1,8 detik
      setTimeout(() => {
        if (state.loaded) return;
        fetch(`data/output/alerts.json?t=${Math.floor(Date.now() / 120000)}`, { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => {
            if (!state.loaded && d && Array.isArray(d.alerts)) applyPayload(d);
          })
          .catch(() => {});
      }, 1800);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
