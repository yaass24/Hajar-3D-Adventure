import * as THREE from 'three';
import { Kit, V3, archPanelGeometry, archWallGeometry } from './Architecture';

/**
 * Entrance of the dates festival, modelled on photos of the Al-Ahsa festival castle:
 * a sand-plaster gate block with three pointed arches in carved frames, corner towers with
 * timber balconies, stepped crenellations, hanging lanterns and a framed festival screen.
 * Pure geometry (no React) so it can be previewed offline. Everything faces +z (the plaza).
 */

const PLASTER = '#E2CA9E', PLASTER_DEEP = '#CFB486', TRIM = '#FBF1D9', CARVE = '#C2A474';
const WOOD = '#7A4B2B', WOOD_DARK = '#4E2F1B', IRON = '#2B2622';

export const FESTIVAL_GATE = {
  wallHeight: 7.2,
  blockHalf: 5.5,
  blockHeight: 8.7,
  towerX: 6.6,
  towerHeight: 10.2,
  centerArch: { w: 4.0, h: 5.5 },
  sideArch: { x: 3.1, w: 1.5, h: 3.9 },
  pierX: 2.175,
  screen: { x: -9.5, z: 1.15, w: 3.3, h: 4.9, y: 0.55 },
} as const;

/** Hard-edged copy so four-sided towers shade as flat walls. */
function facet(g: THREE.BufferGeometry) {
  const out = g.toNonIndexed();
  g.dispose();
  out.computeVertexNormals();
  return out;
}

/** Stepped merlon, the saw-tooth battlement of Najdi and Hasawi mud forts. */
export function merlon(k: Kit, x: number, y: number, z: number, s = 1, color = PLASTER) {
  k.box(0.56 * s, 0.34 * s, 0.5, color, [x, y + 0.17 * s, z]);
  k.box(0.34 * s, 0.26 * s, 0.5, color, [x, y + 0.47 * s, z]);
  k.box(0.14 * s, 0.2 * s, 0.5, color, [x, y + 0.7 * s, z]);
}

function crenelRow(k: Kit, x0: number, x1: number, y: number, z: number, step = 0.86, s = 1) {
  const n = Math.max(1, Math.round((x1 - x0) / step));
  for (let i = 0; i <= n; i++) merlon(k, x0 + (x1 - x0) * i / n, y, z, s);
}

/** Carved gypsum band: a row of small rosettes between two fillets. */
function carvedBand(k: Kit, x0: number, x1: number, y: number, z: number) {
  const w = x1 - x0, cx = (x0 + x1) / 2;
  k.box(w, 0.07, 0.06, TRIM, [cx, y + 0.2, z]);
  k.box(w, 0.07, 0.06, TRIM, [cx, y - 0.2, z]);
  const n = Math.max(1, Math.round(w / 0.42));
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * w / n;
    k.box(0.2, 0.2, 0.05, i % 2 ? TRIM : CARVE, [x, y, z], [0, 0, Math.PI / 4]);
  }
}

/** Timber balcony window (roshan) with a pointed head and a railing. Local origin = sill centre. */
function balcony(k: Kit, p: V3) {
  k.at(p, 0, () => {
    k.box(1.5, 1.9, 0.1, WOOD_DARK, [0, 0.95, 0]);
    k.add(archPanelGeometry(1.24, 1.7, 0.08, true), '#2A1A10', [0, 0.1, 0.05]);
    k.box(1.66, 0.12, 0.5, WOOD, [0, 0, 0.2]);
    k.box(1.66, 0.1, 0.1, WOOD, [0, 0.62, 0.42]);
    for (let i = 0; i < 7; i++) k.box(0.07, 0.6, 0.07, WOOD, [-0.72 + i * 0.24, 0.31, 0.42]);
    [-1, 1].forEach(s => k.box(0.1, 0.62, 0.42, WOOD, [s * 0.78, 0.31, 0.22]));
    // projecting timber poles under the balcony
    [-0.5, 0, 0.5].forEach(x => k.beam([x, -0.14, 0], [x, -0.14, 0.62], 0.05, WOOD_DARK, 6));
    k.box(1.7, 0.1, 0.16, TRIM, [0, 1.98, 0.06]);
  });
}

function shutterWindow(k: Kit, p: V3, w = 1.1, h = 1.5) {
  k.at(p, 0, () => {
    k.box(w + 0.24, h + 0.24, 0.08, TRIM, [0, h / 2, 0]);
    k.box(w, h, 0.08, WOOD_DARK, [0, h / 2, 0.03]);
    [-1, 1].forEach(s => {
      k.box(w / 2 - 0.05, h - 0.1, 0.05, WOOD, [s * w / 4, h / 2, 0.08]);
      for (let i = 0; i < 5; i++) k.box(w / 2 - 0.14, 0.05, 0.03, WOOD_DARK, [s * w / 4, 0.22 + i * (h - 0.44) / 4, 0.11]);
    });
  });
}

