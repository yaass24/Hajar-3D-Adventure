import React, { useEffect, useMemo, useRef } from 'react';
import { Platform } from 'react-native';
import * as THREE from 'three';
import { useFrame, useThree } from '@/components/oasis-3d/runtime';
import { GraphicsProfile, createGovernor, stepGovernor } from '@/constants/graphicsQuality';
import { GradePreset, gradeGLSL } from '@/constants/colorGrade';
import { graphicsDowngrades, reportSlowFrames } from '@/hooks/useGraphics';
import { releaseSurfaces, setAnisotropy } from './proceduralTextures';

/* ---------------- shared wind / water clock ---------------- */

/**
 * One time uniform shared by every wind-swayed or animated-water material, advanced once per frame
 * by <SceneClock />. Materials read `SCENE_TIME` in onBeforeCompile.
 */
export const SCENE_TIME = { value: 0 };
export const WIND_STRENGTH = { value: 1 };

export function SceneClock({ wind }: { wind: boolean }) {
  useEffect(() => { WIND_STRENGTH.value = wind ? 1 : 0; }, [wind]);
  useFrame((_, delta) => { SCENE_TIME.value += Math.min(delta, 0.1); });
  return null;
}

/* ---------------- renderer + image-based lighting ---------------- */

export type EnvironmentPreset = 'oasis-day';

const ENV_PRESETS: Record<EnvironmentPreset, { zenith: string; horizon: string; ground: string; sun: string; sunDir: [number, number, number]; sunPower: number; brightness: number }> = {
  // Clear Al-Ahsa morning: blue zenith, pale warm haze at the horizon, sand and palm green below.
  'oasis-day': { zenith: '#4F8FCF', horizon: '#E9DCC3', ground: '#8A7A55', sun: '#FFE7C4', sunDir: [-0.55, 0.62, 0.42], sunPower: 6, brightness: 0.55 },
};

/** Small HDR sky scene, rendered once into a prefiltered (PMREM) environment map. */
function buildEnvironmentScene(preset: EnvironmentPreset) {
  const p = ENV_PRESETS[preset];
  const scene = new THREE.Scene();
  const sky = new THREE.SphereGeometry(10, 48, 24);
  const pos = sky.getAttribute('position'), colors = new Float32Array(pos.count * 3);
  const zen = new THREE.Color(p.zenith), hor = new THREE.Color(p.horizon), gnd = new THREE.Color(p.ground), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 10;
    if (y >= 0) c.copy(hor).lerp(zen, Math.pow(y, 0.6));
    else c.copy(hor).lerp(gnd, Math.min(1, -y * 3));
    c.multiplyScalar(p.brightness);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  sky.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const skyMaterial = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, depthWrite: false });
  scene.add(new THREE.Mesh(sky, skyMaterial));
  // A bright sun disc gives metals, water and glossy dates a believable highlight direction.
  const sunGeometry = new THREE.SphereGeometry(0.7, 16, 8);
  const sunMaterial = new THREE.MeshBasicMaterial({ color: new THREE.Color(p.sun).multiplyScalar(p.sunPower) });
  const sun = new THREE.Mesh(sunGeometry, sunMaterial);
  sun.position.set(...p.sunDir).normalize().multiplyScalar(8.5);
  scene.add(sun);
  const dispose = () => { sky.dispose(); skyMaterial.dispose(); sunGeometry.dispose(); sunMaterial.dispose(); };
  return { scene, dispose };
}

/**
 * Renderer configuration for a stage canvas:
 * - ACES Filmic tone mapping with a per-stage exposure, sRGB output (explicit, not left to defaults).
 * - Anisotropic filtering for the procedural ground and bark textures.
 * - Optional image-based lighting from a generated sky (web only: PMREM render targets are not
 *   reliable on every Expo GL device, so the native app keeps the existing hemisphere lighting).
 * - Frees the shared procedural textures when the canvas goes away.
 */
const CUSTOM_PLACEHOLDER = 'vec3 CustomToneMapping( vec3 color ) { return color; }';
let originalToneMappingChunk: string | null = null;

