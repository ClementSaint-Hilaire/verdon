/* =========================================================
   Page interne Bilan (bilan.html)
   - [data-bl-count]     chiffres clés : comptent de 0 à leur valeur au chargement
   - .blstep             frise : 14 points par étape, un par page (data-done déjà là, data-new ajoutées à l'étape)
   - [data-bl-infinity]  ∞ des tasses de café, en matrice de points parcourue par le dégradé habituel
   Chargé avant reveal.js, qui pose .is-in sur les cases et les étapes.
   ========================================================= */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // dégradé du site (--gt-c1 à --gt-c4), t de 0 à 1
  const GRAD = [[214, 179, 255], [255, 181, 146], [250, 187, 21], [95, 226, 25]];
  const STOPS = [0, 0.55, 0.8, 1];
  const gradAt = (t) => {
    let k = 1;
    while (k < STOPS.length - 1 && t > STOPS[k]) k++;
    const u = clamp((t - STOPS[k - 1]) / (STOPS[k] - STOPS[k - 1]), 0, 1);
    return GRAD[k - 1].map((v, j) => v + (GRAD[k][j] - v) * u);
  };
  const rgb = (c) => `rgb(${c.map(Math.round).join(',')})`;

  /* ---------- Compteurs ---------- */
  const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  if (!reduce) document.querySelectorAll('[data-bl-count]').forEach((el, i) => {
    const to = Number(el.dataset.blCount);
    const t0 = performance.now() + 250 + i * 90;
    const tick = (t) => {
      const k = clamp((t - t0) / 1900, 0, 1);
      el.textContent = fmt(k === 1 ? to : to * (1 - 2 ** (-10 * k)));
      if (k < 1) requestAnimationFrame(tick);
    };
    el.textContent = '0';
    requestAnimationFrame(tick);
  });

  /* ---------- Frise : 14 points sur 2 rangées ---------- */
  const PAGES = 14, COLS = 7;
  document.querySelectorAll('.blstep').forEach((step) => {
    const done = Number(step.dataset.done), added = Number(step.dataset.new);
    const dots = Array.from({ length: PAGES }, (_, i) => {
      const pos = `cx="${(i % COLS) * 16 + 6}" cy="${Math.floor(i / COLS) * 16 + 6}" r="5"`;
      if (i < done) return `<circle ${pos} class="is-done"/>`;
      if (i >= done + added) return `<circle ${pos}/>`;
      const k = i - done;
      return `<circle ${pos}/><circle ${pos} class="is-new" style="--k:${k};fill:${rgb(gradAt(added > 1 ? k / (added - 1) : 1))}"/>`;
    });
    step.insertAdjacentHTML('afterbegin', `<svg class="blstep__dots" viewBox="0 0 112 32" aria-hidden="true">${dots.join('')}</svg>`);
  });

  /* ---------- ∞ en points ----------
     Points d'une grille à moins de HALF pas d'une lemniscate ; chacun garde sa position le long du tracé (0 à 1),
     que le flux parcourt en LOOP secondes. */
  const NX = 37, NY = 17, HALF = 1.55, LOOP = 4.2, TAIL = 0.5;
  const canvas = document.querySelector('[data-bl-infinity]');
  const ctx = canvas.getContext('2d');
  const path = Array.from({ length: 720 }, (_, i) => {
    const a = (i / 720) * Math.PI * 2, d = 1 + Math.sin(a) ** 2;
    return [(NX - 1) / 2 + ((NX / 2 - 2.2) * Math.cos(a)) / d, (NY - 1) / 2 + ((NY / 2 - 2.2) * 2.83 * Math.sin(a) * Math.cos(a)) / d];
  });
  const dots = [];
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
    let best = Infinity, at = 0;
    path.forEach(([px, py], i) => { const d = Math.hypot(px - x, py - y); if (d < best) { best = d; at = i; } });
    if (best <= HALF) dots.push([x, y, at / path.length]);
  }

  const size = () => {
    const r = Math.min(devicePixelRatio || 1, 3);
    canvas.width = Math.round(canvas.clientWidth * r);
    canvas.height = Math.round(canvas.clientHeight * r);
  };
  function draw(time) {
    const { width: w, height: h } = canvas;
    const pitch = Math.min(w / NX, h / NY);
    const oy = (h - pitch * NY) / 2;
    ctx.clearRect(0, 0, w, h);
    dots.forEach(([x, y, s]) => {
      let color = gradAt(x / (NX - 1)), radius = 0.36;
      if (!reduce) {
        const behind = (((time / 1000 / LOOP - s) % 1) + 1) % 1;      // distance derrière la tête du flux
        const heat = clamp(1 - behind / TAIL, 0, 1);
        const c = gradAt(heat);
        color = c.map((v) => 255 + (v - 255) * Math.min(1, heat * 2.5));
        radius = 0.3 + 0.16 * heat;
      }
      ctx.fillStyle = rgb(color);
      ctx.beginPath();
      ctx.arc((x + 0.5) * pitch, oy + (y + 0.5) * pitch, radius * pitch, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  size();
  draw(0);
  new ResizeObserver(() => { size(); draw(performance.now()); }).observe(canvas);

  // rendu seulement à l'écran
  if (!reduce) {
    let raf = 0;
    const loop = (t) => { draw(t); raf = requestAnimationFrame(loop); };
    new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting) raf = requestAnimationFrame(loop);
    }).observe(canvas);
  }
})();