/** Lantern bracket + cage; the glass is added by addFestivalGlow. */
function lanternCage(k: Kit, p: V3) {
  k.at(p, 0, () => {
    k.beam([0, 0.52, -0.3], [0, 0.52, 0.02], 0.03, IRON, 6);
    k.beam([0, 0.52, 0], [0, 0.3, 0], 0.012, IRON, 4);
    k.add(new THREE.ConeGeometry(0.17, 0.16, 6), IRON, [0, 0.24, 0]);
    k.box(0.26, 0.04, 0.26, IRON, [0, -0.2, 0]);
    [-1, 1].forEach(a => [-1, 1].forEach(b => k.box(0.025, 0.36, 0.025, IRON, [a * 0.11, -0.01, b * 0.11])));
  });
}

export function addFestivalGate(k: Kit, gateZ: number) {
  const G = FESTIVAL_GATE, front = gateZ + 0.25;
  const side = G.sideArch;

  // main wall with the three arches
  k.add(archWallGeometry(24.2, G.wallHeight, 0.5, [
    { x: 0, w: G.centerArch.w, h: G.centerArch.h },
    { x: -side.x, w: side.w, h: side.h }, { x: side.x, w: side.w, h: side.h },
  ], true), PLASTER, [0, 0, gateZ]);
  // raised gate block between the towers
  k.box(G.blockHalf * 2, G.blockHeight - G.wallHeight, 0.7, PLASTER, [0, (G.blockHeight + G.wallHeight) / 2, gateZ + 0.05]);
  k.box(G.blockHalf * 2, 0.16, 0.86, TRIM, [0, G.wallHeight + 0.05, gateZ + 0.07]);
  crenelRow(k, -G.blockHalf + 0.5, G.blockHalf - 0.5, G.blockHeight, gateZ + 0.1);
  // timber poles projecting from the upper wall
  [-4.2, -1.4, 1.4, 4.2].forEach(x => k.beam([x, G.blockHeight - 0.5, gateZ], [x, G.blockHeight - 0.5, gateZ + 0.95], 0.06, WOOD_DARK, 6));

  // carved gypsum frames (alfiz) around the arches
  k.add(archWallGeometry(4.56, 6.2, 0.14, [{ x: 0, w: G.centerArch.w, h: G.centerArch.h }], true), TRIM, [0, 0, front + 0.05]);
  k.add(archWallGeometry(4.9, 6.42, 0.08, [{ x: 0, w: 4.56, h: 6.6 }], false), CARVE, [0, 0, front + 0.01]);
  [-1, 1].forEach(s => {
    k.add(archWallGeometry(1.9, 4.5, 0.12, [{ x: 0, w: side.w, h: side.h }], true), TRIM, [s * side.x, 0, front + 0.03]);
    // rosettes in the spandrels of the main arch
    k.cyl(0.26, 0.26, 0.05, CARVE, [s * 1.62, 5.5, front + 0.13], [Math.PI / 2, 0, 0], 8);
    k.cyl(0.13, 0.13, 0.07, TRIM, [s * 1.62, 5.5, front + 0.14], [Math.PI / 2, 0, 0], 8);
    k.cyl(0.13, 0.13, 0.05, CARVE, [s * side.x, 4.18, front + 0.1], [Math.PI / 2, 0, 0], 8);
    // stone bases on the piers
    k.box(0.5, 0.5, 0.66, PLASTER_DEEP, [s * G.pierX, 0.25, gateZ]);
    k.box(0.5, 0.5, 0.66, PLASTER_DEEP, [s * 4.02, 0.25, gateZ]);
    lanternCage(k, [s * G.pierX, 3.55, front + 0.42]);
    lanternCage(k, [s * 4.6, 3.3, front + 0.36]);
  });
  carvedBand(k, -2.2, 2.2, 6.62, front + 0.02);
  // festival plaque over the gate (the Arabic line is drawn by the UI layer in captures)
  k.box(6.4, 0.92, 0.14, '#F4E3BE', [0, 7.72, gateZ + 0.46]);
  k.box(6.6, 0.1, 0.18, WOOD, [0, 8.22, gateZ + 0.46]);
  k.box(6.6, 0.1, 0.18, WOOD, [0, 7.22, gateZ + 0.46]);
  [-1, 1].forEach(s => k.box(0.1, 1.0, 0.18, WOOD, [s * 3.25, 7.72, gateZ + 0.46]));

  // corner towers
  [-1, 1].forEach(s => {
    const x = s * G.towerX, z = gateZ + 0.4;
    k.add(facet(new THREE.CylinderGeometry(0.98, 1.16, G.towerHeight, 4, 1)), PLASTER, [x, G.towerHeight / 2, z], [0, Math.PI / 4, 0]);
    k.box(1.56, 0.18, 1.56, TRIM, [x, G.towerHeight - 0.9, z]);
    [-0.52, 0, 0.52].forEach(dx => { merlon(k, x + dx, G.towerHeight, z + 0.55, 0.8); merlon(k, x + dx, G.towerHeight, z - 0.55, 0.8); });
    balcony(k, [x, 6.4, z + 0.74]);
    carvedBand(k, x - 0.62, x + 0.62, 5.5, z + 0.8);
    k.box(0.5, 0.9, 0.06, WOOD_DARK, [x, 2.6, z + 0.8]);
    k.box(0.66, 0.08, 0.1, TRIM, [x, 3.1, z + 0.8]);
  });

  // side wings
  [-1, 1].forEach(s => {
    crenelRow(k, s * 8.3, s * 11.8, G.wallHeight, gateZ, 0.88, 0.85);
    carvedBand(k, Math.min(s * 7.7, s * 12), Math.max(s * 7.7, s * 12), 5.6, front + 0.02);
  });
  shutterWindow(k, [9.9, 1.5, front + 0.02]);
  shutterWindow(k, [9.9, 3.75, front + 0.02], 0.9, 1.1);
  // right wing: rooftop terrace rail with festival drapes
  for (let i = 0; i < 6; i++) k.box(0.07, 0.9, 0.07, IRON, [8.2 + i * 0.72, G.wallHeight + 1.2, gateZ - 0.6]);
  k.box(3.8, 0.06, 0.07, IRON, [10, G.wallHeight + 1.64, gateZ - 0.6]);
  for (let i = 0; i < 5; i++) k.box(0.52, 1.5 - (i % 2) * 0.3, 0.05, i % 2 ? '#8E2A2A' : '#7A1F24', [8.56 + i * 0.72, G.wallHeight + 0.95 + (i % 2) * 0.15, gateZ - 0.52], [0.06, 0, (i % 2 ? 1 : -1) * 0.05]);

  // festival screen on a dark plinth, framed with the palm-leaf pattern
  const S = G.screen;
  k.at([S.x, 0, gateZ + S.z], 0.16, () => {
    k.box(S.w + 1.3, S.y, 1.2, '#26262B', [0, S.y / 2, 0]);
    k.box(S.w + 0.7, S.h + 0.5, 0.3, '#ECE6D6', [0, S.y + S.h / 2 + 0.1, -0.05]);
    k.box(S.w, S.h, 0.06, '#1A1512', [0, S.y + S.h / 2 + 0.1, 0.11]);
    // diamond border
    for (let i = 0; i < 12; i++) [-1, 1].forEach(s => k.box(0.16, 0.16, 0.03, '#3A3A40', [s * (S.w / 2 + 0.18), S.y + 0.42 + i * (S.h - 0.5) / 11, 0.11], [0, 0, Math.PI / 4]));
    // four-leaf festival emblems on the top corners
    [-1, 1].forEach(s => k.at([s * (S.w / 2 + 0.2), S.y + S.h + 0.35, 0.16], 0, () => {
      // (drawn large, like the cut-out flowers on the festival screens)
      for (let i = 0; i < 4; i++) {
        const a = Math.PI / 4 + i * Math.PI / 2, p: V3 = [Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0];
        k.add(new THREE.SphereGeometry(0.42, 12, 8), '#FBFAF4', p, [0, 0, a], [1, 0.52, 0.14]);
        k.add(new THREE.SphereGeometry(0.27, 10, 7), '#3A3A40', [p[0], p[1], 0.04], [0, 0, a], [1, 0.42, 0.12]);
      }
    }));
  });
}

