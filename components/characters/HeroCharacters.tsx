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
  skin: '#F3A862', skinShade: '#E2914E', ink: '#1E171A', white: '#FFFFFF', brow: '#5A3622',
  mouth: '#5E0E0B', tongue: '#E8392F', teeth: '#FFF8F0',
  thobe: '#F6F1EC', ghutra: '#FBF7F4', agal: '#2B282B', bisht: '#2D2A2F', gold: '#E6B53A', goldLight: '#F6DE86',
  shoe: '#6B4A33',
  nkTrunk: '#B4733A', nkTrunk2: '#C4843F', nkGroove: '#8E5426', nkFace: '#F6BF82', nkFace2: '#ECAE6E',
  nkLimb: '#E99B52', nkBand: '#F4C531', leaf: '#9CC93F', leafDark: '#6FAE2E',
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
function Hand({ side }: { side: 1 | -1 }) {
  const skin = mat(C.skin, 0.55);
  return <group>
    <mesh geometry={rbox(0.1, 0.1, 0.06, 0.03)} material={skin} />
    {[-0.033, -0.011, 0.011, 0.033].map((x, i) => <mesh key={i} geometry={rbox(0.022, 0.065, 0.026, 0.011)} material={skin} position={[x, -0.075 - (i === 0 || i === 3 ? -0.006 : 0), 0]} />)}
    <mesh geometry={rbox(0.024, 0.055, 0.028, 0.012)} material={skin} position={[side * 0.055, -0.02, 0.012]} rotation={[0, 0, side * 0.7]} />
  </group>;
}

