import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@/components/oasis-3d/runtime';
import { ScatteredModel, SkinnedCharacter } from '@/components/assets/AssetComponents';
import { ASSET_STATS, cachedModelCount, modelsSupported, setModelGraceMs, useGLB } from '@/components/assets/loaders';
import { StatsProbe, RENDER_STATS, TEXTURE_PROBE } from '@/components/rendering/StatsProbe';
import { measureTextureMemory } from '@/components/rendering/textureMemory';
import { moveWithCollision, PLAYER_RADIUS } from '@/constants/oasisWorld';
import { TEST_ASSETS } from '@/assets/test';

/**
 * Technical proof of concept (temporary test assets only; see scripts/assets/fetch-test-assets.mjs).
 * Verifies on web and native: GLB loading, PBR textures, skeletal clips, lights and shadows, the
 * game's circle collision against a model, scripted movement, shared caching, disposal, memory and
 * load time. Results: window.__hajarPoc (web) and a `[HAJAR_POC] {json}` console line (native logcat).
 */
type Phase = 'loading' | 'walk' | 'unmounted' | 'remount' | 'cycleOff' | 'cycleOn' | 'dense' | 'denseFlat' | 'done';
const CONTENT: Phase[] = ['loading', 'walk', 'remount', 'cycleOn'];
interface Sample { frames: number; tris: number; calls: number; ms: number }
interface PocResult {
  platform: string; supported: boolean; phase: Phase; clips: string[]; characterSize: number[];
  loadMs: Record<string, number>; firstFrameMs: number | null;
  collision: { rockRadius: number; minGap: number | null; penetrated: boolean };
  cache: { loads: number; hits: number; disposed: number; cachedNow: number };
  gpu: { before?: Gpu; loaded?: Gpu; afterDispose?: Gpu; remount?: Gpu };
  jsHeapMB: number | null; fps: number | null; errors: string[]; pass: Record<string, boolean>;
  textureMB: { loaded?: number; dense?: number; shadowMB?: number; duplicates?: number; largest?: string[] };
  cycles: { geometries: number; textures: number; heapMB: number | null }[];
  dense: { instances: number; lod?: { avgTriangles: number; avgCalls: number; avgFrameMs: number; levelCounts?: number[] }; flat?: { avgTriangles: number; avgCalls: number; avgFrameMs: number } };
}
interface Gpu { geometries: number; textures: number; calls: number; triangles: number }

const ROCK = { x: 2.2, z: 0 };
const ROCKS = Array.from({ length: 24 }, (_, i) => ({ x: Math.cos(i / 24 * Math.PI * 2) * 6.5, z: Math.sin(i / 24 * Math.PI * 2) * 6.5 - 2, rot: i, scale: 0.5 + (i % 3) * 0.25 }));
const T0 = Date.now();
const WALK_MS = 9000;
const LAST_GPU: { current: Gpu | null } = { current: null };
const LAST_SCENE: { current: THREE.Scene | null } = { current: null };
const CYCLES = 5;

function report(r: PocResult) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') (window as unknown as { __hajarPoc?: PocResult }).__hajarPoc = r;
  console.log(`[HAJAR_POC] ${JSON.stringify(r)}`);
}

function GpuProbe({ onGpu }: { onGpu: (g: Gpu) => void }) {
  const { gl, scene } = useThree();
  LAST_SCENE.current = scene;
  useFrame(() => onGpu({ geometries: gl.info.memory.geometries, textures: gl.info.memory.textures, calls: gl.info.render.calls, triangles: gl.info.render.triangles }));
  return null;
}

function Walker({ walking, pos, onModel, rockRadius }: { walking: React.RefObject<boolean>; pos: React.MutableRefObject<{ x: number; z: number }>; onModel: (m: THREE.Object3D, clips: string[]) => void; rockRadius: number }) {
  const group = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (!walking.current || rockRadius <= 0) return;
    // Walk straight at the rock: the game's collision must stop the character at its edge.
    // Fixed 50 ms substeps so the result does not depend on the frame rate.
    for (let left = Math.min(dt, 0.5); left > 1e-4; left -= 0.05) {
      pos.current = moveWithCollision(pos.current, 1.2 * Math.min(left, 0.05), 0, PLAYER_RADIUS, [{ x: ROCK.x, z: ROCK.z, r: rockRadius }]);
    }
    group.current?.position.set(pos.current.x, 0, pos.current.z);
  });
  return <group ref={group} position={[pos.current.x, 0, pos.current.z]} rotation={[0, Math.PI / 2, 0]}>
    <SkinnedCharacter module={TEST_ASSETS.character} walking={walking} height={0.9} onModel={onModel} />
  </group>;
}

