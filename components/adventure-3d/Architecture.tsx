import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';

export type V3 = [number, number, number];
type Part = { g: THREE.BufferGeometry; m: THREE.Matrix4; c: THREE.Color };

const tmpE = new THREE.Euler();
const tmpQ = new THREE.Quaternion();

/**
 * Geometry kit: collects many primitives (each with its own transform + colour) and
 * merges them into ONE vertex-coloured BufferGeometry -> one draw call per material.
 */
export class Kit {
  parts: Part[] = [];
  private frame = new THREE.Matrix4();

  /** Run fn with every add() expressed relative to origin + yaw. */
  at(origin: V3, rotY: number, fn: () => void) {
    const prev = this.frame;
    this.frame = prev.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(...origin), tmpQ.setFromEuler(tmpE.set(0, rotY, 0)), new THREE.Vector3(1, 1, 1)));
    fn();
    this.frame = prev;
  }
  add(g: THREE.BufferGeometry, color: string, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: number | V3 = 1) {
    const sc = typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(s[0], s[1], s[2]);
    const local = new THREE.Matrix4().compose(new THREE.Vector3(p[0], p[1], p[2]), tmpQ.setFromEuler(tmpE.set(r[0], r[1], r[2])), sc);
    this.parts.push({ g, m: this.frame.clone().multiply(local), c: new THREE.Color(color) });
    return this;
  }
  box(w: number, h: number, d: number, color: string, p: V3, r: V3 = [0, 0, 0]) {
    return this.add(new THREE.BoxGeometry(w, h, d), color, p, r);
  }
  cyl(rt: number, rb: number, h: number, color: string, p: V3, r: V3 = [0, 0, 0], seg = 12, open = false) {
    return this.add(new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), color, p, r);
  }
  sphere(rad: number, color: string, p: V3, s: number | V3 = 1, seg = 10) {
    return this.add(new THREE.SphereGeometry(rad, seg, Math.max(4, Math.round(seg * 0.7))), color, p, [0, 0, 0], s);
  }
  /** Horizontal cylinder from a to b (pipes, rafters, rollers). */
  beam(a: V3, b: V3, radius: number, color: string, seg = 8) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), len = va.distanceTo(vb);
    const g = new THREE.CylinderGeometry(radius, radius, len, seg);
    const dir = vb.clone().sub(va).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const mid = va.add(vb).multiplyScalar(0.5);
    const local = new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1));
    this.parts.push({ g, m: this.frame.clone().multiply(local), c: new THREE.Color(color) });
    return this;
  }
  build(): THREE.BufferGeometry {
    const prepared = this.parts.map(({ g, m, c }) => {
      const n = g.index ? g.toNonIndexed() : g.clone();
      n.applyMatrix4(m);
      if (!n.getAttribute('normal')) n.computeVertexNormals();
      return { n, c, src: g };
    });
    let total = 0;
    prepared.forEach(p => { total += p.n.getAttribute('position').count; });
    const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), col = new Float32Array(total * 3);
    let o = 0;
    for (const { n, c } of prepared) {
      const pa = n.getAttribute('position'), na = n.getAttribute('normal'), ca = n.getAttribute('color');
      for (let i = 0; i < pa.count; i++, o++) {
        pos[o * 3] = pa.getX(i); pos[o * 3 + 1] = pa.getY(i); pos[o * 3 + 2] = pa.getZ(i);
        nor[o * 3] = na.getX(i); nor[o * 3 + 1] = na.getY(i); nor[o * 3 + 2] = na.getZ(i);
        col[o * 3] = (ca ? ca.getX(i) : 1) * c.r; col[o * 3 + 1] = (ca ? ca.getY(i) : 1) * c.g; col[o * 3 + 2] = (ca ? ca.getZ(i) : 1) * c.b;
      }
    }
    prepared.forEach(p => { p.n.dispose(); p.src.dispose(); });
    this.parts = [];
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out.computeBoundingSphere();
    return out;
  }
}

export function useMerged(build: (k: Kit) => void, deps: React.DependencyList): THREE.BufferGeometry {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const geo = useMemo(() => { const k = new Kit(); build(k); return k.build(); }, deps);
  useEffect(() => () => geo.dispose(), [geo]);
  return geo;
}

