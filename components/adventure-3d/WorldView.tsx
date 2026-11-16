import React, { Component, useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@/components/oasis-3d/runtime';
import { cameraObstructionDistance, collectCameraOccluders } from '@/components/cameraObstruction';
import { Person3D, Nakhool3D } from '@/components/oasis-3d/models';
import { GameButton, T } from '@/components/ui';
import { EnvironmentsProps, StageEnvironment } from './worldEnvironment';
import { OUTDOOR_GATE_Z, UQAIR_RETURN_VOYAGE_OFFSET, UQAIR_RETURN_VOYAGE_SECONDS, WORLD_COLLIDERS, WORLD_NODES, worldSurfaceHeight, WorldKey } from '@/constants/adventure3dLayout';
import { findPath, moveActor, Position3D, Collider3D } from '@/constants/worldPhysics';
import { costumeForLevel } from '@/constants/playerCostumes';
import { CAMERA_FOLLOW_PROFILES, CAMERA_POSITION_TIME_CONSTANT, CAMERA_TARGET_TIME_CONSTANT, cameraDampingAlpha, CameraMode, createFollowCameraState, firstPersonCameraPose, followCameraPose, FollowCameraState, profileForCameraMode, stepFollowCamera } from '@/constants/cameraFollow';

export interface WorldHeartbeat extends Position3D {
  guideX: number; guideZ: number;
  label: { x: number; y: number; visible: boolean };
  signs?: { id: string; name: string; x: number; y: number }[];
}
export interface WorldViewProps extends EnvironmentsProps {
  engine: React.RefObject<Position3D>;
  input: React.RefObject<{ x: number; y: number }>;
  orbit: React.RefObject<number>;
  cameraMode: CameraMode;
  active: boolean;
  sailing?: boolean;
  animateSailing?: boolean;
  onPosition: (p: WorldHeartbeat) => void;
  onVoyageArrive?: () => void;
  onReady: () => void;
  onFailure: () => void;
  onRetry: () => void;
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
  return <View style={StyleSheet.absoluteFill} testID={`world-3d-${props.stage}`}>
    <Boundary retry={props.onRetry} failed={props.onFailure}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Canvas dpr={1} shadows gl={{ antialias: false }} frameloop={props.active || props.animateSailing ? 'always' : 'demand'}
          camera={{ position: initialPose.position, fov: props.stage === 'uqair' ? 70 : 54, near: 0.1, far: 110 }}
          onCreated={props.onReady}>
          <WorldScene {...props} />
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
  const guidePosition = useRef({ x: 0, z: 7, yaw: Math.PI });
  const voyage = useRef({ elapsed: 0, startX: 0, startZ: 0, started: false, notified: false });
  const motion = useRef({ player: false, companion: false, guide: false });
  const heartbeat = useRef(1);
  const { camera, size } = useThree();
  const objects = WORLD_NODES[stage];
  const activeTargets = stage === 'uqair' ? uqairTargetsFor(completed) : objects.map(n => n.id);
  const visibleObjects = stage === 'uqair' ? objects.filter(n => activeTargets.includes(n.id)) : objects;
  const fixed = WORLD_COLLIDERS[stage];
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
  }, [goalId, stage]);
  const project = useRef(new THREE.Vector3());
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.045), p = engine.current, g = guidePosition.current;
    const npc: Collider3D[] = stage === 'palace' ? [{ x: g.x, z: g.z, rx: 0.24, rz: 0.24 }]
      : stage === 'exhibition' ? objects.filter(n => n.id.startsWith('visitor')).map(n => ({ x: n.x, z: n.z, rx: 0.25, rz: 0.25 }))
        : stage === 'market' ? [{ x: 8, z: -10.5, rx: 0.25, rz: 0.25 }]
          : stage === 'uqair' ? objects.filter(n => n.id === 'meet').map(n => ({ x: n.x, z: n.z, rx: 0.28, rz: 0.28 })) : [];
    const mag = Math.min(1, Math.hypot(input.current.x, input.current.y));
    motion.current.player = false;
    if (active && mag > 0.07) {
      const a = cameraFollow.current.azimuth, x = input.current.x, z = input.current.y;
      const vx = (x * Math.cos(a) + z * Math.sin(a)) * 3.8;
      const vz = (-x * Math.sin(a) + z * Math.cos(a)) * 3.8;
      const next = moveActor(p, vx * dt, vz * dt, [...fixed, ...npc], 0.36, (x, z) => worldSurfaceHeight(stage, x, z));
      const moving = Math.hypot(next.x - p.x, next.z - p.z) > 0.001;
      motion.current.player = moving;
      if (moving) {
        const last = trail.current.at(-1);
        if (!last || Math.hypot(last.x - p.x, last.z - p.z) > 0.35) trail.current.push({ x: p.x, z: p.z });
        if (trail.current.length > 140) trail.current.splice(0, trail.current.length - 140);
        p.x = next.x; p.z = next.z;
        const desired = Math.atan2(vx, vz);
        p.yaw += Math.atan2(Math.sin(desired - p.yaw), Math.cos(desired - p.yaw)) * Math.min(1, dt * 12);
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
      }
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
      p.x = voyage.current.startX;
      p.z = voyage.current.startZ - UQAIR_RETURN_VOYAGE_OFFSET * Math.sin(Math.PI * t);
      if (t >= 1 && !voyage.current.notified) {
        p.z = voyage.current.startZ;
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
      player.current.visible = cameraMode !== 'first-person';
    }
    if (companion.current) {
      companion.current.position.set(companionPos.current.x, worldSurfaceHeight(stage, companionPos.current.x, companionPos.current.z), companionPos.current.z);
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
    const cameraPose = cameraMode === 'first-person'
      ? firstPersonCameraPose(elevatedPlayer)
      : followCameraPose(elevatedPlayer, cameraFollow.current, profile);
    if (camera instanceof THREE.PerspectiveCamera) {
      const targetFov = cameraMode === 'first-person' ? 70 : stage === 'uqair' ? 70 : 54;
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
      if (stage === 'exhibition' && Math.hypot(p.x, p.z - OUTDOOR_GATE_Z.exhibition) < 22) {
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
    {stage === 'market' ? <group position={[8, 0, -10.5]} rotation={[0, -Math.PI / 2, 0]}><Person3D action="craft" /></group> : null}
    {stage === 'exhibition' ? objects.filter(n => n.id.startsWith('visitor')).map((n, i) => <group key={n.id} position={[n.x, 0, n.z]} rotation={[0, i % 2 ? 0.5 : -0.5, 0]}>
      <Person3D action="talk" /><mesh position={[0, 1.08, -0.03]}><cylinderGeometry args={[0.28, 0.28, 0.56, 14]} /><meshStandardMaterial color={['#6E4865', '#496D74', '#B87546'][i]} /></mesh>
    </group>) : null}
    {visibleObjects.filter(n => !completed.includes(n.id)).map(n => <QuestMarker key={n.id} x={n.x} z={n.z} active={n.id === selected} />)}
  </>;
}
function PlayerActor({ moving, stage }: { moving: React.RefObject<{ player: boolean }>; stage: WorldKey }) {
  // Heartbeat re-renders update props; limb animation remains frame-driven.
  return <Person3D playerOutfit costume={costumeForLevel(stage)} walking={moving.current.player} />;
}
function CompanionActor({ moving, celebrating, pointing }: { moving: React.RefObject<{ companion: boolean }>; celebrating: boolean; pointing: boolean }) {
  return <Nakhool3D walking={moving.current.companion} pose={celebrating ? 'celebrate' : pointing ? 'point' : 'idle'} />;
}
function NakhudaActor({ talking }: { talking: boolean }) {
  return <group>
    <Person3D playerOutfit costume="nakhuda" action={talking ? 'talk' : 'idle'} />
    <mesh position={[0, 1.48, 0.205]} scale={[1.05, 0.52, 0.62]}>
      <sphereGeometry args={[0.09, 8, 6]} />
      <meshStandardMaterial color="#3A2C23" roughness={1} />
    </mesh>
  </group>;
}
function GuideActor({ moving }: { moving: React.RefObject<{ guide: boolean }> }) {
  return <group>
    <Person3D walking={moving.current.guide} />
    <mesh position={[0, 1, 0]}><cylinderGeometry args={[0.29, 0.36, 0.82, 20, 1, true, 0.45, Math.PI * 1.7]} /><meshStandardMaterial color="#372D24" side={THREE.DoubleSide} /></mesh>
    <mesh position={[0, 1.8, -0.015]} scale={[1.1, 0.45, 1.15]}><sphereGeometry args={[0.24, 16, 10]} /><meshStandardMaterial color="#FFFAED" /></mesh>
    {[-1, 1].map(side => <mesh key={side} position={[side * 0.2, 1.56, -0.06]} scale={[0.24, 0.9, 0.6]}><sphereGeometry args={[0.22, 12, 8]} /><meshStandardMaterial color="#FFF9EC" /></mesh>)}
    <mesh position={[0, 1.81, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.195, 0.018, 6, 20]} /><meshStandardMaterial color="#34271C" /></mesh>
    <mesh position={[0, 1.51, 0.17]} scale={[0.8, 0.8, 0.3]}><sphereGeometry args={[0.14, 12, 8]} /><meshStandardMaterial color="#D6CBB7" /></mesh>
    <mesh position={[0.39, 0.55, 0.06]} rotation={[0.12, 0, -0.06]}><cylinderGeometry args={[0.023, 0.025, 1.1, 8]} /><meshStandardMaterial color="#856036" /></mesh>
  </group>;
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
    <mesh rotation={[0, 0, Math.PI / 4]}><octahedronGeometry args={[active ? 0.22 : 0.13]} /><meshBasicMaterial color={active ? '#E4B755' : '#D6C89E'} /></mesh>
  </group>;
}
const s = StyleSheet.create({ error: { flex: 1, backgroundColor: '#F3E6CC', alignItems: 'center', justifyContent: 'center', padding: 30, gap: 20 } });
