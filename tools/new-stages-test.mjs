// Plays stages 8 (Jawatha) and 9 (Ain Al-Harah) start to finish in the web build.
// For each step it stands the player beside the next marker (through the saved position), presses
// the interact button, completes the panel, and checks the step is saved. Ends on the finish card.
// Usage: node tools/new-stages-test.mjs <distDir> <outDir>   → <outDir>/new-stages.txt + screenshots
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer';

const [distArg, out] = process.argv.slice(2);
const dist = path.resolve(distArg);
const BASE = '/Hajar-3D-Adventure';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.ttf': 'font/ttf', '.json': 'application/json' };
http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.startsWith(BASE)) p = p.slice(BASE.length);
  for (const t of [p, p + '.html', path.join(p, 'index.html')]) {
    const f = path.join(dist, t);
    if (f.startsWith(dist) && fs.existsSync(f) && fs.statSync(f).isFile()) { res.writeHead(200, { 'content-type': types[path.extname(f)] ?? 'application/octet-stream' }); return fs.createReadStream(f).pipe(res); }
  }
  res.writeHead(200, { 'content-type': 'text/html' }); fs.createReadStream(path.join(dist, 'index.html')).pipe(res);
}).listen(8082);

fs.mkdirSync(out, { recursive: true });
const lines = [];
const report = (ok, what) => { lines.push(`${ok ? 'PASS' : 'FAIL'} ${what}`); console.log(ok ? 'PASS' : 'FAIL', what); };
const write = () => fs.writeFileSync(path.join(out, 'new-stages.txt'), lines.join('\n') + '\n');
const sleep = ms => new Promise(r => setTimeout(r, ms));
process.on('unhandledRejection', e => { lines.push(`crash ${e?.message ?? e}`); write(); process.exit(1); });
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });

const STAGES = {
  jawatha: {
    id: 8, completed: [1, 2, 3, 4],
    steps: [
      { id: 'guide', at: [-1.6, 7.3], panel: async page => { await clickAll(page, 'jawatha-guide-next'); await click(page, 'jawatha-guide-finish'); } },
      { id: 'info1', at: [-6.5, 6.3] },
      { id: 'info2', at: [6.8, 6.0] },
      { id: 'info3', at: [9.6, -6.0] },
      { id: 'timeline', at: [-0.6, 7.5], panel: async page => {
        // Wrong first pick must be refused, then the right order completes it.
        await click(page, 'jawatha-event-3'); await sleep(400);
        const reset = !(await page.$eval('[data-testid="jawatha-event-3"]', el => el.getAttribute('aria-selected') === 'true').catch(() => false));
        report(reset, 'jawatha timeline refuses a wrong order');
        for (const i of [0, 1, 2, 3]) { await click(page, `jawatha-event-${i}`); await sleep(300); }
      } },
    ],
  },
  harah: {
    id: 9, completed: [1, 2, 3, 4, 8],
    steps: [
      { id: 'farmer', at: [1.5, 8.5], panel: async page => { await clickAll(page, 'harah-farmer-next'); await click(page, 'harah-farmer-finish'); } },
      { id: 'spring', at: [-3.5, 3.7] },
      { id: 'rivers', at: [8.5, 4.1] },
      { id: 'water', at: [4.8, 9.7], panel: async page => {
        // Two gates at once are refused; each grove fills while its gate is open alone.
        await click(page, 'harah-gate-0'); await sleep(300); await click(page, 'harah-gate-1'); await sleep(300);
        const refused = await page.$$eval('[data-testid^="harah-gate-"]', els => els.filter(e => (e.textContent ?? '').includes('سكّر')).length === 1);
        report(refused, 'harah refuses opening two gates together');
        for (const i of [0, 1, 2]) {
          if (i > 0) { await click(page, `harah-gate-${i}`); }
          await sleep(4200);
          await click(page, `harah-gate-${i}`); await sleep(400);
        }
      } },
    ],
  },
  farms: {
    id: 10, completed: [1, 2, 3, 4, 8, 9],
    steps: [
      { id: 'farmer', at: [-1.8, 5.5], panel: async page => { await clickAll(page, 'farms-farmer-next'); await click(page, 'farms-farmer-finish'); } },
      { id: 'roses', at: [-4.2, 2.3], panel: async page => {
        // A bud must be refused; only open roses count.
        await click(page, 'farms-roses-1'); await sleep(400);
        report(!(await page.$eval('[data-testid="farms-roses-1"]', el => (el.getAttribute('aria-label') ?? '') === 'تم').catch(() => false)), 'farms refuses picking a rose bud');
        for (const i of [0, 2, 3, 5, 6, 8]) { await click(page, `farms-roses-${i}`); await sleep(250); }
      } },
      { id: 'lemon', at: [4.6, 2.3], panel: async page => { for (const i of [1, 2, 4, 5, 6, 7]) { await click(page, `farms-lemon-${i}`); await sleep(250); } } },
      { id: 'rice', at: [-2.2, 8.7], panel: async page => { await click(page, 'farms-discover-rice'); } },
      { id: 'jameed', at: [6.0, 7.7], panel: async page => { await click(page, 'farms-discover-jameed'); } },
    ],
  },
};

