/* Maquette 3D « process package pharma » (page Science & Pharma, section What we deliver)
   Construite ici en primitives (pavés, cylindres, fonds bombés, sphères), en mètres, puis écrite au format de
   js/components/package-3d.js : assets/pharma-3d.json (index des systèmes) + assets/pharma-3d.bin
   (gzip : positions uint16, triangles uint16, teinte par sommet uint8).

   Usage, depuis la racine du projet : node _ref/pharma-3d-build.mjs
   Après une modification, refaire l'image fixe assets/pharma-3d-poster.webp (README, « Page Science & Pharma »).

   Repère : x vers la droite, y vers le haut, z vers l'avant (la caméra de départ regarde depuis l'avant gauche).
   Un système par capacité de la section (même ordre que MODELS.pharma.systems dans package-3d.js) :
     skids        skid process : châssis, pompes, échangeur à plaques, filtres, banc d'ultrafiltration, cuve de mélange
     piping       tuyauterie haute pureté : rack, lignes inox soudées orbital (bagues), gaz purs, piquages vers les cuves
     vessels      cuves hygiéniques : deux cuves à double enveloppe, fonds bombés, agitateurs, pieds, trous d'homme
     hvac         HVAC & utilités : centrale de traitement d'air et gaines, groupe froid et boucle vers le lyophilisateur
     electrical   électricité & instrumentation : armoires, chemins de câbles, transmetteurs, pupitre opérateur
     maintenance  maintenance : plateforme d'accès, garde-corps, escalier, monorail et palan
     site         décor non survolable : lyophilisateur du client */
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const OUT_JSON = 'assets/pharma-3d.json', OUT_BIN = 'assets/pharma-3d.bin';
const ORDER = ['skids', 'piping', 'vessels', 'hvac', 'electrical', 'maintenance', 'site'];
const SEG = 20;            // facettes d'un cylindre (les petits diamètres en ont moins)

/* ---------- Géométrie ---------- */
const parts = Object.fromEntries(ORDER.map((id) => [id, []]));   // triangles : [[x,y,z], [x,y,z], [x,y,z], teinte]
const anchors = {};
let cur = null, tone = 1;
const use = (id, t = 1) => { cur = parts[id]; tone = t; };
const shade = (t) => { tone = t; };

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return mul(a, 1 / l); };

const tri = (a, b, c) => cur.push([a, b, c, tone]);
const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };

// pavé aligné sur les axes
function box(x0, y0, z0, x1, y1, z1) {
  const p = (i) => [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0];
  quad(p(0), p(1), p(3), p(2)); quad(p(4), p(6), p(7), p(5));   // z0, z1
  quad(p(0), p(4), p(5), p(1)); quad(p(2), p(3), p(7), p(6));   // y0, y1
  quad(p(0), p(2), p(6), p(4)); quad(p(1), p(5), p(7), p(3));   // x0, x1
}
// pavé donné par son centre et ses dimensions
const boxc = (cx, cy, cz, w, h, d) => box(cx - w / 2, cy - h / 2, cz - d / 2, cx + w / 2, cy + h / 2, cz + d / 2);

// base orthonormée perpendiculaire à un axe
function basis(axis) {
  const n = norm(axis);
  const ref = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = norm(cross(n, ref)), v = cross(n, u);
  return [n, u, v];
}
const segs = (r) => (r < 0.05 ? 10 : r < 0.12 ? 14 : SEG);

// cylindre (ou tronc de cône) de p0 à p1 ; caps : fermé aux deux bouts
function cyl(p0, p1, r, { r1 = r, caps = true, seg = segs(Math.max(r, r1)) } = {}) {
  const [, u, v] = basis(sub(p1, p0));
  const ring = (c, rr) => Array.from({ length: seg }, (_, i) => {
    const q = (i / seg) * Math.PI * 2;
    return add(c, add(mul(u, Math.cos(q) * rr), mul(v, Math.sin(q) * rr)));
  });
  const A = ring(p0, r), B = ring(p1, r1);
  for (let i = 0; i < seg; i++) {
    const j = (i + 1) % seg;
    quad(A[i], A[j], B[j], B[i]);
    if (caps) { tri(p0, A[j], A[i]); tri(p1, B[i], B[j]); }
  }
}
// cylindre par son axe principal (x, y ou z)
const cx = (x0, x1, y, z, r, o) => cyl([x0, y, z], [x1, y, z], r, o);
const cy = (x, y0, y1, z, r, o) => cyl([x, y0, z], [x, y1, z], r, o);
const cz = (x, y, z0, z1, r, o) => cyl([x, y, z0], [x, y, z1], r, o);

