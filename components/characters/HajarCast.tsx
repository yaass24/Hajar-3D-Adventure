import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Basket3D } from '@/components/oasis-3d/models';
import { MAIN_MENU_COSTUME, PLAYER_COSTUMES, PlayerCostumeConfig, PlayerCostumeKey } from '@/constants/playerCostumes';
import { C, Eye, Hand, HeroAction, MOUTH, TONGUE, cached, embroidery, mat, rbox, sphere, uShell, useHeroAnimation, useRigRefs } from './characterKit';

/**
 * HAJAR Character Design System — one builder for every human character.
 *
 * Master reference: assets/images/reference/hajar-characters-reference.png (Saud and Nakhool).
 * Every character shares the same construction: large rounded-square head, the same eye design
 * (glossy black with two highlights), button nose, open D-shaped mouth, bevelled rounded forms,
 * mitten-like hands with fingers, matte materials, the same rig and animation driver. Characters
 * differ only by identity: age / build, skin tone, facial hair, headwear, garments, accessories.
 */

/* ---------------- identity spec ---------------- */

export type Build = 'child' | 'adult' | 'stout' | 'elder';
export type Pattern = 'red-check' | 'blue-plaid' | 'red-plaid' | 'crochet' | 'blue-stripes' | 'none';

export interface PersonLook {
  name: string;
  build: Build;
  skin: string;
  brows?: { color: string; thick?: boolean };
  facialHair?: { kind: 'none' | 'mustache-goatee' | 'beard' | 'white-beard'; color?: string };
  cheeks?: boolean;
  head:
    | { kind: 'ghutra'; color: string; pattern?: Pattern; agal: boolean }
    | { kind: 'wrap'; color: string; pattern?: Pattern }
    | { kind: 'kufi'; hair: string };
  garment: { kind: 'thobe'; color: string } | { kind: 'shirt-wizar'; color: string; wizar: Pattern; shortSleeves?: boolean };
  over?: { kind: 'bisht'; color: string } | { kind: 'vest'; color: string; trim: boolean; pockets?: boolean; bow?: boolean } | { kind: 'none' };
  belt?: string;
  shoes: 'black' | 'brown' | 'sandals';
  props?: ('cane' | 'pouch' | 'sack' | 'tape' | 'spools' | 'shoulder-cloth')[];
}

const BUILD: Record<Build, { bodyW: number; bodyH: number; bodyD: number; head: number; arm: number; posture: number }> = {
  child: { bodyW: 0.68, bodyH: 0.64, bodyD: 0.48, head: 1, arm: 1, posture: 0 },
  adult: { bodyW: 0.72, bodyH: 0.86, bodyD: 0.5, head: 0.93, arm: 1.12, posture: 0 },
  stout: { bodyW: 0.84, bodyH: 0.82, bodyD: 0.6, head: 0.95, arm: 1.12, posture: 0 },
  elder: { bodyW: 0.72, bodyH: 0.82, bodyD: 0.52, head: 0.93, arm: 1.08, posture: 0.07 },
};

/* ---------------- fabric patterns (sRGB DataTextures, shared) ---------------- */

