import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from './runtime';
import { cameraObstructionDistance, collectCameraOccluders } from '@/components/cameraObstruction';
import { Citrus3D, DateCluster, Palm3D } from './models';
import { OasisHeritageHouse } from './OasisHeritageHouse';
import { NakhoolChibi3D, Npc3D, Saud3D } from '@/components/characters/Chibi3D';
import { makeTexture } from './materials';
import { AlAsfarLake3D } from './AlAsfarLake3D';
import { palmCrownHeight } from './HeritagePalm3D';
import { GrovePalms, heroPalmAvailable, OasisNakhool, OasisPalms, OasisSaud, OasisSkyAndScatter } from './OasisAssetLayer';
import { GroundCover, IrrigationChannel, LakeDunes, OasisGround, OrchardPathsPilot, PalmBasins, useWaterMaterial } from './OasisSurfaces';
import { environmentActive, FollowSun, QualityGovernor, RendererSetup, SceneClock } from '@/components/rendering/SceneRendering';
import { useGraphics } from '@/hooks/useGraphics';
import { getPrefs } from '@/constants/prefs';
import { GraphicsProfile } from '@/constants/graphicsQuality';
import { SkyDome } from '@/components/adventure-3d/SkyDome';
import { RenderedLook } from '@/components/rendering/RenderedLook';
import { GrassField, scatterVegetation, Shrubs } from './Vegetation';
import { SkyMood } from '@/components/rendering/SkyMood';
import { ToySaud3D } from '@/components/characters/ToySaud3D';
import { advanceFarmer, farmerStart, FarmerMotion } from '@/constants/farmerMotion';
import { attachLookDrag, introCameraPose, LOOK, lookFirstPersonTarget, lookFollowPose, relaxLook, resetLook } from '@/constants/look';
import { CAMERA_FOLLOW_PROFILES, CAMERA_POSITION_TIME_CONSTANT, CAMERA_TARGET_TIME_CONSTANT, cameraDampingAlpha, CameraMode, createFollowCameraState, firstPersonCameraPose, followCameraPose, FollowCameraState, profileForCameraMode, stepFollowCamera, FirstPersonView, stepFirstPersonView } from '@/constants/cameraFollow';
import { costumeForLevel, PlayerCostumeKey } from '@/constants/playerCostumes';
import { KEY_REVERSE_FACTOR, MoveInput, driveInput, SteerState, easeVelocity, steerBasis } from '@/constants/input';
import {
  BRIDGE, BUNCHES, CHANNEL, DECORATIVE_PALMS, ENTRANCE_BRIDGE, ENTRANCE_CAMERA, FARMER, HARVEST_PALMS, KANAR_TREE, LIME_FARM_LABEL,
  NAME_STONE, Vec2, WALK_SPEED, companionStart, dampAngle, inputToVelocity, moveWithCollision, mulberry32, GROVE_PALMS, BOUNDS, LAKE_TRAIL, collides } from '@/constants/oasisWorld';

export interface EnginePosition extends Vec2 { yaw: number }
export interface HarvestEvent { at: number; kind: 'date' | 'lime'; source: { x: number; y: number; z: number } }
export interface OasisSceneProps {
  engine: React.RefObject<EnginePosition>;
  input: React.RefObject<MoveInput>;
  orbit?: React.RefObject<number>;
  active: boolean;
  picked: string[];
  limes: string[];
  harvest: HarvestEvent | null;
  onPosition: (position: EnginePosition) => void;
  onFarmLabel?: (point: { x: number; y: number; visible: boolean }) => void;
  onFarmerPosition?: (point: Vec2) => void;
  /** Surface/lighting finish. Gameplay default is the approved 'proposed'; 'current' is the original (art review). */
  finish?: 'current' | 'proposed';
  /** Art review only: hold the camera at a fixed pose instead of following the player. */
  fixedCamera?: { position: [number, number, number]; target: [number, number, number] };
  cameraMode?: CameraMode;
  /** Stage intro: the camera circles Saud and Nakhool at the start. */
  intro?: boolean;
  /** Art review only: omit animated characters from clean landscape map previews. */
  showActors?: boolean;
  /**
   * Visual upgrade pilot (feature/hajar-visual-upgrade): detailed palms, PBR ground, flowing water,
   * image-based light and a player-following sun. Off by default (the owner prefers the original colours); `false` renders the previous
   * look unchanged, for side-by-side review in /art-review.
   */
  upgrade?: boolean;
  /** Art review only: hold the player in a pose (e.g. reaching for dates) for close-up captures. */
  reviewAction?: 'harvest' | 'wave';
  /** Art review only: show Saud in this outfit instead of the stage's costume. */
  reviewCostume?: PlayerCostumeKey;
  /** Smooth, softly lit "rendered" look (architectural-walkthrough style) on top of the original colours. */
  rendered?: boolean;
  /** Architectural-walkthrough look: the detailed pilot models with clear, saturated daylight. */
  viz?: boolean;
  /** Duo mode: the partner's character and shared props (sorting table, cart), drawn inside the scene. */
  extra?: React.ReactNode;
}

