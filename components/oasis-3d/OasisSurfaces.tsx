import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
// @ts-ignore plain JS module from the environments pack
import { grass as grassTexture } from '@/environments/src/core/textures.js';
import { useFrame } from './runtime';
import { GraphicsProfile } from '@/constants/graphicsQuality';
import { BRIDGE, CHANNEL, DECORATIVE_PALMS, ENTRANCE_BRIDGE, HARVEST_PALMS, LAKE_CENTER, LAKE_TRAIL, NAME_STONE, mulberry32 } from '@/constants/oasisWorld';
import { surfaceTextures, withRepeat, worldNoise } from '@/components/rendering/proceduralTextures';
import { SCENE_TIME, WIND_STRENGTH } from '@/components/rendering/SceneRendering';
import { ENVIRONMENT_ASSETS } from '@/assets/environment';
import { LoadedTextureSet, useTextureSet } from '@/components/assets/loaders';

/**
 * Ground, paths, water and ground cover of the oasis pilot (Stage 1).
 * Purely visual: nothing here has a collider or changes where the player can walk.
 */

/** Footpaths through the grove: [x1, z1, x2, z2, width]. Shared with the ground-cover placement. */
export const ORCHARD_PATH_SEGMENTS: [number, number, number, number, number][] = [
  [-0.6, 7.8, -0.6, 3.8, 1.8], [-0.6, 3.8, -3.4, 2.6, 1.5],
  [-0.6, 3.8, 2.5, 4.0, 1.7], [3.8, 4.0, 6.4, 3.3, 1.65],
  [6.4, 3.3, 7.4, -2.8, 1.5], [7.4, -2.8, 7.5, -8.5, 1.45],
];

function distanceToSegment(px: number, pz: number, x1: number, z1: number, x2: number, z2: number) {
  const dx = x2 - x1, dz = z2 - z1, len2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / len2));
  return Math.hypot(px - (x1 + dx * t), pz - (z1 + dz * t));
}

function onPath(x: number, z: number, margin: number) {
  if (ORCHARD_PATH_SEGMENTS.some(([x1, z1, x2, z2, w]) => distanceToSegment(x, z, x1, z1, x2, z2) < w / 2 + margin)) return true;
  for (let i = 1; i < LAKE_TRAIL.length; i++) {
    const a = LAKE_TRAIL[i - 1], b = LAKE_TRAIL[i];
    if (distanceToSegment(x, z, a.x, a.z, b.x, b.z) < 0.95 + margin) return true;
  }
  return false;
}

const srgb = (hex: string) => new THREE.Color(hex);

/* ---------------- ground ---------------- */

/**
 * Sand ground with a PBR texture set and broad vertex-colour variation: darker irrigated earth
 * under the palms and along the channel, damp shore at the lake, drier pale sand at the edges.
 * The variation breaks up the visible repetition of the tiled texture.
 */
