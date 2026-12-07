/* Maquette 3D « unité chimique / pétrochimique » (page Chemical & Petrochemical, section Our scope)
   Unité de procédé générique en cours de revamping : le périmètre préfabriqué VERDON raccordé à une unité existante,
   construit en primitives (_ref/model-3d.mjs), en mètres, puis écrit au format de js/components/package-3d.js :
   assets/chemical-3d.json (index des systèmes) + assets/chemical-3d.bin
   (gzip : positions uint16, triangles uint16, teinte par sommet uint8).

   Usage, depuis la racine du projet : node _ref/chemical-3d-build.mjs
   Après une modification, refaire l'image fixe assets/chemical-3d-poster.webp (README, « Page Chemical & Petrochemical »).

   Repère : x vers la droite, y vers le haut, z vers l'avant (la caméra de départ regarde depuis l'avant gauche).
   Un système par entrée de la liste « Our scope » (même ordre que MODELS.chemical.systems dans package-3d.js) :
     piping   tuyauterie de procédé : lignes acier carbone forte épaisseur (plus sombres, à brides) sur le niveau bas
              du rack, lignes inox (plus claires, bagues de soudure orbitale) sur le niveau haut ; alimentation et
              vidange du réacteur, refoulement des pompes, boucle de la double enveloppe, remplissage du bac,
              vannes à volant ; piquages sur l'unité existante (manchettes à brides : tie-ins)
     skids    skids & modules : skid de pompage (deux pompes et leurs moteurs sur un châssis, collecteurs d'aspiration
              et de refoulement, clapets et vannes), module préassemblé de régulation thermique (cadre en acier,
              échangeur horizontal, filtre, pompe de circulation, tuyauterie interne, brides prêtes au raccordement)
     vessels  cuves & réservoirs : réacteur de polymérisation (double enveloppe et ses cerclages, oreilles de
              supportage, piquages, trou d'homme, motoréducteur de l'agitateur), ballon horizontal sur berceaux,
              bac de stockage vertical à toit conique
     racks    racks & charpentes : rack à deux niveaux (portiques, lisses, goussets, contreventements), structure
              du réacteur (poteaux, poutres, caillebotis, garde-corps, escalier, poutre de levage au-dessus
              de l'agitateur), échelle du bac
     site     décor non survolable : unité existante du client (colonne de distillation et ses plateformes,
              échelle, ligne de tête, rebouilleur) */
import { createModel } from './model-3d.mjs';

const OUT_JSON = 'assets/chemical-3d.json', OUT_BIN = 'assets/chemical-3d.bin';
const ORDER = ['piping', 'skids', 'vessels', 'racks', 'site'];

const { anchors, use, shade, box, boxc, cyl, cx, cy, cz, sphere, head, annulus, pipe, write } = createModel(ORDER);

