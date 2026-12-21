/* =========================================================
   Verdon — page About · animations propres à la page
   (nav, intro du hero, compteurs, FAQ, CTA + footer : js/main.js ; pictogrammes en points : js/components/service-dots.js)
   - Hero : la photo descend et le contenu s'efface pendant que Our story recouvre le hero
   - Our story : la 5e photo glisse sous le texte et prend toute la largeur (desktop)
   - Our team : la rangée de portraits glisse vers la gauche pendant que la section traverse l'écran (desktop) ;
     tablette et mobile : scroll horizontal natif (css/about.css)
   ========================================================= */
(() => {
  'use strict';

  const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);

  if (!hasGSAP || reduceMotion) return;

  gsap.registerPlugin(ScrollTrigger);

  /* ---------- Hero : sortie pendant que la section suivante le recouvre ---------- */
  gsap.timeline({ scrollTrigger: { trigger: '.abstory', start: 'top bottom', end: 'top top', scrub: true } })
    .to('[data-hero-media]', { yPercent: 7.4, ease: 'none' }, 0)   // 8 % de marge / 108 % de hauteur (css/about.css)
    .to('.abhero__body', { y: -120, opacity: 0.15, ease: 'none' }, 0);

  /* ---------- Our story : la 5e photo glisse sous le texte en prenant toute la largeur (desktop) ----------
     Dans le document, la photo est à sa place finale : toute la largeur, sous le texte, proportions de la photo.
     Au départ, elle est réduite à la largeur des autres photos et calée sur la colonne de droite : elle arrive
     comme une 5e photo de la quinconce. Une fois entière à l'écran (texte au-dessus), la section s'arrête le temps
     que la photo glisse vers la gauche et grandisse jusqu'à la largeur de la page, puis repart.
     Épinglage par transform (pas en position fixe) : la colonne de gauche, collante, garde sa place. */
  gsap.matchMedia().add('(min-width: 992px)', () => {
    const story = $('.abstory');
    const wide = $('[data-story-wide]');
    const morph = $('[data-story-morph]');
    const right = $('.abstory__right');
    const ref = $('.abstory__photo');
    const text = $('.abstory__text');
    if (!story || !wide || !morph || !right || !ref || !text) return;

    const from = () => ({
      x: right.getBoundingClientRect().left - wide.getBoundingClientRect().left,
      scale: ref.offsetWidth / wide.offsetWidth,
    });
    // haut de la photo pendant l'arrêt : la photo réduite entière à l'écran ; sur un écran bas, le texte
    // au-dessus d'elle passe d'abord (la photo dépasse alors en bas, au moins 120 px visibles)
    const restTop = () => {
      const h = window.innerHeight;
      const fit = h - wide.offsetHeight * from().scale - 32;
      const need = 96 + text.offsetHeight + (parseFloat(getComputedStyle(story).rowGap) || 0);   // nav, texte, écart
      return Math.round(Math.min(Math.max(fit, need), h - 120));
    };

    gsap.timeline({
      scrollTrigger: {
        trigger: wide,
        start: () => `top ${restTop()}px`,
        end: () => `+=${Math.round(window.innerHeight * 0.9)}`,
        pin: story, pinType: 'transform',
        scrub: 0.6, invalidateOnRefresh: true,
        refreshPriority: 1,   // créé après les déclencheurs de js/main.js plus bas dans la page : calculé avant eux
      },
    })
      .fromTo(morph, { x: () => from().x, scale: () => from().scale }, { x: 0, scale: 1, ease: 'power2.inOut', duration: 1 })
      .to({}, { duration: 0.15 });   // photo en grand : un temps avant que la section reparte

    return () => gsap.set(morph, { clearProps: 'transform' });
  });

  /* ---------- Our team : la piste glisse jusqu'au dernier portrait (même principe que la frise de l'accueil) ---------- */
  gsap.matchMedia().add('(min-width: 992px)', () => {
    const vp = $('[data-team]');
    const tr = $('[data-team-track]');
    if (!vp || !tr) return;
    const over = () => Math.max(0, tr.scrollWidth - vp.clientWidth);
    gsap.to(tr, {
      x: () => -over(), ease: 'none',
      scrollTrigger: { trigger: vp, start: 'top 85%', end: 'bottom 20%', scrub: 0.8, invalidateOnRefresh: true },
    });
  });
})();
