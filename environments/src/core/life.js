// الحياة والحركة: ماء، غبار، طيور، قماش. كلها تتحدث من update(x, z, t)
import * as THREE from 'three';
import { waves } from './textures.js';
import { Buffer, color } from './kit.js';
import { rng } from './noise.js';
/** ماء يلمع ويجري. speed بالمتر في الثانية تقريبًا */
export function createWater({ tint = 0x3f979a, flow = [0.02, 0.05] } = {}) { const n = waves(128), material = new THREE.MeshPhongMaterial({ color: tint, specular: 0xffe7b8, shininess: 90, normalMap: n, normalScale: new THREE.Vector2(0.7, 0.7), side: THREE.DoubleSide }); material.name = 'water'; material.onBeforeRender = () => {}; return { material, update: (t) => n.offset.set((t * flow[0]) % 1, (t * flow[1]) % 1) }; }
function dot() { const n = 16, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const r = Math.hypot((i % n) - 7.5, Math.floor(i / n) - 7.5) / 7.5; d.set([255, 255, 255, Math.max(0, 1 - r) * 255], i * 4); } const t = new THREE.DataTexture(d, n, n); t.needsUpdate = true; return t; }
/** غبار خفيف حول الكاميرا */
export function createDust(quality) {
  const N = quality === 'desktop' ? 420 : 160, r = rng(11), B = 26, p = new Float32Array(N * 3), s = Array.from({ length: N }, () => [r() * B, r() * 7, r() * B, r()]), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffe9bf, size: 0.035, map: dot(), transparent: true, opacity: 0.55, depthWrite: false })); m.frustumCulled = false; m.name = 'dust'; const w = (v) => ((v % B) + B) % B - B / 2;
  return { group: m, update(x, z, t) { s.forEach((q, i) => { p[i * 3] = x + w(q[0] + t * (0.25 + q[3] * 0.3) - x); p[i * 3 + 1] = 0.2 + q[1] + Math.sin(t * 0.4 + q[3] * 20) * 0.3; p[i * 3 + 2] = z + w(q[2] + t * 0.12 - z); }); g.attributes.position.needsUpdate = true; } };
}
/**
 * طيور. الأنواع من سجل طيور الأحساء (birdsofsaudiarabia.com): القمري الأوروبي للسرب الطائر، والعصفور الدوري على الأرض
 * flock: { center:[x,z], radius, height, count }, ground: { points:[[x,z]], count }
 */
