/* Maquette 3D « installation énergétique » (page Energy, section Our scope of intervention)
   Site générique gaz / hydrogène / utilités, construit en primitives (_ref/model-3d.mjs), en mètres, puis écrit au format de
   js/components/package-3d.js : assets/energy-3d.json (index des systèmes) + assets/energy-3d.bin
   (gzip : positions uint16, triangles uint16, teinte par sommet uint8).

   Usage, depuis la racine du projet : node _ref/energy-3d-build.mjs
   Après une modification, refaire l'image fixe assets/energy-3d-poster.webp (README, « Page Energy »).

   Repère : x vers la droite, y vers le haut, z vers l'avant (la caméra de départ regarde depuis l'avant gauche).
   Un système par carte « Systems & solutions » (même ordre que MODELS.energy.systems dans package-3d.js) :
     gas          gaz : conduite enterrée qui sort du sol (bornes de repérage), filtres séparateurs, skid de comptage
                  et de détente (3 lignes : compteurs, vannes, détendeurs), skid de compression (moteur, carter,
                  cylindres, bouteilles anti-pulsation, console d'huile)
     hydrogen     hydrogène : skid balance of plant (séparateurs gaz / liquide, réacteur de purification, sécheurs
                  jumeaux, compresseur à membrane), stockage en faisceau de tubes et son collecteur
     utilities    réseaux d'utilités sur le rack : eau glacée aller / retour, vapeur calorifugée et sa lyre de dilatation,
                  azote, air comprimé, gaz purs haute pression ; descentes vers le local électrique et le skid hydrogène
     vessels      équipements sous pression et tuyauterie forte épaisseur : réservoir horizontal sur berceaux,
                  ballon séparateur vertical, lignes à brides vers le rack
     steel        charpente : rack (portiques, lisses, contreventements), abri du compresseur, supports en T
     electrical   électricité & instrumentation : local électrique préfabriqué, transformateur, chemins de câbles,
                  boîtes de jonction, transmetteurs
     maintenance  maintenance : pont roulant et palan de l'abri, plateforme, échelle à crinoline et potence du ballon,
                  échelle d'accès au rack
     site         décor non survolable : conteneur de l'électrolyseur (équipement du client) */
import { createModel } from './model-3d.mjs';

const OUT_JSON = 'assets/energy-3d.json', OUT_BIN = 'assets/energy-3d.bin';
const ORDER = ['gas', 'hydrogen', 'utilities', 'vessels', 'steel', 'electrical', 'maintenance', 'site'];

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
// cuve verticale : virole, fonds bombés
function vvessel(x, z, r, y0, y1, h) {
  head([x, y0, z], [0, -1, 0], r, h);
  cy(x, y0, y1, z, r, { caps: false });
  head([x, y1, z], [0, 1, 0], r, h);
}
// cuve horizontale d'axe x : virole, fonds bombés
function hvessel(x0, x1, y, z, r, h) {
  head([x0, y, z], [-1, 0, 0], r, h);
  cx(x0, x1, y, z, r, { caps: false });
  head([x1, y, z], [1, 0, 0], r, h);
}

/* ---------- Rack : implantation commune ---------- */
const PORTALS = [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5];   // portiques (x)
const ZB = -4.0, ZF = -2.8;                          // files de poteaux, arrière et avant (z)
const LOW = 3.2, TOP = 4.6;                          // dessus des traverses basses et hautes
const XL = -7.9, XR = 7.9;                           // extrémités des lignes du rack

