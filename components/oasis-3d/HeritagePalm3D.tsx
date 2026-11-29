import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from './runtime';
import { mulberry32 } from '@/constants/oasisWorld';
import { GraphicsProfile } from '@/constants/graphicsQuality';
import { Kit } from '@/components/adventure-3d/Architecture';
import { onSurfacesReleased, surfaceTextures, withRepeat } from '@/components/rendering/proceduralTextures';
import { SCENE_TIME, WIND_STRENGTH } from '@/components/rendering/SceneRendering';

/**
 * Upgraded date palm (نخلة) for the oasis pilot.
 *
 * Replaces the stacked-block trunk and nine flat paddle fronds of Palm3D with:
 * - a smooth tapered trunk with a flared base and the staggered cut frond bases (الكرب) of a
 *   farmed date palm, from a procedural bark texture with a normal map;
 * - a crown of pinnate fronds in three layers (young upright heart, mature arching, old drooping),
 *   each frond a rachis with folded V-shaped leaflets, in the muted grey-green of date palms;
 * - leaflet flutter in the vertex shader (one shared material, GPU only) plus a slow crown sway;
 * - optional hanging date bunches (عذوق) for decorative palms.
 *
 * Geometry and materials are cached and shared by every palm; each palm is 3–4 draw calls
 * (the old palm was about 10). Heights match Palm3D exactly, so gameplay date bunches,
 * colliders and interaction points are unchanged.
 */

/** Crown height of Palm3D for the same `height`, kept identical so bunches still hang below the crown. */
export function palmCrownHeight(height: number) {
  const seg = 0.42;
  return Math.max(4, Math.round(height / seg)) * seg;
}

/* ---------------- caches ---------------- */

const trunks = new Map<string, THREE.BufferGeometry>();
const crowns = new Map<string, THREE.BufferGeometry>();
const bunches = new Map<string, THREE.BufferGeometry>();
const materials = new Map<string, THREE.Material>();
let contactGeometry: THREE.CircleGeometry | null = null;
let contactTexture: THREE.DataTexture | null = null;

onSurfacesReleased(() => {
  [trunks, crowns, bunches].forEach(map => { map.forEach(g => g.dispose()); map.clear(); });
  materials.forEach(m => m.dispose()); materials.clear();
  contactGeometry?.dispose(); contactGeometry = null;
  contactTexture?.dispose(); contactTexture = null;
});

const lerp = (range: [number, number], t: number) => range[0] + (range[1] - range[0]) * t;

/** Concatenate geometries as one non-indexed geometry (position, normal, uv). */
function mergeNonIndexed(parts: THREE.BufferGeometry[]) {
  const flat = parts.map(p => (p.index ? p.toNonIndexed() : p));
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv'] as const) {
    const itemSize = name === 'uv' ? 2 : 3;
    const total = flat.reduce((n, g) => n + g.getAttribute(name).count * itemSize, 0);
    const data = new Float32Array(total);
    let offset = 0;
    for (const g of flat) { const a = g.getAttribute(name).array as Float32Array; data.set(a, offset); offset += a.length; }
    out.setAttribute(name, new THREE.BufferAttribute(data, itemSize));
  }
  parts.forEach(p => p.dispose());
  flat.forEach(p => p.dispose());
  return out;
}

function trunkGeometry(top: number, lean: number, seed: number) {
  const key = `${top.toFixed(2)}:${lean.toFixed(3)}:${Math.round(seed * 10) % 7}`;
  const hit = trunks.get(key);
  if (hit) return hit;
  const radial = 14, rows = Math.max(12, Math.round(top / 0.1));
  const trunk = new THREE.CylinderGeometry(0.2, 0.3, top, radial, rows, true);
  trunk.translate(0, top / 2, 0);
  const pos = trunk.getAttribute('position'), uv = trunk.getAttribute('uv');
  const phase = (Math.round(seed * 10) % 7) * 0.9;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const t = y / top, angle = Math.atan2(z, x);
    const flare = 1 + 0.4 * Math.pow(Math.max(0, 1 - y / 0.55), 2);
    // Raised rings where the old frond bases were cut, offset row by row like the bark texture.
    const ring = 1 + 0.05 * Math.abs(Math.sin(Math.PI * y / 0.14 + angle * 2 + phase));
    const s = flare * ring;
    const bend = lean * t * t;
    pos.setXYZ(i, x * s + bend, y, z * s + bend * 0.35);
    uv.setY(i, y / 0.84);
  }
  trunk.computeVertexNormals();
  // Fibrous collar of young frond bases (الليف) where the crown starts.
  const collar = new THREE.CylinderGeometry(0.17, 0.27, 0.42, radial, 3, true);
  collar.translate(lean, top - 0.12, lean * 0.35);
  const geometry = mergeNonIndexed([trunk, collar]);
  trunks.set(key, geometry);
  return geometry;
}

