// Pure LOD helpers (unit-tested in scripts/lod.test.ts).

/** Hand-over weights for each LOD level at distance d (each band is 20 % of its switch distance). */
export function lodWeights(d: number, distances: [number, number], levels: number): number[] {
  const band = (D: number) => Math.min(1, Math.max(0, (d - D * 0.9) / (D * 0.2)));
  if (levels <= 1) return [1];
  const t1 = band(distances[0]);
  if (levels === 2) return [1 - t1, t1];
  const t2 = band(Math.max(distances[1], distances[0] * 1.25));
  return [1 - t1, t1 * (1 - t2), t2];
}

