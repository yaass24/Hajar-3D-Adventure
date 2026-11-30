import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { useFrame } from '@/components/oasis-3d/runtime';

/**
 * Character kit shared by every HAJAR character (see HajarCast.tsx and HeroCharacters.tsx).
 * Saud and Nakhool rebuilt to the approved character reference
 * (assets/references/hajar-characters-reference.png): premium stylized low-poly, soft
 * bevelled forms, large rounded heads, expressive cartoon faces, chibi proportions, warm colours.
 *
 * All geometry is real 3D (bevelled rounded boxes, extruded shapes), not image billboards.
 * Animation is a hierarchical joint rig driven every frame: breathing, blinking, walk, run, wave,
 * talk, smile, surprise, celebrate, harvest / craft, plus secondary motion on the bisht, ghutra
 * and Nakhool's leaves. Geometry and materials are shared between instances.
 */

export type HeroAction = 'idle' | 'walk' | 'run' | 'wave' | 'talk' | 'smile' | 'surprise' | 'celebrate' | 'harvest' | 'craft' | 'point';

export const C = {
  skin: '#F6B183', skinShade: '#E99B6C', ink: '#1E171A', white: '#FFFFFF', brow: '#5A3622',
  mouth: '#5E0E0B', tongue: '#E8392F', teeth: '#FFF8F0',
  thobe: '#F6F1EC', ghutra: '#FBF7F4', agal: '#2B282B', bisht: '#2D2A2F', gold: '#F0BE3C', goldLight: '#F6DE86',
  shoe: '#6B4A33',
  nkTrunk: '#B4733A', nkTrunk2: '#C4843F', nkGroove: '#8E5426', nkFace: '#F6BF82', nkFace2: '#ECAE6E',
  nkLimb: '#E99B52', nkBand: '#F8CC2E', leaf: '#7CCB34', leafDark: '#4FA82A',
};

/* ---------------- shared geometry & materials ---------------- */

const geoCache = new Map<string, THREE.BufferGeometry>();
export function rbox(w: number, h: number, d: number, r: number, seg = 2) {
  const key = `rb:${w}:${h}:${d}:${r}:${seg}`;
  let g = geoCache.get(key);
  if (!g) { g = new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2, h / 2, d / 2) * 0.999); geoCache.set(key, g); }
  return g;
}
export function sphere(r: number, w = 16, h = 12) {
  const key = `sp:${r}:${w}:${h}`;
  let g = geoCache.get(key);
  if (!g) { g = new THREE.SphereGeometry(r, w, h); geoCache.set(key, g); }
  return g;
}
export function cached(key: string, make: () => THREE.BufferGeometry) {
  let g = geoCache.get(key);
  if (!g) { g = make(); geoCache.set(key, g); }
  return g;
}

const matCache = new Map<string, THREE.Material>();
export function mat(color: string, roughness = 0.62, metalness = 0, extra?: Partial<THREE.MeshStandardMaterialParameters>) {
  const key = `${color}:${roughness}:${metalness}:${extra ? JSON.stringify(Object.keys(extra)) : ''}`;
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
    m.userData.hajarDetail = true; // characters keep clean materials (no stage surface detail)
    matCache.set(key, m);
  }
  return m;
}
export function unlit(color: string) {
  let m = matCache.get(`unlit:${color}`);
  if (!m) { m = new THREE.MeshBasicMaterial({ color, toneMapped: false }); matCache.set(`unlit:${color}`, m); }
  return m;
}

/** Gold embroidery band (the bisht's zari trim): gold field with dark diamonds and pale stitches. */
let goldTex: THREE.DataTexture | null = null;
export function embroidery() {
  if (goldTex) return goldTex;
  const w = 32, h = 128, data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    const edge = x < 3 || x > w - 4;
    const cy = y % 32, d = Math.abs(x - w / 2) + Math.abs(cy - 16);
    const diamond = d < 7 && d > 4;
    const core = d <= 2;
    const stitch = (x + y) % 6 === 0 && !edge;
    let c = [246, 200, 52];
    if (edge) c = [255, 232, 140];
    else if (diamond) c = [45, 40, 44];
    else if (core) c = [250, 248, 240];
    else if (stitch) c = [232, 178, 40];
    data.set([c[0], c[1], c[2], 255], i);
  }
  goldTex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  goldTex.colorSpace = THREE.SRGBColorSpace;
  goldTex.wrapS = goldTex.wrapT = THREE.RepeatWrapping;
  goldTex.magFilter = THREE.LinearFilter;
  goldTex.needsUpdate = true;
  return goldTex;
}