type Tier = { share: number; elev: [number, number]; len: [number, number]; droop: [number, number]; base: string; tip: string; lift: number };
const TIERS: Tier[] = [
  // Young heart leaves: short, nearly upright, lighter yellow-green.
  { share: 0.22, elev: [0.95, 1.25], len: [1.5, 1.9], droop: [0.15, 0.3], base: '#5FA632', tip: '#95CC48', lift: 0.45 },
  // Mature fronds: long, rising then arching over.
  { share: 0.46, elev: [0.4, 0.7], len: [2.2, 2.75], droop: [0.75, 1.05], base: '#3E8A2C', tip: '#6DB23A', lift: 0.32 },
  // Old lower fronds: drooping, darker, some leaflet tips drying.
  { share: 0.32, elev: [-0.05, 0.25], len: [2.1, 2.6], droop: [1.05, 1.45], base: '#3F7A2C', tip: '#8C9E3E', lift: 0.12 },
];

function crownGeometry(variant: number, frondCount: number, leaflets: number) {
  const key = `${variant}:${frondCount}:${leaflets}`;
  const hit = crowns.get(key);
  if (hit) return hit;
  const rand = mulberry32(1009 + variant * 97);
  const P: number[] = [], C: number[] = [], S: number[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const push = (v: THREE.Vector3, c: THREE.Color, sway: number) => { P.push(v.x, v.y, v.z); C.push(c.r, c.g, c.b); S.push(sway); };
  const rachis = new THREE.Color('#8E9A3E'), dry = new THREE.Color('#B08A48');
  const a = new THREE.Vector3(), b = new THREE.Vector3(), tng = new THREE.Vector3(), dir = new THREE.Vector3(), tip = new THREE.Vector3();
  const mid = new THREE.Vector3(), ml = new THREE.Vector3(), mr = new THREE.Vector3(), q = new THREE.Vector3();
  const c = new THREE.Color();
  TIERS.forEach((tier, tierIndex) => {
    const n = Math.max(2, Math.round(frondCount * tier.share));
    const base = new THREE.Color(tier.base), tipColor = new THREE.Color(tier.tip);
    for (let i = 0; i < n; i++) {
      const az = (i / n) * Math.PI * 2 + tierIndex * 0.55 + (rand() - 0.5) * 0.45;
      const elev = lerp(tier.elev, rand()), L = lerp(tier.len, rand()), droop = lerp(tier.droop, rand());
      const horiz = new THREE.Vector3(Math.sin(az), 0, Math.cos(az));
      const side = new THREE.Vector3().crossVectors(up, horiz).normalize();
      const point = (t: number, out: THREE.Vector3) => out.copy(horiz).multiplyScalar(L * t * Math.cos(elev))
        .addScaledVector(up, L * (t * Math.sin(elev) - droop * t * t * 0.5));
      // Rachis (midrib) as a tapering ribbon.
      for (let k = 0; k < 10; k++) {
        const t0 = k / 10, t1 = (k + 1) / 10, w0 = 0.04 * (1 - t0) + 0.006, w1 = 0.04 * (1 - t1) + 0.006;
        point(t0, a); point(t1, b);
        const a1 = a.clone().addScaledVector(side, w0), a2 = a.clone().addScaledVector(side, -w0);
        const b1 = b.clone().addScaledVector(side, w1), b2 = b.clone().addScaledVector(side, -w1);
        push(a1, rachis, t0); push(a2, rachis, t0); push(b2, rachis, t1);
        push(a1, rachis, t0); push(b2, rachis, t1); push(b1, rachis, t1);
      }
      // Leaflets in a V along both sides, shortest at the base and tip.
      for (let j = 0; j < leaflets; j++) {
        const t = Math.min(0.985, 0.14 + (j / Math.max(1, leaflets - 1)) * 0.84 + (rand() - 0.5) * 0.015);
        const len = L * 0.27 * Math.sin(Math.PI * Math.min(1, (t - 0.06) / 0.98)) + 0.06;
        point(t, a); point(Math.min(1, t + 0.01), q);
        tng.copy(q).sub(a).normalize();
        for (const s of [-1, 1]) {
          dir.copy(side).multiplyScalar(s * 0.8).addScaledVector(tng, 0.5).addScaledVector(up, tier.lift).normalize();
          tip.copy(a).addScaledVector(dir, len);
          const width = 0.024 + len * 0.035;
          mid.copy(a).addScaledVector(dir, len * 0.42);
          ml.copy(mid).addScaledVector(tng, width).addScaledVector(up, -0.014);
          mr.copy(mid).addScaledVector(tng, -width).addScaledVector(up, -0.014);
          c.copy(base).lerp(tipColor, Math.min(1, t * 0.9)).multiplyScalar(0.86 + rand() * 0.24);
          if (tierIndex === 2 && t > 0.72 && rand() < 0.3) c.copy(dry).multiplyScalar(0.9 + rand() * 0.15);
          const swayTip = Math.min(1.15, t + 0.12);
          push(a, c, t); push(ml, c, t + 0.05); push(tip, c, swayTip);
          push(a, c, t); push(tip, c, swayTip); push(mr, c, t + 0.05);
        }
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute('aSway', new THREE.Float32BufferAttribute(S, 1));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  crowns.set(key, g);
  return g;
}

function bunchGeometry(variant: number) {
  const key = String(variant);
  const hit = bunches.get(key);
  if (hit) return hit;
  const rand = mulberry32(3301 + variant * 13);
  const k = new Kit();
  const shades = ['#A8642A', '#8A4A20', '#C07F32', '#6F3A1A'];
  for (let i = 0; i < 3; i++) {
    const az = i * 2.1 + variant * 0.7, dx = Math.sin(az), dz = Math.cos(az);
    // Fruit stalk (العرجون) bending out from the crown, then the strands holding the dates.
    k.beam([dx * 0.16, -0.05, dz * 0.16], [dx * 0.5, -0.62, dz * 0.5], 0.022, '#C49A4A', 5);
    for (let d = 0; d < 14; d++) {
      const r = 0.05 + rand() * 0.12, a = rand() * Math.PI * 2, y = -0.62 - rand() * 0.36;
      k.sphere(0.034, shades[Math.floor(rand() * shades.length)], [dx * 0.52 + Math.cos(a) * r, y, dz * 0.52 + Math.sin(a) * r], [0.8, 1.25, 0.8], 5);
    }
  }
  const g = k.build();
  bunches.set(key, g);
  return g;
}

/* ---------------- materials ---------------- */

function barkMaterial(size: number) {
  const key = `bark:${size}`;
  const hit = materials.get(key) as THREE.MeshStandardMaterial | undefined;
  if (hit) return hit;
  const set = surfaceTextures('bark', size);
  const m = new THREE.MeshStandardMaterial({
    map: withRepeat(set.map, 2, 1), normalMap: withRepeat(set.normalMap, 2, 1), roughnessMap: withRepeat(set.roughnessMap, 2, 1),
    color: '#E3B68C', normalScale: new THREE.Vector2(1.1, 1.1), roughness: 1, metalness: 0,
  });
  materials.set(key, m);
  return m;
}

/** Leaflet material with GPU wind flutter driven by the shared scene clock. */
function frondMaterial() {
  const hit = materials.get('frond') as THREE.MeshStandardMaterial | undefined;
  if (hit) return hit;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.62, metalness: 0 });
  m.onBeforeCompile = shader => {
    shader.uniforms.uTime = SCENE_TIME;
    shader.uniforms.uWind = WIND_STRENGTH;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aSway;\nuniform float uTime;\nuniform float uWind;')
      .replace('#include <begin_vertex>', [
        '#include <begin_vertex>',
        'float hajarPhase = dot(modelMatrix[3].xyz, vec3(0.37, 0.0, 0.53));',
        'float hajarS = aSway * aSway * uWind;',
        'transformed.x += sin(uTime * 1.3 + hajarPhase + position.z * 0.9) * 0.055 * hajarS;',
        'transformed.z += cos(uTime * 1.1 + hajarPhase + position.x * 0.9) * 0.045 * hajarS;',
        'transformed.y += sin(uTime * 2.3 + hajarPhase + position.x * 2.4 + position.z * 1.7) * 0.022 * hajarS;',
      ].join('\n'));
  };
  m.customProgramCacheKey = () => 'hajar-frond-wind-v1';
  materials.set('frond', m);
  return m;
}

function fruitMaterial() {
  const hit = materials.get('fruit');
  if (hit) return hit;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0 });
  materials.set('fruit', m);
  return m;
}

/** Soft contact shadow under the trunk (ambient occlusion where the palm meets the ground). */
function contactParts() {
  if (!contactGeometry) contactGeometry = new THREE.CircleGeometry(1, 28);
  if (!contactTexture) {
    const size = 64, data = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2);
      const a = Math.max(0, 1 - d);
      const i = (y * size + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = 255; data[i + 3] = Math.round(a * a * 255);
    }
    contactTexture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    contactTexture.magFilter = THREE.LinearFilter; contactTexture.minFilter = THREE.LinearFilter;
    contactTexture.needsUpdate = true;
  }
  let m = materials.get('contact');
  if (!m) {
    m = new THREE.MeshBasicMaterial({ map: contactTexture, color: '#3B3220', transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    materials.set('contact', m);
  }
  return { geometry: contactGeometry, material: m };
}

/* ---------------- component ---------------- */

export function HeritagePalm3D({ height = 6, seed = 0, profile, fruit = false, lean = 0 }: {
  height?: number;
  seed?: number;
  profile: GraphicsProfile;
  /** Hanging date bunches (decorative palms only; harvest palms keep their gameplay bunches). */
  fruit?: boolean;
  /** Trunk bend in metres at the crown (keep 0 where gameplay bunches hang from the palm). */
  lean?: number;
}) {
  const top = palmCrownHeight(height);
  const variant = Math.abs(Math.round(seed * 7)) % 3;
  const trunk = useMemo(() => trunkGeometry(top, lean, seed), [top, lean, seed]);
  const crown = useMemo(() => crownGeometry(variant, profile.frondCount, profile.frondLeaflets), [variant, profile.frondCount, profile.frondLeaflets]);
  const bark = useMemo(() => barkMaterial(profile.textureSize), [profile.textureSize]);
  const leaves = useMemo(frondMaterial, []);
  const dates = useMemo(() => (fruit ? bunchGeometry(variant) : null), [fruit, variant]);
  const contact = useMemo(contactParts, []);
  const canopy = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!profile.wind || !canopy.current) return;
    const t = clock.elapsedTime * 0.55 + seed * 3.1;
    canopy.current.rotation.z = Math.sin(t) * 0.018;
    canopy.current.rotation.x = Math.cos(t * 0.83) * 0.012;
  });
  return <group rotation={[0, seed, 0]}>
    <mesh geometry={contact.geometry} material={contact.material} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} scale={1.15} userData={{ noCast: true, cameraIgnore: true }} />
    <mesh geometry={trunk} material={bark} castShadow receiveShadow />
    <group ref={canopy} position={[lean, top + 0.05, lean * 0.35]}>
      <mesh geometry={crown} material={leaves} castShadow />
      {dates ? <mesh geometry={dates} material={fruitMaterial()} castShadow /> : null}
    </group>
  </group>;
}

