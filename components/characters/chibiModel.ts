import * as THREE from 'three';

/**
 * HAJAR character models, built in plain three.js so the same code runs in the game
 * (through <primitive>) and in the offline preview tool.
 *
 * Style: smooth stylised low-poly. Big round heads, glossy dot eyes, rosy cheeks and short
 * robed bodies, following the approved character sheet. Units are metres; an adult is ~1.7 tall.
 */

export type Action = 'idle' | 'harvest' | 'talk' | 'craft' | 'wave';
export type NakhoolPose = 'idle' | 'point' | 'celebrate' | 'discover' | 'wave';
export type NpcKind = 'grandfather' | 'elder' | 'nokhatha' | 'farmer' | 'friend' | 'girl' | 'mother' | 'host' | 'craftsman';

/** Structurally matches PlayerCostumeConfig so this file needs no app imports. */
export interface CostumeSpec {
  fabricColor: string;
  headwear: 'light-drape' | 'farmer-shemagh' | 'ghutra' | 'kufi' | 'crochet-cap';
  headwearColor: string;
  footwear?: 'traditional-sandals' | 'closed-work';
  agal: boolean;
  bisht: boolean;
  beltColor?: string;
  vestColor?: string;
  apronColor?: string;
  lowerWrap?: 'izar';
  waistWrap?: 'red-checkered' | 'blue-checkered';
  shoulderCloth?: 'blue-striped';
  shortSleeves?: boolean;
}

export interface ChibiModel {
  group: THREE.Group;
  update(time: number, walking: boolean, action: string): void;
  dispose(): void;
}

const SKIN = '#EDB98E';
const SKIN_LIGHT = '#F6CBA6';
const GOLD = '#D9A93F';
const GOLD_DEEP = '#A9781F';
const INK = '#1B1512';
const LEATHER = '#6A4426';
const TAU = Math.PI * 2;

type V3 = [number, number, number];
const HEAD_Y = 1.375;
const HEAD_SCALE = 0.84;
/** Superellipsoid exponent for heads: 2 is a ball, higher is a softer-cornered block (the key-art look). */
const BLOCK = 4.2;
/** The torso is modelled at chunky proportions, then stretched to the sheet's taller, slimmer build. */
const BODY: V3 = [0.93, 1.075, 0.93];
const HEAD: [number, number, number] = [0.365, 0.335, 0.345];
const SHOULDER_Y = 0.9;

/* ---------------- textures ---------------- */

type Pattern = 'zari' | 'gingham-blue' | 'gingham-red' | 'gingham-brown' | 'shemagh' | 'crochet' | 'stripes-blue' | 'nakhool-body' | 'girl-dress' | 'girl-cap';

function patternTexture(kind: Pattern, repeat: [number, number]) {
  const size = 64, data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let c: number[] = [0, 0, 0];
    if (kind === 'zari') {
      // woven gold bisht band: dark edges, a chain of diamonds, and a black-and-silver motif every few rows
      const u = x / size, cy = y % 16 - 8, cx = (u - 0.5) * 22;
      c = u < 0.1 || u > 0.9 ? [150, 104, 26] : Math.abs(cx) + Math.abs(cy) < 6 ? (Math.abs(cx) + Math.abs(cy) < 2.4 ? [244, 214, 120] : [196, 140, 40]) : [232, 180, 62];
      if (Math.floor(y / 16) % 4 === 2 && Math.abs(cx) < 5 && Math.abs(cy) < 5) c = (Math.abs(cx) < 2 && Math.abs(cy) < 2) ? [226, 226, 226] : [28, 24, 22];
    } else if (kind === 'gingham-blue' || kind === 'gingham-red' || kind === 'gingham-brown') {
      const a = Math.floor(x / 8) % 2 === 0, b = Math.floor(y / 8) % 2 === 0;
      const deep = kind === 'gingham-blue' ? [38, 84, 168] : kind === 'gingham-red' ? [176, 40, 40] : [112, 78, 44];
      const mid = kind === 'gingham-blue' ? [128, 160, 214] : kind === 'gingham-red' ? [214, 128, 120] : [178, 148, 108];
      c = a && b ? deep : a || b ? mid : kind === 'gingham-brown' ? [236, 224, 200] : [246, 246, 242];
    } else if (kind === 'shemagh') {
      const a = Math.floor(x / 8) % 2 === 0, b = Math.floor(y / 8) % 2 === 0;
      c = a && b ? [196, 42, 42] : a !== b ? [226, 150, 146] : [250, 246, 238];
    } else if (kind === 'crochet') {
      // openwork cap: staggered rows of bold dots
      const row = Math.floor(y / 16), ox = (x + (row % 2) * 8) % 16 - 8, oy = y % 16 - 8;
      c = ox * ox + oy * oy < 17 ? [30, 27, 25] : [250, 249, 244];
    } else if (kind === 'stripes-blue') {
      c = Math.floor(x / 8) % 2 === 0 ? [32, 78, 160] : [246, 246, 242];
    } else if (kind === 'nakhool-body') {
      c = y % 16 < 5 ? [240, 190, 60] : [158, 98, 46];
    } else if (kind === 'girl-dress') {
      const cx = x % 16, cy = y % 16;
      const cross = (Math.abs(cx - cy) < 1.6 || Math.abs(cx + cy - 15) < 1.6) && cx > 3 && cx < 12 && cy > 3 && cy < 12;
      c = cross ? [244, 200, 66] : [208, 44, 36];
    } else {
      const dot = (x % 16 - 8) ** 2 + (y % 16 - 8) ** 2 < 12;
      c = dot ? [246, 204, 72] : [198, 36, 34];
    }
    const i = (y * size + x) * 4;
    data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255;
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.repeat.set(repeat[0], repeat[1]);
  t.needsUpdate = true;
  return t;
}

/* ---------------- builder kit ---------------- */

interface MatOptions {
  rough?: number; metal?: number; map?: THREE.Texture; double?: boolean; flat?: boolean;
  vertexColors?: boolean; opacity?: number; basic?: boolean;
  /** Self-lit fraction so pale cloth and leaves stay clean in shade. */
  glow?: number;
}

class Kit {
  private geos: THREE.BufferGeometry[] = [];
  private mats = new Map<string, THREE.Material>();
  private texs: THREE.Texture[] = [];

  tex(kind: Pattern, repeat: [number, number]) {
    const t = patternTexture(kind, repeat);
    this.texs.push(t);
    return t;
  }

