// Prints every site's spawn, missions and people in three.js x/z (for wiring stages to the environments pack).
import { createSite, SITES } from '../environments/src/index.js';
const r = (v) => Math.round(v * 100) / 100;
for (const { id } of SITES) {
  const s = createSite(id, { quality: 'mobile' });
  const out = { id, spawn: { at: [r(s.spawn.position[0]), r(s.spawn.position[2])], look: [r(s.spawn.lookAt[0]), r(s.spawn.lookAt[2])] },
    missions: s.missions.map((m) => [m.id, r(m.position[0]), r(m.position[2])]),
    people: s.people.filter((p) => !p.moving).map((p) => [p.id, r(p.group.position.x), r(p.group.position.z)]),
    free: s.missions.map((m) => [m.id, !s.colliders.blocked(m.position[0], m.position[2], 0.36)]) };
  console.log(JSON.stringify(out));
}
