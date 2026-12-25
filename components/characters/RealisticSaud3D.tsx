import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@/components/oasis-3d/runtime';

/**
 * Saud with natural, realistic proportions (walkthrough look): a boy of about 1.55 m in a white
 * thobe, ghutra and agal, with smooth shapes and soft materials. `formal` adds the black bisht
 * with gold trim; `farmer` adds the blue checked izar wrap at the waist.
 */
export function RealisticSaud3D({ walking, costume = 'farmer', action }: {
  walking: React.RefObject<boolean> | boolean; costume?: string; action?: 'harvest' | 'wave' | 'idle';
}) {
  const body = useRef<THREE.Group>(null), hem = useRef<THREE.Mesh>(null);
  const armL = useRef<THREE.Group>(null), armR = useRef<THREE.Group>(null);
  const phase = useRef(0), blend = useRef(0);

  const geo = useMemo(() => {
    // Thobe: one smooth lathe from collar to a gently flared hem.
    const thobe = new THREE.LatheGeometry([
      [0.0, 0.06], [0.2, 0.06], [0.205, 0.3], [0.19, 0.62], [0.175, 0.88], [0.2, 1.05], [0.215, 1.2], [0.19, 1.28], [0.08, 1.33], [0.0, 1.33],
    ].map(([x, y]) => new THREE.Vector2(x, y)), 40);
    // Ghutra: a soft hood over the head that falls to the shoulders.
    const ghutra = new THREE.LatheGeometry([
      [0.0, 1.6], [0.07, 1.595], [0.11, 1.57], [0.125, 1.52], [0.13, 1.46], [0.15, 1.38], [0.2, 1.3], [0.205, 1.29],
    ].map(([x, y]) => new THREE.Vector2(x, y)), 40, Math.PI * 0.2, Math.PI * 1.6);
    const bisht = new THREE.LatheGeometry([
      [0.215, 0.1], [0.215, 0.6], [0.205, 1.0], [0.225, 1.2], [0.2, 1.28],
    ].map(([x, y]) => new THREE.Vector2(x, y)), 40, Math.PI * 0.22, Math.PI * 1.56);
    const arm = new THREE.CapsuleGeometry(0.045, 0.46, 6, 14);
    return { thobe, ghutra, bisht, arm };
  }, []);

  const mats = useMemo(() => ({
    white: new THREE.MeshStandardMaterial({ color: '#F4F1EA', roughness: 0.85 }),
    skin: new THREE.MeshStandardMaterial({ color: '#C99A72', roughness: 0.6 }),
    dark: new THREE.MeshStandardMaterial({ color: '#1C1A18', roughness: 0.5 }),
    bisht: new THREE.MeshStandardMaterial({ color: '#1F1B17', roughness: 0.75, side: THREE.DoubleSide }),
    gold: new THREE.MeshStandardMaterial({ color: '#C9A24A', roughness: 0.35, metalness: 0.6 }),
    izar: new THREE.MeshStandardMaterial({ color: '#2F4E8C', roughness: 0.8 }),
    sandal: new THREE.MeshStandardMaterial({ color: '#6B4A2E', roughness: 0.8 }),
    eye: new THREE.MeshStandardMaterial({ color: '#2A1E16', roughness: 0.3 }),
  }), []);

  useFrame((_, delta) => {
    const moving = typeof walking === 'boolean' ? walking : !!walking.current;
    blend.current += ((moving ? 1 : 0) - blend.current) * Math.min(1, delta * 8);
    phase.current += delta * 7.5 * blend.current;
    const s = Math.sin(phase.current) * blend.current;
    if (body.current) body.current.position.y = Math.abs(Math.sin(phase.current)) * 0.025 * blend.current;
    if (hem.current) hem.current.rotation.z = s * 0.03;
    const raise = action === 'harvest' ? -2.4 : action === 'wave' ? -2.6 : 0;
    if (armL.current) armL.current.rotation.x = s * 0.45;
    if (armR.current) {
      armR.current.rotation.x = raise ? raise : -s * 0.45;
      armR.current.rotation.z = action === 'wave' ? Math.sin(Date.now() / 160) * 0.25 - 0.2 : 0;
    }
  });

  const formal = costume === 'formal';
  return <group ref={body}>
    <mesh ref={hem} geometry={geo.thobe} material={mats.white} castShadow />
    {costume === 'farmer' ? <mesh position={[0, 0.78, 0]} material={mats.izar} castShadow><cylinderGeometry args={[0.183, 0.2, 0.42, 40]} /></mesh> : null}
    {formal ? <>
      <mesh geometry={geo.bisht} material={mats.bisht} castShadow />
      {[-1, 1].map(side => <mesh key={side} position={[Math.sin(side * Math.PI * 0.22) * 0.22, 0.7, Math.cos(Math.PI * 0.22) * 0.22]} material={mats.gold}>
        <boxGeometry args={[0.022, 1.1, 0.012]} />
      </mesh>)}
    </> : null}
    {/* neck and head */}
    <mesh position={[0, 1.36, 0]} material={mats.skin}><cylinderGeometry args={[0.045, 0.05, 0.08, 20]} /></mesh>
    <mesh position={[0, 1.47, 0.005]} scale={[0.1, 0.125, 0.11]} material={mats.skin} castShadow><sphereGeometry args={[1, 32, 24]} /></mesh>
    {[-1, 1].map(side => <mesh key={side} position={[side * 0.034, 1.485, 0.1]} material={mats.eye}><sphereGeometry args={[0.011, 12, 10]} /></mesh>)}
    <mesh position={[0, 1.455, 0.112]} material={mats.skin}><sphereGeometry args={[0.014, 12, 10]} /></mesh>
    <mesh geometry={geo.ghutra} material={mats.white} castShadow />
    {[1.555, 1.535].map(y => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.dark}><torusGeometry args={[0.112, 0.012, 10, 40]} /></mesh>)}
    {/* arms hang from the shoulders; hands at mid-thigh, as in real proportions */}
    {[-1, 1].map(side => <group key={side} ref={side < 0 ? armL : armR} position={[side * 0.215, 1.23, 0]}>
      <mesh position={[0, -0.27, 0]} geometry={geo.arm} material={formal ? mats.bisht : mats.white} castShadow />
      <mesh position={[0, -0.56, 0.005]} scale={[0.04, 0.055, 0.03]} material={mats.skin}><sphereGeometry args={[1, 16, 12]} /></mesh>
    </group>)}
    {[-1, 1].map(side => <mesh key={side} position={[side * 0.075, 0.025, 0.04]} material={mats.sandal} castShadow>
      <boxGeometry args={[0.085, 0.04, 0.24]} />
    </mesh>)}
  </group>;
}
