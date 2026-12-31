// قصر إبراهيم الأثري، الهفوف. مبني بالكود من مصادر منشورة (القائمة في SOURCES)
import * as THREE from 'three';
import { Kit, PALETTE as P, color, createMaterials } from '../core/kit.js';
import { Colliders } from '../core/colliders.js';
import { createGround, createSurroundings, orientation } from '../core/surroundings.js';
import { createPalms } from '../core/palms.js';
import { createWater, createDust, createBirds, createCloth } from '../core/life.js';
import { createPerson, walker } from '../core/people.js';
import * as prop from '../core/props.js';
import { grove } from '../core/farm.js';

export const SOURCES = [
  { id: 'unesco', title: 'اليونسكو 1563، خريطة المكونات', url: 'https://whc.unesco.org/en/list/1563/maps/', used: 'الإحداثيات' },
  { id: 'saudipedia', title: 'سعوديبيديا: قصر إبراهيم الأثري', url: 'https://saudipedia.com/قصر-إبراهيم-الأثري', used: 'المساحة 16,900 م²، المواد، مقصورة القيادة بدرجها المزدوج' },
  { id: 'saudipedia2', title: 'سعوديبيديا: متى بني قصر إبراهيم', url: 'https://saudipedia.com/متى-بني-قصر-إبراهيم-الأثري؟', used: 'ثمانية أبراج، المدخل منتصف الغرب، المقصورة منتصف الشرق، مهاجع الجنود على الشرق، البئر على الغرب' },
  { id: 'ahs', title: 'Ancient History Sites: Qasr Ibrahim', url: 'https://www.ancient-history-sites.com/sites/qasr-ibrahim/', used: 'أشكال الأبراج، المدخل المنكسر وغرفة الحراسة، موقع المسجد وجناح الضباط والبئر، ممر أعلى السور' },
  { id: 'wit', title: 'WIT Press: Ottoman mosques in Alahsa Kut', url: 'https://www.witpress.com/Secure/elibrary/papers/IHA18/IHA18008FU1.pdf', used: 'قاعة الصلاة 15.60م، القبة 13.80م وعمقها 6.80م، 15 قبة للأروقة، المحراب والمنبر والأبواب' },
  { id: 'almowaten', title: 'المواطن: مسجد القبة', url: 'https://www.almowaten.net/?p=3567884', used: 'المئذنة: الارتفاع 19م والقطر 3.50م والركن الشمالي الشرقي' },
  { id: 'commons-minaret', title: 'ويكيميديا: Qasr Ibrahim, al-Hofuf', url: 'https://commons.wikimedia.org/wiki/File:Qasr_Ibrahim,_al-Hofuf.jpg', used: 'مرجع بصري: شبك الشرفة الخشبية، عنق المئذنة المنقوش، شرفات السور المدرجة، الهلال الأخضر' },
  { id: 'commons-riwaq', title: 'ويكيميديا: قصر إبراهيم (68771)', url: 'https://commons.wikimedia.org/wiki/File:قصر_إبراهيم_(68771).jpg', used: 'مرجع بصري: تناوب العقد المدبب والمفصص، الأعمدة الضخمة، المصطبة، نوافذ الرقبة المقوسة، موضع المئذنة' },
  { id: 'commons-aerial', title: 'ويكيميديا: قصر ابراهيم (من الأعلى)', url: 'https://commons.wikimedia.org/wiki/File:قصر_ابراهيم.jpg', used: 'مرجع بصري: برج الركن المخروطي وقاعدته، المرازيم، الحمّام وقبابه عند السور الجنوبي، النخلة، نسبة ارتفاع السور' },
  { id: 'doors', title: 'سعوديبيديا: باب بوصاير', url: 'https://saudipedia.com/ar/باب-بوصاير', used: 'أبواب المنافع: ألواح مرصوفة ومسامير عريضة الرأس بلا نقش' },
  { id: 'doors2', title: 'الوطن والسعوديبيديا: صناعة الأبواب الحساوية', url: 'https://www.alwatan.com.sa/ampArticle/164122', used: 'الإطار والحشوات والأشرطة الزخرفية. توزيع النقش هنا تقديري' },
  { id: 'bisht', title: 'سبق: مهرجان البشت الحساوي في قصر إبراهيم', url: 'https://sabq.org/article/Slf3oQX', used: 'عرض البشوت المعلقة في الساحة' },
  { id: 'birds', title: 'Birds of Saudi Arabia: Al Hassa', url: 'https://birdsofsaudiarabia.com/2013/11/some-common-birds-of-al-hassa-bird.html', used: 'القمري الأوروبي والعصفور الدوري' },
];
const EST = 'تقديري';
/** كل مقاس ومصدره. ما كُتب أمامه «تقديري» ليس له مصدر منشور */
export const DIMENSIONS = {
  side: { v: 130, src: 'saudipedia', note: 'ضلع مربع مساحته 16,900 م²' },
  wallHeight: { v: 6.2, src: EST }, wallBase: { v: 2.6, src: EST }, parapet: { v: 1.5, src: EST },
  towerHeight: { v: 10.5, src: EST }, gateHeight: { v: 9.6, src: EST }, gateWidth: { v: 3.6, src: EST },
  hallInner: { v: 15.6, src: 'wit' }, hallWall: { v: 1.4, src: EST }, hallHeight: { v: 7, src: EST },
  domeInner: { v: 13.8, src: 'wit' }, domeRise: { v: 6.8, src: 'wit' }, domeShell: { v: 0.45, src: EST }, windowSill: { v: 5.4, src: 'wit' },
  porticoDepth: { v: 4.2, src: EST }, porticoHeight: { v: 4.7, src: EST }, porticoDomes: { v: 15, src: 'wit' },
  minaretHeight: { v: 19, src: 'almowaten' }, minaretDiameter: { v: 3.5, src: 'almowaten' },
  barracksHeight: { v: 4.6, src: EST }, pavilionHeight: { v: 8.4, src: EST },
};
const D = Object.fromEntries(Object.entries(DIMENSIONS).map(([k, x]) => [k, x.v])), S = D.side / 2;
export const SITE = { id: 'qasr-ibrahim', order: 3, name: 'قصر إبراهيم الأثري', lat: 25.378922, lon: 49.586808, radius: 400 };