export function createBirds({ flock, ground }) {
  const group = new THREE.Group(), parts = []; group.name = 'birds'; const o = new THREE.Object3D(), mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const body = (c, back, s) => { const b = new Buffer(), put = (g, k) => { const q = g.toNonIndexed(), p = q.attributes.position, n = q.attributes.normal; for (let i = 0; i < p.count; i++) b.v(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), k); }; put(new THREE.SphereGeometry(0.075, 8, 6).scale(0.8, 0.85, 1.9), c); put(new THREE.SphereGeometry(0.045, 7, 5).translate(0, 0.045, 0.14), back); put(new THREE.ConeGeometry(0.012, 0.04, 4).rotateX(Math.PI / 2).translate(0, 0.04, 0.2), color(0x3a332c)); put(new THREE.BoxGeometry(0.06, 0.012, 0.16).translate(0, 0, -0.19), back); return b.geometry().scale(s, s, s); };
  const wing = (c, d, s) => { const b = new Buffer(); for (const [x, z] of [[0, 0.07], [d * 0.24, 0.02], [d * 0.2, -0.08], [0, 0.07], [d * 0.2, -0.08], [0, -0.09]]) b.v(x, 0, z, 0, 1, 0, c); return b.geometry().scale(s, s, s); };
  const make = (n, c1, c2, s) => { const m = [body(color(c1), color(c2), s), wing(color(c2), 1, s), wing(color(c2), -1, s)].map((g) => new THREE.InstancedMesh(g, mat, n)); m.forEach((x) => { x.frustumCulled = false; group.add(x); }); return m; };
  const set = (m, i, x, y, z, yaw, flap, roll = 0) => { o.rotation.set(0, yaw, roll, 'YXZ'); o.position.set(x, y, z); o.updateMatrix(); m[0].setMatrixAt(i, o.matrix); for (const [k, d] of [[1, 1], [2, -1]]) { o.rotation.set(0, yaw, roll + flap * d, 'YXZ'); o.updateMatrix(); m[k].setMatrixAt(i, o.matrix); } };
  if (flock) { const m = make(flock.count, flock.colors?.[0] ?? 0xc9a99a, flock.colors?.[1] ?? 0x8a6a50, flock.size ?? 1.5), r = rng(5), s = Array.from({ length: flock.count }, () => [r() * 5 - 2.5, r() * 2.4, r() * 6, r() * 6]); parts.push((x, z, t) => { s.forEach((q, i) => { const a = t * 0.2 - q[2] * 0.03, R = flock.radius * (1 + 0.2 * Math.sin(t * 0.13)) + q[0]; set(m, i, flock.center[0] + Math.cos(a) * R, flock.height + q[1] + Math.sin(t * 0.5 + q[3]) * 1.2, flock.center[1] - Math.sin(a) * R, a + Math.PI, Math.sin(t * 11 + q[3]) * 0.75, -0.25); }); }); }
  if (ground) { const m = make(ground.count, 0xb99c78, 0x7a5638, 0.95), r = rng(9), s = Array.from({ length: ground.count }, (_, i) => { const p = ground.points[i % ground.points.length]; return { x: p[0] + r() * 3 - 1.5, z: p[1] + r() * 3 - 1.5, yaw: r() * 6, k: r() * 6, up: 0 }; }); let last = 0; parts.push((x, z, t) => { const dt = Math.min(0.1, Math.max(0, t - last)); last = t; s.forEach((b, i) => { const near = Math.hypot(b.x - x, b.z - z) < 4; b.up = Math.max(0, Math.min(1, b.up + (near ? dt * 1.6 : -dt * 0.35))); const hop = Math.max(0, Math.sin(t * 5 + b.k * 3)) * (Math.sin(t * 0.7 + b.k) > 0.3 ? 0.05 : 0); set(m, i, b.x + Math.sin(b.k) * b.up * 5, 0.08 + hop + b.up * 4.5, b.z + Math.cos(b.k) * b.up * 5, b.yaw + Math.sin(t * 0.6 + b.k) * 0.8, b.up > 0.02 ? Math.sin(t * 20 + b.k) * 0.8 : -1.35); }); }); }
  return { group, update(x, z, t) { for (const p of parts) p(x, z, t); for (const c of group.children) c.instanceMatrix.needsUpdate = true; } };
}
/** قطع قماش معلقة تتحرك مع الهواء. items: [{ position:[x,y,z], yaw, w, h, color, trim }] */
export function createCloth(items) {
  const group = new THREE.Group(), U = 8, V = 8; group.name = 'cloth'; const list = items.map((it, q) => { const g = new THREE.PlaneGeometry(it.w, it.h, U, V).translate(0, -it.h / 2, 0), c = color(it.color), k = color(it.trim ?? it.color), a = []; for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) { const e = i === 0 || i === U || (j < 2 && Math.abs(i - U / 2) < 2) ? k : c; a.push(e.r, e.g, e.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(a, 3)); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.position.set(...it.position); m.rotation.y = it.yaw || 0; m.castShadow = true; group.add(m); return { g, b: g.attributes.position.array.slice(), h: it.h, q }; });
  let n = 0; return { group, update(t) { if (n++ % 2) return; for (const { g, b, h, q } of list) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const d = -b[i * 3 + 1] / h; p.setZ(i, Math.sin(b[i * 3] * 5) * 0.06 + Math.sin(t * 1.7 + b[i * 3] * 2.2 + q * 1.3 + d * 2.5) * 0.13 * d); } p.needsUpdate = true; g.computeVertexNormals(); } } };
}
