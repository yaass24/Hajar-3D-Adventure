import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { BISHT_DESIGNS, BishtDesign, DesignMotif, PackagingStyle } from '@/constants/adventure';

type Profile = [number, number][];

/** Outer glass profiles (radius, height). Total height ~0.34-0.38. */
const PROFILES: Record<PackagingStyle, { pts: Profile; seg: number; liquidTop: number; labelY: [number, number]; labelR: number }> = {
  heritage: {
    pts: [[0.001, 0], [0.088, 0], [0.097, 0.012], [0.098, 0.17], [0.09, 0.205], [0.06, 0.24], [0.034, 0.262], [0.03, 0.3], [0.036, 0.305], [0.036, 0.318], [0.028, 0.32]],
    seg: 26, liquidTop: 0.235, labelY: [0.055, 0.165], labelR: 0.1,
  },
  modern: {
    pts: [[0.001, 0], [0.09, 0], [0.095, 0.01], [0.095, 0.25], [0.085, 0.27], [0.04, 0.29], [0.026, 0.3], [0.026, 0.34], [0.02, 0.342]],
    seg: 4, liquidTop: 0.275, labelY: [0.06, 0.21], labelR: 0.0675,
  },
  gift: {
    pts: [[0.001, 0], [0.098, 0], [0.11, 0.015], [0.112, 0.1], [0.1, 0.15], [0.06, 0.19], [0.03, 0.22], [0.026, 0.3], [0.033, 0.305], [0.033, 0.318], [0.024, 0.32]],
    seg: 28, liquidTop: 0.185, labelY: [0.03, 0.1], labelR: 0.114,
  },
};

const STYLE = {
  heritage: { glass: '#B9772F', glassOpacity: 0.42, label: '#F1E3C2', band: '#2F5E3E', cap: '#9C6B3E' },
  modern: { glass: '#E8EEE8', glassOpacity: 0.28, label: '#F5ECD9', band: '#C9A24E', cap: '#C9A24E' },
  gift: { glass: '#3A1E16', glassOpacity: 0.62, label: '#2A1A14', band: '#7E2431', cap: '#B8913F' },
} as const;

function radiusAt(pts: Profile, y: number) {
  for (let i = 1; i < pts.length; i++) {
    const [r0, y0] = pts[i - 1], [r1, y1] = pts[i];
    if (y >= y0 && y <= y1) return y1 === y0 ? r1 : r0 + (r1 - r0) * (y - y0) / (y1 - y0);
  }
  return pts[pts.length - 1][0];
}

