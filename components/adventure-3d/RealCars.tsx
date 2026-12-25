import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Street cars built from real side profiles (sedan, SUV, pickup): a bevelled extruded body with
 * curved bonnet, windscreen and roof, glossy metallic clear-coat paint, tinted glass, chrome trim,
 * head- and tail-lights, mirrors, and tyres with alloy rims. Each car type is a handful of instanced
 * meshes (paint colour per instance), so dozens of cars cost only a few draw calls.
 */

export type CarKind = 'sedan' | 'suv' | 'pickup';
export type CarPlacement = { x: number; z: number; rot: number; kind: CarKind; color: string };

const PAINTS = ['#F4F4F2', '#C9CDD2', '#9EA4AA', '#22252A', '#7E1E22', '#1E3A63', '#B9A27C', '#ECE8DE', '#3A4632', '#5A5F66'];
export const randomPaint = (r: () => number) => PAINTS[Math.floor(r() * PAINTS.length)];

type Profile = { pts: [number, number][]; width: number; glass: [number, number][]; wheelbase: number; wheelR: number; length: number };

const PROFILES: Record<CarKind, Profile> = {
  // x along the car (front = +x), y up, metres. Body outline traced from typical GCC sedans / SUVs / pickups.
  sedan: {
    length: 4.7, width: 1.8, wheelbase: 2.75, wheelR: 0.33,
    pts: [[-2.35, 0.32], [-2.38, 0.62], [-2.25, 0.86], [-1.75, 0.92], [-1.2, 1.36], [-0.2, 1.43], [0.55, 1.4], [1.15, 0.98], [2.2, 0.86], [2.36, 0.7], [2.34, 0.34]],
    glass: [[-1.62, 0.95], [-1.15, 1.31], [-0.2, 1.37], [0.5, 1.35], [1.02, 0.99]],
  },
  suv: {
    length: 4.9, width: 1.95, wheelbase: 2.85, wheelR: 0.39,
    pts: [[-2.45, 0.4], [-2.48, 1.05], [-2.4, 1.72], [-2.1, 1.8], [0.6, 1.8], [1.15, 1.18], [2.35, 1.05], [2.48, 0.85], [2.45, 0.42]],
    glass: [[-2.3, 1.12], [-2.2, 1.72], [0.55, 1.73], [1.05, 1.2]],
  },
  pickup: {
    length: 5.3, width: 1.9, wheelbase: 3.1, wheelR: 0.38,
    pts: [[-2.65, 0.42], [-2.66, 1.05], [-0.65, 1.05], [-0.6, 1.78], [0.65, 1.8], [1.2, 1.2], [2.5, 1.06], [2.66, 0.86], [2.64, 0.44]],
    glass: [[-0.52, 1.12], [-0.5, 1.72], [0.6, 1.73], [1.1, 1.22]],
  },
};

function bodyGeometry(p: Profile) {
  const s = new THREE.Shape();
  s.moveTo(p.pts[0][0], p.pts[0][1]);
  for (let i = 1; i < p.pts.length; i++) {
    const [x, y] = p.pts[i], [px, py] = p.pts[i - 1];
    s.quadraticCurveTo(px + (x - px) * 0.15, py + (y - py) * 0.85, x, y);
  }
  // underside with wheel arches
  const fx = p.wheelbase / 2, r = p.wheelR + 0.05, base = 0.3;
  s.lineTo(fx + r, base); s.absarc(fx, base, r, 0, Math.PI, false);
  s.lineTo(-fx + r, base); s.absarc(-fx, base, r, 0, Math.PI, false);
  s.lineTo(p.pts[0][0], base); s.closePath();
  const depth = p.width - 0.16;
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.07, bevelSegments: 4, curveSegments: 10 });
  g.translate(0, 0, -depth / 2);
  g.computeVertexNormals();
  return g;
}

function glassGeometry(p: Profile) {
  const s = new THREE.Shape();
  s.moveTo(p.glass[0][0], p.glass[0][1]);
  p.glass.slice(1).forEach(([x, y]) => s.lineTo(x, y));
  s.closePath();
  const depth = p.width - 0.02;
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
  g.translate(0, 0.005, -depth / 2);
  return g;
}