/** D-shaped open mouth (flat top, round bottom) as real geometry, with tongue and teeth layers. */
export function mouthShape(w: number, h: number) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.bezierCurveTo(w / 2, -h * 0.75, w * 0.22, -h, 0, -h);
  s.bezierCurveTo(-w * 0.22, -h, -w / 2, -h * 0.75, -w / 2, 0);
  return s;
}
export const MOUTH = () => cached('mouth', () => new THREE.ExtrudeGeometry(mouthShape(0.15, 0.085), { depth: 0.012, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 }));
export const TONGUE = () => cached('tongue', () => new THREE.ShapeGeometry(mouthShape(0.1, 0.045)));

/** Big cartoon eye: glossy black almond with two white highlights. */
export function Eye({ x, y, z, scale = 1, eyeRef }: { x: number; y: number; z: number; scale?: number; eyeRef?: (g: THREE.Group | null) => void }) {
  return <group position={[x, y, z]} scale={scale} ref={eyeRef}>
    <mesh geometry={sphere(0.05, 18, 14)} scale={[0.86, 1.06, 0.42]} material={mat(C.ink, 0.18)} />
    <mesh geometry={sphere(0.017, 10, 8)} position={[-0.015, 0.02, 0.02]} material={unlit(C.white)} />
    <mesh geometry={sphere(0.008, 8, 6)} position={[0.014, -0.016, 0.019]} material={unlit(C.white)} />
  </group>;
}

/* ---------------- expression & motion state ---------------- */

export type Rig = {
  root: React.RefObject<THREE.Group | null>; torso: React.RefObject<THREE.Group | null>; head: React.RefObject<THREE.Group | null>;
  armL: React.RefObject<THREE.Group | null>; armR: React.RefObject<THREE.Group | null>;
  foreL: React.RefObject<THREE.Group | null>; foreR: React.RefObject<THREE.Group | null>;
  legL: React.RefObject<THREE.Group | null>; legR: React.RefObject<THREE.Group | null>;
  eyes: (THREE.Group | null)[]; mouth: React.RefObject<THREE.Group | null>; mouthO: React.RefObject<THREE.Group | null>;
  brows: React.RefObject<THREE.Group | null>; cloth: (THREE.Group | null)[];
};
export function useRigRefs(): Rig {
  return {
    root: useRef(null), torso: useRef(null), head: useRef(null), armL: useRef(null), armR: useRef(null),
    foreL: useRef(null), foreR: useRef(null), legL: useRef(null), legR: useRef(null),
    eyes: useRef<(THREE.Group | null)[]>([]).current, mouth: useRef(null), mouthO: useRef(null), brows: useRef(null),
    cloth: useRef<(THREE.Group | null)[]>([]).current,
  };
}

export const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));

/**
 * Shared animation driver. Targets are computed per action and eased (no snapping), so changing
 * action blends naturally. `phase` advances with movement so feet match the walk / run cadence.
 */