export function OasisScene({ engine, input, orbit, active, picked, limes, harvest, onPosition, onFarmLabel, onFarmerPosition, finish = 'proposed', fixedCamera, cameraMode = 'follow', showActors = true, intro = false, upgrade = false, reviewAction, reviewCostume, rendered = false, viz = true, extra }: OasisSceneProps) {
  const introClock = useRef(0);
  const pr = finish === 'proposed';
  const graphics = useGraphics();
  const sunFocus = useRef<Vec2>({ x: engine.current.x, z: engine.current.z });
  // True once the photographed HDR sky is applied: the painted dome hides and lights rebalance.
  const [hdrSky, setHdrSky] = useState(false);
  const onSky = useCallback((ready: boolean) => setHdrSky(ready), []);
  const companionWalking = useRef(false);
  const player = useRef<THREE.Group>(null), companion = useRef<THREE.Group>(null);
  const farmer = useRef<THREE.Group>(null), farmerMotion = useRef<FarmerMotion>(farmerStart());
  const following = useRef<Vec2>(companionStart(engine.current));
  const trail = useRef<Vec2[]>([]);
  const timer = useRef(0), walking = useRef(false);
  const { camera, size, scene, gl } = useThree();
  useEffect(() => { resetLook(); if (fixedCamera || typeof window === 'undefined' || !gl?.domElement) return; return attachLookDrag(gl.domElement); }, [gl, fixedCamera]);
  const profile = useMemo(() => profileForCameraMode(CAMERA_FOLLOW_PROFILES.oasis, cameraMode), [cameraMode]);
  const cameraFollow = useRef<FollowCameraState>(createFollowCameraState(engine.current.yaw, orbit?.current ?? 0, profile));
  const cameraOccluders = useRef<THREE.Object3D[]>([]);
  const cameraRaycaster = useRef(new THREE.Raycaster());
  const rayOrigin = useRef(new THREE.Vector3()), cameraDestination = useRef(new THREE.Vector3());
  const cameraAim = useRef(new THREE.Vector3()), cameraAimDestination = useRef(new THREE.Vector3());
  const cameraInitialized = useRef(false);
  const steer = useRef<SteerState>({ basis: null, vx: 0, vz: 0 });
  const firstPerson = useRef<FirstPersonView>({ yaw: 0, y: 0, ready: false });
  const cameraCheck = useRef(0), obstructionDistance = useRef(Infinity);
  const sand = useMemo(() => makeTexture('sand'), []);
  const backdrop = useMemo(() => {
    const r = mulberry32(195);
    return Array.from({ length: 16 }, (_, i) => ({ x: i % 2 ? -15 - r() * 3 : 16 + r() * 4, z: 5 - i * 2.5, h: 6 + r() * 3 }));
  }, []);
  // The dense grove (instanced): how many of the nearest palms to draw depends on the graphics tier.
  const vegetation = useMemo(() => scatterVegetation({
    x0: -40, x1: 40, z0: -92, z1: 30, step: graphics.textureSize >= 512 ? 1.5 : graphics.textureSize >= 256 ? 1.9 : 2.6, shrubEvery: 9,
    blocked: (x, z) => {
      const inside = x > BOUNDS.minX && x < BOUNDS.maxX && z > BOUNDS.minZ && z < BOUNDS.maxZ;
      if (Math.abs(x + 0.6) < 2.2 && z > 4) return true; // entrance path
      if (!inside) return false;
      if (Math.abs(x - 3.2) < 2.4) return true; // channel and main path
      if (LAKE_TRAIL.some(q => (x - q.x) ** 2 + (z - q.z) ** 2 < 1.6)) return true;
      return collides({ x, z }, 0.6);
    },
  }), [graphics.textureSize]);
  const grove = useMemo(() => GROVE_PALMS.slice(0, graphics.textureSize >= 512 ? 360 : graphics.textureSize >= 256 ? 250 : 150), [graphics.textureSize]);
  useEffect(() => () => sand.dispose(), [sand]);
  useEffect(() => {
    // Everything solid casts a shadow, except surfaces flagged `noCast` (ground, water, grass):
    // flat ground never shadows anything visible and only costs shadow-map draw calls.
    scene.traverse(object => {
      if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial && !object.userData.noCast) object.castShadow = true;
    });
  }, [scene]);
  useEffect(() => {
    cameraOccluders.current = collectCameraOccluders(scene, [player.current, companion.current, farmer.current]);
    return () => { cameraOccluders.current = []; };
  }, [scene, picked.length, limes.length]);
  useEffect(() => {
    if (!fixedCamera) return;
    camera.position.set(...fixedCamera.position);
    cameraAim.current.set(...fixedCamera.target);
    cameraInitialized.current = true;
    camera.lookAt(cameraAim.current);
  }, [camera, fixedCamera]);
  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta);
    const pos = engine.current;
    if (fixedCamera) { sunFocus.current.x = fixedCamera.target[0]; sunFocus.current.z = fixedCamera.target[2]; }
    else { sunFocus.current.x = pos.x; sunFocus.current.z = pos.z; }
    const a = cameraFollow.current.azimuth;
    const move = input.current;
    let velocity = { vx: 0, vz: 0, mag: 0 };
    const drive = active ? driveInput(move, cameraMode === 'first-person') : null;
    if (drive) {
      // Keyboard, or the joystick in first-person view: turn the character, walk along the way it faces.
      pos.yaw -= drive.turn * dt;
      const speed = WALK_SPEED * (drive.forward < 0 ? KEY_REVERSE_FACTOR : 1) * drive.forward;
      velocity = { vx: Math.sin(pos.yaw) * speed, vz: Math.cos(pos.yaw) * speed, mag: Math.abs(drive.forward) };
    } else if (active) {
      if (LOOK.yaw !== 0 && steer.current.basis === null && Math.hypot(move.x, move.y) > 0.07) { cameraFollow.current.azimuth += LOOK.yaw; LOOK.yaw = 0; }
      const b = steerBasis(steer.current, Math.hypot(move.x, move.y) > 0.07, a);
      velocity = inputToVelocity(move.x * Math.cos(b) + move.y * Math.sin(b), -move.x * Math.sin(b) + move.y * Math.cos(b));
    }
    if (drive || !active) steerBasis(steer.current, false, a);
    easeVelocity(steer.current, velocity.mag > 0 ? velocity.vx : 0, velocity.mag > 0 ? velocity.vz : 0, dt);
    velocity = { vx: steer.current.vx, vz: steer.current.vz, mag: Math.hypot(steer.current.vx, steer.current.vz) > 0.04 ? 1 : 0 };
    walking.current = velocity.mag > 0;
    relaxLook(dt, walking.current);
    if (active && walking.current) {
      const next = moveWithCollision(pos, velocity.vx * dt, velocity.vz * dt, 0.38, []);
      if (Math.hypot(next.x - pos.x, next.z - pos.z) > 0.0001) {
        const last = trail.current.at(-1);
        if (!last || Math.hypot(last.x - pos.x, last.z - pos.z) > 0.4) trail.current.push({ x: pos.x, z: pos.z });
      }
      pos.x = next.x; pos.z = next.z;
      if (!drive) pos.yaw = dampAngle(pos.yaw, Math.atan2(velocity.vx, velocity.vz), dt * 8);
    }
    if (player.current) {
      player.current.position.set(pos.x, 0, pos.z);
      player.current.rotation.y = pos.yaw;
      player.current.visible = intro || cameraMode !== 'first-person';
    }
    farmerMotion.current = advanceFarmer(farmerMotion.current, dt, pos, active);
    if (farmer.current) { farmer.current.position.set(farmerMotion.current.x, 0, farmerMotion.current.z); farmer.current.rotation.y = farmerMotion.current.yaw; }
    if (active && trail.current.length > 3) {
      const target = trail.current[0], f = following.current;
      const dx = target.x - f.x, dz = target.z - f.z, distance = Math.hypot(dx, dz);
      if (distance < 0.17) trail.current.shift();
      else {
        const step = Math.min(distance, 3.6 * dt), next = moveWithCollision(f, dx / distance * step, dz / distance * step, 0.3);
        following.current = next;
        if (companion.current) companion.current.rotation.y = dampAngle(companion.current.rotation.y, Math.atan2(dx, dz), dt * 10);
      }
      if (trail.current.length > 80) trail.current.splice(0, trail.current.length - 80);
    }
    if (companion.current) companion.current.position.set(following.current.x, 0, following.current.z);
    companionWalking.current = active && trail.current.length > 3;
    if (!fixedCamera) {
      cameraCheck.current -= dt;
      if (cameraCheck.current <= 0) {
        cameraCheck.current = profile.checkInterval;
        const wanted = followCameraPose(pos, { ...cameraFollow.current, distance: profile.distance }, profile);
        cameraDestination.current.set(...wanted.position);
        rayOrigin.current.set(pos.x, profile.targetHeight, pos.z);
        obstructionDistance.current = cameraObstructionDistance(
          cameraRaycaster.current, rayOrigin.current, cameraDestination.current,
          profile.distance, cameraOccluders.current,
        );
      }
      cameraFollow.current = stepFollowCamera(cameraFollow.current, pos.yaw, orbit?.current ?? 0, dt, obstructionDistance.current, profile);
      const circling = intro && !getPrefs().reduceMotion;
      if (circling) introClock.current += dt; else introClock.current = 0;
      const pose = circling ? introCameraPose(pos, introClock.current)
        : cameraMode === 'first-person'
        ? firstPersonCameraPose(pos)
        : lookFollowPose(pos, cameraFollow.current.azimuth, cameraFollow.current.distance, profile);
      if (camera instanceof THREE.PerspectiveCamera) {
        const fov = cameraMode === 'first-person' ? 70 : ENTRANCE_CAMERA.fov;
        if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
      }
      cameraDestination.current.set(...pose.position);
      cameraAimDestination.current.set(...pose.target);
      if (!cameraInitialized.current) {
        camera.position.copy(cameraDestination.current);
        cameraAim.current.copy(cameraAimDestination.current);
        cameraInitialized.current = true;
      } else {
        camera.position.lerp(cameraDestination.current, cameraDampingAlpha(dt, CAMERA_POSITION_TIME_CONSTANT));
        cameraAim.current.lerp(cameraAimDestination.current, cameraDampingAlpha(dt, CAMERA_TARGET_TIME_CONSTANT));
      }
      if (cameraMode === 'first-person' && !intro) {
        const step = stepFirstPersonView(firstPerson.current, pos, dt);
        firstPerson.current = step.view;
        camera.position.set(...step.pose.position);
        cameraAim.current.set(...lookFirstPersonTarget(step.pose.position, step.view.yaw));
      } else firstPerson.current.ready = false;
      camera.lookAt(cameraAim.current);
    }
    if (active || timer.current === 0) {
      timer.current += dt;
      if (timer.current > 0.15) {
        timer.current = 0; onPosition({ ...pos }); onFarmerPosition?.({ x: farmerMotion.current.x, z: farmerMotion.current.z });
        const point = new THREE.Vector3(LIME_FARM_LABEL.x, LIME_FARM_LABEL.y, LIME_FARM_LABEL.z).project(camera);
        onFarmLabel?.({ x: (point.x + 1) * size.width / 2, y: (1 - point.y) * size.height / 2, visible: point.z > -1 && point.z < 1 && Math.abs(point.x) < 0.95 && Math.abs(point.y) < 0.85 && Math.hypot(pos.x - FARMER.x, pos.z - FARMER.z) < 15 });
      }
    }
  });
  const actors = showActors ? <>
    <group ref={player}><AnimatedPlayer walking={walking} harvest={harvest} dates={picked.length} limes={limes.length} forceAction={reviewAction} costume={reviewCostume} /></group>
    <group ref={companion}><NakhoolChibi3D walking={active && trail.current.length > 3} pose={picked.length >= 6 ? 'celebrate' : harvest && Date.now() / 1000 - harvest.at < 1.8 ? 'discover' : 'idle'} /></group>
    <FlyingFruit event={harvest} engine={engine} />
  </> : null;
  const landmarks = <>
    <OasisHeritageHouse />
    {/* The oasis is palms and dates only: Hasawi lemon, the farmer and the rice field live in the farms stage. */}
    <group position={[KANAR_TREE.x, 0, KANAR_TREE.z]}><Citrus3D seed={89} kanar fruitCount={16} /></group>
    <mesh position={[NAME_STONE.x, 0.25, NAME_STONE.z]} scale={[0.65, 0.4, 0.5]}><dodecahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#B39A70" roughness={1} /></mesh>
    <Fence />
  </>;
  const pilotLandmarks = <>
    <OasisHeritageHouse pilot={{ renderPalms: palms => <GrovePalms palms={palms} profile={graphics} /> }} />
    <group position={[KANAR_TREE.x, 0, KANAR_TREE.z]}><Citrus3D seed={89} kanar fruitCount={16} /></group>
    <mesh position={[NAME_STONE.x, 0.25, NAME_STONE.z]} scale={[0.65, 0.4, 0.5]}><dodecahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#B39A70" roughness={1} /></mesh>
    <Fence />
  </>;
  const harvestRings = HARVEST_PALMS.map((p, i) => <mesh key={`ring-${p.id}`} rotation={[-Math.PI / 2, 0, 0]} position={[p.x + 1, 0.03, p.z]} userData={{ noCast: true }}><ringGeometry args={[0.12, 0.18, 10]} /><meshBasicMaterial color={i < 2 ? '#C8A451' : '#A28B55'} /></mesh>);
  const bunchesFor = (id: string) => BUNCHES.filter(b => b.palm === id && !picked.includes(b.id));
  const pilotActors = showActors ? <>
    <group ref={player}>{viz ? <ToySaud3D walking={walking} costume={reviewCostume ?? costumeForLevel('oasis')} action={reviewAction ?? (harvest && Date.now() / 1000 - harvest.at < 1 ? 'harvest' : 'idle')} /> : <OasisSaud walking={walking} fallback={<AnimatedPlayer walking={walking} harvest={harvest} dates={picked.length} limes={limes.length} forceAction={reviewAction} costume={reviewCostume} />} />}</group>
    <group ref={companion}><OasisNakhool walking={companionWalking} fallback={<NakhoolChibi3D walking={active && trail.current.length > 3} pose={picked.length >= 6 ? 'celebrate' : harvest && Date.now() / 1000 - harvest.at < 1.8 ? 'discover' : 'idle'} />} /></group>
    <FlyingFruit event={harvest} engine={engine} />
  </> : null;
  if (upgrade || viz) return <>
    {/* One direction: neutral white daylight, painted sky with soft clouds, no colour grade.
        Colour comes from the materials themselves (see MATERIAL_COLOURS in OasisSurfaces).
        viz: filmic contrast, deeper sky and a stronger sun, so colours stay rich instead of pale. */}
    <color attach="background" args={[viz ? '#86B6E2' : '#8CC4F0']} />
    <fog attach="fog" args={viz ? ['#D6E2EC', 60, 160] : ['#DCEAF5', 50, 130]} />
    <RendererSetup profile={graphics} exposure={viz ? 1.0 : 1.0} neutral={!viz} environment={hdrSky ? null : 'oasis-day'} />
    {viz ? <RenderedLook smoothOnly /> : null}
    <SkyMood />
    <SceneClock wind={graphics.wind} />
    <QualityGovernor enabled={active} />
    <OasisSkyAndScatter profile={graphics} onSky={onSky} />
    <SkyDome preset="day" radius={60} sunAz={0.6} center={[0, 0, -10]} />
    <hemisphereLight args={viz ? ['#CFE2FF', '#B8A57E', 0.95] : ['#E8F1FF', '#E3DFD6', 1.45]} />
    <ambientLight color="#FFFFFF" intensity={viz ? 0.08 : 0.2} />
    <FollowSun focus={sunFocus} offset={[-8, 11, 6]} color={viz ? '#FFF1DC' : '#FFFAF2'} intensity={viz ? 3.8 : 3.0} profile={graphics} extent={17} />
    <directionalLight position={[8, 6, -6]} color="#FFFFFF" intensity={0.7} />
    <OasisGround profile={graphics} warm={viz} />
    <OrchardPathsPilot profile={graphics} warm={viz} />
    <PalmBasins profile={graphics} />
    <IrrigationChannel profile={graphics} environment={environmentActive(graphics)} />
    {[BRIDGE, ENTRANCE_BRIDGE].map((bridge, i) => <group key={i} position={[(CHANNEL.x0 + CHANNEL.x1) / 2, 0.16, (bridge.z0 + bridge.z1) / 2]}>
      <mesh receiveShadow><boxGeometry args={[1.65, 0.16, bridge.z1 - bridge.z0]} /><meshStandardMaterial color="#8E6E4A" roughness={0.9} /></mesh>
      {Array.from({ length: 7 }, (_, j) => <mesh key={j} position={[0, 0.09, (j / 6 - 0.5) * (bridge.z1 - bridge.z0 - 0.12)]}><boxGeometry args={[1.65, 0.025, 0.12]} /><meshStandardMaterial color={j % 2 ? '#A8875C' : '#B38F61'} roughness={0.85} /></mesh>)}
    </group>)}
    <OasisPalms profile={graphics} backdrop={viz ? grove : backdrop} />
    {HARVEST_PALMS.map(p => <group key={p.id} position={[p.x, 0, p.z]}>
      {bunchesFor(p.id).map(b => <React.Fragment key={b.id}>
        {heroPalmAvailable() ? null : <FruitStalk crown={palmCrownHeight(p.height)} angle={b.angle} y={b.y} />}
        <group position={[Math.sin(b.angle) * 0.6, b.y, Math.cos(b.angle) * 0.6]}><DateCluster kind={b.kind} stage={b.stage} /></group>
      </React.Fragment>)}
    </group>)}
    {harvestRings}
    {viz ? <><GrassField tufts={vegetation.tufts} /><Shrubs items={vegetation.shrubs} /></> : <GroundCover profile={graphics} />}
    {pilotLandmarks}
    {pilotActors}
    {extra}
  </>;
  return <>
    {rendered ? <RenderedLook /> : null}
    <SkyMood />
    <color attach="background" args={['#C7DEEF']} /><fog attach="fog" args={['#C7DEEF', 24, 66]} />
    <SkyDome preset="day" radius={60} sunAz={0.6} center={[0, 0, -10]} />
    <hemisphereLight args={pr ? ['#D9E4E2', '#6F7448', 1.55] : ['#FFF3DB', '#7A8253', 2]} />
    <directionalLight position={pr ? [-8, 11, 6] : [-7, 14, 5]} intensity={pr ? 2.7 : 2.3} color={pr ? '#FFE6C2' : '#FFE4B0'} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-16} shadow-camera-right={16} shadow-camera-top={14} shadow-camera-bottom={-24} shadow-normalBias={0.08} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.025, -10]} receiveShadow><planeGeometry args={[100, 100]} /><meshStandardMaterial map={sand} roughness={1} /></mesh>
    <OrchardPaths />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(CHANNEL.x0 + CHANNEL.x1) / 2, 0.01, -10]}><planeGeometry args={[CHANNEL.x1 - CHANNEL.x0, 40]} /><meshStandardMaterial color={pr ? '#5C978E' : '#6BABA1'} metalness={0.15} roughness={pr ? 0.16 : 0.22} /></mesh>
    {[CHANNEL.x0 - 0.12, CHANNEL.x1 + 0.12].map(x => <mesh key={x} position={[x, 0.05, -10]}><boxGeometry args={[0.2, 0.18, 40]} /><meshStandardMaterial color={pr ? '#A9946C' : '#B9A57D'} roughness={1} /></mesh>)}
    {[BRIDGE, ENTRANCE_BRIDGE].map((bridge, i) => <group key={i} position={[(CHANNEL.x0 + CHANNEL.x1) / 2, 0.16, (bridge.z0 + bridge.z1) / 2]}>
      <mesh receiveShadow><boxGeometry args={[1.65, 0.16, bridge.z1 - bridge.z0]} /><meshStandardMaterial color="#9A7851" /></mesh>
      {Array.from({ length: 7 }, (_, j) => <mesh key={j} position={[0, 0.09, (j / 6 - 0.5) * (bridge.z1 - bridge.z0 - 0.12)]}><boxGeometry args={[1.65, 0.025, 0.12]} /><meshStandardMaterial color="#B79462" /></mesh>)}
    </group>)}
    {HARVEST_PALMS.map(p => <group key={p.id} position={[p.x, 0, p.z]}>
      <Palm3D height={p.height} seed={p.rot} sway lush />
      {bunchesFor(p.id).map(b => <group key={b.id} position={[Math.sin(b.angle) * 0.6, b.y, Math.cos(b.angle) * 0.6]}><DateCluster kind={b.kind} stage={b.stage} /></group>)}
    </group>)}
    {harvestRings}
    {backdrop.map((p, i) => <group key={i} position={[p.x, 0, p.z]}><Palm3D height={p.h} seed={i} sway lush /></group>)}
    {DECORATIVE_PALMS.map((p, i) => <group key={`shade-${i}`} position={[p.x, 0, p.z]}><Palm3D height={p.height} seed={i * 0.8} sway lush /></group>)}
    {landmarks}
    {actors}
    {extra}
  </>;
}

