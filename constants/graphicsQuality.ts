/**
 * Graphics quality tiers. Players choose Auto / Low / Standard (medium) / High; 'ultra' is internal.
 * Pure data + logic: no React, React Native or three imports, so it can be unit-tested.
 *
 * - The player's choice is stored with the other preferences (constants/prefs.ts).
 * - "Auto" picks a starting tier from what the device reports; it never picks Ultra.
 * - The frame-rate governor may step the tier down at most twice per session, with a
 *   cool-down between steps, and never steps back up on its own (no flickering quality).
 */

export type GraphicsTier = 'low' | 'medium' | 'high' | 'ultra';
export type GraphicsSetting = GraphicsTier | 'auto';

/**
 * Choices shown in Settings: Auto / Low / Standard / High (the brief asks for three levels).
 * 'ultra' stays a valid stored value (older saves keep working) but is no longer offered.
 */
export const GRAPHICS_SETTINGS: readonly GraphicsSetting[] = ['auto', 'low', 'medium', 'high'];
export const GRAPHICS_LABELS: Record<GraphicsSetting, string> = {
  auto: 'تلقائي',
  low: 'منخفض',
  medium: 'قياسي',
  high: 'عالٍ',
  ultra: 'فائق',
};

export interface GraphicsProfile {
  tier: GraphicsTier;
  /** [min, max] device pixel ratio handed to the R3F canvas. */
  dpr: [number, number];
  /** Shadow map resolution of the sun; 0 turns sun shadows off. */
  shadowMapSize: number;
  /** PCF soft filtering (true) or plain PCF (false). */
  softShadows: boolean;
  /** Image-based sky lighting (PMREM environment map). Web only, see SceneRendering. */
  environmentLighting: boolean;
  /** 0..1 share of the optional decorative ground cover (grass tufts, small plants). */
  groundCover: number;
  /** Leaflets per palm frond side: geometry detail of the upgraded palms. */
  frondLeaflets: number;
  /** Fronds per palm crown. */
  frondCount: number;
  /** Wind sway on palm fronds (vertex shader). */
  wind: boolean;
  /** Animated ripples on water surfaces. */
  animateWater: boolean;
  /** MSAA on the canvas. */
  antialias: boolean;
  /** Upper bound for anisotropic texture filtering. */
  anisotropy: number;
  /** Procedural texture size in pixels (power of two). */
  textureSize: number;
}

export const GRAPHICS_PROFILES: Record<GraphicsTier, GraphicsProfile> = {
  low: {
    tier: 'low', dpr: [0.75, 1], shadowMapSize: 512, softShadows: false, environmentLighting: true, // without the sky light the scene washed out pale on phones
    groundCover: 0, frondLeaflets: 7, frondCount: 12, wind: false, animateWater: false,
    antialias: false, anisotropy: 1, textureSize: 128,
  },
  medium: {
    tier: 'medium', dpr: [1, 1.5], shadowMapSize: 1024, softShadows: true, environmentLighting: true,
    groundCover: 0.45, frondLeaflets: 11, frondCount: 16, wind: true, animateWater: true,
    antialias: true, anisotropy: 4, textureSize: 256,
  },
  high: {
    tier: 'high', dpr: [1, 1.75], shadowMapSize: 2048, softShadows: true, environmentLighting: true,
    groundCover: 0.8, frondLeaflets: 15, frondCount: 20, wind: true, animateWater: true,
    antialias: true, anisotropy: 8, textureSize: 512,
  },
  ultra: {
    tier: 'ultra', dpr: [1, 2], shadowMapSize: 2048, softShadows: true, environmentLighting: true,
    groundCover: 1, frondLeaflets: 18, frondCount: 24, wind: true, animateWater: true,
    antialias: true, anisotropy: 16, textureSize: 512,
  },
};

/** Phone screens are small but very dense: at a ratio of 1 the picture is visibly blurred. */
const TOUCH_PROFILES: Record<GraphicsTier, GraphicsProfile> = {
  low: { ...GRAPHICS_PROFILES.low, dpr: [1, 1.5] },
  medium: { ...GRAPHICS_PROFILES.medium, dpr: [1, 2] },
  high: { ...GRAPHICS_PROFILES.high, dpr: [1, 2] },
  ultra: { ...GRAPHICS_PROFILES.ultra, dpr: [1, 2.5] },
};

