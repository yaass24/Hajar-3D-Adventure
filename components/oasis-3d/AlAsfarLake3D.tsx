import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { LAKE_CENTER, LAKE_SIGN, LAKE_TRAIL } from '@/constants/oasisWorld';

const REEDS: [number, number][] = [
  [-8.4, -45.2], [-6.8, -43.9], [-4.8, -43.1], [2.8, -43.0],
  [5.8, -43.7], [8.1, -45.1], [8.7, -48.0], [8.1, -52.4],
  [5.4, -55.4], [-3.8, -56.3], [-7.8, -53.4],
];

/**
 * Stylized lakeshore inspired by the user's aerial photographs of Al-Asfar.
 * `waterMaterial` (visual upgrade pilot) replaces the flat water finish with animated ripples;
 * without it the lake looks exactly as before.
 */
export function AlAsfarLake3D({ waterMaterial, mounds }: { waterMaterial?: THREE.Material; mounds?: React.ReactNode } = {}) {
  const waterGeometry = useMemo(() => {
    const lake = new THREE.Shape();
    lake.moveTo(-9.2, -1.8);
    lake.bezierCurveTo(-11.3, 0.8, -9.8, 4.6, -6.2, 6.2);
    lake.bezierCurveTo(-2.4, 8.4, 3.1, 8.0, 6.5, 5.8);
    lake.bezierCurveTo(10.4, 3.4, 10.6, -0.8, 7.8, -3.6);
    lake.bezierCurveTo(5.4, -6.7, 1.4, -7.8, -2.7, -7.3);
    lake.bezierCurveTo(-6.7, -7.0, -8.4, -5.0, -9.2, -1.8);
    return new THREE.ShapeGeometry(lake, 32);
  }, []);
  useEffect(() => () => waterGeometry.dispose(), [waterGeometry]);

  return (
    <>
      <group position={[LAKE_CENTER.x, 0, LAKE_CENTER.z]}>
        <mesh geometry={waterGeometry} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.035, 0]} receiveShadow userData={{ noCast: true }}>
          {waterMaterial
            ? <primitive object={waterMaterial} attach="material" />
            : <meshPhysicalMaterial color="#538F95" roughness={0.2} metalness={0.16} clearcoat={0.35} clearcoatRoughness={0.24} />}
        </mesh>
        {[
          [-4.8, -0.8, 2.2, 0.07], [-1.0, 2.4, 1.35, 0.045], [3.7, -1.4, 1.7, 0.06],
          [0.6, -3.8, 2.1, 0.05], [-5.5, 2.6, 1.1, 0.04],
        ].map(([x, y, width, height], i) => (
          <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.055, -y]}>
            <planeGeometry args={[width, height]} />
            <meshBasicMaterial color="#D7E9D9" transparent opacity={0.2} depthWrite={false} />
          </mesh>
        ))}

        {mounds ?? <>
        <mesh position={[-11.2, 0.35, -0.3]} rotation={[0, 0, -0.09]} scale={[5.2, 1.15, 8.2]} castShadow receiveShadow>
          <sphereGeometry args={[1, 32, 20]} />
          <meshStandardMaterial color="#D8B57B" roughness={1} />
        </mesh>
        <mesh position={[14.5, 0.3, 0.2]} rotation={[0, 0, 0.07]} scale={[4.8, 1.25, 7.8]} castShadow receiveShadow>
          <sphereGeometry args={[1, 32, 20]} />
          <meshStandardMaterial color="#D1AD73" roughness={1} />
        </mesh>
        <mesh position={[-0.5, 0.22, 9.6]} rotation={[0, 0, -0.04]} scale={[10.4, 0.7, 3.0]} castShadow receiveShadow>
          <sphereGeometry args={[1, 36, 18]} />
          <meshStandardMaterial color="#E2C48C" roughness={1} />
        </mesh>
        <mesh position={[-0.4, 0.35, -9.0]} rotation={[0, 0, 0.04]} scale={[9.6, 1.0, 3.3]} castShadow receiveShadow>
          <sphereGeometry args={[1, 36, 18]} />
          <meshStandardMaterial color="#CEAA70" roughness={1} />
        </mesh>
        </>}
      </group>

      {REEDS.map(([x, z], i) => <ReedClump key={`${x}-${z}`} position={[x, 0, z]} seed={i} />)}
      <LakeTrail />
      <LakeSign />
    </>
  );
}

function ReedClump({ position, seed }: { position: [number, number, number]; seed: number }) {
  return (
    <group position={position}>
      {Array.from({ length: 5 }, (_, i) => {
        const angle = seed * 1.71 + i * 2.4;
        const height = 0.62 + ((seed + i) % 4) * 0.12;
        return (
          <mesh
            key={i}
            position={[Math.cos(angle) * 0.18, height / 2, Math.sin(angle) * 0.18]}
            rotation={[Math.sin(angle) * 0.16, 0, Math.cos(angle) * -0.16]}
            castShadow
          >
            <cylinderGeometry args={[0.008, 0.027, height, 5]} />
            <meshStandardMaterial color={i % 2 ? '#657A45' : '#83904D'} roughness={0.9} />
          </mesh>
        );
      })}
    </group>
  );
}

function LakeTrail() {
  const segments = LAKE_TRAIL.slice(1).map((point, i) => {
    const start = LAKE_TRAIL[i];
    return {
      x: (start.x + point.x) / 2,
      z: (start.z + point.z) / 2,
      angle: Math.atan2(point.x - start.x, point.z - start.z),
      length: Math.hypot(point.x - start.x, point.z - start.z) + 0.5,
    };
  });
  return (
    <group>
      {segments.map((segment, i) => (
        <mesh key={i} position={[segment.x, 0, segment.z]} rotation={[0, segment.angle, 0]} receiveShadow>
          <boxGeometry args={[1.9, 0.025, segment.length]} />
          <meshStandardMaterial color={i % 2 ? '#D4BE98' : '#CCB58F'} roughness={1} />
        </mesh>
      ))}
      {LAKE_TRAIL.slice(1, -1).map((point, i) => (
        <mesh key={`trail-marker-${i}`} position={[point.x, 0.035, point.z]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.14, 0.22, 16]} />
          <meshBasicMaterial color="#A88955" />
        </mesh>
      ))}
    </group>
  );
}

function LakeSign() {
  return (
    <group position={[LAKE_SIGN.x, 0, LAKE_SIGN.z]}>
      <mesh position={[0, 0.65, 0]} castShadow>
        <cylinderGeometry args={[0.055, 0.075, 1.3, 7]} />
        <meshStandardMaterial color="#785A38" roughness={0.95} />
      </mesh>
      <mesh position={[0, 1.18, 0]} castShadow>
        <boxGeometry args={[1.05, 0.5, 0.12]} />
        <meshStandardMaterial color="#E8D8B8" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.18, 0.075]}>
        <circleGeometry args={[0.16, 20]} />
        <meshBasicMaterial color="#598F91" />
      </mesh>
      <mesh position={[0.27, 1.18, 0.085]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.09, 0.18, 5]} />
        <meshBasicMaterial color="#598F91" />
      </mesh>
    </group>
  );
}
