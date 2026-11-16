import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { RICE_PLOT, mulberry32 } from '@/constants/oasisWorld';

/**
 * Small level oasis plot, not terraces. Green blade-like leaves and branching,
 * nodding panicles follow the Al-Ahsa field photograph cited in sources-and-map.
 * Shown between irrigations: moist clay, no permanent sheet of blue water.
 */
export function HasawiRice3D() {
  const geometry = useMemo(() => {
    const positions: number[] = [], colors: number[] = [];
    const random = mulberry32(5803);
    const color = new THREE.Color();
    function blade(a: THREE.Vector3, b: THREE.Vector3, width: number, shade: string) {
      const side = new THREE.Vector3(b.z - a.z, 0, a.x - b.x).normalize().multiplyScalar(width / 2);
      if (side.lengthSq() < 0.0001) side.set(width / 2, 0, 0);
      color.set(shade);
      const mid = a.clone().lerp(b, 0.55);
      const vertices = [a, mid.clone().add(side), b, a, b, mid.clone().sub(side)];
      vertices.forEach(v => { positions.push(v.x, v.y, v.z); colors.push(color.r, color.g, color.b); });
    }
    for (let row = 0; row < 11; row++) for (let col = 0; col < 9; col++) {
      const x = (col / 8 - 0.5) * (RICE_PLOT.width - 0.35) + (random() - 0.5) * 0.16;
      const z = (row / 10 - 0.5) * (RICE_PLOT.depth - 0.35) + (random() - 0.5) * 0.16;
      const height = 0.75 + random() * 0.4;
      for (let leaf = 0; leaf < 5; leaf++) {
        const a = random() * Math.PI * 2;
        blade(new THREE.Vector3(x, 0.04 + leaf * 0.09, z),
          new THREE.Vector3(x + Math.sin(a) * 0.3, height * (0.55 + random() * 0.45), z + Math.cos(a) * 0.3),
          0.045, leaf % 2 ? '#729638' : '#527A30');
      }
      const tip = new THREE.Vector3(x + 0.1, height, z);
      blade(new THREE.Vector3(x, 0.03, z), tip, 0.025, '#779B42');
      for (let branch = 0; branch < 5; branch++) {
        const a = branch * 2.4;
        const root = tip.clone().add(new THREE.Vector3(0, -branch * 0.035, 0));
        const end = root.clone().add(new THREE.Vector3(Math.sin(a) * 0.12, -0.12 - random() * 0.08, Math.cos(a) * 0.12));
        blade(root, end, 0.019, '#A8A354');
        for (let grain = 0; grain < 4; grain++) {
          const p = root.clone().lerp(end, (grain + 1) / 4);
          blade(p, p.clone().add(new THREE.Vector3(0.015, -0.04, 0.012)), 0.026, '#B0AB62');
        }
      }
    }
    const result = new THREE.BufferGeometry();
    result.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    result.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    result.computeVertexNormals();
    return result;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <group position={[RICE_PLOT.x, 0, RICE_PLOT.z]}>
    <mesh position={[0, 0.015, 0]} receiveShadow><boxGeometry args={[RICE_PLOT.width, 0.06, RICE_PLOT.depth]} /><meshStandardMaterial color="#66553C" roughness={1} /></mesh>
    <mesh geometry={geometry} castShadow receiveShadow><meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={0.95} /></mesh>
    {[-1, 1].map(side => <mesh key={`x-${side}`} position={[side * RICE_PLOT.width / 2, 0.08, 0]}><boxGeometry args={[0.15, 0.16, RICE_PLOT.depth + 0.15]} /><meshStandardMaterial color="#968052" roughness={1} /></mesh>)}
    {[-1, 1].map(side => <mesh key={`z-${side}`} position={[0, 0.08, side * RICE_PLOT.depth / 2]}><boxGeometry args={[RICE_PLOT.width, 0.16, 0.15]} /><meshStandardMaterial color="#968052" roughness={1} /></mesh>)}
  </group>;
}