/* ---------------- instanced grove (background palms) ---------------- */

/**
 * Many detailed palms in two draw calls (trunks + crowns), for the deep background grove.
 * Trunks share one 4 m geometry stretched to each height; crowns alternate between two variants.
 */
export function HeritagePalmGrove({ palms, profile }: { palms: { x: number; z: number; h: number }[]; profile: GraphicsProfile }) {
  const trunk = useMemo(() => trunkGeometry(4.2, 0, 1), []);
  const crownA = useMemo(() => crownGeometry(0, profile.frondCount, Math.max(7, profile.frondLeaflets - 4)), [profile.frondCount, profile.frondLeaflets]);
  const crownB = useMemo(() => crownGeometry(2, profile.frondCount, Math.max(7, profile.frondLeaflets - 4)), [profile.frondCount, profile.frondLeaflets]);
  const bark = useMemo(() => barkMaterial(profile.textureSize), [profile.textureSize]);
  const leaves = useMemo(frondMaterial, []);
  const refs = { t: useRef<THREE.InstancedMesh>(null), a: useRef<THREE.InstancedMesh>(null), b: useRef<THREE.InstancedMesh>(null) };
  const half = (k: 0 | 1) => palms.filter((_, i) => i % 2 === k);
  React.useEffect(() => {
    const o = new THREE.Object3D();
    palms.forEach((p, i) => {
      const top = palmCrownHeight(p.h);
      o.position.set(p.x, 0, p.z); o.rotation.set(0, i * 2.39, 0); o.scale.set(1, top / 4.2, 1); o.updateMatrix();
      refs.t.current?.setMatrixAt(i, o.matrix);
    });
    ([0, 1] as const).forEach(k => {
      const mesh = k === 0 ? refs.a.current : refs.b.current;
      half(k).forEach((p, i) => {
        o.position.set(p.x, palmCrownHeight(p.h) + 0.05, p.z); o.rotation.set(0, i * 1.7 + k, 0); o.scale.setScalar(1 + (p.h % 1) * 0.15); o.updateMatrix();
        mesh?.setMatrixAt(i, o.matrix);
      });
      if (mesh) { mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere(); }
    });
    if (refs.t.current) { refs.t.current.instanceMatrix.needsUpdate = true; refs.t.current.computeBoundingSphere(); }
  });
  return <group>
    <instancedMesh ref={refs.t} args={[trunk, bark, palms.length]} castShadow receiveShadow />
    <instancedMesh ref={refs.a} args={[crownA, leaves, half(0).length]} castShadow />
    <instancedMesh ref={refs.b} args={[crownB, leaves, half(1).length]} castShadow />
  </group>;
}
