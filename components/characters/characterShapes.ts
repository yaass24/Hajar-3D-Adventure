import * as THREE from 'three';
import { cached } from './characterKit';

/**
 * Smooth shared shapes of the HAJAR character design system (Update 1).
 *
 * Saud is the master: a round, soft head, garments that fall as one continuous surface
 * (lathe-turned robes with gentle folds instead of boxes), sleeves as tapered tubes with
 * rounded joints, ghutra drapes that wrap around the head as cloth shells. Every human
 * character uses these shapes, so proportions and surface quality match across the cast.
 */

/* ---------------- head ---------------- */

/** Head ellipsoid radii and centre (head-group units). */
export const HEAD = { rx: 0.4, ry: 0.32, rz: 0.335, cy: 0.32 };

/** Round chibi head: ellipsoid with slightly fuller cheeks and a softly flattened face. */
export function headGeometry() {
  return cached('head-v8', () => {
    const g = new THREE.SphereGeometry(1, 44, 32);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      // fuller cheeks / jaw below the eye line, slightly narrower crown
      const cheek = y < 0.1 ? 1 + 0.07 * Math.min(1, (0.1 - y) / 0.6) * (1 - Math.abs(y + 0.35)) : 1 - 0.03 * (y - 0.1);
      x *= cheek;
      // flatten the face a little so features sit on a calm surface
      if (z > 0.55) z = 0.55 + (z - 0.55) * 0.72;
      p.setXYZ(i, x * HEAD.rx, y * HEAD.ry, z * HEAD.rz);
    }
    g.translate(0, HEAD.cy, 0);
    g.computeVertexNormals();
    return g;
  });
}

/** Depth of the face surface at (x, y) measured from the head centre, for placing features on it. */
export function faceZ(x: number, y: number) {
  const k = 1 - (x / HEAD.rx) ** 2 - (y / HEAD.ry) ** 2;
  const z = Math.sqrt(Math.max(0.02, k));
  const flat = z > 0.55 ? 0.55 + (z - 0.55) * 0.72 : z;
  return flat * HEAD.rz;
}

/** Yaw that turns a face feature to follow the head's curve. */
export const faceYaw = (x: number) => Math.atan2(x, HEAD.rz) * 0.85;

/* ---------------- turned garments ---------------- */

export interface LatheOpts {
  /** Front opening (radians each side of +z), for open robes (bisht, vest, ghutra). */
  gap?: number;
  /** Depth / width ratio. */
  zScale?: number;
  /** Soft vertical folds below `below` (profile y), `count` around, `amp` metres. */
  folds?: { count: number; amp: number; below: number };
  segments?: number;
}

/** Turn a profile [radius, y] (bottom to top) into a soft garment surface. */
export function latheGeometry(key: string, profile: [number, number][], o: LatheOpts = {}) {
  return cached(`lathe:${key}`, () => {
    const pts = profile.map(([r, y]) => new THREE.Vector2(Math.max(0.0001, r), y));
    const gap = o.gap ?? 0;
    const g = new THREE.LatheGeometry(pts, o.segments ?? 40, gap, Math.PI * 2 - gap * 2);
    const p = g.getAttribute('position');
    const zs = o.zScale ?? 1;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), z = p.getZ(i);
      const y = p.getY(i);
      if (o.folds) {
        const r = Math.hypot(x, z);
        if (r > 0.01) {
          const phi = Math.atan2(x, z);
          const w = Math.max(0, Math.min(1, (o.folds.below - y) / o.folds.below));
          const k = (r + o.folds.amp * Math.sin(phi * o.folds.count) * w) / r;
          x *= k; z *= k;
        }
      }
      p.setXYZ(i, x, y, z * zs);
    }
    g.computeVertexNormals();
    return g;
  });
}

/** Thin band following the front edge of an open lathe garment (gold bisht borders, vest trim). */
export function edgeBand(key: string, profile: [number, number][], gap: number, width: number, side: 1 | -1, o: LatheOpts = {}) {
  return cached(`edge:${key}:${side}`, () => {
    const pts = profile.map(([r, y]) => new THREE.Vector2(r + 0.006, y));
    const start = side === 1 ? gap : Math.PI * 2 - gap - width;
    const g = new THREE.LatheGeometry(pts, 3, start, width);
    if (o.zScale) g.scale(1, 1, o.zScale);
    g.computeVertexNormals();
    return g;
  });
}

