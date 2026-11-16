// Rotations are quarter-turn steps, not degrees. A straight slit has no arrow:
// both 0° and 180° are vertical and must satisfy the same gameplay condition.
export const LIGHT_SUCCESS = 'أحسنت! اكتمل شق الضوء';
export function lightRotations(value: unknown): number[] {
  const defaults = [1, 3, 2];
  return defaults.map((fallback, i) => {
    const step = Array.isArray(value) ? value[i] : undefined;
    return typeof step === 'number' && Number.isFinite(step)
      ? ((Math.round(step) % 4) + 4) % 4 : fallback;
  });
}
export function lightAligned(rotations: number[]): boolean {
  return rotations.length === 3 && rotations.every(step => Number.isInteger(step) && (step === 0 || step === 2));
}
export function rotateLightStone(rotations: number[], index: number): number[] {
  return rotations.map((step, i) => i === index ? (step + 1) % 4 : step);
}