// sphère (coudes, dômes de filtres)
function sphere(c, r, seg = segs(r)) {
  const rows = Math.max(4, seg >> 1);
  const P = (i, j) => {
    const a = (i / rows) * Math.PI, b = (j / seg) * Math.PI * 2;
    return [c[0] + r * Math.sin(a) * Math.cos(b), c[1] + r * Math.cos(a), c[2] + r * Math.sin(a) * Math.sin(b)];
  };
  for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) quad(P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j));
}

// fond bombé (demi-ellipsoïde d'axe y) : base à y, sommet à y + dir * h
function dish(x, y, z, r, h, dir = 1, seg = SEG) {
  const rows = 6;
  const P = (i, j) => {
    const a = (i / rows) * (Math.PI / 2), b = (j / seg) * Math.PI * 2;
    return [x + r * Math.cos(a) * Math.cos(b), y + dir * h * Math.sin(a), z + r * Math.cos(a) * Math.sin(b)];
  };
  for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) quad(P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j));
}

// conduite en ligne brisée : un cylindre par tronçon, une sphère à chaque coude ;
// welds : bague de soudure orbitale tous les `welds` mètres (lignes haute pureté)
function pipe(pts, r, { welds = 0, weldTone = null } = {}) {
  for (let i = 0; i < pts.length - 1; i++) {
    cyl(pts[i], pts[i + 1], r, { caps: i === 0 || i === pts.length - 2 });
    if (i) sphere(pts[i], r);
    if (welds) {
      const d = sub(pts[i + 1], pts[i]), L = Math.hypot(...d), n = mul(d, 1 / L);
      const t0 = tone;
      if (weldTone != null) tone = weldTone;
      for (let s = welds * 0.6; s < L - 0.15; s += welds) cyl(add(pts[i], mul(n, s - 0.018)), add(pts[i], mul(n, s + 0.018)), r * 1.22);
      tone = t0;
    }
  }
}

/* ---------- 1. Tuyauterie haute pureté : rack et lignes inox ---------- */
const RACK = [-6.4, -3.0, 0.4, 3.7];          // portiques du rack (x)
const RZ0 = -3.95, RZ1 = -2.85;               // emprise du rack (z)
const LOW = 3.0, TOP = 4.35;                  // dessus des traverses basses et hautes

use('piping', 0.82);   // charpente du rack, un peu plus sombre que l'inox
RACK.forEach((x) => {
  for (const z of [-3.85, -2.95]) boxc(x, TOP / 2, z, 0.18, TOP, 0.18);
  box(x - 0.09, LOW - 0.15, RZ0, x + 0.09, LOW, RZ1);
  box(x - 0.09, TOP - 0.15, RZ0, x + 0.09, TOP, RZ1);
});
for (const z of [-3.85, -2.95]) box(-6.5, TOP - 0.15, z - 0.07, 3.8, TOP, z + 0.07);
// contreventement en croix entre les deux premiers portiques, côté fond
cyl([-6.35, 0.25, -3.9], [-3.05, 2.8, -3.9], 0.035);
cyl([-6.35, 2.8, -3.9], [-3.05, 0.25, -3.9], 0.035);