function walls(k) {
  const H = D.wallHeight, o = 0.75, edge = (a, b, nx, nn) => { // جسم السور، وفوقه ممر حراسة وحاجز خارجي بشرفات
    k.wall(a, b, H, D.wallBase, 2.1); const p = [a[0] + nx * o, a[1] + nn * o], q = [b[0] + nx * o, b[1] + nn * o];
    k.block(Math.min(p[0], q[0]) - (nx ? 0.22 : 0), Math.min(p[1], q[1]) - (nn ? 0.22 : 0), Math.max(p[0], q[0]) + (nx ? 0.22 : 0), Math.max(p[1], q[1]) + (nn ? 0.22 : 0), H, H + D.parapet); k.merlons(p, q, H + D.parapet);
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = 9; t < L - 6; t += 9) { const x = a[0] + ((b[0] - a[0]) * t) / L, n = a[1] + ((b[1] - a[1]) * t) / L; k.box(x + nx * 1.5, n + nn * 1.5, nx ? 1.3 : 0.17, nx ? 0.17 : 1.3, 0.15, H - 0.7, P.wood, 'wood'); } };
  edge([-S, -S], [S, -S], 0, -1); edge([S, -S], [S, S], 1, 0); edge([S, S], [-S, S], 0, 1); edge([-S, S], [-S, 8], -1, 0); edge([-S, -8], [-S, -S], -1, 0);
}
function crown(k, x, n, r, h, from = 0, len = Math.PI * 2) { const c = Math.max(5, Math.round((len * r) / 1.9)); for (let i = 0; i < c; i++) { const a = from + ((i + 0.5) / c) * len; k.box(x + Math.cos(a) * (r - 0.2), n + Math.sin(a) * (r - 0.2), 0.4, 1.05, 0.7, h, P.mud, 'mud', a); k.box(x + Math.cos(a) * r, n + Math.sin(a) * r, 0.24, 0.32, 0.55, h - 1.5, P.dark, 'plain', a); } }
function towers(k) {
  const H = D.towerHeight;
  for (const [x, n] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { // أركان: قاعدة مربعة وبدن دائري. الشمالي الغربي أضخم لأنه يحمل مدفعًا
    const nw = x < 0 && n > 0, r = nw ? 6.2 : 5.2, cx = x * S, cn = n * S, e = r + 0.35, h = H + (nw ? 1 : 0), sh = new THREE.CylinderGeometry(e * 1.3, e * 1.414, 3.4, 4, 1).rotateY(Math.PI / 4);
    if (x < 0 && n < 0) { k.lathe(cx, cn, [[r + 1.9, 0], [r + 1.75, 0.9], [r + 1.2, 1.5], [r, 1.7]], 0, P.mud, 'mud'); k.circle(cx, cn, r + 1.7); } else { k.add(sh, k.at(cx, 1.7, cn), P.mud, 'mud'); k.rect(cx - e, cn - e, cx + e, cn + e); } // الجنوبي الغربي من الصورة، والباقي بوصف «مربع ودائري»
    k.lathe(cx, cn, [[r, 0], [r * 0.95, 3.4], [r * 0.8, h], [r * 0.8 - 0.45, h], [r * 0.8 - 0.45, h - 1.1], [0.01, h - 1.1]], 0, P.mud, 'mud'); crown(k, cx, cn, r * 0.8, h);
    if (nw) { k.add(new THREE.CylinderGeometry(0.2, 0.3, 2.6, 12).rotateZ(Math.PI / 2 - 0.12), k.at(cx - r * 0.6, h + 0.25, cn), P.dark, 'plain'); k.box(cx - r * 0.45, cn, 1.3, 0.8, 0.45, h - 0.6, P.wood, 'wood'); } // المدفع: شكله تقديري
  }
  for (const [cx, cn, a] of [[0, -S, Math.PI], [S, 0, -Math.PI / 2], [0, S, 0]]) { const r = 4.6, h = H - 1; k.lathe(cx, cn, [[r, 0], [r * 0.9, h * 0.4], [r * 0.82, h], [r * 0.82 - 0.4, h], [r * 0.82 - 0.4, h - 1.1], [0.01, h - 1.1]], 0, P.mud, 'mud'); k.circle(cx, cn, r); crown(k, cx, cn, r * 0.82, h, a, Math.PI); }
}
function gate(k) { // برج مستطيل ومدخل منكسر: يدخل من الغرب، ينعطف جنوبًا، ثم يخرج للساحة
  const X = -S, x = (d) => X + d, T = D.gateHeight, c = 4.7, B = (a, b, d, e, y0 = 0, y1 = c, hit = true) => k.block(x(a), b, x(d), e, y0, y1, P.mud, 'mud', hit);
  B(-5, 4.8, 7, 8); B(-5, -8, 7, -4.8); B(-5, -4.8, -0.8, 1.2); B(2.8, -1.2, 7, 4.8); B(-5, -8, 7, 8, c, T, false);
  const arch = (px, nc, dir, th, col, mat) => k.arcade([px, nc - dir * 1.8], [px, nc + dir * 1.8], { h: c, bays: 1, w: 3.1, spring: 2.5, th, col, mat, hit: false });
  arch(x(-4.7), 3, 1, 0.9, P.mud, 'mud'); // البوابة الأولى: بسيطة
  arch(x(6.8), -3, 1, 1, P.lime, 'plaster'); // البوابة الثانية: أكبر ومزخرفة
  k.block(x(7), -6.4, x(7.28), -4.6, 0, 6.6, P.lime, 'plaster'); k.block(x(7), -1.4, x(7.28), 0.4, 0, 6.6, P.lime, 'plaster'); k.block(x(7), -4.6, x(7.28), -1.4, 4.7, 6.6, P.lime, 'plaster');
  for (let i = 0; i < 8; i++) { const n = -6 + i * 0.86; k.add(new THREE.CylinderGeometry(0.34, 0.34, 0.12, 4).rotateZ(Math.PI / 2), k.at(x(7.34), 5.75, n), P.mudDark, 'mud'); } // زخرفة معينات: تقديرية
  for (const n of [-5.5, -0.5]) for (const y of [1.2, 2.5, 3.8]) k.box(x(7.32), n, 0.1, 0.8, 0.8, y, P.pink, 'plaster');
  k.door(x(-3.4), 4.66, 1.7, 3.3, Math.PI / 2); k.door(x(-3.4), 1.34, 1.7, 3.3, Math.PI / 2); // درفتا الباب مفتوحتان
  k.door(x(-0.74), -2.6, 1.2, 2.2, 0, { rich: false }); // باب غرفة الحراسة
  for (const [a, b] of [[1, 4.6], [1, -4.6]]) (k.box(x(a), b, 0.2, 0.2, 0.3, 3.2, P.lamp, 'glow'), k.box(x(a), b, 0.28, 0.28, 0.05, 3.5, P.iron, 'plain'), k.box(x(a), b, 0.28, 0.28, 0.05, 3.15, P.iron, 'plain'));
  for (const [a, b] of [[[x(-4.8), 8], [x(-4.8), -8]], [[x(6.8), -8], [x(6.8), 8]], [[x(-5), -7.8], [x(7), -7.8]], [[x(7), 7.8], [x(-5), 7.8]]]) k.merlons(a, b, T); for (const n of [-6, -3, 0, 3, 6]) k.box(x(-5.02), n, 0.1, 0.35, 0.7, 7.4, P.dark, 'plain');
}
const MX = -S + 7 + D.hallInner / 2 + D.hallWall, MN = -45.6; // مركز المسجد: الركن الجنوبي الغربي بجوار السور. البعد عن السور تقديري
function mosque(k) {
  const x = MX, n = MN, I = D.hallInner / 2, W = D.hallWall, O = I + W, H = D.hallHeight, L = P.lime, pl = 'plaster', dep = D.porticoDepth, ph = D.porticoHeight, e = O + dep, Q = Math.PI / 2;
  const seg = (x0, n0, x1, n1, y0 = 0, y1 = H, hit = y0 === 0) => k.block(x0, n0, x1, n1, y0, y1, L, pl, hit);
  seg(x - O, n - O, x - I, n + O); // جدار القبلة
  for (const s of [-1, 1]) { const a = s < 0 ? n - O : n + I, b = a + W; seg(x - I, a, x - 0.8, b); seg(x + 0.8, a, x + I, b); seg(x - 0.8, a, x + 0.8, b, 2.6); for (const c of [-4.6, 4.6]) for (const q of [a - 0.03, b + 0.03]) k.door(x + c, q, 1.25, 2.3, Q); for (const q of [a, b]) k.archPanel(x + 2.6, q, 5.2, 0.8, 1.05, Q); }
  seg(x + I, n - O, x + O, n - 1.1); seg(x + I, n + 1.1, x + O, n + O); seg(x + I, n - 1.1, x + O, n + 1.1, 3.1); k.box(x + O + 0.05, n, 0.1, 3, 0.7, 3.6, P.pink, pl); // الباب الشرقي ولوحة التأسيس (بلا نص)
  for (const s of [-1, 1]) { for (const q of [x + O, x + I]) k.archPanel(q, n + s * 2.8, 1.2, 0.8, 1.5, 0, { fill: P.woodDark, mat: 'wood' }); k.door(x + O + 0.9, n + s * 1.12, 1.05, 2.8, Q); }
  // السقف بفتحة دائرية، ثم الرقبة والقبة
  const r = D.domeInner / 2, R = r + D.domeShell, roof = new THREE.Shape([[-O, -O], [O, -O], [O, O], [-O, O]].map((p) => new THREE.Vector2(...p))); roof.holes.push(new THREE.Path().absarc(0, 0, r, 0, Math.PI * 2, true)); k.add(new THREE.ExtrudeGeometry(roof, { depth: 0.35, bevelEnabled: false, curveSegments: k.seg }).rotateX(-Q), k.at(x, H - 0.35, n), P.lime, pl);
  const dy = H + 1.5, sg = Math.round(k.seg * 1.5); k.lathe(x, n, [[R + 0.45, H], [R + 0.45, dy - 0.12], [R + 0.05, dy]], 0, L, pl, sg); k.lathe(x, n, [[r, H - 0.35], [r, dy]], 0, L, pl, sg); k.dome(x, n, R + 0.05, D.domeRise + D.domeShell, dy, P.pink, sg); k.dome(x, n, r, D.domeRise, dy, L, sg);
  for (let i = 0; i < 4; i++) { const a = i * Q; k.archPanel(x + Math.cos(a) * (R + 0.45), n + Math.sin(a) * (R + 0.45), H + 0.18, 0.75, 1.1, a); k.archPanel(x + Math.cos(a) * (r - 0.02), n + Math.sin(a) * (r - 0.02), H + 0.18, 0.75, 1.1, a, { fill: color(0xbfe0ee) }); const [i1, j1] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i], cx = x + i1 * (O - 1.35), cn = n + j1 * (O - 1.35); k.cyl(cx, cn, 1.15, 1.12, 0.5, H, L, pl, 16); k.dome(cx, cn, 1.15, 1.15, H + 0.5, P.pink, 16); { const t = new THREE.Shape([[0, 0], [-i1 * 3.6, 0], [0, -j1 * 3.6]].map((p) => new THREE.Vector2(...p))); k.add(new THREE.ExtrudeGeometry(t, { depth: 1.9, bevelEnabled: false }).rotateX(-Q), k.at(x + i1 * I, H - 2.2, n + j1 * I), L, pl); } } // الحنايا الركنية مبسطة
  k.lathe(x, n, [[0.05, 0], [0.34, 0.25], [0.08, 0.6], [0.2, 0.8], [0.02, 1.2]], dy + D.domeRise + D.domeShell - 0.05, P.teal, pl, 10);
  // الداخل: محراب، ومنبر بثلاث درجات عن يمينه، وفرش
  k.lathe(x - I - 0.15, n, [[0.95, 0], [0.95, 2.4], [0.6, 3], [0.02, 3.5]], 0, P.pink, pl, 14, 0, Math.PI); for (const s of [-1, 1]) k.box(x - I + 0.04, n + s * 1.2, 0.14, 0.35, 3.7, 0, L, pl); k.box(x - I + 0.06, n, 0.1, 3, 0.6, 3.9, P.pink, pl);
  for (let i = 0; i < 3; i++) k.box(x - I + 0.45 + i * 0.45, n + 2.6, 0.45, 1, 0.9 - i * 0.3, 0, L, pl); k.block(x - I, n - I, x + I, n + I, 0.02, 0.09, color(0x8c3b32), 'plain'); for (let i = 1; i < 12; i++) k.block(x - I + i * 1.3, n - I, x - I + i * 1.3 + 0.06, n + I, 0.09, 0.1, P.brass, 'plain');
  // الأروقة: شمال وشرق وجنوب. العقود تتناوب بين المدبب والمفصص كما في الصورة، على أعمدة ضخمة
  const ar = (odd) => ({ h: ph, bays: 5, w: 2.45, spring: 2.45, radius: 0.55, th: 0.85, lobed: (i) => i % 2 === odd }), f = e - 0.45; k.arcade([x - O, n + f], [x + O, n + f], ar(0)); k.arcade([x - O, n - f], [x + O, n - f], ar(0)); k.arcade([x + f, n - O], [x + f, n + O], ar(0));
  for (const s of [-1, 1]) { const one = { h: ph, bays: 1, w: 2.9, spring: 2.3, th: 0.85, lobed: () => true, hit: false }; k.arcade([x + O, n + s * f], [x + e, n + s * f], one); k.arcade([x + f, n + s * O], [x + f, n + s * e], one); k.block(x + e - 0.9, n + s * f - 0.45, x + e, n + s * f + 0.45, 0, ph, L, pl, true); k.block(x - O - 0.4, n + s * (O + dep / 2) - dep / 2, x - O, n + s * (O + dep / 2) + dep / 2, 0, ph + 0.3, L, pl, true); }
  k.block(x - O, n + O, x + O, n + e, ph, ph + 0.3, L, pl); k.block(x - O, n - e, x + O, n - O, ph, ph + 0.3, L, pl); k.block(x + O, n - e, x + e, n + e, ph, ph + 0.3, L, pl);
  const bay = (2 * O) / 5; for (let i = 0; i < 5; i++) { const t = -O + (i + 0.5) * bay, E = -e + ((i + 0.5) * 2 * e) / 5; for (const s of [-1, 1]) { k.dome(x + t, n + s * (O + dep / 2), 1.5, 0.75, ph + 0.3, P.lime, 16); k.box(x + t + bay / 2 - 0.2, n + s * (e + 0.3), 0.12, 0.7, 0.1, ph - 0.55, P.woodDark, 'wood'); } if (i < 4) k.dome(x + O + dep / 2, n + E, i === 2 ? 1.75 : 1.6, i === 2 ? 0.95 : 0.8, ph + 0.3, P.lime, 16); }
  k.block(x - O - 0.4, n - e - 0.5, x + e + 0.5, n + e + 0.5, -0.02, 0.05, P.stone, pl); k.block(x + e, n - e - 0.5, x + e + 0.9, n + e + 0.5, 0, 0.16, P.lime, pl); k.block(x - O, n + e, x + e + 0.9, n + e + 0.9, 0, 0.16, P.lime, pl); // المصطبة أوطى من الواقع حتى يمر اللاعب بلا درج
  // المئذنة: ملاصقة للركن الشمالي الشرقي من القاعة وتخترق سقف الرواق، 19م
  const mr = D.minaretDiameter / 2, mx = x + O + 0.7, mn = n + O + 0.7, T = D.minaretHeight, by = 12.7, br = 2.12; k.circle(mx, mn, mr); k.lathe(mx, mn, [[mr, 0], [mr * 0.9, by - 1.7]], 0, L, pl); k.box(mx + mr * 0.93, mn + 0.2, 0.12, 0.22, 0.45, by - 3.6, P.dark, 'plain');
  const c0 = mr * 0.9, rows = 7; for (let i = 0; i < rows; i++) { const a = c0 + ((br - 0.05 - c0) * i) / rows, q = c0 + ((br - 0.05 - c0) * (i + 1)) / rows, y = by - 1.7 + (i * 1.7) / rows; k.lathe(mx, mn, [[a, 0], [q + 0.06, 0.14], [q, 1.7 / rows]], y, L, pl, k.seg); if (k.q === 'desktop') for (let j = 0; j < 22; j++) { const t = ((j + (i % 2) / 2) / 22) * Math.PI * 2; k.box(mx + Math.cos(t) * (q + 0.03), mn + Math.sin(t) * (q + 0.03), 0.1, 0.24, 0.11, y + 0.06, P.pink, pl, t); } } // نقش العنق
  const bal = new THREE.CylinderGeometry(br, br, 2.5, 24, 1, true); k.add(bal, k.at(mx, by + 1.25, mn), color(0xffffff), 'lattice', [12, 1]); k.cyl(mx, mn, br + 0.04, br + 0.04, 0.12, by - 0.06, P.woodDark, 'wood', 24); k.cyl(mx, mn, br + 0.14, br + 0.1, 0.13, by + 2.5, P.woodDark, 'wood', 24);
  k.lathe(mx, mn, [[0.98, by], [0.95, by + 2.6], [0.74, T - 1.9], [0.5, T - 1.25], [0.03, T - 0.85]], 0, L, pl, 20); k.lathe(mx, mn, [[0.03, 0], [0.2, 0.15], [0.05, 0.38], [0.02, 0.9]], T - 0.9, P.teal, pl, 10);
}
/** جناح أبيض منخفض بعقود وأبواب. face: 'e' أو 'w' أو 's' اتجاه الواجهة */
function wing(k, x0, n0, x1, n1, face, bays, h = D.barracksHeight) {
  k.block(x0, n0, x1, n1, 0, h, P.lime, 'plaster', true); const s = { e: [[x1, n0], [x1, n1], 1, 0], w: [[x0, n1], [x0, n0], -1, 0], s: [[x0, n0], [x1, n0], 0, -1], n: [[x1, n1], [x0, n1], 0, 1] }[face], [a, b, dx, dn] = s, o = 0.28, A = [a[0] + dx * o, a[1] + dn * o], B = [b[0] + dx * o, b[1] + dn * o];
  k.arcade(A, B, { h, bays, w: 2, spring: 2.1, th: 0.55, hit: false }); k.merlons(A, B, h, { w: 0.6, h: 0.4, gap: 0.5, th: 0.3, col: P.lime, mat: 'plaster' });
  for (let i = 0; i < bays; i++) { const t = (i + 0.5) / bays, x = a[0] + (b[0] - a[0]) * t + dx * 0.05, n = a[1] + (b[1] - a[1]) * t + dn * 0.05, R = dx ? 0 : Math.PI / 2; if (i % 3 !== 1) k.door(x, n, 1.2, 2.1, R, { rich: false }); else k.archPanel(x, n, 1.1, 0.8, 1.2, R, { fill: P.woodDark, mat: 'wood' }); if (dx) k.box(a[0] + (b[0] - a[0]) * t + dx * 0.95, n + 1.6, 1, 0.12, 0.1, h - 0.5, P.woodDark, 'wood'); }
}
function interior(k) {
  k.block(-S + 1.5, -S + 1.5, S - 1.5, S - 1.5, -0.03, 0.01, color(0xf6dda8), 'earth');
  wing(k, S - 8.5, 10, S - 1.5, 56, 'w', 14); wing(k, S - 8.5, -56, S - 1.5, -10, 'w', 14); // مهاجع الجنود على طول الشرق
  wing(k, -S + 1.5, -28, -S + 7.5, -10, 'e', 5); // جناح الضباط: جنوب المدخل وشمال المسجد
  wing(k, -S + 1.5, 26, -S + 7.5, 54, 'e', 8); // جناح الخدمة شمالًا
  // مقصورة القيادة: منتصف الشرق، طابقان وأربع غرف وبينها رواق، ودرج مزدوج
  const x0 = S - 11, H = D.pavilionHeight, m = H / 2, L = P.lime, pl = 'plaster'; k.block(x0, -9, S - 1.5, 9, 0, m, L, pl, true); k.block(x0 + 1.6, -9, S - 1.5, -2.4, m, H, L, pl); k.block(x0 + 1.6, 2.4, S - 1.5, 9, m, H, L, pl); k.block(x0 + 5, -2.4, S - 1.5, 2.4, m, H, L, pl); k.block(x0 + 0.2, -9, S - 1.5, 9, H, H + 0.35, L, pl);
  k.arcade([x0 + 0.5, 9], [x0 + 0.5, -9], { h: m, y: m, bays: 7, w: 1.9, spring: 2, radius: 0.24, th: 0.45, hit: false }); k.merlons([x0 + 0.4, 9], [x0 + 0.4, -9], H + 0.35, { w: 0.6, h: 0.45, th: 0.3, col: L, mat: pl }); for (const n of [-6, 6]) { k.door(x0 + 1.56, n, 1.3, 2.3, 0, { y: m }); k.archPanel(x0, n * 1.32, 1.3, 0.8, 1.4, 0, { fill: P.woodDark, mat: 'wood' }); k.archPanel(x0, n * 1.08, 1.3, 0.8, 1.4, 0, { fill: P.woodDark, mat: 'wood' }); }
  k.block(x0 - 1.8, -1.6, x0, 1.6, 0, m, L, pl, true); for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const a = 1.6 + i * 0.42, y = (m * (12 - i)) / 13; k.block(x0 - 1.8, s < 0 ? -a - 0.42 : a, x0, s < 0 ? -a : a + 0.42, 0, y, L, pl); } k.rect(x0 - 1.8, -6.7, x0, 6.7); k.door(x0 - 1.84, 0, 1.4, 2.3);
  // البئر: قرب السور الغربي بين المدخل وجناح الخدمة
  const wx = -S + 6, wn = 17; k.lathe(wx, wn, [[1.5, 0], [1.4, 1], [1.05, 1], [1.05, 0.2], [0.01, 0.2]], 0, P.stone, pl, 20); k.circle(wx, wn, 1.5); for (const s of [-1, 1]) k.box(wx, wn + s * 1.25, 0.2, 0.2, 2.5, 0, P.wood, 'wood'); k.box(wx, wn, 0.2, 3, 0.2, 2.5, P.wood, 'wood'); k.cyl(wx, wn, 0.22, 0.26, 0.4, 1.5, P.wood, 'wood', 10);
  // الإسطبلات والحمّام ومستودع الذخيرة: موجودة في المصادر لكن موضعها هنا تقديري
  wing(k, 14, S - 8.5, 50, S - 1.5, 's', 11, 4); for (let i = 0; i < 4; i++) k.block(17 + i * 8, S - 11.2, 21 + i * 8, S - 10.4, 0, 0.75, P.stone, pl, true); // معالف
  k.block(6, -S + 1.5, 26, -S + 11, 0, 3.4, L, pl, true); k.cyl(12, -S + 6, 3.5, 3.45, 0.7, 3.4, L, pl, 24); k.dome(12, -S + 6, 3.45, 2.7, 4.1, P.pink, 24); for (const [i, j] of [[18.5, 3.6], [22.3, 3.6], [18.5, 7], [22.3, 7]]) { k.dome(i, -S + j, 1.55, 1.2, 3.4, P.pink, 16); k.box(i, -S + j, 0.3, 0.3, 0.25, 4.5, P.dark, 'plain'); } k.door(16, -S + 11.05, 1.2, 2.1, Math.PI / 2); k.archPanel(10, -S + 11, 1.3, 0.8, 1.2, Math.PI / 2); // الحمّام عند السور الجنوبي كما في الصورة العلوية
  k.block(-6, S - 12, 2, S - 6, 0, 1.3, P.mud, 'mud', true); k.box(-2, S - 12.05, 1.5, 0.12, 1.1, 0, P.wood, 'wood'); // فتحة مستودع الذخيرة
}
const BASIN = [-49, -22]; // حوض الوضوء: في الجهة الغربية من الساحة، وفيه نحو عشرة بزابيز
function daily(k) {
  const [bx, bn] = BASIN; k.block(bx - 1.2, bn - 3.4, bx - 1, bn + 3.4, 0, 1.05, P.lime, 'plaster'); k.block(bx + 0.8, bn - 3.4, bx + 1, bn + 3.4, 0, 1.05, P.lime, 'plaster'); for (const s of [-1, 1]) k.block(bx - 1.2, bn + s * 3.3 - 0.1, bx + 1, bn + s * 3.3 + 0.1, 0, 1.05, P.lime, 'plaster'); k.rect(bx - 1.2, bn - 3.4, bx + 1, bn + 3.4); for (let i = 0; i < 10; i++) k.box(bx + 1.08, bn - 2.93 + i * 0.65, 0.18, 0.05, 0.05, 0.62, P.brass, 'plain'); k.block(bx + 1, bn - 3.4, bx + 1.7, bn + 3.4, 0, 0.05, P.stone, 'plaster');
  prop.coffee(k, S - 17, 13); prop.mat(k, S - 17, 16.2, 3, 2); // مجلس الجد أمام المهاجع
  for (const [x, n, z] of [[-53.5, 22, 1.1], [-52.8, 22.5, 0.9], [-53.9, 23, 0.8], [S - 10.4, 17.3, 1]]) prop.jar(k, x, n, z); prop.rope(k, -57, 19.3); prop.rope(k, -56, 15, 0); prop.basket(k, -55.2, 19.6); prop.basket(k, -41.3, 38.2, 1.1, 0x7a4320); prop.basket(k, -41.9, 37.5, 1, 0x5a2d18); for (const [x, n] of [[-40.6, 37.4], [-40.4, 38.1], [-40.9, 38.8]]) prop.sack(k, x, n);
  for (const x of [15, 22.4, 29.8]) for (const s of [0, 1]) k.box(x + s * 3.6, -12, 0.12, 0.12, 2.15, 0, P.wood, 'wood'); for (const x of [15, 22.4, 29.8]) k.box(x + 1.8, -12, 4, 0.1, 0.1, 2.1, P.woodDark, 'wood'); // مشاجب البشوت
}
/**
 * يبني المشهد. لا يستخدم document أو window.
 * createCharacter(role, { pose, seed, quality }): اختيارية، ترجع { group, update(t) } من مجسمات اللعبة. القدم عند y=0 والوجه نحو +z. إذا رجعت null نستخدم البديل
 * @param {{data?:object, quality?:'mobile'|'desktop', createCharacter?:Function}} o
 */