// bride (deux disques) sur une conduite, centrée en p, d'axe a ('x', 'y' ou 'z')
function flange([x, y, z], a, r) {
  const d = 0.035, R = r * 1.6;
  if (a === 'x') { cx(x - d, x + d, y, z, R); }
  else if (a === 'y') { cy(x, y - d, y + d, z, R); }
  else { cz(x, y, z - d, z + d, R); }
}
// volant de manœuvre (disque fin) au bout d'une tige verticale
function handwheel(x, y, z, r, h = 0.18) {
  cy(x, y, y + h, z, 0.018);
  cy(x, y + h, y + h + 0.03, z, r);
}
// vanne à opercule sur une conduite d'axe a : deux brides, corps, chapeau et volant
// (tige verticale ; sur une conduite verticale, tige vers l'avant)
function valve([x, y, z], a, r) {
  const L = r * 1.7, t = tone();
  if (a === 'x') { flange([x - L, y, z], 'x', r); flange([x + L, y, z], 'x', r); }
  else if (a === 'z') { flange([x, y, z - L], 'z', r); flange([x, y, z + L], 'z', r); }
  else { flange([x, y - L, z], 'y', r); flange([x, y + L, z], 'y', r); }
  shade(t * 0.92); boxc(x, y, z, r * 2.3, r * 2.3, r * 2.3);
  if (a === 'y') {
    cz(x, y, z + r, z + r * 2.6, r * 0.55);
    cz(x, y, z + r * 2.6, z + r * 2.6 + 0.18, 0.018); cz(x, y, z + r * 2.6 + 0.18, z + r * 2.6 + 0.21, r * 1.9);
  } else {
    cy(x, y + r, y + r * 2.6, z, r * 0.55);
    handwheel(x, y + r * 2.6, z, r * 1.9);
  }
  shade(t);
}
let curTone = 1;   // teinte courante (shade ne la rend pas : suivie ici pour les vannes)
const tone = () => curTone;
const tint = (t) => { curTone = t; shade(t); };
const system = (id, t) => { curTone = t; use(id, t); };
// cuve verticale : virole, fonds bombés
function vvessel(x, z, r, y0, y1, h) {
  head([x, y0, z], [0, -1, 0], r, h);
  cy(x, y0, y1, z, r, { caps: false });
  head([x, y1, z], [0, 1, 0], r, h);
}
// cuve horizontale d'axe x (ou z) : virole, fonds bombés
function hvessel(x0, x1, y, z, r, h) {
  head([x0, y, z], [-1, 0, 0], r, h);
  cx(x0, x1, y, z, r, { caps: false });
  head([x1, y, z], [1, 0, 0], r, h);
}
function hvesselZ(x, y, z0, z1, r, h) {
  head([x, y, z0], [0, 0, -1], r, h);
  cz(x, y, z0, z1, r, { caps: false });
  head([x, y, z1], [0, 0, 1], r, h);
}
// garde-corps le long d'une ligne brisée [[x, z], …] posée au niveau y : potelets, lisse haute, sous-lisse
function rail(pts, y, h = 1.0) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.1));
    for (let k = i ? 1 : 0; k <= n; k++) { const u = k / n; cy(x0 + (x1 - x0) * u, y, y + h, z0 + (z1 - z0) * u, 0.022); }
    cyl([x0, y + h, z0], [x1, y + h, z1], 0.024);
    cyl([x0, y + h / 2, z0], [x1, y + h / 2, z1], 0.016);
  }
}
// échelle verticale (montants, barreaux) dans le plan perpendiculaire à x ou à z
function ladder(x, z, y0, y1, along = 'z', w = 0.4) {
  const [a0, a1] = along === 'z' ? [[x, z - w / 2], [x, z + w / 2]] : [[x - w / 2, z], [x + w / 2, z]];
  for (const [px, pz] of [a0, a1]) cy(px, y0, y1, pz, 0.022);
  for (let y = y0 + 0.3; y < y1 - 0.05; y += 0.3) cyl([a0[0], y, a0[1]], [a1[0], y, a1[1]], 0.014, { caps: false, seg: 6 });
}

/* ---------- Implantation ---------- */
// rack (fond de la scène)
const PORTALS = [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5];   // portiques (x)
const ZB = -4.0, ZF = -2.8;                          // files de poteaux, arrière et avant (z)
const LOW = 3.2, TOP = 4.6;                          // dessus des traverses basses et hautes
const XL = -7.9, XR = 7.9;                           // extrémités des lignes du rack
// réacteur et sa structure
const RX = -2.2, RZ = -0.3, RR = 1.0;                // axe et rayon du réacteur
const RY0 = 1.7, RY1 = 4.4, RH = 0.5;                // virole (bas, haut), hauteur des fonds
const PL = 3.2;                                      // niveau du caillebotis (oreilles du réacteur)
const SX0 = RX - 1.6, SX1 = RX + 1.6, SZ0 = RZ - 1.5, SZ1 = RZ + 1.5;   // poteaux de la structure
const PX0 = RX - 1.75, PX1 = RX + 1.75, PZ0 = RZ - 1.65, PZ1 = RZ + 1.65; // emprise du caillebotis
const HB = 6.55;                                     // poutre de levage
// escalier : du sol (x = STX0) au caillebotis (x = PX1), le long de son bord avant droit
const STX0 = PX1 + 3.0, STZ0 = RZ + 0.75, STZ1 = RZ + 1.55;
// skid de pompage (avant gauche), module de régulation thermique (milieu gauche)
const KX0 = -8.0, KX1 = -5.35, KZ0 = 0.75, KZ1 = 2.65, SHAFT = 0.62;
const MX0 = -8.2, MX1 = -5.4, MZ0 = -2.45, MZ1 = -0.55, MH = 2.8;
// ballon horizontal, bac de stockage
const DX0 = 1.2, DX1 = 4.4, DY = 1.3, DZ = -1.5, DR = 0.6;
const TX = 3.6, TZ = 2.2, TR = 0.9, TY0 = 0.15, TY1 = 3.3;
// unité existante : colonne de distillation
const CX = 6.6, CZ = -0.5, CR = 0.6, CY0 = 1.0, CY1 = 5.9;

