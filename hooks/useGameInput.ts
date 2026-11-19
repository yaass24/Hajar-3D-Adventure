import { PAD } from '@/constants/gamepadUI';
import { readPad } from '@/constants/gamepadMap';
import { LOOK_STICK_PITCH, LOOK_STICK_YAW, nudgeLook } from '@/constants/look';
import { RefObject, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { MoveInput } from '@/constants/input';

type Direction = 'up' | 'down' | 'left' | 'right';

// Physical key positions (KeyboardEvent.code), so WASD keeps working on an Arabic layout or with Caps Lock on.
const MOVE_KEYS: Record<string, Direction> = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
};
const ACTION_KEYS = ['KeyE', 'Enter', 'NumpadEnter', 'Space'];

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  return !!el && typeof el.tagName === 'string' && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
}
/** A focused button or link handles Enter and Space itself. */
function isControl(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  if (!el || typeof el.tagName !== 'string') return false;
  const role = el.getAttribute?.('role');
  return /^(BUTTON|A|SUMMARY)$/.test(el.tagName) || role === 'button' || role === 'link' || role === 'switch' || role === 'checkbox';
}

/**
 * Keyboard movement for web: arrows or WASD drive the character (up/down walk, left/right turn),
 * and E, Enter or Space trigger the nearby interaction.
 *
 * Listens only while `active`, so keys do nothing behind a dialog, the pause menu or a loading scene,
 * and never while the player is typing in a field. Returns `keyboard: true` once movement keys are in use,
 * and back to false when the screen is touched, so a hybrid device can swap between keys and the joystick.
 */
export function useKeyboardMovement(input: RefObject<MoveInput>, active: boolean, onAction?: () => void) {
  const [keyboard, setKeyboard] = useState(false);
  const action = useRef(onAction);
  action.current = onAction;

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const touch = (e: PointerEvent) => { if (e.pointerType === 'touch') setKeyboard(false); };
    window.addEventListener('pointerdown', touch, { passive: true });
    return () => window.removeEventListener('pointerdown', touch);
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !active) return;
    const held = new Set<Direction>();
    const apply = () => {
      const x = Number(held.has('right')) - Number(held.has('left'));
      const y = Number(held.has('down')) - Number(held.has('up'));
      if (held.size) input.current = { x, y, tank: true };
      else if (input.current?.tank) input.current = { x: 0, y: 0 };
    };
    const release = () => { held.clear(); apply(); };
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
      const direction = MOVE_KEYS[e.code];
      if (direction) {
        // Also stops the arrow keys from scrolling the page.
        e.preventDefault();
        held.add(direction);
        apply();
        setKeyboard(true);
        return;
      }
      if (ACTION_KEYS.includes(e.code) && !isControl(e.target)) {
        e.preventDefault();
        if (!e.repeat) action.current?.();
      }
    };
    const up = (e: KeyboardEvent) => {
      const direction = MOVE_KEYS[e.code];
      if (direction) { held.delete(direction); apply(); }
    };
    const hidden = () => { if (document.hidden) release(); };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', release);
    document.addEventListener('visibilitychange', hidden);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', release);
      document.removeEventListener('visibilitychange', hidden);
      release();
    };
  }, [active, input]);

  return { keyboard };
}

// Keep the page itself still while a stage is played: no pull-to-refresh, rubber-band scroll,
// double-tap zoom or text selection when a thumb drags across the screen.
const PAGE_STYLE = 'html,body{overscroll-behavior:none}body{touch-action:manipulation;-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none}canvas{touch-action:none;outline:none}';
function lockPageGestures() {
  if (typeof document === 'undefined' || document.getElementById('hajar-touch-style')) return;
  const style = document.createElement('style');
  style.id = 'hajar-touch-style';
  style.textContent = PAGE_STYLE;
  document.head.appendChild(style);
  // viewport-fit=cover lets the layout read the notch and home-indicator insets on phones.
  const viewport = document.querySelector('meta[name="viewport"]');
  const content = viewport?.getAttribute('content') ?? '';
  if (viewport && !content.includes('viewport-fit')) viewport.setAttribute('content', `${content}, viewport-fit=cover`);
}

function query(media: string) {
  return Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(media).matches;
}

/**
 * What the device offers, from its capabilities rather than its user agent:
 * `finePointer` is a mouse or trackpad, `touch` is a touchscreen (a hybrid laptop reports both).
 */
