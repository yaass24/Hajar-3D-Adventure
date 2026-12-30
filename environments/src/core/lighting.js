// إضاءة عصر دافئة. اختيارية: تجاهلها إذا عند اللعبة إضاءتها
import * as THREE from 'three';
export const HAZE = 0xf0dcb2;
export function createLighting(quality = 'mobile') {
  const group = new THREE.Group(), sun = new THREE.DirectionalLight(0xffd296, 3.7), dir = new THREE.Vector3(-0.68, 0.52, 0.42).normalize(), r = quality === 'desktop' ? 70 : 45;
  sun.castShadow = true; sun.shadow.mapSize.setScalar(quality === 'desktop' ? 2048 : 1024); Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 260 }); sun.shadow.normalBias = 0.05; sun.shadow.bias = -0.0004;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 24), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, vertexColors: true, depthWrite: false, toneMapped: false })), p = sky.geometry.attributes.position, c = [], k = new THREE.Color(), lo = new THREE.Color(0xf7dfb0), mid = new THREE.Color(0xa9d0e6), hi = new THREE.Color(0x3f8fd0);
  for (let i = 0; i < p.count; i++) { const h = Math.max(0, p.getY(i) / 900); if (h < 0.22) k.lerpColors(lo, mid, h / 0.22); else k.lerpColors(mid, hi, (h - 0.22) / 0.78); c.push(k.r, k.g, k.b); } sky.geometry.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); sky.renderOrder = -1;
  group.add(new THREE.HemisphereLight(0xd3e8f8, 0xc99c60, 1.75), sun, sun.target, sky);
  return { group, fog: new THREE.Fog(HAZE, 160, 900), update(x, z) { sun.target.position.set(Math.round(x), 0, Math.round(z)); sun.position.copy(sun.target.position).addScaledVector(dir, 130); sky.position.set(x, 0, z); } };
}
