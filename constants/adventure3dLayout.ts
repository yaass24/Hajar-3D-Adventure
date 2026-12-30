import type { StageKey } from './content';
import { PALACE_V2, PALACE_V2_NODES, PALACE_V2_START } from './palaceSite';
import { SITE_STAGES } from './siteStages';

/** Pure layout data for the post-oasis 3D worlds. No React / Three imports. */
export type WorldKey = Exclude<StageKey, 'oasis'>;
/** Delivery voyage: sail out to the merchant boat, hand over the order, sail back. */
export const UQAIR_VOYAGE = { out: 14, stop: 6, back: 12, distance: 46 } as const;
export const UQAIR_RETURN_VOYAGE_SECONDS = UQAIR_VOYAGE.out + UQAIR_VOYAGE.stop + UQAIR_VOYAGE.back;
/** The dhow rests at x 10, z -3.7 and sails bow-first (+x) out of the harbour; the merchant boat waits alongside. */
export const UQAIR_MERCHANT_BOAT = { x: 10 + UQAIR_VOYAGE.distance + 0.8, z: -1.3 } as const;
/** Gameplay stand-in for India, the far shore Al-Uqair traded with: an island past the merchant boat. */
export const UQAIR_INDIA_ISLAND = { x: 10 + UQAIR_VOYAGE.distance + 10.5, z: -0.5, r: 6.2 } as const;
const easeInOut = (t: number) => t * t * (3 - 2 * t);
/** How far (m) the dhow is from its berth, elapsed seconds into the voyage. */
export function uqairVoyageOffset(elapsed: number) {
  const { out, stop, back, distance } = UQAIR_VOYAGE;
  if (elapsed <= out) return distance * easeInOut(Math.max(0, elapsed / out));
  if (elapsed <= out + stop) return distance;
  return distance * (1 - easeInOut(Math.min(1, (elapsed - out - stop) / back)));
}
/** 0 = order still on the dhow, 1 = handed to the merchant boat. */
export function uqairDeliveryProgress(elapsed: number) {
  const start = UQAIR_VOYAGE.out + 0.6;
  return Math.max(0, Math.min(1, (elapsed - start) / 2.2));
}
export interface WorldNode { id: string; name: string; kind: string; x: number; z: number }
export interface WorldCollider { x: number; z: number; rx: number; rz: number }

