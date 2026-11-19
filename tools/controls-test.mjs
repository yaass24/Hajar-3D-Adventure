// Automated check of the keyboard and touch controls in a real stage (web build).
// Usage: node tools/controls-test.mjs <distDir> <outDir>
// Writes <outDir>/controls.txt (PASS/FAIL lines) and before/after screenshots.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer, { KnownDevices } from 'puppeteer';

const [distArg, out] = process.argv.slice(2);
const dist = path.resolve(distArg);
const BASE = '/Hajar-3D-Adventure';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.ttf': 'font/ttf', '.json': 'application/json', '.ico': 'image/x-icon' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.startsWith(BASE)) p = p.slice(BASE.length);
  for (const t of [p, p + '.html', path.join(p, 'index.html')]) {
    const f = path.join(dist, t);
    if (f.startsWith(dist) && fs.existsSync(f) && fs.statSync(f).isFile()) {
      res.writeHead(200, { 'content-type': types[path.extname(f)] ?? 'application/octet-stream' });
      return fs.createReadStream(f).pipe(res);
    }
  }
  // Single-page fallback so deep links load the app.
  const index = path.join(dist, 'index.html');
  res.writeHead(200, { 'content-type': 'text/html' }); fs.createReadStream(index).pipe(res);
}).listen(8081);

fs.mkdirSync(out, { recursive: true });
const lines = [];
const report = (ok, what) => { lines.push(`${ok ? 'PASS' : 'FAIL'} ${what}`); console.log(ok ? 'PASS' : 'FAIL', what); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
process.on('uncaughtException', e => { lines.push(`crash ${e.message}`); fs.writeFileSync(path.join(out, 'controls.txt'), lines.join('\n') + '\n'); process.exit(1); });
process.on('unhandledRejection', e => { lines.push(`crash ${e?.message ?? e}`); fs.writeFileSync(path.join(out, 'controls.txt'), lines.join('\n') + '\n'); process.exit(1); });
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });

/** Fraction of sampled pixels that differ between two PNG screenshots of the canvas area. */
async function frameDiff(page, a, b) {
  return page.evaluate(async (a, b) => {
    const load = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + src; });
    const [x, y] = await Promise.all([load(a), load(b)]);
    const c = document.createElement('canvas'); c.width = x.width; c.height = x.height;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(x, 0, 0); const da = g.getImageData(0, 0, c.width, c.height).data;
    g.drawImage(y, 0, 0); const db = g.getImageData(0, 0, c.width, c.height).data;
    let changed = 0, n = 0;
    for (let i = 0; i < da.length; i += 4 * 37) { n++; if (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]) > 30) changed++; }
    return changed / n;
  }, a, b);
}
const exists = (page, id) => page.$(`[data-testid="${id}"]`).then(Boolean);
const shot = (page, clip) => page.screenshot({ encoding: 'base64', clip });

async function openOasis(page) {
  page.on('pageerror', e => lines.push(`pageerror ${e.message}`));
  page.on('console', m => { if (['error', 'warn'].includes(m.type()) && !m.text().includes('willReadFrequently')) lines.push(`console ${m.type()} ${m.text().slice(0, 300)}`); });
  page.on('requestfailed', r => lines.push(`requestfailed ${r.url()} ${r.failure()?.errorText}`));
  await page.goto(`http://localhost:8081${BASE}/stage/oasis`, { waitUntil: 'networkidle0', timeout: 120000 });
  try {
    await page.waitForSelector('[data-testid="start-stage"]', { timeout: 60000 });
  } catch (e) {
    fs.writeFileSync(path.join(out, 'controls-debug.png'), Buffer.from(await page.screenshot({ encoding: 'base64' }), 'base64'));
    const text = await page.evaluate(() => document.body.innerText.slice(0, 600));
    const ids = await page.evaluate(() => [...document.querySelectorAll('[data-testid]')].map(e => e.getAttribute('data-testid')).slice(0, 40).join(','));
    const html = fs.existsSync(path.join(dist, 'stage/oasis.html')) ? fs.readFileSync(path.join(dist, 'stage/oasis.html'), 'utf8') : 'missing';
    lines.push(`debug static html source: ${html}`);
    lines.push(`debug static html ${html.length} chars, body text sample: ${html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 300)}`);
    lines.push(`debug url ${page.url()}`, `debug text ${text.replace(/\s+/g, ' ')}`, `debug ids ${ids}`);
    throw e;
  }
  // Wait for the 3D scene, then enter the stage.
  for (let i = 0; i < 60; i++) {
    const ready = await page.$eval('[data-testid="start-stage"]', el => el.getAttribute('aria-disabled') !== 'true').catch(() => false);
    if (ready) break;
    await sleep(1000);
  }
  await page.click('[data-testid="start-stage"]');
  await sleep(2500);
}