/* ---------- 1. Charpente : rack, abri du compresseur, supports ---------- */
use('steel', 0.84);
for (const x of PORTALS) {
  for (const z of [ZB, ZF]) {
    boxc(x, TOP / 2, z, 0.2, TOP, 0.2);                                   // poteau
    box(x - 0.2, 0, z - 0.2, x + 0.2, 0.06, z + 0.2);                      // platine
  }
  box(x - 0.1, LOW - 0.18, ZB - 0.1, x + 0.1, LOW, ZF + 0.1);              // traverses
  box(x - 0.1, TOP - 0.18, ZB - 0.1, x + 0.1, TOP, ZF + 0.1);
  // goussets sous la traverse basse
  shade(0.78);
  for (const [z, s] of [[ZB, 1], [ZF, -1]]) cyl([x, LOW - 0.6, z], [x, LOW - 0.18, z + s * 0.42], 0.03);
  shade(0.84);
}
// lisses longitudinales, aux deux niveaux, sur les deux files
for (const z of [ZB, ZF]) for (const y of [LOW, TOP]) box(XL + 0.3, y - 0.16, z - 0.07, XR - 0.3, y, z + 0.07);
// contreventements en croix, file arrière, dans deux travées
shade(0.76);
for (const [x0, x1] of [[-4.5, -1.5], [1.5, 4.5]]) {
  cyl([x0 + 0.1, 0.2, ZB], [x1 - 0.1, LOW - 0.2, ZB], 0.035);
  cyl([x0 + 0.1, LOW - 0.2, ZB], [x1 - 0.1, 0.2, ZB], 0.035);
}
// abri du compresseur : 4 poteaux, poutres de roulement (x), traverses de rive (z)
shade(0.86);
const SX0 = -7.4, SX1 = -3.4, SZ0 = -2.3, SZ1 = -0.05, SH = 4.0;
for (const x of [SX0, SX1]) for (const z of [SZ0, SZ1]) {
  boxc(x, SH / 2, z, 0.2, SH, 0.2);
  box(x - 0.18, 0, z - 0.18, x + 0.18, 0.05, z + 0.18);
}
for (const z of [SZ0, SZ1]) box(SX0 - 0.1, SH - 0.32, z - 0.09, SX1 + 0.1, SH - 0.12, z + 0.09);   // poutres de roulement
for (const x of [SX0, SX1]) box(x - 0.1, SH - 0.12, SZ0 - 0.1, x + 0.1, SH + 0.05, SZ1 + 0.1);     // traverses
shade(0.76);
for (const z of [SZ0, SZ1]) { cyl([SX0, SH - 0.9, z], [SX0 + 0.8, SH - 0.32, z], 0.03); cyl([SX1, SH - 0.9, z], [SX1 - 0.8, SH - 0.32, z], 0.03); }
// supports en T de la ligne d'exportation (réservoir → rack)
shade(0.84);
for (const z of [0.6, -0.6]) {
  boxc(1.8, (LOW - 0.1) / 2, z, 0.16, LOW - 0.1, 0.16);
  box(1.45, LOW - 0.26, z - 0.08, 2.15, LOW - 0.1, z + 0.08);
  box(1.6, 0, z - 0.15, 2.0, 0.05, z + 0.15);
}
anchors.steel = [-4.5, TOP + 0.05, ZF];

