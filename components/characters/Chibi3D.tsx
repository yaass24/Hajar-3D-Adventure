import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ExpoTextureLoader, useFrame, useLoader } from '@/components/oasis-3d/runtime';
import { Basket3D, GroundShadow } from '@/components/oasis-3d/models';
import { CHARACTER_DEPTH } from '@/constants/characterDepth';
import { NakhoolHero3D, SaudHero3D } from './HeroCharacters';
import { CAST, CastKey, HajarPerson } from './HajarCast';
import type { HeroAction } from './characterKit';
import { LibraryCharacter } from '@/components/assets/LibraryCharacter';
import type { AssetId } from '@/components/assets/assetIds';
import { MAIN_MENU_COSTUME, PLAYER_COSTUMES, PlayerCostumeConfig, PlayerCostumeKey } from '@/constants/playerCostumes';

/**
 * Chibi character family that follows the approved HAJAR character sheet:
 * oversized round heads, dot eyes with a white catch-light, rosy cheeks, short robed bodies.
 * Everything is built from primitives and offline DataTextures so it runs on Expo GL.
 */

export type Action = 'idle' | 'harvest' | 'talk' | 'craft' | 'wave';
export type NpcKind = 'grandfather' | 'elder' | 'nokhatha' | 'farmer' | 'friend' | 'girl' | 'mother' | 'host' | 'craftsman';

const SKIN = '#E8B48A';
const SKIN_LIGHT = '#F1C59E';
const GOLD = '#D4A23C';
const GOLD_DEEP = '#A9781F';
const INK = '#1E1712';

// Body metrics (metres). Total height ≈ 1.72, close to the old Person3D so cameras and labels still fit.
const HEAD_Y = 1.3;
const HEAD_R = 0.34;
const SHOULDER_Y = 0.92;

/* ---------------- character-sheet sprites ---------------- */

/**
 * The approved character art, cut out of the character sheet, shown as camera-facing cut-outs.
 * This keeps every character exactly as drawn; the 3D primitives below remain as a fallback.
 */
const SPRITES = {
  saud: require('@/assets/images/characters/saud.png'),
  nakhool: require('@/assets/images/characters/nakhool.png'),
  grandfather: require('@/assets/images/characters/grandfather.png'),
  mother: require('@/assets/images/characters/mother.png'),
  friend: require('@/assets/images/characters/friend.png'),
  nokhatha: require('@/assets/images/characters/nokhatha.png'),
  girl: require('@/assets/images/characters/girl.png'),
  elder: require('@/assets/images/characters/elder.png'),
} as const;
export type SpriteName = keyof typeof SPRITES;

const SPRITE_BACKS: Record<SpriteName, number> = {
  saud: require('@/assets/images/characters/saud-back.png'),
  nakhool: require('@/assets/images/characters/nakhool-back.png'),
  grandfather: require('@/assets/images/characters/grandfather-back.png'),
  mother: require('@/assets/images/characters/mother-back.png'),
  friend: require('@/assets/images/characters/friend-back.png'),
  nokhatha: require('@/assets/images/characters/nokhatha-back.png'),
  girl: require('@/assets/images/characters/girl-back.png'),
  elder: require('@/assets/images/characters/elder-back.png'),
};

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function decodeBase64(s: string) {
  const out = new Uint8Array(Math.floor(s.replace(/=+$/, '').length * 3 / 4));
  let o = 0, buf = 0, bits = 0;
  for (let i = 0; i < s.length; i++) {
    const v = B64.indexOf(s[i]);
    if (v < 0) continue;
    buf = (buf << 6) | v; bits += 6;
    if (bits >= 8) { bits -= 8; out[o++] = (buf >> bits) & 255; }
  }
  return out;
}

/**
 * "Inflated" 3D figure built from the character art: the silhouette is given a rounded depth
 * (thicker in the middle, thin at the edges), the front shows the approved drawing and the back a
 * matching back view. It turns with the character and is lit by the scene like any other model.
 */
function inflatedGeometry(name: SpriteName, size: number, back: boolean) {
  const { g: G, t, d } = CHARACTER_DEPTH[name];
  const q = decodeBase64(d);
  const depth = (i: number, j: number) => (q[j * (G + 1) + i] / 255) * t * size;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const index = new Int32Array((G + 1) * (G + 1)).fill(-1);
  const vert = (i: number, j: number) => {
    const k = j * (G + 1) + i;
    if (index[k] >= 0) return index[k];
    const z = depth(i, j) * (back ? -0.85 : 1);
    pos.push((i / G - 0.5) * size, (1 - j / G) * size, z);
    uv.push(i / G, 1 - j / G);
    index[k] = pos.length / 3 - 1;
    return index[k];
  };
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
    const inside = q[j * (G + 1) + i] + q[j * (G + 1) + i + 1] + q[(j + 1) * (G + 1) + i] + q[(j + 1) * (G + 1) + i + 1];
    if (inside === 0) continue;
    const a = vert(i, j), b = vert(i + 1, j), c = vert(i, j + 1), e = vert(i + 1, j + 1);
    if (back) idx.push(a, b, c, b, e, c); else idx.push(a, c, b, b, c, e);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function InflatedFigure({ name, height, walking, action }: { name: SpriteName; height: number; walking: boolean; action: Action }) {
  const [front, back] = useLoader(ExpoTextureLoader, [SPRITES[name], SPRITE_BACKS[name]]) as THREE.Texture[];
  useEffect(() => {
    for (const tex of [front, back]) { tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.needsUpdate = true; }
  }, [front, back]);
  const size = height * 512 / 500;
  const geos = useMemo(() => [inflatedGeometry(name, size, false), inflatedGeometry(name, size, true)], [name, size]);
  useEffect(() => () => geos.forEach(g => g.dispose()), [geos]);
  const body = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const b = body.current;
    if (!b) return;
    const t = clock.elapsedTime;
    if (walking) {
      b.position.y = Math.abs(Math.sin(t * 9)) * 0.07;
      b.rotation.z = Math.sin(t * 9) * 0.07;
      b.rotation.x = 0.06;
      b.scale.set(1, 1, 1);
    } else {
      b.position.y = 0;
      b.rotation.x = 0;
      b.rotation.z = action === 'talk' || action === 'wave' ? Math.sin(t * 6) * 0.03 : 0;
      b.scale.set(1 - Math.sin(t * 2) * 0.008, 1 + Math.sin(t * 2) * 0.012, 1);
    }
  });
  return <group ref={body}>
    <mesh geometry={geos[0]} castShadow><meshStandardMaterial map={front} alphaTest={0.45} roughness={0.7} /></mesh>
    <mesh geometry={geos[1]} castShadow><meshStandardMaterial map={back} alphaTest={0.45} roughness={0.75} /></mesh>
  </group>;
}