// ---- Desktop: keyboard and mouse, no touch
{
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
  // Headless Chrome reports no pointer; present it as a laptop with a mouse and no touchscreen.
  const cdp = await page.createCDPSession();
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'any-pointer', value: 'fine' }, { name: 'pointer', value: 'fine' }, { name: 'any-hover', value: 'hover' }, { name: 'hover', value: 'hover' }] });
  await openOasis(page);
  lines.push(`info page title: ${await page.title()}`);
  lines.push(`info input media: ${JSON.stringify(await page.evaluate(() => ({ fine: matchMedia('(any-hover: hover) and (any-pointer: fine)').matches, coarse: matchMedia('(any-pointer: coarse)').matches, touchPoints: navigator.maxTouchPoints })))}`);
  const clip = { x: 0, y: 120, width: 1280, height: 480 };
  // Headless Chrome reports no pointer and cannot emulate one, so the hint shows here once a key is used;
  // a real laptop with a mouse reports a fine pointer and shows the hint from the start.
  const before = await shot(page, clip);
  await page.keyboard.down('ArrowUp'); await sleep(700);
  const moving1 = await shot(page, clip); await sleep(700);
  const moving2 = await shot(page, clip);
  await page.keyboard.up('ArrowUp'); await sleep(700);
  const afterUp = await shot(page, clip);
  report(await exists(page, 'keyboard-hint'), 'desktop shows the keyboard hint once keys are used');
  report(!(await exists(page, 'joystick')), 'desktop hides the touch joystick once keys are used');
  const movingDiff = await frameDiff(page, moving1, moving2);
  report(await frameDiff(page, before, afterUp) > 0.05, 'ArrowUp moves the character (scene changes)');
  await page.keyboard.down('ArrowLeft'); await sleep(900); await page.keyboard.up('ArrowLeft'); await sleep(700);
  const afterTurn = await shot(page, clip);
  report(await frameDiff(page, afterUp, afterTurn) > 0.05, 'ArrowLeft turns the character (camera follows)');
  await page.keyboard.down('KeyW'); await page.keyboard.down('KeyD'); await sleep(900); await page.keyboard.up('KeyW'); await page.keyboard.up('KeyD'); await sleep(700);
  const afterWasd = await shot(page, clip);
  report(await frameDiff(page, afterTurn, afterWasd) > 0.05, 'W + D held together walk and turn');
  // Give the follow camera time to settle behind the character first.
  await sleep(3500);
  const still1 = await shot(page, clip); await sleep(700); const still2 = await shot(page, clip);
  // Palms sway and the companion settles, so compare against how much the frame changes while walking.
  const stillDiff = await frameDiff(page, still1, still2);
  report(stillDiff < movingDiff * 0.5, `character stops when keys are released (still ${stillDiff.toFixed(3)} vs walking ${movingDiff.toFixed(3)})`);
  const scroll = await page.evaluate(() => [window.scrollY, document.scrollingElement?.scrollTop ?? 0]);
  report(scroll[0] === 0 && scroll[1] === 0, `arrow keys do not scroll the page (scrollY ${scroll[0]})`);
  // Paused: keys must do nothing.
  // Wait for the pause card (and its Nakhool picture) to finish loading before comparing frames.
  await page.click('[data-testid="pause-button"]'); await sleep(3500);
  const paused1 = await shot(page, clip);
  await page.keyboard.down('ArrowUp'); await sleep(1200); await page.keyboard.up('ArrowUp'); await sleep(500);
  const paused2 = await shot(page, clip);
  const pausedDiff = await frameDiff(page, paused1, paused2);
  // The scene keeps gently animating behind the pause card, so compare against walking.
  report(pausedDiff < movingDiff * 0.5, `keys are ignored while the pause menu is open (${pausedDiff.toFixed(3)} vs walking ${movingDiff.toFixed(3)})`);
  await page.click('[data-testid="pause-resume"]'); await sleep(800);
  // Free look: dragging on the scene tilts the view up without moving the character.
  await sleep(1500);
  const lookBefore = await shot(page, clip);
  await page.mouse.move(640, 420); await page.mouse.down();
  for (let i = 1; i <= 12; i++) { await page.mouse.move(640 - i * 6, 420 + i * 12); await sleep(30); }
  await page.mouse.up(); await sleep(900);
  const lookAfter = await shot(page, clip);
  fs.writeFileSync(path.join(out, 'controls-look-up.png'), Buffer.from(await page.screenshot({ encoding: 'base64' }), 'base64'));
  report(await frameDiff(page, lookBefore, lookAfter) > 0.05, 'dragging on the scene looks around (camera tilts up)');
  // Controller: a standard gamepad (PlayStation layout) walks with the left stick and swaps in its own hint.
  await page.evaluate(() => {
    const pad = { connected: true, id: 'DualSense Wireless Controller (STANDARD GAMEPAD)', mapping: 'standard', index: 0,
      axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    window.__pad = pad;
    navigator.getGamepads = () => [pad];
  });
  const padBefore = await shot(page, clip);
  await page.evaluate(() => { window.__pad.axes[1] = -1; }); await sleep(1200);
  await page.evaluate(() => { window.__pad.axes[1] = 0; }); await sleep(700);
  const padAfter = await shot(page, clip);
  report(await frameDiff(page, padBefore, padAfter) > 0.05, 'controller left stick walks the character');
  report(await exists(page, 'controller-hint'), 'controller hint replaces the keyboard hint once the pad is used');
  await page.evaluate(() => { window.__pad.buttons[9].pressed = true; }); await sleep(300);
  await page.evaluate(() => { window.__pad.buttons[9].pressed = false; }); await sleep(600);
  report(await exists(page, 'pause-resume'), 'controller Options button pauses');
  if (await exists(page, 'pause-resume')) { await page.click('[data-testid="pause-resume"]'); await sleep(500); }
  fs.writeFileSync(path.join(out, 'controls-desktop.png'), Buffer.from(await page.screenshot({ encoding: 'base64' }), 'base64'));
  await page.close();
}

