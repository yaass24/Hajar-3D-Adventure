export type CameraStage = 'oasis' | 'qarah' | 'palace' | 'market' | 'uqair' | 'factory' | 'exhibition' | 'jawatha' | 'harah' | 'farms' | 'asfar';
export type CameraMode = 'follow' | 'first-person' | 'wide';

export const CAMERA_MODE_ORDER: CameraMode[] = ['follow', 'first-person', 'wide'];

export function nextCameraMode(mode: CameraMode): CameraMode {
  return CAMERA_MODE_ORDER[(CAMERA_MODE_ORDER.indexOf(mode) + 1) % CAMERA_MODE_ORDER.length];
}

export interface FollowCameraProfile {
  distance: number;
  height: number;
  targetHeight: number;
  lookAhead: number;
  minDistance: number;
  deadZone: number;
  turnSpeed: number;
  maxTurnRate: number;
  collisionSpeed: number;
  recoverySpeed: number;
  clearance: number;
  checkInterval: number;
}

export interface FollowCameraState {
  azimuth: number;
  distance: number;
}

export interface CameraPose {
  position: [number, number, number];
  target: [number, number, number];
}

/** Per-stage framing keeps the oasis wide while fitting the tighter heritage interiors. */
export const CAMERA_FOLLOW_PROFILES: Record<CameraStage, FollowCameraProfile> = {
  oasis: { distance: 7.6, height: 3.05, targetHeight: 1.15, lookAhead: 2.2, minDistance: 2.8, deadZone: 0.12, turnSpeed: 2.2, maxTurnRate: 1.35, collisionSpeed: 9, recoverySpeed: 2.6, clearance: 0.42, checkInterval: 0.12 },
  qarah: { distance: 5.6, height: 2.55, targetHeight: 1.12, lookAhead: 1.25, minDistance: 1.8, deadZone: 0.12, turnSpeed: 2.2, maxTurnRate: 1.35, collisionSpeed: 9, recoverySpeed: 2.6, clearance: 0.38, checkInterval: 0.1 },
  palace: { distance: 5.4, height: 2.52, targetHeight: 1.12, lookAhead: 1.4, minDistance: 1.8, deadZone: 0.12, turnSpeed: 2.2, maxTurnRate: 1.35, collisionSpeed: 9, recoverySpeed: 2.6, clearance: 0.4, checkInterval: 0.1 },
  market: { distance: 4.8, height: 2.35, targetHeight: 1.1, lookAhead: 1.1, minDistance: 1.55, deadZone: 0.12, turnSpeed: 2.2, maxTurnRate: 1.35, collisionSpeed: 9, recoverySpeed: 2.6, clearance: 0.35, checkInterval: 0.09 },
  uqair: { distance: 8, height: 3, targetHeight: 1.05, lookAhead: 1.35, minDistance: 2.4, deadZone: 0.12, turnSpeed: 2.2, maxTurnRate: 1.35, collisionSpeed: 9, recoverySpeed: 2.6, clearance: 0.4, checkInterval: 0.11 },
  factory: { distance: 5.8, height: 2.35, targetHeight: 1.4, lookAhead: 1.35, minDistance: 1.8, deadZone: 0.12, turnSpeed: 2.2, maxTurnRate: 1.35, collisionSpeed: 9, recoverySpeed: 2.6, clearance: 0.4, checkInterval: 0.11 },
  exhibition: { distance: 5.5, height: 2.58, targetHeight: 1.12, lookAhead: 1.35, minDistance: 1.8, deadZone: 0.12, turnSpeed: 2.2, maxTurnRate: 1.35, collisionSpeed: 9, recoverySpeed: 2.6, clearance: 0.4, checkInterval: 0.11 },
  jawatha: { distance: 5.6, height: 2.55, targetHeight: 1.12, lookAhead: 1.25, minDistance: 1.8, deadZone: 0.12, turnSpeed: 2.2, maxTurnRate: 1.35, collisionSpeed: 9, recoverySpeed: 2.6, clearance: 0.38, checkInterval: 0.1 },
  farms: { distance: 5.6, height: 2.55, targetHeight: 1.12, lookAhead: 1.25, minDistance: 1.8, deadZone: 0.12, turnSpeed: 2.2, maxTurnRate: 1.35, collisionSpeed: 9, recoverySpeed: 2.6, clearance: 0.38, checkInterval: 0.1 },
  harah: { distance: 5.6, height: 2.55, targetHeight: 1.12, lookAhead: 1.25, minDistance: 1.8, deadZone: 0.12, turnSpeed: 2.2, maxTurnRate: 1.35, collisionSpeed: 9, recoverySpeed: 2.6, clearance: 0.38, checkInterval: 0.1 },
  asfar: { distance: 5.6, height: 2.55, targetHeight: 1.12, lookAhead: 1.25, minDistance: 1.8, deadZone: 0.12, turnSpeed: 2.2, maxTurnRate: 1.35, collisionSpeed: 9, recoverySpeed: 2.6, clearance: 0.38, checkInterval: 0.1 },
};

const TAU = Math.PI * 2;
export const CAMERA_POSITION_TIME_CONSTANT = 0.22;
export const CAMERA_TARGET_TIME_CONSTANT = 0.3;

