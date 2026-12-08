/* =========================================================
   Verdon — page Spontaneous application · grand titre et chargement
   (nav, intro, FAQ, CTA + footer : js/main.js et js/components/ ; formulaire : js/components/apply-form.js ;
    e-mails copiés au clic et toast : js/contact.js)
   - Grand titre « SPONTANEOUS APPLICATION » : défilement en CSS (css/spontaneous-application.css), en pause hors de l'écran.
   - Chargement : nav → grand titre (intro de js/main.js) → formulaire puis carte des contacts, s'ils sont visibles à l'arrivée,
     à partir de INTRO et décalés selon leur position verticale ; le titre du formulaire balaie juste après l'arrivée de la carte.
     Ce qui est sous la ligne de flottaison apparaît au scroll, sans délai.
   - Life at Verdon : la photo collante glisse doucement dans son cadre pendant le passage de la section (comme sur la page
     Careers, js/careers.js, non chargé ici : il anime aussi le hero de Careers).
   ========================================================= */
(() => {
  'use strict';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hero = document.querySelector('.sphero');
  if (!hero) return;

  /* ---------- Life at Verdon : la photo glisse dans son cadre (marge de 6 % en haut et en bas, css/careers.css) ---------- */
  if (!reduceMotion && window.gsap && window.ScrollTrigger && document.querySelector('.crlife__pan')) {
    gsap.fromTo('.crlife__pan', { yPercent: -4.5 }, {
      yPercent: 4.5, ease: 'none',
      scrollTrigger: { trigger: '.crlife', start: 'top bottom', end: 'bottom top', scrub: true },
    });
  }

  /* ---------- Grand titre : défilement en pause hors de l'écran ---------- */
  const word = hero.querySelector('.sphero__word');
  if (word && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => word.classList.toggle('is-paused', !e.isIntersecting)).observe(word);
  }

  /* ---------- Chargement : du haut vers le bas ---------- */
  const INTRO = 0.75;       // s (grand titre : 0.45 s, intro de js/main.js)
  const PER_PX = 0.0008;    // s par px vers le bas (~0.4 s pour 500 px)
  const TITLE = 0.3;        // s entre l'arrivée de la carte et le balayage de son titre
  if (reduceMotion) return;
  const items = Array.from(hero.querySelectorAll('[data-reveal]'))
    .map((el) => ({ el, r: el.getBoundingClientRect() }))
    .filter(({ r }) => r.width > 0 && r.top < innerHeight);
  if (!items.length) return;
  const top = Math.min(...items.map(({ r }) => r.top));
  items.forEach(({ el, r }) => {
    const delay = INTRO + (r.top - top) * PER_PX;
    el.style.setProperty('--d', `calc(${el.style.getPropertyValue('--d') || '0s'} + ${delay.toFixed(2)}s)`);
    const title = el.querySelector(':scope > [data-gt-lines]');
    if (title) title.style.setProperty('--gt-delay', `${(delay + TITLE).toFixed(2)}s`);
  });
})();