export const WORLD_BOUNDS = { minX: -12, maxX: 12, minZ: -19, maxZ: 19 };
/** Al-Qaisariya's side alleys (must match the souk scene): which side of the nave and at what z. */
export const SOUK_ALLEY_DOORS: { side: -1 | 1; z: number }[] = [{ side: -1, z: -10 }, { side: 1, z: -4 }, { side: 1, z: 10.6 }, { side: -1, z: 2 }];
/** The quest shops sit inside the side alleys: shop centre x, the alley's z, the side of the alley (w) and its goods. */
export const QUEST_SHOPS: { id: string; x: number; alleyZ: number; w: -1 | 1; kind: number }[] = [
  { id: 'dates', x: -16.95, alleyZ: 2, w: -1, kind: 1 },
  { id: 'syrup', x: -16.95, alleyZ: -10, w: 1, kind: 1 },
  { id: 'paste', x: 16.95, alleyZ: 10.6, w: -1, kind: 1 },
  { id: 'bisht', x: 16.95, alleyZ: -4, w: -1, kind: 0 },
  { id: 'packaging', x: 20.15, alleyZ: -4, w: 1, kind: 4 },
];
/** Where the shopkeeper stands inside a quest shop, facing the alley. */
export const questShopKeeper = (q: { x: number; alleyZ: number; w: -1 | 1 }) => ({ x: q.x + 0.5, z: q.alleyZ + q.w * (1.7 + 1.4), rot: q.w > 0 ? Math.PI : 0 });
const questNode = (id: string) => { const q = QUEST_SHOPS.find(s => s.id === id)!; return { x: q.x, z: q.alleyZ + q.w * 0.65 }; };
export const SOUK_ALLEY_WALK = SOUK_ALLEY_DOORS.map(a => a.side > 0 ? { x0: 7, x1: 25, z0: a.z - 1.25, z1: a.z + 1.25 } : { x0: -25, x1: -7, z0: a.z - 1.25, z1: a.z + 1.25 });
export const OUTDOOR_GATE_Z = { market: 13.2, factory: 12.5, exhibition: 13.2 } as const;
/** The factory's street gate (sign beam on turquoise pillars) stands in front of the hall. */
export const FACTORY_GATE_PORTAL_Z = OUTDOOR_GATE_Z.factory + 2.6;
export const WORLD_START = { x: 0, z: 11, yaw: Math.PI };
/** The open-book monument stands across the walkway, facing the arriving player, like the real entrance. */
export const QARAH_BOOK = { x: 0, z: 6.4, yaw: 0 } as const;
export const WORLD_STARTS: Record<WorldKey, { x: number; z: number; yaw: number }> = {
  qarah: WORLD_START,
  // Start outside the palace so the dome, minaret and gate are seen together before entering.
  palace: PALACE_V2 ? PALACE_V2_START : { x: -5.5, z: 18.3, yaw: -2.8 },
  market: { x: -1.5, z: 18.6, yaw: Math.PI },
  uqair: { x: 3, z: 8, yaw: 2.85 },
  factory: { x: 0, z: 18.4, yaw: Math.PI },
  exhibition: { x: 0, z: 18, yaw: Math.PI },
  jawatha: { x: 0, z: 13.5, yaw: Math.PI },
  harah: { x: -1.5, z: 13, yaw: Math.PI },
  farms: { x: 0, z: 14, yaw: Math.PI },
  asfar: { x: 0, z: 14, yaw: Math.PI },
};
export const COLLIDER_MARGIN = 0.4;
export const INTERACTION_RANGE = 2.3;

/** The original compact palace's tour (duo mode, and the fallback when PALACE_V2 is off). */
export const PALACE_LEGACY_NODES: WorldNode[] = [
    { id: 'guide', name: 'المرشد', kind: 'npc', x: 0, z: 7 },
    { id: 'courtyard', name: 'جدار الفناء', kind: 'checkpoint', x: -5, z: 1 },
    { id: 'corridor', name: 'أدلة الرواق', kind: 'checkpoint', x: 4, z: -6 },
    { id: 'room', name: 'قصة القصر', kind: 'checkpoint', x: 0, z: -14 },
  ];
