import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { useFrame } from '@/components/oasis-3d/runtime';
import { Basket3D } from '@/components/oasis-3d/models';
import { MAIN_MENU_COSTUME, PLAYER_COSTUMES, PlayerCostumeKey } from '@/constants/playerCostumes';

/**
 * Saud and Nakhool rebuilt to the approved character reference
 * (assets/images/reference/hajar-characters-reference.png): premium stylized low-poly, soft
 * bevelled forms, large rounded heads, expressive cartoon faces, chibi proportions, warm colours.
 *
 * All geometry is real 3D (bevelled rounded boxes, extruded shapes), not image billboards.
 * Animation is a hierarchical joint rig driven every frame: breathing, blinking, walk, run, wave,
 * talk, smile, surprise, celebrate, harvest / craft, plus secondary motion on the bisht, ghutra
 * and Nakhool's leaves. Geometry and materials are shared between instances.
 */

export type HeroAction = 'idle' | 'walk' | 'run' | 'wave' | 'talk' | 'smile' | 'surprise' | 'celebrate' | 'harvest' | 'craft' | 'point';

const C = {
  skin: '#F89A48', skinShade: '#E2914E', ink: '#1E171A', white: '#FFFFFF', brow: '#5A3622',
  mouth: '#5E0E0B', tongue: '#E8392F', teeth: '#FFF8F0',
  thobe: '#F6F1EC', ghutra: '#FBF7F4', agal: '#2B282B', bisht: '#2D2A2F', gold: '#F0BE3C', goldLight: '#F6DE86',
  shoe: '#6B4A33',
  nkTrunk: '#B4733A', nkTrunk2: '#C4843F', nkGroove: '#8E5426', nkFace: '#F6BF82', nkFace2: '#ECAE6E',
  nkLimb: '#E99B52', nkBand: '#F4C531', leaf: '#8CCB34', leafDark: '#5DAA26',
};

/* ---------------- shared geometry & materials ---------------- */

const geoCache = new Map<string, THREE.BufferGeometry>();
function rbox(w: number, h: number, d: number, r: number, seg = 2) {
  const key = `rb:${w}:${h}:${d}:${r}:${seg}`;
  let g = geoCache.get(key);
  if (!g) { g = new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2, h / 2, d / 2) * 0.999); geoCache.set(key, g); }
  return g;
}
function sphere(r: number, w = 16, h = 12) {
  const key = `sp:${r}:${w}:${h}`;
  let g = geoCache.get(key);
  if (!g) { g = new THREE.SphereGeometry(r, w, h); geoCache.set(key, g); }
  return g;
}
function cached(key: string, make: () => THREE.BufferGeometry) {
  let g = geoCache.get(key);
  if (!g) { g = make(); geoCache.set(key, g); }
  return g;
}

const matCache = new Map<string, THREE.Material>();
function mat(color: string, roughness = 0.62, metalness = 0, extra?: Partial<THREE.MeshStandardMaterialParameters>) {
  const key = `${color}:${roughness}:${metalness}:${extra ? JSON.stringify(Object.keys(extra)) : ''}`;
  let m = matCache.get(key);
  if (!m) { m = new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra }); matCache.set(key, m); }
  return m;
}
function unlit(color: string) {
  let m = matCache.get(`unlit:${color}`);
  if (!m) { m = new THREE.MeshBasicMaterial({ color, toneMapped: false }); matCache.set(`unlit:${color}`, m); }
  return m;
}

