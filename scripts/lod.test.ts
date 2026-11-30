import { lodWeights } from '../components/assets/lod';

let failed = 0;
const assert = (c: boolean, m: string) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}`); if (!c) failed++; };
const D: [number, number] = [22, 48];
for (let d = 0; d <= 80; d += 0.5) {
  const w = lodWeights(d, D, 3);
  const sum = w.reduce((a, b) => a + b, 0);
  if (Math.abs(sum - 1) > 1e-6 || w.some(x => x < 0)) { assert(false, `weights sum to 1 at ${d} m (${w})`); break; }
}
assert(true, 'weights always sum to 1 and are never negative (0–80 m)');
assert(lodWeights(5, D, 3)[0] === 1, 'near: LOD0 only');
assert(lodWeights(30, D, 3)[1] === 1, 'middle: LOD1 only');
assert(lodWeights(70, D, 3)[2] === 1, 'far: LOD2 only');
const mid = lodWeights(22, D, 3);
assert(mid[0] > 0 && mid[1] > 0, 'hand-over band draws both levels (dithered cross-fade, no pop)');
assert(lodWeights(70, D, 1)[0] === 1, 'no LOD files: base model at every distance');
if (failed) process.exit(1);
