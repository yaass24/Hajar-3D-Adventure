import { C } from '@/components/home/kit';
import { PALACE_V2 } from '@/constants/palaceSite';
import { isSiteStage } from '@/constants/siteStages';
import React, { Component, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@/components/oasis-3d/runtime';
import { cameraObstructionDistance, collectCameraOccluders } from '@/components/cameraObstruction';
import { NakhoolChibi3D, Npc3D, Saud3D } from '@/components/characters/Chibi3D';
import { GameButton, T } from '@/components/ui';
import { EnvironmentsProps, StageEnvironment } from './worldEnvironment';
import { OUTDOOR_GATE_Z, UQAIR_RETURN_VOYAGE_SECONDS, uqairVoyageOffset, WORLD_COLLIDERS, PALACE_LEGACY_COLLIDERS, PALACE_LEGACY_NODES, LEGACY_NODES, LEGACY_COLLIDERS, WORLD_NODES, worldSurfaceHeight, WorldKey, QUEST_SHOPS, questShopKeeper } from '@/constants/adventure3dLayout';
import { findPath, moveActor, Position3D, Collider3D, setExtraWalk } from '@/constants/worldPhysics';
import { SOUK_ALLEY_WALK } from '@/constants/adventure3dLayout';
import { costumeForLevel } from '@/constants/playerCostumes';
import { KEY_REVERSE_FACTOR, MoveInput, driveInput, SteerState, easeVelocity, steerBasis } from '@/constants/input';
import { useGraphics } from '@/hooks/useGraphics';
import { getPrefs } from '@/constants/prefs';
import { QualityGovernor, RendererSetup } from '@/components/rendering/SceneRendering';
import { RenderedLook } from '@/components/rendering/RenderedLook';
import { SkyMood } from '@/components/rendering/SkyMood';
import { ToySaud3D } from '@/components/characters/ToySaud3D';
import { BUS_ARRIVAL, BUS_ARRIVAL_DONE, busCameraPose } from './CityBus';
import { attachLookDrag, introCameraPose, LOOK, lookFirstPersonTarget, lookFollowPose, relaxLook, resetLook } from '@/constants/look';
import { CAMERA_FOLLOW_PROFILES, CAMERA_POSITION_TIME_CONSTANT, CAMERA_TARGET_TIME_CONSTANT, cameraDampingAlpha, CameraMode, createFollowCameraState, firstPersonCameraPose, followCameraPose, FollowCameraState, profileForCameraMode, stepFollowCamera, FirstPersonView, stepFirstPersonView } from '@/constants/cameraFollow';

export interface WorldHeartbeat extends Position3D {
  guideX: number; guideZ: number;
  label: { x: number; y: number; visible: boolean };
  signs?: { id: string; name: string; x: number; y: number }[];
}
export interface WorldViewProps extends EnvironmentsProps {
  engine: React.RefObject<Position3D>;
  input: React.RefObject<MoveInput>;
  orbit: React.RefObject<number>;
  cameraMode: CameraMode;
  active: boolean;
  /** Stage intro: the camera circles Saud and Nakhool at the start instead of following. */
  intro?: boolean;
  /** Al-Qaisariya: play the city-bus ride (board, ride, step off) before control starts. */
  busRide?: boolean;
  onBusDone?: () => void;
  sailing?: boolean;
  animateSailing?: boolean;
  onPosition: (p: WorldHeartbeat) => void;
  onVoyageArrive?: () => void;
  onReady: () => void;
  onFailure: () => void;
  onRetry: () => void;
  /** Duo mode: the partner and shared puzzle props, drawn inside the scene. */
  extra?: React.ReactNode;
}
class Boundary extends Component<{ children: React.ReactNode; retry: () => void; failed: () => void }, { error: boolean }> {
  state = { error: false };
  static getDerivedStateFromError() { return { error: true }; }
  componentDidCatch() { this.props.failed(); }
  render() {
    return this.state.error ? <View style={s.error}>
      <T weight="bold" style={{ textAlign: 'center' }}>تعذر تشغيل الرسوم ثلاثية الأبعاد. تقدمك محفوظ، ولم نستبدل المشهد بصورة.</T>
      <GameButton label="أعد تحميل المشهد" onPress={() => { this.setState({ error: false }); this.props.retry(); }} />
    </View> : this.props.children;
  }
}
export function WorldView(props: WorldViewProps) {
  const profile = profileForCameraMode(CAMERA_FOLLOW_PROFILES[props.stage], props.cameraMode);
  const initialFollow = createFollowCameraState(props.engine.current.yaw, props.orbit.current, profile);
  const initialPose = followCameraPose(props.engine.current, initialFollow, profile);
  const graphics = useGraphics();
  const [antialias] = useState(graphics.antialias);
  return <View style={StyleSheet.absoluteFill} testID={`world-3d-${props.stage}`}>
    <Boundary retry={props.onRetry} failed={props.onFailure}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Canvas dpr={graphics.dpr} shadows gl={{ antialias }} frameloop={props.active || props.animateSailing || props.intro || props.busRide ? 'always' : 'demand'}
          camera={{ position: initialPose.position, fov: props.stage === 'uqair' ? 70 : 54, near: 0.1, far: (props.stage === 'palace' && PALACE_V2 && !props.legacyPalace) || (isSiteStage(props.stage) && !props.legacyPalace) ? 1500 : 110 }}
          onCreated={props.onReady}>
          {/* Phase 1 renderer foundation only: explicit tone mapping, shadow filtering, texture filtering,
              resolution and the Auto frame-rate governor. These stages keep their art until the oasis pilot is approved. */}
          {/* the v2 palace keeps the look of its own preview: ACES at 1.08, its own sun and sky, no extra grading */}
          <RendererSetup profile={graphics} environment={null} exposure={(props.stage === 'palace' && PALACE_V2 && !props.legacyPalace) || (isSiteStage(props.stage) && !props.legacyPalace) ? 1.08 : 1} />
          <QualityGovernor enabled={props.active} />
          {(props.stage === 'palace' && PALACE_V2 && !props.legacyPalace) || (isSiteStage(props.stage) && !props.legacyPalace) ? null : <><RenderedLook smoothOnly /><SkyMood /></>}
          <WorldScene {...props} />
          {props.extra}
        </Canvas>
      </View>
    </Boundary>
  </View>;
}
function WorldScene(props: WorldViewProps) {
  const { stage, engine, input, orbit, cameraMode, active, sailing = false, selected, completed, onPosition, onVoyageArrive } = props;
  const player = useRef<THREE.Group>(null), companion = useRef<THREE.Group>(null), guide = useRef<THREE.Group>(null);
  const environment = useRef<THREE.Group>(null);
  const cameraOccluders = useRef<THREE.Object3D[]>([]);
  const cameraRaycaster = useRef(new THREE.Raycaster());
  const rayOrigin = useRef(new THREE.Vector3()), cameraDestination = useRef(new THREE.Vector3());
  const cameraAim = useRef(new THREE.Vector3()), cameraAimDestination = useRef(new THREE.Vector3());
  const cameraInitialized = useRef(false);
  const introClock = useRef(0);
  const busDoneSent = useRef(false);
  const busInside = useRef(false);
  // Al-Qaisariya's side alleys are walkable beyond the nave's bounds.
  useEffect(() => { setExtraWalk(stage === 'market' ? SOUK_ALLEY_WALK : []); return () => setExtraWalk([]); }, [stage]);
  const steer = useRef<SteerState>({ basis: null, vx: 0, vz: 0 });
  const firstPerson = useRef<FirstPersonView>({ yaw: 0, y: 0, ready: false });
  const cameraCheck = useRef(0), obstructionDistance = useRef(Infinity);
  const profile = useMemo(
    () => profileForCameraMode(CAMERA_FOLLOW_PROFILES[stage], cameraMode),
    [stage, cameraMode],
  );
  const pos = engine.current;
  const companionPos = useRef({ x: pos.x + 0.9, z: pos.z + 0.7, yaw: Math.PI });
  const cameraFollow = useRef<FollowCameraState>(createFollowCameraState(pos.yaw, orbit.current, profile));
  const path = useRef<{ x: number; z: number }[]>([]);
  const trail = useRef<{ x: number; z: number }[]>([]);
  const guideStart = (stage === 'palace' && (!PALACE_V2 || props.legacyPalace) ? PALACE_LEGACY_NODES : WORLD_NODES[stage]).find(n => n.id === 'guide');
  const guidePosition = useRef({ x: guideStart?.x ?? 0, z: guideStart?.z ?? 7, yaw: Math.PI });
  const voyage = useRef({ elapsed: 0, startX: 0, startZ: 0, started: false, notified: false });
  const motion = useRef({ player: false, companion: false, guide: false });
  const heartbeat = useRef(1);
  const { camera, size, gl } = useThree();
  useEffect(() => { resetLook(); if (typeof window === 'undefined' || !gl?.domElement) return; return attachLookDrag(gl.domElement); }, [gl, stage]);
  const objects = stage === 'palace' && (!PALACE_V2 || props.legacyPalace) ? PALACE_LEGACY_NODES : props.legacyPalace && LEGACY_NODES[stage] ? LEGACY_NODES[stage]! : WORLD_NODES[stage];
  const activeTargets = stage === 'uqair' ? uqairTargetsFor(completed) : objects.map(n => n.id);
  const visibleObjects = stage === 'uqair' ? objects.filter(n => activeTargets.includes(n.id)) : objects;
  const legacyPalace = stage === 'palace' && (!PALACE_V2 || !!props.legacyPalace);
  const fixed = legacyPalace ? PALACE_LEGACY_COLLIDERS : props.legacyPalace && LEGACY_COLLIDERS[stage] ? LEGACY_COLLIDERS[stage]! : WORLD_COLLIDERS[stage];
  const goalId = stage === 'palace' && completed.includes('guide')
    ? ['courtyard', 'corridor', 'room'].find(id => !completed.includes(id)) : undefined;
  const target = objects.find(n => n.id === goalId);
  const captain = stage === 'uqair' ? objects.find(n => n.id === 'meet') : undefined;
  const placedKey = props.placed?.join('|') ?? '';
  useEffect(() => {
    cameraOccluders.current = collectCameraOccluders(environment.current);
    return () => { cameraOccluders.current = []; };
  }, [stage, completed, props.process, props.selected, placedKey, props.layout, props.decoration]);
  useEffect(() => {
    if (stage !== 'palace') return;
    const prior = ['courtyard', 'corridor', 'room'].filter(id => completed.includes(id)).at(-1);
    const at = objects.find(n => n.id === prior);
    if (at) { guidePosition.current.x = at.x; guidePosition.current.z = at.z; }
    // Rebuild only when the checkpoint changes; guide walks rather than teleporting to the next.
    path.current = target ? findPath(guidePosition.current, target, fixed) : [];
    // No route found within the search budget (the big v2 palace): never leave the tour stuck, place the guide at the stop.
    if (target && !path.current.length) { guidePosition.current.x = target.x; guidePosition.current.z = target.z; }
  }, [goalId, stage]);
  const project = useRef(new THREE.Vector3());
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.045), p = engine.current, g = guidePosition.current;
    const npc: Collider3D[] = stage === 'palace' ? [{ x: g.x, z: g.z, rx: 0.24, rz: 0.24 }]
      : stage === 'exhibition' ? objects.filter(n => n.id.startsWith('visitor')).map(n => ({ x: n.x, z: n.z, rx: 0.25, rz: 0.25 }))
        : stage === 'market' && !(isSiteStage(stage) && !props.legacyPalace) ? [{ x: 8, z: -10.5, rx: 0.25, rz: 0.25 }, { x: -8.3, z: 7.2, rx: 0.25, rz: 0.25 }, { x: -8.3, z: -3.8, rx: 0.25, rz: 0.25 }]
          : stage === 'factory' && !(isSiteStage(stage) && !props.legacyPalace) ? [{ x: -8.3, z: 7.3, rx: 0.25, rz: 0.25 }, { x: 8.3, z: 3.3, rx: 0.25, rz: 0.25 }]
          : stage === 'jawatha' && !(isSiteStage(stage) && !props.legacyPalace) ? [{ x: -1.6, z: 5.4, rx: 0.28, rz: 0.28 }]
          : stage === 'harah' && !(isSiteStage(stage) && !props.legacyPalace) ? [{ x: 1.5, z: 6.7, rx: 0.28, rz: 0.28 }]
          : stage === 'farms' && !(isSiteStage(stage) && !props.legacyPalace) ? [{ x: -1.8, z: 3.5, rx: 0.28, rz: 0.28 }]
          : stage === 'asfar' && !(isSiteStage(stage) && !props.legacyPalace) ? [{ x: 2.6, z: 7.4, rx: 0.28, rz: 0.28 }]
          : stage === 'uqair' ? objects.filter(n => n.id === 'meet').map(n => ({ x: n.x, z: n.z, rx: 0.28, rz: 0.28 })) : [];
    const move = input.current;
    motion.current.player = false;
    let vx = 0, vz = 0;
    const drive = active ? driveInput(move, cameraMode === 'first-person') : null;
    if (drive) {
      // Keyboard, or the joystick in first-person view: turn the character, walk along the way it faces.
      p.yaw -= drive.turn * dt;
      const speed = 3.8 * (drive.forward < 0 ? KEY_REVERSE_FACTOR : 1) * drive.forward;
      vx = Math.sin(p.yaw) * speed; vz = Math.cos(p.yaw) * speed;
    } else if (active && Math.min(1, Math.hypot(move.x, move.y)) > 0.07) {
      // Walking with the stick: fold any look-around into the camera so 'forward' is where the player is looking.
      if (LOOK.yaw !== 0 && steer.current.basis === null) { cameraFollow.current.azimuth += LOOK.yaw; LOOK.yaw = 0; }
      const a = steerBasis(steer.current, true, cameraFollow.current.azimuth), x = move.x, z = move.y;
      vx = (x * Math.cos(a) + z * Math.sin(a)) * 3.8;
      vz = (-x * Math.sin(a) + z * Math.cos(a)) * 3.8;
    }
    if (!(active && Math.hypot(move.x, move.y) > 0.07) || drive) steerBasis(steer.current, false, 0);
    easeVelocity(steer.current, vx, vz, dt);
    vx = steer.current.vx; vz = steer.current.vz;
    relaxLook(dt, vx !== 0 || vz !== 0);
    if (vx !== 0 || vz !== 0) {
      const next = moveActor(p, vx * dt, vz * dt, [...fixed, ...npc], 0.36, (x, z) => worldSurfaceHeight(stage, x, z));
      const moving = Math.hypot(next.x - p.x, next.z - p.z) > 0.001;
      motion.current.player = moving;
      if (moving) {
        const last = trail.current.at(-1);
        if (!last || Math.hypot(last.x - p.x, last.z - p.z) > 0.35) trail.current.push({ x: p.x, z: p.z });
        if (trail.current.length > 140) trail.current.splice(0, trail.current.length - 140);
        p.x = next.x; p.z = next.z;
        if (!drive) {
          const desired = Math.atan2(vx, vz);
          p.yaw += Math.atan2(Math.sin(desired - p.yaw), Math.cos(desired - p.yaw)) * Math.min(1, dt * 8);
        }
      }
    }
    motion.current.companion = false;
    if (active && trail.current.length > 3) {
      const t = trail.current[0], d = Math.hypot(t.x - companionPos.current.x, t.z - companionPos.current.z);
      if (d < 0.16) trail.current.shift();
      else {
        const next = moveActor(companionPos.current,
          (t.x - companionPos.current.x) / d * Math.min(d, dt * 4.3),
          (t.z - companionPos.current.z) / d * Math.min(d, dt * 4.3), fixed, 0.27,
          (x, z) => worldSurfaceHeight(stage, x, z));
        motion.current.companion = Math.hypot(next.x - companionPos.current.x, next.z - companionPos.current.z) > 0.001;
        companionPos.current.yaw = Math.atan2(t.x - companionPos.current.x, t.z - companionPos.current.z);
        companionPos.current.x = next.x; companionPos.current.z = next.z;
        // Blocked by a wall, a step or a doorway edge: skip that trail point instead of waiting behind it.
        if (!motion.current.companion) trail.current.shift();
      }
    }
    // Never let Nakhool fall far behind (stairs, narrow gates): hop to a spot just behind the player.
    if (active && Math.hypot(p.x - companionPos.current.x, p.z - companionPos.current.z) > 7) {
      const bx = p.x - Math.sin(p.yaw) * 1.4, bz = p.z - Math.cos(p.yaw) * 1.4;
      companionPos.current.x = bx; companionPos.current.z = bz; companionPos.current.yaw = p.yaw;
      trail.current.length = 0;
    }
    motion.current.guide = false;
    if (active && stage === 'palace' && path.current.length && Math.hypot(p.x - g.x, p.z - g.z) < 6) {
      const t = path.current[0], d = Math.hypot(t.x - g.x, t.z - g.z);
      if (d < 0.14) path.current.shift();
      else {
        const n = moveActor(g, (t.x - g.x) / d * Math.min(d, dt * 2), (t.z - g.z) / d * Math.min(d, dt * 2), fixed, 0.27);
        g.yaw = Math.atan2(t.x - g.x, t.z - g.z);
        motion.current.guide = true; g.x = n.x; g.z = n.z;
      }
    }
    if (stage === 'uqair' && sailing) {
      if (!voyage.current.started) {
        voyage.current = { elapsed: 0, startX: p.x, startZ: p.z, started: true, notified: false };
      }
      voyage.current.elapsed = Math.min(UQAIR_RETURN_VOYAGE_SECONDS, voyage.current.elapsed + dt);
      const t = voyage.current.elapsed / UQAIR_RETURN_VOYAGE_SECONDS;
      p.x = voyage.current.startX + uqairVoyageOffset(voyage.current.elapsed);
      p.z = voyage.current.startZ;
      // Stand at the rail facing the shore (+z): the camera then sits out over the water and
      // watches the dhow sail side-on, never behind the quay buildings.
      const toBow = Math.atan2(Math.sin(-p.yaw), Math.cos(-p.yaw));
      p.yaw += toBow * (1 - Math.exp(-dt / 0.6));
      if (t >= 1 && !voyage.current.notified) {
        p.x = voyage.current.startX;
        voyage.current.notified = true;
        onVoyageArrive?.();
      }
    } else if (stage === 'uqair' && completed.includes('arrived')) {
      voyage.current = { elapsed: 0, startX: 0, startZ: 0, started: false, notified: false };
    }
    const playerY = stage === 'uqair' && sailing ? 0.62 : worldSurfaceHeight(stage, p.x, p.z);
    if (player.current) {
      player.current.position.set(p.x, playerY, p.z);
      player.current.rotation.y = p.yaw;
      player.current.visible = !!props.intro || cameraMode !== 'first-person';
    }
    if (stage === 'uqair' && sailing) {
      // Nakhool rides on the deck beside the player for the whole delivery voyage.
      companionPos.current.x = p.x - 1.1; companionPos.current.z = p.z + 0.05; companionPos.current.yaw = p.yaw;
    }
    if (companion.current) {
      companion.current.position.set(companionPos.current.x, stage === 'uqair' && sailing ? 0.62 : worldSurfaceHeight(stage, companionPos.current.x, companionPos.current.z), companionPos.current.z);
      companion.current.rotation.y = companionPos.current.yaw;
    }
    if (guide.current) { guide.current.position.set(g.x, 0, g.z); guide.current.rotation.y = g.yaw; }
    cameraCheck.current -= dt;
    if (cameraCheck.current <= 0) {
      cameraCheck.current = profile.checkInterval;
      const wanted = followCameraPose({ ...p, y: playerY }, { ...cameraFollow.current, distance: profile.distance }, profile);
      cameraDestination.current.set(...wanted.position);
      rayOrigin.current.set(p.x, profile.targetHeight, p.z);
      obstructionDistance.current = cameraObstructionDistance(
        cameraRaycaster.current, rayOrigin.current, cameraDestination.current,
        profile.distance, cameraOccluders.current,
      );
    }
    cameraFollow.current = stepFollowCamera(cameraFollow.current, p.yaw, orbit.current, dt, obstructionDistance.current, profile);
    const elevatedPlayer = { ...p, y: playerY };
    // "Reduce camera motion" skips the circling intro: the camera starts behind Saud instead.
    const circling = !!props.intro && !getPrefs().reduceMotion;
    if (circling || (stage === 'market' && props.busRide)) introClock.current += dt; else { introClock.current = 0; busDoneSent.current = false; }
    if (stage === 'market' && props.busRide && introClock.current >= BUS_ARRIVAL_DONE && !busDoneSent.current) { busDoneSent.current = true; props.onBusDone?.(); }
    // Al-Qaisariya: the stage opens with Saud arriving on the city bus at the stop by the souk gate.
    const busIntro = stage === 'market' && !!props.busRide;
    BUS_ARRIVAL.t = busIntro ? introClock.current : -1;
    const busShown = busIntro && introClock.current < BUS_ARRIVAL_DONE;
    if (player.current && busShown) player.current.visible = false;
    if (companion.current) companion.current.visible = !busShown;
    // the camera rides alongside the bus, then settles on the stop by the souk gate
    const busPose = busIntro ? busCameraPose(introClock.current) : null;
    // inside the cabin the camera rides with the bus (no lag); cut in and out of it
    if (busPose && busPose.inside !== busInside.current) { busInside.current = busPose.inside; cameraInitialized.current = false; }
    if (busPose?.inside) cameraInitialized.current = false;
    const cameraPose = busPose ? { position: busPose.position, target: busPose.target }
      : circling ? introCameraPose(elevatedPlayer, introClock.current)
      : cameraMode === 'first-person'
      ? firstPersonCameraPose(elevatedPlayer)
      : lookFollowPose(elevatedPlayer, cameraFollow.current.azimuth, cameraFollow.current.distance, profile);
    if (camera instanceof THREE.PerspectiveCamera) {
      const targetFov = busPose?.inside ? 72 : cameraMode === 'first-person' ? 70 : stage === 'uqair' ? 70 : 54;
      if (camera.fov !== targetFov) { camera.fov = targetFov; camera.updateProjectionMatrix(); }
    }
    cameraDestination.current.set(...cameraPose.position);
    cameraAimDestination.current.set(...cameraPose.target);
    if (!cameraInitialized.current) {
      camera.position.copy(cameraDestination.current);
      cameraAim.current.copy(cameraAimDestination.current);
      cameraInitialized.current = true;
    } else {
      camera.position.lerp(cameraDestination.current, cameraDampingAlpha(dt, CAMERA_POSITION_TIME_CONSTANT));
      cameraAim.current.lerp(cameraAimDestination.current, cameraDampingAlpha(dt, CAMERA_TARGET_TIME_CONSTANT));
    }
    if (cameraMode === 'first-person' && !props.intro && !busIntro) {
      const step = stepFirstPersonView(firstPerson.current, elevatedPlayer, dt);
      firstPerson.current = step.view;
      camera.position.set(...step.pose.position);
      cameraAim.current.set(...lookFirstPersonTarget(step.pose.position, step.view.yaw));
    } else firstPerson.current.ready = false;
    camera.lookAt(cameraAim.current);
    heartbeat.current += dt;
    if (heartbeat.current > 0.15) {
      heartbeat.current = 0;
      const marker = objects.find(n => n.id === selected);
      if (marker) project.current.set(marker.x, 2.4, marker.z).project(camera);
      const visible = !!marker && project.current.z < 1 && Math.abs(project.current.x) < 0.95 && Math.abs(project.current.y) < 0.95;
      const signs = visibleObjects.flatMap(n => {
        if (Math.hypot(p.x - n.x, p.z - n.z) > 15) return [];
        const v = new THREE.Vector3(n.x, stage === 'exhibition' && n.id === 'booth' ? 3.8 : 2.9, n.z).project(camera);
        const y = (1 - v.y) * size.height / 2;
        return v.z > -1 && v.z < 1 && Math.abs(v.x) < 0.85 && y > 150 && y < size.height - 200 ? [{ id: n.id, name: n.name, x: (v.x + 1) * size.width / 2, y }] : [];
      });
      if (stage === 'exhibition' && !(isSiteStage(stage) && !props.legacyPalace) && Math.hypot(p.x, p.z - OUTDOOR_GATE_Z.exhibition) < 22) {
        const plaque = new THREE.Vector3(0, 6.02, OUTDOOR_GATE_Z.exhibition + 0.48).project(camera);
        const x = (plaque.x + 1) * size.width / 2, y = (1 - plaque.y) * size.height / 2;
        if (plaque.z > -1 && plaque.z < 1 && Math.abs(plaque.x) < 0.95 && y > 72 && y < size.height - 150) {
          signs.push({ id: 'exhibition-entrance', name: 'حويجتنا تمرنا .. يلا هبابك', x, y });
        }
      }
      onPosition({ ...p, guideX: g.x, guideZ: g.z, signs, label: { visible, x: (project.current.x + 1) / 2 * size.width, y: (1 - project.current.y) / 2 * size.height } });
    }
  });
  return <>
    <group ref={environment}><StageEnvironment {...props} /></group>
    <group ref={player}><PlayerActor stage={stage} moving={motion} /></group>
    <group ref={companion}><CompanionActor moving={motion} celebrating={stage === 'uqair' ? completed.includes('return') : completed.length >= objects.length} pointing={!!selected} /></group>
    {stage === 'palace' ? <group ref={guide}><GuideActor moving={motion} /></group> : null}
    {captain ? <group position={[captain.x, 0, captain.z]} rotation={[0, Math.atan2(props.engine.current.x - captain.x, props.engine.current.z - captain.z), 0]}><NakhudaActor talking={selected === 'meet' || selected === 'return'} /></group> : null}
    {stage === 'market' && !(isSiteStage(stage) && !props.legacyPalace) ? <>
      {/* shopkeepers inside their shops in the side alleys */}
      {QUEST_SHOPS.map(q => { const k = questShopKeeper(q); return <group key={q.id} position={[k.x, 0, k.z]} rotation={[0, k.rot, 0]}>
        <Npc3D kind={q.id === 'bisht' ? 'tailor' : 'merchant'} action={q.id === 'bisht' && selected !== 'bisht' ? 'craft' : selected === q.id ? 'talk' : 'idle'} />
      </group>; })}
    </> : null}
    {stage === 'factory' && !(isSiteStage(stage) && !props.legacyPalace) ? <>
      <group position={[-8.3, 0, 7.3]} rotation={[0, Math.PI / 2, 0]}><Npc3D kind="worker" action={selected === 'wash' ? 'talk' : 'idle'} /></group>
      <group position={[8.3, 0, 3.3]} rotation={[0, -Math.PI / 2, 0]}><Npc3D kind="worker" action={selected === 'extract' ? 'talk' : 'idle'} /></group>
    </> : null}
    {stage === 'jawatha' && !(isSiteStage(stage) && !props.legacyPalace) ? <group position={[-1.6, 0, 5.4]} rotation={[0, 0.15, 0]}><Npc3D kind="elder" action={selected === 'guide' || selected === 'timeline' ? 'talk' : 'idle'} /></group> : null}
    {stage === 'harah' && !(isSiteStage(stage) && !props.legacyPalace) ? <group position={[1.5, 0, 6.7]} rotation={[0, 0.5, 0]}><Npc3D kind="farmer" action={selected === 'farmer' ? 'talk' : 'idle'} /></group> : null}
    {stage === 'asfar' && !(isSiteStage(stage) && !props.legacyPalace) ? <group position={[2.6, 0, 7.4]} rotation={[0, -0.4, 0]}><Npc3D kind="host" action={selected === 'guide' ? 'talk' : 'idle'} /></group> : null}
    {stage === 'farms' && !(isSiteStage(stage) && !props.legacyPalace) ? <group position={[-1.8, 0, 3.5]} rotation={[0, 0.4, 0]}><Npc3D kind="farmer" action={selected === 'farmer' ? 'talk' : 'idle'} /></group> : null}
    {stage === 'exhibition' ? objects.filter(n => n.id.startsWith('visitor')).map((n, i) => <group key={n.id} position={[n.x, 0, n.z]} rotation={[0, i % 2 ? 0.5 : -0.5, 0]}>
      <Npc3D kind={(['mother', 'girl', 'friend'] as const)[i % 3]} action="talk" />
    </group>) : null}
    {visibleObjects.filter(n => !completed.includes(n.id)).map(n => <QuestMarker key={n.id} x={n.x} z={n.z} active={n.id === selected} />)}
  </>;
}
function PlayerActor({ moving, stage }: { moving: React.RefObject<{ player: boolean }>; stage: WorldKey }) {
  // Heartbeat re-renders update props; limb animation remains frame-driven.
  return <ToySaud3D costume={costumeForLevel(stage)} walking={moving.current.player} />;
}
function CompanionActor({ moving, celebrating, pointing }: { moving: React.RefObject<{ companion: boolean }>; celebrating: boolean; pointing: boolean }) {
  return <NakhoolChibi3D walking={moving.current.companion} pose={celebrating ? 'celebrate' : pointing ? 'point' : 'idle'} />;
}
function NakhudaActor({ talking }: { talking: boolean }) {
  return <Npc3D kind="nokhatha" action={talking ? 'talk' : 'idle'} />;
}
function GuideActor({ moving }: { moving: React.RefObject<{ guide: boolean }> }) {
  return <Npc3D kind="grandfather" walking={moving.current.guide} />;
}
function uqairTargetsFor(done: string[]) {
  const discoveries = ['customs', 'khan', 'fardah'];
  const crates = ['crate1', 'crate2', 'crate3'];
  if (!done.includes('meet')) return ['meet'];
  if (discoveries.some(id => !done.includes(id))) return discoveries.filter(id => !done.includes(id));
  if (crates.some(id => !done.includes(id))) return crates.filter(id => !done.includes(id));
  if (!done.includes('sort')) return ['sort'];
  if (!done.includes('load')) return ['load'];
  if (!done.includes('approach')) return ['approach'];
  if (!done.includes('board')) return ['board'];
  if (!done.includes('unload')) return ['unload'];
  if (!done.includes('voyage')) return ['voyage'];
  if (!done.includes('arrived')) return [];
  if (!done.includes('return')) return ['return'];
  return [];
}
function QuestMarker({ x, z, active }: { x: number; z: number; active: boolean }) {
  const root = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (root.current) root.current.position.y = 2.7 + Math.sin(clock.elapsedTime * 2) * 0.12; });
  return <group ref={root} position={[x, 2.7, z]}>
    <mesh rotation={[0, 0, Math.PI / 4]}><octahedronGeometry args={[active ? 0.22 : 0.13]} /><meshBasicMaterial color={active ? C.soft : C.white} /></mesh>
  </group>;
}
const s = StyleSheet.create({ error: { flex: 1, backgroundColor: C.panel, alignItems: 'center', justifyContent: 'center', padding: 30, gap: 20 } });