export const WORLD_NODES: Record<WorldKey, WorldNode[]> = {
  qarah: [
    { id: 'echo', name: 'محرار المغارة', kind: 'puzzle', x: -7, z: 5 },
    { id: 'light', name: 'عينات الصخر', kind: 'puzzle', x: 6, z: -2 },
    { id: 'shadow', name: 'إطلالة الخريطة', kind: 'puzzle', x: -5, z: -12 },
  ],
  palace: PALACE_V2 ? PALACE_V2_NODES : PALACE_LEGACY_NODES,
  market: [
    // the shops are inside the side alleys (ممرات), not out in the main nave
    { id: 'dates', name: 'دكان التمور', kind: 'stall', ...questNode('dates') },
    { id: 'paste', name: 'دكان العجوة', kind: 'stall', ...questNode('paste') },
    { id: 'syrup', name: 'دكان الدبس', kind: 'stall', ...questNode('syrup') },
    { id: 'bisht', name: 'دكان البشوت', kind: 'craftsman', ...questNode('bisht') },
    { id: 'packaging', name: 'دكان التغليف', kind: 'stall', ...questNode('packaging') },
  ],
  uqair: [
    { id: 'meet', name: 'النوخذة', kind: 'npc', x: 5.5, z: 3.5 },
    { id: 'customs', name: 'مبنى الجمارك', kind: 'discovery', x: -4.8, z: -0.5 },
    { id: 'khan', name: 'الخان', kind: 'discovery', x: 4.8, z: -1.2 },
    { id: 'fardah', name: 'الفرضة', kind: 'discovery', x: -3.5, z: -7 },
    { id: 'crate1', name: 'صندوق التمور الأول', kind: 'cargo', x: -4.5, z: -5 },
    { id: 'crate2', name: 'صندوق التمور الثاني', kind: 'cargo', x: 0, z: -6 },
    { id: 'crate3', name: 'صندوق التمور الثالث', kind: 'cargo', x: 4, z: -5 },
    { id: 'sort', name: 'ترتيب الشحنة', kind: 'puzzle', x: 0, z: -2 },
    { id: 'load', name: 'رصيف المركب', kind: 'dock', x: 11.2, z: -1.5 },
    { id: 'approach', name: 'نقطة صعود المركب', kind: 'dock', x: 11.35, z: -1.85 },
    { id: 'board', name: 'صعود المركب', kind: 'ship', x: 11.35, z: -3.65 },
    { id: 'unload', name: 'تفريغ الحمولة', kind: 'cargo', x: 8.3, z: -3.65 },
    { id: 'voyage', name: 'أبحر لتسليم الطلبية', kind: 'ship', x: 8.3, z: -3.65 },
    { id: 'return', name: 'تحدث مع النوخذة', kind: 'npc', x: 5.5, z: 3.5 },
  ],
  factory: [
    { id: 'wash', name: 'الفرز والغسيل', kind: 'station', x: -7, z: 7 },
    { id: 'extract', name: 'الاستخلاص', kind: 'station', x: 7, z: 3 },
    { id: 'filter', name: 'الترشيح والفصل', kind: 'station', x: -7, z: -3 },
    { id: 'concentrate', name: 'التركيز والتبخير', kind: 'station', x: 7, z: -9 },
    { id: 'fill', name: 'الفحص والتعبئة', kind: 'station', x: 0, z: -16 },
  ],
  exhibition: [
    { id: 'booth', name: 'جناح هجر', kind: 'booth', x: 0, z: -9 },
    { id: 'visitor0', name: 'زائرة مهتمة بالتراث', kind: 'visitor', x: -6, z: -1 },
    { id: 'visitor1', name: 'زائر يحب الهدايا', kind: 'visitor', x: 6, z: -3 },
    { id: 'visitor2', name: 'زائر يسأل عن الطعم', kind: 'visitor', x: 0, z: 7 },
  ],
  jawatha: [
    { id: 'guide', name: 'المرشد', kind: 'npc', x: -1.6, z: 6.2 },
    { id: 'info1', name: 'لوحة البناء', kind: 'discovery', x: -6.5, z: 5.2 },
    { id: 'info2', name: 'لوحة الجمعة', kind: 'discovery', x: 6.8, z: 4.9 },
    { id: 'info3', name: 'لوحة العمارة', kind: 'discovery', x: 9.2, z: -7.2 },
    { id: 'timeline', name: 'ترتيب تاريخ المسجد', kind: 'puzzle', x: -0.6, z: 6.4 },
  ],
  harah: [
    { id: 'farmer', name: 'الفلاح', kind: 'npc', x: 1.5, z: 7.4 },
    { id: 'spring', name: 'حوض العين', kind: 'discovery', x: -3.5, z: 2.6 },
    { id: 'rivers', name: 'أنهار العين', kind: 'discovery', x: 8.5, z: 3.0 },
    { id: 'water', name: 'بوابات الري', kind: 'puzzle', x: 4.8, z: 8.6 },
  ],
  farms: [
    { id: 'farmer', name: 'الفلاح', kind: 'npc', x: -1.8, z: 4.4 },
    { id: 'roses', name: 'حقل الورد الحساوي', kind: 'puzzle', x: -4.2, z: 1.2 },
    { id: 'lemon', name: 'بستان اللومي', kind: 'puzzle', x: 4.6, z: 1.2 },
    { id: 'rice', name: 'حقل الأرز', kind: 'discovery', x: -2.2, z: 7.6 },
    { id: 'jameed', name: 'ركن الجميد', kind: 'discovery', x: 6.0, z: 6.6 },
  ],
  asfar: [
    { id: 'guide', name: 'المرشد البيئي', kind: 'npc', x: 2.6, z: 8.2 },
    { id: 'reserve', name: 'لوحة المحمية', kind: 'discovery', x: -2, z: 6.6 },
    { id: 'drain', name: 'لوحة ماء الواحة', kind: 'discovery', x: 6.5, z: 0.4 },
    { id: 'birds', name: 'منظار رصد الطيور', kind: 'puzzle', x: 0, z: -0.6 },
  ],
};