use('piping', 1);
// nappe basse : eau pour préparations injectables, vapeur propre, eau purifiée, retours ; bagues de soudure orbitale
const LINES = [[-3.78, 0.085], [-3.56, 0.065], [-3.36, 0.065], [-3.17, 0.05], [-3.0, 0.05]];
LINES.forEach(([z, r]) => pipe([[-6.6, LOW + r, z], [3.95, LOW + r, z]], r, { welds: 1.1, weldTone: 0.7 }));
// nappe haute, au fond : gaz purs (azote, CO2, air comprimé), tubes fins
[-3.82, -3.7, -3.58].forEach((z) => pipe([[-6.6, TOP + 0.03, z], [3.95, TOP + 0.03, z]], 0.03));
// piquages vers les cuves : montent au-dessus du garde-corps, avancent, redescendent sur le fond supérieur
pipe([[-4.75, LOW + 0.05, -3.0], [-4.75, 3.95, -3.0], [-4.75, 3.95, -0.55], [-4.75, 3.08, -0.55]], 0.05, { welds: 0.9, weldTone: 0.7 });
pipe([[-2.15, LOW + 0.05, -3.17], [-2.15, 3.85, -3.17], [-2.15, 3.85, 0.35], [-2.15, 2.42, 0.35]], 0.05, { welds: 0.9, weldTone: 0.7 });
// alimentation du skid : descend du rack et file vers le collecteur
pipe([[0.9, LOW + 0.065, -3.36], [0.9, 2.3, -3.36], [0.9, 2.3, -1.9], [0.9, 1.85, -1.9], [0.9, 1.85, 1.4], [1.62, 1.85, 1.4]], 0.045, { welds: 0.9, weldTone: 0.7 });
// vannes à membrane sur les piquages (corps + volant)
for (const [x, y, z] of [[-4.75, 3.95, -1.9], [-2.15, 3.85, -1.2], [0.9, 1.85, -0.6]]) {
  boxc(x, y, z, 0.16, 0.16, 0.2);
  cy(x, y + 0.08, y + 0.22, z, 0.03);
  shade(0.72); cy(x, y + 0.22, y + 0.25, z, 0.09); shade(1);
}
anchors.piping = [-1.3, LOW + 0.3, -3.0];

/* ---------- 2. Cuves hygiéniques ---------- */
use('vessels', 1);
function vessel({ x, z, r, y0, shell, head, jacket, legs, motor }) {
  const y1 = y0 + shell;
  dish(x, y0, z, r, head, -1);                       // fond inférieur
  cy(x, y0, y1, z, r, { caps: false });              // virole
  dish(x, y1, z, r, head, 1);                        // fond supérieur
  shade(0.86); cy(x, jacket[0], jacket[1], z, r * 1.07); shade(1);   // double enveloppe
  // raidisseurs de la double enveloppe
  shade(0.78);
  for (const y of [jacket[0], jacket[1]]) cy(x, y - 0.03, y + 0.03, z, r * 1.1);
  shade(1);
  // pieds et semelles
  for (let i = 0; i < legs; i++) {
    const a = Math.PI / 4 + (i / legs) * Math.PI * 2, lx = x + Math.cos(a) * r * 0.95, lz = z + Math.sin(a) * r * 0.95;
    cy(lx, 0.05, y0 + 0.35, lz, 0.055);
    boxc(lx, 0.025, lz, 0.2, 0.05, 0.2);
  }
  // vidange de fond et vanne
  cy(x, y0 - head - 0.25, y0 - head + 0.02, z, 0.05);
  boxc(x, y0 - head - 0.3, z, 0.14, 0.12, 0.14);
  // trou d'homme et piquages sur le fond supérieur
  const top = y1 + head * 0.55;
  cy(x - r * 0.45, top - 0.1, top + 0.14, z + r * 0.3, r * 0.24);
  shade(0.85); cy(x - r * 0.45, top + 0.14, top + 0.18, z + r * 0.3, r * 0.27); shade(1);
  cy(x + r * 0.5, y1 + head * 0.4, y1 + head * 0.4 + 0.2, z - r * 0.35, 0.05);
  // agitateur : lanterne, réducteur, moteur
  const [g, m] = motor;
  cy(x, y1 + head - 0.02, y1 + head + 0.08, z, g * 1.25);
  cy(x, y1 + head + 0.08, y1 + head + 0.08 + g * 1.3, z, g);
  shade(0.7); cy(x, y1 + head + 0.08 + g * 1.3, y1 + head + 0.08 + g * 1.3 + m * 2.8, z, m); shade(1);
  // piquage latéral (entrée de double enveloppe)
  cz(x, jacket[0] + 0.15, z + r * 1.05, z + r * 1.4, 0.05);
}
vessel({ x: -4.3, z: -0.2, r: 0.85, y0: 1.05, shell: 1.7, head: 0.3, jacket: [1.2, 2.4], legs: 4, motor: [0.2, 0.17] });
vessel({ x: -1.95, z: 0.55, r: 0.6, y0: 0.92, shell: 1.28, head: 0.22, jacket: [1.02, 1.9], legs: 3, motor: [0.15, 0.13] });
anchors.vessels = [-4.3, 2.0, 0.66];

