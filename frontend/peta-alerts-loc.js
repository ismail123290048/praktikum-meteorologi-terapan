/* Cakrawala Cuaca — Layer Titik Peringatan Bencana & Fitur Lokasi Saya
 * Terpasang non-destruktif di atas peta.html / app.js melalui window.__ccPeta.
 */
(function () {
  "use strict";

  const LAYER_STORE_KEY = "cc_peta_alerts_layer_on";
  const NEARBY_KM = 50;

  const HAZARD_LABEL = {
    banjir: "Banjir",
    petir: "Petir / Badai",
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

  function escHtml(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function hazardText(code) {
    const k = String(code || "").trim().toLowerCase();
    if (!k) return "";
    if (HAZARD_LABEL[k]) return HAZARD_LABEL[k];
    return k.replace(/_/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());
  }

  function normName(s) {
    return String(s || "").trim().toUpperCase().replace(/\s+/g, " ");
  }

  function fmtWib(iso) {
    if (!iso) return "";
    try {
      const dt = new Date(iso);
      if (isNaN(dt.getTime())) return String(iso);
      return new Intl.DateTimeFormat("id-ID", {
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

  function haversineKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function parseCoords(raw) {
    const m = String(raw || "").trim().match(/^(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)$/);
    if (!m) return null;
    const lat = parseFloat(m[1]);
    const lon = parseFloat(m[2]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
    return { lat, lon };
  }

  function getApi() {
    return window.__ccPeta || null;
  }

  function waitForMap(cb, tries) {
    const api = getApi();
    if (api && api.map && window.L) {
      cb(api.map);
      return;
    }
    if (tries > 80) return;
    setTimeout(() => waitForMap(cb, tries + 1), 150);
  }

  async function fetchAlertsPayload() {
    const urls = [];
    if (typeof window.__sumberData === "function") {
      try {
        const db = String(window.__sumberData() || "").trim();
        if (db) {
          const base = db.replace(/\/+(gfs|ecmwf)\/*$/i, "/");
          urls.push((base.endsWith("/") ? base : base + "/") + "alerts.json");
        }
      } catch (_) {}
    }
    urls.push("data/output/alerts.json");

    const seen = new Set();
    const bust = Math.floor(Date.now() / 120000);
    for (const u of urls) {
      if (seen.has(u)) continue;
      seen.add(u);
      try {
        const res = await fetch(`${u}${u.includes("?") ? "&" : "?"}t=${bust}`, { cache: "no-store" });
        if (!res.ok) continue;
        const json = await res.json();
        if (json && typeof json === "object" && Array.isArray(json.alerts)) {
          return json;
        }
      } catch (_) {}
    }
    return null;
  }

  async function loadKabCentroidMap() {
    const out = new Map();
    try {
      const res = await fetch("data/idn_kabkota.geojson");
      if (!res.ok) return out;
      const gj = await res.json();
      for (const f of gj.features || []) {
        const nama = normName((f.properties || {}).nama);
        if (!nama || !f.geometry) continue;
        const bounds = window.L.geoJSON(f).getBounds();
        if (bounds.isValid()) {
          const c = bounds.getCenter();
          out.set(nama, { lat: c.lat, lon: c.lng });
        }
      }
    } catch (_) {}
    return out;
  }

  function levelRank(lv) {
    if (lv === "AWAS") return 3;
    if (lv === "SIAGA") return 2;
    return 1;
  }

  function positionPopover(pop, anchor, alignRight) {
    if (!pop || !anchor) return;
    const r = anchor.getBoundingClientRect();
    const pw = Math.min(330, window.innerWidth - 24);
    let left = alignRight ? r.right - pw : r.left;
    left = Math.max(12, Math.min(left, window.innerWidth - pw - 12));
    const top = Math.min(r.bottom + 8, window.innerHeight - 180);
    pop.style.left = `${Math.round(left)}px`;
    pop.style.top = `${Math.round(Math.max(12, top))}px`;
  }

  function findParameterBar() {
    const candidates = Array.from(document.querySelectorAll("div, span, button"));
    for (const el of candidates) {
      if (el.children.length > 3) continue;
      const txt = (el.textContent || "").trim();
      if (/^Parameter\s*:/i.test(txt) && txt.length < 48) {
        let cur = el;
        for (let i = 0; i < 4 && cur; i++) {
          const st = window.getComputedStyle(cur);
          if (st.display.includes("flex") && st.flexDirection !== "column") {
            const rect = cur.getBoundingClientRect();
            if (rect.top < 150 && rect.left < 400 && rect.width > 120) {
              return cur;
            }
          }
          cur = cur.parentElement;
        }
      }
    }
    return null;
  }

  function setup(map) {
    if (window.__ccAlertsLocInit) return;
    window.__ccAlertsLocInit = true;

    // Pane khusus agar titik peringatan & lokasi selalu jelas di atas raster hujan/angin
    if (!map.getPane("ccAlertsPane")) {
      const p1 = map.createPane("ccAlertsPane");
      p1.style.zIndex = "640";
    }
    if (!map.getPane("ccUserLocPane")) {
      const p2 = map.createPane("ccUserLocPane");
      p2.style.zIndex = "660";
    }

    const alertsGroup = L.layerGroup().addTo(map);
    const userLocGroup = L.layerGroup().addTo(map);

    let alertsPayload = null;
    let uniqueAlerts = [];
    let layerEnabled = true;
    try {
      if (localStorage.getItem(LAYER_STORE_KEY) === "0") layerEnabled = false;
    } catch (_) {}
    let hazardFilter = "all";
    let userLocation = null;

    // ---------------------------------------------------------
    // 1. UI: Pill Peringatan (kiri atas) + Popover Daftar
    // ---------------------------------------------------------
    const alPill = document.createElement("button");
    alPill.type = "button";
    alPill.id = "cc-alerts-pill";
    alPill.className = "cc-al-pill";
    alPill.setAttribute("title", "Daftar & titik peringatan dini bencana");
    alPill.innerHTML =
      '<span class="cc-al-pill-dot" aria-hidden="true"></span>' +
      '<span class="cc-al-pill-txt">Peringatan</span>' +
      '<span class="cc-al-pill-count" id="cc-al-count">…</span>';

    const paramBar = findParameterBar();
    if (paramBar) {
      paramBar.appendChild(alPill);
    } else {
      alPill.classList.add("is-fallback");
      document.body.appendChild(alPill);
    }

    const alPop = document.createElement("div");
    alPop.id = "cc-alerts-popover";
    alPop.className = "cc-al-popover";
    alPop.hidden = true;
    alPop.innerHTML = `
      <div class="cc-al-pop-head">
        <div>
          <div class="cc-al-pop-title">Peringatan Dini Bencana</div>
          <div class="cc-al-pop-sub" id="cc-al-sub">Memuat data alerts.json…</div>
        </div>
        <button type="button" class="cc-al-close" data-close="1" aria-label="Tutup">
          <span class="material-symbols-outlined">close</span>
        </button>
      </div>
      <div class="cc-al-controls">
        <div class="cc-al-switch-row">
          <label><input type="checkbox" id="cc-al-layer-chk" checked /> Tampilkan titik di peta</label>
          <span class="cc-al-legend">
            <span><i style="background:#ef4444"></i>Awas</span>
            <span><i style="background:#f97316"></i>Siaga</span>
            <span><i style="background:#f59e0b"></i>Waspada</span>
          </span>
        </div>
        <div class="cc-al-filters" id="cc-al-filters">
          <button type="button" class="cc-al-chip is-active" data-hz="all">Semua</button>
          <button type="button" class="cc-al-chip" data-hz="banjir">Banjir</button>
          <button type="button" class="cc-al-chip" data-hz="angin">Angin</button>
          <button type="button" class="cc-al-chip" data-hz="petir">Petir</button>
          <button type="button" class="cc-al-chip" data-hz="hujan">Hujan</button>
        </div>
      </div>
      <div class="cc-al-list" id="cc-al-list">
        <div class="cc-al-empty">Memuat daftar peringatan wilayah…</div>
      </div>
    `;
    document.body.appendChild(alPop);

    const layerChk = alPop.querySelector("#cc-al-layer-chk");
    layerChk.checked = layerEnabled;

    // ---------------------------------------------------------
    // 2. UI: Tombol Lokasi Saya (kanan atas) + Popover GPS/Manual
    // ---------------------------------------------------------
    const locBtn = document.createElement("button");
    locBtn.type = "button";
    locBtn.id = "cc-loc-btn";
    locBtn.className = "cc-loc-btn";
    locBtn.setAttribute("aria-label", "Lokasi saya sekarang");
    locBtn.setAttribute("title", "Lokasi saya sekarang (GPS atau koordinat)");
    locBtn.innerHTML =
      '<span class="material-symbols-outlined">my_location</span>' +
      '<span class="cc-loc-lbl">Lokasi</span>';

    const fsBtn = document.getElementById("fs-btn");
    const zoomIn = document.getElementById("zoom-in");
    if (fsBtn && fsBtn.parentElement) {
      fsBtn.parentElement.insertBefore(locBtn, fsBtn);
    } else if (zoomIn && zoomIn.parentElement) {
      zoomIn.parentElement.insertBefore(locBtn, zoomIn);
    } else {
      locBtn.classList.add("is-fallback");
      document.body.appendChild(locBtn);
    }

    const locPop = document.createElement("div");
    locPop.id = "cc-loc-popover";
    locPop.className = "cc-al-popover";
    locPop.hidden = true;
    locPop.innerHTML = `
      <div class="cc-al-pop-head">
        <div>
          <div class="cc-al-pop-title">Lokasi Saya Sekarang</div>
          <div class="cc-al-pop-sub">GPS perangkat atau masukkan koordinat</div>
        </div>
        <button type="button" class="cc-al-close" data-close="1" aria-label="Tutup">
          <span class="material-symbols-outlined">close</span>
        </button>
      </div>
      <div class="cc-loc-body">
        <button type="button" class="cc-loc-primary" id="cc-gps-btn">
          <span class="material-symbols-outlined">gps_fixed</span>
          <span>Gunakan GPS Perangkat</span>
        </button>
        <div class="cc-loc-divider">atau koordinat manual</div>
        <form class="cc-loc-form" id="cc-coord-form">
          <input type="text" class="cc-loc-input" id="cc-coord-input" placeholder="-0.9471, 100.4172" autocomplete="off" />
          <button type="submit" class="cc-loc-go">Tuju</button>
        </form>
        <div class="cc-loc-hint">Format: <strong>lintang, bujur</strong> (contoh: <code>-5.3583, 105.3147</code>).</div>
        <div class="cc-loc-status" id="cc-loc-status" hidden></div>
        <button type="button" class="cc-loc-clear" id="cc-loc-clear" hidden>Hapus penanda lokasi</button>
      </div>
    `;
    document.body.appendChild(locPop);

    const gpsBtn = locPop.querySelector("#cc-gps-btn");
    const coordForm = locPop.querySelector("#cc-coord-form");
    const coordInput = locPop.querySelector("#cc-coord-input");
    const locStatus = locPop.querySelector("#cc-loc-status");
    const locClear = locPop.querySelector("#cc-loc-clear");

    function setLocStatus(text, kind) {
      locStatus.hidden = !text;
      locStatus.textContent = text || "";
      locStatus.classList.remove("is-err", "is-ok");
      if (kind === "err") locStatus.classList.add("is-err");
      if (kind === "ok") locStatus.classList.add("is-ok");
    }

    function openAlertPopup(a) {
      const lv = String(a.level || "WASPADA").toUpperCase();
      const lvCls = lv === "AWAS" ? "awas" : (lv === "SIAGA" ? "siaga" : "waspada");
      const hzTags = (a.hazards || []).map((h) => `<span class="cc-pop-tag">${escHtml(hazardText(h))}</span>`).join("");
      const valLine = a.value != null ? `<div class="cc-pop-row">Nilai puncak: <strong>${escHtml(a.value)}</strong>${a.unit ? " " + escHtml(a.unit) : ""}</div>` : "";
      const timeLine = a.valid_time ? `<div class="cc-pop-row">Berlaku: ${escHtml(fmtWib(a.valid_time))}</div>` : "";
      const modelLine = a.model ? `<div class="cc-pop-row">Model: ${escHtml(String(a.model).toUpperCase())}</div>` : "";
      const phenLine = a.phenomenon ? `<div class="cc-pop-row">Indikator: ${escHtml(hazardText(a.phenomenon))}</div>` : "";
      const html = `
        <div class="cc-pop-title">${escHtml(a.region)}</div>
        <div><span class="cc-al-badge ${lvCls}">${escHtml(lv)}</span></div>
        ${hzTags ? `<div class="cc-pop-tags">${hzTags}</div>` : ""}
        ${phenLine}${valLine}${timeLine}${modelLine}
        <div class="cc-pop-actions">
          <button type="button" class="cc-pop-btn" data-cc-pick="1">Lihat prakiraan titik ini</button>
        </div>
      `;
      const popup = L.popup({ className: "cc-dark-popup", offset: [0, -8] })
        .setLatLng([a.lat, a.lon])
        .setContent(html)
        .openOn(map);
      const el = popup.getElement();
      const pickBtn = el ? el.querySelector("[data-cc-pick]") : null;
      if (pickBtn) {
        pickBtn.addEventListener("click", () => {
          const api = getApi();
          if (api && typeof api.pickPlace === "function") {
            api.pickPlace(a.lat, a.lon, a.region);
          }
          map.closePopup();
        });
      }
    }

    function matchesFilter(a) {
      if (hazardFilter === "all") return true;
      const hay = [
        ...(a.hazards || []),
        a.phenomenon || "",
        a.layer || ""
      ].join(" ").toLowerCase();
      if (hazardFilter === "hujan") return hay.includes("hujan") || hay.includes("rain");
      return hay.includes(hazardFilter);
    }

    function renderAlerts() {
      alertsGroup.clearLayers();
      const filtered = uniqueAlerts.filter(matchesFilter);

      // Update status pill
      const countEl = alPill.querySelector("#cc-al-count");
      if (countEl) countEl.textContent = alertsPayload ? String(uniqueAlerts.length) : "–";
      alPill.classList.remove("has-awas", "has-siaga", "has-waspada", "is-layer-off");
      if (uniqueAlerts.some((a) => a.level === "AWAS")) alPill.classList.add("has-awas");
      else if (uniqueAlerts.some((a) => a.level === "SIAGA")) alPill.classList.add("has-siaga");
      else if (uniqueAlerts.some((a) => a.level === "WASPADA")) alPill.classList.add("has-waspada");
      if (!layerEnabled) alPill.classList.add("is-layer-off");

      // Render markers
      if (layerEnabled) {
        for (const a of filtered) {
          const lvCls = a.level === "AWAS" ? "awas" : (a.level === "SIAGA" ? "siaga" : "waspada");
          const icon = L.divIcon({
            className: `cc-alert-marker cc-lv-${lvCls}`,
            html: '<div class="cc-alert-wrap"><span class="cc-alert-ring"></span><span class="cc-alert-dot"></span></div>',
            iconSize: [28, 28],
            iconAnchor: [14, 14]
          });
          const m = L.marker([a.lat, a.lon], {
            icon,
            pane: "ccAlertsPane",
            keyboard: false
          });
          const hzSummary = (a.hazards || []).map(hazardText).join(", ");
          m.bindTooltip(`${a.region} · ${a.level}${hzSummary ? " (" + hzSummary + ")" : ""}`, {
            direction: "top",
            offset: [0, -10]
          });
          m.on("click", () => openAlertPopup(a));
          alertsGroup.addLayer(m);
        }
      }

      // Render list popover
      const subEl = alPop.querySelector("#cc-al-sub");
      const listEl = alPop.querySelector("#cc-al-list");
      if (!alertsPayload) {
        subEl.textContent = "alerts.json belum tersedia";
        listEl.innerHTML = '<div class="cc-al-empty">File <code>alerts.json</code> belum terbentuk pada branch aktif. Jalankan workflow pembaruan data di GitHub Actions.</div>';
        return;
      }

      const gen = fmtWib(alertsPayload.generated_at);
      subEl.textContent = `${uniqueAlerts.length} wilayah aktif${gen ? " · " + gen : ""}`;

      if (!filtered.length) {
        listEl.innerHTML = uniqueAlerts.length
          ? '<div class="cc-al-empty">Tidak ada wilayah peringatan pada filter ini.</div>'
          : `<div class="cc-al-empty">Tidak ada peringatan potensi bencana aktif pada run saat ini${gen ? " (" + escHtml(gen) + ")" : ""}.</div>`;
        return;
      }

      listEl.innerHTML = filtered.slice(0, 80).map((a, idx) => {
        const lvCls = a.level === "AWAS" ? "awas" : (a.level === "SIAGA" ? "siaga" : "waspada");
        const hzStr = (a.hazards || []).map(hazardText).join(", ");
        const tm = a.valid_time ? fmtWib(a.valid_time) : "";
        return `
          <button type="button" class="cc-al-item" data-idx="${idx}">
            <div class="cc-al-item-top">
              <span class="cc-al-item-name">${escHtml(a.region)}</span>
              <span class="cc-al-badge ${lvCls}">${escHtml(a.level)}</span>
            </div>
            <div class="cc-al-item-meta">${escHtml(hzStr || hazardText(a.phenomenon) || "Potensi cuaca ekstrem")}${tm ? " · " + escHtml(tm) : ""}</div>
          </button>
        `;
      }).join("");

      listEl.querySelectorAll(".cc-al-item").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = filtered[Number(btn.dataset.idx)];
          if (!item) return;
          if (!layerEnabled) {
            layerEnabled = true;
            layerChk.checked = true;
            try { localStorage.setItem(LAYER_STORE_KEY, "1"); } catch (_) {}
            renderAlerts();
          }
          alPop.hidden = true;
          map.flyTo([item.lat, item.lon], Math.max(map.getZoom(), 8), { duration: 0.9 });
          setTimeout(() => openAlertPopup(item), 350);
        });
      });

      if (userLocation) renderUserLocation(userLocation.lat, userLocation.lon, userLocation.label, userLocation.accuracy, false);
    }

    function nearestAlertInfo(lat, lon) {
      if (!uniqueAlerts.length) return { nearest: null, distKm: Infinity };
      let best = null;
      let bestD = Infinity;
      for (const a of uniqueAlerts) {
        const d = haversineKm(lat, lon, a.lat, a.lon);
        if (d < bestD) {
          bestD = d;
          best = a;
        }
      }
      return { nearest: best, distKm: bestD };
    }

    function renderUserLocation(lat, lon, label, accuracy, shouldFly) {
      userLocation = { lat, lon, label, accuracy };
      userLocGroup.clearLayers();
      locBtn.classList.add("is-active");
      locClear.hidden = false;

      if (accuracy && Number.isFinite(accuracy) && accuracy > 0) {
        L.circle([lat, lon], {
          radius: Math.min(accuracy, 25000),
          color: "#38bdf8",
          weight: 1.2,
          opacity: 0.65,
          fillColor: "#0ea5e9",
          fillOpacity: 0.14,
          pane: "ccUserLocPane"
        }).addTo(userLocGroup);
      }

      const icon = L.divIcon({
        className: "cc-user-loc-marker",
        html: '<div class="cc-user-loc-wrap"><span class="cc-user-loc-ring"></span><span class="cc-user-loc-dot"></span></div>',
        iconSize: [30, 30],
        iconAnchor: [15, 15]
      });

      const { nearest, distKm } = nearestAlertInfo(lat, lon);
      let alertLine = '<div class="cc-pop-row" style="color:#86efac;">Tidak ada peringatan aktif terdeteksi saat ini.</div>';
      if (nearest) {
        const distTxt = `${distKm.toFixed(1).replace(".", ",")} km`;
        const hzTxt = (nearest.hazards || []).map(hazardText).join(", ");
        if (distKm <= NEARBY_KM) {
          alertLine = `<div class="cc-pop-row" style="color:#fca5a5;"><strong>Peringatan terdekat (${escHtml(distTxt)}):</strong><br/>${escHtml(nearest.region)} — <strong>${escHtml(nearest.level)}</strong>${hzTxt ? " (" + escHtml(hzTxt) + ")" : ""}</div>`;
        } else {
          alertLine = `<div class="cc-pop-row">Peringatan terdekat: ${escHtml(nearest.region)} (${escHtml(nearest.level)}, ${escHtml(distTxt)}).</div>`;
        }
      }

      const accLine = accuracy ? `<div class="cc-pop-row">Akurasi GPS: ±${Math.round(accuracy)} m</div>` : "";
      const popupHtml = `
        <div class="cc-pop-title">${escHtml(label)}</div>
        <div class="cc-pop-row">${lat.toFixed(4)}, ${lon.toFixed(4)}</div>
        ${accLine}
        ${alertLine}
        <div class="cc-pop-actions">
          <button type="button" class="cc-pop-btn" data-cc-loc-pick="1">Lihat prakiraan titik ini</button>
          <button type="button" class="cc-pop-btn cc-pop-btn-muted" data-cc-loc-del="1">Hapus</button>
        </div>
      `;

      const marker = L.marker([lat, lon], { icon, pane: "ccUserLocPane" }).addTo(userLocGroup);
      marker.bindPopup(popupHtml, { className: "cc-dark-popup", offset: [0, -10] });
      marker.on("popupopen", (ev) => {
        const el = ev.popup.getElement();
        if (!el) return;
        const pb = el.querySelector("[data-cc-loc-pick]");
        const db = el.querySelector("[data-cc-loc-del]");
        if (pb) {
          pb.addEventListener("click", () => {
            const api = getApi();
            if (api && typeof api.pickPlace === "function") {
              api.pickPlace(lat, lon, label);
            }
            map.closePopup();
          });
        }
        if (db) {
          db.addEventListener("click", clearUserLocation);
        }
      });

      if (shouldFly) {
        map.flyTo([lat, lon], Math.max(map.getZoom(), 9), { duration: 0.9 });
        setTimeout(() => marker.openPopup(), 450);
      }

      const statusAlert = nearest
        ? (distKm <= NEARBY_KM
            ? ` · Waspada: ${nearest.region} (${nearest.level}, ${distKm.toFixed(1)} km)`
            : ` · Aman radius ${NEARBY_KM} km`)
        : "";
      setLocStatus(`Lokasi aktif: ${lat.toFixed(4)}, ${lon.toFixed(4)}${statusAlert}`, "ok");
    }

    function clearUserLocation() {
      userLocation = null;
      userLocGroup.clearLayers();
      locBtn.classList.remove("is-active");
      locClear.hidden = true;
      setLocStatus("", "");
      map.closePopup();
    }

    // Event handlers
    alPill.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = alPop.hidden;
      locPop.hidden = true;
      alPop.hidden = !willOpen;
      if (willOpen) positionPopover(alPop, alPill, false);
    });

    locBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = locPop.hidden;
      alPop.hidden = true;
      locPop.hidden = !willOpen;
      if (willOpen) positionPopover(locPop, locBtn, true);
    });

    alPop.querySelector("[data-close]").addEventListener("click", () => { alPop.hidden = true; });
    locPop.querySelector("[data-close]").addEventListener("click", () => { locPop.hidden = true; });

    layerChk.addEventListener("change", () => {
      layerEnabled = layerChk.checked;
      try { localStorage.setItem(LAYER_STORE_KEY, layerEnabled ? "1" : "0"); } catch (_) {}
      renderAlerts();
    });

    alPop.querySelectorAll(".cc-al-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        hazardFilter = chip.dataset.hz || "all";
        alPop.querySelectorAll(".cc-al-chip").forEach((c) => c.classList.toggle("is-active", c === chip));
        renderAlerts();
      });
    });

    gpsBtn.addEventListener("click", () => {
      if (!navigator.geolocation) {
        setLocStatus("Browser tidak mendukung GPS. Silakan masukkan koordinat manual di bawah.", "err");
        return;
      }
      gpsBtn.disabled = true;
      setLocStatus("Meminta koordinat GPS perangkat…", "");
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          gpsBtn.disabled = false;
          const { latitude, longitude, accuracy } = pos.coords;
          coordInput.value = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
          renderUserLocation(latitude, longitude, "Lokasi Saya (GPS)", accuracy, true);
        },
        (err) => {
          gpsBtn.disabled = false;
          const msg = err && err.code === 1
            ? "Izin lokasi ditolak browser. Aktifkan izin lokasi atau masukkan koordinat manual di bawah."
            : "Tidak dapat membaca sinyal GPS. Masukkan koordinat manual di bawah.";
          setLocStatus(msg, "err");
        },
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
      );
    });

    coordForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const parsed = parseCoords(coordInput.value);
      if (!parsed) {
        setLocStatus("Format tidak valid. Contoh: -0.9471, 100.4172 (lintang, bujur).", "err");
        return;
      }
      renderUserLocation(parsed.lat, parsed.lon, "Lokasi Manual", null, true);
    });

    locClear.addEventListener("click", clearUserLocation);

    document.addEventListener("click", (e) => {
      if (!alPop.hidden && !alPop.contains(e.target) && !alPill.contains(e.target)) alPop.hidden = true;
      if (!locPop.hidden && !locPop.contains(e.target) && !locBtn.contains(e.target)) locPop.hidden = true;
    });

    window.addEventListener("resize", () => {
      if (!alPop.hidden) positionPopover(alPop, alPill, false);
      if (!locPop.hidden) positionPopover(locPop, locBtn, true);
    });

    // Muat & normalisasi alerts.json
    (async () => {
      alertsPayload = await fetchAlertsPayload();
      const rawList = (alertsPayload && Array.isArray(alertsPayload.alerts)) ? alertsPayload.alerts : [];
      const needCentroid = rawList.some((a) => !Number.isFinite(Number(a.lat)) || !Number.isFinite(Number(a.lon)));
      const centroids = needCentroid ? await loadKabCentroidMap() : new Map();

      const byRegion = new Map();
      for (const item of rawList) {
        const region = String(item.region || item.name || item.nama || "").trim();
        if (!region) continue;
        let lat = Number(item.lat);
        let lon = Number(item.lon);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
          const hit = centroids.get(normName(region));
          if (!hit) continue;
          lat = hit.lat;
          lon = hit.lon;
        }
        const level = String(item.level || "WASPADA").toUpperCase();
        const rec = {
          region,
          lat,
          lon,
          level,
          severity: Number(item.severity) || levelRank(level),
          hazards: Array.isArray(item.hazards) ? item.hazards : (item.hazard ? [item.hazard] : []),
          phenomenon: item.phenomenon || item.phen || item.label || "",
          layer: item.layer || "",
          value: item.value != null ? item.value : null,
          unit: item.unit || "",
          valid_time: item.valid_time || "",
          model: item.model || ""
        };
        const key = normName(region);
        const prev = byRegion.get(key);
        if (!prev || rec.severity > prev.severity) {
          byRegion.set(key, rec);
        }
      }

      uniqueAlerts = Array.from(byRegion.values()).sort(
        (a, b) => (b.severity - a.severity) || String(a.valid_time).localeCompare(String(b.valid_time)) || a.region.localeCompare(b.region)
      );
      renderAlerts();
    })();
  }

  function boot() {
    waitForMap(setup, 0);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