/* ---------- 2. Gaz : arrivée enterrée, filtres, comptage et détente, compression ---------- */
use('gas', 1);
const GY = 0.95;                                   // hauteur des collecteurs du skid
// sortie de terre : regard béton, fourreau, colonne montante, vanne d'arrêt à volant ; bornes de repérage
shade(0.7); box(-8.1, 0, 1.4, -7.3, 0.12, 2.1); shade(0.9);
cy(-7.7, 0.12, 0.3, 1.75, 0.17);
cy(-7.7, 0.3, GY, 1.75, 0.12);
shade(0.8); boxc(-7.7, 0.62, 1.75, 0.3, 0.26, 0.3); shade(1); handwheel(-7.7, 0.75, 1.75, 0.16, 0.32);
shade(0.95);
for (const z of [0.35, 3.3]) { cy(-7.95, 0, 0.95, z, 0.05); shade(0.72); cy(-7.95, 0.95, 1.05, z, 0.07); shade(0.95); }
// conduite enterrée qui file vers l'avant : affleure au sol (repère de son tracé)
shade(0.62); box(-7.82, 0, 1.75, -7.58, 0.02, 3.6); shade(1);
pipe([[-7.7, GY, 1.75], [-7.15, GY, 1.75]], 0.12);
// skid : châssis et tôle
shade(0.86);
box(-7.2, 0, 0.55, -2.35, 0.16, 0.7); box(-7.2, 0, 2.85, -2.35, 0.16, 3.0);
for (const x of [-7.2, -5.95, -4.6, -3.3, -2.5]) box(x, 0, 0.55, x + 0.15, 0.16, 3.0);
box(-7.2, 0.16, 0.55, -2.35, 0.18, 3.0);
shade(1);
// collecteur d'entrée (z), deux filtres séparateurs verticaux, collecteur de sortie
cz(-7.05, GY, 0.95, 2.6, 0.12); sphere([-7.05, GY, 0.95], 0.12); sphere([-7.05, GY, 2.6], 0.12);
for (const z of [1.15, 2.35]) {
  vvessel(-6.45, z, 0.3, 0.55, 1.75, 0.12);
  shade(0.86); for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.4; cy(-6.45 + Math.cos(a) * 0.24, 0.18, 0.5, z + Math.sin(a) * 0.24, 0.03); } shade(1);
  pipe([[-7.05, GY, z], [-6.75, GY, z]], 0.08);
  pipe([[-6.45, 1.87, z], [-6.45, 2.05, z], [-5.95, 2.05, z], [-5.95, GY, z]], 0.07);
  cy(-6.45, 0.25, 0.43, z, 0.04);                          // purge
}
cz(-5.95, GY, 0.95, 2.6, 0.12); sphere([-5.95, GY, 0.95], 0.12); sphere([-5.95, GY, 2.6], 0.12);
// trois lignes de comptage et de détente : compteur à ultrasons, vanne à boisseau, détendeur, vanne de sécurité
const RUNS = [1.1, 1.75, 2.4], RY = 0.8;
for (const z of RUNS) {
  pipe([[-5.95, GY, z], [-5.75, GY, z], [-5.75, RY, z], [-2.75, RY, z], [-2.75, GY, z]], 0.075);
  for (const x of [-5.35, -4.95]) flange([x, RY, z], 'x', 0.075);
  cx(-5.3, -5.0, RY, z, 0.13);                              // compteur
  shade(0.75); boxc(-5.15, RY + 0.18, z, 0.12, 0.08, 0.1); shade(1);
  shade(0.85); boxc(-4.4, RY, z, 0.22, 0.22, 0.2); shade(1); handwheel(-4.4, RY + 0.11, z, 0.12, 0.16);   // vanne
  // détendeur : corps, chapeau, dôme du ressort
  shade(0.9); boxc(-3.75, RY, z, 0.26, 0.24, 0.22); cy(-3.75, RY + 0.12, RY + 0.26, z, 0.05);
  shade(0.75); cyl([-3.75, RY + 0.26, z], [-3.75, RY + 0.4, z], 0.16, { r1: 0.12 }); shade(1);
  boxc(-3.15, RY, z, 0.18, 0.2, 0.18); cy(-3.15, RY + 0.1, RY + 0.28, z, 0.06);   // vanne de sécurité (clapet)
}
cz(-2.75, GY, 0.95, 2.6, 0.12); sphere([-2.75, GY, 0.95], 0.12); sphere([-2.75, GY, 2.6], 0.12);
// skid de compression : châssis, moteur, accouplement, carter, cylindres, bouteilles anti-pulsation, console d'huile
shade(0.86);
box(-7.15, 0, -1.95, -3.65, 0.2, -0.25);
shade(0.7); cx(-7.0, -5.95, 0.78, -1.1, 0.4); shade(0.86);                  // moteur
for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; cx(-6.9, -6.05, 0.78 + Math.cos(a) * 0.41, -1.1 + Math.sin(a) * 0.41, 0.025); }   // ailettes
box(-6.95, 0.2, -1.4, -6.0, 0.36, -0.8);
boxc(-5.8, 0.78, -1.1, 0.3, 0.38, 0.42);                                     // protecteur d'accouplement
shade(0.94); box(-5.62, 0.2, -1.5, -4.38, 1.3, -0.7);                        // carter
for (const x of [-5.3, -4.7]) for (const [z0, z1] of [[-1.5, -1.95], [-0.7, -0.25]]) {
  cz(x, 0.92, z0, z1, 0.24);                                                  // cylindre
  shade(0.8); cz(x, 0.92, z1, z1 + (z1 < z0 ? -0.06 : 0.06), 0.28); shade(0.94);
  cy(x, 1.16, 1.5, (z0 + z1) / 2, 0.07);                                      // piquage vers la bouteille
}
for (const z of [-1.72, -0.48]) hvessel(-5.65, -4.35, 1.72, z, 0.22, 0.1);   // bouteilles anti-pulsation
shade(0.82); box(-4.25, 0.2, -1.85, -3.75, 1.0, -1.3); shade(0.94);          // console d'huile
// aspiration : du collecteur de sortie du skid de comptage à la bouteille avant
pipe([[-2.75, GY, 0.95], [-2.75, GY, 0.2], [-5.0, GY, 0.2], [-5.0, 1.72, 0.2], [-5.0, 1.72, -0.26]], 0.1);
anchors.gas = [-4.4, 1.25, 1.75];