export function CharacterSprite({ name, height = 1.75, walking = false, action = 'idle' }: { name: SpriteName; height?: number; walking?: boolean; action?: Action }) {
  return <group>
    <GroundShadow size={0.8} />
    <Suspense fallback={null}><InflatedFigure name={name} height={height} walking={walking} action={action} /></Suspense>
  </group>;
}

/* ---------------- textures ---------------- */

type Pattern = 'gingham-blue' | 'gingham-red' | 'shemagh' | 'crochet' | 'stripes-blue' | 'nakhool-head' | 'nakhool-body' | 'girl-dress' | 'girl-cap';

function patternTexture(kind: Pattern) {
  const size = 64, data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let c: number[];
    if (kind === 'gingham-blue' || kind === 'gingham-red') {
      const a = Math.floor(x / 8) % 2 === 0, b = Math.floor(y / 8) % 2 === 0;
      const deep = kind === 'gingham-blue' ? [38, 84, 168] : [176, 40, 40];
      const mid = kind === 'gingham-blue' ? [128, 160, 214] : [214, 128, 120];
      c = a && b ? deep : a || b ? mid : [246, 246, 242];
    } else if (kind === 'shemagh') {
      const a = Math.floor(x / 6) % 2 === 0, b = Math.floor(y / 6) % 2 === 0;
      c = a && b ? [196, 42, 42] : a !== b ? [226, 150, 146] : [250, 246, 238];
    } else if (kind === 'crochet') {
      const dot = (x % 8 - 4) ** 2 + (y % 8 - 4) ** 2 < 5;
      c = dot ? [34, 30, 28] : [250, 249, 244];
    } else if (kind === 'stripes-blue') {
      c = Math.floor(x / 5) % 3 === 0 ? [32, 78, 160] : Math.floor(x / 5) % 3 === 1 ? [246, 246, 242] : [92, 136, 204];
    } else if (kind === 'nakhool-head') {
      // Blocky bark: offset brick rows like the low-poly trunk on the character art.
      const row = Math.floor(y / 16), off = row % 2 ? 16 : 0;
      const col = Math.floor((x + off) / 32);
      const seam = y % 16 === 0 || (x + off) % 32 === 0;
      const tone = (col + row) % 2;
      c = seam ? [138, 86, 44] : tone === 0 ? [186, 126, 70] : [172, 114, 60];
    } else if (kind === 'nakhool-body') {
      const band = Math.floor(y / 8) % 2 === 0;
      c = band ? [150, 96, 44] : [226, 176, 64];
      if (y % 8 === 0) c = [116, 72, 32];
    } else if (kind === 'girl-dress') {
      const cx = x % 16, cy = y % 16;
      const cross = (Math.abs(cx - cy) < 1.5 || Math.abs(cx + cy - 15) < 1.5) && cx > 3 && cx < 12 && cy > 3 && cy < 12;
      c = cross ? [240, 196, 64] : [206, 44, 36];
    } else {
      const dot = (x % 10 - 5) ** 2 + (y % 10 - 5) ** 2 < 6;
      c = dot ? [244, 200, 70] : [196, 36, 34];
    }
    const i = (y * size + x) * 4;
    data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255;
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = kind === 'nakhool-head' ? THREE.NearestFilter : THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

function usePattern(kind: Pattern | null, repeat: [number, number] = [2, 2]) {
  const tex = useMemo(() => {
    if (!kind) return null;
    const t = patternTexture(kind);
    t.repeat.set(repeat[0], repeat[1]);
    return t;
  }, [kind, repeat[0], repeat[1]]);
  useEffect(() => () => tex?.dispose(), [tex]);
  return tex;
}

/* ---------------- shared parts ---------------- */

/** Rounded cube: the soft blocky head shape of the character sheet. */
function roundedBox(w: number, h: number, d: number, r: number, seg = 6) {
  const g = new THREE.BoxGeometry(w, h, d, seg, seg, seg);
  const pos = g.getAttribute('position'), v = new THREE.Vector3(), c = new THREE.Vector3();
  const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    c.set(Math.max(-hx, Math.min(hx, v.x)), Math.max(-hy, Math.min(hy, v.y)), Math.max(-hz, Math.min(hz, v.z)));
    v.sub(c).normalize().multiplyScalar(r).add(c);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
const HEAD_W = 0.62, HEAD_H = 0.6, HEAD_D = 0.54;
const HEAD_GEO = roundedBox(HEAD_W, HEAD_H, HEAD_D, 0.16, 3);
const GHUTRA_GEO = roundedBox(HEAD_W + 0.1, HEAD_H + 0.08, HEAD_D + 0.02, 0.19, 3);

const MOUTH = (() => {
  const s = new THREE.Shape();
  s.moveTo(-0.075, 0);
  s.lineTo(0.075, 0);
  s.quadraticCurveTo(0.072, -0.085, 0, -0.088);
  s.quadraticCurveTo(-0.072, -0.085, -0.075, 0);
  return s;
})();
const TONGUE = (() => {
  const s = new THREE.Shape();
  s.moveTo(-0.045, -0.05);
  s.quadraticCurveTo(0, -0.03, 0.045, -0.05);
  s.quadraticCurveTo(0.03, -0.083, 0, -0.084);
  s.quadraticCurveTo(-0.03, -0.083, -0.045, -0.05);
  return s;
})();

function OpenSmile({ z, scale = 1 }: { z: number; scale?: number }) {
  return <group position={[0, 0, z]} scale={scale}>
    <mesh><shapeGeometry args={[MOUTH, 12]} /><meshStandardMaterial flatShading color="#5E1712" roughness={0.7} /></mesh>
    <mesh position={[0, 0, 0.002]}><shapeGeometry args={[TONGUE, 10]} /><meshStandardMaterial flatShading color="#E0453C" roughness={0.6} /></mesh>
    <mesh position={[0, -0.006, 0.001]}><boxGeometry args={[0.12, 0.012, 0.001]} /><meshStandardMaterial flatShading color="#FFFFFF" roughness={0.5} /></mesh>
  </group>;
}

const SMILE = (() => {
  const s = new THREE.Shape();
  s.moveTo(-0.075, 0.012);
  s.quadraticCurveTo(0, -0.012, 0.075, 0.012);
  s.quadraticCurveTo(0.06, -0.062, 0, -0.068);
  s.quadraticCurveTo(-0.06, -0.062, -0.075, 0.012);
  return s;
})();

function Face({ skin = SKIN, beard, mustache = false, brows = '#4A3020', smile = true, ears = false }: { skin?: string; beard?: string | null; mustache?: boolean | string; brows?: string; smile?: boolean; ears?: boolean }) {
  const z = HEAD_D / 2;
  return <group position={[0, HEAD_Y, 0]}>
    <mesh geometry={HEAD_GEO}><meshStandardMaterial flatShading color={skin} roughness={0.7} /></mesh>
    {ears ? [-1, 1].map(s => <mesh key={s} position={[s * HEAD_W / 2, -0.02, 0]} scale={[0.45, 0.8, 0.6]}><sphereGeometry args={[0.075, 10, 7]} /><meshStandardMaterial flatShading color={skin} roughness={0.8} /></mesh>) : null}
    {[-1, 1].map(s => <group key={s}>
      <mesh position={[s * 0.12, 0.03, z - 0.005]} scale={[0.82, 1.08, 0.4]}><sphereGeometry args={[0.058, 10, 7]} /><meshStandardMaterial flatShading color={INK} roughness={0.3} /></mesh>
      <mesh position={[s * 0.12 - 0.016, 0.056, z + 0.018]}><sphereGeometry args={[0.016, 10, 7]} /><meshBasicMaterial color="#FFFFFF" toneMapped={false} /></mesh>
      <mesh position={[s * 0.125, 0.125, z - 0.004]} rotation={[0, 0, s * -0.16]} scale={[1, 0.3, 0.35]}><sphereGeometry args={[0.058, 10, 7]} /><meshStandardMaterial flatShading color={brows} roughness={0.9} /></mesh>
      <mesh position={[s * 0.2, -0.07, z - 0.01]} scale={[1, 0.6, 0.25]}><sphereGeometry args={[0.055, 10, 7]} /><meshStandardMaterial flatShading color="#F08C7A" transparent opacity={0.4} depthWrite={false} roughness={1} /></mesh>
    </group>)}
    <mesh position={[0, -0.035, z + 0.012]} scale={[1, 0.9, 0.9]}><sphereGeometry args={[0.04, 10, 7]} /><meshStandardMaterial flatShading color={SKIN_LIGHT} roughness={0.6} /></mesh>
    {smile && !beard ? <group position={[0, -0.095, 0]}><OpenSmile z={z + 0.003} /></group> : null}
    {beard ? <>
      <mesh position={[0, -0.2, 0.1]} scale={[1.05, 0.8, 0.85]}><sphereGeometry args={[0.27, 10, 7, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55]} /><meshStandardMaterial flatShading color={beard} roughness={1} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, -0.26, 0.17]} scale={[1, 1.05, 0.8]}><sphereGeometry args={[0.16, 10, 7]} /><meshStandardMaterial flatShading color={beard} roughness={1} /></mesh>
      {smile ? <group position={[0, -0.115, 0]}><OpenSmile z={z + 0.03} scale={0.7} /></group> : null}
    </> : null}
    {mustache ? [-1, 1].map(s => <mesh key={s} position={[s * 0.05, -0.075, z + 0.02]} rotation={[0, 0, s * 0.35]} scale={[1, 0.4, 0.45]}><sphereGeometry args={[0.055, 10, 7]} /><meshStandardMaterial flatShading color={typeof mustache === 'string' ? mustache : beard ?? INK} roughness={1} /></mesh>) : null}
  </group>;
}

