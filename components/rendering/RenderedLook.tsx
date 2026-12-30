import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { useFrame, useThree } from '@/components/oasis-3d/runtime';

/**
 * "Rendered" look (like an architectural walkthrough): smooth surfaces instead of faceted
 * low-poly, soft shadows, a faint studio reflection and a clearer, less hazy distance.
 * Colours stay saturated: the environment light is kept low and the scene's own lights lead.
 */
export function RenderedLook({ envIntensity = 0.35, exposure = 1.05, smoothOnly = false }: { envIntensity?: number; exposure?: number; smoothOnly?: boolean }) {
  const { gl, scene } = useThree();
  const smoothed = useRef(new Map<THREE.BufferGeometry, THREE.BufferGeometry>());
  const sweep = useRef(0);

  useEffect(() => {
    if (smoothOnly) {
      gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.shadowMap.needsUpdate = true;
      return () => { smoothed.current.forEach(g => g.dispose()); smoothed.current.clear(); };
    }
    const prev = { tone: gl.toneMapping, exposure: gl.toneMappingExposure, shadow: gl.shadowMap.type, env: scene.environment };
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = exposure;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    gl.shadowMap.needsUpdate = true;
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04).texture;
    scene.environment = env;
    (scene as THREE.Scene & { environmentIntensity?: number }).environmentIntensity = envIntensity;
    return () => {
      gl.toneMapping = prev.tone; gl.toneMappingExposure = prev.exposure; gl.shadowMap.type = prev.shadow;
      scene.environment = prev.env;
      env.dispose(); pmrem.dispose();
      smoothed.current.forEach(g => g.dispose());
      smoothed.current.clear();
    };
  }, [gl, scene, envIntensity, exposure, smoothOnly]);

  // New meshes appear as stages stream in, so sweep the scene every second.
  useFrame((_, delta) => {
    sweep.current -= delta;
    if (sweep.current > 0) return;
    sweep.current = 1;
    if (scene.fog instanceof THREE.Fog) {
      // a Fog made outside the game (the environments pack) may come without userData
      const fog = scene.fog as THREE.Fog & { userData?: Record<string, unknown> }, ud = fog.userData ?? (fog.userData = {});
      if (!ud.rendered) { fog.near = Math.max(fog.near, 40); fog.far = Math.max(fog.far, 120); ud.rendered = true; }
    }
    scene.traverse(object => {
      if (!(object instanceof THREE.Mesh) || object.userData.renderedLook) return;
      object.userData.renderedLook = true;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      let faceted = false;
      for (const m of materials) {
        if (m instanceof THREE.MeshStandardMaterial && m.flatShading) { m.flatShading = false; m.needsUpdate = true; faceted = true; }
      }
      if (!faceted || object instanceof THREE.InstancedMesh || object instanceof THREE.SkinnedMesh) return;
      const geometry = object.geometry as THREE.BufferGeometry;
      let smooth = smoothed.current.get(geometry);
      if (!smooth) {
        smooth = geometry.clone();
        smooth.deleteAttribute('normal');
        if (smooth.getAttribute('uv')) smooth.deleteAttribute('uv');
        smooth = mergeVertices(smooth, 1e-3);
        smooth.computeVertexNormals();
        smoothed.current.set(geometry, smooth);
      }
      // Keep uv-mapped geometry (textured) as it is; only plain coloured shapes are smoothed.
      if (!geometry.getAttribute('uv') || !(materials[0] as THREE.MeshStandardMaterial).map) object.geometry = smooth;
    });
  });
  return null;
}