const patterns = new Map<Pattern, THREE.DataTexture>();
function patternTexture(kind: Pattern) {
  const hit = patterns.get(kind);
  if (hit) return hit;
  const n = 64, data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let c: number[] = [250, 250, 248];
    if (kind === 'red-check') {
      // Shemagh: red diamonds / checks on white.
      const a = (Math.floor((x + y) / 4) + Math.floor((x - y + 64) / 4)) % 2;
      c = a ? [214, 48, 58] : [252, 248, 246];
    } else if (kind === 'blue-plaid' || kind === 'red-plaid') {
      const base = kind === 'blue-plaid' ? [52, 98, 196] : [196, 44, 52];
      const bx = Math.floor(x / 8) % 2, by = Math.floor(y / 8) % 2;
      const thin = x % 16 === 3 || y % 16 === 3;
      const accent = kind === 'blue-plaid' ? [240, 196, 70] : [250, 236, 220];
      c = thin ? accent : bx && by ? base.map(v => v * 0.7) : bx || by ? base : [244, 246, 250];
    } else if (kind === 'crochet') {
      const hole = ((x % 8) - 4) ** 2 + ((y % 8) - 4) ** 2 < 5 && (Math.floor(x / 8) + Math.floor(y / 8)) % 2 === 0;
      c = hole ? [170, 168, 160] : [250, 250, 246];
    } else if (kind === 'blue-stripes') {
      const band = x % 32;
      c = band < 4 || (band > 7 && band < 10) ? [46, 104, 210] : band > 13 && band < 15 ? [120, 120, 130] : [250, 250, 248];
    }
    data.set([c[0], c[1], c[2], 255], (y * n + x) * 4);
  }
  const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  patterns.set(kind, t);
  return t;
}
const fabricMats = new Map<string, THREE.Material>();
function fabric(color: string, pattern: Pattern | undefined, repeat: number) {
  if (!pattern || pattern === 'none') return mat(color, 0.78);
  const key = `${pattern}:${repeat}`;
  let m = fabricMats.get(key);
  if (!m) {
    const t = patternTexture(pattern).clone();
    t.repeat.set(repeat, repeat);
    t.needsUpdate = true;
    m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 });
    fabricMats.set(key, m);
  }
  return m;
}

/* ---------------- shaped parts ---------------- */

function flaredBox(key: string, w: number, h: number, d: number, r: number, flare: number) {
  return cached(key, () => {
    const g = new RoundedBoxGeometry(w, h, d, 3, r);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 + (h / 2 - y) * flare; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * (1 + (h / 2 - y) * flare * 0.55)); }
    g.computeVertexNormals();
    return g;
  });
}

/** Back drape of the ghutra / shemagh: a soft V falling down the back (as on the Saud sheet). */
function vDrape(w: number, len: number) {
  return cached(`vdrape:${w}:${len}`, () => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.quadraticCurveTo(w * 0.48, -len * 0.55, w * 0.12, -len * 0.92);
    s.quadraticCurveTo(0, -len * 1.02, -w * 0.12, -len * 0.92); s.quadraticCurveTo(-w * 0.48, -len * 0.55, -w / 2, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 10 });
    g.translate(0, 0, -0.03);
    g.computeVertexNormals();
    return g;
  });
}

/** Full beard plate around the jaw with an opening for the mouth. */
function beardGeometry(big: boolean) {
  return cached(`beard:${big}`, () => {
    const W = big ? 0.4 : 0.37, B = big ? -0.4 : -0.31;
    const s = new THREE.Shape();
    s.moveTo(-W, 0.02); s.quadraticCurveTo(-W - 0.02, B * 0.6, -W * 0.45, B * 0.95); s.quadraticCurveTo(0, B * 1.08, W * 0.45, B * 0.95);
    s.quadraticCurveTo(W + 0.02, B * 0.6, W, 0.02); s.lineTo(W - 0.07, 0.02); s.quadraticCurveTo(W * 0.55, -0.05, 0.14, -0.065);
    s.lineTo(-0.14, -0.065); s.quadraticCurveTo(-W * 0.55, -0.05, -W + 0.07, 0.02); s.closePath();
    const hole = new THREE.Path();
    hole.absellipse(0, -0.125, 0.105, 0.062, 0, Math.PI * 2, false, 0);
    s.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(s, { depth: big ? 0.09 : 0.06, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 3, curveSegments: 10 });
    g.translate(0, 0, -0.05);
    g.computeVertexNormals();
    return g;
  });
}

/* ---------------- the builder ---------------- */