/** Unlit warm elements: lantern glass, lit windows and a string of bulbs along the battlements. */
export function addFestivalGlow(k: Kit, gateZ: number) {
  const G = FESTIVAL_GATE, front = gateZ + 0.25, warm = '#FFD58A', bulb = '#FFE7B0';
  [-1, 1].forEach(s => {
    k.box(0.2, 0.32, 0.2, warm, [s * G.pierX, 3.54, front + 0.42]);
    k.box(0.2, 0.32, 0.2, warm, [s * 4.6, 3.29, front + 0.36]);
    // warm light inside the tower balconies
    k.box(0.9, 1.0, 0.02, '#F2B25C', [s * G.towerX, 6.98, gateZ + 1.2]);
  });
  // bulbs strung along the gate block and sagging out to the towers
  for (let i = 0; i <= 22; i++) {
    const x = -G.blockHalf + 0.3 + i * (G.blockHalf * 2 - 0.6) / 22;
    k.sphere(0.07, bulb, [x, G.blockHeight - 0.12 - Math.abs(Math.sin(i * Math.PI / 5.5)) * 0.22, gateZ + 0.5], 1, 6);
  }
  [-1, 1].forEach(s => {
    for (let i = 0; i <= 10; i++) {
      const t = i / 10, x = s * (7.9 + t * 4);
      k.sphere(0.06, bulb, [x, G.wallHeight - 0.15 - Math.sin(t * Math.PI) * 0.3, gateZ + 0.34], 1, 6);
    }
  });
}

