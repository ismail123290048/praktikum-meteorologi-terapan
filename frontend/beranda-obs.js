/* Cakrawala Cuaca — Beranda editorial terang, 2 kolom dengan peta SHP asli */
(function () {
  "use strict";

  const MAP_SVG_SRC = "img/peta-indonesia-clean.svg?v=20261222-nat2";

  function init() {
    document.body.classList.remove("cc-wm-off");

    document.querySelectorAll(
      "#cc-wm-toggle, .cc-wm-toggle, .cc-wm-canvas, .cc-wm-rose-wrap, .cc-hero-eyebrow, .cc-hero-foot, .cc-wm-svg-wrap, .cc-nat-map-wrap"
    ).forEach((el) => el.remove());

    const intro = document.querySelector("main.wrap > section.intro") || document.querySelector("section.intro");
    if (!intro) return;

    // Ambil elemen inti terlepas dari struktur wrapper versi sebelumnya
    const h1 = intro.querySelector("h1");
    const desc = intro.querySelector('p[data-i18n="heroDesc"], p');
    const actions = intro.querySelector(".actions");
    const spec = intro.querySelector("aside.spec-box");

    // Kelompokkan pasangan <dt>+<dd> agar tetap 4 kolom rapi tanpa merusak data-i18n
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

    // Bangun ulang struktur 2 kolom bersih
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
    mapCol.setAttribute("aria-hidden", "true");
    mapCol.innerHTML = `<img class="cc-ed-map-img" src="${MAP_SVG_SRC}" alt="" aria-hidden="true" decoding="async" />`;

    grid.appendChild(copyCol);
    grid.appendChild(mapCol);
    inner.appendChild(grid);
    if (spec) inner.appendChild(spec);

    intro.innerHTML = "";
    intro.appendChild(inner);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