/* ---------- 3. Maintenance : plateforme d'accès, garde-corps, escalier, monorail ---------- */
use('maintenance', 0.92);
const PX0 = -6.4, PX1 = -1.0, PZ0 = -2.55, PZ1 = -1.6, PY = 2.6;
box(PX0, PY - 0.1, PZ0, PX1, PY, PZ1);                                 // caillebotis
box(PX0, PY - 0.22, PZ0, PX1, PY - 0.1, PZ0 + 0.08);                   // poutres de rive
box(PX0, PY - 0.22, PZ1 - 0.08, PX1, PY - 0.1, PZ1);
for (const x of [PX0 + 0.06, -3.7, PX1 - 0.06]) for (const z of [PZ0 + 0.06, PZ1 - 0.06]) boxc(x, (PY - 0.1) / 2, z, 0.12, PY - 0.1, 0.12);
// garde-corps : côté fond, côté cuves (sauf départ d'escalier), bout droit
shade(1);
const rail = (a, b) => { cyl([a[0], PY + 0.55, a[1]], [b[0], PY + 0.55, b[1]], 0.025); cyl([a[0], PY + 1.1, a[1]], [b[0], PY + 1.1, b[1]], 0.03); };
for (let x = PX0 + 0.05; x <= PX1; x += 1.08) { cy(x, PY, PY + 1.1, PZ0 + 0.04, 0.028); cy(x, PY, PY + 1.1, PZ1 - 0.04, 0.028); }
cy(PX1 - 0.04, PY, PY + 1.1, PZ0 + 0.04, 0.028); cy(PX1 - 0.04, PY, PY + 1.1, PZ1 - 0.04, 0.028);
rail([PX0 + 0.05, PZ0 + 0.04], [PX1 - 0.04, PZ0 + 0.04]);
rail([PX0 + 0.85, PZ1 - 0.04], [PX1 - 0.04, PZ1 - 0.04]);
rail([PX1 - 0.04, PZ0 + 0.04], [PX1 - 0.04, PZ1 - 0.04]);
rail([PX0 + 0.05, PZ0 + 0.04], [PX0 + 0.05, PZ1 - 0.04]);
// escalier vers l'avant, au bout gauche
const SX0 = PX0, SX1 = PX0 + 0.8, steps = 11, run = 2.6;
shade(0.85);
for (const x of [SX0 + 0.03, SX1 - 0.03]) cyl([x, PY - 0.1, PZ1], [x, 0.05, PZ1 + run], 0.05);
shade(0.95);
for (let i = 1; i <= steps; i++) {
  const y = PY - (i * PY) / (steps + 1), z = PZ1 + (i * run) / (steps + 1);
  box(SX0 + 0.06, y - 0.03, z - 0.13, SX1 - 0.06, y + 0.01, z + 0.11);
}
shade(1);
for (const x of [SX0 + 0.03, SX1 - 0.03]) {
  cyl([x, PY + 1.05, PZ1], [x, 0.95, PZ1 + run], 0.028);
  cy(x, 0.05, 0.95, PZ1 + run, 0.028);
}
// monorail et palan au-dessus des cuves (dépose des agitateurs)
shade(0.88);
for (const x of [-5.4, -1.2]) {
  boxc(x, PY + 1.05, PZ1 + 0.05, 0.12, 2.1, 0.12);                     // poteau sur la plateforme
  box(x - 0.06, 4.45, PZ1 - 0.01, x + 0.06, 4.57, 0.05);               // console vers l'avant
}
box(-5.7, 4.57, -0.07, -0.9, 4.75, 0.07);                              // poutre du monorail
shade(1);
box(-3.32, 4.36, -0.16, -2.92, 4.57, 0.16);                            // chariot et palan
cy(-3.12, 3.75, 4.36, 0, 0.018);                                       // chaîne
boxc(-3.12, 3.7, 0, 0.12, 0.12, 0.12);                                 // moufle
anchors.maintenance = [-3.3, PY + 1.1, PZ1];

