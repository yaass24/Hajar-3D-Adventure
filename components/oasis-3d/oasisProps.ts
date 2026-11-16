import * as THREE from 'three';
import { Kit, archWallGeometry } from '@/components/adventure-3d/Architecture';

/**
 * Oasis set dressing modelled on photos of Al-Ahsa: an old two-storey mud farmhouse with arcades
 * standing among the palms, a spring pool (ain) with water gushing from a pipe, and ground cover.
 * Pure geometry so it can be previewed offline.
 */

export const OASIS_HOUSE = { x: -0.3, z: -8.4, w: 4.8, d: 3.2 } as const;
export const OASIS_SPRING = { x: -1.7, z: -3.3, r: 1.45 } as const;

const MUD = '#E6D6B4', MUD_DEEP = '#CDB98F', MUD_DARK = '#B59C70', TIMBER = '#6E4A2B';

/** Small deterministic generator (kept local so this file has no app imports). */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a * 1664525 + 1013904223) >>> 0;
    return a / 4294967296;
  };
}

export function addOasisHouse(k: Kit) {
  const { x, z, w, d } = OASIS_HOUSE;
  k.at([x, 0, z], 0, () => {
    const four = [-1.65, -0.55, 0.55, 1.65];
    // ground floor: arcade on the front, solid behind
    k.box(w + 0.5, 0.16, d + 0.5, MUD_DEEP, [0, 0.08, 0]);
    k.add(archWallGeometry(w, 2.6, 0.3, four.map(ox => ({ x: ox, w: 0.82, h: 2.0 })), false), MUD, [0, 0.16, d / 2]);
    k.box(w, 2.6, 0.3, MUD, [0, 1.46, -d / 2]);
    [-1, 1].forEach(s => k.add(archWallGeometry(d, 2.6, 0.3, [{ x: -0.7, w: 0.8, h: 2.0 }, { x: 0.7, w: 0.8, h: 2.0 }], false), MUD, [s * w / 2, 0.16, 0], [0, Math.PI / 2, 0]));
    k.box(w - 0.3, 2.3, d - 0.3, '#5E4A34', [0, 1.3, -0.1]);
    k.box(w + 0.3, 0.2, d + 0.3, MUD_DEEP, [0, 2.86, 0]);
    // upper floor: a roofless arcade, weathered and partly fallen
    k.add(archWallGeometry(w, 2.1, 0.26, four.map(ox => ({ x: ox, w: 0.78, h: 1.6 })), false), MUD, [0, 2.96, d / 2 - 0.05]);
    k.add(archWallGeometry(d, 2.1, 0.26, [{ x: -0.7, w: 0.76, h: 1.6 }, { x: 0.7, w: 0.76, h: 1.6 }], false), MUD, [-w / 2 + 0.05, 2.96, 0], [0, Math.PI / 2, 0]);
    k.box(w * 0.55, 1.5, 0.26, MUD, [w * 0.2, 3.7, -d / 2 + 0.05]);
    k.box(0.26, 1.1, d * 0.5, MUD, [w / 2 - 0.05, 3.5, -d * 0.22]);
    // broken wall tops and patches where the plaster has fallen
    [[-1.9, 5.1, 0.7], [-0.6, 5.1, 0.5], [0.9, 5.1, 0.8], [2.0, 5.08, 0.4]].forEach(([ox, y, len]) => k.box(len, 0.14, 0.3, MUD_DEEP, [ox, y, d / 2 - 0.05]));
    [[-2.0, 0.9, 0.5, 0.7], [1.2, 0.6, 0.7, 0.5], [2.1, 1.9, 0.4, 0.5], [-0.3, 3.3, 0.5, 0.3]].forEach(([ox, y, pw, ph]) => k.box(pw, ph, 0.04, MUD_DARK, [ox, y, d / 2 + 0.16]));
    // rafters of the old floor, and timber poles through the walls
    for (let i = 0; i < 6; i++) k.beam([-w / 2 + 0.4 + i * 0.8, 2.72, -d / 2 + 0.2], [-w / 2 + 0.4 + i * 0.8, 2.72, d / 2 + 0.45], 0.05, TIMBER, 6);
    [-1.6, 0, 1.6].forEach(ox => k.beam([ox, 4.7, d / 2 - 0.2], [ox, 4.7, d / 2 + 0.6], 0.045, TIMBER, 6));
    // low annexe on the west side
    k.box(1.9, 1.7, 2.2, MUD, [-w / 2 - 1.05, 1.0, -0.3]);
    k.box(2.1, 0.14, 2.4, MUD_DEEP, [-w / 2 - 1.05, 1.92, -0.3]);
    k.box(0.7, 1.2, 0.06, '#4A3524', [-w / 2 - 1.05, 0.76, 0.82]);
  });
}