/** Qarah rock pillars: shared by geometry and collision. */
export const QARAH_ROCKS: { x: number; z: number; h: number; r: number; seed: number }[] = [
  { x: -10.4, z: 10.2, h: 6, r: 1.3, seed: 1 }, { x: 10, z: 10, h: 7, r: 1.5, seed: 2 },
  { x: 4.7, z: 7, h: 4.4, r: 0.85, seed: 3 }, { x: 10.5, z: 4, h: 5.6, r: 1.25, seed: 4 },
  { x: -10.8, z: -0.4, h: 6.4, r: 1.35, seed: 5 }, { x: -3.8, z: -4, h: 4, r: 0.85, seed: 6 },
  { x: 10.6, z: -7.4, h: 6, r: 1.35, seed: 7 }, { x: 4.4, z: -9.6, h: 5, r: 1.05, seed: 8 },
  { x: -10.5, z: -8.4, h: 5.4, r: 1.25, seed: 9 }, { x: -10, z: -16, h: 6, r: 1.5, seed: 10 },
  { x: 9.5, z: -15, h: 6.6, r: 1.6, seed: 11 }, { x: 4, z: -17.6, h: 4.6, r: 1.1, seed: 12 },
  { x: -2.6, z: -18, h: 5, r: 1.1, seed: 13 }, { x: 7.4, z: 12.2, h: 3.8, r: 0.9, seed: 14 },
  { x: -6.6, z: 12.3, h: 3.6, r: 0.9, seed: 15 },
];

const rocks = QARAH_ROCKS.map(r => ({ x: r.x, z: r.z, rx: r.r * 1.05, rz: r.r * 1.05 }));
const sym = (x: number, z: number, rx: number, rz: number): WorldCollider[] => [{ x: -x, z, rx, rz }, { x, z, rx, rz }];

/** The original compact palace's walls (duo mode, and the fallback when PALACE_V2 is off). */
export const PALACE_LEGACY_COLLIDERS: WorldCollider[] = [
    { x: -9.3, z: 7, rx: 2.35, rz: 3.05 }, { x: -10.6, z: 10.9, rx: 0.55, rz: 0.55 },
    { x: -4.3, z: 3.4, rx: 2.7, rz: 0.75 }, { x: 6.8, z: 3.4, rx: 5.2, rz: 0.75 },
    ...sym(4.6, 4.75, 1.4, 0.55),
    { x: -5, z: -0.6, rx: 0.65, rz: 0.65 },
    ...[0, -2.4, -4.8, -7.2, -9.6, -12].map(z => ({ x: 2.6, z, rx: 0.3, rz: 0.3 })),
    { x: 8.6, z: -6.1, rx: 0.3, rz: 6.3 }, { x: 5.6, z: -12.2, rx: 3, rz: 0.3 },
    { x: -11.1, z: -5.5, rx: 0.5, rz: 7.5 },
    ...sym(2.4, -12.6, 1.2, 0.3), ...sym(3.6, -15.7, 0.3, 3.1),
  ];