/** Collision circle derived from the model itself (height-normalised footprint), like a stage would. Unmounts with the scene content. */
function RockCollider({ onRadius }: { onRadius: (r: number) => void }) {
  const env = useGLB(TEST_ASSETS.environment);
  useEffect(() => {
    if (!env) return;
    const size = new THREE.Box3().setFromObject(env.scene).getSize(new THREE.Vector3());
    onRadius(+(Math.max(size.x, size.z) / 2 * (1.2 / size.y)).toFixed(3));
  }, [env, onRadius]);
  return null;
}

const DENSE = (() => {
  const out: { x: number; z: number; rot: number; scale: number }[] = [];
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 30; i++) for (let j = 0; j < 30; j++) out.push({ x: (i - 15) * 4.6 + rnd() * 2, z: -(j * 4.6) + rnd() * 2, rot: rnd() * 6, scale: 0.6 + rnd() * 0.8 });
  return out;
})();

/** 900 instanced copies over 140 x 140 m with a moving camera: LOD on vs off. */
function DenseField({ lod, sample }: { lod: boolean; sample: React.MutableRefObject<Sample> }) {
  const { camera, gl } = useThree();
  const t = useRef(0);
  const start = useRef(Date.now());
  useFrame((_, dt) => {
    // Warm-up (wall clock): shader compilation and first uploads are not part of the measurement.
    if (Date.now() - start.current < 2000) return;
    t.current += Math.min(dt, 0.1);
    camera.position.set(Math.sin(t.current * 0.25) * 20, 6, 12 - t.current * 6);
    camera.lookAt(camera.position.x * 0.5, 0, camera.position.z - 30);
    const sm = sample.current;
    sm.frames++; sm.tris += gl.info.render.triangles; sm.calls += gl.info.render.calls; sm.ms += dt * 1000;
  });
  return <ScatteredModel module={TEST_ASSETS.environment} lods={lod ? TEST_ASSETS.environmentLods : undefined} placements={DENSE} height={1.4} />;
}

/** Holds the LOD files from the start, so the dense measurement does not include their loading. */
function LodHolder() {
  useGLB(TEST_ASSETS.environmentLods?.[0]);
  useGLB(TEST_ASSETS.environmentLods?.[1]);
  return null;
}

function Scene({ phase, result, setPhase, sample }: { phase: Phase; result: React.MutableRefObject<PocResult>; setPhase: (p: Phase) => void; sample: React.MutableRefObject<Sample> }) {
  const walking = useRef(false);
  const pos = useRef({ x: -1.5, z: 0 });
  const [rockRadius, setRockRadius] = useState(0);
  const gpu = useRef<Gpu | null>(null);
  const show = CONTENT.includes(phase);
  const onModel = useCallback((m: THREE.Object3D, clips: string[]) => {
    const size = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3());
    result.current.clips = clips;
    result.current.characterSize = [size.x, size.y, size.z].map(v => +v.toFixed(3));
    if (result.current.firstFrameMs === null) result.current.firstFrameMs = Date.now() - T0;
    walking.current = true;
    if (phase === 'loading') setPhase('walk');
  }, [phase, result, setPhase]);
  useFrame(() => {
    const r = result.current;
    r.collision.rockRadius = rockRadius;
    if (rockRadius > 0 && phase === 'walk') {
      const gap = Math.hypot(pos.current.x - ROCK.x, pos.current.z - ROCK.z) - (rockRadius + PLAYER_RADIUS);
      r.collision.minGap = r.collision.minGap === null ? gap : Math.min(r.collision.minGap, gap);
      r.collision.penetrated = r.collision.minGap < -0.01;
    }
  });
  return <>
    <color attach="background" args={['#9FD3F7']} />
    <hemisphereLight args={['#E8F1FF', '#E3DFD6', 1.2]} />
    <directionalLight position={[3, 5, 3]} intensity={3} color="#FFFAF2" castShadow shadow-mapSize={[1024, 1024]}
      shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[10, 48]} /><meshStandardMaterial color="#E8D3AE" roughness={0.95} /></mesh>
    {show ? <Walker walking={walking} pos={pos} onModel={onModel} rockRadius={rockRadius} /> : null}
    {phase === 'remount' ? <group position={[-2.5, 0, 1.2]}><SkinnedCharacter module={TEST_ASSETS.character} walking={{ current: false }} height={0.9} /></group> : null}
    <LodHolder />
    {phase === 'dense' || phase === 'denseFlat' ? <DenseField key={phase} lod={phase === 'dense'} sample={sample} /> : null}
    {show ? <>
      <RockCollider onRadius={setRockRadius} />
      <ScatteredModel module={TEST_ASSETS.environment} placements={[{ x: ROCK.x, z: ROCK.z, rot: 0.4 }]} height={1.2} />
      <ScatteredModel module={TEST_ASSETS.environment} placements={ROCKS} height={1.0} />
    </> : null}
    <GpuProbe onGpu={g => {
      gpu.current = g;
      const slot = phase === 'loading' ? 'before' : phase === 'walk' ? 'loaded' : phase === 'unmounted' ? 'afterDispose' : phase === 'remount' ? 'remount' : null;
      if (slot && !(slot === 'before' && result.current.gpu.before)) result.current.gpu[slot] = g;
      LAST_GPU.current = g;
    }} />
    <StatsProbe />
  </>;
}

