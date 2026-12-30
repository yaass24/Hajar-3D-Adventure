// ٧. مزارع الأحساء: أرز حساوي مغمور، ولومي، وورد
import { createStage, EST } from '../core/stage.js';
import { PALETTE as P, color } from '../core/kit.js';
import { grove, canal, bed, plants, mudHouse, arish, createAnimals } from '../core/farm.js';
import { hash } from '../core/noise.js';
import * as prop from '../core/props.js';
export const SITE = { id: 'farms', order: 7, name: 'مزارع الأحساء', lat: 25.402167, lon: 49.630567, radius: 350 };
export const SOURCES = [
  { id: 'rice', title: 'سعوديبيديا: الأرز الحساوي', url: 'https://saudipedia.com/الأرز-الحساوي', used: 'تربة طينية تحتفظ بالماء، وزراعته في ضواحٍ محاطة بالنخيل' },
  { id: 'rice2', title: 'اليوم: توارثوا زراعته أبًا عن جد', url: 'https://www.alyaum.com/ampArticle/6048911', used: 'غمر الأرض بالماء' },
  { id: 'canals', title: 'المدينة: ري النخيل بالأحساء', url: 'https://www.al-madina.com/ampArticle/22194', used: 'القنوات وتوزيع الماء' },
];
export const DIMENSIONS = { layout: { v: 'مزرعة نموذجية داخل الواحة الشرقية، وليست مزرعة بعينها', src: EST }, basins: { v: '12 × 10 م', src: EST }, roseLemon: { v: 'أبعاد الأشجار وتباعدها', src: EST } };
export function buildFarms(o) {
  const S = createStage(SITE, o, { exclude: (x, n) => Math.abs(x) < 62 && Math.abs(n) < 46 }), { k, pools, hi } = S;
  canal(k, pools, [-56, 0], [56, 0], 1.4, 0.55, [[25, 27.5], [55, 58], [85, 87.5]]);
  // الأرز: ستة أحواض مغمورة شمال غرب
  const rice = [], step = hi ? 0.66 : 1.05; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const x0 = -54 + i * 14, n0 = 6 + j * 13; bed(k, x0, n0, x0 + 12, n0 + 10.6, { rim: 0.32, soil: 0x6a4e30 }); pools.rect(x0 + 0.4, n0 + 0.4, x0 + 11.6, n0 + 10.2, 0.16); k.rect(x0, n0, x0 + 12, n0 + 10.6); for (let x = x0 + 0.9; x < x0 + 11.4; x += step) for (let n = n0 + 0.9; n < n0 + 9.9; n += step) if (!(i === 2 && j === 0 && x > x0 + 7 && n < n0 + 4)) rice.push([x + (hash(rice.length) - 0.5) * 0.14, n, j ? 1.05 : 0.8, 0.05]); canal(k, pools, [x0 + 13, 1], [x0 + 13, 30], 0.4, 0.3, [[4, 5.2], [17.4, 18.8]]); } S.plants(plants('rice', rice, { sway: 0.07 }));
  // اللومي شمال شرق، والورد جنوب
  bed(k, 6, 6, 54, 30); const lemon = []; for (let x = 10; x < 54; x += 5.6) for (let n = 9.5; n < 30; n += 5.6) { lemon.push([x, n, 1]); k.circle(x, n, 0.3); } S.plants(plants('lemon', lemon, { sway: 0.012, shadow: true })); canal(k, pools, [5, 1], [5, 30], 0.4, 0.3, [[3, 4.4]]);
  const rose = []; for (let q = 0; q < 6; q++) { const n = -8 - q * 3.4; bed(k, -54, n - 0.8, -8, n + 0.8, { rim: 0.16 }); for (let x = -53; x < -8; x += hi ? 1.05 : 1.5) rose.push([x, n, 1]); k.rect(-54, n - 0.7, -8, n + 0.7); } S.plants(plants('rose', rose, { sway: 0.03, shadow: hi }));
  mudHouse(k, 40, -26, 11, 7); arish(k, 20, -20, 9, 6); prop.mat(k, 18.4, -20, 2.4, 2.2); prop.mat(k, 21.8, -20, 2.4, 2.2); for (let i = 0; i < 3; i++) prop.basket(k, 16.4, -21.6 + i * 1.3, 1.25, [0xe26a94, 0xf0d23a, 0xb5793f][i]); for (const [x, n] of [[24, -22], [24.4, -21.1], [23.8, -20.2]]) prop.sack(k, x, n); prop.jar(k, 33.6, -30, 1.2); prop.rope(k, 25, -17.4);
  const palms = []; for (let x = -60; x <= 60; x += 6.4) for (const n of [-34, 35, 41]) if (!(n < 0 && x > 30 && x < 52) && Math.abs(x) > 4) palms.push([x + hash(x + n) * 2, n + hash(x * 3 + n) * 2, { size: 0.7 + hash(x + 90 + n) * 0.6 }]); for (let n = -30; n < 34; n += 6.6) for (const x of [-60, 59]) palms.push([x + hash(n + x), n, { size: 0.7 + hash(n * 5 + x) * 0.6 }]); S.palms(palms); if (!o?.data?.green?.length) S.palms(grove(0, 0, 60, 180, S.hi ? 800 : 420, 43, (x, n) => Math.abs(x) < 64 && Math.abs(n) < 46));
  S.stand('rice-farmer', 'farmer', 'water', [-17.2, 7.6], [-17.2, 9], 0.02); S.stand('rose-picker', 'woman', 'pull', [-20, -9.7], [-20, -8]); S.stand('lemon-farmer', 'farmer', 'explain', [14, 5], [15, -4]); S.stand('elder', 'grandfather', 'sit', [18.4, -20], [18.4, -10]); S.walk('carrier', 'worker', [[-4, -12], [-4, -3], [3, -3], [3, -14], [14, -15.6]]);
  const an = createAnimals([...[[46, -17], [49, -15], [44, -14]].map((a) => ({ kind: 'sheep', at: S.xz(a), range: 1.6 })), ...[[30, -19], [33, -18], [31, -22], [28, -26]].map((a) => ({ kind: 'chicken', at: S.xz(a), range: 1.5 }))]); S.add(an.group, (x, z, t) => an.update(t)); S.birds({ flock: { center: S.xz([-20, 10]), radius: 36, height: 13, count: 10 }, ground: { count: 7, points: [S.xz([10, -10])] } });
  return S.finish({ spawn: { at: [0, -26], look: [-10, 8, 1] }, missions: [{ id: 'roses', title: 'حقل الورد', at: [-6, -13], look: [-14, -11.4, 0.6] }, { id: 'canal', title: 'فتح الماء للأحواض', at: [0, -2.4], look: [-6, 0, 0.5] }, { id: 'rice', title: 'الأرز الحساوي', at: [-11.2, 9], look: [-20, 12, 0.5] }, { id: 'lemon', title: 'اللومي', at: [7.2, 12.4], look: [10, 9.5, 2] }, { id: 'baskets', title: 'سلال المحصول', at: [14.8, -20], look: [16.4, -20, 0.4] }], sounds: [{ id: 'water', at: [0, 0, 0.5], radius: 18, volume: 0.5 }, { id: 'birds', at: [-10, 20, 6], radius: 80, volume: 0.45 }, { id: 'sheep', at: [46, -16, 0.5], radius: 22, volume: 0.3 }], sources: SOURCES, dimensions: DIMENSIONS });
}
