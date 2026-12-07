/* =========================================================
   Composant « Iso dots » — illustrations isométriques animées en matrice de points
   (pages Data center, Science & Pharma et Energy : visuels des 4 cartes d'enjeux, .dcard__img).
   Chaque scène est dessinée en projection isométrique 2:1 (pavés éclairés en haut à gauche, tubes, plans)
   dans un petit canvas hors écran d'un pixel par point, puis tramée comme le campus 3D
   (js/components/package-3d.js) : un point par cellule, rayon selon la luminosité du dessin,
   teinte du dessin (blanc / gris, ou le dégradé habituel lilas → pêche → ambre → vert, --gt-c1…--gt-c4).
   Les points éteints de la matrice forment un calque fixe, très léger.
   Scènes (SCENES, choisies par data-iso-dots) :
     schedule     délais : le planning (conception, fabrication, installation) se comprime contre l'échéance,
                  pendant que l'équipement critique, commandé dès la conception, avance sur la voie des achats
                  et arrive au jalon juste à temps
     integration  intégration : structure, froid, courant et sécurité arrivent chacun de leur côté
                  et s'assemblent autour des baies ; les interfaces s'allument, puis fluides et courant circulent
     quality      qualité : des skids de tuyauterie passent sous un portique de mesure ; la nappe laser
                  trace leur profil, chaque pièce contrôlée s'éclaire, son étiquette passe au vert, coche et cote
     scale        déploiement : depuis l'usine, des camions livrent le même module sur trois sites ;
                  les bâtiments s'élèvent module après module, chaque site terminé s'allume
   Page Science & Pharma (cartes « More capacity… ») :
     invest       investissement : les piles de pièces montent, leur sommet passe à l'ambre (à risque) et tombe
     annex        exigences réglementaires : salle propre, flux laminaire sur la ligne de remplissage,
                  particules de la zone voisine renvoyées par les parois
     continuity   continuité : les lignes tournent pendant qu'un module neuf arrive derrière la cloison et se raccorde
     qualify      qualification : chaque soudure s'allume et reçoit son étiquette, sa fiche rejoint le dossier,
                  l'essai de pression monte et le dossier complet est validé
   Page Energy (cartes « The energy transition… », un chiffre clé par carte) :
     grid         investissement réseau (+50 %) : la ligne passe de 4 à 6 pylônes, les câbles se tirent jusqu'au poste,
                  le courant circule et le poste s'allume
     transformer  délai d'équipement (4 ans) : le calendrier s'allume mois après mois pendant que le transformateur
                  se construit (plan, cuve, radiateurs et conservateur, traversées), livré en vert
     overrun      dépassement de coût (80 %) : trois piles de coût montent au-delà du plan du budget (blocs ambre)
     delay        retard (50 %) : à la date prévue, le bâtiment n'est qu'aux deux tiers ; la barre du temps continue
                  en ambre jusqu'à +50 % avant la pose du dernier module
   Page Chemical & Petrochemical (cartes « Every hour of shutdown matters », un chiffre clé par carte) :
     gasprice     coût de l'énergie (2.5×) : deux lignes identiques (gaz, four, production) ; la facture de celle de devant
                  monte à 5 pièces quand celle du fond s'arrête à 2 (au-delà du repère : ambre, onde)
     power        électricité belge (+12–23 %) : la ligne alimente l'usine ; sous le plafond du prix de vente,
                  la couche électricité enfle en deux temps (lilas → pêche → ambre) et écrase la marge (verte)
     queue        raccordement au réseau (7–10 ans) : les unités électriques attendent en file, les années s'allument
                  (8 à 10 en ambre) ; au bout de 10 ans, la première se raccorde (vert) et la file avance d'une place
     closures     fermetures (37 Mt) : une unité sur les 11 du complexe (≈ 9 %) s'arrête, passe à l'ambre et est démontée
                  bloc par bloc ; reste sa parcelle vide, marquée en ambre, et un segment éteint de la jauge de capacité
   Apparition : quand la carte reçoit .is-in (reveal.js), les points montent du bas.
   La boucle ne tourne que quand l'illustration est à l'écran ; image fixe si prefers-reduced-motion.
   ========================================================= */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const CELL = 4;          // pas de la grille de points (px CSS) quand l'illustration fait au moins WIDE px de large
  const CELL_S = 3;        // pas en dessous (vignettes de la maquette : 558 px), plus fin pour garder le détail
  const WIDE = 640;
  const ZS = 1.22;         // hauteur d'une unité verticale (projection 2:1 : vue plongeante à 30°)
  const TOP = 1, LEFT = 0.66, RIGHT = 0.4;   // éclairage des faces visibles : dessus, face avant gauche, face avant droite
  const EDGE = 0.55;       // luminosité des arêtes, en fraction de celle de la face
  const OFF_DOT = 0.2;     // rayon d'un point éteint, en fraction du pas
  const OFF_ALPHA = 0.1;   // opacité des points éteints
  const START = 0.2;       // délai de l'apparition après .is-in sur la carte (s)
  const RISE = 0.8;        // durée de la montée de bas en haut (s)
  const JITTER = 0.2;      // désordre ajouté au délai de chaque point (s)
  const POP = 0.45;        // durée d'apparition d'un point (s)
  const REVEAL_END = RISE + JITTER + POP;
  const TAU = Math.PI * 2;

  // couleurs du dégradé (rgb 0 → 255), lues sur les jetons CSS
  const doc = getComputedStyle(document.documentElement);
  const hex = (name, fallback) => {
    const h = (doc.getPropertyValue(name).trim() || fallback).replace('#', '');
    const n = parseInt(h.length === 3 ? h.replace(/./g, '$&$&') : h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const GRADIENT = [hex('--gt-c1', '#d6b3ff'), hex('--gt-c2', '#ffb592'), hex('--gt-c3', '#fabb15'), hex('--gt-c4', '#5fe219')];
  const WHITE = [255, 255, 255];
  const mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
  // position u (0 → 1) dans le dégradé, lilas dominant comme Gradient text
  const ramp = (u) => (u < 0.62 ? mix(GRADIENT[0], GRADIENT[1], Math.max(0, u) / 0.62)
    : u < 0.82 ? mix(GRADIENT[1], GRADIENT[2], (u - 0.62) / 0.2)
    : mix(GRADIENT[2], GRADIENT[3], Math.min(1, (u - 0.82) / 0.18)));

  const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const inOut = (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);
  const easeOut = (p) => 1 - (1 - p) ** 3;
  const easeIn = (p) => p ** 3;
  const outBack = (p) => 1 + 2.70158 * (p - 1) ** 3 + 1.70158 * (p - 1) ** 2;
  const hash = (i) => { const s = Math.sin(i * 12.9898) * 43758.5453; return s - Math.floor(s); };

  /* ---------- Dessin isométrique ----------
     Repère : x vers le bas à droite, y vers le bas à gauche, z vers le haut ; on voit les faces +x, +y et +z.
     Matières : un nombre = gris (luminosité 0 → 1) ; { u, t, a } = position dans le dégradé (u, absente : blanc),
     luminosité (t) et opacité (a). Ordre de dessin : du fond vers l'avant (peintre), réglé scène par scène ;
     s.later(clé, fn) + s.flush() trient les objets mobiles par profondeur (clé ≈ x + y).
     s.clip = [x0, x1] : ne dessine que la tranche de la scène comprise entre ces deux plans x (portique de mesure). */
  function painter(ctx) {
    const s = { U: 1, ox: 0, oy: 0, a: 1, clip: null, time: 0 };
    const queue = [];
    const P = (x, y, z) => [s.ox + (x - y) * s.U, s.oy + ((x + y) / 2 - z * ZS) * s.U];
    const inClip = (x) => !s.clip || (x >= s.clip[0] && x < s.clip[1]);

    function paint(m, shade) {
      let c = WHITE, t = 1, a = 1;
      if (typeof m === 'number') t = m;
      else { t = m.t ?? 1; a = m.a ?? 1; if (m.u != null) c = ramp(m.u); }
      ctx.globalAlpha = clamp(s.a * a);
      const k = t * shade;
      return `rgb(${(c[0] * k) | 0},${(c[1] * k) | 0},${(c[2] * k) | 0})`;
    }
    function trace(pts, close) {
      ctx.beginPath();
      pts.forEach((p, i) => { const [x, y] = P(p[0], p[1], p[2]); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
      if (close) ctx.closePath();
    }
    function face(pts, m, shade) {
      trace(pts, true);
      ctx.fillStyle = paint(m, shade); ctx.fill();
      // arêtes un peu plus sombres : les volumes se détachent dans la trame (le trait couvre aussi les jointures)
      ctx.strokeStyle = paint(m, shade * EDGE); ctx.lineWidth = 0.6; ctx.lineJoin = 'round'; ctx.stroke();
    }
    function stroke(pts, w, m, shade, close = false) {
      const c = paint(m, shade);
      trace(pts, close);
      ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
    }

    // cadrage : les points [x, y, z] donnés (extrémités visibles de la scène) remplissent la grille, à `pad` près
    s.fit = (pts, cols, rows, pad) => {
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const [x, y, z] of pts) {
        const sx = x - y, sy = (x + y) / 2 - z * ZS;
        x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
      }
      s.U = Math.min((cols * (1 - 2 * pad)) / (x1 - x0), (rows * (1 - 2 * pad)) / (y1 - y0));
      s.ox = cols / 2 - (s.U * (x0 + x1)) / 2;
      s.oy = rows / 2 - (s.U * (y0 + y1)) / 2;
    };
    // pavé (h = 0 : dessus seul, pour les marquages au sol)
    s.box = (x, y, z, w, d, h, m) => {
      if (s.clip) {
        const x0 = Math.max(x, s.clip[0]), x1 = Math.min(x + w, s.clip[1]);
        if (x1 <= x0) return;
        x = x0; w = x1 - x0;
      }
      if (w <= 0 || d <= 0 || h < 0) return;
      const X = x + w, Y = y + d, Z = z + h;
      if (h > 0) {
        face([[X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z]], m, RIGHT);
        face([[x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]], m, LEFT);
      }
      face([[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]], m, TOP);
    };
    // polygone plan (fanion, étiquette, nappe laser…), éclairage donné
    s.poly = (pts, m, shade = 1) => {
      if (!inClip(pts.reduce((v, p) => v + p[0], 0) / pts.length)) return;
      face(pts, m, shade);
    };
    // trait d'épaisseur fixe (w en points)
    s.line = (a, b, w, m, shade = 1) => { if (inClip((a[0] + b[0]) / 2)) stroke([a, b], w, m, shade); };
    s.path = (pts, w, m, shade = 1) => { if (inClip(pts[0][0])) stroke(pts, w, m, shade); };
    // cercle dans un plan (axe : normale du plan), plein si w = 0 ; [a0, a1] : arc
    s.ring = (c, r, axis, w, m, a0 = 0, a1 = TAU) => {
      if (!inClip(c[0])) return;
      const n = Math.max(8, Math.ceil(((a1 - a0) / TAU) * 32)), pts = [];
      for (let i = 0; i <= n; i++) {
        const q = a0 + ((a1 - a0) * i) / n, u = Math.cos(q) * r, v = Math.sin(q) * r;
        pts.push(axis === 'z' ? [c[0] + u, c[1] + v, c[2]] : axis === 'x' ? [c[0], c[1] + u, c[2] + v] : [c[0] + u, c[1], c[2] + v]);
      }
      if (w) stroke(pts, w, m, 1);
      else face(pts, m, 1);
    };
    // tube (conduite, câble, mât) : corps dans l'ombre, reflet décalé vers la lumière
    s.tube = (a, b, r, m) => {
      if (s.clip) {
        if (a[1] === b[1] && a[2] === b[2]) {   // tube parallèle à x : coupé par les plans
          const lo = Math.max(Math.min(a[0], b[0]), s.clip[0]), hi = Math.min(Math.max(a[0], b[0]), s.clip[1]);
          if (hi <= lo) return;
          a = [lo, a[1], a[2]]; b = [hi, b[1], b[2]];
        } else if (!inClip((a[0] + b[0]) / 2)) return;
      }
      const p = P(a[0], a[1], a[2]), q = P(b[0], b[1], b[2]);
      let nx = p[1] - q[1], ny = q[0] - p[0];
      const len = Math.hypot(nx, ny) || 1;
      nx /= len; ny /= len;
      if (nx * -0.6 + ny * -0.8 < 0) { nx = -nx; ny = -ny; }   // côté éclairé : en haut à gauche
      const w = 2 * r * s.U, o = w * 0.22;
      ctx.lineCap = 'round';
      ctx.strokeStyle = paint(m, LEFT * 0.8); ctx.lineWidth = w;
      ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
      ctx.strokeStyle = paint(m, TOP); ctx.lineWidth = w * 0.45;
      ctx.beginPath(); ctx.moveTo(p[0] + nx * o, p[1] + ny * o); ctx.lineTo(q[0] + nx * o, q[1] + ny * o); ctx.stroke();
    };
    s.later = (key, fn) => queue.push([key, fn]);
    s.flush = () => { queue.sort((p, q) => p[0] - q[0]).forEach(([, fn]) => fn()); queue.length = 0; };
    return s;
  }

  /* ---------- Scènes ----------
     frame : points [x, y, z] qui bordent l'illustration (ce qui dépasse, en mouvement, sort du cadre) ; period : durée d'une boucle (s) ;
     still : instant de la boucle affiché sans animation (prefers-reduced-motion) ;
     draw(s, t) : t = avancement dans la boucle (0 → 1), s.time = temps écoulé (s) pour les mouvements continus */
  const SCENES = {
    /* Increasing Schedule Pressure */
    schedule: {
      period: 9, still: 0.66,
      frame: [[0.1, 9.75, 0], [1.2, 1.5, 3.3], [19, 0.1, 0], [18.9, 9.75, 0]],
      draw(s, t) {
        const X0 = 0.8, GAP = 0.35, CW = 3.4, SQ = 0.35;   // départ du planning, écart entre phases, longueur de l'équipement, compression
        const PHASES = [6, 7, 5];                          // conception, fabrication, installation
        const k = 1 - SQ * (inOut(seg(t, 0.08, 0.55)) - inOut(seg(t, 0.8, 0.98)));
        const L = PHASES.map((v) => v * k);
        const xm = X0 + L[0] + L[1] + 2 * GAP;                                    // jalon : début de l'installation
        const xmEnd = X0 + (PHASES[0] + PHASES[1]) * (1 - SQ) + 2 * GAP;
        // l'équipement part dès la conception et arrive au jalon quand la compression s'arrête ;
        // il s'efface en fin de boucle et revient au départ
        const away = t > 0.88;
        const ca = away ? seg(t, 0.9, 1) : 1 - seg(t, 0.8, 0.88);
        const cx = away ? X0 : X0 + (xmEnd - 0.3 - CW - X0) * inOut(seg(t, 0.02, 0.55));
        const ok = seg(t, 0.55, 0.6) * (1 - seg(t, 0.8, 0.88));                  // arrivé à temps

        // calendrier au sol : 9 mois × 4 semaines
        for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) s.box(i * 2.1 + 0.1, j * 2.45 + 0.1, -0.2, 1.9, 2.25, 0.2, 0.26);

        // jalon tracé au sol sur les deux voies : ambre sous pression, vert à l'arrivée
        const mile = { u: 0.84 + 0.16 * ok };
        s.line([xm, 0.2, 0], [xm, 9.6, 0], 1.2, mile);

        // voie des achats : rail, parcouru en dégradé derrière l'équipement
        for (let x = X0; x < 19; x += 0.5) {
          const done = !away && x + 0.5 <= cx + 0.1;
          s.box(x, 2.1, 0, 0.44, 0.5, 0.18, done ? { u: ((x - X0) / (xmEnd - X0)) * 0.8, a: ca } : 0.5);
        }
        // mât du jalon et fanion, derrière la voie des achats
        const fy = 0.45, flap = Math.sin(s.time * 5) * 0.15;
        s.tube([xm, fy, 0], [xm, fy, 4.9], 0.09, 0.85);
        s.poly([[xm, fy, 4.9], [xm + 2.1, fy, 4.5 + flap], [xm, fy, 4.05]], mile, 0.95);

        // onde à l'arrivée
        const w = seg(t, 0.55, 0.8);
        if (w > 0 && w < 1) s.ring([cx + CW / 2, 2.35, 0.02], 2.2 + w * 3, 'z', 1, { u: 1, a: 1 - w });

        // équipement critique (transformateur) : cuve, ailettes, conservateur, traversées
        s.a = ca;
        const cy = 1.05;
        s.box(cx, cy, 0.18, CW, 2.6, 2.3, 0.94);
        for (let j = 0; j < 3; j++) s.box(cx + CW, cy + 0.35 + j * 0.78, 0.45, 0.38, 0.2, 1.7, 0.8);
        for (let i = 0; i < 4; i++) s.box(cx + 0.4 + i * 0.8, cy + 2.6, 0.45, 0.2, 0.38, 1.7, 0.8);
        s.box(cx + 0.45, cy + 0.3, 2.48, 0.22, 0.22, 0.4, 0.8);
        s.tube([cx + 0.4, cy + 0.42, 2.98], [cx + 2.8, cy + 0.42, 2.98], 0.32, 0.88);
        for (let i = 0; i < 3; i++) s.tube([cx + 0.9 + i * 0.85, cy + 1.75, 2.48], [cx + 0.9 + i * 0.85, cy + 1.75, 3.25], 0.14, 0.95);
        s.a = 1;

        // voie du projet : deux tâches par phase, en escalier (Gantt) ; l'installation s'allume à l'arrivée
        const bars = [];
        let x = X0;
        L.forEach((len, i) => { bars.push([x, len, i]); x += len + GAP; });
        for (const row of [0, 1]) for (const [bx, len, i] of bars) {
          const x0 = bx + (row ? len * 0.3 : 0), y0 = row ? 7.3 : 5.6;
          s.box(x0, y0, 0, len * 0.7, 1.35, 0.9, i === 2 ? 0.55 : i ? 0.78 : 0.94);
          if (i === 2 && ok > 0) s.box(x0, y0, 0, len * 0.7, 1.35, 0.9, { u: 1, a: ok });
        }

        // échéance qui avance : panneau à horloge (aiguilles qui s'emballent), chevrons qui poussent pendant la compression
        const xd = x - GAP + 0.45;
        s.box(xd, 5.3, 0, 0.4, 3.6, 3.4, { u: 0.72 });
        const cc = [xd + 0.4, 7.1, 1.75], q = -s.time * 4;
        s.ring(cc, 1.3, 'x', 1.1, 0.95);
        s.line(cc, [cc[0], cc[1] + Math.cos(q) * 1, cc[2] + Math.sin(q) * 1], 1, 0.95);
        s.line(cc, [cc[0], cc[1] + Math.cos(q / 12) * 0.62, cc[2] + Math.sin(q / 12) * 0.62], 1.3, 0.95);
        const push = Math.sin(Math.PI * seg(t, 0.08, 0.55));
        if (push > 0.01) for (let j = 0; j < 3; j++) {
          const c = xd + 0.9 + j * 1.1;
          const a = push * (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(s.time * 7 + j * 1.3)));
          s.poly([[c, 7.1, 0.02], [c + 0.9, 6.05, 0.02], [c + 1.25, 6.05, 0.02], [c + 0.35, 7.1, 0.02], [c + 1.25, 8.15, 0.02], [c + 0.9, 8.15, 0.02]], { u: 0.76, a });
        }
      },
    },

    /* Complex Technical Integration */
    integration: {
      period: 10, still: 0.62,
      frame: [[4.1, 2.1, 5.9], [0.4, 7.5, 0], [17.4, 2.9, 0], [14, 9, -0.4]],
      draw(s, t) {
        const COOL = 0.04, SAFE = 0.5, POWER = 0.84, OK = 1;   // couleur de chaque système dans le dégradé
        // amarrage : structure d'en haut, froid depuis la gauche, courant depuis la droite, sécurité depuis l'avant
        const FROM = [[0, 0, 7], [-9, 0, 0], [0, -9, 0], [0, 8, 3]];
        const dock = (i) => Math.min(easeOut(seg(t, 0.05 + i * 0.09, 0.23 + i * 0.09)), 1 - easeIn(seg(t, 0.86 + i * 0.025, 0.96 + i * 0.01)));
        const D = FROM.map((_, i) => dock(i));
        const O = FROM.map((f, i) => f.map((v) => v * (1 - D[i])));
        const use = (i) => { s.a = clamp(D[i] * 1.6); return O[i]; };
        const flow = seg(t, 0.47, 0.52) * (1 - seg(t, 0.82, 0.86));   // fluides et courant en circulation
        const T = s.time;
        const RACKS = [5, 7, 9, 11];

        // dalle technique
        s.box(4, 2, -0.4, 10, 7, 0.4, 0.4);

        // froid : groupe froid (ventilateurs qui tournent), sortie des conduites
        let [dx, dy, dz] = use(1);
        s.box(dx + 0.4, dy + 4.2, dz, 2.8, 3.3, 1.8, 0.82);
        for (let f = 0; f < 2; f++) {
          const c = [dx + 1.1 + f * 1.4, dy + 5.85, dz + 1.8];
          s.ring(c, 0.55, 'z', 1, { u: COOL });
          for (let b = 0; b < 3; b++) {
            const q = T * 4 + (b * TAU) / 3;
            s.line(c, [c[0] + Math.cos(q) * 0.5, c[1] + Math.sin(q) * 0.5, c[2]], 0.8, { u: COOL, t: 0.8 });
          }
        }

        // structure, côté fond : poteaux et poutres arrière
        [dx, dy, dz] = use(0);
        const col = (x, y) => s.box(dx + x, dy + y, dz, 0.35, 0.35, 5.6, 0.9);
        col(4.1, 2.1); col(13.55, 2.1); col(4.1, 8.55);
        s.box(dx + 4.1, dy + 2.1, dz + 5.25, 9.8, 0.35, 0.35, 0.9);
        s.box(dx + 4.1, dy + 2.45, dz + 5.25, 0.35, 6.45, 0.35, 0.9);

        // courant : tableau et onduleurs, colonne montante
        [dx, dy, dz] = use(2);
        s.box(dx + 14.8, dy + 2.9, dz, 2.6, 2, 2.6, 0.85);
        for (let i = 0; i < 3; i++) {
          const x = dx + 15 + i * 0.82;
          s.poly([[x, dy + 4.9, dz + 0.3], [x + 0.62, dy + 4.9, dz + 0.3], [x + 0.62, dy + 4.9, dz + 2.2], [x, dy + 4.9, dz + 2.2]], { u: POWER, t: 0.55 }, LEFT);
        }
        s.box(dx + 15.5, dy + 3.4, dz + 2.6, 0.5, 0.5, 1.45, { u: POWER, t: 0.85 });

        // baies, rangée du fond
        s.a = 1;
        const rack = (x, y, front) => {
          s.box(x, y, 0, 1.85, 1.2, 3.2, 0.88);
          s.poly([[x + 0.15, y + 1.2, 0.2], [x + 1.7, y + 1.2, 0.2], [x + 1.7, y + 1.2, 3], [x + 0.15, y + 1.2, 3]], 0.42, LEFT);
          if (!front) return;
          for (let j = 0; j < 4; j++) {   // voyants des serveurs
            const on = flow > 0 && hash(x * 13 + j * 7 + Math.floor(T * 3)) > 0.45;
            const z = 0.55 + j * 0.65;
            s.poly([[x + 0.3, y + 1.2, z], [x + 0.9, y + 1.2, z], [x + 0.9, y + 1.2, z + 0.22], [x + 0.3, y + 1.2, z + 0.22]], on ? { u: OK, a: flow } : 0.3, LEFT);
          }
        };
        RACKS.forEach((x) => rack(x, 3, false));

        // courant : gaine au-dessus de la rangée du fond, dérivations vers les baies
        [dx, dy, dz] = use(2);
        s.box(dx + 5, dy + 3.35, dz + 4.05, 11, 0.5, 0.3, { u: POWER, t: 0.85 });
        if (flow > 0) for (let q = 0; q < 4; q++) {
          const x = 15.5 - ((T * 4 + q * 2.75) % 10.5);
          s.box(dx + x, dy + 3.35, dz + 4.05, 0.5, 0.5, 0.32, { u: 0.96, a: flow * s.a });
        }
        RACKS.forEach((x) => s.line([dx + x + 0.92, dy + 3.6, dz + 4.05], [dx + x + 0.92, dy + 3.6, dz + 3.2], 0.8, { u: POWER, t: 0.7 }));

        // froid : départ, colonne montante, collecteurs au-dessus de l'allée, piquages vers les baies
        [dx, dy, dz] = use(1);
        for (let p = 0; p < 2; p++) {
          const y = dy + 5 + p * 0.75, z = dz + 4.45, m = { u: COOL, t: p ? 0.8 : 0.95 };
          s.tube([dx + 3.2, y, dz + 1.2], [dx + 3.65, y, dz + 1.2], 0.22, m);
          s.tube([dx + 3.65, y, dz + 1.2], [dx + 3.65, y, z], 0.22, m);
          s.tube([dx + 3.65, y, z], [dx + 13, y, z], 0.22, m);
          for (const x of [6, 8, 10, 12]) s.tube([dx + x, y, z], [dx + x, y, z - 0.7], 0.14, m);
          if (flow > 0) for (let q = 0; q < 4; q++) {
            const x = 3.65 + ((T * 3 + q * 2.35 + p * 1.2) % 9.4);
            s.tube([dx + x, y, z], [dx + Math.min(13, x + 0.5), y, z], 0.27, { u: 0.2, a: flow * s.a });
          }
        }

        // baies, rangée de devant ; gaine et dérivations au-dessus
        s.a = 1;
        RACKS.forEach((x) => rack(x, 6.6, true));
        [dx, dy, dz] = use(2);
        s.box(dx + 14.3, dy + 3.85, dz + 4.05, 0.5, 3.6, 0.3, { u: POWER, t: 0.85 });
        s.box(dx + 5, dy + 6.95, dz + 4.05, 9.3, 0.5, 0.3, { u: POWER, t: 0.85 });
        if (flow > 0) for (let q = 0; q < 3; q++) {
          const x = 13.8 - ((T * 4 + q * 3) % 8.8);
          s.box(dx + x, dy + 6.95, dz + 4.05, 0.5, 0.5, 0.32, { u: 0.96, a: flow * s.a });
        }
        RACKS.forEach((x) => s.line([dx + x + 0.92, dy + 7.2, dz + 4.05], [dx + x + 0.92, dy + 7.2, dz + 3.2], 0.8, { u: POWER, t: 0.7 }));

        // sécurité : réseau sprinkler (deux antennes et leurs têtes), détecteurs qui clignotent
        [dx, dy, dz] = use(3);
        for (const x of [6.9, 11.1]) {
          s.tube([dx + x, dy + 2.4, dz + 5], [dx + x, dy + 8.5, dz + 5], 0.14, { u: SAFE, t: 0.95 });
          for (const y of [3.3, 5.4, 7.5]) {
            s.tube([dx + x, dy + y, dz + 5], [dx + x, dy + y, dz + 4.68], 0.07, { u: SAFE });
            s.ring([dx + x, dy + y, dz + 4.62], 0.22, 'z', 0.9, { u: SAFE });
          }
          const blinkOn = 0.5 + 0.5 * Math.sin(T * 3 + x);
          s.box(dx + x - 0.15, dy + 8.2, dz + 5.12, 0.3, 0.3, 0.2, { u: SAFE, t: 0.5 + 0.5 * blinkOn });
        }

        // structure, côté avant : poutres intermédiaires, poutres et poteau avant
        [dx, dy, dz] = use(0);
        for (const x of [6.75, 10.95]) s.box(dx + x, dy + 2.45, dz + 5.25, 0.35, 6.1, 0.3, 0.8);
        s.box(dx + 13.55, dy + 2.45, dz + 5.25, 0.35, 6.45, 0.35, 0.9);
        s.box(dx + 4.45, dy + 8.55, dz + 5.25, 9.1, 0.35, 0.35, 0.9);
        col(13.55, 8.55);

        // interfaces : chaque système qui s'amarre allume ses points de raccordement
        const node = (x, y, z, a) => { if (a > 0.01) s.box(x - 0.2, y - 0.2, z, 0.4, 0.4, 0.25, { u: OK, a }); };
        s.a = 1;
        // éclat à l'amarrage, qui s'éteint en ~2 s
        const glow = (i) => { const a = 0.23 + i * 0.09; return seg(t, a - 0.02, a) * (1 - seg(t, a, a + 0.22)); };
        [[4.27, 2.27], [13.72, 2.27], [4.27, 8.72], [13.72, 8.72]].forEach(([x, y]) => node(x, y, 0, glow(0)));
        for (const x of [6, 8, 10, 12]) { node(x, 5, 3.6, glow(1)); node(x, 5.75, 3.6, glow(1)); }
        RACKS.forEach((x) => { node(x + 0.92, 3.6, 3.2, glow(2)); node(x + 0.92, 7.2, 3.2, glow(2)); });
        for (const x of [6.9, 11.1]) for (const y of [2.6, 8.3]) node(x, y, 5.1, glow(3));
      },
    },

    /* Uncompromising Quality Requirements */
    quality: {
      period: 4.5, still: 0.62,
      frame: [[3, 6.3, 0], [12.25, 0.9, 5.65], [22, 1.9, 0], [22, 6.3, 0]],
      draw(s, t) {
        const G = 12.5, SP = 8.5, MW = 5;   // plan du portique, écart entre deux skids, longueur d'un skid
        const T = s.time;
        const RAW = { frame: 0.58, pipe: 0.55, valve: 0.6, tag: 0.45 };
        const DONE = { frame: 0.95, pipe: 0.95, valve: 1, tag: { u: 1 } };

        // convoyeur : bande dont les lattes avancent avec les skids
        s.box(0, 1.9, 0, 25, 4.4, 0.8, 0.36);
        const off = (t * SP) % 0.85;
        for (let x = off - 0.85; x < 25; x += 0.85) if (x > 0 && x < 24.8) s.box(x, 1.95, 0.8, 0.18, 4.3, 0, 0.56);

        // skids : châssis, traverses, deux conduites à brides, vanne et volant, étiquette de traçabilité
        const mods = [];
        for (let k = 0; k < 4; k++) {
          const mx = -5.5 + SP * (k + t);
          const a = clamp((mx + 5) / 2.5) * clamp((25.5 - mx - MW) / 2.5);
          if (a > 0) mods.push([mx, a]);
        }
        const skid = (mx, m) => {
          s.box(mx, 2.55, 0.8, MW, 3.3, 0.32, m.frame);
          s.box(mx + 0.9, 2.75, 1.12, 0.3, 2.9, 0.28, m.frame);
          s.box(mx + 3.8, 2.75, 1.12, 0.3, 2.9, 0.28, m.frame);
          for (const y of [3.45, 4.95]) {
            s.tube([mx + 0.15, y, 1.8], [mx + MW - 0.15, y, 1.8], 0.4, m.pipe);
            s.tube([mx + 0.15, y, 1.8], [mx + 0.45, y, 1.8], 0.56, m.pipe);
            s.tube([mx + MW - 0.45, y, 1.8], [mx + MW - 0.15, y, 1.8], 0.56, m.pipe);
          }
          s.box(mx + 2.1, 4.6, 2.05, 0.8, 0.7, 0.55, m.valve);
          s.line([mx + 2.5, 4.95, 2.6], [mx + 2.5, 4.95, 3], 1, m.valve);
          s.ring([mx + 2.5, 4.95, 3.05], 0.5, 'z', 1.1, m.valve);
          s.poly([[mx + 3.4, 5.42, 1.1], [mx + 4.4, 5.42, 1.1], [mx + 4.4, 5.42, 1.75], [mx + 3.4, 5.42, 1.75]], m.tag, LEFT);
        };

        // portique : poteau arrière
        s.box(G - 0.25, 0.9, 0, 0.5, 0.5, 5.2, 0.8);
        // passe 1 : parties pas encore contrôlées (en amont du portique)
        s.clip = [-Infinity, G];
        mods.forEach(([mx, a]) => { s.a = a; skid(mx, RAW); });
        s.clip = null; s.a = 1;
        // nappe laser dans le plan du portique, ligne de balayage qui monte et descend
        s.poly([[G, 1.4, 0.8], [G, 6.9, 0.8], [G, 6.9, 4.6], [G, 1.4, 4.6]], { u: 0.08, a: 0.24 });
        const zs = 0.9 + 3.6 * (0.5 - 0.5 * Math.cos(T * 3));
        s.line([G, 1.4, zs], [G, 6.9, zs], 1.1, { u: 0.25 });
        // passe 2 : parties contrôlées (en aval)
        s.clip = [G, Infinity];
        mods.forEach(([mx, a]) => { s.a = a; skid(mx, DONE); });
        s.clip = null; s.a = 1;

        // trace du laser sur les pièces traversées : profil du châssis, demi-cercles des conduites
        const laser = { u: 0.35 };
        mods.forEach(([mx]) => {
          if (G <= mx || G >= mx + MW) return;
          s.path([[G, 2.55, 1.12], [G, 5.85, 1.12], [G, 5.85, 0.8]], 0.9, laser);
          for (const y of [3.45, 4.95]) s.ring([G, y, 1.8], G - mx < 0.45 || mx + MW - G < 0.45 ? 0.56 : 0.4, 'x', 0.9, laser, -Math.PI / 4, (3 * Math.PI) / 4);
          if (G > mx + 2.1 && G < mx + 2.9) s.path([[G, 4.6, 2.6], [G, 5.3, 2.6], [G, 5.3, 2.05]], 0.9, laser);
        });

        // contrôle validé : cote le long du châssis, coche au-dessus du skid
        mods.forEach(([mx, a]) => {
          const d = mx - G;   // avance après le portique
          if (d <= 0) return;
          const grow = easeOut(seg(d, 0, 2.5)), fade = a * (1 - seg(d, 6, 8));
          const cy = 6.55, x1 = mx + MW * grow;
          s.line([mx, cy, 0.85], [x1, cy, 0.85], 0.8, { u: 0.55, a: fade });
          s.line([mx, cy, 0.55], [mx, cy, 1.15], 0.8, { u: 0.55, a: fade });
          if (grow > 0.98) s.line([x1, cy, 0.55], [x1, cy, 1.15], 0.8, { u: 0.55, a: fade });
          const ck = seg(d, 0.6, 2), cx = mx + 2.5, cz = 3.7 + 0.5 * easeOut(ck);
          if (ck > 0) s.path([[cx - 0.7, 4.2, cz + 0.5], [cx - 0.2, 4.2, cz], [cx + 0.9, 4.2, cz + 1.1]], 1.6, { u: 1, a: fade * ck });
        });

        // portique : traverse, tête de mesure, poteau avant
        s.box(G - 0.25, 0.9, 5.2, 0.5, 6.5, 0.45, 0.85);
        s.box(G - 0.45, 3.4, 4.6, 0.9, 1.4, 0.6, 0.92);
        s.box(G - 0.12, 3.9, 4.45, 0.24, 0.4, 0.15, { u: 0.25 });
        s.box(G - 0.25, 6.9, 0, 0.5, 0.5, 5.2, 0.85);
      },
    },

    /* Deployment at Scale */
    scale: {
      period: 12, still: 0.8,
      frame: [[2, 19.5, 0], [3, 3, 2.2], [19.5, 2, 0], [19.5, 19.5, 0]],
      draw(s, t) {
        const R0 = 9.6, R1 = 11.4, RC = 10.5;   // routes en croix (bords, axe)
        const SITES = [[13, 2], [2, 13], [13, 13]];   // ordre du programme : droite, gauche, devant
        const T = s.time;

        // routes, accès, marquage
        s.box(0, R0, -0.2, 20.5, R1 - R0, 0.2, 0.42);
        s.box(R0, 0, -0.2, R1 - R0, 20.5, 0.2, 0.42);
        for (let x = 0.3; x < 20.5; x += 1.4) if (x + 0.7 < R0 || x > R1) s.box(x, RC - 0.1, 0, 0.7, 0.2, 0, 0.8);
        for (let y = 0.3; y < 20.5; y += 1.4) if (y + 0.7 < R0 || y > R1) s.box(RC - 0.1, y, 0, 0.2, 0.7, 0, 0.8);
        s.box(8.5, 4.6, -0.2, R0 - 8.5, 1.2, 0.2, 0.42);     // usine → route
        s.box(R1, 4.6, -0.2, 13 - R1, 1.2, 0.2, 0.42);       // route → site 1
        s.box(4.65, R1, -0.2, 1.2, 13 - R1, 0.2, 0.42);      // route → site 2
        s.box(15.65, R1, -0.2, 1.2, 13 - R1, 0.2, 0.42);     // route → site 3

        // terrains des sites ; onde quand un site est terminé
        const MOD = (j) => 0.04 + j * 0.034;   // instant d'arrivée du module j (6 par site)
        const fadeAll = 1 - seg(t, 0.88, 0.97);
        SITES.forEach(([x0, y0], k) => {
          s.box(x0, y0, -0.15, 6.5, 6.5, 0.15, 0.28);
          const w = seg(t, MOD(k * 6 + 5) + 0.07, MOD(k * 6 + 5) + 0.3);
          if (w > 0 && w < 1) s.ring([x0 + 3.25, y0 + 3.25, 0.02], 1.5 + w * 3.5, 'z', 1, { u: 1, a: 1 - w });
        });
        // usine : terrain
        s.box(1.6, 1.6, -0.15, 6.9, 6.9, 0.15, 0.28);

        // usine à sheds (verrières tournées vers l'avant), porte de sortie vers la route
        s.later(10.2, () => {
          s.box(3, 3, 0, 5.5, 4.6, 1.3, 0.86);
          for (let i = 0; i < 3; i++) {
            const x = 3 + i * 1.83, X = x + 1.83;
            s.poly([[x, 3, 1.3], [X, 3, 2.2], [X, 7.6, 2.2], [x, 7.6, 1.3]], 0.86, TOP);
            s.poly([[X, 3, 1.3], [X, 7.6, 1.3], [X, 7.6, 2.2], [X, 3, 2.2]], { u: 0.08, t: 0.9 }, RIGHT);
            s.poly([[x, 7.6, 1.3], [X, 7.6, 1.3], [X, 7.6, 2.2]], 0.86, LEFT);
          }
          s.poly([[8.5, 4.5, 0], [8.5, 5.9, 0], [8.5, 5.9, 1.05], [8.5, 4.5, 1.05]], { u: 0.08 }, 1);
        });

        // modules : le même module, posé l'un après l'autre (2 bâtiments de 3 modules par site)
        SITES.forEach(([x0, y0], k) => {
          for (let h = 0; h < 2; h++) for (let m = 0; m < 3; m++) {
            const j = k * 6 + h * 3 + m, p = seg(t, MOD(j), MOD(j) + 0.07);
            if (p <= 0 || fadeAll <= 0) continue;
            const x = x0 + 0.5 + m * 1.85, y = y0 + 0.6 + h * 3, z = 2.2 * (1 - easeOut(p));
            const settle = seg(t, MOD(j) + 0.07, MOD(j) + 0.14);
            s.later(x + 0.9 + y + 1.15, () => {
              s.a = clamp(p * 2) * fadeAll;
              s.box(x, y, z, 1.75, 2.3, 1.3, 0.9);
              if (settle < 1) s.box(x, y, z, 1.75, 2.3, 1.3, { u: 0.08, a: 1 - settle });
              s.box(x + 0.35, y + 0.5, z + 1.3, 1.05, 1.3, 0.28, 0.72);
              s.box(x + 1.4, y + 1.85, z + 1.3, 0.22, 0.22, 0.18, settle > 0 ? { u: 1, a: settle } : 0.4);
              s.a = 1;
            });
          }
          // balise du site : verte quand le dernier module est posé
          const done = seg(t, MOD(k * 6 + 5) + 0.07, MOD(k * 6 + 5) + 0.1) * fadeAll;
          s.later(x0 + y0 + 12.4, () => {
            s.tube([x0 + 6.2, y0 + 6.2, 0], [x0 + 6.2, y0 + 6.2, 2.4], 0.07, 0.8);
            s.box(x0 + 6.05, y0 + 6.05, 2.4, 0.3, 0.3, 0.3, done > 0 ? { u: 1, t: 0.6 + 0.4 * done * (0.75 + 0.25 * Math.sin(T * 6)) } : 0.45);
          });
        });

        // camions : de l'usine vers chaque site, chargés du même module
        const ROUTES = [
          [[8.5, 5.2], [RC, 5.2], [13.6, 5.2]],
          [[8.5, 5.2], [RC, 5.2], [RC, RC], [5.25, RC], [5.25, 13.6]],
          [[8.5, 5.2], [RC, 5.2], [RC, RC], [16.25, RC], [16.25, 13.6]],
        ];
        ROUTES.forEach((route, k) => {
          const u = (((t - k / 3) % 1) + 1) % 1;
          if (u > 0.55) return;
          const lens = route.slice(1).map((p, i) => Math.hypot(p[0] - route[i][0], p[1] - route[i][1]));
          let d = inOut(seg(u, 0, 0.55)) * lens.reduce((a, b) => a + b, 0), i = 0;
          while (i < lens.length - 1 && d > lens[i]) d -= lens[i++];
          const [ax, ay] = route[i], [bx, by] = route[i + 1];
          const dirX = Math.sign(bx - ax), dirY = Math.sign(by - ay);
          const px = ax + dirX * d, py = ay + dirY * d;
          const a = seg(u, 0, 0.04) * (1 - seg(u, 0.5, 0.55));
          s.later(px + py, () => truck(s, px, py, dirX, dirY, a));
        });
        s.flush();
      },
    },

    /* --- Page Science & Pharma : enjeux du secteur --- */

    /* Investment under pressure : les piles de pièces (investissement prévu par année) montent ;
       leur sommet passe à l'ambre (à risque), glisse vers l'avant et tombe ; le reste tient */
    invest: {
      period: 8, still: 0.5,
      frame: [[0.4, 9.5, 0], [0.6, 1.2, 1.2], [16.2, 1.2, 0], [15.5, 9.8, 0], [13.6, 3.4, 6.5]],
      draw(s, t) {
        const COUNT = [6, 8, 10, 12, 14], RISK = [2, 3, 3, 4, 5];   // pièces prévues par année, dont à risque (sommet)
        const R = 0.95, CH = 0.4, Y = 3.4;
        const fadeAll = 1 - seg(t, 0.9, 0.98);
        // socle, repères des années au sol
        s.box(0.4, 1.4, -0.25, 15.6, 4.2, 0.25, 0.3);
        for (let i = 0; i < 5; i++) s.box(1.75 + i * 3, 5.75, 0, 1.1, 0.45, 0, 0.62);
        for (let i = 0; i < 5; i++) {
          const cx = 2.3 + i * 3;
          const warn = seg(t, 0.4 + i * 0.025, 0.44 + i * 0.025);
          const fall = seg(t, 0.55 + i * 0.04, 0.78 + i * 0.04);
          for (let k = 0; k < COUNT[i]; k++) {
            const a0 = 0.03 + i * 0.05 + k * 0.012, p = seg(t, a0, a0 + 0.05);
            if (p <= 0) continue;
            const risk = k >= COUNT[i] - RISK[i];
            let y = Y, z = k * CH + (1 - easeOut(p)) * 1.6, a = clamp(p * 2) * fadeAll, m = 0.9;
            if (risk && warn > 0) m = { u: 0.84, t: 0.7 + 0.3 * (0.5 + 0.5 * Math.sin(s.time * 8 + i)) };
            if (risk && fall > 0) {
              // glisse vers l'avant puis tombe au sol, en s'effaçant
              const j = k - (COUNT[i] - RISK[i]);
              y += easeOut(fall) * (2.6 + j * 0.5);
              z = Math.max(-0.4, z - easeIn(fall) * (z + 0.4));
              a *= 1 - seg(fall, 0.7, 1);
            }
            if (a <= 0.01) continue;
            s.later(cx + y + k * 0.001, () => { s.a = a; coin(s, cx, y, z, R, CH * 0.82, m); s.a = 1; });
          }
        }
        s.flush();
      },
    },

    /* Increasing regulatory requirements : salle propre (contamination control, EU GMP Annex 1) ;
       le plafond filtrant souffle un flux laminaire sur la ligne de remplissage, les particules de la zone
       voisine sont renvoyées par les parois (onde à l'impact) */
    annex: {
      period: 6, still: 0.4,
      frame: [[0, 13, 0], [0.5, 0.5, 0], [14, 0, 0], [14, 13, 0], [3, 3, 6.4]],
      draw(s, t) {
        const T = s.time;
        const X0 = 3.5, X1 = 11, Y0 = 3, Y1 = 10, H = 5;
        const CX = (X0 + X1) / 2, CY = (Y0 + Y1) / 2;
        // particules : tournent autour de la salle à distances variables, touchent la paroi et repartent
        const particles = [];
        for (let i = 0; i < 18; i++) {
          const q = hash(i + 1) * TAU + T * (0.12 + hash(i + 7) * 0.12) * (i % 2 ? 1 : -1);
          const bounce = Math.abs(Math.sin(T * (0.7 + hash(i + 3) * 0.6) + i * 1.7));
          const dx = Math.cos(q), dy = Math.sin(q);
          // distance au centre jusqu'à la paroi, dans cette direction
          const wall = Math.min(Math.abs((X1 - CX) / (dx || 1e-6)), Math.abs((Y1 - CY) / (dy || 1e-6)));
          const d = wall + 0.25 + bounce * 2.4;
          const z = 0.6 + (H - 1.2) * (0.5 + 0.5 * Math.sin(T * 0.9 + i * 2.3));
          particles.push([CX + dx * d, CY + dy * d, z, bounce, CX + dx * wall, CY + dy * wall]);
        }
        const particle = ([x, y, z, b, wx, wy]) => {
          s.box(x - 0.17, y - 0.17, z, 0.34, 0.34, 0.34, { u: 0.8, t: 0.95 });
          if (b < 0.12) s.ring([wx, wy, z + 0.17], 0.25 + (0.12 - b) * 6, wx === X1 || wx === X0 ? 'x' : 'y', 0.8, { u: 0.05, a: 1 - b / 0.12 });
        };
        const behind = (p) => p[0] + p[1] < X0 + Y0 + 4 || p[0] < X0 || p[1] < Y0;

        s.box(0, 0, -0.2, 14.5, 13.5, 0.2, 0.26);                          // zone grise
        particles.filter(behind).forEach(particle);
        // salle propre : sol, parois du fond translucides
        s.box(X0, Y0, 0, X1 - X0, Y1 - Y0, 0, 0.52);
        s.poly([[X0, Y0, 0], [X0, Y1, 0], [X0, Y1, H], [X0, Y0, H]], { u: 0.05, a: 0.16 });
        s.poly([[X0, Y0, 0], [X1, Y0, 0], [X1, Y0, H], [X0, Y0, H]], { u: 0.05, a: 0.16 });
        // ligne de remplissage sous isolateur : table, flacons qui avancent, voyant vert
        s.box(5, 5.6, 0, 4.6, 1.8, 0.9, 0.82);
        for (let v = 0; v < 6; v++) {
          const x = 5.15 + ((T * 0.7 + v * 0.75) % 4.2);
          s.box(x, 6.2, 0.9, 0.3, 0.3, 0.5, 0.96);
          s.box(x + 0.05, 6.25, 1.4, 0.2, 0.2, 0.1, { u: 0.05 });
        }
        s.box(9.2, 5.75, 0.9, 0.3, 0.3, 0.3, { u: 1, t: 0.8 + 0.2 * Math.sin(T * 5) });
        // plafond filtrant : caissons, flux laminaire descendant (traits qui défilent)
        const HEPA = [[4.4, 4.0], [7.0, 4.0], [4.4, 7.4], [7.0, 7.4]];
        for (const [hx, hy] of HEPA) {
          for (const [ox, oy] of [[0.5, 0.6], [1.5, 0.6], [1.0, 1.5]]) for (let d = 0; d < 4; d++) {
            const z = H - 0.2 - ((T * 1.6 + d * 1.0 + ox) % (H - 1.6));
            s.line([hx + ox, hy + oy, z], [hx + ox, hy + oy, z - 0.55], 0.9, { u: 0.05, a: 0.75 * clamp((z - 1.2) / 0.8) });
          }
        }
        for (const [hx, hy] of HEPA) {
          s.box(hx, hy, H, 2.1, 2.2, 0.3, 0.9);
          s.box(hx + 0.2, hy + 0.2, H + 0.3, 1.7, 1.8, 0, { u: 0.05, t: 0.85 });
        }
        // parois de devant : arêtes seules (on voit dedans)
        const edge = { u: 0.05, t: 0.9 };
        s.line([X1, Y0, 0], [X1, Y0, H], 0.9, edge); s.line([X0, Y1, 0], [X0, Y1, H], 0.9, edge); s.line([X1, Y1, 0], [X1, Y1, H], 0.9, edge);
        s.path([[X0, Y0, H], [X1, Y0, H], [X1, Y1, H], [X0, Y1, H], [X0, Y0, H]], 0.9, edge);
        s.path([[X1, Y0, 0], [X1, Y1, 0], [X0, Y1, 0]], 0.9, edge);
        particles.filter((p) => !behind(p)).forEach(particle);
      },
    },

    /* Operational continuity : deux lignes de production tournent sans s'arrêter (voyants verts) pendant qu'un
       nouveau module arrive, glisse derrière la cloison de chantier et se raccorde au collecteur (piquages verts) */
    continuity: {
      period: 10, still: 0.66,
      frame: [[0, 11.6, 0], [0, 0, 0], [13.6, 0, 0], [13.6, 11.6, 0], [1, 1, 4.2]],
      draw(s, t) {
        const T = s.time;
        const fade = 1 - seg(t, 0.9, 0.98);
        s.box(0, 0, -0.2, 12.5, 12, 0.2, 0.3);                               // dalle du site
        s.box(12.5, 8.4, -0.2, 6.5, 2.4, 0.2, 0.42);                          // voie d'accès du module
        // lignes de production : convoyeur, produits qui avancent, machine, voyant toujours vert
        for (const y of [2.2, 5.2]) {
          s.box(1, y, 0, 10, 1.2, 0.8, 0.7);
          for (let k = 0; k < 7; k++) {
            const x = 1.1 + ((T * 1.1 + k * 1.45) % 9.5);
            if (x < 4.3 || x > 6.1) s.box(x, y + 0.3, 0.8, 0.5, 0.6, 0.5, 0.95);
          }
          s.box(4.4, y - 0.25, 0, 1.6, 1.7, 2.1, 0.9);
          s.box(5.0, y + 0.45, 2.1, 0.4, 0.4, 0.3, { u: 1, t: 0.8 + 0.2 * Math.sin(T * 4 + y) });
        }
        // collecteur d'utilités et cloison de chantier translucide
        s.tube([0.8, 7.9, 3.1], [11.5, 7.9, 3.1], 0.22, 0.9);
        s.poly([[0.8, 8.2, 0], [11.5, 8.2, 0], [11.5, 8.2, 2.7], [0.8, 8.2, 2.7]], { u: 0.05, a: 0.22 });
        // nouveau module : arrive par la droite, glisse jusqu'à sa baie, se pose
        const p = inOut(seg(t, 0.06, 0.45));
        const mx = 19.5 - p * 15.5, MY = 8.7, MW = 5.6;
        const docked = seg(t, 0.47, 0.52), lit = seg(t, 0.55, 0.62);
        s.a = clamp(seg(t, 0.02, 0.08) * 1) * fade;
        s.box(mx, MY, 0, MW, 2.4, 2.2, 0.92);
        s.box(mx, MY, 0, MW, 2.4, 2.2, { u: 0.08, a: (1 - docked) * 0.9 });
        s.box(mx + 0.4, MY + 0.4, 2.2, 1.6, 1.4, 0.5, 0.76);
        for (const x of [2.6, 4.2]) s.tube([mx + x, MY + 0.6, 2.2], [mx + x, MY + 0.6, 2.75], 0.16, 0.95);
        s.a = 1;
        // piquages : relient le collecteur au module une fois posé, puis passent au vert
        if (docked > 0) for (const x of [2.6, 4.2]) {
          s.tube([4 + x, 7.9, 3.1], [4 + x, MY + 0.6, 3.1], 0.16, { u: lit > 0 ? 1 : 0.08, t: 0.9, a: docked * fade });
          s.tube([4 + x, MY + 0.6, 3.1], [4 + x, MY + 0.6, 2.75], 0.16, { u: lit > 0 ? 1 : 0.08, t: 0.9, a: docked * fade });
        }
        if (lit > 0) s.box(4 + MW - 0.7, MY + 1.8, 2.2, 0.35, 0.35, 0.3, { u: 1, a: lit * fade, t: 0.85 + 0.15 * Math.sin(T * 5) });
      },
    },

    /* Qualification readiness : chaque soudure du skid s'allume et reçoit son étiquette ; sa fiche rejoint
       le dossier, où s'inscrit une ligne ; l'essai de pression monte, le dossier complet est validé */
    qualify: {
      period: 9, still: 0.86,
      frame: [[0.6, 8.2, 0], [0.8, 1.4, 0.4], [15.6, 1.6, 0], [15.4, 8.6, 0], [2.6, 4.4, 4.7], [13.2, 7.4, 4.1]],
      draw(s, t) {
        const WELDS = [[4.9, 3.6, 1.9], [6.3, 3.6, 1.9], [7.7, 3.6, 1.9], [9.1, 3.6, 1.9], [5.5, 6.0, 1.2], [7.1, 6.0, 1.2], [8.7, 6.0, 1.2]];
        const W0 = 0.06, DW = 0.075;                                     // début et pas des soudures
        const hue = (i) => 0.08 + i * 0.09;                              // teinte de chaque soudure (lilas → pêche)
        const fade = 1 - seg(t, 0.92, 0.99);
        const done = seg(t, 0.68, 0.74) * fade;
        const DX = 12.2, DY = 7.4;                                       // dossier, debout face à l'avant
        // skid : châssis, cuve et agitateur, deux lignes soudées
        s.box(0.8, 1.6, 0, 9.8, 5.8, 0.4, 0.58);
        s.tube([2.6, 4.4, 0.4], [2.6, 4.4, 3.6], 1.15, 0.9);
        s.ring([2.6, 4.4, 3.6], 1.15, 'z', 0, 0.95);
        s.tube([2.6, 4.4, 3.6], [2.6, 4.4, 4.4], 0.3, 0.7);
        s.tube([3.6, 3.6, 1.9], [10.4, 3.6, 1.9], 0.38, 0.86);
        s.tube([3.4, 6.0, 1.2], [10.4, 6.0, 1.2], 0.38, 0.86);
        WELDS.forEach(([x, y, z], i) => {
          const on = seg(t, W0 + i * DW, W0 + i * DW + 0.03) * fade;
          s.ring([x, y, z], 0.48, 'x', 1.8, on > 0 ? { u: hue(i), t: 0.7 + 0.3 * on } : 0.62);
          if (on > 0) {   // étiquette de traçabilité, suspendue sous la soudure
            s.line([x, y + 0.3, z - 0.35], [x, y + 0.3, z - 0.75], 0.8, { u: hue(i), a: on });
            s.poly([[x - 0.35, y + 0.3, z - 0.75], [x + 0.35, y + 0.3, z - 0.75], [x + 0.35, y + 0.3, z - 1.3], [x - 0.35, y + 0.3, z - 1.3]], { u: hue(i), a: on }, LEFT);
          }
        });
        // manomètre de l'essai de pression, au bout de la ligne haute : l'aiguille monte avec le dossier
        s.tube([10.4, 3.6, 1.9], [10.4, 3.6, 2.6], 0.12, 0.8);
        s.ring([10.4, 3.6, 3.3], 0.75, 'y', 0, 0.94);
        s.ring([10.4, 3.6, 3.3], 0.75, 'y', 1.4, done > 0 ? { u: 1 } : 0.55);
        const q = Math.PI * (1.25 - 1.5 * inOut(seg(t, 0.1, 0.7)) * fade);
        s.line([10.4, 3.6, 3.3], [10.4 + Math.cos(q) * 0.6, 3.6, 3.3 + Math.sin(q) * 0.6], 1.2, { u: 0.84 });
        // fiches en vol : de la soudure vers le dossier, en arc
        let n = 0;
        WELDS.forEach((w, i) => {
          const f = seg(t, W0 + i * DW + 0.03, W0 + i * DW + 0.1);
          if (f >= 1) { n++; return; }
          if (f <= 0) return;
          const k = inOut(f), x = w[0] + (DX + 1 - w[0]) * k, y = w[1] + (DY - w[1]) * k;
          const z = w[2] + (3 - n * 0.36 - w[2]) * k + Math.sin(Math.PI * f) * 2;
          const r = 0.45 * (1 - 0.5 * k);
          s.a = fade;
          s.poly([[x - r, y, z - r], [x + r, y, z - r], [x + r, y, z + r], [x - r, y, z + r]], { u: hue(i), t: 0.95 }, LEFT);
          s.a = 1;
        });
        // dossier : panneau debout, une ligne par fiche arrivée, coche verte quand il est complet
        s.box(DX - 0.2, DY - 0.9, 0, 3, 0.9, 0.25, 0.5);
        s.box(DX, DY - 0.18, 0.25, 2.6, 0.18, 3.6, 0.9);
        for (let k = 0; k < n; k++) s.line([DX + 0.35, DY, 3.4 - k * 0.4], [DX + (k % 2 ? 1.7 : 2.2), DY, 3.4 - k * 0.4], 1.3, { u: hue(k), a: fade });
        if (done > 0) s.path([[DX + 1.2, DY, 1.3], [DX + 1.6, DY, 0.85], [DX + 2.45, DY, 2.0]], 1.8, { u: 1, a: done });
      },
    },

    /* --- Page Energy : chiffres clés des enjeux du secteur --- */

    /* Grid investment (+50 %) : la ligne haute tension passe de 4 à 6 pylônes ; les deux neufs montent (lilas),
       les câbles se tirent jusqu'au poste, puis le courant circule et le poste s'allume */
    grid: {
      period: 10, still: 0.74,
      frame: [[-0.8, 6.4, 0], [0.8, 4, 6.6], [25.8, 1.4, 0], [25.8, 6.6, 0], [19, 4, 6.6]],
      draw(s, t) {
        const T = s.time;
        const X = [0.8, 4.4, 8.0, 11.6, 15.2, 18.8], PY = 4, H = 6.2, ARM = 1.9;
        const GX = 22.2;                                          // portique d'arrivée du poste
        const fade = 1 - seg(t, 0.88, 0.97);                      // les ouvrages neufs s'effacent en fin de boucle
        const RISE = [null, null, null, null, [0.06, 0.2], [0.22, 0.36]];
        const SPAN = [null, null, null, [0.2, 0.3], [0.36, 0.46], [0.46, 0.56]];
        const flow = seg(t, 0.58, 0.62) * (1 - seg(t, 0.86, 0.9));
        const OLD = 0.9, WIRE = 0.78, NEWC = { u: 0.05, t: 0.95 };
        const height = (k) => (RISE[k] ? easeOut(seg(t, ...RISE[k])) : 1);
        const fresh = (k) => (RISE[k] ? 1 - seg(t, RISE[k][1], RISE[k][1] + 0.1) : 0);

        // emprise de la ligne, massifs
        s.box(-0.8, 1.6, -0.2, 22, 4.8, 0.2, 0.26);
        X.forEach((x) => s.box(x - 0.75, PY - 0.75, 0, 1.5, 1.5, 0.12, 0.42));

        // pylône monté par tronçons depuis le sol : k (0 → 1) = part de sa hauteur déjà levée
        const pylon = (px, k, m) => {
          const zc = (H + 0.05) * k;
          if (zc <= 0.05) return;
          const seg3 = (a, b, w) => {   // trait coupé à la hauteur levée
            if (a[2] > b[2]) [a, b] = [b, a];
            if (a[2] > zc) return;
            const u = b[2] > zc ? (zc - a[2]) / (b[2] - a[2]) : 1;
            s.line(a, [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u], w, m);
          };
          const W = 4.5;
          for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) seg3([px + dx * 0.6, PY + dy * 0.6, 0], [px + dx * 0.16, PY + dy * 0.16, W], 0.9);
          for (let i = 0; i < 3; i++) {   // treillis : croix sur les deux faces visibles
            const z0 = (W * i) / 3, z1 = (W * (i + 1)) / 3, w0 = 0.6 - 0.44 * (i / 3), w1 = 0.6 - 0.44 * ((i + 1) / 3);
            seg3([px + w0, PY - w0, z0], [px + w1, PY + w1, z1], 0.55);
            seg3([px + w0, PY + w0, z0], [px + w1, PY - w1, z1], 0.55);
            seg3([px - w0, PY + w0, z0], [px + w1, PY + w1, z1], 0.55);
            seg3([px + w0, PY + w0, z0], [px - w1, PY + w1, z1], 0.55);
          }
          seg3([px - 0.16, PY, W], [px, PY, H], 0.9); seg3([px + 0.16, PY, W], [px, PY, H], 0.9);
          for (const z of [0.74, 0.92]) {
            if (H * z > zc) continue;
            s.line([px, PY - ARM, H * z], [px, PY + ARM, H * z], 1.1, m);                            // consoles
            for (const d of [-ARM, ARM]) s.line([px, PY + d, H * z], [px, PY + d, H * z - 0.45], 0.7, m);   // isolateurs
          }
        };
        // points d'accrochage des 4 conducteurs (et du câble de garde)
        const hooks = (px) => [[px, PY - ARM, H * 0.74 - 0.45], [px, PY + ARM, H * 0.74 - 0.45], [px, PY - ARM, H * 0.92 - 0.45], [px, PY + ARM, H * 0.92 - 0.45]];
        const at = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u - 1.8 * u * (1 - u)];   // chaînette
        const cable = (a, b, p, m) => {
          if (p <= 0) return;
          const pts = [];
          for (let i = 0; i <= 10; i++) pts.push(at(a, b, (p * i) / 10));
          s.path(pts, 0.85, m);
        };

        for (let k = 0; k < X.length; k++) {
          const isNew = !!RISE[k];
          s.a = isNew ? fade : 1;
          pylon(X[k], height(k), OLD);
          if (fresh(k) > 0) { s.a = (isNew ? fade : 1) * fresh(k); pylon(X[k], height(k), NEWC); }
          // portée k → k + 1 (ou vers le portique du poste)
          const to = k + 1 < X.length ? hooks(X[k + 1]) : hooks(GX);
          const p = SPAN[k] ? seg(t, ...SPAN[k]) : 1;
          s.a = SPAN[k] ? fade : 1;
          hooks(X[k]).forEach((a, i) => {
            const b = to[i];
            cable(a, b, p, SPAN[k] && p < 1 ? NEWC : WIRE);
            // courant : impulsions qui avancent dans le sens de la ligne, au dégradé (lilas → vert vers le poste)
            if (flow > 0 && p >= 1) for (let q = 0; q < 2; q++) {
              const u = (T * 0.55 + q / 2 + i * 0.13) % 1;
              s.path([at(a, b, u), at(a, b, Math.min(1, u + 0.12))], 1.3, { u: (k + u) / 6, a: flow * s.a });
            }
          });
        }
        s.a = 1;
        // poste : plateforme, portique d'arrivée, deux transformateurs, balise
        s.box(21.4, 1.4, -0.2, 4.4, 5.2, 0.2, 0.32);
        for (const d of [-ARM, ARM]) s.line([GX, PY + d, 0], [GX, PY + d, H * 0.92], 1.1, 0.85);
        for (const z of [0.74, 0.92]) s.line([GX, PY - ARM, H * z], [GX, PY + ARM, H * z], 1.1, 0.85);
        const lit = flow > 0 ? flow : 0;
        for (const y of [2.0, 4.4]) {
          s.box(23.2, y, 0, 2.2, 1.6, 1.8, 0.86);
          for (let i = 0; i < 3; i++) s.line([23.6 + i * 0.6, y + 0.8, 1.8], [23.6 + i * 0.6, y + 0.8, 2.5], 0.8, 0.95);
          if (lit > 0) s.box(23.2, y, 0, 2.2, 1.6, 1.8, { u: 1, a: lit * 0.35 });
        }
        s.tube([25.4, 6.3, 0], [25.4, 6.3, 2.6], 0.07, 0.8);
        s.box(25.25, 6.15, 2.6, 0.3, 0.3, 0.3, lit > 0 ? { u: 1, t: 0.6 + 0.4 * lit * (0.75 + 0.25 * Math.sin(T * 6)) } : 0.45);
      },
    },

    /* Equipment lead time (4 ans) : le calendrier de 4 × 12 mois s'allume mois après mois pendant que le
       transformateur de puissance se construit (plan, cuve, radiateurs et conservateur, traversées) ; livré en vert */
    transformer: {
      period: 10, still: 0.86,
      frame: [[0.2, 9.9, 0], [3.2, 0.8, 0], [16.2, 6.8, 0], [16.2, 9.9, 0], [4.6, 1.6, 4.3]],
      draw(s, t) {
        const fade = 1 - seg(t, 0.92, 0.99);
        const M = 48 * seg(t, 0.04, 0.74);                 // mois écoulés
        const yr = M / 12;
        const done = seg(t, 0.75, 0.79) * fade;
        const YEAR = [0.05, 0.42, 0.7, 0.84];              // teinte de chaque année dans le dégradé

        // massif, puis le transformateur, année après année
        s.box(3.2, 0.8, -0.3, 6.6, 4.6, 0.3, 0.3);
        const TX = 4.3, TY = 1.5, TW = 3.4, TD = 2.6, TH = 2.3;
        const y1 = seg(yr, 0.1, 1), y2 = seg(yr, 1, 2), y3 = seg(yr, 2, 3), y4 = seg(yr, 3, 4);
        s.a = fade;
        // année 1 : le plan (arêtes du volume tracées en lilas)
        if (y1 > 0 && y2 < 1) {
          const k = easeOut(y1), m = { u: YEAR[0], a: 1 - seg(y2, 0.3, 1) };
          const X1 = TX + TW, Y1 = TY + TD, Z = TH * k;
          s.path([[TX, Y1, 0], [X1, Y1, 0], [X1, TY, 0]], 0.8, m);
          s.path([[TX, Y1, 0], [TX, Y1, Z], [X1, Y1, Z], [X1, Y1, 0]], 0.8, m);
          s.path([[X1, Y1, Z], [X1, TY, Z], [X1, TY, 0]], 0.8, m);
          s.path([[TX, Y1, Z], [TX, TY, Z], [X1, TY, Z]], 0.8, m);
        }
        // année 2 : la cuve monte
        if (y2 > 0) s.box(TX, TY, 0, TW, TD, TH * easeOut(y2), 0.92);
        // année 3 : radiateurs (glissent depuis l'avant), conservateur
        if (y3 > 0) {
          const off = (1 - easeOut(seg(y3, 0, 0.7))) * 1.6, a = clamp(y3 * 3);
          s.a = fade * a;
          for (let j = 0; j < 3; j++) s.box(TX + TW + off, TY + 0.3 + j * 0.8, 0.35, 0.4, 0.22, 1.7, 0.8);
          for (let i = 0; i < 4; i++) s.box(TX + 0.35 + i * 0.8, TY + TD + off, 0.35, 0.22, 0.4, 1.7, 0.8);
          const c = seg(y3, 0.5, 1);
          if (c > 0) {
            s.a = fade * c;
            s.box(TX + 0.45, TY + 0.3, TH, 0.22, 0.22, 0.45, 0.8);
            s.tube([TX + 0.4, TY + 0.42, TH + 0.55], [TX + 2.8, TY + 0.42, TH + 0.55], 0.32, 0.88);
          }
        }
        // année 4 : traversées
        if (y4 > 0) {
          s.a = fade;
          for (let i = 0; i < 3; i++) {
            const h = easeOut(seg(y4, i * 0.2, 0.4 + i * 0.2)) * 0.9;
            if (h > 0.02) s.tube([TX + 1.0 + i * 0.75, TY + 1.7, TH], [TX + 1.0 + i * 0.75, TY + 1.7, TH + h], 0.14, 0.95);
          }
        }
        // livré : voile vert sur la cuve, onde au sol
        if (done > 0) s.box(TX, TY, 0, TW, TD, TH, { u: 1, a: done * 0.4 });
        const w = seg(t, 0.75, 0.9);
        if (w > 0 && w < 1) s.ring([TX + TW / 2, TY + TD / 2, 0.02], 2.4 + w * 2.5, 'z', 1, { u: 1, a: (1 - w) * fade });
        s.a = 1;

        // calendrier : 4 années de 12 mois, allumés mois après mois (vert à la livraison)
        for (let k = 0; k < 4; k++) {
          const x0 = 0.3 + k * 4.05;
          s.box(x0, 6.8, -0.2, 3.8, 3.1, 0.2, 0.28);
          for (let i = 0; i < 12; i++) {
            const m = k * 12 + i, x = x0 + 0.2 + (i % 4) * 0.9, y = 7.0 + Math.floor(i / 4) * 0.95;
            const lit = clamp(M - m) * fade;
            s.box(x, y, 0, 0.72, 0.75, 0.12, 0.5);
            if (lit > 0) s.box(x, y, 0, 0.72, 0.75, 0.12 + 0.18 * lit, { u: done > 0 ? YEAR[k] + (1 - YEAR[k]) * done : YEAR[k], a: lit });
          }
        }
      },
    },

    /* Cost overruns (80 %) : trois projets, le coût monte bloc après bloc ; au-dessus du plan du budget,
       les blocs passent à l'ambre (+60 %, +100 %, +80 % : 80 % en moyenne), une onde marque le dépassement */
    overrun: {
      period: 9, still: 0.72,
      frame: [[-0.2, 6.4, 0], [0.8, 0.8, 0], [14.4, 0.8, 0], [14.4, 6.4, 0], [5.4, 2, 5.7]],
      draw(s, t) {
        const T = s.time;
        const B = 5, BH = 0.55, BUD = B * BH;                // budget : 5 blocs
        const STACKS = [[0.8, 8], [5.4, 10], [10, 9]];       // x, blocs réels
        const fade = 1 - seg(t, 0.86, 0.96);
        let g = 0;
        const blocks = [];
        STACKS.forEach(([x, n]) => {
          for (let j = 0; j < n; j++) {
            const a0 = 0.04 + g++ * 0.023, p = seg(t, a0, a0 + 0.05);
            if (p > 0) blocks.push({ x, j, p, a0, z: j * BH + (1 - easeOut(p)) * 1.6 });
          }
        });
        const block = ({ x, j, p, z }) => {
          s.a = clamp(p * 2) * fade;
          const over = j >= B;
          s.box(x, 2, z, 3.2, 3.2, BH * 0.86, over ? { u: 0.84, t: 0.78 + 0.22 * (0.5 + 0.5 * Math.sin(T * 6 + j)) } : 0.9);
          s.a = 1;
        };
        s.box(-0.2, 0.8, -0.2, 14.6, 5.6, 0.2, 0.28);
        STACKS.forEach(([x]) => s.box(x - 0.15, 1.85, 0, 3.5, 3.5, 0, 0.45));   // emprise de chaque projet
        // dessous du plan du budget, plan (translucide, bord tracé), puis le dépassement
        blocks.filter((b) => b.z < BUD).forEach(block);
        s.poly([[-0.2, 0.8, BUD], [14.4, 0.8, BUD], [14.4, 6.4, BUD], [-0.2, 6.4, BUD]], { u: 0.05, a: 0.3 });
        s.path([[-0.2, 0.8, BUD], [14.4, 0.8, BUD], [14.4, 6.4, BUD], [-0.2, 6.4, BUD], [-0.2, 0.8, BUD]], 1, { u: 0.05, a: 0.9 });
        blocks.filter((b) => b.z >= BUD).forEach(block);
        // onde quand le premier bloc de trop se pose sur la pile
        blocks.filter((b) => b.j === B).forEach(({ x, a0 }) => {
          const w = seg(t, a0 + 0.05, a0 + 0.2);
          if (w > 0 && w < 1) s.ring([x + 1.6, 3.6, BUD], 2 + w * 1.8, 'z', 1, { u: 0.84, a: (1 - w) * fade });
        });
      },
    },

    /* Project delays (50 %) : le temps avance sur la frise ; à la date prévue (fanion), le bâtiment n'est
       qu'aux deux tiers ; la barre continue en ambre jusqu'à +50 %, puis le dernier module se pose (balise verte) */
    delay: {
      period: 10, still: 0.8,
      frame: [[-0.2, 8.8, 0], [5.4, 0.4, 0], [17.8, 6.4, 0], [17.8, 8.8, 0], [5.6, 0.8, 5.1]],
      draw(s, t) {
        const T = s.time;
        const fade = 1 - seg(t, 0.9, 0.98);
        const PLAN = 10, REAL = 15, XA = 0.4;               // fin prévue, fin réelle (+50 %), départ de la frise
        const L = REAL * seg(t, 0.04, 0.76);                // temps écoulé
        const late = seg(L, PLAN, PLAN + 0.4);
        const done = seg(t, 0.77, 0.8) * fade;

        // chantier : dalle, 8 modules (4 niveaux × 2), posés au rythme de l'avancement
        s.box(5.2, 0.4, -0.2, 7.0, 4.2, 0.2, 0.3);
        const built = (L / REAL) * 8;
        for (let j = 0; j < 8; j++) {
          const p = clamp((built - j) * 1.4) * fade;
          if (p <= 0) continue;
          const lv = j >> 1, x = 5.5 + (j & 1) * 3.25, z = lv * 1.15 + (1 - easeOut(p)) * 1.8;
          s.a = clamp(p * 2);
          s.box(x, 0.8, z, 3.0, 3.2, 1.0, j >= 6 && late > 0 ? 0.86 : 0.9);
          s.box(x + 0.4, 4.0, z + 0.3, 2.2, 0, 0.4, 0.55);   // baies en façade (dessus seul : marquage)
          s.a = 1;
        }
        // balise au sommet, une fois le dernier module posé : verte à l'achèvement
        if (built >= 7.9 && fade > 0) {
          s.a = fade;
          s.tube([11.4, 1.4, 4.6], [11.4, 1.4, 5.4], 0.06, 0.8);
          s.box(11.25, 1.25, 5.4, 0.3, 0.3, 0.3, done > 0 ? { u: 1, t: 0.6 + 0.4 * done * (0.75 + 0.25 * Math.sin(T * 6)) } : 0.45);
          s.a = 1;
        }
        const w = seg(t, 0.77, 0.92);
        if (w > 0 && w < 1) s.ring([8.7, 2.5, 0.02], 2.6 + w * 2.5, 'z', 1, { u: 1, a: (1 - w) * fade });

        // frise : bande au sol, graduations
        s.box(-0.2, 6.4, -0.2, 18, 2.4, 0.2, 0.28);
        for (let x = XA; x <= XA + REAL + 0.01; x += 1) s.box(x - 0.06, 8.35, 0, 0.12, 0.3, 0, 0.62);
        // fanion de la date prévue : vert, puis ambre une fois dépassée
        const fx = XA + PLAN, fy = 6.6, flap = Math.sin(T * 5) * 0.15;
        s.tube([fx, fy, 0], [fx, fy, 3.4], 0.08, 0.85);
        s.poly([[fx, fy, 3.4], [fx + 1.8, fy, 3.05 + flap], [fx, fy, 2.7]], { u: late > 0 ? 0.84 : 1 }, 0.95);
        const r = seg(L, PLAN, PLAN + 2.5);
        if (r > 0 && r < 1) s.ring([fx, 7.5, 0.02], 1 + r * 2.5, 'z', 1, { u: 0.84, a: 1 - r });
        // barre du temps écoulé : blanche jusqu'à la date prévue, ambre au-delà
        s.a = fade;
        if (L > 0.05) s.box(XA, 6.9, 0, Math.min(L, PLAN), 1.2, 0.5, 0.92);
        if (L > PLAN) s.box(XA + PLAN, 6.9, 0, L - PLAN, 1.2, 0.5, { u: 0.84, t: 0.85 + 0.15 * Math.sin(T * 6) });
        s.a = 1;
      },
    },

    /* --- Page Chemical & Petrochemical : chiffres clés des enjeux du secteur --- */

    /* Rising energy costs (2.5×) : deux lignes identiques (même conduite de gaz, même four, même production) ;
       la facture de gaz de chacune s'empile en pièces : celle du fond s'arrête à 2, celle de devant monte jusqu'à 5 ;
       les pièces au-delà du repère (hauteur de la facture du fond) sont ambre, une onde marque le dépassement */
    gasprice: {
      period: 9, still: 0.72,
      frame: [[-0.4, 9.7, 0], [14.2, 0.3, 0], [14.2, 9.7, 0], [3.9, 2.2, 4.4]],
      draw(s, t) {
        const T = s.time;
        const fade = 1 - seg(t, 0.86, 0.95);
        const R = 1.45, CH = 0.6, CX = 12;                   // pièces : rayon, épaisseur, axe (x)
        const LANES = [[2.2, 2], [7.8, 5]];                  // axe de chaque ligne (y), pièces de sa facture
        const ZREF = 2 * CH;                                 // repère : hauteur de la facture du fond
        const ref = seg(t, 0.2, 0.28) * fade;
        const drop = (k) => seg(t, 0.05 + k * 0.1, 0.11 + k * 0.1);   // chute de la pièce k (même rythme sur les deux piles)
        const coinAt = (yc, k) => {
          const p = drop(k);
          if (p <= 0) return;
          s.a = clamp(p * 2) * fade;
          const m = k >= 2 ? { u: 0.84, t: 0.78 + 0.22 * (0.5 + 0.5 * Math.sin(T * 6 + k)) } : 0.92;
          coin(s, CX, yc, k * CH + (1 - easeOut(p)) * 1.8, R, CH * 0.7, m);
          s.a = 1;
        };
        LANES.forEach(([yc, n], li) => {
          s.box(-0.4, yc - 1.9, -0.2, 14.6, 3.8, 0.2, 0.26);                   // terrain
          // conduite de gaz, impulsions qui avancent vers le four ; vanne et compteur
          s.tube([0, yc, 0.9], [3, yc, 0.9], 0.24, 0.8);
          for (let q = 0; q < 2; q++) {
            const x = (T * 2 + q * 1.6) % 3.2;
            if (x < 2.6) s.tube([x, yc, 0.9], [x + 0.4, yc, 0.9], 0.28, { u: 0.2 });
          }
          s.box(1, yc - 0.35, 0.55, 0.7, 0.7, 0.75, 0.84);
          // four : radiation, convection, cheminée ; fenêtres de flamme sur la face avant (lilas → pêche)
          s.box(3, yc - 1.1, 0, 3, 2.2, 2, 0.9);
          s.box(3.4, yc - 0.7, 2, 1.4, 1.4, 0.8, 0.82);
          s.tube([3.9, yc - 0.1, 2.8], [3.9, yc - 0.1, 4.4], 0.24, 0.86);
          for (let i = 0; i < 2; i++) {
            const f = 0.5 + 0.5 * Math.sin(T * 7 + i * 1.9 + li * 0.7) * Math.sin(T * 3.1 + i);
            const x = 3.35 + i * 1.3;
            s.poly([[x, yc + 1.1, 0.45], [x + 0.95, yc + 1.1, 0.45], [x + 0.95, yc + 1.1, 1.35], [x, yc + 1.1, 1.35]], { u: 0.05 + 0.45 * f, t: 0.8 + 0.2 * f }, 1);
          }
          // production : convoyeur, mêmes produits au même rythme sur les deux lignes
          s.box(6, yc - 0.55, 0, 3.6, 1.1, 0.45, 0.5);
          for (let k = 0; k < 3; k++) {
            const x = 6.1 + ((T * 1.1 + k * 1.2) % 3.6);
            if (x < 9.05) s.box(x, yc - 0.3, 0.45, 0.5, 0.6, 0.5, 0.95);
          }
          // facture de gaz : pile de pièces ; repère (arc arrière) glissé entre la 2e et la 3e pièce de devant
          if (li === 0) { for (let k = 0; k < n; k++) coinAt(yc, k); return; }
          for (let k = 0; k < 2; k++) coinAt(yc, k);
          if (ref > 0) s.ring([CX, yc, ZREF], R + 0.35, 'z', 1, { u: 0.05, a: ref }, (3 * Math.PI) / 4, (7 * Math.PI) / 4);
          for (let k = 2; k < n; k++) coinAt(yc, k);
          if (ref > 0) s.ring([CX, yc, ZREF], R + 0.35, 'z', 1, { u: 0.05, a: ref }, -Math.PI / 4, (3 * Math.PI) / 4);
          // onde quand la pile de devant dépasse le repère
          const w = seg(t, 0.31, 0.5);
          if (w > 0 && w < 1) s.ring([CX, yc, ZREF], R + 0.4 + w * 2.2, 'z', 1, { u: 0.84, a: (1 - w) * fade });
        });
        // repère : trait pointillé à la hauteur de la facture du fond, d'une pile à l'autre
        if (ref > 0) {
          s.a = ref;
          for (let y = LANES[0][0] + R + 0.2; y < LANES[1][0] - R - 0.5; y += 0.7) s.line([CX, y, ZREF], [CX, y + 0.38, ZREF], 1, { u: 0.05 });
          s.a = 1;
        }
      },
    },

    /* Pressure on Belgian industry (+12–23 %) : l'usine est alimentée par la ligne ; à côté, la presse des marges :
       sous le plafond fixe du prix de vente, la couche « électricité » enfle en deux temps (+12 %, puis +23 %,
       lilas → pêche → ambre) et écrase la marge (verte) ; onde au plus serré, puis tout se relâche */
    power: {
      period: 9, still: 0.81,
      frame: [[-0.6, 4, 0], [0.6, 2.4, 5.1], [20.2, 0.2, 0], [20.2, 5.2, 0], [16.1, 0.9, 4.8]],
      draw(s, t) {
        const T = s.time;
        const c = (inOut(seg(t, 0.08, 0.28)) * 0.5 + inOut(seg(t, 0.4, 0.6)) * 0.5) * (1 - inOut(seg(t, 0.84, 0.97)));
        const cu = 0.05 + 0.79 * c;                         // teinte du coût de l'électricité
        const squeeze = seg(t, 0.58, 0.62) * (1 - seg(t, 0.82, 0.86));
        const PYL = 2.4, H = 5, ARM = 1.3;

        // emprise de la ligne, terrain de l'usine
        s.box(-0.6, 0.8, -0.2, 7.6, 3.2, 0.2, 0.26);
        s.box(7, 0.2, -0.2, 13.2, 5, 0.2, 0.3);

        // pylônes (treillis simplifié), portique d'arrivée de l'usine
        const pylon = (px) => {
          const W = 3.6;
          for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) s.line([px + dx * 0.5, PYL + dy * 0.5, 0], [px + dx * 0.14, PYL + dy * 0.14, W], 0.9, 0.88);
          for (let i = 0; i < 3; i++) {
            const z0 = (W * i) / 3, z1 = (W * (i + 1)) / 3, w0 = 0.5 - 0.36 * (i / 3), w1 = 0.5 - 0.36 * ((i + 1) / 3);
            s.line([px + w0, PYL - w0, z0], [px + w1, PYL + w1, z1], 0.55, 0.88);
            s.line([px + w0, PYL + w0, z0], [px + w1, PYL - w1, z1], 0.55, 0.88);
            s.line([px - w0, PYL + w0, z0], [px + w1, PYL + w1, z1], 0.55, 0.88);
            s.line([px + w0, PYL + w0, z0], [px - w1, PYL + w1, z1], 0.55, 0.88);
          }
          s.line([px - 0.14, PYL, W], [px, PYL, H], 0.9, 0.88); s.line([px + 0.14, PYL, W], [px, PYL, H], 0.9, 0.88);
          for (const z of [0.72, 0.9]) {
            s.line([px, PYL - ARM, H * z], [px, PYL + ARM, H * z], 1.1, 0.88);
            for (const d of [-ARM, ARM]) s.line([px, PYL + d, H * z], [px, PYL + d, H * z - 0.4], 0.7, 0.88);
          }
        };
        const hooks = (px) => [[px, PYL - ARM, H * 0.72 - 0.4], [px, PYL + ARM, H * 0.72 - 0.4], [px, PYL - ARM, H * 0.9 - 0.4], [px, PYL + ARM, H * 0.9 - 0.4]];
        const at = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u - 1.2 * u * (1 - u)];
        const X = [0.6, 4.2], GX = 7.6;
        X.forEach((px) => pylon(px));
        for (const d of [-ARM, ARM]) s.line([GX, PYL + d, 0], [GX, PYL + d, H * 0.9], 1.1, 0.85);
        for (const z of [0.72, 0.9]) s.line([GX, PYL - ARM, H * z], [GX, PYL + ARM, H * z], 1.1, 0.85);
        // câbles, courant en impulsions, à la teinte du coût
        [[X[0], X[1]], [X[1], GX]].forEach(([p0, p1], k) => {
          const A = hooks(p0), B = p1 === GX ? hooks(GX).map(([x, y, z]) => [x, y, z + 0.4]) : hooks(p1);
          A.forEach((a, i) => {
            const b = B[i], pts = [];
            for (let j = 0; j <= 10; j++) pts.push(at(a, b, j / 10));
            s.path(pts, 0.85, 0.78);
            for (let q = 0; q < 2; q++) {
              const u = (T * 0.5 + q / 2 + i * 0.13 + k * 0.5) % 1;
              s.path([at(a, b, u), at(a, b, Math.min(1, u + 0.14))], 1.3, { u: cu });
            }
          });
        });

        // transformateur d'arrivée, unité chimique : réservoir, bâtiment de procédé, colonne et sa conduite
        s.box(8.1, 1.6, 0, 1.1, 1.6, 1.3, 0.84);
        for (let i = 0; i < 3; i++) s.line([8.35 + i * 0.3, 2.4, 1.3], [8.35 + i * 0.3, 2.4, 1.75], 0.8, 0.95);
        s.tube([10.4, 1.4, 0], [10.4, 1.4, 2.2], 0.75 * Math.SQRT2, 0.86);
        s.ring([10.4, 1.4, 2.2], 0.75, 'z', 0, 0.94);
        s.box(9.5, 2.5, 0, 2.6, 2.1, 1.6, 0.88);
        s.box(9.9, 2.9, 1.6, 1.2, 1.1, 0.5, 0.78);
        s.tube([12.7, 1.7, 0], [12.7, 1.7, 4], 0.5 * Math.SQRT2, 0.9);
        s.ring([12.7, 1.7, 4], 0.5, 'z', 0, 0.95);
        for (const z of [1.6, 2.9]) s.ring([12.7, 1.7, z], 0.75, 'z', 0.8, 0.7);
        s.tube([12.1, 2.9, 1.1], [12.7, 2.9, 1.1], 0.18, 0.82);
        s.tube([12.7, 2.9, 1.1], [12.7, 2.3, 1.1], 0.18, 0.82);

        // presse des marges : montants arrière, socle, couches (autres coûts, électricité, marge), plafond du prix
        const PX = 16.4, PY = 1.2, PW = 3, BASE = 1.2, TOPZ = 4.5;
        const E = 0.9 + 1.5 * c, M = TOPZ - BASE - E;
        s.box(PX - 0.45, PY - 0.45, 0, 0.3, 0.3, TOPZ, 0.8);
        s.box(PX + PW + 0.15, PY - 0.45, 0, 0.3, 0.3, TOPZ, 0.8);
        s.box(PX - 0.3, PY - 0.3, -0.2, PW + 0.6, PW + 0.6, 0.2, 0.4);
        // couches vues de côté seulement (le plafond cache leur dessus) : teintes poussées (t > 1) pour rester lisibles
        s.box(PX, PY, 0, PW, PW, BASE - 0.1, 0.7);
        s.box(PX, PY, BASE, PW, PW, E - 0.1, { u: cu, t: 1.45 });
        const flick = squeeze * (0.5 + 0.5 * Math.sin(T * 9));
        s.box(PX, PY, BASE + E, PW, PW, M - 0.08, { u: 1 - 0.16 * flick, t: 1.45 });
        s.box(PX - 0.3, PY - 0.3, TOPZ, PW + 0.6, PW + 0.6, 0.3, 0.84);
        // onde au plus serré
        const w = seg(t, 0.6, 0.8);
        if (w > 0 && w < 1) s.ring([PX + PW / 2, PY + PW / 2, BASE + E + M / 2], PW * 0.75 + w * 2.2, 'z', 1, { u: 0.84, a: 1 - w });
      },
    },

    /* Delayed electrification (7–10 ans) : des unités électriques (lilas) attendent en file leur raccordement au poste ;
       les années s'allument une à une (1 à 7 en blanc, 8 à 10 en ambre) ; au bout de 10 ans seulement, la première
       entre dans la baie et se raccorde (câble, voyant et onde verts, ventilateurs en marche), la file avance d'une place */
    queue: {
      period: 10, still: 0.87,
      frame: [[-0.6, 5.2, 0], [0.8, 2.9, 5.6], [18.2, 1.8, 0], [18.2, 4.6, 0], [15.6, 8.3, 0]],
      draw(s, t) {
        const T = s.time;
        const fade = 1 - seg(t, 0.88, 0.97);
        const Y = 10 * seg(t, 0.04, 0.66);                  // années d'attente
        const move = inOut(seg(t, 0.68, 0.78));             // la file avance, la première unité entre dans la baie
        const done = seg(t, 0.78, 0.82) * fade;             // raccordée
        const SLOT = [9.9, 12.7, 15.5], BAY = 7.2, LY = 2.2, UW = 2.2, UD = 2;
        const PYL = 2.9, H = 5.5, ARM = 1.1, PX = 0.8, GX = 2.9;

        // sol : poste, voie de la file ; baie de raccordement (contour vert une fois raccordée)
        s.box(-0.6, 0.6, -0.2, 7.2, 4.6, 0.2, 0.3);
        s.box(6.6, 1.8, -0.2, 11.6, 2.8, 0.2, 0.36);
        s.path([[BAY - 0.2, LY - 0.2, 0.01], [BAY + UW + 0.2, LY - 0.2, 0.01], [BAY + UW + 0.2, LY + UD + 0.2, 0.01], [BAY - 0.2, LY + UD + 0.2, 0.01], [BAY - 0.2, LY - 0.2, 0.01]], 0.9, done > 0 ? { u: 1, a: 0.4 + 0.6 * done } : 0.62);

        // poste : pylône (treillis simplifié), câbles jusqu'au portique, transformateur et ses traversées
        const W = 3.9;
        for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) s.line([PX + dx * 0.5, PYL + dy * 0.5, 0], [PX + dx * 0.14, PYL + dy * 0.14, W], 0.9, 0.88);
        for (let i = 0; i < 3; i++) {
          const z0 = (W * i) / 3, z1 = (W * (i + 1)) / 3, w0 = 0.5 - 0.36 * (i / 3), w1 = 0.5 - 0.36 * ((i + 1) / 3);
          s.line([PX - w0, PYL + w0, z0], [PX + w1, PYL + w1, z1], 0.55, 0.88);
          s.line([PX + w0, PYL + w0, z0], [PX - w1, PYL + w1, z1], 0.55, 0.88);
          s.line([PX + w0, PYL - w0, z0], [PX + w1, PYL + w1, z1], 0.55, 0.88);
          s.line([PX + w0, PYL + w0, z0], [PX + w1, PYL - w1, z1], 0.55, 0.88);
        }
        s.line([PX - 0.14, PYL, W], [PX, PYL, H], 0.9, 0.88); s.line([PX + 0.14, PYL, W], [PX, PYL, H], 0.9, 0.88);
        for (const z of [0.72, 0.9]) {
          s.line([PX, PYL - ARM, H * z], [PX, PYL + ARM, H * z], 1.1, 0.88);
          for (const d of [-ARM, ARM]) s.line([PX, PYL + d, H * z], [PX, PYL + d, H * z - 0.4], 0.7, 0.88);
        }
        for (const d of [-ARM, ARM]) s.line([GX, PYL + d, 0], [GX, PYL + d, H * 0.72], 1.1, 0.85);
        s.line([GX, PYL - ARM, H * 0.72], [GX, PYL + ARM, H * 0.72], 1.1, 0.85);
        for (const z of [0.72, 0.9]) for (const d of [-ARM, ARM]) {
          const a = [PX, PYL + d, H * z - 0.4], b = [GX, PYL + d, H * 0.72], pts = [];
          for (let j = 0; j <= 6; j++) { const u = j / 6; pts.push([a[0] + (b[0] - a[0]) * u, a[1], a[2] + (b[2] - a[2]) * u - 0.4 * u * (1 - u)]); }
          s.path(pts, 0.8, 0.78);
        }
        for (let i = 0; i < 3; i++) s.line([GX, PYL - ARM + i * ARM, H * 0.72], [4.0 + i * 0.5, 2.9, 2.2], 0.7, 0.75);
        s.box(3.6, 2, 0, 1.8, 1.8, 1.6, 0.86);
        for (let i = 0; i < 3; i++) s.box(3.8 + i * 0.55, 3.8, 0.3, 0.2, 0.3, 1.1, 0.78);
        for (let i = 0; i < 3; i++) s.line([4.0 + i * 0.5, 2.9, 1.6], [4.0 + i * 0.5, 2.9, 2.2], 0.8, 0.95);

        // chemin de câbles et borne de la baie : impulsions vertes vers l'unité une fois raccordée
        s.box(5.4, LY + 0.85, 0, 1.1, 0.3, 0.3, 0.6);
        s.box(6.5, LY + 0.6, 0, 0.5, 0.8, 0.9, done > 0 ? { u: 1, t: 0.7 + 0.3 * done } : 0.8);
        if (done > 0) for (let q = 0; q < 2; q++) {
          const x = 5.4 + ((T * 1.6 + q * 0.55) % 1.1);
          s.box(x, LY + 0.85, 0.02, 0.3, 0.3, 0.3, { u: 1, a: done });
        }

        // unités électriques (lilas) : ventilateurs à l'arrêt et voyant ambre tant qu'elles attendent ;
        // la première entre dans la baie, une nouvelle arrive en bout de file pendant que la boucle repart
        const unit = (x, a, on) => {
          if (a <= 0.01) return;
          s.a = a;
          s.box(x, LY, 0, UW, UD, 1.5, { u: 0.06, t: 0.95 });
          for (let f = 0; f < 2; f++) {
            const c = [x + 0.6 + f * 1.0, LY + 0.95, 1.5];
            s.ring(c, 0.4, 'z', 0.9, 0.95);
            for (let b = 0; b < 3; b++) {
              const q = (on ? T * 5 : 0.5) + (b * TAU) / 3;
              s.line(c, [c[0] + Math.cos(q) * 0.36, c[1] + Math.sin(q) * 0.36, c[2]], 0.8, 0.8);
            }
          }
          const blink = 0.5 + 0.5 * Math.sin(T * 5 + x);
          s.box(x + UW - 0.4, LY + UD - 0.4, 1.5, 0.3, 0.3, 0.25, on ? { u: 1, t: 0.8 + 0.2 * blink } : { u: 0.84, t: 0.5 + 0.5 * blink });
          s.a = 1;
        };
        for (let k = 0; k < 3; k++) {
          const x0 = SLOT[k], x1 = k ? SLOT[k - 1] : BAY;
          unit(x0 + (x1 - x0) * move, k ? 1 : fade, !k && done > 0);
        }
        unit(SLOT[2], seg(t, 0.88, 0.97), false);
        const w = seg(t, 0.78, 0.86);
        if (w > 0 && w < 1) s.ring([BAY + UW / 2, LY + UD / 2, 0.02], 1.6 + w * 2.6, 'z', 1, { u: 1, a: (1 - w) * fade });

        // années d'attente : calendrier de 10 cases (2 rangées de 5), allumées une à une (1 à 7 en blanc, 8 à 10 en ambre)
        s.box(7.8, 5.1, -0.2, 7.9, 3.2, 0.2, 0.28);
        for (let i = 0; i < 10; i++) {
          const x = 8.1 + (i % 5) * 1.5, y = 5.4 + Math.floor(i / 5) * 1.4, lit = clamp(Y - i) * fade;
          s.box(x, y, 0, 1.25, 1.15, 0.12, 0.5);
          if (lit > 0) s.box(x, y, 0, 1.25, 1.15, 0.12 + 0.22 * lit, i < 7 ? { t: 0.92, a: lit } : { u: 0.84, t: 0.82 + 0.18 * Math.sin(T * 6 + i), a: lit });
        }
      },
    },

    /* Industrial capacity under threat (37 Mt) : un complexe chimique de 11 unités ; l'une d'elles (≈ 9 %) s'arrête :
       son panache cesse, elle passe à l'ambre, puis elle est démontée pièce par pièce (du haut vers le bas) ;
       reste le contour ambre de sa parcelle, et le segment correspondant de la jauge de capacité s'éteint */
    closures: {
      period: 10, still: 0.83,
      frame: [[-0.2, 11.2, 0], [0.4, 0.4, 4.6], [15.2, 0.4, 0], [13.6, 12.2, 0], [1.4, 1.4, 5.6]],
      draw(s, t) {
        const T = s.time;
        const back = seg(t, 0.88, 0.98);                     // fin de boucle : l'unité revient
        const warn = seg(t, 0.16, 0.22) * (1 - back);
        const gone = seg(t, 0.6, 0.64) * (1 - back);
        const plumeOn = 1 - seg(t, 0.1, 0.18) * (1 - back);
        const S = 3.7, PS = 3.1;                              // pas des parcelles, côté d'une parcelle
        const plots = [];
        for (let j = 0; j < 3; j++) for (let i = 0; i < (j < 2 ? 4 : 3); i++) plots.push([(j < 2 ? 0.4 : 2.25) + i * S, 0.4 + j * S]);
        const CLOSE = 6;                                      // unité qui ferme : rangée du milieu, 3e
        const TYPES = ['column', 'tanks', 'furnace', 'column2', 'tanks', 'column', 'close', 'reactor', 'drums', 'tanks', 'exchanger'];

        // panache : bouffées qui montent et dérivent
        const plume = (x, y, z, a) => {
          if (a <= 0.01) return;
          for (let q = 0; q < 3; q++) {
            const ph = (T * 0.45 + q / 3) % 1, sz = 0.25 + ph * 0.4;
            s.box(x - sz / 2 + ph * 0.8, y - sz / 2, z + ph * 1.8, sz, sz, sz, { t: 0.9, a: a * 0.85 * (1 - ph) * clamp(ph * 6) });
          }
        };
        // corps vertical : rayon du tube × √2 pour la largeur du cercle de dessus en projection
        const column = (x, y, r, h, m) => {
          s.tube([x, y, 0], [x, y, h], r * Math.SQRT2, m);
          s.ring([x, y, h], r, 'z', 0, m);
          for (const z of [h * 0.4, h * 0.72]) s.ring([x, y, z], r + 0.25, 'z', 0.8, 0.7);
        };
        const tank = (x, y, r, h) => { s.tube([x, y, 0], [x, y, h], r * Math.SQRT2, 0.88); s.ring([x, y, h], r, 'z', 0, 0.94); };
        const UNITS = {
          column: (px, py) => {
            column(px + 1.1, py + 1, 0.5, 4.4, 0.9);
            s.box(px + 1.9, py + 2.1, 0.6, 0.15, 0.7, 0.4, 0.7);
            s.tube([px + 1.8, py + 2.45, 1.2], [px + 2.9, py + 2.45, 1.2], 0.38, 0.86);
          },
          column2: (px, py) => { column(px + 0.9, py + 1.1, 0.45, 3.6, 0.9); column(px + 2.1, py + 1.9, 0.38, 2.8, 0.86); },
          tanks: (px, py) => { tank(px + 0.95, py + 0.95, 0.75, 1.7); tank(px + 2.15, py + 2.15, 0.75, 1.7); },
          furnace: (px, py) => {
            s.box(px + 0.4, py + 0.9, 0, 2.3, 1.6, 1.5, 0.88);
            s.tube([px + 1.1, py + 1.6, 1.5], [px + 1.1, py + 1.6, 4.2], 0.22, 0.86);
            plume(px + 1.1, py + 1.6, 4.3, 1);
          },
          reactor: (px, py) => {
            s.box(px + 0.3, py + 2.1, 0, 1.2, 0.7, 0.6, 0.72);
            tank(px + 1.7, py + 1.4, 0.7, 2.4);
            s.tube([px + 1.7, py + 1.4, 2.4], [px + 1.7, py + 1.4, 2.9], 0.12, 0.8);
          },
          drums: (px, py) => {
            for (const y of [py + 0.9, py + 2.2]) {
              for (const x of [px + 0.7, px + 2.2]) s.box(x, y - 0.25, 0, 0.3, 0.5, 0.45, 0.6);
              s.tube([px + 0.35, y, 0.85], [px + 2.75, y, 0.85], 0.5, 0.88);
            }
          },
          exchanger: (px, py) => {
            s.box(px + 0.3, py + 0.4, 0, 2.5, 2.3, 0.15, 0.5);
            for (const x of [px + 0.5, px + 2.4]) s.box(x, py + 0.6, 0, 0.2, 1.9, 1.5, 0.78);
            s.box(px + 0.4, py + 0.6, 1.5, 2.3, 1.9, 0.12, 0.8);
            for (let k = 0; k < 3; k++) s.tube([px + 0.6, py + 0.95 + k * 0.6, 0.75], [px + 2.5, py + 0.95 + k * 0.6, 0.75], 0.2, 0.9);
          },
        };

        // unité qui ferme : four, cheminée, colonne ; découpée en blocs démontés du haut vers le bas
        const closing = (px, py) => {
          const m = warn > 0 ? { u: 0.84, t: 0.75 + 0.25 * (0.5 + 0.5 * Math.sin(T * 6)) } : 0.9;
          const CX = px + 2.3, CY = py + 0.8, KX = px + 0.85, KY = py + 2.05;   // colonne, cheminée
          const col = (z0, z1, dz) => s.tube([CX, CY, z0 + dz], [CX, CY, z1 + dz], 0.6 * Math.SQRT2, m);
          const stack = (z0, z1, dz) => s.tube([KX, KY, z0 + dz], [KX, KY, z1 + dz], 0.24, m);
          // blocs dans l'ordre du démontage (du haut vers le bas)
          const blocks = [
            (dz) => { col(3.6, 4.8, dz); s.ring([CX, CY, 4.8 + dz], 0.6, 'z', 0, m); },
            (dz) => stack(3.1, 4.4, dz),
            (dz) => { col(2.4, 3.6, dz); s.ring([CX, CY, 3.6 + dz], 0.9, 'z', 0.8, m); },
            (dz) => stack(1.8, 3.1, dz),
            (dz) => col(1.2, 2.4, dz),
            (dz) => s.box(px + 0.15, py + 1.3, 0.9 + dz, 1.8, 1.65, 0.9, m),
            (dz) => col(0, 1.2, dz),
            (dz) => s.box(px + 0.15, py + 1.3, dz, 1.8, 1.65, 0.9, m),
          ];
          // ordre de dessin : colonne (au fond), puis four et cheminée, de bas en haut
          [6, 4, 2, 0, 7, 5, 3, 1].forEach((i) => {
            const p = seg(t, 0.36 + i * 0.028, 0.42 + i * 0.028) * (1 - back);   // les blocs se lèvent et s'effacent
            if (p >= 0.99) return;
            s.a = 1 - p;
            blocks[i](easeOut(p) * 1.4);
            s.a = 1;
          });
          plume(KX, KY, 4.5, plumeOn);
          // parcelle vide : contour ambre, onde
          if (gone > 0) {
            const a = gone * (0.75 + 0.25 * Math.sin(T * 6));
            s.box(px, py, 0, PS, PS, 0, { u: 0.84, a: gone * 0.22 });
            s.path([[px, py, 0.01], [px + PS, py, 0.01], [px + PS, py + PS, 0.01], [px, py + PS, 0.01], [px, py, 0.01]], 1.6, { u: 0.84, a });
          }
          const w = seg(t, 0.62, 0.82) * (1 - back);
          if (w > 0 && w < 1) s.ring([px + PS / 2, py + PS / 2, 0.02], 1.6 + w * 2.6, 'z', 1, { u: 0.84, a: 1 - w });
        };

        // terrain, parcelles
        s.box(0, 0, -0.2, 15.2, 11.2, 0.2, 0.26);
        plots.forEach(([px, py]) => s.box(px, py, 0, PS, PS, 0, 0.36));
        // unités, du fond vers l'avant
        plots.forEach(([px, py], k) => s.later(px + py + k * 0.001, () => (k === CLOSE ? closing(px, py) : UNITS[TYPES[k]](px, py))));
        s.flush();

        // jauge de capacité : 11 segments, celui de l'unité fermée passe à l'ambre puis s'éteint
        for (let k = 0; k < 11; k++) {
          const x = 2.25 + k * 1.02;
          const m = k !== CLOSE ? 0.8 : gone > 0 ? 0.3 : warn > 0 ? { u: 0.84, t: 0.75 + 0.25 * Math.sin(T * 6) } : 0.8;
          s.box(x, 11.6, 0, 0.9, 0.6, k === CLOSE && gone > 0 ? 0.05 : 0.3, m);
        }
      },
    },
  };

  // pièce de monnaie (cylindre plat d'axe z) : tranche visible, puis dessus
  function coin(s, x, y, z, r, h, m) {
    const arc = (zz, a0, a1) => Array.from({ length: 13 }, (_, i) => {
      const q = a0 + ((a1 - a0) * i) / 12;
      return [x + Math.cos(q) * r, y + Math.sin(q) * r, zz];
    });
    s.poly(arc(z + h, -Math.PI / 4, (3 * Math.PI) / 4).concat(arc(z, (3 * Math.PI) / 4, -Math.PI / 4)), m, LEFT);
    s.ring([x, y, z + h], r, 'z', 0, m);
  }

  // camion de livraison : plateau, module (lilas, comme le module de l'usine), cabine à l'avant
  function truck(s, px, py, dirX, dirY, a) {
    const along = (from, to, half, z, h, m) => {   // pavé le long du sens de marche
      const f = Math.min(from, to), g = Math.max(from, to);
      if (dirX) s.box(px + (dirX > 0 ? f : -g), py - half, z, g - f, 2 * half, h, m);
      else s.box(px - half, py + (dirY > 0 ? f : -g), z, 2 * half, g - f, h, m);
    };
    s.a = a;
    const parts = [
      [-0.4, () => { along(-1.15, 0.35, 0.5, 0.12, 0.28, 0.6); along(-1.05, 0.25, 0.42, 0.4, 0.62, { u: 0.08 }); }],
      [0.75, () => along(0.42, 1.1, 0.47, 0.12, 0.78, 0.92)],
    ];
    // de l'arrière vers l'avant si le camion s'éloigne, l'inverse s'il revient vers le fond
    if (dirX < 0 || dirY < 0) parts.reverse();
    parts.forEach(([, fn]) => fn());
    s.a = 1;
  }

  function init(root) {
    const scene = SCENES[root.dataset.isoDots];
    if (!scene) return;
    const canvas = root.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const off = document.createElement('canvas');
    const octx = off.getContext('2d', { willReadFrequently: true });
    const layer = document.createElement('canvas');   // points éteints
    const s = painter(octx);
    const revealEl = root.closest('[data-reveal]');
    const buckets = [], used = [], COLORS = [];

    let W = 0, H = 0, dpr = 1, cs = CELL, cols = 0, rows = 0, gx = 0, gy = 0, delay = null;
    function resize() {
      // offset* : taille de mise en page, sans la translation de la carte pendant son apparition
      W = root.offsetWidth; H = root.offsetHeight;
      if (!W || !H) return;
      dpr = Math.min(devicePixelRatio || 1, 2);
      cs = W < WIDE ? CELL_S : CELL;
      cols = Math.floor(W / cs); rows = Math.floor(H / cs);
      gx = (W - cols * cs) / 2; gy = (H - rows * cs) / 2;
      canvas.width = layer.width = Math.round(W * dpr);
      canvas.height = layer.height = Math.round(H * dpr);
      off.width = cols; off.height = rows;
      s.fit(scene.frame, cols, rows, 0.05);
      delay = new Float32Array(cols * rows);
      for (let i = 0; i < delay.length; i++) delay[i] = ((rows - 1 - Math.floor(i / cols)) / (rows - 1)) * RISE + hash(i) * JITTER;
      const lctx = layer.getContext('2d'), r = cs * OFF_DOT;
      lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lctx.fillStyle = `rgba(255,255,255,${OFF_ALPHA})`;
      lctx.beginPath();
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const px = gx + (x + 0.5) * cs, py = gy + (y + 0.5) * cs;
        lctx.moveTo(px + r, py); lctx.arc(px, py, r, 0, TAU);
      }
      lctx.fill();
      draw(performance.now());
    }

    let shown = reduce ? -Infinity : null;   // instant de départ de l'apparition (null : pas encore)
    let clock = 0;

    function draw(now) {
      if (!cols) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(layer, 0, 0);
      if (shown === null) return;
      const rt = (now - shown) / 1000, rising = rt < REVEAL_END;
      if (rt <= 0) return;

      // scène, un pixel par point
      octx.setTransform(1, 0, 0, 1, 0, 0);
      octx.globalAlpha = 1;
      octx.clearRect(0, 0, cols, rows);
      s.a = 1; s.clip = null; s.time = clock;
      scene.draw(s, reduce ? scene.still : (clock / scene.period) % 1);
      const data = octx.getImageData(0, 0, cols, rows).data;

      // trame : rayon selon la luminosité (couverture comprise), teinte du dessin, comme le campus 3D
      const half = 0.5 * cs * 0.95;
      for (let i = 0, j = 0; i < cols * rows; i++, j += 4) {
        const A = data[j + 3];
        if (A < 13) continue;
        const R = data[j], Gc = data[j + 1], B = data[j + 2];
        const M = Math.max(R, Gc, B);
        if (M < 8) continue;
        const l = (M * A) / 65025;
        const e = clamp((l - 0.1) / 0.9), k = e * e * (3 - 2 * e);
        if (k < 0.03) continue;
        let r = half * Math.sqrt(k);
        if (rising) {
          const p = (rt - delay[i]) / POP;
          if (p <= 0) continue;
          if (p < 1) r *= outBack(p);
        }
        const f = ((0.45 + 0.55 * k) * 15) / M;
        const key = (((R * f + 0.5) | 0) << 8) | (((Gc * f + 0.5) | 0) << 4) | ((B * f + 0.5) | 0);
        let list = buckets[key];
        if (!list) list = buckets[key] = [];
        if (!list.length) used.push(key);
        const x = i % cols, y = (i - x) / cols;
        list.push(gx + (x + 0.5) * cs, gy + (y + 0.5) * cs, r);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (const key of used) {
        const list = buckets[key];
        ctx.fillStyle = COLORS[key] || (COLORS[key] = `rgb(${((key >> 8) & 15) * 17},${((key >> 4) & 15) * 17},${(key & 15) * 17})`);
        ctx.beginPath();
        for (let q = 0; q < list.length; q += 3) {
          ctx.moveTo(list[q] + list[q + 2], list[q + 1]);
          ctx.arc(list[q], list[q + 1], list[q + 2], 0, TAU);
        }
        ctx.fill();
        list.length = 0;
      }
      used.length = 0;
    }

    // boucle : seulement quand l'illustration est à l'écran, après le début de l'apparition
    let raf = 0, last = 0, visible = false;
    function frame(now) {
      clock += last ? Math.min(now - last, 100) / 1000 : 0;
      last = now;
      draw(now);
      raf = visible ? requestAnimationFrame(frame) : 0;
    }
    function start() { if (!raf && visible && shown !== null && !reduce) { last = 0; raf = requestAnimationFrame(frame); } }

    if (!reduce) {
      const reveal = () => { shown = performance.now() + START * 1000; start(); };
      if (!revealEl || revealEl.classList.contains('is-in')) reveal();
      else {
        const mo = new MutationObserver(() => {
          if (!revealEl.classList.contains('is-in')) return;
          mo.disconnect();
          reveal();
        });
        mo.observe(revealEl, { attributes: true, attributeFilter: ['class'] });
      }
      new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        if (visible) start();
        else { cancelAnimationFrame(raf); raf = 0; }
      }, { rootMargin: '80px 0px' }).observe(root);
    }

    new ResizeObserver(resize).observe(root);
  }

  document.querySelectorAll('[data-iso-dots]').forEach(init);
})();