export function HajarPerson({ look, action = 'idle', walking = false, dates = 0, limes = 0 }: {
  look: PersonLook; action?: HeroAction; walking?: boolean; dates?: number; limes?: number;
}) {
  const b = BUILD[look.build];
  const rig = useRigRefs();
  const act: HeroAction = walking && (action === 'idle' || action === 'walk') ? 'walk' : action;
  useHeroAnimation(rig, act, { armRest: 0.16, stride: look.build === 'elder' ? 0.3 : 0.42, hop: look.build === 'child' ? 0.22 : 0.14 });
  const goldMat = useMemo(() => new THREE.MeshStandardMaterial({ map: embroidery(), roughness: 0.4, metalness: 0.08 }), []);
  useEffect(() => () => goldMat.dispose(), [goldMat]);
  const skin = mat(look.skin, 0.55);
  const skinShade = mat(new THREE.Color(look.skin).multiplyScalar(0.9).getStyle(), 0.55);
  const g = look.garment;
  const robe = mat(g.color, 0.72);
  const over = look.over && look.over.kind !== 'none' ? look.over : null;
  const overMat = over ? mat(over.color, 0.6) : robe;
  const { bodyW: W, bodyH: H, bodyD: D } = b;
  const torsoY = 0.06, shoulderY = H + 0.06, headY = H + 0.18, shoulderX = W / 2 + 0.07;
  const body = flaredBox(`body:${look.build}`, W, H, D, 0.15, 0.14 / (H / 0.64));
  const bisht = over?.kind === 'bisht' ? cached(`bisht:${look.build}`, () => uShell(W / 2 + 0.06, D / 2 + 0.07, 0.045, 0.13, H + 0.06, 0.18, 0.1)) : null;
  const vest = over?.kind === 'vest' ? cached(`vest:${look.build}`, () => uShell(W / 2 + 0.035, D / 2 + 0.035, 0.035, 0.11, H * 0.56, 0.04, 0.03)) : null;
  const agal = cached('agal-v6', () => new THREE.TorusGeometry(0.335, 0.047, 7, 32));
  const head = look.head;
  const cloth = head.kind === 'kufi' ? null : fabric(head.color, head.pattern, 3);
  const fh = look.facialHair?.kind ?? 'none';
  const hairColor = look.facialHair?.color ?? '#231A16';
  const browColor = look.brows?.color ?? C.brow;
  const shoeMat = mat(look.shoes === 'black' ? '#1F1C1E' : '#4A2E1E', 0.6);
  const sleeveOver = over?.kind === 'bisht';
  const shortSleeves = g.kind === 'shirt-wizar' && g.shortSleeves;
  return <group scale={1}>
    <mesh geometry={sphere(0.5, 20, 6)} scale={[W * 1.15, 0.02, D * 1.3]} position={[0, 0.005, 0]} material={mat('#000000', 1, 0, { transparent: true, opacity: 0.18, depthWrite: false })} />
    <group ref={rig.root} rotation={[b.posture, 0, 0]}>
      {/* legs and feet */}
      {([-1, 1] as const).map(s => <group key={s} ref={s < 0 ? rig.legL : rig.legR} position={[s * 0.12, 0.13, 0]}>
        {look.shoes === 'sandals' ? <>
          <mesh geometry={rbox(0.14, 0.07, 0.22, 0.035)} material={skin} position={[0, -0.075, 0.03]} />
          <mesh geometry={rbox(0.15, 0.03, 0.23, 0.012)} material={mat('#7A4A2C', 0.7)} position={[0, -0.115, 0.03]} />
          <mesh geometry={rbox(0.15, 0.035, 0.06, 0.012)} material={mat('#7A4A2C', 0.7)} position={[0, -0.06, 0.05]} />
        </> : <mesh geometry={rbox(0.15, 0.09, 0.23, 0.04)} material={shoeMat} position={[0, -0.085, 0.03]} />}
        <mesh geometry={rbox(0.13, 0.12, 0.13, 0.05)} material={g.kind === 'shirt-wizar' ? skin : robe} position={[0, 0, 0]} />
      </group>)}
      <group ref={rig.torso} position={[0, torsoY, 0]}>
        {/* garment */}
        {g.kind === 'thobe' ? <>
          <mesh geometry={body} material={robe} position={[0, H / 2 + 0.08, 0]} castShadow />
          <mesh geometry={rbox(0.035, H * 0.45, 0.012, 0.006)} material={mat('#DCDCD8', 0.7)} position={[0, H * 0.82, D / 2 + 0.005]} />
        </> : <>
          <mesh geometry={flaredBox(`wizar:${look.build}`, W, H * 0.6, D, 0.12, 0.18)} material={fabric('#FFFFFF', g.wizar, 2)} position={[0, H * 0.3 + 0.08, 0]} castShadow />
          <mesh geometry={rbox(W + 0.03, 0.08, D + 0.03, 0.04)} material={fabric('#FFFFFF', g.wizar, 2)} position={[0, H * 0.6 + 0.08, 0]} />
          <mesh geometry={rbox(W - 0.02, H * 0.42, D - 0.02, 0.14, 3)} material={robe} position={[0, H * 0.82 + 0.06, 0]} castShadow />
        </>}
        <mesh geometry={rbox(0.24, 0.06, 0.24, 0.03)} material={robe} position={[0, H + 0.1, 0.03]} />
        {look.belt ? <mesh geometry={rbox(W + 0.03, 0.055, D + 0.03, 0.025)} material={mat(look.belt, 0.65)} position={[0, H * 0.52 + 0.08, 0]} /> : null}
        {/* bisht */}
        {bisht ? <group ref={gr => { rig.cloth[0] = gr; }} position={[0, shoulderY + 0.06, 0]}>
          <mesh geometry={bisht} material={overMat} position={[0, -(H + 0.08), 0]} castShadow />
          <mesh geometry={rbox(W + 0.14, 0.1, D + 0.14, 0.05, 3)} material={overMat} position={[0, -0.03, -0.005]} castShadow />
          {([-1, 1] as const).map(s => <mesh key={s} geometry={rbox(0.09, H + 0.18, 0.022, 0.011)} material={goldMat} position={[s * 0.15, -(H + 0.18) / 2 + 0.02, D / 2 + 0.09]} rotation={[0.05, 0, s * -0.12]} />)}
          {([-1, 1] as const).map(s => <mesh key={`y${s}`} geometry={rbox(0.09, 0.022, 0.3, 0.011)} material={goldMat} position={[s * 0.1, 0.05, 0.12]} rotation={[0, s * 0.35, 0]} />)}
        </group> : null}
        {/* vest */}
        {vest && over?.kind === 'vest' ? <group position={[0, shoulderY + 0.02, 0]}>
          <mesh geometry={vest} material={overMat} position={[0, -H * 0.56, 0]} castShadow />
          {over.trim ? ([-1, 1] as const).map(s => <mesh key={s} geometry={rbox(0.03, H * 0.56, 0.02, 0.01)} material={goldMat} position={[s * 0.11, -H * 0.28, D / 2 + 0.05]} />) : null}
          {over.pockets ? ([-1, 1] as const).map(s => <mesh key={`p${s}`} geometry={rbox(0.15, 0.12, 0.03, 0.02)} material={mat(new THREE.Color(over.color).multiplyScalar(0.85).getStyle(), 0.6)} position={[s * 0.22, -H * 0.42, D / 2 + 0.055]} />) : null}
          {over.bow ? <group position={[0, -H * 0.5, -D / 2 - 0.05]}>
            {([-1, 1] as const).map(s => <mesh key={s} geometry={rbox(0.12, 0.08, 0.04, 0.03)} material={overMat} position={[s * 0.07, 0, 0]} rotation={[0, 0, s * 0.3]} />)}
            {([-1, 1] as const).map(s => <mesh key={`t${s}`} geometry={rbox(0.04, 0.16, 0.03, 0.015)} material={overMat} position={[s * 0.04, -0.1, 0]} rotation={[0, 0, s * 0.2]} />)}
          </group> : null}
        </group> : null}
        {/* accessories on the body */}
        {look.props?.includes('tape') ? ([-1, 1] as const).map(s => <mesh key={`tape${s}`} geometry={rbox(0.035, H * 0.62, 0.012, 0.006)} material={mat('#F5D232', 0.5)} position={[s * 0.15, shoulderY - H * 0.31 + 0.02, D / 2 + 0.065]} rotation={[0, 0, s * -0.05]} />) : null}
        {look.props?.includes('spools') ? <group position={[0.22, shoulderY - H * 0.45, D / 2 + 0.08]}>
          {[['#2F8F45', -0.03], ['#D23B33', 0.03]].map(([c, x]) => <mesh key={c as string} geometry={cached('spool', () => new THREE.CylinderGeometry(0.022, 0.022, 0.09, 10))} material={mat(c as string, 0.5)} position={[x as number, 0.06, 0]} />)}
        </group> : null}
        {look.props?.includes('pouch') ? <group position={[W / 2 - 0.08, H * 0.42 + 0.08, D / 2 + 0.04]}>
          <mesh geometry={rbox(0.18, 0.16, 0.08, 0.035)} material={mat('#7A4A2A', 0.55)} />
          <mesh geometry={rbox(0.19, 0.07, 0.085, 0.03)} material={mat('#5E361C', 0.55)} position={[0, 0.06, 0.005]} />
        </group> : null}
        {look.props?.includes('sack') ? <mesh geometry={sphere(0.085, 14, 10)} material={mat('#D6B57A', 0.9)} position={[-W / 2 + 0.02, H * 0.38 + 0.08, D / 2 - 0.02]} scale={[1, 1.15, 0.9]} /> : null}
        {look.props?.includes('shoulder-cloth') ? <mesh geometry={rbox(0.16, 0.5, 0.06, 0.03)} material={fabric('#FFFFFF', 'blue-stripes', 1)} position={[-0.17, shoulderY - 0.18, D / 2 - 0.02]} rotation={[0, 0, 0.12]} /> : null}
        {/* arms */}
        {([-1, 1] as const).map(s => <group key={s} ref={s < 0 ? rig.armL : rig.armR} position={[s * shoulderX, shoulderY, 0]} scale={b.arm}>
          <mesh geometry={rbox(0.18, 0.26, 0.19, 0.08)} material={sleeveOver ? overMat : robe} position={[s * 0.02, -0.11, 0]} castShadow />
          <group ref={s < 0 ? rig.foreL : rig.foreR} position={[s * 0.02, -0.23, 0]}>
            <mesh geometry={rbox(0.15, 0.18, 0.16, 0.065)} material={shortSleeves ? skin : robe} position={[0, -0.07, 0]} />
            <group position={[0, -0.22, 0.01]}><Hand side={s} skin={skin} /></group>
            {s === 1 && look.props?.includes('cane') ? <group position={[0, -0.26, 0.06]}>
              <mesh geometry={cached('cane', () => new THREE.CylinderGeometry(0.022, 0.026, 0.9, 10))} material={mat('#6B3F22', 0.5)} position={[0, -0.42, 0]} />
              <mesh geometry={cached('cane-top', () => new THREE.TorusGeometry(0.05, 0.022, 8, 14, Math.PI))} material={mat('#6B3F22', 0.5)} position={[-0.05, 0.02, 0]} />
            </group> : null}
          </group>
        </group>)}
        {/* head */}
        <group ref={rig.head} position={[0, headY, 0]} scale={b.head}>
          <mesh geometry={rbox(0.76, 0.6, 0.6, 0.24, 4)} material={skin} position={[0, 0.32, 0]} castShadow />
          {head.kind === 'kufi' ? <mesh geometry={rbox(0.78, 0.36, 0.5, 0.16, 3)} material={mat(head.hair, 0.8)} position={[0, 0.42, -0.07]} /> : null}
          <group position={[0, 0.31, 0.302]}>
            <Eye x={-0.145} y={0.04} z={0} scale={1.2} eyeRef={gr => { rig.eyes[0] = gr; }} />
            <Eye x={0.145} y={0.04} z={0} scale={1.2} eyeRef={gr => { rig.eyes[1] = gr; }} />
            <group ref={rig.brows}>
              {([-1, 1] as const).map(s => <mesh key={s} geometry={look.brows?.thick ? rbox(0.12, 0.045, 0.03, 0.02) : rbox(0.085, 0.022, 0.02, 0.01)} material={mat(browColor, 0.7)} position={[s * 0.14, look.brows?.thick ? 0.14 : 0.13, 0.006]} rotation={[0, 0, s * 0.12]} />)}
            </group>
            <mesh geometry={sphere(0.046, 14, 10)} material={skinShade} position={[0, -0.05, 0.024]} scale={look.build === 'child' ? [1, 0.85, 0.8] : [1.2, 1, 0.95]} />
            {look.cheeks ? ([-1, 1] as const).map(s => <mesh key={`ch${s}`} geometry={sphere(0.045, 12, 8)} material={mat('#F29A86', 0.6, 0, { transparent: true, opacity: 0.55 })} position={[s * 0.2, -0.06, 0.005]} scale={[1, 0.7, 0.3]} />) : null}
            {fh === 'beard' || fh === 'white-beard' ? <mesh geometry={beardGeometry(fh === 'white-beard')} material={mat(fh === 'white-beard' ? '#F5F3EF' : hairColor, 0.85)} position={[0, -0.02, 0]} castShadow /> : null}
            {fh !== 'none' ? ([-1, 1] as const).map(s => <mesh key={`m${s}`} geometry={rbox(0.11, 0.04, 0.035, 0.018)} material={mat(fh === 'white-beard' ? '#F5F3EF' : hairColor, 0.8)} position={[s * 0.06, -0.085, 0.03]} rotation={[0, 0, s * -0.22]} />) : null}
            {fh === 'mustache-goatee' ? <mesh geometry={rbox(0.11, 0.09, 0.05, 0.03)} material={mat(hairColor, 0.8)} position={[0, -0.22, 0.01]} /> : null}
            <group ref={rig.mouth} position={[0, -0.12, 0.015]} scale={look.build === 'child' ? 1.22 : 1.12}>
              <mesh geometry={MOUTH()} material={mat(C.mouth, 0.5)} />
              <mesh geometry={TONGUE()} material={mat(C.tongue, 0.5)} position={[0, -0.04, 0.02]} />
            </group>
            <group ref={rig.mouthO} position={[0, -0.145, 0.02]} visible={false}>
              <mesh geometry={sphere(0.038, 14, 10)} scale={[0.85, 1.1, 0.3]} material={mat(C.mouth, 0.5)} />
            </group>
          </group>
          {/* headwear */}
          {head.kind === 'kufi'
            ? <mesh geometry={rbox(0.74, 0.22, 0.62, 0.1, 3)} material={fabric('#FFFFFF', 'crochet', 2)} position={[0, 0.66, -0.01]} castShadow />
            : cloth ? <>
              <mesh geometry={rbox(0.82, 0.12, 0.68, 0.055, 3)} material={cloth} position={[0, 0.585, 0.005]} castShadow />
              <mesh geometry={rbox(0.68, 0.26, 0.56, 0.13, 4)} material={cloth} position={[0, 0.75, -0.005]} castShadow />
              <group ref={gr => { rig.cloth[1] = gr; }} position={[0, 0.58, 0]}>
                {([-1, 1] as const).map(s => <mesh key={s} geometry={rbox(0.075, 0.62, 0.42, 0.034, 3)} material={cloth} position={[s * 0.415, -0.28, -0.07]} rotation={[0.04, 0, s * 0.07]} castShadow />)}
                <mesh geometry={vDrape(0.86, 0.95)} material={cloth} position={[0, -0.02, -0.335]} rotation={[-0.16, 0, 0]} castShadow />
              </group>
              {head.kind === 'ghutra' && head.agal ? [0.66, 0.745].map(y => <mesh key={y} geometry={agal} material={mat(C.agal, 0.45)} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.06, 0.92, 1.0]} castShadow />) : null}
              {head.kind === 'wrap' ? <mesh geometry={cached('wrap-roll', () => new THREE.TorusGeometry(0.35, 0.06, 8, 28))} material={cloth} position={[0, 0.66, 0]} rotation={[Math.PI / 2, 0, 0.1]} scale={[1.05, 0.92, 1]} castShadow /> : null}
            </> : null}
        </group>
      </group>
      {dates > 0 ? <group position={[-0.55, 0.45, 0.1]} scale={0.75}><Basket3D count={dates} /></group> : null}
      {limes > 0 ? <group position={[0.55, 0.45, 0.1]} scale={0.65}><Basket3D limes count={limes} /></group> : null}
    </group>
  </group>;
}

