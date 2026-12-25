import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { useFrame } from '@/components/oasis-3d/runtime';

/**
 * Saud in the chunky "toy" 3D style (like a Blender short): soft rounded blocks for the body and
 * limbs, a large sculpted head with brows, nose and eyes, a white thobe with collar buttons,
 * ghutra and agal. `formal` adds a black bisht with gold trim, `farmer` a blue izar at the waist.
 */
export function ToySaud3D({ walking, costume = 'farmer', action }: {
  walking: React.RefObject<boolean> | boolean; costume?: string; action?: 'harvest' | 'wave' | 'idle';
}) {
  const root = useRef<THREE.Group>(null), head = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null), armR = useRef<THREE.Group>(null);
  const footL = useRef<THREE.Mesh>(null), footR = useRef<THREE.Mesh>(null);
  const phase = useRef(0), blend = useRef(0), t = useRef(0);

  const g = useMemo(() => ({
    torso: new RoundedBoxGeometry(0.5, 0.48, 0.32, 5, 0.09),
    skirt: new RoundedBoxGeometry(0.54, 0.5, 0.36, 5, 0.1),
    arm: new RoundedBoxGeometry(0.15, 0.44, 0.16, 4, 0.065),
    hand: new RoundedBoxGeometry(0.12, 0.12, 0.12, 4, 0.05),
    foot: new RoundedBoxGeometry(0.15, 0.09, 0.24, 4, 0.04),
    brow: new RoundedBoxGeometry(0.075, 0.022, 0.03, 2, 0.01),
    collar: new THREE.CylinderGeometry(0.095, 0.105, 0.06, 28, 1, true),
    ghutra: new THREE.LatheGeometry([
      [0.0, 0.3], [0.12, 0.29], [0.2, 0.25], [0.235, 0.17], [0.245, 0.06], [0.26, -0.06], [0.31, -0.16], [0.32, -0.18],
    ].map(([x, y]) => new THREE.Vector2(x, y)), 40, Math.PI * 0.22, Math.PI * 1.56),
    bisht: new RoundedBoxGeometry(0.58, 0.92, 0.38, 5, 0.1),
  }), []);

  const m = useMemo(() => {
    const std = (color: string, roughness = 0.6, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
      new THREE.MeshStandardMaterial({ color, roughness, ...extra });
    return {
      thobe: std('#F2EFE8', 0.7), skin: std('#C68E64', 0.55), dark: std('#2B211B', 0.5), agal: std('#141210', 0.45),
      eyeW: std('#FFFFFF', 0.25), pupil: std('#22160F', 0.2), shoe: std('#5E3E26', 0.65), izar: std('#2F4E8C', 0.75),
      bisht: std('#1E1A16', 0.7, { side: THREE.DoubleSide }), gold: std('#C9A24A', 0.35, { metalness: 0.6 }),
      button: std('#D8D2C4', 0.4), ghutra: std('#F6F4EF', 0.8, { side: THREE.DoubleSide }),
    };
  }, []);

  useFrame((_, delta) => {
    t.current += delta;
    const moving = typeof walking === 'boolean' ? walking : !!walking.current;
    blend.current += ((moving ? 1 : 0) - blend.current) * Math.min(1, delta * 8);
    phase.current += delta * 8 * blend.current;
    const s = Math.sin(phase.current) * blend.current;
    if (root.current) {
      root.current.position.y = Math.abs(Math.sin(phase.current)) * 0.035 * blend.current + Math.sin(t.current * 2) * 0.006;
      root.current.rotation.z = s * 0.03;
    }
    if (head.current) head.current.rotation.y = Math.sin(t.current * 0.7) * 0.08 * (1 - blend.current);
    const raise = action === 'harvest' ? -2.5 : action === 'wave' ? -2.7 : 0;
    if (armL.current) armL.current.rotation.x = s * 0.6;
    if (armR.current) {
      armR.current.rotation.x = raise || -s * 0.6;
      armR.current.rotation.z = action === 'wave' ? -0.25 + Math.sin(t.current * 7) * 0.25 : 0;
    }
    if (footL.current) footL.current.position.z = 0.03 + s * 0.09;
    if (footR.current) footR.current.position.z = 0.03 - s * 0.09;
  });

  const formal = costume === 'formal';
  return <group ref={root}>
    <mesh ref={footL} geometry={g.foot} material={m.shoe} position={[-0.11, 0.045, 0.03]} castShadow />
    <mesh ref={footR} geometry={g.foot} material={m.shoe} position={[0.11, 0.045, 0.03]} castShadow />
    <mesh geometry={g.skirt} material={m.thobe} position={[0, 0.33, 0]} castShadow />
    <mesh geometry={g.torso} material={m.thobe} position={[0, 0.74, 0]} castShadow />
    {costume === 'farmer' ? <mesh position={[0, 0.5, 0]} material={m.izar} castShadow>
      <boxGeometry args={[0.555, 0.2, 0.37]} />
    </mesh> : null}
    {formal ? <>
      <mesh geometry={g.bisht} material={m.bisht} position={[0, 0.54, -0.02]} scale={[1, 1, 0.96]} castShadow />
      {[-1, 1].map(side => <mesh key={side} position={[side * 0.1, 0.62, 0.17]} material={m.gold}>
        <boxGeometry args={[0.03, 0.82, 0.02]} />
      </mesh>)}
      <mesh position={[0, 0.6, 0.165]} material={m.thobe}><boxGeometry args={[0.17, 0.86, 0.02]} /></mesh>
    </> : null}
    {/* collar and buttons */}
    <mesh geometry={g.collar} material={m.thobe} position={[0, 1.0, 0]} />
    {[0.93, 0.86, 0.79].map(y => <mesh key={y} position={[0, y, formal ? 0.178 : 0.163]} material={m.button}>
      <sphereGeometry args={[0.013, 10, 8]} />
    </mesh>)}
    {/* arms */}
    {[-1, 1].map(side => <group key={side} ref={side < 0 ? armL : armR} position={[side * 0.335, 0.93, 0]}>
      <mesh geometry={g.arm} material={formal ? m.bisht : m.thobe} position={[0, -0.21, 0]} castShadow />
      <mesh geometry={g.hand} material={m.skin} position={[0, -0.47, 0.01]} castShadow />
    </group>)}
    {/* head */}
    <group ref={head} position={[0, 1.24, 0]}>
      <mesh material={m.skin} scale={[0.2, 0.225, 0.2]} castShadow><sphereGeometry args={[1, 40, 32]} /></mesh>
      <mesh material={m.skin} position={[0, -0.13, 0.04]} scale={[0.14, 0.09, 0.14]}><sphereGeometry args={[1, 28, 20]} /></mesh>
      {[-1, 1].map(side => <group key={side} position={[side * 0.072, 0.02, 0.172]}>
        <mesh material={m.eyeW} scale={[0.036, 0.042, 0.02]}><sphereGeometry args={[1, 20, 16]} /></mesh>
        <mesh material={m.pupil} position={[0, -0.004, 0.016]} scale={[0.02, 0.024, 0.01]}><sphereGeometry args={[1, 16, 12]} /></mesh>
        <mesh geometry={g.brow} material={m.dark} position={[0, 0.065, 0.01]} rotation={[0, 0, side * -0.12]} />
      </group>)}
      <mesh material={m.skin} position={[0, -0.035, 0.205]} scale={[0.032, 0.045, 0.035]}><sphereGeometry args={[1, 16, 12]} /></mesh>
      <mesh material={m.dark} position={[0, -0.11, 0.18]} scale={[0.045, 0.012, 0.01]}><sphereGeometry args={[1, 16, 8]} /></mesh>
      {[-1, 1].map(side => <mesh key={side} material={m.skin} position={[side * 0.2, 0, 0]} scale={[0.03, 0.05, 0.035]}><sphereGeometry args={[1, 12, 10]} /></mesh>)}
      <mesh geometry={g.ghutra} material={m.ghutra} castShadow />
      {[0.215, 0.185].map(y => <mesh key={y} position={[0, y, -0.005]} rotation={[Math.PI / 2, 0, 0]} material={m.agal}>
        <torusGeometry args={[0.2, 0.018, 12, 40]} />
      </mesh>)}
    </group>
  </group>;
}
