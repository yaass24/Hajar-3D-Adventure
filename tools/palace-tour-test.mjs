// Palace stage v2: every stop of the grandfather's tour can be reached on foot from the start, and the guide can walk it.
import { buildQasrIbrahim } from '../environments/src/sites/qasrIbrahim.js';
import fs from 'node:fs';
const data = JSON.parse(fs.readFileSync(new URL('../environments/data/qasr-ibrahim.json', import.meta.url)));
const site = buildQasrIbrahim({ data, quality: 'mobile' });
// mirror constants/palaceSite.ts
const LOT = { x0: -110, x1: 79, z0: -79, z1: 79 }, R = { x0: LOT.x0 - 10, x1: LOT.x1 + 10, z0: LOT.z0 - 10, z1: LOT.z1 + 10 };
const START = { x: -99, z: -14 };
const NODES = { guide: [-74.5, -1.2], courtyard: [-55.5, -17], corridor: [-14, 30], room: [46, 0] };
const blocked = (x, z, r) => x < R.x0 || x > R.x1 || z < R.z0 || z > R.z1 || site.colliders.blocked(x, z, r);
function path(a, b, r = 0.32, size = 1) {
  const key = (x, z) => x + ',' + z, s = [Math.round(a[0] / size), Math.round(a[1] / size)], g = [Math.round(b[0] / size), Math.round(b[1] / size)];
  const open = [[...s, 0]], cost = new Map([[key(...s), 0]]);
  while (open.length) {
    let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][2] + Math.abs(open[i][0] - g[0]) + Math.abs(open[i][1] - g[1]) < open[bi][2] + Math.abs(open[bi][0] - g[0]) + Math.abs(open[bi][1] - g[1])) bi = i;
    const [x, z, c] = open.splice(bi, 1)[0];
    if (Math.abs(x - g[0]) + Math.abs(z - g[1]) <= 1) return c;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, nz = z + dz, k = key(nx, nz); if (blocked(nx * size, nz * size, r)) continue; if (c + 1 >= (cost.get(k) ?? Infinity)) continue; cost.set(k, c + 1); open.push([nx, nz, c + 1]); }
    if (cost.size > 60000) break;
  }
  return -1;
}
const results = [];
const check = (name, ok, extra = '') => { results.push({ name, ok: !!ok, extra }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${extra}`); };
check('palace v2: start is free', !blocked(START.x, START.z, 0.36));
for (const [id, [x, z]] of Object.entries(NODES)) check(`palace v2: ${id} stop is free`, !blocked(x, z, 0.36), `(${x}, ${z})`);
const leg = (name, a, b) => { const n = path(a, b); check(`palace v2: walk ${name}`, n > 0, n > 0 ? `${n} m` : 'no route'); };
leg('start → guide', [START.x, START.z], NODES.guide);
leg('guide → courtyard', NODES.guide, NODES.courtyard);
leg('courtyard → corridor', NODES.courtyard, NODES.corridor);
leg('corridor → room', NODES.corridor, NODES.room);
const out = process.argv[2]; if (out) fs.writeFileSync(out, JSON.stringify(results, null, 1));
process.exitCode = results.every(r => r.ok) ? 0 : 1;
