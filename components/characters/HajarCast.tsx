import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Basket3D } from '@/components/oasis-3d/models';
import { MAIN_MENU_COSTUME, PLAYER_COSTUMES, PlayerCostumeConfig, PlayerCostumeKey } from '@/constants/playerCostumes';
import { C, Eye, Hand, HeroAction, MOUTH, TONGUE, cached, embroidery, mat, rbox, sphere, useHeroAnimation, useRigRefs } from './characterKit';
import { HEAD, domeGeometry, drapeShell, edgeBand, faceYaw, faceZ, footGeometry, headGeometry, latheGeometry, tubeGeometry, wrapToFace } from './characterShapes';

/**
 * HAJAR Character Design System — one builder for every human character.
 *
 * Master reference: assets/references/hajar-characters-reference.png (Saud and Nakhool).
 * Every character shares the same construction: large round head, the same eye design
 * (glossy black with two highlights), button nose, open D-shaped mouth, turned cloth surfaces,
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
    | { kind: 'kufi'; hair: string }
    | { kind: 'cap'; color: string; brim?: string }
    | { kind: 'scarf'; color: string; niqab?: boolean }
    | { kind: 'girl-hair' };
  garment:
    | { kind: 'thobe'; color: string }
    | { kind: 'abaya'; color: string }
    | { kind: 'dress'; color: string }
    | { kind: 'shirt-wizar'; color: string; wizar: Pattern; shortSleeves?: boolean };
  over?: { kind: 'bisht'; color: string } | { kind: 'vest'; color: string; trim: boolean; pockets?: boolean; bow?: boolean } | { kind: 'none' };
  belt?: string;
  shoes: 'black' | 'brown' | 'sandals';
  props?: ('cane' | 'pouch' | 'sack' | 'tape' | 'spools' | 'shoulder-cloth')[];
}

const BUILD: Record<Build, { bodyW: number; bodyH: number; bodyD: number; head: number; arm: number; posture: number }> = {
  child: { bodyW: 0.68, bodyH: 0.64, bodyD: 0.48, head: 1, arm: 1, posture: 0 },
  adult: { bodyW: 0.74, bodyH: 1.04, bodyD: 0.52, head: 0.93, arm: 1.2, posture: 0 },
  stout: { bodyW: 0.86, bodyH: 1.0, bodyD: 0.62, head: 0.95, arm: 1.2, posture: 0 },
  elder: { bodyW: 0.74, bodyH: 0.98, bodyD: 0.54, head: 0.93, arm: 1.16, posture: 0.06 },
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

const DS = { side: THREE.DoubleSide } as const;
const fabricDS = new Map<string, THREE.Material>();
/** Double-sided cloth for open shells (ghutra, bisht, scarf): the inside is visible at the edges. */
function cloth2(color: string, pattern?: Pattern, repeat = 3) {
  const key = `${color}:${pattern ?? 'none'}:${repeat}`;
  let m = fabricDS.get(key);
  if (!m) { m = (fabric(color, pattern, repeat) as THREE.MeshStandardMaterial).clone(); m.side = THREE.DoubleSide; fabricDS.set(key, m); }
  return m;
}

/** Robe silhouette (bottom to top) shared by thobe, abaya, dress and the bisht. */
function robeProfile(R: number, H: number, flare: number, top = 0.15): [number, number][] {
  const hem = R * (1 + flare);
  return [[0.001, 0], [hem * 0.97, 0], [hem * 1.02, 0.02], [hem, 0.07], [R * (1 + flare * 0.45), H * 0.36], [R * 0.99, H * 0.62], [R * 1.01, H * 0.8],
    [R * 0.93, H * 0.93], [R * 0.7, H * 1.0], [top + 0.04, H * 1.035], [top, H * 1.05], [0.001, H * 1.055]];
}

/** Feature position on the face (features group sits at y = 0.31 in the head). */
const onFace = (x: number, y: number, dz = 0): [number, number, number] => [x, y, faceZ(x, y - 0.01) + dz];

