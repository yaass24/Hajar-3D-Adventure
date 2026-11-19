/**
 * Reads a controller into the standard layout, whatever the browser reports.
 * Chrome, Edge and Safari usually give PlayStation pads the "standard" mapping; Firefox (and some
 * Bluetooth setups) give a DualSense / DualShock 4 its raw layout instead, with the D-pad as a hat axis.
 * Output buttons: 0 ✕, 1 ○, 2 □, 3 △, 4 L1, 5 R1, 6 L2, 7 R2, 8 Create/Share, 9 Options,
 * 10 L3, 11 R3, 12 up, 13 down, 14 left, 15 right, 16 PS, 17 touchpad. Axes: left x/y, right x/y.
 */
export type PadState = { pad: Gamepad; buttons: boolean[]; axes: [number, number, number, number]; sony: boolean };

const SONY = /054c|dualsense|dualshock|wireless controller|playstation/i;

export function readPad(): PadState | null {
  if (typeof navigator === 'undefined' || !navigator.getGamepads) return null;
  const pads = Array.from(navigator.getGamepads() ?? []).filter((p): p is Gamepad => !!p && p.connected);
  // Prefer a PlayStation pad if several devices show up (some laptops expose sensors as gamepads).
  const pad = pads.find(p => SONY.test(p.id)) ?? pads[0];
  if (!pad) return null;
  const sony = SONY.test(pad.id);
  const b = (i: number) => !!pad.buttons[i]?.pressed || (pad.buttons[i]?.value ?? 0) > 0.5;
  const a = (i: number) => pad.axes[i] ?? 0;
  if (pad.mapping === 'standard' || !sony) {
    return { pad, sony, buttons: Array.from({ length: 18 }, (_, i) => b(i)), axes: [a(0), a(1), a(2), a(3)] };
  }
  // Raw PlayStation layout: □ ✕ ○ △ L1 R1 L2 R2 Create Options L3 R3 PS Touchpad; right stick on axes 2/5; hat on axis 9.
  const hat = pad.axes.length > 9 ? a(9) : 2;
  const dir = hat >= -1.05 && hat <= 1.05 ? Math.round((hat + 1) / (2 / 7)) : -1; // 0 up, 1 up-right … 7 up-left
  const up = dir === 0 || dir === 1 || dir === 7, right = dir >= 1 && dir <= 3, down = dir >= 3 && dir <= 5, left = dir >= 5 && dir <= 7;
  const buttons = [b(1), b(2), b(0), b(3), b(4), b(5), b(6), b(7), b(8), b(9), b(10), b(11), up || b(14), down || b(15), left || b(16), right || b(17), b(12), b(13)];
  return { pad, sony, buttons, axes: [a(0), a(1), a(2), pad.axes.length > 5 ? a(5) : a(3)] };
}

/** DualSense / DualShock vibration where the browser supports it (Chrome and Edge do). */
export function rumble(kind: 'tap' | 'success' | 'warn' | 'stamp') {
  const st = readPad();
  const act = (st?.pad as unknown as { vibrationActuator?: { playEffect?: (t: string, o: object) => Promise<unknown> } } | undefined)?.vibrationActuator;
  if (!act?.playEffect) return;
  const fx = { tap: [40, 0.0, 0.35], success: [160, 0.45, 0.7], warn: [220, 0.85, 0.3], stamp: [320, 0.7, 0.9] }[kind];
  act.playEffect('dual-rumble', { startDelay: 0, duration: fx[0], strongMagnitude: fx[1], weakMagnitude: fx[2] }).catch(() => {});
}
