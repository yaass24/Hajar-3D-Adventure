// هندسة مستوية. النقاط [شرق، شمال] بالمتر. في three.js: x = شرق، z = -شمال
export const area = (r) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return a / 2; };
export const inside = (r, x, n) => { let s = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > n) !== (b[1] > n) && x < ((b[0] - a[0]) * (n - a[1])) / (b[1] - a[1]) + a[0]) s = !s; } return s; };
export const segDist = (x, n, a, b) => { const dx = b[0] - a[0], dn = b[1] - a[1], l = dx * dx + dn * dn || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (n - a[1]) * dn) / l)); return Math.hypot(x - a[0] - t * dx, n - a[1] - t * dn); };
export const centroid = (r) => r.reduce((s, p) => [s[0] + p[0] / r.length, s[1] + p[1] / r.length], [0, 0]);