/** Al-Asfar lake with the animated water finish of the pilot. */
function LakeWithRipples({ profile }: { profile: GraphicsProfile }) {
  const water = useWaterMaterial(profile, [0.25, 0.25], '#4E8F86', environmentActive(profile));
  return <AlAsfarLake3D waterMaterial={water} mounds={<LakeDunes profile={profile} />} />;
}

/** Fruit stalk (العرجون) from the crown down to a gameplay date bunch, so bunches no longer float. */
function FruitStalk({ crown, angle, y }: { crown: number; angle: number; y: number }) {
  const geometry = useMemo(() => {
    const dx = Math.sin(angle), dz = Math.cos(angle);
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(dx * 0.14, crown - 0.05, dz * 0.14),
      new THREE.Vector3(dx * 0.62, crown - 0.15, dz * 0.62),
      new THREE.Vector3(dx * 0.6, y + 0.34, dz * 0.6),
    );
    return new THREE.TubeGeometry(curve, 10, 0.024, 5, false);
  }, [crown, angle, y]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry} castShadow><meshStandardMaterial color="#C49A4A" roughness={0.8} /></mesh>;
}

function AnimatedFarmer({ motion }: { motion: React.RefObject<FarmerMotion> }) {
  const fruit = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!fruit.current) return;
    const t = (clock.elapsedTime % 2.5) / 2.5;
    fruit.current.visible = motion.current.action === 'harvest' && t > 0.3;
    fruit.current.position.set(0.27 * (1 - t), 1.5 - t * 0.55, 0.46 - t * 0.1);
  });
  return <group><Npc3D kind="farmer" walking={motion.current.action === 'walk'} action={motion.current.action === 'harvest' ? 'harvest' : motion.current.action === 'talk' ? 'talk' : 'idle'} />
    <mesh ref={fruit}><sphereGeometry args={[0.09, 10, 8]} /><meshStandardMaterial color="#78AA3E" roughness={0.55} /></mesh>
  </group>;
}

