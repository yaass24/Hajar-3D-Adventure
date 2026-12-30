// هيكل مشترك لكل موقع: يجمع المجسمات والناس والحركة ويرجع نفس الواجهة
import * as THREE from 'three';
import { Kit, createMaterials } from './kit.js';
import { Colliders } from './colliders.js';
import { createGround, createSurroundings, orientation } from './surroundings.js';
import { createPalms } from './palms.js';
import { createWater, createDust, createBirds, createCloth } from './life.js';
import { createPerson, walker } from './people.js';
import { Pools, grove } from './farm.js';
export const EST = 'تقديري';
/**
 * site: { id, name, lat, lon, radius }، o: { data, quality, createCharacter }
 * cfg: { size: ضلع المعلم للمحاذاة، exclude(x,n), indoor, ground }
 */
export function createStage(site, { data = null, quality = 'mobile', createCharacter = null } = {}, { size = 0, exclude = () => false, indoor = false, ground = true, water: wopt, groveFrom = 40, groundKind = 'grass' } = {}) {
  const osm = data || { meta: { radius: site.radius } }, angle = size ? orientation(osm, size) : 0, colliders = new Colliders(), materials = createMaterials(quality), k = new Kit({ materials, colliders, angle, quality }), group = new THREE.Group(), water = createWater(wopt), pools = new Pools(k), ticks = [], people = [], palmPts = []; group.name = site.id;
  const c = Math.cos(angle), s = Math.sin(angle), local = (x, n) => [x * c + n * s, -x * s + n * c], V = (x, n, y = 0) => { const p = k.world(x, n); return [p[0], y, -p[1]]; }, xz = (p) => { const v = V(p[0], p[1]); return [v[0], v[2]]; };
  const S = { k, group, V, xz, osm, quality, colliders, pools, water, ticks, hi: quality === 'desktop', materials,
    person(role, o) { const own = createCharacter?.(role, o); return own ? { update() {}, ...own } : createPerson(role, { quality, ...o }); },
    stand(id, role, pose, at, look, y = 0) { const p = S.person(role, { pose, seed: people.length + 1, quality }), v = V(at[0], at[1], y), q = V(...look); p.group.position.set(...v); p.group.rotation.y = Math.atan2(q[0] - v[0], q[2] - v[2]); group.add(p.group); colliders.add([Array.from({ length: 6 }, (_, i) => [v[0] + Math.cos(i * 1.047) * 0.3, -v[2] + Math.sin(i * 1.047) * 0.3])]); people.push({ ...p, id, position: v }); },
    walk(id, role, path, speed = 0.85, offset = 0) { const p = walker(S.person(role, { pose: 'walk', seed: people.length + 1, quality }), path.map(xz), speed, offset); group.add(p.group); people.push({ ...p, id, moving: true }); },
    palms(list) { for (const p of list) { const w = k.world(p[0], p[1]); palmPts.push([w[0], w[1], p[2]]); if (!(p[2]?.solid === false)) colliders.add([Array.from({ length: 6 }, (_, i) => [w[0] + Math.cos(i * 1.047) * 0.3, w[1] + Math.sin(i * 1.047) * 0.3])]); } },
    add(o, tick) { (o.isLocal ? k.group : group).add(o.object ?? o); if (tick) ticks.push(tick); },
    plants(p) { k.group.add(p.mesh); ticks.push((x, z, t) => p.update(t)); },
    birds(o) { const b = createBirds(o); group.add(b.group); ticks.push(b.update); }, cloth(items) { const b = createCloth(items.map((i) => ({ ...i, position: V(...i.at, i.y), yaw: (i.yaw || 0) + angle }))); group.add(b.group); ticks.push((x, z, t) => b.update(t)); },
    finish({ spawn, missions, sounds = [], sources, dimensions = {}, groundHeight = () => 0, extra = {} }) {
      group.add(k.finish()); if (pools.b.p.length) pools.finish(water.material); if (ground) group.add(createGround(quality, site.radius, groundKind)); let around = null;
      if (!indoor) { around = createSurroundings(osm, { colliders, quality, exclude: (x, n) => exclude(...local(x, n)) }); group.add(around.group); palmPts.push(...around.palms); const d = createDust(quality); group.add(d.group); ticks.push(d.update); }
      // Al-Ahsa is the city of palms: a grove all around every outdoor site that has none of its own (local x/n, kept off the site and its walls)
      if (!indoor && palmPts.length < 300 && groveFrom !== null) for (const [x, n, o] of grove(0, 0, groveFrom, Math.max(groveFrom + 130, site.radius * 0.5), quality === 'desktop' ? 1800 : 1000, 77, (x, n) => { if (exclude(x, n)) return true; if (Math.hypot(x - spawn.at[0], n - spawn.at[1]) < 28 || missions.some((m) => Math.hypot(x - m.at[0], n - m.at[1]) < 12)) return true; const w = k.world(x, n); return colliders.blocked(w[0], -w[1], 1.5); })) { const w = k.world(x, n); palmPts.push([w[0], w[1], o]); }
      const palms = createPalms(palmPts, { quality }); group.add(palms.group);
      const P = (p) => V(p[0], p[1], p[2] || 0), sp = { position: P(spawn.at), lookAt: P(spawn.look) }; sp.position[1] = groundHeight(sp.position[0], sp.position[2]);
      return { id: site.id, name: site.name, indoor, group, colliders, people, spawn: sp, missions: missions.map((m) => { const p = P(m.at); p[1] = groundHeight(p[0], p[2]); return { id: m.id, title: m.title, position: p, lookAt: P(m.look), ...(m.quiet ? { quiet: true } : {}), ...(m.data || {}) }; }), sounds: sounds.map((q) => ({ ...q, position: q.at ? P(q.at) : null })), sources, dimensions, groundHeight, hasMapData: !!(osm.buildings || []).length, ...extra,
        update(x, z, t = 0) { palms.update(x, z, t); water.update(t); around?.update(t); for (const f of ticks) f(x, z, t); for (const p of people) if (p.moving || Math.hypot(p.group.position.x - x, p.group.position.z - z) < 60) p.update(t); },
        dispose() { group.traverse((o) => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) { for (const q of ['map', 'normalMap', 'bumpMap']) m[q]?.dispose(); m.dispose(); } if (o.isInstancedMesh) o.dispose(); }); } };
    } };
  return S;
}