export function OasisGround({ profile, warm = false }: { profile: GraphicsProfile; warm?: boolean }) {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(200, 200, 120, 120);
    const pos = g.getAttribute('position'), colors = new Float32Array(pos.count * 3);
    const dry = srgb(warm ? '#E2C48E' : '#FFF9F0'), damp = srgb(warm ? '#93714A' : '#9C8468'), green = srgb(warm ? '#A3A062' : '#B9B485'), c = new THREE.Color();
    const palms = [...HARVEST_PALMS, ...DECORATIVE_PALMS];
    for (let i = 0; i < pos.count; i++) {
      // Plane is rotated -90° about x and moved to z = -10: local y maps to world -z.
      const wx = pos.getX(i), wz = -10 - pos.getY(i);
      let moist = 0;
      for (const p of palms) moist = Math.max(moist, Math.exp(-((wx - p.x) ** 2 + (wz - p.z) ** 2) / (2 * 1.7 * 1.7)) * 0.75);
      if (wz > CHANNEL.z0 - 1 && wz < CHANNEL.z1) {
        const d = wx < CHANNEL.x0 ? CHANNEL.x0 - wx : wx > CHANNEL.x1 ? wx - CHANNEL.x1 : 0;
        moist = Math.max(moist, Math.exp(-(d * d) / (2 * 1.1 * 1.1)));
      }
      const lake = Math.hypot((wx - LAKE_CENTER.x) / 11.5, (wz - LAKE_CENTER.z) / 9);
      void lake;
      const macro = worldNoise(wx * 0.09, wz * 0.09, 7) * 0.65 + worldNoise(wx * 0.31, wz * 0.31, 9) * 0.35;
      c.copy(dry).multiplyScalar(0.9 + macro * 0.14);
      c.lerp(damp, moist * 0.6);
      c.lerp(green, Math.max(0, moist - 0.55) * 0.5 * macro);
      colors.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return g;
  }, [warm]);
  // Photoscanned sand (Poly Haven, CC0) when bundled; the procedural set otherwise.
  // warm (the realistic look): the grove floor is grass; paths stay sandy earth
  const scanned = useTextureSet(warm ? ENVIRONMENT_ASSETS.ground_grass : ENVIRONMENT_ASSETS.ground_sand, warm ? 42 : 25, profile.anisotropy);
  const material = useMemo(() => {
    // Scanned sand averages #90857A: neutral but dark, so it gets an albedo gain, not a tint.
    if (scanned?.map) return scannedMaterial(scanned, { normalScale: 0.8, gain: warm ? GRASS_GAIN : SAND_GAIN });
    // the grove floor is grass even before (or without) the scanned set: never fall back to sand there
    if (warm) { const t = grassTexture(profile.textureSize >= 1024 ? 512 : 256); t.repeat.set(26, 26); return new THREE.MeshStandardMaterial({ map: t, roughness: 1, metalness: 0 }); }
    const set = surfaceTextures('sand', profile.textureSize);
    return new THREE.MeshStandardMaterial({
      vertexColors: true, map: withRepeat(set.map, 16), normalMap: withRepeat(set.normalMap, 16),
      roughnessMap: withRepeat(set.roughnessMap, 16), normalScale: new THREE.Vector2(0.8, 0.8), roughness: 1, metalness: 0,
    });
  }, [profile.textureSize, scanned, warm]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => { if (!scanned) disposeMaterial(material); else material.dispose(); }, [material, scanned]);
  return <mesh geometry={geometry} material={material} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.025, -10]} receiveShadow userData={{ noCast: true }} />;
}

/** Material over a loaded scanned set. The textures belong to useTextureSet, which disposes them. */
function scannedMaterial(set: LoadedTextureSet, opts: { vertexColors?: boolean; tint?: string; normalScale?: number; gain?: [number, number, number] }) {
  const m = new THREE.MeshStandardMaterial({
    vertexColors: !!opts.vertexColors, color: opts.tint ?? '#FFFFFF',
    map: set.map ?? null, normalMap: set.normalMap ?? null, roughnessMap: set.roughnessMap ?? null,
    normalScale: new THREE.Vector2(opts.normalScale ?? 1, opts.normalScale ?? 1), roughness: 1, metalness: 0,
  });
  if (opts.gain) applyAlbedoGain(m, opts.gain);
  return m;
}

/**
 * Per-material albedo gain (linear RGB). A scanned photo can be darker than the target surface,
 * and a colour tint can only darken; this lifts the base colour of this one material, keeping the
 * texture's detail. Values are derived from measured texture averages (see comments at call sites).
 */
export function applyAlbedoGain(m: THREE.MeshStandardMaterial, gain: [number, number, number]) {
  const g = gain.map(v => v.toFixed(3)).join(', ');
  m.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',
      `#include <map_fragment>\n  diffuseColor.rgb = min( diffuseColor.rgb * vec3( ${g} ), vec3( 0.9 ) );`);
  };
  m.customProgramCacheKey = () => `hajar-albedo-gain-${g}`;
}

/** Measured: sand scan averages linear (0.283, 0.237, 0.196); target creamy beige #EADBC0. */
const SAND_GAIN: [number, number, number] = [2.75, 2.8, 2.55];
/** Paths use the same sand scan, a little warmer and darker so they read as packed earth. */
const PATH_GAIN: [number, number, number] = [2.35, 2.2, 1.85];
/** Golden Al-Ahsa sand (#D9B57E) and packed earth (#C9A26E) for the walkthrough look. */
// Measured for Poly Haven sand_03 (linear avg 0.152, 0.117, 0.076): natural sand #D6BC8F, packed earth #C9A26E.
const WARM_SAND_GAIN: [number, number, number] = [4.42, 4.3, 3.64];
/** Grass floor (linear avg 0.082, 0.100, 0.019): lifted to a living, sunlit green. */
const GRASS_GAIN: [number, number, number] = [1.75, 2.0, 1.7];
const WARM_PATH_GAIN: [number, number, number] = [3.85, 3.04, 2.1];