function OrchardPaths() {
  const segments = [
    [-0.6, 7.8, -0.6, 3.8, 1.8], [-0.6, 3.8, -3.4, 2.6, 1.5],
    [-0.6, 3.8, 2.5, 4.0, 1.7], [3.8, 4.0, 6.4, 3.3, 1.65],
    [6.4, 3.3, 7.4, -2.8, 1.5], [7.4, -2.8, 7.5, -8.5, 1.45],
  ];
  return <group>{segments.map(([x1, z1, x2, z2, width], i) => <mesh key={i} position={[(x1 + x2) / 2, -0.008, (z1 + z2) / 2]} rotation={[0, Math.atan2(x2 - x1, z2 - z1), 0]} receiveShadow>
    <boxGeometry args={[width, 0.02, Math.hypot(x2 - x1, z2 - z1) + 0.4]} /><meshStandardMaterial color="#DCC9A5" roughness={1} />
  </mesh>)}</group>;
}

function AnimatedPlayer({ walking, harvest, dates, limes, forceAction, costume }: { walking: React.RefObject<boolean>; harvest: OasisSceneProps['harvest']; dates: number; limes: number; forceAction?: 'harvest' | 'wave'; costume?: PlayerCostumeKey }) {
  // The small UI heartbeat updates walking props; all articulation itself runs in useFrame.
  return <Saud3D costume={costume ?? costumeForLevel('oasis')} walking={walking.current} action={forceAction ?? (harvest && Date.now() / 1000 - harvest.at < 1 ? 'harvest' : 'idle')} dates={dates} limes={limes} />;
}