export function SaudHero3D({ costume = MAIN_MENU_COSTUME, action = 'idle', walking = false, dates = 0, limes = 0 }: {
  costume?: PlayerCostumeKey; action?: HeroAction | 'idle'; walking?: boolean; dates?: number; limes?: number;
}) {
  const o = PLAYER_COSTUMES[costume];
  const rig = useRigRefs();
  const act: HeroAction = walking && (action === 'idle' || action === 'walk') ? 'walk' : action;
  useHeroAnimation(rig, act, { armRest: 0.14, stride: 0.42, hop: 0.22 });
  const robe = mat(o.fabricColor ?? C.thobe, 0.7);
  const bishtMat = mat(C.bisht, 0.55, 0.02);
  const goldMat = useMemo(() => new THREE.MeshStandardMaterial({ map: embroidery(), roughness: 0.38, metalness: 0.45 }), []);
  useEffect(() => () => goldMat.dispose(), [goldMat]);
  const skin = mat(C.skin, 0.55);
  // Thobe body: bevelled box flaring towards the hem.
  const body = useMemo(() => cached('saud-body', () => {
    const g = new RoundedBoxGeometry(0.5, 0.74, 0.36, 3, 0.1);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 + (0.37 - y) * 0.16; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * (1 + (0.37 - y) * 0.1)); }
    g.computeVertexNormals();
    return g;
  }), []);
  // Bisht: open-front U-shaped cloak, extruded upward with a bevel, flaring at the hem.
  const bisht = useMemo(() => cached('saud-bisht', () => {
    const s = new THREE.Shape();
    const W = 0.31, D = 0.22, T = 0.035, gap = 0.12;
    s.moveTo(gap, D); s.lineTo(W - 0.06, D); s.quadraticCurveTo(W, D, W, D - 0.06); s.lineTo(W, -D + 0.08); s.quadraticCurveTo(W, -D, W - 0.08, -D);
    s.lineTo(-W + 0.08, -D); s.quadraticCurveTo(-W, -D, -W, -D + 0.08); s.lineTo(-W, D - 0.06); s.quadraticCurveTo(-W, D, -W + 0.06, D); s.lineTo(-gap, D);
    s.lineTo(-gap, D - T); s.lineTo(-W + 0.07, D - T); s.quadraticCurveTo(-W + T, D - T, -W + T, D - 0.07); s.lineTo(-W + T, -D + 0.09); s.quadraticCurveTo(-W + T, -D + T, -W + 0.09, -D + T);
    s.lineTo(W - 0.09, -D + T); s.quadraticCurveTo(W - T, -D + T, W - T, -D + 0.09); s.lineTo(W - T, D - 0.07); s.quadraticCurveTo(W - T, D - T, W - 0.07, D - T); s.lineTo(gap, D - T); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.76, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 2, curveSegments: 6 });
    g.rotateX(-Math.PI / 2);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 + (0.76 - y) * 0.13; p.setX(i, p.getX(i) * k); p.setZ(i, -p.getZ(i) * (1 + (0.76 - y) * 0.08)); }
    g.computeVertexNormals();
    return g;
  }), []);
  const agal = useMemo(() => cached('saud-agal', () => new THREE.TorusGeometry(0.3, 0.038, 6, 28)), []);
  const headY = 1.24;
  const showBisht = o.bisht;
  const ghutra = o.headwear === 'ghutra' || o.headwear === 'light-drape' || o.headwear === 'farmer-shemagh';
  const headCloth = mat(o.headwearColor ?? C.ghutra, 0.75);
  return <group>
    <mesh geometry={sphere(0.5, 20, 6)} scale={[0.75, 0.02, 0.6]} position={[0, 0.005, 0]} material={mat('#000000', 1, 0, { transparent: true, opacity: 0.18, depthWrite: false })} />
    <group ref={rig.root}>
      {/* feet */}
      {([-1, 1] as const).map(s => <group key={s} ref={s < 0 ? rig.legL : rig.legR} position={[s * 0.11, 0.14, 0]}>
        <mesh geometry={rbox(0.13, 0.08, 0.2, 0.035)} material={mat(C.shoe, 0.7)} position={[0, -0.1, 0.03]} />
        <mesh geometry={rbox(0.11, 0.12, 0.11, 0.04)} material={robe} position={[0, -0.02, 0]} />
      </group>)}
      <group ref={rig.torso} position={[0, 0.06, 0]}>
        <mesh geometry={body} material={robe} position={[0, 0.41, 0]} castShadow />
        {/* placket and collar */}
        <mesh geometry={rbox(0.03, 0.26, 0.012, 0.006)} material={mat('#E2DAD3', 0.7)} position={[0, 0.62, 0.185]} />
        <mesh geometry={rbox(0.2, 0.05, 0.2, 0.025)} material={robe} position={[0, 0.8, 0.02]} />
        {o.beltColor ? <mesh geometry={rbox(0.54, 0.06, 0.4, 0.02)} material={mat(o.beltColor, 0.7)} position={[0, 0.5, 0]} /> : null}
        {o.vestColor ? <mesh geometry={rbox(0.53, 0.38, 0.39, 0.06)} material={mat(o.vestColor, 0.75)} position={[0, 0.6, -0.005]} /> : null}
        {showBisht ? <group ref={g => { rig.cloth[0] = g; }} position={[0, 0.82, 0]}>
          <mesh geometry={bisht} material={bishtMat} position={[0, -0.8, 0]} castShadow />
          {/* gold embroidered borders down both front edges, angled in at the neck */}
          {([-1, 1] as const).map(s => <mesh key={s} geometry={rbox(0.07, 0.8, 0.018, 0.008)} material={goldMat} position={[s * 0.15, -0.38, 0.235]} rotation={[0.08, 0, s * -0.12]} />)}
          {/* bisht shoulders */}
          {([-1, 1] as const).map(s => <mesh key={`sh${s}`} geometry={rbox(0.2, 0.1, 0.42, 0.05)} material={bishtMat} position={[s * 0.22, -0.02, 0]} rotation={[0, 0, s * -0.25]} />)}
        </group> : null}
        {/* arms: shoulder pivot, sleeve, elbow, hand */}
        {([-1, 1] as const).map(s => <group key={s} ref={s < 0 ? rig.armL : rig.armR} position={[s * 0.3, 0.76, 0]}>
          <mesh geometry={rbox(0.14, 0.24, 0.15, 0.06)} material={showBisht ? bishtMat : robe} position={[s * 0.02, -0.11, 0]} castShadow />
          <group ref={s < 0 ? rig.foreL : rig.foreR} position={[s * 0.02, -0.22, 0]}>
            <mesh geometry={rbox(0.12, 0.17, 0.13, 0.05)} material={robe} position={[0, -0.07, 0]} />
            <group position={[0, -0.2, 0.01]}><Hand side={s} /></group>
          </group>
        </group>)}
        {/* head */}
        <group ref={rig.head} position={[0, headY - 0.06, 0]}>
          <mesh geometry={rbox(0.6, 0.58, 0.52, 0.13, 3)} material={skin} position={[0, 0.06, 0]} castShadow />
          {/* face */}
          <group position={[0, 0.02, 0.262]}>
            <Eye x={-0.12} y={0.04} z={0} eyeRef={g => { rig.eyes[0] = g; }} />
            <Eye x={0.12} y={0.04} z={0} eyeRef={g => { rig.eyes[1] = g; }} />
            <group ref={rig.brows}>
              {([-1, 1] as const).map(s => <mesh key={s} geometry={rbox(0.1, 0.022, 0.018, 0.009)} material={mat(C.brow, 0.6)} position={[s * 0.12, 0.13, 0.004]} rotation={[0, 0, s * -0.12]} />)}
            </group>
            <mesh geometry={sphere(0.042, 14, 10)} material={mat(C.skinShade, 0.55)} position={[0, -0.05, 0.022]} scale={[1, 0.85, 0.8]} />
            <group ref={rig.mouth} position={[0, -0.105, 0]}>
              <mesh geometry={MOUTH()} material={mat(C.mouth, 0.5)} />
              <mesh geometry={TONGUE()} material={mat(C.tongue, 0.5)} position={[0, -0.04, 0.02]} />
              <mesh geometry={rbox(0.12, 0.016, 0.006, 0.003)} material={mat(C.teeth, 0.4)} position={[0, -0.009, 0.019]} />
            </group>
            <group ref={rig.mouthO} position={[0, -0.13, 0.008]} visible={false}>
              <mesh geometry={sphere(0.035, 14, 10)} scale={[0.85, 1.1, 0.3]} material={mat(C.mouth, 0.5)} />
            </group>
          </group>
          {ghutra ? <>
            {/* ghutra: crown, forehead band, side drapes framing the face, back drape */}
            <mesh geometry={rbox(0.66, 0.26, 0.58, 0.11, 3)} material={headCloth} position={[0, 0.29, -0.01]} castShadow />
            <mesh geometry={rbox(0.64, 0.07, 0.565, 0.03)} material={headCloth} position={[0, 0.2, 0.005]} />
            <group ref={g => { rig.cloth[1] = g; }} position={[0, 0.2, 0]}>
              {([-1, 1] as const).map(s => <mesh key={s} geometry={rbox(0.07, 0.6, 0.44, 0.03)} material={headCloth} position={[s * 0.33, -0.3, -0.04]} rotation={[0.05, 0, s * 0.06]} castShadow />)}
              <mesh geometry={rbox(0.6, 0.62, 0.06, 0.03)} material={headCloth} position={[0, -0.3, -0.27]} rotation={[-0.1, 0, 0]} />
            </group>
            {o.agal ? [0.25, 0.33].map(y => <mesh key={y} geometry={agal} material={mat(C.agal, 0.5)} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.08, 0.97, 1.15]} castShadow />) : null}
          </> : <mesh geometry={rbox(0.62, 0.16, 0.54, 0.07)} material={mat('#2A1D16', 0.8)} position={[0, 0.32, -0.01]} />}
        </group>
      </group>
      {dates > 0 ? <group position={[-0.48, 0.45, 0.1]} scale={0.7}><Basket3D count={dates} /></group> : null}
      {limes > 0 ? <group position={[0.48, 0.45, 0.1]} scale={0.6}><Basket3D limes count={limes} /></group> : null}
    </group>
  </group>;
}

