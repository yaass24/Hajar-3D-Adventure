/**
 * Pure data + logic for the 3D Al-Ahsa oasis (Stage 1).
 * No React / three imports: everything here is deterministic and unit-testable.
 *
 * World axes: x = east(+)/west(-), z = south(+, towards camera)/north(-). Units ~ metres.
 */
import { OasisDiscovery, scoreSelections } from '@/constants/adventure';

export const OASIS_SAVE_KEY = 'v3.oasis';
export const OASIS_LEGACY_KEY = 'v2.oasis';
export const HARVEST_TARGET = 6;
export const LIME_TARGET = 6;
export const PLAYER_RADIUS = 0.38;
export const INTERACT_RADIUS = 2.3;
export const WALK_SPEED = 3.1; // m/s
export const POS_SAVE_INTERVAL_MS = 4000;

export type Vec2 = { x: number; z: number };
export type BunchKind = 'ripe' | 'unripe' | 'damaged';

/* ---------- deterministic PRNG ---------- */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- layout ---------- */
export const BOUNDS = { minX: -18, maxX: 18, minZ: -62, maxZ: 9 };
export const PLAYER_START: { x: number; z: number; yaw: number } = { x: -0.6, z: 6.5, yaw: Math.PI };
/** Portrait composition: west date grove and the shorter east citrus canopy share the first view. */
export const ENTRANCE_CAMERA = { height: 7, distance: 10, lookAhead: 3, fov: 62 };
export const LIME_FARM_LABEL = { x: 1.5, y: 2.45, z: 3.4, text: 'لومي حساوي' };
export const LIME_BASKETS = [{ x: 2.0, z: 1.35, count: 8 }, { x: 1.25, z: 1.55, count: 6 }];

/** Irrigation channel (water) runs north–south east of the main path; a plank bridge crosses it. */
export const CHANNEL = { x0: 2.6, x1: 3.8, z0: -29, z1: 9 };
export const BRIDGE = { z0: -9.2, z1: -7.4 };
export const ENTRANCE_BRIDGE = { z0: 3, z1: 5 };

export interface HarvestPalm { id: string; x: number; z: number; height: number; lean: number; rot: number }
/** Ripening stage of a bunch (FAO: الحبابوك ← الكمري ← الخلال ← الرطب ← التمر); 'damaged' = cracked/spotted. */
export type DateStage = 'kimri' | 'khalal' | 'rutab' | 'tamr' | 'damaged';
export interface Bunch { id: string; palm: string; kind: BunchKind; stage: DateStage; angle: number; y: number }

/** Young fruiting palms in the harvest grove (west side) whose bunches hang within reach. */
export const HARVEST_PALMS: HarvestPalm[] = [
  { id: 'p1', x: -3.6, z: 2.2, height: 3.4, lean: 0.05, rot: 0.4 },
  { id: 'p2', x: -7.4, z: 0.4, height: 3.8, lean: -0.06, rot: 1.9 },
  { id: 'p3', x: -4.4, z: -3.8, height: 3.2, lean: 0.07, rot: 2.8 },
  { id: 'p4', x: -8.8, z: -6.2, height: 3.6, lean: 0.04, rot: 0.9 },
  { id: 'p5', x: -4.8, z: -10.4, height: 3.5, lean: -0.05, rot: 4.1 },
  { id: 'p6', x: -9.4, z: -13.2, height: 3.9, lean: 0.06, rot: 5.2 },
  { id: 'p7', x: -5.2, z: -17.0, height: 3.3, lean: -0.04, rot: 3.3 },
  { id: 'p8', x: -10.2, z: -20.4, height: 3.7, lean: 0.05, rot: 2.2 },
];