/** Gold embroidery band (the bisht's zari trim): gold field with dark diamonds and pale stitches. */
let goldTex: THREE.DataTexture | null = null;
function embroidery() {
  if (goldTex) return goldTex;
  const w = 32, h = 128, data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    const edge = x < 3 || x > w - 4;
    const cy = y % 32, d = Math.abs(x - w / 2) + Math.abs(cy - 16);
    const diamond = d < 7 && d > 4;
    const core = d <= 2;
    const stitch = (x + y) % 6 === 0 && !edge;
    let c = [230, 181, 58];
    if (edge) c = [246, 222, 134];
    else if (diamond) c = [45, 40, 44];
    else if (core) c = [250, 248, 240];
    else if (stitch) c = [214, 156, 40];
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
function mouthShape(w: number, h: number) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.bezierCurveTo(w / 2, -h * 0.75, w * 0.22, -h, 0, -h);
  s.bezierCurveTo(-w * 0.22, -h, -w / 2, -h * 0.75, -w / 2, 0);
  return s;
}
const MOUTH = () => cached('mouth', () => new THREE.ExtrudeGeometry(mouthShape(0.15, 0.085), { depth: 0.012, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 }));
const TONGUE = () => cached('tongue', () => new THREE.ShapeGeometry(mouthShape(0.1, 0.045)));

/** Big cartoon eye: glossy black almond with two white highlights. */
function Eye({ x, y, z, scale = 1, eyeRef }: { x: number; y: number; z: number; scale?: number; eyeRef?: (g: THREE.Group | null) => void }) {
  return <group position={[x, y, z]} scale={scale} ref={eyeRef}>
    <mesh geometry={sphere(0.05, 18, 14)} scale={[0.86, 1.06, 0.42]} material={mat(C.ink, 0.18)} />
    <mesh geometry={sphere(0.017, 10, 8)} position={[-0.015, 0.02, 0.02]} material={unlit(C.white)} />
    <mesh geometry={sphere(0.008, 8, 6)} position={[0.014, -0.016, 0.019]} material={unlit(C.white)} />
  </group>;
}

/* ---------------- expression & motion state ---------------- */

type Rig = {
  root: React.RefObject<THREE.Group | null>; torso: React.RefObject<THREE.Group | null>; head: React.RefObject<THREE.Group | null>;
  armL: React.RefObject<THREE.Group | null>; armR: React.RefObject<THREE.Group | null>;
  foreL: React.RefObject<THREE.Group | null>; foreR: React.RefObject<THREE.Group | null>;
  legL: React.RefObject<THREE.Group | null>; legR: React.RefObject<THREE.Group | null>;
  eyes: (THREE.Group | null)[]; mouth: React.RefObject<THREE.Group | null>; mouthO: React.RefObject<THREE.Group | null>;
  brows: React.RefObject<THREE.Group | null>; cloth: (THREE.Group | null)[];
};
function useRigRefs(): Rig {
  return {
    root: useRef(null), torso: useRef(null), head: useRef(null), armL: useRef(null), armR: useRef(null),
    foreL: useRef(null), foreR: useRef(null), legL: useRef(null), legR: useRef(null),
    eyes: useRef<(THREE.Group | null)[]>([]).current, mouth: useRef(null), mouthO: useRef(null), brows: useRef(null),
    cloth: useRef<(THREE.Group | null)[]>([]).current,
  };
}

const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));

/**
 * Shared animation driver. Targets are computed per action and eased (no snapping), so changing
 * action blends naturally. `phase` advances with movement so feet match the walk / run cadence.
 */
