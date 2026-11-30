// Automated Before / After captures and render statistics for the oasis pilot.
// Runs in CI against the static web build served on http://localhost:8080 (see
// .github/workflows/oasis-pilot-review.yml). Writes review/shots/*.png and review/report.json.
//
// Before = /art-review look=proposed (the shipped oasis), After = look=pilot. Same route, same
// camera, same 1280x720 viewport, same device pixel ratio (the art-review canvas uses dpr 1), same
// graphics tier. Rendering is software WebGL (SwiftShader) in CI: frame rates here are only useful
// for comparing Before with After, not as device performance.
import { chromium } from 'playwright';
import fs from 'node:fs';

const BASE = process.env.REVIEW_BASE ?? 'http://localhost:8080';
const OUT = 'review';
fs.mkdirSync(`${OUT}/shots`, { recursive: true });
const VIEWS = ['overview', 'start', 'palms', 'harvest', 'channel', 'lake', 'house'];
const report = { generatedAt: new Date().toISOString(), viewport: '960x540', renderer: null, captures: [], tiers: [], gameplay: null, errors: [] };

const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc', '--enable-precise-memory-info'],
});

async function openPage(tier) {
  const context = await browser.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  await context.addInitScript(t => {
    localStorage.setItem('hajar.prefs.v1', JSON.stringify({ sfx: false, music: false, vibration: false, graphics: t, reduceMotion: false }));
  }, tier);
  const page = await context.newPage();
  const errors = [];
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${m.type()}] ${m.text()}`.slice(0, 600)); });
  page.on('pageerror', e => errors.push(`[pageerror] ${e.message}`.slice(0, 600)));
  return { context, page, errors };
}

async function waitFrames(page, frames, timeout = 100000) {
  await page.waitForFunction(n => (window.__hajarStats?.frames ?? 0) >= n, frames, { timeout });
}

async function stats(page) {
  return page.evaluate(() => window.__hajarStats ?? null);
}

async function capture({ look, view, tier, name, grade }) {
  const { context, page, errors } = await openPage(tier);
  const entry = { name, look, view, tier, ok: false, stats: null, errors };
  try {
    await page.goto(`${BASE}/art-review?stage=oasis&look=${look}&view=${view}&capture=1${grade ? `&grade=${grade}` : ''}`, { waitUntil: 'load', timeout: 60000 });
    await waitFrames(page, 8);
    if (!report.renderer) {
      report.renderer = await page.evaluate(() => {
        const c = document.createElement('canvas').getContext('webgl2');
        const ext = c?.getExtension('WEBGL_debug_renderer_info');
        return c ? (ext ? c.getParameter(ext.UNMASKED_RENDERER_WEBGL) : c.getParameter(c.RENDERER)) : 'no webgl2';
      });
    }
    const start = (await stats(page))?.frames ?? 0;
    await waitFrames(page, start + 8);
    entry.stats = await stats(page);
    await page.screenshot({ path: `${OUT}/shots/${name}.png` });
    entry.ok = true;
  } catch (e) {
    entry.errors.push(`[capture] ${String(e).slice(0, 400)}`);
    await page.screenshot({ path: `${OUT}/shots/${name}-FAILED.png` }).catch(() => {});
  }
  await context.close();
  console.log(name, entry.ok ? 'ok' : 'FAILED', entry.stats ? `${entry.stats.calls} calls ${entry.stats.triangles} tris ${entry.stats.fps.toFixed(1)} fps` : '');
  return entry;
}

// Technical proof of concept (temporary test assets): runs its own timeline and reports window.__hajarPoc.
if (process.env.CAPTURE_POC !== '0') {
  const { context, page, errors } = await openPage('high');
  const t0 = Date.now();
  try {
    await page.goto(`${BASE}/tech-poc`, { waitUntil: 'load', timeout: 60000 });
    // Screenshots while walking and after remount, then wait for the scripted timeline to finish (slow software GPU: generous timeouts).
    const shot = async (phases, file) => { await page.waitForFunction(ps => ps.includes(window.__hajarPoc?.phase), phases, { timeout: 120000, polling: 200 }).catch(() => {}); await page.screenshot({ path: `${OUT}/shots/${file}` }); };
    await shot(['walk'], 'poc-walk.png');
    await shot(['remount', 'done'], 'poc-remount.png');
    await page.waitForFunction(() => window.__hajarPoc?.phase === 'done', null, { timeout: 180000, polling: 500 });
    report.poc = { ...(await page.evaluate(() => window.__hajarPoc)), pageLoadToDoneMs: Date.now() - t0, pageErrors: errors };
  } catch (e) {
    report.poc = { failed: String(e).slice(0, 400), last: await page.evaluate(() => window.__hajarPoc ?? null).catch(() => null), pageErrors: errors };
    await page.screenshot({ path: `${OUT}/shots/poc-FAILED.png` }).catch(() => {});
  }
  await context.close();
  fs.writeFileSync(`${OUT}/poc.json`, JSON.stringify(report.poc, null, 2));
  console.log('poc', JSON.stringify(report.poc?.pass ?? report.poc?.failed));
}

// Approval gate end to end (CI builds a separate site where a temporary test model is delivered as char.saud, not approved).
if (process.env.CAPTURE_GATE === '1') {
  report.gate = [];
  for (const [name, url] of [
    ['review-library', '/character-review?char=saud&view=threequarter&anim=walk&model=library'],
    ['review-default', '/character-review?char=saud&view=threequarter&anim=idle'],
    ['game-oasis', '/art-review?stage=oasis&look=pilot&view=heroes-close'],
  ]) {
    const { context, page, errors } = await openPage('high');
    const entry = { name, url, saud: null, errors };
    try {
      await page.goto(`${BASE}${url}&capture=1`, { waitUntil: 'load', timeout: 60000 });
      await waitFrames(page, 20, 120000);
      await page.waitForFunction(() => (globalThis.__hajarLibrary?.['char.saud'] ?? 'none') !== 'loading', null, { timeout: 30000 }).catch(() => {});
      await page.waitForTimeout(1500);
      entry.saud = await page.evaluate(() => globalThis.__hajarLibrary?.['char.saud'] ?? 'not-mounted');
      await page.screenshot({ path: `${OUT}/shots/gate-${name}.png` });
    } catch (e) { errors.push(String(e).slice(0, 300)); }
    await context.close();
    report.gate.push(entry);
    console.log('gate', name, entry.saud);
  }
  const by = Object.fromEntries(report.gate.map(g => [g.name, g.saud]));
  report.gatePass = by['review-library'] === 'model' && by['review-default'] === 'not-mounted' && by['game-oasis'] === 'fallback';
  await browser.close(); fs.writeFileSync(`${OUT}/gate.json`, JSON.stringify({ gate: report.gate, pass: report.gatePass }, null, 2)); process.exit(0);
}

if (process.env.CAPTURE_TECH === '1') {
  // Dense real scene: the oasis at High and Low with decoded texture memory.
  for (const tier of ['high', 'low']) report.captures.push(await capture({ look: 'pilot', view: 'overview', tier, name: `oasis-overview-${tier}` }));
  // Repeated stage transitions inside one page (client-side navigation), JS heap after forced GC.
  const STAGES = ['oasis', 'qarah', 'palace', 'market', 'jawatha', 'harah', 'farms', 'factory', 'uqair'].map(s => `/stage/${s}`).concat(['/festival', '/map']);
  const { context, page, errors } = await openPage('low');
  // Every stage unlocked and completed, so each route shows its live 3D world (completion screen keeps the scene running).
  await context.addInitScript(() => localStorage.setItem('hajar.progress.v1', JSON.stringify({ started: true, completed: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] })));
  const trans = { visits: [], errors };
  try {
    await page.goto(`${BASE}/map`, { waitUntil: 'load', timeout: 60000 });
    await page.waitForTimeout(3000);
    for (let round = 0; round < 2; round++) for (const route of STAGES) {
      const t0 = Date.now();
      await page.evaluate(r => { history.pushState({}, '', r); dispatchEvent(new PopStateEvent('popstate', { state: {} })); }, route);
      await page.waitForTimeout(4500);
      const m = await page.evaluate(() => { globalThis.gc?.(); const mem = performance.memory; return { path: location.pathname, heapMB: mem ? +(mem.usedJSHeapSize / 1048576).toFixed(1) : null, canvases: document.querySelectorAll('canvas').length, frames: window.__hajarStats?.frames ?? null, textureMB: window.__hajarStats?.textureMB ?? null, geometries: window.__hajarStats?.geometries ?? null }; });
      trans.visits.push({ round, route, ms: Date.now() - t0, ...m });
    }
    await page.screenshot({ path: `${OUT}/shots/transitions-last.png` });
  } catch (e) { errors.push(String(e).slice(0, 300)); }
  await context.close();
  const r0 = trans.visits.filter(v => v.round === 0).map(v => v.heapMB ?? 0), r1 = trans.visits.filter(v => v.round === 1).map(v => v.heapMB ?? 0);
  trans.heapRound1MB = r0.at(-1); trans.heapRound2MB = r1.at(-1);
  trans.maxCanvases = Math.max(...trans.visits.map(v => v.canvases));
  trans.noGrowth = r1.length > 0 && r1.at(-1) <= r0.at(-1) * 1.15;
  report.transitions = trans;
  fs.writeFileSync(`${OUT}/transitions.json`, JSON.stringify(trans, null, 2));
  console.log('transitions', trans.heapRound1MB, trans.heapRound2MB, trans.noGrowth);
  await browser.close(); fs.writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 2)); process.exit(0);
}

// 0. Characters (small scene, fast): every view and the key animations.
report.characters = [];
async function shootCharacter(query, name) {
  const { context, page, errors } = await openPage('high');
  const entry = { name, query, ok: false, errors };
  try {
    await page.goto(`${BASE}/character-review?${query}&capture=1`, { waitUntil: 'load', timeout: 60000 });
    await waitFrames(page, 20, 90000);
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/shots/char-${name}.png` });
    entry.ok = true;
  } catch (e) { entry.errors.push(String(e).slice(0, 300)); }
  await context.close();
  report.characters.push(entry);
  console.log('char', name, entry.ok ? 'ok' : 'FAILED');
}
if (process.env.CAPTURE_OASIS_ONLY !== '1') for (const [q, n] of [
  ['char=both&view=front&anim=wave', 'both-front-wave'], ['char=both&view=threequarter&anim=idle', 'both-threequarter'],
  ['char=saud&view=front&anim=idle', 'saud-front'], ['char=saud&view=side&anim=idle', 'saud-side'], ['char=saud&view=back&anim=idle', 'saud-back'],
  ['char=saud&view=threequarter&anim=wave', 'saud-wave'], ['char=saud&view=face&anim=smile', 'saud-face'], ['char=saud&view=face&anim=surprise', 'saud-face-surprise'],
  ['char=saud&view=threequarter&anim=run', 'saud-run'], ['char=saud&view=threequarter&anim=celebrate', 'saud-celebrate'], ['char=saud&view=threequarter&anim=talk', 'saud-talk'],
  ['char=nakhool&view=front&anim=idle', 'nakhool-front'], ['char=nakhool&view=side&anim=idle', 'nakhool-side'], ['char=nakhool&view=back&anim=idle', 'nakhool-back'],
  ['char=nakhool&view=face&anim=smile', 'nakhool-face'], ['char=nakhool&view=threequarter&anim=wave', 'nakhool-wave'], ['char=nakhool&view=threequarter&anim=celebrate', 'nakhool-celebrate'],
  // Unified cast lineup (identical neutral light, true relative scale) and each member's turnaround.
  ['char=lineup&view=front&anim=idle', 'lineup-front'], ['char=lineup&view=threequarter&anim=idle', 'lineup-threequarter'],
  ...['grandfather', 'craftsman', 'merchant', 'farmer', 'worker'].flatMap(c => ['front', 'side', 'back', 'face'].map(v => [`char=${c}&view=${v}&anim=idle`, `${c}-${v}`])),
]) await shootCharacter(q, n);
// Animation previews: frame sequences turned into GIFs after download.
async function shootSequence(query, name, frames = 12, gapMs = 110) {
  const { context, page, errors } = await openPage('high');
  try {
    await page.goto(`${BASE}/character-review?${query}&capture=1`, { waitUntil: 'load', timeout: 60000 });
    await waitFrames(page, 15, 90000);
    for (let i = 0; i < frames; i++) {
      await page.screenshot({ path: `${OUT}/shots/anim-${name}-${String(i).padStart(2, '0')}.png`, clip: { x: 180, y: 0, width: 600, height: 540 } });
      await page.waitForTimeout(gapMs);
    }
    console.log('anim', name, 'ok');
  } catch (e) { console.log('anim', name, 'FAILED', String(e).slice(0, 200), errors.slice(0, 3)); }
  await context.close();
}
if (process.env.CAPTURE_OASIS_ONLY !== '1') {
  for (const c of ['saud', 'nakhool']) for (const a of ['idle', 'walk', 'run', 'wave', 'talk']) await shootSequence(`char=${c}&view=threequarter&anim=${a}`, `${c}-${a}`);
  // One visual direction (no presets): in-game views with Saud and Nakhool.
  for (const v of process.env.CAPTURE_CHARACTERS_ONLY === '1' ? ['heroes-close'] : ['heroes', 'heroes-close', 'overview', 'palms', 'lake', 'house'])
    report.captures.push(await capture({ look: 'pilot', view: v, tier: 'high', name: `oasis-${v}` }));
}
if (process.env.CAPTURE_CHARACTERS_ONLY === '1') { await browser.close(); fs.writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 2)); process.exit(0); }