/** White ghutra framing the face and falling to the chest, optional black double agal. */
function Ghutra({ color = '#FAFAF6', agal = true, band }: { color?: string; agal?: boolean; band?: string }) {
  return <group position={[0, HEAD_Y, 0]}>
    <mesh geometry={GHUTRA_GEO} position={[0, 0.045, -0.06]}><meshStandardMaterial flatShading color={color} roughness={0.9} /></mesh>
    {/* front fold across the forehead */}
    <mesh position={[0, 0.2, HEAD_D / 2 - 0.05]} scale={[1, 0.55, 0.5]}><boxGeometry args={[HEAD_W + 0.08, 0.12, 0.1]} /><meshStandardMaterial flatShading color={color} roughness={0.9} /></mesh>
    {/* cloth falling past the cheeks to the chest */}
    {[-1, 1].map(s => <mesh key={s} position={[s * (HEAD_W / 2 + 0.02), -0.36, 0.0]} rotation={[0.08, 0, s * 0.06]}><boxGeometry args={[0.1, 0.55, 0.42]} /><meshStandardMaterial flatShading color={color} roughness={0.9} /></mesh>)}
    <mesh position={[0, -0.36, -0.2]} rotation={[0.1, 0, 0]}><boxGeometry args={[HEAD_W + 0.12, 0.6, 0.12]} /><meshStandardMaterial flatShading color={color} roughness={0.9} /></mesh>
    {agal ? [0, 1].map(i => <mesh key={i} position={[0, 0.235 + i * 0.075, -0.06]} rotation={[Math.PI / 2 + 0.1, 0, 0]} scale={[1.08, 0.95, 1]}><torusGeometry args={[0.31 - i * 0.012, 0.045, 6, 14]} /><meshStandardMaterial flatShading color="#141210" roughness={0.55} /></mesh>) : null}
    {band ? <mesh position={[0, 0.235, -0.06]} rotation={[Math.PI / 2 + 0.1, 0, 0]} scale={[1.08, 0.95, 1.6]}><torusGeometry args={[0.31, 0.05, 6, 14]} /><meshStandardMaterial flatShading color={band} roughness={0.85} /></mesh> : null}
  </group>;
}