export function buildQasrIbrahim({ data = null, quality = 'mobile', createCharacter = null } = {}) {
  const osm = data || { meta: { radius: SITE.radius } }, angle = orientation(osm, D.side), colliders = new Colliders(), materials = createMaterials(quality), k = new Kit({ materials, colliders, angle, quality }), group = new THREE.Group(); group.name = SITE.id;
  walls(k); towers(k); gate(k); mosque(k); interior(k); daily(k); group.add(k.finish(), createGround(quality, SITE.radius, 'sand'));
  const c = Math.cos(angle), s = Math.sin(angle), exclude = (x, n) => Math.abs(x * c + n * s) < S + 7 && Math.abs(-x * s + n * c) < S + 7, around = createSurroundings(osm, { colliders, exclude, quality });
  const inner = [[31, -50], [33.5, -48], [-22, 40], [-25, 43], [38, 40]].map((p) => k.world(...p)); inner.forEach(([x, n]) => k.col.add([Array.from({ length: 6 }, (_, i) => [x + Math.cos(i * 1.047) * 0.35, n + Math.sin(i * 1.047) * 0.35])])); // نخيل الساحة: تقديري
  // palm groves beyond the town around the palace (the town itself is the game's)
  const ring = grove(0, 0, 150, 300, quality === 'desktop' ? 1800 : 1000, 79).map(([x, n, o]) => [...k.world(x, n), o]);
  const palms = createPalms([...around.palms, ...inner, ...ring], { quality }); group.add(around.group, palms.group);
  const V = (x, n, y = 0) => { const p = k.world(x, n); return [p[0], y, -p[1]]; };
  // الماء: حوض الوضوء وقاع البئر
  const flat = (p, w, d, y) => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(p[0], y, -p[1]), water = createWater(), pools = new THREE.Group(); pools.rotation.y = angle; for (const g of [flat(BASIN, 1.8, 6.4, 0.86), new THREE.CircleGeometry(1.03, 20).rotateX(-Math.PI / 2).translate(-S + 6, 0.45, -17)]) { const m = new THREE.Mesh(g, water.material); m.receiveShadow = true; pools.add(m); } group.add(pools);
  // الناس
  const person = (role, o) => { const own = createCharacter?.(role, o); return own ? { update() {}, ...own } : createPerson(role, o); };
  const yaw = (a, b) => { const p = V(...a), q = V(...b); return Math.atan2(q[0] - p[0], q[2] - p[2]); }, people = [], stand = (role, pose, at, look, id) => { const p = person(role, { pose, seed: people.length + 1, quality }), v = V(...at); p.group.position.set(...v); p.group.rotation.y = yaw(at, look); group.add(p.group); colliders.add([Array.from({ length: 6 }, (_, i) => [v[0] + Math.cos(i * 1.047) * 0.3, -v[2] + Math.sin(i * 1.047) * 0.3])]); people.push({ ...p, id, position: v }); };
  stand('guide', 'explain', [-S - 8, 5.6], [-S - 14, 3], 'guide'); stand('grandfather', 'sit', [S - 16.45, 13], [S - 24, 12.2], 'grandfather'); stand('worker', 'pull', [-S + 7.9, 17], [-S + 6, 17], 'well-worker'); stand('farmer', 'water', [-22.9, 39.4], [-22, 40], 'palm-farmer'); stand('guide', 'idle', [18.6, -10.6], [16, -4], 'bisht-host');
  for (const [i, path] of [[[-30, -6], [10, -4], [30, -9.6]], [[-29, -7], [11, -5], [31, -10.6]]].entries()) { const p = walker(person('woman', { pose: 'walk', seed: i, quality }), path.map((q) => { const v = V(...q); return [v[0], v[2]]; }), 0.8, i * 0.6); group.add(p.group); people.push({ ...p, id: 'visitor-' + i }); }
  const carrier = walker(person('worker', { pose: 'walk', seed: 5, quality }), [[-38, 36], [-20, 20], [20, 36], [40, 36]].map((q) => { const v = V(...q); return [v[0], v[2]]; }), 1); group.add(carrier.group); people.push({ ...carrier, id: 'carrier' });
  // بشوت معلقة، طيور، غبار
  const cloth = createCloth([15, 22.4, 29.8].flatMap((x, i) => [0, 1, 2].map((j) => ({ position: V(x + 0.65 + j * 1.15, -12, 2.08), yaw: angle, w: 0.98, h: 1.5, color: [0x5a3620, 0x1d1b1c, 0xe2cba2, 0x8a6238, 0xf0e4cc, 0x3a2a22][(i * 3 + j) % 6], trim: 0xe3b34a })))); for (const x of [15, 22.4, 29.8]) k.rect(x - 0.1, -12.2, x + 3.7, -11.8);
  const birds = createBirds({ flock: { center: [V(-10, -10)[0], V(-10, -10)[2]], radius: 34, height: 17, count: quality === 'desktop' ? 16 : 9 }, ground: { count: 9, points: [[-46, -19], [S - 20, 9], [-20, 37]].map((p) => { const v = V(...p); return [v[0], v[2]]; }) } }), dust = createDust(quality); group.add(cloth.group, birds.group, dust.group);
  // أماكن الأصوات. الملفات يضيفها الفريق برخصة مكتوبة. الأذان تسجيل حقيقي مرخص فقط، ولا يُولَّد
  const sounds = [{ id: 'water', position: V(...BASIN, 0.8), radius: 14, volume: 0.6 }, { id: 'well', position: V(-S + 6, 17, 1), radius: 10, volume: 0.5 }, { id: 'birds', position: V(0, 0, 14), radius: 120, volume: 0.45 }, { id: 'wind', position: null, volume: 0.2 }, { id: 'adhan', position: V(MX + 9.9, MN + 9.9, 14), radius: 160, volume: 0.5, needsRecording: true, rule: 'مرة واحدة من بعيد، وتتوقف المهام أثناءه' }];
  const spawn = { position: V(-S - 34, 14), lookAt: V(-S - 3, 2, 5) };
  // مسار المرشد. لا مهمة داخل المسجد: نقطته في الساحة أمام الرواق
  const missions = [
    { id: 'gate', title: 'البوابة الغربية', position: V(-S - 10, 3), lookAt: V(-S - 4, 3, 3) },
    { id: 'well', title: 'بئر القصر', position: V(-S + 9.5, 17), lookAt: V(-S + 6, 17, 1) },
    { id: 'officers', title: 'جناح الضباط', position: V(-S + 12, -19), lookAt: V(-S + 7, -19, 2) },
    { id: 'mosque-view', title: 'مسجد القبة (من الخارج)', position: V(-14, -30), lookAt: V(MX, MN, 9), quiet: true },
    { id: 'pavilion', title: 'مقصورة القيادة', position: V(S - 19, 0), lookAt: V(S - 11, 0, 5) },
    { id: 'barracks', title: 'مهاجع الجنود', position: V(S - 14, 30), lookAt: V(S - 8, 30, 2) },
    { id: 'cannon-tower', title: 'برج المدفع', position: V(-42, 52), lookAt: V(-S, S, 9) },
  ];
  return { id: SITE.id, group, colliders, spawn, missions, people, sounds, sources: SOURCES, dimensions: DIMENSIONS, hasMapData: !!(osm.buildings || []).length, update(x, z, t = 0) { palms.update(x, z, t); water.update(t); around.update(t); cloth.update(t); birds.update(x, z, t); dust.update(x, z, t); for (const p of people) if (Math.hypot(p.group.position.x - x, p.group.position.z - z) < 70 || p.id.startsWith('visitor') || p.id === 'carrier') p.update(t); }, dispose() { group.traverse((o) => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) { m.map?.dispose(); m.normalMap?.dispose(); m.dispose(); } o.dispose?.(); }); } };
}
