/** Pure XZ movement/navigation. Independent of React, GPU and device runtime. */
export interface Position3D { x: number; z: number; yaw: number }
export interface Collider3D { x: number; z: number; rx: number; rz: number }
export const WORLD_BOUNDS = { minX: -11.6, maxX: 11.6, minZ: -18.6, maxZ: 18.6 };
export const finite = (v: unknown, fallback = 0) => typeof v === 'number' && Number.isFinite(v) ? v : fallback;
export function validPosition(value: unknown, fallback: Position3D, bounds: { minX: number; maxX: number; minZ: number; maxZ: number } = WORLD_BOUNDS): Position3D {
  const v = value && typeof value === 'object' ? value as Partial<Position3D> : {};
  return {
    x: Math.max(bounds.minX, Math.min(bounds.maxX, finite(v.x, fallback.x))),
    z: Math.max(bounds.minZ, Math.min(bounds.maxZ, finite(v.z, fallback.z))),
    yaw: finite(v.yaw, fallback.yaw),
  };
}
/** A stage with its own collision (the big palace site): replaces the small stage bounds and box colliders' bounds check. */
let CUSTOM_BLOCK: ((x: number, z: number, r: number) => boolean) | null = null;
export function setWorldBlocker(fn: ((x: number, z: number, r: number) => boolean) | null) { CUSTOM_BLOCK = fn; }
export function hasWorldBlocker() { return CUSTOM_BLOCK !== null; }
/** Extra walkable areas beyond the stage bounds (e.g. Al-Qaisariya's side alleys). Set by the world view. */
let EXTRA_WALK: { x0: number; x1: number; z0: number; z1: number }[] = [];
export function setExtraWalk(zones: { x0: number; x1: number; z0: number; z1: number }[]) { EXTRA_WALK = zones; }
const inExtra = (x: number, z: number) => EXTRA_WALK.some(r => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);
export function blocked(x: number, z: number, colliders: readonly Collider3D[], radius = 0.36) {
  if (CUSTOM_BLOCK) return CUSTOM_BLOCK(x, z, radius) || colliders.some(c => Math.abs(x - c.x) < c.rx + radius && Math.abs(z - c.z) < c.rz + radius);
  return ((x < WORLD_BOUNDS.minX || x > WORLD_BOUNDS.maxX || z < WORLD_BOUNDS.minZ || z > WORLD_BOUNDS.maxZ) && !inExtra(x, z)) ||
    colliders.some(c => Math.abs(x - c.x) < c.rx + radius && Math.abs(z - c.z) < c.rz + radius);
}
/** Substeps prevent tunnelling. Axis sliding avoids sticking along walls. */
export function moveActor(
  p: { x: number; z: number },
  dx: number,
  dz: number,
  colliders: readonly Collider3D[],
  radius = 0.36,
  surfaceHeight: (x: number, z: number) => number = () => 0,
  maxStep = 0.22,
) {
  let { x, z } = p;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.14));
  for (let i = 0; i < steps; i++) {
    const nextX = x + dx / steps;
    if (!blocked(nextX, z, colliders, radius) && Math.abs(surfaceHeight(nextX, z) - surfaceHeight(x, z)) <= maxStep) x = nextX;
    const nextZ = z + dz / steps;
    if (!blocked(x, nextZ, colliders, radius) && Math.abs(surfaceHeight(x, nextZ) - surfaceHeight(x, z)) <= maxStep) z = nextZ;
  }
  return { x, z };
}
/** Small deterministic A* grid for guide/companion routes, never teleporting across walls. */
export function findPath(start: { x: number; z: number }, end: { x: number; z: number }, colliders: readonly Collider3D[]) {
  const size = CUSTOM_BLOCK ? 1 : 0.5, limit = CUSTOM_BLOCK ? 30000 : 4500;
  const key = (x: number, z: number) => `${x},${z}`;
  const from = { x: Math.round(start.x / size), z: Math.round(start.z / size) };
  const goal = { x: Math.round(end.x / size), z: Math.round(end.z / size) };
  const source = key(from.x, from.z), dest = key(goal.x, goal.z);
  const open = [{ ...from, g: 0, f: 0, k: source }];
  const costs = new Map<string, number>([[source, 0]]);
  const parents = new Map<string, string>();
  let steps = 0;
  while (open.length && steps++ < limit) {
    open.sort((a, b) => a.f - b.f || a.g - b.g);
    const current = open.shift()!;
    if (current.k === dest) {
      const result: { x: number; z: number }[] = [{ x: end.x, z: end.z }];
      let k = dest;
      while (k !== source) {
        const [x, z] = k.split(',').map(Number);
        result.unshift({ x: x * size, z: z * size });
        k = parents.get(k)!;
      }
      return result;
    }
    for (const [dx, dz] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
      const x = current.x + dx, z = current.z + dz, k = key(x, z);
      if (blocked(x * size, z * size, colliders, 0.32)) continue;
      const g = current.g + 1;
      if (g >= (costs.get(k) ?? Infinity)) continue;
      costs.set(k, g); parents.set(k, current.k);
      open.push({ x, z, g, k, f: g + Math.abs(x - goal.x) + Math.abs(z - goal.z) });
    }
  }
  return [];
}
export function nearestNode<T extends { x: number; z: number }>(position: { x: number; z: number }, nodes: readonly T[], radius = 2.5): T | null {
  return nodes.map(n => ({ n, d: Math.hypot(n.x - position.x, n.z - position.z) }))
    .filter(n => n.d <= radius).sort((a, b) => a.d - b.d)[0]?.n ?? null;
}
