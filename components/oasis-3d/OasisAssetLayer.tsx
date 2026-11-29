import React, { useMemo } from 'react';
import { ENVIRONMENT_ASSETS } from '@/assets/environment';
import { HERO_ASSETS } from '@/assets/hero';
import { HDRISky, Placement, ScatteredModel, SkinnedCharacter } from '@/components/assets/AssetComponents';
import { assetsSupported, useGLB } from '@/components/assets/loaders';
import { GraphicsProfile } from '@/constants/graphicsQuality';
import { DECORATIVE_PALMS, HARVEST_PALMS, HERITAGE_HOUSE, LAKE_CENTER, mulberry32 } from '@/constants/oasisWorld';
import { HeritagePalm3D, HeritagePalmGrove, palmCrownHeight } from './HeritagePalm3D';

/**
 * Professional-asset layer of the oasis pilot. Every element here comes from a real asset file
 * (Poly Haven CC0 scans, or generated / purchased hero models) and renders nothing when its file is
 * missing or the platform cannot load it — the procedural pilot below stays as the fallback.
 * Nothing here has a collider: rocks and shrubs are placed on the existing lake-dune colliders or
 * outside the walkable bounds (x beyond ±18).
 */

const r = mulberry32(8080);
const jitter = (v: number) => (r() - 0.5) * v;

/** Large boulders: on the three lake dunes (existing colliders) and as a backdrop beyond the bounds. */
const ROCKS_LARGE: Placement[] = [
  { x: -13.4, z: -50.2, rot: 0.4, scale: 1.3 }, { x: 13.9, z: -50.6, rot: 2.1, scale: 1.2 }, { x: 0.4, z: -60.9, rot: 4.0, scale: 1.0 },
  { x: -20.5, z: -19.5, rot: 1.0, scale: 1.4 }, { x: 21.2, z: -7.5, rot: 3.1, scale: 1.1 }, { x: -21.4, z: -38.5, rot: 5.2, scale: 1.6 },
  { x: 20.4, z: -34.0, rot: 0.2, scale: 1.3 }, { x: -19.6, z: 1.8, rot: 2.6, scale: 0.9 }, { x: 22.0, z: -56.0, rot: 1.7, scale: 1.8 },
];
/** Small rock clusters on dunes, by the lake shore and beyond the bounds. */
const ROCKS_SMALL: Placement[] = [
  ...[-0.4, 0.5, 1.6, 2.4, 3.3, 4.2, 5.0, 5.9].map((a, i) => ({ x: LAKE_CENTER.x + Math.cos(a) * 11.8, z: LAKE_CENTER.z + Math.sin(a) * 9.4, rot: i * 1.3, scale: 0.8 + (i % 3) * 0.25 })),
  ...Array.from({ length: 10 }, (_, i) => ({ x: (i % 2 ? 19.2 : -19.2) + jitter(1.2), z: 6 - i * 6.2 + jitter(2), rot: i * 0.9, scale: 0.9 + r() * 0.6 })),
];
/** Desert shrubs outside the walkable area, on dunes and around the heritage house corners. */
const SHRUBS: Placement[] = [
  ...Array.from({ length: 14 }, (_, i) => ({ x: (i % 2 ? 18.9 : -18.9) + jitter(1.4), z: 7 - i * 4.6 + jitter(1.5), rot: r() * 6.28, scale: 0.8 + r() * 0.6 })),
  { x: -12.2, z: -48.0, rot: 1, scale: 1.1 }, { x: 12.6, z: -48.6, rot: 2, scale: 1.0 }, { x: -1.6, z: -59.4, rot: 3, scale: 0.9 },
  { x: HERITAGE_HOUSE.x - 3.2, z: HERITAGE_HOUSE.z - 3.4, rot: 0.5, scale: 0.8 }, { x: HERITAGE_HOUSE.x - 3.0, z: HERITAGE_HOUSE.z + 3.6, rot: 2.4, scale: 0.7 },
];

export function OasisSkyAndScatter({ profile, onSky }: { profile: GraphicsProfile; onSky: (ready: boolean) => void }) {
  const env = ENVIRONMENT_ASSETS;
  const shrubs = useMemo(() => SHRUBS.slice(0, profile.tier === 'low' ? 8 : SHRUBS.length), [profile.tier]);
  return <>
    <HDRISky module={env.sky_day} onReady={onSky} background={false} />
    <ScatteredModel module={env.rock_large} placements={ROCKS_LARGE} height={1.9} />
    <ScatteredModel module={env.rock_small} placements={profile.tier === 'low' ? ROCKS_SMALL.slice(0, 8) : ROCKS_SMALL} height={0.45} castShadow={profile.tier !== 'low'} />
    <ScatteredModel module={env.shrub} placements={shrubs} height={1.1} wind={profile.wind ? 0.05 : 0} castShadow={profile.tier !== 'low'} />
  </>;
}

