import React from 'react';
import { ScatteredModel, type Placement } from '@/components/assets/AssetComponents';

/**
 * Production-line equipment for the date factory from Kenney's Factory Kit (CC0, www.kenney.nl),
 * baked to vertex colours: an overhead conveyor running the length of the hall on steel frames,
 * hoppers over the wash and extraction stations, a magnet crane, wall screens at every station,
 * a scanner gate before filling, levers, and stacked cartons. Each model is one instanced draw.
 */
const M = {
  belt: require('@/assets/models/factory/factory.conveyor-long-sides.glb'),
  slope: require('@/assets/models/factory/factory.conveyor-bars-high-slope.glb'),
  hopper: require('@/assets/models/factory/factory.hopper-round.glb'),
  crane: require('@/assets/models/factory/factory.crane-magnet.glb'),
  scanner: require('@/assets/models/factory/factory.scanner-high.glb'),
  screen: require('@/assets/models/factory/factory.screen-wide.glb'),
  bed: require('@/assets/models/factory/factory.machine-bed.glb'),
  lever: require('@/assets/models/factory/factory.lever-double.glb'),
  post: require('@/assets/models/factory/factory.warning-traffic.glb'),
  box: require('@/assets/models/factory/factory.box-small.glb'),
  frame: require('@/assets/models/factory/factory.structure-tall.glb'),
};

const BELT_Y = 2.6;
const belts: Placement[] = [], frames: Placement[] = [];
for (const side of [-1, 1]) {
  for (let z = 10; z > -15; z -= 2) belts.push({ x: side * 6.3, z, y: BELT_Y, rot: Math.PI / 2 });
  for (let z = 10; z > -15; z -= 4) frames.push({ x: side * 6.3, z, rot: Math.PI / 2 });
}

export function FactoryLine() {
  return <group>
    <ScatteredModel module={M.belt} placements={belts} height={0.4} />
    <ScatteredModel module={M.frame} placements={frames} height={BELT_Y} />
    <ScatteredModel module={M.slope} placements={[{ x: -6.3, z: 11.5, rot: Math.PI / 2, y: BELT_Y - 0.8 }, { x: 6.3, z: -15.6, rot: -Math.PI / 2, y: BELT_Y - 0.8 }]} height={0.8} />
    <ScatteredModel module={M.hopper} placements={[{ x: -9.3, z: 8.2, y: 2.3 }, { x: 9.2, z: 3, y: 3.6 }]} height={1.3} />
    <ScatteredModel module={M.crane} placements={[{ x: 3.5, z: -6, y: 4.6 }]} height={1.2} />
    <ScatteredModel module={M.screen} placements={[{ x: -11.7, z: 5, y: 2.2, rot: Math.PI / 2 }, { x: 11.7, z: 1, y: 2.2, rot: -Math.PI / 2 }, { x: -11.7, z: -5, y: 2.2, rot: Math.PI / 2 }, { x: 11.7, z: -11, y: 2.2, rot: -Math.PI / 2 }]} height={0.9} />
    <ScatteredModel module={M.scanner} placements={[{ x: 2.6, z: -15.2, rot: 0 }]} height={1.9} />
    <ScatteredModel module={M.bed} placements={[{ x: 4.2, z: -16.6, rot: 0 }]} height={1.0} />
    <ScatteredModel module={M.lever} placements={[{ x: -8.2, z: 5.0 }, { x: 8.0, z: 1.2 }, { x: -8.2, z: -5.2 }, { x: 8.0, z: -11.2 }]} height={0.5} />
    <ScatteredModel module={M.post} placements={[{ x: -2.4, z: 11.5 }, { x: 2.4, z: 11.5 }]} height={1.1} />
    <ScatteredModel module={M.box} placements={[{ x: -3.6, z: -17.6 }, { x: -3.0, z: -17.6 }, { x: -3.3, z: -17.6, y: 0.55 }, { x: 3.2, z: -18.2 }, { x: 3.8, z: -18.2 }]} height={0.55} />
  </group>;
}