export const BUNCHES: Bunch[] = [
  { id: 'b1', palm: 'p1', kind: 'ripe', stage: 'tamr', angle: 0.6, y: 2.1 },
  { id: 'b2', palm: 'p1', kind: 'unripe', stage: 'khalal', angle: 3.4, y: 2.3 },
  { id: 'b3', palm: 'p2', kind: 'ripe', stage: 'tamr', angle: 5.6, y: 2.4 },
  { id: 'b4', palm: 'p3', kind: 'damaged', stage: 'damaged', angle: 0.2, y: 2.0 },
  { id: 'b5', palm: 'p3', kind: 'ripe', stage: 'tamr', angle: 2.9, y: 2.1 },
  { id: 'b6', palm: 'p4', kind: 'ripe', stage: 'tamr', angle: 0.9, y: 2.3 },
  { id: 'b7', palm: 'p4', kind: 'unripe', stage: 'rutab', angle: 4.0, y: 2.4 },
  { id: 'b8', palm: 'p5', kind: 'ripe', stage: 'tamr', angle: 5.9, y: 2.2 },
  { id: 'b9', palm: 'p6', kind: 'damaged', stage: 'damaged', angle: 1.2, y: 2.5 },
  { id: 'b10', palm: 'p6', kind: 'ripe', stage: 'tamr', angle: 3.8, y: 2.5 },
  { id: 'b11', palm: 'p7', kind: 'ripe', stage: 'tamr', angle: 0.4, y: 2.1 },
  { id: 'b12', palm: 'p7', kind: 'unripe', stage: 'kimri', angle: 2.6, y: 2.2 },
  { id: 'b13', palm: 'p8', kind: 'ripe', stage: 'tamr', angle: 5.0, y: 2.3 },
  { id: 'b14', palm: 'p8', kind: 'damaged', stage: 'damaged', angle: 2.0, y: 2.4 },
  { id: 'b15', palm: 'p2', kind: 'unripe', stage: 'rutab', angle: 2.4, y: 2.3 },
  { id: 'b16', palm: 'p5', kind: 'unripe', stage: 'khalal', angle: 2.7, y: 2.3 },
  { id: 'b17', palm: 'p6', kind: 'unripe', stage: 'kimri', angle: 5.6, y: 2.2 },
  { id: 'b18', palm: 'p8', kind: 'unripe', stage: 'rutab', angle: 3.6, y: 2.2 },
];
export const RIPE_IDS = BUNCHES.filter((b) => b.kind === 'ripe').map((b) => b.id);

/** What each stage looks like on the palm, and what Nakhool explains after a pick. */
export const STAGE_INFO: Record<DateStage, { name: string; color: string; look: string; verdict: string }> = {
  kimri: { name: 'الكمري (الجمري)', color: '#6F9A3A', look: 'حبات خضراء صغيرة وقاسية جدًا.', verdict: 'هذا كمري: الثمرة للحين خضراء وتكبر. باقي عليها الخلال والرطب قبل التمر.' },
  khalal: { name: 'الخلال', color: '#E0B53A', look: 'حبات صفراء لامعة ممتلئة، صلبة ومقرمشة.', verdict: 'هذا خلال: لونه أصفر وطعمه فيه قبض. لازم يمر بمرحلة الرطب قبل ما يصير تمر.' },
  rutab: { name: 'الرطب', color: '#9A5A24', look: 'نصف الحبة طري وغامق، والنصف الثاني للحين أصفر.', verdict: 'هذا رطب: لذيذ ويُؤكل طازج، بس طري وما يتحمل الخزن. للمصنع نبي مرحلة التمر.' },
  tamr: { name: 'التمر', color: '#5A3219', look: 'حبات بنية داكنة، قشرتها مجعدة قليلًا وأجف من الرطب.', verdict: 'صح! هذا تمر: آخر مراحل النضج، ويتحمل الخزن ويصلح للتصنيع.' },
  damaged: { name: 'عذق متضرر', color: '#3E2A20', look: 'حبات متشققة عليها بقع داكنة.', verdict: 'الحبات المتشققة والمبقعة ما تصلح للأكل ولا للتصنيع، نتركها.' },
};
/** The five stages in order, for the in-game guide (الحبابوك is too young to appear on the bunches). */
export const STAGE_GUIDE: { name: string; color: string; note: string }[] = [
  { name: 'الحبابوك', color: '#A9C47A', note: 'بعد التلقيح، حبات صغيرة جدًا' },
  { name: 'الكمري', color: '#6F9A3A', note: 'أخضر يكبر بسرعة، قاسٍ' },
  { name: 'الخلال', color: '#E0B53A', note: 'يتلوّن أصفر أو أحمر، صلب' },
  { name: 'الرطب', color: '#9A5A24', note: 'يلين ويغمق، يُؤكل طازجًا' },
  { name: 'التمر', color: '#5A3219', note: 'أجف وأغمق، يُخزن ويُصنّع' },
];

