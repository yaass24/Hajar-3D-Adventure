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
const report = { generatedAt: new Date().toISOString(), viewport: '1280x720', renderer: null, captures: [], tiers: [], gameplay: null, errors: [] };

const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

async function openPage(tier) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  await context.addInitScript(t => {
    localStorage.setItem('hajar.prefs.v1', JSON.stringify({ sfx: false, music: false, vibration: false, graphics: t, reduceMotion: false }));
  }, tier);
  const page = await context.newPage();
  const errors = [];
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${m.type()}] ${m.text()}`.slice(0, 600)); });
  page.on('pageerror', e => errors.push(`[pageerror] ${e.message}`.slice(0, 600)));
  return { context, page, errors };
}

async function waitFrames(page, frames, timeout = 150000) {
  await page.waitForFunction(n => (window.__hajarStats?.frames ?? 0) >= n, frames, { timeout });
}

async function stats(page) {
  return page.evaluate(() => window.__hajarStats ?? null);
}

async function capture({ look, view, tier, name }) {
  const { context, page, errors } = await openPage(tier);
  const entry = { name, look, view, tier, ok: false, stats: null, errors };
  try {
    await page.goto(`${BASE}/art-review?stage=oasis&look=${look}&view=${view}&capture=1`, { waitUntil: 'load', timeout: 60000 });
    await waitFrames(page, 25);
    if (!report.renderer) {
      report.renderer = await page.evaluate(() => {
        const c = document.createElement('canvas').getContext('webgl2');
        const ext = c?.getExtension('WEBGL_debug_renderer_info');
        return c ? (ext ? c.getParameter(ext.UNMASKED_RENDERER_WEBGL) : c.getParameter(c.RENDERER)) : 'no webgl2';
      });
    }
    const start = (await stats(page))?.frames ?? 0;
    await waitFrames(page, start + 40);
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

// 1. Before / After for every view at the High tier.
for (const view of VIEWS) {
  for (const look of ['proposed', 'pilot']) {
    report.captures.push(await capture({ look, view, tier: 'high', name: `${view}-${look === 'pilot' ? 'after' : 'before'}` }));
  }
}

// 2. Graphics tiers on the pilot overview (and the shipped look for reference).
for (const tier of ['low', 'medium', 'high', 'ultra']) {
  report.tiers.push(await capture({ look: 'pilot', view: 'overview', tier, name: `tier-${tier}-after` }));
}
report.tiers.push(await capture({ look: 'proposed', view: 'overview', tier: 'high', name: 'tier-reference-before' }));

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
