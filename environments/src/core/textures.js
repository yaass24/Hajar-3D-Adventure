// كل التكستشر مرسوم بالكود داخل DataTexture، بدون document أو canvas، فيشتغل في المتصفح وفي React Native (expo-gl)
import * as THREE from 'three';
import { noise, rng } from './noise.js';
function make(size, paint, height = size) {
  const d = new Uint8Array(size * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < size; x++) { const c = paint(x / size, y / height, x, y), i = (y * size + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = c[3] ?? 255; }
  return finish(new THREE.DataTexture(d, size, height, THREE.RGBAFormat));
}
function finish(t) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t; }
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const fb = (u, v, p) => noise(u * p, v * p, p) * 0.5 + noise(u * p * 2, v * p * 2, p * 2) * 0.3 + noise(u * p * 4, v * p * 4, p * 4) * 0.2;
/** شقوق طين: المسافة لحدود خلايا عشوائية متكررة */
function crack(u, v, p) { const x = u * p, y = v * p, i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9; for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) { const m = (((i + q) % p) + p) % p, n = (((j + r) % p) + p) % p, d = Math.hypot(i + q + noise(m + 0.0, n * 1.0, 0) - x, j + r + noise(m + 91, n + 37, 0) - y); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a; }
/** جص جيري: تفاوت خفيف وبقع رطوبة وخدوش مجرفة */
export const plaster = (s) => make(s, (u, v) => { const a = fb(u, v, 5), t = noise(u * 10, v * 40, 0) - 0.5, st = Math.max(0, fb(u + 0.3, v, 3) - 0.6) * 70, g = 218 + a * 38 + t * 9 - st + (noise(u * 80, v * 80, 80) - 0.5) * 8; return [g, g * 0.985 - st * 0.1, g * 0.95 - st * 0.2].map((k) => Math.min(255, k)); });
/** طين باليد: ضربات كف مقوسة وتشققات وتبن */
export const mud = (s) => make(s, (u, v) => { const a = fb(u, v, 6), w = fb(u, v, 4) * 1.6, palm = noise(u * 7, v * 7, 7), hand = Math.sin((v * 13 + u * 3 * (palm - 0.5) + w * 5 + palm * 4) * Math.PI * 2) * 7 * Math.max(0, palm - 0.35), wob = (noise(u * 22, v * 22, 22) - 0.5) * 0.045, c = noise(u * 4 + 3, v * 4, 4) > 0.62 ? crack(u + wob, v + wob, 13) : 1, k = c < 0.03 ? 40 : c < 0.07 ? 12 : 0, straw = noise(u * 30, v * 130, 0) > 0.88 ? 20 : 0, g = 196 + a * 48 + hand + straw - k + (noise(u * 90, v * 90, 90) - 0.5) * 20; return [g, g * 0.965, g * 0.9].map((q) => Math.max(0, Math.min(255, q))); });
/** أرض ساحة مدكوكة */
export const earth = (s) => make(s, (u, v) => { const a = fb(u, v, 5), p = noise(u * 70, v * 70, 70), g = 206 + a * 40 + (p - 0.5) * 16 - (p > 0.9 ? 24 : 0); return [g, g * 0.955, g * 0.86].map((q) => Math.min(255, q)); });
/** خوص منسوج للمداد والسلال */
export const weave = (s) => make(s, (u, v) => { const x = u * 16, y = v * 16, o = (Math.floor(x) + Math.floor(y)) % 2, e = o ? Math.abs((x % 1) - 0.5) : Math.abs((y % 1) - 0.5), g = 0.72 + (0.5 - e) * 0.5 + noise(x * 3, y * 3) * 0.12; return [222 * g, 188 * g, 122 * g].map((k) => Math.min(255, k)); });
/** شرفة المئذنة: شبك خشبي تحت وفتحات مقوسة فوق (شفافة) */
export const lattice = (s) => make(s, (u, v) => { const x = Math.abs(u - 0.5) * 2; if (v > 0.52 && v < 0.93 && x < 0.72) { const top = 0.93 - (x / 0.72) ** 1.6 * 0.2; if (v < top) return [60, 38, 24, 0]; } const p = (u * 8) % 1, q = (v * 14) % 1, hole = v < 0.46 && x < 0.86 && p > 0.3 && q > 0.3, g = hole ? 0.32 : 0.85 + noise(u * 30, v * 6) * 0.3; return [122 * g, 78 * g, 50 * g, 255]; });
/** خريطة ميول للموج */
export const waves = (s) => { const h = (u, v) => fb(u, v, 6); const t = make(s, (u, v) => { const e = 1 / s, x = (h(u + e, v) - h(u - e, v)) * 2.2, y = (h(u, v + e) - h(u, v - e)) * 2.2; return [128 - x * 800, 128 - y * 800, 235].map((k) => Math.max(0, Math.min(255, k))); }); t.colorSpace = THREE.NoColorSpace; return t; };
export const sand = (s) => make(s, (u, v) => { const a = fb(u, v, 7), g = noise(u * 90, v * 90, 90) - 0.5; return mix([211, 178, 124], [238, 212, 162], a).map((k) => k + g * 20 - (g > 0.36 ? 26 : 0)); });
/** Short oasis grass over damp soil: the ground of the palm groves */
export const grass = (s) => make(s, (u, v) => { const a = fb(u, v, 6), b = noise(u * 60, v * 60, 60), blade = noise(u * 160, v * 40, 0) > 0.62 ? 14 : 0, bare = fb(u + 0.4, v + 0.2, 3) > 0.7 ? 1 : 0; const g = mix([86, 118, 52], [128, 152, 70], a).map((k) => k + (b - 0.5) * 22 + blade); return bare ? mix(g, [150, 126, 86], 0.55) : g; });
export const wood = (s) => make(s, (u, v) => { const p = Math.floor(u * 8), e = u * 8 - p, gr = noise(u * 60 + p * 9, v * 5 + p * 3) * 0.6 + noise(u * 120, v * 9) * 0.4, k = e < 0.07 ? 0.38 : 0.72 + gr * 0.3 - (p % 3) * 0.05; return [226 * k, 196 * k, 160 * k]; });
export const soil = (s) => make(s, (u, v) => { const a = fb(u, v, 9), g = noise(u * 50, v * 50, 50); return g > 0.8 ? [112, 126, 62] : mix([126, 96, 58], [166, 134, 86], a); });
/** سعفة على اليسار (شفافة الأطراف)، ولون صافٍ على اليمين للجذع */
export function frond(size) {
  const d = new Uint8Array(size * size * 4), r = rng(7), k = size / 256;
  const dot = (x, y, w, g) => { for (let j = Math.floor(y - w); j <= y + w; j++) for (let i = Math.floor(x - w); i <= x + w; i++) if (i >= 0 && j >= 0 && i < size && j < size && Math.hypot(i - x, j - y) <= w) { const o = (j * size + i) * 4; d[o] = d[o + 1] = d[o + 2] = g; d[o + 3] = 255; } };
  const line = (x0, y0, x1, y1, w, g) => { const L = Math.hypot(x1 - x0, y1 - y0); for (let t = 0; t <= L; t += 0.6) dot(x0 + ((x1 - x0) * t) / L, y0 + ((y1 - y0) * t) / L, w * (1 - (t / L) * 0.55), g); };
  for (let i = 0; i < size * size; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 150; } // لون تحت الشفافية يمنع حوافًا سوداء
  for (let y = 4; y < 250; y += 5) { const t = y / 256, l = 86 * Math.min(1, (1 - t) * 2.2 + 0.12) * Math.min(1, t * 5 + 0.35); for (const s of [-1, 1]) line(96 * k, y * k, (96 + s * l) * k, (y + 20 + r() * 8) * k, 2.3 * k, 175 + r() * 80); }
  line(96 * k, 0, 96 * k, 250 * k, 2.8 * k, 245);
  for (let y = 0; y < size; y++) for (let x = Math.floor(210 * k); x < size; x++) { const o = (y * size + x) * 4; d[o] = d[o + 1] = d[o + 2] = d[o + 3] = 255; }
  const t = finish(new THREE.DataTexture(d, size, size, THREE.RGBAFormat)); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
/** جدار بيت حديث بنافذة، للمباني المحيطة */
export const house = (s) => make(s, (u, v) => { const w = u > 0.33 && u < 0.67 && v > 0.27 && v < 0.73, f = w && !(u > 0.36 && u < 0.64 && v > 0.3 && v < 0.7), g = 236 + (noise(u * 40, v * 40, 40) - 0.5) * 14; return f ? [186, 168, 140] : w ? (Math.abs(u - 0.5) < 0.014 ? [186, 168, 140] : [76, 88, 94]) : v < 0.04 ? [205, 198, 186] : [g, g * 0.985, g * 0.96]; });
/** صخر رسوبي بطبقات أفقية */
export const rock = (s) => make(s, (u, v) => { const a = fb(u, v, 5), l = noise(0.5, v * 26 + a * 2.4), f = noise(u * 34, v * 34, 34), g = 184 + a * 46 + (l - 0.5) * 52 + (f - 0.5) * 22; return [g, g * 0.965, g * 0.91].map((q) => Math.max(0, Math.min(255, q))); });
