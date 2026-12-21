/* Cakrawala Cuaca — Konsep 3: Bento Mini-Spektrum
 * Sinkron otomatis dengan #model-select & .layer-btn[data-layer] bawaan app.js
 */
(function () {
  "use strict";

  const LEGENDS_META = {"rain_surface": {"head": "mm", "gradient": "#14378f"}, "rain_accum_surface": {"head": "mm/hari", "gradient": "#14378f"}, "wind_surface": {"head": "KNOTS", "gradient": "#2b83ba"}, "temp_surface": {"head": "°C", "gradient": "#2450b4"}, "cloud_surface": {"head": "%", "gradient": "rgba(148,163,184,0.12)"}, "humidity_surface": {"head": "%", "gradient": "#7a450a"}, "pressure_surface": {"head": "hPa", "gradient": "#5e3c99"}, "storm_potential": {"head": "CAPE, J/kg", "gradient": "#2f9e7a"}, "cin_surface": {"head": "CIN, J/kg", "gradient": "#5ac86a"}, "wind_power": {"head": "Daya Turbin, W", "gradient": "#2b83ba"}};

  const ICONS = {
    rain_surface: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14.5A3.5 3.5 0 0 1 7.5 11h.2A5 5 0 0 1 17 9.5a3.5 3.5 0 0 1 1 6.8"/><path d="M8 17l-1 3M12 17l-1 3M16 17l-1 3"/></svg>',
    rain_accum_surface: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.2c-3.8 4.9-6 8.1-6 11a6 6 0 0 0 12 0c0-2.9-2.2-6.1-6-11z"/><path d="M12 11.5v5"/></svg>',
    wind_surface: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h11a2.5 2.5 0 1 0-2.2-3.7"/><path d="M3 13h15a2.5 2.5 0 1 1-2.2 3.7"/><path d="M3 17h8"/></svg>',
    temp_surface: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 14.76V5a2 2 0 1 0-4 0v9.76a4 4 0 1 0 4 0z"/><path d="M12 10v6"/></svg>',
    cloud_surface: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18h10a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.2 8.7 3.8 3.8 0 0 0 7 18z"/></svg>',
    humidity_surface: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="7.5" r="2.3"/><circle cx="16.5" cy="16.5" r="2.3"/><path d="M17.5 6.5l-11 11"/></svg>',
    pressure_surface: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><path d="M12 12l4-3.5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/></svg>',
    storm_potential: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2.8L5.2 13h5.6l-1.2 8.2L18.8 10.5h-5.6L13 2.8z"/></svg>',
    cin_surface: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5h14"/><path d="M6 8.5h12L12 19 6 8.5z"/></svg>',
    wind_power: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 11.5V20"/><path d="M8.5 20h7"/><path d="M12 11.5L12 4.2"/><path d="M12 11.5L5.7 15.1"/><path d="M12 11.5L18.3 15.1"/><circle cx="12" cy="11.5" r="1.6" fill="currentColor"/></svg>'
  };

  const rainHead = (LEGENDS_META.rain_surface && LEGENDS_META.rain_surface.head) || "mm";
  const wpHead = (LEGENDS_META.wind_power && LEGENDS_META.wind_power.head) || "W";

  const PARAM_META = {
    rain_surface:       { label: "Hujan",                 sub: "Intensitas curah hujan · " + rainHead, hero: true },
    rain_accum_surface: { label: "Hujan 24 jam",          sub: "",                                     hero: false },
    wind_surface:       { label: "Angin",                 sub: "",                                     hero: false },
    temp_surface:       { label: "Suhu",                  sub: "",                                     hero: false },
    cloud_surface:      { label: "Awan",                  sub: "",                                     hero: false },
    humidity_surface:   { label: "Kelembapan",            sub: "",                                     hero: false },
    pressure_surface:   { label: "Tekanan",               sub: "",                                     hero: false },
    storm_potential:    { label: "CAPE",                  sub: "Energi badai",                         hero: false },
    cin_surface:        { label: "CIN",                   sub: "Penahan awan",                         hero: false },
    wind_power:         { label: "Estimasi energi angin", sub: "Potensi daya turbin · " + wpHead,      hero: true }
  };

  function parseModelInfo(opt) {
    const val = (opt.value || "").trim().toLowerCase();
    const raw = (opt.textContent || "").trim();
    const kmMatch = raw.match(/(\d+\s*km)/i);
    const res = kmMatch ? kmMatch[1].replace(/\s+/g, " ") : "";
    if (val === "gfs" || /gfs/i.test(raw)) {
      return { id: "gfs", name: "GFS", short: "GFS", sub: res ? "NOAA · " + res : "NOAA" };
    }
    if (val === "ecmwf" || /ecmwf/i.test(raw)) {
      return { id: "ecmwf", name: "ECMWF", short: "ECMWF", sub: res ? "IFS · " + res : "IFS Open" };
    }
    const parts = raw.split(/\s*[-–—]\s*/);
    const nm = parts[0] || val.toUpperCase() || "Model";
    return { id: val || "other", name: nm, short: nm.slice(0, 5).toUpperCase(), sub: parts.slice(1).join(" · ") || res };
  }

  function init() {
    const rel = document.querySelector(".rel.rel--kiri");
    const sisiModel = document.getElementById("sisi-model");
    const sisiParam = document.getElementById("sisi-param");
    if (!rel || !sisiModel || !sisiParam || rel.dataset.ccBentoInit === "1") return;
    rel.dataset.ccBentoInit = "1";
    rel.classList.add("cc-bento");

    // 1. Floating tooltip untuk mode rail ikon tipis
    let tip = document.getElementById("cc-bento-tip");
    if (!tip) {
      tip = document.createElement("div");
      tip.id = "cc-bento-tip";
      tip.innerHTML = '<div class="ct-title"></div><div class="ct-sub"></div>';
      document.body.appendChild(tip);
    }
    const tipTitle = tip.querySelector(".ct-title");
    const tipSub = tip.querySelector(".ct-sub");

    function showTip(el, title, sub) {
      if (!rel.classList.contains("cc-bento-collapsed")) return;
      const rect = el.getBoundingClientRect();
      tipTitle.textContent = title || "";
      tipSub.textContent = sub || "";
      tipSub.style.display = sub ? "block" : "none";
      tip.style.left = Math.round(rect.right + 10) + "px";
      tip.style.top = Math.round(rect.top + rect.height / 2 - 16) + "px";
      tip.classList.add("show");
    }
    function hideTip() {
      tip.classList.remove("show");
    }

    // 2. Bangun blok SUMBER DATA (1-klik GFS / ECMWF) di #sisi-model
    const selectsPanel = sisiModel.querySelector(".panel.selects");
    const fieldEl = selectsPanel ? selectsPanel.querySelector(".field") : null;
    const modelSelect = document.getElementById("model-select");
    let modelCardsWrap = null;

    if (selectsPanel && modelSelect) {
      const mLbl = document.createElement("div");
      mLbl.className = "cc-bento-sec-lbl";
      mLbl.textContent = "Sumber data";
      selectsPanel.insertBefore(mLbl, selectsPanel.firstChild);

      modelCardsWrap = document.createElement("div");
      modelCardsWrap.className = "cc-bento-models";
      modelCardsWrap.setAttribute("role", "radiogroup");
      modelCardsWrap.setAttribute("aria-label", "Pilih sumber data model cuaca");
      if (fieldEl) fieldEl.after(modelCardsWrap);
      else selectsPanel.appendChild(modelCardsWrap);

      const renderModelCards = () => {
        const opts = Array.from(modelSelect.options || []);
        modelCardsWrap.innerHTML = "";
        if (!opts.length) {
          // Placeholder sementara sebelum app.js mengisi <option>
          const fallback = [
            { value: "gfs", textContent: "NOAA/NCEP GFS - 28 km" },
            { value: "ecmwf", textContent: "ECMWF IFS Open Data - 25 km" }
          ];
          const cur = (new URLSearchParams(location.search).get("model") || "gfs").toLowerCase();
          fallback.forEach((f) => {
            const info = parseModelInfo(f);
            const b = document.createElement("button");
            b.type = "button";
            b.className = "cc-model-card" + (f.value === cur ? " active" : "");
            b.dataset.modelId = info.id;
            b.disabled = true;
            b.innerHTML =
              '<span class="cc-model-top"><span class="cc-model-dot"></span><span class="cc-model-name">' + info.name + '</span></span>' +
              '<span class="cc-model-sub">' + info.sub + '</span>';
            modelCardsWrap.appendChild(b);
          });
          return;
        }

        const activeVal = modelSelect.value;
        opts.forEach((opt) => {
          const info = parseModelInfo(opt);
          const b = document.createElement("button");
          b.type = "button";
          b.className = "cc-model-card" + (opt.value === activeVal ? " active" : "");
          b.dataset.modelId = info.id;
          b.dataset.modelVal = opt.value;
          b.setAttribute("role", "radio");
          b.setAttribute("aria-checked", opt.value === activeVal ? "true" : "false");
          b.innerHTML =
            '<span class="cc-model-top"><span class="cc-model-dot"></span><span class="cc-model-name">' + info.name + '</span></span>' +
            '<span class="cc-model-sub">' + info.sub + '</span>';
          b.addEventListener("click", () => {
            if (modelSelect.value === opt.value) return;
            modelSelect.value = opt.value;
            modelSelect.dispatchEvent(new Event("change", { bubbles: true }));
          });
          b.addEventListener("mouseenter", () => showTip(b, info.name, info.sub));
          b.addEventListener("mouseleave", hideTip);
          modelCardsWrap.appendChild(b);
        });
      };

      renderModelCards();
      modelSelect.addEventListener("change", renderModelCards);
      const obs = new MutationObserver(renderModelCards);
      obs.observe(modelSelect, { childList: true, attributes: true, subtree: true });
    }

    // 3. Header DATA CUACA & dekorasi 10 kartu Bento
    const layerBar = sisiParam.querySelector(".layer-bar");
    const layersPanel = sisiParam.querySelector(".panel.layers");
    if (layerBar && layersPanel) {
      const pLbl = document.createElement("div");
      pLbl.className = "cc-bento-sec-lbl cc-bento-sec-lbl--param";
      pLbl.textContent = "Data cuaca · 10 parameter";
      layerBar.insertBefore(pLbl, layersPanel);

      const btns = Array.from(layersPanel.querySelectorAll(".layer-btn[data-layer]"));
      btns.forEach((btn) => {
        const key = btn.getAttribute("data-layer");
        const meta = PARAM_META[key];
        const lmeta = LEGENDS_META[key];
        if (!meta) return;

        if (meta.hero) btn.classList.add("bento-hero");

        const lbTxt = btn.querySelector(".lb-txt");
        if (lbTxt) {
          lbTxt.textContent = meta.label;
          if (key === "wind_power") {
            btn.setAttribute("data-tip", "Estimasi energi angin (DIMON DM-1500, " + wpHead + ")");
          }
          const wrap = document.createElement("span");
          wrap.className = "bento-txtwrap";
          if (meta.sub) wrap.setAttribute("data-sub", meta.sub);
          lbTxt.parentNode.insertBefore(wrap, lbTxt);
          wrap.appendChild(lbTxt);
        }

        const ico = document.createElement("span");
        ico.className = "bento-ico";
        ico.setAttribute("aria-hidden", "true");
        ico.innerHTML = ICONS[key] || "";
        btn.insertBefore(ico, btn.firstChild);

        const bar = document.createElement("span");
        bar.className = "bento-bar";
        bar.setAttribute("aria-hidden", "true");
        if (lmeta && lmeta.gradient) bar.style.background = lmeta.gradient;
        btn.appendChild(bar);

        const subForTip = meta.sub || (lmeta && lmeta.head ? "Satuan: " + lmeta.head : "");
        btn.addEventListener("mouseenter", () => showTip(btn, meta.label, subForTip));
        btn.addEventListener("mouseleave", hideTip);
        btn.addEventListener("focus", () => showTip(btn, meta.label, subForTip));
        btn.addEventListener("blur", hideTip);
      });
    }

    // 4. Tombol Lipat ke Ikon Tipis (desktop)
    const collapseBtn = document.createElement("button");
    collapseBtn.type = "button";
    collapseBtn.className = "cc-bento-collapse";
    collapseBtn.id = "cc-bento-collapse";
    collapseBtn.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>' +
      '<span>Lipat ke ikon tipis</span>';

    function setCollapsed(val) {
      rel.classList.toggle("cc-bento-collapsed", val);
      collapseBtn.setAttribute("aria-expanded", val ? "false" : "true");
      collapseBtn.setAttribute("title", val ? "Perluas panel" : "Lipat ke ikon tipis");
      if (!val) hideTip();
      try { localStorage.setItem("cc_bento_collapsed", val ? "1" : "0"); } catch (_) {}
    }

    collapseBtn.addEventListener("click", () => {
      setCollapsed(!rel.classList.contains("cc-bento-collapsed"));
    });
    collapseBtn.addEventListener("mouseenter", () => showTip(collapseBtn, "Perluas panel", ""));
    collapseBtn.addEventListener("mouseleave", hideTip);
    rel.appendChild(collapseBtn);
    rel.addEventListener("scroll", hideTip, { passive: true });

    try {
      if (window.innerWidth >= 768 && localStorage.getItem("cc_bento_collapsed") === "1") {
        setCollapsed(true);
      }
    } catch (_) {}
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