export const BUNCH_TEXT: Record<BunchKind, { look: string; verdictOk: string; verdictBad: string }> = {
  ripe: {
    look: 'حباته بنية كهرمانية لامعة وممتلئة، وطرية عند اللمس.',
    verdictOk: 'خلاص ناضج! هذا اللي نبيه للدبس.',
    verdictBad: '',
  },
  unripe: {
    look: 'حباته صفراء مخضرة وصلبة، وقشرتها مشدودة.',
    verdictOk: '',
    verdictBad: 'هذا العذق ما نضج للحين. نتركه على النخلة يكمل.',
  },
  damaged: {
    look: 'بعض حباته متشققة وعليها بقع داكنة، وفيها حبات جافة.',
    verdictOk: '',
    verdictBad: 'الحبات المتشققة والمبقعة ما تصلح للدبس.',
  },
};

/** Entry tree beside the main path; the orchard continues east across the entry bridge. Stable harvest ids preserve saves. */
export interface LimeTree { id: string; x: number; z: number; r: number }
export const LIME_TREES: LimeTree[] = [
  { id: 't1', x: 1.5, z: -0.8, r: 1.5 },
  { id: 't2', x: 5.4, z: -5.0, r: 1.7 },
  { id: 't3', x: 6.0, z: -9.5, r: 1.6 },
  { id: 't4', x: 10.0, z: -2.9, r: 1.5 },
  { id: 't5', x: 10.4, z: -7.5, r: 1.4 },
];
/** Two reachable limes per tree on t1..t4 (8 total, need 6). */
export const LIME_PICKS: { id: string; tree: string; angle: number; y: number }[] = LIME_TREES.slice(0, 4).flatMap((t, i) => [
  { id: `${t.id}-a`, tree: t.id, angle: 0.5 + i, y: 1.35 },
  { id: `${t.id}-b`, tree: t.id, angle: 3.3 + i, y: 1.55 },
]);

export const FARMER: Vec2 & { yaw: number } = { x: 1.45, z: 3.0, yaw: 0.25 };
export const FARMER_ROUTE = [
  { x: FARMER.x, z: FARMER.z, wait: 7, action: 'basket' },
  { x: 0.25, z: 2.6, wait: 0, action: 'walk' },
  { x: 0.3, z: 0.5, wait: 5, action: 'harvest' },
  { x: 0.25, z: 2.6, wait: 0, action: 'walk' },
  { x: 2.0, z: 4.0, wait: 0, action: 'walk' },
  { x: 4.7, z: 4.0, wait: 0, action: 'walk' },
  { x: 6.7, z: 2.8, wait: 0, action: 'walk' },
  { x: 6.7, z: -1.3, wait: 0, action: 'walk' },
  { x: 5.3, z: -3.5, wait: 5, action: 'harvest' },
  { x: 6.7, z: -1.3, wait: 0, action: 'walk' },
  { x: 6.7, z: 2.8, wait: 0, action: 'walk' },
  { x: 4.7, z: 4.0, wait: 0, action: 'walk' },
  { x: 2.0, z: 4.0, wait: 0, action: 'walk' },
] as const;
export const RICE_PLOT = { x: 10.8, z: 3.2, width: 3.2, depth: 2.3 } as const;
export const RICE_SIGN: Vec2 & { yaw: number } = { x: 8.8, z: 3.5, yaw: -0.5 };
export const KANAR_TREE: Vec2 & { r: number } = { x: 9.6, z: -23.4, r: 1.6 };
export const NAME_STONE: Vec2 = { x: -1.9, z: 1.2 };
export const DECORATIVE_PALMS = [
  { x: -12.8, z: 4.2, height: 5.6 }, { x: 14.8, z: -11.6, height: 6.8 },
  { x: 12.8, z: -20.2, height: 6.4 }, { x: 5.2, z: -20.4, height: 6.8 },
  { x: -1.1, z: -14.3, height: 5.8 }, { x: -13.2, z: -3.0, height: 6.2 },
  { x: -2.2, z: -25.2, height: 6.6 }, { x: 3.8, z: -26.1, height: 5.8 },
];

