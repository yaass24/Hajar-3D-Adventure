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
export const KEY_TURN_RATE = 2.5;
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
