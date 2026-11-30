import * as THREE from 'three';

/**
 * Decoded GPU texture memory of everything in a scene (not file size): width × height × bytes per
 * texel, × 4/3 when mipmapped. Shared images are counted once (by texture source); textures that
 * hold an identical image under a different source are reported as duplicates.
 */
export interface TextureMemory { textureMB: number; uniqueTextures: number; duplicateTextures: number; shadowMB: number; largest: string[] }

function texelBytes(t: THREE.Texture) {
  const type = t.type;
  const perChannel = type === THREE.FloatType ? 4 : type === THREE.HalfFloatType ? 2 : 1;
  const channels = t.format === THREE.RedFormat ? 1 : t.format === THREE.RGFormat ? 2 : 4;
  return perChannel * channels;
}

export function measureTextureMemory(scene: THREE.Object3D, extra: (THREE.Texture | null | undefined)[] = []): TextureMemory {
  const sources = new Map<string, { bytes: number; label: string; key: string }>();
  const visit = (t: THREE.Texture | null | undefined) => {
    if (!t || !(t as THREE.Texture).isTexture) return;
    const img = t.image as { width?: number; height?: number; data?: { localUri?: string } } | undefined;
    const w = img?.width ?? 0, h = img?.height ?? 0;
    if (!w || !h) return;
    const id = t.source?.uuid ?? t.uuid;
    if (sources.has(id)) return;
    const mip = t.generateMipmaps || t.minFilter === THREE.LinearMipmapLinearFilter ? 4 / 3 : 1;
    const bytes = w * h * texelBytes(t) * mip;
    sources.set(id, { bytes, label: `${t.name || 'texture'} ${w}x${h}`, key: `${t.name}|${w}x${h}|${img?.data?.localUri ?? ''}` });
  };
  scene.traverse(o => {
    const mesh = o as THREE.Mesh;
    if (mesh.material) for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      for (const v of Object.values(m)) visit(v as THREE.Texture);
      const u = (m as THREE.ShaderMaterial).uniforms;
      if (u) for (const k of Object.keys(u)) visit(u[k]?.value as THREE.Texture);
    }
  });
  if ((scene as THREE.Scene).background) visit((scene as THREE.Scene).background as THREE.Texture);
  if ((scene as THREE.Scene).environment) visit((scene as THREE.Scene).environment);
  extra.forEach(visit);
  let shadow = 0;
  scene.traverse(o => {
    const l = o as THREE.DirectionalLight;
    if (l.isLight && l.castShadow && l.shadow?.map) shadow += l.shadow.mapSize.x * l.shadow.mapSize.y * 4;
  });
  const keys = new Map<string, number>();
  let dup = 0;
  for (const s of sources.values()) {
    if (!s.key.startsWith('|')) { const n = (keys.get(s.key) ?? 0) + 1; keys.set(s.key, n); if (n > 1) dup++; }
  }
  const total = [...sources.values()].reduce((a, s) => a + s.bytes, 0);
  const largest = [...sources.values()].sort((a, b) => b.bytes - a.bytes).slice(0, 5).map(s => `${s.label} ${(s.bytes / 1048576).toFixed(1)} MB`);
  return { textureMB: +(total / 1048576).toFixed(1), uniqueTextures: sources.size, duplicateTextures: dup, shadowMB: +(shadow / 1048576).toFixed(1), largest };
}
