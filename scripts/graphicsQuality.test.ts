import { autoTier, resolveGraphics, stepGovernor, createGovernor, GOVERNOR, isGraphicsSetting } from '../constants/graphicsQuality';
// Run: npx tsx scripts/graphicsQuality.test.ts
const failures: string[] = [];
const assert = (c: boolean, m: string) => { if (!c) { failures.push(m); console.error('FAIL', m); } else console.log('ok  ', m); };
assert(autoTier({ native: true, coarsePointer: true }) === 'medium', 'native -> medium');
assert(autoTier({ native: false, coarsePointer: true, cores: 4 }) === 'medium', 'iPhone (4 cores reported, no memory figure) -> medium');
assert(autoTier({ native: false, coarsePointer: true, cores: 2 }) === 'low', 'two-core phone -> low');
assert(autoTier({ native: false, coarsePointer: true, cores: 4, memoryGB: 3 }) === 'low', 'weak Android phone -> low');
assert(resolveGraphics('auto', { native: false, coarsePointer: true, cores: 4 }).dpr[1] === 2, 'phone picture is sharp');
assert(resolveGraphics('auto', { native: false, coarsePointer: true, cores: 4 }, 2).dpr[1] === 1, 'a phone that stays slow gives up sharpness');
assert(autoTier({ native: false, coarsePointer: true, cores: 8, memoryGB: 8 }) === 'medium', 'strong phone capped at medium');
assert(autoTier({ native: false, coarsePointer: false, cores: 12, memoryGB: 16 }) === 'high', 'strong desktop -> high (never ultra)');
assert(autoTier({ native: false, coarsePointer: false }) === 'medium', 'unknown desktop -> medium');
assert(resolveGraphics('ultra', { native: false, coarsePointer: false }, 2).tier === 'ultra', 'manual tier ignores downgrades');
assert(resolveGraphics('auto', { native: false, coarsePointer: false, cores: 12 }, 1).tier === 'medium', 'auto high minus 1 -> medium');
assert(resolveGraphics('auto', { native: false, coarsePointer: true, cores: 2 }, 5).tier === 'low', 'never below low');
assert(isGraphicsSetting('high') && !isGraphicsSetting('extreme') && !isGraphicsSetting(3), 'setting validation');
// governor: 20 fps for 12 s -> exactly one downgrade within window, then cooldown
let g = createGovernor(), downs = 0;
for (let t = 0; t < 12; t += 0.05) { const r = stepGovernor(g, 0.05, downs); g = r.state; if (r.downgrade) downs++; }
assert(downs === 1, `slow 12s -> 1 downgrade (got ${downs})`);
g = createGovernor(); downs = 0;
for (let t = 0; t < 60; t += 1 / 60) { const r = stepGovernor(g, 1 / 60, downs); g = r.state; if (r.downgrade) downs++; }
assert(downs === 0, '60 fps -> no downgrade');
g = createGovernor(); downs = 0;
for (let t = 0; t < 120; t += 0.05) { const r = stepGovernor(g, 0.05, downs); g = r.state; if (r.downgrade) downs++; }
assert(downs === GOVERNOR.maxDowngrades, `slow forever -> capped at ${GOVERNOR.maxDowngrades}`);
g = createGovernor(); downs = 0;
for (let t = 0; t < 20; t += 1) { const r = stepGovernor(g, 1, downs); g = r.state; if (r.downgrade) downs++; }
assert(downs === 0, 'background-tab long frames ignored');

if (failures.length) throw new Error(`${failures.length} graphics quality test(s) failed`);