/* ---------- 4. Skid process ---------- */
use('skids', 0.86);
const KX0 = 0.4, KX1 = 5.0, KZ0 = -1.55, KZ1 = 2.4;
box(KX0, 0, KZ0, KX1, 0.16, KZ0 + 0.14); box(KX0, 0, KZ1 - 0.14, KX1, 0.16, KZ1);      // longerons
box(KX0, 0, KZ0, KX0 + 0.14, 0.16, KZ1); box(KX1 - 0.14, 0, KZ0, KX1, 0.16, KZ1);
for (const x of [1.9, 3.4]) box(x - 0.07, 0, KZ0, x + 0.07, 0.16, KZ1);                // traverses
box(KX0, 0.16, KZ0, KX1, 0.18, KZ1);                                                   // tôle de fond
// pompes centrifuges : moteur, protecteur d'accouplement, volute
for (const z of [1.9, 1.1]) {
  boxc(1.15, 0.22, z, 1.25, 0.08, 0.45);
  shade(0.7); cx(0.62, 1.22, 0.45, z, 0.16); shade(0.86);
  boxc(1.33, 0.45, z, 0.2, 0.2, 0.22);
  shade(1); cz(1.62, 0.46, z - 0.08, z + 0.08, 0.21); cy(1.62, 0.66, 0.82, z, 0.05); shade(0.86);
}
// échangeur à plaques : bâti, paquet de plaques, barre de guidage, tubulures
shade(0.85);
box(2.1, 0.18, 0.2, 2.18, 1.45, 0.9); box(2.92, 0.18, 0.2, 3.0, 1.45, 0.9);
box(2.1, 1.45, 0.52, 3.35, 1.52, 0.58); boxc(3.29, 0.82, 0.55, 0.08, 1.28, 0.08);
for (let i = 0; i < 12; i++) { shade(i % 2 ? 0.92 : 1); box(2.18 + i * 0.062, 0.24, 0.25, 2.24 + i * 0.062, 1.38, 0.85); }
shade(1);
for (const y of [0.45, 1.2]) for (const z of [0.36, 0.74]) cx(1.92, 2.1, y, z, 0.045);
// filtres à cartouches : corps, dôme, trépied, collecteur
for (const x of [3.7, 4.1, 4.5]) {
  cy(x, 0.5, 1.2, 1.85, 0.12); sphere([x, 1.2, 1.85], 0.12);
  shade(0.86); for (let k = 0; k < 3; k++) { const a = k * 2.1; cyl([x + Math.cos(a) * 0.1, 0.18, 1.85 + Math.sin(a) * 0.1], [x, 0.5, 1.85], 0.022); } shade(1);
  cz(x, 0.85, 1.62, 1.75, 0.035);
}
pipe([[3.55, 0.85, 1.62], [4.7, 0.85, 1.62]], 0.04);
// banc d'ultrafiltration : cadre, carters de membranes, collecteurs de perméat
shade(0.86);
for (const x of [1.6, 4.6]) for (const z of [-1.4, -0.6]) boxc(x, 0.96, z, 0.08, 1.56, 0.08);
for (const z of [-1.4, -0.6]) box(1.56, 1.7, z - 0.04, 4.64, 1.76, z + 0.04);
shade(1);
for (const y of [0.55, 0.85, 1.15, 1.45]) for (const z of [-1.2, -0.8]) {
  cx(1.75, 4.45, y, z, 0.085, { caps: false });
  shade(0.88); cx(1.68, 1.8, y, z, 0.1); cx(4.4, 4.52, y, z, 0.1); shade(1);
}
for (const z of [-1.2, -0.8]) cy(4.56, 0.45, 1.6, z, 0.04);
// cuve de mélange : virole, fond conique, mélangeur
cy(4.3, 0.55, 1.35, 0.4, 0.38, { caps: false });
cyl([4.3, 0.55, 0.4], [4.3, 0.25, 0.4], 0.38, { r1: 0.08 });
dish(4.3, 1.35, 0.4, 0.38, 0.12, 1);
shade(0.7); cy(4.3, 1.47, 1.78, 0.4, 0.09); shade(1);
for (let k = 0; k < 3; k++) { const a = 0.5 + k * 2.1; cy(4.3 + Math.cos(a) * 0.36, 0.18, 0.75, 0.4 + Math.sin(a) * 0.36, 0.03); }
// tuyauterie du skid : collecteur haut, refoulements des pompes, échangeur, filtres, banc UF, cuve
pipe([[1.62, 1.85, 1.4], [4.3, 1.85, 1.4], [4.3, 1.85, 0.4], [4.3, 1.78, 0.4]], 0.04, { welds: 0.8, weldTone: 0.7 });
pipe([[1.62, 0.82, 1.9], [1.62, 1.85, 1.9], [1.62, 1.85, 1.4]], 0.04);
pipe([[1.62, 0.82, 1.1], [1.62, 1.2, 1.1], [1.92, 1.2, 0.74]], 0.04);
pipe([[1.92, 0.45, 0.36], [1.7, 0.45, 0.36], [1.7, 0.45, -0.2], [1.75, 0.55, -0.8]], 0.04);
pipe([[4.7, 0.85, 1.62], [4.85, 0.85, 1.62], [4.85, 0.85, -0.4], [4.56, 1.0, -0.8]], 0.04);
pipe([[4.3, 0.25, 0.4], [4.3, 0.25, -0.15], [4.56, 0.45, -1.2]], 0.035);
anchors.skids = [2.55, 1.52, 0.55];

