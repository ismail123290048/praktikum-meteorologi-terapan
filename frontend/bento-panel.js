/* Cakrawala Cuaca — Flat Instrument Layer List
 * Non-destruktif terhadap #model-select, .layer-btn[data-layer], dan app.js
 */
(function () {
  "use strict";

  const UNITS = {"rain_surface": "mm", "rain_accum_surface": "mm/hari", "wind_surface": "kt", "temp_surface": "°C", "cloud_surface": "%", "humidity_surface": "%", "pressure_surface": "hPa", "storm_potential": "J/kg", "cin_surface": "J/kg", "wind_power": "W"};

  // Ikon turbin angin 3 bilah airfoil (rotasi 30/150/270 deg, hub berlubang transparan)
  const TURBINE_SVG =
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
      '<g transform="translate(1.85 0)">' +
        '<path d="M11.70 11.55L12.70 11.55L13.35 21.80L11.05 21.80Z"/>' +
        '<path d="M12.82 7.82L12.72 5.93L14.71 3.93L16.30 2.50L15.40 4.55L14.24 7.03L13.43 8.17Z"/>' +
        '<path d="M13.43 11.03L15.11 11.89L15.86 14.61L16.30 16.70L14.97 14.90L13.41 12.65L12.82 11.38Z"/>' +
        '<path d="M10.35 9.95L8.76 10.98L6.03 10.26L4.00 9.60L6.22 9.35L8.95 9.12L10.35 9.25Z"/>' +
        '<path fill-rule="evenodd" d="M12.2 8.25A1.35 1.35 0 1 0 12.2 10.95A1.35 1.35 0 1 0 12.2 8.25ZM12.2 9.05A0.55 0.55 0 1 1 12.2 10.15A0.55 0.55 0 1 1 12.2 9.05Z"/>' +
      '</g>' +
    '</svg>';

  const PARAM_META = {
    rain_surface:       { label: "Hujan",                 sub: "" },
    rain_accum_surface: { label: "Hujan 24 jam",          sub: "" },
    wind_surface:       { label: "Angin",                 sub: "" },
    temp_surface:       { label: "Suhu",                  sub: "" },
    cloud_surface:      { label: "Awan",                  sub: "" },
    humidity_surface:   { label: "Kelembapan",            sub: "" },
    pressure_surface:   { label: "Tekanan",               sub: "" },
    storm_potential:    { label: "CAPE",                  sub: "Energi badai" },
    cin_surface:        { label: "CIN",                   sub: "Penahan awan" },
    wind_power:         { label: "Estimasi energi angin", sub: "" }
  };

  function parseModelInfo(opt) {
    const val = (opt.value || "").trim().toLowerCase();
    const raw = (opt.textContent || "").trim();
    const kmMatch = raw.match(/(\d+)\s*km/i);
    const res = kmMatch ? kmMatch[1] + "km" : "";
    if (val === "gfs" || /gfs/i.test(raw)) {
      return { id: "gfs", name: "GFS", sub: res };
    }
    if (val === "ecmwf" || /ecmwf/i.test(raw)) {
      return { id: "ecmwf", name: "ECMWF", sub: res };
    }
    const parts = raw.split(/\s*[-–—]\s*/);
    const nm = parts[0] || val.toUpperCase() || "Model";
    return { id: val || "other", name: nm, sub: res };
  }

  function init() {
    const rel = document.querySelector(".rel.rel--kiri");
    const sisiModel = document.getElementById("sisi-model");
    const sisiParam = document.getElementById("sisi-param");
    if (!rel || !sisiModel || !sisiParam || rel.dataset.ccBentoInit === "1") return;
    rel.dataset.ccBentoInit = "1";
    rel.classList.add("cc-bento");

    // 1. Tooltip saat dilipat tipis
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
      tip.style.left = Math.round(rect.right + 8) + "px";
      tip.style.top = Math.round(rect.top + rect.height / 2 - 14) + "px";
      tip.classList.add("show");
    }
    function hideTip() { tip.classList.remove("show"); }

    // 2. Tombol lipat kecil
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

    // 3. Bar atas rata: tab GFS / ECMWF + tombol lipat
    const selectsPanel = sisiModel.querySelector(".panel.selects");
    const fieldEl = selectsPanel ? selectsPanel.querySelector(".field") : null;
    const modelSelect = document.getElementById("model-select");

    if (selectsPanel && modelSelect) {
      const bar = document.createElement("div");
      bar.className = "cc-model-bar";

      const modelCardsWrap = document.createElement("div");
      modelCardsWrap.className = "cc-bento-models";
      modelCardsWrap.setAttribute("role", "radiogroup");
      modelCardsWrap.setAttribute("aria-label", "Pilih model cuaca");

      bar.appendChild(modelCardsWrap);
      bar.appendChild(collapseBtn);
      if (fieldEl) fieldEl.after(bar);
      else selectsPanel.appendChild(bar);

      let lastSig = "";
      const renderModelTabs = () => {
        const opts = Array.from(modelSelect.options || []);
        const activeVal = modelSelect.value;
        const sig = opts.map((o) => o.value + ":" + o.textContent).join("|") + "#" + activeVal;
        if (sig === lastSig) return;
        lastSig = sig;

        modelCardsWrap.innerHTML = "";
        const source = opts.length
          ? opts
          : [
              { value: "gfs", textContent: "NOAA/NCEP GFS - 28 km" },
              { value: "ecmwf", textContent: "ECMWF IFS Open Data - 25 km" }
            ];
        const fallbackActive = (new URLSearchParams(location.search).get("model") || "gfs").toLowerCase();

        source.forEach((opt) => {
          const info = parseModelInfo(opt);
          const isActive = opts.length ? opt.value === activeVal : opt.value === fallbackActive;
          const b = document.createElement("button");
          b.type = "button";
          b.className = "cc-model-card" + (isActive ? " active" : "");
          b.dataset.modelId = info.id;
          b.setAttribute("role", "radio");
          b.setAttribute("aria-checked", isActive ? "true" : "false");
          if (!opts.length) b.disabled = true;
          b.innerHTML =
            '<span class="cc-model-name">' + info.name + '</span>' +
            (info.sub ? '<span class="cc-model-sub">' + info.sub + '</span>' : '');
          b.addEventListener("click", () => {
            if (!opts.length || modelSelect.value === opt.value) return;
            modelSelect.value = opt.value;
            modelSelect.dispatchEvent(new Event("change", { bubbles: true }));
          });
          b.addEventListener("mouseenter", () => showTip(b, info.name + (info.sub ? " · " + info.sub : ""), ""));
          b.addEventListener("mouseleave", hideTip);
          modelCardsWrap.appendChild(b);
        });
      };

      renderModelTabs();
      modelSelect.addEventListener("change", renderModelTabs);
      new MutationObserver(renderModelTabs).observe(modelSelect, { childList: true, attributes: true, subtree: true });
    } else {
      rel.appendChild(collapseBtn);
    }

    // 4. Rapikan 10 baris parameter: label, keterangan CAPE/CIN, satuan kanan, & ikon turbin SVG
    const layersPanel = sisiParam.querySelector(".panel.layers");
    if (layersPanel) {
      Array.from(layersPanel.querySelectorAll(".layer-btn[data-layer]")).forEach((btn) => {
        const key = btn.getAttribute("data-layer");
        const meta = PARAM_META[key];
        if (!meta) return;

        const lbTxt = btn.querySelector(".lb-txt");
        if (lbTxt) {
          lbTxt.textContent = meta.label;
          if (meta.sub) {
            const subEl = document.createElement("span");
            subEl.className = "cc-sub";
            subEl.textContent = meta.sub;
            lbTxt.after(subEl);
          }
        }

        if (key === "wind_power") {
          const ico = document.createElement("span");
          ico.className = "cc-turbine-ico";
          ico.setAttribute("aria-hidden", "true");
          ico.innerHTML = TURBINE_SVG;
          btn.insertBefore(ico, btn.firstChild);
          btn.setAttribute("data-tip", "Estimasi energi angin (DIMON DM-1500, " + (UNITS[key] || "W") + ")");
        }

        const unitTxt = UNITS[key];
        if (unitTxt) {
          const u = document.createElement("span");
          u.className = "cc-unit";
          u.textContent = unitTxt;
          btn.appendChild(u);
        }

        const subTip = meta.sub
          ? meta.sub + (unitTxt ? " · " + unitTxt : "")
          : (unitTxt || "");
        btn.addEventListener("mouseenter", () => showTip(btn, meta.label, subTip));
        btn.addEventListener("mouseleave", hideTip);
        btn.addEventListener("focus", () => showTip(btn, meta.label, subTip));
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
