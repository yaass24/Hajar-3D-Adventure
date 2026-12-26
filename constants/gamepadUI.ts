import { readPad } from './gamepadMap';
/**
 * PlayStation / standard controller support for every screen outside free walking:
 * menus, the map, stage intros, mission panels, the pause menu and dialogs.
 * D-pad or left stick moves a gold focus ring between buttons, Cross (✕) presses,
 * Circle (○) goes back or closes. While Saud is walking, the stage's own controller hook
 * takes over (PAD.playing) and this stays quiet.
 */
export const PAD = { playing: false, used: false };

const FOCUS_CLASS = 'hajar-pad-focus';
const PREFERRED = ['lesson-next', 'lessons-close', 'pause-resume', 'start-stage', 'complete-continue', 'confirm-yes', 'retry-load', 'home-start', 'home-continue', 'continue-button', 'map-continue'];
type Dir = 'up' | 'down' | 'left' | 'right';

function visible(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.right < 0 || r.top > innerHeight || r.left > innerWidth) return false;
  if (el.closest('[aria-hidden="true"]')) return false;
  if (el.getAttribute('aria-disabled') === 'true') return false;
  const cs = getComputedStyle(el);
  return cs.visibility !== 'hidden' && cs.pointerEvents !== 'none' && cs.opacity !== '0';
}

function scope(): ParentNode {
  const modals = Array.from(document.querySelectorAll<HTMLElement>('[aria-modal="true"]')).filter(visible);
  return modals.at(-1) ?? document;
}

function focusables(): HTMLElement[] {
  const sel = '[role="button"],button,a[href],[role="switch"],[role="link"],[role="checkbox"],[role="tab"],[tabindex="0"]';
  return Array.from(scope().querySelectorAll<HTMLElement>(sel)).filter(el => visible(el) && el.tagName !== 'CANVAS' && el.dataset.testid !== 'joystick');
}

const center = (el: HTMLElement) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };

let current: HTMLElement | null = null;
function mark(el: HTMLElement | null) {
  document.querySelectorAll('.' + FOCUS_CLASS).forEach(e => e.classList.remove(FOCUS_CLASS));
  current = el;
  if (!el) return;
  el.classList.add(FOCUS_CLASS);
  try { el.focus({ preventScroll: true }); } catch { /* ignore */ }
  el.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
}

/** Put the controller focus on one button by its testID (the title screen uses this for L1 / R1 and its first focus). */
export function focusPadOn(testID: string) {
  const el = typeof document === 'undefined' ? null : document.querySelector<HTMLElement>(`[data-testid="${testID}"]`);
  if (el && visible(el)) mark(el);
}
/** True while a dialog is open, so screen shortcuts stay quiet behind it. */
export function padDialogOpen() { return scope() !== document; }

function pickDefault(list: HTMLElement[]) {
  for (const id of PREFERRED) { const el = list.find(e => e.dataset.testid === id); if (el) return el; }
  const mid = { x: innerWidth / 2, y: innerHeight * 0.65 };
  return list.slice().sort((a, b) => { const ca = center(a), cb = center(b); return Math.hypot(ca.x - mid.x, ca.y - mid.y) - Math.hypot(cb.x - mid.x, cb.y - mid.y); })[0] ?? null;
}

function move(dir: Dir) {
  const list = focusables();
  if (!list.length) return;
  if (!current || !list.includes(current)) { mark(pickDefault(list)); return; }
  const from = center(current);
  const v = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
  let best: HTMLElement | null = null, score = Infinity;
  for (const el of list) {
    if (el === current) continue;
    const c = center(el), dx = c.x - from.x, dy = c.y - from.y;
    const along = dx * v[0] + dy * v[1], across = Math.abs(dx * v[1] - dy * v[0]);
    if (along <= 2) continue;
    const s = along + across * 2.2;
    if (s < score) { score = s; best = el; }
  }
  if (best) mark(best);
}