export function RendererSetup({ profile, exposure = 1, environment, grade }: { profile: GraphicsProfile; exposure?: number; environment?: EnvironmentPreset | null; grade?: GradePreset }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    // Colour grade (white balance, saturation, contrast) inside three's tone-mapping hook:
    // no extra render pass, same result on web and native. Falls back to plain ACES if the
    // hook is not where this three version is expected to have it.
    originalToneMappingChunk ??= THREE.ShaderChunk.tonemapping_pars_fragment;
    const graded = !!grade && originalToneMappingChunk.includes(CUSTOM_PLACEHOLDER);
    THREE.ShaderChunk.tonemapping_pars_fragment = graded && grade
      ? originalToneMappingChunk.replace(CUSTOM_PLACEHOLDER, gradeGLSL(grade))
      : originalToneMappingChunk;
    gl.toneMapping = graded ? THREE.CustomToneMapping : THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = grade ? grade.exposure : exposure;
    gl.outputColorSpace = THREE.SRGBColorSpace;
    scene.traverse(o => {
      const m = (o as THREE.Mesh).material;
      (Array.isArray(m) ? m : m ? [m] : []).forEach(x => { x.needsUpdate = true; });
    });
    return () => { if (originalToneMappingChunk) THREE.ShaderChunk.tonemapping_pars_fragment = originalToneMappingChunk; };
  }, [gl, scene, exposure, grade]);
  useEffect(() => {
    gl.shadowMap.type = profile.softShadows ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    gl.shadowMap.needsUpdate = true;
  }, [gl, profile.softShadows]);
  useEffect(() => {
    const max = typeof gl.capabilities?.getMaxAnisotropy === 'function' ? gl.capabilities.getMaxAnisotropy() : 1;
    setAnisotropy(Math.min(max, profile.anisotropy));
  }, [gl, profile.anisotropy]);
  const useEnvironment = !!environment && profile.environmentLighting && Platform.OS === 'web';
  useEffect(() => {
    if (!useEnvironment || !environment) return;
    let pmrem: THREE.PMREMGenerator | null = null, target: THREE.WebGLRenderTarget | null = null;
    const env = buildEnvironmentScene(environment);
    const previous = scene.environment;
    try {
      pmrem = new THREE.PMREMGenerator(gl);
      target = pmrem.fromScene(env.scene, 0.04);
      scene.environment = target.texture;
    } catch (error) {
      // Lighting falls back to the scene's own lights; the stage keeps working.
      if (__DEV__) console.warn('[RendererSetup] environment lighting unavailable:', error);
    }
    return () => {
      scene.environment = previous;
      target?.dispose(); pmrem?.dispose(); env.dispose();
    };
  }, [gl, scene, environment, useEnvironment]);
  useEffect(() => () => releaseSurfaces(), []);
  return null;
}

/** Whether a stage is actually lit by the environment map (lets scenes soften their fill lights). */
export function environmentActive(profile: GraphicsProfile) {
  return profile.environmentLighting && Platform.OS === 'web';
}

/* ---------------- sun that follows the player ---------------- */

/**
 * Directional sun whose shadow box travels with the player, so every part of a long stage gets
 * shadows of the same sharpness (a fixed box left the far half of the oasis, the lake, unshadowed).
 * The box is snapped to whole shadow-map texels to stop shadow edges shimmering while walking.
 */
export function FollowSun({ focus, offset, color, intensity, profile, extent = 15 }: {
  focus: React.RefObject<{ x: number; z: number }>;
  offset: [number, number, number];
  color: string;
  intensity: number;
  profile: GraphicsProfile;
  extent?: number;
}) {
  const light = useRef<THREE.DirectionalLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  const { scene } = useThree();
  useEffect(() => { scene.add(target); return () => { scene.remove(target); }; }, [scene, target]);
  useEffect(() => {
    const l = light.current;
    if (!l) return;
    l.target = target;
    const size = profile.shadowMapSize;
    l.castShadow = size > 0;
    if (l.shadow.mapSize.x !== size) {
      l.shadow.mapSize.set(size, size);
      l.shadow.map?.dispose();
      l.shadow.map = null;
    }
    const cam = l.shadow.camera;
    cam.left = -extent; cam.right = extent; cam.top = extent; cam.bottom = -extent;
    cam.near = 1; cam.far = 60;
    cam.updateProjectionMatrix();
    l.shadow.bias = -0.0004;
    l.shadow.normalBias = 0.05;
    l.shadow.radius = profile.softShadows ? 3 : 1;
  }, [profile.shadowMapSize, profile.softShadows, extent, target]);
  useFrame(() => {
    const l = light.current, f = focus.current;
    if (!l || !f) return;
    const texel = (extent * 2) / Math.max(256, profile.shadowMapSize);
    const x = Math.round(f.x / texel) * texel, z = Math.round(f.z / texel) * texel;
    target.position.set(x, 0, z);
    l.position.set(x + offset[0], offset[1], z + offset[2]);
    target.updateMatrixWorld();
  });
  return <directionalLight ref={light} color={color} intensity={intensity} />;
}

/* ---------------- frame-rate governor ---------------- */

/** Measures real frame times and asks for one tier lower (Auto only) when a stage runs slowly. */
export function QualityGovernor({ enabled }: { enabled: boolean }) {
  const state = useRef(createGovernor());
  useFrame((_, delta) => {
    if (!enabled) return;
    const step = stepGovernor(state.current, delta, graphicsDowngrades());
    state.current = step.state;
    if (step.downgrade) reportSlowFrames();
  });
  return null;
}
