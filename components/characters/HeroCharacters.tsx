import React, { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { C, Eye, HeroAction, MOUTH, TONGUE, cached, mat, rbox, sphere, useHeroAnimation, useRigRefs } from './characterKit';

/** Nakhool, the HAJAR mascot (master reference: assets/images/reference/hajar-characters-reference.png). */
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

/** Rounded-rectangle ring (Nakhool's gold bands, bark grooves), extruded with a bevel. */
function bandGeometry(w: number, d: number, h: number, wall = 0.035) {
  const ring = (ww: number, dd: number, r: number) => { const s = new THREE.Shape(); s.moveTo(-ww / 2 + r, -dd / 2); s.lineTo(ww / 2 - r, -dd / 2); s.quadraticCurveTo(ww / 2, -dd / 2, ww / 2, -dd / 2 + r); s.lineTo(ww / 2, dd / 2 - r); s.quadraticCurveTo(ww / 2, dd / 2, ww / 2 - r, dd / 2); s.lineTo(-ww / 2 + r, dd / 2); s.quadraticCurveTo(-ww / 2, dd / 2, -ww / 2, dd / 2 - r); s.lineTo(-ww / 2, -dd / 2 + r); s.quadraticCurveTo(-ww / 2, -dd / 2, -ww / 2 + r, -dd / 2); return s; };
  const outer = ring(w, d, 0.16);
  const inner = ring(w - wall * 2, d - wall * 2, 0.14);
  outer.holes.push(new THREE.Path(inner.getPoints(8).reverse()));
  const g = new THREE.ExtrudeGeometry(outer, { depth: h, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008, bevelSegments: 2, curveSegments: 8 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, -h / 2, 0);
  g.computeVertexNormals();
  return g;
}

export type NakhoolPose = 'idle' | 'point' | 'celebrate' | 'discover' | 'wave' | 'talk' | 'surprise' | 'smile' | 'run';

const NK = { base: 0.17, height: 1.0, w: 0.62, d: 0.56, taper: 0.2 };
const nkWidth = (y: number) => 1 - ((y - NK.base) / NK.height) * NK.taper;

export function NakhoolHero3D({ walking = false, pose = 'idle' }: { walking?: boolean; pose?: NakhoolPose }) {
  const rig = useRigRefs();
  const act: HeroAction = walking && (pose === 'idle') ? 'walk' : pose === 'discover' ? 'surprise' : pose === 'run' ? 'run' : pose;
  useHeroAnimation(rig, act, { armRest: 0.3, stride: 0.5, hop: 0.2 });
  const trunk = useMemo(() => cached('nk-trunk-v4', () => {
    const g = new RoundedBoxGeometry(NK.w, NK.height, NK.d, 4, 0.24);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) { const k = nkWidth(p.getY(i) + NK.base + NK.height / 2); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    g.computeVertexNormals();
    return g;
  }), []);
  const leafBig = useMemo(() => cached('nk-leaf-big-v5', () => leafGeometry(0.66, 0.24, 2.0)), []);
  const leafMid = useMemo(() => cached('nk-leaf-mid-v5', () => leafGeometry(0.5, 0.2, 1.6)), []);
  const leafTop = useMemo(() => cached('nk-leaf-top-v5', () => leafGeometry(0.38, 0.15, 1.1)), []);
  const ring = (y: number, extra: number, h: number, wall: number) => cached(`nk-ring:${y}:${extra}:${h}`, () => bandGeometry(NK.w * nkWidth(y) + extra, NK.d * nkWidth(y) + extra, h, wall));
  const limb = mat(C.nkLimb, 0.55);
  const cy = NK.base + NK.height / 2;
  const faceY = 0.8, faceZ = NK.d * nkWidth(faceY) / 2 + 0.006;
  const patches = useMemo(() => [
    [-0.24, 0.98, 1, 0], [0.24, 0.92, 0, 1], [-0.27, 0.62, 1, 1], [0.26, 0.58, 0, 0], [0.18, 1.0, 1, 1], [-0.12, 0.27, 0, 1], [0.15, 0.24, 1, 0],
  ] as const, []);
  const leaves = useMemo(() => {
    const list: { a: number; tilt: number; g: 'big' | 'mid' | 'top'; dark: boolean }[] = [];
    // Big leaves splay out sideways and back and droop at the tips; the leaves over the face are
    // short and raised so the face stays clear, as in the reference.
    // Tilt is the starting angle from vertical; each leaf then arches over (bent geometry).
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI * 2 / 10 + 0.31, front = Math.max(0, Math.cos(a));
      list.push({ a, tilt: 0.62 + (i % 2) * 0.12 - front * 0.25, g: front > 0.8 ? 'mid' : 'big', dark: i % 2 === 1 });
    }
    for (let i = 0; i < 6; i++) list.push({ a: i * Math.PI / 3, tilt: 0.38, g: 'mid', dark: i % 2 === 0 });
    for (let i = 0; i < 4; i++) list.push({ a: i * Math.PI / 2 + 0.6, tilt: 0.12, g: 'top', dark: i % 2 === 1 });
    return list;
  }, []);
  return <group>
    <mesh geometry={sphere(0.5, 20, 6)} scale={[0.66, 0.02, 0.6]} position={[0, 0.005, 0]} material={mat('#000000', 1, 0, { transparent: true, opacity: 0.18, depthWrite: false })} />
    <group ref={rig.root}>
      {([-1, 1] as const).map(s => <group key={s} ref={s < 0 ? rig.legL : rig.legR} position={[s * 0.13, 0.17, 0]}>
        <mesh geometry={rbox(0.19, 0.3, 0.19, 0.09)} material={limb} position={[0, 0.02, 0]} />
        <mesh geometry={rbox(0.21, 0.11, 0.26, 0.055)} material={limb} position={[0, -0.115, 0.035]} />
      </group>)}
      <group ref={rig.torso}>
        <mesh geometry={trunk} material={mat(C.nkTrunk, 0.72)} position={[0, cy, 0]} castShadow />
        {/* layered bark: soft grooves and stepped lighter / darker patches */}
        {patches.map(([x, y, light, back], i) => <mesh key={i} geometry={rbox(0.09, 0.07, 0.03, 0.012)} material={mat(light ? C.nkTrunk2 : C.nkGroove, 0.75)}
          position={[x * nkWidth(y), y, (back ? -1 : 1) * (NK.d * nkWidth(y) / 2 - 0.004)]} />)}
        {[0.34, 0.52].map(y => <mesh key={y} geometry={ring(y, 0.024, 0.055, 0.024)} material={mat(C.nkBand, 0.32, 0.25)} position={[0, y, 0]} castShadow />)}
        <group position={[0, faceY, faceZ]}>
          <mesh geometry={rbox(0.46, 0.44, 0.02, 0.01)} material={mat(C.nkFace, 0.6)} position={[0, 0, -0.012]} />
          {[[-0.24, 0.1], [0.24, -0.06], [-0.21, -0.18], [0.22, 0.17], [0.03, 0.22]].map(([x, y], i) => <mesh key={i} geometry={rbox(0.07, 0.065, 0.02, 0.008)} material={mat(C.nkFace, 0.6)} position={[x, y, -0.012]} />)}
          <group position={[0, 0, 0.022]}>
            <Eye x={-0.095} y={0.05} z={0} scale={1.08} eyeRef={g => { rig.eyes[0] = g; }} />
            <Eye x={0.095} y={0.05} z={0} scale={1.08} eyeRef={g => { rig.eyes[1] = g; }} />
            <group ref={rig.brows} />
            <group ref={rig.mouth} position={[0, -0.06, 0]} scale={1.05}>
              <mesh geometry={MOUTH()} material={mat(C.mouth, 0.5)} />
              <mesh geometry={TONGUE()} material={mat(C.tongue, 0.5)} position={[0, -0.04, 0.02]} />
            </group>
            <group ref={rig.mouthO} position={[0, -0.08, 0.006]} visible={false}>
              <mesh geometry={sphere(0.032, 14, 10)} scale={[0.85, 1.1, 0.3]} material={mat(C.mouth, 0.5)} />
            </group>
          </group>
        </group>
        {([-1, 1] as const).map(s => <group key={s} ref={s < 0 ? rig.armL : rig.armR} position={[s * 0.33, 0.66, 0]}>
          <mesh geometry={rbox(0.18, 0.3, 0.18, 0.088, 3)} material={limb} position={[s * 0.02, -0.12, 0]} castShadow />
          <group ref={s < 0 ? rig.foreL : rig.foreR} position={[s * 0.02, -0.2, 0]}>
            <mesh geometry={sphere(0.115, 18, 14)} material={limb} position={[0, -0.09, 0.01]} scale={[1, 1.05, 0.92]} />
          </group>
        </group>)}
        <group ref={g => { rig.cloth[0] = g; }} position={[0, NK.base + NK.height + 0.03, -0.04]}>
          {leaves.map((l, i) => <group key={i} rotation={[0, l.a, 0]}>
            <group rotation={[l.tilt, 0, 0]}>
              <mesh geometry={l.g === 'big' ? leafBig : l.g === 'mid' ? leafMid : leafTop} material={mat(l.dark ? C.leafDark : C.leaf, 0.6, 0, { side: THREE.DoubleSide, flatShading: true })} castShadow />
            </group>
          </group>)}
          <mesh geometry={rbox(0.26, 0.12, 0.24, 0.05)} material={mat(C.leafDark, 0.6)} />
        </group>
      </group>
    </group>
  </group>;
}