function Cap({ tex, color = '#FAFAF6', height = 0.17, brim }: { tex?: THREE.Texture | null; color?: string; height?: number; brim?: string }) {
  return <group position={[0, HEAD_Y + 0.24, 0]}>
    <mesh><cylinderGeometry args={[HEAD_R * 0.9, HEAD_R * 0.96, height, 10]} /><meshStandardMaterial flatShading color={tex ? '#FFFFFF' : color} map={tex ?? null} roughness={0.9} /></mesh>
    <mesh position={[0, height / 2, 0]} scale={[1, 0.32, 1]}><sphereGeometry args={[HEAD_R * 0.9, 10, 7, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial flatShading color={tex ? '#FFFFFF' : color} map={tex ?? null} roughness={0.9} /></mesh>
    {brim ? <mesh position={[0, -height / 2 + 0.02, 0]}><torusGeometry args={[HEAD_R * 0.95, 0.03, 6, 14]} /><meshStandardMaterial flatShading color={brim} roughness={0.9} /></mesh> : null}
  </group>;
}

function Turban({ tex }: { tex: THREE.Texture | null }) {
  return <group position={[0, HEAD_Y + 0.22, 0]}>
    <mesh scale={[1, 0.62, 1]}><torusGeometry args={[HEAD_R * 0.9, 0.12, 6, 14]} /><meshStandardMaterial flatShading map={tex} roughness={0.95} /></mesh>
    <mesh position={[0, 0.06, 0]} scale={[1, 0.45, 1]}><sphereGeometry args={[HEAD_R * 0.86, 10, 7, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial flatShading map={tex} roughness={0.95} /></mesh>
    <mesh position={[0.22, -0.12, -0.18]} rotation={[0.3, 0, -0.4]} scale={[0.45, 1, 0.3]}><sphereGeometry args={[0.16, 10, 7]} /><meshStandardMaterial flatShading map={tex} roughness={0.95} /></mesh>
  </group>;
}

/** Ankle-length thobe / dress body with optional pattern. */
function Robe({ color = '#F8F6F0', tex, length = 0.86, flare = 0.31, placket = true }: { color?: string; tex?: THREE.Texture | null; length?: number; flare?: number; placket?: boolean }) {
  return <group>
    <mesh position={[0, SHOULDER_Y - length / 2 + 0.02, 0]}><cylinderGeometry args={[0.25, flare, length, 10]} /><meshStandardMaterial flatShading color={tex ? '#FFFFFF' : color} map={tex ?? null} roughness={0.92} /></mesh>
    <mesh position={[0, SHOULDER_Y + 0.01, 0]} scale={[1, 0.42, 0.92]}><sphereGeometry args={[0.27, 10, 7]} /><meshStandardMaterial flatShading color={tex ? '#FFFFFF' : color} map={tex ?? null} roughness={0.92} /></mesh>
    {placket ? <mesh position={[0, SHOULDER_Y - 0.16, 0.25]} rotation={[-0.06, 0, 0]}><boxGeometry args={[0.035, 0.26, 0.012]} /><meshStandardMaterial flatShading color="#E6E1D6" roughness={0.9} /></mesh> : null}
  </group>;
}

/** Open-front cloak with gold-embroidered front edges, like Saud's black bisht. */
function Bisht({ color = '#141414', trim = GOLD, length = 0.8 }: { color?: string; trim?: string; length?: number }) {
  const gap = 0.62;
  return <group>
    <mesh position={[0, SHOULDER_Y - length / 2 + 0.03, 0]} rotation={[0, gap / 2, 0]}>
      <cylinderGeometry args={[0.285, 0.37, length, 10, 1, true, 0, Math.PI * 2 - gap]} />
      <meshStandardMaterial flatShading color={color} roughness={0.85} side={THREE.DoubleSide} />
    </mesh>
    <mesh position={[0, SHOULDER_Y + 0.02, 0]} scale={[1, 0.45, 0.95]}><sphereGeometry args={[0.3, 10, 7, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial flatShading color={color} roughness={0.85} /></mesh>
    {[-1, 1].map(s => {
      const a = s * gap / 2;
      const midR = 0.325;
      return <group key={s}>
        <mesh position={[Math.sin(a) * midR + s * 0.012, SHOULDER_Y - length / 2 + 0.03, Math.cos(a) * midR + 0.005]} rotation={[-0.1, a, s * -0.05]}>
          <boxGeometry args={[0.055, length, 0.02]} /><meshStandardMaterial flatShading color={trim} metalness={0.45} roughness={0.4} />
        </mesh>
        <mesh position={[Math.sin(a) * midR + s * 0.042, SHOULDER_Y - length / 2 + 0.03, Math.cos(a) * midR - 0.01]} rotation={[-0.1, a, s * -0.05]}>
          <boxGeometry args={[0.02, length, 0.02]} /><meshStandardMaterial flatShading color={GOLD_DEEP} metalness={0.4} roughness={0.45} />
        </mesh>
      </group>;
    })}
    <mesh position={[0, SHOULDER_Y - length + 0.06, 0]} rotation={[Math.PI / 2, 0, gap / 2 + Math.PI / 2]}><torusGeometry args={[0.365, 0.014, 6, 14, Math.PI * 2 - gap]} /><meshStandardMaterial flatShading color={trim} metalness={0.45} roughness={0.4} /></mesh>
  </group>;
}

function Sandals({ color = '#5B3A22' }: { color?: string }) {
  return <>
    <mesh position={[0, 0.018, 0.04]} scale={[1, 0.3, 1.45]}><sphereGeometry args={[0.085, 10, 7]} /><meshStandardMaterial flatShading color={color} roughness={0.8} /></mesh>
    <mesh position={[0, 0.05, 0.05]} scale={[1, 0.62, 1.25]}><sphereGeometry args={[0.07, 10, 7]} /><meshStandardMaterial flatShading color={SKIN} roughness={0.8} /></mesh>
    <mesh position={[0, 0.07, 0.07]} rotation={[0.2, 0, 0]}><boxGeometry args={[0.13, 0.025, 0.035]} /><meshStandardMaterial flatShading color={color} roughness={0.8} /></mesh>
  </>;
}

/* ---------------- animation rig ---------------- */

function useRig(walking: boolean, action: Action) {
  const root = useRef<THREE.Group>(null);
  const left = useRef<THREE.Group>(null), right = useRef<THREE.Group>(null);
  const lf = useRef<THREE.Group>(null), rf = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime, swing = walking ? Math.sin(t * 9) : 0;
    if (root.current) {
      root.current.position.y = walking ? Math.abs(Math.sin(t * 9)) * 0.035 : Math.sin(t * 1.8) * 0.006;
      root.current.rotation.z = walking ? Math.sin(t * 9) * 0.03 : 0;
    }
    if (lf.current) lf.current.rotation.x = swing * 0.55;
    if (rf.current) rf.current.rotation.x = -swing * 0.55;
    if (left.current) {
      left.current.rotation.x = walking ? -swing * 0.6 : action === 'craft' ? -0.9 : Math.sin(t * 1.6) * 0.03;
      left.current.rotation.z = -0.12;
    }
    if (right.current) {
      right.current.rotation.x = action === 'harvest' ? -0.9 - Math.max(0, Math.sin(t * 2.5)) * 1.2
        : action === 'craft' ? -1 + Math.sin(t * 5) * 0.2
          : action === 'talk' ? -0.55 + Math.sin(t * 2) * 0.15
            : walking ? swing * 0.6 : 0;
      right.current.rotation.z = action === 'wave' ? 2.4 + Math.sin(t * 4.4) * 0.2 : 0.12;
    }
  });
  return { root, left, right, lf, rf };
}

function Arm({ side, sleeve, cuff, short = false, refObj }: { side: -1 | 1; sleeve: string; cuff?: string; short?: boolean; refObj: React.RefObject<THREE.Group | null> }) {
  return <group ref={refObj} position={[side * 0.27, SHOULDER_Y - 0.02, 0]}>
    <mesh position={[side * 0.03, short ? -0.08 : -0.16, 0]} rotation={[0, 0, side * 0.12]}><capsuleGeometry args={[short ? 0.075 : 0.085, short ? 0.08 : 0.24, 5, 12]} /><meshStandardMaterial flatShading color={sleeve} roughness={0.9} /></mesh>
    {short ? <mesh position={[side * 0.045, -0.24, 0]}><capsuleGeometry args={[0.055, 0.14, 4, 10]} /><meshStandardMaterial flatShading color={SKIN} roughness={0.8} /></mesh> : null}
    {cuff ? <mesh position={[side * 0.05, -0.31, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.075, 0.016, 6, 14]} /><meshStandardMaterial flatShading color={cuff} metalness={0.4} roughness={0.45} /></mesh> : null}
    <mesh position={[side * 0.055, -0.37, 0.01]}><sphereGeometry args={[0.068, 10, 7]} /><meshStandardMaterial flatShading color={SKIN} roughness={0.8} /></mesh>
  </group>;
}

function Feet({ lf, rf, color }: { lf: React.RefObject<THREE.Group | null>; rf: React.RefObject<THREE.Group | null>; color?: string }) {
  return <>
    <group ref={lf} position={[-0.11, 0.1, 0]}><group position={[0, -0.1, 0]}><Sandals color={color} /></group></group>
    <group ref={rf} position={[0.11, 0.1, 0]}><group position={[0, -0.1, 0]}><Sandals color={color} /></group></group>
  </>;
}

/* ---------------- Saud (player) ---------------- */

/** Saud, rebuilt to the approved character reference (see HeroCharacters.tsx). */
export function Saud3D({ costume = MAIN_MENU_COSTUME, walking = false, action = 'idle', dates = 0, limes = 0 }: {
  costume?: PlayerCostumeKey; walking?: boolean; action?: Action; dates?: number; limes?: number;
}) {
  return <LibraryCharacter id="char.saud" walking={walking} fallback={<SaudHero3D costume={costume} walking={walking} action={action} dates={dates} limes={limes} />} />;
}

/** Primitive-built Saud kept as a fallback reference; not used in gameplay. */
export function SaudPrimitive3D({ costume = MAIN_MENU_COSTUME, walking = false, action = 'idle', dates = 0, limes = 0 }: {
  costume?: PlayerCostumeKey; walking?: boolean; action?: Action; dates?: number; limes?: number;
}) {
  const o: PlayerCostumeConfig = PLAYER_COSTUMES[costume];
  const rig = useRig(walking, action);
  const shemagh = usePattern(o.headwear === 'farmer-shemagh' ? 'shemagh' : null, [3, 1]);
  const crochet = usePattern(o.headwear === 'crochet-cap' ? 'crochet' : null, [6, 1]);
  const wrap = usePattern(o.waistWrap === 'blue-checkered' ? 'gingham-blue' : o.waistWrap === 'red-checkered' ? 'gingham-red' : o.lowerWrap === 'izar' ? 'gingham-blue' : null, [4, 2]);
  const sash = usePattern(o.shoulderCloth ? 'stripes-blue' : null, [3, 1]);
  const robe = o.fabricColor;
  return <group>
    <GroundShadow size={0.85} />
    <group ref={rig.root}>
      <Feet lf={rig.lf} rf={rig.rf} />
      <Robe color={robe} />
      {wrap ? <mesh position={[0, 0.3, 0]}><cylinderGeometry args={[0.285, 0.325, 0.5, 10]} /><meshStandardMaterial flatShading map={wrap} roughness={0.9} /></mesh> : null}
      {o.beltColor ? <mesh position={[0, 0.58, 0]}><cylinderGeometry args={[0.272, 0.276, 0.06, 10]} /><meshStandardMaterial flatShading color={o.beltColor} roughness={0.8} /></mesh> : null}
      {o.vestColor ? <mesh position={[0, 0.7, 0]} rotation={[0, 0.35, 0]}><cylinderGeometry args={[0.268, 0.29, 0.44, 10, 1, true, 0, Math.PI * 2 - 0.7]} /><meshStandardMaterial flatShading color={o.vestColor} roughness={0.85} side={THREE.DoubleSide} /></mesh> : null}
      {o.apronColor ? <mesh position={[0, 0.5, 0.27]} rotation={[-0.08, 0, 0]}><boxGeometry args={[0.36, 0.62, 0.02]} /><meshStandardMaterial flatShading color={o.apronColor} roughness={0.9} /></mesh> : null}
      {sash ? <mesh position={[0, 0.72, 0]} rotation={[0, 0, 0.6]}><torusGeometry args={[0.3, 0.045, 6, 14]} /><meshStandardMaterial flatShading map={sash} roughness={0.9} /></mesh> : null}
      {o.bisht ? <Bisht /> : null}
      <Arm side={-1} refObj={rig.left} sleeve={o.bisht ? '#141414' : robe} cuff={o.bisht ? GOLD : undefined} short={o.shortSleeves} />
      <Arm side={1} refObj={rig.right} sleeve={o.bisht ? '#141414' : robe} cuff={o.bisht ? GOLD : undefined} short={o.shortSleeves} />
      <Face ears={o.headwear === 'kufi' || o.headwear === 'crochet-cap'} />
      {o.headwear === 'ghutra' ? <Ghutra color={o.headwearColor} agal={o.agal} /> : null}
      {o.headwear === 'light-drape' ? <Ghutra color={o.headwearColor} agal={false} /> : null}
      {o.headwear === 'farmer-shemagh' ? <Turban tex={shemagh} /> : null}
      {o.headwear === 'kufi' ? <><Hair /><Cap color={o.headwearColor} height={0.13} /></> : null}
      {o.headwear === 'crochet-cap' ? <><Hair /><Cap tex={crochet} height={0.15} /></> : null}
      {dates > 0 ? <group position={[-0.52, 0.42, 0.08]} scale={0.7}><Basket3D count={dates} /></group> : null}
      {limes > 0 ? <group position={[0.52, 0.42, 0.08]} scale={0.6}><Basket3D limes count={limes} /></group> : null}
    </group>
  </group>;
}

function Hair({ color = '#1F1712' }: { color?: string }) {
  return <mesh geometry={HEAD_GEO} position={[0, HEAD_Y + 0.17, -0.035]} scale={[1.07, 0.5, 1.07]}>
    <meshStandardMaterial flatShading color={color} roughness={0.85} />
  </mesh>;
}

/* ---------------- Nakhool ---------------- */

/** Nakhool, rebuilt to the approved character reference (see HeroCharacters.tsx). */
export function NakhoolChibi3D({ walking = false, pose = 'idle' }: { walking?: boolean; pose?: 'idle' | 'point' | 'celebrate' | 'discover' | 'wave' }) {
  return <LibraryCharacter id="char.nakhool" walking={walking} fallback={<group scale={0.8}><NakhoolHero3D walking={walking} pose={pose} /></group>} />;
}

export function NakhoolPrimitive3D({ walking = false, pose = 'idle' }: { walking?: boolean; pose?: 'idle' | 'point' | 'celebrate' | 'discover' | 'wave' }) {
  const root = useRef<THREE.Group>(null), arm = useRef<THREE.Group>(null), other = useRef<THREE.Group>(null);
  const lf = useRef<THREE.Group>(null), rf = useRef<THREE.Group>(null);
  const bark = usePattern('nakhool-head', [2, 1.5]);
  const trunk = useMemo(() => roundedBox(0.5, 0.86, 0.44, 0.2, 7), []);
  const face = useMemo(() => roundedBox(0.36, 0.34, 0.06, 0.03, 3), []);
  useEffect(() => () => { trunk.dispose(); face.dispose(); }, [trunk, face]);
  const fronds = useMemo(() => {
    const list: { a: number; tilt: number; len: number; dark: boolean }[] = [];
    for (let i = 0; i < 9; i++) list.push({ a: i * Math.PI * 2 / 9, tilt: 1.15 + (i % 3) * 0.14, len: 0.5 + (i % 2) * 0.08, dark: i % 2 === 1 });
    for (let i = 0; i < 5; i++) list.push({ a: i * Math.PI * 2 / 5 + 0.3, tilt: 0.55, len: 0.42, dark: i % 2 === 0 });
    return list;
  }, []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime, swing = walking ? Math.sin(t * 9) : 0;
    if (root.current) root.current.position.y = pose === 'celebrate' ? Math.abs(Math.sin(t * 5)) * 0.2 : walking ? Math.abs(Math.sin(t * 9)) * 0.05 : Math.sin(t * 2) * 0.01;
    if (lf.current) lf.current.rotation.x = swing * 0.6;
    if (rf.current) rf.current.rotation.x = -swing * 0.6;
    if (arm.current) arm.current.rotation.z = pose === 'wave' ? 2.4 + Math.sin(t * 4.1) * 0.2 : pose === 'celebrate' ? 2.6 + Math.sin(t * 6) * 0.25 : pose === 'point' || pose === 'discover' ? 1.3 : 0.2;
    if (other.current) other.current.rotation.z = pose === 'celebrate' ? -2.6 - Math.sin(t * 6) * 0.25 : -0.2;
  });
  const cy = 0.6, fz = 0.22, fy = 0.72;
  return <group scale={0.8}>
    <GroundShadow size={0.65} />
    <group ref={root}>
      {[-1, 1].map(s => <group key={s} ref={s < 0 ? lf : rf} position={[s * 0.11, 0.17, 0]}>
        <mesh position={[0, -0.06, 0]}><capsuleGeometry args={[0.07, 0.07, 4, 10]} /><meshStandardMaterial flatShading color="#D9A066" roughness={0.8} /></mesh>
        <mesh position={[0, -0.14, 0.03]} scale={[1, 0.4, 1.3]}><sphereGeometry args={[0.08, 10, 7]} /><meshStandardMaterial flatShading color="#C98F57" roughness={0.8} /></mesh>
      </group>)}
      <mesh geometry={trunk} position={[0, cy, 0]}><meshStandardMaterial flatShading map={bark} roughness={0.85} /></mesh>
      {/* lighter carved face panel */}
      <mesh geometry={face} position={[0, fy, fz]}><meshStandardMaterial flatShading color="#E7B57E" roughness={0.8} /></mesh>
      {[0.36, 0.5].map(y => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.08, 0.94, 1]}><torusGeometry args={[0.235, 0.028, 6, 14]} /><meshStandardMaterial flatShading color="#F2C230" roughness={0.45} metalness={0.25} /></mesh>)}
      {[-1, 1].map(s => <group key={s} ref={s > 0 ? arm : other} position={[s * 0.25, 0.6, 0]}>
        <mesh position={[s * 0.04, -0.1, 0]} rotation={[0, 0, s * 0.15]}><capsuleGeometry args={[0.065, 0.13, 5, 10]} /><meshStandardMaterial flatShading color="#D9A066" roughness={0.75} /></mesh>
        <mesh position={[s * 0.06, -0.22, 0]}><sphereGeometry args={[0.07, 10, 7]} /><meshStandardMaterial flatShading color="#D9A066" roughness={0.75} /></mesh>
      </group>)}
      {[-1, 1].map(s => <group key={s}>
        <mesh position={[s * 0.075, fy + 0.03, fz + 0.035]} scale={[0.82, 1.05, 0.4]}><sphereGeometry args={[0.042, 10, 7]} /><meshStandardMaterial flatShading color={INK} roughness={0.3} /></mesh>
        <mesh position={[s * 0.075 - 0.011, fy + 0.048, fz + 0.05]}><sphereGeometry args={[0.012, 10, 7]} /><meshBasicMaterial color="#FFFFFF" toneMapped={false} /></mesh>
        <mesh position={[s * 0.13, fy - 0.035, fz + 0.03]} scale={[1, 0.6, 0.25]}><sphereGeometry args={[0.04, 10, 7]} /><meshStandardMaterial flatShading color="#F08C7A" transparent opacity={0.45} depthWrite={false} /></mesh>
      </group>)}
      <group position={[0, fy - 0.04, 0]}><OpenSmile z={fz + 0.033} scale={0.7} /></group>
      {/* chunky low-poly palm fronds */}
      <group position={[0, cy + 0.4, 0]}>
        {fronds.map((f, i) => <group key={i} rotation={[0, f.a, 0]}>
          <group rotation={[f.tilt, 0, 0]}>
            <mesh position={[0, f.len / 2, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1.7, 1, 0.22]}><coneGeometry args={[0.12, f.len, 4]} /><meshStandardMaterial color={f.dark ? '#5FA032' : '#8CC63F'} roughness={0.7} flatShading side={THREE.DoubleSide} /></mesh>
          </group>
        </group>)}
      </group>
    </group>
  </group>;
}

/* ---------------- supporting cast ---------------- */

const NPC_SPRITE: Record<NpcKind, SpriteName> = {
  grandfather: 'grandfather', elder: 'elder', nokhatha: 'nokhatha', farmer: 'elder', friend: 'friend',
  girl: 'girl', mother: 'mother', host: 'elder', craftsman: 'elder',
};
const NPC_HEIGHT: Partial<Record<NpcKind, number>> = { friend: 1.5, girl: 1.5 };

/** Library model for each NPC role (used only once delivered and approved; see ASSET_INVENTORY.md). */
const NPC_ASSET: Record<NpcKind, AssetId> = {
  grandfather: 'char.grandfather', elder: 'char.guide', nokhatha: 'char.nokhatha', farmer: 'char.farmer', friend: 'char.sailor',
  girl: 'char.girl', mother: 'char.mother', host: 'char.merchant', craftsman: 'char.craftsman',
};

/** Each in-game NPC role on the unified HAJAR character design system (HajarCast). */
const NPC_LOOK: Record<NpcKind, CastKey> = {
  grandfather: 'grandfather', elder: 'elder', nokhatha: 'nokhatha', farmer: 'farmer', friend: 'friend',
  girl: 'girl', mother: 'mother', host: 'host', craftsman: 'craftsman',
};
/** Scale that keeps the unified models close to the size the stages were laid out for. */
const NPC_SCALE = 0.86;

export function Npc3D({ kind, walking = false, action = 'idle' }: { kind: NpcKind; walking?: boolean; action?: Action }) {
  return <LibraryCharacter id={NPC_ASSET[kind]} walking={walking} fallback={<group scale={NPC_SCALE}>
    <HajarPerson look={CAST[NPC_LOOK[kind]]} walking={walking} action={toHeroAction(action)} />
  </group>} />;
}

/** Gameplay actions are a subset of the shared animation driver's actions. */
const toHeroAction = (a: Action): HeroAction => a;

export function NpcPrimitive3D({ kind, walking = false, action = 'idle' }: { kind: NpcKind; walking?: boolean; action?: Action }) {
  const rig = useRig(walking, action);
  const gingham = usePattern(kind === 'nokhatha' ? 'gingham-blue' : kind === 'farmer' ? 'gingham-blue' : null, [4, 2]);
  const sash = usePattern(kind === 'nokhatha' ? 'stripes-blue' : null, [4, 1]);
  const crochet = usePattern(kind === 'nokhatha' ? 'crochet' : null, [6, 1]);
  const shemagh = usePattern(kind === 'farmer' ? 'shemagh' : null, [3, 1]);
  const dress = usePattern(kind === 'girl' ? 'girl-dress' : null, [3, 2]);
  const girlCap = usePattern(kind === 'girl' ? 'girl-cap' : null, [4, 1]);

  const robe = kind === 'mother' ? '#141313' : kind === 'girl' ? '#C9302A' : '#F8F6F0';
  const bisht = kind === 'grandfather' ? '#8B5A2B' : kind === 'elder' ? '#2F5D9E' : null;
  const sleeve = bisht ?? (kind === 'mother' ? '#141313' : kind === 'girl' ? '#C9302A' : '#F8F6F0');
  const shortSleeves = kind === 'nokhatha' || kind === 'farmer';

  return <group>
    <GroundShadow size={0.85} />
    <group ref={rig.root}>
      <Feet lf={rig.lf} rf={rig.rf} color={kind === 'mother' ? '#1C1A18' : undefined} />
      {kind === 'girl' ? <Robe tex={dress} placket={false} /> : <Robe color={robe} placket={kind !== 'mother'} flare={kind === 'mother' ? 0.36 : 0.31} />}
      {kind === 'nokhatha' || kind === 'farmer' ? <mesh position={[0, 0.3, 0]}><cylinderGeometry args={[0.285, 0.33, 0.52, 10]} /><meshStandardMaterial flatShading map={gingham} roughness={0.9} /></mesh> : null}
      {kind === 'nokhatha' ? <mesh position={[0, 0.72, 0]} rotation={[0, 0, 0.62]}><torusGeometry args={[0.3, 0.05, 6, 14]} /><meshStandardMaterial flatShading map={sash} roughness={0.9} /></mesh> : null}
      {kind === 'friend' || kind === 'host' || kind === 'craftsman' ? <mesh position={[0, 0.7, 0]} rotation={[0, 0.35, 0]}><cylinderGeometry args={[0.268, 0.29, 0.44, 10, 1, true, 0, Math.PI * 2 - 0.7]} /><meshStandardMaterial flatShading color={kind === 'friend' ? '#2E8B3E' : '#7A5233'} roughness={0.85} side={THREE.DoubleSide} /></mesh> : null}
      {bisht ? <Bisht color={bisht} /> : null}
      {kind === 'grandfather' ? <group position={[0.42, 0, 0.12]}><mesh position={[0, 0.5, 0]}><cylinderGeometry args={[0.022, 0.022, 1.0, 8]} /><meshStandardMaterial flatShading color="#6B3F1F" roughness={0.8} /></mesh><mesh position={[-0.05, 1.0, 0]} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.05, 0.022, 6, 12, Math.PI]} /><meshStandardMaterial flatShading color="#6B3F1F" roughness={0.8} /></mesh></group> : null}
      <Arm side={-1} refObj={rig.left} sleeve={sleeve} cuff={bisht ? GOLD : undefined} short={shortSleeves} />
      <Arm side={1} refObj={rig.right} sleeve={sleeve} cuff={bisht ? GOLD : undefined} short={shortSleeves} />

      {kind === 'mother' ? <MotherHead /> : <>
        <Face
          ears={kind === 'nokhatha' || kind === 'friend'}
          beard={kind === 'grandfather' ? '#F4F2EE' : kind === 'elder' ? '#B9B6B0' : kind === 'nokhatha' ? '#1E1712' : kind === 'craftsman' ? '#C9C6C0' : null}
          mustache={kind === 'host' ? '#1E1712' : kind === 'grandfather' || kind === 'elder' || kind === 'nokhatha' || kind === 'craftsman'}
          brows={kind === 'grandfather' ? '#E8E4DC' : kind === 'elder' || kind === 'craftsman' ? '#9C988F' : '#3A2618'}
        />
        {kind === 'grandfather' ? <Ghutra agal={false} band="#9A6A3A" /> : null}
        {kind === 'elder' || kind === 'craftsman' ? <Ghutra agal /> : null}
        {kind === 'host' ? <Ghutra agal={false} band="#8A5A2E" /> : null}
        {kind === 'nokhatha' ? <><Hair /><Cap tex={crochet} height={0.15} /></> : null}
        {kind === 'friend' ? <><Hair /><Cap color="#9A6A3C" height={0.14} brim="#7E5430" /></> : null}
        {kind === 'farmer' ? <Turban tex={shemagh} /> : null}
        {kind === 'girl' ? <GirlHair cap={girlCap} /> : null}
      </>}
    </group>
  </group>;
}