/* ---------------- the cast ---------------- */

export const SAUD_SKIN = '#F6B183';

/** Saud's stage outfits mapped onto the design system (same character, different clothes). */
export function saudLook(costume: PlayerCostumeKey): PersonLook {
  const o: PlayerCostumeConfig = PLAYER_COSTUMES[costume];
  const wizar: Pattern | null = o.waistWrap === 'red-checkered' ? 'red-plaid' : o.waistWrap === 'blue-checkered' || o.lowerWrap === 'izar' ? 'blue-plaid' : null;
  return {
    name: 'Saud', build: 'child', skin: SAUD_SKIN,
    head: o.headwear === 'kufi' || o.headwear === 'crochet-cap' ? { kind: 'kufi', hair: '#2A1D16' }
      : o.headwear === 'farmer-shemagh' ? { kind: 'wrap', color: o.headwearColor }
      : { kind: 'ghutra', color: o.headwearColor, agal: o.agal },
    garment: wizar ? { kind: 'shirt-wizar', color: o.fabricColor, wizar, shortSleeves: o.shortSleeves } : { kind: 'thobe', color: o.fabricColor },
    over: o.bisht ? { kind: 'bisht', color: C.bisht } : o.vestColor ? { kind: 'vest', color: o.vestColor, trim: false } : { kind: 'none' },
    belt: o.beltColor,
    shoes: o.footwear === 'traditional-sandals' ? 'sandals' : 'black',
    props: o.shoulderCloth ? ['shoulder-cloth'] : [],
  };
}

