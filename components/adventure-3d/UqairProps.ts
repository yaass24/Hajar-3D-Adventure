import * as THREE from 'three';
import { Kit, V3, archPanelGeometry } from './Architecture';
import { merlon } from './FestivalGate';

/**
 * Uqair port details modelled on photos of the historic harbour: the round coastal watchtower
 * on its wide drum base, the customs house battlements and arched timber-grille windows,
 * and palm-thatch shades along the beach. Pure geometry so it can be previewed offline.
 */

const STONE = '#E4CFA8', STONE_DEEP = '#CDB68B', TIMBER = '#6A4628', DARK = '#3A2A1C';

export const UQAIR_TOWER = { x: -15.6, z: -15.2, scale: 1.15 } as const;

export function addUqairTower(k: Kit, origin: V3 = [UQAIR_TOWER.x, 0, UQAIR_TOWER.z], scale: number = UQAIR_TOWER.scale) {
  k.at(origin, 0.5, () => {
    const s = scale;
    k.cyl(3.0 * s, 3.15 * s, 1.9 * s, STONE, [0, 0.95 * s, 0], [0, 0, 0], 28);
    k.cyl(3.06 * s, 3.06 * s, 0.12 * s, STONE_DEEP, [0, 1.94 * s, 0], [0, 0, 0], 28);
    k.cyl(1.72 * s, 2.3 * s, 5.6 * s, STONE, [0, 4.7 * s, 0], [0, 0, 0], 28);
    k.cyl(1.78 * s, 1.78 * s, 0.14 * s, STONE_DEEP, [0, 7.5 * s, 0], [0, 0, 0], 28);
    // doorway and the small square openings that ring the tower
    k.box(0.8 * s, 1.3 * s, 0.1, DARK, [0, 0.65 * s, 3.1 * s]);
    k.box(1.0 * s, 0.12 * s, 0.16, STONE_DEEP, [0, 1.36 * s, 3.1 * s]);
    [[3.3, 2.16, 7], [4.6, 2.03, 8], [5.9, 1.9, 7], [6.9, 1.8, 8]].forEach(([y, r, n], row) => {
      for (let i = 0; i < n; i++) {
        const a = (i + row * 0.37) * Math.PI * 2 / n;
        k.box(0.14 * s, 0.14 * s, 0.1, DARK, [Math.sin(a) * r * s, y * s, Math.cos(a) * r * s], [0, a, 0]);
      }
    });
    for (let i = 0; i < 9; i++) { const a = i * Math.PI * 2 / 9; k.box(0.16 * s, 0.14 * s, 0.1, DARK, [Math.sin(a) * 3.08 * s, 1.1 * s, Math.cos(a) * 3.08 * s], [0, a, 0]); }
    // box machicolations and timber pegs near the top
    [0.6, 2.9, 4.6].forEach(a => k.box(0.5 * s, 0.9 * s, 0.4 * s, STONE, [Math.sin(a) * 1.95 * s, 6.6 * s, Math.cos(a) * 1.95 * s], [0, a, 0]));
    [1.7, 3.7, 5.6].forEach(a => k.beam([Math.sin(a) * 1.8 * s, 6.0 * s, Math.cos(a) * 1.8 * s], [Math.sin(a) * 2.7 * s, 6.0 * s, Math.cos(a) * 2.7 * s], 0.05 * s, TIMBER, 6));
  });
}

/** Arched opening with a timber grille, facing +z; sill at y=0. */
function grilleWindow(k: Kit, w = 0.72, h = 1.5) {
  k.add(archPanelGeometry(w + 0.2, h + 0.14, 0.05), '#F3E6C6', [0, -0.07, 0]);
  k.add(archPanelGeometry(w, h, 0.05), DARK, [0, 0, 0.02]);
  for (let i = 0; i < 4; i++) k.box(0.035, h - w / 2, 0.03, '#8A5E36', [-w / 2 + (i + 0.5) * w / 4, (h - w / 2) / 2, 0.06]);
  [0.3, 0.62].forEach(f => k.box(w - 0.06, 0.04, 0.035, '#8A5E36', [0, (h - w / 2) * f + 0.1, 0.065]));
}

/**
 * Dressing for the customs house (upper block spans x -7.5..-2.1, z -3.3..1.1, roof at y 6.29):
 * stepped battlements, pointed corner finials, grille windows on the plaza side and timber poles.
 */
export function addCustomsDetail(k: Kit) {
  const x0 = -7.5, x1 = -2.1, z0 = -3.3, z1 = 1.1, roof = 6.29;
  for (let i = 0; i < 7; i++) {
    const x = x0 + 0.42 + i * (x1 - x0 - 0.84) / 6;
    merlon(k, x, roof, z1 - 0.12, 0.8, STONE); merlon(k, x, roof, z0 + 0.12, 0.8, STONE);
  }
  [x0 + 0.12, x1 - 0.12].forEach(x => k.at([x, 0, 0], Math.PI / 2, () => {
    for (let i = 0; i < 5; i++) merlon(k, -(z0 + 0.9 + i * (z1 - z0 - 1.8) / 4), roof, 0, 0.8, STONE);
  }));
  [[x0, z0], [x0, z1], [x1, z0], [x1, z1]].forEach(([x, z]) => {
    k.box(0.5, 0.5, 0.5, STONE, [x + (x === x0 ? 0.2 : -0.2), roof + 0.25, z + (z === z0 ? 0.2 : -0.2)]);
    k.add(new THREE.ConeGeometry(0.36, 0.8, 4), STONE, [x + (x === x0 ? 0.2 : -0.2), roof + 0.9, z + (z === z0 ? 0.2 : -0.2)], [0, Math.PI / 4, 0]);
  });
  // plaza-facing (east) wall: a row of tall grille windows on the upper floor, like the reference
  k.at([x1 + 0.02, 0, 0], Math.PI / 2, () => {
    [-2.5, -1.35, -0.2].forEach(z => k.at([-z, 3.75, 0], 0, () => grilleWindow(k)));
    [-2.5, -1.35, -0.2].forEach(z => k.at([-z, 0.75, 0], 0, () => grilleWindow(k, 0.66, 1.3)));
    [-2.9, -1.9, -0.8, 0.3].forEach(z => k.beam([-z, 3.35, 0], [-z, 3.35, 0.7], 0.05, TIMBER, 6));
    k.box(4.2, 0.1, 0.06, '#F3E6C6', [0.95, 5.75, 0]);
  });
  // weathered base course
  k.box(x1 - x0 + 0.5, 0.5, 0.06, '#BFB39C', [(x0 + x1) / 2 + 0.1, 0.25, z1 + 0.2]);
}

/** Palm-thatch beach shades along the shore. */
export function addBeachShades(k: Kit, spots: [number, number][]) {
  spots.forEach(([x, z], i) => {
    k.cyl(0.06, 0.07, 2.1, TIMBER, [x, 1.05, z], [0, 0, 0], 6);
    k.add(new THREE.ConeGeometry(1.25, 0.6, 9), i % 2 ? '#B89A5C' : '#A98A50', [x, 2.3, z]);
    k.add(new THREE.ConeGeometry(1.42, 0.3, 9, 1, true), '#8E7340', [x, 2.02, z]);
    k.box(0.9, 0.06, 0.5, '#C9B48A', [x + 0.5, 0.3, z + 0.3], [0, 0.4, 0]);
  });
}