function MotherHead() {
  return <group position={[0, HEAD_Y, 0]}>
    <mesh scale={[1.04, 1.02, 0.98]}><sphereGeometry args={[HEAD_R * 1.04, 10, 7]} /><meshStandardMaterial flatShading color="#121111" roughness={0.9} /></mesh>
    <mesh position={[0, -0.32, -0.01]}><cylinderGeometry args={[HEAD_R * 1.0, HEAD_R * 1.25, 0.5, 10]} /><meshStandardMaterial flatShading color="#121111" roughness={0.9} /></mesh>
    {/* eye slit of the niqab */}
    <mesh position={[0, 0.03, HEAD_R * 0.95]} scale={[1, 0.32, 0.3]}><sphereGeometry args={[0.16, 10, 7]} /><meshStandardMaterial flatShading color={SKIN} roughness={0.8} /></mesh>
    {[-1, 1].map(s => <group key={s}>
      <mesh position={[s * 0.07, 0.035, HEAD_R * 1.0]} scale={[0.8, 1, 0.5]}><sphereGeometry args={[0.03, 10, 7]} /><meshStandardMaterial flatShading color={INK} roughness={0.35} /></mesh>
      <mesh position={[s * 0.07 - 0.008, 0.045, HEAD_R * 1.03]}><sphereGeometry args={[0.008, 10, 7]} /><meshBasicMaterial color="#FFFFFF" toneMapped={false} /></mesh>
    </group>)}
  </group>;
}

function GirlHair({ cap }: { cap: THREE.Texture | null }) {
  return <group>
    <mesh geometry={HEAD_GEO} position={[0, HEAD_Y + 0.12, -0.04]} scale={[1.08, 0.62, 1.08]}><meshStandardMaterial flatShading color="#14100D" roughness={0.7} /></mesh>
    <mesh position={[0, HEAD_Y - 0.25, -0.06]}><boxGeometry args={[HEAD_W + 0.1, 0.72, 0.42]} /><meshStandardMaterial flatShading color="#14100D" roughness={0.7} /></mesh>
    <group position={[0, HEAD_Y + 0.27, -0.03]}>
      <mesh><cylinderGeometry args={[HEAD_R * 0.86, HEAD_R * 0.92, 0.12, 10]} /><meshStandardMaterial flatShading map={cap} roughness={0.85} /></mesh>
      <mesh position={[0, 0.06, 0]} scale={[1, 0.3, 1]}><sphereGeometry args={[HEAD_R * 0.86, 10, 7, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial flatShading map={cap} roughness={0.85} /></mesh>
    </group>
  </group>;
}