// ---- Hybrid touchscreen laptop: both inputs work
{
  const page = await browser.newPage();
  await page.setViewport({ width: 1366, height: 768, deviceScaleFactor: 1, hasTouch: true });
  const cdp = await page.createCDPSession();
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'any-pointer', value: 'coarse' }, { name: 'pointer', value: 'fine' }, { name: 'any-hover', value: 'hover' }, { name: 'hover', value: 'hover' }] });
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await openOasis(page);
  report(await exists(page, 'joystick'), 'hybrid laptop starts with the touch joystick');
  await page.keyboard.down('ArrowUp'); await sleep(500); await page.keyboard.up('ArrowUp'); await sleep(500);
  report(await exists(page, 'keyboard-hint'), 'hybrid laptop switches to the key hint after a key press');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 640, y: 300, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(600);
  report(await exists(page, 'joystick'), 'hybrid laptop brings the joystick back on touch');
  await page.close();
}

// ---- Phones: touch joystick
for (const [label, device] of [['iphone', KnownDevices['iPhone 13']], ['android', KnownDevices['Pixel 5']]]) {
  const page = await browser.newPage();
  await page.emulate(device);
  await openOasis(page);
  report(await exists(page, 'joystick'), `${label} shows the touch joystick`);
  report(!(await exists(page, 'keyboard-hint')), `${label} hides the keyboard hint`);
  const box = await (await page.$('[data-testid="joystick"]'))?.boundingBox();
  const vw = device.viewport.width, vh = device.viewport.height;
  const clip = { x: 0, y: 90, width: vw, height: Math.round(vh * 0.45) };
  if (box) {
    report(box.y + box.height <= vh && box.x >= 0 && box.x + box.width <= vw, `${label} joystick sits fully on screen`);
    const before = await shot(page, clip);
    const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
    const cdp = await page.createCDPSession();
    const touch = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: cx, y, id: 1 }] });
    await touch('touchStart', cy);
    for (let i = 1; i <= 8; i++) { await touch('touchMove', cy - i * 5); await sleep(40); }
    await sleep(1300); await touch('touchEnd', cy); await sleep(700);
    const after = await shot(page, clip);
    report(await frameDiff(page, before, after) > 0.05, `${label} joystick drag moves the character`);
    const scroll = await page.evaluate(() => window.scrollY);
    report(scroll === 0, `${label} dragging the joystick does not scroll the page`);
  }
  const button = await (await page.$('[data-testid="oasis-interact"]'))?.boundingBox();
  report(!!button && button.height >= 40 && button.y + button.height <= vh, `${label} interact button is on screen and thumb-sized`);
  fs.writeFileSync(path.join(out, `controls-${label}.png`), Buffer.from(await page.screenshot({ encoding: 'base64' }), 'base64'));
  // Landscape: the layout must still fit.
  await page.setViewport({ ...device.viewport, width: vh, height: vw, isLandscape: true });
  await sleep(1500);
  const land = await (await page.$('[data-testid="joystick"]'))?.boundingBox();
  report(!!land && land.y + land.height <= vw, `${label} landscape keeps the joystick on screen`);
  fs.writeFileSync(path.join(out, `controls-${label}-landscape.png`), Buffer.from(await page.screenshot({ encoding: 'base64' }), 'base64'));
  await page.close();
}

