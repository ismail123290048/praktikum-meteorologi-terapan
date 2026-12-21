/* Cakrawala Cuaca — Beranda natural (peta SHP tenang, tanpa ornamen HUD) */
(function () {
  "use strict";

  const MAP_SVG_SRC = "img/peta-indonesia-wm.svg?v=20261222-shp1";

  function init() {
    document.body.classList.remove("cc-wm-off");

    // Hapus elemen ornamen/toggle lama jika masih tersisa di DOM
    document.querySelectorAll(
      "#cc-wm-toggle, .cc-wm-toggle, .cc-wm-canvas, .cc-wm-rose-wrap, .cc-hero-eyebrow, .cc-hero-foot, .cc-wm-svg-wrap"
    ).forEach((el) => el.remove());

    const intro = document.querySelector("main.wrap > section.intro") || document.querySelector("section.intro");
    if (!intro) return;

    // Jika sebelumnya sempat dibungkus .cc-hero-inner oleh skrip v4, kembalikan ke struktur asal
    const oldInner = intro.querySelector(":scope > .cc-hero-inner");
    if (oldInner) {
      const h1 = oldInner.querySelector("h1");
      const desc = oldInner.querySelector('p[data-i18n="heroDesc"], p');
      const actions = oldInner.querySelector(".actions");
      const spec = oldInner.querySelector("aside.spec-box");
      const textCol = document.createElement("div");
      if (h1) textCol.appendChild(h1);
      if (desc) textCol.appendChild(desc);
      if (actions) textCol.appendChild(actions);
      oldInner.replaceWith(textCol);
      if (spec) intro.appendChild(spec);
    }

    // Kelompokkan pasangan <dt>+<dd> menjadi 4 sel datar (tanpa mengubah atribut data-i18n)
    const dl = intro.querySelector("aside.spec-box dl.spec-list");
    if (dl && !dl.querySelector(".cc-nat-meta-item")) {
      const pairs = Array.from(dl.children).filter((el) => el.tagName === "DT" || el.tagName === "DD");
      if (pairs.length >= 2) {
        const frag = document.createDocumentFragment();
        for (let i = 0; i < pairs.length; i += 2) {
          const item = document.createElement("div");
          item.className = "cc-nat-meta-item";
          item.appendChild(pairs[i]);
          if (pairs[i + 1]) item.appendChild(pairs[i + 1]);
          frag.appendChild(item);
        }
        dl.innerHTML = "";
        dl.appendChild(frag);
      }
    }

    // Pasang peta Indonesia asli (SHP Dukcapil) sebagai latar belakang tenang
    if (!intro.querySelector(":scope > .cc-nat-map-wrap")) {
      const wrap = document.createElement("div");
      wrap.className = "cc-nat-map-wrap";
      wrap.setAttribute("aria-hidden", "true");
      wrap.innerHTML = `<img class="cc-wm-map-img" src="${MAP_SVG_SRC}" alt="" aria-hidden="true" decoding="async" />`;
      intro.insertBefore(wrap, intro.firstChild);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