/* ---------- 5. HVAC & utilités ---------- */
use('hvac', 0.95);
// centrale de traitement d'air : caisson en 4 sections, portes d'accès, sortie de soufflage
box(4.2, 0, -4.0, 6.9, 0.12, -2.5);
box(4.25, 0.12, -3.95, 6.85, 2.3, -2.55);
shade(0.82); for (const x of [4.9, 5.55, 6.2]) box(x - 0.025, 0.1, -4.0, x + 0.025, 2.34, -2.5); shade(1);
for (const [x0, x1] of [[4.35, 4.8], [5.0, 5.45], [6.3, 6.75]]) {
  box(x0, 0.35, -2.55, x1, 2.0, -2.51);
  shade(0.75); boxc(x1 - 0.08, 1.2, -2.5, 0.03, 0.18, 0.04); shade(1);
}
// gaines : soufflage et reprise, montées puis posées au-dessus du rack sur suspentes
box(4.4, 2.3, -3.6, 5.2, 5.3, -3.1);
box(-6.2, 4.85, -3.6, 5.2, 5.3, -3.1);
shade(0.85); for (const x of [-6.2, -3.0, 0.4, 3.7]) box(x - 0.05, 4.8, -3.65, x + 0.05, 5.35, -3.05); shade(0.95);
box(5.65, 2.3, -3.05, 6.2, 5.2, -2.7);
box(-6.2, 4.9, -3.05, 6.2, 5.2, -2.75);
shade(0.85); for (const x of RACK) for (const z of [-3.35, -2.9]) cy(x, TOP, 4.87, z, 0.02); shade(1);
// bouches en bout de gaines
shade(0.8); box(-6.3, 4.8, -3.65, -6.2, 5.35, -3.05); box(-6.3, 4.85, -3.1, -6.2, 5.25, -2.7); shade(1);
// groupe froid : caisson, ventilateurs (disques, grilles), persiennes
box(5.6, 0, -1.9, 6.9, 1.5, -0.5);
shade(0.6); for (const x of [5.95, 6.55]) cy(x, 1.5, 1.56, -1.2, 0.28);
shade(1); for (const x of [5.95, 6.55]) { cy(x, 1.56, 1.6, -1.2, 0.3, { caps: false }); cy(x, 1.5, 1.62, -1.2, 0.05); }
shade(0.82); for (let y = 0.25; y < 1.35; y += 0.18) box(5.65, y, -0.5, 6.85, y + 0.05, -0.47); shade(1);
// boucle de refroidissement du lyophilisateur : aller et retour, vannes
for (const [x, t] of [[5.9, 1], [6.3, 0.9]]) {
  shade(t);
  pipe([[x, 1.5, -0.75], [x, 2.75, -0.75], [x, 2.75, 1.7], [x, 2.3, 1.7]], 0.07, { welds: 0.9, weldTone: 0.75 });
  shade(0.8); boxc(x, 2.75, 0.45, 0.2, 0.2, 0.22); cy(x, 2.85, 3.0, 0.45, 0.025); cy(x, 3.0, 3.03, 0.45, 0.1);
}
anchors.hvac = [5.5, 2.3, -2.55];

