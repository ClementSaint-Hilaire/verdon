/* =========================================================
   Verdon — page « Travailler chez VERDON » (/careers/work-at-verdon, work-at-verdon.html)
   Support interactif des entretiens de recrutement : 15 diapositives en défilement 100 % horizontal.

   Défilement
   - Desktop (≥ 992 px, souris ou trackpad) : Lenis sur le conteneur .wv, à l'horizontale ; la molette verticale
     comme le glissé horizontal du trackpad font défiler les diapositives. Quand le geste s'arrête (WHEEL_IDLE),
     la présentation se cale sur une diapositive, dans le sens du geste : un cran de molette suffit (SNAP_MIN).
   - Tactile et écrans < 992 px : défilement natif calé par scroll-snap (une diapositive par geste, css/work-at-verdon.css).
   Navigation : ← → ou PageUp / PageDown (télécommandes de présentation), ↑ ↓, Espace (Maj + Espace : retour),
   Début / Fin, S (sommaire), F (plein écran), dock en bas à droite, liens internes (#id d'une diapositive).
   L'adresse suit la diapositive (#chiffres, #valeurs…) : un lien ou un rechargement y ramène directement.
   Les sauts de plus de CUT_FROM diapositives (sommaire, Début / Fin, « Revenir au début ») passent par un fondu.

   Apparitions (pas au chargement : quand la diapositive arrive à l'écran à plus de 30 %, ACTIVE_AT) :
   [data-reveal] (styles de css/style.css, décalés dans l'ordre du document), titres [data-wv-gt] (composant
   Gradient text, ligne par ligne), compteurs [data-wv-count], chiffres en points [data-wv-dots], pictogrammes
   en points (js/components/service-dots.js, qui attend le .is-in de son [data-reveal]).

   Composants de la page : accordéon des secteurs ([data-wv-acc]), onglets des profils ([data-wv-tabs]),
   sommaire ([data-wv-index]), plein écran ([data-wv-fullscreen] : la nav se masque, html.is-presenting).

   Moteur partagé avec la page « Intégration, formation & évolution » (integration-formation-evolution.html,
   js/integration-formation-evolution.js), qui s'appuie sur ces réglages facultatifs :
   - data-wv-num="03" sur une diapositive : numéro affiché dans le sommaire et en bas à gauche (sinon son rang) ;
   - data-wv-sub : sous-diapositive de la précédente (étapes d'une section) : rangée sous elle dans le sommaire,
     elle en reprend le numéro ;
   - data-wv-glide sur un lien #id : toujours un défilement, jamais le fondu des sauts lointains ;
   - événement « wv:progress » sur [data-wv] à chaque image du défilement, detail.p = position en diapositives.
   ========================================================= */