export function useHeroAnimation(rig: Rig, action: HeroAction, opts: { armRest: number; stride: number; hop: number }) {
  const st = useRef({ phase: 0, blink: 2 + Math.random() * 2, blinkT: 0, move: 0, run: 0 });
  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05), t = clock.elapsedTime, s = st.current;
    const moving = action === 'walk' || action === 'run';
    s.move = damp(s.move, moving ? 1 : 0, 10, dt);
    s.run = damp(s.run, action === 'run' ? 1 : 0, 8, dt);
    const cadence = 8.5 + s.run * 4.5;
    s.phase += dt * cadence * s.move;
    const sw = Math.sin(s.phase) * s.move, bob = Math.abs(Math.cos(s.phase)) * s.move;
    const breath = Math.sin(t * 2.1);

    // Root: bob while walking, hop when celebrating, slight forward lean when running.
    if (rig.root.current) {
      const hop = action === 'celebrate' ? Math.abs(Math.sin(t * 5.2)) * opts.hop : 0;
      rig.root.current.position.y = bob * (0.035 + s.run * 0.04) + hop;
      rig.root.current.rotation.x = damp(rig.root.current.rotation.x, s.run * 0.16, 8, dt);
      rig.root.current.rotation.z = sw * 0.025;
    }
    if (rig.torso.current) rig.torso.current.scale.set(1 - breath * 0.006, 1 + breath * 0.012, 1);
    if (rig.head.current) {
      const look = action === 'idle' ? Math.sin(t * 0.45) * 0.22 : 0;
      const nod = action === 'talk' ? Math.sin(t * 4) * 0.05 : action === 'surprise' ? -0.12 : 0;
      rig.head.current.rotation.y = damp(rig.head.current.rotation.y, look, 3, dt);
      rig.head.current.rotation.x = damp(rig.head.current.rotation.x, nod + breath * 0.012, 6, dt);
      rig.head.current.rotation.z = damp(rig.head.current.rotation.z, action === 'wave' ? 0.08 : action === 'celebrate' ? Math.sin(t * 5.2) * 0.08 : 0, 6, dt);
    }
    // Arms: [shoulder x (forward swing), shoulder z (raise sideways), elbow bend].
    const arm = (side: 1 | -1): [number, number, number] => {
      const swing = -sw * side * (0.55 + s.run * 0.4);
      if (action === 'celebrate') return [0, side * (2.55 + Math.sin(t * 10 + side) * 0.18), -0.3];
      if (action === 'surprise') return [-0.5, side * 0.9, -1.2];
      if (side === 1 && action === 'wave') return [0, 2.55, -0.55 + Math.sin(t * 9) * 0.35];
      if (side === 1 && action === 'harvest') return [-2.6 + Math.max(0, Math.sin(t * 2.6)) * 0.5, 0.25, -0.4];
      if (side === 1 && action === 'point') return [-1.45, 0.2, 0];
      if (action === 'craft') return [-1.0 + Math.sin(t * 6 + side) * 0.15, side * 0.2, -0.9];
      if (side === 1 && action === 'talk') return [-0.65 + Math.sin(t * 3) * 0.2, 0.35, -0.9 + Math.sin(t * 3.7) * 0.2];
      return [swing, side * (opts.armRest + breath * 0.015), -0.12 - s.run * 0.9];
    };
    for (const side of [1, -1] as const) {
      const [ax, az, el] = arm(side);
      const sh = side === 1 ? rig.armR.current : rig.armL.current, fo = side === 1 ? rig.foreR.current : rig.foreL.current;
      if (sh) { sh.rotation.x = damp(sh.rotation.x, ax, 9, dt); sh.rotation.z = damp(sh.rotation.z, az, 9, dt); }
      if (fo) fo.rotation.x = damp(fo.rotation.x, el, 9, dt);
    }
    // Legs: forward / back swing with lift.
    const leg = (side: 1 | -1, g: THREE.Group | null) => {
      if (!g) return;
      const k = Math.sin(s.phase + (side === 1 ? 0 : Math.PI)) * s.move;
      g.rotation.x = k * (opts.stride + s.run * 0.25);
      g.position.y = Math.max(0, -Math.cos(s.phase + (side === 1 ? 0 : Math.PI))) * 0.03 * s.move;
    };
    leg(1, rig.legR.current); leg(-1, rig.legL.current);
    // Blink every 2–5 s (double-blink sometimes); surprise opens the eyes wide.
    s.blink -= dt;
    if (s.blink <= 0) { s.blinkT = 0.14; s.blink = 2 + Math.random() * 3; }
    s.blinkT = Math.max(0, s.blinkT - dt);
    const open = s.blinkT > 0 ? 0.12 : action === 'surprise' ? 1.18 : action === 'smile' || action === 'celebrate' ? 0.92 : 1;
    rig.eyes.forEach(e => { if (e) e.scale.y = damp(e.scale.y, open, s.blinkT > 0 ? 60 : 14, dt); });
    // Mouth: open smile (talk opens and closes it), O for surprise.
    const talk = action === 'talk' ? 0.55 + Math.abs(Math.sin(t * 11)) * 0.6 : 1;
    const wide = action === 'celebrate' || action === 'wave' || action === 'smile' ? 1.12 : 1;
    if (rig.mouth.current) {
      rig.mouth.current.visible = action !== 'surprise';
      rig.mouth.current.scale.set(wide, damp(rig.mouth.current.scale.y, talk * wide, 18, dt), 1);
    }
    if (rig.mouthO.current) rig.mouthO.current.visible = action === 'surprise';
    if (rig.brows.current) rig.brows.current.position.y = damp(rig.brows.current.position.y, action === 'surprise' ? 0.03 : action === 'celebrate' ? 0.015 : 0, 10, dt);
    // Secondary motion: cloth / leaves lag behind the body and flutter.
    rig.cloth.forEach((g, i) => {
      if (!g) return;
      const lag = -bob * 0.12 - s.run * 0.25 - (action === 'celebrate' ? Math.abs(Math.sin(t * 5.2)) * 0.15 : 0);
      g.rotation.x = damp(g.rotation.x, lag + Math.sin(t * 1.7 + i) * 0.02, 7, dt);
      g.rotation.z = damp(g.rotation.z, Math.sin(t * 2.3 + i * 1.3) * 0.03 + sw * 0.05, 6, dt);
    });
  });
}

