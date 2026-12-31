// نخيل بنسختين: قريبة مفصلة وبعيدة مبسطة، على مربعات 60م
import * as THREE from 'three';
import { Buffer, color } from './kit.js';
import { frond } from './textures.js';
import { hash } from './noise.js';
export function palmGeometry(near) {
  const b = new Buffer(), H = 7, S = near ? 7 : 3, R = near ? 10 : 1, U = 0.93, bark = color(0xa88660), dark = color(0x7d6040), date = color(0xb0651f), green = [0x7fa03f, 0x5c8a35, 0x95b04c].map(color), dry = color(0xab9257);
  const bend = (y) => 0.25 * (y / H) ** 2, rad = (i, k) => (0.27 - (0.09 * i) / R) * (near && k ? 1.2 : 1);
  for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const y1 = (i * H) / R, y2 = ((i + 1) * H) / R, a = (j / S) * 6.2832, c = ((j + 1) / S) * 6.2832, v = (y, r, t, k) => b.v(bend(y) + Math.cos(t) * r, y, Math.sin(t) * r, Math.cos(t), 0.1, Math.sin(t), k, U, 0.5), r1 = rad(i, 0), r2 = rad(i + 1, 1); v(y1, r1, a, dark); v(y2, r2, a, bark); v(y2, r2, c, bark); v(y1, r1, a, dark); v(y2, r2, c, bark); v(y1, r1, c, dark); }
  const n = near ? 24 : 12, seg = near ? 4 : 2, X = bend(H);
  for (let k = 0; k < n; k++) {
    const t = k % 3, a = k * 2.39996, c = Math.cos(a), s = Math.sin(a), L = [2.9, 3.6, 3.3][t], w = near ? 0.62 : 0.85, col = near && k > 20 ? dry : green[k % 3], pts = [[0.1, H]]; let th = [1.25, 0.75, 0.15][t], r = 0.1, y = H;
    for (let i = 0; i < seg; i++) { r += (Math.cos(th) * L) / seg; y += (Math.sin(th) * L) / seg; th -= [1.5, 1.7, 1.35][t] / seg; pts.push([r, y]); }
    for (let i = 0; i < seg; i++) for (const d of [-1, 1]) { const V = (q, o, v) => b.v(X + c * q[0] - s * o * w, q[1] - Math.abs(o) * 0.16, s * q[0] + c * o * w, c * 0.35, 0.85, s * 0.35, col, 0.375 + o * 0.34, v), p = pts[i], q = pts[i + 1], u = i / seg, v = (i + 1) / seg; V(p, 0, u); V(q, 0, v); V(q, d, v); V(p, 0, u); V(q, d, v); V(p, d, u); }
  }
  return b.geometry();
}
/** عذوق بيضاء تتلون حسب مرحلة النضج */
function bunchGeometry() { const b = new Buffer(), W = color(0xffffff), S = color(0xd8b45a), X = 0.25; for (let k = 0; k < 6; k++) { const a = k * 1.047 + 0.4, put = (g, c) => { const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position, m = q.attributes.normal; for (let i = 0; i < p.count; i++) b.v(p.getX(i), p.getY(i), p.getZ(i), m.getX(i), m.getY(i), m.getZ(i), c, 0.93, 0.5); }, x = X + Math.cos(a) * 0.62, z = Math.sin(a) * 0.62; put(new THREE.CylinderGeometry(0.018, 0.025, 0.7, 4).rotateZ(-0.9).rotateY(-a).translate(X + Math.cos(a) * 0.35, 6.98, Math.sin(a) * 0.35), S); for (let i = 0; i < 20; i++) { const q = i / 20, rr = 0.15 * Math.sin(Math.PI * (0.25 + q * 0.7)); put(new THREE.OctahedronGeometry(0.052, 0).scale(1, 1.45, 1).rotateY(i).translate(x + Math.cos(i * 2.4) * rr, 6.82 - q * 0.62, z + Math.sin(i * 2.4) * rr), W); } } return b.geometry(); }
/** ألوان المراحل: الكمري أخضر (Shawati)، وبداية التلون بالأصفر أو الأحمر (اليوم وسعوديبيديا)، والتمر بني */
export const STAGES = { kimri: { name: 'كمري', color: 0x7fa83a }, khalal: { name: 'خلال', color: 0xf0c02e }, rutab: { name: 'رطب', color: 0xb8702a }, tamr: { name: 'تمر', color: 0x5a2f18 } };
/** points: [[شرق، شمال، { size, stage, base }]...]. ترجع { group, update(x,z,t) } */
/** النخلة الواقعية (نموذج اللعبة): أجزاء { geometry, material } بارتفاع جذع 7م. تُضبط قبل بناء الموقع. */
let MODEL = null;
export function setPalmModel(scene) {
  if (!scene) { MODEL = null; return; }
  scene.updateMatrixWorld(true);
  const parts = [], box = new THREE.Box3();
  scene.traverse((o) => { if (o.isMesh) { const g = o.geometry.clone().applyMatrix4(o.matrixWorld); g.computeBoundingBox(); box.union(g.boundingBox); parts.push({ geometry: g, material: o.material }); } });
  if (!parts.length) { MODEL = null; return; }
  // the model's trunk is about 74% of its height; scale so the crown starts where the pack's trunk ends (7 m)
  const k = 9.45 / (box.max.y - box.min.y);
  for (const p of parts) { p.geometry.translate(0, -box.min.y, 0); p.geometry.scale(k, k, k); p.geometry.computeBoundingSphere(); }
  MODEL = parts;
}
/** points: [[شرق، شمال، { size, stage, base }]...]. ترجع { group, update(x,z,t) } */
export function createPalms(points, { quality = 'mobile' } = {}) {
  const group = new THREE.Group(), cells = new Map(), size = 60, far = MODEL ? (quality === 'desktop' ? 115 : 62) : quality === 'desktop' ? 78 : 42, list = []; group.name = 'palms'; if (!points.length) return { group, update() {} };
  for (const p of points) { const k = Math.floor(p[0] / size) + ',' + Math.floor(p[1] / size); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(p); }
  const tint = new THREE.Color(), mat = new THREE.MeshLambertMaterial({ map: frond(quality === 'desktop' ? 256 : 128), vertexColors: true, alphaTest: 0.45, side: THREE.DoubleSide }), time = { value: 0 }, o = new THREE.Object3D();
  mat.onBeforeCompile = (s) => { s.uniforms.uT = time; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat w = smoothstep(3.0, 9.0, position.y);\ntransformed.x += (sin(uT * 1.1 + instanceMatrix[3].x) * 0.14 + sin(uT * 2.7 + position.z * 2.0) * 0.05) * w;\ntransformed.y += sin(uT * 2.1 + position.x * 1.7 + instanceMatrix[3].z) * 0.05 * w;\n#endif'); };
  // near: the realistic model when it is loaded, else the pack's detailed palm; far: the simple palm; then the date bunches
  const nearParts = MODEL ? MODEL.map((q) => [q.geometry, q.material]) : [[palmGeometry(true), mat]];
  const farG = palmGeometry(false), bunchG = bunchGeometry(), ownG = [farG, bunchG, ...(MODEL ? [] : [nearParts[0][0]])];
  for (const [k, l] of cells) {
    const [i, j] = k.split(',').map(Number);
    const near = nearParts.map(([g, m]) => new THREE.InstancedMesh(g, m, l.length)), farM = new THREE.InstancedMesh(farG, mat, l.length), bunch = new THREE.InstancedMesh(bunchG, mat, l.length);
    l.forEach((p, q) => {
      const h = hash(Math.round(p[0] * 311 + p[1] * 173)), w = 0.85 + hash(Math.round(p[0] * 97 - p[1] * 211)) * 0.3; const P = p[2] || {}, z = P.size;
      o.position.set(p[0], P.base || 0, -p[1]); o.rotation.y = h * 6.28; if (z) o.scale.set(Math.min(1, 0.55 + z * 0.4) * w, z, Math.min(1, 0.55 + z * 0.4) * w); else o.scale.set(w, 0.65 + h * 0.7, w);
      if (MODEL) { const y = o.scale.y; o.scale.set(Math.max(0.8, Math.min(1.1, y)) * w, y, Math.max(0.8, Math.min(1.1, y)) * w); }
      o.updateMatrix(); for (const m of near) m.setMatrixAt(q, o.matrix); farM.setMatrixAt(q, o.matrix);
      // the model carries its own dates: the pack's coloured bunches stay only on palms that show a ripening stage
      if (P.stage === null || (MODEL && !P.stage)) o.scale.setScalar(0.0001); else if (z) { const b = Math.max(0.85, z); o.scale.set(Math.max(0.75, w * 0.9), b, Math.max(0.75, w * 0.9)); o.position.y += 7 * z - 7 * b + 0.05; }
      o.updateMatrix(); bunch.setMatrixAt(q, o.matrix); bunch.setColorAt(q, tint.set(STAGES[P.stage]?.color ?? (h > 0.5 ? 0xb0651f : 0x7a4320)));
    });
    for (const m of near) { m.castShadow = true; m.receiveShadow = !!MODEL; m.visible = false; }
    for (const m of [...near, farM, bunch]) m.computeBoundingSphere?.(); // per-cell culling
    bunch.visible = false; group.add(...near, farM, bunch); list.push({ x: (i + 0.5) * size, z: -(j + 0.5) * size, near: [...near, bunch], farM });
  }
  return { group, ownG, update(x, z, t = 0) { time.value = t; for (const c of list) { const n = Math.hypot(c.x - x, c.z - z) < far; for (const m of c.near) m.visible = n; c.farM.visible = !n; } } };
}