async function exists(page, id) { return !!(await page.$(`[data-testid="${id}"]`)); }
async function click(page, id) { await page.waitForSelector(`[data-testid="${id}"]`, { timeout: 15000 }); await page.click(`[data-testid="${id}"]`); }
async function clickAll(page, id) { for (let i = 0; i < 8 && await exists(page, id); i++) { await page.click(`[data-testid="${id}"]`); await sleep(250); } }
async function saved(page, key) {
  return page.evaluate(k => { try { return JSON.parse(localStorage.getItem('hajar.progress.v1') ?? '{}').stageProgress?.[k]?.done ?? []; } catch { return []; } }, key);
}

async function openStage(key, st, done, at) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });
  const save = { started: true, completed: st.completed, stageProgress: { [`3d.${key}`]: { version: 1, done, values: {}, position: { x: at[0], z: at[1], yaw: Math.PI }, mistakes: 0 } } };
  await page.evaluateOnNewDocument(s => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('hajar.progress.v1', s); sessionStorage.setItem('seeded', '1'); } }, JSON.stringify(save));
  await page.goto(`http://localhost:8082${BASE}/stage/${key}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  // The intro card shows on entry; start once the scene has loaded.
  await page.waitForSelector('[data-testid="start-stage"], [data-testid="world-interact"], [data-testid="world-finish"]', { timeout: 90000 });
  if (await exists(page, 'start-stage')) {
    for (let i = 0; i < 60; i++) { if (await page.$eval('[data-testid="start-stage"]', el => el.getAttribute('aria-disabled') !== 'true').catch(() => false)) break; await sleep(1000); }
    await click(page, 'start-stage');
  }
  return page;
}

for (const [key, st] of Object.entries(STAGES)) {
  let done = [];
  for (const [n, step] of st.steps.entries()) {
    let page;
    try {
      page = await openStage(key, st, done, step.at);
      for (let i = 0; i < 60; i++) { if (await page.$eval('[data-testid="world-interact"]', el => el.getAttribute('aria-disabled') !== 'true').catch(() => false)) break; await sleep(1000); }
      if (n === 0) fs.writeFileSync(path.join(out, `new-${key}-play.png`), await page.screenshot());
      await click(page, 'world-interact'); await sleep(800);
      if (n === st.steps.length - 1) fs.writeFileSync(path.join(out, `new-${key}-challenge.png`), await page.screenshot());
      if (step.panel) await step.panel(page);
      await sleep(1200);
      done = await saved(page, `3d.${key}`);
      report(done.includes(step.id), `${key}: ${step.id} completed and saved`);
    } catch (e) { report(false, `${key}: ${step.id} (${e.message})`); }
    await page?.close();
  }
  await finishStage(key, st, done);
}

async function finishStage(key, st, done) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });
  const save = { started: true, completed: st.completed, stageProgress: { [`3d.${key}`]: { version: 1, done, values: {}, position: { x: 0, z: 12, yaw: Math.PI }, mistakes: 0 } } };
  await page.evaluateOnNewDocument(s => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('hajar.progress.v1', s); sessionStorage.setItem('seeded', '1'); } }, JSON.stringify(save));
  await page.goto(`http://localhost:8082${BASE}/stage/${key}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  try {
    await page.waitForSelector('[data-testid="start-stage"], [data-testid="world-finish"]', { timeout: 90000 });
    if (await exists(page, 'start-stage')) { await sleep(3000); await click(page, 'start-stage'); }
    await page.waitForSelector('[data-testid="world-finish"]', { timeout: 90000 });
    for (let i = 0; i < 40; i++) { if (await page.$eval('[data-testid="world-finish"]', el => el.getAttribute('aria-disabled') !== 'true').catch(() => false)) break; await sleep(1000); }
    await click(page, 'world-finish');
    await page.waitForSelector('[data-testid="stage-complete"]', { timeout: 20000 });
    await sleep(4000);
    fs.writeFileSync(path.join(out, `new-${key}-complete.png`), await page.screenshot());
    const completed = await page.evaluate(() => JSON.parse(localStorage.getItem('hajar.progress.v1') ?? '{}').completed ?? []);
    report(completed.includes(st.id), `${key}: stage ${st.id} recorded as completed`);
  } catch (e) { report(false, `${key}: finish failed (${e.message})`); }
  await page.close();
}

write();
await browser.close();
process.exit(0);
