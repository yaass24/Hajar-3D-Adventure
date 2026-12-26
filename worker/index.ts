/**
 * HAJAR web worker: serves the built game (static assets) and the duo rooms (/api/*).
 * Each private room is one Durable Object — the single authority for that room's players, positions and puzzle state.
 */
import { DurableObject } from 'cloudflare:workers';
import {
  applyHarahAction, applyJawathaAction, newHarahDuo, HarahDuoState, harahFlow, HARAH_VALVES, applyMarketAction, applyOasisAction, newJawathaDuo, JawathaDuoState, applyPalaceAction, newMarketDuo, MarketDuoState, applyQarahAction, newPalaceDuo, PalaceDuoState, palaceClueFor, qarahWallFor, ClientMsg, CODE_ALPHABET, CODE_LENGTH, DUO_START, DuoStage, emptyOasisDuo, isRoomCode, newQarahDuo,
  OasisDuoState, parseClientMsg, PlayerView, QarahDuoState, RoomView, ServerMsg, Slot,
} from '../shared/duo';

interface Env {
  ASSETS: { fetch(req: Request): Promise<Response> };
  ROOMS: DurableObjectNamespaceLike;
}
interface DurableObjectNamespaceLike { idFromName(name: string): unknown; get(id: unknown): { fetch(req: Request): Promise<Response> } }

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

function newCode() {
  const bytes = new Uint8Array(CODE_LENGTH);
  crypto.getRandomValues(bytes);
  return [...bytes].map(b => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('');
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    // POST /api/rooms → a new private room
    if (url.pathname === '/api/rooms' && req.method === 'POST') {
      for (let i = 0; i < 5; i++) {
        const code = newCode();
        const stub = env.ROOMS.get(env.ROOMS.idFromName(code));
        const r = await stub.fetch(new Request(`https://room/init?code=${code}`, { method: 'POST' }));
        if (r.status === 200) return json({ code });
      }
      return json({ error: 'تعذر إنشاء غرفة، حاول مرة ثانية.' }, 503);
    }
    // GET /api/rooms/CODE → does it exist, is there a free seat
    // GET /api/rooms/CODE/ws → join over WebSocket
    const m = url.pathname.match(/^\/api\/rooms\/([A-Z0-9]+)(\/ws)?$/);
    if (m && isRoomCode(m[1])) {
      const stub = env.ROOMS.get(env.ROOMS.idFromName(m[1]));
      if (m[2]) {
        if (req.headers.get('Upgrade') !== 'websocket') return json({ error: 'websocket required' }, 426);
        return stub.fetch(new Request('https://room/ws', req));
      }
      return stub.fetch(new Request('https://room/info'));
    }
    return json({ error: 'not found' }, 404);
  },
};

interface Seat { token: string; name: string; hero?: string; outfit?: string; ready: boolean; x: number; z: number; yaw: number; moving: boolean; lastPos: number }
interface Stored { code: string; created: number; touched: number; phase: 'lobby' | 'play'; stage?: DuoStage; seats: Partial<Record<Slot, Seat>>; oasis: OasisDuoState; qarah?: QarahDuoState; palace?: PalaceDuoState; market?: MarketDuoState; jawatha?: JawathaDuoState; harah?: HarahDuoState }
interface Attachment { slot?: Slot; window: number; count: number }

const MAX_SPEED = 7.5; // m/s, generous for running + latency
const MSG_PER_SEC = 30;
const IDLE_CLEANUP_MS = 2 * 60 * 60 * 1000;

export class HajarRoom extends DurableObject {
  private room: Stored | null = null;