  mat(color: string, o: MatOptions = {}) {
    const key = [color, o.rough, o.metal, o.map?.uuid, o.double, o.flat, o.vertexColors, o.opacity, o.basic, o.glow].join('|');
    let m = this.mats.get(key);
    if (!m) {
      if (o.basic) m = new THREE.MeshBasicMaterial({ color, toneMapped: false });
      else m = new THREE.MeshStandardMaterial({
        color: o.map ? '#FFFFFF' : color, map: o.map ?? null, roughness: o.rough ?? 0.78, metalness: o.metal ?? 0,
        side: o.double ? THREE.DoubleSide : THREE.FrontSide, flatShading: !!o.flat, vertexColors: !!o.vertexColors,
        transparent: o.opacity !== undefined, opacity: o.opacity ?? 1, depthWrite: o.opacity === undefined,
        emissive: o.glow ? color : '#000000', emissiveIntensity: o.glow ?? 0,
      });
      this.mats.set(key, m);
    }
    return m;
  }

  geo<T extends THREE.BufferGeometry>(g: T) { this.geos.push(g); return g; }

  add(parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, p?: V3, r?: V3, s?: V3 | number) {
    const m = new THREE.Mesh(this.geo(geo), mat);
    if (p) m.position.set(p[0], p[1], p[2]);
    if (r) m.rotation.set(r[0], r[1], r[2]);
    if (typeof s === 'number') m.scale.setScalar(s); else if (s) m.scale.set(s[0], s[1], s[2]);
    m.castShadow = !(mat as THREE.Material).transparent;
    parent.add(m);
    return m;
  }

  group(parent: THREE.Object3D, p?: V3, r?: V3, s?: V3 | number) {
    const g = new THREE.Group();
    if (p) g.position.set(p[0], p[1], p[2]);
    if (r) g.rotation.set(r[0], r[1], r[2]);
    if (typeof s === 'number') g.scale.setScalar(s); else if (s) g.scale.set(s[0], s[1], s[2]);
    parent.add(g);
    return g;
  }

  dispose() {
    this.geos.forEach(g => g.dispose());
    this.mats.forEach(m => m.dispose());
    this.texs.forEach(t => t.dispose());
    this.geos = []; this.mats.clear(); this.texs = [];
  }
}

/* ---------------- geometry helpers ---------------- */

interface LatheOptions {
  segs?: number; steps?: number;
  /** Half-angle (radians) of an opening centred on the front (+z). */
  gap?: number;
  /** Explicit arc, measured from the front (+z) towards +x. Overrides gap. */
  arc?: [number, number];
  closeBottom?: boolean; closeTop?: boolean;
  /** Cloth folds: radial ripple amount, strongest at the lower edge. */
  ripple?: number; folds?: number;
  /** Vertex shade at the lower edge (1 = none); fakes soft ambient shadow. */
  shade?: number;
  zScale?: number;
  /** Square the cross-section off to follow the block head. */
  block?: boolean;
}

/** Smooth revolved surface from a few [radius, y] control points (bottom to top). */
function lathe(ctrl: [number, number][], o: LatheOptions = {}) {
  const curve = new THREE.SplineCurve(ctrl.map(([r, y]) => new THREE.Vector2(r, y)));
  const pts = curve.getPoints(o.steps ?? 16);
  if (o.closeBottom) pts.unshift(new THREE.Vector2(0.0005, pts[0].y));
  if (o.closeTop) pts.push(new THREE.Vector2(0.0005, pts[pts.length - 1].y));
  const start = o.arc ? o.arc[0] : o.gap ?? 0;
  const length = o.arc ? o.arc[1] : TAU - 2 * (o.gap ?? 0);
  const full = !o.arc && !o.gap;
  const g = new THREE.LatheGeometry(pts, o.segs ?? (full ? 28 : 22), start, length);
  const pos = g.getAttribute('position') as THREE.BufferAttribute;
  const y0 = ctrl[0][1], y1 = ctrl[ctrl.length - 1][1], span = Math.max(0.0001, y1 - y0);
  const shade = o.shade ?? 1, colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), z = pos.getZ(i);
    const y = pos.getY(i), t = Math.max(0, Math.min(1, (y - y0) / span));
    if (o.ripple) {
      const k = 1 + o.ripple * Math.sin(Math.atan2(x, z) * (o.folds ?? 8)) * (1 - t) * (1 - t);
      x *= k; z *= k;
    }
    if (o.block) { const r = Math.hypot(x, z) || 1, f = blockFactor(x / r, 0, z / r); x *= f; z *= f; }
    if (o.zScale) z *= o.zScale;
    pos.setXYZ(i, x, y, z);
    const c = shade + (1 - shade) * Math.min(1, t * 1.6);
    colors[i * 3] = c; colors[i * 3 + 1] = c; colors[i * 3 + 2] = c;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}

/** Radial factor that pushes a unit direction out to the rounded block. */
function blockFactor(x: number, y: number, z: number, n = BLOCK) {
  return Math.pow(Math.pow(Math.abs(x), n) + Math.pow(Math.abs(y), n) + Math.pow(Math.abs(z), n), -1 / n);
}
/** Reshape a unit sphere (or patch of one) into the rounded block, with exact normals. */
function blockUnit<T extends THREE.BufferGeometry>(g: T, n = BLOCK) {
  const pos = g.getAttribute('position') as THREE.BufferAttribute, nor = g.getAttribute('normal') as THREE.BufferAttribute;
  const v = new THREE.Vector3(), m = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    v.multiplyScalar(blockFactor(v.x, v.y, v.z, n));
    pos.setXYZ(i, v.x, v.y, v.z);
    m.set(Math.sign(v.x) * Math.pow(Math.abs(v.x), n - 1), Math.sign(v.y) * Math.pow(Math.abs(v.y), n - 1), Math.sign(v.z) * Math.pow(Math.abs(v.z), n - 1)).normalize();
    nor.setXYZ(i, m.x, m.y, m.z);
  }
  return g;
}
/** Head ring (agal, band, turban wrap): a torus squared off to follow the block head. */
function ring(radius: number, tube: number, n = BLOCK) {
  const g = new THREE.TorusGeometry(radius, tube, 12, 40);
  const pos = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), r = Math.hypot(x, y) || 1, f = blockFactor(x / r, y / r, 0, n);
    pos.setXY(i, x * f, y * f);
  }
  g.computeVertexNormals();
  return g;
}