export function addOasisSpring(k: Kit) {
  const { x, z, r } = OASIS_SPRING, rand = rng(41);
  k.at([x, 0, z], 0, () => {
    const disc = (radius: number, color: string, y: number, ox = 0, oz = 0) => {
      const g = new THREE.CircleGeometry(radius, 26); g.rotateX(-Math.PI / 2); k.add(g, color, [ox, y, oz]);
    };
    disc(r + 1.5, '#8CA653', 0.006); disc(r + 0.9, '#7C9A48', 0.01, 0.2, -0.1);
    disc(r + 0.12, '#8B7A58', 0.05);
    disc(r, '#2E8E8A', 0.075); disc(r * 0.72, '#4FB3A4', 0.08, -0.1, 0.1); disc(r * 0.4, '#8FD8C4', 0.085, 0.05, -r * 0.5);
    // boulders round the rim
    for (let i = 0; i < 13; i++) {
      const a = i * Math.PI * 2 / 13 + rand() * 0.2, s = 0.24 + rand() * 0.2;
      k.add(new THREE.DodecahedronGeometry(s, 0), i % 3 ? '#B9AA8C' : '#A39478', [Math.sin(a) * (r + 0.12), s * 0.4, Math.cos(a) * (r + 0.12)], [rand() * 3, rand() * 3, 0], [1.2, 0.75, 1]);
    }
    // stone head with the pipe that feeds the pool
    k.box(1.0, 0.8, 0.6, '#C4B594', [0, 0.4, -r - 0.2]);
    k.box(1.14, 0.12, 0.72, '#A99977', [0, 0.84, -r - 0.2]);
    k.beam([0, 0.62, -r - 0.1], [0, 0.62, -r + 0.42], 0.09, '#3B3A36', 10);
    // reeds on the far bank
    for (let i = 0; i < 16; i++) {
      const a = 2.2 + rand() * 1.9, rr = r + 0.3 + rand() * 0.5, h = 0.5 + rand() * 0.5;
      k.add(new THREE.ConeGeometry(0.035, h, 4), i % 2 ? '#6E8E3C' : '#89A84A', [Math.sin(a) * rr, h / 2, Math.cos(a) * rr], [(rand() - 0.5) * 0.3, 0, (rand() - 0.5) * 0.3]);
    }
  });
}

/** White water: the jet from the pipe and the foam where it lands (unlit). */
export function addOasisSpringFoam(k: Kit) {
  const { x, z, r } = OASIS_SPRING;
  k.at([x, 0, z], 0, () => {
    for (let i = 0; i < 6; i++) {
      const t = i / 5;
      k.sphere(0.085 + t * 0.05, '#F2FBF8', [0, 0.62 - t * t * 0.5, -r + 0.45 + t * 0.42], [1, 1.3, 1.2], 7);
    }
    const g = new THREE.RingGeometry(0.16, 0.34, 18); g.rotateX(-Math.PI / 2); k.add(g, '#DDF4EE', [0, 0.095, -r + 0.9]);
    const g2 = new THREE.RingGeometry(0.5, 0.56, 22); g2.rotateX(-Math.PI / 2); k.add(g2, '#BFE6DC', [0, 0.092, -r + 0.9]);
  });
}

/**
 * Ground cover: soft green patches under the trees, grass tufts, wild flowers and stones.
 * `shade` are tree positions that get a patch; `clear` returns true where nothing may grow (paths, water).
 */
export function addOasisGreenery(k: Kit, shade: { x: number; z: number }[], clear: (x: number, z: number) => boolean) {
  const rand = rng(7);
  const greens = ['#8FA956', '#7F9C4C', '#9DB35F', '#86A050'];
  shade.forEach((p, i) => {
    const g = new THREE.CircleGeometry(1.5 + rand() * 1.3, 14); g.rotateX(-Math.PI / 2);
    k.add(g, greens[i % 4], [p.x + (rand() - 0.5) * 0.6, 0.004 + (i % 5) * 0.0012, p.z + (rand() - 0.5) * 0.6], [0, rand() * 3, 0], [1 + rand() * 0.4, 1, 1]);
  });
  for (let i = 0; i < 230; i++) {
    const x = -15 + rand() * 31, z = -28 + rand() * 37, kind = rand();
    if (clear(x, z)) continue;
    if (kind < 0.68) {
      const n = 3 + Math.floor(rand() * 3), tone = rand() > 0.5 ? '#7FA83C' : '#93B84A';
      for (let j = 0; j < n; j++) {
        const h = 0.22 + rand() * 0.3;
        k.add(new THREE.ConeGeometry(0.05, h, 3), j % 2 ? tone : '#6C9634', [x + (rand() - 0.5) * 0.22, h / 2, z + (rand() - 0.5) * 0.22], [(rand() - 0.5) * 0.7, rand() * 3, (rand() - 0.5) * 0.7]);
      }
    } else if (kind < 0.86) {
      const tone = ['#F2D24B', '#F4F0E6', '#E58A9E'][Math.floor(rand() * 3)];
      for (let j = 0; j < 3; j++) {
        const fx = x + (rand() - 0.5) * 0.3, fz = z + (rand() - 0.5) * 0.3, h = 0.14 + rand() * 0.12;
        k.add(new THREE.CylinderGeometry(0.008, 0.008, h, 3), '#6C9634', [fx, h / 2, fz]);
        k.add(new THREE.OctahedronGeometry(0.045, 0), tone, [fx, h + 0.02, fz]);
      }
    } else {
      const s = 0.14 + rand() * 0.22;
      k.add(new THREE.DodecahedronGeometry(s, 0), rand() > 0.5 ? '#B8A988' : '#A6977A', [x, s * 0.35, z], [rand() * 3, rand() * 3, 0], [1.2, 0.7, 1]);
    }
  }
}