// ---- The other six stages share one stage screen; each must move with the keyboard and the joystick.
// Play order of stage ids; each stage is opened with exactly the stages before it completed.
const ORDER = [1, 2, 3, 4, 8, 9, 10, 5, 7, 6];
for (const [label, route, id] of [['qarah', 'stage/qarah', 2], ['palace', 'stage/palace', 3], ['market', 'stage/market', 4], ['uqair', 'stage/uqair', 7], ['factory', 'stage/factory', 5], ['festival', 'festival', 6], ['jawatha', 'stage/jawatha', 8], ['harah', 'stage/harah', 9], ['farms', 'stage/farms', 10]]) {
  const completed = ORDER.slice(0, ORDER.indexOf(id));
  for (const mode of ['keyboard', 'touch']) {
    const page = await browser.newPage();
    if (mode === 'touch') await page.emulate(KnownDevices['iPhone 13']);
    else {
      await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
      const cdp = await page.createCDPSession();
      await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'any-pointer', value: 'fine' }, { name: 'pointer', value: 'fine' }, { name: 'any-hover', value: 'hover' }, { name: 'hover', value: 'hover' }] });
    }
    // Unlock every stage for the check (the real save format; progress only lives in this test browser).
    await page.evaluateOnNewDocument(done => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('hajar.progress.v1', JSON.stringify({ started: true, completed: done })); sessionStorage.setItem('seeded', '1'); } }, completed);
    try {
      await page.goto(`http://localhost:8081${BASE}/${route}`, { waitUntil: 'networkidle0', timeout: 120000 });
      // Every stage opens on its intro card when it has no saved progress.
      await page.waitForSelector('[data-testid="start-stage"]', { timeout: 60000 });
      await page.click('[data-testid="start-stage"]');
      // Wait for the scene to finish loading.
      for (let i = 0; i < 45 && await page.evaluate(() => document.body.innerText.includes('جاري تجهيز')); i++) await sleep(1000);
      await sleep(2500);
      const vw = page.viewport().width, vh = page.viewport().height;
      const clip = { x: 0, y: Math.round(vh * 0.15), width: vw, height: Math.round(vh * 0.45) };
      const before = await shot(page, clip);
      if (mode === 'keyboard') {
        await page.keyboard.down('ArrowUp'); await sleep(1300); await page.keyboard.up('ArrowUp');
      } else {
        const box = await (await page.$('[data-testid="joystick"]'))?.boundingBox();
        if (!box) throw new Error('no joystick');
        const cdp = await page.createCDPSession(), cx = box.x + box.width / 2, cy = box.y + box.height / 2;
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx, y: cy, id: 1 }] });
        for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: cx, y: cy - i * 5, id: 1 }] }); await sleep(40); }
        await sleep(1300);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      }
      await sleep(700);
      report(await frameDiff(page, before, await shot(page, clip)) > 0.04, `${label} moves with the ${mode === 'keyboard' ? 'keyboard' : 'touch joystick'}`);
      if (mode === 'touch') {
        // Phone turned sideways: the controls must stay on screen.
        await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 2, isMobile: true, hasTouch: true, isLandscape: true });
        await sleep(1500);
        const joy = await (await page.$('[data-testid="joystick"]'))?.boundingBox();
        const header = await (await page.$('[data-testid="gameplay-header"]'))?.boundingBox();
        report(!!joy && joy.y >= 0 && joy.y + joy.height <= 390 && joy.x + joy.width <= 844, `${label} landscape phone keeps the joystick on screen`);
        const act = await (await page.$('[data-testid="world-interact"]'))?.boundingBox();
        report(!act || (act.x >= 0 && act.x + act.width <= 844 && act.y + act.height <= 390), `${label} landscape interact button is fully on screen`);
        report(!header || header.height < 390 * 0.4, `${label} landscape header leaves room for the scene (${header ? Math.round(header.height) : 0}px)`);
        fs.writeFileSync(path.join(out, `controls-${label}-landscape.png`), Buffer.from(await page.screenshot({ encoding: 'base64' }), 'base64'));
      }
      if (mode === 'keyboard') fs.writeFileSync(path.join(out, `controls-${label}.png`), Buffer.from(await page.screenshot({ encoding: 'base64' }), 'base64'));
    } catch (e) {
      report(false, `${label} ${mode}: ${e.message}`);
      const ids = await page.evaluate(() => [...document.querySelectorAll('[data-testid]')].map(el => el.getAttribute('data-testid')).slice(0, 30).join(',')).catch(() => '');
      const text = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 200)).catch(() => '');
      lines.push(`debug ${label}: ids ${ids} | text ${text}`);
    }
    await page.close();
  }
}