/** True when a professional palm model is bundled and loadable on this platform. */
export function heroPalmAvailable() {
  return assetsSupported() && !!(HERO_ASSETS.date_palm_a || HERO_ASSETS.date_palm_b);
}

/**
 * All oasis palms. With a professional palm model bundled, every palm is an instance of it (one or
 * two variants), scaled so its crown sits where the gameplay date bunches expect it; otherwise the
 * procedural HeritagePalm3D is used.
 */
export function OasisPalms({ profile, backdrop }: { profile: GraphicsProfile; backdrop: { x: number; z: number; h: number }[] }) {
  const a = useGLB(HERO_ASSETS.date_palm_a), b = useGLB(HERO_ASSETS.date_palm_b);
  const all = useMemo(() => [
    ...HARVEST_PALMS.map(p => ({ x: p.x, z: p.z, h: p.height, seed: p.rot, harvest: true })),
    ...backdrop.map((p, i) => ({ x: p.x, z: p.z, h: p.h, seed: i + 0.3, harvest: false })),
    ...DECORATIVE_PALMS.map((p, i) => ({ x: p.x, z: p.z, h: p.height, seed: i * 0.8, harvest: false })),
  ], [backdrop]);
  if (a || b) {
    const variants = [HERO_ASSETS.date_palm_a ?? HERO_ASSETS.date_palm_b, HERO_ASSETS.date_palm_b ?? HERO_ASSETS.date_palm_a];
    // Model height is normalised to 1 m; each placement scales to its crown height plus the fronds above it.
    const toPlacement = (p: (typeof all)[number]) => ({ x: p.x, z: p.z, rot: p.seed * 2.3, scale: palmCrownHeight(p.h) + 1.4 });
    return <>
      <ScatteredModel module={variants[0]} placements={all.filter((_, i) => i % 2 === 0).map(toPlacement)} height={1} wind={profile.wind ? 0.06 : 0} />
      <ScatteredModel module={variants[1]} placements={all.filter((_, i) => i % 2 === 1).map(toPlacement)} height={1} wind={profile.wind ? 0.06 : 0} />
    </>;
  }
  return <>{all.map((p, i) => <group key={i} position={[p.x, 0, p.z]}>
    <HeritagePalm3D height={p.h} seed={p.seed} profile={profile} fruit={!p.harvest && i % 3 === 0} lean={p.harvest ? 0 : ((i * 37) % 7 - 3) * 0.04} />
  </group>)}</>;
}

/** Saud as a rigged professional model when bundled; `fallback` (the current character) otherwise. */
export function OasisSaud({ walking, fallback }: { walking: React.RefObject<boolean>; fallback: React.ReactNode }) {
  const gltf = useGLB(HERO_ASSETS.saud);
  if (!gltf) return <>{fallback}</>;
  return <SkinnedCharacter module={HERO_ASSETS.saud} walkModule={HERO_ASSETS.saud_walk} walking={walking} height={1.25} />;
}

/** Nakhool as a rigged professional model when bundled; `fallback` otherwise. */
export function OasisNakhool({ walking, fallback }: { walking: React.RefObject<boolean>; fallback: React.ReactNode }) {
  const gltf = useGLB(HERO_ASSETS.nakhool);
  if (!gltf) return <>{fallback}</>;
  return <SkinnedCharacter module={HERO_ASSETS.nakhool} walkModule={HERO_ASSETS.nakhool_walk} walking={walking} height={1.1} />;
}

/** Background grove around the heritage house: professional palm model when bundled, else the instanced detailed grove. */
export function GrovePalms({ palms, profile }: { palms: { x: number; z: number; h: number }[]; profile: GraphicsProfile }) {
  const a = useGLB(HERO_ASSETS.date_palm_a ?? HERO_ASSETS.date_palm_b);
  if (a) return <ScatteredModel module={HERO_ASSETS.date_palm_a ?? HERO_ASSETS.date_palm_b} placements={palms.map((p, i) => ({ x: p.x, z: p.z, rot: i * 2.39, scale: palmCrownHeight(p.h) + 1.4 }))} height={1} wind={profile.wind ? 0.06 : 0} />;
  return <HeritagePalmGrove palms={palms} profile={profile} />;
}
