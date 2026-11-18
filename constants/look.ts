import type { CameraPose, FollowCameraProfile } from './cameraFollow';

/**
 * Free look: the player can turn the view around and tilt it up or down without moving Saud.
 * Driven by dragging on the 3D view (finger or mouse) and by a controller's right stick.
 * yaw is an offset from the follow camera's own angle; pitch > 0 looks up.
 * Shared by the scene, the drag handler and the controller hook (one stage is on screen at a time).
 */
export type LookState = { yaw: number; pitch: number; idle: number };
export const LOOK: LookState = { yaw: 0, pitch: 0, idle: 99 };
export const LOOK_PITCH_MIN = -0.32, LOOK_PITCH_MAX = 0.62;
export const LOOK_DRAG_SPEED = 0.0065, LOOK_STICK_YAW = 2.4, LOOK_STICK_PITCH = 1.5;

export function resetLook() { LOOK.yaw = 0; LOOK.pitch = 0; LOOK.idle = 99; }

/** Turn the view: dYaw > 0 looks left, dPitch > 0 looks up. */
export function nudgeLook(dYaw: number, dPitch: number) {
  LOOK.yaw = Math.atan2(Math.sin(LOOK.yaw + dYaw), Math.cos(LOOK.yaw + dYaw));
  LOOK.pitch = Math.max(LOOK_PITCH_MIN, Math.min(LOOK_PITCH_MAX, LOOK.pitch + dPitch));
  LOOK.idle = 0;
}

/**
 * Called every frame. While Saud walks and the player is not looking around, the view
 * settles back behind him so walking never fights the camera.
 */
export function relaxLook(dt: number, walking: boolean) {
  LOOK.idle += dt;
  if (!walking || LOOK.idle < 0.9) return;
  const a = 1 - Math.exp(-dt / 0.55), b = 1 - Math.exp(-dt / 1.2);
  LOOK.yaw -= LOOK.yaw * a; LOOK.pitch -= LOOK.pitch * b;
  if (Math.abs(LOOK.yaw) < 0.002) LOOK.yaw = 0;
  if (Math.abs(LOOK.pitch) < 0.002) LOOK.pitch = 0;
}

/** Follow camera with the look applied: orbit by yaw, tilt by pitch (camera dips, aim rises). */
export function lookFollowPose(player: { x: number; z: number; yaw: number; y?: number }, azimuth: number, distance: number, profile: FollowCameraProfile): CameraPose {
  const floor = player.y ?? 0, az = azimuth + LOOK.yaw, p = LOOK.pitch;
  const ahead = profile.lookAhead * Math.max(0, 1 - Math.abs(LOOK.yaw) * 1.4);
  const camY = Math.max(floor + 0.45, floor + profile.height - p * distance * 0.55);
  const aimY = floor + profile.targetHeight + (p > 0 ? p * distance * 1.05 : p * distance * 0.55);
  return {
    position: [player.x + Math.sin(az) * distance, camY, player.z + Math.cos(az) * distance],
    target: [player.x + Math.sin(player.yaw) * ahead, aimY, player.z + Math.cos(player.yaw) * ahead],
  };
}

/** First-person aim with the look applied. */
export function lookFirstPersonTarget(eye: [number, number, number], viewYaw: number): [number, number, number] {
  const yaw = viewYaw + LOOK.yaw, reach = 5;
  return [eye[0] + Math.sin(yaw) * reach, eye[1] + Math.tan(LOOK.pitch) * reach, eye[2] + Math.cos(yaw) * reach];
}

/** Drag on the canvas to look around. Taps (under 6px) are left alone. Returns a cleanup. */
export function attachLookDrag(el: HTMLElement): () => void {
  let id: number | null = null, lx = 0, ly = 0, moved = 0;
  const down = (e: PointerEvent) => {
    if (id !== null || (e.pointerType === 'mouse' && e.button !== 0)) return;
    id = e.pointerId; lx = e.clientX; ly = e.clientY; moved = 0;
    try { el.setPointerCapture(e.pointerId); } catch { /* not supported */ }
  };
  const move = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    if (moved < 6) return;
    el.style.cursor = 'grabbing';
    nudgeLook(-dx * LOOK_DRAG_SPEED, -dy * LOOK_DRAG_SPEED * 0.8);
  };
  const up = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    id = null; el.style.cursor = 'grab';
    try { el.releasePointerCapture(e.pointerId); } catch { /* not supported */ }
  };
  el.style.cursor = 'grab'; el.style.touchAction = 'none';
  el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  return () => {
    el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move);
    el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
  };
}

/**
 * Stage intro shot: a wide view from behind Saud and Nakhool, looking past them at the place,
 * swinging slowly from their side round to behind them and easing in.
 */
export function introCameraPose(player: { x: number; z: number; yaw: number; y?: number }, t: number): CameraPose {
  const floor = player.y ?? 0;
  const a = player.yaw + Math.PI + 0.5 * Math.cos(Math.min(t, 14) * 0.22);
  const d = 6.4 - Math.min(1.2, t * 0.09);
  const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw);
  // Aim between the pair (Nakhool walks at Saud's side), a little ahead and low, so they stand mid-screen above the card.
  const cx = player.x + 0.45, cz = player.z + 0.35;
  return {
    position: [cx + Math.sin(a) * d, floor + 2.7, cz + Math.cos(a) * d],
    target: [cx + fx * 1.4, floor + 0.45, cz + fz * 1.4],
  };
}