/* ---------- 1. Racks & charpentes ---------- */
system('racks', 0.84);
// rack : poteaux, platines, traverses, goussets
for (const x of PORTALS) {
  for (const z of [ZB, ZF]) {
    boxc(x, TOP / 2, z, 0.22, TOP, 0.22);
    box(x - 0.2, 0, z - 0.2, x + 0.2, 0.06, z + 0.2);
  }
  box(x - 0.1, LOW - 0.18, ZB - 0.1, x + 0.1, LOW, ZF + 0.1);
  box(x - 0.1, TOP - 0.18, ZB - 0.1, x + 0.1, TOP, ZF + 0.1);
  tint(0.78);
  for (const [z, s] of [[ZB, 1], [ZF, -1]]) for (const y of [LOW, TOP]) cyl([x, y - 0.6, z], [x, y - 0.18, z + s * 0.42], 0.03);
  tint(0.84);
}
// lisses longitudinales, aux deux niveaux, sur les deux files
for (const z of [ZB, ZF]) for (const y of [LOW, TOP]) box(XL + 0.3, y - 0.16, z - 0.07, XR - 0.3, y, z + 0.07);
// contreventements en croix, file arrière, dans deux travées
tint(0.76);
for (const [x0, x1] of [[-4.5, -1.5], [1.5, 4.5]]) {
  cyl([x0 + 0.1, 0.2, ZB], [x1 - 0.1, LOW - 0.2, ZB], 0.035);
  cyl([x0 + 0.1, LOW - 0.2, ZB], [x1 - 0.1, 0.2, ZB], 0.035);
}

// structure du réacteur : poteaux, poutres sous le caillebotis, contreventements
tint(0.86);
for (const x of [SX0, SX1]) for (const z of [SZ0, SZ1]) {
  boxc(x, PL / 2, z, 0.2, PL, 0.2);
  box(x - 0.2, 0, z - 0.2, x + 0.2, 0.06, z + 0.2);
}
for (const z of [SZ0, SZ1]) box(SX0 - 0.1, PL - 0.3, z - 0.09, SX1 + 0.1, PL - 0.06, z + 0.09);
for (const x of [SX0, SX1]) box(x - 0.09, PL - 0.3, SZ0 - 0.1, x + 0.09, PL - 0.06, SZ1 + 0.1);
// poutres d'appui des oreilles du réacteur
for (const x of [RX - RR - 0.12, RX + RR + 0.12]) box(x - 0.08, PL - 0.28, SZ0, x + 0.08, PL - 0.06, SZ1);
tint(0.76);
cyl([SX0, 0.2, SZ0], [SX1, PL - 0.35, SZ0], 0.035); cyl([SX0, PL - 0.35, SZ0], [SX1, 0.2, SZ0], 0.035);   // croix, face arrière
cyl([SX0, 0.2, SZ0], [SX0, PL - 0.35, SZ1], 0.035); cyl([SX0, PL - 0.35, SZ0], [SX0, 0.2, SZ1], 0.035);   // croix, face gauche
// caillebotis autour du réacteur (trémie carrée), garde-corps
tint(0.8);
const HOLE = RR + 0.15;
box(PX0, PL - 0.06, PZ0, RX - HOLE, PL, PZ1);
box(RX + HOLE, PL - 0.06, PZ0, PX1, PL, PZ1);
box(RX - HOLE, PL - 0.06, PZ0, RX + HOLE, PL, RZ - HOLE);
box(RX - HOLE, PL - 0.06, RZ + HOLE, RX + HOLE, PL, PZ1);
tint(0.86);
rail([[PX1, STZ0], [PX1, PZ0], [PX0, PZ0], [PX0, PZ1], [PX1, PZ1]], PL);
// poutre de levage au-dessus de l'agitateur : deux potelets depuis le caillebotis
for (const x of [SX0, SX1]) boxc(x, (PL + HB) / 2, RZ, 0.16, HB - PL, 0.16);
box(SX0 - 0.1, HB, RZ - 0.1, SX1 + 0.1, HB + 0.22, RZ + 0.1);
tint(0.76);
for (const [x, s] of [[SX0, 1], [SX1, -1]]) cyl([x, HB - 0.7, RZ], [x + s * 0.55, HB, RZ], 0.03);
// escalier droit : limons, marches, main courante
tint(0.86);
{
  const n = Math.round(PL / 0.21), dx = (PX1 - STX0) / n, dy = PL / n;
  for (const z of [STZ0, STZ1]) {
    cyl([STX0, 0, z], [PX1, PL - 0.05, z], 0.06);
    cyl([STX0, 1.0, z], [PX1, PL + 1.0, z], 0.024);
    for (let k = 0; k <= 3; k++) { const u = k / 3; cy(STX0 + (PX1 - STX0) * u, PL * u, PL * u + 1.0, z, 0.022); }
  }
  tint(0.8);
  for (let k = 1; k < n; k++) {
    const x0 = STX0 + dx * (k - 1), x1 = STX0 + dx * k;
    box(Math.min(x0, x1), dy * k - 0.04, STZ0 + 0.05, Math.max(x0, x1), dy * k, STZ1 - 0.05);
  }
}
// échelle du bac, du sol au toit (côté arrière gauche)
tint(0.84);
{
  const a = Math.PI * 1.25, lx = TX + Math.cos(a) * (TR + 0.18), lz = TZ + Math.sin(a) * (TR + 0.18);
  ladder(lx, lz, 0, TY1 + 0.9, 'x', 0.4);
  for (const y of [0.8, 2.2]) for (const d of [-0.15, 0.15]) cyl([lx + d, y, lz], [lx + d * 0.6, y, lz + 0.16], 0.02);
}
anchors.racks = [1.5, TOP + 0.05, ZF];

