/** Movement input shared by the on-screen joystick and the keyboard. */
export type MoveInput = {
  /** Joystick: right is +1. Keyboard: turn right is +1. */
  x: number;
  /** Joystick: down (towards the camera) is +1. Keyboard: backward is +1. */
  y: number;
  /**
   * Keyboard driving: x turns the character and y walks it forward or backward along the way it faces.
   * Without it the vector is camera-relative, as the joystick reports it.
   */
  tank?: boolean;
};

/** Keyboard turning speed, radians per second. */
export const KEY_TURN_RATE = 2.2;
/** Walking backward with the keyboard is slower than walking forward. */
export const KEY_REVERSE_FACTOR = 0.6;

/** First-person turning with the joystick is slower than with the keys, for a steady view. */
export const STICK_TURN_RATE = 1.3;

/**
 * Driving controls: turn the character and walk along the way it faces. Used for the keyboard, and for
 * the joystick in first-person view, where steering relative to the camera would make the view chase
 * the character's heading and spin. Returns null when the input should steer relative to the camera.
 */
export function driveInput(move: MoveInput, firstPerson: boolean): { turn: number; forward: number } | null {
  if (move.tank) return { turn: move.x * KEY_TURN_RATE, forward: -move.y };
  if (!firstPerson) return null;
  // Dead zones keep a mostly-forward push from turning the view, and a mostly-sideways one from walking;
  // a squared response gives fine control near the centre.
  const shape = (v: number, dead: number) => {
    const a = Math.abs(v);
    if (a < dead) return 0;
    const t = Math.min(1, (a - dead) / (1 - dead));
    return Math.sign(v) * t * t;
  };
  return { turn: shape(move.x, 0.22) * STICK_TURN_RATE, forward: -shape(move.y, 0.15) };
}

/**
 * Steadier third-person steering. The stick direction is read against the camera angle captured when
 * the stick was first pushed, so the camera turning behind the player no longer bends the path into
 * a circle; velocity eases in and out instead of jumping.
 */
export type SteerState = { basis: number | null; vx: number; vz: number };
export const STEER_EASE = 0.12;
export function steerBasis(state: SteerState, stickActive: boolean, cameraAzimuth: number) {
  if (!stickActive) state.basis = null;
  else if (state.basis === null) state.basis = cameraAzimuth;
  return state.basis ?? cameraAzimuth;
}
export function easeVelocity(state: SteerState, vx: number, vz: number, dt: number) {
  const a = 1 - Math.exp(-dt / STEER_EASE);
  state.vx += (vx - state.vx) * a; state.vz += (vz - state.vz) * a;
  if (Math.hypot(state.vx, state.vz) < 0.04 && vx === 0 && vz === 0) { state.vx = 0; state.vz = 0; }
  return state;
}
