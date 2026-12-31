// Two-player tests against a running worker (wrangler dev). Usage: node tools/duo-test.mjs http://127.0.0.1:8787 out-dir
// 1) protocol: two real WebSocket clients play the whole oasis duo stage, checking the server's rules
// 2) browsers: two puppeteer pages create/join a room by invite link, ready up, start, and see each other
import fs from 'node:fs';
const base = process.argv[2] ?? 'http://127.0.0.1:8787';
const out = process.argv[3] ?? 'duo-out';
fs.mkdirSync(out, { recursive: true });
const results = [];
const check = (name, ok, extra = '') => { results.push({ name, ok: !!ok, extra }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${extra}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function createRoom() {
  const r = await fetch(`${base}/api/rooms`, { method: 'POST' });
  return (await r.json()).code;
}
function client(code, name, token) {
  const ws = new WebSocket(`${base.replace('http', 'ws')}/api/rooms/${code}/ws`);
  const c = { ws, msgs: [], room: null, you: null, token: null, errors: [], events: [], closed: null };
  ws.onmessage = e => {
    const m = JSON.parse(e.data); c.msgs.push(m);
    if (m.t === 'welcome') { c.you = m.you; c.token = m.token; c.room = m.room; }
    if (m.t === 'room') c.room = m.room;
    if (m.t === 'error') c.errors.push(m);
    if (m.t === 'event') c.events.push(m.text);
  };
  ws.onclose = e => { c.closed = e.code; };
  c.ready = new Promise(res => { ws.onopen = () => { ws.send(JSON.stringify({ t: 'hello', name, token })); res(); }; });
  c.send = m => ws.send(JSON.stringify(m));
  c.until = async (fn, ms = 4000) => { const t = Date.now(); while (Date.now() - t < ms) { if (fn(c)) return true; await sleep(30); } return false; };
  return c;
}
async function walk(c, from, to) {
  const d = Math.hypot(to.x - from.x, to.z - from.z), steps = Math.max(1, Math.ceil(d / 0.45));
  for (let i = 1; i <= steps; i++) {
    c.send({ t: 'pos', x: from.x + (to.x - from.x) * i / steps, z: from.z + (to.z - from.z) * i / steps, yaw: 0, moving: i < steps });
    await sleep(110);
  }
}

async function protocol() {
  const code = await createRoom();
  check('room code is 6 safe characters', /^[A-HJ-NP-Z2-9]{6}$/.test(code), code);
  const a = client(code, 'أ');
  await a.ready; await a.until(x => x.you);
  const b = client(code, 'ب');
  await b.ready; await b.until(x => x.you);
  check('players get seats p1 and p2', a.you === 'p1' && b.you === 'p2', `${a.you} ${b.you}`);
  const c3 = client(code, 'ثالث'); await c3.ready;
  await c3.until(x => x.closed !== null || x.errors.length);
  check('a third player cannot enter a full room', c3.errors.some(e => e.code === 'full'));
  b.send({ t: 'start' }); await sleep(200);
  check('cannot start before both are ready', a.room.phase === 'lobby');
  a.send({ t: 'ready', ready: true }); b.send({ t: 'ready', ready: true });
  await a.until(x => x.room.players.every(p => p.ready));
  a.send({ t: 'start' });
  check('stage starts when both are ready', await a.until(x => x.room.phase === 'play') && await b.until(x => x.room.phase === 'play'));
  // garbage is rejected
  a.ws.send('{"t":"act","a":{"kind":"pick","bunch":123}}');
  check('malformed messages are rejected', await a.until(x => x.errors.some(e => e.code === 'bad')));
  // teleport is clamped
  a.send({ t: 'pos', x: -10.2, z: -20.4, yaw: 0, moving: false });
  await sleep(150);
  const seen = b.msgs.filter(m => m.t === 'pos' && m.slot === 'p1').at(-1);
  check('server refuses teleporting (speed clamp)', seen && Math.hypot(seen.x - -10.2, seen.z - -20.4) > 5, seen ? `${seen.x.toFixed(1)},${seen.z.toFixed(1)}` : 'no pos');
  const posA = () => { const m = a.msgs.filter(m => m.t === 'pos' && m.slot === 'p1').at(-1); return m ? { x: m.x, z: m.z } : a.room.players.find(p => p.slot === 'p1'); };
  let here = seen ? { x: seen.x, z: seen.z } : { x: -1.4, z: 6.2 };
  // roles
  b.send({ t: 'act', a: { kind: 'pick', bunch: 'b1' } }); await sleep(150);
  check('only the harvester can pick', b.errors.some(e => /الحاصد/.test(e.text)));
  a.send({ t: 'act', a: { kind: 'pick', bunch: 'b13' } }); await sleep(150);
  check('must stand by the palm to pick', a.errors.some(e => /اقترب/.test(e.text)));
  // harvest: tamr bunches by palm order, sorter sorts at the table
  const TAMR = [['b1', { x: -3.0, z: 3.4 }], ['b3', { x: -6.6, z: 1.6 }], ['b5', { x: -4.0, z: -2.6 }], ['b6', { x: -8.0, z: -5.0 }], ['b8', { x: -4.4, z: -9.2 }], ['b10', { x: -8.6, z: -12.0 }]];
  await walk(b, { x: 0.2, z: 6.2 }, { x: 1.2, z: 5.0 });
  // one deliberate wrong pick (khalal) to test waste + sorting into reject
  await walk(a, here, TAMR[0][1]); here = TAMR[0][1];
  a.send({ t: 'act', a: { kind: 'pick', bunch: 'b2' } });
  await a.until(x => x.room.oasis.crate.includes('b2'));
  check('an unripe pick is wasted (mistake counted)', a.room.oasis.mistakes === 1);
  b.send({ t: 'act', a: { kind: 'sort', bunch: 'b2', bin: 'tamr' } }); await sleep(150);
  check('wrong bin is a mistake and the bunch stays', b.room.oasis.mistakes === 2 && b.room.oasis.crate.includes('b2'));
  b.send({ t: 'act', a: { kind: 'sort', bunch: 'b2', bin: 'reject' } });
  await b.until(x => x.room.oasis.bins.reject.includes('b2'));
  for (const [id, spot] of TAMR) {
    await walk(a, here, spot); here = spot;
    a.send({ t: 'act', a: { kind: 'pick', bunch: id } });
    await b.until(x => x.room.oasis.crate.includes(id));
    b.send({ t: 'act', a: { kind: 'sort', bunch: id, bin: 'tamr' } });
    await b.until(x => x.room.oasis.bins.tamr.includes(id));
  }
  check('six tamr bunches sorted', b.room.oasis.bins.tamr.length === 6, String(b.room.oasis.bins.tamr.length));
  // reconnection: drop the sorter and come back with the token
  const tok = b.token; b.ws.close(); await sleep(300);
  check('partner sees the disconnect', a.room.players.find(p => p.slot === 'p2')?.connected === false);
  const b2 = client(code, 'ب', tok); await b2.ready; await b2.until(x => x.you);
  check('reconnect keeps the same seat and progress', b2.you === 'p2' && b2.room.oasis.bins.tamr.length === 6 && b2.room.phase === 'play');
  // lift together
  await walk(a, here, { x: -2.3, z: 7.6 });
  await walk(b2, { x: 1.2, z: 5.0 }, { x: -0.5, z: 7.6 });
  a.send({ t: 'act', a: { kind: 'lift' } }); await sleep(2000);
  b2.send({ t: 'act', a: { kind: 'lift' } }); await sleep(200);
  check('lifting 2 s apart does not count', !b2.room.oasis.done);
  a.send({ t: 'act', a: { kind: 'lift' } }); await sleep(200); b2.send({ t: 'act', a: { kind: 'lift' } });
  check('lifting together completes the stage', await a.until(x => x.room.oasis.done));
  a.send({ t: 'lobby' });
  check('back to the lobby resets the stage for a replay', await a.until(x => x.room.phase === 'lobby' && !x.room.oasis.done));
  a.ws.close(); b2.ws.close();
}

async function qarah() {
  const code = await createRoom();
  const a = client(code, 'أ'); await a.ready; await a.until(x => x.you);
  const b = client(code, 'ب'); await b.ready; await b.until(x => x.you);
  a.send({ t: 'stage', stage: 'qarah' });
  check('qarah: stage can be chosen in the lobby', await b.until(x => x.room.stage === 'qarah'));
  a.send({ t: 'ready', ready: true }); b.send({ t: 'ready', ready: true });
  await a.until(x => x.room.players.every(p => p.ready)); a.send({ t: 'start' });
  await a.until(x => x.room.phase === 'play'); await b.until(x => x.room.phase === 'play');
  check('qarah: the code is never sent to clients', a.room.qarah.code.length === 0 && b.room.qarah.code.length === 0);
  check('qarah: walls are dark before the levers', a.room.qarahWall === null && b.room.qarahWall === null);
  let pa = { x: -1.0, z: 11 }, pb = { x: 1.0, z: 11 };
  a.send({ t: 'act', a: { kind: 'press' } }); await sleep(150);
  check('qarah: stones locked until both levers', a.errors.some(e => /العتلتين/.test(e.text)));
  await walk(a, pa, { x: -7.4, z: 5.0 }); pa = { x: -7.4, z: 5.0 };
  a.send({ t: 'act', a: { kind: 'lever' } });
  await b.until(x => x.room.qarah.levers.p1);
  check('qarah: p1 lever lights p2 wall only', Array.isArray(b.room.qarahWall) && b.room.qarahWall.length === 2 && a.room.qarahWall === null);
  await walk(b, pb, { x: 6.9, z: -2.0 }); pb = { x: 6.9, z: -2.0 };
  b.send({ t: 'act', a: { kind: 'lever' } });
  await a.until(x => Array.isArray(x.room.qarahWall));
  const wallA = a.room.qarahWall, wallB = b.room.qarahWall;
  check('qarah: each wall shows a different half', wallA.length === 2 && wallB.length === 2 && wallA.join() !== wallB.join());
  await walk(a, pa, { x: -6.3, z: -12.0 }); pa = { x: -6.3, z: -12.0 };
  await walk(b, pb, { x: -3.7, z: -12.0 }); pb = { x: -3.7, z: -12.0 };
  a.send({ t: 'act', a: { kind: 'press' } }); await sleep(150); b.send({ t: 'act', a: { kind: 'press' } });
  check('qarah: pressing the stones together opens the panel', await a.until(x => x.room.qarah.chamber));
  await walk(a, pa, { x: -1.0, z: 7.5 }); await walk(b, pb, { x: 1.0, z: 7.5 });
  // p1 must enter what is on p2's wall (symbols 1-2), and the reverse
  a.send({ t: 'act', a: { kind: 'code', symbols: wallA } }); await sleep(200);
  check('qarah: entering your own wall is wrong (must ask the partner)', a.room.qarah.mistakes === 1 && !a.room.qarah.entered.p1);
  a.send({ t: 'act', a: { kind: 'code', symbols: wallB } }); b.send({ t: 'act', a: { kind: 'code', symbols: wallA } });
  check('qarah: crossed clues complete the stage', await a.until(x => x.room.qarah.done) && a.room.qarah.code.length === 4);
  a.ws.close(); b.ws.close();
}

async function palace() {
  const code = await createRoom();
  const a = client(code, 'أ'); await a.ready; await a.until(x => x.you);
  const b = client(code, 'ب'); await b.ready; await b.until(x => x.you);
  a.send({ t: 'stage', stage: 'palace' }); await b.until(x => x.room.stage === 'palace');
  a.send({ t: 'ready', ready: true }); b.send({ t: 'ready', ready: true });
  await a.until(x => x.room.players.every(p => p.ready)); a.send({ t: 'start' });
  await a.until(x => x.room.phase === 'play'); await b.until(x => x.room.phase === 'play');
  check('palace: route stays on the server', a.room.palace.route.length === 0);
  check('palace: each player hears a different whisper', a.room.palaceClue && b.room.palaceClue && a.room.palaceClue !== b.room.palaceClue);
  const P = { 'الفناء': { x: -5, z: 1 }, 'الرواق': { x: 4, z: -6 }, 'مسجد القبة': { x: 0, z: -14 } };
  const first = Object.keys(P).find(n => a.room.palaceClue.includes(n)), last = Object.keys(P).find(n => b.room.palaceClue.includes(n));
  const middle = Object.keys(P).find(n => n !== first && n !== last);
  const id = { 'الفناء': 'courtyard', 'الرواق': 'corridor', 'مسجد القبة': 'room' };
  let pa = { x: -1, z: 9 }, pb = { x: 1, z: 9 };
  await walk(a, pa, P[first]); pa = P[first];
  a.send({ t: 'act', a: { kind: 'mark', place: id[first] } }); await sleep(150);
  check('palace: a stamp needs both players present', a.errors.some(e => /يدين/.test(e.text)));
  await walk(b, pb, P[first]); pb = P[first];
  a.send({ t: 'act', a: { kind: 'mark', place: id[first] } });
  await a.until(x => x.room.palace.step === 1);
  await walk(a, pa, P[last]); await walk(b, pb, P[last]); pa = pb = P[last];
  a.send({ t: 'act', a: { kind: 'mark', place: id[last] } }); await sleep(200);
  check('palace: the wrong order sends you back to the start', a.room.palace.step === 0 && a.room.palace.mistakes === 1);
  for (const n of [first, middle, last]) { await walk(a, pa, P[n]); await walk(b, pb, P[n]); pa = pb = P[n]; b.send({ t: 'act', a: { kind: 'mark', place: id[n] } }); await sleep(250); }
  check('palace: whispers combined rebuild the route', await a.until(x => x.room.palace.done) && a.room.palace.route.length === 3);
  a.ws.close(); b.ws.close();
}

async function market() {
  const code = await createRoom();
  const a = client(code, 'أ'); await a.ready; await a.until(x => x.you);
  const b = client(code, 'ب'); await b.ready; await b.until(x => x.you);
  a.send({ t: 'stage', stage: 'market' }); await b.until(x => x.room.stage === 'market');
  a.send({ t: 'ready', ready: true }); b.send({ t: 'ready', ready: true });
  await a.until(x => x.room.players.every(p => p.ready)); a.send({ t: 'start' });
  await a.until(x => x.room.phase === 'play'); await b.until(x => x.room.phase === 'play');
  let pa = { x: -2.5, z: 11 }, pb = { x: 0.5, z: 11 };
  const go = async (c, from, to) => { await walk(c, from, to); return to; };
  b.send({ t: 'act', a: { kind: 'buy', item: 'cap', shop: 'dates' } }); await sleep(150);
  check('market: you can only buy from your own shops', b.errors.some(e => /شريكك/.test(e.text)));
  pa = await go(a, pa, { x: -16.95, z: -9.35 });
  a.send({ t: 'act', a: { kind: 'buy', item: 'glass', shop: 'syrup' } });
  await b.until(x => x.room.market.pending);
  a.send({ t: 'act', a: { kind: 'approve' } }); await sleep(150);
  check('market: the big purchase needs the partner, not yourself', a.errors.some(e => /شريكك/.test(e.text)));
  b.send({ t: 'act', a: { kind: 'reject' } }); await a.until(x => !x.room.market.pending);
  pb = await go(b, pb, { x: 20.15, z: -3.35 });
  b.send({ t: 'act', a: { kind: 'buy', item: 'glass', shop: 'packaging' } }); await a.until(x => x.room.market.pending);
  a.send({ t: 'act', a: { kind: 'approve' } });
  check('market: approved bottle bought at the cheaper shop', await a.until(x => x.room.market.bought.glass?.price === 9));
  pa = await go(a, pa, { x: -16.95, z: 1.35 });
  a.send({ t: 'act', a: { kind: 'buy', item: 'cap', shop: 'dates' } }); await a.until(x => x.room.market.bought.cap);
  a.send({ t: 'act', a: { kind: 'buy', item: 'label', shop: 'dates' } }); await sleep(150);
  check('market: budget refuses the expensive label', a.room.market.mistakes === 1 && !a.room.market.bought.label);
  pb = await go(b, pb, { x: 16.95, z: 9.95 });
  b.send({ t: 'act', a: { kind: 'buy', item: 'label', shop: 'paste' } }); await a.until(x => x.room.market.bought.label);
  a.send({ t: 'act', a: { kind: 'motif', motif: 0 } }); b.send({ t: 'act', a: { kind: 'motif', motif: 1 } }); await sleep(200);
  check('market: different label choices do not finish', !a.room.market.done);
  b.send({ t: 'act', a: { kind: 'motif', motif: 0 } });
  check('market: agreed label completes the stage within budget', await a.until(x => x.room.market.done) && a.room.market.spent <= 20, String(a.room.market.spent));
  a.ws.close(); b.ws.close();
}

async function jawatha() {
  const code = await createRoom();
  const a = client(code, 'أ'); await a.ready; await a.until(x => x.you);
  const b = client(code, 'ب'); await b.ready; await b.until(x => x.you);
  a.send({ t: 'stage', stage: 'jawatha' }); await b.until(x => x.room.stage === 'jawatha');
  a.send({ t: 'ready', ready: true }); b.send({ t: 'ready', ready: true });
  await a.until(x => x.room.players.every(p => p.ready)); a.send({ t: 'start' });
  await a.until(x => x.room.phase === 'play'); await b.until(x => x.room.phase === 'play');
  await walk(a, { x: -1, z: 13 }, { x: -0.6, z: 8 }); await walk(b, { x: 1, z: 13 }, { x: 0, z: 8 });
  a.send({ t: 'act', a: { kind: 'place', card: 1, slot: 1 } }); await sleep(150);
  check('jawatha: you can only place your own cards', a.errors.some(e => /شريكك/.test(e.text)));
  a.send({ t: 'act', a: { kind: 'place', card: 0, slot: 1 } }); a.send({ t: 'act', a: { kind: 'place', card: 2, slot: 2 } });
  b.send({ t: 'act', a: { kind: 'place', card: 1, slot: 0 } }); b.send({ t: 'act', a: { kind: 'place', card: 3, slot: 3 } });
  await sleep(400);
  check('jawatha: a wrong order clears with evidence feedback', a.room.jawatha.mistakes === 1 && a.room.jawatha.lastCorrect === 2 && a.room.jawatha.placed.every(v => v === null));
  for (const [c, cl, sl] of [[a, 0, 0], [b, 1, 1], [a, 2, 2], [b, 3, 3]]) { c.send({ t: 'act', a: { kind: 'place', card: cl, slot: sl } }); await sleep(120); }
  check('jawatha: the right order completes the timeline', await a.until(x => x.room.jawatha.timeline));
  a.send({ t: 'act', a: { kind: 'answer', choice: 1 } }); await sleep(150);
  check('jawatha: a wrong answer counts', a.room.jawatha.mistakes === 2);
  a.send({ t: 'act', a: { kind: 'answer', choice: 0 } }); b.send({ t: 'act', a: { kind: 'answer', choice: 1 } });
  check('jawatha: both answers about the partner\'s sign finish the stage', await a.until(x => x.room.jawatha.done));
  a.ws.close(); b.ws.close();
}

async function harah() {
  const code = await createRoom();
  const a = client(code, 'أ'); await a.ready; await a.until(x => x.you);
  const b = client(code, 'ب'); await b.ready; await b.until(x => x.you);
  a.send({ t: 'stage', stage: 'harah' }); await b.until(x => x.room.stage === 'harah');
  a.send({ t: 'ready', ready: true }); b.send({ t: 'ready', ready: true });
  await a.until(x => x.room.players.every(p => p.ready)); a.send({ t: 'start' });
  await a.until(x => x.room.phase === 'play'); await b.until(x => x.room.phase === 'play');
  const V = { 1: { x: -6, z: 3.5 }, 2: { x: -6, z: 5.5 }, 3: { x: -6, z: 7.5 }, 4: { x: 6.4, z: 3.5 }, 5: { x: 6.4, z: 5.5 }, 6: { x: 6.4, z: 7.5 } };
  let pa = { x: -2, z: 12 }, pb = { x: 0.5, z: 12 };
  const tog = async (c, n) => { const from = c === a ? pa : pb; await walk(c, from, V[n]); if (c === a) pa = V[n]; else pb = V[n]; c.send({ t: 'act', a: { kind: 'valve', valve: n } }); await sleep(150); };
  await tog(a, 4); check('harah: partner valves cannot be turned', a.errors.some(e => /شريكك/.test(e.text)));
  check('harah: partner valves are hidden', JSON.stringify(b.room.harah.valves.slice(1, 4)) === '[false,false,false]');
  // stage 1 (orchard + rice) with solution (1,1,0,0,1,1) also valid for stage 2
  await tog(a, 1); await tog(a, 2); await tog(b, 5);
  await walk(a, pa, { x: -2, z: 2.8 }); pa = { x: -2, z: 2.8 }; await walk(b, pb, { x: 2, z: 2.8 }); pb = { x: 2, z: 2.8 };
  a.send({ t: 'act', a: { kind: 'release' } }); await sleep(100); b.send({ t: 'act', a: { kind: 'release' } }); await sleep(250);
  check('harah: a wrong flow is a mistake (flooded/dry)', a.room.harah.mistakes === 1 && a.room.harah.stage === 0);
  await tog(b, 6);
  await walk(b, pb, { x: 2, z: 2.8 }); pb = { x: 2, z: 2.8 };
  a.send({ t: 'act', a: { kind: 'release' } }); await sleep(100); b.send({ t: 'act', a: { kind: 'release' } });
  check('harah: stage one done', await a.until(x => x.room.harah.stage === 1));
  a.send({ t: 'act', a: { kind: 'release' } }); await sleep(100); b.send({ t: 'act', a: { kind: 'release' } });
  check('harah: all four fields watered completes the stage', await a.until(x => x.room.harah.done));
  a.ws.close(); b.ws.close();
}

async function browsers() {
  const puppeteer = (await import('puppeteer')).default;
  const browser = await puppeteer.launch({ args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctxA = await browser.createBrowserContext(), ctxB = await browser.createBrowserContext();
  const A = await ctxA.newPage(), B = await ctxB.newPage();
  A.setDefaultNavigationTimeout(90000); B.setDefaultNavigationTimeout(90000); A.setDefaultTimeout(90000); B.setDefaultTimeout(90000);
  await A.setViewport({ width: 1100, height: 720 });
  // B is a phone: touch, small screen (the Auto quality tier picks what a phone would get)
  await B.emulate({ viewport: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
  const state = p => p.evaluate(() => window.__hajarDuo ?? null);
  const waitFor = async (p, fn, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { const s = await state(p); if (s && fn(s)) return s; await sleep(250); } return null; };
  await A.setViewport({ width: 1366, height: 768 });
  await A.goto(`${base}/`, { waitUntil: 'networkidle0' }); await sleep(1500);
  await A.screenshot({ path: `${out}/home-laptop.png` });
  await A.evaluate(() => window.scrollTo(0, 760)); await sleep(800);
  await A.screenshot({ path: `${out}/home-stages.png` });
  await A.setViewport({ width: 1100, height: 720 });
  // B picks the girl explorer in the green dress before joining
  await B.goto(`${base}/characters`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await sleep(8000);
  await B.click('[data-testid="hero-girl"]'); await sleep(300); await B.click('[data-testid="outfit-abayaGold"]'); await sleep(2500);
  await B.screenshot({ path: `${out}/characters.png` });
  await B.click('[data-testid="hero-save"]'); await sleep(500);
  await A.goto(`${base}/cast`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await sleep(9000);
  await A.screenshot({ path: `${out}/cast.png` });
  const envErrors = []; A.on('pageerror', (e) => envErrors.push(String(e.message || e).slice(0, 300)));
  try {
    await A.goto(`${base}/env-preview`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await sleep(15000);
    await A.screenshot({ path: `${out}/env-spawn.png` });
    check('env-preview loads', !(await A.content()).includes('حدث خطأ غير متوقع'));
    await A.goto(`${base}/env-preview?look=back`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await sleep(15000);
    await A.screenshot({ path: `${out}/env-gate.png` });
    await A.keyboard.down('KeyW'); await sleep(7000); await A.keyboard.up('KeyW'); await sleep(1500);
    await A.screenshot({ path: `${out}/env-inside.png` });
    for (const id of ['qarah', 'qaisariya', 'jawatha', 'ain-alharrah', 'farms', 'asfar', 'factory', 'expo']) {
      for (const [kind, w, h] of [['map', 960, 420], ['card', 800, 1000]]) {
        try { await A.setViewport({ width: w, height: h }); await A.goto(`${base}/env-preview?site=${id}&shot=auto`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await sleep(13000); await A.screenshot({ path: `${out}/${kind}-${id}.png` }); } catch (e) { console.log('pic', id, e.message); }
      }
    }
    try {
      await A.setViewport({ width: 900, height: 1100 }); await A.goto(`${base}/poster-cast`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await sleep(14000);
      await A.evaluate(() => { document.documentElement.style.background = 'transparent'; document.body.style.background = 'transparent'; for (const e of document.querySelectorAll('div')) { const c = getComputedStyle(e).backgroundColor; if (c && c !== 'rgba(0, 0, 0, 0)') e.style.background = 'transparent'; } });
      await A.screenshot({ path: `${out}/poster-cast.png`, omitBackground: true });
    } catch (e) { console.log('poster', e.message); }
    try {
      await A.setViewport({ width: 1366, height: 768 }); await A.goto(`${base}/map`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await sleep(8000);
      await A.screenshot({ path: `${out}/map-laptop.png` });
      await A.setViewport({ width: 390, height: 844 }); await A.goto(`${base}/map`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await sleep(6000);
      await A.screenshot({ path: `${out}/map-phone.png` });
    } catch (e) { console.log('map shot', e.message); }
    for (const site of ['ain-alharrah', 'farms', 'qaisariya']) {
      try {
        await A.setViewport({ width: 1920, height: 1080 }); await A.goto(`${base}/home-art?site=${site}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await sleep(30000);
        await A.screenshot({ path: `${out}/home-art-${site}.png` });
      } catch (e) { console.log('home-art', site, e.message); }
    }
    await A.setViewport({ width: 960, height: 420 });
    await A.goto(`${base}/env-preview?shot=map`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await sleep(16000);
    await A.screenshot({ path: `${out}/shot-map.png` });
    await A.setViewport({ width: 800, height: 1000 });
    await A.goto(`${base}/env-preview?shot=card`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await sleep(16000);
    await A.screenshot({ path: `${out}/shot-card.png` });
    await A.setViewport({ width: 1100, height: 720 });
    await B.goto(`${base}/env-preview`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await sleep(30000);
    await B.screenshot({ path: `${out}/env-phone.png` });
  } catch (e) { console.log('env-preview', e.message); }
  try {
    // a profile that has finished the oasis and Qarah, so the palace is open
    await A.evaluate(() => localStorage.setItem('hajar.progress.v1', JSON.stringify({ started: true, completed: [1, 2], points: 0 })));
    await A.goto(`${base}/stage/palace`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await sleep(12000);
    await A.screenshot({ path: `${out}/palace-stage.png` });
    await A.click('[data-testid="start-stage"]').catch(() => {});
    await sleep(20000);
    await A.screenshot({ path: `${out}/palace-stage-2.png` });
    await A.keyboard.down('KeyW'); await sleep(9000); await A.keyboard.up('KeyW'); await sleep(2000);
    await A.screenshot({ path: `${out}/palace-stage-3.png` });
    check('palace stage loads', !(await A.content()).includes('حدث خطأ غير متوقع'));
    for (const [st, id] of [['oasis', 1], ['factory', 5], ['exhibition', 6], ['qarah', 2], ['market', 4], ['jawatha', 8], ['harah', 9], ['farms', 10], ['asfar', 11]]) {
      try {
        await A.evaluate((done) => localStorage.setItem('hajar.progress.v1', JSON.stringify({ started: true, completed: done, points: 0 })), [1, 2, 3, 4, 8, 9, 10, 11, 5, 7, 6].slice(0, [1, 2, 3, 4, 8, 9, 10, 11, 5, 7, 6].indexOf(id)));
        await A.goto(st === 'exhibition' ? `${base}/festival` : `${base}/stage/${st}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await sleep(10000);
        await A.click('[data-testid="start-stage"]').catch(() => {}); await sleep(16000);
        await A.screenshot({ path: `${out}/stage-${st}.png` });
        check(`${st} stage loads`, !(await A.content()).includes('حدث خطأ غير متوقع'));
      } catch (e) { console.log('stage', st, e.message); }
    }
    await A.evaluate(() => localStorage.removeItem('hajar.progress.v1'));
    await A.goto('about:blank'); await sleep(1500);
  } catch (e) { console.log('palace-stage', e.message); }
  check('env-preview no page errors', envErrors.length === 0, envErrors.slice(0, 3).join(' | '));
  await A.goto(`${base}/duo`, { waitUntil: 'networkidle0', timeout: 90000 });
  await A.type('[data-testid="duo-name"]', 'ياسمين');
  await A.click('[data-testid="duo-create"]');
  const sa = await waitFor(A, s => s.room && s.you);
  check('browser A created a room', !!sa, sa?.room?.code);
  await A.screenshot({ path: `${out}/lobby-a.png` });
  await B.goto(`${base}/duo?room=${sa.room.code}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  const sb = await waitFor(B, s => s.you === 'p2');
  check('browser B joined from the invite link', !!sb);
  await waitFor(A, s => s.room.players.length === 2);
  for (const p of [A, B]) await p.click('[data-testid="duo-ready"]');
  await waitFor(A, s => s.room.players.every(x => x.ready));
  await A.screenshot({ path: `${out}/lobby-ready.png` });
  await A.click('[data-testid="duo-start"]');
  const pa = await waitFor(A, s => s.room.phase === 'play'), pb = await waitFor(B, s => s.room.phase === 'play');
  check('both browsers entered the stage', !!pa && !!pb);
  check('A sees B as the girl explorer', pa?.room?.players.find(x => x.slot === 'p2')?.hero === 'girl', pa?.room?.players.find(x => x.slot === 'p2')?.hero);
  // walk B forward with the keyboard so A sees the partner move
  await sleep(6000);
  await B.bringToFront(); await B.mouse.click(200, 400); await sleep(300);
  await B.keyboard.down('ArrowUp'); await sleep(3000); await B.keyboard.up('ArrowUp'); await sleep(500);
  // headless software rendering runs at a few frames a second, so also step B's character directly (the network path is the same)
  for (let i = 0; i < 6; i++) { await B.evaluate(() => { window.__hajarDuoPlay.engine.z -= 0.4; }); await sleep(200); }
  await sleep(800);
  const bSelf = await B.evaluate(() => ({ s: window.__hajarDuo.status, play: window.__hajarDuoPlay }));
  console.log('B state', JSON.stringify(bSelf));
  const seen = await A.evaluate(() => window.__hajarDuo.poses.p2);
  check('A sees B move in real time', seen && Math.hypot(seen.x - 0.2, seen.z - 6.2) > 0.5, seen ? `${seen.x.toFixed(2)},${seen.z.toFixed(2)}` : 'none');
  await A.screenshot({ path: `${out}/play-a.png` });
  await B.screenshot({ path: `${out}/play-b.png` });
  // reload B: same seat, back in the stage
  await B.reload({ waitUntil: 'networkidle0' });
  const rb = await waitFor(B, s => s.you === 'p2' && s.room?.phase === 'play');
  check('reloading keeps the seat (reconnect)', !!rb);
  await browser.close();
}

/** Colour check: the oasis on a phone and on a laptop at each graphics tier. */
async function tiers() {
  const puppeteer = (await import('puppeteer')).default;
  const browser = await puppeteer.launch({ args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const url = `${base}/art-review?stage=oasis&look=proposed&view=start&capture=1`;
  for (const [name, phone, tier] of [['tier-phone-auto', true, 'auto'], ['tier-phone-high', true, 'high'], ['tier-laptop-medium', false, 'medium'], ['tier-laptop-low', false, 'low']]) {
    const ctx = await browser.createBrowserContext(); const pg = await ctx.newPage();
    if (phone) await pg.emulate({ viewport: { width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
    else await pg.setViewport({ width: 900, height: 600 });
    await pg.evaluateOnNewDocument(t => { localStorage.setItem('hajar.prefs.v1', JSON.stringify({ graphics: t })); }, tier);
    await pg.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }); await sleep(14000);
    await pg.screenshot({ path: `${out}/${name}.png` }); await ctx.close();
  }
  await browser.close();
}

try { await tiers(); } catch (e) { check('tier shots crashed', false, String(e)); }
try { await protocol(); } catch (e) { check('protocol test crashed', false, String(e)); }
try { await qarah(); } catch (e) { check('qarah test crashed', false, String(e)); }
try { await palace(); } catch (e) { check('palace test crashed', false, String(e)); }
try { await market(); } catch (e) { check('market test crashed', false, String(e)); }
try { await jawatha(); } catch (e) { check('jawatha test crashed', false, String(e)); }
try { await harah(); } catch (e) { check('harah test crashed', false, String(e)); }
try { await browsers(); } catch (e) { check('browser test crashed', false, String(e)); }
fs.writeFileSync(`${out}/results.json`, JSON.stringify(results, null, 2));
const failed = results.filter(r => !r.ok).length;
console.log(`${results.length - failed}/${results.length} passed`);
process.exit(0);