/** Old two-storey arched farm house among the west palms (local +z faces the main path). */
export const HERITAGE_HOUSE = { x: -11.8, z: -30, yaw: Math.PI / 2 };

/** Optional trail from the north orchard to a sandy Al-Asfar lakeshore viewpoint. */
export const LAKE_CENTER = { x: -0.5, z: -49.5 };
export const LAKE_VIEWPOINT = { x: 11.5, z: -40.8 };
export const LAKE_SIGN = { x: 6.7, z: -13.0 };
/** The lake is its own stage now (Al-Asfar Lake): no trail or shore in the oasis. */
export const LAKE_TRAIL: Vec2[] = [];

/* ---------- collision ---------- */
export interface Circle { x: number; z: number; r: number }
export interface Box { x0: number; x1: number; z0: number; z1: number }

export const CIRCLE_COLLIDERS: Circle[] = [
  ...HARVEST_PALMS.map((p) => ({ x: p.x, z: p.z, r: 0.42 })),
  ...DECORATIVE_PALMS.map(p => ({ x: p.x, z: p.z, r: 0.4 })),
  { x: KANAR_TREE.x, z: KANAR_TREE.z, r: 0.6 },
  { x: NAME_STONE.x, z: NAME_STONE.z, r: 0.5 },
];

export const BOX_COLLIDERS: Box[] = [
  // water, split by the bridge
  { x0: CHANNEL.x0, x1: CHANNEL.x1, z0: CHANNEL.z0, z1: BRIDGE.z0 },
  { x0: CHANNEL.x0, x1: CHANNEL.x1, z0: BRIDGE.z1, z1: ENTRANCE_BRIDGE.z0 },
  { x0: CHANNEL.x0, x1: CHANNEL.x1, z0: ENTRANCE_BRIDGE.z1, z1: CHANNEL.z1 },
  // jareed (palm-rib) fences
  { x0: 16.4, x1: 16.8, z0: -62, z1: 2 },
  { x0: 8.2, x1: 16.8, z0: 1.6, z1: 2.0 },
  // The far northern edge of the expanded oasis.
  { x0: -17, x1: 16.8, z0: -62.4, z1: -62.0 },
  // Heritage farm house: main block, arcade wing and store room.
  { x0: -14.2, x1: -9.4, z0: -34.2, z1: -25.8 },
  { x0: -13.2, x1: -8.4, z0: -40.2, z1: -33.8 },
  { x0: -13.2, x1: -10.4, z0: -26.6, z1: -23.4 },
];

/* ---------- the dense grove ----------
 * Al-Ahsa's palms stand close together: a jittered grid of palms fills everything around the walkable
 * orchard, and the open spots inside it, so the player is always in the middle of the grove.
 * Inside the walkable area a palm is placed only with 2.2 m clearance from every path, building,
 * channel and gameplay object, and it gets a trunk collider. Sorted nearest-first so a graphics tier
 * can take just the closest ones. */
export const GROVE_PALMS: { x: number; z: number; h: number; inside: boolean }[] = (() => {
  let seed = 7319;
  const rand = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  const out: { x: number; z: number; h: number; inside: boolean; d: number }[] = [];
  const near = (p: Vec2, pts: Vec2[], r: number) => pts.some(q => (p.x - q.x) ** 2 + (p.z - q.z) ** 2 < r * r);
  for (let gx = -46; gx <= 46; gx += 3.3) for (let gz = -96; gz <= 36; gz += 3.3) {
    const p = { x: gx + (rand() - 0.5) * 2.2, z: gz + (rand() - 0.5) * 2.2 };
    const h = 6 + rand() * 3.6;
    const inside = p.x > BOUNDS.minX - 1.2 && p.x < BOUNDS.maxX + 1.2 && p.z > BOUNDS.minZ - 1.2 && p.z < BOUNDS.maxZ + 1.2;
    if (inside) {
      if (p.x < BOUNDS.minX + 1 || p.x > BOUNDS.maxX - 1 || p.z < BOUNDS.minZ + 1 || p.z > BOUNDS.maxZ - 1) continue;
      if (Math.abs(p.x - 3.2) < 4.2) continue; // main path and channel
      if (near(p, [...LAKE_TRAIL, PLAYER_START, FARMER, ...FARMER_ROUTE, RICE_PLOT, KANAR_TREE, NAME_STONE, LAKE_SIGN, ...LIME_TREES], 3.2)) continue;
      if (CIRCLE_COLLIDERS.some(c => (p.x - c.x) ** 2 + (p.z - c.z) ** 2 < (c.r + 2.2) ** 2)) continue;
      if (BOX_COLLIDERS.some(b => p.x > b.x0 - 2.2 && p.x < b.x1 + 2.2 && p.z > b.z0 - 2.2 && p.z < b.z1 + 2.2)) continue;
    }
    else if (Math.abs(p.x + 0.6) < 8 && p.z > 8 && p.z < 26) continue; // the entrance: room for the follow camera behind the player
    out.push({ ...p, h, inside, d: Math.hypot(p.x + 0.6, (p.z + 20) * 0.8) });
  }
  out.sort((a, b) => a.d - b.d);
  return out.map(({ d: _d, ...rest }) => rest);
})();
for (const p of GROVE_PALMS) if (p.inside) CIRCLE_COLLIDERS.push({ x: p.x, z: p.z, r: 0.4 });

