// Renders each stage through the dev-only /art-review route and saves PNGs.
// Usage: node tools/screens.mjs <distDir> <outDir>
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer';

const [distArg, out] = process.argv.slice(2);
const dist = path.resolve(distArg);
const BASE = '/Hajar-3D-Adventure';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.ttf': 'font/ttf', '.json': 'application/json', '.ico': 'image/x-icon' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.startsWith(BASE)) p = p.slice(BASE.length);
  const tries = [p, p + '.html', path.join(p, 'index.html')];
  for (const t of tries) {
    const f = path.join(dist, t);
    if (f.startsWith(dist) && fs.existsSync(f) && fs.statSync(f).isFile()) {
      res.writeHead(200, { 'content-type': types[path.extname(f)] ?? 'application/octet-stream' });
      return fs.createReadStream(f).pipe(res);
    }
  }
  res.writeHead(404); res.end();
}).listen(8080);

fs.mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({
  headless: true,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'],
});
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 780, deviceScaleFactor: 2 });
page.on('pageerror', e => console.log('pageerror', e.message));
const stages = (process.env.STAGES ?? 'palace,oasis,uqair').split(',');
const views = (process.env.VIEWS ?? 'start').split(',');
const shots = [['lineup', `${BASE}/art-review?closeup=lineup`], ['lineup-side', `${BASE}/art-review?closeup=lineup&action=0.7`], ['lineup-back', `${BASE}/art-review?closeup=lineup&action=3.14`], ['saud-explorer', `${BASE}/art-review?closeup=player&costume=explorer`]];
for (const s of stages) for (const v of views) shots.push([`${s}-${v}`, `${BASE}/art-review?stage=${s}&view=${v}&capture=1`]);
for (const [name, url] of shots) {
  await page.goto(`http://localhost:8080${url}`, { waitUntil: 'networkidle0', timeout: 120000 });
  await new Promise(r => setTimeout(r, 9000));
  await page.screenshot({ path: path.join(out, `${name}.png`) });
  console.log('shot', name);
}
// App screens as a player sees them (home and journey map), with every stage unlocked.
if (process.env.APP_SCREENS === '1') {
  await page.goto(`http://localhost:8080${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.evaluate(() => localStorage.setItem('hajar.progress.v1', JSON.stringify({ started: true, completed: [1, 2] })));
  for (const [name, route] of [['home', ''], ['map', 'map'], ['achievements', 'achievements'], ['howto', 'how-to'], ['geography', 'geography']]) {
    await page.goto(`http://localhost:8080${BASE}/${route}`, { waitUntil: 'networkidle0', timeout: 120000 });
    await new Promise(r => setTimeout(r, 6000));
    await page.screenshot({ path: path.join(out, `app-${name}.png`) });
    console.log('app', name);
  }  // Story opening on a wide desktop window.
  await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
  await page.goto(`http://localhost:8080${BASE}/story`, { waitUntil: 'networkidle0', timeout: 120000 });
  await new Promise(r => setTimeout(r, 2500));
  await page.screenshot({ path: path.join(out, 'app-story-desktop.png') });
  await page.setViewport({ width: 390, height: 780, deviceScaleFactor: 2 });
  // Trip bag opened from the map.
  await page.goto(`http://localhost:8080${BASE}/map`, { waitUntil: 'networkidle0', timeout: 120000 });
  await new Promise(r => setTimeout(r, 2500));
  await page.click('[data-testid="open-inventory"]').catch(() => {});
  await new Promise(r => setTimeout(r, 1500));
  await page.screenshot({ path: path.join(out, 'app-bag.png') });
  // Settings sheet opened from the home screen.
  await page.goto(`http://localhost:8080${BASE}/`, { waitUntil: 'networkidle0', timeout: 120000 });
  await new Promise(r => setTimeout(r, 3000));
  await page.click('[data-testid="settings-button"]').catch(() => {});
  await new Promise(r => setTimeout(r, 1500));
  await page.screenshot({ path: path.join(out, 'app-settings.png') });

  // Wide desktop window, where the map header used to zoom in.
  await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
  await page.goto(`http://localhost:8080${BASE}/map`, { waitUntil: 'networkidle0', timeout: 120000 });
  await new Promise(r => setTimeout(r, 1500));
  await page.screenshot({ path: path.join(out, 'app-map-desktop.png') });
  await page.goto(`http://localhost:8080${BASE}/`, { waitUntil: 'networkidle0', timeout: 120000 });
  await new Promise(r => setTimeout(r, 2500));
  await page.screenshot({ path: path.join(out, 'app-home-desktop.png') });
  // Responsive check at the brief's sizes: home, map and live gameplay.
  for (const [name, vp] of [['1920x1080', { width: 1920, height: 1080 }], ['1366x768', { width: 1366, height: 768 }], ['1180x820', { width: 1180, height: 820, hasTouch: true }], ['820x1180', { width: 820, height: 1180, hasTouch: true }], ['390x844', { width: 390, height: 844, hasTouch: true, isMobile: true }]]) {
    await page.setViewport({ deviceScaleFactor: 1, ...vp });
    for (const [screen, route] of [['home', ''], ['map', 'map']]) {
      await page.goto(`http://localhost:8080${BASE}/${route}`, { waitUntil: 'networkidle0', timeout: 120000 });
      await new Promise(r => setTimeout(r, 2500));
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      if (overflow) console.log('OVERFLOW', name, screen);
      await page.screenshot({ path: path.join(out, `resp-${screen}-${name}.png`) });
    }
    await page.goto(`http://localhost:8080${BASE}/stage/oasis`, { waitUntil: 'networkidle0', timeout: 120000 });
    try {
      await page.waitForSelector('[data-testid="start-stage"]:not([aria-disabled="true"])', { timeout: 90000 });
      await page.click('[data-testid="start-stage"]'); await new Promise(r => setTimeout(r, 3500));
    } catch { /* screenshot whatever is there */ }
    await page.screenshot({ path: path.join(out, `resp-play-${name}.png`) });
  }
  // iPhone Safari with its toolbars (short visible area) and an iPad.
  for (const [name, vp] of [['iphone-safari', { width: 375, height: 600, deviceScaleFactor: 2 }], ['ipad', { width: 820, height: 1180, deviceScaleFactor: 2 }], ['ipad-landscape', { width: 1180, height: 820, deviceScaleFactor: 2 }]]) {
    await page.setViewport(vp);
    await page.goto(`http://localhost:8080${BASE}/`, { waitUntil: 'networkidle0', timeout: 120000 });
    await new Promise(r => setTimeout(r, 2500));
    await page.screenshot({ path: path.join(out, `app-home-${name}.png`) });
  }
  // Finished stage on desktop: the finish card over the live scene.
  await page.goto(`http://localhost:8080${BASE}/stage/qarah`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await new Promise(r => setTimeout(r, 15000));
  await page.screenshot({ path: path.join(out, 'app-complete-desktop.png') });
  await page.setViewport({ width: 390, height: 780, deviceScaleFactor: 2 });
}
// Proposed stages 8 and 9 (preview only).
if (process.env.NEW_STAGES === '1') {
  for (const which of (process.env.PREVIEWS ?? 'jawatha,harah').split(',')) {
    for (const [view, w, h] of [['start', 390, 780], ['overview', 1280, 720], ['detail', 1280, 720], ['aerial', 1280, 720]]) {
      await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
      await page.goto(`http://localhost:8080${BASE}/art-review?preview=${which}&view=${view}&capture=1`, { waitUntil: 'domcontentloaded', timeout: 120000 });
      await new Promise(r => setTimeout(r, 9000));
      await page.screenshot({ path: path.join(out, `preview-${which}-${view}.png`) });
      console.log('preview', which, view);
    }
  }
  await page.setViewport({ width: 390, height: 780, deviceScaleFactor: 2 });
}
// Port delivery voyage: open the port with every step up to the voyage done and capture the trip.
if (process.env.VOYAGE === '1') {
  const done = ['meet', 'customs', 'khan', 'fardah', 'crate1', 'crate2', 'crate3', 'sort', 'load', 'prepare', 'approach', 'board', 'unload', 'voyage'];
  const save = { started: true, completed: [1, 2, 3, 4, 8, 9, 10, 5], stageProgress: { '3d.uqair': { version: 1, done, values: { unloaded: ['crate1', 'crate2', 'crate3'] }, position: { x: 8.3, z: -3.65, yaw: Math.PI }, mistakes: 0 } } };
  const vpage = await browser.newPage();
  await vpage.setViewport({ width: 390, height: 780, deviceScaleFactor: 2 });
  await vpage.evaluateOnNewDocument(s => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('hajar.progress.v1', s); sessionStorage.setItem('seeded', '1'); } }, JSON.stringify(save));
  await vpage.goto(`http://localhost:8080${BASE}/stage/uqair`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await vpage.waitForSelector('canvas', { timeout: 120000 }).catch(() => {});
  // Frame time is clamped, so under software GL the trip runs slower than the wall clock.
  const t0 = Date.now();
  for (const at of [3, 10, 18, 26, 34, 46, 62, 80]) {
    const wait = t0 + at * 1000 - Date.now();
    if (wait > 0) await new Promise(r => setTimeout(r, wait));
    await vpage.screenshot({ path: path.join(out, `voyage-${String(at).replace('.', '_')}s.png`) });
    console.log('voyage', at);
  }
  await vpage.close();
}
// Landscape map-card renders (960x420) for every stage.
if (process.env.MAPS === '1') {
  await page.setViewport({ width: 960, height: 420, deviceScaleFactor: 1 });
  for (const s of (process.env.MAP_STAGES ?? 'oasis,qarah,palace,market,uqair,factory,exhibition').split(',')) {
    await page.goto(`http://localhost:8080${BASE}/art-review?stage=${s}&view=map&capture=1`, { waitUntil: 'networkidle0', timeout: 120000 });
    await new Promise(r => setTimeout(r, 9000));
    await page.screenshot({ path: path.join(out, `map-${s}.png`) });
    console.log('map', s);
  }
}
await browser.close();
server.close();
