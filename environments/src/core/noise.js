// دوال عشوائية ثابتة: نفس المدخل يعطي نفس الشكل كل مرة
export const hash = (n) => { let x = Math.imul(n ^ (n >>> 15), 2246822519); x = Math.imul(x ^ (x >>> 13), 3266489917); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
export const rng = (seed = 1) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const cell = (a, b) => hash(Math.imul(a, 374761393) ^ Math.imul(b, 668265263));
/** ضجيج ناعم. period يجعله يتكرر بلا حواف (للتكستشر) */
export function noise(x, y, period = 0) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, s = (t) => t * t * (3 - 2 * t), u = s(f), v = s(g);
  const w = period ? (k) => ((k % period) + period) % period : (k) => k;
  return (cell(w(i), w(j)) * (1 - u) + cell(w(i + 1), w(j)) * u) * (1 - v) + (cell(w(i), w(j + 1)) * (1 - u) + cell(w(i + 1), w(j + 1)) * u) * v;
}