export default function TechPoc() {
  const [phase, setPhase] = useState<Phase>('loading');
  const result = useRef<PocResult>({
    platform: Platform.OS, supported: modelsSupported(), phase: 'loading', clips: [], characterSize: [], loadMs: {}, firstFrameMs: null,
    collision: { rockRadius: 0, minGap: null, penetrated: false }, cache: { loads: 0, hits: 0, disposed: 0, cachedNow: 0 },
    gpu: {}, jsHeapMB: null, fps: null, errors: [], pass: {}, textureMB: {}, cycles: [], dense: { instances: DENSE.length },
  });
  const sample = useRef<Sample>({ frames: 0, tris: 0, calls: 0, ms: 0 });
  const cycle = useRef(0);
  useEffect(() => { setModelGraceMs(500); TEXTURE_PROBE.on = true; return () => { TEXTURE_PROBE.on = false; }; }, []);
  // Scripted timeline: walk 6 s -> unmount everything (dispose) -> remount two characters (reload + shared cache) -> done.
  useEffect(() => {
    const at = (ms: number, f: () => void) => setTimeout(f, ms);
    if (phase === 'walk') { const t = at(WALK_MS, () => setPhase('unmounted')); return () => clearTimeout(t); }
    if (phase === 'unmounted') { const t = at(3000, () => setPhase('remount')); return () => clearTimeout(t); }
    if (phase === 'remount') { const t = at(4000, () => setPhase('cycleOff')); return () => clearTimeout(t); }
    // Repeated load / unload (stage transitions): GPU resources must return to the same level every time.
    if (phase === 'cycleOff') { const t = at(2000, () => { cycle.current++; setPhase(cycle.current >= CYCLES ? 'dense' : 'cycleOn'); }); return () => clearTimeout(t); }
    if (phase === 'cycleOn') { const t = at(2500, () => setPhase('cycleOff')); return () => clearTimeout(t); }
    if (phase === 'dense' || phase === 'denseFlat') {
      sample.current = { frames: 0, tris: 0, calls: 0, ms: 0 };
      const t = at(10000, () => {
        const sm = sample.current, n = Math.max(1, sm.frames);
        const avg = { avgTriangles: Math.round(sm.tris / n), avgCalls: Math.round(sm.calls / n), avgFrameMs: +(sm.ms / n).toFixed(1) };
        if (phase === 'dense') {
          result.current.dense.lod = { ...avg, levelCounts: (globalThis as { __hajarLod?: number[] }).__hajarLod };
          setPhase('denseFlat');
        } else { result.current.dense.flat = avg; setPhase('done'); }
      });
      return () => clearTimeout(t);
    }
    if (phase === 'loading') { const t = at(90000, () => { result.current.errors.push('timeout: models did not load in 60 s'); setPhase('done'); }); return () => clearTimeout(t); }
  }, [phase]);
  useEffect(() => {
    const r = result.current;
    r.phase = phase;
    r.loadMs = { ...ASSET_STATS.loadMs };
    if (phase === 'done' && !r.firstFrameMs) r.errors.push('no model frame');
    r.errors = [...r.errors.filter(e => e.startsWith('timeout')), ...ASSET_STATS.errors];
    r.cache = { loads: ASSET_STATS.loads, hits: ASSET_STATS.cacheHits, disposed: ASSET_STATS.disposed, cachedNow: cachedModelCount() };
    const mem = (globalThis as { performance?: { memory?: { usedJSHeapSize: number } } }).performance?.memory;
    r.jsHeapMB = mem ? +(mem.usedJSHeapSize / 1048576).toFixed(1) : null;
    r.fps = RENDER_STATS.current ? +RENDER_STATS.current.fps.toFixed(1) : null;
    if (phase === 'unmounted' || phase === 'cycleOff') {
      // Read after the disposal grace period has passed (500 ms) and a frame has been drawn.
      setTimeout(() => {
        const g = LAST_GPU.current;
        if (g && phase === 'cycleOff') r.cycles.push({ geometries: g.geometries, textures: g.textures, heapMB: r.jsHeapMB });
      }, 1600);
    }
    if (phase === 'remount') setTimeout(() => {
      // Decoded texture memory of the full test scene (two characters + rocks), measured directly.
      if (!LAST_SCENE.current) return;
      const m = measureTextureMemory(LAST_SCENE.current);
      r.textureMB.loaded = m.textureMB; r.textureMB.shadowMB = m.shadowMB; r.textureMB.duplicates = m.duplicateTextures; r.textureMB.largest = m.largest;
    }, 2500);
    if (phase === 'denseFlat' && LAST_SCENE.current) r.textureMB.dense = measureTextureMemory(LAST_SCENE.current).textureMB;
    if (phase === 'done') {
      const g = r.gpu;
      r.pass = {
        modelLoading: r.clips.length > 0 && r.firstFrameMs !== null,
        skeletalClips: r.clips.length >= 2,
        pbrTextures: (r.textureMB.loaded ?? 0) > 1 && (r.textureMB.largest ?? []).some(t => /nor/i.test(t)),
        collision: r.collision.minGap !== null && !r.collision.penetrated && r.collision.minGap < 0.05,
        // After unmount only the ground plane geometry and the shadow map texture may remain.
        disposal: ASSET_STATS.disposed >= 2 && (g.afterDispose?.geometries ?? 1e9) <= 1 && (g.afterDispose?.textures ?? 1e9) <= 1,
        cacheSharing: ASSET_STATS.cacheHits >= 1,
        noGrowthOverCycles: r.cycles.length >= 3 && r.cycles[r.cycles.length - 1].geometries <= r.cycles[0].geometries && r.cycles[r.cycles.length - 1].textures <= r.cycles[0].textures,
        lodReducesTriangles: !!r.dense.lod && !!r.dense.flat && r.dense.lod.avgTriangles < r.dense.flat.avgTriangles * 0.6,
        textureMemoryMeasured: typeof r.textureMB.loaded === 'number',
        noDuplicateTextures: (r.textureMB.duplicates ?? 1) === 0,
      };
    }
    report(r);
  }, [phase]);
  const supported = modelsSupported() && !!TEST_ASSETS.character;
  return <View style={s.root} testID="tech-poc">
    {supported ? <Canvas shadows dpr={Platform.OS === 'web' ? [1, 2] : 1} gl={{ antialias: true, preserveDrawingBuffer: true }} camera={{ position: [0, 2.4, 5.5], fov: 45 }}
      onCreated={({ camera }) => camera.lookAt(0.3, 0.5, 0)}>
      <Scene phase={phase} result={result} setPhase={setPhase} sample={sample} />
    </Canvas> : <Text style={s.msg}>{TEST_ASSETS.character ? 'models not supported on this platform' : 'no test assets in this build (CI only)'}</Text>}
    <Text style={s.phase} testID="tech-poc-phase">{phase}</Text>
  </View>;
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#9FD3F7' },
  msg: { margin: 24, fontSize: 16 },
  phase: { position: 'absolute', top: 8, left: 8, fontSize: 14, color: '#123' },
});