/* ---------- 3. Équipements sous pression et tuyauterie forte épaisseur ---------- */
use('vessels', 1);
// réservoir horizontal sur berceaux : virole, fonds, trou d'homme, piquages, soupape
const VX0 = -1.0, VX1 = 2.6, VY = 1.4, VZ = 2.2, VR = 0.75;
hvessel(VX0, VX1, VY, VZ, VR, 0.36);
shade(0.82); for (const x of [VX0 + 0.25, VX1 - 0.25]) cx(x - 0.03, x + 0.03, VY, VZ, VR * 1.03); shade(1);   // soudures circulaires
shade(0.84);
for (const x of [-0.35, 1.95]) {
  box(x - 0.15, 0, VZ - 0.7, x + 0.15, VY - 0.45, VZ + 0.7);                  // berceau
  box(x - 0.25, 0, VZ - 0.8, x + 0.25, 0.08, VZ + 0.8);
}
shade(1);
cx(VX1 + 0.3, VX1 + 0.55, VY, VZ, 0.26); shade(0.82); cx(VX1 + 0.55, VX1 + 0.6, VY, VZ, 0.3); shade(1);   // trou d'homme
cy(0.2, VY + VR - 0.05, VY + VR + 0.3, VZ, 0.09); flange([0.2, VY + VR + 0.3, VZ], 'y', 0.09);
cy(1.8, VY + VR - 0.05, VY + VR + 0.25, VZ, 0.11); flange([1.8, VY + VR + 0.25, VZ], 'y', 0.11);
cy(1.0, VY + VR - 0.05, VY + VR + 0.2, VZ, 0.06); shade(0.8); boxc(1.0, VY + VR + 0.32, VZ, 0.16, 0.22, 0.16); shade(1);   // soupape
cy(2.3, VY - VR - 0.25, VY - VR + 0.05, VZ, 0.07);                            // vidange
// ballon séparateur vertical : jupe, virole, fonds, piquages
const KX = -1.75, KZ = -1.25, KR = 0.55, KY0 = 1.0, KY1 = 3.4;
shade(0.86); cy(KX, 0, KY0 - 0.25, KZ, KR * 0.92, { caps: false }); box(KX - 0.7, 0, KZ - 0.7, KX + 0.7, 0.06, KZ + 0.7); shade(1);
vvessel(KX, KZ, KR, KY0, KY1, 0.28);
shade(0.82); cy(KX, 2.2 - 0.03, 2.2 + 0.03, KZ, KR * 1.03); shade(1);
cy(KX, KY1 + 0.25, KY1 + 0.55, KZ, 0.12); flange([KX, KY1 + 0.55, KZ], 'y', 0.12);
// refoulement du compresseur → ballon (bride à l'entrée)
pipe([[-4.35, 1.72, -1.72], [-3.0, 1.72, -1.72], [-3.0, 2.2, -1.72], [-3.0, 2.2, KZ], [KX - KR - 0.05, 2.2, KZ]], 0.1);
flange([KX - KR - 0.2, 2.2, KZ], 'x', 0.1); flange([-3.4, 1.72, -1.72], 'x', 0.1);
// ballon → réservoir : sortie haute, passe au-dessus du local électrique, descend sur le piquage
pipe([[KX, KY1 + 0.55, KZ], [KX, 3.95, KZ], [0.2, 3.95, KZ], [0.2, 3.95, VZ], [0.2, VY + VR + 0.3, VZ]], 0.12);
flange([0.2, 3.95, 0.2], 'z', 0.12); flange([-0.8, 3.95, KZ], 'x', 0.12);
// réservoir → rack : ligne d'exportation, monte sur les supports en T et file vers la droite sur la traverse basse
const EZ = -2.95, ER = 0.12;
pipe([[1.8, VY + VR + 0.25, VZ], [1.8, LOW + ER, VZ], [1.8, LOW + ER, EZ], [XR, LOW + ER, EZ]], ER);
for (const p of [[1.8, LOW + ER, 1.2], [1.8, LOW + ER, -1.6], [4.0, LOW + ER, EZ], [6.8, LOW + ER, EZ]]) flange(p, p[2] === EZ ? 'x' : 'z', ER);
anchors.vessels = [0.6, VY + VR + 0.05, VZ];