function disposeMaterial(m: THREE.MeshStandardMaterial) {
  m.map?.dispose(); m.normalMap?.dispose(); m.roughnessMap?.dispose(); m.dispose();
}

function useSurfaceMaterial(kind: 'path' | 'soil' | 'mud', size: number, repeat: number, tint = '#FFFFFF', warm = false) {
  const scanned = useTextureSet(kind === 'path' ? (warm ? ENVIRONMENT_ASSETS.ground_sand_real : ENVIRONMENT_ASSETS.ground_sand) : ENVIRONMENT_ASSETS.ground_soil, repeat);
  const material = useMemo(() => {
    // The gravel scan averages #926E4C (orange, too dark): paths use the sand scan with their own gain.
    if (scanned?.map) return kind === 'path' ? scannedMaterial(scanned, { gain: warm ? WARM_PATH_GAIN : PATH_GAIN }) : scannedMaterial(scanned, { tint: kind === 'mud' ? '#D8D8D8' : tint });
    // Paths, soil and mud cover small areas: 256 px is enough, and keeps scene start-up quick.
    const set = surfaceTextures(kind, Math.min(256, size));
    return new THREE.MeshStandardMaterial({
      color: tint, map: withRepeat(set.map, repeat), normalMap: withRepeat(set.normalMap, repeat),
      roughnessMap: withRepeat(set.roughnessMap, repeat), roughness: 1, metalness: 0,
    });
  }, [kind, size, repeat, tint, scanned, warm]);
  useEffect(() => () => { if (!scanned) disposeMaterial(material); else material.dispose(); }, [material, scanned]);
  return material;
}

/** Packed-earth footpaths (same layout as before, now textured). */
export function OrchardPathsPilot({ profile, warm = false }: { profile: GraphicsProfile; warm?: boolean }) {
  const material = useSurfaceMaterial('path', profile.textureSize, 1, '#FFFFFF', warm);
  return <group>{ORCHARD_PATH_SEGMENTS.map(([x1, z1, x2, z2, width], i) => {
    const length = Math.hypot(x2 - x1, z2 - z1) + 0.4;
    return <mesh key={i} position={[(x1 + x2) / 2, -0.008, (z1 + z2) / 2]} rotation={[0, Math.atan2(x2 - x1, z2 - z1), 0]} receiveShadow userData={{ noCast: true }}>
      <boxGeometry args={[width, 0.02, length]} onUpdate={g => scaleBoxTopUv(g, width / 2.5, length / 2.5)} />
      <primitive object={material} attach="material" />
    </mesh>;
  })}</group>;
}

/** Give a box's faces texture coordinates in metres instead of 0..1, so tiles keep their size. */
function scaleBoxTopUv(g: THREE.BufferGeometry, su: number, sv: number) {
  const uv = g.getAttribute('uv');
  if (!uv || g.userData.uvScaled) return;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  uv.needsUpdate = true;
  g.userData.uvScaled = true;
}

/* ---------------- water ---------------- */

/** Water with a scrolling ripple normal map; reflects the sky when environment lighting is on. */
export function useWaterMaterial(profile: GraphicsProfile, repeat: [number, number], color: string, environment: boolean) {
  const material = useMemo(() => {
    const normal = withRepeat(surfaceTextures('water', Math.min(256, profile.textureSize)).normalMap, repeat[0], repeat[1]);
    return new THREE.MeshPhysicalMaterial({
      color, normalMap: normal, normalScale: new THREE.Vector2(0.35, 0.35),
      // With a sky to reflect, water is glossy; without one, keep the original satin finish.
      roughness: environment ? 0.07 : 0.2, metalness: environment ? 0 : 0.15,
      clearcoat: environment ? 0.8 : 0.35, clearcoatRoughness: environment ? 0.06 : 0.24,
    });
  }, [profile.textureSize, repeat[0], repeat[1], color, environment]);
  useEffect(() => () => { material.normalMap?.dispose(); material.dispose(); }, [material]);
  useFrame((_, delta) => {
    if (!profile.animateWater || !material.normalMap) return;
    const dt = Math.min(delta, 0.1);
    material.normalMap.offset.x += dt * 0.011;
    material.normalMap.offset.y -= dt * 0.024;
  });
  return material;
}