export function cameraDampingAlpha(delta: number, timeConstant: number) {
  const dt = Math.max(0, Math.min(delta, 0.05));
  return 1 - Math.exp(-dt / Math.max(0.001, timeConstant));
}

export function wrapAngle(angle: number) {
  return ((angle + Math.PI) % TAU + TAU) % TAU - Math.PI;
}

export function shortestAngleDelta(from: number, to: number) {
  return wrapAngle(to - from);
}

/** Camera azimuth is behind the player's heading, plus the user's optional orbit offset. */
export function desiredCameraAzimuth(playerYaw: number, orbitOffset = 0) {
  return wrapAngle(playerYaw - Math.PI + orbitOffset);
}

export function createFollowCameraState(playerYaw: number, orbitOffset: number, profile: FollowCameraProfile): FollowCameraState {
  return { azimuth: desiredCameraAzimuth(playerYaw, orbitOffset), distance: profile.distance };
}

/**
 * Frame-rate-independent smoothing. A small angular dead zone prevents hand tremor and tiny yaw
 * changes from rotating the view; collisions pull the camera in faster than it returns.
 */
export function stepFollowCamera(
  state: FollowCameraState,
  playerYaw: number,
  orbitOffset: number,
  delta: number,
  obstructionDistance: number,
  profile: FollowCameraProfile,
): FollowCameraState {
  const dt = Math.max(0, Math.min(delta, 0.05));
  const wantedAzimuth = desiredCameraAzimuth(playerYaw, orbitOffset);
  const angleDelta = shortestAngleDelta(state.azimuth, wantedAzimuth);
  let azimuth = state.azimuth;
  if (Math.abs(angleDelta) > profile.deadZone) {
    const smoothedStep = angleDelta * (1 - Math.exp(-profile.turnSpeed * dt));
    const maxStep = profile.maxTurnRate * dt;
    azimuth = wrapAngle(azimuth + Math.max(-maxStep, Math.min(maxStep, smoothedStep)));
  }

  const obstructed = Number.isFinite(obstructionDistance);
  const clearDistance = obstructed ? obstructionDistance - profile.clearance : profile.distance;
  const lowerLimit = obstructed && clearDistance < profile.minDistance ? 0.85 : profile.minDistance;
  const wantedDistance = obstructed
    ? Math.max(lowerLimit, Math.min(profile.distance, clearDistance))
    : profile.distance;
  const rate = wantedDistance < state.distance ? Math.min(profile.collisionSpeed, 9) : profile.recoverySpeed;
  const distance = state.distance + (wantedDistance - state.distance) * (1 - Math.exp(-rate * dt));
  return { azimuth, distance };
}

export function followCameraPose(
  player: { x: number; z: number; yaw: number; y?: number },
  state: FollowCameraState,
  profile: FollowCameraProfile,
): CameraPose {
  const floor = player.y ?? 0;
  return {
    position: [
      player.x + Math.sin(state.azimuth) * state.distance,
      floor + profile.height,
      player.z + Math.cos(state.azimuth) * state.distance,
    ],
    target: [
      player.x + Math.sin(player.yaw) * profile.lookAhead,
      floor + profile.targetHeight,
      player.z + Math.cos(player.yaw) * profile.lookAhead,
    ],
  };
}

/** Wide mode reuses the stage framing profile while increasing camera clearance. */
export function profileForCameraMode(profile: FollowCameraProfile, mode: CameraMode): FollowCameraProfile {
  if (mode !== 'wide') return profile;
  return {
    ...profile,
    distance: profile.distance * 1.55,
    height: profile.height + 1.1,
    targetHeight: profile.targetHeight + 0.18,
    minDistance: profile.minDistance * 1.35,
    lookAhead: profile.lookAhead * 1.2,
  };
}

export function firstPersonCameraPose(player: { x: number; z: number; yaw: number; y?: number }): CameraPose {
  const eye = (player.y ?? 0) + 1.48;
  const forwardX = Math.sin(player.yaw), forwardZ = Math.cos(player.yaw);
  return {
    position: [player.x + forwardX * 0.06, eye, player.z + forwardZ * 0.06],
    target: [player.x + forwardX * 5, eye, player.z + forwardZ * 5],
  };
}

/** Smoothed first-person view: the eye follows the player exactly, while look direction and eye height ease in, so turning and uneven ground never jolt the view. */
export type FirstPersonView = { yaw: number; y: number; ready: boolean };
export const FIRST_PERSON_TURN_TIME = 0.2;
export const FIRST_PERSON_HEIGHT_TIME = 0.25;
export function stepFirstPersonView(view: FirstPersonView, player: { x: number; z: number; yaw: number; y?: number }, dt: number): { view: FirstPersonView; pose: CameraPose } {
  const y = player.y ?? 0;
  let next: FirstPersonView;
  if (!view.ready) next = { yaw: player.yaw, y, ready: true };
  else {
    let diff = player.yaw - view.yaw;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    const a = 1 - Math.exp(-dt / FIRST_PERSON_TURN_TIME), b = 1 - Math.exp(-dt / FIRST_PERSON_HEIGHT_TIME);
    next = { yaw: view.yaw + diff * a, y: view.y + (y - view.y) * b, ready: true };
  }
  return { view: next, pose: firstPersonCameraPose({ x: player.x, z: player.z, yaw: next.yaw, y: next.y }) };
}
