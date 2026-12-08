/* =========================================================
   Verdon — page « Intégration, formation & évolution » (integration-formation-evolution.html)
   Le défilement horizontal, la navigation (clavier, dock, sommaire, plein écran), les apparitions et les onglets
   viennent de js/work-at-verdon.js (même moteur que la page Travailler chez VERDON). Ici :

   - Frise des étapes ([data-if-rail]) : fixe pendant le passage des diapositives d'étape ([data-if-step]),
     découpée aux bords de ce groupe (elle entre et sort avec lui, comme collée à la section), trait rempli
     d'après la position (--q), étape en cours mise en avant. Hors du groupe, elle est inerte (ni focus, ni clic).
     Position lue dans l'événement « wv:progress » du moteur (detail.p : position en diapositives).
   - Pôles de la Verdon Academy : un passage du flux du pictogramme en points à chaque changement de pôle
     (service-dots:play, js/components/service-dots.js).
   - Boucle des formations ([data-if-loop]) : cadre arrondi tracé aux dimensions réelles du bloc (en px, pour que
     l'impulsion garde sa forme), départ et arrivée sur le point de l'étape 01.
   ========================================================= */
(() => {
  'use strict';
  const wv = document.querySelector('[data-wv]');
  if (!wv) return;

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const W = () => wv.clientWidth || innerWidth;

  /* =========================================================
     Frise des étapes
     ========================================================= */
  const rail = $('[data-if-rail]');
  const slides = $$('[data-wv-slide]', wv);
  const steps = $$('[data-if-step]', wv);

  if (rail && steps.length > 1) {
    const first = slides.indexOf(steps[0]);
    const last = slides.indexOf(steps[steps.length - 1]);
    const span = last - first;
    const items = $$('.ifrail__item', rail);
    const labels = items.map((a) => a.textContent.trim());
    const numEl = $('[data-if-rail-num]', rail);
    const labelEl = $('[data-if-rail-label]', rail);
    let active = -1;
    let inGroup = null;
    let lastClip = '';

    function update(p) {
      const w = W();
      // bords du groupe d'étapes à l'écran (en px) : la frise n'est visible qu'entre les deux
      const left = (first - p) * w;
      const right = (last + 1 - p) * w;
      const visible = right > 0.5 && left < w - 0.5;
      rail.style.visibility = visible ? 'visible' : 'hidden';
      if (visible) {
        const clip = `inset(0px ${Math.max(0, w - right).toFixed(1)}px 0px ${Math.max(0, left).toFixed(1)}px)`;
        if (clip !== lastClip) { rail.style.clipPath = clip; lastClip = clip; }
      }
      const q = clamp(p - first, 0, span);
      rail.style.setProperty('--q', (q / span).toFixed(4));

      const k = Math.round(q);
      if (k !== active) {
        active = k;
        items.forEach((a, j) => {
          a.classList.toggle('is-active', j === k);
          a.classList.toggle('is-done', j < k);
          if (j === k) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current');
        });
        if (numEl) numEl.textContent = String(k + 1).padStart(2, '0');
        if (labelEl) labelEl.textContent = labels[k] || '';
      }

      // frise utilisable (focus, clic) seulement quand une étape est la diapositive en cours
      const i = Math.round(p);
      const on = i >= first && i <= last;
      if (on !== inGroup) {
        inGroup = on;
        rail.inert = !on;
      }
    }

    wv.addEventListener('wv:progress', (e) => update(e.detail.p));
    update(wv.scrollLeft / W());
  }

  /* =========================================================
     Pôles de la Verdon Academy : flux du pictogramme à chaque changement d'onglet
     (le moteur pose data-sel sur [data-wv-tabs] et affiche le panneau choisi)
     ========================================================= */
  $$('.ifacad[data-wv-tabs]').forEach((box) => {
    new MutationObserver(() => {
      const dots = $('.ifpole:not([hidden]) [data-service-dots]', box);
      if (dots) requestAnimationFrame(() => dots.dispatchEvent(new CustomEvent('service-dots:play')));
    }).observe(box, { attributes: true, attributeFilter: ['data-sel'] });
  });

  /* =========================================================
     Boucle des formations : cadre arrondi qui passe par les 4 points (bord haut), départ sur l'étape 01,
     sens horaire (01 → 04, puis retour par le bas). Mesures sans les transformations des apparitions (offset*).
     ========================================================= */
  $$('[data-if-loop]').forEach((box) => {
    const svg = $('.ifloop__svg', box);
    const paths = $$('path', svg);
    const li = $('.ifloopstep', box);
    const node = li && $('.ifloopstep__node', li);
    if (!svg || !node) return;

    function draw() {
      const w = box.offsetWidth;
      const h = box.offsetHeight;
      if (!w || !h || getComputedStyle(svg).display === 'none') return;
      const x1 = li.offsetLeft + node.offsetLeft + node.offsetWidth / 2;
      const top = li.offsetTop + node.offsetTop + node.offsetHeight / 2;
      const L = 0.5, R = w - 0.5, B = h - 0.5;
      const r = Math.min(36, (B - top) / 2, x1 - L);
      const d = [
        `M ${x1} ${top}`,
        `H ${R - r}`, `A ${r} ${r} 0 0 1 ${R} ${top + r}`,
        `V ${B - r}`, `A ${r} ${r} 0 0 1 ${R - r} ${B}`,
        `H ${L + r}`, `A ${r} ${r} 0 0 1 ${L} ${B - r}`,
        `V ${top + r}`, `A ${r} ${r} 0 0 1 ${L + r} ${top}`,
        'Z',
      ].join(' ');
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      paths.forEach((p) => p.setAttribute('d', d));
    }
    new ResizeObserver(draw).observe(box);
    if (document.fonts) document.fonts.ready.then(draw);
  });
})();