/** Irrigation channel: flowing water between muddy banks. */
export function IrrigationChannel({ profile, environment }: { profile: GraphicsProfile; environment: boolean }) {
  const width = CHANNEL.x1 - CHANNEL.x0, length = 40;
  const water = useWaterMaterial(profile, [width / 2, length / 2], '#4E8F86', environment);
  const banks = useSurfaceMaterial('mud', profile.textureSize, 1);
  return <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(CHANNEL.x0 + CHANNEL.x1) / 2, 0.01, -10]} receiveShadow userData={{ noCast: true }}>
      <planeGeometry args={[width, length]} />
      <primitive object={water} attach="material" />
    </mesh>
    {[CHANNEL.x0 - 0.12, CHANNEL.x1 + 0.12].map(x => <mesh key={x} position={[x, 0.05, -10]} receiveShadow>
      <boxGeometry args={[0.24, 0.18, length]} onUpdate={g => scaleBoxTopUv(g, 0.3, length / 2)} />
      <primitive object={banks} attach="material" />
    </mesh>)}
  </group>;
}

/* ---------------- irrigation basins ---------------- */

/** Raised earth basin (حوض) around each harvest palm, as in Al-Ahsa farms; two draw calls for all. */
export function PalmBasins({ profile }: { profile: GraphicsProfile }) {
  const soil = useSurfaceMaterial('soil', profile.textureSize, 1);
  const wet = useSurfaceMaterial('mud', profile.textureSize, 1, '#D8CCBC');
  const ring = useMemo(() => new THREE.TorusGeometry(0.7, 0.075, 6, 28), []);
  const disc = useMemo(() => new THREE.CircleGeometry(0.66, 28), []);
  useEffect(() => () => { ring.dispose(); disc.dispose(); }, [ring, disc]);
  const rings = React.useRef<THREE.InstancedMesh>(null), discs = React.useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const o = new THREE.Object3D();
    HARVEST_PALMS.forEach((p, i) => {
      o.position.set(p.x, 0.012, p.z); o.rotation.set(-Math.PI / 2, 0, p.rot); o.scale.set(1, 1, 0.55); o.updateMatrix();
      rings.current?.setMatrixAt(i, o.matrix);
      o.position.y = 0.006; o.scale.set(1, 1, 1); o.updateMatrix();
      discs.current?.setMatrixAt(i, o.matrix);
    });
    if (rings.current) rings.current.instanceMatrix.needsUpdate = true;
    if (discs.current) discs.current.instanceMatrix.needsUpdate = true;
    // Re-run when a tier change rebuilds the instanced meshes with new materials.
  }, [soil, wet, ring, disc]);
  return <group userData={{ noCast: true }}>
    <instancedMesh ref={rings} args={[ring, soil, HARVEST_PALMS.length]} receiveShadow userData={{ noCast: true, cameraIgnore: true }} />
    <instancedMesh ref={discs} args={[disc, wet, HARVEST_PALMS.length]} receiveShadow userData={{ noCast: true, cameraIgnore: true }} />
  </group>;
}

/* ---------------- ground cover ---------------- */