/* ---------- 4. Hydrogène : skid balance of plant, stockage en faisceau de tubes ---------- */
use('hydrogen', 1);
const HX0 = 4.1, HX1 = 7.9, HZ0 = -0.6, HZ1 = 1.25;
shade(0.86);
box(HX0, 0, HZ0, HX1, 0.15, HZ0 + 0.14); box(HX0, 0, HZ1 - 0.14, HX1, 0.15, HZ1);
for (const x of [HX0, 5.9, HX1 - 0.14]) box(x, 0, HZ0, x + 0.14, 0.15, HZ1);
box(HX0, 0.15, HZ0, HX1, 0.17, HZ1);
shade(1);
// séparateurs gaz / liquide (sortie de l'électrolyseur)
for (const z of [-0.15, 0.75]) {
  vvessel(4.55, z, 0.24, 0.45, 1.5, 0.1);
  shade(0.86); for (let k = 0; k < 3; k++) { const a = k * 2.1; cy(4.55 + Math.cos(a) * 0.2, 0.17, 0.4, z + Math.sin(a) * 0.2, 0.025); } shade(1);
}
// réacteur de purification (désoxygénation)
vvessel(5.35, 0.3, 0.3, 0.5, 1.75, 0.12);
shade(0.86); cy(5.35, 0.17, 0.42, 0.3, 0.28, { caps: false }); shade(1);
// sécheurs jumeaux et leurs collecteurs à vannes
for (const z of [-0.15, 0.75]) { vvessel(6.25, z, 0.2, 0.45, 2.3, 0.09); shade(0.86); cy(6.25, 0.17, 0.38, z, 0.18, { caps: false }); shade(1); }
pipe([[6.25, 2.39, -0.15], [6.25, 2.55, -0.15], [6.25, 2.55, 0.75], [6.25, 2.39, 0.75]], 0.045);
pipe([[6.25, 0.36, -0.15], [6.6, 0.36, -0.15], [6.6, 0.36, 0.75], [6.25, 0.36, 0.75]], 0.045);
shade(0.8); for (const z of [0.1, 0.5]) { boxc(6.25, 2.55, z, 0.12, 0.12, 0.12); boxc(6.6, 0.36, z, 0.12, 0.12, 0.12); } shade(1);
// compresseur à membrane : bâti, deux têtes, moteur
shade(0.9); box(6.85, 0.17, -0.45, 7.8, 0.95, 1.1); shade(1);
for (const z of [-0.05, 0.65]) { cy(7.3, 0.95, 1.12, z, 0.3); shade(0.8); cy(7.3, 1.12, 1.18, z, 0.22); shade(1); }
shade(0.7); cx(7.0, 7.7, 0.62, 1.2 - 0.05, 0.22, { caps: true }); shade(1);
// liaisons : séparateurs → réacteur → sécheurs → compresseur
pipe([[4.55, 1.6, -0.15], [4.55, 1.95, -0.15], [5.35, 1.95, -0.15], [5.35, 1.95, 0.3], [5.35, 1.87, 0.3]], 0.04);
pipe([[4.55, 1.6, 0.75], [4.55, 1.95, 0.75], [4.95, 1.95, 0.75], [4.95, 1.95, 0.3], [5.35, 1.95, 0.3]], 0.04);
pipe([[5.35, 0.38, 0.3], [5.75, 0.38, 0.3], [5.75, 0.36, -0.15], [6.25, 0.36, -0.15]], 0.04);
pipe([[6.25, 2.55, 0.3], [7.3, 2.55, 0.3], [7.3, 1.18, 0.3]], 0.04);
// sorties de l'électrolyseur (conteneur du décor) vers les séparateurs
pipe([[4.55, 2.0, -1.0], [4.55, 2.0, -0.15], [4.55, 1.6, -0.15]], 0.05);
// stockage : 6 tubes horizontaux, cadre d'extrémité, collecteur et vanne
const TX0 = 4.35, TX1 = 7.55;
shade(0.84);
for (const x of [4.15, 7.65]) { box(x - 0.08, 0, 1.95, x + 0.08, 1.95, 3.55); box(x - 0.25, 0, 1.85, x + 0.25, 0.06, 3.65); }
box(4.15, 1.87, 1.95, 7.65, 1.95, 2.05); box(4.15, 1.87, 3.45, 7.65, 1.95, 3.55);
shade(1);
for (const y of [0.45, 0.95, 1.45]) for (const z of [2.4, 3.05]) {
  hvessel(TX0, TX1, y, z, 0.22, 0.16);
  cx(TX1 + 0.16, TX1 + 0.36, y, z, 0.035);
}
shade(0.9);
cy(TX1 + 0.36, 0.3, 1.65, 2.4, 0.045); cy(TX1 + 0.36, 0.3, 1.65, 3.05, 0.045);
for (const y of [0.45, 0.95, 1.45]) cz(TX1 + 0.36, y, 2.4, 3.05, 0.035);
shade(0.8); boxc(TX1 + 0.36, 1.75, 2.72, 0.16, 0.16, 0.8); shade(1);
// refoulement du compresseur → collecteur du stockage
pipe([[7.55, 0.62, 1.1], [7.55, 0.62, 1.6], [TX1 + 0.36, 0.62, 1.6], [TX1 + 0.36, 0.62, 2.4]], 0.04);
anchors.hydrogen = [6.25, 2.6, 0.3];