// 1. Before / After for every view at the High tier (Before only when asked: the shipped look does not change).
const looks = process.env.CAPTURE_BEFORE === '1' ? ['proposed', 'pilot'] : ['pilot'];
for (const view of VIEWS) {
  for (const look of looks) {
    report.captures.push(await capture({ look, view, tier: 'high', name: `${view}-${look === 'pilot' ? 'after' : 'before'}` }));
  }
}

// 2. Graphics tiers on the pilot overview.
for (const tier of ['low', 'ultra']) {
  report.tiers.push(await capture({ look: 'pilot', view: 'overview', tier, name: `tier-${tier}-after` }));
}

// 3. Real gameplay screen: start the oasis, walk forward until an interaction is offered, open it.
{
  const { context, page, errors } = await openPage('high');
  const g = { ok: false, steps: [], stats: null, errors };
  try {
    await page.goto(`${BASE}/stage/oasis`, { waitUntil: 'load', timeout: 60000 });
    const start = page.locator('[data-testid="start-stage"]');
    await start.waitFor({ timeout: 120000 });
    await page.waitForFunction(() => document.querySelector('[data-testid="start-stage"]')?.getAttribute('aria-disabled') !== 'true', null, { timeout: 150000 });
    await page.screenshot({ path: `${OUT}/shots/gameplay-intro.png` });
    g.steps.push('intro');
    await start.click();
    await page.waitForTimeout(4000);
    await page.screenshot({ path: `${OUT}/shots/gameplay-play.png` });
    g.steps.push('play');
    const interact = page.locator('[data-testid="oasis-interact"]');
    for (let i = 0; i < 40; i++) {
      if ((await interact.getAttribute('aria-disabled').catch(() => 'true')) !== 'true') break;
      await page.keyboard.down('KeyW'); await page.waitForTimeout(350); await page.keyboard.up('KeyW');
    }
    await page.screenshot({ path: `${OUT}/shots/gameplay-prompt.png` });
    g.steps.push('walked');
    if ((await interact.getAttribute('aria-disabled').catch(() => 'true')) !== 'true') {
      await interact.click();
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `${OUT}/shots/gameplay-interaction.png` });
      g.steps.push('interaction');
    }
    g.stats = await stats(page);
    g.ok = true;
  } catch (e) {
    g.errors.push(`[gameplay] ${String(e).slice(0, 400)}`);
    await page.screenshot({ path: `${OUT}/shots/gameplay-FAILED.png` }).catch(() => {});
  }
  report.gameplay = g;
  await context.close();
}

await browser.close();
fs.writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 2));
console.log('captures done');