function useHeroAnimation(rig: Rig, action: HeroAction, opts: { armRest: number; stride: number; hop: number }) {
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
function Hand({ side, skin }: { side: 1 | -1; skin: THREE.Material }) {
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
function uShell(W: number, D: number, T: number, gap: number, height: number, flareX: number, flareZ: number) {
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
  g.computeVertexNormals();
  return g;
}

export function SaudHero3D({ costume = MAIN_MENU_COSTUME, action = 'idle', walking = false, dates = 0, limes = 0 }: {
  costume?: PlayerCostumeKey; action?: HeroAction | 'idle'; walking?: boolean; dates?: number; limes?: number;
}) {
  const o = PLAYER_COSTUMES[costume];
  const rig = useRigRefs();
  const act: HeroAction = walking && (action === 'idle' || action === 'walk') ? 'walk' : action;
  useHeroAnimation(rig, act, { armRest: 0.16, stride: 0.42, hop: 0.22 });
  const robe = mat(o.fabricColor ?? C.thobe, 0.7);
  const bishtMat = mat(C.bisht, 0.55);
  const goldMat = useMemo(() => new THREE.MeshStandardMaterial({ map: embroidery(), roughness: 0.4, metalness: 0.12, emissive: new THREE.Color('#3A2A06') }), []);
  useEffect(() => () => goldMat.dispose(), [goldMat]);
  const skin = mat(C.skin, 0.55);
  // Chunky thobe body flaring towards the hem.
  const body = useMemo(() => cached('saud-body-v3', () => {
    const g = new RoundedBoxGeometry(0.68, 0.64, 0.48, 3, 0.15);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 + (0.33 - y) * 0.14; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * (1 + (0.33 - y) * 0.08)); }
    g.computeVertexNormals();
    return g;
  }), []);
  const bisht = useMemo(() => cached('saud-bisht-v5', () => uShell(0.4, 0.31, 0.045, 0.13, 0.7, 0.16, 0.1)), []);
  const agal = useMemo(() => cached('saud-agal-v5', () => new THREE.TorusGeometry(0.335, 0.047, 7, 32)), []);
  const showBisht = o.bisht;
  const ghutra = o.headwear === 'ghutra' || o.headwear === 'light-drape' || o.headwear === 'farmer-shemagh';
  const headCloth = mat(o.headwearColor ?? C.ghutra, 0.78);
  return <group>
    <mesh geometry={sphere(0.5, 20, 6)} scale={[0.8, 0.02, 0.64]} position={[0, 0.005, 0]} material={mat('#000000', 1, 0, { transparent: true, opacity: 0.18, depthWrite: false })} />
    <group ref={rig.root}>
      {([-1, 1] as const).map(s => <group key={s} ref={s < 0 ? rig.legL : rig.legR} position={[s * 0.12, 0.13, 0]}>
        <mesh geometry={rbox(0.15, 0.09, 0.22, 0.04)} material={mat(C.shoe, 0.7)} position={[0, -0.085, 0.03]} />
        <mesh geometry={rbox(0.13, 0.12, 0.13, 0.05)} material={robe} position={[0, 0, 0]} />
      </group>)}
      <group ref={rig.torso} position={[0, 0.06, 0]}>
        <mesh geometry={body} material={robe} position={[0, 0.4, 0]} castShadow />
        <mesh geometry={rbox(0.035, 0.3, 0.012, 0.006)} material={mat('#E4DCD5', 0.7)} position={[0, 0.56, 0.235]} />
        <mesh geometry={rbox(0.24, 0.06, 0.24, 0.03)} material={robe} position={[0, 0.74, 0.03]} />
        {o.beltColor ? <mesh geometry={rbox(0.66, 0.06, 0.5, 0.025)} material={mat(o.beltColor, 0.7)} position={[0, 0.42, 0]} /> : null}
        {o.vestColor ? <mesh geometry={rbox(0.65, 0.36, 0.49, 0.08)} material={mat(o.vestColor, 0.75)} position={[0, 0.54, -0.005]} /> : null}
        {showBisht ? <group ref={g => { rig.cloth[0] = g; }} position={[0, 0.76, 0]}>
          <mesh geometry={bisht} material={bishtMat} position={[0, -0.72, 0]} castShadow />
          {/* wide gold embroidered borders down both front edges, meeting behind the neck */}
          <mesh geometry={rbox(0.82, 0.1, 0.62, 0.05, 3)} material={bishtMat} position={[0, -0.03, -0.005]} castShadow />
          {([-1, 1] as const).map(s => <mesh key={s} geometry={rbox(0.09, 0.82, 0.022, 0.011)} material={goldMat} position={[s * 0.15, -0.38, 0.33]} rotation={[0.05, 0, s * -0.13]} />)}
          {([-1, 1] as const).map(s => <mesh key={`y${s}`} geometry={rbox(0.09, 0.022, 0.3, 0.011)} material={goldMat} position={[s * 0.1, 0.05, 0.12]} rotation={[0, s * 0.35, 0]} />)}
        </group> : null}
        {([-1, 1] as const).map(s => <group key={s} ref={s < 0 ? rig.armL : rig.armR} position={[s * 0.41, 0.7, 0]}>
          <mesh geometry={rbox(0.18, 0.26, 0.19, 0.08)} material={showBisht ? bishtMat : robe} position={[s * 0.02, -0.11, 0]} castShadow />
          <group ref={s < 0 ? rig.foreL : rig.foreR} position={[s * 0.02, -0.23, 0]}>
            <mesh geometry={rbox(0.15, 0.18, 0.16, 0.065)} material={robe} position={[0, -0.07, 0]} />
            <group position={[0, -0.22, 0.01]}><Hand side={s} skin={skin} /></group>
          </group>
        </group>)}
        <group ref={rig.head} position={[0, 0.82, 0]}>
          <mesh geometry={rbox(0.76, 0.6, 0.6, 0.24, 4)} material={skin} position={[0, 0.32, 0]} castShadow />
          <group position={[0, 0.31, 0.302]}>
            <Eye x={-0.145} y={0.04} z={0} scale={1.2} eyeRef={g => { rig.eyes[0] = g; }} />
            <Eye x={0.145} y={0.04} z={0} scale={1.2} eyeRef={g => { rig.eyes[1] = g; }} />
            <group ref={rig.brows}>
              {([-1, 1] as const).map(s => <mesh key={s} geometry={rbox(0.085, 0.022, 0.02, 0.01)} material={mat(C.brow, 0.6)} position={[s * 0.14, 0.13, 0.004]} rotation={[0, 0, s * 0.12]} />)}
            </group>
            <mesh geometry={sphere(0.046, 14, 10)} material={mat(C.skinShade, 0.55)} position={[0, -0.05, 0.024]} scale={[1, 0.85, 0.8]} />
            <group ref={rig.mouth} position={[0, -0.11, 0]} scale={1.22}>
              <mesh geometry={MOUTH()} material={mat(C.mouth, 0.5)} />
              <mesh geometry={TONGUE()} material={mat(C.tongue, 0.5)} position={[0, -0.04, 0.02]} />
            </group>
            <group ref={rig.mouthO} position={[0, -0.14, 0.008]} visible={false}>
              <mesh geometry={sphere(0.038, 14, 10)} scale={[0.85, 1.1, 0.3]} material={mat(C.mouth, 0.5)} />
            </group>
          </group>
          {ghutra ? <>
            {/* ghutra: thick forehead band, crown, wrap-around drape framing the face and falling to the shoulders */}
            <mesh geometry={rbox(0.82, 0.12, 0.68, 0.055, 3)} material={headCloth} position={[0, 0.585, 0.005]} castShadow />
            <mesh geometry={rbox(0.68, 0.26, 0.56, 0.13, 4)} material={headCloth} position={[0, 0.75, -0.005]} castShadow />
            <group ref={g => { rig.cloth[1] = g; }} position={[0, 0.58, 0]}>
              {([-1, 1] as const).map(s => <mesh key={s} geometry={rbox(0.075, 0.6, 0.42, 0.034, 3)} material={headCloth} position={[s * 0.415, -0.27, -0.07]} rotation={[0.04, 0, s * 0.07]} castShadow />)}
              <mesh geometry={rbox(0.86, 0.68, 0.075, 0.034, 3)} material={headCloth} position={[0, -0.3, -0.335]} rotation={[-0.14, 0, 0]} castShadow />
            </group>
            {o.agal ? [0.66, 0.745].map(y => <mesh key={y} geometry={agal} material={mat(C.agal, 0.45)} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.06, 0.92, 1.0]} castShadow />) : null}
          </> : <mesh geometry={rbox(0.72, 0.18, 0.6, 0.08)} material={mat('#2A1D16', 0.8)} position={[0, 0.62, -0.01]} />}
        </group>
      </group>
      {dates > 0 ? <group position={[-0.55, 0.45, 0.1]} scale={0.75}><Basket3D count={dates} /></group> : null}
      {limes > 0 ? <group position={[0.55, 0.45, 0.1]} scale={0.65}><Basket3D limes count={limes} /></group> : null}
    </group>
  </group>;
}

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