/* ---------- 5. Réseaux d'utilités sur le rack ---------- */
use('utilities', 1);
// traverse basse : eau glacée aller / retour, vapeur calorifugée (lyre de dilatation), condensats
const CHS = -3.85, CHR = -3.55, ST = -3.25;
for (const [z, r] of [[CHS, 0.13], [CHR, 0.13]]) pipe([[XL, LOW + r, z], [XR, LOW + r, z]], r);
shade(0.94);
const SR = 0.14, LX0 = -0.75, LX1 = 0.75, LY = TOP + 1.0;
pipe([[XL, LOW + SR, ST], [LX0, LOW + SR, ST], [LX0, LY, ST], [LX1, LY, ST], [LX1, LOW + SR, ST], [XR, LOW + SR, ST]], SR);
shade(0.8);   // bandes de cerclage du calorifuge
for (let x = XL + 0.6; x < XR - 0.3; x += 1.2) if (x < LX0 - 0.2 || x > LX1 + 0.2) cx(x - 0.02, x + 0.02, LOW + SR, ST, SR * 1.06);
for (let y = LOW + 0.6; y < LY - 0.2; y += 0.6) for (const x of [LX0, LX1]) cy(x, y - 0.02, y + 0.02, ST, SR * 1.06);
shade(1);
// traverse haute : azote, air comprimé, gaz purs haute pression (tubes fins)
pipe([[XL, TOP + 0.055, -3.85], [XR, TOP + 0.055, -3.85]], 0.055);
pipe([[XL, TOP + 0.065, -3.66], [XR, TOP + 0.065, -3.66]], 0.065);
for (const z of [-3.48, -3.4, -3.32]) pipe([[XL, TOP + 0.025, z], [XR, TOP + 0.025, z]], 0.025);
// descente d'eau glacée vers le local électrique (climatisation), avec vannes
pipe([[2.6, LOW + 0.13, CHS], [2.6, 2.95, CHS], [2.6, 2.95, -2.35], [3.35, 2.95, -2.35], [3.35, 2.5, -2.35]], 0.05);
pipe([[3.0, LOW + 0.13, CHR], [3.0, 3.05, CHR], [3.0, 3.05, -2.2], [3.45, 3.05, -2.2], [3.45, 2.5, -2.2]], 0.05);
shade(0.8); boxc(2.6, 2.95, -3.1, 0.13, 0.13, 0.13); boxc(3.0, 3.05, -3.1, 0.13, 0.13, 0.13); shade(1);
// descente d'azote vers le skid hydrogène (inertage), au-dessus du conteneur
pipe([[5.2, TOP + 0.055, -3.85], [5.2, 3.0, -3.85], [5.2, 3.0, 0.0], [5.2, 1.9, 0.0]], 0.035);
shade(0.8); boxc(5.2, 3.0, -1.6, 0.11, 0.11, 0.11); shade(1);
anchors.utilities = [0, LY + SR, ST];

