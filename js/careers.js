/* =========================================================
   Verdon — page Careers · animations propres à la page
   (nav, intro du hero, FAQ, CTA + footer : js/main.js ; pictogrammes en points : js/components/service-dots.js ;
    cas d'étude : js/components/cases.js ; formulaire : js/components/apply-form.js ;
    adresses copiées au clic : js/contact.js)
   - Hero : la photo descend et le contenu s'efface pendant que Why Verdon recouvre le hero
   - Life at Verdon : la photo collante glisse doucement dans son cadre pendant le passage de la section
   ========================================================= */
(() => {
  'use strict';

  const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!hasGSAP || reduceMotion) return;

  gsap.registerPlugin(ScrollTrigger);

  /* ---------- Hero : sortie pendant que la section suivante le recouvre ---------- */
  gsap.timeline({ scrollTrigger: { trigger: '.crwhy', start: 'top bottom', end: 'top top', scrub: true } })
    .to('[data-hero-media]', { yPercent: 7.4, ease: 'none' }, 0)   // 8 % de marge / 108 % de hauteur (css/data-center.css)
    .to('.crhero .dchero__body', { y: -120, opacity: 0.15, ease: 'none' }, 0);

  /* ---------- Life at Verdon : la photo glisse dans son cadre (marge de 6 % en haut et en bas, css/careers.css) ---------- */
  gsap.fromTo('.crlife__pan', { yPercent: -4.5 }, {
    yPercent: 4.5, ease: 'none',
    scrollTrigger: { trigger: '.crlife', start: 'top bottom', end: 'bottom top', scrub: true },
  });
})();
