import React, { useEffect, useMemo, useState } from 'react';
import { SouqEntranceSign } from './MarketEntrance';
import { setWorldBlocker } from '@/constants/worldPhysics';
import { setSurfaceOverride, type WorldKey } from '@/constants/adventure3dLayout';
import { SITE_STAGES } from '@/constants/siteStages';
import { useGraphics } from '@/hooks/useGraphics';
// @ts-ignore plain JS module from the environments pack
import { HajarSite } from '@/environments/src/r3f/HajarSite.jsx';
import { SITE_DATA } from '@/environments/data';

type Site = { colliders: { blocked(x: number, z: number, r?: number): boolean }; groundHeight?: (x: number, z: number) => number };

/** A stage built on the environments pack: the site's own scene, light, people, walls and ground height. */
export function SiteStageV2({ stage }: { stage: WorldKey }) {
  const spec = SITE_STAGES[stage]!;
  const gfx = useGraphics();
  const quality = gfx.tier === 'high' || gfx.tier === 'ultra' ? 'desktop' : 'mobile';
  const [ground, setGround] = useState<((x: number, z: number) => number) | null>(null);
  const onReady = useMemo(() => (site: Site) => {
    const R = spec.roam, sg = spec.souqSign;
    const sign = (x: number, z: number, r = 0.4) => !!sg && Math.hypot(x - sg.x, z - sg.z) < 1.7 + r;
    setWorldBlocker((x, z, r) => x < R.x0 || x > R.x1 || z < R.z0 || z > R.z1 || site.colliders.blocked(x, z, r) || sign(x, z, r));
    setGround(() => site.groundHeight ?? (() => 0));
    if (site.groundHeight) setSurfaceOverride(stage, site.groundHeight);
  }, [spec, stage]);
  useEffect(() => () => { setWorldBlocker(null); setSurfaceOverride(stage, null); }, [stage]);
  const sg = spec.souqSign;
  return <>
    <HajarSite id={spec.site} data={SITE_DATA[spec.site] ?? null} quality={quality} onReady={onReady} />
    {sg && ground ? <SouqEntranceSign position={[sg.x, ground(sg.x, sg.z), sg.z]} rotationY={sg.rot} /> : null}
  </>;
}
