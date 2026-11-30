// Movement test for the Update 1 palace planters: drives the game's own movement code
// (moveActor / findPath with WORLD_COLLIDERS.palace) the way WorldView does every frame.
import { findPath, moveActor } from '../constants/worldPhysics';
import { WORLD_COLLIDERS, WORLD_STARTS } from '../constants/adventure3dLayout';

let failed = 0;
const assert = (c: boolean, m: string) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}`); if (!c) failed++; };
const fixed = WORLD_COLLIDERS.palace;
const R = 0.36;
const PLANTERS: [number, number][] = [[-3.6, 7.6], [3.6, 7.6], [-3.6, 11.6], [3.6, 11.6], [-3.6, 15.6], [3.6, 15.6]];

/** Walk at game speed (3.8 m/s, 60 fps) in a straight line for `seconds`. */
function walk(from: { x: number; z: number }, dirX: number, dirZ: number, seconds: number) {
  let p = { ...from };
  const n = Math.hypot(dirX, dirZ), dt = 1 / 60;
  for (let t = 0; t < seconds; t += dt) p = moveActor(p, (dirX / n) * 3.8 * dt, (dirZ / n) * 3.8 * dt, fixed, R);
  return p;
}
const insideBox = (p: { x: number; z: number }, [cx, cz]: [number, number]) => Math.abs(p.x - cx) < 0.5 + R - 1e-6 && Math.abs(p.z - cz) < 0.5 + R - 1e-6;

const start = WORLD_STARTS.palace;
assert(!PLANTERS.some(pl => insideBox(start, pl)), 'player start is clear of every planter');
for (const pl of PLANTERS) {
  // approach each planter head-on from the outside (towards its centre) for 3 s
  const from = { x: pl[0] + Math.sign(pl[0]) * 2.4, z: pl[1] };
  const end = walk(from, pl[0] - from.x, 0, 3);
  assert(!insideBox(end, pl) && Math.abs(end.x - pl[0]) >= 0.86 - 1e-3, `walking into planter (${pl[0]}, ${pl[1]}) stops at its edge (x = ${end.x.toFixed(2)})`);
}
// the central approach stays open: walk from the start to the gate
const toGate = walk(walk(start, 5.5, 0, 1.5), 0, -1, 4);
assert(toGate.z < 6, `central approach to the gate is open (reached z = ${toGate.z.toFixed(2)})`);
// the guide's path from the gate area to the start avoids the planters
const path = findPath({ x: 0, z: 7 }, { x: start.x, z: start.z }, fixed);
assert(path.length > 0 && path.every(pt => !PLANTERS.some(pl => insideBox(pt, pl))), `guide path from the gate to the start avoids the planters (${path.length} points)`);
if (failed) process.exit(1);
