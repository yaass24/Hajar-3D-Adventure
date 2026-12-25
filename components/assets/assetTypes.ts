/** Bundled asset module ids (what `require('./x.glb')` returns under Metro). */
export type AssetModule = number | string | { uri: string };

export interface TextureSetModules { albedo?: AssetModule; normal?: AssetModule; rough?: AssetModule }

/** Environment assets downloaded from Poly Haven (CC0) by scripts/assets/polyhaven.mjs. */
export interface EnvironmentAssets {
  sky_day?: AssetModule;
  ground_sand?: TextureSetModules;
  ground_sand_real?: TextureSetModules;
  ground_grass?: TextureSetModules;
  ground_soil?: TextureSetModules;
  ground_path?: TextureSetModules;
  wall_plaster?: TextureSetModules;
  wood_weathered?: TextureSetModules;
  rock_large?: AssetModule;
  rock_small?: AssetModule;
  shrub?: AssetModule;
  grass?: AssetModule;
  crate?: AssetModule;
}

/** Hero assets generated (Meshy) or purchased, optimized by scripts/assets/*.mjs. */
export interface HeroAssets {
  date_palm_a?: AssetModule;
  date_palm_b?: AssetModule;
  date_cluster?: AssetModule;
  saud?: AssetModule;
  saud_walk?: AssetModule;
  nakhool?: AssetModule;
  nakhool_walk?: AssetModule;
}
