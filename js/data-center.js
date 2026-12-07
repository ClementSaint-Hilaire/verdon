/* =========================================================
   Verdon — page Data center · animations propres à la page
   (nav, intro du hero, Our approach, compteurs, FAQ, CTA + footer : js/main.js ; package 3D : js/components/package-3d.js ;
    cas d'étude : js/components/cases.js)
   - Hero : la photo descend et le contenu s'efface pendant que la section suivante le recouvre
     (aussi chargé par les pages Energy et Chemical & Petrochemical, qui ont la même structure : hero puis .dcgrowth)
   ========================================================= */
(() => {
  'use strict';

  const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!hasGSAP || reduceMotion) return;

  gsap.registerPlugin(ScrollTrigger);

  /* ---------- Hero : sortie pendant que la section suivante le recouvre ---------- */
  gsap.timeline({ scrollTrigger: { trigger: '.dcgrowth', start: 'top bottom', end: 'top top', scrub: true } })
    .to('[data-hero-media]', { yPercent: 7.4, ease: 'none' }, 0)   // 8 % de marge / 108 % de hauteur (css/data-center.css)
    .to('.dchero__body', { y: -120, opacity: 0.15, ease: 'none' }, 0);
})();