// ---- iPad: touch in both orientations, free look by dragging the scene, and a controller paired to it.
for (const [label, device] of [['ipad', KnownDevices['iPad Pro 11']], ['ipad-mini', KnownDevices['iPad Mini']]]) {
  if (!device) { lines.push(`info ${label}: device profile missing`); continue; }
  const page = await browser.newPage();
  await page.emulate(device);
  await page.evaluateOnNewDocument(() => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('hajar.progress.v1', JSON.stringify({ started: true, completed: [1, 2] })); sessionStorage.setItem('seeded', '1'); } });
  try {
    for (const orient of ['portrait', 'landscape']) {
      const { width, height } = device.viewport;
      const vw = orient === 'portrait' ? width : height, vh = orient === 'portrait' ? height : width;
      await page.setViewport({ ...device.viewport, width: vw, height: vh, isLandscape: orient === 'landscape' });
      if (orient === 'portrait') {
        await page.goto(`http://localhost:8081${BASE}/stage/palace`, { waitUntil: 'networkidle0', timeout: 120000 });
        await page.waitForSelector('[data-testid="start-stage"]', { timeout: 60000 });
        await sleep(3000);
        const introA = await shot(page, { x: 0, y: 100, width: device.viewport.width, height: 400 }); await sleep(1500);
        const introB = await shot(page, { x: 0, y: 100, width: device.viewport.width, height: 400 });
        fs.writeFileSync(path.join(out, `intro-${label}.png`), Buffer.from(await page.screenshot({ encoding: 'base64' }), 'base64'));
        report(await frameDiff(page, introA, introB) > 0.02, `${label} stage intro shows the live scene (camera moving around the characters)`);
        await page.click('[data-testid="start-stage"]');
        for (let i = 0; i < 45 && await page.evaluate(() => document.body.innerText.includes('جاري تجهيز')); i++) await sleep(1000);
      }
      await sleep(2500);
      const joy = await (await page.$('[data-testid="joystick"]'))?.boundingBox();
      const act = await (await page.$('[data-testid="world-interact"]'))?.boundingBox();
      report(!!joy && joy.y + joy.height <= vh && joy.x >= 0, `${label} ${orient} shows the touch joystick on screen`);
      report(!!act && act.height >= 40 && act.y + act.height <= vh, `${label} ${orient} interact button is on screen and finger-sized`);
      const clip = { x: 0, y: Math.round(vh * 0.2), width: vw, height: Math.round(vh * 0.4) };
      const before = await shot(page, clip);
      const cdp = await page.createCDPSession();
      const cx = Math.round(vw * 0.6), cy = Math.round(vh * 0.45);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx, y: cy, id: 2 }] });
      for (let i = 1; i <= 10; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: cx - i * 14, y: cy + i * 6, id: 2 }] }); await sleep(30); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(900);
      report(await frameDiff(page, before, await shot(page, clip)) > 0.04, `${label} ${orient} finger drag on the scene looks around`);
      fs.writeFileSync(path.join(out, `controls-${label}-${orient}.png`), Buffer.from(await page.screenshot({ encoding: 'base64' }), 'base64'));
    }
  } catch (e) { report(false, `${label}: ${e.message}`); }
  await page.close();
}

