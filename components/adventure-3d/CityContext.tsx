import React, { useRef } from 'react';
import * as THREE from 'three';
import { Kit, Merged, archWallGeometry, useMerged, type V3 } from './Architecture';
import { ScatteredModel, type Placement } from '@/components/assets/AssetComponents';
import { MODELS } from '@/assets/models';
import { RealCars, randomPaint, type CarPlacement } from './RealCars';

/**
 * Hofuf / Al-Ahsa town context around a landmark so stages never sit in an empty desert:
 * asphalt streets with kerbs, lane markings and street lights, palm-lined pavements, parked cars,
 * and blocks of varied traditional and modern Hasawi houses (different heights, plaster tones,
 * doors, shutters, wooden balconies, roof parapets, water tanks and AC units). Everything is one
 * merged mesh plus one instanced palm draw, so it stays light on phones.
 */

type Rect = { x0: number; x1: number; z0: number; z1: number };
export type CityOptions = {
  /** The landmark's own ground (kept clear). */
  site: Rect;
  /** Width of the ring road. */
  road?: number;
  /** Blocks left out for a neighbour landmark (e.g. Ibrahim Palace beside Al-Qaisariya). */
  reserve?: Rect[];
  /** Ring of palm farms instead of houses on these sides. */
  farms?: ('n' | 's' | 'e' | 'w')[];
  seed?: number;
  /** Optional sides without a street (e.g. a stage entrance plaza). */
  noRoad?: ('n' | 's' | 'e' | 'w')[];
  /** ground-floor shop awnings on houses (off where the shops belong inside a souk) */
  shops?: boolean;
  /** lanes kept free of parked cars (e.g. the city bus route) */
  noCars?: Rect[];
  /** Areas kept free of street lights and palms (e.g. a camera path). */
  clear?: Rect[];
};

const PLASTERS = ['#E9DFCC', '#E3D3B6', '#EFE7D8', '#D9C6A3', '#E6D8BF', '#F2ECE0', '#D8CBB4', '#E0CDA9'];
const DOORS = ['#6A4A2E', '#4F6B5A', '#3F5F7A', '#7A3E2E', '#5C4632', '#2F4A45'];
const CARS = ['#F2F2F0', '#C8CCD0', '#2B2E33', '#8D1F24', '#1F3D66', '#B8A27A', '#E8E4DA', '#4B5A3A'];

const rng = (seed: number) => { let s = seed * 9301 + 49297; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; };
const inside = (x: number, z: number, r: Rect, m = 0) => x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m;

