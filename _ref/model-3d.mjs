/* Primitives communes des maquettes 3D construites en code (pages secteur : _ref/pharma-3d-build.mjs,
   _ref/energy-3d-build.mjs), et écriture au format de js/components/package-3d.js :
   <maquette>-3d.json (index des systèmes) + <maquette>-3d.bin (gzip : positions uint16, triangles uint16,
   teinte par sommet uint8).

   Repère : x vers la droite, y vers le haut, z vers l'avant (la caméra de départ regarde depuis l'avant gauche), en mètres.
   Usage :
     const m = createModel(['skids', 'piping', …]);
     m.use('skids', 0.9);  m.box(…);  m.cyl(…);  m.anchors.skids = [x, y, z];
     m.write('assets/x-3d.json', 'assets/x-3d.bin');
   use(id, teinte) : système auquel ajouter les triangles, et teinte (0 → 1) ; shade(teinte) : change la teinte seule. */
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a) => { const l = Math.hypot(...a) || 1; return mul(a, 1 / l); };

// base orthonormée perpendiculaire à un axe
export function basis(axis) {
  const n = norm(axis);
  const ref = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = norm(cross(n, ref)), v = cross(n, u);
  return [n, u, v];
}

export function createModel(order, { seg: SEG = 20 } = {}) {
  const parts = Object.fromEntries(order.map((id) => [id, []]));   // triangles : [[x,y,z], [x,y,z], [x,y,z], teinte]
  const anchors = {};
  let cur = null, tone = 1;
  const use = (id, t = 1) => { cur = parts[id]; tone = t; };
  const shade = (t) => { tone = t; };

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
  // fond bombé d'axe quelconque : base centrée en c, sommet en c + axe × h
  function head(c, axis, r, h, seg = SEG) {
    const [n, u, v] = basis(axis), rows = 6;
    const P = (i, j) => {
      const a = (i / rows) * (Math.PI / 2), b = (j / seg) * Math.PI * 2;
      return add(c, add(mul(n, h * Math.sin(a)), add(mul(u, r * Math.cos(a) * Math.cos(b)), mul(v, r * Math.cos(a) * Math.sin(b)))));
    };
    for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) quad(P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j));
  }
  // couronne horizontale (plateforme circulaire autour d'une cuve) : rayons r0 → r1, épaisseur t sous y
  function annulus(x, y, z, r0, r1, t, seg = SEG) {
    const P = (r, i, yy) => { const q = (i / seg) * Math.PI * 2; return [x + Math.cos(q) * r, yy, z + Math.sin(q) * r]; };
    for (let i = 0; i < seg; i++) {
      const j = (i + 1) % seg;
      quad(P(r0, i, y), P(r0, j, y), P(r1, j, y), P(r1, i, y));
      quad(P(r0, i, y - t), P(r1, i, y - t), P(r1, j, y - t), P(r0, j, y - t));
      quad(P(r1, i, y), P(r1, j, y), P(r1, j, y - t), P(r1, i, y - t));
      quad(P(r0, i, y), P(r0, i, y - t), P(r0, j, y - t), P(r0, j, y));
    }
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

  /* Écriture : boîte englobante centrée sur l'origine en x et z, posée sur y = 0 ; positions quantifiées sur 16 bits */
  function write(outJson, outBin) {
    let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (const id of order) for (const t of parts[id]) for (let k = 0; k < 3; k++) for (let a = 0; a < 3; a++) {
      lo[a] = Math.min(lo[a], t[k][a]); hi[a] = Math.max(hi[a], t[k][a]);
    }
    const shift = [-(lo[0] + hi[0]) / 2, -lo[1], -(lo[2] + hi[2]) / 2];
    lo = lo.map((v, a) => v + shift[a]); hi = hi.map((v, a) => v + shift[a]);
    const span = hi.map((v, a) => v - lo[a]);
    const q = (v, a) => Math.max(0, Math.min(65535, Math.round(((v + shift[a] - lo[a]) / span[a]) * 65535)));

    const chunks = [];
    let size = 0;
    const push = (b) => { chunks.push(b); size += b.length; };
    const cats = {};
    let tris = 0;
    for (const id of order) {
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
      if (!anchors[id]) throw new Error(`${id} : point d'ancrage (anchors.${id}) manquant`);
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
    const buf = Buffer.concat(chunks);
    const meta = { lo: lo.map((v) => +v.toFixed(4)), span: span.map((v) => +v.toFixed(4)), cats };
    writeFileSync(outJson, JSON.stringify(meta));
    writeFileSync(outBin, gzipSync(buf, { level: 9 }));
    console.log(outJson, outBin, `${tris} triangles,`, buf.length, 'octets avant gzip');
    for (const id of order) console.log(' ', id.padEnd(12), cats[id].nv, 'sommets', cats[id].nf, 'triangles');
  }

  return { parts, anchors, use, shade, tri, quad, box, boxc, cyl, cx, cy, cz, sphere, dish, head, annulus, pipe, write };
}