export const WORLD_COLLIDERS: Record<WorldKey, WorldCollider[]> = {
  qarah: [
    ...rocks,
    // entrance book monument
    { x: QARAH_BOOK.x, z: QARAH_BOOK.z, rx: 1.85, rz: 0.35 },
    // echo cave legs + back wall
    { x: -9.3, z: 3.1, rx: 0.8, rz: 0.75 }, { x: -9.3, z: 6.9, rx: 0.8, rz: 0.75 }, { x: -11.1, z: 5, rx: 0.8, rz: 1.9 },
    // light slot slabs + back
    { x: 8.4, z: -0.4, rx: 0.6, rz: 0.9 }, { x: 8.4, z: -3.6, rx: 0.6, rz: 0.9 }, { x: 10.8, z: -2, rx: 0.7, rz: 1.8 },
    // shadow gnomon
    { x: -5, z: -13.4, rx: 0.5, rz: 0.5 },
  ],
  palace: PALACE_V2 ? [] : PALACE_LEGACY_COLLIDERS,
  market: [
    // Al-Amiriya School beside the gate
    { x: -10.6, z: 16.6, rx: 2.9, rz: 2.9 },
    // Stall counters along both sides of the nave, open where a side alley branches off.
    ...[-1, 1].flatMap(side => {
      const gaps = SOUK_ALLEY_DOORS.filter(a => a.side === side).map(a => a.z).sort((p, q) => p - q);
      const out: { x: number; z: number; rx: number; rz: number }[] = [];
      let from = -19;
      [...gaps, 13].forEach(gz => { const to = gz === 13 ? 13 : gz - 1.25; if (to > from) out.push({ x: side * 9.4, z: (from + to) / 2, rx: 1.3, rz: (to - from) / 2 }); from = gz + 1.25; });
      return out;
    }),
    // Side alleys: walls on both sides, an end wall, and the shopfront benches.
    ...SOUK_ALLEY_DOORS.flatMap(a => [
      { x: a.side * 18.5, z: a.z - 1.55, rx: 6.6, rz: 0.3 }, { x: a.side * 18.5, z: a.z + 1.55, rx: 6.6, rz: 0.3 },
      { x: a.side * 25.2, z: a.z, rx: 0.3, rz: 1.6 },
    ]),
    ...[9.6, 4.6, -1.4, -7, -12.6].flatMap(z => sym(4.2, z, 0.3, 0.3)),
    { x: 0, z: -17.4, rx: 1.7, rz: 0.45 },
    // Stone facade piers: keep the central 4.25m entrance fully open.
    ...[
      [-9.34, 0.66], [-5.88, 0.35], [-2.65, 0.52], [2.88, 0.76], [6.3, 0.25], [9.48, 0.52],
    ].map(([x, rx]) => ({ x, z: OUTDOOR_GATE_Z.market, rx, rz: 0.34 })),
    // Freestanding sign and heritage lamp sit outside the walking line.
    { x: -5.4, z: OUTDOOR_GATE_Z.market + 1.12, rx: 1.45, rz: 0.52 },
    { x: 4.6, z: OUTDOOR_GATE_Z.market + 1.25, rx: 0.34, rz: 0.36 },
    ...[-1, 1].map(side => ({ x: side * 11, z: 17, rx: 0.72, rz: 0.72 })),
  ],
  uqair: [
    // Customs building, the khan and the small loading store leave a clear path through the yard.
    ...[-7.35, -2.25].map(x => ({ x, z: -1.1, rx: 0.22, rz: 2.2 })),
    { x: -4.8, z: -3.15, rx: 2.5, rz: 0.22 },
    ...[2.25, 7.35].map(x => ({ x, z: -1.2, rx: 0.22, rz: 2.3 })),
    { x: 4.8, z: -3.35, rx: 2.4, rz: 0.2 },
    ...[-9.65, -5.35].map(x => ({ x, z: -10, rx: 0.2, rz: 1.6 })),
    { x: -7.5, z: -11.55, rx: 2.2, rz: 0.2 },
    // Keep the player on the sand while leaving the current dock reachable.
    { x: 11.8, z: -7.2, rx: 4.2, rz: 2.1 },
    // Retain the distant shore barriers from the earlier dock layout.
    { x: 1.5, z: -15.5, rx: 4.6, rz: 4.4 },
    { x: 10.2, z: -15.5, rx: 4.1, rz: 4.4 },
  ],
  factory: [
    { x: -9.3, z: 7, rx: 1.3, rz: 1.6 }, { x: 9.2, z: 3, rx: 1.3, rz: 1.3 },
    { x: -9.3, z: -3, rx: 1.3, rz: 1.4 }, { x: 9.2, z: -9, rx: 1.3, rz: 1.3 },
    { x: 0, z: -17.6, rx: 4.6, rz: 0.7 }, { x: -10.6, z: 10.8, rx: 0.8, rz: 0.8 },
    ...[11.8, -0.2, -12.8].flatMap(z => sym(5.5, z, 0.25, 0.25)),
    // Exterior facade wings leave a 9.5m opening aligned with the interior aisle.
    ...[-1, 1].map(side => ({ x: side * 8.38, z: OUTDOOR_GATE_Z.factory, rx: 3.62, rz: 0.42 })),
    // Street gate: inner pillars, guard booths and railings out to the corner pillars.
    ...[-1, 1].map(side => ({ x: side * 8.35, z: OUTDOOR_GATE_Z.factory + 2.6, rx: 3.95, rz: 0.8 })),
    ...[-1, 1].map(side => ({ x: side * 10.4, z: 17.5, rx: 0.72, rz: 0.72 })),
    ...[-1, 1].map(side => ({ x: side * 7.35, z: 17.2, rx: 0.72, rz: 0.5 })),
    ...[-1, 1].map(side => ({ x: side * 8.5, z: 18.25, rx: 0.72, rz: 0.58 })),
  ],
  exhibition: [
    { x: 0, z: -12.2, rx: 3.2, rz: 1.8 },
    ...sym(9.3, -1, 1.8, 1.6).slice(0, 1), ...sym(9.3, -3, 1.8, 1.6).slice(1),
    ...sym(9.3, 7, 1.8, 1.6), ...sym(9.3, -13, 1.8, 1.6),
    ...sym(4.8, -16.5, 0.7, 0.7), ...sym(5.2, 11, 0.7, 0.7),
    // The entrance facade leaves a broad, unobstructed center aisle into the hall.
    ...sym(8.05, OUTDOOR_GATE_Z.exhibition, 3.95, 0.42),
    // Date tables and palms frame the plaza without blocking the approach.
    ...sym(6.6, 16.8, 1.35, 0.9), ...sym(10, 17.1, 0.7, 0.8),
    // Interior sample stands flank the main visitor aisle.
    ...sym(3.35, 9.4, 1.05, 0.82),
  ],
  jawatha: [
    // Prayer hall, porch, corner towers and the east annex.
    { x: 0, z: -2, rx: 5.6, rz: 3.8 },
    { x: -1.6, z: 2.3, rx: 1.7, rz: 0.9 },
    { x: -5.5, z: 1.7, rx: 1.1, rz: 1.1 }, { x: 5.5, z: 1.7, rx: 1.1, rz: 1.1 },
    { x: -5.5, z: -5.7, rx: 1.1, rz: 1.1 }, { x: 5.5, z: -5.7, rx: 1.1, rz: 1.1 },
    { x: 7.6, z: -3.6, rx: 1.7, rz: 1.9 },
    // Low rubble-stone wall with the entrance gap in front.
    { x: -11, z: -1, rx: 0.35, rz: 9 }, { x: 11, z: -1, rx: 0.35, rz: 9 }, { x: 0, z: -10, rx: 11, rz: 0.35 },
    { x: -6.7, z: 8, rx: 4.3, rz: 0.35 }, { x: 6.7, z: 8, rx: 4.3, rz: 0.35 },
  ],
  harah: [
    // The sunken spring basin with its railings (the steps side stays closed too: no swimming in the game).
    { x: 0, z: -4, rx: 8.3, rz: 5.6 },
    // Sluice gates at the channel split.
    { x: 4, z: 7.0, rx: 1.3, rz: 0.3 },
  ],
  farms: [
    // Rose field and lemon orchard (walk along their front edge), rice paddy bunds, jameed bench, areesh shade.
    { x: -9.5, z: -5, rx: 6.6, rz: 5.2 }, { x: 9.5, z: -5, rx: 6.6, rz: 5.2 },
    { x: -9, z: 9, rx: 6, rz: 4 },
    { x: 8.5, z: 10.2, rx: 1.7, rz: 0.5 },
    { x: 13.5, z: 8.5, rx: 1.9, rz: 1.5 },
    // Palm rows at the farm edges.
    { x: -19, z: 0, rx: 1.4, rz: 16 }, { x: 19, z: 0, rx: 1.4, rz: 16 }, { x: 0, z: -15.5, rx: 17, rz: 1 },
  ],
  asfar: [
    // The lake and its reed belt (no boardwalk: birds are watched from the sandy shore).
    { x: 0, z: -11.5, rx: 12.5, rz: 8.2 },
    // Binocular post at the shore viewpoint.
    { x: 0, z: -1.6, rx: 0.2, rz: 0.15 },
    // Reserve sign and shore sign posts.
    { x: -2, z: 5.5, rx: 0.8, rz: 0.2 }, { x: 6.5, z: -0.6, rx: 0.8, rz: 0.2 },
  ],
};