/** One Hasawi house: varied footprint/height, door, shuttered windows, parapet, roof clutter. */
let HOUSE_SHOPS = true;
function house(k: Kit, x: number, z: number, w: number, d: number, face: number, r: () => number) {
  const floors = 1 + Math.floor(r() * 3), fh = 3.3, h = floors * fh;
  const tone = PLASTERS[Math.floor(r() * PLASTERS.length)], door = DOORS[Math.floor(r() * DOORS.length)];
  k.at([x, 0, z], face, () => {
    k.box(w, h, d, tone, [0, h / 2, 0]);
    // plinth and floor bands
    k.box(w + 0.06, 0.45, d + 0.06, '#BFAE8F', [0, 0.22, 0]);
    for (let f = 1; f < floors; f++) k.box(w + 0.08, 0.14, d + 0.08, '#CDBB98', [0, f * fh, 0]);
    // crenellated or stepped parapet
    const style = r();
    const n = Math.max(3, Math.round(w / 0.8));
    if (style < 0.5) for (let i = 0; i < n; i++) k.box(0.3, 0.32, 0.22, tone, [-w / 2 + (i + 0.5) * w / n, h + 0.2, d / 2 - 0.1], [0, 0, Math.PI / 4]);
    else k.box(w, 0.5, 0.2, tone, [0, h + 0.25, d / 2 - 0.1]);
    // door (arched for older houses)
    const dx = (r() - 0.5) * (w - 1.6);
    if (r() < 0.5) k.add(archWallGeometry(1.4, 2.4, 0.08, [{ x: 0, w: 1.1, h: 2.3 }]), tone, [dx, 0, d / 2 + 0.01]);
    k.box(1.05, 2.15, 0.06, door, [dx, 1.08, d / 2 + 0.02]);
    // windows with timber shutters per floor
    for (let f = 0; f < floors; f++) {
      const cols = Math.max(1, Math.floor(w / 2.2));
      for (let c = 0; c < cols; c++) {
        const wx = -w / 2 + (c + 0.5) * w / cols;
        if (f === 0 && Math.abs(wx - dx) < 1.1) continue;
        const wy = f * fh + 1.9;
        k.box(0.85, 1.15, 0.05, '#2E2A26', [wx, wy, d / 2 + 0.02]);
        k.box(0.42, 1.12, 0.06, door, [wx - 0.22, wy, d / 2 + 0.04]);
        k.box(0.42, 1.12, 0.06, door, [wx + 0.22, wy, d / 2 + 0.04]);
        k.box(1.0, 0.1, 0.16, '#CDBB98', [wx, wy - 0.64, d / 2 + 0.06]);
      }
    }
    // wooden balcony (rowshan) on some upper floors
    if (floors > 1 && r() < 0.45) {
      const bx = (r() - 0.5) * (w - 2.4);
      k.box(1.9, 1.6, 0.6, '#7A5534', [bx, fh + 1.6, d / 2 + 0.32]);
      for (let i = 0; i < 6; i++) k.box(0.05, 1.3, 0.05, '#4A3220', [bx - 0.8 + i * 0.32, fh + 1.6, d / 2 + 0.64]);
      k.box(2.0, 0.12, 0.7, '#5A3D25', [bx, fh + 2.45, d / 2 + 0.32]);
    }
    // roof clutter: water tank, AC units, satellite-free minimalism
    if (r() < 0.7) k.cyl(0.5, 0.5, 1.1, r() < 0.5 ? '#E8E8E6' : '#3D6E9E', [(r() - 0.5) * (w - 1.2), h + 0.55, (r() - 0.5) * (d - 1.2)], [0, 0, 0], 12);
    if (r() < 0.6) k.box(0.8, 0.55, 0.5, '#D9D9D6', [(r() - 0.5) * (w - 1), h + 0.28, -d / 2 + 0.5]);
    if (r() < 0.5) k.box(0.7, 0.5, 0.35, '#CFCFCB', [w / 2 + 0.2, fh * 0.75, d / 4]);
    // ground-floor shop with awning on a third of the houses
    if (r() < 0.33 && HOUSE_SHOPS) {
      const col = ['#2F5E3E', '#7E2431', '#2F4F6B', '#9A6A2A'][Math.floor(r() * 4)];
      k.box(Math.min(w - 0.6, 3.4), 0.5, 0.06, col, [0, 2.9, d / 2 + 0.05]);
      k.box(Math.min(w - 0.4, 3.6), 0.06, 0.9, col, [0, 2.6, d / 2 + 0.45], [0.25, 0, 0]);
    }
  });
}

function car(k: Kit, x: number, z: number, rot: number, r: () => number) {
  const c = CARS[Math.floor(r() * CARS.length)], suv = r() < 0.45;
  k.at([x, 0, z], rot, () => {
    k.box(1.8, suv ? 0.85 : 0.7, 4.4, c, [0, suv ? 0.75 : 0.62, 0]);
    k.box(1.62, suv ? 0.7 : 0.55, suv ? 2.6 : 2.1, c, [0, suv ? 1.5 : 1.25, suv ? -0.2 : -0.1]);
    k.box(1.64, suv ? 0.56 : 0.44, suv ? 2.4 : 1.9, '#1E2328', [0, suv ? 1.5 : 1.26, suv ? -0.2 : -0.1]);
    [[-0.9, 1.35], [0.9, 1.35], [-0.9, -1.35], [0.9, -1.35]].forEach(([wx, wz]) => k.cyl(0.36, 0.36, 0.26, '#151515', [wx, 0.36, wz], [0, 0, Math.PI / 2], 12));
  });
}

