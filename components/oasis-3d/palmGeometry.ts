import * as THREE from 'three';

/**
 * Date-palm crown as one merged, vertex-coloured mesh: three tiers of arched fronds with a raised
 * rib and saw-tooth leaflets that hang from it. Pure geometry so it can be previewed offline.
 */
export function makePalmFronds(primary: THREE.Color, highlight: THREE.Color) {
  const pos: number[] = [], col: number[] = [];
  // [count, rise angle, length, droop, half-width, yaw offset]
  const tiers: [number, number, number, number, number, number][] = [
    [8, -0.08, 2.7, 0.5, 0.5, 0], [8, 0.5, 2.5, 0.46, 0.46, 0.39], [5, 1.05, 1.9, 0.3, 0.38, 0.2],
  ];
  const steps = 8;
  tiers.forEach(([count, rise, length, droop, width, offset], tier) => {
    for (let f = 0; f < count; f++) {
      const a = f * Math.PI * 2 / count + offset + (f % 2) * 0.07;
      const len = length * (0.92 + ((f * 7 + tier * 3) % 5) * 0.04);
      const base = (f + tier) % 2 ? highlight : primary;
      const sa = Math.sin(a), ca = Math.cos(a);
      // rib point at t, and the leaflet tip to one side of it
      const at = (t: number, side: number, i: number): [number, number, number] => {
        const out = len * Math.cos(rise) * t * (1 - 0.1 * t) + 0.12;
        const y = len * Math.sin(rise) * t - droop * len * t * t;
        const w = side === 0 ? 0 : Math.sin(Math.PI * (0.1 + 0.9 * t)) * width * (i % 2 ? 1 : 0.58) * side;
        return [sa * out + ca * w, y - Math.abs(w) * 0.42 + (side === 0 ? 0.05 : 0), ca * out - sa * w];
      };
      const tone = (t: number, side: number) => {
        const c = base.clone().lerp(highlight, t * 0.45).multiplyScalar((side < 0 ? 0.84 : 1) * (0.78 + 0.22 * Math.min(1, t * 2.2 + tier * 0.2)));
        return [c.r, c.g, c.b];
      };
      for (let i = 0; i < steps; i++) {
        const t0 = i / steps, t1 = (i + 1) / steps;
        for (const side of [-1, 1]) {
          const quad = [at(t0, 0, i), at(t1, 0, i + 1), at(t0, side, i), at(t0, side, i), at(t1, 0, i + 1), at(t1, side, i + 1)];
          const ts = [t0, t1, t0, t0, t1, t1];
          quad.forEach((p, n) => { pos.push(...p); col.push(...tone(ts[n], side)); });
        }
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** Trunk rings: each is a short flared drum, so the stack reads as overlapping leaf bases. */
export const PALM_RING = { top: 0.315, bottom: 0.23, sides: 8, height: 0.42 } as const;

/** Scale of ring `i` of `count`: a flared foot, then a gentle taper to the crown. */
export function palmRingScale(i: number, count: number) {
  const foot = i === 0 ? 1.28 : i === 1 ? 1.12 : 1;
  return foot * (1 - i * (0.3 / count));
}
