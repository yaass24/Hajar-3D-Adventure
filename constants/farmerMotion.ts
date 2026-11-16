import { dampAngle, FARMER, FARMER_ROUTE, moveWithCollision, Vec2 } from './oasisWorld';
export interface FarmerMotion extends Vec2 {
  yaw: number; index: number; remaining: number;
  action: 'walk' | 'harvest' | 'basket' | 'talk';
}
export function farmerStart(): FarmerMotion {
  return { ...FARMER, index: 0, remaining: FARMER_ROUTE[0].wait, action: 'basket' };
}
/** Deterministic continuous patrol. Never teleports; pauses for the player and during menus. */
export function advanceFarmer(current: FarmerMotion, elapsed: number, player: Vec2, active: boolean): FarmerMotion {
  if (!active) return current;
  const s = { ...current }, dt = Math.max(0, Math.min(0.05, elapsed));
  if (Math.hypot(player.x - s.x, player.z - s.z) < 2.4) {
    s.action = 'talk'; s.yaw = dampAngle(s.yaw, Math.atan2(player.x - s.x, player.z - s.z), dt * 4);
    return s;
  }
  const target = FARMER_ROUTE[s.index];
  if (s.remaining > 0) {
    s.remaining = Math.max(0, s.remaining - dt); s.action = target.action === 'harvest' ? 'harvest' : 'basket';
    s.yaw = dampAngle(s.yaw, target.action === 'harvest' ? Math.PI : 0.25, dt * 4);
    if (!s.remaining) s.index = (s.index + 1) % FARMER_ROUTE.length;
    return s;
  }
  const dx = target.x - s.x, dz = target.z - s.z, d = Math.hypot(dx, dz);
  if (d < 0.09) {
    s.remaining = target.wait; s.action = target.action === 'harvest' ? 'harvest' : 'basket';
    if (!target.wait) s.index = (s.index + 1) % FARMER_ROUTE.length;
    return s;
  }
  const step = Math.min(d, dt * 1.05);
  const p = moveWithCollision(s, dx / d * step, dz / d * step, 0.3);
  s.x = p.x; s.z = p.z; s.yaw = dampAngle(s.yaw, Math.atan2(dx, dz), dt * 6); s.action = 'walk';
  return s;
}