export function collides(p: Vec2, r = PLAYER_RADIUS, extra: Circle[] = []): boolean {
  if (!Number.isFinite(p.x) || !Number.isFinite(p.z)) return true;
  if (p.x < BOUNDS.minX + r || p.x > BOUNDS.maxX - r || p.z < BOUNDS.minZ + r || p.z > BOUNDS.maxZ - r) return true;
  for (const c of [...CIRCLE_COLLIDERS, ...extra]) if ((p.x - c.x) ** 2 + (p.z - c.z) ** 2 < (c.r + r) ** 2) return true;
  for (const b of BOX_COLLIDERS) if (p.x > b.x0 - r && p.x < b.x1 + r && p.z > b.z0 - r && p.z < b.z1 + r) return true;
  return false;
}

/** Axis-separated slide: try full move, then x-only, then z-only. Never tunnels (moves are sub-stepped). */
export function moveWithCollision(p: Vec2, dx: number, dz: number, r = PLAYER_RADIUS, extra: Circle[] = []): Vec2 {
  if (!Number.isFinite(dx) || !Number.isFinite(dz) || !Number.isFinite(r) || r <= 0) return { x: p.x, z: p.z };
  const distance = Math.hypot(dx, dz);
  if (distance > 100) { dx *= 100 / distance; dz *= 100 / distance; }
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (r * 0.5)));
  let cur = { x: p.x, z: p.z };
  for (let i = 0; i < steps; i++) {
    const sx = dx / steps, sz = dz / steps;
    const both = { x: cur.x + sx, z: cur.z + sz };
    if (!collides(both, r, extra)) { cur = both; continue; }
    const onlyX = { x: cur.x + sx, z: cur.z };
    if (!collides(onlyX, r, extra)) { cur = onlyX; continue; }
    const onlyZ = { x: cur.x, z: cur.z + sz };
    if (!collides(onlyZ, r, extra)) { cur = onlyZ; continue; }
    break;
  }
  return cur;
}

export function companionStart(p: Vec2): Vec2 {
  for (const [dx, dz] of [[-1, 0.2], [-0.8, -0.6], [0.8, 0.6], [0, 1], [1, -1], [0, 0]]) {
    const next = { x: p.x + dx, z: p.z + dz };
    if (!collides(next, 0.3)) return next;
  }
  return { x: PLAYER_START.x, z: PLAYER_START.z };
}

/** Joystick (screen) vector -> world velocity. Camera looks north, so screen-up = -z. */
export function inputToVelocity(jx: number, jy: number, speed = WALK_SPEED): { vx: number; vz: number; mag: number } {
  if (![jx, jy, speed].every(Number.isFinite)) return { vx: 0, vz: 0, mag: 0 };
  const m = Math.min(1, Math.hypot(jx, jy));
  if (m < 0.12) return { vx: 0, vz: 0, mag: 0 };
  const k = (speed * m) / Math.hypot(jx, jy);
  return { vx: jx * k, vz: jy * k, mag: m };
}

export function dampAngle(cur: number, target: number, t: number): number {
  if (![cur, target, t].every(Number.isFinite)) return 0;
  const d = Math.atan2(Math.sin(target - cur), Math.cos(target - cur));
  return cur + d * Math.max(0, Math.min(1, t));
}

