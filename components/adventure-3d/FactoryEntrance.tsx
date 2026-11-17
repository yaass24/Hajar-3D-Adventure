import React, { Suspense, useEffect } from 'react';
import * as THREE from 'three';
import { ExpoTextureLoader, useLoader } from '@/components/oasis-3d/runtime';
import { Palm3D } from '@/components/oasis-3d/models';
import { FACTORY_GATE_PORTAL_Z, OUTDOOR_GATE_Z } from '@/constants/adventure3dLayout';
import { Kit, Merged, archWallGeometry, useMerged } from './Architecture';

// The gate follows the real Al-Ahsa dates factory gate: a white sign beam carried on
// turquoise square pillars, guard booths and white railings, crate trucks and palms behind.
const GATE_SIGN_TEXTURE = require('../../assets/images/factory-gate-sign.png');
const GATE_Z = OUTDOOR_GATE_Z.factory;
const PZ = FACTORY_GATE_PORTAL_Z;

const TEAL = '#3E9FA5';
const TEAL_DARK = '#2C8187';
const TEAL_LIGHT = '#6DBFC2';
const WHITE = '#F5F3EC';
const YELLOW = '#E8C23C';
const BLACK = '#222222';

function GateSign() {
  const texture = useLoader(ExpoTextureLoader, GATE_SIGN_TEXTURE) as THREE.Texture;
  useEffect(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
  }, [texture]);
  // Sized so the whole name fits a portrait phone view from the start point.
  return <mesh position={[0, 4.6, PZ + 0.58]}>
    <planeGeometry args={[5.4, 0.99]} />
    <meshStandardMaterial map={texture} roughness={0.7} />
  </mesh>;
}

function pillar(k: Kit, x: number, h = 4.3) {
  k.box(0.95, h, 0.95, TEAL, [x, h / 2, PZ]);
  // Darker inset strips give the square pillars their panelled look.
  for (const s of [-1, 1]) k.box(0.12, h - 0.9, 0.97, TEAL_DARK, [x + s * 0.3, h / 2 + 0.2, PZ]);
  // Yellow and black kerb bands at the foot.
  for (let i = 0; i < 4; i++) k.box(1.12, 0.13, 1.12, i % 2 ? BLACK : YELLOW, [x, 0.065 + i * 0.13, PZ]);
}

function guardBooth(k: Kit, x: number) {
  const z = PZ + 0.05;
  k.box(1.5, 2.5, 1.5, WHITE, [x, 1.25, z]);
  k.box(1.7, 0.16, 1.7, '#E3E0D6', [x, 2.58, z]);
  k.box(1.1, 0.75, 0.04, '#7FB2C4', [x, 1.75, z + 0.76]);
  k.box(0.04, 0.75, 1.0, '#7FB2C4', [x + Math.sign(-x) * 0.76, 1.75, z]);
  k.box(0.6, 1.5, 0.04, '#D8D5CB', [x - Math.sign(x) * 0.35, 0.75, z + 0.76]);
  // Turnstile post beside the booth.
  k.cyl(0.08, 0.08, 1.0, '#BFC3C2', [x - Math.sign(x) * 1.15, 0.5, z + 0.4], [0, 0, 0], 8);
  for (let a = 0; a < 3; a++) {
    const ang = (a / 3) * Math.PI * 2;
    k.beam([x - Math.sign(x) * 1.15, 0.85, z + 0.4], [x - Math.sign(x) * 1.15 + Math.cos(ang) * 0.45, 0.85, z + 0.4 + Math.sin(ang) * 0.45], 0.03, '#BFC3C2', 6);
  }
}

function railing(k: Kit, x0: number, x1: number) {
  const z = PZ;
  k.box(Math.abs(x1 - x0), 0.35, 0.3, WHITE, [(x0 + x1) / 2, 0.175, z]);
  k.box(Math.abs(x1 - x0), 0.08, 0.1, WHITE, [(x0 + x1) / 2, 2.05, z]);
  k.box(Math.abs(x1 - x0), 0.06, 0.08, WHITE, [(x0 + x1) / 2, 1.2, z]);
  const n = Math.round(Math.abs(x1 - x0) / 0.22);
  for (let i = 0; i <= n; i++) k.box(0.05, 1.75, 0.05, WHITE, [x0 + (x1 - x0) * (i / n), 1.2, z]);
}

