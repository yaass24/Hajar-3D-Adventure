import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { useFrame, useThree } from '@/components/oasis-3d/runtime';
import { SCENE_TIME, WIND_STRENGTH } from '@/components/rendering/SceneRendering';
import { cloneModel, fitToHeight, meshParts, useGLB, useHDR } from './loaders';
import type { AssetModule } from './assetTypes';
import { useGraphics } from '@/hooks/useGraphics';
import { lodWeights } from './lod';

/* ---------------- HDR sky: background + image-based light ---------------- */

/**
 * Real photographed sky (Poly Haven HDRI) as the scene background and as prefiltered environment
 * light for every PBR material. Calls `onReady(true)` once applied so the stage can hide its
 * painted sky dome and rebalance its lights.
 */
export function HDRISky({ module, onReady, background = true }: { module?: AssetModule; onReady?: (ready: boolean) => void; background?: boolean }) {
  const hdr = useHDR(module);
  const { gl, scene } = useThree();
  useEffect(() => {
    if (!hdr) return;
    const pmrem = new THREE.PMREMGenerator(gl);
    let target: THREE.WebGLRenderTarget | null = null;
    const prevEnv = scene.environment, prevBg = scene.background;
    try {
      target = pmrem.fromEquirectangular(hdr);
      scene.environment = target.texture;
      if (background) scene.background = hdr;
      onReady?.(true);
    } catch (e) {
      if (__DEV__) console.warn('[HDRISky] failed', e);
    }
    return () => {
      scene.environment = prevEnv; scene.background = prevBg;
      target?.dispose(); pmrem.dispose();
      onReady?.(false);
    };
  }, [hdr, gl, scene, background, onReady]);
  return null;
}

/* ---------------- instanced scatter of a GLB model ---------------- */

export interface Placement { x: number; z: number; rot?: number; scale?: number; y?: number }

/**
 * Many copies of one GLB model in one draw call per mesh part (GPU instancing). The model is
 * normalised to `height` metres with its base on the ground; `scale` per placement varies that.
 */
export function ScatteredModel({ module, lods, lodDistances = [22, 48], placements, height, castShadow = true, receiveShadow = true, wind = 0, userData }: {
  module?: AssetModule;
  /** Lower-detail versions of the same model (medium, low), made by the importer as `<id>@lod1` / `<id>@lod2`. */
  lods?: (AssetModule | undefined)[];
  /** Distances (m) where LOD0→1 and LOD1→2 hand over, before the graphics level's lodScale. */
  lodDistances?: [number, number];
  placements: Placement[]; height: number; castShadow?: boolean; receiveShadow?: boolean;
  /** Vertex sway amplitude in metres at the top of the model (foliage); 0 = rigid. */
  wind?: number;
  userData?: Record<string, unknown>;
}) {
  const g0 = useGLB(module), g1 = useGLB(lods?.[0]), g2 = useGLB(lods?.[1]);
  const profile = useGraphics();
  if (!g0) return null;
  // Levels that are loaded (a missing level is skipped, never blocks the base model).
  const levels = [g0, ...(lods?.[0] ? (g1 ? [g1] : []) : []), ...(lods?.[1] ? (g2 ? [g2] : []) : [])];
  return <Instances key={levels.length} levels={levels} distances={[lodDistances[0] * profile.lodScale, lodDistances[1] * profile.lodScale]} placements={placements}
    height={height} castShadow={castShadow} receiveShadow={receiveShadow} wind={wind} userData={userData} />;
}

/**
 * Dithered cross-fade between LOD levels (no popping): inside the hand-over band an instance is drawn
 * by both levels, each discarding complementary pixels of a 4x4 Bayer pattern.
 * instanceFade f: 1 = fully drawn; 0 < f < 1 = draw where threshold < f; -1 < f < 0 = draw where threshold >= 1 + f.
 */
