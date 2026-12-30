import { inside, segDist } from './geo2d.js';
/** عوائق أفقية على شبكة 10م. لا تعتمد على محرك فيزياء */
export class Colliders {
  constructor() { this.grid = new Map(); this.polygons = []; /** دالة إضافية (x, z) => boolean للمنحدرات والماء */ this.extra = null; }
  add(rings) {
    const s = { rings }, xs = rings[0].map((p) => p[0]), ns = rings[0].map((p) => p[1]); this.polygons.push(s);
    for (let i = Math.floor((Math.min(...xs) - 1) / 10); i <= Math.floor((Math.max(...xs) + 1) / 10); i++)
      for (let j = Math.floor((Math.min(...ns) - 1) / 10); j <= Math.floor((Math.max(...ns) + 1) / 10); j++) { const k = i + ',' + j; if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(s); }
  }
  /** هل الموقع مسدود؟ الإحداثيات بنظام three.js: x و z */
  blocked(x, z, radius = 0.4) {
    if (this.extra?.(x, z, radius)) return true; const n = -z;
    for (const s of this.grid.get(Math.floor(x / 10) + ',' + Math.floor(n / 10)) || []) {
      let ins = false;
      for (const r of s.rings) { if (inside(r, x, n)) ins = !ins; for (let i = 0; i < r.length; i++) if (segDist(x, n, r[i], r[(i + 1) % r.length]) < radius) return true; }
      if (ins) return true;
    }
    return false;
  }
  /** حركة مع انزلاق على الجدار. ترجع [x, z] الجديدة */
  move(x, z, dx, dz, radius = 0.4) { if (!this.blocked(x + dx, z, radius)) x += dx; if (!this.blocked(x, z + dz, radius)) z += dz; return [x, z]; }
}