/** Unit sphere patch. Yaw is measured from the front (+z) towards +x; pitch from the top pole. */
function patch(yawFrom: number, yawTo: number, topDeg: number, bottomDeg: number, ws = 24, hs = 12) {
  // SphereGeometry: phi = PI/2 is +z and increasing phi turns towards +x.
  const rad = Math.PI / 180;
  return blockUnit(new THREE.SphereGeometry(1, Math.max(ws, 28), hs + 4, Math.PI / 2 + yawFrom * rad, (yawTo - yawFrom) * rad, topDeg * rad, (bottomDeg - topDeg) * rad));
}
/** Sphere patch wrapping the back and sides, leaving `open` degrees clear either side of the front. */
function backPatch(open: number, topDeg: number, bottomDeg: number) {
  return patch(open, 360 - open, topDeg, bottomDeg, 28, 10);
}

/** Position + outward orientation of a point on the head ellipsoid. */
function onHead(yawDeg: number, pitchDeg: number, lift = 0, R = HEAD) {
  const yaw = yawDeg * Math.PI / 180, pitch = pitchDeg * Math.PI / 180;
  const d = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  d.multiplyScalar(blockFactor(d.x, d.y, d.z));
  const g = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), BLOCK - 1);
  const n = new THREE.Vector3(g(d.x) / R[0], g(d.y) / R[1], g(d.z) / R[2]).normalize();
  const p = new THREE.Vector3(d.x * R[0], d.y * R[1], d.z * R[2]).addScaledVector(n, lift);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
  return { p, q };
}
function place(o: THREE.Object3D, at: { p: THREE.Vector3; q: THREE.Quaternion }) {
  o.position.copy(at.p); o.quaternion.copy(at.q);
  return o;
}

