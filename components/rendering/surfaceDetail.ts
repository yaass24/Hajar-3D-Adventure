import * as THREE from 'three';

/**
 * World-space surface detail for the stylized stages (Update 1): soft plaster / stone / sand
 * variation and a gentle darkening at the foot of walls (fake contact occlusion). Computed in the
 * fragment shader from world position, so every wall, floor and prop gets the same scale of detail
 * without UVs or textures (no memory cost). Applies to MeshStandardMaterial only.
 */
export interface SurfaceDetail { scale?: number; strength?: number; occlusion?: number; occlusionHeight?: number }

const NOISE = `
varying vec3 vHdWorld;
varying vec3 vHdNormal;
float hdHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float hdNoise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hdHash(i), hdHash(i + vec3(1, 0, 0)), f.x), mix(hdHash(i + vec3(0, 1, 0)), hdHash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hdHash(i + vec3(0, 0, 1)), hdHash(i + vec3(1, 0, 1)), f.x), mix(hdHash(i + vec3(0, 1, 1)), hdHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}`;

export function applySurfaceDetail(material: THREE.Material, o: SurfaceDetail = {}) {
  const m = material as THREE.MeshStandardMaterial;
  const scale = (o.scale ?? 1.4).toFixed(3), strength = (o.strength ?? 0.22).toFixed(3);
  const occ = (o.occlusion ?? 0.24).toFixed(3), occH = (o.occlusionHeight ?? 0.9).toFixed(3);
  m.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vHdWorld;\nvarying vec3 vHdNormal;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vHdWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vHdNormal = normalize(mat3(modelMatrix) * objectNormal);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec3 wp = vHdWorld * ${scale};
          float fine = hdNoise(wp * 3.1) * 0.55 + hdNoise(wp * 7.3) * 0.45;
          float blot = hdNoise(wp * 0.22);
          diffuseColor.rgb *= 1.0 + (fine - 0.5) * ${strength} + (blot - 0.5) * ${strength} * 1.3;
          float vertical = 1.0 - abs(vHdNormal.y);
          float foot = 1.0 - smoothstep(0.0, ${occH}, vHdWorld.y);
          diffuseColor.rgb *= 1.0 - ${occ} * foot * vertical;
        }`);
  };
  m.customProgramCacheKey = () => `hajar-surface:${scale}:${strength}:${occ}:${occH}`;
  m.needsUpdate = true;
  return m;
}

/**
 * Apply the surface detail to every plain lit material in a scene branch (stage props and buildings
 * written as individual meshes). Skips instanced meshes, transparent and unlit materials, and any
 * material that already customises its shader (wind, LOD fade, character cloth).
 */
export function detailBranch(root: THREE.Object3D, o: SurfaceDetail = {}) {
  root.traverse(obj => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || (mesh as THREE.InstancedMesh).isInstancedMesh) return;
    for (const mat of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      const m = mat as THREE.MeshStandardMaterial;
      if (!m?.isMeshStandardMaterial || m.transparent || m.userData.hajarDetail) continue;
      if (m.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey) continue;
      m.userData.hajarDetail = true;
      applySurfaceDetail(m, o);
    }
  });
}
