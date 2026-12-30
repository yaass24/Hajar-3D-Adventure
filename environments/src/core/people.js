// طاقم هجر: شخصيات مبنية بالكود بلبس حساوي. الوجه باتجاه +z، والارتفاع نحو 1.7م
// الألوان مطابقة لشاشة «طاقم هجر» في اللعبة، والمجسمات بديل مؤقت: مرّر createCharacter لاستخدام مجسمات اللعبة نفسها.
// اللبس حسب وصف فريق اللعبة. شكل البشت (مفتوح من الأمام وحوافه زري) من سعوديبيديا والشرق الأوسط
import * as THREE from 'three';
import { Buffer, color } from './kit.js';
const SKIN = [0xd09a70, 0xbd8259, 0xdcab84].map(color), EYE = color(0x2b1d15), WHITE = color(0xfaf5ea), BLACK = color(0x1c1a1b), GOLD = color(0xe3b34a), GREY = color(0xeeeae2), RED = color(0xc4232a), RED2 = color(0xd9484a), LEATHER = color(0x5b3a24);
/** سطح من دالة: يحسب الاتجاهات ويلوّن كل مربع، فيسمح بنقشة الشماغ بلا صورة */
function surf(b, f, nu, nv, col) { const e = 1e-3, N = (u, v) => { const p = f(u, v), a = f(u + e, v), c = f(u, v + e), x = a.map((q, i) => q - p[i]), y = c.map((q, i) => q - p[i]), n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = Math.hypot(...n) || 1; return [p, n.map((q) => q / l)]; }; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const c = typeof col === 'function' ? col(i, j) : col, q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]]; for (const [m, n] of q) { const [p, r] = N(m / nu, n / nv); b.v(...p, ...r, c); } } }
const put = (b, g, c) => { const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position, n = q.attributes.normal; for (let i = 0; i < p.count; i++) b.v(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), c); };
const lerp = (a, x) => { const t = Math.min(0.9999, Math.max(0, x)) * (a.length - 1), i = Math.floor(t); return a[i] + (a[i + 1] - a[i]) * (t - i); };
/** ثوب أو عباية: أنصاف أقطار من الأسفل للأعلى، مع طيات. open = زاوية الفتحة الأمامية */
const robe = (b, rs, y0, y1, c, { open = 0, folds = 0.06, seg = 20, depth = 0.74, trim } = {}) => surf(b, (u, v) => { const a = open / 2 + u * (Math.PI * 2 - open), k = 1 - v, r = lerp(rs, v) * (1 + Math.sin(a * 9) * folds * k + Math.sin(a * 5 + 1) * folds * 0.6 * k); return [Math.sin(a) * r, y0 + (y1 - y0) * v, Math.cos(a) * r * depth]; }, seg, 7, trim ? (i, j) => (i === 0 || i === seg - 1 || (j === 6 && (i < 3 || i > seg - 4)) ? trim : c) : c);
export const ROLES = {
  grandfather: { name: 'الجد', thobe: 0xf6efe0, bisht: 0x5f3319, head: 'ghutra', beard: GREY, staff: true, stoop: 0.1, h: 0.97, skin: 0 },
  guide: { name: 'المرشد', thobe: 0xfaf5ea, bisht: 0xc19a5e, head: 'shemagh', beard: BLACK, skin: 2 },
  farmer: { name: 'المزارع', thobe: 0xf6f1e6, izar: 0x21469a, head: 'shemagh', beard: BLACK, skin: 1 },
  worker: { name: 'العامل', thobe: 0xf6f1e6, apron: 0x74431f, head: 'ghutra', beard: BLACK, skin: 1 },
  nukhatha: { name: 'النوخذة', thobe: 0xf6f1e6, izar: 0x21469a, head: 'turban', beard: BLACK, skin: 1 },
  woman: { name: 'امرأة', abaya: 0x1d1b20, head: 'hijab', hijab: 0x24222a, h: 0.95, skin: 2 },
};
/** يبني شخصية. ترجع { group, update(t), role } */
export function createPerson(role, { pose = 'idle', seed = 0, quality = 'mobile' } = {}) {
  const R = ROLES[role], b = new Buffer(), hd = new Buffer(), skin = SKIN[R.skin], main = color(R.abaya ?? R.thobe ?? R.torso), seg = quality === 'desktop' ? 28 : 18, sit = pose === 'sit', y0 = 0.04;
  const top = sit ? 0.86 : 1.4, sh = 0.225;
  if (sit) { robe(b, [0.5, 0.47, 0.33, 0.24, 0.215, 0.21, 0.09], y0, top, main, { seg, depth: 0.9 }); for (const s of [-1, 1]) put(b, new THREE.SphereGeometry(0.15, 10, 7).scale(1.7, 0.75, 1).rotateY(s * 0.5).translate(s * 0.24, 0.15, 0.24), main); }
  else robe(b, R.abaya ? [0.33, 0.29, 0.26, 0.24, 0.23, 0.235, 0.09] : [0.25, 0.225, 0.205, 0.195, 0.205, 0.225, 0.08], y0 + 0.02, top, main, R.abaya ? { seg, open: 0.02, trim: GOLD } : { seg });
  if (R.izar && !sit) robe(b, [0.246, 0.232, 0.22, 0.212], 0.2, 0.8, color(R.izar), { seg, folds: 0.05 }); // إزار أزرق فوق الثوب، وطرف الثوب ظاهر تحته
  if (!sit) for (const s of [-1, 1]) put(b, new THREE.BoxGeometry(0.09, 0.05, 0.24).translate(s * 0.09, 0.025, 0.05), LEATHER);
  if (R.bisht) robe(b, sit ? [0.55, 0.5, 0.36, 0.28, 0.25, 0.24, 0.12] : [0.34, 0.31, 0.29, 0.275, 0.27, 0.265, 0.12], y0, top + 0.02, color(R.bisht), { open: 1.05, seg, trim: GOLD, depth: 0.82 });
  if (R.apron) { surf(b, (u, v) => { const a = (u - 0.5) * 2.1, r = 0.235 - v * 0.012; return [Math.sin(a) * r, 0.42 + v * 0.75, Math.cos(a) * r * 0.8 + 0.012]; }, 8, 3, color(R.apron)); put(b, new THREE.TorusGeometry(0.215, 0.013, 5, 18).rotateX(Math.PI / 2).scale(1, 1, 0.78).translate(0, 0.98, 0), color(R.apron)); }
  if (!R.abaya) for (let i = 0; i < 4; i++) put(b, new THREE.SphereGeometry(0.009, 5, 4).translate(0, top - 0.08 - i * 0.07, 0.165), GOLD);
  // الرأس، مركزه عند الصفر
  put(hd, new THREE.CylinderGeometry(0.052, 0.06, 0.12, 10).translate(0, -0.13, -0.005), skin); put(hd, new THREE.SphereGeometry(0.1, 16, 12).scale(0.9, 1.18, 1), skin); put(hd, new THREE.ConeGeometry(0.017, 0.045, 5).rotateX(-0.25).translate(0, -0.005, 0.104), skin);
  for (const s of [-1, 1]) { put(hd, new THREE.SphereGeometry(0.0125, 7, 5).translate(s * 0.034, 0.02, 0.09), EYE); put(hd, new THREE.BoxGeometry(0.034, 0.007, 0.01).rotateZ(-s * 0.12).translate(s * 0.034, 0.045, 0.093), R.beard === GREY ? GREY : EYE); }
  if (R.beard) { const c = R.beard === GREY ? GREY : color(0x3a2a20); surf(hd, (u, v) => { const a = (u - 0.5) * 2.7, r = 0.098 + Math.cos(a * 0.9) * 0.008; return [Math.sin(a) * r * 0.92, -0.052 - 0.012 * Math.cos(a * 1.1) - v * (c === GREY ? 0.14 : 0.055) * (0.5 + 0.5 * Math.cos(a)), Math.cos(a) * r * (1.02 - v * 0.18)]; }, 10, 3, c); put(hd, new THREE.BoxGeometry(0.056, 0.009, 0.012).translate(0, -0.036, 0.098), c); put(hd, new THREE.BoxGeometry(0.03, 0.007, 0.01).translate(0, -0.051, 0.097), color(0x9a5a4a)); }
  else put(hd, new THREE.BoxGeometry(0.032, 0.008, 0.01).translate(0, -0.05, 0.093), color(0x9a5a4a));
  const drape = (len, col) => { surf(hd, (u, v) => { const a = u * Math.PI * 2, t = v * Math.PI * 0.5; return [Math.sin(a) * Math.cos(t) * 0.112, 0.045 + Math.sin(t) * 0.105, Math.cos(a) * Math.cos(t) * 0.12 - 0.006]; }, seg, 5, col); surf(hd, (u, v) => { const a = 0.78 + u * (Math.PI * 2 - 1.56), r = 0.112 + v * 0.085 + Math.sin(a * 8) * 0.008 * v; return [Math.sin(a) * r * (1 + v * 0.35), 0.05 - v * len, Math.cos(a) * r - 0.006 - v * 0.012]; }, seg, 6, col); };
  if (R.head === 'ghutra' || R.head === 'shemagh') { drape(0.3, R.head === 'shemagh' ? (i, j) => ((i + j) % 2 ? RED : RED2) : WHITE); for (const y of [0.075, 0.096]) put(hd, new THREE.TorusGeometry(0.112, 0.0105, 6, 20).rotateX(Math.PI / 2).scale(1, 1, 1.06).translate(0, y, -0.006), BLACK); }
  if (R.head === 'turban') for (let i = 0; i < 4; i++) put(hd, new THREE.TorusGeometry(0.098 - i * 0.012, 0.028, 7, 18).rotateX(Math.PI / 2 + (i % 2 ? 0.14 : -0.14)).translate(0, 0.06 + i * 0.024, -0.005), i > 1 ? RED : WHITE); if (R.head === 'turban') put(hd, new THREE.SphereGeometry(0.08, 10, 7).translate(0, 0.095, -0.005), RED);
  if (R.head === 'hijab') { const c = color(R.hijab); surf(hd, (u, v) => { const a = 0.62 + u * (Math.PI * 2 - 1.24), t = -1.2 + v * 2.77; return [Math.sin(a) * Math.cos(t) * 0.116, Math.sin(t) * 0.136, Math.cos(a) * Math.cos(t) * 0.122 - 0.006]; }, seg, 10, c); put(hd, new THREE.TorusGeometry(0.09, 0.016, 7, 22).scale(0.84, 1.14, 1).translate(0, -0.002, 0.066), c); surf(hd, (u, v) => { const a = u * Math.PI * 2, r = 0.075 + v * 0.17; return [Math.sin(a) * r, -0.1 - v * 0.2, Math.cos(a) * r * 0.85 + 0.005]; }, seg, 4, c); }
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), mesh = (q) => { const m = new THREE.Mesh(q.geometry(), mat); m.castShadow = true; m.receiveShadow = true; return m; }, group = new THREE.Group(), inner = new THREE.Group(), head = mesh(hd), sleeve = R.bisht ? color(R.bisht) : main;
  head.position.set(0, top + 0.17, 0.01); inner.add(mesh(b), head); const arms = [-1, 1].map((s) => { const a = new Buffer(); put(a, new THREE.CylinderGeometry(0.062, R.bisht || R.abaya ? 0.095 : 0.066, 0.3, 10).translate(0, -0.14, 0), sleeve); const e = new Buffer(); put(e, new THREE.CylinderGeometry(0.06, 0.056, 0.24, 9).translate(0, -0.11, 0), R.abaya ? sleeve : main); put(e, new THREE.SphereGeometry(0.043, 8, 6).scale(0.8, 1.35, 0.6).translate(0, -0.27, 0), skin); const g = mesh(a), f = mesh(e); f.position.y = -0.27; if (R.staff && s > 0 && !sit) put(e, new THREE.CylinderGeometry(0.013, 0.011, 1.02, 7).translate(0, -0.02, 0), LEATHER), f.geometry.dispose(), (f.geometry = e.geometry()); g.add(f); g.position.set(s * sh, top - 0.075, 0); inner.add(g); return [g, f]; });
  if (R.staff && sit) { const e = new Buffer(); put(e, new THREE.CylinderGeometry(0.014, 0.012, 1.05, 7).rotateZ(Math.PI / 2).translate(0.1, 0.035, 0.62), LEATHER); inner.add(mesh(e)); }
  group.add(inner); group.scale.setScalar(R.h ?? 1); group.name = role; inner.rotation.x = R.stoop && !sit ? R.stoop * 0.6 : 0;
  const [[la, lf], [ra, rf]] = arms, rest = (s, g) => { g.rotation.set(0, 0, s * 0.1); };
  return { group, role: R.name, update(t) {
    const k = t + seed * 7.3; inner.position.y = Math.sin(k * 1.6) * 0.006; inner.rotation.z = Math.sin(k * 0.7) * 0.012; head.rotation.y = Math.sin(k * 0.45) * 0.4; head.rotation.x = Math.sin(k * 0.8) * 0.05; rest(-1, la); rest(1, ra); lf.rotation.x = rf.rotation.x = -0.15;
    if (pose === 'explain') { ra.rotation.x = -0.75 + Math.sin(k * 1.3) * 0.22; ra.rotation.z = 0.22 + Math.sin(k * 0.9) * 0.14; rf.rotation.x = -0.75 + Math.sin(k * 2.1) * 0.25; lf.rotation.x = -0.9; la.rotation.x = -0.15; }
    if (pose === 'water') { ra.rotation.x = -0.65 + Math.sin(k * 0.9) * 0.12; la.rotation.x = -0.65 + Math.sin(k * 0.9) * 0.12; rf.rotation.x = lf.rotation.x = -0.5; head.rotation.x = 0.3; inner.rotation.x = 0.08; }
    if (pose === 'pull') { const a = Math.sin(k * 2); ra.rotation.x = -1.15 + a * 0.35; la.rotation.x = -1.15 - a * 0.35; rf.rotation.x = -0.55 - a * 0.3; lf.rotation.x = -0.55 + a * 0.3; head.rotation.x = 0.25; inner.rotation.x = 0.05 + a * 0.02; }
    if (pose === 'sit') { ra.rotation.x = la.rotation.x = -0.45; rf.rotation.x = -1.0 - Math.max(0, Math.sin(k * 0.5)) * 0.9; lf.rotation.x = -0.9; }
    if (pose === 'staff') { ra.rotation.x = -0.35; rf.rotation.x = 0.35; }
    if (pose === 'walk') { const a = Math.sin(k * 5.5); ra.rotation.x = a * 0.3; la.rotation.x = -a * 0.3; inner.position.y = Math.abs(Math.cos(k * 5.5)) * 0.022; inner.rotation.z = a * 0.018; head.rotation.y = Math.sin(k * 0.4) * 0.2; }
  } };
}
/** يمشي على مسار ذهابًا وإيابًا. path: [[x,z]...] */
export function walker(person, path, speed = 0.9, offset = 0) { const L = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1])), T = L.reduce((a, b) => a + b, 0); return { ...person, update(t) { let d = (t * speed + offset) % (T * 2), back = d > T; if (back) d = 2 * T - d; let i = 0; while (i < L.length - 1 && d > L[i]) d -= L[i++]; const a = path[i], b = path[i + 1], u = d / L[i]; person.group.position.set(a[0] + (b[0] - a[0]) * u, 0, a[1] + (b[1] - a[1]) * u); const want = Math.atan2((b[0] - a[0]) * (back ? -1 : 1), (b[1] - a[1]) * (back ? -1 : 1)); let e = want - person.group.rotation.y; e = Math.atan2(Math.sin(e), Math.cos(e)); person.group.rotation.y += e * 0.1; person.update(t); } }; }