/* ---------- 6. Électricité & instrumentation ---------- */
use('electrical', 0.9);
// local électrique préfabriqué : socle, caisson, portes, climatiseurs, entrées de câbles
const EX0 = 0.35, EX1 = 3.55, EZ0 = -2.55, EZ1 = -1.15, EY = 2.7;
shade(0.8); box(EX0 - 0.05, 0, EZ0 - 0.05, EX1 + 0.05, 0.3, EZ1 + 0.05); shade(0.92);
box(EX0, 0.3, EZ0, EX1, EY, EZ1);
shade(0.8); for (let x = EX0 + 0.45; x < EX1 - 0.2; x += 0.45) box(x - 0.015, 0.3, EZ1, x + 0.015, EY, EZ1 + 0.02); shade(0.92);   // nervures
shade(0.72); for (const x of [2.35, 2.95]) box(x, 0.35, EZ1, x + 0.5, 2.25, EZ1 + 0.04); shade(0.92);   // portes
shade(1); box(EX1, 1.2, -2.35, EX1 + 0.32, 1.95, -1.35); shade(0.72); for (const z of [-2.1, -1.6]) cx(EX1 + 0.32, EX1 + 0.34, 1.58, z, 0.17); shade(0.92);
box(EX0 + 0.1, EY, EZ0 + 0.1, EX1 - 0.1, EY + 0.08, EZ1 - 0.1);   // toiture
// transformateur : cuve, radiateurs, conservateur, traversées ; gaine à barres vers le local
const TRX = 1.0, TRZ = -0.3;
shade(0.86); box(TRX - 0.55, 0, TRZ - 0.45, TRX + 0.55, 0.15, TRZ + 0.45);
shade(0.9); box(TRX - 0.5, 0.15, TRZ - 0.4, TRX + 0.5, 1.55, TRZ + 0.4);
shade(0.8); for (let k = 0; k < 4; k++) { const x = TRX - 0.38 + k * 0.25; box(x, 0.3, TRZ + 0.4, x + 0.06, 1.4, TRZ + 0.75); box(x, 0.3, TRZ - 0.75, x + 0.06, 1.4, TRZ - 0.4); }
shade(0.92); cx(TRX - 0.45, TRX + 0.45, 1.95, TRZ - 0.25, 0.14); cy(TRX - 0.3, 1.55, 1.82, TRZ - 0.25, 0.03);
shade(1); for (let k = 0; k < 3; k++) { const x = TRX - 0.25 + k * 0.25; cy(x, 1.55, 1.95, TRZ + 0.15, 0.05); for (let s = 0; s < 3; s++) cy(x, 1.62 + s * 0.1, 1.66 + s * 0.1, TRZ + 0.15, 0.075); }
shade(0.84); box(TRX - 0.15, 1.0, TRZ - 0.95, TRX + 0.15, 1.25, TRZ - 0.4); box(TRX - 0.15, 1.0, EZ1 - 0.02, TRX + 0.15, 1.25, TRZ - 0.95);
// chemin de câbles en échelle sur la traverse haute, descentes vers le local, le compresseur et le conteneur
shade(0.9);
const TZ0 = -3.15, TZ1 = -2.9;
box(XL + 0.2, TOP, TZ0, XR - 0.2, TOP + 0.03, TZ1);
for (const z of [TZ0, TZ1 - 0.03]) box(XL + 0.2, TOP, z, XR - 0.2, TOP + 0.1, z + 0.03);
box(1.2, EY + 0.08, -2.82, 1.5, TOP, -2.75);                            // descente vers le local
box(-7.3, 1.1, -2.42, -7.05, TOP, -2.36);                               // descente vers le moteur du compresseur (poteau de l'abri)
pipe([[-7.17, 1.1, -2.39], [-7.17, 1.1, -1.6], [-6.95, 1.1, -1.4]], 0.03);
box(6.6, 2.62, -2.78, 6.85, TOP, -2.72);                                // descente vers le conteneur
// boîtes de jonction sur les poteaux, projecteurs
shade(0.75);
for (const x of [-4.5, 1.5, 4.5]) boxc(x, 1.6, ZF + 0.16, 0.3, 0.38, 0.12);
for (const x of [-1.5, 4.5]) { boxc(x, TOP + 0.35, ZF + 0.12, 0.08, 0.5, 0.08); boxc(x, TOP + 0.62, ZF + 0.22, 0.26, 0.14, 0.2); }
shade(0.9);
// transmetteurs : pression sur les collecteurs du skid gaz, température au refoulement, niveau sur le réservoir
const transmitter = ([x, y, z], [dx, dy, dz]) => {
  cyl([x, y, z], [x + dx * 0.2, y + dy * 0.2, z + dz * 0.2], 0.03);
  shade(1); boxc(x + dx * 0.27, y + dy * 0.27, z + dz * 0.27, 0.13, 0.13, 0.13); shade(0.9);
};
transmitter([-7.05, GY + 0.12, 2.2], [0, 1, 0]);
transmitter([-2.75, GY + 0.12, 2.2], [0, 1, 0]);
transmitter([-3.0, 2.3, -1.5], [0, 1, 0]);
transmitter([KX, 2.9, KZ + KR], [0, 0, 1]);
// niveau du réservoir : bride de mesure verticale à l'avant
cz(-0.6, VY + 0.45, VZ + VR - 0.1, VZ + VR + 0.25, 0.035); cz(-0.6, VY - 0.45, VZ + VR - 0.1, VZ + VR + 0.25, 0.035);
cy(-0.6, VY - 0.55, VY + 0.55, VZ + VR + 0.25, 0.045);
shade(1); boxc(-0.6, VY + 0.72, VZ + VR + 0.25, 0.14, 0.14, 0.14);
anchors.electrical = [1.95, EY + 0.1, (EZ0 + EZ1) / 2];