/* ---------- 6. Électricité & instrumentation ---------- */
use('electrical', 0.9);
// armoires (TGBT / MCC) sous le rack : socle, 4 colonnes, poignées, écran de l'automate
box(0.95, 0, -2.85, 3.65, 0.1, -2.25);
for (let i = 0; i < 4; i++) {
  const x = 1.0 + i * 0.66;
  box(x, 0.1, -2.8, x + 0.62, 2.15, -2.3);
  shade(0.7); boxc(x + 0.52, 1.1, -2.28, 0.04, 0.22, 0.04); shade(0.9);
}
shade(1); box(1.2, 1.35, -2.3, 1.48, 1.6, -2.27); shade(0.9);
// chemin de câbles en échelle sur le rack, montée vers les armoires
box(-6.5, TOP, -3.12, 3.8, TOP + 0.03, -2.86);
for (const z of [-3.12, -2.89]) box(-6.5, TOP, z, 3.8, TOP + 0.1, z + 0.03);
box(2.1, 2.15, -2.75, 2.45, TOP, -2.68);
// câbles vers les moteurs d'agitateurs
pipe([[-4.0, TOP + 0.05, -2.95], [-4.0, 4.1, -2.95], [-4.0, 4.1, -0.45], [-4.0, 3.9, -0.45]], 0.03);
pipe([[-1.75, TOP + 0.05, -2.95], [-1.75, 3.6, -2.95], [-1.75, 3.6, 0.4], [-1.75, 3.05, 0.4]], 0.03);
shade(0.75); boxc(-4.0, 3.85, -0.45, 0.14, 0.12, 0.1); boxc(-1.75, 3.0, 0.4, 0.12, 0.1, 0.1); shade(0.9);
// transmetteurs : niveau radar (fond supérieur), température et pression (viroles), débit et pression (skid)
const transmitter = (p, dir) => {
  cyl(p, add(p, mul(dir, 0.2)), 0.035);
  const h = add(p, mul(dir, 0.26));
  shade(1); boxc(h[0], h[1], h[2], 0.13, 0.13, 0.13); shade(0.9);
};
cy(-3.95, 3.12, 3.35, 0.15, 0.06); shade(1); cyl([-3.95, 3.35, 0.15], [-3.95, 3.5, 0.15], 0.1, { r1: 0.04 }); shade(0.9);
transmitter([-4.3, 1.9, 0.62], [0, 0, 1]);
transmitter([-4.95, 2.3, 0.35], [-0.7, 0, 0.7]);
transmitter([-1.95, 1.6, 1.12], [0, 0, 1]);
transmitter([1.62, 1.89, 1.6], [0, 1, 0]);
transmitter([3.0, 1.89, 1.4], [0, 1, 0]);
transmitter([2.95, 0.45, 0.36], [0, 0, 1]);
// pupitre opérateur sur colonne, devant le skid
cy(0.35, 0, 1.05, 2.75, 0.05);
box(0.12, 1.05, 2.62, 0.58, 1.42, 2.78);
shade(1); box(0.17, 1.1, 2.78, 0.53, 1.37, 2.8); shade(0.9);
anchors.electrical = [2.3, 1.75, -2.3];