/** Screen artwork: warm gradient with a date-cluster motif, generated offline (no image asset). */
export function festivalScreenTexture() {
  const w = 64, h = 96, data = new Uint8Array(w * h * 4);
  const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const t = y / (h - 1); // 0 = bottom row of the texture
    let c = mix([120, 62, 20], [226, 160, 52], Math.min(1, t * 1.25));
    // dates heaped along the bottom third
    if (t < 0.38) {
      const gx = (x + (Math.floor(y / 7) % 2) * 4) % 8 - 4, gy = y % 7 - 3.5;
      if ((gx * gx) / 9 + (gy * gy) / 7 < 1) c = (Math.floor(x / 8) + Math.floor(y / 7)) % 3 === 0 ? [92, 38, 16] : [142, 66, 24];
      if (gx * gx + (gy - 1.2) * (gy - 1.2) < 1.3) c = [214, 150, 78];
    }
    // bright title band
    const band = Math.abs(t - 0.62);
    if (band < 0.035 && x > 10 && x < 54 && (Math.floor((x - 10) / 6) % 4 !== 3 || band < 0.012)) c = [255, 246, 226];
    if (Math.abs(t - 0.74) < 0.014 && x > 18 && x < 46) c = [255, 236, 200];
    const i = (y * w + x) * 4;
    data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/** Plaza furniture positions, shared with the collision layout. */
export const FESTIVAL_PLAZA = {
  basket: { x: 7.4, z: 21.6, r: 1.55 },
  pavilion: { x: -7.6, z: 22.2, w: 3.6, d: 3.0 },
  lamps: [[-4.6, 19.6], [4.6, 19.6], [-4.6, 25.2], [4.6, 25.2]] as [number, number][],
  performers: [[8.3, 15.3, -0.35], [9.5, 15.0, 0], [10.7, 15.3, 0.35]] as [number, number, number][],
} as const;

/** Open plaza in front of the gate: paving, the giant date basket, a palm-thatch arish and lamp posts. */
export function addFestivalPlaza(k: Kit) {
  const P = FESTIVAL_PLAZA;
  // stamped paving with a darker border and a carpet strip leading to the gate
  const slab = (w: number, d: number, color: string, x: number, y: number, z: number) => {
    const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); k.add(g, color, [x, y, z]);
  };
  slab(24, 14.4, '#D9C6A2', 0, 0.012, 20.4);
  slab(20.6, 11.4, '#E3D2B0', 0, 0.016, 20.4);
  for (let i = 0; i < 6; i++) slab(20.6, 0.06, '#CDB88F', 0, 0.02, 15.6 + i * 1.9);
  for (let i = 0; i < 9; i++) slab(0.06, 11.4, '#CDB88F', -8.8 + i * 2.2, 0.02, 20.4);

  // giant date basket sculpture
  k.at([P.basket.x, 0, P.basket.z], 0, () => {
    k.cyl(1.7, 1.7, 0.34, '#2B2B31', [0, 0.17, 0], [0, 0, 0], 24);
    k.cyl(1.5, 1.22, 1.0, '#B98E55', [0, 0.84, 0], [0, 0, 0], 24);
    for (let ring = 0; ring < 4; ring++) for (let i = 0; i < 18; i++) {
      const a = (i + (ring % 2) * 0.5) * Math.PI * 2 / 18, r = 1.25 + ring * 0.075;
      k.box(0.36, 0.14, 0.08, (i + ring) % 2 ? '#D4AE72' : '#A67C46', [Math.sin(a) * r, 0.46 + ring * 0.25, Math.cos(a) * r], [0, a, 0]);
    }
    k.add(new THREE.TorusGeometry(1.5, 0.08, 6, 24), '#8E6A3C', [0, 1.36, 0], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4, r = i === 0 ? 0 : 0.55 + (i % 3) * 0.28;
      k.add(new THREE.SphereGeometry(0.34, 10, 8), i % 3 === 0 ? '#4A1F12' : i % 3 === 1 ? '#6B2E16' : '#3A1810', [Math.sin(a) * r, 1.5 + (i % 2) * 0.16 + (i === 0 ? 0.3 : 0), Math.cos(a) * r], [0.5, a, 0.3], [1, 1.75, 1]);
    }
  });

  // palm-thatch arish with a pointed front arch
  k.at([P.pavilion.x, 0, P.pavilion.z], 0.5, () => {
    const w = P.pavilion.w, d = P.pavilion.d;
    k.box(w + 0.5, 0.2, d + 0.5, '#D8C39A', [0, 0.1, 0]);
    [-1, 1].forEach(a => [-1, 1].forEach(b => k.box(0.3, 3.0, 0.3, PLASTER, [a * w / 2, 1.7, b * d / 2])));
    k.add(archWallGeometry(w, 3.2, 0.24, [{ x: 0, w: w - 0.9, h: 2.75 }], true), PLASTER, [0, 0.2, d / 2]);
    k.box(w + 0.1, 0.5, d + 0.1, PLASTER_DEEP, [0, 3.45, 0]);
    k.box(w + 0.9, 0.22, d + 0.9, '#A98A52', [0, 3.8, 0]);
    k.box(w + 0.5, 0.2, d + 0.5, '#BFA066', [0, 4.0, 0]);
    for (let i = 0; i < 14; i++) k.box(0.22, 0.34, 0.06, i % 2 ? '#A98A52' : '#C4A66C', [-w / 2 - 0.3 + i * (w + 0.6) / 13, 3.6, d / 2 + 0.44], [0.3, 0, (i % 3 - 1) * 0.08]);
    k.box(w - 0.2, 1.0, 0.16, '#7A1F24', [0, 0.7, -d / 2]);
    k.box(1.5, 0.5, 0.7, WOOD, [0, 0.45, -0.5]);
    lanternCage(k, [0, 2.75, d / 2 + 0.36]);
  });

  // lamp posts
  P.lamps.forEach(([x, z]) => {
    k.cyl(0.07, 0.1, 4.6, '#3A332C', [x, 2.3, z], [0, 0, 0], 8);
    k.cyl(0.2, 0.24, 0.3, '#3A332C', [x, 0.15, z], [0, 0, 0], 8);
    k.box(0.5, 0.06, 0.5, '#3A332C', [x, 4.62, z]);
    k.add(new THREE.ConeGeometry(0.34, 0.26, 4), '#3A332C', [x, 4.9, z], [0, Math.PI / 4, 0]);
  });
}

