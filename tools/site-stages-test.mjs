// Every stage rebuilt on the environments pack: start and mission spots are free, and each is reachable on foot from the start.
import fs from 'node:fs';
import { createSite } from '../environments/src/index.js';
const src = fs.readFileSync(new URL('../constants/siteStages.ts', import.meta.url), 'utf8');
// evaluate the SITE_STAGES literal (plain data) without TypeScript
const lit = src.slice(src.indexOf('= {', src.indexOf('export const SITE_STAGES')) + 2, src.indexOf('\n};', src.indexOf('export const SITE_STAGES')) + 2);
const STAGES = Function('return (' + lit.replace(/\/\/[^\n]*/g, '') + ')')();
const results = [], check = (name, ok, extra = '') => { results.push({ name, ok: !!ok, extra }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${extra}`); };
for (const [stage, spec] of Object.entries(STAGES)) {
  const site = createSite(spec.site, { quality: 'mobile' }), R = spec.roam;
  const blocked = (x, z, r) => x < R.x0 || x > R.x1 || z < R.z0 || z > R.z1 || site.colliders.blocked(x, z, r);
  check(`${stage}: start free`, !blocked(spec.start.x, spec.start.z, 0.36));
  // BFS on a 0.5 m grid from the start
  const s = 0.5, key = (i, j) => i + ',' + j, start = [Math.round(spec.start.x / s), Math.round(spec.start.z / s)], seen = new Set([key(...start)]), q = [start];
  for (let h = 0; h < q.length && seen.size < 400000; h++) { const [i, j] = q[h]; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj, k = key(a, b); if (seen.has(k) || blocked(a * s, b * s, 0.3)) continue; seen.add(k); q.push([a, b]); } }
  for (const [id, p] of Object.entries(spec.nodes)) {
    let near = false; for (let di = -4; di <= 4 && !near; di++) for (let dj = -4; dj <= 4 && !near; dj++) if (Math.hypot(di * s, dj * s) <= 1.8 && seen.has(key(Math.round(p.x / s) + di, Math.round(p.z / s) + dj))) near = true;
    check(`${stage}: ${id} reachable`, near, `(${p.x}, ${p.z})`);
  }
}
const out = process.argv[2]; if (out) fs.writeFileSync(out, JSON.stringify(results, null, 1));