/* ---------- 2. Cuves & réservoirs ---------- */
system('vessels', 1);
// réacteur de polymérisation : virole, fonds, double enveloppe et cerclages, soudures circulaires
vvessel(RX, RZ, RR, RY0, RY1, RH);
tint(0.92);
cy(RX, RY0 + 0.15, PL - 0.2, RZ, RR * 1.05, { caps: false });
head([RX, RY0 + 0.15, RZ], [0, -1, 0], RR * 1.05, RH * 0.9);
tint(0.8);
for (const y of [RY0 + 0.45, RY0 + 0.85, RY0 + 1.25]) cy(RX, y - 0.035, y + 0.035, RZ, RR * 1.09);
for (const y of [PL + 0.65, RY1 - 0.15]) cy(RX, y - 0.02, y + 0.02, RZ, RR * 1.02);
// oreilles de supportage, posées sur les poutres d'appui
tint(0.86);
for (const s of [-1, 1]) for (const dz of [-0.45, 0.45]) box(RX + s * RR - 0.12, PL, RZ + dz - 0.08, RX + s * (RR + 0.24), PL + 0.38, RZ + dz + 0.08);
// piquages du fond supérieur : alimentation, évent, trou d'homme (couvercle), motoréducteur au centre
tint(1);
const TOPY = RY1 + RH;
cy(RX + 0.5, RY1 + 0.3, RY1 + 0.62, RZ - 0.35, 0.09); flange([RX + 0.5, RY1 + 0.62, RZ - 0.35], 'y', 0.09);
cy(RX - 0.55, RY1 + 0.25, RY1 + 0.6, RZ + 0.2, 0.07); flange([RX - 0.55, RY1 + 0.6, RZ + 0.2], 'y', 0.07);
cy(RX - 0.05, RY1 + 0.3, RY1 + 0.6, RZ + 0.58, 0.24); tint(0.86); cy(RX - 0.05, RY1 + 0.6, RY1 + 0.67, RZ + 0.58, 0.3); tint(1);
cy(RX, TOPY - 0.05, TOPY + 0.15, RZ, 0.32);
tint(0.9); boxc(RX, TOPY + 0.42, RZ, 0.66, 0.5, 0.62);                // réducteur
tint(0.72); cy(RX, TOPY + 0.67, TOPY + 1.3, RZ, 0.25);                // moteur
for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; cy(RX + Math.cos(a) * 0.26, TOPY + 0.72, TOPY + 1.25, RZ + Math.sin(a) * 0.26, 0.022); }   // ailettes
tint(0.86); cy(RX, TOPY + 1.3, TOPY + 1.42, RZ, 0.21);
boxc(RX + 0.3, TOPY + 0.95, RZ, 0.14, 0.2, 0.18);                    // boîte à bornes
// piquages de la double enveloppe (entrée basse, sortie haute) et vidange
tint(1);
cx(RX - RR * 1.05 - 0.22, RX - RR * 0.9, 2.0, RZ + 0.1, 0.075); flange([RX - RR * 1.05 - 0.22, 2.0, RZ + 0.1], 'x', 0.075);
cyl([RX - RR * 0.9 * 0.86, 2.75, RZ - RR * 0.9 * 0.5], [RX - 0.86 * (RR + 0.3), 2.75, RZ - 0.5 * (RR + 0.3)], 0.075);
cy(RX, 1.0, RY0 - RH + 0.05, RZ, 0.1); flange([RX, 1.0, RZ], 'y', 0.1);