/** Companion follow: keeps ~1.4m behind/side of target, never inside it. */
export function followStep(f: Vec2, target: Vec2, dt: number, keep = 1.4, speed = 3.6): Vec2 {
  const dx = target.x - f.x, dz = target.z - f.z;
  const d = Math.hypot(dx, dz);
  if (d <= keep) return f;
  const step = Math.min(d - keep, speed * dt);
  return moveWithCollision(f, (dx / d) * step, (dz / d) * step, 0.3);
}

/* ---------- interaction ---------- */
export type InteractKind = 'palm' | 'farmer' | 'lime' | 'rice' | 'kanar' | 'name' | 'lake';
export interface Interactable { kind: InteractKind; id: string; dist: number }

export interface OasisRuntime {
  picked: string[];
  rejected: string[]; // bunches inspected and left / tried wrongly
  limeStage: LimeStage;
  limes: string[];
  limeDone: boolean;
  nameAvailable: boolean;
  farmer?: Vec2;
}
export type LimeStage = 'none' | 'collecting' | 'ready';

export function palmBunches(palmId: string, picked: string[]): Bunch[] {
  return BUNCHES.filter((b) => b.palm === palmId && !picked.includes(b.id));
}

export function nearestInteractable(p: Vec2, rt: OasisRuntime, radius = INTERACT_RADIUS): Interactable | null {
  const cands: Interactable[] = [];
  const push = (kind: InteractKind, id: string, x: number, z: number, extra = 0) => {
    const d = Math.hypot(p.x - x, p.z - z) - extra;
    if (d <= radius) cands.push({ kind, id, dist: d });
  };
  for (const palm of HARVEST_PALMS) if (palmBunches(palm.id, rt.picked).length) push('palm', palm.id, palm.x, palm.z);
  // Hasawi lemon and rice moved to their own stage (the farms); the oasis is about dates.
  push('kanar', 'kanar', KANAR_TREE.x, KANAR_TREE.z, 0.6);
  if (rt.nameAvailable) push('name', 'name', NAME_STONE.x, NAME_STONE.z);
  cands.sort((a, b) => a.dist - b.dist);
  return cands[0] ?? null;
}

export function nextLimeOnTree(treeId: string, got: string[]): string | null {
  return LIME_PICKS.find((l) => l.tree === treeId && !got.includes(l.id))?.id ?? null;
}

/* ---------- scoring ---------- */
export function harvestQuality(picked: number, mistakes: number): number {
  return scoreSelections(Math.min(picked, HARVEST_TARGET), mistakes, HARVEST_TARGET);
}
export function addDiscovery(list: OasisDiscovery[], d: OasisDiscovery): OasisDiscovery[] | null {
  return list.includes(d) ? null : [...list, d];
}

/* ---------- save ---------- */
export interface OasisSaveV3 {
  v: 3;
  picked: string[];
  mistakes: number;
  rejected: string[];
  limeStage: LimeStage;
  limes: string[];
  pos: { x: number; z: number; yaw: number };
}
export const EMPTY_OASIS_SAVE: OasisSaveV3 = { v: 3, picked: [], mistakes: 0, rejected: [], limeStage: 'none', limes: [], pos: { ...PLAYER_START } };

const uniq = <T,>(a: T[]) => [...new Set(a)];
const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);