/** Open cloth shell around the head (ghutra / shemagh / scarf): wide at the bottom, open at the face. */
export function drapeShell(key: string, rTop: number, rBottom: number, height: number, gap: number, zScale: number, backDrop = 0, frontDrop = 0, foldAmp = 0.022) {
  return cached(`drape:${key}`, () => {
    const g = new THREE.CylinderGeometry(rTop, rBottom, height, 56, 16, true, gap, Math.PI * 2 - gap * 2);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      // soft cloth: the lower edge bows outward at the shoulders and back
      const k = (height / 2 - y) / height;
      const bow = 1 + Math.sin(k * Math.PI) * 0.05;
      // the cloth falls lower down the back in a soft V (as on the Saud sheet)
      const phi = Math.atan2(x, z);
      const back = (1 - Math.cos(phi)) / 2;
      // long tails at the two front edges (they fall over the shoulders onto the chest), V at the back
      const edge = Math.max(0, Math.min(1, 1 - (Math.abs(phi) - gap) / 0.55));
      const drop = backDrop * Math.pow(back, 2.2) * Math.pow(k, 1.6) + frontDrop * Math.pow(edge, 1.6) * Math.pow(k, 1.3);
      // irregular vertical folds that deepen towards the hem, plus a gently waving hem line
      const fold = 1 + (Math.sin(phi * 9) * 0.6 + Math.sin(phi * 17 + 1.3) * 0.4) * foldAmp * (0.25 + k);
      const hem = Math.sin(phi * 6 + 0.7) * 0.025 * Math.pow(k, 3);
      p.setXYZ(i, x * bow * fold, y - drop - hem, z * zScale * bow * fold);
    }
    g.translate(0, -height / 2, 0);
    g.computeVertexNormals();
    return g;
  });
}

/** Ghutra crown: a soft cloth dome with gentle wrinkles and a slight peak at the front (not a smooth shell). */
export function clothCapGeometry(key: string, rx: number, ry: number, rz: number, thetaLength = Math.PI * 0.56) {
  return cached(`clothcap:${key}`, () => {
    const g = new THREE.SphereGeometry(1, 48, 22, 0, Math.PI * 2, 0, thetaLength);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), phi = Math.atan2(x, z);
      const wr = 1 + (Math.sin(phi * 7 + y * 6) * 0.5 + Math.sin(phi * 13 - y * 4) * 0.5) * 0.018 * (1 - y);
      const peak = z > 0 ? Math.pow(Math.max(0, z), 3) * Math.max(0, y - 0.55) * 0.35 : 0;
      p.setXYZ(i, x * rx * wr, (y + peak) * ry, z * rz * wr);
    }
    g.computeVertexNormals();
    return g;
  });
}

/** Dome cap over the crown (ghutra top, kufi, scarf). */
export function domeGeometry(key: string, rx: number, ry: number, rz: number, thetaLength = Math.PI * 0.5) {
  return cached(`dome:${key}`, () => {
    const g = new THREE.SphereGeometry(1, 36, 18, 0, Math.PI * 2, 0, thetaLength);
    g.scale(rx, ry, rz);
    g.computeVertexNormals();
    return g;
  });
}

/* ---------------- limbs ---------------- */

/** Tapered sleeve / limb tube with rounded ends (top at y = 0, hanging down). */
export function tubeGeometry(key: string, rTop: number, rBottom: number, len: number) {
  return cached(`tube:${key}`, () => {
    const prof: [number, number][] = [];
    const n = 6;
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI / 2; prof.push([rBottom * Math.sin(a), -len + rBottom * (1 - Math.cos(a))]); }
    for (let i = n; i >= 0; i--) { const a = (i / n) * Math.PI / 2; prof.push([rTop * Math.sin(a), -rTop * (1 - Math.cos(a))]); }
    const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 20);
    g.computeVertexNormals();
    return g;
  });
}

/** Rounded foot / shoe (front at +z). */
export function footGeometry(key: string, w: number, h: number, l: number) {
  return cached(`foot:${key}`, () => {
    const g = new THREE.SphereGeometry(1, 20, 12);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      // flat sole, rounder toe, slimmer heel
      p.setXYZ(i, x * w * (z > 0 ? 1 : 0.85), Math.max(y, -0.55) * h, z * l);
    }
    g.computeVertexNormals();
    return g;
  });
}

/** Bend a flat face piece (beard, mustache) around the face so it hugs the jaw. */
export function wrapToFace(g: THREE.BufferGeometry, radius: number) {
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    p.setZ(i, p.getZ(i) - (radius - Math.sqrt(Math.max(0, radius * radius - x * x))));
  }
  g.computeVertexNormals();
  return g;
}