// ballon horizontal sur berceaux : virole, fonds, soudures, piquages
hvessel(DX0, DX1, DY, DZ, DR, 0.3);
tint(0.82); for (const x of [DX0 + 0.2, DX1 - 0.2]) cx(x - 0.03, x + 0.03, DY, DZ, DR * 1.03);
tint(0.84);
for (const x of [DX0 + 0.5, DX1 - 0.5]) {
  box(x - 0.13, 0, DZ - 0.55, x + 0.13, DY - 0.35, DZ + 0.55);
  box(x - 0.22, 0, DZ - 0.65, x + 0.22, 0.07, DZ + 0.65);
}
tint(1);
cy(4.0, DY + DR - 0.05, DY + DR + 0.25, DZ, 0.1); flange([4.0, DY + DR + 0.25, DZ], 'y', 0.1);     // entrée (depuis la colonne)
cy(2.2, DY + DR - 0.05, DY + DR + 0.2, DZ, 0.06); tint(0.8); boxc(2.2, DY + DR + 0.32, DZ, 0.15, 0.22, 0.15); tint(1);   // soupape
cy(1.7, 0.42, DY - DR + 0.05, DZ, 0.08); flange([1.7, 0.42 + 0.06, DZ], 'y', 0.08);               // sortie basse
cx(DX0 - 0.55, DX0 - 0.3, DY, DZ, 0.24); tint(0.82); cx(DX0 - 0.6, DX0 - 0.55, DY, DZ, 0.28); tint(1);   // trou d'homme

// bac de stockage vertical : massif annulaire, robe, cerclages, toit conique, piquages
tint(0.7); cy(TX, 0, TY0, TZ, TR + 0.15); tint(1);
cy(TX, TY0, TY1, TZ, TR, { caps: false });
cy(TX, TY0, TY0 + 0.02, TZ, TR);
tint(0.84); for (const y of [1.2, 2.25]) cy(TX, y - 0.02, y + 0.02, TZ, TR * 1.015); tint(1);
cyl([TX, TY1, TZ], [TX, TY1 + 0.4, TZ], TR * 1.02, { r1: 0.14 });
cy(TX, TY1 + 0.4, TY1 + 0.5, TZ, 0.14);
cy(TX + 0.45, TY1 + 0.1, TY1 + 0.4, TZ, 0.07); flange([TX + 0.45, TY1 + 0.4, TZ], 'y', 0.07);      // remplissage
tint(0.8); cy(TX - 0.3, TY1 + 0.15, TY1 + 0.45, TZ + 0.35, 0.05); boxc(TX - 0.3, TY1 + 0.52, TZ + 0.35, 0.16, 0.14, 0.16); tint(1);   // évent
cx(TX - TR - 0.25, TX - TR + 0.05, 0.55, TZ, 0.08); flange([TX - TR - 0.25, 0.55, TZ], 'x', 0.08);   // entrée basse
anchors.vessels = [RX + 0.55, TOPY + 0.2, RZ + 0.5];