function tuftGeometry() {
  const P: number[] = [], C: number[] = [], S: number[] = [];
  const root = srgb('#4E6532'), tipA = srgb('#98A35C'), tipB = srgb('#B7AE6E');
  const blades = 7;
  for (let b = 0; b < blades; b++) {
    const a = (b / blades) * Math.PI * 2 + (b % 2) * 0.4;
    const h = 0.22 + (b % 3) * 0.07, lean = 0.08 + (b % 2) * 0.05, w = 0.022;
    const dx = Math.sin(a), dz = Math.cos(a), sx = Math.cos(a), sz = -Math.sin(a);
    const tip = b % 3 === 0 ? tipB : tipA;
    P.push(-sx * w, 0, -sz * w, sx * w, 0, sz * w, dx * lean, h, dz * lean);
    C.push(root.r, root.g, root.b, root.r, root.g, root.b, tip.r, tip.g, tip.b);
    S.push(0, 0, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute('aSway', new THREE.Float32BufferAttribute(S, 1));
  g.computeVertexNormals();
  return g;
}

function grassMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85, metalness: 0 });
  m.onBeforeCompile = shader => {
    shader.uniforms.uTime = SCENE_TIME;
    shader.uniforms.uWind = WIND_STRENGTH;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aSway;\nuniform float uTime;\nuniform float uWind;')
      .replace('#include <begin_vertex>', [
        '#include <begin_vertex>',
        '#ifdef USE_INSTANCING',
        'vec3 hajarRoot = instanceMatrix[3].xyz;',
        '#else',
        'vec3 hajarRoot = modelMatrix[3].xyz;',
        '#endif',
        'float hajarWave = sin(uTime * 1.7 + hajarRoot.x * 0.8 + hajarRoot.z * 0.6);',
        'transformed.x += hajarWave * 0.035 * aSway * uWind;',
        'transformed.z += cos(uTime * 1.3 + hajarRoot.z * 0.7) * 0.025 * aSway * uWind;',
      ].join('\n'));
  };
  m.customProgramCacheKey = () => 'hajar-grass-wind-v1';
  return m;
}

/**
 * Low grass tufts on the channel banks, around palm basins and along the lake shore.
 * One instanced draw call; the amount follows the graphics tier (none on Low).
 * Kept off footpaths and away from interaction markers and the name stone.
 */
export function GroundCover({ profile }: { profile: GraphicsProfile }) {
  const count = Math.round(900 * profile.groundCover);
  const geometry = useMemo(tuftGeometry, []);
  const material = useMemo(grassMaterial, []);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  const transforms = useMemo(() => {
    const rand = mulberry32(4242), out: THREE.Matrix4[] = [], o = new THREE.Object3D();
    const markers = HARVEST_PALMS.map(p => ({ x: p.x + 1, z: p.z }));
    const inWater = (x: number, z: number) => x > CHANNEL.x0 - 0.3 && x < CHANNEL.x1 + 0.3 && z > CHANNEL.z0 && z < CHANNEL.z1;
    const clear = (x: number, z: number) => !inWater(x, z)
      && !onPath(x, z, 0.25)
      && !markers.some(m => Math.hypot(x - m.x, z - m.z) < 0.5)
      && Math.hypot(x - NAME_STONE.x, z - NAME_STONE.z) > 1.1
      && !(Math.abs(x - (CHANNEL.x0 + CHANNEL.x1) / 2) < 2 && [BRIDGE, ENTRANCE_BRIDGE].some(b => z > b.z0 - 0.7 && z < b.z1 + 0.7));
    const place = (x: number, z: number) => {
      if (out.length >= count || !clear(x, z)) return;
      o.position.set(x, 0, z); o.rotation.set(0, rand() * Math.PI * 2, 0); o.scale.setScalar(0.7 + rand() * 0.7); o.updateMatrix();
      out.push(o.matrix.clone());
    };
    let guard = 0;
    while (out.length < count && guard++ < count * 6) {
      const pick = rand();
      if (pick < 0.4) {
        const z = CHANNEL.z0 + 1 + rand() * (CHANNEL.z1 - CHANNEL.z0 - 2);
        place(rand() < 0.5 ? CHANNEL.x0 - 0.35 - rand() * 1.1 : CHANNEL.x1 + 0.35 + rand() * 1.1, z);
      } else if (pick < 0.75) {
        const palms = [...HARVEST_PALMS, ...DECORATIVE_PALMS], p = palms[Math.floor(rand() * palms.length)];
        const a = rand() * Math.PI * 2, r = 0.85 + rand() * 0.9;
        place(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r);
      }
    }
    return out;
  }, [count]);
  // Poly Haven's grass is a 1.6M-triangle field patch, not a tuft, so it is not used here: the
  // light procedural tufts stay (measured: 17.7M triangles in view with the patch instanced).
  const mesh = React.useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    if (!mesh.current) return;
    transforms.forEach((m, i) => mesh.current?.setMatrixAt(i, m));
    mesh.current.count = transforms.length;
    mesh.current.instanceMatrix.needsUpdate = true;
  }, [transforms]);
  if (count <= 0) return null;
  return <instancedMesh key={count} ref={mesh} args={[geometry, material, Math.max(1, count)]} receiveShadow frustumCulled={false} userData={{ noCast: true, cameraIgnore: true }} />;
}

