/* =========================================================
   Verdon — page Science & Pharma · animations propres à la page
   (nav, intro du hero, Our approach, compteurs, FAQ, CTA + footer : js/main.js ; package 3D : js/components/package-3d.js ;
    cas d'étude : js/components/cases.js ; illustrations : js/components/iso-dots.js et service-dots.js)
   - Hero : la photo descend et le contenu s'efface pendant que « Our expertise » le recouvre
   - Our expertise : le texte passe de tertiaire à primaire, lettre après lettre, au scroll ; la section est épinglée
     le temps d'une hauteur d'écran quand elle tient dans l'écran (sinon les lettres suivent son passage)
   ========================================================= */
(() => {
  'use strict';

  const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);

  if (!hasGSAP || reduceMotion) return;

  gsap.registerPlugin(ScrollTrigger);

  /* ---------- Hero : sortie pendant que la section suivante le recouvre ---------- */
  gsap.timeline({ scrollTrigger: { trigger: '.phintro', start: 'top bottom', end: 'top top', scrub: true } })
    .to('[data-hero-media]', { yPercent: 7.4, ease: 'none' }, 0)   // 8 % de marge / 108 % de hauteur (css/data-center.css)
    .to('.phhero .dchero__body', { y: -120, opacity: 0.15, ease: 'none' }, 0);

  /* ---------- Our expertise : tertiaire → primaire, lettre après lettre ----------
     Chaque lettre dans un <span> (sans effet sur les retours à la ligne), bloc par bloc (titre, paragraphes) ;
     le texte entier reste lisible par les lecteurs d'écran dans .phintro__sr. */
  const box = $('[data-ph-chars]');
  if (!box) return;
  const chars = [];
  Array.from(box.children).forEach((block) => {
    const text = block.textContent.trim().replace(/\s+/g, ' ');
    const sr = document.createElement('span');
    sr.className = 'phintro__sr';
    sr.textContent = text;
    const vis = document.createElement('span');
    vis.setAttribute('aria-hidden', 'true');
    Array.from(text).forEach((c) => {
      if (c === ' ') { vis.appendChild(document.createTextNode(c)); return; }
      const s = document.createElement('span');
      s.className = 'phintro__char';
      s.textContent = c;
      chars.push(s);
      vis.appendChild(s);
    });
    block.replaceChildren(sr, vis);
  });

  let lit = 0;
  const light = (st) => {
    const n = Math.round(st.progress * chars.length);
    for (let i = Math.min(n, lit); i < Math.max(n, lit); i++) chars[i].classList.toggle('is-on', i < n);
    lit = n;
  };
  const section = $('.phintro');
  // épinglée si elle tient dans l'écran (min-height: 100vh : plus haute que l'écran = texte trop long pour lui) ;
  // sinon les lettres s'allument pendant son passage. Réévalué au redimensionnement.
  const fits = () => section.offsetHeight <= innerHeight + 1;
  let st = null, pinned = null;
  function build() {
    const p = fits();
    if (st && p === pinned) return false;
    if (st) st.kill(true);
    pinned = p;
    st = p
      ? ScrollTrigger.create({
        trigger: section, start: 'top top', end: '+=100%',
        pin: true, anticipatePin: 1,
        refreshPriority: 1, // créé après les déclencheurs de js/main.js plus bas dans la page : calculé avant eux
        onUpdate: light,
      })
      : ScrollTrigger.create({ trigger: box, start: 'top 75%', end: 'bottom 40%', scrub: true, onUpdate: light });
    return true;
  }
  build();
  let timer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(() => { if (build()) ScrollTrigger.refresh(); }, 250);
  });
})();