/* ---------- 3. Skids & modules ---------- */
system('skids', 0.95);
// skid de pompage : châssis, deux groupes motopompes (moteur, accouplement, volute)
tint(0.86);
box(KX0, 0, KZ0, KX1, 0.16, KZ0 + 0.14); box(KX0, 0, KZ1 - 0.14, KX1, 0.16, KZ1);
for (const x of [KX0, -6.7, KX1 - 0.14]) box(x, 0, KZ0, x + 0.14, 0.16, KZ1);
box(KX0, 0.16, KZ0, KX1, 0.18, KZ1);
const PUMPS = [1.25, 2.15];
for (const z of PUMPS) {
  tint(0.88); box(-7.85, 0.18, z - 0.28, -6.4, 0.32, z + 0.28);                               // semelle
  tint(0.7); cx(-7.8, -7.05, SHAFT, z, 0.25);                                                   // moteur
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; cx(-7.7, -7.12, SHAFT + Math.cos(a) * 0.26, z + Math.sin(a) * 0.26, 0.02); }
  tint(0.86); box(-7.75, 0.32, z - 0.2, -7.1, 0.4, z + 0.2); cx(-7.85, -7.8, SHAFT, z, 0.2);
  tint(0.9); boxc(-6.9, SHAFT, z, 0.3, 0.3, 0.28);                                              // protecteur d'accouplement
  tint(1); cx(-6.75, -6.42, SHAFT, z, 0.3); cx(-6.42, -6.32, SHAFT, z, 0.18);                    // volute
  box(-6.7, 0.32, z - 0.12, -6.48, SHAFT - 0.25, z + 0.12);
  cx(-6.32, -5.9, SHAFT, z, 0.09); flange([-6.15, SHAFT, z], 'x', 0.09);                         // aspiration
  cy(-6.58, SHAFT + 0.28, 1.4, z, 0.07); flange([-6.58, 1.0, z], 'y', 0.07);                     // refoulement
}
// collecteur d'aspiration (z) et son entrée à brides, collecteur de refoulement ; clapets
tint(1);
cz(-5.9, SHAFT, PUMPS[0] - 0.12, PUMPS[1] + 0.12, 0.1); sphere([-5.9, SHAFT, PUMPS[0] - 0.12], 0.1); sphere([-5.9, SHAFT, PUMPS[1] + 0.12], 0.1);
pipe([[-5.9, SHAFT, 1.7], [-5.4, SHAFT, 1.7]], 0.1); flange([-5.42, SHAFT, 1.7], 'x', 0.1);
for (const z of PUMPS) { tint(0.85); boxc(-6.58, 1.15, z, 0.18, 0.16, 0.18); tint(1); }
pipe([[-6.58, 1.4, PUMPS[1]], [-6.58, 1.4, PUMPS[0]], [-6.58, 1.4, KZ0 - 0.05]], 0.08);
sphere([-6.58, 1.4, PUMPS[1]], 0.08);
flange([-6.58, 1.4, KZ0 - 0.03], 'z', 0.08);

// module préassemblé : cadre en acier, plancher, échangeur, filtre, pompe de circulation, tuyauterie interne
tint(0.88);
for (const x of [MX0, MX1]) for (const z of [MZ0, MZ1]) boxc(x, MH / 2, z, 0.16, MH, 0.16);
for (const y of [0.08, MH - 0.08]) {
  for (const z of [MZ0, MZ1]) box(MX0, y - 0.08, z - 0.08, MX1, y + 0.08, z + 0.08);
  for (const x of [MX0, MX1]) box(x - 0.08, y - 0.08, MZ0, x + 0.08, y + 0.08, MZ1);
}
box(MX0 + (MX1 - MX0) / 2 - 0.06, MH - 0.14, MZ0, MX0 + (MX1 - MX0) / 2 + 0.06, MH - 0.02, MZ1);
tint(0.76);
cyl([MX0, 0.16, MZ0], [MX1, MH - 0.16, MZ0], 0.03);   // contreventement, face arrière
tint(0.8); box(MX0, 0.16, MZ0, MX1, 0.2, MZ1); tint(1);
// échangeur à faisceau tubulaire sur berceaux, boîte de distribution à brides
hvessel(-7.75, -6.55, 0.95, -1.85, 0.34, 0.16);
tint(0.85); cx(-7.92, -7.85, 0.95, -1.85, 0.4); cx(-6.55, -6.5, 0.95, -1.85, 0.4);
for (const x of [-7.5, -6.85]) box(x - 0.08, 0.2, -2.1, x + 0.08, 0.68, -1.6);
tint(1);
// filtre vertical à couvercle
vvessel(-6.05, -1.85, 0.22, 0.55, 1.7, 0.1);
tint(0.85); cy(-6.05, 1.8, 1.86, -1.85, 0.27); for (let k = 0; k < 3; k++) { const a = k * 2.1; cy(-6.05 + Math.cos(a) * 0.18, 0.2, 0.5, -1.85 + Math.sin(a) * 0.18, 0.025); } tint(1);
// pompe de circulation
tint(0.7); cx(-7.75, -7.25, 0.5, -0.95, 0.18); tint(1); cx(-7.25, -7.0, 0.5, -0.95, 0.2); box(-7.8, 0.2, -1.15, -6.95, 0.3, -0.75);
// tuyauterie interne : pompe → échangeur → filtre → sorties à brides vers la double enveloppe
pipe([[-7.0, 0.5, -0.95], [-6.7, 0.5, -0.95], [-6.7, 1.75, -0.95], [-6.9, 1.75, -0.95], [-6.9, 1.75, -1.85], [-6.9, 1.32, -1.85]], 0.065);
pipe([[-7.4, 1.32, -1.85], [-7.4, 2.25, -1.85], [-6.05, 2.25, -1.85], [-6.05, 1.92, -1.85]], 0.065);
pipe([[-6.05, 0.75, -1.65], [-5.75, 0.75, -1.65], [-5.75, 1.9, -1.65], [-5.2, 1.9, -1.65]], 0.065);
pipe([[-7.55, 0.5, -0.95], [-7.55, 0.5, -0.75], [-7.55, 2.55, -0.75], [-5.2, 2.55, -0.75]], 0.065);
for (const [y, z] of [[1.9, -1.65], [2.55, -0.75]]) flange([-5.22, y, z], 'x', 0.065);
tint(0.85); boxc(-6.7, 1.2, -0.95, 0.15, 0.15, 0.15); boxc(-6.5, 2.25, -1.85, 0.15, 0.15, 0.15); tint(1);
anchors.skids = [-6.8, MH + 0.05, (MZ0 + MZ1) / 2];

