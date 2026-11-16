/**
 * Pure, deterministic garment helpers for the player's Hasawi outfit (thobe + bisht).
 * No React / three dependency so it can be unit tested directly.
 */
export type GarmentAction = 'idle' | 'harvest' | 'talk' | 'craft';

export interface PoseInput { t: number; walking: boolean; action: GarmentAction; pick: number }
export interface Pose { leftLeg: number; rightLeg: number; leftArm: number; rightArm: number; body: number }

/** Mirrors the (non-farmer) limb math in Person3D exactly, so the cloth follows the same frame. */
export function personPose({ t, walking, action, pick }: PoseInput): Pose {
  const swing = walking ? Math.sin(t * 9) * 0.55 : 0;
  return {
    leftLeg: swing,
    rightLeg: -swing,
    body: action === 'harvest' ? Math.max(0, Math.sin(t * 2.5)) * 0.08 : Math.sin(t * 1.6) * 0.008,
    leftArm: walking ? -swing * 0.7 : action === 'craft' ? -0.8 : Math.sin(t * 1.6) * 0.025,
    rightArm: action === 'harvest' ? -0.8 - Math.max(0, Math.sin(t * 2.5)) * 1.35 : action === 'craft' ? -0.9 + Math.sin(t * 5) * 0.18
      : action === 'talk' ? -0.4 + Math.sin(t * 2) * 0.12 : walking ? swing * 0.7 - pick : -pick,
  };
}

export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export interface PanelSpec {
  theta0: number;
  theta1: number;
  rTop: number;
  rBot: number;
  yTop: number;
  yBot: number;
  cols: number;
  rows: number;
  folds?: number;
  foldAmplitude?: number;
}
export interface PanelMesh { positions: Float32Array; uvs: Float32Array; indices: number[]; drop: Float32Array }

/** Tapered cylindrical panel. theta measured from +Z (front) toward +X. drop = 0 at top, 1 at hem. */
export function buildPanel(s: PanelSpec): PanelMesh {
  const n = (s.cols + 1) * (s.rows + 1);
  const positions = new Float32Array(n * 3), uvs = new Float32Array(n * 2), drop = new Float32Array(n);
  const indices: number[] = [];
  let k = 0;
  for (let r = 0; r <= s.rows; r++) {
    const v = r / s.rows, y = s.yTop + (s.yBot - s.yTop) * v, rad = s.rTop + (s.rBot - s.rTop) * Math.pow(v, 0.8);
    for (let c = 0; c <= s.cols; c++) {
      const u = c / s.cols, th = s.theta0 + (s.theta1 - s.theta0) * u;
      const fold = (s.foldAmplitude ?? 0) * Math.sin(u * Math.PI * 2 * (s.folds ?? 0)) * v;
      const foldedRadius = rad + fold;
      positions[k * 3] = Math.sin(th) * foldedRadius; positions[k * 3 + 1] = y; positions[k * 3 + 2] = Math.cos(th) * foldedRadius;
      uvs[k * 2] = u * Math.abs(s.theta1 - s.theta0) * rad * 3; uvs[k * 2 + 1] = (1 - v) * (s.yTop - s.yBot) * 3;
      drop[k] = v; k++;
    }
  }
  for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) {
    const a = r * (s.cols + 1) + c, b = a + 1, d = a + s.cols + 1, e = d + 1;
    indices.push(a, d, b, b, d, e);
  }
  return { positions, uvs, indices, drop };
}

/** Maximum hem displacement (m). Keeps deformation bounded so cloth never folds into the body. */
export const HEM_LIMIT = 0.16;

/**
 * Bounded cloth deformation. Each vertex is pushed outward (never inward) and swung along Z
 * following the leg on its side; amplitude grows with drop^2 and is clamped to HEM_LIMIT.
 */
export function deformCloth(base: Float32Array, drop: Float32Array, out: Float32Array, pose: Pose, sway: number, flare = 0) {
  for (let i = 0; i < drop.length; i++) {
    const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2], d = drop[i] * drop[i];
    const side = clamp(x / 0.2, -1, 1);
    const leg = side < 0 ? pose.leftLeg : pose.rightLeg;
    const legW = Math.abs(side);
    const dz = clamp((leg * legW * 0.32 + sway) * d, -HEM_LIMIT, HEM_LIMIT);
    const len = Math.hypot(x, z) || 1;
    const push = clamp((Math.abs(leg) * 0.12 + flare) * d, 0, HEM_LIMIT);
    out[i * 3] = x + (x / len) * push;
    out[i * 3 + 1] = y;
    out[i * 3 + 2] = z + dz + (z / len) * push;
  }
}

/** Radial clearance of a garment ring over a limb at given offset (positive = no intersection). */
export function radialClearance(garmentRadius: number, limbCenterOffset: number, limbRadius: number) {
  return garmentRadius - (limbCenterOffset + limbRadius);
}

/** Worst-case foot position (relative to hip axis) for leg swing: returns horizontal distance from body axis. */
export function footReach(hipX: number, legLen: number, swing: number) {
  return Math.hypot(hipX, Math.sin(Math.abs(swing)) * legLen);
}
