// أدوات البناء: كل قطعة تندمج في مجسم واحد لكل خامة، فيبقى عدد أوامر الرسم قليلًا
import * as THREE from 'three';
import { area } from './geo2d.js';
import * as TEX from './textures.js';
export const color = (h) => new THREE.Color(h);
export const PALETTE = { mud: color(0xe9c78c), mudDark: color(0xcfa86c), lime: color(0xfff6e4), pink: color(0xf3dcbd), wood: color(0xf0bd8c), woodDark: color(0xc48d62), iron: color(0x3a332c), clay: color(0xc07a4a), brass: color(0xe0b040), khous: color(0xfff2d8), dark: color(0x2a1d14), teal: color(0x2f7d6e), stone: color(0xd8c9ae), lamp: color(0xffdf9a) };
const Y = new THREE.Vector3(0, 1, 0), TILE = { plaster: 5, mud: 3.6, wood: 1.6, weave: 1.2, earth: 13 };
export class Buffer {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; }
  v(x, y, z, a, b, c, col, u = 0, v = 0) { this.p.push(x, y, z); this.n.push(a, b, c); this.c.push(col.r, col.g, col.b); this.u.push(u, v); }
  geometry() { const g = new THREE.BufferGeometry(), f = (k, a, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); f('position', this.p, 3); f('normal', this.n, 3); f('color', this.c, 3); f('uv', this.u, 2); return g; }
}
export function createMaterials(quality) {
  const s = quality === 'desktop' ? 512 : 256, L = (map, extra) => new THREE.MeshLambertMaterial({ map, vertexColors: true, side: THREE.DoubleSide, ...extra });
  const bump = (m, k) => { if (quality === 'desktop') { m.bumpMap = m.map; m.bumpScale = k; } return m; };
  return { plaster: bump(L(TEX.plaster(s)), 0.6), mud: bump(L(TEX.mud(s)), 1.6), wood: bump(L(TEX.wood(s / 2)), 1), weave: L(TEX.weave(128)), earth: L(TEX.earth(s)), lattice: L(TEX.lattice(128), { alphaTest: 0.5 }), plain: L(null), glow: new THREE.MeshBasicMaterial({ vertexColors: true }) };
}
export class Kit {
  constructor({ materials, colliders, angle = 0, quality = 'mobile' }) {
    this.m = materials; this.col = colliders; this.q = quality; this.seg = quality === 'desktop' ? 40 : 24;
    this.cos = Math.cos(angle); this.sin = Math.sin(angle); this.group = new THREE.Group(); this.group.rotation.y = angle; this.b = {};
  }
  world(x, n) { return [x * this.cos - n * this.sin, x * this.sin + n * this.cos]; }
  solid(...pts) { const r = pts.map((p) => this.world(...p)); if (area(r) < 0) r.reverse(); this.col.add([r]); }
  rect(x0, n0, x1, n1) { this.solid([x0, n0], [x1, n0], [x1, n1], [x0, n1]); }
  circle(x, n, r) { this.solid(...Array.from({ length: 12 }, (_, i) => [x + Math.cos((i * Math.PI) / 6) * r, n + Math.sin((i * Math.PI) / 6) * r])); }
  at(x, y, n, r = 0) { return new THREE.Matrix4().makeRotationY(r).setPosition(x, y, -n); }
  add(geo, matrix, col, mat, uv = null) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(matrix); const p = g.attributes.position, q = g.attributes.normal, b = (this.b[mat] ??= new Buffer()), t = TILE[mat] || 1; let wrap = 1; if (uv === 'round') { geo.computeBoundingBox(); wrap = Math.max(1, Math.round((geo.boundingBox.max.x * 6.2832) / t)); }
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.abs(q.getX(i)), c = Math.abs(q.getY(i)), d = Math.abs(q.getZ(i)), up = c > a && c > d; if (uv === 'round') { const w = g.attributes.uv; b.v(x, y, z, q.getX(i), q.getY(i), q.getZ(i), col, w.getX(i) * wrap, y / t); continue; } if (uv) { const w = g.attributes.uv; b.v(x, y, z, q.getX(i), q.getY(i), q.getZ(i), col, w.getX(i) * uv[0], w.getY(i) * uv[1]); continue; } b.v(x, y, z, q.getX(i), q.getY(i), q.getZ(i), col, (up ? x : a > d ? z : x) / t, (up ? z : y) / t); }
    g.dispose(); geo.dispose?.();
  }
  /** صندوق بحدوده: من (x0,n0) إلى (x1,n1) ومن ارتفاع y0 إلى y1 */
  block(x0, n0, x1, n1, y0, y1, col = PALETTE.mud, mat = 'mud', hit = false) { this.add(new THREE.BoxGeometry(x1 - x0, y1 - y0, n1 - n0), this.at((x0 + x1) / 2, (y0 + y1) / 2, (n0 + n1) / 2), col, mat); if (hit) this.rect(x0, n0, x1, n1); }
  box(x, n, w, d, h, y, col, mat, r = 0) { this.add(new THREE.BoxGeometry(w, h, d), this.at(x, y + h / 2, n, r), col, mat); }
  cyl(x, n, r1, r2, h, y, col, mat, seg = 16) { this.add(new THREE.CylinderGeometry(r2, r1, h, seg), this.at(x, y + h / 2, n), col, mat, 'round'); }
  lathe(x, n, pts, y, col, mat, seg = this.seg, start = 0, len = Math.PI * 2) { this.add(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), seg, start, len), this.at(x, y, n), col, mat, 'round'); }
  dome(x, n, r, h, y, col = PALETTE.pink, seg = this.seg) { const k = this.q === 'desktop' ? 14 : 9; this.lathe(x, n, Array.from({ length: k + 1 }, (_, i) => { const a = ((i / k) * Math.PI) / 2; return [Math.max(0.001, Math.cos(a) * r), Math.sin(a) * h]; }), y, col, 'plaster', seg); }
  basis(a, b) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [L, new THREE.Vector3((b[0] - a[0]) / L, 0, -(b[1] - a[1]) / L)]; }
  /** جدار مائل السمك: أعرض من تحت */
  wall(a, b, h, base, top, col = PALETTE.mud, mat = 'mud', hit = true) {
    const [L, z] = this.basis(a, b), x = new THREE.Vector3().crossVectors(Y, z), s = new THREE.Shape([[-base / 2, 0], [base / 2, 0], [top / 2, h], [-top / 2, h]].map((p) => new THREE.Vector2(...p)));
    this.add(new THREE.ExtrudeGeometry(s, { depth: L, bevelEnabled: false }), new THREE.Matrix4().makeBasis(x, Y, z).setPosition(a[0], 0, -a[1]), col, mat);
    if (hit) { const ox = (x.x * base) / 2, on = (-x.z * base) / 2; this.solid([a[0] - ox, a[1] - on], [b[0] - ox, b[1] - on], [b[0] + ox, b[1] + on], [a[0] + ox, a[1] + on]); }
  }
  /** شرفات مدرجة مدببة كما في صور السور */
  merlons(a, b, y, { w = 0.95, h = 0.75, gap = 0.5, th = 0.4, col = PALETTE.mud, mat = 'mud' } = {}) {
    const [L, x] = this.basis(a, b), z = new THREE.Vector3().crossVectors(x, Y), n = Math.max(1, Math.floor(L / (w + gap))), step = L / n;
    const prof = this.q === 'desktop' ? [[-0.5, 0], [0.5, 0], [0.5, 0.35], [0.3, 0.35], [0.3, 0.68], [0.12, 0.68], [0, 1], [-0.12, 0.68], [-0.3, 0.68], [-0.3, 0.35], [-0.5, 0.35]] : [[-0.5, 0], [0.5, 0], [0.5, 0.3], [0, 1], [-0.5, 0.3]];
    const sh = new THREE.Shape(prof.map((p) => new THREE.Vector2(p[0] * w, p[1] * h)));
    for (let i = 0; i < n; i++) { const t = (i + 0.5) * step; this.add(new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: false }).translate(0, 0, -th / 2), new THREE.Matrix4().makeBasis(x, Y, z).setPosition(a[0] + x.x * t, y, -a[1] + x.z * t), col, mat); }
  }
  /** صف عقود. radius>0 يضع تحتها أعمدة دائرية، وغير ذلك دعامات مربعة */
  arcade(a, b, { lobed = () => false, h, bays, w, spring, th = 0.7, y = 0, radius = 0, pointed = true, col = PALETTE.lime, mat = 'plaster', hit = true, ends = true }) {
    const [L, x] = this.basis(a, b), z = new THREE.Vector3().crossVectors(x, Y), st = L / bays, y0 = radius ? spring - 0.35 : 0, s = new THREE.Shape(); s.moveTo(0, y0);
    for (let i = 0; i < bays; i++) { const c = (i + 0.5) * st; s.lineTo(c - w / 2, y0); s.lineTo(c - w / 2, spring); if (lobed(i)) { const m = 9, P = (t) => { const e = Math.PI * (1 - t), q = Math.pow(Math.abs(Math.sin(e)), 0.9); return [c + Math.cos(e) * (w / 2), spring + q * w * 0.62]; }; for (let j = 0; j < m; j++) { const p = P(j / m), q = P((j + 1) / m), dx = q[0] - p[0], dy = q[1] - p[1], L2 = Math.hypot(dx, dy); s.quadraticCurveTo((p[0] + q[0]) / 2 - (dy / L2) * w * 0.12, (p[1] + q[1]) / 2 + (dx / L2) * w * 0.12, q[0], q[1]); } } else if (pointed) { s.quadraticCurveTo(c - w / 2, spring + w * 0.4, c, spring + w * 0.62); s.quadraticCurveTo(c + w / 2, spring + w * 0.4, c + w / 2, spring); } else s.absarc(c, spring, w / 2, Math.PI, 0, true); s.lineTo(c + w / 2, y0); }
    s.lineTo(L, y0); s.lineTo(L, h); s.lineTo(0, h); s.closePath();
    this.add(new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false, curveSegments: this.q === 'desktop' ? 10 : 5 }).translate(0, 0, -th / 2), new THREE.Matrix4().makeBasis(x, Y, z).setPosition(a[0], y, -a[1]), col, mat);
    if (!hit && !radius) return;
    for (let i = ends ? 0 : 1; i <= bays - (ends ? 0 : 1); i++) { const t = i * st, px = a[0] + x.x * t, pn = a[1] - x.z * t; if (radius) { this.cyl(px, pn, radius, radius * 0.94, spring - 0.6, y, col, mat, this.q === 'desktop' ? 20 : 12); this.cyl(px, pn, radius * 1.1, radius * 1.25, 0.3, y + spring - 0.62, col, mat, this.q === 'desktop' ? 20 : 12); } if (hit) this.circle(px, pn, radius || Math.min(0.6, (st - w) / 2)); }
  }
  /** فتحة مقوسة غائرة بإطار جصي. الدوران r: صفر يواجه الشرق أو الغرب (سمكها على x) */
  archPanel(x, n, y, w, h, r = 0, { fill = PALETTE.dark, mat = 'plain', frame = PALETTE.lime, out = 0.06 } = {}) {
    const sh = (e) => { const s = new THREE.Shape(), a = w / 2 + e, sp = h - w * 0.62; s.moveTo(-a, -e); s.lineTo(-a, sp); s.quadraticCurveTo(-a, h - w * 0.2 + e, 0, h + e); s.quadraticCurveTo(a, h - w * 0.2 + e, a, sp); s.lineTo(a, -e); s.closePath(); return s; }, M = this.at(x, y, n, r + Math.PI / 2), o = { bevelEnabled: false, curveSegments: 6 };
    if (frame) { const f = sh(0.16); f.holes.push(new THREE.Path(sh(0).getPoints(6))); this.add(new THREE.ExtrudeGeometry(f, { ...o, depth: out * 3 }).translate(0, 0, -out * 1.5), M, frame, 'plaster'); } this.add(new THREE.ExtrudeGeometry(sh(0), { ...o, depth: out * 2 }).translate(0, 0, -out), M, fill, mat);
  }
  /** باب حساوي بمصراعين: إطار، وخشم في الوسط، ومسامير مقببة، وأشرطة ووريدات محفورة. r مثل archPanel */
  door(x, n, w, h, r = 0, { y = 0, rich = true } = {}) {
    const c = Math.cos(r), s = Math.sin(r), put = (u, v, d, bw, bh, bd, col, mat = 'wood') => this.box(x + d * c - u * s, n + d * s + u * c, bd, bw, bh, y + v, col, mat, r), W = PALETTE.wood, K = PALETTE.woodDark, hi = this.q === 'desktop';
    put(0, 0, 0, w, h, 0.1, W); for (const u of [-1, 1]) put(u * (w / 2 + 0.07), 0, 0, 0.16, h + 0.16, 0.2, K); put(0, h, 0, w + 0.3, 0.18, 0.2, K);
    if (rich) put(0, 0.02, 0, 0.14, h, 0.24, K); const rows = rich ? 4 : 3, cols = Math.max(2, Math.round(w / (hi ? 0.22 : 0.42)));
    for (let i = 0; i < rows; i++) { const v = h * (0.1 + (0.8 * i) / (rows - 1)); put(0, v - 0.07, 0, w, 0.14, 0.15, K); for (let j = 0; j < cols; j++) { const u = -w / 2 + ((j + 0.5) * w) / cols; if (rich && Math.abs(u) < 0.1) continue; put(u, v - 0.03, 0, 0.065, 0.065, 0.22, PALETTE.iron, 'plain'); } }
    if (rich) for (const u of [-w / 4, w / 4]) for (let i = 0; i < rows - 1; i++) { const v = h * (0.1 + (0.8 * (i + 0.5)) / (rows - 1)), q = Math.min(0.2, w * 0.16); for (const a of hi ? [0, Math.PI / 4] : [0]) { const g = new THREE.BoxGeometry(0.15 + a * 0.02, q * 1.5, q * 1.5).rotateX(a); this.add(g, this.at(x - u * s, y + v, n + u * c, r), a ? W : K, 'wood'); } }
  }
  finish() { for (const [k, b] of Object.entries(this.b)) { const o = new THREE.Mesh(b.geometry(), this.m[k]); o.name = k; o.castShadow = k !== 'glow' && k !== 'earth'; o.receiveShadow = k !== 'glow'; this.group.add(o); } this.b = {}; return this.group; }
}
