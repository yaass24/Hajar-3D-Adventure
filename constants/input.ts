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