(() => {
  'use strict';
  const wv = document.querySelector('[data-wv]');
  if (!wv) return;

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const pad = (n) => String(n).padStart(2, '0');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const SNAP_MIN = 0.04;    // part de diapositive au-delà de laquelle un geste mène à la suivante
  const WHEEL_IDLE = 140;   // ms sans molette avant de caler la présentation
  const SCROLL_IDLE = 220;  // ms sans défilement (tactile, focus, redimensionnement) avant de caler
  const ACTIVE_AT = 0.7;    // une diapositive s'anime quand son écart à l'écran passe sous 0,7 (30 % visibles)
  const CUT_FROM = 3;       // à partir de cet écart, saut en fondu plutôt que défilement
  const DURATION = 1.05;    // s, passage d'une diapositive à l'autre (clavier, dock)
  const EASE = (t) => 1 - Math.pow(1 - t, 4);

  const slides = $$('[data-wv-slide]', wv);
  const N = slides.length;
  const titles = slides.map((s) => s.dataset.wvTitle || '');
  // numéro affiché : data-wv-num, sinon celui de la section pour une sous-diapositive, sinon le rang
  const isSub = slides.map((s, k) => k > 0 && s.hasAttribute('data-wv-sub'));
  const nums = [];
  slides.forEach((s, k) => { nums.push(s.dataset.wvNum || (isSub[k] ? nums[k - 1] : pad(k + 1))); });

  const chrome = $('[data-wv-chrome]');
  const nowNum = $('[data-wv-now-num]');
  const nowTxt = $('[data-wv-now]');
  const curEl = $('[data-wv-current]');
  const totEl = $('[data-wv-total]');
  const progress = $('[data-wv-progress]');
  const live = $('[data-wv-live]');
  const dockPrev = $('.wvdock [data-wv-go="prev"]');
  const dockNext = $('.wvdock [data-wv-go="next"]');
  if (totEl) totEl.textContent = pad(N);

  const W = () => wv.clientWidth || innerWidth;
  const indexOf = (el) => slides.indexOf(el && el.closest('[data-wv-slide]'));

  /* =========================================================
     Mode de défilement : Lenis (desktop) ou natif + scroll-snap (tactile, petits écrans)
     ========================================================= */
  const SMOOTH = matchMedia('(min-width: 992px) and (hover: hover) and (pointer: fine)');
  let lenis = null;
  let rafId = 0;
  let indexOpen = false;
  const locked = () => indexOpen || root.classList.contains('is-locked');   // sommaire ou menu mobile ouvert

  const pos = () => (lenis ? lenis.animatedScroll : wv.scrollLeft);

  function setMode() {
    const smooth = SMOOTH.matches && typeof window.Lenis !== 'undefined';
    wv.classList.toggle('is-native', !smooth);
    if (smooth && !lenis) {
      lenis = new Lenis({
        wrapper: wv,
        content: wv.firstElementChild,
        eventsTarget: window,               // la molette fait défiler même au-dessus de la nav ou du dock
        orientation: 'horizontal',
        gestureOrientation: 'both',
        smoothWheel: !reduce,
        lerp: 0.09,
        wheelMultiplier: 1.1,
        prevent: () => locked(),            // sommaire ou menu mobile ouvert : la page dessous ne bouge pas
      });
      lenis.on('scroll', onScroll);
      const raf = (t) => { if (!lenis) return; lenis.raf(t); rafId = requestAnimationFrame(raf); };
      rafId = requestAnimationFrame(raf);
    } else if (!smooth && lenis) {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenis = null;
    }
  }

  /* =========================================================
     Position : parallaxe, apparitions, progression, encre, diapositive en cours
     ========================================================= */
  let current = -1;   // diapositive la plus visible
  let target = 0;     // diapositive demandée (clavier, dock) : ← → s'enchaînent sans attendre la fin du défilement
  let anchor = 0;     // dernière diapositive calée : sens du geste de molette
  let announce = false;

  function onScroll() {
    const w = W();
    const x = pos();
    const p = x / w;
    // parallaxe : --wv-p = écart de la diapositive à l'écran (0 calée, ±1 hors écran)
    if (!reduce) for (let k = Math.floor(p) - 1; k <= Math.ceil(p) + 1; k++) {
      if (slides[k]) slides[k].style.setProperty('--wv-p', (k - p).toFixed(4));
    }
    for (let k = Math.ceil(p - ACTIVE_AT); k <= Math.floor(p + ACTIVE_AT); k++) if (slides[k]) activate(slides[k]);
    const max = slides[N - 1].offsetLeft || 1;
    if (progress) progress.style.transform = `scaleX(${clamp(x / max, 0, 1)})`;
    // encre du libellé en bas à gauche : fond de la diapositive qui passe dessous
    const under = slides[clamp(Math.floor((x + 48) / w), 0, N - 1)].dataset.navBg || 'light';
    if (chrome && chrome.dataset.ink !== under) chrome.dataset.ink = under;
    const i = clamp(Math.round(p), 0, N - 1);
    if (i !== current) setCurrent(i);
    wv.dispatchEvent(new CustomEvent('wv:progress', { detail: { p } }));
  }

  const indexItems = [];
  function setCurrent(i) {
    current = i;
    slides.forEach((s, k) => s.classList.toggle('is-current', k === i));
    if (curEl) curEl.textContent = pad(i + 1);
    if (nowNum) nowNum.textContent = nums[i];
    if (nowTxt) nowTxt.textContent = titles[i];
    if (dockPrev) dockPrev.disabled = i === 0;
    if (dockNext) dockNext.disabled = i === N - 1;
    indexItems.forEach((a, k) => (k === i ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current')));
    [i + 1, i - 1, i + 2].forEach(preload);
  }

  // diapositive calée : adresse, annonce aux lecteurs d'écran
  function settled() {
    const i = clamp(Math.round(pos() / W()), 0, N - 1);
    anchor = target = i;
    const hash = i === 0 ? '' : '#' + slides[i].id;
    if (location.hash !== hash) {
      try { history.replaceState(null, '', hash || location.pathname + location.search); } catch (_) { /* Safari : trop d'appels */ }
    }
    if (announce && live) live.textContent = `Diapositive ${i + 1} sur ${N} : ${titles[i]}`;
    announce = false;
  }

  // images en lazy des diapositives voisines : chargées d'avance
  function preload(k) {
    const s = slides[k];
    if (!s || s.__wvLoaded) return;
    s.__wvLoaded = true;
    $$('img[loading="lazy"]', s).forEach((img) => { img.loading = 'eager'; });
  }

  /* =========================================================
     Déplacements
     ========================================================= */
  function jump(i) {
    const x = slides[i].offsetLeft;
    if (lenis) lenis.scrollTo(x, { immediate: true, force: true });
    else wv.scrollLeft = x;
    onScroll();
  }

  function go(i, { instant = false } = {}) {
    i = clamp(i, 0, N - 1);
    // plusieurs diapositives d'un coup (liens data-wv-glide) : un peu plus long, sans dépasser le double
    const dist = Math.abs(i - (current < 0 ? i : current));
    target = anchor = i;
    if (instant || reduce) { jump(i); settled(); return; }
    const x = slides[i].offsetLeft;
    if (lenis) lenis.scrollTo(x, { duration: DURATION * Math.min(2, 1 + 0.14 * Math.max(0, dist - 1)), easing: EASE, force: true });
    else wv.scrollTo({ left: x, behavior: 'smooth' });
  }

  // saut lointain : fondu au noir, saut, retour
  let cutTimer = 0;
  function cut(i) {
    if (reduce) { go(i, { instant: true }); return; }
    target = anchor = clamp(i, 0, N - 1);
    clearTimeout(cutTimer);
    wv.classList.add('is-cut');
    cutTimer = setTimeout(() => {
      go(target, { instant: true });
      requestAnimationFrame(() => wv.classList.remove('is-cut'));
    }, 280);
  }

  function navigate(i, { glide = false } = {}) {
    announce = true;
    i = clamp(i, 0, N - 1);
    if (!glide && Math.abs(i - current) >= CUT_FROM) cut(i);
    else go(i);
  }
  const next = () => navigate(target + 1);
  const prev = () => navigate(target - 1);

  /* ---------- Calage après un geste ---------- */
  let wheelTimer = 0;
  let lastWheel = 0;
  window.addEventListener('wheel', (e) => {
    if (!lenis || locked() || e.ctrlKey) return;
    lastWheel = performance.now();
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => {
      // cible de la molette (là où Lenis se dirige) comparée à la dernière diapositive calée
      const d = lenis.targetScroll / W() - anchor;
      go(Math.abs(d) < SNAP_MIN ? anchor : anchor + Math.sign(d) * Math.ceil(Math.abs(d) - SNAP_MIN));
    }, WHEEL_IDLE);
  }, { passive: true });

  // défilement terminé (natif, focus, redimensionnement, fin d'animation) : calé, sinon sur la plus proche
  let idleTimer = 0;
  let frame = 0;
  wv.addEventListener('scroll', () => {
    if (!lenis && !frame) frame = requestAnimationFrame(() => { frame = 0; onScroll(); });
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      if (locked() || performance.now() - lastWheel < WHEEL_IDLE + 60) return;
      const p = pos() / W();
      const i = clamp(Math.round(p), 0, N - 1);
      if (Math.abs(p - i) * W() > 1.5) go(i);
      else settled();
    }, SCROLL_IDLE);
  }, { passive: true });

  /* ---------- Clavier ---------- */
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || locked()) return;
    const t = e.target instanceof Element ? e.target : document.body;
    if (t.closest('input, textarea, select, [contenteditable="true"]')) return;
    const inTabs = t.closest('[role="tablist"]');
    switch (e.key) {
      case 'ArrowRight': case 'PageDown': next(); break;
      case 'ArrowLeft': case 'PageUp': prev(); break;
      case 'ArrowDown': if (inTabs) return; next(); break;
      case 'ArrowUp': if (inTabs) return; prev(); break;
      case ' ': case 'Spacebar':
        if (t.closest('button, a, [role="tab"]')) return;   // Espace active le bouton
        if (e.shiftKey) prev(); else next();
        break;
      case 'Home': navigate(0); break;
      case 'End': navigate(N - 1); break;
      case 's': case 'S': openIndex(); break;
      case 'f': case 'F': toggleFullscreen(); break;
      default: return;
    }
    e.preventDefault();
  });

  /* ---------- Boutons et liens internes ---------- */
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-wv-go]');
    if (btn) {
      const v = btn.dataset.wvGo;
      if (v === 'next') next();
      else if (v === 'prev') prev();
      else navigate(Number(v));
      return;
    }
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = decodeURIComponent(a.getAttribute('href').slice(1));
    const k = id ? indexOf(document.getElementById(id)) : -1;
    if (k === -1) return;
    e.preventDefault();
    navigate(k, { glide: a.hasAttribute('data-wv-glide') });
  });

  // focus clavier (Tab) dans une autre diapositive : on y va
  wv.addEventListener('focusin', (e) => {
    const k = indexOf(e.target);
    if (k !== -1 && k !== target && !indexOpen) go(k);
  });

  // adresse modifiée à la main (#valeurs…)
  const fromHash = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    return id ? indexOf(document.getElementById(id)) : -1;
  };
  window.addEventListener('hashchange', () => { const k = fromHash(); if (k !== -1) navigate(k); });

  /* =========================================================
     Apparitions, diapositive par diapositive
     ========================================================= */
  // délais : dans l'ordre du document (les [data-reveal] de css/style.css lisent --d)
  slides.forEach((s) => $$('[data-reveal]', s).forEach((el, k) => {
    if (!el.style.getPropertyValue('--d')) el.style.setProperty('--d', `${100 + Math.min(k * 70, 840)}ms`);
  }));

  function activate(s) {
    if (s.classList.contains('is-in')) return;
    s.classList.add('is-in');
    $$('[data-reveal]', s).forEach((el) => el.classList.add('is-in'));
    const titlesToSweep = $$('[data-wv-gt]', s);
    titlesToSweep.forEach((el) => el.setAttribute('data-gt-lines', ''));
    if (titlesToSweep.length && window.GradientText) GradientText.init(s);
    $$('[data-wv-count]', s).forEach(count);
    $$('[data-wv-dots]', s).forEach((el) => el.__wvPlay && el.__wvPlay());
  }

  /* ---------- Compteurs ---------- */
  const fmt = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  if (!reduce) $$('[data-wv-count]').forEach((el) => { el.textContent = '0' + (el.dataset.suffix || ''); });
  function count(el) {
    const to = Number(el.dataset.wvCount);
    const suffix = el.dataset.suffix || '';
    if (reduce) { el.textContent = fmt(to) + suffix; return; }
    const t0 = performance.now() + 250;
    const dur = 1900;
    const tick = (t) => {
      const k = clamp((t - t0) / dur, 0, 1);
      el.textContent = fmt(to * (k === 1 ? 1 : 1 - Math.pow(2, -10 * k))) + suffix;
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ---------- Chiffres en points (diapositive 02) ----------
     <div data-wv-dots data-n="900" data-cols="30"><canvas></canvas></div> : n points sur cols colonnes, posés en bas
     du cadre, pas commun aux deux sens (le cadre est rempli en largeur ou en hauteur). Points éteints au repos ;
     à l'arrivée, ils s'allument dans l'ordre de lecture en passant par le dégradé habituel (couleur selon la colonne),
     puis prennent la couleur du texte. Le survol de la carte rejoue l'animation. */
  const GRAD = ['#d6b3ff', '#ffb592', '#fabb15', '#5fe219'].map((h) => {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  });
  const STOPS = [0, 0.55, 0.8, 1];
  const gradAt = (t) => {
    let k = 1;
    while (k < STOPS.length - 1 && t > STOPS[k]) k++;
    const u = clamp((t - STOPS[k - 1]) / (STOPS[k] - STOPS[k - 1]), 0, 1);
    return GRAD[k - 1].map((v, j) => v + (GRAD[k][j] - v) * u);
  };
  const outBack = (p) => 1 + 2.70158 * (p - 1) ** 3 + 1.70158 * (p - 1) ** 2;
  const hash = (i) => { const s = Math.sin(i * 12.9898) * 43758.5453; return s - Math.floor(s); };

  function initDots(el) {
    const n = Number(el.dataset.n) || 0;
    const cols = Number(el.dataset.cols) || n;
    const rows = Math.ceil(n / cols);
    const canvas = $('canvas', el);
    if (!n || !canvas) return;
    const ctx = canvas.getContext('2d');
    const SPREAD = Math.min(1.3, 0.25 + n * 0.0035);   // durée de l'allumage de tous les points (s)
    const POP = 0.45;                                    // apparition d'un point (s)
    const HEAT = 1;                                      // passage dans le dégradé (s)
    const delay = Float32Array.from({ length: n }, (_, i) => (i / Math.max(1, n - 1)) * SPREAD + hash(i + n) * 0.12);
    let w = 0, h = 0, dpr = 1, ink = [28, 27, 25];
    let t0 = reduce ? -Infinity : null;
    let raf = 0;

    function draw(now) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (!w || !h) return false;
      const cell = Math.min(w / cols, h / rows);
      const r0 = cell * 0.34;
      const oy = h - rows * cell;
      const t = t0 === null ? -1 : (now - t0) / 1000;
      const off = `rgba(${ink.join(',')},0.1)`;
      let busy = false;
      for (let i = 0; i < n; i++) {
        const cx = (i % cols + 0.5) * cell;
        const cy = oy + (Math.floor(i / cols) + 0.5) * cell;
        const ti = t0 === null ? -1 : t - delay[i];
        let r, color;
        if (ti <= 0) {
          r = r0 * 0.72; color = off;
          if (t0 !== null) busy = true;
        } else {
          const p = Math.min(1, ti / POP);
          const heat = Math.max(0, 1 - ti / HEAT);
          const g = gradAt(cols > 1 ? (i % cols) / (cols - 1) : 0.5);
          r = r0 * outBack(p) * (1 + 0.35 * heat);
          color = `rgb(${ink.map((v, j) => Math.round(v + (g[j] - v) * heat)).join(',')})`;
          if (p < 1 || heat > 0) busy = true;
        }
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(0.6, r), 0, Math.PI * 2);
        ctx.fill();
      }
      return busy;
    }
    const loop = (now) => { raf = draw(now) ? requestAnimationFrame(loop) : 0; };
    function resize() {
      w = el.clientWidth; h = el.clientHeight;
      dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      const m = getComputedStyle(el).color.match(/\d+(\.\d+)?/g);
      if (m) ink = m.slice(0, 3).map(Number);
      draw(performance.now());
    }
    el.__wvPlay = () => {
      if (reduce) return;
      t0 = performance.now() + 250;
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const card = el.closest('.wvfig');
    if (card) card.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse' || t0 === null || reduce) return;
      if (performance.now() - t0 > (SPREAD + HEAT + 0.2) * 1000) el.__wvPlay();
    });
    new ResizeObserver(resize).observe(el);
  }
  $$('[data-wv-dots]').forEach(initDots);

  // pictogrammes en points (diapositive 05) : un passage du flux au survol de toute la carte
  $$('[data-wv-replay]').forEach((card) => card.addEventListener('pointerenter', () => {
    const dots = $('[data-service-dots]', card);
    if (dots) dots.dispatchEvent(new CustomEvent('service-dots:play'));
  }));

  /* =========================================================
     Accordéon des secteurs (diapositive 03) : survol, focus ou clic ouvre un secteur.
     Tablette et mobile : cartes empilées, toutes ouvertes.
     ========================================================= */
  const STACKED = matchMedia('(max-width: 991px)');
  $$('[data-wv-acc]').forEach((acc) => {
    const items = $$('.wvsector', acc);
    let openItem = items.find((it) => it.classList.contains('is-open')) || items[0];
    const paint = () => items.forEach((it) => {
      const on = STACKED.matches || it === openItem;
      it.classList.toggle('is-open', it === openItem);
      $('.wvsector__toggle', it).setAttribute('aria-expanded', String(on));
      $('.wvsector__body', it).inert = !on;
    });
    const open = (it) => { openItem = it; paint(); };
    items.forEach((it) => {
      const btn = $('.wvsector__toggle', it);
      btn.addEventListener('click', () => open(it));
      btn.addEventListener('focus', () => open(it));
      it.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') open(it); });
    });
    STACKED.addEventListener('change', paint);
    paint();
  });

  /* =========================================================
     Onglets des profils (diapositive 14) : ↑ ↓ Début Fin dans la liste ; ← → restent à la présentation
     ========================================================= */
  $$('[data-wv-tabs]').forEach((box) => {
    const tabs = $$('[role="tab"]', box);
    const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));
    const select = (k, focus) => {
      tabs.forEach((t, j) => {
        t.setAttribute('aria-selected', String(j === k));
        t.tabIndex = j === k ? 0 : -1;
      });
      panels.forEach((p, j) => { if (p) p.hidden = j !== k; });
      box.dataset.sel = k;   // fond du panneau (css/work-at-verdon.css)
      if (focus) tabs[k].focus();
    };
    tabs.forEach((t, k) => {
      t.addEventListener('click', () => select(k));
      t.addEventListener('keydown', (e) => {
        const to = { ArrowDown: k + 1, ArrowUp: k - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        select((to + tabs.length) % tabs.length, true);
      });
    });
  });

  /* =========================================================
     Sommaire : liste des diapositives (d'après data-wv-title), saut en fondu derrière le panneau
     ========================================================= */
  const index = $('[data-wv-index]');
  const indexList = $('[data-wv-index-list]');
  const openBtn = $('[data-wv-index-open]');
  let lastFocus = null;
  let indexTimer = 0;

  if (index && indexList) {
    let group = null;   // dernière entrée de section : ses sous-diapositives (data-wv-sub) sont rangées dessous
    if (isSub.some(Boolean)) indexList.classList.add('wvindex__list--nested');
    slides.forEach((s, k) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.className = 'wvindex__item' + (isSub[k] ? ' wvindex__item--sub' : '');
      a.href = '#' + s.id;
      a.style.setProperty('--k', k);
      const num = document.createElement('span');
      num.className = 'wvindex__num';
      num.textContent = isSub[k] ? '' : nums[k];
      const name = document.createElement('span');
      name.className = 'wvindex__name';
      name.textContent = titles[k];
      a.append(num, name);
      a.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        announce = true;
        go(k, { instant: true });   // le panneau couvre l'écran : la diapositive est en place quand il s'efface
        closeIndex(false);
        slides[k].focus({ preventScroll: true });   // Tab reprend depuis la diapositive choisie
      });
      li.append(a);
      if (isSub[k] && group) {
        let sub = group.querySelector('.wvindex__sub');
        if (!sub) { sub = document.createElement('ol'); sub.className = 'wvindex__sub'; group.append(sub); }
        sub.append(li);
      } else {
        indexList.append(li);
        group = li;
      }
      indexItems.push(a);
    });

    index.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' || e.key === 's' || e.key === 'S') { e.preventDefault(); closeIndex(); return; }
      const k = indexItems.indexOf(document.activeElement);
      if (k !== -1 && /^Arrow(Up|Down|Left|Right)$/.test(e.key)) {
        e.preventDefault();
        const step = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1;
        indexItems[(k + step + N) % N].focus();
        return;
      }
      if (e.key !== 'Tab') return;
      const f = $$('a, button', index);
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    });
    index.addEventListener('click', (e) => { if (e.target === index) closeIndex(); });
    $('[data-wv-index-close]', index).addEventListener('click', () => closeIndex());
    if (openBtn) openBtn.addEventListener('click', openIndex);
  }

  function openIndex() {
    if (indexOpen || !index) return;
    indexOpen = true;
    lastFocus = document.activeElement;
    clearTimeout(indexTimer);
    index.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => index.classList.add('is-open')));
    if (openBtn) openBtn.setAttribute('aria-expanded', 'true');
    wv.inert = true;
    if (lenis) lenis.stop();
    (indexItems[current] || $('[data-wv-index-close]', index)).focus({ preventScroll: true });
  }

  function closeIndex(restoreFocus = true) {
    if (!indexOpen) return;
    indexOpen = false;
    index.classList.remove('is-open');
    if (openBtn) openBtn.setAttribute('aria-expanded', 'false');
    wv.inert = false;
    if (lenis) lenis.start();
    indexTimer = setTimeout(() => { if (!indexOpen) index.hidden = true; }, reduce ? 0 : 500);
    if (restoreFocus && lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  /* =========================================================
     Plein écran (mode présentation : la nav se masque)
     ========================================================= */
  const fsBtn = $('[data-wv-fullscreen]');
  const fsEnabled = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement;
  if (fsBtn && !fsEnabled) fsBtn.hidden = true;

  function toggleFullscreen() {
    if (!fsEnabled) return;
    if (fsElement()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else {
      const req = (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
      if (req && req.catch) req.catch(() => {});
    }
  }
  const onFullscreen = () => {
    const on = !!fsElement();
    root.classList.toggle('is-presenting', on);
    if (!fsBtn) return;
    fsBtn.setAttribute('aria-pressed', String(on));
    fsBtn.setAttribute('aria-label', on ? 'Quitter le plein écran' : 'Plein écran');
    fsBtn.title = on ? 'Quitter le plein écran (F)' : 'Plein écran (F)';
  };
  document.addEventListener('fullscreenchange', onFullscreen);
  document.addEventListener('webkitfullscreenchange', onFullscreen);
  if (fsBtn) fsBtn.addEventListener('click', toggleFullscreen);

  /* =========================================================
     Démarrage, redimensionnement
     ========================================================= */
  const start = Math.max(0, fromHash());
  anchor = target = start;
  setMode();
  jump(start);

  // redimensionnement (fenêtre, plein écran) : on reste sur la même diapositive
  let lastW = W();
  new ResizeObserver(() => {
    const w = W();
    if (w === lastW) return;
    lastW = w;
    if (lenis) lenis.resize();
    jump(target);
  }).observe(wv);

  SMOOTH.addEventListener('change', () => { setMode(); jump(target); });
})();
