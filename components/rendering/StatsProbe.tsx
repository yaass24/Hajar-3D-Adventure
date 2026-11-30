import React, { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useFrame, useThree } from '@/components/oasis-3d/runtime';
import { T } from '@/components/ui';
import { currentGraphics } from '@/hooks/useGraphics';
import { measureTextureMemory, type TextureMemory } from './textureMemory';

/** Rolling renderer statistics, readable by automated captures (`window.__hajarStats`) and the overlay. */
export interface RenderStats {
  fps: number;
  frameMs: number;
  worstFrameMs: number;
  calls: number;
  triangles: number;
  geometries: number;
  textures: number;
  programs: number;
  frames: number;
  tier: string;
  dpr: number;
  /** Decoded GPU texture memory (MB), shadow maps (MB), texture counts; refreshed every 60 frames. */
  textureMB?: number;
  shadowMB?: number;
  uniqueTextures?: number;
  duplicateTextures?: number;
  largestTextures?: string[];
}

export const RENDER_STATS: { current: RenderStats | null } = { current: null };
/** Texture-memory probing costs a scene traversal: only for ?perf=1, automated browsers and test pages. */
export const TEXTURE_PROBE = { on: false };
function textureProbeOn() {
  if (TEXTURE_PROBE.on) return true;
  return Platform.OS === 'web' && typeof navigator !== 'undefined' && ((navigator as { webdriver?: boolean }).webdriver === true || perfRequested());
}

/** True on web when the page URL has `?perf=1` (on-device performance measurement). */
export function perfRequested() {
  return Platform.OS === 'web' && typeof window !== 'undefined' && /[?&]perf=1\b/.test(window.location?.search ?? '');
}

/** Place inside a canvas. Measures real frame times over the last 120 frames. */
export function StatsProbe() {
  const { gl, scene } = useThree();
  const times = useRef<number[]>([]);
  const tex = useRef<TextureMemory | null>(null);
  const frames = useRef(0);
  useFrame((_, delta) => {
    const t = times.current;
    t.push(delta * 1000);
    if (t.length > 120) t.shift();
    frames.current += 1;
    if (frames.current % 60 === 1 && textureProbeOn()) tex.current = measureTextureMemory(scene);
    const avg = t.reduce((a, b) => a + b, 0) / t.length;
    const info = gl.info;
    const stats: RenderStats = {
      fps: avg > 0 ? 1000 / avg : 0,
      frameMs: avg,
      worstFrameMs: Math.max(...t),
      calls: info.render.calls,
      triangles: info.render.triangles,
      geometries: info.memory.geometries,
      textures: info.memory.textures,
      programs: info.programs?.length ?? 0,
      frames: frames.current,
      tier: currentGraphics().tier,
      dpr: gl.getPixelRatio(),
      textureMB: tex.current?.textureMB, shadowMB: tex.current?.shadowMB,
      uniqueTextures: tex.current?.uniqueTextures, duplicateTextures: tex.current?.duplicateTextures, largestTextures: tex.current?.largest,
    };
    RENDER_STATS.current = stats;
    if (Platform.OS === 'web' && typeof window !== 'undefined') (window as unknown as { __hajarStats?: RenderStats }).__hajarStats = stats;
  });
  return null;
}

/** Small on-screen readout for `?perf=1`, refreshed twice a second. Not shown otherwise. */
export function PerfOverlay() {
  const [stats, setStats] = useState<RenderStats | null>(null);
  useEffect(() => {
    const id = setInterval(() => setStats(RENDER_STATS.current ? { ...RENDER_STATS.current } : null), 500);
    return () => clearInterval(id);
  }, []);
  if (!stats) return null;
  return <View pointerEvents="none" style={s.box} testID="perf-overlay">
    <T style={s.text}>{`${stats.fps.toFixed(0)} FPS · ${stats.frameMs.toFixed(1)} ms (worst ${stats.worstFrameMs.toFixed(0)})`}</T>
    <T style={s.text}>{`calls ${stats.calls} · tris ${(stats.triangles / 1000).toFixed(0)}k · tex ${stats.textures} · prog ${stats.programs}`}</T>
    <T style={s.text}>{`tier ${stats.tier} · dpr ${stats.dpr.toFixed(2)}`}</T>
  </View>;
}

const s = StyleSheet.create({
  box: { position: 'absolute', left: 8, top: 8, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, zIndex: 50 },
  text: { color: '#fff', fontSize: 11, lineHeight: 16, textAlign: 'left', writingDirection: 'ltr' },
});