export function Merged({ geometry, roughness = 0.9, metalness = 0, glow = false, opacity, side, flat = false }: {
  geometry: THREE.BufferGeometry; roughness?: number; metalness?: number; glow?: boolean; opacity?: number; side?: THREE.Side; flat?: boolean;
}) {
  return <mesh geometry={geometry} castShadow={!glow} receiveShadow={!glow}>
    {glow
      ? <meshBasicMaterial vertexColors toneMapped={false} transparent={opacity !== undefined} opacity={opacity ?? 1} depthWrite={opacity === undefined} side={side ?? THREE.FrontSide} />
      : <meshStandardMaterial vertexColors roughness={roughness} metalness={metalness} side={side ?? THREE.FrontSide} flatShading={flat} />}
  </mesh>;
}

export interface Opening { x: number; w: number; h: number }

/** Wall in XY plane (bottom at y=0, centred on x, extruded through z) with arched openings cut from the floor up. */
export function archWallGeometry(width: number, height: number, depth: number, openings: Opening[], pointed = false) {
  const s = new THREE.Shape(), L = -width / 2;
  s.moveTo(L, 0);
  [...openings].sort((a, b) => a.x - b.x).forEach(o => {
    const a = o.x - o.w / 2, b = o.x + o.w / 2, r = o.w / 2;
    const spring = Math.min(o.h - r * (pointed ? 1.3 : 1), height - r * 1.35);
    s.lineTo(a, 0); s.lineTo(a, spring);
    if (pointed) { s.quadraticCurveTo(a, spring + r * 1.05, o.x, spring + r * 1.3); s.quadraticCurveTo(b, spring + r * 1.05, b, spring); }
    else s.absarc(o.x, spring, r, Math.PI, 0, true);
    s.lineTo(b, 0);
  });
  s.lineTo(width / 2, 0); s.lineTo(width / 2, height); s.lineTo(L, height); s.lineTo(L, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 10 });
  g.translate(0, 0, -depth / 2);
  return g;
}

/** Flat arch outline (frame / plaque) extruded. */
export function archPanelGeometry(w: number, h: number, depth: number, pointed = false) {
  const s = new THREE.Shape(), r = w / 2, spring = h - r * (pointed ? 1.3 : 1);
  s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, spring);
  if (pointed) { s.quadraticCurveTo(r, spring + r * 1.05, 0, spring + r * 1.3); s.quadraticCurveTo(-r, spring + r * 1.05, -r, spring); }
  else s.absarc(0, spring, r, 0, Math.PI, false);
  s.lineTo(-r, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 10 });
  g.translate(0, 0, -depth / 2);
  return g;
}

export function latheGeometry(points: [number, number][], seg = 20) {
  return new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), seg);
}