  private async load(): Promise<Stored | null> {
    if (!this.room) this.room = (await this.ctx.storage.get<Stored>('room')) ?? null;
    return this.room;
  }
  private async save() {
    if (!this.room) return;
    this.room.touched = Date.now();
    await this.ctx.storage.put('room', this.room);
    await this.ctx.storage.setAlarm(Date.now() + IDLE_CLEANUP_MS);
  }
  private connected(slot: Slot) {
    return this.ctx.getWebSockets().some(ws => ws.readyState === 1 && (ws.deserializeAttachment() as Attachment | null)?.slot === slot);
  }
  private view(forSlot?: Slot): RoomView {
    const r = this.room!;
    const players: PlayerView[] = (['p1', 'p2'] as Slot[]).flatMap(slot => {
      const s = r.seats[slot];
      return s ? [{ slot, name: s.name, ready: s.ready, connected: this.connected(slot), x: s.x, z: s.z, yaw: s.yaw, moving: s.moving, hero: s.hero ?? 'saud', outfit: s.outfit ?? 'stage' }] : [];
    });
    const q = r.qarah ?? newQarahDuo();
    // distributed information: each player gets only their own wall; the full code stays on the server until the end
    const pal = r.palace ?? newPalaceDuo();
    return { code: r.code, phase: r.phase, stage: r.stage ?? 'oasis', players, oasis: r.oasis, qarah: { ...q, code: q.done ? q.code : [] },
      qarahWall: forSlot ? qarahWallFor(q, forSlot) : null,
      palace: { ...pal, route: pal.done ? pal.route : [] }, market: r.market ?? newMarketDuo(), jawatha: r.jawatha ?? newJawathaDuo(),
      // the partner's valves stay hidden: each player sees only their own, plus how the water flows
      harah: { ...(r.harah ?? newHarahDuo()), valves: (r.harah ?? newHarahDuo()).valves.map((v, i) => (forSlot && HARAH_VALVES[i]?.slot === forSlot ? v : false)) },
      harahFlow: harahFlow((r.harah ?? newHarahDuo()).valves),
      harahMine: forSlot ? Object.entries(HARAH_VALVES).filter(([, v]) => v.slot === forSlot).map(([k]) => Number(k)).filter(k => (r.harah ?? newHarahDuo()).valves[k]) : [], palaceClue: forSlot ? palaceClueFor(pal, forSlot) : undefined };
  }
  private send(ws: WebSocket, msg: ServerMsg) { try { ws.send(JSON.stringify(msg)); } catch { /* socket closing */ } }
  /** Room state is sent per player, because each player sees different clues. */
  private broadcastRoom(except?: WebSocket) {
    for (const ws of this.ctx.getWebSockets()) if (ws !== except) {
      const slot = (ws.deserializeAttachment() as Attachment | null)?.slot;
      try { ws.send(JSON.stringify({ t: 'room', room: this.view(slot) } satisfies ServerMsg)); } catch { /* closing */ }
    }
  }
  private broadcast(msg: ServerMsg, except?: WebSocket) {
    const data = JSON.stringify(msg);
    for (const ws of this.ctx.getWebSockets()) if (ws !== except) { try { ws.send(data); } catch { /* closing */ } }
  }

  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname === '/init') {
      if (await this.load()) return new Response('taken', { status: 409 });
      const code = url.searchParams.get('code') ?? '';
      this.room = { code, created: Date.now(), touched: Date.now(), phase: 'lobby', stage: 'oasis', seats: {}, oasis: emptyOasisDuo(), qarah: newQarahDuo(), palace: newPalaceDuo(), market: newMarketDuo(), jawatha: newJawathaDuo(), harah: newHarahDuo() };
      await this.save();
      return new Response('ok');
    }
    const r = await this.load();
    if (!r) return json({ error: 'الغرفة غير موجودة أو انتهت.' }, 404);
    if (url.pathname === '/info') return json({ code: r.code, players: Object.keys(r.seats).length, phase: r.phase });
    if (url.pathname === '/ws') {
      const pair = new WebSocketPair();
      const [client, server] = [pair[0], pair[1]];
      this.ctx.acceptWebSocket(server);
      server.serializeAttachment({ window: Date.now(), count: 0 } satisfies Attachment);
      return new Response(null, { status: 101, webSocket: client });
    }
    return new Response('not found', { status: 404 });
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    const r = await this.load();
    if (!r || typeof raw !== 'string') { ws.close(1008, 'bad'); return; }
    // rate limit per socket
    const att = (ws.deserializeAttachment() as Attachment) ?? { window: Date.now(), count: 0 };
    const now = Date.now();
    if (now - att.window > 1000) { att.window = now; att.count = 0; }
    att.count++;
    ws.serializeAttachment(att);
    if (att.count > MSG_PER_SEC) { if (att.count === MSG_PER_SEC + 1) this.send(ws, { t: 'error', text: 'رسائل كثيرة.', code: 'rate' }); return; }
    const msg = parseClientMsg(raw);
    if (!msg) { this.send(ws, { t: 'error', text: 'رسالة غير صالحة.', code: 'bad' }); return; }
    if (msg.t === 'hello') { await this.hello(ws, att, msg); return; }
    const slot = att.slot;
    if (!slot || !r.seats[slot]) { this.send(ws, { t: 'error', text: 'انضم للغرفة أولًا.', code: 'bad' }); return; }
    await this.handle(ws, slot, msg, now);
  }

  private async hello(ws: WebSocket, att: Attachment, msg: Extract<ClientMsg, { t: 'hello' }>) {
    const r = this.room!;
    // reconnect: the token proves which seat is yours
    let slot = (['p1', 'p2'] as Slot[]).find(s => msg.token && r.seats[s]?.token === msg.token);
    if (!slot) {
      slot = (['p1', 'p2'] as Slot[]).find(s => !r.seats[s]);
      if (!slot) { this.send(ws, { t: 'error', text: 'الغرفة ممتلئة.', code: 'full' }); ws.close(4001, 'full'); return; }
      const tokenBytes = new Uint8Array(18); crypto.getRandomValues(tokenBytes);
      const token = [...tokenBytes].map(b => b.toString(16).padStart(2, '0')).join('');
      r.seats[slot] = { token, name: msg.name.slice(0, 24), ready: false, ...DUO_START[r.stage ?? 'oasis'][slot], moving: false, lastPos: Date.now() };
    }
    // each player's own explorer and outfit, visible to the partner
    r.seats[slot]!.hero = msg.hero ?? 'saud'; r.seats[slot]!.outfit = msg.outfit;
    // a newer connection for the same seat replaces the older one
    for (const other of this.ctx.getWebSockets()) {
      if (other !== ws && (other.deserializeAttachment() as Attachment | null)?.slot === slot) { try { other.close(4002, 'replaced'); } catch { /* */ } }
    }
    att.slot = slot; ws.serializeAttachment(att);
    await this.save();
    this.send(ws, { t: 'welcome', you: slot, token: r.seats[slot]!.token, room: this.view(slot) });
    this.broadcastRoom(ws);
  }

  private async handle(ws: WebSocket, slot: Slot, msg: ClientMsg, now: number) {
    const r = this.room!, seat = r.seats[slot]!;
    switch (msg.t) {
      case 'ready':
        if (r.phase !== 'lobby') return;
        seat.ready = msg.ready; await this.save(); this.broadcastRoom(); return;
      case 'start':
        if (r.phase !== 'lobby') return;
        if (!r.seats.p1?.ready || !r.seats.p2?.ready) { this.send(ws, { t: 'error', text: 'لازم اللاعبين الاثنين يكونون جاهزين.' }); return; }
        r.phase = 'play';
        for (const s of ['p1', 'p2'] as Slot[]) Object.assign(r.seats[s]!, DUO_START[r.stage ?? 'oasis'][s], { moving: false, lastPos: now });
        await this.save(); this.broadcastRoom(); return;
      case 'lobby':
        r.phase = 'lobby';
        if (r.oasis.done) r.oasis = emptyOasisDuo(); // replay a finished stage
        if (r.qarah?.done) r.qarah = newQarahDuo();
        if (r.palace?.done) r.palace = newPalaceDuo();
        if (r.market?.done) r.market = newMarketDuo();
        if (r.jawatha?.done) r.jawatha = newJawathaDuo();
        if (r.harah?.done) r.harah = newHarahDuo();
        for (const s of ['p1', 'p2'] as Slot[]) if (r.seats[s]) r.seats[s]!.ready = false;
        await this.save(); this.broadcastRoom(); return;
      case 'stage':
        if (r.phase !== 'lobby') return;
        r.stage = msg.stage;
        for (const s of ['p1', 'p2'] as Slot[]) if (r.seats[s]) r.seats[s]!.ready = false;
        await this.save(); this.broadcastRoom(); return;
      case 'pos': {
        if (r.phase !== 'play') return;
        // server-side move validation: no teleporting faster than a run allows
        const dt = Math.min(0.5, Math.max(0.05, (now - seat.lastPos) / 1000));
        const d = Math.hypot(msg.x - seat.x, msg.z - seat.z), maxD = MAX_SPEED * dt + 0.5;
        const k = d > maxD ? maxD / d : 1;
        seat.x += (msg.x - seat.x) * k; seat.z += (msg.z - seat.z) * k; seat.yaw = msg.yaw; seat.moving = msg.moving; seat.lastPos = now;
        if (k < 1) this.send(ws, { t: 'pos', slot, x: seat.x, z: seat.z, yaw: seat.yaw, moving: seat.moving }); // correction
        this.broadcast({ t: 'pos', slot, x: seat.x, z: seat.z, yaw: seat.yaw, moving: seat.moving }, ws);
        // positions are persisted lazily (the checkpoint is the puzzle state)
        return;
      }
      case 'act': {
        if (r.phase !== 'play') return;
        let res: { error?: string; event?: string };
        if (r.stage === 'harah') { const hr = applyHarahAction(r.harah ?? newHarahDuo(), slot, seat, msg.a, now); res = hr; if (!hr.error) r.harah = hr.state; }
        else if (r.stage === 'jawatha') { const jr = applyJawathaAction(r.jawatha ?? newJawathaDuo(), slot, seat, msg.a); res = jr; if (!jr.error) r.jawatha = jr.state; }
        else if (r.stage === 'market') { const mr = applyMarketAction(r.market ?? newMarketDuo(), slot, seat, msg.a); res = mr; if (!mr.error) r.market = mr.state; }
        else if (r.stage === 'palace') { const other = r.seats[slot === 'p1' ? 'p2' : 'p1']; const pr = applyPalaceAction(r.palace ?? newPalaceDuo(), slot, seat, other, msg.a); res = pr; if (!pr.error) r.palace = pr.state; }
        else if ((r.stage ?? 'oasis') === 'qarah') { const q = applyQarahAction(r.qarah ?? newQarahDuo(), slot, seat, msg.a, now); res = q; if (!q.error) r.qarah = q.state; }
        else { const o = applyOasisAction(r.oasis, slot, seat, msg.a, now); res = o; if (!o.error) r.oasis = o.state; }
        if (res.error) { this.send(ws, { t: 'error', text: res.error }); return; }
        await this.save();
        if (res.event) this.broadcast({ t: 'event', text: res.event, by: slot });
        this.broadcastRoom();
        return;
      }
    }
  }

  async webSocketClose(ws: WebSocket) {
    try { ws.close(1000, 'bye'); } catch { /* */ }
    if (await this.load()) this.broadcastRoom(ws);
  }
  async webSocketError(ws: WebSocket) { await this.webSocketClose(ws); }

  /** Abandoned rooms are removed after two idle hours with nobody connected. */
  async alarm() {
    const r = await this.load();
    if (!r) return;
    if (this.ctx.getWebSockets().length > 0 || Date.now() - r.touched < IDLE_CLEANUP_MS) { await this.ctx.storage.setAlarm(Date.now() + IDLE_CLEANUP_MS); return; }
    this.room = null;
    await this.ctx.storage.deleteAll();
  }
}