export function useInputProfile() {
  const read = () => ({
    finePointer: query('(any-hover: hover) and (any-pointer: fine)'),
    touch: Platform.OS !== 'web' || query('(any-pointer: coarse)') || (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0),
  });
  const [profile, setProfile] = useState(() => (Platform.OS === 'web' ? { finePointer: false, touch: true } : read()));
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    lockPageGestures();
    if (typeof window.matchMedia !== 'function') return;
    const lists = ['(any-hover: hover) and (any-pointer: fine)', '(any-pointer: coarse)'].map(m => window.matchMedia(m));
    const update = () => setProfile(read());
    update();
    lists.forEach(l => l.addEventListener?.('change', update));
    return () => lists.forEach(l => l.removeEventListener?.('change', update));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return profile;
}

/**
 * Canvas pixel ratio range. Phones have dense screens and weaker GPUs, so they render at up to 1.5x;
 * desktops keep the sharper 1.75x.
 */
export function renderPixelRatio(): [number, number] {
  return query('(pointer: coarse)') || Platform.OS !== 'web' ? [1, 1.5] : [1, 1.75];
}

/**
 * Game controller (PlayStation, Xbox or any standard-mapped pad) through the browser Gamepad API.
 * Left stick walks like the on-screen joystick, the D-pad drives like the arrow keys,
 * Cross / A interacts and Options / Start pauses. Polls only while `active` (pause still works).
 * Returns `gamepad: true` once a pad has been used, so the touch joystick can step aside.
 */
export function useGamepadMovement(input: RefObject<MoveInput>, active: boolean, onAction?: () => void, onPause?: () => void, onFinish?: () => void) {
  const [gamepad, setGamepad] = useState(false);
  const handlers = useRef({ onAction, onPause, onFinish });
  const buttonHistory = useRef<Record<number, boolean>>({});
  handlers.current = { onAction, onPause, onFinish };
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof navigator === 'undefined' || !navigator.getGamepads) return;
    let frame = 0, steering = false, last = 0;
    // Button history outlives re-runs (pausing flips `active`), so a held button never fires twice.
    const prev = buttonHistory.current;
    const tick = () => {
      frame = requestAnimationFrame(tick);
      const pad = readPad();
      PAD.playing = active;
      if (!pad) { if (steering) { input.current = { x: 0, y: 0 }; steering = false; } return; }
      const dead = (v: number) => (Math.abs(v) < 0.18 ? 0 : (v - Math.sign(v) * 0.18) / 0.82);
      const pressed = (i: number) => !!pad.buttons[i];
      const edge = (i: number) => { const now = pressed(i); const was = prev[i]; prev[i] = now; return now && !was; };
      if (edge(9)) { setGamepad(true); handlers.current.onPause?.(); }
      if (!active) { edge(0); edge(3); if (steering) { input.current = { x: 0, y: 0 }; steering = false; } return; }
      if (edge(0)) { setGamepad(true); handlers.current.onAction?.(); }
      // △ saves the stage as soon as its tasks are done.
      if (edge(3)) { setGamepad(true); handlers.current.onFinish?.(); }
      const now = performance.now(), dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      const lx = dead(pad.axes[2]), ly = dead(pad.axes[3]);
      if (lx || ly) { nudgeLook(-lx * LOOK_STICK_YAW * dt, -ly * LOOK_STICK_PITCH * dt); setGamepad(true); }
      const sx = dead(pad.axes[0]), sy = dead(pad.axes[1]);
      const dx = (pressed(15) ? 1 : 0) - (pressed(14) ? 1 : 0), dy = (pressed(13) ? 1 : 0) - (pressed(12) ? 1 : 0);
      if (dx || dy) { input.current = { x: dx, y: dy, tank: true }; steering = true; setGamepad(true); }
      else if (sx || sy) { input.current = { x: Math.max(-1, Math.min(1, sx)), y: Math.max(-1, Math.min(1, sy)) }; steering = true; setGamepad(true); }
      else if (steering) { input.current = { x: 0, y: 0 }; steering = false; }
    };
    frame = requestAnimationFrame(tick);
    const touch = (e: PointerEvent) => { if (e.pointerType === 'touch') setGamepad(false); };
    window.addEventListener('pointerdown', touch);
    return () => { PAD.playing = false; cancelAnimationFrame(frame); window.removeEventListener('pointerdown', touch); if (steering) input.current = { x: 0, y: 0 }; };
  }, [active, input]);
  return { gamepad };
}

/** Esc (or P) toggles pause on a keyboard, like Options on a controller. */
export function usePauseKey(onPause: () => void) {
  const handler = useRef(onPause);
  handler.current = onPause;
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const down = (e: KeyboardEvent) => {
      if (e.repeat || (e.code !== 'Escape' && e.code !== 'KeyP')) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      e.preventDefault(); handler.current();
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, []);
}