function FlyingFruit({ event, engine }: { event: OasisSceneProps['harvest']; engine: OasisSceneProps['engine'] }) {
  const mesh = useRef<THREE.Mesh>(null);
  useFrame(() => {
    if (!mesh.current || !event) return;
    const t = Math.min(1, (Date.now() / 1000 - event.at) / 0.9);
    mesh.current.visible = t < 1;
    const p = engine.current, side = event.kind === 'lime' ? 0.38 : -0.38;
    const toX = p.x + Math.cos(p.yaw) * side + Math.sin(p.yaw) * 0.05;
    const toZ = p.z - Math.sin(p.yaw) * side + Math.cos(p.yaw) * 0.05;
    mesh.current.position.set(
      THREE.MathUtils.lerp(event.source.x, toX, t),
      THREE.MathUtils.lerp(event.source.y, 0.72, t) + Math.sin(t * Math.PI) * 0.3,
      THREE.MathUtils.lerp(event.source.z, toZ, t),
    );
    mesh.current.scale.setScalar(event.kind === 'lime' ? 0.09 : 0.07);
  });
  return <mesh ref={mesh} visible={false}><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color={event?.kind === 'lime' ? '#608B2E' : '#985522'} /></mesh>;
}

function Fence() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const obj = new THREE.Object3D();
    for (let i = 0; i < 86; i++) {
      obj.position.set(16.6, 0.6, -61 + i * 0.73); obj.scale.set(0.06, 1.2, 0.06); obj.updateMatrix(); mesh.current?.setMatrixAt(i, obj.matrix);
    }
    for (let i = 0; i < 18; i++) {
      obj.position.set(8.2 + i * 0.48, 0.6, 1.8); obj.updateMatrix(); mesh.current?.setMatrixAt(i + 86, obj.matrix);
    }
    if (mesh.current) mesh.current.instanceMatrix.needsUpdate = true;
  }, []);
  return <instancedMesh ref={mesh} args={[undefined, undefined, 104]}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#9A8156" roughness={1} /></instancedMesh>;
}
