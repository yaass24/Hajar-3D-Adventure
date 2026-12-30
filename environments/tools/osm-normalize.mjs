// يحوّل رد Overpass إلى JSON صغير بالمتر حول مركز الموقع
import { area } from '../src/core/geo2d.js';
const W = { motorway: 14, trunk: 14, primary: 12, secondary: 10, tertiary: 8, residential: 6, unclassified: 6, living_street: 5, service: 4, pedestrian: 5, footway: 2, path: 1.5, steps: 2, track: 3 };
export function normalize(raw, site) {
  const KX = 111320 * Math.cos((site.lat * Math.PI) / 180), KY = 110574, r1 = (v) => Math.round(v * 10) / 10, P = (g) => [r1((g.lon - site.lon) * KX), r1((g.lat - site.lat) * KY)], num = (v) => { const x = parseFloat(v); return x > 0 ? x : undefined; };
  const ring = (g, ccw = true) => { let r = g.filter(Boolean).map(P).filter((p, i, a) => !i || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]); if (r.length > 1 && r[0][0] === r.at(-1)[0] && r[0][1] === r.at(-1)[1]) r.pop(); if (r.length < 3) return null; return area(r) > 0 === ccw ? r : r.reverse(); };
  const closed = (g) => g?.length > 3 && g[0]?.lat === g.at(-1)?.lat && g[0]?.lon === g.at(-1)?.lon;
  const stitch = (ms) => { const parts = ms.map((m) => m.geometry?.filter(Boolean)).filter((g) => g?.length > 1), out = [], same = (a, b) => a.lat === b.lat && a.lon === b.lon; while (parts.length) { let r = parts.pop().slice(), go = true; while (go && !same(r[0], r.at(-1))) { go = false; for (let i = 0; i < parts.length; i++) { const g = parts[i]; if (same(g[0], r.at(-1))) r = r.concat(g.slice(1)); else if (same(g.at(-1), r.at(-1))) r = r.concat(g.slice(0, -1).reverse()); else continue; parts.splice(i, 1); go = true; break; } } if (same(r[0], r.at(-1))) out.push(r); } return out; };
  const o = { meta: { id: site.id, name: site.name, lat: site.lat, lon: site.lon, radius: site.radius, units: 'متر [شرق، شمال]', source: 'OpenStreetMap', attribution: '© OpenStreetMap contributors', license: 'ODbL 1.0', fetchedAt: new Date().toISOString(), osmTimestamp: raw.osm3s?.timestamp_osm_base }, buildings: [], outlines: [], roads: [], green: [], water: [], canals: [], trees: [], places: [] };
  for (const e of raw.elements) {
    const t = e.tags || {}, name = t['name:ar'] || t.name;
    if (e.type === 'node') { const p = P(e); if (t.natural === 'tree') o.trees.push(p); if (name) o.places.push({ name, p }); continue; }
    const outers = (e.members ? stitch(e.members.filter((m) => m.role !== 'inner')) : closed(e.geometry) ? [e.geometry] : []).map((g) => ring(g)).filter(Boolean), holes = e.members ? stitch(e.members.filter((m) => m.role === 'inner')).map((g) => ring(g, false)).filter(Boolean) : [];
    if (t.building && t.building !== 'no') outers.forEach((outer) => o.buildings.push({ outer, holes: outers.length === 1 && holes.length ? holes : undefined, height: num(t.height), levels: num(t['building:levels']), name }));
    else if (t.highway) { const k = t.highway.replace('_link', ''); if (W[k] && e.geometry && t.area !== 'yes' && t.tunnel !== 'yes') o.roads.push({ points: e.geometry.filter(Boolean).map(P), width: W[k], kind: k, name }); }
    else if (t.waterway) { if (e.geometry && !t.tunnel) o.canals.push({ points: e.geometry.filter(Boolean).map(P), width: num(t.width) || { canal: 2.2, river: 8, drain: 1.8 }[t.waterway] || 1.2 }); }
    else if (t.natural === 'water') o.water.push(...outers);
    else if (t.landuse || t.leisure) outers.forEach((r) => o.green.push({ ring: r, farm: /^(farmland|orchard|farmyard)$/.test(t.landuse || '') || undefined }));
    else if (t.historic || t.tourism || t.barrier) o.outlines.push(...outers);
  }
  return o;
}
