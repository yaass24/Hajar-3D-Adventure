// Update 1 reachability test: after adding decor colliders (palace planters, Jawatha planter palms,
// Uqair palms), every interaction point in every stage must still be reachable from the start.
import { findPath } from '../constants/worldPhysics';
import { WORLD_COLLIDERS, WORLD_NODES, WORLD_STARTS } from '../constants/adventure3dLayout';

let failed = 0;
for (const key of Object.keys(WORLD_NODES) as (keyof typeof WORLD_NODES)[]) {
  const start = WORLD_STARTS[key];
  for (const n of WORLD_NODES[key]) {
    const path = findPath(start, n, WORLD_COLLIDERS[key] ?? []);
    const ok = Array.isArray(path) && path.length > 0;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${key}: ${n.id} (${path?.length ?? 0} points)`);
    if (!ok) failed++;
  }
}
console.log(failed ? `${failed} unreachable` : 'all interaction points reachable');
process.exit(failed ? 1 : 0);
