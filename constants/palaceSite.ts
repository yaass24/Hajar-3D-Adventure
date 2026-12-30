/**
 * Palace stage v2: the Qasr Ibrahim site from environments/ (130 m square, code-built) placed inside the game's own town.
 * Switch PALACE_V2 off to bring back the original compact palace stage unchanged.
 * Positions are three.js x/z of the site as built with the bundled (placeholder) map data, so orientation = 0;
 * when real OSM data is added the site may turn to match it and these points must be checked again.
 */
export const PALACE_V2 = true;
/** The palace and its west forecourt. The town starts beyond the ring road. */
export const PALACE_LOT = { x0: -110, x1: 79, z0: -79, z1: 79 };
/** Where the player may walk: the palace grounds and the pavement up to the ring road. */
export const PALACE_ROAM = { x0: PALACE_LOT.x0 - 10, x1: PALACE_LOT.x1 + 10, z0: PALACE_LOT.z0 - 10, z1: PALACE_LOT.z1 + 10 };
/** Outside the west gate, facing it, so the walls, dome and minaret are seen together. */
export const PALACE_V2_START = { x: -99, z: -14, yaw: 1.2 };
/** The guided route: meet the grandfather at the gate, then the well, the mosque arcades (from outside), the command pavilion. */
export const PALACE_V2_NODES = [
  { id: 'guide', name: 'المرشد', kind: 'npc', x: -74.5, z: -1.2 },
  { id: 'courtyard', name: 'جدار الفناء', kind: 'checkpoint', x: -55.5, z: -17 },
  { id: 'corridor', name: 'أدلة الرواق', kind: 'checkpoint', x: -14, z: 30 },
  { id: 'room', name: 'قصة القصر', kind: 'checkpoint', x: 46, z: 0 },
];