/* ---------------- Saud ---------------- */

/** Rounded mitten hand with four fingers and a thumb (left/right mirrored by `side`). */
export function Hand({ side, skin }: { side: 1 | -1; skin: THREE.Material }) {
  return <group scale={1.6}>
    <mesh geometry={rbox(0.1, 0.1, 0.06, 0.03)} material={skin} />
    {[-0.033, -0.011, 0.011, 0.033].map((x, i) => <mesh key={i} geometry={rbox(0.022, 0.065, 0.026, 0.011)} material={skin} position={[x, -0.075 - (i === 0 || i === 3 ? -0.006 : 0), 0]} />)}
    <mesh geometry={rbox(0.024, 0.055, 0.028, 0.012)} material={skin} position={[side * 0.055, -0.02, 0.012]} rotation={[0, 0, side * 0.7]} />
  </group>;
}

/**
 * Open-front U-shaped shell extruded upward (bisht body, ghutra drape): outer half-width W,
 * half-depth D, wall thickness T, front opening half-width `gap`. Flares towards the bottom.
 */
/** Reverse the winding of every triangle of a non-indexed geometry (after a mirror transform). */
function flipWinding(g: THREE.BufferGeometry) {
  for (const name of Object.keys(g.attributes)) {
    const a = g.getAttribute(name) as THREE.BufferAttribute, n = a.itemSize;
    for (let t = 0; t + 2 < a.count; t += 3) for (let c = 0; c < n; c++) {
      const i1 = (t + 1) * n + c, i2 = (t + 2) * n + c, v = a.array[i1];
      (a.array as Float32Array)[i1] = a.array[i2]; (a.array as Float32Array)[i2] = v;
    }
    a.needsUpdate = true;
  }
}

export function uShell(W: number, D: number, T: number, gap: number, height: number, flareX: number, flareZ: number) {
  const s = new THREE.Shape(), r = Math.min(0.12, D * 0.6), ri = Math.max(0.02, r - T);
  s.moveTo(gap, D); s.lineTo(W - r, D); s.quadraticCurveTo(W, D, W, D - r); s.lineTo(W, -D + r); s.quadraticCurveTo(W, -D, W - r, -D);
  s.lineTo(-W + r, -D); s.quadraticCurveTo(-W, -D, -W, -D + r); s.lineTo(-W, D - r); s.quadraticCurveTo(-W, D, -W + r, D); s.lineTo(-gap, D);
  s.lineTo(-gap, D - T); s.lineTo(-W + T + ri, D - T); s.quadraticCurveTo(-W + T, D - T, -W + T, D - T - ri); s.lineTo(-W + T, -D + T + ri); s.quadraticCurveTo(-W + T, -D + T, -W + T + ri, -D + T);
  s.lineTo(W - T - ri, -D + T); s.quadraticCurveTo(W - T, -D + T, W - T, -D + T + ri); s.lineTo(W - T, D - T - ri); s.quadraticCurveTo(W - T, D - T, W - T - ri, D - T); s.lineTo(gap, D - T); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: height, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.012, bevelSegments: 2, curveSegments: 6 });
  g.rotateX(-Math.PI / 2);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), k = (height - y) / height;
    p.setX(i, p.getX(i) * (1 + k * flareX)); p.setZ(i, -p.getZ(i) * (1 + k * flareZ));
  }
  // Mirroring z (to turn the opening to the front) flips every triangle's winding, which made the
  // renderer cull the back wall: the cloak was see-through from behind. Restore the winding.
  flipWinding(g);
  g.computeVertexNormals();
  return g;
}

