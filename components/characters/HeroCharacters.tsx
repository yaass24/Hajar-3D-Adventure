import React, { useMemo } from 'react';
import * as THREE from 'three';
import { C, Eye, HeroAction, MOUTH, TONGUE, cached, mat, sphere, useHeroAnimation, useRigRefs } from './characterKit';
import { footGeometry, tubeGeometry } from './characterShapes';

/** Nakhool, the HAJAR mascot (master reference: assets/references/hajar-characters-reference.png). */
export type { HeroAction } from './characterKit';
export { SaudHero3D } from './HajarCast';

/* ---------------- Nakhool ---------------- */

function leafGeometry(len: number, wid: number, bend = 0) {
  const s = new THREE.Shape();
  const teeth = 4;
  s.moveTo(0, 0);
  for (let i = 1; i <= teeth; i++) { const t = i / (teeth + 1); s.lineTo(wid * Math.sin(Math.PI * t) * (i % 2 ? 1 : 0.7), len * t); }
  s.lineTo(0, len);
  for (let i = teeth; i >= 1; i--) { const t = i / (teeth + 1); s.lineTo(-wid * Math.sin(Math.PI * t) * (i % 2 ? 1 : 0.7), len * t); }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.024, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008, bevelSegments: 1 });
  g.translate(0, 0, -0.012);
  // Fold along the midrib (V) and arc down towards the tip.
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    const z = p.getZ(i) + Math.abs(x) * 0.45;
    if (bend > 0) {
      // Bend the leaf along an arc so it rises from the crown and droops towards the tip.
      const th = (y / len) * bend, R = len / bend;
      p.setY(i, R * Math.sin(th) - z * Math.sin(th));
      p.setZ(i, R * (1 - Math.cos(th)) + z * Math.cos(th));
    } else p.setZ(i, z + (y / len) ** 2 * 0.3);
  }
  g.computeVertexNormals();
  return g;
}

export type NakhoolPose = 'idle' | 'point' | 'celebrate' | 'discover' | 'wave' | 'talk' | 'surprise' | 'smile' | 'run';

const NK = { base: 0.17, height: 1.0, w: 0.62, d: 0.56 };
const NR = NK.w / 2, NZ = NK.d / NK.w;
/** Trunk silhouette (radius, local y): soft base, slight belly, gentle taper to the crown. */
const TRUNK: [number, number][] = [[0.001, 0], [NR * 0.9, 0], [NR * 0.98, 0.04], [NR * 1.0, 0.15], [NR * 0.99, 0.32], [NR * 0.96, 0.5], [NR * 0.92, 0.7], [NR * 0.88, 0.86], [NR * 0.84, 0.96], [NR * 0.62, 1.0], [0.001, 1.01]];
/** Trunk radius at local height y. */
function trunkR(y: number) {
  for (let i = 1; i < TRUNK.length; i++) {
    const [r1, y1] = TRUNK[i], [r0, y0] = TRUNK[i - 1];
    if (y <= y1) return r0 + (r1 - r0) * ((y - y0) / Math.max(1e-6, y1 - y0));
  }
  return TRUNK[TRUNK.length - 1][0];
}
/** Point on the trunk surface at local height y and sideways offset x (front, +z). */
const onTrunk = (x: number, y: number, dz = 0): [number, number, number] => [x, NK.base + y, Math.sqrt(Math.max(0, trunkR(y) ** 2 - x * x)) * NZ + dz];
/** Stepped bark: the surface is broken into soft offset blocks, like the cut frond bases of a date palm. */
function trunkGeometry() {
  return cached('nk-trunk-v7', () => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 44; i++) { const y = (i / 44) * 1.01; pts.push(new THREE.Vector2(Math.max(0.001, i === 44 ? 0.001 : trunkR(y)), y)); }
    pts.unshift(new THREE.Vector2(0.001, 0));
    const g = new THREE.LatheGeometry(pts, 48);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z);
      if (r < 0.05 || y < 0.03 || y > 0.97) { p.setZ(i, z * NZ); continue; }
      const row = Math.floor(y / 0.105), sector = Math.floor(((Math.atan2(x, z) + Math.PI) / (Math.PI * 2)) * 10 + (row % 2) * 0.5);
      const h = Math.sin(row * 12.9898 + sector * 78.233) * 43758.5453;
      const k = (r + ((h - Math.floor(h)) - 0.5) * 0.034) / r;
      p.setXYZ(i, x * k, y, z * k * NZ);
    }
    g.computeVertexNormals();
    return g;
  });
}