/** Chunky drooping palm leaflet along +z: a folded blade, pointed at the tip. */
function leafGeo(steps = 4, droop = 0.38) {
  const v: number[] = [];
  const at = (t: number, side: number): V3 => {
    const w = Math.sin(Math.PI * (0.12 + 0.88 * t)) * 0.5 * side;
    return [w, -droop * t * t + (side === 0 ? 0.07 * (1 - t) : 0), t];
  };
  for (let i = 0; i < steps; i++) {
    const t0 = i / steps, t1 = (i + 1) / steps;
    for (const side of [-1, 1]) {
      const a = at(t0, 0), b = at(t1, 0), c = at(t0, side), d = at(t1, side);
      if (side < 0) v.push(...a, ...c, ...b, ...c, ...d, ...b); else v.push(...a, ...b, ...c, ...c, ...b, ...d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}

const MOUTH = (() => {
  const s = new THREE.Shape();
  s.moveTo(-0.072, 0.012);
  s.quadraticCurveTo(0, -0.01, 0.072, 0.012);
  s.quadraticCurveTo(0.064, -0.074, 0, -0.08);
  s.quadraticCurveTo(-0.064, -0.074, -0.072, 0.012);
  return s;
})();
const TONGUE = (() => {
  const s = new THREE.Shape();
  s.moveTo(-0.042, -0.044);
  s.quadraticCurveTo(0, -0.022, 0.042, -0.044);
  s.quadraticCurveTo(0.03, -0.074, 0, -0.076);
  s.quadraticCurveTo(-0.03, -0.074, -0.042, -0.044);
  return s;
})();

/* ---------------- looks ---------------- */

type Headwear =
  | { kind: 'ghutra'; color: string; agal: boolean; band?: string }
  | { kind: 'turban'; pattern?: Pattern; color?: string }
  | { kind: 'cap'; color: string; pattern?: Pattern; band?: string }
  | { kind: 'girl' }
  | { kind: 'niqab' };

interface HumanLook {
  scale?: number;
  robe: string; robePattern?: Pattern; flare?: number; placket?: boolean;
  wrap?: Pattern; belt?: string; vest?: string; apron?: string; sash?: Pattern;
  bisht?: string; sleeve: string; shortSleeves?: boolean; satchel?: boolean; cane?: boolean;
  head: Headwear; hair?: string;
  beard?: string; mustache?: string; brows?: string; ears?: boolean;
  skin?: string;
  /** Short cropped beard (stubble) instead of a full one. */
  stubble?: string;
  collar?: boolean; ropeBelt?: boolean; sickle?: boolean;
  shoes?: 'sandals' | 'closed'; shoeColor?: string;
}

export function saudLook(o: CostumeSpec): HumanLook {
  const head: Headwear = o.headwear === 'ghutra' ? { kind: 'ghutra', color: o.headwearColor, agal: o.agal }
    : o.headwear === 'light-drape' ? { kind: 'ghutra', color: o.headwearColor, agal: false, band: '#8A6A44' }
      : o.headwear === 'farmer-shemagh' ? { kind: 'turban', pattern: 'shemagh' }
        : o.headwear === 'kufi' ? { kind: 'cap', color: o.headwearColor }
          : { kind: 'cap', color: '#FAF9F4', pattern: 'crochet' };
  return {
    robe: o.fabricColor, placket: true, sleeve: o.bisht ? '#24211F' : o.fabricColor,
    wrap: o.waistWrap === 'red-checkered' ? 'gingham-red' : o.waistWrap === 'blue-checkered' || o.lowerWrap === 'izar' ? 'gingham-blue' : undefined,
    belt: o.beltColor, vest: o.vestColor, apron: o.apronColor, sash: o.shoulderCloth ? 'stripes-blue' : undefined,
    bisht: o.bisht ? '#24211F' : undefined, shortSleeves: o.shortSleeves, satchel: !!o.beltColor,
    head, hair: '#1F1712', ears: head.kind !== 'ghutra',
    shoes: o.footwear === 'closed-work' ? 'closed' : 'sandals',
  };
}

export function npcLook(kind: NpcKind): HumanLook {
  const white = '#F8F6F0';
  switch (kind) {
    case 'grandfather': return {
      robe: white, placket: true, bisht: '#8B5A2B', sleeve: '#8B5A2B', cane: true,
      head: { kind: 'ghutra', color: '#FAFAF6', agal: false, band: '#9A6A3A' }, beard: '#F4F2EE', mustache: '#F4F2EE', brows: '#E4DFD6',
    };
    case 'elder': return {
      robe: white, placket: true, bisht: '#2F5D9E', sleeve: '#2F5D9E',
      head: { kind: 'ghutra', color: '#FAFAF6', agal: true }, beard: '#CFCCC6', mustache: '#DAD7D1', brows: '#A29E95',
    };
    case 'craftsman': return {
      robe: white, placket: true, vest: '#7A5233', sleeve: white,
      head: { kind: 'ghutra', color: '#FAFAF6', agal: true }, beard: '#C9C6C0', mustache: '#C9C6C0', brows: '#9C988F',
    };
    case 'host': return {
      robe: white, placket: true, vest: '#7A5233', sleeve: white,
      head: { kind: 'ghutra', color: '#FAFAF6', agal: false, band: '#8A5A2E' }, mustache: '#1E1712',
    };
    case 'nokhatha': return {
      robe: white, placket: true, collar: true, sleeve: white, shortSleeves: true, wrap: 'gingham-blue', sash: 'stripes-blue',
      head: { kind: 'cap', color: '#FAF9F4', pattern: 'crochet' }, hair: '#1B1512', ears: true, beard: '#1B1512', mustache: '#1B1512',
      skin: '#DFA77A', brows: '#1B1512',
    };
    case 'farmer': return {
      robe: '#EFE6D2', placket: true, collar: true, sleeve: '#EFE6D2', shortSleeves: true, wrap: 'gingham-brown', ropeBelt: true, sickle: true,
      head: { kind: 'turban', pattern: 'shemagh' }, hair: '#2A2420', ears: true, mustache: '#4A423C', stubble: '#8C8279',
      skin: '#D49B6C', brows: '#3A322C',
    };
    case 'friend': return {
      scale: 0.88, robe: white, placket: true, sleeve: white, vest: '#2E8B3E',
      head: { kind: 'cap', color: '#9A6A3C', band: '#7E5430' }, hair: '#1F1712', ears: true,
    };
    case 'girl': return {
      scale: 0.88, robe: '#D02C24', robePattern: 'girl-dress', sleeve: '#D02C24', head: { kind: 'girl' }, hair: '#14100D',
    };
    default: return {
      robe: '#151414', flare: 0.37, sleeve: '#151414', head: { kind: 'niqab' }, shoeColor: '#1C1A18', shoes: 'closed',
    };
  }
}

/** Folk-troupe performer for the festival plaza: pastel thobe and a white wrapped turban. */
export function performerLook(index: number): HumanLook {
  const robe = ['#F3E6A8', '#BFD6EC', '#F5EBC4'][index % 3];
  return { robe, placket: true, sleeve: robe, head: { kind: 'turban', color: '#FBF8F0' }, hair: '#1F1712', ears: true, mustache: index % 2 ? undefined : '#2A1E16', shoes: 'closed', shoeColor: '#2A2018' };
}

/* ---------------- human builder ---------------- */

function buildFace(k: Kit, head: THREE.Group, l: HumanLook) {
  const ink = k.mat(INK, { rough: 0.25 });
  const white = k.mat('#FFFFFF', { basic: true });
  const niqab = l.head.kind === 'niqab';
  const lift = niqab ? 0.03 : 0;
  for (const s of [-1, 1]) {
    const eye = place(k.group(head), onHead(s * 19, niqab ? 6 : 3, lift));
    const size = niqab ? 0.7 : 1;
    k.add(eye, new THREE.SphereGeometry(0.054, 20, 14), ink, [0, 0, 0], undefined, [0.86 * size, 1.08 * size, 0.36]);
    k.add(eye, new THREE.SphereGeometry(0.019 * size, 12, 8), white, [-0.018 * size, 0.03 * size, 0.022]);
    k.add(eye, new THREE.SphereGeometry(0.008 * size, 8, 6), white, [0.02 * size, -0.026 * size, 0.022]);
    if (niqab) continue;
    const brow = place(k.group(head), onHead(s * 19, 21, 0.002));
    k.add(brow, new THREE.SphereGeometry(0.058, 14, 8), k.mat(l.brows ?? '#4A3020', { rough: 0.9 }), undefined, [0, 0, s * -0.14], [1, 0.26, 0.3]);
    const cheek = place(k.group(head), onHead(s * 36, -11, 0.004));
    k.add(cheek, new THREE.CircleGeometry(0.058, 20), k.mat('#F0826E', { opacity: 0.42, rough: 1 }), undefined, undefined, [1, 0.7, 1]);
  }
  if (niqab) return;
  k.add(place(k.group(head), onHead(0, -7, 0.004)), new THREE.SphereGeometry(0.034, 14, 10), k.mat(SKIN_LIGHT, { rough: 0.6 }), undefined, undefined, [1, 0.85, 0.8]);
  if (l.ears) for (const s of [-1, 1]) {
    k.add(place(k.group(head), onHead(s * 90, -3, -0.005)), new THREE.SphereGeometry(0.075, 14, 10), k.mat(l.skin ?? SKIN), undefined, undefined, [0.8, 1, 0.42]);
  }
  if (l.beard) {
    const beard = k.mat(l.beard, { rough: 1, double: true, glow: 0.12 });
    k.add(head, patch(-100, 100, 111, 180, 30, 12), beard, undefined, undefined, [HEAD[0] * 1.045, HEAD[1] * 1.1, HEAD[2] * 1.06]);
    k.add(head, new THREE.SphereGeometry(0.17, 22, 16), k.mat(l.beard, { rough: 1, glow: 0.12 }), [0, -0.265, 0.12], undefined, [1.35, 0.8, 0.95]);
  }
  if (l.stubble && !l.beard) k.add(head, patch(-88, 88, 108, 180, 28, 10), k.mat(l.stubble, { rough: 1, double: true, opacity: 0.3 }), undefined, undefined, [HEAD[0] * 1.012, HEAD[1] * 1.014, HEAD[2] * 1.012]);
  if (l.mustache) for (const s of [-1, 1]) {
    const m = place(k.group(head), onHead(s * 8, -15, l.beard ? 0.04 : l.stubble ? 0.022 : 0.012));
    k.add(m, new THREE.SphereGeometry(0.052, 14, 8), k.mat(l.mustache, { rough: 1 }), undefined, [0, 0, s * -0.3], [1.25, 0.42, 0.5]);
  }
  const mouth = place(k.group(head), onHead(0, l.beard ? -25 : l.stubble ? -21 : -20, l.beard ? 0.05 : l.stubble ? 0.02 : 0.006));
  mouth.scale.setScalar(l.beard ? 0.82 : l.mustache ? 0.8 : 1.02);
  k.add(mouth, new THREE.ShapeGeometry(MOUTH, 14), k.mat('#5E1712', { rough: 0.7 }));
  k.add(mouth, new THREE.PlaneGeometry(0.1, 0.02), k.mat('#FFFFFF', { basic: true }), [0, -0.006, 0.002]);
  k.add(mouth, new THREE.ShapeGeometry(TONGUE, 10), k.mat('#E5564B', { rough: 0.6 }), [0, 0, 0.003]);
}

function buildHeadwear(k: Kit, head: THREE.Group, l: HumanLook) {
  const [a, b, c] = HEAD, h = l.head;
  const shell = (s: number): V3 => [a * s, b * s, c * s];
  const hairBack = () => {
    const hair = k.mat(l.hair ?? '#1F1712', { rough: 0.85, double: true });
    k.add(head, patch(0, 360, 0, 52, 28, 8), hair, undefined, undefined, shell(1.03));
    k.add(head, backPatch(78, 40, 98), hair, undefined, undefined, shell(1.03));
  };
  if (h.kind === 'ghutra') {
    const cloth = k.mat(h.color, { rough: 0.92, double: true, vertexColors: true, glow: 0.32 });
    const plain = k.mat(h.color, { rough: 0.92, double: true, glow: 0.32 });
    k.add(head, patch(0, 360, 0, 62, 32, 10), plain, [0, 0, -0.008], undefined, shell(1.075));
    k.add(head, backPatch(60, 52, 112), plain, [0, 0, -0.008], undefined, shell(1.075));
    // folded edge across the forehead
    k.add(head, patch(-62, 62, 46, 63, 20, 4), plain, [0, 0, -0.004], undefined, shell(1.105));
    // cloth falling over the shoulders and down the back
    k.add(head, lathe([[0.425, -0.6], [0.432, -0.42], [0.405, -0.2], [0.372, 0.06]], { gap: 0.98, ripple: 0.02, folds: 9, shade: 0.86, segs: 40, block: true }), cloth);
    if (h.agal) {
      const cord = k.mat('#15120F', { rough: 0.5 });
      k.add(head, ring(0.338, 0.044), cord, [0, 0.262, -0.008], [Math.PI / 2, 0, 0], [1, c / a, 1]);
      k.add(head, ring(0.312, 0.042), cord, [0, 0.335, -0.008], [Math.PI / 2, 0, 0], [1, c / a, 1]);
    }
    if (h.band) k.add(head, ring(0.336, 0.044), k.mat(h.band, { rough: 0.85 }), [0, 0.272, -0.008], [Math.PI / 2, 0, 0], [1, c / a, 1.6]);
  } else if (h.kind === 'turban') {
    hairBack();
    const tex = h.pattern ? k.tex(h.pattern, [6, 2]) : undefined;
    const cloth = k.mat(h.color ?? '#FFFFFF', { rough: 0.95, map: tex, glow: tex ? 0 : 0.14 });
    const fold = tex ? cloth : k.mat('#E6DDCB', { rough: 0.95, glow: 0.1 });
    // three wraps wound at slightly different angles, a soft crown, and the loose end down the back
    k.add(head, ring(0.3, 0.085), cloth, [0, 0.165, -0.01], [Math.PI / 2 + 0.1, 0, 0.05], [1, c / a, 0.95]);
    k.add(head, ring(0.272, 0.08), fold, [0.01, 0.245, -0.005], [Math.PI / 2 - 0.13, 0, -0.07], [1, c / a, 0.95]);
    k.add(head, ring(0.215, 0.078), cloth, [0, 0.315, -0.01], [Math.PI / 2 + 0.07, 0, 0.1], [1, c / a, 0.95]);
    k.add(head, new THREE.SphereGeometry(0.2, 22, 12), fold, [0, 0.33, -0.01], undefined, [1, 0.5, c / a]);
    k.add(head, new THREE.SphereGeometry(0.13, 16, 12), cloth, [0.17, -0.06, -0.31], [0.2, 0.3, -0.15], [0.62, 1.9, 0.26]);
  } else if (h.kind === 'cap') {
    hairBack();
    const tex = h.pattern ? k.tex(h.pattern, [7, 1.5]) : undefined;
    k.add(head, lathe([[0.342, 0.12], [0.34, 0.24], [0.29, 0.34], [0.14, 0.386], [0.0005, 0.392]], { zScale: c / a, segs: 40, block: true }), k.mat(h.color, { rough: 0.9, map: tex, glow: 0.1 }));
    if (h.band) k.add(head, ring(0.338, 0.026), k.mat(h.band, { rough: 0.9 }), [0, 0.14, 0], [Math.PI / 2, 0, 0], [1, c / a, 1]);
  } else if (h.kind === 'girl') {
    const hair = k.mat(l.hair ?? '#14100D', { rough: 0.6, double: true });
    k.add(head, patch(0, 360, 0, 60, 32, 10), hair, undefined, undefined, shell(1.05));
    k.add(head, patch(-66, 66, 44, 64, 20, 4), hair, undefined, undefined, shell(1.07));
    k.add(head, backPatch(62, 50, 110), hair, undefined, undefined, shell(1.05));
    k.add(head, lathe([[0.3, -0.72], [0.375, -0.5], [0.4, -0.2], [0.385, 0.08]], { gap: 1.1, ripple: 0.02, folds: 7, shade: 0.8, segs: 40, block: true }), k.mat(l.hair ?? '#14100D', { rough: 0.6, double: true, vertexColors: true }));
    k.add(head, lathe([[0.315, 0.2], [0.305, 0.3], [0.25, 0.362], [0.11, 0.39], [0.0005, 0.394]], { zScale: c / a, segs: 40, block: true }), k.mat('#C62422', { rough: 0.85, map: k.tex('girl-cap', [8, 2]) }));
  } else {
    const black = k.mat('#131212', { rough: 0.9 });
    k.add(head, blockUnit(new THREE.SphereGeometry(1, 40, 28)), black, undefined, undefined, shell(1.07));
    k.add(head, patch(-52, 52, 72, 92, 20, 4), k.mat(SKIN), undefined, undefined, shell(1.082));
    k.add(head, lathe([[0.455, -0.66], [0.44, -0.45], [0.395, -0.15], [0.3, 0.16]], { ripple: 0.02, folds: 10, shade: 0.8, segs: 40, block: true }), k.mat('#131212', { rough: 0.9, vertexColors: true }));
  }
}

export function buildHuman(l: HumanLook): ChibiModel {
  const k = new Kit(), group = new THREE.Group();
  const root = k.group(group);
  if (l.scale) group.scale.setScalar(l.scale);
  const f = l.flare ?? 0.335;
  const skin = k.mat(l.skin ?? SKIN);

  // feet
  const feet = [-1, 1].map(s => {
    const pivot = k.group(root, [s * 0.105, 0.12, 0.05]);
    const foot = k.group(pivot, [0, -0.12, 0]);
    const leather = k.mat(l.shoeColor ?? LEATHER, { rough: 0.8 });
    if (l.shoes === 'closed') {
      k.add(foot, new THREE.SphereGeometry(0.09, 16, 12), leather, [0, 0.05, 0.07], undefined, [1, 0.62, 1.5]);
    } else {
      k.add(foot, new THREE.SphereGeometry(0.09, 16, 10), k.mat(l.shoeColor ?? '#2A2018', { rough: 0.8 }), [0, 0.02, 0.07], undefined, [1, 0.26, 1.55]);
      k.add(foot, new THREE.SphereGeometry(0.072, 16, 12), skin, [0, 0.058, 0.075], undefined, [1, 0.6, 1.3]);
      k.add(foot, new THREE.TorusGeometry(0.068, 0.017, 8, 16, Math.PI), k.mat(GOLD, { rough: 0.45, metal: 0.4 }), [0, 0.05, 0.1], [0, 0, 0], [1, 0.85, 1]);
    }
    return pivot;
  });

  // robe and everything worn on the torso
  const torso = k.group(root, undefined, undefined, BODY);
  const robeTex = l.robePattern ? k.tex(l.robePattern, [7, 5]) : undefined;
  const body: [number, number][] = [[f, 0.1], [f - 0.014, 0.18], [0.295, 0.44], [0.268, 0.68], [0.262, 0.84], [0.236, 0.94], [0.15, 1.0], [0.07, 1.03]];
  k.add(torso, lathe(body, { closeBottom: true, ripple: 0.022, folds: 7, shade: 0.8, steps: 22, segs: 44 }), k.mat(l.robe, { rough: 0.9, map: robeTex, vertexColors: true }));
  if (l.placket && !l.bisht) k.add(torso, new THREE.CapsuleGeometry(0.014, 0.2, 4, 8), k.mat('#DAD4C6', { rough: 0.9 }), [0, 0.8, 0.262], [0.04, 0, 0]);
  if (l.wrap) {
    const wrap = k.mat('#FFFFFF', { rough: 0.9, map: k.tex(l.wrap, [10, 3]), vertexColors: true });
    k.add(torso, lathe([[f + 0.012, 0.095], [f, 0.18], [0.308, 0.44], [0.292, 0.58]], { ripple: 0.022, folds: 7, shade: 0.82, segs: 32 }), wrap);
    k.add(torso, new THREE.TorusGeometry(0.288, 0.02, 8, 32), k.mat(l.wrap === 'gingham-red' ? '#B83A38' : l.wrap === 'gingham-brown' ? '#7A5630' : '#3A62B0', { rough: 0.9 }), [0, 0.585, 0], [Math.PI / 2, 0, 0]);
  }
  if (l.belt) k.add(torso, new THREE.TorusGeometry(0.274, 0.022, 8, 32), k.mat(l.belt, { rough: 0.7 }), [0, 0.62, 0], [Math.PI / 2, 0, 0], [1, 1, 1.5]);
  if (l.apron) k.add(torso, lathe([[0.322, 0.28], [0.3, 0.5], [0.282, 0.7], [0.276, 0.82]], { arc: [-0.62, 1.24], shade: 0.88, segs: 12 }), k.mat(l.apron, { rough: 0.9, double: true, vertexColors: true }));
  if (l.vest) k.add(torso, lathe([[0.304, 0.5], [0.284, 0.7], [0.277, 0.86], [0.25, 0.95], [0.17, 1.005]], { gap: 0.4, shade: 0.86 }), k.mat(l.vest, { rough: 0.85, double: true, vertexColors: true }));
  if (l.sash) k.add(torso, new THREE.TorusGeometry(0.292, 0.03, 10, 40), k.mat('#FFFFFF', { rough: 0.9, map: k.tex(l.sash, [16, 1]) }), [0, 0.75, 0], [Math.PI / 2, 0.62, 0], [1, 0.95, 3.4]);
  if (l.collar) {
    k.add(torso, new THREE.TorusGeometry(0.135, 0.028, 8, 24), k.mat(l.robe, { rough: 0.9 }), [0, 1.0, 0.01], [Math.PI / 2 + 0.2, 0, 0]);
    [0.9, 0.82, 0.74].forEach(y => k.add(torso, new THREE.SphereGeometry(0.014, 8, 6), k.mat('#C9C2B2', { rough: 0.6 }), [0, y, 0.272 - (0.9 - y) * 0.02]));
  }
  if (l.ropeBelt) {
    k.add(torso, new THREE.TorusGeometry(0.292, 0.022, 8, 32), k.mat('#B8935A', { rough: 0.95 }), [0, 0.6, 0], [Math.PI / 2, 0, 0]);
    k.add(torso, new THREE.CapsuleGeometry(0.018, 0.14, 4, 8), k.mat('#B8935A', { rough: 0.95 }), [0.1, 0.52, 0.29], [0.1, 0, 0.2]);
  }
  if (l.sickle) {
    // date-harvest sickle tucked into the belt
    const tool = k.group(torso, [-0.2, 0.62, 0.22], [0.15, 0.5, 0.25]);
    k.add(tool, new THREE.CylinderGeometry(0.02, 0.022, 0.2, 8), k.mat('#7A4E2A', { rough: 0.8 }), [0, -0.04, 0]);
    k.add(tool, new THREE.TorusGeometry(0.11, 0.014, 6, 16, Math.PI * 1.05), k.mat('#B9BCC0', { rough: 0.35, metal: 0.7 }), [0.1, 0.07, 0], [0, 0, Math.PI * 0.05], [1, 1, 0.5]);
  }
  if (l.bisht) {
    const gap = 0.46, strip = 0.17;
    const cloak: [number, number][] = [[f + 0.04, 0.13], [f + 0.024, 0.22], [0.328, 0.46], [0.297, 0.7], [0.288, 0.86], [0.26, 0.955], [0.172, 1.012]];
    k.add(torso, lathe(cloak, { gap, ripple: 0.02, folds: 9, shade: 0.78, segs: 40, steps: 20 }), k.mat(l.bisht, { rough: 0.85, double: true, vertexColors: true }));
    const edge = cloak.map(([r, y]) => [r + 0.006, y] as [number, number]);
    const gold = k.mat('#FFFFFF', { rough: 0.5, metal: 0.25, double: true, map: k.tex('zari', [1, 7]) });
    for (const s of [-1, 1]) {
      k.add(torso, lathe(edge, { arc: [s > 0 ? gap : TAU - gap - strip, strip], segs: 4, steps: 20 }), gold);
    }
  }
  if (l.satchel) {
    k.add(torso, new THREE.TorusGeometry(0.3, 0.018, 8, 32), k.mat(LEATHER, { rough: 0.8 }), [0, 0.74, 0], [Math.PI / 2, -0.62, 0], [1, 0.95, 0.9]);
    const bag = k.group(torso, [-0.3, 0.5, -0.1], [0, -0.5, 0]);
    k.add(bag, new THREE.BoxGeometry(0.1, 0.2, 0.24, 2, 2, 2), k.mat('#7A5230', { rough: 0.85 }));
    k.add(bag, new THREE.BoxGeometry(0.11, 0.1, 0.25), k.mat(LEATHER, { rough: 0.8 }), [0, 0.06, 0]);
    k.add(bag, new THREE.SphereGeometry(0.018, 8, 6), k.mat(GOLD, { metal: 0.5, rough: 0.4 }), [-0.058, 0.02, 0]);
  }
  if (l.cane) {
    const wood = k.mat('#6B3F1F', { rough: 0.8 });
    const cane = k.group(torso, [0.44, 0, 0.14]);
    k.add(cane, new THREE.CylinderGeometry(0.022, 0.02, 0.86, 10), wood, [0, 0.43, 0]);
    k.add(cane, new THREE.TorusGeometry(0.05, 0.022, 8, 14, Math.PI), wood, [-0.05, 0.86, 0]);
  }

  // arms
  const arms = [-1, 1].map(s => {
    const arm = k.group(root, [s * 0.262 * BODY[0], SHOULDER_Y * BODY[1], 0], undefined, [1, 1.16, 1]);
    const tilt: V3 = [0, 0, s * 0.2];
    if (l.bisht) {
      const cloth = k.mat(l.sleeve, { rough: 0.85, double: true });
      k.add(arm, new THREE.CylinderGeometry(0.086, 0.128, 0.34, 20, 1, true), cloth, [s * 0.036, -0.17, 0], tilt);
      k.add(arm, new THREE.SphereGeometry(0.088, 18, 10, 0, TAU, 0, Math.PI / 2), cloth, [s * 0.002, -0.004, 0], tilt);
      k.add(arm, new THREE.TorusGeometry(0.124, 0.014, 8, 24), k.mat(GOLD, { rough: 0.38, metal: 0.5 }), [s * 0.069, -0.335, 0], [Math.PI / 2, s * -0.2, 0]);
    } else if (l.shortSleeves) {
      k.add(arm, new THREE.CapsuleGeometry(0.084, 0.07, 6, 16), k.mat(l.sleeve, { rough: 0.9 }), [s * 0.02, -0.07, 0], tilt);
      k.add(arm, new THREE.CapsuleGeometry(0.058, 0.16, 6, 14), skin, [s * 0.052, -0.24, 0], tilt);
    } else {
      k.add(arm, new THREE.CapsuleGeometry(0.082, 0.2, 6, 16), k.mat(l.sleeve, { rough: 0.9, map: robeTex }), [s * 0.034, -0.15, 0], tilt);
    }
    k.add(arm, new THREE.SphereGeometry(0.07, 16, 12), skin, [s * 0.076, -0.365, 0.01], undefined, [1, 1, 0.8]);
    // mitten hand with four short fingers and a thumb
    for (let i = 0; i < 4; i++) k.add(arm, new THREE.CapsuleGeometry(0.019, 0.04, 4, 8), skin, [s * 0.076 - 0.045 + i * 0.03, -0.435, 0.01]);
    k.add(arm, new THREE.CapsuleGeometry(0.02, 0.03, 4, 8), skin, [s * 0.076 - s * 0.07, -0.385, 0.02], [0, 0, s * 0.9]);
    return arm;
  });

  // head
  const head = k.group(root, [0, HEAD_Y, 0], undefined, HEAD_SCALE);
  if (l.head.kind !== 'niqab') k.add(head, blockUnit(new THREE.SphereGeometry(1, 44, 32)), skin, undefined, undefined, HEAD);
  buildFace(k, head, l);
  buildHeadwear(k, head, l);

  const [left, right] = arms, [lf, rf] = feet;
  return {
    group,
    dispose: () => k.dispose(),
    update(t, walking, action) {
      const swing = walking ? Math.sin(t * 9) : 0;
      root.position.y = walking ? Math.abs(Math.sin(t * 9)) * 0.04 : Math.sin(t * 1.8) * 0.006;
      root.rotation.z = walking ? Math.sin(t * 9) * 0.035 : 0;
      root.rotation.x = walking ? 0.05 : action === 'harvest' ? -0.06 : 0;
      head.rotation.z = walking ? Math.sin(t * 9) * -0.02 : Math.sin(t * 0.9) * 0.02;
      head.rotation.x = action === 'harvest' ? -0.22 : action === 'talk' ? Math.sin(t * 3) * 0.04 : 0;
      lf.rotation.x = swing * 0.6;
      rf.rotation.x = -swing * 0.6;
      const clap = action === 'clap' ? Math.max(0, Math.sin(t * 7)) : 0;
      left.rotation.x = walking ? -swing * 0.65 : action === 'craft' ? -0.9 : action === 'clap' ? -1.15 : Math.sin(t * 1.6) * 0.03;
      left.rotation.z = action === 'clap' ? 0.35 + clap * 0.3 : 0;
      right.rotation.x = action === 'harvest' ? -1.0 - Math.max(0, Math.sin(t * 2.5)) * 1.3
        : action === 'craft' ? -1 + Math.sin(t * 5) * 0.2
          : action === 'clap' ? -1.15
          : action === 'talk' ? -0.6 + Math.sin(t * 2) * 0.15
            : walking ? swing * 0.65 : Math.sin(t * 1.6 + 1) * 0.03;
      right.rotation.z = action === 'wave' ? 2.25 + Math.sin(t * 4.4) * 0.22 : action === 'clap' ? -0.35 - clap * 0.3 : 0;
      if (action === 'clap') { root.position.y = Math.abs(Math.sin(t * 3.5)) * 0.03; root.rotation.z = Math.sin(t * 3.5) * 0.04; }
    },
  };
}

/* ---------------- Nakhool ---------------- */

export function buildNakhool(): ChibiModel {
  const k = new Kit(), group = new THREE.Group();
  group.scale.setScalar(0.86);
  const root = k.group(group);
  const limb = k.mat('#EBA75E'), bark = '#B8773B', barkDeep = '#9A5F2C', face = '#EDB779';

  const feet = [-1, 1].map(s => {
    const pivot = k.group(root, [s * 0.15, 0.3, 0.02]);
    k.add(pivot, new THREE.CapsuleGeometry(0.1, 0.06, 6, 14), limb, [0, -0.12, 0]);
    k.add(pivot, new THREE.SphereGeometry(0.125, 16, 12), limb, [0, -0.22, 0.05], undefined, [1, 0.62, 1.25]);
    return pivot;
  });

  // trunk body: a soft-cornered block, a little wider under the crown
  const body = k.group(root);
  k.add(body, lathe([[0.24, 0.26], [0.265, 0.5], [0.29, 0.9], [0.3, 1.2], [0.27, 1.28]], { closeBottom: true, closeTop: true, shade: 0.82, segs: 44, block: true }), k.mat(bark, { rough: 0.85, vertexColors: true }));
  // bark rings and the two gold bands
  [0.68].forEach(y => k.add(body, ring(0.284, 0.012), k.mat(barkDeep, { rough: 0.9 }), [0, y, 0], [Math.PI / 2, 0, 0]));
  [0.42, 0.53].forEach((y, i) => k.add(body, ring(0.262 + i * 0.008, 0.026), k.mat('#F2C744', { rough: 0.35, metal: 0.35 }), [0, y, 0], [Math.PI / 2, 0, 0], [1, 1, 1.3]));
  // the face: a lighter panel with stepped, pixel-like corners
  const panel = k.mat(face, { rough: 0.8 });
  k.add(body, lathe([[0.296, 0.78], [0.302, 0.98], [0.308, 1.18]], { arc: [-0.92, 1.84], segs: 18, steps: 6, block: true }), k.mat(face, { rough: 0.8, double: true }));
  [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sy]) => {
    k.add(body, new THREE.BoxGeometry(0.075, 0.075, 0.03), k.mat(bark, { rough: 0.85 }), [sx * 0.262, 0.98 + sy * 0.175, 0.282], [0, sx * 0.5, 0]);
    k.add(body, new THREE.BoxGeometry(0.07, 0.07, 0.03), panel, [sx * 0.29, 0.98 + sy * 0.08, 0.252], [0, sx * 0.95, 0]);
  });
  const ink = k.mat(INK, { rough: 0.25 }), white = k.mat('#FFFFFF', { basic: true });
  for (const s of [-1, 1]) {
    const eye = k.group(body, [s * 0.1, 1.04, 0.306]);
    k.add(eye, new THREE.SphereGeometry(0.046, 18, 12), ink, undefined, undefined, [0.86, 1.08, 0.36]);
    k.add(eye, new THREE.SphereGeometry(0.014, 10, 8), white, [-0.012, 0.022, 0.016]);
    k.add(body, new THREE.CircleGeometry(0.04, 18), k.mat('#F0826E', { opacity: 0.4, rough: 1 }), [s * 0.17, 0.95, 0.303], undefined, [1, 0.7, 1]);
  }
  const mouth = k.group(body, [0, 0.945, 0.311], undefined, 0.85);
  k.add(mouth, new THREE.ShapeGeometry(MOUTH, 14), k.mat('#5E1712', { rough: 0.7 }));
  k.add(mouth, new THREE.ShapeGeometry(TONGUE, 10), k.mat('#E5564B', { rough: 0.6 }), [0, 0, 0.003]);

  const arms = [-1, 1].map(s => {
    const arm = k.group(root, [s * 0.29, 0.8, 0]);
    k.add(arm, new THREE.CapsuleGeometry(0.075, 0.2, 6, 14), limb, [s * 0.06, -0.13, 0], [0, 0, s * 0.42]);
    k.add(arm, new THREE.SphereGeometry(0.095, 16, 12), limb, [s * 0.13, -0.28, 0]);
    return arm;
  });

  // crown of broad drooping leaves
  const leaves = k.group(root, [0, 1.26, 0]);
  const frond = k.geo(leafGeo(5, 0.42));
  // [count, lift above horizontal, length, width, yaw offset]
  const rings: [number, number, number, number, number][] = [[9, 0.02, 0.62, 0.42, 0.35], [7, 0.55, 0.52, 0.36, 0], [4, 1.1, 0.4, 0.3, 0.2]];
  const greens = ['#7DBE35', '#96CE48', '#69AC2C'];
  let n = 0;
  for (const [count, lift, len, width, offset] of rings) for (let i = 0; i < count; i++, n++) {
    const yaw = i * TAU / count + offset;
    const spin = k.group(leaves, undefined, [0, yaw, 0]);
    const m = new THREE.Mesh(frond, k.mat(greens[n % 3], { rough: 0.7, flat: true, double: true, glow: 0.18 }));
    // leaves over the face lift higher so the eyes stay clear
    m.rotation.set(-lift - (i % 2) * 0.08 - Math.max(0, Math.cos(yaw)) * 0.42, 0, 0); m.scale.set(width, len, len); m.castShadow = true;
    spin.add(m);
  }

  const [other, arm] = arms, [lf, rf] = feet;
  return {
    group,
    dispose: () => k.dispose(),
    update(t, walking, pose) {
      const swing = walking ? Math.sin(t * 9) : 0;
      root.position.y = pose === 'celebrate' ? Math.abs(Math.sin(t * 5)) * 0.2 : walking ? Math.abs(Math.sin(t * 9)) * 0.05 : Math.sin(t * 2) * 0.01;
      root.rotation.z = walking ? Math.sin(t * 9) * 0.05 : Math.sin(t * 1.1) * 0.02;
      lf.rotation.x = swing * 0.6;
      rf.rotation.x = -swing * 0.6;
      leaves.rotation.z = Math.sin(t * 1.7) * 0.04;
      arm.rotation.x = walking && pose === 'idle' ? swing * 0.5 : 0;
      other.rotation.x = walking ? -swing * 0.5 : 0;
      arm.rotation.z = pose === 'wave' ? 1.75 + Math.sin(t * 4.1) * 0.22 : pose === 'celebrate' ? 2.4 + Math.sin(t * 6) * 0.25 : pose === 'point' || pose === 'discover' ? 1.3 : 0;
      other.rotation.z = pose === 'celebrate' ? -2.4 - Math.sin(t * 6) * 0.25 : 0;
    },
  };
}