/**
 * Walkable elevations for the Port's exterior stairs and ship gangway/deck.
 * All saved positions remain XZ-only; height is safely re-derived on load.
 */
/** Ground height from a site of the environments pack (set while that stage's site is on screen). */
const SURFACE_OVERRIDE: Partial<Record<WorldKey, (x: number, z: number) => number>> = {};
export function setSurfaceOverride(stage: WorldKey, fn: ((x: number, z: number) => number) | null) { if (fn) SURFACE_OVERRIDE[stage] = fn; else delete SURFACE_OVERRIDE[stage]; }
export function worldSurfaceHeight(stage: WorldKey, x: number, z: number): number {
  const own = SURFACE_OVERRIDE[stage]; if (own) return own(x, z);
  if (stage !== 'uqair') return 0;
  if (x >= -8.72 && x <= -7.48 && z >= -2.9 && z <= 1.05) {
    return Math.max(0, Math.min(2.88, (1.05 - z) / 3.95 * 2.88));
  }
  if (x >= -8.72 && x <= -7.48 && z >= -3.45 && z < -2.9) return 2.88;
  if (x >= 10.82 && x <= 12.02 && z >= -3.38 && z <= -2) {
    const t = Math.max(0, Math.min(1, (-2 - z) / 1.38));
    return 0.14 + t * 0.48;
  }
  if (x >= 7.65 && x <= 12.45 && z >= -4.43 && z <= -3.08) return 0.62;
  return 0;
}

