/* Cakrawala Cuaca — Observatorium Maritim (Beranda)
 * Non-destruktif terhadap data 514 kab/kota, filter, dan sakelar ID/EN.
 * Watermark terkunci aktif memakai peta Indonesia asli (img/peta-indonesia-wm.svg).
 */
(function () {
  "use strict";

  const MAP_SVG_SRC = "img/peta-indonesia-wm.svg?v=20261222-shp1";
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

  function px(lon) {
    return OX + (lon - LON_MIN) * SCALE;
  }
  function py(lat) {
    return OY + (LAT_MAX - lat) * SCALE;
  }

  function windBarb(x, y, degFrom, kt) {
    const rad = (degFrom - 90) * Math.PI / 180;
    const ux = Math.cos(rad);
    const uy = Math.sin(rad);
    const nx = -uy;
    const ny = ux;
    const len = 30;
    const tx = x + ux * len;
    const ty = y + uy * len;
    let d = `M${x.toFixed(1)},${y.toFixed(1)}L${tx.toFixed(1)},${ty.toFixed(1)}`;
    let rem = Math.round(kt / 5) * 5;
    let offset = 0;
    while (rem >= 10 && offset < 22) {
      const bx = tx - ux * offset;
      const by = ty - uy * offset;
      d += `M${bx.toFixed(1)},${by.toFixed(1)}L${(bx + nx * 10 - ux * 3).toFixed(1)},${(by + ny * 10 - uy * 3).toFixed(1)}`;
      rem -= 10;
      offset += 5.5;
    }
    if (rem >= 5 && offset < 24) {
      const bx = tx - ux * (offset + 1);
      const by = ty - uy * (offset + 1);
      d += `M${bx.toFixed(1)},${by.toFixed(1)}L${(bx + nx * 5.8 - ux * 1.8).toFixed(1)},${(by + ny * 5.8 - uy * 1.8).toFixed(1)}`;
    }
    return `<g><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.1" fill="none"/><path d="${d}"/></g>`;
  }

  function buildGeoOverlaySVG() {
    const lons = [
      [95, "95°BT"], [105, "105°BT"], [115, "115°BT"],
      [125, "125°BT"], [135, "135°BT"], [141, "141°BT"]
    ];
    const lats = [
      [6, "6°LU"], [0, "0°"], [-6, "6°LS"], [-11, "11°LS"]
    ];

    const yTop = OY.toFixed(1);
    const yBot = (H - OY).toFixed(1);
    const xL = OX.toFixed(1);
    const xR = (W - OX).toFixed(1);

    const vLines = lons.map(([lon]) => {
      const x = px(lon).toFixed(1);
      return `<line x1="${x}" y1="${yTop}" x2="${x}" y2="${yBot}"/>`;
    }).join("");

    const hLines = lats.map(([lat]) => {
      const y = py(lat).toFixed(1);
      const eq = lat === 0 ? ' stroke-opacity="0.18" stroke-dasharray="6 6"' : "";
      return `<line x1="${xL}" y1="${y}" x2="${xR}" y2="${y}"${eq}/>`;
    }).join("");

    const latLabels = lats.map(([lat, txt]) => {
      const y = (py(lat) - 5).toFixed(1);
      return `<text x="${(OX + 8).toFixed(1)}" y="${y}">${txt}</text>`;
    }).join("");

    const barbs = [
      windBarb(px(96.5), py(-2.4), 245, 15),
      windBarb(px(108.5), py(2.8), 40, 10),
      windBarb(px(113.0), py(-4.8), 115, 15),
      windBarb(px(123.5), py(2.8), 55, 10),
      windBarb(px(128.0), py(-6.0), 125, 20),
      windBarb(px(136.5), py(2.0), 65, 15)
    ].join("");

    return `
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs><clipPath id="cc-geo-clip"><rect x="${xL}" y="${yTop}" width="${(W - 2 * OX).toFixed(1)}" height="${(H - 2 * OY).toFixed(1)}"/></clipPath></defs>
        <g clip-path="url(#cc-geo-clip)">
          <g stroke="#9fc3db" stroke-opacity="0.09" stroke-width="0.8">${vLines}${hLines}</g>
          <g fill="#a9c2d4" fill-opacity="0.30" font-family="IBM Plex Mono, monospace" font-size="10" letter-spacing="0.06em">${latLabels}</g>

          <g fill="none" stroke="#c3cfd9" stroke-opacity="0.12" stroke-width="0.95">
            <path d="M28 ${py(1.8).toFixed(0)} C360 ${py(3.0).toFixed(0)}, 720 ${py(0.8).toFixed(0)}, 1100 ${py(2.6).toFixed(0)} T1572 ${py(1.4).toFixed(0)}"/>
            <path d="M28 ${py(-4.0).toFixed(0)} C380 ${py(-2.8).toFixed(0)}, 760 ${py(-5.6).toFixed(0)}, 1140 ${py(-3.6).toFixed(0)} T1572 ${py(-4.6).toFixed(0)}"/>
            <ellipse cx="${px(126.5).toFixed(0)}" cy="${py(-6.5).toFixed(0)}" rx="124" ry="48" stroke-opacity="0.16"/>
            <ellipse cx="${px(126.5).toFixed(0)}" cy="${py(-6.5).toFixed(0)}" rx="72" ry="28" stroke-opacity="0.20"/>
            <ellipse cx="${px(101.5).toFixed(0)}" cy="${py(-9.8).toFixed(0)}" rx="135" ry="44" stroke-opacity="0.11"/>
          </g>

          <g fill="#c3cfd9" fill-opacity="0.28" font-family="IBM Plex Mono, monospace" font-size="9.5" letter-spacing="0.06em">
            <text x="${px(101.0).toFixed(0)}" y="${(py(2.8) - 8).toFixed(0)}">1010</text>
            <text x="${px(128.0).toFixed(0)}" y="${(py(2.2) - 8).toFixed(0)}">1012</text>
            <text x="${px(109.0).toFixed(0)}" y="${(py(-4.5) - 8).toFixed(0)}">1008</text>
            <text x="${(px(126.5) - 24).toFixed(0)}" y="${(py(-6.5) - 34).toFixed(0)}">1006 hPa</text>
            <text x="${(px(126.5) - 5).toFixed(0)}" y="${(py(-6.5) + 6).toFixed(0)}" font-size="18" font-weight="600" fill-opacity="0.22" font-family="IBM Plex Sans, sans-serif">L</text>
            <text x="${(px(101.5) - 6).toFixed(0)}" y="${(py(-9.8) + 6).toFixed(0)}" font-size="18" font-weight="600" fill-opacity="0.18" font-family="IBM Plex Sans, sans-serif">H</text>
          </g>

          <path d="M28 ${py(1.1).toFixed(0)} C420 ${py(2.2).toFixed(0)}, 820 ${py(-0.2).toFixed(0)}, 1220 ${py(1.6).toFixed(0)} T1572 ${py(0.8).toFixed(0)}"
                fill="none" stroke="#d4b170" stroke-opacity="0.24" stroke-width="1.15" stroke-dasharray="10 6"/>
          <text x="${px(121.0).toFixed(0)}" y="${(py(1.8) - 6).toFixed(0)}" fill="#d4b170" fill-opacity="0.34" font-family="IBM Plex Mono, monospace" font-size="9.5" letter-spacing="0.12em">ITCZ</text>

          <g stroke="#c3cfd9" stroke-opacity="0.26" stroke-width="1.1" stroke-linecap="round">${barbs}</g>
        </g>
      </svg>`;
  }


  function buildWindRoseSVG() {
    let ticks = "";
    for (let i = 0; i < 16; i++) {
      const a = (i * 22.5) * Math.PI / 180;
      const major = i % 4 === 0;
      const r1 = major ? 31 : (i % 2 === 0 ? 35 : 39);
      const r2 = 44;
      ticks += `<line x1="${(Math.sin(a) * r1).toFixed(1)}" y1="${(-Math.cos(a) * r1).toFixed(1)}" x2="${(Math.sin(a) * r2).toFixed(1)}" y2="${(-Math.cos(a) * r2).toFixed(1)}" stroke-width="${major ? "1.1" : "0.7"}"/>`;
    }
    return `
      <svg class="cc-wm-rose" viewBox="-66 -66 132 132" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <g stroke="#c3cfd9" stroke-opacity="0.30" fill="none">
          <circle r="44" stroke-width="0.9"/>
          <circle r="29" stroke-width="0.6" stroke-dasharray="2 3"/>
          <circle r="7" stroke-width="0.8"/>
          ${ticks}
          <polygon points="0,-36 4.2,-7 0,-12 -4.2,-7" fill="#d4b170" fill-opacity="0.45" stroke="none"/>
          <polygon points="0,36 4.2,7 0,12 -4.2,7" fill="#c3cfd9" fill-opacity="0.25" stroke="none"/>
        </g>
        <g fill="#d5e1ea" fill-opacity="0.52" font-family="IBM Plex Mono, monospace" font-size="9.5" font-weight="600" text-anchor="middle" dominant-baseline="central">
          <text id="cc-rose-n" x="0" y="-55">U</text>
          <text id="cc-rose-e" x="55" y="0">T</text>
          <text id="cc-rose-s" x="0" y="55">S</text>
          <text id="cc-rose-w" x="-55" y="0">B</text>
        </g>
      </svg>`;
  }

  function startWindCanvas(canvas, intro) {
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let rafId = null;
    let visible = true;
    const particles = [];
    const COUNT = 56;

    function reset(p) {
      p.x = Math.random() * w;
      p.y = Math.random() * h;
      p.life = 0;
      p.maxLife = 70 + Math.random() * 110;
      p.speed = 0.55 + Math.random() * 0.7;
    }

    function resize() {
      const rect = intro.getBoundingClientRect();
      w = Math.max(1, Math.round(rect.width));
      h = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!particles.length) {
        for (let i = 0; i < COUNT; i++) {
          const p = {};
          reset(p);
          p.life = Math.random() * p.maxLife;
          particles.push(p);
        }
      }
    }

    function field(x, y) {
      const nx = x / w;
      const ny = y / h;
      return (
        Math.sin(nx * 3.1 + ny * 1.4) * 0.34 +
        Math.cos(ny * 2.7 - nx * 1.8) * 0.22 -
        0.18
      );
    }

    function step() {
      if (!visible) {
        rafId = null;
        return;
      }
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 1.0;
      ctx.lineCap = "round";

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const a = field(p.x, p.y);
        const vx = Math.cos(a) * p.speed;
        const vy = Math.sin(a) * p.speed;
        const tx = p.x + vx * 16;
        const ty = p.y + vy * 16;
        const alpha = Math.sin((p.life / p.maxLife) * Math.PI) * 0.13;

        ctx.strokeStyle = `rgba(195, 212, 226, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();

        p.x += vx;
        p.y += vy;
        p.life += 1;
        if (p.life >= p.maxLife || p.x > w + 20 || p.x < -20 || p.y > h + 20 || p.y < -20) {
          reset(p);
        }
      }
      rafId = requestAnimationFrame(step);
    }

    resize();
    window.addEventListener("resize", resize, { passive: true });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        visible = entries[0].isIntersecting;
        if (visible && !rafId) rafId = requestAnimationFrame(step);
      }, { threshold: 0.02 }).observe(intro);
    }
    rafId = requestAnimationFrame(step);
  }

  function detectLang() {
    const active = document.querySelector(".lang-btn.active, .lang-btn[aria-pressed='true']");
    if (active) {
      const dl = (active.getAttribute("data-lang") || active.textContent || "").trim().toLowerCase();
      if (dl.startsWith("en")) return "en";
    }
    const htmlLang = (document.documentElement.getAttribute("lang") || "").toLowerCase();
    return htmlLang.startsWith("en") ? "en" : "id";
  }

  function init() {
    document.documentElement.classList.add("cc-obs-html");
    document.body.classList.add("cc-obs");
    document.body.classList.remove("cc-wm-off");
    try { localStorage.removeItem("cc_hero_wm_enabled"); } catch (_) {}

    // Hapus tombol toggle lama jika kebetulan masih ada di DOM
    document.querySelectorAll("#cc-wm-toggle, .cc-wm-toggle").forEach((el) => el.remove());

    const intro = document.querySelector("section.intro");
    if (!intro || intro.dataset.ccObsInit === "1") return;
    intro.dataset.ccObsInit = "1";

    const h1 = intro.querySelector("h1");
    const desc = intro.querySelector('p[data-i18n="heroDesc"]') || intro.querySelector("p");
    const actions = intro.querySelector(".actions");
    const spec = intro.querySelector("aside.spec-box");

    // Susun ulang <dl class="spec-list"> jadi grid 2x2 rapi (tanpa menghapus data-i18n)
    if (spec) {
      const dl = spec.querySelector("dl.spec-list");
      if (dl && !dl.querySelector(".cc-spec-cell")) {
        const nodes = Array.from(dl.children);
        const frag = document.createDocumentFragment();
        for (let i = 0; i < nodes.length; i += 2) {
          const cell = document.createElement("div");
          cell.className = "cc-spec-cell";
          if (nodes[i]) cell.appendChild(nodes[i]);
          if (nodes[i + 1]) cell.appendChild(nodes[i + 1]);
          frag.appendChild(cell);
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

    // Strip koordinat & skala barometrik ringkas di dasar hero (tidak pernah terpotong)
    const foot = document.createElement("div");
    foot.className = "cc-hero-foot";
    foot.innerHTML =
      '<span>95°BT — 141°BT &middot; 6°LU — 11°LS</span>' +
      '<span class="cc-baro-scale" aria-hidden="true">' +
        '<i></i><span>980</span><span>1000</span><span>1013</span><span>1030 hPa</span>' +
      '</span>';

    const canvas = document.createElement("canvas");
    canvas.className = "cc-wm-canvas";
    canvas.setAttribute("aria-hidden", "true");

    const wmWrap = document.createElement("div");
    wmWrap.className = "cc-wm-svg-wrap";
    wmWrap.setAttribute("aria-hidden", "true");
    wmWrap.innerHTML =
      `<img class="cc-wm-map-img" src="${MAP_SVG_SRC}" alt="" aria-hidden="true" decoding="async" />` +
      buildGeoOverlaySVG();

    const roseWrap = document.createElement("div");
    roseWrap.className = "cc-wm-rose-wrap";
    roseWrap.setAttribute("aria-hidden", "true");
    roseWrap.innerHTML = buildWindRoseSVG();

    intro.appendChild(canvas);
    intro.appendChild(wmWrap);
    intro.appendChild(roseWrap);
    intro.appendChild(inner);
    intro.appendChild(foot);

    // Hapus pembungkus kosong lama bawaan index.html
    oldChildren.forEach((el) => {
      if (el !== inner && el !== spec && !el.contains(inner) && !el.textContent.trim() && el.children.length === 0) {
        el.remove();
      }
    });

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
    }

    syncLocaleUI();
    startWindCanvas(canvas, intro);

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => setTimeout(syncLocaleUI, 20));
    });
    if ("MutationObserver" in window) {
      new MutationObserver(syncLocaleUI).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["lang"]
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