/* ---------- 4. Tuyauterie de procédé ---------- */
// lignes acier carbone forte épaisseur (P355GH / P460GH) : plus sombres, brides à chaque manchette
system('piping', 0.82);
const CS = [[-3.78, 0.16], [-3.43, 0.14], [-3.1, 0.12]];
for (const [z, r] of CS) {
  pipe([[XL, LOW + r, z], [XR, LOW + r, z]], r);
  for (const x of [-6.0, -3.0, 0.0, 3.0, 6.0]) flange([x, LOW + r, z], 'x', r);
}
// lignes inox, niveau haut : bagues de soudure orbitale
tint(1);
const SS = [[-3.8, 0.07], [-3.6, 0.06], [-3.4, 0.08], [-3.15, 0.05]];
for (const [z, r] of SS) pipe([[XL, TOP + r, z], [XR, TOP + r, z]], r, { welds: 1.1, weldTone: 0.8 });

// alimentation du réacteur (inox) : du rack au piquage du fond supérieur
pipe([[RX + 0.5, TOP + 0.08, -3.4], [RX + 0.5, 5.45, -3.4], [RX + 0.5, 5.45, RZ - 0.35], [RX + 0.5, RY1 + 0.66, RZ - 0.35]], 0.08, { welds: 0.9, weldTone: 0.8 });
valve([RX + 0.5, 5.45, -2.45], 'z', 0.08);
// évent du réacteur vers le rack
pipe([[RX - 0.55, RY1 + 0.64, RZ + 0.2], [RX - 0.55, 5.85, RZ + 0.2], [RX - 0.55, 5.85, -3.8], [RX - 0.55, TOP + 0.07, -3.8]], 0.07, { welds: 0.9, weldTone: 0.8 });

// vidange du réacteur → collecteur d'aspiration du skid de pompage (acier carbone)
tint(0.82);
valve([RX, 0.78, RZ], 'y', 0.1);
pipe([[RX, 0.6, RZ], [RX, SHAFT, RZ], [RX, SHAFT, 1.7], [-5.36, SHAFT, 1.7]], 0.1);
valve([-4.3, SHAFT, 1.7], 'x', 0.1);
// refoulement des pompes → rack (niveau bas)
pipe([[-6.58, 1.4, KZ0 - 0.07], [-6.58, 1.4, 0.25], [-4.95, 1.4, 0.25], [-4.95, LOW + 0.12, 0.25], [-4.95, LOW + 0.12, -3.1]], 0.1);
valve([-4.95, 2.3, 0.25], 'y', 0.1);
// boucle de la double enveloppe : sorties du module → entrée basse et sortie haute du réacteur
tint(0.9);
pipe([[-5.18, 1.9, -1.65], [-4.4, 1.9, -1.65], [-4.4, 1.9, RZ + 0.1], [RX - RR * 1.05 - 0.25, 1.9, RZ + 0.1], [RX - RR * 1.05 - 0.25, 2.0, RZ + 0.1]], 0.075);
pipe([[-5.18, 2.55, -0.75], [RX - 0.86 * (RR + 0.32), 2.55, -0.75], [RX - 0.86 * (RR + 0.32), 2.75, -0.75]], 0.075);
// ballon → bac de stockage (sous l'escalier), vanne au pied du bac
tint(0.82);
pipe([[1.7, 0.42, DZ], [1.7, 0.3, DZ], [1.7, 0.3, TZ], [TX - TR - 0.27, 0.3, TZ], [TX - TR - 0.27, 0.55, TZ]], 0.08);
valve([2.2, 0.3, TZ], 'x', 0.08);
// remplissage du bac depuis le rack (inox)
tint(1);
pipe([[TX + 0.45, TOP + 0.05, -3.15], [TX + 0.45, 4.15, -3.15], [TX + 0.45, 4.15, TZ], [TX + 0.45, TY1 + 0.42, TZ]], 0.05, { welds: 0.9, weldTone: 0.8 });
// raccordements à l'unité existante (tie-ins) : manchettes à brides et vannes d'isolement
tint(0.82);
// rack (niveau bas) → piquage latéral de la colonne
pipe([[5.6, LOW + 0.12, -3.1], [5.6, 5.5, -3.1], [5.6, 5.5, -2.2], [CX, 5.5, -2.2], [CX, 5.5, CZ - CR - 0.3]], 0.12);
valve([6.1, 5.5, -2.2], 'x', 0.12);
flange([CX, 5.5, -1.55], 'z', 0.12);
// pied de colonne → entrée du ballon
pipe([[CX - CR - 0.3, 1.4, CZ], [5.1, 1.4, CZ], [5.1, 2.5, CZ], [5.1, 2.5, DZ], [4.0, 2.5, DZ], [4.0, DY + DR + 0.28, DZ]], 0.1);
valve([5.1, 1.95, CZ], 'y', 0.1);
flange([5.5, 1.4, CZ], 'x', 0.1);
anchors.piping = [RX + 0.5, 5.5, -1.6];