/** Accepts a v3 save, else migrates a legacy v2 {picked:number[], mistakes} save, else empty. */
export function normalizeOasisSave(v3: unknown, legacy?: unknown): OasisSaveV3 {
  if (v3 && typeof v3 === 'object' && (v3 as { v?: unknown }).v === 3) {
    const r = v3 as Partial<OasisSaveV3>;
    const picked = uniq((Array.isArray(r.picked) ? r.picked : []).filter((id): id is string => RIPE_IDS.includes(id as string))).slice(0, HARVEST_TARGET);
    const rejected = uniq((Array.isArray(r.rejected) ? r.rejected : []).filter((id): id is string => BUNCHES.some((b) => b.id === id && b.kind !== 'ripe')));
    const limes = uniq((Array.isArray(r.limes) ? r.limes : []).filter((id): id is string => LIME_PICKS.some((l) => l.id === id))).slice(0, LIME_TARGET);
    const stage: LimeStage = r.limeStage === 'collecting' || r.limeStage === 'ready' ? r.limeStage : 'none';
    const pos = r.pos && typeof r.pos === 'object' ? r.pos : PLAYER_START;
    let p = { x: num(pos.x, PLAYER_START.x), z: num(pos.z, PLAYER_START.z), yaw: num(pos.yaw, PLAYER_START.yaw) };
    if (collides(p)) p = { ...PLAYER_START };
    return {
      v: 3, picked, rejected, limes: stage === 'none' ? [] : limes,
      limeStage: stage === 'none' ? 'none' : limes.length >= LIME_TARGET ? 'ready' : 'collecting',
      mistakes: Math.max(0, Math.min(99, Math.round(num(r.mistakes, 0)))),
      pos: { ...p, yaw: Math.atan2(Math.sin(p.yaw), Math.cos(p.yaw)) },
    };
  }
  if (legacy && typeof legacy === 'object') {
    const l = legacy as { picked?: unknown; mistakes?: unknown };
    const ids = Array.isArray(legacy) ? legacy : Array.isArray(l.picked) ? l.picked : [];
    const valid = Array.isArray(legacy) ? [0, 2, 3, 5, 6, 8] : [0, 2, 4, 6, 7, 10, 11];
    const count = Math.min(HARVEST_TARGET, uniq(ids.filter(id => valid.includes(id as number))).length);
    return { ...EMPTY_OASIS_SAVE, rejected: [], limes: [], pos: { ...PLAYER_START }, picked: RIPE_IDS.slice(0, count), mistakes: Math.max(0, Math.min(99, Math.round(num(l.mistakes, 0)))) };
  }
  return { ...EMPTY_OASIS_SAVE, picked: [], rejected: [], limes: [], pos: { ...PLAYER_START } };
}

/* ---------- copy ---------- */
export const OASIS_LINES = {
  start: 'هذي واحتنا! نبي ست عذوق خلاص ناضجة للدبس. امشِ للنخيل وتفحّص العذوق من قريب.',
  farmerSpot: 'شوف! هذا فلاح يجمع اللومي الحساوي، خلنا نسلم عليه!',
  farmerAsk: 'حيّاكم الله! هذي من محاصيل الأحساء، ودكم تساعدوني أجمع اللومي؟',
  farmerThanks: 'يعطيكم العافية! ما قصّرتوا.',
  farmerBusy: 'اللومي على الأشجار القريبة، خذوا الحبات الخضراء وحطوها في السلة الثانية.',
  farmerAfter: 'الله يعطيكم العافية مرة ثانية. التمر عندكم هناك عند النخيل.',
  rice: 'هذا أرز حساوي، من المحاصيل الزراعية التقليدية في الأحساء!',
  riceFact: 'ينمو في تربة طينية تحتفظ بالماء، في حقول مستوية بين النخيل، ويُروى على فترات. هذه الرقعة تمثّل الحقل بين الريّات؛ ولا يدخل الأرز أو اللومي في صناعة دبس التمر.',
  kanar: 'شوف شجرة الكنار! تعرف إن ثمرها يُسمّى النبق؟',
  kanarFact: 'الكنار اسم محلي لشجرة السدر، وثمرها النبق: حبات صغيرة مستديرة.',
  lakeGuide: 'استكشاف اختياري مع نخول: اتبع الدرب الرملي خلف أشجار الكنار إلى بحيرة الأصفر. للعودة، ارجع مع الدرب نفسه.',
  lakeSpot: 'وصلنا بحيرة الأصفر! خلّنا نتأمل حافتها حيث تلتقي الرمال بالماء.',
  lakeFact: 'الماء هنا يجاور كثبانًا رملية واسعة، وتظهر نباتات ساحلية خضراء على بعض أطراف الشاطئ.',
  lakeObserve: 'امشِ على الرمل بمحاذاة الماء، وشاهد تغيّر الشاطئ بين الكثبان والنباتات والماء المفتوح.',
  sceneNote: 'المزرعة في اللعبة مشهد تعليمي خيالي يجمع محاصيل الأحساء، ولا تنضج كلها في موسم واحد.',
};