export function Bottle3D({ packaging, motif, bishtDesign, fill = 1 }: { packaging: PackagingStyle; motif: DesignMotif; bishtDesign: BishtDesign | null; fill?: number }) {
  const prof = PROFILES[packaging], style = STYLE[packaging];
  const thread = BISHT_DESIGNS.find(b => b.key === bishtDesign)?.color ?? '#C9A24E';
  const level = Math.max(0, Math.min(1, fill));

  const glass = useMemo(() => new THREE.LatheGeometry(prof.pts.map(([r, y]) => new THREE.Vector2(r, y)), prof.seg), [prof]);
  const liquid = useMemo(() => {
    if (level < 0.02) return null;
    const top = 0.008 + (prof.liquidTop - 0.008) * level;
    const pts: THREE.Vector2[] = [new THREE.Vector2(0.001, 0.008)];
    prof.pts.forEach(([r, y]) => { if (y > 0.008 && y < top) pts.push(new THREE.Vector2(r * 0.9, y)); });
    pts.push(new THREE.Vector2(radiusAt(prof.pts, top) * 0.9, top), new THREE.Vector2(0.001, top));
    return new THREE.LatheGeometry(pts, prof.seg);
  }, [prof, level]);
  useEffect(() => () => glass.dispose(), [glass]);
  useEffect(() => () => liquid?.dispose(), [liquid]);

  const [ly0, ly1] = prof.labelY, lh = ly1 - ly0, lmid = (ly0 + ly1) / 2;
  const square = packaging === 'modern';
  const faceZ = square ? prof.labelR + 0.004 : prof.labelR + 0.002;
  const showRock = motif === 'rock' || motif === 'both';
  const showArch = motif === 'arch' || motif === 'both';
  const motifY = motif === 'both' ? [lmid + lh * 0.18, lmid - lh * 0.22] : [lmid, lmid];

  return <group>
    {/* liquid first so the glass shell blends over it */}
    {liquid ? <mesh geometry={liquid} rotation={[0, square ? Math.PI / 4 : 0, 0]} renderOrder={1}>
      <meshStandardMaterial color="#4A1A08" emissive="#2A0C02" emissiveIntensity={0.35} roughness={0.18} metalness={0.05} />
    </mesh> : null}
    <mesh geometry={glass} rotation={[0, square ? Math.PI / 4 : 0, 0]} renderOrder={2}>
      <meshStandardMaterial color={style.glass} transparent opacity={style.glassOpacity} roughness={0.06} metalness={0.15} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
    {/* base ring */}
    <mesh position={[0, 0.004, 0]} rotation={[0, square ? Math.PI / 4 : 0, 0]}><cylinderGeometry args={[radiusAt(prof.pts, 0.004) * 0.96, radiusAt(prof.pts, 0.004) * 0.96, 0.008, prof.seg]} /><meshStandardMaterial color={style.glass} roughness={0.2} /></mesh>

    {/* label */}
    {square
      ? <group position={[0, lmid, faceZ]}>
        <mesh><boxGeometry args={[0.12, lh, 0.004]} /><meshStandardMaterial color={style.label} roughness={0.7} /></mesh>
        {[-1, 1].map(s => <mesh key={s} position={[0, s * (lh / 2 - 0.01), 0.003]}><boxGeometry args={[0.112, 0.004, 0.002]} /><meshStandardMaterial color={thread} metalness={0.6} roughness={0.35} /></mesh>)}
      </group>
      : <group>
        <mesh position={[0, lmid, 0]}><cylinderGeometry args={[prof.labelR, prof.labelR, lh, prof.seg, 1, true, -Math.PI * 0.42, Math.PI * 0.84]} /><meshStandardMaterial color={style.label} roughness={0.75} side={THREE.DoubleSide} /></mesh>
        {[ly0 + 0.006, ly1 - 0.006].map(y => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[prof.labelR + 0.002, 0.0028, 4, prof.seg]} /><meshStandardMaterial color={packaging === 'heritage' ? style.band : thread} metalness={0.4} roughness={0.4} /></mesh>)}
      </group>}

    {/* motif relief on label front */}
    <group position={[0, 0, faceZ + 0.003]}>
      {showArch ? [-1, 0, 1].map(i => <mesh key={i} position={[i * 0.03, motifY[0] - 0.012, 0]}>
        <torusGeometry args={[0.012, 0.0026, 4, 12, Math.PI]} /><meshStandardMaterial color={thread} metalness={0.55} roughness={0.35} />
      </mesh>) : null}
      {showArch ? [-1, 0, 1].flatMap(i => [-1, 1].map(s => <mesh key={`${i}${s}`} position={[i * 0.03 + s * 0.012, motifY[0] - 0.02, 0]}><boxGeometry args={[0.005, 0.016, 0.004]} /><meshStandardMaterial color={thread} metalness={0.55} roughness={0.35} /></mesh>)) : null}
      {showRock ? [0, 1, 2].map(row => <group key={row} position={[0, motifY[1] + (row - 1) * 0.011, 0]}>
        {Array.from({ length: 7 }, (_, i) => <mesh key={i} position={[(i - 3) * 0.013, Math.sin(i * 1.3 + row) * 0.003, 0]} rotation={[0, 0, Math.sin(i + row) * 0.4]}>
          <boxGeometry args={[0.013, 0.004 + (row === 1 ? 0.002 : 0), 0.004]} /><meshStandardMaterial color={row === 1 ? '#B98247' : thread} metalness={row === 1 ? 0.1 : 0.5} roughness={0.5} />
        </mesh>)}
      </group>) : null}
      {motif === 'none' ? <mesh position={[0, lmid, 0]} rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[0.022, 0.022, 0.003]} /><meshStandardMaterial color={thread} metalness={0.5} roughness={0.4} /></mesh> : null}
      {/* embroidered stitch row like bisht zari edging */}
      {Array.from({ length: 9 }, (_, i) => <mesh key={`st${i}`} position={[(i - 4) * 0.012, ly0 + 0.014, 0]} rotation={[0, 0, i % 2 ? 0.6 : -0.6]}><boxGeometry args={[0.008, 0.0025, 0.003]} /><meshStandardMaterial color={thread} metalness={0.5} roughness={0.4} /></mesh>)}
    </group>

    {/* closure */}
    {packaging === 'heritage' ? <group>
      <mesh position={[0, 0.33, 0]}><cylinderGeometry args={[0.031, 0.027, 0.04, 14]} /><meshStandardMaterial color="#B68B5C" roughness={1} /></mesh>
      <mesh position={[0, 0.355, 0]}><cylinderGeometry args={[0.045, 0.045, 0.016, 16]} /><meshStandardMaterial color={style.cap} roughness={0.6} /></mesh>
      <mesh position={[0, 0.268, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.04, 0.007, 5, 18]} /><meshStandardMaterial color={style.band} roughness={0.8} /></mesh>
      <mesh position={[0.03, 0.245, 0.03]} rotation={[0.3, 0, 0.5]}><boxGeometry args={[0.012, 0.05, 0.003]} /><meshStandardMaterial color={style.band} /></mesh>
    </group> : null}
    {packaging === 'modern' ? <group>
      <mesh position={[0, 0.355, 0]}><cylinderGeometry args={[0.032, 0.032, 0.035, 20]} /><meshStandardMaterial color={style.cap} metalness={0.85} roughness={0.25} /></mesh>
      <mesh position={[0, 0.374, 0]}><cylinderGeometry args={[0.028, 0.032, 0.004, 20]} /><meshStandardMaterial color="#E3C77E" metalness={0.9} roughness={0.2} /></mesh>
    </group> : null}
    {packaging === 'gift' ? <group>
      <mesh position={[0, 0.335, 0]}><cylinderGeometry args={[0.04, 0.036, 0.04, 16]} /><meshStandardMaterial color={style.cap} metalness={0.8} roughness={0.3} /></mesh>
      <mesh position={[0, 0.37, 0]} scale={[1, 0.7, 1]}><sphereGeometry args={[0.04, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color={style.cap} metalness={0.8} roughness={0.3} /></mesh>
      <mesh position={[0, 0.405, 0]}><sphereGeometry args={[0.011, 10, 8]} /><meshStandardMaterial color="#E3C77E" metalness={0.9} roughness={0.2} /></mesh>
      {/* ribbon: neck band + bow + two crossing body bands */}
      <mesh position={[0, 0.215, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.034, 0.006, 5, 18]} /><meshStandardMaterial color={style.band} roughness={0.5} /></mesh>
      {[-1, 1].map(s => <mesh key={s} position={[s * 0.022, 0.222, 0.03]} rotation={[0, 0, s * 0.5]} scale={[1.4, 0.8, 0.5]}><torusGeometry args={[0.014, 0.005, 5, 12]} /><meshStandardMaterial color={style.band} roughness={0.5} /></mesh>)}
      {[-1, 1].map(s => <mesh key={`t${s}`} position={[s * 0.012, 0.19, 0.035]} rotation={[0.2, 0, s * 0.25]}><boxGeometry args={[0.009, 0.05, 0.003]} /><meshStandardMaterial color={style.band} /></mesh>)}
      <mesh position={[0, 0.07, 0]}><cylinderGeometry args={[0.1135, 0.1135, 0.014, 28, 1, true]} /><meshStandardMaterial color={style.band} roughness={0.5} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0.045, 0.16, 0.05]} rotation={[0.2, 0.6, -0.25]}><boxGeometry args={[0.035, 0.045, 0.002]} /><meshStandardMaterial color="#F1E3C2" /></mesh>
    </group> : null}
  </group>;
}