export function HajarPerson({ look, action = 'idle', walking = false, dates = 0, limes = 0 }: {
  look: PersonLook; action?: HeroAction; walking?: boolean; dates?: number; limes?: number;
}) {
  const b = BUILD[look.build];
  const rig = useRigRefs();
  const act: HeroAction = walking && (action === 'idle' || action === 'walk') ? 'walk' : action;
  const longRobe = look.garment.kind !== 'shirt-wizar';
  useHeroAnimation(rig, act, { armRest: 0.16, stride: look.build === 'elder' ? 0.26 : longRobe ? 0.34 : 0.4, hop: look.build === 'child' ? 0.12 : 0.07 });
  const goldMat = useMemo(() => new THREE.MeshStandardMaterial({ map: embroidery(), roughness: 0.4, metalness: 0.08, side: THREE.DoubleSide }), []);
  useEffect(() => () => goldMat.dispose(), [goldMat]);
  const skin = mat(look.skin, 0.55);
  const skinShade = mat(new THREE.Color(look.skin).multiplyScalar(0.9).getStyle(), 0.55);
  const g = look.garment;
  const robe = mat(g.color, 0.72);
  const over = look.over && look.over.kind !== 'none' ? look.over : null;
  const overMat = over ? mat(over.color, 0.6, 0, DS) : robe;
  const { bodyW: W, bodyH: H, bodyD: D } = b;
  const R = W / 2, zs = D / W;
  const torsoY = 0.06, shoulderY = H + 0.06, headY = H + 0.18, shoulderX = R + 0.06;
  const flare = g.kind === 'abaya' ? 0.24 : g.kind === 'dress' ? 0.2 : look.build === 'child' ? 0.16 : 0.12;
  const robeProf = robeProfile(R, H, flare);
  const robeGeo = latheGeometry(`robe:${look.build}:${flare}`, robeProf, { zScale: zs, folds: { count: 7, amp: 0.011, below: H * 0.55 } });
  // bisht: a larger open robe over the shoulders, with gold borders running up the front edges
  const bishtProf = robeProfile(R + 0.05, H + 0.02, flare + 0.06, 0.19).slice(1, -1);
  const BG = 0.36;
  const bishtGeo = over?.kind === 'bisht' ? latheGeometry(`bisht:${look.build}:${flare}`, bishtProf, { gap: BG, zScale: zs, folds: { count: 6, amp: 0.014, below: H * 0.6 } }) : null;
  const vestProf: [number, number][] = [[R * 1.03 + 0.035, H * 0.45], [R * 0.99 + 0.035, H * 0.66], [R * 1.01 + 0.035, H * 0.8], [R * 0.93 + 0.03, H * 0.93], [R * 0.7 + 0.025, H * 1.0], [0.18, H * 1.04]];
  const VG = 0.3;
  const vestGeo = over?.kind === 'vest' ? latheGeometry(`vest:${look.build}`, vestProf, { gap: VG, zScale: zs }) : null;
  const head = look.head;
  const fh = look.facialHair?.kind ?? 'none';
  const hairColor = look.facialHair?.color ?? '#231A16';
  const fhMat = mat(fh === 'white-beard' ? '#F5F3EF' : hairColor, 0.85);
  const browColor = look.brows?.color ?? C.brow;
  const shoeMat = mat(look.shoes === 'black' ? '#1F1C1E' : '#4A2E1E', 0.6);
  const sleeveOver = over?.kind === 'bisht';
  const shortSleeves = g.kind === 'shirt-wizar' && g.shortSleeves;
  const sleeveMat = sleeveOver ? overMat : robe;
  const TILT = -0.34; // ghutra / cap tilt: higher at the forehead, lower at the back
  const agal = cached('agal-v8', () => new THREE.TorusGeometry(0.36, 0.05, 10, 40));
  return <group>
    <mesh geometry={sphere(0.5, 20, 6)} scale={[W * 1.25, 0.02, D * 1.4]} position={[0, 0.005, 0]} material={mat('#000000', 1, 0, { transparent: true, opacity: 0.18, depthWrite: false })} />
    <group ref={rig.root} rotation={[b.posture, 0, 0]}>
      {/* legs and feet */}
      {([-1, 1] as const).map(s => <group key={s} ref={s < 0 ? rig.legL : rig.legR} position={[s * 0.115, 0.13, 0]}>
        <mesh geometry={tubeGeometry('leg', 0.068, 0.062, 0.14)} material={g.kind === 'shirt-wizar' ? skin : robe} position={[0, 0.06, 0]} />
        {look.shoes === 'sandals' ? <>
          <mesh geometry={footGeometry('foot-skin', 0.072, 0.05, 0.115)} material={skin} position={[0, -0.075, 0.035]} />
          <mesh geometry={footGeometry('sole', 0.085, 0.022, 0.13)} material={mat('#7A4A2C', 0.7)} position={[0, -0.11, 0.035]} />
          <mesh geometry={cached('strap', () => new THREE.TorusGeometry(0.07, 0.016, 6, 16, Math.PI))} material={mat('#7A4A2C', 0.7)} position={[0, -0.09, 0.06]} scale={[1, 0.8, 1]} />
        </> : <mesh geometry={footGeometry('shoe', 0.08, 0.06, 0.13)} material={shoeMat} position={[0, -0.085, 0.035]} castShadow />}
      </group>)}
      <group ref={rig.torso} position={[0, torsoY, 0]}>
        {/* garment */}
        {g.kind === 'shirt-wizar' ? <>
          <mesh geometry={latheGeometry(`wizar:${look.build}`, [[0.001, 0], [R * 1.08, 0], [R * 1.12, 0.022], [R * 1.07, 0.08], [R * 1.0, H * 0.55], [R * 0.97, H * 0.62], [0.001, H * 0.625]], { zScale: zs, folds: { count: 9, amp: 0.012, below: H * 0.56 } })} material={fabric('#FFFFFF', g.wizar, 2)} position={[0, 0.08, 0]} castShadow />
          <mesh geometry={cached(`waist:${look.build}`, () => new THREE.TorusGeometry(R * 0.99, 0.035, 8, 36))} material={fabric('#FFFFFF', g.wizar, 2)} position={[0, H * 0.6 + 0.08, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, zs, 1]} />
          <mesh geometry={latheGeometry(`shirt:${look.build}`, [[R * 1.0, H * 0.5], [R * 0.99, H * 0.68], [R * 1.01, H * 0.8], [R * 0.93, H * 0.93], [R * 0.7, H * 1.0], [0.19, H * 1.035], [0.15, H * 1.05], [0.001, H * 1.055]], { zScale: zs })} material={robe} position={[0, 0.08, 0]} castShadow />
        </> : <>
          <mesh geometry={robeGeo} material={robe} position={[0, 0.08, 0]} castShadow />
          {g.kind === 'thobe' ? <mesh geometry={rbox(0.03, H * 0.4, 0.01, 0.005)} material={mat('#DCDCD8', 0.7)} position={[0, H * 0.84 + 0.08, R * zs * 0.97 + 0.004]} /> : null}
          {g.kind === 'dress' ? <mesh geometry={latheGeometry(`dress-band:${look.build}`, [[R * (1 + flare) * 1.005 + 0.006, 0.05], [R * (1 + flare) * 0.975 + 0.006, 0.15]], { zScale: zs })} material={goldMat} position={[0, 0.08, 0]} /> : null}
        </>}
        <mesh geometry={cached('collar', () => new THREE.CylinderGeometry(0.13, 0.15, 0.06, 18))} material={robe} position={[0, H + 0.11, 0]} />
        {look.belt ? <mesh geometry={cached(`belt:${look.build}`, () => new THREE.TorusGeometry(R * 1.0, 0.03, 8, 36))} material={mat(look.belt, 0.65)} position={[0, H * 0.52 + 0.08, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, zs, 1]} /> : null}
        {/* bisht */}
        {bishtGeo ? <group ref={gr => { rig.cloth[0] = gr; }} position={[0, shoulderY + 0.06, 0]}>
          <group position={[0, 0.08 - (shoulderY + 0.06), 0]}>
            <mesh geometry={bishtGeo} material={overMat} castShadow />
            {([-1, 1] as const).map(s => <mesh key={s} geometry={edgeBand(`bisht:${look.build}:${flare}`, bishtProf, BG, 0.17, s, { zScale: zs })} material={goldMat} />)}
          </group>
        </group> : null}
        {/* vest */}
        {vestGeo && over?.kind === 'vest' ? <group position={[0, 0.08, 0]}>
          <mesh geometry={vestGeo} material={overMat} castShadow />
          {over.trim ? ([-1, 1] as const).map(s => <mesh key={s} geometry={edgeBand(`vest:${look.build}`, vestProf, VG, 0.07, s, { zScale: zs })} material={goldMat} />) : null}
          {over.pockets ? ([-1, 1] as const).map(s => <mesh key={`p${s}`} geometry={rbox(0.14, 0.11, 0.025, 0.02)} material={mat(new THREE.Color(over.color).multiplyScalar(0.85).getStyle(), 0.6)} position={[s * 0.2, H * 0.6, (R + 0.035) * zs * 0.93]} rotation={[0, s * 0.45, 0]} />) : null}
          {over.bow ? <group position={[0, H * 0.56, -(R + 0.04) * zs]}>
            {([-1, 1] as const).map(s => <mesh key={s} geometry={sphere(0.06, 12, 8)} material={overMat} position={[s * 0.07, 0, 0]} scale={[1.2, 0.75, 0.45]} rotation={[0, 0, s * 0.3]} />)}
            {([-1, 1] as const).map(s => <mesh key={`t${s}`} geometry={tubeGeometry('bow-tail', 0.02, 0.025, 0.16)} material={overMat} position={[s * 0.04, -0.02, 0]} rotation={[0, 0, s * 0.2]} />)}
          </group> : null}
        </group> : null}
        {/* accessories on the body */}
        {look.props?.includes('tape') ? ([-1, 1] as const).map(s => <mesh key={`tape${s}`} geometry={rbox(0.032, H * 0.6, 0.01, 0.005)} material={mat('#F5D232', 0.5)} position={[s * 0.13, shoulderY - H * 0.3 + 0.02, (R + 0.05) * zs]} rotation={[0.05, 0, s * -0.05]} />) : null}
        {look.props?.includes('spools') ? <group position={[0.2, shoulderY - H * 0.45, (R + 0.06) * zs]}>
          {[['#2F8F45', -0.03], ['#D23B33', 0.03]].map(([c, x]) => <mesh key={c as string} geometry={cached('spool', () => new THREE.CylinderGeometry(0.022, 0.022, 0.09, 10))} material={mat(c as string, 0.5)} position={[x as number, 0.06, 0]} />)}
        </group> : null}
        {look.props?.includes('pouch') ? <group position={[R - 0.06, H * 0.42 + 0.08, R * zs + 0.02]}>
          <mesh geometry={rbox(0.17, 0.15, 0.08, 0.035)} material={mat('#7A4A2A', 0.55)} />
          <mesh geometry={rbox(0.18, 0.065, 0.085, 0.03)} material={mat('#5E361C', 0.55)} position={[0, 0.055, 0.005]} />
        </group> : null}
        {look.props?.includes('sack') ? <mesh geometry={sphere(0.085, 14, 10)} material={mat('#D6B57A', 0.9)} position={[-R + 0.02, H * 0.38 + 0.08, R * zs - 0.02]} scale={[1, 1.15, 0.9]} /> : null}
        {look.props?.includes('shoulder-cloth') ? <mesh geometry={latheGeometry(`scloth:${look.build}`, [[R * 0.98 + 0.03, H * 0.62], [R * 0.95 + 0.03, H * 0.8], [R * 0.75 + 0.03, H * 1.0], [0.2, H * 1.05]], { gap: 0, zScale: zs })} material={cloth2('#FFFFFF', 'blue-stripes', 1)} position={[-0.02, 0.08, 0]} rotation={[0, 0, 0.35]} scale={[0.55, 1, 1.02]} /> : null}
        {/* arms */}
        {([-1, 1] as const).map(s => <group key={s} ref={s < 0 ? rig.armL : rig.armR} position={[s * shoulderX, shoulderY, 0]} scale={b.arm}>
          <mesh geometry={sphere(0.1, 16, 12)} material={sleeveMat} position={[0, -0.01, 0]} />
          <mesh geometry={tubeGeometry('upper', 0.095, 0.088, 0.27)} material={sleeveMat} position={[s * 0.015, 0.0, 0]} castShadow />
          <group ref={s < 0 ? rig.foreL : rig.foreR} position={[s * 0.02, -0.23, 0]}>
            <mesh geometry={tubeGeometry(shortSleeves ? 'fore-skin' : 'fore', shortSleeves ? 0.06 : 0.085, shortSleeves ? 0.055 : 0.1, 0.2)} material={shortSleeves ? skin : sleeveOver ? robe : robe} position={[0, 0.02, 0]} />
            {sleeveOver ? <mesh geometry={tubeGeometry('bisht-fore', 0.1, 0.112, 0.15)} material={overMat} position={[0, 0.03, 0]} /> : null}
            <group position={[0, -0.22, 0.01]}><Hand side={s} skin={skin} /></group>
            {s === 1 && look.props?.includes('cane') ? <group position={[0, -0.26, 0.06]}>
              <mesh geometry={cached('cane', () => new THREE.CylinderGeometry(0.022, 0.026, 0.9, 10))} material={mat('#6B3F22', 0.5)} position={[0, -0.42, 0]} />
              <mesh geometry={cached('cane-top', () => new THREE.TorusGeometry(0.05, 0.022, 8, 14, Math.PI))} material={mat('#6B3F22', 0.5)} position={[-0.05, 0.02, 0]} />
            </group> : null}
          </group>
        </group>)}
        {/* head */}
        <group ref={rig.head} position={[0, headY, 0]} scale={b.head}>
          <mesh geometry={headGeometry()} material={skin} castShadow />
          {head.kind === 'kufi' || head.kind === 'cap' ? <mesh geometry={domeGeometry('hair-back', HEAD.rx + 0.012, HEAD.ry + 0.02, HEAD.rz + 0.012, Math.PI * 0.62)} material={mat(head.kind === 'kufi' ? head.hair : '#2A1D16', 0.8)} position={[0, HEAD.cy + 0.01, 0]} rotation={[-0.75, 0, 0]} /> : null}
          {head.kind === 'kufi' || head.kind === 'cap' ? ([-1, 1] as const).map(s => <mesh key={`ear${s}`} geometry={sphere(0.06, 12, 8)} material={skin} position={[s * (HEAD.rx - 0.01), HEAD.cy - 0.02, 0]} scale={[0.45, 0.85, 0.6]} />) : null}
          {head.kind === 'girl-hair' ? <>
            <mesh geometry={domeGeometry('girl-hair', HEAD.rx + 0.02, HEAD.ry + 0.03, HEAD.rz + 0.02, Math.PI * 0.6)} material={mat('#17110E', 0.65)} position={[0, HEAD.cy + 0.01, 0]} rotation={[-0.55, 0, 0]} />
            <mesh geometry={drapeShell('girl-hair-long', HEAD.rx + 0.01, HEAD.rx + 0.05, 0.5, 1.15, 0.85)} material={mat('#17110E', 0.65, 0, DS)} position={[0, HEAD.cy + 0.06, -0.02]} />
            <mesh geometry={domeGeometry('girl-cap', 0.3, 0.12, 0.27)} material={fabric('#FFFFFF', 'red-plaid', 2)} position={[0, HEAD.cy + 0.27, -0.03]} rotation={[-0.25, 0, 0]} />
          </> : null}
          <group position={[0, 0.31, 0]}>
            {([-1, 1] as const).map((s, i) => <group key={s} position={onFace(s * 0.145, 0.04, -0.004)} rotation={[0, faceYaw(s * 0.145), 0]}>
              <Eye x={0} y={0} z={0} scale={1.2} eyeRef={gr => { rig.eyes[i] = gr; }} />
            </group>)}
            <group ref={rig.brows}>
              {([-1, 1] as const).map(s => <mesh key={s} geometry={look.brows?.thick ? sphere(0.06, 14, 8) : sphere(0.045, 12, 8)} material={mat(browColor, 0.7)}
                position={onFace(s * 0.145, look.brows?.thick ? 0.14 : 0.13, 0.002)} rotation={[0, faceYaw(s * 0.145), s * 0.12]} scale={look.brows?.thick ? [1.05, 0.38, 0.3] : [1, 0.26, 0.24]} />)}
            </group>
            {head.kind === 'scarf' && head.niqab ? null : <>
              <mesh geometry={sphere(0.046, 14, 10)} material={skinShade} position={onFace(0, -0.05, -0.012)} scale={look.build === 'child' ? [1, 0.85, 0.75] : [1.2, 1, 0.9]} />
              {look.cheeks ? ([-1, 1] as const).map(s => <mesh key={`ch${s}`} geometry={sphere(0.045, 12, 8)} material={mat('#F29A86', 0.6, 0, { transparent: true, opacity: 0.5, depthWrite: false })} position={onFace(s * 0.2, -0.06, -0.012)} rotation={[0, faceYaw(s * 0.2), 0]} scale={[1, 0.7, 0.3]} />) : null}
              {fh === 'beard' || fh === 'white-beard' ? <mesh geometry={cached(`beard-w:${fh}`, () => wrapToFace(beardGeometry(fh === 'white-beard').clone(), 0.36))} material={fhMat} position={[0, -0.02, faceZ(0, -0.14) - 0.035]} castShadow /> : null}
              {fh !== 'none' ? ([-1, 1] as const).map(s => <mesh key={`m${s}`} geometry={sphere(0.05, 12, 8)} material={fhMat} position={onFace(s * 0.055, -0.085, 0.004)} rotation={[0, faceYaw(s * 0.055), s * -0.28]} scale={[1.15, 0.42, 0.42]} />) : null}
              {fh === 'mustache-goatee' ? <mesh geometry={sphere(0.06, 12, 8)} material={fhMat} position={onFace(0, -0.22, -0.01)} scale={[0.95, 0.85, 0.55]} /> : null}
              <group ref={rig.mouth} position={onFace(0, -0.12, -0.004)} scale={look.build === 'child' ? 1.22 : 1.12}>
                <mesh geometry={MOUTH()} material={mat(C.mouth, 0.5)} />
                <mesh geometry={TONGUE()} material={mat(C.tongue, 0.5)} position={[0, -0.04, 0.02]} />
              </group>
              <group ref={rig.mouthO} position={onFace(0, -0.145, 0)} visible={false}>
                <mesh geometry={sphere(0.038, 14, 10)} scale={[0.85, 1.1, 0.3]} material={mat(C.mouth, 0.5)} />
              </group>
            </>}
          </group>
          {/* headwear */}
          {head.kind === 'kufi' ? <mesh geometry={domeGeometry('kufi', HEAD.rx + 0.02, 0.22, HEAD.rz + 0.02)} material={fabric('#FFFFFF', 'crochet', 3)} position={[0, HEAD.cy + 0.14, -0.01]} rotation={[-0.2, 0, 0]} castShadow /> : null}
          {head.kind === 'cap' ? <>
            <mesh geometry={domeGeometry('cap', HEAD.rx + 0.02, 0.24, HEAD.rz + 0.02)} material={mat(head.color, 0.8)} position={[0, HEAD.cy + 0.12, -0.01]} rotation={[-0.15, 0, 0]} castShadow />
            {head.brim ? <mesh geometry={cached('brim', () => new THREE.CylinderGeometry(0.2, 0.22, 0.025, 20, 1, false, -0.9, 1.8))} material={mat(head.brim, 0.8)} position={[0, HEAD.cy + 0.15, 0.24]} rotation={[0.12, 0, 0]} /> : null}
          </> : null}
          {head.kind === 'ghutra' || head.kind === 'wrap' || head.kind === 'scarf' ? (() => {
            const cl = head.kind === 'scarf' ? mat(head.color, 0.85, 0, DS) : cloth2(head.color, head.pattern, 3);
            const scarf = head.kind === 'scarf';
            return <>
              <group position={[0, HEAD.cy + 0.06, -0.01]} rotation={[scarf ? -0.2 : TILT, 0, 0]}>
                <mesh geometry={domeGeometry(scarf ? 'scarf-cap' : 'ghutra-cap', HEAD.rx + 0.045, scarf ? 0.34 : 0.36, HEAD.rz + 0.05, Math.PI * 0.56)} material={cl} castShadow />
              </group>
              {head.kind !== 'wrap' ? <group ref={gr => { rig.cloth[1] = gr; }} position={[0, HEAD.cy + 0.16, -0.015]}>
                <mesh geometry={drapeShell(scarf ? 'scarf' : 'ghutra', HEAD.rx + 0.05, HEAD.rx + (scarf ? 0.18 : 0.12), scarf ? 0.66 : 0.62, scarf ? 0.62 : 0.78, 0.88)} material={cl} castShadow />
                {!scarf ? <mesh geometry={vDrape(0.84, 0.95)} material={cl} position={[0, -0.12, -0.36]} rotation={[0.12, 0, 0]} castShadow /> : null}
              </group> : <>
                <mesh geometry={cached('wrap-roll-v8', () => new THREE.TorusGeometry(0.39, 0.065, 10, 36))} material={cl} position={[0, HEAD.cy + 0.18, -0.01]} rotation={[Math.PI / 2 + TILT * 0.6, 0, 0.08]} scale={[1.04, 0.92, 1]} castShadow />
                <mesh geometry={tubeGeometry('wrap-tail', 0.06, 0.05, 0.32)} material={cl} position={[0.22, HEAD.cy + 0.1, -0.28]} rotation={[0.4, 0, 0.35]} />
              </>}
              {scarf ? <mesh geometry={cached('scarf-neck', () => new THREE.CylinderGeometry(0.3, 0.42, 0.26, 28, 1, true))} material={cl} position={[0, -0.02, -0.01]} scale={[1, 1, 0.88]} /> : null}
              {scarf && head.niqab ? <mesh geometry={cached('niqab', () => new THREE.SphereGeometry(1, 28, 12, Math.PI * 1.5 - 1.25, 2.5, Math.PI * 0.53, Math.PI * 0.33))} material={cl} position={[0, HEAD.cy, 0]} scale={[HEAD.rx + 0.025, HEAD.ry + 0.03, HEAD.rz + 0.03]} /> : null}
              {head.kind === 'ghutra' && head.agal ? <group position={[0, HEAD.cy + 0.06, -0.01]} rotation={[TILT, 0, 0]}>
                {[0.255, 0.33].map(y => <mesh key={y} geometry={agal} material={mat(C.agal, 0.45)} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.0, 0.86, 1]} castShadow />)}
              </group> : null}
            </>;
          })() : null}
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
export type CastKey = 'grandfather' | 'craftsman' | 'merchant' | 'farmer' | 'worker' | 'elder' | 'nokhatha' | 'host' | 'friend' | 'girl' | 'mother';
export const CAST: Record<CastKey, PersonLook> = {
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
  // In-game roles without reference sheets: existing identities, on the master design system.
  elder: {
    name: 'المرشد', build: 'elder', skin: '#EDB48A', brows: { color: '#A9A59D', thick: true }, facialHair: { kind: 'beard', color: '#B9B6B0' },
    head: { kind: 'ghutra', color: '#FBFBF9', agal: true }, garment: { kind: 'thobe', color: '#F7F7F4' },
    over: { kind: 'bisht', color: '#2F5D9E' }, shoes: 'brown',
  },
  nokhatha: {
    name: 'النوخذة', build: 'adult', skin: '#D4946A', brows: { color: '#231A16', thick: true }, facialHair: { kind: 'beard', color: '#1E1712' },
    head: { kind: 'kufi', hair: '#1E1712' },
    garment: { kind: 'shirt-wizar', color: '#F7F7F4', wizar: 'blue-plaid', shortSleeves: true }, shoes: 'sandals', props: ['shoulder-cloth'],
  },
  host: {
    name: 'المضيف', build: 'stout', skin: '#E9A774', brows: { color: '#231A16', thick: true }, facialHair: { kind: 'mustache-goatee', color: '#1E1712' },
    head: { kind: 'ghutra', color: '#FBFBF9', agal: true }, garment: { kind: 'thobe', color: '#F7F7F4' },
    over: { kind: 'vest', color: '#7A5233', trim: true }, shoes: 'brown',
  },
  friend: {
    name: 'الصديق', build: 'child', skin: '#E9A774', brows: { color: '#3A2618' }, cheeks: true,
    head: { kind: 'cap', color: '#9A6A3C', brim: '#7E5430' }, garment: { kind: 'thobe', color: '#F8F6F0' },
    over: { kind: 'vest', color: '#2E8B3E', trim: false }, shoes: 'sandals',
  },
  girl: {
    name: 'البنت', build: 'child', skin: '#F2B48A', brows: { color: '#2A1D16' }, cheeks: true,
    head: { kind: 'girl-hair' }, garment: { kind: 'dress', color: '#C9302A' }, shoes: 'black',
  },
  mother: {
    name: 'الأم', build: 'adult', skin: '#EDB48A', brows: { color: '#2A1D16' },
    head: { kind: 'scarf', color: '#141313', niqab: true }, garment: { kind: 'abaya', color: '#161515' }, shoes: 'black',
  },
};

/** Saud (player) on the design system. */
export function SaudHero3D({ costume = MAIN_MENU_COSTUME, action = 'idle', walking = false, dates = 0, limes = 0 }: {
  costume?: PlayerCostumeKey; action?: HeroAction | 'idle'; walking?: boolean; dates?: number; limes?: number;
}) {
  const look = useMemo(() => saudLook(costume), [costume]);
  return <HajarPerson look={look} action={action} walking={walking} dates={dates} limes={limes} />;
}