function streetLight(k: Kit, x: number, z: number, rot: number) {
  k.at([x, 0, z], rot, () => {
    k.cyl(0.08, 0.11, 6, '#5E6266', [0, 3, 0], [0, 0, 0], 8);
    k.box(0.08, 0.08, 1.4, '#5E6266', [0, 5.95, 0.65]);
    k.box(0.32, 0.12, 0.55, '#3D4043', [0, 5.88, 1.3]);
  });
}

export function CityContext({ site, road = 8, reserve = [], farms = [], seed = 7, noRoad = [], clear = [], shops = true, noCars = [], far = 95 }: CityOptions & { far?: number }) {
  const ring: Rect = { x0: site.x0 - road - 3, x1: site.x1 + road + 3, z0: site.z0 - road - 3, z1: site.z1 + road + 3 };
  const palmsRef = useRef<Placement[]>([]);
  const carsRef = useRef<CarPlacement[]>([]);
  const g = useMerged((k: Kit) => {
    const r = rng(seed);
    HOUSE_SHOPS = shops;
    const palms: Placement[] = [];
    palmsRef.current = palms;
    const cars: CarPlacement[] = [];
    carsRef.current = cars;
    // paved town ground out to the horizon (no desert around the stage)
    const lot = (x0: number, x1: number, z0: number, z1: number, c: string, y = 0.006) => k.box(x1 - x0, 0.02, z1 - z0, c, [(x0 + x1) / 2, y, (z0 + z1) / 2]);
    const F = far;
    lot(-F, F, ring.z1, F, '#CFC5B2'); lot(-F, F, -F, ring.z0, '#CFC5B2');
    lot(-F, ring.x0, ring.z0, ring.z1, '#CFC5B2'); lot(ring.x1, F, ring.z0, ring.z1, '#CFC5B2');
    // the ring road: asphalt, kerbs, pavements, lane dashes
    const sides: { id: 'n' | 's' | 'e' | 'w'; a: V3; len: number; along: 'x' | 'z' }[] = [
      { id: 'n', a: [(site.x0 + site.x1) / 2, 0, site.z1 + 1.5 + road / 2], len: ring.x1 - ring.x0, along: 'x' },
      { id: 's', a: [(site.x0 + site.x1) / 2, 0, site.z0 - 1.5 - road / 2], len: ring.x1 - ring.x0, along: 'x' },
      { id: 'e', a: [site.x1 + 1.5 + road / 2, 0, (site.z0 + site.z1) / 2], len: ring.z1 - ring.z0, along: 'z' },
      { id: 'w', a: [site.x0 - 1.5 - road / 2, 0, (site.z0 + site.z1) / 2], len: ring.z1 - ring.z0, along: 'z' },
    ];
    sides.forEach(sd => {
      if (noRoad.includes(sd.id)) return;
      const [cx, , cz] = sd.a, X = sd.along === 'x';
      const L = sd.len + 2 * 0, Wd = road;
      k.box(X ? L : Wd, 0.04, X ? Wd : L, '#3A3C3F', [cx, 0.02, cz]);
      // kerbs + pavements both sides
      [-1, 1].forEach(s => {
        const off = s * (Wd / 2 + 0.12);
        k.box(X ? L : 0.25, 0.16, X ? 0.25 : L, '#D8D5CF', [cx + (X ? 0 : off), 0.08, cz + (X ? off : 0)]);
        const po = s * (Wd / 2 + 1.5);
        k.box(X ? L : 2.6, 0.12, X ? 2.6 : L, '#BDB6A8', [cx + (X ? 0 : po), 0.06, cz + (X ? po : 0)]);
        // street lights and palms along the outer pavement
        for (let t = -L / 2 + 4; t < L / 2 - 2; t += 11) {
          const px = cx + (X ? t : po), pz = cz + (X ? po : t);
          if (inside(px, pz, site, 0.5) || clear.some(c => inside(px, pz, c))) continue;
          if (((t / 11) | 0) % 2 === 0) streetLight(k, px, pz, X ? (s > 0 ? Math.PI : 0) : (s > 0 ? -Math.PI / 2 : Math.PI / 2));
          else palms.push({ x: px, z: pz, rot: r() * 6, scale: 0.55 + r() * 0.2 });
        }
      });
      for (let t = -L / 2 + 1; t < L / 2; t += 4) k.box(X ? 2 : 0.15, 0.045, X ? 0.15 : 2, '#E8E2C8', [cx + (X ? t : 0), 0.025, cz + (X ? 0 : t)]);
      // a few parked cars along the kerb
      for (let t = -L / 2 + 6; t < L / 2 - 6; t += 7 + r() * 9) {
        if (r() < 0.45) continue;
        const o = (Wd / 2 - 1.2) * (r() < 0.5 ? 1 : -1);
        const kr = r();
        if (noCars.some(c => inside(cx + (X ? t : o), cz + (X ? o : t), c, 1.2))) continue;
        cars.push({ x: cx + (X ? t : o), z: cz + (X ? o : t), rot: (X ? 0 : Math.PI / 2) + (r() < 0.5 ? Math.PI : 0), kind: kr < 0.45 ? 'sedan' : kr < 0.85 ? 'suv' : 'pickup', color: randomPaint(r) });
      }
    });
    // blocks of houses (or palm farms) beyond the road, rows facing the street, never repeating
    const blocks: { id: 'n' | 's' | 'e' | 'w'; z0: number; z1: number; x0: number; x1: number; face: number }[] = [
      { id: 'n', x0: ring.x0 - 10, x1: ring.x1 + 10, z0: ring.z1 + 0.5, z1: ring.z1 + 26, face: Math.PI },
      { id: 's', x0: ring.x0 - 10, x1: ring.x1 + 10, z0: ring.z0 - 26, z1: ring.z0 - 0.5, face: 0 },
      { id: 'e', x0: ring.x1 + 0.5, x1: ring.x1 + 26, z0: ring.z0, z1: ring.z1, face: -Math.PI / 2 },
      { id: 'w', x0: ring.x0 - 26, x1: ring.x0 - 0.5, z0: ring.z0, z1: ring.z1, face: Math.PI / 2 },
    ];
    blocks.forEach(b => {
      const along = b.id === 'n' || b.id === 's';
      if (farms.includes(b.id)) {
        // palm farm with a low mud wall facing the road
        for (let x = b.x0 + 2; x < b.x1; x += 4.2) for (let z = b.z0 + 2; z < b.z1; z += 4.2) {
          if (reserve.some(rv => inside(x, z, rv, 2))) continue;
          palms.push({ x: x + (r() - 0.5) * 1.6, z: z + (r() - 0.5) * 1.6, rot: r() * 6, scale: 0.75 + r() * 0.35 });
        }
        const wallZ = along ? (b.id === 'n' ? b.z0 + 0.4 : b.z1 - 0.4) : 0, wallX = !along ? (b.id === 'e' ? b.x0 + 0.4 : b.x1 - 0.4) : 0;
        k.box(along ? b.x1 - b.x0 : 0.4, 1.4, along ? 0.4 : b.z1 - b.z0, '#C9AE84', [along ? (b.x0 + b.x1) / 2 : wallX, 0.7, along ? wallZ : (b.z0 + b.z1) / 2]);
        return;
      }
      // two rows of houses: the street front and a back row (taller, peeking over)
      for (let row = 0; row < 2; row++) {
        let t = (along ? b.x0 : b.z0);
        const end = along ? b.x1 : b.z1;
        while (t < end - 4) {
          const w = 5 + r() * 5, d = 7 + r() * 4;
          const gap = r() < 0.18 ? 3.5 : 0.15; // occasional alley between houses
          const c = t + w / 2;
          const depthOff = 1 + row * 12 + d / 2;
          const x = along ? c : (b.id === 'e' ? b.x0 + depthOff : b.x1 - depthOff);
          const z = along ? (b.id === 'n' ? b.z0 + depthOff : b.z1 - depthOff) : c;
          if (!reserve.some(rv => inside(x, z, rv, 3)) && !inside(x, z, site, 2)) house(k, x, z, along ? w : d, along ? d : w, b.face, r);
          t += w + gap;
        }
      }
    });
  }, [site.x0, site.x1, site.z0, site.z1, road, seed, shops, far]);
  const palmModel = MODELS['oasis.palm-mature'];
  const palms = palmsRef.current;
  return <group>
    <Merged geometry={g} roughness={0.95} />
    <RealCars cars={carsRef.current} />
    {palms.length ? <ScatteredModel module={palmModel} placements={palms} height={7.5} wind={0.08} /> : null}
  </group>;
}

