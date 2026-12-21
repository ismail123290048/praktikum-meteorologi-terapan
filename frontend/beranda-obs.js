/* Cakrawala Cuaca — Beranda Observatorium Maritim
 * Non-destruktif terhadap seluruh script i18n, alerts.json, dan splash bawaan index.html
 */
(function () {
  "use strict";

  const WM_STORAGE_KEY = "cc_hero_wm_enabled";

  function buildWatermarkSVG() {
    // Koordinat kepulauan Indonesia (lon 93..143, lat +11.5..-15.5) diproyeksikan ke 1440x820
    const islands = []; // diganti peta asli img/peta-indonesia-wm.svg

    // Generator 8 simbol wind barb WMO (x, y, arah asal angin deg, knot)
    function windBarb(x, y, degFrom, kt) {
      const len = 30;
      const rad = (degFrom - 90) * Math.PI / 180;
      const dx = Math.cos(rad);
      const dy = Math.sin(rad);
      const ex = x + dx * len;
      const ey = y + dy * len;
      // Normal mengarah ke kanan (belahan utara) / kiri (sisi estetika teknis)
      const nx = -dy;
      const ny = dx;
      let d = `M${x.toFixed(1)} ${y.toFixed(1)}L${ex.toFixed(1)} ${ey.toFixed(1)}`;
      let rem = kt;
      let offset = 0;
      while (rem >= 10) {
        const bx = ex - dx * offset;
        const by = ey - dy * offset;
        const tx = bx + nx * 10 + dx * 3.5;
        const ty = by + ny * 10 + dy * 3.5;
        d += `M${bx.toFixed(1)} ${by.toFixed(1)}L${tx.toFixed(1)} ${ty.toFixed(1)}`;
        offset += 5.5;
        rem -= 10;
      }
      if (rem >= 5) {
        const bx = ex - dx * (offset || 4);
        const by = ey - dy * (offset || 4);
        const tx = bx + nx * 5.8 + dx * 2;
        const ty = by + ny * 5.8 + dy * 2;
        d += `M${bx.toFixed(1)} ${by.toFixed(1)}L${tx.toFixed(1)} ${ty.toFixed(1)}`;
      }
      return `<g class="wm-barb"><circle cx="${x}" cy="${y}" r="2.2" fill="none"/><path d="${d}"/></g>`;
    }

    // Mawar angin 16 arah
    let roseTicks = "";
    for (let i = 0; i < 16; i++) {
      const ang = i * 22.5 * Math.PI / 180;
      const rIn = i % 4 === 0 ? 12 : (i % 2 === 0 ? 52 : 60);
      const rOut = i % 4 === 0 ? 74 : (i % 2 === 0 ? 70 : 66);
      const x1 = Math.sin(ang) * rIn;
      const y1 = -Math.cos(ang) * rIn;
      const x2 = Math.sin(ang) * rOut;
      const y2 = -Math.cos(ang) * rOut;
      roseTicks += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke-width="${i % 4 === 0 ? 1.1 : 0.7}"/>`;
    }

    // Graticule lon/lat (projek dari 93..143, +11.5..-15.5)
    const projX = (lon) => ((lon - 93) / 50 * 1440).toFixed(1);
    const projY = (lat) => ((11.5 - lat) / 27 * 820).toFixed(1);

    const lons = [[95, "95°BT"], [105, "105°BT"], [115, "115°BT"], [125, "125°BT"], [135, "135°BT"], [141, "141°BT"]];
    const lats = [[6, "6°LU"], [0, "0°"], [-5, "5°LS"], [-11, "11°LS"]];

    const lonLines = lons.map(([lo, lbl]) => {
      const x = projX(lo);
      const dash = lo === 141 ? ' stroke-dasharray="4 5"' : '';
      return `<line x1="${x}" y1="0" x2="${x}" y2="820"${dash}/><text x="${(+x + 5).toFixed(1)}" y="24">${lbl}</text>`;
    }).join("");

    const latLines = lats.map(([la, lbl]) => {
      const y = projY(la);
      const op = la === 0 ? ' stroke-opacity="0.22" stroke-dasharray="8 6"' : '';
      return `<line x1="0" y1="${y}" x2="1440" y2="${y}"${op}/><text x="14" y="${(+y - 6).toFixed(1)}">${lbl}</text>`;
    }).join("");

    const barbs = [
      windBarb(145, 420, 290, 15),
      windBarb(295, 220, 315, 20),
      windBarb(465, 515, 275, 15),
      windBarb(615, 495, 250, 20),
      windBarb(810, 690, 235, 15),
      windBarb(915, 365, 305, 10),
      windBarb(1090, 560, 260, 25),
      windBarb(1210, 280, 325, 15)
    ].join("");

    return `
      <svg viewBox="0 0 1440 820" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <pattern id="cc-rain-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(42)">
            <line x1="0" y1="0" x2="0" y2="8" stroke="#c3cfd9" stroke-width="0.9" stroke-opacity="0.16"/>
          </pattern>
        </defs>

        <!-- 1. Graticule Lintang/Bujur -->
        <g fill="#97a8b8" fill-opacity="0.34" stroke="#97a8b8" stroke-opacity="0.11" stroke-width="0.8" font-family="IBM Plex Mono, monospace" font-size="9.5" letter-spacing="0.06em">
          ${lonLines}
          ${latLines}
        </g>

        <!-- 2. Kontur Kepulauan Indonesia -->
        <g fill="#223e57" fill-opacity="0.30" stroke="#a6bacd" stroke-opacity="0.26" stroke-width="1.0" stroke-linejoin="round">
          ${islands.map((d) => `<path d="${d}"/>`).join("")}
        </g>

        <!-- 3. Hatching zona hujan konvektif -->
        <path d="M510 510 C560 475, 650 480, 685 520 C710 555, 665 605, 595 602 C530 599, 480 550, 510 510 Z"
              fill="url(#cc-rain-hatch)" stroke="#c3cfd9" stroke-opacity="0.13" stroke-width="0.8" stroke-dasharray="3 4"/>

        <!-- 4. Garis Isobar Tekanan Muka Laut (hPa) -->
        <g fill="none" stroke="#c3cfd9" stroke-opacity="0.16" stroke-width="1.0">
          <path d="M40 310 C220 260, 420 330, 610 290 C810 250, 990 190, 1210 240 C1320 265, 1390 250, 1440 235"/>
          <path d="M0 440 C190 400, 380 485, 575 455 C765 425, 955 360, 1140 430 C1280 480, 1380 470, 1440 455"/>
          <path d="M80 620 C275 565, 485 650, 695 625 C890 600, 1085 520, 1315 585"/>
          <ellipse cx="620" cy="525" rx="145" ry="72" stroke-opacity="0.20"/>
          <ellipse cx="620" cy="525" rx="88" ry="44" stroke-opacity="0.24"/>
          <ellipse cx="320" cy="705" rx="165" ry="62" stroke-opacity="0.14"/>
        </g>
        <g fill="#c3cfd9" fill-opacity="0.30" font-family="IBM Plex Mono, monospace" font-size="9.5" letter-spacing="0.06em">
          <text x="195" y="278">1010</text>
          <text x="920" y="220">1012</text>
          <text x="410" y="458">1008</text>
          <text x="1035" y="410">1010</text>
          <text x="605" y="486">1006 hPa</text>
          <text x="860" y="608">1014</text>
          <text x="613" y="532" font-size="22" font-weight="600" fill-opacity="0.22" font-family="IBM Plex Sans, sans-serif">L</text>
          <text x="310" y="712" font-size="22" font-weight="600" fill-opacity="0.20" font-family="IBM Plex Sans, sans-serif">H</text>
        </g>

        <!-- 5. Zona Konvergensi Intertropis / ITCZ -->
        <path d="M0 370 C190 345, 395 405, 625 368 C835 335, 1035 368, 1250 325 C1340 308, 1400 315, 1440 322"
              fill="none" stroke="#d4b170" stroke-opacity="0.22" stroke-width="1.2" stroke-dasharray="10 6"/>
        <text x="815" y="348" fill="#d4b170" fill-opacity="0.30" font-family="IBM Plex Mono, monospace" font-size="9" letter-spacing="0.14em">ITCZ</text>

        <!-- 6. 8 Simbol Wind Barb WMO -->
        <g stroke="#c3cfd9" stroke-opacity="0.26" stroke-width="1.1" stroke-linecap="round">
          ${barbs}
        </g>

        <!-- 7. Mawar Angin 16 Arah (kanan atas — berubah ID/EN) -->
        <g transform="translate(1248 168)" stroke="#c3cfd9" stroke-opacity="0.24" fill="none">
          <circle r="74" stroke-width="0.9"/>
          <circle r="52" stroke-width="0.6" stroke-dasharray="2 3"/>
          <circle r="12" stroke-width="0.8"/>
          ${roseTicks}
          <polygon points="0,-58 6,-12 0,-20 -6,-12" fill="#d4b170" fill-opacity="0.28" stroke="none"/>
          <polygon points="0,58 6,12 0,20 -6,12" fill="#c3cfd9" fill-opacity="0.18" stroke="none"/>
          <g fill="#c3cfd9" fill-opacity="0.38" stroke="none" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" text-anchor="middle">
            <text id="cc-rose-n" x="0" y="-82">U</text>
            <text id="cc-rose-e" x="86" y="4">T</text>
            <text id="cc-rose-s" x="0" y="92">S</text>
            <text id="cc-rose-w" x="-86" y="4">B</text>
          </g>
        </g>

        <!-- 8. Blueprint Skematik Turbin Angin DM-1500 (halus di sisi kanan tengah) -->
        <g transform="translate(1190 485) scale(0.95)" opacity="0.20" stroke="#c3cfd9" fill="none">
          <circle cx="0" cy="-70" r="88" stroke-width="0.7" stroke-dasharray="4 5"/>
          <line x1="-102" y1="-70" x2="102" y2="-70" stroke-width="0.5" stroke-dasharray="2 4"/>
          <line x1="0" y1="-172" x2="0" y2="112" stroke-width="0.5" stroke-dasharray="2 4"/>
          <g transform="translate(-122 -170) scale(10.2)" fill="#c3cfd9" fill-opacity="0.18" stroke="#c3cfd9" stroke-width="0.06">
            <path d="M11.70 11.55L12.70 11.55L13.35 21.80L11.05 21.80Z"/>
            <path d="M12.82 7.82L12.72 5.93L14.71 3.93L16.30 2.50L15.40 4.55L14.24 7.03L13.43 8.17Z"/>
            <path d="M13.43 11.03L15.11 11.89L15.86 14.61L16.30 16.70L14.97 14.90L13.41 12.65L12.82 11.38Z"/>
            <path d="M10.35 9.95L8.76 10.98L6.03 10.26L4.00 9.60L6.22 9.35L8.95 9.12L10.35 9.25Z"/>
            <path fill-rule="evenodd" d="M12.2 8.25A1.35 1.35 0 1 0 12.2 10.95A1.35 1.35 0 1 0 12.2 8.25ZM12.2 9.05A0.55 0.55 0 1 1 12.2 10.15A0.55 0.55 0 1 1 12.2 9.05Z"/>
          </g>
          <text x="94" y="-142" fill="#d4b170" fill-opacity="0.85" stroke="none" font-family="IBM Plex Mono, monospace" font-size="9.5" letter-spacing="0.08em">DM-1500</text>
          <line x1="68" y1="-138" x2="90" y2="-138" stroke="#d4b170" stroke-width="0.8"/>
        </g>

        <!-- 9. Skala Barometrik Tipis (kiri bawah) -->
        <g transform="translate(56 762)" font-family="IBM Plex Mono, monospace" font-size="8.5" fill="#97a8b8" fill-opacity="0.34" stroke="#97a8b8" stroke-opacity="0.24" stroke-width="0.9">
          <line x1="0" y1="0" x2="180" y2="0"/>
          <line x1="0" y1="-4" x2="0" y2="4"/>
          <line x1="60" y1="-4" x2="60" y2="4"/>
          <line x1="120" y1="-4" x2="120" y2="4"/>
          <line x1="180" y1="-4" x2="180" y2="4"/>
          <text x="0" y="14" stroke="none">980</text>
          <text x="51" y="14" stroke="none">1000</text>
          <text x="111" y="14" stroke="none">1013</text>
          <text x="166" y="14" stroke="none">1030 hPa</text>
        </g>
      </svg>`;
  }

  function startWindCanvas(canvas, intro, isEnabledFn) {
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return { setRunning: () => {} };

    const ctx = canvas.getContext("2d");
    if (!ctx) return { setRunning: () => {} };

    let w = 0, h = 0, raf = 0, visible = true, running = true;
    const N = 46;
    const particles = [];

    function resetParticle(p) {
      p.x = Math.random() * w;
      p.y = Math.random() * h;
      p.life = 0;
      p.max = 90 + Math.random() * 140;
      p.spd = 0.45 + Math.random() * 0.65;
    }

    function resize() {
      const r = intro.getBoundingClientRect();
      w = Math.max(300, Math.round(r.width));
      h = Math.max(300, Math.round(r.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      particles.length = 0;
      for (let i = 0; i < N; i++) {
        const p = {};
        resetParticle(p);
        particles.push(p);
      }
    }

    function field(x, y) {
      // Aliran monsunal halus (barat laut ke tenggara melintasi khatulistiwa)
      const nx = x / w;
      const ny = y / h;
      const ang = 0.14 + Math.sin(nx * 4.2 + ny * 2.1) * 0.24 + (ny - 0.5) * 0.28;
      return [Math.cos(ang), Math.sin(ang)];
    }

    function step() {
      if (!running || !visible || !isEnabledFn()) {
        raf = 0;
        return;
      }
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 1;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const [vx, vy] = field(p.x, p.y);
        const tail = 14 + p.spd * 12;
        const alpha = Math.sin((p.life / p.max) * Math.PI) * 0.12;
        ctx.strokeStyle = `rgba(182, 198, 214, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(p.x - vx * tail, p.y - vy * tail);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();

        p.x += vx * p.spd;
        p.y += vy * p.spd;
        p.life += 1;
        if (p.life >= p.max || p.x < -30 || p.x > w + 30 || p.y < -30 || p.y > h + 30) {
          resetParticle(p);
        }
      }
      raf = requestAnimationFrame(step);
    }

    function ensureLoop() {
      if (running && visible && isEnabledFn() && !raf) {
        raf = requestAnimationFrame(step);
      }
    }

    resize();
    window.addEventListener("resize", resize, { passive: true });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        visible = entries.some((e) => e.isIntersecting);
        if (!visible && raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        } else {
          ensureLoop();
        }
      }, { threshold: 0.02 }).observe(intro);
    }
    ensureLoop();

    return {
      setRunning(on) {
        running = on;
        if (!on) {
          if (raf) {
            cancelAnimationFrame(raf);
            raf = 0;
          }
          ctx.clearRect(0, 0, w, h);
        } else {
          ensureLoop();
        }
      }
    };
  }

  function detectLang() {
    const activeBtn = document.querySelector(".lang-btn.active");
    if (activeBtn && activeBtn.dataset.lang) return activeBtn.dataset.lang.toLowerCase();
    return (document.documentElement.lang || "id").toLowerCase().startsWith("en") ? "en" : "id";
  }

  function init() {
    document.documentElement.classList.add("cc-obs-html");
    document.body.classList.add("cc-obs");

    const intro = document.querySelector("section.intro");
    if (!intro || intro.dataset.ccObsInit === "1") return;
    intro.dataset.ccObsInit = "1";

    // 1. Susun ulang DOM hero secara non-destruktif (pertahankan semua node & data-i18n)
    const h1 = intro.querySelector("h1");
    const desc = intro.querySelector('p[data-i18n="heroDesc"]') || intro.querySelector("p");
    const actions = intro.querySelector(".actions");
    const spec = intro.querySelector("aside.spec-box, .spec-box");

    // Kelompokkan pasangan <dt>+<dd> menjadi .cc-spec-cell agar grid 2x2 selalu presisi
    if (spec) {
      const dl = spec.querySelector("dl.spec-list, .spec-list");
      if (dl && !dl.querySelector(".cc-spec-cell")) {
        const nodes = Array.from(dl.children);
        const frag = document.createDocumentFragment();
        for (let i = 0; i < nodes.length; i++) {
          if (nodes[i].tagName === "DT") {
            const cell = document.createElement("div");
            cell.className = "cc-spec-cell";
            cell.appendChild(nodes[i]);
            if (nodes[i + 1] && nodes[i + 1].tagName === "DD") {
              cell.appendChild(nodes[i + 1]);
              i++;
            }
            frag.appendChild(cell);
          }
        }
        dl.innerHTML = "";
        dl.appendChild(frag);
      }
    }

    const oldChildren = Array.from(intro.children).filter(
      (el) => !el.classList.contains("cc-hero-contours")
    );

    const inner = document.createElement("div");
    inner.className = "cc-hero-inner";

    const lead = document.createElement("div");
    lead.className = "cc-hero-lead";
    const eyebrow = document.createElement("div");
    eyebrow.className = "cc-hero-eyebrow";
    eyebrow.id = "cc-hero-eyebrow";
    eyebrow.textContent = "Institut Teknologi Sumatera · Cakrawala Cuaca";
    lead.appendChild(eyebrow);
    if (h1) lead.appendChild(h1);
    inner.appendChild(lead);

    const deck = document.createElement("div");
    deck.className = "cc-hero-deck";
    const copy = document.createElement("div");
    copy.className = "cc-hero-copy";
    if (desc) copy.appendChild(desc);
    if (actions) copy.appendChild(actions);
    deck.appendChild(copy);
    if (spec) deck.appendChild(spec);
    inner.appendChild(deck);

    const foot = document.createElement("div");
    foot.className = "cc-hero-foot";
    foot.innerHTML =
      "<span>95°BT — 141°BT &middot; 6°LU — 11°LS</span>" +
      "<span>WGS 84 &middot; UTC+7 (WIB) &middot; GFS / ECMWF IFS</span>";

    // Watermark layers
    const canvas = document.createElement("canvas");
    canvas.className = "cc-wm-canvas";
    canvas.setAttribute("aria-hidden", "true");

    const wmWrap = document.createElement("div");
    wmWrap.className = "cc-wm-svg-wrap";
    wmWrap.setAttribute("aria-hidden", "true");
    wmWrap.innerHTML = '<img class="cc-wm-map-img" src="img/peta-indonesia-wm.svg?v=20261221-obs2" alt="" aria-hidden="true" decoding="async" />' + buildWatermarkSVG();

    intro.appendChild(canvas);
    intro.appendChild(wmWrap);
    intro.appendChild(inner);
    intro.appendChild(foot);

    // Bersihkan wrapper kosong lama yang tak terpakai lagi
    oldChildren.forEach((el) => {
      if (el !== inner && el !== spec && !el.contains(inner) && !el.textContent.trim() && el.children.length === 0) {
        el.remove();
      }
    });

    // 2. Watermark toggle di masthead kanan (sebelah switch ID/EN)
    let wmEnabled = true;
    try {
      if (localStorage.getItem(WM_STORAGE_KEY) === "0") wmEnabled = false;
    } catch (_) {}

    const headerInner = document.querySelector(".masthead-inner");
    const langSwitch = document.querySelector(".lang-switch");
    const wmBtn = document.createElement("button");
    wmBtn.type = "button";
    wmBtn.className = "cc-wm-toggle";
    wmBtn.id = "cc-wm-toggle";
    wmBtn.innerHTML = '<span class="wm-swatch" aria-hidden="true"></span><span class="wm-lbl-prefix">Watermark: </span><span class="wm-state">Aktif</span>';

    if (headerInner && langSwitch) {
      const ctrl = document.createElement("div");
      ctrl.className = "cc-header-ctrl";
      headerInner.insertBefore(ctrl, langSwitch);
      /* tombol watermark dihapus */
      ctrl.appendChild(langSwitch);
    }

    function syncLocaleUI() {
      const en = detectLang() === "en";
      eyebrow.textContent = en
        ? "Sumatera Institute of Technology · Cakrawala Cuaca"
        : "Institut Teknologi Sumatera · Cakrawala Cuaca";
      const rN = document.getElementById("cc-rose-n");
      const rE = document.getElementById("cc-rose-e");
      const rS = document.getElementById("cc-rose-s");
      const rW = document.getElementById("cc-rose-w");
      if (rN && rE && rS && rW) {
        rN.textContent = en ? "N" : "U";
        rE.textContent = en ? "E" : "T";
        rS.textContent = "S";
        rW.textContent = en ? "W" : "B";
      }
      const stateEl = wmBtn.querySelector(".wm-state");
      if (stateEl) stateEl.textContent = wmEnabled ? (en ? "On" : "Aktif") : (en ? "Off" : "Mati");
      wmBtn.setAttribute("aria-pressed", wmEnabled ? "true" : "false");
      wmBtn.setAttribute("title", en ? "Toggle meteorological watermark" : "Tampilkan / sembunyikan watermark meteorologi");
    }

    const windCtl = startWindCanvas(canvas, intro, () => wmEnabled);

    function applyWmState() { var on = true;
      wmEnabled = on;
      document.body.classList.remove("cc-wm-off");
      windCtl.setRunning(on);
      syncLocaleUI();
      try { localStorage.setItem(WM_STORAGE_KEY, on ? "1" : "0"); } catch (_) {}
    }

    wmBtn.addEventListener("click", () => applyWmState(!wmEnabled));
    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => setTimeout(syncLocaleUI, 20));
    });

    applyWmState(wmEnabled);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
