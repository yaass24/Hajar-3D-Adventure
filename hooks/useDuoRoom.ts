import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { ClientMsg, RoomView, ServerMsg, Slot } from '@/shared/duo';
import { heroReady } from '@/constants/heroChoice';

export type DuoStatus = 'idle' | 'connecting' | 'online' | 'reconnecting' | 'full' | 'missing' | 'unsupported';
export interface RemotePose { x: number; z: number; yaw: number; moving: boolean }

const tokenKey = (code: string) => `hajar-duo-token-${code}`;
const session = () => (Platform.OS === 'web' && typeof window !== 'undefined' ? window.sessionStorage : null);

/** Create a private room on the server; returns its code. */
export async function createDuoRoom(): Promise<string> {
  const r = await fetch('/api/rooms', { method: 'POST' });
  const body = await r.json() as { code?: string; error?: string };
  if (!r.ok || !body.code) throw new Error(body.error ?? 'تعذر إنشاء الغرفة');
  return body.code;
}

/**
 * One live connection to a duo room. The server is the authority: this hook only sends intentions
 * (ready, move, act) and renders whatever room state the server broadcasts. Reconnects with backoff;
 * the seat token kept for this browser tab lets a dropped player take back the same seat.
 */
export function useDuoRoom(code: string | null, name: string) {
  const [room, setRoom] = useState<RoomView | null>(null);
  const [you, setYou] = useState<Slot | null>(null);
  const [status, setStatus] = useState<DuoStatus>('idle');
  const [event, setEvent] = useState<{ text: string; at: number; error?: boolean } | null>(null);
  const poses = useRef<Partial<Record<Slot, RemotePose>>>({});
  const ws = useRef<WebSocket | null>(null);
  const alive = useRef(true);
  const retry = useRef(0);
  const nameRef = useRef(name); nameRef.current = name;

  const connect = useCallback(() => {
    if (!code || Platform.OS !== 'web' || typeof window === 'undefined') { setStatus(code ? 'unsupported' : 'idle'); return; }
    setStatus(s => (s === 'online' || s === 'reconnecting' ? 'reconnecting' : 'connecting'));
    const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const sock = new WebSocket(`${proto}://${window.location.host}/api/rooms/${code}/ws`);
    ws.current = sock;
    let terminal = false;
    sock.onopen = () => {
      retry.current = 0;
      heroReady().then(h => { if (sock.readyState === 1) sock.send(JSON.stringify({ t: 'hello', name: nameRef.current, hero: h.hero, outfit: h.outfit, token: session()?.getItem(tokenKey(code)) ?? undefined } satisfies ClientMsg)); });
    };
    sock.onmessage = e => {
      let m: ServerMsg;
      try { m = JSON.parse(String(e.data)); } catch { return; }
      if (m.t === 'welcome') {
        session()?.setItem(tokenKey(code), m.token);
        setYou(m.you); setRoom(m.room); setStatus('online');
        for (const p of m.room.players) poses.current[p.slot] = { x: p.x, z: p.z, yaw: p.yaw, moving: p.moving };
      } else if (m.t === 'room') {
        setRoom(m.room);
        for (const p of m.room.players) if (!poses.current[p.slot]) poses.current[p.slot] = { x: p.x, z: p.z, yaw: p.yaw, moving: p.moving };
      } else if (m.t === 'pos') poses.current[m.slot] = { x: m.x, z: m.z, yaw: m.yaw, moving: m.moving };
      else if (m.t === 'event') setEvent({ text: m.text, at: Date.now() });
      else if (m.t === 'error') {
        if (m.code === 'full') { terminal = true; setStatus('full'); }
        else setEvent({ text: m.text, at: Date.now(), error: true });
      }
    };
    sock.onclose = ev => {
      if (ws.current === sock) ws.current = null;
      if (!alive.current || terminal || ev.code === 4002) return;
      if (ev.code === 1006 && retry.current === 0) { /* first drop: try at once */ }
      fetch(`/api/rooms/${code}`).then(r => {
        if (r.status === 404) { setStatus('missing'); return; }
        setStatus('reconnecting');
        const wait = Math.min(8000, 500 * 2 ** retry.current++);
        setTimeout(() => { if (alive.current) connect(); }, wait);
      }).catch(() => { setStatus('reconnecting'); setTimeout(() => { if (alive.current) connect(); }, 3000); });
    };
  }, [code]);

  useEffect(() => {
    alive.current = true;
    connect();
    return () => { alive.current = false; ws.current?.close(1000); ws.current = null; };
  }, [connect]);

  const send = useCallback((m: ClientMsg) => {
    const s = ws.current;
    if (s && s.readyState === 1) s.send(JSON.stringify(m));
  }, []);

  // test hook: lets the CI two-browser test read the live state
  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') (window as unknown as { __hajarDuo: unknown }).__hajarDuo = { room, you, status, poses: poses.current };
  }, [room, you, status]);

  return { room, you, status, event, poses, send };
}