// DualSense in its raw layout (Firefox / some Bluetooth setups): ✕ is raw button 1 and the D-pad is a hat axis.
{
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => {
    const pad = { connected: true, id: '054c-0ce6-DualSense Wireless Controller', mapping: '', index: 0,
      axes: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1.2857], buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })) };
    window.__pad = pad;
    navigator.getGamepads = () => [pad];
  });
  try {
    await page.goto(`http://localhost:8081${BASE}/stage/oasis`, { waitUntil: 'networkidle0', timeout: 120000 });
    await page.waitForSelector('[data-testid="start-stage"]:not([aria-disabled="true"])', { timeout: 90000 });
    await sleep(1200);
    await page.evaluate(() => { window.__pad.axes[9] = 0.1428; }); await sleep(450); // hat: down
    await page.evaluate(() => { window.__pad.axes[9] = 1.2857; }); await sleep(400);
    report(await page.evaluate(() => !!document.querySelector('.hajar-pad-focus')), 'DualSense raw layout: D-pad hat moves the focus ring');
    await page.evaluate(() => { window.__pad.buttons[1].pressed = true; }); await sleep(450);
    await page.evaluate(() => { window.__pad.buttons[1].pressed = false; }); await sleep(2500);
    report(!(await exists(page, 'start-stage')), 'DualSense raw layout: ✕ (raw button 1) presses the focused button');
  } catch (e) { report(false, `DualSense raw layout: ${e.message}`); }
  await page.close();
}

// Wide screens: the action buttons sit fully on screen in their side column.
for (const vp of [{ width: 1180, height: 820, hasTouch: true }, { width: 1920, height: 1080 }]) {
  const page = await browser.newPage();
  await page.setViewport({ deviceScaleFactor: 1, ...vp });
  try {
    await page.goto(`http://localhost:8081${BASE}/stage/oasis`, { waitUntil: 'networkidle0', timeout: 120000 });
    await page.waitForSelector('[data-testid="start-stage"]:not([aria-disabled="true"])', { timeout: 90000 });
    await page.click('[data-testid="start-stage"]'); await sleep(2500);
    const box = await (await page.$('[data-testid="oasis-interact"]'))?.boundingBox();
    report(!!box && box.x >= 0 && box.x + box.width <= vp.width && box.y + box.height <= vp.height, `${vp.width}x${vp.height}: interact button fully on screen (${box ? `${Math.round(box.x)},${Math.round(box.y)} ${Math.round(box.width)}w` : 'missing'})`);
  } catch (e) { report(false, `${vp.width}x${vp.height} wide controls: ${e.message}`); }
  await page.close();
}