/* ---------------- sculpted sand dunes (lake shore) ---------------- */

/** The four lake-shore mounds of AlAsfarLake3D (same footprint as their colliders), in lake-local metres. */
const LAKE_DUNES: { x: number; z: number; rx: number; rz: number; h: number; rot: number }[] = [
  { x: -11.2, z: -0.3, rx: 5.6, rz: 8.6, h: 1.5, rot: 0.1 },
  { x: 14.5, z: 0.2, rx: 5.2, rz: 8.2, h: 1.55, rot: -0.08 },
  { x: -0.5, z: 9.6, rx: 10.8, rz: 3.4, h: 0.92, rot: 0.04 },
  { x: -0.4, z: -9.0, rx: 10.0, rz: 3.7, h: 1.35, rot: -0.05 },
];

function duneGeometry(rx: number, rz: number, h: number, seed: number) {
  const g = new THREE.PlaneGeometry(rx * 2.4, rz * 2.4, 48, 48);
  g.rotateX(-Math.PI / 2);
  const pos = g.getAttribute('position'), uv = g.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const d = Math.hypot(x / rx, z / rz);
    // Soft wind-shaped dune: smooth falloff, steeper lee side, low-frequency undulation.
    const fall = Math.max(0, 1 - d);
    const body = fall * fall * (3 - 2 * fall);
    const lee = 1 + 0.25 * Math.tanh(x / rx * 2);
    const ripple = (worldNoise(x * 0.35 + seed, z * 0.35, 31) - 0.5) * 0.35 + (worldNoise(x * 1.3, z * 1.3 + seed, 37) - 0.5) * 0.08;
    pos.setY(i, Math.max(0, h * body * lee + ripple * body));
    uv.setXY(i, x / 4, z / 4);
  }
  g.computeVertexNormals();
  return g;
}

/** Sculpted sand dunes with the scanned sand texture, replacing the ellipsoid mounds at the lake. */
export function LakeDunes({ profile }: { profile: GraphicsProfile }) {
  const scanned = useTextureSet(ENVIRONMENT_ASSETS.ground_sand, 1, profile.anisotropy);
  const geometries = useMemo(() => LAKE_DUNES.map((d, i) => duneGeometry(d.rx, d.rz, d.h, i * 7.1)), []);
  useEffect(() => () => geometries.forEach(g => g.dispose()), [geometries]);
  const material = useMemo(() => (scanned?.map
    ? scannedMaterial(scanned, { gain: SAND_GAIN })
    : new THREE.MeshStandardMaterial({ color: '#D8BC8A', roughness: 1 })), [scanned]);
  useEffect(() => () => material.dispose(), [material]);
  return <>{LAKE_DUNES.map((d, i) => <mesh key={i} geometry={geometries[i]} material={material} position={[d.x, -0.02, d.z]} rotation={[0, d.rot, 0]} castShadow receiveShadow />)}</>;
}

/** A real-grass ground sheet (same scanned grass as the oasis floor) for other stages' open ground. */
export function GrassGround({ size = [140, 140], position = [0, 0.003, -10], repeat = 46 }: { size?: [number, number]; position?: [number, number, number]; repeat?: number }) {
  const set = useTextureSet(ENVIRONMENT_ASSETS.ground_grass, repeat, 4);
  const mat = useMemo(() => { if (set?.map) return scannedMaterial(set, { normalScale: 0.8, gain: GRASS_GAIN }); const t = grassTexture(256); t.repeat.set(size[0] / 4, size[1] / 4); return new THREE.MeshStandardMaterial({ map: t, roughness: 1 }); }, [set, size[0], size[1]]);
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={position} receiveShadow material={mat}><planeGeometry args={size} /></mesh>;
}