/** Supporting cast from the owner's character sheets, adapted to Saud and Nakhool's style. */
export const CAST: Record<'grandfather' | 'craftsman' | 'merchant' | 'farmer' | 'worker', PersonLook> = {
  grandfather: {
    name: 'الجد', build: 'elder', skin: '#F3BC95', brows: { color: '#F2F0EC', thick: true }, facialHair: { kind: 'white-beard' }, cheeks: true,
    head: { kind: 'ghutra', color: '#FBFBF9', agal: true }, garment: { kind: 'thobe', color: '#F7F7F4' },
    over: { kind: 'bisht', color: '#5A3420' }, shoes: 'brown', props: ['cane'],
  },
  craftsman: {
    name: 'الخياط', build: 'adult', skin: '#F2B07C', brows: { color: '#231A16', thick: true }, facialHair: { kind: 'mustache-goatee' },
    head: { kind: 'ghutra', color: '#FBFBF9', agal: true }, garment: { kind: 'thobe', color: '#F7F7F4' },
    over: { kind: 'vest', color: '#6B4126', trim: true, pockets: true, bow: true }, shoes: 'brown', props: ['tape', 'spools'],
  },
  merchant: {
    name: 'التاجر', build: 'stout', skin: '#E9A774', brows: { color: '#231A16', thick: true }, facialHair: { kind: 'beard' },
    head: { kind: 'ghutra', color: '#FFFFFF', pattern: 'red-check', agal: true }, garment: { kind: 'thobe', color: '#F7F7F4' },
    over: { kind: 'vest', color: '#6B4126', trim: true, pockets: true }, belt: '#5E361C', shoes: 'brown', props: ['pouch', 'sack'],
  },
  farmer: {
    name: 'الفلاح', build: 'adult', skin: '#E8A877', brows: { color: '#231A16' }, facialHair: { kind: 'mustache-goatee' },
    head: { kind: 'wrap', color: '#FFFFFF', pattern: 'red-check' },
    garment: { kind: 'shirt-wizar', color: '#F7F7F4', wizar: 'red-plaid' }, shoes: 'sandals',
  },
  worker: {
    name: 'البحّار', build: 'adult', skin: '#D99A6C', brows: { color: '#231A16', thick: true }, facialHair: { kind: 'beard' },
    head: { kind: 'kufi', hair: '#231A16' },
    garment: { kind: 'shirt-wizar', color: '#F7F7F4', wizar: 'blue-plaid', shortSleeves: true }, shoes: 'sandals', props: ['shoulder-cloth'],
  },
};

/** Saud (player) on the design system. */
export function SaudHero3D({ costume = MAIN_MENU_COSTUME, action = 'idle', walking = false, dates = 0, limes = 0 }: {
  costume?: PlayerCostumeKey; action?: HeroAction | 'idle'; walking?: boolean; dates?: number; limes?: number;
}) {
  const look = useMemo(() => saudLook(costume), [costume]);
  return <HajarPerson look={look} action={action} walking={walking} dates={dates} limes={limes} />;
}
