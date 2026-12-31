// ٥. مسجد جواثا: للتعلّم والاحترام. لا مهام ولا نقاط داخل المسجد
import * as THREE from 'three';
import { createStage, EST } from '../core/stage.js';
import { PALETTE as P, color } from '../core/kit.js';
import { plants } from '../core/farm.js';
import { rng } from '../core/noise.js';
export const SITE = { id: 'jawatha', order: 5, name: 'مسجد جواثا', lat: 25.469808, lon: 49.678481, radius: 400 };
export const SOURCES = [
  { id: 'spa', title: 'أخبار 24: مشروع تطوير المساجد التاريخية', url: 'https://www.akhbaar24.com/article/detail/643691', used: 'المساحة 205.5 م²، وثلاثة أروقة' },
  { id: 'commons', title: 'ويكيميديا: مسجد جواثا بعد ترميمه', url: 'https://commons.wikimedia.org/wiki/File:مسجد_جواثا_التاريخي_بعد_ترميمه.jpg', used: 'مرجع بصري: الدعامات المخروطية المسننة، الأبواب الخشبية، المرازيم، السور الحجري المنخفض، الأشجار' },
  { id: 'commons2', title: 'ويكيميديا: Jawatha Mosque 1', url: 'https://commons.wikimedia.org/wiki/File:Jawatha_Mosque_1.jpg', used: 'مرجع بصري: الكتلة البارزة والنافذة والباب' },
  { id: 'okaz', title: 'عكاظ: جواثا', url: 'https://www.okaz.com.sa/article/475727', used: 'التنقيب أظهر حيطانًا قديمة شرق المسجد، وعين مستديرة مطوية بالحجارة' },
];
export const DIMENSIONS = { area: { v: 205.5, src: 'spa' }, aisles: { v: 3, src: 'spa' }, plan: { v: 'توزيع المساحة 18 × 10.2 مع بروز 4.4 × 5', src: EST }, height: { v: 3.5, src: EST }, excavation: { v: 'شكل الحيطان المنقبة ومكان العين', src: EST } };
export function buildJawatha(o) {
  const S = createStage(SITE, o, { size: 0, groundKind: 'sand', exclude: (x, n) => Math.abs(x) < 34 && Math.abs(n) < 24 }), { k, pools, hi } = S, h = 3.5, L = color(0xf5ead2), r = rng(13), w = (a, b) => k.wall(a, b, h, 0.75, 0.6, L, 'plaster');
  // القاعة 18 × 10.2 والبروز 4.4 × 5 = 205.6 م²
  w([-9, -5.1], [2.4, -5.1]); w([4, -5.1], [9, -5.1]); w([9, -5.1], [9, 0.1]); w([9, 0.1], [13.4, 0.1]); w([13.4, 0.1], [13.4, 1.8]); w([13.4, 3.3], [13.4, 5.1]); w([13.4, 5.1], [-9, 5.1]); w([-9, 5.1], [-9, -5.1]); k.block(2.4, -5.45, 4, -4.75, 2.3, h, L, 'plaster'); k.block(13.05, 1.8, 13.75, 3.3, 2.3, h, L, 'plaster');
  k.door(2.5, -5.9, 1.3, 2.25, 0); k.door(13.9, 1.75, 1.2, 2.25, Math.PI / 2); k.block(-9.2, -5.3, 9.2, 5.3, h - 0.32, h - 0.08, P.pink, 'plaster'); k.block(9, 0, 13.5, 5.2, h - 0.32, h - 0.08, P.pink, 'plaster');
  for (const [x, n] of [[-9.1, -5.1], [-1.2, -5.4], [-9.1, 5.1], [1, 5.4], [9.2, -5.1]]) { k.lathe(x, n, [[1.95, 0], [1.8, 1.1], [1.42, 2.7], [1.15, 4.4], [0.8, 4.4], [0.8, 3.7], [0.01, 3.7]], 0, L, 'plaster', 22); k.circle(x, n, 1.95); for (let i = 0; i < 6; i++) { const a = i * 1.047; k.add(new THREE.SphereGeometry(0.42, 9, 7), k.at(x + Math.cos(a) * 0.95, 4.4, n + Math.sin(a) * 0.95), L, 'plaster'); } }
  for (const n of [-1.7, 1.7]) k.arcade([-8.6, n], [8.6, n], { h: h - 0.32, bays: 5, w: 2.35, spring: 1.6, th: 0.6, col: L }); // صفّا عقود يصنعان ثلاثة أروقة
  k.block(-8.6, -4.7, 13, 4.7, 0.0, 0.06, color(0x9a4038), 'plain'); k.archPanel(-8.6, 0, 0.1, 1.2, 2.1, 0, { fill: P.pink, mat: 'plaster' }); for (const x of [-5.6, 6.6]) k.archPanel(x, -5.12, 1.25, 0.75, 0.95, Math.PI / 2, { fill: P.woodDark, mat: 'wood', frame: null, out: 0.2 }); for (const x of [-7, -3.4, 5.4, 7.6]) k.box(x, -5.8, 0.13, 1, 0.13, 3.05, P.woodDark, 'wood');
  // السور الحجري: مدخل من الجنوب
  const ring = [[-22, -18], [25, -18], [25, 18], [-22, 18]], ST = [0xe3d6bd, 0xcdb996, 0xd9cab0].map(color); for (let i = 0; i < 4; i++) { const A = ring[i], B = ring[(i + 1) % 4], seg = (p, q) => { k.wall(p, q, 1.05, 0.7, 0.6, P.stone, 'plaster'); const l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; for (let j = 0; j < l * (hi ? 3 : 1.4); j++) { const t = r() * l, s = (r() > 0.5 ? 1 : -1) * 0.3, z = 0.16 + r() * 0.2; k.add(new THREE.DodecahedronGeometry(z, 0), k.at(p[0] + u[0] * t - u[1] * s, 0.15 + r() * 0.75, p[1] + u[1] * t + u[0] * s, r() * 6), ST[j % 3], 'plaster'); } }; if (i === 0) { seg(A, [1, -18]); seg([5, -18], B); } else seg(A, B); }
  k.block(-21.5, -17.5, 24.5, 17.5, -0.02, 0.015, color(0xeedbb4), 'earth');
  // الموقع الأثري: أساسات منخفضة شرق المسجد، وعين مستديرة. المسافة مقرّبة
  const E = (a, b, c, d) => k.block(a, b, c, d, 0, 0.35 + r() * 0.35, color(0xcfae7c), 'mud', true); for (const [a, b, c, d] of [[38, -10, 58, -9.3], [38, -10, 38.7, 6], [38, 5.3, 48, 6], [51, 5.3, 58, 6], [57.3, -10, 58, 6], [45, -9.3, 45.6, -3], [45, 0, 45.6, 5.3], [45.6, -1, 52, -0.4]]) E(a, b, c, d); k.block(38, -10, 58, 6, -0.02, 0.02, color(0xc9a874), 'earth');
  k.lathe(66, -4, [[2.5, 0], [2.4, 0.7], [1.8, 0.7], [1.8, 0.1]], 0, color(0x9a8f80), 'plaster', 20); k.circle(66, -4, 2.5); pools.shape(Array.from({ length: 20 }, (_, i) => [66 + Math.cos(i * 0.314) * 1.8, -4 + Math.sin(i * 0.314) * 1.8]), 0.35);
  const trees = [], bush = []; for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = 34 + r() * 40, x = 2 + Math.cos(a) * d, n = Math.sin(a) * d * 0.9; if ((x > 34 && Math.abs(n) < 18) || (Math.abs(x - 3) < 9 && n < 0)) continue; if (i % 3) trees.push([x, n, { size: 0.6 + r() * 0.6 }]); else bush.push([x, n, 1.4 + r()]); } S.palms(trees); S.plants(plants('shrub', bush, { sway: 0.03, shadow: true }));
  S.stand('guide', 'guide', 'explain', [6.6, -21], [3, -26]); S.stand('elder', 'grandfather', 'staff', [36, -13], [46, -4]); S.walk('visitor1', 'woman', [[30, -26], [-24, -26], [-28, 10]], 0.75); S.birds({ flock: { center: S.xz([0, 0]), radius: 42, height: 14, count: 8 }, ground: { count: 5, points: [S.xz([14, -12])] } });
  return S.finish({ spawn: { at: [3, -32], look: [2, -5, 2.4] }, missions: [{ id: 'gate', title: 'مدخل السور', at: [3, -20.5], look: [2, -5, 2], quiet: true }, { id: 'view', title: 'تأمل المسجد من الخارج', at: [10, -13], look: [0, -4, 2.5], quiet: true }, { id: 'excavation', title: 'الموقع الأثري', at: [48, -13], look: [48, -3, 0.3] }, { id: 'spring', title: 'العين القديمة', at: [66, -8.4], look: [66, -4, 0.4] }], sounds: [{ id: 'wind', volume: 0.2 }, { id: 'birds', at: [0, 20, 6], radius: 70, volume: 0.35 }, { id: 'adhan', at: [0, 0, 4], radius: 140, volume: 0.45, needsRecording: true, rule: 'تسجيل مرخص، من بعيد، وتتوقف المهام أثناءه' }], sources: SOURCES, dimensions: DIMENSIONS, extra: { respectZone: { center: S.V(2, 0), halfSize: [12, 6.5], rule: 'بلا لعب ولا نقاط ولا ركض' } } });
}