function press(el: HTMLElement) {
  if (el.tagName === 'A' || el.tagName === 'BUTTON') { el.click(); return; }
  // React Native Web presses a Pressable on a pointer down/up pair, the same path a finger or mouse takes.
  const r = el.getBoundingClientRect(), clientX = r.left + r.width / 2, clientY = r.top + r.height / 2;
  const base = { bubbles: true, cancelable: true, composed: true, clientX, clientY, view: window, button: 0 };
  const P = typeof PointerEvent === 'function' ? PointerEvent : MouseEvent;
  el.dispatchEvent(new P('pointerdown', { ...base, buttons: 1, pointerId: 91, pointerType: 'mouse', isPrimary: true } as PointerEventInit));
  el.dispatchEvent(new MouseEvent('mousedown', { ...base, buttons: 1, detail: 1 }));
  el.dispatchEvent(new P('pointerup', { ...base, buttons: 0, pointerId: 91, pointerType: 'mouse', isPrimary: true } as PointerEventInit));
  el.dispatchEvent(new MouseEvent('mouseup', { ...base, buttons: 0, detail: 1 }));
  el.dispatchEvent(new MouseEvent('click', { ...base, buttons: 0, detail: 1 }));
}

function back() {
  const root = scope();
  for (const id of ['inventory-close', 'confirm-no', 'pause-resume', 'settings-close', 'dialogue-close', 'panel-close', 'mission-close', 'oasis-close-panel', 'world-close-task']) {
    const el = root.querySelector<HTMLElement>(`[data-testid="${id}"]`);
    if (el && visible(el)) { press(el); return; }
  }
  const closeBtn = Array.from(root.querySelectorAll<HTMLElement>('[aria-label^="إغلاق"],[aria-label^="رجوع"],[aria-label="close"],[data-testid$="-close"],[data-testid*="close-"]')).find(visible);
  if (closeBtn) { press(closeBtn); return; }
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
}

let installed = false;
export function installGamepadUI() {
  if (installed || typeof window === 'undefined' || typeof navigator === 'undefined' || !navigator.getGamepads) return;
  installed = true;
  const style = document.createElement('style');
  style.textContent = `.${FOCUS_CLASS}{outline:3px solid #F2C230 !important;outline-offset:3px;box-shadow:0 0 0 6px rgba(8,22,14,.8) !important;border-radius:8px}`;
  document.head.appendChild(style);
  const prev: Record<number, boolean> = {};
  let held: Dir | null = null, nextRepeat = 0;
  const clear = (e: Event) => { if (e.isTrusted) mark(null); };
  window.addEventListener('pointerdown', clear, true);
  const tick = (now: number) => {
    requestAnimationFrame(tick);
    const pad = readPad();
    if (!pad) return;
    const pressed = (i: number) => !!pad.buttons[i];
    const edge = (i: number) => { const n = pressed(i), w = prev[i]; prev[i] = n; return n && !w; };
    const cross = edge(0), circle = edge(1);
    edge(9);
    if (PAD.playing) { held = null; if (current) mark(null); return; }
    const ax = pad.axes[0], ay = pad.axes[1];
    const dir: Dir | null = pressed(12) || ay < -0.6 ? 'up' : pressed(13) || ay > 0.6 ? 'down' : pressed(14) || ax < -0.6 ? 'left' : pressed(15) || ax > 0.6 ? 'right' : null;
    if (dir) {
      PAD.used = true;
      if (dir !== held) { held = dir; nextRepeat = now + 380; move(dir); }
      else if (now >= nextRepeat) { nextRepeat = now + 150; move(dir); }
    } else held = null;
    if (cross) {
      PAD.used = true;
      const list = focusables();
      if (!current || !list.includes(current)) { const d = pickDefault(list); if (d) { mark(d); press(d); } }
      else press(current);
    }
    if (circle) { PAD.used = true; back(); }
    if (current && !document.contains(current)) current = null;
  };
  requestAnimationFrame(tick);
}
