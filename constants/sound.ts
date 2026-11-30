import { rumble } from './gamepadMap';
import { Platform } from 'react-native';
import { getPrefs, subscribePrefs } from './prefs';

// Sounds are synthesised with the Web Audio API, so the game ships no audio files.
// Effects: soft taps, a rising chime for success, a low two-tone for mistakes, a stamp thud.
// Music: a quiet loop over a soft drone, in a Hijaz-flavoured scale.

type Ctx = AudioContext;
let ctx: Ctx | null = null;
let master: GainNode | null = null;

function audio(): Ctx | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext
      ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function note(freq: number, start: number, dur: number, vol: number, type: OscillatorType = 'sine', out?: AudioNode) {
  const c = audio(); if (!c || !master) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(vol, start + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g); g.connect(out ?? master);
  o.start(start); o.stop(start + dur + 0.05);
}

export type Sfx = 'light' | 'success' | 'warn' | 'stamp';
export function playSfx(kind: Sfx) {
  rumble(kind === 'light' ? 'tap' : kind);
  if (!getPrefs().sfx) return;
  const c = audio(); if (!c) return;
  const t = c.currentTime + 0.01;
  if (kind === 'light') { note(740, t, 0.09, 0.08, 'triangle'); return; }
  if (kind === 'success') { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => note(f, t + i * 0.09, 0.45, 0.12, 'triangle')); return; }
  if (kind === 'warn') { note(311, t, 0.18, 0.12, 'square'); note(233, t + 0.16, 0.26, 0.1, 'square'); return; }
  // stamp: a low thud and a bright ring
  note(110, t, 0.25, 0.35, 'sine'); note(880, t + 0.05, 0.6, 0.06, 'triangle'); note(1318.5, t + 0.12, 0.7, 0.05, 'triangle');
}

/** Soft footstep while walking (very quiet, alternating pitch; respects the sound-effects setting). */
let stepAlt = false;
export function playStep() {
  if (!getPrefs().sfx) return;
  const c = audio(); if (!c) return;
  stepAlt = !stepAlt;
  note(stepAlt ? 150 : 128, c.currentTime + 0.005, 0.07, 0.028, 'triangle');
}

// --- Music -------------------------------------------------------------------
const SCALE = [293.66, 311.13, 369.99, 392.0, 440.0, 466.16, 523.25, 587.33]; // D Hijaz
let musicTimer: ReturnType<typeof setInterval> | null = null;
let musicBus: GainNode | null = null;
let drone: OscillatorNode[] = [];
let step = 0, pos = 0;

function startMusic() {
  const c = audio(); if (!c || !master || musicTimer) return;
  musicBus = c.createGain(); musicBus.gain.value = 0.0001; musicBus.connect(master);
  musicBus.gain.exponentialRampToValueAtTime(0.5, c.currentTime + 2);
  drone = [146.83, 220].map(f => { const o = c.createOscillator(); const g = c.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.value = 0.03; o.connect(g); g.connect(musicBus!); o.start(); return o; });
  musicTimer = setInterval(() => {
    const cc = audio(); if (!cc || !musicBus) return;
    const t = cc.currentTime + 0.02;
    // A gentle random walk over the scale; every fourth beat rests.
    if (step % 4 !== 3) {
      pos = Math.max(0, Math.min(SCALE.length - 1, pos + [-2, -1, 1, 1, 2][Math.floor(Math.random() * 5)]));
      note(SCALE[pos], t, 0.9, 0.07, 'triangle', musicBus);
      if (step % 8 === 0) note(SCALE[pos] / 2, t, 1.6, 0.05, 'sine', musicBus);
    }
    step++;
  }, 420);
}

function stopMusic() {
  if (musicTimer) clearInterval(musicTimer);
  musicTimer = null;
  const c = ctx;
  if (c && musicBus) { const bus = musicBus; bus.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.6); setTimeout(() => { drone.forEach(o => { try { o.stop(); } catch { /* already stopped */ } }); bus.disconnect(); }, 800); }
  musicBus = null; drone = [];
}

let installed = false;
let silentTag: HTMLAudioElement | null = null;

/** A tiny silent WAV (0.1 s, 8 kHz, 8-bit), looped: playing it puts iOS in "playback" mode,
 * so the game is heard even with the ringer switch on silent. */
function silentWav() {
  const n = 800, b = new Uint8Array(44 + n), v = new DataView(b.buffer);
  const w = (o: number, t: string) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true);
  b.fill(128, 44);
  let bin = ''; b.forEach(x => { bin += String.fromCharCode(x); });
  return 'data:audio/wav;base64,' + btoa(bin);
}

/** iPhone and iPad only start sound inside a full tap: resume the context, play a silent sample, and ask for playback mode. */
function unlockIOSAudio() {
  const c = audio(); if (!c) return;
  try { (navigator as unknown as { audioSession?: { type: string } }).audioSession && ((navigator as unknown as { audioSession: { type: string } }).audioSession.type = 'playback'); } catch { /* older Safari */ }
  try {
    if (!silentTag) { silentTag = new Audio(silentWav()); silentTag.loop = true; silentTag.setAttribute('playsinline', ''); silentTag.volume = 0.01; }
    silentTag.play().catch(() => {});
  } catch { /* no HTML audio */ }
  try { const buf = c.createBuffer(1, 1, 22050), src = c.createBufferSource(); src.buffer = buf; src.connect(c.destination); src.start(0); } catch { /* ignore */ }
  if (c.state !== 'running') c.resume().catch(() => {});
}

/** Starts music after the first tap or key press (browsers block sound before that) and follows the music switch. */
export function installMusic() {
  if (installed || Platform.OS !== 'web' || typeof window === 'undefined') return;
  installed = true;
  let unlocked = false;
  const events = ['touchend', 'click', 'pointerup', 'keydown'] as const;
  const unlock = () => {
    unlockIOSAudio();
    if (!unlocked) { unlocked = true; if (getPrefs().music) startMusic(); }
    // Keep listening until the browser really lets sound play (iOS may refuse the first touch).
    if (ctx?.state === 'running') events.forEach(e => window.removeEventListener(e, unlock, true));
  };
  events.forEach(e => window.addEventListener(e, unlock, true));
  subscribePrefs(p => { if (!unlocked) return; if (p.music) startMusic(); else stopMusic(); });
  const wake = () => { if (ctx && ctx.state !== 'running') { ctx.resume().catch(() => {}); silentTag?.play().catch(() => {}); } };
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) { ctx.suspend().catch(() => {}); silentTag?.pause(); } else wake();
  });
  // iOS can leave the context "interrupted" after a call or Siri; any later tap brings it back.
  window.addEventListener('touchend', wake, true);
}