/* ---------- Décor : lyophilisateur du client (relié à la boucle de refroidissement) ---------- */
use('site', 1);
box(5.35, 0, 0.95, 7.05, 0.08, 3.05);
box(5.4, 0.08, 1.0, 7.0, 2.3, 3.0);
shade(0.85); cz(6.05, 1.2, 3.0, 3.06, 0.62); shade(1); cz(6.05, 1.2, 3.06, 3.1, 0.5);
shade(0.7); boxc(6.75, 1.2, 3.09, 0.06, 0.4, 0.06); shade(1);
box(6.45, 1.55, 3.0, 6.95, 2.15, 3.04);
anchors.site = [6.2, 2.3, 2.0];

/* ---------- Export ---------- */
// recentrage : boîte englobante centrée sur l'origine en x et z, posée sur y = 0
let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
for (const id of ORDER) for (const t of parts[id]) for (let k = 0; k < 3; k++) for (let a = 0; a < 3; a++) {
  lo[a] = Math.min(lo[a], t[k][a]); hi[a] = Math.max(hi[a], t[k][a]);
}
const shift = [-(lo[0] + hi[0]) / 2, -lo[1], -(lo[2] + hi[2]) / 2];
lo = lo.map((v, a) => v + shift[a]); hi = hi.map((v, a) => v + shift[a]);
const span = hi.map((v, a) => v - lo[a]);
const q = (v, a) => Math.max(0, Math.min(65535, Math.round(((v + shift[a] - lo[a]) / span[a]) * 65535)));

let buf = Buffer.alloc(0);
const chunks = [];
let size = 0;
const push = (b) => { chunks.push(b); size += b.length; };
const cats = {};
let tris = 0;
for (const id of ORDER) {
  const verts = [], keys = new Map(), idx = [];
  for (const [a, b, c, t] of parts[id]) {
    const tn = Math.max(0, Math.min(255, Math.round(t * 255)));
    const ids = [a, b, c].map((p) => {
      const key = `${q(p[0], 0)},${q(p[1], 1)},${q(p[2], 2)},${tn}`;
      if (!keys.has(key)) { keys.set(key, verts.length); verts.push([q(p[0], 0), q(p[1], 1), q(p[2], 2), tn]); }
      return keys.get(key);
    });
    if (ids[0] === ids[1] || ids[1] === ids[2] || ids[0] === ids[2]) continue;   // triangle dégénéré
    idx.push(...ids);
  }
  if (verts.length >= 65536) throw new Error(`${id} : ${verts.length} sommets (max 65535)`);
  const pos = Buffer.alloc(verts.length * 6), ind = Buffer.alloc(idx.length * 2), col = Buffer.alloc(verts.length);
  verts.forEach(([x, y, z, t], i) => { pos.writeUInt16LE(x, i * 6); pos.writeUInt16LE(y, i * 6 + 2); pos.writeUInt16LE(z, i * 6 + 4); col[i] = t; });
  idx.forEach((v, i) => ind.writeUInt16LE(v, i * 2));
  const posOff = size; push(pos);
  const idxOff = size; push(ind);
  const colOff = size; push(col);
  if (size % 2) push(Buffer.alloc(1));   // les tableaux uint16 suivants doivent rester alignés
  const a = anchors[id].map((v, k) => +(v + shift[k]).toFixed(3));
  cats[id] = { nv: verts.length, nf: idx.length / 3, pos: posOff, idx: idxOff, col: colOff, a };
  tris += idx.length / 3;
}
buf = Buffer.concat(chunks);
const meta = { lo: lo.map((v) => +v.toFixed(4)), span: span.map((v) => +v.toFixed(4)), cats };
writeFileSync(OUT_JSON, JSON.stringify(meta));
writeFileSync(OUT_BIN, gzipSync(buf, { level: 9 }));
console.log(OUT_JSON, OUT_BIN, `${tris} triangles,`, buf.length, 'octets avant gzip');
for (const id of ORDER) console.log(' ', id.padEnd(12), cats[id].nv, 'sommets', cats[id].nf, 'triangles');