export function NakhoolHero3D({ walking = false, pose = 'idle' }: { walking?: boolean; pose?: NakhoolPose }) {
  const rig = useRigRefs();
  const act: HeroAction = walking && (pose === 'idle') ? 'walk' : pose === 'discover' ? 'surprise' : pose === 'run' ? 'run' : pose;
  useHeroAnimation(rig, act, { armRest: 0.3, stride: 0.44, hop: 0.12 });
  const trunk = trunkGeometry();
  const leafBig = useMemo(() => cached('nk-leaf-big-v6', () => leafGeometry(0.74, 0.26, 1.6)), []);
  const leafMid = useMemo(() => cached('nk-leaf-mid-v6', () => leafGeometry(0.56, 0.21, 1.3)), []);
  const leafTop = useMemo(() => cached('nk-leaf-top-v5', () => leafGeometry(0.38, 0.15, 1.1)), []);
  const band = (y: number) => cached(`nk-band-v6:${y}`, () => new THREE.TorusGeometry(trunkR(y) + 0.012, 0.028, 10, 44));
  const limb = mat(C.nkLimb, 0.55);
  // Lighter face area: stepped like the reference (a central patch with offset steps around it).
  const facePatch = (key: string, y0: number, y1: number, half: number) => cached(`nk-face-v6:${key}`, () => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 6; i++) { const y = y0 + (y1 - y0) * (i / 6); pts.push(new THREE.Vector2(trunkR(y) + 0.011, y)); }
    const g = new THREE.LatheGeometry(pts, 12, -half, half * 2);
    g.scale(1, 1, NZ);
    g.translate(0, NK.base, 0);
    g.computeVertexNormals();
    return g;
  });
  const faceParts: [string, number, number, number][] = [['main', 0.46, 0.82, 0.68], ['top', 0.82, 0.88, 0.42], ['bottom', 0.4, 0.46, 0.48], ['side', 0.55, 0.73, 0.8]];
  const FY = 0.63; // face centre (local trunk height)
  const leaves = useMemo(() => {
    const list: { a: number; tilt: number; g: 'big' | 'mid' | 'top'; dark: boolean }[] = [];
    // Big leaves splay out sideways and back and droop at the tips; the leaves over the face are
    // short and raised so the face stays clear, as in the reference.
    // Tilt is the starting angle from vertical; each leaf then arches over (bent geometry).
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI * 2 / 10 + 0.31, front = Math.max(0, Math.cos(a));
      list.push({ a, tilt: 0.42 + (i % 2) * 0.12 - front * 0.18, g: front > 0.8 ? 'mid' : 'big', dark: i % 2 === 1 });
    }
    for (let i = 0; i < 6; i++) list.push({ a: i * Math.PI / 3, tilt: 0.22, g: 'mid', dark: i % 2 === 0 });
    for (let i = 0; i < 4; i++) list.push({ a: i * Math.PI / 2 + 0.6, tilt: 0.12, g: 'top', dark: i % 2 === 1 });
    return list;
  }, []);
  return <group>
    <mesh geometry={sphere(0.5, 20, 6)} scale={[0.66, 0.02, 0.6]} position={[0, 0.005, 0]} material={mat('#000000', 1, 0, { transparent: true, opacity: 0.18, depthWrite: false })} />
    <group ref={rig.root}>
      {([-1, 1] as const).map(s => <group key={s} ref={s < 0 ? rig.legL : rig.legR} position={[s * 0.13, 0.17, 0]}>
        <mesh geometry={tubeGeometry('nk-leg', 0.09, 0.085, 0.24)} material={limb} position={[0, 0.14, 0]} />
        <mesh geometry={footGeometry('nk-foot', 0.105, 0.075, 0.14)} material={limb} position={[0, -0.1, 0.035]} castShadow />
      </group>)}
      <group ref={rig.torso}>
        <mesh geometry={trunk} material={mat(C.nkTrunk, 0.72)} position={[0, NK.base, 0]} castShadow />
        {[0.17, 0.35].map(y => <mesh key={y} geometry={band(y)} material={mat(C.nkBand, 0.32, 0.25)} position={[0, NK.base + y, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, NZ, 1]} castShadow />)}
        {faceParts.map(([k, y0, y1, half]) => <mesh key={k} geometry={facePatch(k, y0, y1, half)} material={mat(C.nkFace, 0.6)} />)}
        <group>
          {([-1, 1] as const).map((s, i) => <group key={s} position={onTrunk(s * 0.095, FY + 0.05, 0.01)} rotation={[0, Math.atan2(s * 0.095, trunkR(FY)) * 0.9, 0]}>
            <Eye x={0} y={0} z={0} scale={1.08} eyeRef={g => { rig.eyes[i] = g; }} />
          </group>)}
          <group ref={rig.brows} />
          <group ref={rig.mouth} position={onTrunk(0, FY - 0.06, 0.012)} scale={1.05}>
            <mesh geometry={MOUTH()} material={mat(C.mouth, 0.5)} />
            <mesh geometry={TONGUE()} material={mat(C.tongue, 0.5)} position={[0, -0.04, 0.02]} />
          </group>
          <group ref={rig.mouthO} position={onTrunk(0, FY - 0.08, 0.016)} visible={false}>
            <mesh geometry={sphere(0.032, 14, 10)} scale={[0.85, 1.1, 0.3]} material={mat(C.mouth, 0.5)} />
          </group>
        </group>
        {([-1, 1] as const).map(s => <group key={s} ref={s < 0 ? rig.armL : rig.armR} position={[s * 0.33, 0.66, 0]}>
          <mesh geometry={sphere(0.09, 14, 10)} material={limb} />
          <mesh geometry={tubeGeometry('nk-arm', 0.088, 0.082, 0.26)} material={limb} position={[s * 0.015, 0.0, 0]} castShadow />
          <group ref={s < 0 ? rig.foreL : rig.foreR} position={[s * 0.02, -0.2, 0]}>
            <mesh geometry={sphere(0.115, 18, 14)} material={limb} position={[0, -0.09, 0.01]} scale={[1, 1.05, 0.92]} />
          </group>
        </group>)}
        <group ref={g => { rig.cloth[0] = g; }} position={[0, NK.base + NK.height - 0.01, -0.02]}>
          {leaves.map((l, i) => <group key={i} rotation={[0, l.a, 0]}>
            <group rotation={[l.tilt, 0, 0]}>
              <mesh geometry={l.g === 'big' ? leafBig : l.g === 'mid' ? leafMid : leafTop} material={mat(l.dark ? C.leafDark : C.leaf, 0.6, 0, { side: THREE.DoubleSide, flatShading: true })} castShadow />
            </group>
          </group>)}
          <mesh geometry={sphere(0.16, 18, 12)} material={mat(C.leafDark, 0.6)} scale={[1, 0.55, 0.95]} />
        </group>
      </group>
    </group>
  </group>;
}