const ORDER: GraphicsTier[] = ['low', 'medium', 'high', 'ultra'];

export function isGraphicsSetting(value: unknown): value is GraphicsSetting {
  return typeof value === 'string' && (GRAPHICS_SETTINGS as readonly string[]).includes(value);
}

export interface DeviceHints {
  /** Expo native runtime (iOS / Android app) rather than a browser. */
  native: boolean;
  /** Touch is the primary pointer (phones, tablets). */
  coarsePointer: boolean;
  /** navigator.hardwareConcurrency when the browser reports it. */
  cores?: number;
  /** navigator.deviceMemory (GB, Chromium only) when the browser reports it. */
  memoryGB?: number;
}

/** Starting tier for "Auto". Conservative: never Ultra, and Medium at most on touch devices. */
export function autoTier(h: DeviceHints): GraphicsTier {
  if (h.native) return 'medium';
  const lowMemory = h.memoryGB !== undefined && h.memoryGB <= 3;
  const fewCores = h.cores !== undefined && h.cores <= 4;
  // iPhones report few cores and no memory at all, however fast they are. Without a memory figure
  // only a very low core count means a weak phone; the frame-rate governor catches the rest.
  if (h.coarsePointer) {
    const weak = h.memoryGB === undefined ? h.cores !== undefined && h.cores <= 2 : lowMemory || fewCores;
    return weak ? 'low' : 'medium';
  }
  if (lowMemory || fewCores) return 'medium';
  const strong = (h.cores ?? 0) >= 8 && (h.memoryGB === undefined || h.memoryGB >= 8);
  return strong ? 'high' : 'medium';
}

export function stepDown(tier: GraphicsTier, steps = 1): GraphicsTier {
  return ORDER[Math.max(0, ORDER.indexOf(tier) - steps)];
}

/**
 * The profile in effect: the chosen tier (or the Auto pick), minus any governor downgrades.
 * Downgrades only apply in Auto, so a tier the player picked by hand is respected.
 */
export function resolveGraphics(setting: GraphicsSetting, hints: DeviceHints, downgrades = 0): GraphicsProfile {
  const base = setting === 'auto' ? autoTier(hints) : setting;
  const tier = setting === 'auto' ? stepDown(base, downgrades) : base;
  // Still slow on the lowest tier: give up the extra phone sharpness too.
  const exhausted = setting === 'auto' && downgrades > ORDER.indexOf(base);
  return hints.coarsePointer && !exhausted ? TOUCH_PROFILES[tier] : GRAPHICS_PROFILES[tier];
}

/* ---------- frame-rate governor ---------- */

export interface GovernorState {
  /** Seconds since the scene started; the first seconds (shader compile, loading) are ignored. */
  elapsed: number;
  windowTime: number;
  windowFrames: number;
  cooldown: number;
}

export const GOVERNOR = {
  warmup: 4,
  window: 4,
  minFps: 36,
  cooldown: 10,
  maxDowngrades: 2,
} as const;

export function createGovernor(): GovernorState {
  return { elapsed: 0, windowTime: 0, windowFrames: 0, cooldown: 0 };
}

/**
 * Advance the governor by one rendered frame of `dt` seconds.
 * Returns `downgrade: true` once a whole window averaged below GOVERNOR.minFps.
 * Very long frames (tab in background, debugger) are skipped instead of counted.
 */
export function stepGovernor(state: GovernorState, dt: number, downgradesSoFar: number): { state: GovernorState; downgrade: boolean } {
  if (!(dt > 0) || dt > 0.5) return { state, downgrade: false };
  const elapsed = state.elapsed + dt;
  const cooldown = Math.max(0, state.cooldown - dt);
  if (elapsed < GOVERNOR.warmup || downgradesSoFar >= GOVERNOR.maxDowngrades) {
    return { state: { ...state, elapsed, cooldown }, downgrade: false };
  }
  const windowTime = state.windowTime + dt, windowFrames = state.windowFrames + 1;
  if (windowTime < GOVERNOR.window) return { state: { elapsed, windowTime, windowFrames, cooldown }, downgrade: false };
  const fps = windowFrames / windowTime;
  const downgrade = cooldown <= 0 && fps < GOVERNOR.minFps;
  return {
    state: { elapsed, windowTime: 0, windowFrames: 0, cooldown: downgrade ? GOVERNOR.cooldown : cooldown },
    downgrade,
  };
}