function lodify(material: THREE.Material) {
  const m = material.clone();
  const prev = material.onBeforeCompile?.bind(material);
  const prevKey = material.customProgramCacheKey?.() ?? '';
  m.onBeforeCompile = (shader, renderer) => {
    prev?.(shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float instanceFade;\nvarying float vHajarFade;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHajarFade = instanceFade;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying float vHajarFade;
float hajarBayer(vec2 p) {
  ivec2 i = ivec2(mod(p, 4.0));
  int idx = i.x + i.y * 4;
  float m[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
  return (m[idx] + 0.5) / 16.0;
}`)
      .replace('void main() {', `void main() {
  float hajarT = hajarBayer(gl_FragCoord.xy);
  if (vHajarFade < 0.999 && vHajarFade > 0.0 && hajarT >= vHajarFade) discard;
  if (vHajarFade < 0.0 && hajarT < 1.0 + vHajarFade) discard;`);
  };
  m.customProgramCacheKey = () => `${prevKey}|hajar-lod`;
  return m;
}

function windify(material: THREE.Material, top: number, amplitude: number) {
  const m = material.clone() as THREE.MeshStandardMaterial;
  m.onBeforeCompile = shader => {
    shader.uniforms.uTime = SCENE_TIME;
    shader.uniforms.uWind = WIND_STRENGTH;
    shader.uniforms.uTop = { value: top };
    shader.uniforms.uAmp = { value: amplitude };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uWind;\nuniform float uTop;\nuniform float uAmp;')
      .replace('#include <begin_vertex>', [
        '#include <begin_vertex>',
        '#ifdef USE_INSTANCING',
        'vec3 hajarRoot = instanceMatrix[3].xyz;',
        '#else',
        'vec3 hajarRoot = modelMatrix[3].xyz;',
        '#endif',
        'float hajarH = clamp(position.y / max(uTop, 0.001), 0.0, 1.0);',
        'float hajarS = hajarH * hajarH * uAmp * uWind;',
        'float hajarP = hajarRoot.x * 0.37 + hajarRoot.z * 0.53;',
        'transformed.x += sin(uTime * 1.2 + hajarP + position.z * 0.6) * hajarS;',
        'transformed.z += cos(uTime * 1.0 + hajarP + position.x * 0.6) * hajarS * 0.8;',
      ].join('\n'));
  };
  m.customProgramCacheKey = () => `hajar-model-wind-${top.toFixed(2)}-${amplitude.toFixed(3)}`;
  return m;
}

interface LevelPart { geometry: THREE.BufferGeometry; material: THREE.Material | THREE.Material[]; matrix: THREE.Matrix4 }

function Instances({ levels, distances, placements, height, castShadow, receiveShadow, wind, userData }: {
  levels: GLTF[]; distances: [number, number]; placements: Placement[]; height: number; castShadow: boolean; receiveShadow: boolean; wind: number; userData?: Record<string, unknown>;
}) {
  const lodOn = levels.length > 1;
  const { parts, fit } = useMemo(() => {
    // Scale and ground offset come from LOD0 so every level lines up exactly.
    const fit = fitToHeight(levels[0].scene, height);
    const box = new THREE.Box3().setFromObject(levels[0].scene);
    const parts: LevelPart[][] = levels.map(g => meshParts(g.scene).map(p => {
      const one = (m: THREE.Material) => { const w = wind > 0 ? windify(m, box.max.y, wind / fit.scale) : m; return lodOn ? lodify(w) : w; };
      // With LOD, each Instances gets its own geometry wrapper (sharing the GPU buffers) to carry instanceFade.
      let geometry = p.geometry;
      if (lodOn) {
        geometry = new THREE.BufferGeometry();
        geometry.setIndex(p.geometry.index);
        for (const [name, attr] of Object.entries(p.geometry.attributes)) geometry.setAttribute(name, attr);
        for (const g of p.geometry.groups) geometry.addGroup(g.start, g.count, g.materialIndex);
      }
      return { ...p, geometry, material: Array.isArray(p.material) ? p.material.map(one) : one(p.material) };
    }));
    return { parts, fit };
  }, [levels, height, wind, lodOn]);
  useEffect(() => () => parts.flat().forEach(p => {
    if (wind > 0 || lodOn) (Array.isArray(p.material) ? p.material : [p.material]).forEach(m => m.dispose());
    if (lodOn) p.geometry.dispose();
  }), [parts, wind, lodOn]);

  // Per placement base matrices, then per level/part world matrices (computed once).
  const matrices = useMemo(() => {
    const o = new THREE.Object3D(), m = new THREE.Matrix4();
    return parts.map(level => level.map(part => {
      const arr = new Float32Array(placements.length * 16);
      placements.forEach((p, k) => {
        const s = fit.scale * (p.scale ?? 1);
        o.position.set(p.x, (p.y ?? 0) + fit.yOffset * (p.scale ?? 1), p.z);
        o.rotation.set(0, p.rot ?? 0, 0);
        o.scale.setScalar(s);
        o.updateMatrix();
        m.multiplyMatrices(o.matrix, part.matrix).toArray(arr, k * 16);
      });
      return arr;
    }));
  }, [parts, placements, fit]);

  const refs = useRef<(THREE.InstancedMesh | null)[][]>([]);
  const fades = useMemo(() => parts.map(level => level.map(() => new THREE.InstancedBufferAttribute(new Float32Array(placements.length).fill(1), 1))), [parts, placements.length]);
  const { camera } = useThree();
  const last = useRef({ x: Infinity, y: 0, z: Infinity, t: 0 });

  const update = (force: boolean) => {
    const c = camera.position, L = last.current;
    if (!force && Math.hypot(c.x - L.x, c.y - L.y, c.z - L.z) < 0.35) return;
    L.x = c.x; L.y = c.y; L.z = c.z;
    const counts = parts.map(() => 0);
    const weights: number[][] = placements.map(p => (lodOn ? lodWeights(Math.hypot(p.x - c.x, (p.y ?? 0) - c.y, p.z - c.z), distances, parts.length) : [1]));
    parts.forEach((level, li) => {
      level.forEach((_, pi) => {
        const mesh = refs.current[li]?.[pi];
        if (!mesh) return;
        const fade = fades[li][pi].array as Float32Array, src = matrices[li][pi], dst = mesh.instanceMatrix.array as Float32Array;
        let n = 0;
        for (let k = 0; k < placements.length; k++) {
          const w = weights[k][li] ?? 0;
          if (w <= 0) continue;
          dst.set(src.subarray(k * 16, k * 16 + 16), n * 16);
          // The nearer level draws "below the threshold", the farther one the complement.
          let farthest = 0;
          weights[k].forEach((x, i) => { if (x > 0) farthest = i; });
          const nearer = li < farthest;
          fade[n] = w >= 0.999 ? 1 : nearer ? w : -w;
          n++;
        }
        mesh.count = n;
        mesh.instanceMatrix.needsUpdate = true;
        fades[li][pi].needsUpdate = true;
        if (n) mesh.computeBoundingSphere();
        counts[li] = n;
      });
    });
    (globalThis as { __hajarLod?: number[] }).__hajarLod = counts;
  };
  useEffect(() => { update(true); });
  useFrame((state) => {
    if (!lodOn) return;
    if (state.clock.elapsedTime - last.current.t < 0.1) return;
    last.current.t = state.clock.elapsedTime;
    update(false);
  });
  return <group>{parts.map((level, li) => level.map((part, pi) => <instancedMesh key={`${li}-${pi}`}
    ref={el => { (refs.current[li] ??= [])[pi] = el; if (el && lodOn && el.geometry.getAttribute('instanceFade') !== fades[li][pi]) el.geometry.setAttribute('instanceFade', fades[li][pi]); }}
    args={[part.geometry, part.material, placements.length]} castShadow={castShadow && li < 2} receiveShadow={receiveShadow}
    userData={{ noCast: !castShadow, lod: li, ...userData }} />))}</group>;
}

/* ---------------- skinned character with walk animation ---------------- */

/**
 * Rigged GLB character (e.g. Meshy auto-rig, Mixamo skeleton) driven by an AnimationMixer:
 * the walk clip plays while `walking`, cross-fading to the rest pose when standing.
 * Returns null until loaded, so callers keep their existing character as the fallback.
 */
export function SkinnedCharacter({ module, walkModule, walking, height, onModel }: {
  module?: AssetModule; walkModule?: AssetModule; walking: React.RefObject<boolean>; height: number;
  /** Called once the model is placed (review / test pages read clip names and size). */
  onModel?: (model: THREE.Object3D, clips: string[]) => void;
}) {
  const gltf = useGLB(module);
  const walkGltf = useGLB(walkModule);
  const model = useMemo(() => {
    if (!gltf) return null;
    const scene = cloneModel(gltf);
    const fit = fitToHeight(scene, height);
    scene.scale.setScalar(fit.scale);
    scene.position.y = fit.yOffset;
    scene.traverse(o => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
    return scene;
  }, [gltf, height]);
  const mixer = useMemo(() => (model ? new THREE.AnimationMixer(model) : null), [model]);
  const { walkAction, idleAction } = useMemo(() => {
    if (!mixer || !gltf) return { walkAction: null, idleAction: null };
    const clips = gltf.animations;
    const walk = walkGltf?.animations[0] ?? clips.find(a => /walk/i.test(a.name)) ?? null;
    const idle = clips.find(a => /idle|survey|breath/i.test(a.name)) ?? (clips[0] !== walk ? clips[0] : null) ?? null;
    return { walkAction: walk ? mixer.clipAction(walk) : null, idleAction: idle ? mixer.clipAction(idle) : null };
  }, [mixer, walkGltf, gltf]);
  useEffect(() => { if (model && gltf) onModel?.(model, gltf.animations.map(a => a.name)); }, [model, gltf, onModel]);
  useEffect(() => { idleAction?.play(); }, [idleAction]);
  const was = useRef(false);
  useFrame((_, delta) => {
    if (!mixer) return;
    const now = !!walking.current;
    if (walkAction && now !== was.current) {
      if (now) { walkAction.reset().fadeIn(0.2).play(); idleAction?.fadeOut(0.2); }
      else { walkAction.fadeOut(0.25); idleAction?.reset().fadeIn(0.25).play(); }
      was.current = now;
    }
    mixer.update(Math.min(delta, 0.1));
  });
  useEffect(() => () => {
    mixer?.stopAllAction();
    if (!model) return;
    mixer?.uncacheRoot(model);
    // Each clone owns its skeleton, whose bone texture lives on the GPU: free it (it leaked one texture per mount).
    model.traverse(o => { const sm = o as THREE.SkinnedMesh; if (sm.isSkinnedMesh) sm.skeleton.dispose(); });
  }, [mixer, model]);
  return model ? <primitive object={model} /> : null;
}