/* ---------- 7. Maintenance : pont roulant et palan, plateforme et potence du ballon, échelles ---------- */
use('maintenance', 0.92);
// pont roulant sur les poutres de roulement de l'abri, palan et moufle au-dessus du carter
const BX = -5.0;
for (const z of [SZ0, SZ1]) box(BX - 0.35, SH - 0.12, z - 0.12, BX + 0.35, SH + 0.02, z + 0.12);   // sommiers
box(BX - 0.12, SH - 0.2, SZ0, BX + 0.12, SH + 0.1, SZ1);                                          // poutre du pont
shade(1); boxc(BX, SH - 0.32, -1.1, 0.42, 0.3, 0.36); shade(0.92);                               // palan
cy(BX, 2.0, SH - 0.47, -1.1, 0.015);
shade(1); boxc(BX, 1.95, -1.1, 0.16, 0.16, 0.12); shade(0.92);
// ballon : plateforme circulaire au sommet, garde-corps, échelle à crinoline, potence
const PY = KY1 + 0.1;
annulus(KX, PY, KZ, KR + 0.02, KR + 0.6, 0.08);
for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; cy(KX + Math.cos(a) * (KR + 0.57), PY, PY + 1.05, KZ + Math.sin(a) * (KR + 0.57), 0.022); }
annulus(KX, PY + 1.05, KZ, KR + 0.54, KR + 0.6, 0.04);
annulus(KX, PY + 0.55, KZ, KR + 0.55, KR + 0.59, 0.03);
// échelle côté gauche (−x), crinoline en arceaux
const LXK = KX - KR - 0.62;
for (const z of [KZ - 0.2, KZ + 0.2]) cy(LXK, 0, PY + 1.05, z, 0.02);
for (let y = 0.3; y < PY; y += 0.3) cz(LXK, y, KZ - 0.2, KZ + 0.2, 0.014);
for (let y = 2.3; y < PY + 1; y += 0.5) {
  const pts = [];
  for (let k = 0; k <= 8; k++) { const a = Math.PI / 2 + (k / 8) * Math.PI; pts.push([LXK + Math.cos(a) * 0.35 - 0.0, y, KZ + Math.sin(a) * -0.35]); }
  for (let k = 0; k < pts.length - 1; k++) cyl(pts[k], pts[k + 1], 0.012, { caps: false, seg: 6 });
}
for (const a of [Math.PI * 0.75, Math.PI, Math.PI * 1.25]) cy(LXK + Math.cos(a) * 0.35, 2.3, PY + 1.0, KZ - Math.sin(a) * 0.35, 0.014);
// potence pivotante sur la plateforme, crochet au-dessus de la tubulure
const DXK = KX + KR + 0.35;
cy(DXK, PY, PY + 1.6, KZ, 0.05);
pipe([[DXK, PY + 1.6, KZ], [DXK, PY + 1.6, KZ], [KX, PY + 1.6, KZ]], 0.04);
cy(KX, PY + 1.0, PY + 1.6, KZ, 0.012);
boxc(KX, PY + 0.97, KZ, 0.08, 0.08, 0.08);
// rack : échelle à crinoline jusqu'à la traverse haute, palier d'accès
const RLX = XL + 0.05, RLZ = ZF + 0.5;
for (const z of [RLZ - 0.2, RLZ + 0.2]) cy(RLX, 0, TOP + 1.0, z, 0.02);
for (let y = 0.3; y < TOP; y += 0.3) cz(RLX, y, RLZ - 0.2, RLZ + 0.2, 0.014);
for (let y = 2.3; y < TOP + 0.9; y += 0.5) {
  const pts = [];
  for (let k = 0; k <= 8; k++) { const a = Math.PI / 2 + (k / 8) * Math.PI; pts.push([RLX + Math.cos(a) * 0.35, y, RLZ - Math.sin(a) * 0.35]); }
  for (let k = 0; k < pts.length - 1; k++) cyl(pts[k], pts[k + 1], 0.012, { caps: false, seg: 6 });
}
box(XL - 0.1, TOP - 0.06, ZF - 0.3, XL + 0.95, TOP, ZF + 0.75);         // palier
for (const [x, z] of [[XL - 0.08, ZF + 0.73], [XL + 0.93, ZF + 0.73], [XL + 0.93, ZF - 0.28]]) cy(x, TOP, TOP + 1.0, z, 0.02);
cx(XL - 0.08, XL + 0.93, TOP + 1.0, ZF + 0.73, 0.022); cz(XL + 0.93, TOP + 1.0, ZF - 0.28, ZF + 0.73, 0.022);
anchors.maintenance = [KX, PY + 1.65, KZ];

/* ---------- Décor : conteneur de l'électrolyseur (équipement du client) ---------- */
use('site', 1);
const CX0 = 3.95, CX1 = 7.9, CZ0 = -2.55, CZ1 = -1.0, CH = 2.6;
box(CX0, 0, CZ0, CX1, CH, CZ1);
shade(0.85); for (let x = CX0 + 0.25; x < CX1 - 0.1; x += 0.3) box(x - 0.04, 0.08, CZ1, x + 0.04, CH - 0.08, CZ1 + 0.05); shade(1);
shade(0.8); box(CX1, 0.1, CZ0 + 0.1, CX1 + 0.04, CH - 0.1, CZ1 - 0.1); shade(1);
for (const x of [4.8, 6.4]) { box(x, CH, CZ0 + 0.25, x + 1.0, CH + 0.35, CZ1 - 0.25); shade(0.7); cy(x + 0.5, CH + 0.35, CH + 0.38, (CZ0 + CZ1) / 2, 0.32); shade(1); }
cy(7.5, CH, CH + 0.6, -1.4, 0.06);
anchors.site = [5.9, CH + 0.4, -1.8];

/* ---------- Export ---------- */
write(OUT_JSON, OUT_BIN);