function crateTruck(k: Kit, x: number, z: number, yaw: number) {
  k.at([x, 0, z], yaw, () => {
    for (const wx of [-1.05, 1.05]) for (const wz of [-0.72, 0.72]) {
      k.cyl(0.34, 0.34, 0.24, '#2A2A2A', [wx, 0.34, wz], [Math.PI / 2, 0, 0], 10);
      k.cyl(0.16, 0.16, 0.25, '#BFBFBF', [wx, 0.34, wz], [Math.PI / 2, 0, 0], 8);
    }
    k.box(3.5, 0.28, 1.5, '#6B6B6B', [0, 0.58, 0]);
    // Cab.
    k.box(1.1, 1.2, 1.5, '#ECEBE6', [1.25, 1.3, 0]);
    k.box(0.06, 0.55, 1.3, '#8FB6C7', [1.81, 1.55, 0]);
    k.box(0.9, 0.5, 0.04, '#8FB6C7', [1.2, 1.6, 0.76]);
    // Flatbed with a stack of yellow date crates.
    k.box(2.3, 0.18, 1.5, '#D6D3C9', [-0.5, 0.8, 0]);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) for (let l = 0; l < 3; l++) {
      k.box(0.68, 0.34, 0.66, l % 2 ? '#E9C540' : '#F0CF4A', [-1.2 + i * 0.72, 1.07 + l * 0.36, -0.36 + j * 0.72]);
    }
  });
}

export function FactoryEntrance() {
  const structure = useMerged((k: Kit) => {
    // Factory hall front behind the gate: white render, turquoise base band and windows.
    k.add(archWallGeometry(24, 5.85, 0.62, [{ x: 0, w: 9.5, h: 5.42 }], false), '#EFECE3', [0, 0, GATE_Z]);
    k.box(24.2, 0.9, 0.7, TEAL_DARK, [0, 0.45, GATE_Z + 0.05]);
    k.box(24.2, 0.24, 0.8, '#DAD6CB', [0, 5.8, GATE_Z + 0.06]);
    for (const side of [-1, 1]) {
      for (const wx of [7.3, 10.2]) {
        k.box(1.5, 1.0, 0.1, TEAL_DARK, [side * wx, 3.0, GATE_Z + 0.34]);
        k.box(1.3, 0.82, 0.06, '#9CC9CC', [side * wx, 3.0, GATE_Z + 0.4]);
      }
    }
    // Gate: four square pillars, a pale turquoise beam and the long white sign.
    for (const x of [-11.75, -4.95, 4.95, 11.75]) pillar(k, x);
    k.box(24.4, 0.4, 1.05, TEAL_LIGHT, [0, 3.65, PZ]);
    k.box(24.4, 0.14, 1.1, TEAL_DARK, [0, 3.9, PZ]);
    k.box(24.6, 1.3, 1.05, WHITE, [0, 4.6, PZ]);
    k.box(24.8, 0.2, 1.15, TEAL, [0, 5.35, PZ]);
    // Booths, turnstiles and railings between the pillars on each side.
    for (const side of [-1, 1]) {
      guardBooth(k, side * 5.9);
      railing(k, side * 6.75, side * 11.25);
      for (let i = 0; i < 6; i++) k.box(0.6, 0.12, 0.3, i % 2 ? BLACK : YELLOW, [side * (6.95 + i * 0.75), 0.36, PZ + 0.02]);
    }
    // Inside the yard: a truck with yellow crates and loose crate stacks, as in the photo.
    crateTruck(k, -8.7, GATE_Z + 1.25, 0);
    for (let i = 0; i < 2; i++) for (let l = 0; l < 4; l++) k.box(0.7, 0.35, 0.7, l % 2 ? '#E9C540' : '#F0CF4A', [8.0 + i * 0.75, 0.18 + l * 0.36, GATE_Z + 1.2]);
    for (let i = 0; i < 2; i++) for (let l = 0; l < 3; l++) k.box(0.7, 0.35, 0.7, '#E9C540', [10.0 + i * 0.75, 0.18 + l * 0.36, GATE_Z + 1.6]);
  }, []);

  const road = useMerged((k) => {
    // Asphalt drive with a pale kerb, like the paved approach to the real gate.
    k.box(24, 0.03, 13, '#8F8B86', [0, 0.012, 18.6]);
    for (let z = 13.4; z < 25; z += 2.2) k.box(0.18, 0.035, 1.1, '#E9E6DE', [0, 0.03, z]);
    for (const x of [-11.6, 11.6]) {
      for (let i = 0; i < 12; i++) k.box(0.3, 0.2, 1.05, i % 2 ? BLACK : YELLOW, [x, 0.1, 13.2 + i * 1.08]);
    }
  }, []);

  return <group>
    <Merged geometry={road} />
    <Merged geometry={structure} />
    <Suspense fallback={null}><GateSign /></Suspense>
    {[[-14.2, 9.5, 8.4], [-16.8, 6.2, 9.4], [-13.6, 4.0, 7.6], [14.0, 9.8, 8.8], [16.6, 6.0, 9.6], [13.4, 3.6, 7.8], [-19, 10.5, 9], [19, 11, 9.2]].map(([x, z, h], i) =>
      <group key={`factory-yard-palm-${i}`} position={[x, 0, z]}>
        <Palm3D height={h} seed={140 + i} sway lush />
      </group>)}
  </group>;
}
