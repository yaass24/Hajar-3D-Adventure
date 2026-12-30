// ١. واحة الأحساء: مزرعة نخيل بقنوات ري، ونخل بأعمار ومراحل نضج مختلفة
import { createStage, EST } from '../core/stage.js';
import { PALETTE as P, color } from '../core/kit.js';
import { STAGES } from '../core/palms.js';
import { grove, canal, bed, plants, mudHouse, arish, datePile, createAnimals } from '../core/farm.js';
import { hash } from '../core/noise.js';
import * as prop from '../core/props.js';
export const SITE = { id: 'oasis', order: 1, name: 'واحة الأحساء', lat: 25.402167, lon: 49.630567, radius: 400 };
export const SOURCES = [
  { id: 'unesco', title: 'اليونسكو 1563', url: 'https://whc.unesco.org/en/list/1563/maps/', used: 'إحداثيات الواحة الشرقية' },
  { id: 'canals', title: 'المدينة: ري النخيل بالأحساء', url: 'https://www.al-madina.com/ampArticle/22194', used: 'القنوات الخرسانية الكبيرة تصب في أصغر منها، والسدات، والري داخل الشرب' },
  { id: 'stages', title: 'اليوم: أطوار التمر', url: 'https://www.alyaum.com/ampArticle/6088447', used: 'ترتيب الأطوار: كمري، خلال، بسر، رطب، تمر' },
  { id: 'rutab', title: 'سعوديبيديا: الرطب', url: 'https://saudipedia.com/الرطب-في-السعودية', used: 'ألوان الرطب' },
];
export const DIMENSIONS = { farm: { v: '110 × 100 م', src: EST }, rowSpacing: { v: 7, src: EST }, canal: { v: 1.6, src: EST } };
export function buildOasis(o) {
  const X = 56, N = 52, S = createStage(SITE, o, { size: 0, exclude: (x, n) => Math.abs(x) < X + 6 && Math.abs(n) < N + 6 }), { k, pools } = S, order = Object.keys(STAGES);
  // قناة رئيسية من الشمال للجنوب، وقنوات أصغر تتفرع منها
  canal(k, pools, [0, N + 4], [0, -N - 4], 1.6, 0.62, [[27, 29.4], [54, 57.5], [83, 85.4]]);
  const list = [], tufts = [];
  for (const side of [-1, 1]) for (let q = 0; q < 4; q++) { const n = 40 - q * 26; if (q === 2 && side === 1) continue; canal(k, pools, [side * 1.1, n], [side * X, n], 0.55, 0.32, [[8, 10], [32, 34]]); bed(k, side < 0 ? -X : 4, n - 10.4, side < 0 ? -4 : X, n - 1); if (q !== 3 || side < 0) bed(k, side < 0 ? -X : 4, n + 1, side < 0 ? -4 : X, n + 10.4); }
  let i = 0; for (let x = -X + 4; x < X; x += 7) for (let n = -N + 3; n < N; n += 6.5) { i++; const a = x + hash(i) - 0.5, b = n + hash(i + 900) - 0.5, clear = Math.abs(a) < 4 || Math.abs(((b - 40) % 26 + 26) % 26) < 1.6 || (a > 3 && b < 3 && b > -26) || Math.abs(a) < 13 && Math.abs(a) > 7 && hash(i) > 0.4; if (clear) continue; const r = hash(i + 50), young = r < 0.22; list.push([a, b, { size: young ? 0.24 + r * 0.6 : r < 0.6 ? 0.5 + r * 0.3 : 0.85 + r * 0.5, stage: young && r < 0.12 ? null : order[Math.floor(hash(i + 7) * 4)] }]); for (let t = 0; t < (S.hi ? 6 : 3); t++) tufts.push([a + (hash(i * 9 + t) - 0.5) * 6, b + (hash(i * 11 + t) - 0.5) * 5, 0.9]); }
  // أربع نخلات قطاف قريبة من اليد: واحدة لكل مرحلة
  const pick = [[10, -4], [18, -4], [26, -4], [34, -4]]; pick.forEach((p, j) => list.push([p[0], p[1], { size: 0.32, stage: order[j] }])); S.palms(list); if (!o?.data?.green?.length) S.palms(grove(0, 0, 60, 190, S.hi ? 900 : 480, 41, (x, n) => Math.abs(x) < X + 3 && Math.abs(n) < N + 3)); S.plants(plants('grass', tufts));
  // بيت المزارع وعريش الفرز
  mudHouse(k, 40, -16, 11, 6.5); arish(k, 20, -17, 11, 6); order.forEach((s, j) => { const x = 16 + j * 2.7; prop.mat(k, x, -17.6, 2.2, 2.2); datePile(k, x, -17.6, STAGES[s].color, 0.6); prop.basket(k, x, -15.4, 1.1, STAGES[s].color); });
  for (const [x, n] of [[27.4, -20.5], [28.2, -19.8], [27.6, -19]]) prop.sack(k, x, n); prop.jar(k, 33, -20.4, 1.2); prop.jar(k, 33.7, -20.9); prop.rope(k, 13, -20.6); prop.coffee(k, 36, -23.4); k.box(30, -11.5, 0.1, 0.1, 5, 0, P.wood, 'wood'); for (let j = 0; j < 9; j++) k.box(30.25, -11.5, 0.6, 0.07, 0.07, 0.4 + j * 0.5, P.woodDark, 'wood');
  S.stand('picker', 'farmer', 'explain', [16.6, -4.9], [18, -4]); S.stand('irrigator', 'farmer', 'water', [-9, 38.6], [-9, 40]); S.stand('sorter', 'woman', 'sit', [19, -19.8], [19, -17]); S.stand('sorter2', 'woman', 'sit', [23.4, -19.8], [23, -17]); S.stand('grandfather', 'grandfather', 'sit', [36.55, -23.4], [30, -23]); S.walk('carrier', 'worker', [[12, 11], [12, -9], [30, -9.6]]);
  const an = createAnimals([...[[46, -26], [48, -28], [44, -28.5]].map((a) => ({ kind: 'sheep', at: S.xz(a), range: 1.8 })), ...[[33, -13], [35, -12], [31, -14.5], [45, -23]].map((a) => ({ kind: 'chicken', at: S.xz(a), range: 1.4 }))]); S.add(an.group, (x, z, t) => an.update(t));
  S.birds({ flock: { center: S.xz([0, 0]), radius: 40, height: 15, count: S.hi ? 14 : 8 }, ground: { count: 8, points: [S.xz([20, -12]), S.xz([12, 4])] } });
  return S.finish({ spawn: { at: [9, 8], look: [14, -10, 3] }, missions: [{ id: 'welcome', title: 'مدخل المزرعة', at: [9, 1], look: [18, -4, 2] }, ...order.map((s, j) => ({ id: 'pick-' + s, title: 'قطف ' + STAGES[s].name, at: [pick[j][0], pick[j][1] - 1.9], look: [...pick[j], 2.1], data: { stage: s, bunch: S.V(...pick[j], 2.1) } })), { id: 'sorting', title: 'فرز التمر', at: [20, -12.4], look: [20, -17, 0.5] }, { id: 'house', title: 'بيت المزارع', at: [37.8, -21.6], look: [38, -19, 1.5] }],
    sounds: [{ id: 'water', at: [0, 0, 0.5], radius: 12, volume: 0.5 }, { id: 'birds', at: [0, 0, 8], radius: 90, volume: 0.5 }, { id: 'sheep', at: [46, -27, 0.5], radius: 22, volume: 0.3 }, { id: 'wind', volume: 0.2 }], sources: SOURCES, dimensions: DIMENSIONS });
}