function partsFor(kind: CarKind) {
  const p = PROFILES[kind], hw = p.width / 2;
  const body = bodyGeometry(p), glass = glassGeometry(p);
  const front = p.pts[p.pts.length - 1][0], back = p.pts[0][0];
  // lights: head (white), tail (red)
  const head = mergeGeometries([-1, 1].map(s => new THREE.BoxGeometry(0.06, 0.12, 0.42).translate(front + 0.05, kind === 'sedan' ? 0.72 : 0.9, s * (hw - 0.32))));
  const tail = mergeGeometries([-1, 1].map(s => new THREE.BoxGeometry(0.06, 0.2, 0.3).translate(back - 0.05, kind === 'sedan' ? 0.74 : 1.0, s * (hw - 0.22))));
  // chrome: grille, door handles, mirrors' arms; dark trim: bumpers' lower lip
  const chrome = mergeGeometries([
    new THREE.BoxGeometry(0.05, 0.16, p.width * 0.45).translate(front + 0.06, kind === 'sedan' ? 0.6 : 0.78, 0),
    ...[-1, 1].flatMap(s => [-0.3, 0.75].map(dx => new THREE.BoxGeometry(0.16, 0.03, 0.03).translate(dx, kind === 'sedan' ? 0.95 : 1.15, s * (hw + 0.03)))),
  ]);
  const trim = mergeGeometries([
    new THREE.BoxGeometry(0.12, 0.14, p.width).translate(front - 0.02, 0.36, 0),
    new THREE.BoxGeometry(0.12, 0.14, p.width).translate(back + 0.02, 0.38, 0),
    ...[-1, 1].map(s => new THREE.BoxGeometry(0.16, 0.12, 0.08).translate(p.glass[p.glass.length - 1][0] - 0.1, (p.glass[p.glass.length - 1][1]) + 0.02, s * (hw + 0.08))),
  ]);
  const tyre = new THREE.CylinderGeometry(p.wheelR, p.wheelR, 0.24, 22).rotateX(Math.PI / 2);
  const rim = new THREE.CylinderGeometry(p.wheelR * 0.62, p.wheelR * 0.62, 0.245, 12).rotateX(Math.PI / 2);
  const wheelsAt = [-1, 1].flatMap(sz => [-1, 1].map(sx => [sx * p.wheelbase / 2, p.wheelR, sz * (hw - 0.13)] as const));
  const tyres = mergeGeometries(wheelsAt.map(([x, y, z]) => tyre.clone().translate(x, y, z)));
  const rims = mergeGeometries(wheelsAt.map(([x, y, z]) => rim.clone().translate(x, y, z)));
  return { body, glass, head, tail, chrome, trim, tyres, rims };
}

const MATS = {
  glass: new THREE.MeshPhysicalMaterial({ color: '#10161B', roughness: 0.05, metalness: 0.4, clearcoat: 1 }),
  head: new THREE.MeshStandardMaterial({ color: '#F5F3EA', emissive: '#E8E4D2', emissiveIntensity: 0.35, roughness: 0.1 }),
  tail: new THREE.MeshStandardMaterial({ color: '#8E1414', emissive: '#5A0A0A', emissiveIntensity: 0.4, roughness: 0.2 }),
  chrome: new THREE.MeshStandardMaterial({ color: '#D8DADC', metalness: 1, roughness: 0.18 }),
  trim: new THREE.MeshStandardMaterial({ color: '#1A1C1E', roughness: 0.6 }),
  tyre: new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.95 }),
  rim: new THREE.MeshStandardMaterial({ color: '#B9BDC2', metalness: 0.9, roughness: 0.3 }),
};

function CarKindMesh({ kind, cars }: { kind: CarKind; cars: CarPlacement[] }) {
  const parts = useMemo(() => partsFor(kind), [kind]);
  const paint = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', metalness: 0.55, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08 }), []);
  const refs = useRef<(THREE.InstancedMesh | null)[]>([]);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), c = new THREE.Color();
    refs.current.forEach((mesh, idx) => {
      if (!mesh) return;
      cars.forEach((car, i) => {
        m.compose(new THREE.Vector3(car.x, 0, car.z), q.setFromEuler(e.set(0, car.rot, 0)), one);
        mesh.setMatrixAt(i, m);
        if (idx === 0) mesh.setColorAt(i, c.set(car.color));
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    });
  }, [cars, parts]);
  if (!cars.length) return null;
  const list: [THREE.BufferGeometry, THREE.Material][] = [
    [parts.body, paint], [parts.glass, MATS.glass], [parts.head, MATS.head], [parts.tail, MATS.tail],
    [parts.chrome, MATS.chrome], [parts.trim, MATS.trim], [parts.tyres, MATS.tyre], [parts.rims, MATS.rim],
  ];
  return <group>{list.map(([g, mat], i) => <instancedMesh key={i} ref={r => { refs.current[i] = r; }} args={[g, mat, cars.length]} castShadow={i === 0} receiveShadow={i === 0} />)}</group>;
}

export function RealCars({ cars }: { cars: CarPlacement[] }) {
  const by = useMemo(() => ({
    sedan: cars.filter(c => c.kind === 'sedan'), suv: cars.filter(c => c.kind === 'suv'), pickup: cars.filter(c => c.kind === 'pickup'),
  }), [cars]);
  return <group>
    <CarKindMesh kind="sedan" cars={by.sedan} />
    <CarKindMesh kind="suv" cars={by.suv} />
    <CarKindMesh kind="pickup" cars={by.pickup} />
  </group>;
}