function hash(a: number, b: number) {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** Wind-eroded Qarah sandstone pillar: lathe profile + deterministic noise + strata vertex colours. */
export function rockGeometry(seed: number, h: number, r: number, cap = r * 1.2, finish: 'current' | 'proposed' = 'current') {
  if (finish === 'proposed') return strataRockGeometry(seed, h, r, cap);
  const pts: [number, number][] = [
    [r * 1.3, 0], [r * 1.2, h * 0.08], [r * 1.0, h * 0.2], [r * 0.78, h * 0.38], [r * 0.66, h * 0.55],
    [r * 0.72, h * 0.66], [cap * 0.95, h * 0.78], [cap, h * 0.88], [cap * 0.8, h * 0.96], [cap * 0.35, h], [0.01, h],
  ];
  const g = latheGeometry(pts, 14);
  const p = g.getAttribute('position');
  const colors = new Float32Array(p.count * 3);
  const honey = new THREE.Color('#D3A562'), cream = new THREE.Color('#E8CC98'), ochre = new THREE.Color('#B07A44'), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const ang = Math.atan2(z, x);
    const band = Math.sin(y * 5.5 + seed) > 0.55 ? -0.06 : 0;
    const n = Math.sin(ang * 3 + seed) * 0.13 + Math.sin(ang * 7 + y * 1.3 + seed * 2) * 0.06 + Math.sin(y * 2.3 + seed * 1.7) * 0.08 + band;
    const k = 1 + n + (hash(Math.round(y * 10), Math.round(ang * 4)) - 0.5) * 0.05;
    p.setXYZ(i, x * k, y, z * k * 0.92);
    const t = (Math.sin(y * 3.1 + seed) + 1) / 2;
    c.copy(honey).lerp(t > 0.7 ? cream : ochre, Math.abs(t - 0.5) * 0.9);
    if (band) c.multiplyScalar(0.9);
    if (y < 0.4) c.lerp(new THREE.Color('#C49762'), 0.5);
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}


/**
 * Al-Qarah as in the reference footage: broad, low sandstone masses built of horizontal strata —
 * each layer a rounded ledge with a dark groove beneath it, cliff faces cut by vertical gullies,
 * a flat weathered top, and dusty beige-to-tan banded colour.
 */
function strataRockGeometry(seed: number, h0: number, r0: number, cap: number) {
  const h = h0 * 0.62, r = r0 * 1.75;
  const radial = 40, rings = Math.max(24, Math.round(h * 9));
  const g = new THREE.CylinderGeometry(1, 1, h, radial, rings, false);
  g.translate(0, h / 2, 0);
  const p = g.getAttribute('position');
  const colors = new Float32Array(p.count * 3);
  const layers = 4 + Math.floor(hash(seed, 7) * 3);
  const phase = hash(seed, 4) * Math.PI * 2;
  const topR = Math.min(cap * 1.25, r * 0.98);
  const tones = [new THREE.Color('#D9BE98'), new THREE.Color('#C9A47C'), new THREE.Color('#BE9670'), new THREE.Color('#D2B38C')];
  const groove = new THREE.Color('#8A6A4E'), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), rr = Math.hypot(x, z);
    const t = Math.max(0, Math.min(1, y / h)), ang = Math.atan2(z, x);
    const lt = t * layers, li = Math.min(layers - 1, Math.floor(lt)), lf = lt - li;
    // each stratum: a rounded ledge (half-sine) with a pinched groove at its base
    // near-vertical cliff face with a thin overhanging lip at the top of each layer
    const sm = (a: number, b: number, v: number) => { const q = Math.max(0, Math.min(1, (v - a) / (b - a))); return q * q * (3 - 2 * q); };
    const ledge = sm(0.72, 0.93, lf) * (1 - sm(0.95, 1, lf));
    const pinch = lf < 0.1 ? (0.1 - lf) / 0.1 : 0;
    const shrink = 1 - li * 0.055 * (0.8 + hash(seed, li) * 0.5); // upper layers step back
    const gully = 0.1 * Math.max(0, Math.sin(ang * 6 + seed)) ** 6 + 0.05 * Math.max(0, Math.sin(ang * 13 - seed * 2)) ** 8;
    const plan = 1 + 0.2 * Math.sin(ang * 2 + phase) + 0.12 * Math.sin(ang * 3 - seed) + 0.05 * Math.sin(ang * 5 + seed * 2) + 0.025 * Math.sin(ang * 9 + li);
    let radius = r * plan * shrink * (0.93 + 0.06 * ledge - 0.05 * pinch) * (1 - gully);
    let yy = y;
    if (t > 0.94) { // flat, slightly rounded table top
      const k = (t - 0.94) / 0.06;
      radius = Math.min(radius, topR * plan) * Math.sqrt(Math.max(0, 1 - k * k * 0.85));
      yy = h * (0.94 + 0.06 * Math.sqrt(k));
    }
    if (t < 0.05) radius *= 0.94 + t * 1.2; // slight undercut at the sand line
    const nx = rr < 1e-5 ? 0 : x / rr, nz = rr < 1e-5 ? 0 : z / rr;
    p.setXYZ(i, nx * radius, yy, nz * radius * 0.9);
    c.copy(tones[(li + seed) % tones.length]);
    c.lerp(groove, Math.min(0.55, pinch * 0.6 + gully * 3));
    if (t > 0.94) c.lerp(tones[0], 0.5);
    c.multiplyScalar(0.95 + hash(Math.round(ang * 24), Math.round(t * 40) + seed) * 0.08);
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

/**
 * Al-Qarah sandstone formation modelled on the reference photos: smooth, bulbous wind-eroded
 * lobes stacked on an undercut base, vertical fluting, rounded crown, warm ochre-to-cream colour
 * with darker crevices. Smooth-shaded, one geometry per rock (merged by the caller).
 */
export function proposedRockGeometry(seed: number, h: number, r: number, cap: number) {
  const radial = 26, rings = Math.max(14, Math.round(h * 4));
  const g = new THREE.CylinderGeometry(1, 1, h, radial, rings, false);
  g.translate(0, h / 2, 0);
  const p = g.getAttribute('position');
  const colors = new Float32Array(p.count * 3);
  const lobes = 2 + Math.floor(hash(seed, 3) * 2.5);
  const phase = hash(seed, 4) * Math.PI * 2;
  const lean = (hash(seed, 2) - 0.5) * 0.3;
  const crownR = Math.min(cap, r * 1.05);
  const deep = new THREE.Color('#A86E3E'), mid = new THREE.Color('#D2A066'), pale = new THREE.Color('#EBCB98');
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), rr = Math.hypot(x, z);
    const t = Math.max(0, Math.min(1, y / h)), ang = Math.atan2(z, x);
    // stacked bulges, slightly undercut base, rounded crown
    let prof = 1 + 0.17 * Math.sin(t * Math.PI * lobes + phase) + 0.06 * Math.sin(t * Math.PI * lobes * 2.3 + seed);
    if (t < 0.1) prof *= 0.86 + t * 1.4;
    const crown = t > 0.82 ? Math.sqrt(Math.max(0, 1 - ((t - 0.82) / 0.18) ** 2)) : 1;
    const flute = 0.075 * Math.sin(ang * 5 + seed + t * 1.5) + 0.04 * Math.sin(ang * 11 + t * 7 + seed * 2);
    // lumpy, wind-scooped masses: bulges that vary around the rock as well as up it
    const lump = 0.13 * Math.sin(ang * 3 + t * 6.5 + seed) * Math.sin(t * 9 + ang * 2 - seed)
      + 0.08 * Math.sin(ang * 4 - t * 11 + seed * 1.3);
    const asym = 0.16 * Math.sin(ang * 2 + seed) + 0.07 * Math.sin(ang * 3 - seed) + lump;
    const radius = (t > 0.82 ? crownR : r) * prof * (1 + flute + asym) * crown;
    const nx = rr < 1e-5 ? 0 : x / rr, nz = rr < 1e-5 ? 0 : z / rr;
    p.setXYZ(i, nx * radius + lean * y, Math.min(y, h), nz * radius * 0.92);
    // colour: crevices (low flute) darker, lobe tops paler, base warmer
    const cav = (flute + lump * 0.6 + 0.2) / 0.4;
    // undersides of each bulge sit in shadow, like the overhanging lobes in the cave photos
    const slope = Math.cos(t * Math.PI * lobes + phase) * lobes;
    const under = slope < 0 ? Math.min(0.3, -slope * 0.05) : 0;
    const lobeTop = 0.5 + 0.5 * Math.sin(t * Math.PI * lobes + phase + 0.6);
    c.copy(mid).lerp(pale, Math.max(0, Math.min(1, lobeTop * 0.55 + cav * 0.35)));
    c.lerp(deep, Math.max(0, 0.42 - cav * 0.5) + under + (t < 0.12 ? 0.18 : 0));
    const streak = Math.sin(ang * 17 + seed * 3) > 0.86 ? 0.9 : 1;
    c.multiplyScalar(streak * (0.96 + hash(Math.round(ang * 20), Math.round(t * 30) + seed) * 0.07));
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

/** Palace window: plaster arch reveal, timber double shutters, radial fanlight. Faces +z, sill at y=0. */
export function addPalaceWindow(k: Kit, w = 0.9, h = 1.6) {
  k.add(archPanelGeometry(w + 0.22, h + 0.18, 0.06), '#FBF5EA', [0, -0.09, 0.02]);
  k.add(archPanelGeometry(w, h, 0.06), '#4A3426', [0, 0, 0.05]);
  const sh = h - w / 2;
  [-1, 1].forEach(side => {
    k.box(w / 2 - 0.03, sh - 0.04, 0.05, '#7A4A28', [side * w / 4, sh / 2, 0.09]);
    [0.25, 0.6].forEach(f => k.box(w / 2 - 0.14, sh * 0.26, 0.02, '#643A1F', [side * w / 4, sh * f, 0.12]));
  });
  k.add(new THREE.CircleGeometry(w / 2 - 0.03, 12, 0, Math.PI), '#BFD8D2', [0, sh, 0.08]);
  for (let i = 1; i < 6; i++) k.box(0.025, w / 2 - 0.05, 0.02, '#6E4426', [Math.cos(i * Math.PI / 6) * w / 4.2, sh + Math.sin(i * Math.PI / 6) * w / 4.2, 0.1], [0, 0, i * Math.PI / 6 - Math.PI / 2]);
  k.box(w + 0.1, 0.07, 0.16, '#E7DCC8', [0, -0.03, 0.08]);
}

/** Timber jareed ceiling: logs along x across span (local), mat plane facing DOWN (invisible from above). */
export function addTimberCeiling(k: Kit, x0: number, x1: number, z0: number, z1: number, y: number, spacing = 0.42) {
  for (let z = Math.min(z0, z1) + spacing / 2; z < Math.max(z0, z1); z += spacing) {
    k.beam([x0, y, z], [x1, y, z], 0.085, (Math.round(z * 10) % 3 === 0) ? '#8E5228' : '#A8642F', 6);
  }
  const plane = new THREE.PlaneGeometry(Math.abs(x1 - x0), Math.abs(z1 - z0));
  plane.rotateX(Math.PI / 2);
  k.add(plane, '#C98B4C', [(x0 + x1) / 2, y + 0.09, (z0 + z1) / 2]);
}

/** Lattice gypsum vent (cross pattern from Ibrahim palace upper wall). Faces +z. */
export function addLattice(k: Kit, color = '#6C5A48') {
  [[0, 0], [-0.12, 0], [0.12, 0], [0, 0.12], [0, -0.12]].forEach(([x, y]) => k.box(0.08, 0.08, 0.04, color, [x, y, 0.01]));
}

export interface WeatherOptions {
  /** 0..1 pull of each vertex colour toward a restrained warm-earth grade. */
  grade?: number;
  /** Tint used by grade (luminance is preserved). */
  tint?: string;
  /** Amplitude of low-frequency mottling (plaster patching, sun bleaching). */
  mottle?: number;
  /** Darkening of the lowest ~0.6 units (dust / splash line). */
  grime?: number;
  /** Darkening above this height (lamp soot under covered roofs). */
  sootFrom?: number;
  soot?: number;
}

/**
 * Opt-in procedural surface pass: returns a NEW geometry sharing nothing with the input, with
 * vertex colours graded, mottled and grimed by world position. No extra vertices or textures.
 */
export function weatherGeometry(src: THREE.BufferGeometry, o: WeatherOptions) {
  const g = src.clone();
  const p = g.getAttribute('position'), col = g.getAttribute('color');
  if (!col) return g;
  const tint = new THREE.Color(o.tint ?? '#D9BF96'), c = new THREE.Color(), t = new THREE.Color();
  const grade = o.grade ?? 0, mottle = o.mottle ?? 0, grime = o.grime ?? 0, soot = o.soot ?? 0, sootFrom = o.sootFrom ?? 99;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    c.setRGB(col.getX(i), col.getY(i), col.getZ(i));
    if (grade) {
      const lum = c.r * 0.3 + c.g * 0.59 + c.b * 0.11, tl = tint.r * 0.3 + tint.g * 0.59 + tint.b * 0.11;
      t.copy(tint).multiplyScalar(lum / Math.max(0.01, tl));
      c.lerp(t, grade);
    }
    let k = 1;
    if (mottle) k += (Math.sin(x * 1.3 + z * 0.7) * 0.5 + Math.sin(y * 2.1 + x * 0.4 - z * 1.7) * 0.3 + (hash(Math.round(x * 3 + z * 5), Math.round(y * 4)) - 0.5) * 0.6) * mottle;
    if (grime && y < 0.6) k -= grime * (1 - Math.max(0, y) / 0.6);
    if (soot && y > sootFrom) k -= soot * Math.min(1, (y - sootFrom) / 1.2);
    c.multiplyScalar(k);
    col.setXYZ(i, Math.min(1, c.r), Math.min(1, c.g), Math.min(1, c.b));
  }
  col.needsUpdate = true;
  return g;
}

/** Memoised weathered copy (or the original when opts is null). */
export function useWeathered(geo: THREE.BufferGeometry, o: WeatherOptions | null) {
  const out = useMemo(() => (o ? weatherGeometry(geo, o) : geo), [geo, o]);
  useEffect(() => () => { if (out !== geo) out.dispose(); }, [out, geo]);
  return out;
}