/* ---------- Décor : unité existante (colonne de distillation, rebouilleur) ---------- */
system('site', 1);
// jupe, virole, fonds, soudures
cy(CX, 0, CY0, CZ, CR * 0.95, { caps: false });
box(CX - 0.85, 0, CZ - 0.85, CX + 0.85, 0.08, CZ + 0.85);
vvessel(CX, CZ, CR, CY0, CY1, 0.3);
tint(0.85); for (let y = CY0 + 1.2; y < CY1 - 0.3; y += 1.6) cy(CX, y - 0.02, y + 0.02, CZ, CR * 1.02); tint(1);
// plateformes circulaires et leurs garde-corps, échelle
for (const y of [2.5, 4.3]) {
  annulus(CX, y, CZ, CR + 0.02, CR + 0.55, 0.07, 16);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; cy(CX + Math.cos(a) * (CR + 0.52), y, y + 0.95, CZ + Math.sin(a) * (CR + 0.52), 0.02); }
  annulus(CX, y + 0.95, CZ, CR + 0.49, CR + 0.55, 0.03, 16);
}
ladder(CX + CR + 0.62, CZ, 0, 5.25, 'z', 0.4);
// piquages sur lesquels se raccordent les tie-ins (côté arrière et côté gauche)
cz(CX, 5.5, CZ - CR - 0.3, CZ - CR + 0.05, 0.12); flange([CX, 5.5, CZ - CR - 0.3], 'z', 0.12);
cx(CX - CR - 0.3, CX - CR + 0.05, 1.4, CZ, 0.1); flange([CX - CR - 0.3, 1.4, CZ], 'x', 0.1);
// ligne de tête : sort du sommet et redescend vers le rebouilleur
pipe([[CX, CY1 + 0.25, CZ], [CX, CY1 + 0.55, CZ], [CX + 1.3, CY1 + 0.55, CZ], [CX + 1.3, 1.6, CZ], [CX + 1.3, 1.6, 0.7]], 0.12);
// rebouilleur horizontal (axe z) sur berceaux, liaison avec le pied de colonne
hvesselZ(CX + 1.0, 0.95, 0.8, 2.6, 0.38, 0.2);
tint(0.85); for (const z of [1.2, 2.2]) box(CX + 0.85, 0, z - 0.1, CX + 1.15, 0.6, z + 0.1); tint(1);
pipe([[CX + 1.0, 1.33, 1.2], [CX + 1.0, 1.6, 1.2], [CX + 1.0, 1.6, 0.7], [CX + 1.3, 1.6, 0.7]], 0.08);
pipe([[CX + 1.0, 0.57, 2.2], [CX + 1.0, 0.35, 2.2], [CX, 0.35, 2.2], [CX, 0.35, CZ + CR * 0.9]], 0.08);
anchors.site = [CX, CY1 + 0.4, CZ];

/* ---------- Export ---------- */
write(OUT_JSON, OUT_BIN);