/** Simple reachability helper: true when (x,z) is inside bounds and outside every padded collider. */
export function isWalkable(stage: WorldKey, x: number, z: number, margin = COLLIDER_MARGIN): boolean {
  const alley = stage === 'market' && SOUK_ALLEY_WALK.some(r => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);
  if (!alley && (x < WORLD_BOUNDS.minX || x > WORLD_BOUNDS.maxX || z < WORLD_BOUNDS.minZ || z > WORLD_BOUNDS.maxZ)) return false;
  return !WORLD_COLLIDERS[stage].some(c => Math.abs(x - c.x) < c.rx + margin && Math.abs(z - c.z) < c.rz + margin);
}

/* Stages rebuilt on the environments pack take their start, mission spots and collision from the site. */
/** The original compact layouts, kept for duo mode (its shared rules are laid out there). */
export const LEGACY_NODES: Partial<Record<WorldKey, WorldNode[]>> = {};
export const LEGACY_COLLIDERS: Partial<Record<WorldKey, WorldCollider[]>> = {};
for (const [stage, spec] of Object.entries(SITE_STAGES) as [WorldKey, NonNullable<(typeof SITE_STAGES)[WorldKey]>][]) {
  LEGACY_NODES[stage] = WORLD_NODES[stage]; LEGACY_COLLIDERS[stage] = WORLD_COLLIDERS[stage];
  WORLD_STARTS[stage] = spec.start;
  WORLD_NODES[stage] = WORLD_NODES[stage].map(n => spec.nodes[n.id] ? { ...n, ...spec.nodes[n.id] } : n);
  WORLD_COLLIDERS[stage] = [];
}