export function addFestivalPlazaGlow(k: Kit, gateZ: number) {
  const P = FESTIVAL_PLAZA, bulb = '#FFE7B0';
  P.lamps.forEach(([x, z]) => k.box(0.3, 0.34, 0.3, '#FFDFA0', [x, 4.42, z]));
  // strings of bulbs from the towers out over the plaza, and across between the lamp posts
  const strand = (a: V3, b: V3, sag: number, n: number) => {
    for (let i = 1; i < n; i++) {
      const t = i / n;
      k.sphere(0.06, bulb, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t], 1, 6);
    }
  };
  const top = FESTIVAL_GATE.towerHeight - 1.2;
  [-1, 1].forEach(s => {
    strand([s * FESTIVAL_GATE.towerX, top, gateZ + 1.2], [s * 4.6, 4.6, 19.6], 0.7, 16);
    strand([s * 4.6, 4.6, 19.6], [s * 4.6, 4.6, 25.2], 0.6, 14);
  });
  strand([-4.6, 4.6, 19.6], [4.6, 4.6, 19.6], 0.8, 20);
  strand([-4.6, 4.6, 25.2], [4.6, 4.6, 25.2], 0.8, 20);
  // lantern in the arish
  const a = 0.5, px = FESTIVAL_PLAZA.pavilion.x, pz = FESTIVAL_PLAZA.pavilion.z, lz = FESTIVAL_PLAZA.pavilion.d / 2 + 0.36;
  k.box(0.2, 0.32, 0.2, '#FFD58A', [px + Math.sin(a) * lz, 2.74, pz + Math.cos(a) * lz]);
}
