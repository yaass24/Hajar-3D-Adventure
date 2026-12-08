import * as THREE from 'three';
import { mulberry32 } from '@/constants/oasisWorld';

/** Small offline textures: no DOM canvas, remote image, or native image decoder needed. */
export function makeTexture(kind: 'sand' | 'bark' | 'wicker' | 'izar' | 'scarf') {
  const size = 64, data = new Uint8Array(size * size * 4), random = mulberry32(127);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let color: number[];
    const noise = kind === 'sand' ? random() * 8 - 4 : random() * 20 - 10;
    if (kind === 'sand') color = [208 + noise, 184 + noise, 140 + noise];
    else if (kind === 'bark') {
      const ridge = Math.sin(x * 0.65 + Math.floor(y / 12) * 2) * 17 + (y % 12 < 2 ? -26 : 0);
      color = [115 + ridge + noise, 83 + ridge + noise, 51 + ridge + noise];
    } else if (kind === 'wicker') {
      const weave = ((Math.floor(x / 4) + Math.floor(y / 4)) % 2 ? 24 : -12) + (x % 4 === 0 || y % 4 === 0 ? -24 : 0);
      color = [180 + weave, 144 + weave, 87 + weave];
    } else {
      const small = Math.floor(x / 3) % 2 !== Math.floor(y / 3) % 2;
      const line = x % 16 < 2 || y % 16 < 2;
      color = kind === 'izar'
        ? (line ? [62, 45, 30] : small ? [147, 123, 91] : [225, 210, 182])
        : (line || small ? [162, 55, 49] : [240, 229, 211]);
    }
    const i = (y * size + x) * 4;
    for (let c = 0; c < 3; c++) data[i + c] = Math.max(0, Math.min(255, color[c]));
    data[i + 3] = 255;
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  // Smooth filtering: the default nearest filter made the ground look like pixel art.
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.repeat.set(kind === 'sand' ? 22 : 2, kind === 'sand' ? 22 : 2);
  texture.needsUpdate = true;
  return texture;
}

/** Many individually shaped leaflets, merged into a single reusable crown geometry. */
export function makePalmCrown({ faceFrame = false }: { faceFrame?: boolean } = {}) {
  const vertices: number[] = [];
  for (let f = 0; f < 15; f++) {
    const baseAngle = f * Math.PI * 2 / 15;
    const front = Math.max(0, Math.cos(baseAngle));
    const a = faceFrame && front > 0.45
      ? baseAngle + (Math.sin(baseAngle) >= 0 ? 1 : -1) * 0.2 * front
      : baseAngle;
    const frontLift = faceFrame ? Math.pow(front, 4) * 0.82 : 0;
    const length = 2.4 + (f % 3) * 0.35;
    const point = (t: number, side: number, tip: boolean) => {
      const out = length * t, width = side * (tip ? 0.53 : 0.03) * Math.sin(Math.PI * t);
      const y = Math.sin(t * Math.PI) * 0.7 - t * t * 0.65 + (tip ? 0.04 : 0) + frontLift * Math.pow(t, 1.15);
      return [Math.sin(a) * out + Math.cos(a) * width, y, Math.cos(a) * out - Math.sin(a) * width];
    };
    for (let j = 1; j < 18; j++) for (const s of [-1, 1]) {
      const t = j / 19;
      vertices.push(...point(t - 0.045, 0, false), ...point(t + 0.065, s, true), ...point(t + 0.04, 0, false));
    }
    for (let j = 0; j < 19; j++) {
      const t = j / 19, next = (j + 1) / 19;
      const stem = (q: number, side: number) => {
        const p = point(q, 0, false);
        return [p[0] + Math.cos(a) * side * 0.018, p[1] + 0.012, p[2] - Math.sin(a) * side * 0.018];
      };
      vertices.push(...stem(t, -1), ...stem(next, -1), ...stem(next, 1), ...stem(t, -1), ...stem(next, 1), ...stem(t, 1));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  g.computeVertexNormals();
  return g;
}