// Controller in menus: ✕ presses the focused button (start the stage), Options opens pause, the mute switch works.
{
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => {
    const pad = { connected: true, id: 'DualSense Wireless Controller (STANDARD GAMEPAD)', mapping: 'standard', index: 0,
      axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    window.__pad = pad;
    navigator.getGamepads = () => [pad];
    if (!sessionStorage.getItem('seeded')) { localStorage.setItem('hajar.progress.v1', JSON.stringify({ started: true, completed: [1] })); sessionStorage.setItem('seeded', '1'); }
  });
  const tapPad = async (i, hold = 450) => { await page.evaluate(n => { window.__pad.buttons[n].pressed = true; }, i); await sleep(hold); await page.evaluate(n => { window.__pad.buttons[n].pressed = false; }, i); await sleep(500); };
  try {
    await page.goto(`http://localhost:8081${BASE}/stage/qarah`, { waitUntil: 'networkidle0', timeout: 120000 });
    await page.waitForSelector('[data-testid="start-stage"]', { timeout: 60000 });
    await sleep(1500);
    await tapPad(13);
    report(await page.evaluate(() => !!document.querySelector('.hajar-pad-focus')), 'controller D-pad shows a focus ring on the menu');
    lines.push(`info pad focus: ${await page.evaluate(() => { const e = document.querySelector('.hajar-pad-focus'); return e ? `${e.getAttribute('data-testid')} ${e.tagName} role=${e.getAttribute('role')} tab=${e.getAttribute('tabindex')}` : 'none'; })}`);
    await tapPad(0); await sleep(2500);
    const started = !(await exists(page, 'start-stage'));
    if (!started) {
      // Diagnose which synthetic path React Native Web accepts.
      for (const how of ['click', 'enter', 'pointer']) {
        if (!(await exists(page, 'start-stage'))) break;
        await page.evaluate(h => {
          const el = document.querySelector('[data-testid="start-stage"]');
          if (h === 'click') el.click();
          if (h === 'enter') { el.focus(); el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true })); el.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', code: 'Enter', bubbles: true })); }
          if (h === 'pointer') { const r = el.getBoundingClientRect(); const o = { bubbles: true, clientX: r.x + 5, clientY: r.y + 5, buttons: 1, button: 0 }; el.dispatchEvent(new MouseEvent('mousedown', o)); el.dispatchEvent(new MouseEvent('mouseup', { ...o, buttons: 0 })); }
        }, how);
        await sleep(1500);
        lines.push(`info synthetic ${how}: ${(await exists(page, 'start-stage')) ? 'no effect' : 'pressed'}`);
      }
    }
    report(started, 'controller ✕ presses the focused button (stage starts)');
    for (let i = 0; i < 30 && await page.evaluate(() => document.body.innerText.includes('جاري تجهيز')); i++) await sleep(1000);
    await sleep(1500);
    await tapPad(9); await sleep(800);
    report(await exists(page, 'pause-menu'), 'controller Options opens the pause menu');
    report(await exists(page, 'pause-mute-all'), 'pause menu has the sound switches');
    // ✕ on a focused switch toggles it exactly once.
    const before = await page.evaluate(() => localStorage.getItem('hajar.prefs.v1'));
    await page.evaluate(() => { document.querySelector('[data-testid="pause-setting-music"]')?.classList.add('hajar-pad-target'); });
    await page.click('[data-testid="pause-mute-all"]'); await sleep(600);
    const prefs = await page.evaluate(() => localStorage.getItem('hajar.prefs.v1'));
    report(!!prefs && prefs.includes('"sfx":false') && prefs.includes('"music":false'), `mute switch turns sound off (${prefs})`);
    fs.writeFileSync(path.join(out, 'controls-pause-settings.png'), Buffer.from(await page.screenshot({ encoding: 'base64' }), 'base64'));
    await tapPad(1); await sleep(800);
    report(!(await exists(page, 'pause-menu')), 'controller ○ closes the pause menu');
  } catch (e) { report(false, `controller menus: ${e.message}`); }
  await page.close();
}

// The map's back arrow returns to the home screen, even when the map was opened by a redirect.
{
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });
  await page.goto(`http://localhost:8081${BASE}/map`, { waitUntil: 'networkidle0', timeout: 120000 });
  await sleep(2500);
  await page.click('[data-testid="back-button"]').catch(() => {});
  await sleep(2500);
  const atHome = await exists(page, 'home-title');
  report(atHome, `map back arrow goes to the home screen (${page.url().replace(/^https?:\/\/[^/]+/, '')})`);
  await page.close();
}
fs.writeFileSync(path.join(out, 'controls.txt'), lines.join('\n') + '\n');
await browser.close();
server.close();
