import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { useFrame, useThree } from '@/components/oasis-3d/runtime';
import { SCENE_TIME, WIND_STRENGTH } from '@/components/rendering/SceneRendering';
import { cloneModel, fitToHeight, meshParts, useGLB, useHDR } from './loaders';
import type { AssetModule } from './assetTypes';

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
export function ScatteredModel({ module, placements, height, castShadow = true, receiveShadow = true, wind = 0, userData }: {
  module?: AssetModule; placements: Placement[]; height: number; castShadow?: boolean; receiveShadow?: boolean;
  /** Vertex sway amplitude in metres at the top of the model (foliage); 0 = rigid. */
  wind?: number;
  userData?: Record<string, unknown>;
}) {
  const gltf = useGLB(module);
  return gltf ? <Instances gltf={gltf} placements={placements} height={height} castShadow={castShadow} receiveShadow={receiveShadow} wind={wind} userData={userData} /> : null;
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

function Instances({ gltf, placements, height, castShadow, receiveShadow, wind, userData }: {
  gltf: GLTF; placements: Placement[]; height: number; castShadow: boolean; receiveShadow: boolean; wind: number; userData?: Record<string, unknown>;
}) {
  const { parts, fit, rawTop } = useMemo(() => {
    const fit = fitToHeight(gltf.scene, height);
    const box = new THREE.Box3().setFromObject(gltf.scene);
    const parts = meshParts(gltf.scene).map(p => ({
      ...p,
      material: wind > 0
        ? (Array.isArray(p.material) ? p.material.map(m => windify(m, box.max.y, wind / fit.scale)) : windify(p.material, box.max.y, wind / fit.scale))
        : p.material,
    }));
    return { parts, fit, rawTop: box.max.y };
  }, [gltf, height, wind]);
  useEffect(() => () => parts.forEach(p => {
    if (wind > 0) (Array.isArray(p.material) ? p.material : [p.material]).forEach(m => m.dispose());
  }), [parts, wind]);
  const refs = useRef<(THREE.InstancedMesh | null)[]>([]);
  useEffect(() => {
    const o = new THREE.Object3D(), m = new THREE.Matrix4();
    parts.forEach((part, i) => {
      const mesh = refs.current[i];
      if (!mesh) return;
      placements.forEach((p, k) => {
        const s = fit.scale * (p.scale ?? 1);
        o.position.set(p.x, (p.y ?? 0) + fit.yOffset * (p.scale ?? 1), p.z);
        o.rotation.set(0, p.rot ?? 0, 0);
        o.scale.setScalar(s);
        o.updateMatrix();
        m.multiplyMatrices(o.matrix, part.matrix);
        mesh.setMatrixAt(k, m);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    });
  }, [parts, placements, fit, rawTop]);
  return <group>{parts.map((part, i) => <instancedMesh key={i} ref={el => { refs.current[i] = el; }}
    args={[part.geometry, part.material, placements.length]} castShadow={castShadow} receiveShadow={receiveShadow} userData={{ noCast: !castShadow, ...userData }} />)}</group>;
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
  useEffect(() => () => { mixer?.stopAllAction(); if (model) mixer?.uncacheRoot(model); }, [mixer, model]);
  return model ? <primitive object={model} /> : null;
}
