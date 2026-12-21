/* Cakrawala Cuaca — Matte Instrument Deck (Panel Kiri)
 * Sinkron otomatis dengan #model-select & .layer-btn[data-layer] bawaan app.js
 */
(function () {
  "use strict";

  const LEGENDS_META = {"rain_surface": {"head": "mm", "gradient": "linear-gradient(90deg, #14378f, #2360c8, #22a5e0, #23d3c0, #35c84a, #8ed82a, #ead821, #f5a91e, #f2701c, #e42320, #e33bbf, #8a29c8)"}, "rain_accum_surface": {"head": "mm/hari", "gradient": "linear-gradient(90deg, #14378f, #2360c8, #22a5e0, #23d3c0, #35c84a, #8ed82a, #ead821, #f5a91e, #f2701c, #e42320, #e33bbf, #8a29c8)"}, "wind_surface": {"head": "KNOTS", "gradient": "linear-gradient(90deg, #2b83ba, #5aa8cf, #abdda4, #66bd63, #d9ef8b, #fee08b, #fdae61, #f46d43, #d73027, #a50026)"}, "temp_surface": {"head": "°C", "gradient": "linear-gradient(90deg, #2450b4, #4a97dc, #cfe4f2, #ffe08a, #fbaa4a, #ee7233, #d43325, #7d0d1a)"}, "cloud_surface": {"head": "%", "gradient": "linear-gradient(90deg, rgba(255,255,255,0.08), #f9dc5c, #fcac1c, #f4802a, #e05a41, #c2415c, #9c3273, #75248a, #4f1e8c, #2e1c7d, #0f1a5e)"}, "humidity_surface": {"head": "%", "gradient": "linear-gradient(90deg, #7a450a, #b9843a, #88b055, #359a86, #216bb0, #123f86)"}, "pressure_surface": {"head": "hPa", "gradient": "linear-gradient(90deg, #5e3c99, #356bc4, #7dc8d8, #f0f0e0, #f4c060, #e05a3a)"}, "storm_potential": {"head": "CAPE, J/kg", "gradient": "linear-gradient(90deg, #2f9e7a, #5ac86a, #ead821, #f5a91e, #e42320, #8a29c8)"}, "cin_surface": {"head": "CIN, J/kg", "gradient": "linear-gradient(90deg, #5ac86a, #ead821, #f5a91e, #e42320, #8a29c8, #4a0d67)"}, "wind_power": {"head": "Daya Turbin, W", "gradient": "linear-gradient(90deg, #2b83ba, #23d3c0, #5ac86a, #ead821, #f5a91e, #e42320, #8a29c8)"}};

  const ICONS = {
    rain_surface: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 14.5A3.5 3.5 0 0 1 8 11h.15A4.8 4.8 0 0 1 17 9.6a3.4 3.4 0 0 1 .9 6.6"/><path d="M8.5 17.5l-1 2.8M12 17.5l-1 2.8M15.5 17.5l-1 2.8"/></svg>',
    rain_accum_surface: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5c-3.7 4.8-5.8 7.9-5.8 10.7a5.8 5.8 0 0 0 11.6 0c0-2.8-2.1-5.9-5.8-10.7z"/></svg>',
    wind_surface: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h10.8a2.3 2.3 0 1 0-2-3.4"/><path d="M3 13h14.8a2.3 2.3 0 1 1-2 3.4"/><path d="M3 17h7.5"/></svg>',
    temp_surface: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14 14.76V5a2 2 0 1 0-4 0v9.76a4 4 0 1 0 4 0z"/><path d="M12 10.5v5.5"/></svg>',
    cloud_surface: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18h9.8a3.9 3.9 0 0 0 .8-7.7A5.4 5.4 0 0 0 7.2 8.7 3.7 3.7 0 0 0 7 18z"/></svg>',
    humidity_surface: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="7.5" r="2.2"/><circle cx="16.5" cy="16.5" r="2.2"/><path d="M17.5 6.5l-11 11"/></svg>',
    pressure_surface: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="7.8"/><path d="M12 12l3.8-3.3"/><circle cx="12" cy="12" r="1.1" fill="currentColor"/></svg>',
    storm_potential: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M13 3L5.5 13h5.4l-1.1 8L18.5 10.5h-5.4L13 3z"/></svg>',
    cin_surface: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5.2h14"/><path d="M6.2 8.6h11.6L12 18.8 6.2 8.6z"/></svg>',
    wind_power: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 11.5V20"/><path d="M8.6 20h6.8"/><path d="M12 11.5V4.4"/><path d="M12 11.5l-6.1 3.5"/><path d="M12 11.5l6.1 3.5"/><circle cx="12" cy="11.5" r="1.5" fill="currentColor"/></svg>'
  };

  const PARAM_META = {
    rain_surface:       { label: "Hujan",                 sub: "Curah hujan · mm", hero: true },
    rain_accum_surface: { label: "Hujan 24 jam",          sub: "",                hero: false },
    wind_surface:       { label: "Angin",                 sub: "",                hero: false },
    temp_surface:       { label: "Suhu",                  sub: "",                hero: false },
    cloud_surface:      { label: "Awan",                  sub: "",                hero: false },
    humidity_surface:   { label: "Kelembapan",            sub: "",                hero: false },
    pressure_surface:   { label: "Tekanan",               sub: "",                hero: false },
    storm_potential:    { label: "CAPE",                  sub: "Energi badai",    hero: false },
    cin_surface:        { label: "CIN",                   sub: "Penahan awan",    hero: false },
    wind_power:         { label: "Estimasi energi angin", sub: "Daya Turbin, W",   hero: true }
  };

  function parseModelInfo(opt) {
    const val = (opt.value || "").trim().toLowerCase();
    const raw = (opt.textContent || "").trim();
    const kmMatch = raw.match(/(\d+\s*km)/i);
    const res = kmMatch ? kmMatch[1].replace(/\s+/g, " ") : "";
    if (val === "gfs" || /gfs/i.test(raw)) {
      return { id: "gfs", name: "GFS", sub: res ? "· " + res : "" };
    }
    if (val === "ecmwf" || /ecmwf/i.test(raw)) {
      return { id: "ecmwf", name: "ECMWF", sub: res ? "· " + res : "" };
    }
    const parts = raw.split(/\s*[-–—]\s*/);
    const nm = parts[0] || val.toUpperCase() || "Model";
    return { id: val || "other", name: nm, sub: res ? "· " + res : "" };
  }

  function init() {
    const rel = document.querySelector(".rel.rel--kiri");
    const sisiModel = document.getElementById("sisi-model");
    const sisiParam = document.getElementById("sisi-param");
    if (!rel || !sisiModel || !sisiParam || rel.dataset.ccBentoInit === "1") return;
    rel.dataset.ccBentoInit = "1";
    rel.classList.add("cc-bento");

    // 1. Tooltip saat dilipat jadi rail ikon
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
      tip.style.top = Math.round(rect.top + rect.height / 2 - 15) + "px";
      tip.classList.add("show");
    }
    function hideTip() { tip.classList.remove("show"); }

    // 2. Tombol lipat kecil (ditempatkan di header baris Model)
    const collapseBtn = document.createElement("button");
    collapseBtn.type = "button";
    collapseBtn.className = "cc-bento-collapse";
    collapseBtn.id = "cc-bento-collapse";
    collapseBtn.setAttribute("aria-label", "Lipat panel");
    collapseBtn.setAttribute("title", "Lipat panel");
    collapseBtn.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>';

    function setCollapsed(val) {
      rel.classList.toggle("cc-bento-collapsed", val);
      collapseBtn.setAttribute("aria-expanded", val ? "false" : "true");
      collapseBtn.setAttribute("title", val ? "Perluas panel" : "Lipat panel");
      if (!val) hideTip();
      try { localStorage.setItem("cc_bento_collapsed", val ? "1" : "0"); } catch (_) {}
    }

    collapseBtn.addEventListener("click", () => {
      setCollapsed(!rel.classList.contains("cc-bento-collapsed"));
    });
    collapseBtn.addEventListener("mouseenter", () => showTip(collapseBtn, "Perluas panel", ""));
    collapseBtn.addEventListener("mouseleave", hideTip);

    // 3. Header "Model" + Segmented Control 1 klik
    const selectsPanel = sisiModel.querySelector(".panel.selects");
    const fieldEl = selectsPanel ? selectsPanel.querySelector(".field") : null;
    const modelSelect = document.getElementById("model-select");

    if (selectsPanel && modelSelect) {
      const head = document.createElement("div");
      head.className = "cc-bento-head";
      const mLbl = document.createElement("div");
      mLbl.className = "cc-bento-sec-lbl";
      mLbl.textContent = "Model";
      head.appendChild(mLbl);
      head.appendChild(collapseBtn);
      selectsPanel.insertBefore(head, selectsPanel.firstChild);

      const modelCardsWrap = document.createElement("div");
      modelCardsWrap.className = "cc-bento-models";
      modelCardsWrap.setAttribute("role", "radiogroup");
      modelCardsWrap.setAttribute("aria-label", "Pilih model cuaca");
      if (fieldEl) fieldEl.after(modelCardsWrap);
      else selectsPanel.appendChild(modelCardsWrap);

      let lastSig = "";
      const renderModelCards = () => {
        const opts = Array.from(modelSelect.options || []);
        const activeVal = modelSelect.value;
        const sig = opts.map((o) => o.value + ":" + o.textContent).join("|") + "#" + activeVal;
        if (sig === lastSig) return;
        lastSig = sig;

        modelCardsWrap.innerHTML = "";
        if (!opts.length) {
          const cur = (new URLSearchParams(location.search).get("model") || "gfs").toLowerCase();
          [
            { value: "gfs", textContent: "NOAA/NCEP GFS - 28 km" },
            { value: "ecmwf", textContent: "ECMWF IFS Open Data - 25 km" }
          ].forEach((f) => {
            const info = parseModelInfo(f);
            const b = document.createElement("button");
            b.type = "button";
            b.className = "cc-model-card" + (f.value === cur ? " active" : "");
            b.disabled = true;
            b.innerHTML =
              '<span class="cc-model-name">' + info.name + '</span>' +
              (info.sub ? '<span class="cc-model-sub">' + info.sub + '</span>' : '');
            modelCardsWrap.appendChild(b);
          });
          return;
        }

        opts.forEach((opt) => {
          const info = parseModelInfo(opt);
          const b = document.createElement("button");
          b.type = "button";
          b.className = "cc-model-card" + (opt.value === activeVal ? " active" : "");
          b.dataset.modelId = info.id;
          b.setAttribute("role", "radio");
          b.setAttribute("aria-checked", opt.value === activeVal ? "true" : "false");
          b.innerHTML =
            '<span class="cc-model-name">' + info.name + '</span>' +
            (info.sub ? '<span class="cc-model-sub">' + info.sub + '</span>' : '');
          b.addEventListener("click", () => {
            if (modelSelect.value === opt.value) return;
            modelSelect.value = opt.value;
            modelSelect.dispatchEvent(new Event("change", { bubbles: true }));
          });
          b.addEventListener("mouseenter", () => showTip(b, info.name + (info.sub ? " " + info.sub : ""), ""));
          b.addEventListener("mouseleave", hideTip);
          modelCardsWrap.appendChild(b);
        });
      };

      renderModelCards();
      modelSelect.addEventListener("change", renderModelCards);
      new MutationObserver(renderModelCards).observe(modelSelect, { childList: true, attributes: true, subtree: true });
    } else {
      rel.appendChild(collapseBtn);
    }

    // 4. Header "Parameter" + 10 kartu dengan gradasi asli penuh
    const layerBar = sisiParam.querySelector(".layer-bar");
    const layersPanel = sisiParam.querySelector(".panel.layers");
    if (layerBar && layersPanel) {
      const pLbl = document.createElement("div");
      pLbl.className = "cc-bento-sec-lbl cc-bento-sec-lbl--param";
      pLbl.textContent = "Parameter";
      layerBar.insertBefore(pLbl, layersPanel);

      Array.from(layersPanel.querySelectorAll(".layer-btn[data-layer]")).forEach((btn) => {
        const key = btn.getAttribute("data-layer");
        const meta = PARAM_META[key];
        const lmeta = LEGENDS_META[key];
        if (!meta) return;

        if (meta.hero) btn.classList.add("bento-hero");

        const lbTxt = btn.querySelector(".lb-txt");
        if (lbTxt) {
          lbTxt.textContent = meta.label;
          if (key === "wind_power") {
            btn.setAttribute("data-tip", "Estimasi energi angin (" + (meta.sub || "DIMON DM-1500") + ")");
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

        const subForTip = meta.sub || (lmeta && lmeta.head ? lmeta.head : "");
        btn.addEventListener("mouseenter", () => showTip(btn, meta.label, subForTip));
        btn.addEventListener("mouseleave", hideTip);
        btn.addEventListener("focus", () => showTip(btn, meta.label, subForTip));
        btn.addEventListener("blur", hideTip);
      });
    }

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