/**
 * Ibrahim Palace beside Al-Qaisariya (Al-Kut, Hofuf): thick mud-plaster curtain walls with round
 * corner towers and crenellations, the Al-Qubba mosque's large dome and its minaret rising inside.
 */
export function IbrahimPalaceNeighbour({ x, z, rot = 0 }: { x: number; z: number; rot?: number }) {
  const g = useMerged((k: Kit) => {
    const W = 34, D = 28, H = 7.5, tone = '#D9C39C', cap = '#E6D4B2';
    k.at([x, 0, z], rot, () => {
      ([[0, -D / 2, W, 0], [0, D / 2, W, 0], [-W / 2, 0, D, Math.PI / 2], [W / 2, 0, D, Math.PI / 2]] as const).forEach(([px, pz, len, ry]) => {
        k.box(len, H, 1.2, tone, [px, H / 2, pz], [0, ry, 0]);
        const n = Math.round(len / 1.1);
        for (let i = 0; i < n; i++) {
          const o = -len / 2 + (i + 0.5) * len / n;
          k.box(0.5, 0.7, 0.4, cap, ry ? [px, H + 0.3, pz + o] : [px + o, H + 0.3, pz], [0, ry, 0]);
        }
      });
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
        k.cyl(2.3, 2.7, H + 3, tone, [sx * W / 2, (H + 3) / 2, sz * D / 2], [0, 0, 0], 24);
        for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; k.box(0.5, 0.7, 0.4, cap, [sx * W / 2 + Math.cos(a) * 2.2, H + 3.3, sz * D / 2 + Math.sin(a) * 2.2], [0, -a, 0]); }
      });
      // gate in the long wall facing the souk
      k.add(archWallGeometry(5, H + 1.5, 1.6, [{ x: 0, w: 3, h: 5 }], true), cap, [0, 0, D / 2 - 0.2]);
      k.box(2.8, 4.4, 0.2, '#5C4128', [0, 2.2, D / 2 - 0.4]);
      // Al-Qubba mosque: drum + large dome, and the minaret
      k.cyl(5, 5, 4, cap, [-4, H + 1.8, -3], [0, 0, 0], 32);
      k.add(new THREE.SphereGeometry(5, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), '#EDE3CF', [-4, H + 3.8, -3], [0, 0, 0], [1, 0.95, 1]);
      k.cyl(1.2, 1.5, 14, tone, [7, 7, -6], [0, 0, 0], 16);
      k.cyl(1.7, 1.7, 0.5, cap, [7, 12.5, -6], [0, 0, 0], 16);
      k.cyl(0.9, 1.1, 2.6, cap, [7, 15.3, -6], [0, 0, 0], 14);
      k.add(new THREE.ConeGeometry(1, 1.6, 14), cap, [7, 17.4, -6]);
    });
  }, [x, z, rot]);
  return <Merged geometry={g} roughness={1} />;
}