/* ---------------- Nakhool ---------------- */

function leafGeometry(len: number, wid: number) {
  const s = new THREE.Shape();
  const teeth = 4;
  s.moveTo(0, 0);
  for (let i = 1; i <= teeth; i++) { const t = i / (teeth + 1); s.lineTo(wid * Math.sin(Math.PI * t) * (i % 2 ? 1 : 0.72), len * t); }
  s.lineTo(0, len);
  for (let i = teeth; i >= 1; i--) { const t = i / (teeth + 1); s.lineTo(-wid * Math.sin(Math.PI * t) * (i % 2 ? 1 : 0.72), len * t); }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008, bevelSegments: 1 });
  g.translate(0, 0, -0.011);
  // Fold along the midrib and droop towards the tip.
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, p.getZ(i) + Math.abs(x) * 0.35 - (y / len) ** 2 * 0.12); }
  g.computeVertexNormals();
  return g;
}

/** Rounded-rectangle ring (Nakhool's gold bands), extruded with a bevel. */
function bandGeometry(w: number, d: number, h: number) {
  const ring = (ww: number, dd: number, r: number) => { const s = new THREE.Shape(); s.moveTo(-ww / 2 + r, -dd / 2); s.lineTo(ww / 2 - r, -dd / 2); s.quadraticCurveTo(ww / 2, -dd / 2, ww / 2, -dd / 2 + r); s.lineTo(ww / 2, dd / 2 - r); s.quadraticCurveTo(ww / 2, dd / 2, ww / 2 - r, dd / 2); s.lineTo(-ww / 2 + r, dd / 2); s.quadraticCurveTo(-ww / 2, dd / 2, -ww / 2, dd / 2 - r); s.lineTo(-ww / 2, -dd / 2 + r); s.quadraticCurveTo(-ww / 2, -dd / 2, -ww / 2 + r, -dd / 2); return s; };
  const outer = ring(w, d, 0.1);
  const inner = ring(w - 0.05, d - 0.05, 0.08);
  outer.holes.push(new THREE.Path(inner.getPoints(8).reverse()));
  const g = new THREE.ExtrudeGeometry(outer, { depth: h, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 6 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, -h / 2, 0);
  g.computeVertexNormals();
  return g;
}

export type NakhoolPose = 'idle' | 'point' | 'celebrate' | 'discover' | 'wave' | 'talk' | 'surprise' | 'smile' | 'run';

export function NakhoolHero3D({ walking = false, pose = 'idle' }: { walking?: boolean; pose?: NakhoolPose }) {
  const rig = useRigRefs();
  const act: HeroAction = walking && (pose === 'idle') ? 'walk' : pose === 'discover' ? 'surprise' : pose === 'run' ? 'run' : pose;
  useHeroAnimation(rig, act, { armRest: 0.35, stride: 0.5, hop: 0.2 });
  const leafA = useMemo(() => cached('nk-leaf-a', () => leafGeometry(0.5, 0.13)), []);
  const leafB = useMemo(() => cached('nk-leaf-b', () => leafGeometry(0.42, 0.115)), []);
  const band = useMemo(() => cached('nk-band', () => bandGeometry(0.58, 0.5, 0.06)), []);
  const limb = mat(C.nkLimb, 0.55);
  // Trunk built from stacked, slightly offset bevelled blocks like the reference's layered bark.
  const blocks = [
    { y: 0.26, w: 0.52, d: 0.46, c: C.nkTrunk, r: 0.02 }, { y: 0.44, w: 0.5, d: 0.45, c: C.nkTrunk2, r: -0.03 },
    { y: 0.62, w: 0.5, d: 0.44, c: C.nkTrunk, r: 0.025 }, { y: 0.8, w: 0.48, d: 0.43, c: C.nkTrunk2, r: -0.02 }, { y: 0.96, w: 0.46, d: 0.42, c: C.nkTrunk, r: 0.015 },
  ];
  const leaves = useMemo(() => {
    const list: { a: number; tilt: number; big: boolean; dark: boolean }[] = [];
    for (let i = 0; i < 8; i++) list.push({ a: i * Math.PI / 4 + 0.2, tilt: 1.05 + (i % 2) * 0.22, big: true, dark: i % 2 === 1 });
    for (let i = 0; i < 5; i++) list.push({ a: i * Math.PI * 0.4, tilt: 0.45, big: false, dark: i % 2 === 0 });
    return list;
  }, []);
  return <group>
    <mesh geometry={sphere(0.5, 20, 6)} scale={[0.6, 0.02, 0.55]} position={[0, 0.005, 0]} material={mat('#000000', 1, 0, { transparent: true, opacity: 0.18, depthWrite: false })} />
    <group ref={rig.root}>
      {([-1, 1] as const).map(s => <group key={s} ref={s < 0 ? rig.legL : rig.legR} position={[s * 0.12, 0.17, 0]}>
        <mesh geometry={rbox(0.14, 0.16, 0.15, 0.06)} material={limb} position={[0, -0.05, 0]} />
        <mesh geometry={rbox(0.16, 0.08, 0.2, 0.04)} material={mat(C.skinShade, 0.6)} position={[0, -0.13, 0.03]} />
      </group>)}
      <group ref={rig.torso}>
        {blocks.map((b, i) => <mesh key={i} geometry={rbox(b.w, 0.19, b.d, 0.06)} material={mat(b.c, 0.72)} position={[0, b.y, 0]} rotation={[0, b.r, 0]} castShadow />)}
        {/* grooves between the layers */}
        {[0.35, 0.53, 0.71, 0.89].map(y => <mesh key={y} geometry={rbox(0.49, 0.02, 0.43, 0.01)} material={mat(C.nkGroove, 0.8)} position={[0, y, 0]} />)}
        {/* gold bands */}
        {[0.33, 0.47].map(y => <mesh key={y} geometry={band} material={mat(C.nkBand, 0.32, 0.35)} position={[0, y, 0]} castShadow />)}
        {/* lighter face panel with stepped edges, as in the reference */}
        <group position={[0, 0.75, 0.215]}>
          <mesh geometry={rbox(0.38, 0.34, 0.03, 0.012)} material={mat(C.nkFace, 0.6)} />
          {[[-0.2, 0.08], [0.2, -0.04], [-0.17, -0.15], [0.18, 0.14], [0, 0.18]].map(([x, y], i) => <mesh key={i} geometry={rbox(0.07, 0.06, 0.03, 0.01)} material={mat(i % 2 ? C.nkFace2 : C.nkFace, 0.6)} position={[x, y, -0.004]} />)}
          <group position={[0, 0, 0.022]}>
            <Eye x={-0.085} y={0.04} z={0} scale={0.85} eyeRef={g => { rig.eyes[0] = g; }} />
            <Eye x={0.085} y={0.04} z={0} scale={0.85} eyeRef={g => { rig.eyes[1] = g; }} />
            <group ref={rig.brows} />
            <group ref={rig.mouth} position={[0, -0.05, 0]} scale={0.85}>
              <mesh geometry={MOUTH()} material={mat(C.mouth, 0.5)} />
              <mesh geometry={TONGUE()} material={mat(C.tongue, 0.5)} position={[0, -0.04, 0.02]} />
            </group>
            <group ref={rig.mouthO} position={[0, -0.075, 0.006]} visible={false}>
              <mesh geometry={sphere(0.03, 14, 10)} scale={[0.85, 1.1, 0.3]} material={mat(C.mouth, 0.5)} />
            </group>
          </group>
        </group>
        {/* arms */}
        {([-1, 1] as const).map(s => <group key={s} ref={s < 0 ? rig.armL : rig.armR} position={[s * 0.27, 0.66, 0]}>
          <mesh geometry={rbox(0.12, 0.17, 0.12, 0.055)} material={limb} position={[s * 0.02, -0.07, 0]} castShadow />
          <group ref={s < 0 ? rig.foreL : rig.foreR} position={[s * 0.02, -0.15, 0]}>
            <mesh geometry={rbox(0.11, 0.13, 0.11, 0.05)} material={limb} position={[0, -0.05, 0]} />
            <mesh geometry={sphere(0.07, 14, 10)} material={limb} position={[0, -0.14, 0.01]} scale={[1, 0.9, 0.8]} />
          </group>
        </group>)}
        {/* crown of big faceted palm leaves */}
        <group ref={g => { rig.cloth[0] = g; }} position={[0, 1.04, 0]}>
          {leaves.map((l, i) => <group key={i} rotation={[0, l.a, 0]}>
            <group rotation={[l.tilt, 0, 0]}>
              <mesh geometry={l.big ? leafA : leafB} material={mat(l.dark ? C.leafDark : C.leaf, 0.6, 0, { side: THREE.DoubleSide, flatShading: true })} castShadow />
            </group>
          </group>)}
          <mesh geometry={rbox(0.2, 0.1, 0.2, 0.04)} material={mat(C.leafDark, 0.6)} />
        </group>
      </group>
    </group>
  </group>;
}

