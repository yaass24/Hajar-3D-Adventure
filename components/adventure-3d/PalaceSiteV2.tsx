import React, { useEffect, useMemo } from 'react';
import { CityContext } from './CityContext';
import { setWorldBlocker } from '@/constants/worldPhysics';
import { PALACE_LOT, PALACE_ROAM } from '@/constants/palaceSite';
import { useGraphics } from '@/hooks/useGraphics';
// @ts-ignore plain JS module from the environments pack
import { HajarSite } from '@/environments/src/r3f/HajarSite.jsx';
import { SITE_DATA } from '@/environments/data';
const data = SITE_DATA['qasr-ibrahim'];

type Site = { colliders: { blocked(x: number, z: number, r?: number): boolean }; people: { id: string; group: { visible: boolean } }[] };

/** (unused now: the site's own ground shows around the walls, as in its preview) Paved square between the palace walls (±66 m) and the ring road; the courtyard inside stays earth. */
function Forecourt() {
  const W = 66.5, L = PALACE_LOT, y = 0.012, c = '#D3C7B1';
  const slab = (x0: number, x1: number, z0: number, z1: number, k: string) =>
    <mesh key={k} position={[(x0 + x1) / 2, y, (z0 + z1) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[x1 - x0, z1 - z0]} /><meshLambertMaterial color={c} /></mesh>;
  return <group>{[slab(L.x0, -W, L.z0, L.z1, 'w'), slab(W, L.x1, L.z0, L.z1, 'e'), slab(-W, W, L.z0, -W, 's'), slab(-W, W, W, L.z1, 'n')]}</group>;
}

/** Palace stage v2: Qasr Ibrahim (environments pack) with its own walls as the stage collision, inside the game's town. */
export function PalaceSiteV2() {
  const gfx = useGraphics();
  const quality = gfx.tier === 'high' || gfx.tier === 'ultra' ? 'desktop' : 'mobile';
  const onReady = useMemo(() => (site: Site) => {
    // the game's own grandfather leads the tour, so the site's standing guide at the gate steps aside
    site.people.filter(p => p.id === 'guide').forEach(p => { p.group.visible = false; });
    const R = PALACE_ROAM;
    setWorldBlocker((x, z, r) => x < R.x0 || x > R.x1 || z < R.z0 || z > R.z1 || site.colliders.blocked(x, z, r));
  }, []);
  useEffect(() => () => setWorldBlocker(null), []);
  return <group>
    <HajarSite id="qasr-ibrahim" data={data} quality={quality} onReady={onReady} />
    <CityContext site={PALACE_LOT} road={9} farms={['n']} seed={5} far={320} />
  </group>;
}
