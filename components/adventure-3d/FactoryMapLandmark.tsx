import React, { useEffect, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import * as THREE from 'three';
import { Canvas } from '@/components/oasis-3d/runtime';

type Point3 = [number, number, number];
type MaterialKey =
  | 'ground' | 'road' | 'curbGreen' | 'curbCream' | 'turquoise' | 'turquoiseLight'
  | 'cream' | 'creamShade' | 'dark' | 'metal' | 'metalLight' | 'warehouse'
  | 'warehouseRoof' | 'window' | 'yellow' | 'yellowLight' | 'rubber' | 'truck'
  | 'truckCab' | 'leaf' | 'leafLight' | 'trunk' | 'white';

function useFactoryMaterials() {
  const materials = useMemo<Record<MaterialKey, THREE.MeshStandardMaterial>>(() => ({
    ground: new THREE.MeshStandardMaterial({ color: '#B9B69E', roughness: 1 }),
    road: new THREE.MeshStandardMaterial({ color: '#777C78', roughness: 1 }),
    curbGreen: new THREE.MeshStandardMaterial({ color: '#578B78', roughness: 1 }),
    curbCream: new THREE.MeshStandardMaterial({ color: '#E4D9BD', roughness: 1 }),
    turquoise: new THREE.MeshStandardMaterial({ color: '#548F83', roughness: 1 }),
    turquoiseLight: new THREE.MeshStandardMaterial({ color: '#74A69A', roughness: 1 }),
    cream: new THREE.MeshStandardMaterial({ color: '#E8DABD', roughness: 1 }),
    creamShade: new THREE.MeshStandardMaterial({ color: '#D5C5A5', roughness: 1 }),
    dark: new THREE.MeshStandardMaterial({ color: '#405E52', roughness: 1 }),
    metal: new THREE.MeshStandardMaterial({ color: '#87958A', roughness: 1, metalness: 0.08 }),
    metalLight: new THREE.MeshStandardMaterial({ color: '#B7B9AA', roughness: 1 }),
    warehouse: new THREE.MeshStandardMaterial({ color: '#D7CFB8', roughness: 1 }),
    warehouseRoof: new THREE.MeshStandardMaterial({ color: '#9DAB9D', roughness: 1 }),
    window: new THREE.MeshStandardMaterial({ color: '#71877E', roughness: 1 }),
    yellow: new THREE.MeshStandardMaterial({ color: '#E2B82D', roughness: 1 }),
    yellowLight: new THREE.MeshStandardMaterial({ color: '#F0CE48', roughness: 1 }),
    rubber: new THREE.MeshStandardMaterial({ color: '#454944', roughness: 1 }),
    truck: new THREE.MeshStandardMaterial({ color: '#E4DED0', roughness: 1 }),
    truckCab: new THREE.MeshStandardMaterial({ color: '#D8D7C9', roughness: 1 }),
    leaf: new THREE.MeshStandardMaterial({ color: '#587A50', roughness: 1, flatShading: true }),
    leafLight: new THREE.MeshStandardMaterial({ color: '#789260', roughness: 1, flatShading: true }),
    trunk: new THREE.MeshStandardMaterial({ color: '#896B48', roughness: 1, flatShading: true }),
    white: new THREE.MeshStandardMaterial({ color: '#E9E4D7', roughness: 1 }),
  }), []);

  useEffect(() => () => Object.values(materials).forEach((material) => material.dispose()), [materials]);
  return materials;
}

function Block({
  size, position, material, rotation,
}: {
  size: Point3;
  position: Point3;
  material: THREE.Material;
  rotation?: Point3;
}) {
  return (
    <mesh position={position} rotation={rotation}>
      <boxGeometry args={size} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}

function Palm({ position, scale = 1, materials }: {
  position: Point3;
  scale?: number;
  materials: Record<MaterialKey, THREE.MeshStandardMaterial>;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 1.12, 0]}>
        <cylinderGeometry args={[0.14, 0.2, 2.25, 5]} />
        <primitive object={materials.trunk} attach="material" />
      </mesh>
      {Array.from({ length: 6 }, (_, index) => {
        const angle = (index / 6) * Math.PI * 2;
        const x = Math.cos(angle) * 0.53;
        const z = Math.sin(angle) * 0.53;
        return (
          <group key={index} position={[x, 2.18, z]} rotation={[0, -angle, -0.42]}>
            <mesh position={[0, 0.48, 0]}>
              <coneGeometry args={[0.22, 1.18, 4]} />
              <primitive object={index % 2 ? materials.leaf : materials.leafLight} attach="material" />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function DateCrate({ position, materials }: {
  position: Point3;
  materials: Record<MaterialKey, THREE.MeshStandardMaterial>;
}) {
  return (
    <group position={position}>
      <Block size={[0.45, 0.34, 0.38]} position={[0, 0, 0]} material={materials.yellow} />
      <Block size={[0.47, 0.065, 0.4]} position={[0, 0.16, 0]} material={materials.yellowLight} />
      <Block size={[0.045, 0.25, 0.4]} position={[-0.16, -0.015, 0]} material={materials.yellowLight} />
      <Block size={[0.045, 0.25, 0.4]} position={[0.16, -0.015, 0]} material={materials.yellowLight} />
    </group>
  );
}

function DeliveryTruck({ materials }: { materials: Record<MaterialKey, THREE.MeshStandardMaterial> }) {
  return (
    <group position={[2.65, 0, 2.05]}>
      <Block size={[1.42, 0.5, 1.62]} position={[0, 0.74, -0.28]} material={materials.truck} />
      <Block size={[1.15, 0.9, 0.72]} position={[0, 0.86, 0.78]} material={materials.truckCab} />
      <Block size={[0.84, 0.38, 0.08]} position={[0, 1.02, 1.17]} material={materials.window} />
      <Block size={[0.04, 0.08, 0.12]} position={[-0.63, 0.76, 1.1]} material={materials.metal} />
      <Block size={[0.04, 0.08, 0.12]} position={[0.63, 0.76, 1.1]} material={materials.metal} />
      {[-0.48, 0.48].map((x) => [-0.76, 0.72].map((z) => (
        <mesh key={`${x}-${z}`} position={[x, 0.34, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.2, 0.2, 0.13, 7]} />
          <primitive object={materials.rubber} attach="material" />
        </mesh>
      )))}
      {[-0.43, 0, 0.43].map((x) => (
        <DateCrate key={x} position={[x, 1.2, -0.28]} materials={materials} />
      ))}
      {[-0.2, 0.2].map((x) => (
        <DateCrate key={`top-${x}`} position={[x, 1.57, -0.28]} materials={materials} />
      ))}
    </group>
  );
}

function FactoryGeometry() {
  const m = useFactoryMaterials();
  const supports = [-4.8, 0, 4.8];
  return (
    <>
      <hemisphereLight args={['#E7EEF0', '#86745C', 1.55]} />
      <directionalLight position={[-5, 12, 9]} intensity={2} color="#FFF8E9" />

      <Block size={[23, 0.12, 20]} position={[0, -0.1, -1.1]} material={m.ground} />
      <Block size={[7.7, 0.035, 11.5]} position={[0, -0.015, 2.55]} material={m.road} />
      <Block size={[0.25, 0.12, 11.8]} position={[-4.05, 0.035, 2.4]} material={m.curbGreen} />
      <Block size={[0.25, 0.12, 11.8]} position={[4.05, 0.035, 2.4]} material={m.curbGreen} />
      {[-4.05, 4.05].flatMap((x) => Array.from({ length: 8 }, (_, index) => (
        <Block
          key={`curb-${x}-${index}`}
          size={[0.27, 0.125, 0.72]}
          position={[x, 0.045, -2.5 + index * 1.35]}
          material={index % 2 ? m.curbCream : m.curbGreen}
        />
      )))}
      {[-2.35, 0, 2.35].map((x) => (
        <Block key={`dash-${x}`} size={[0.1, 0.015, 0.85]} position={[x, 0.008, 3.05]} material={m.white} />
      ))}

      {/* Industrial gate: three piers, two clear vehicle bays, and a long fascia. */}
      {supports.map((x) => (
        <React.Fragment key={`pier-${x}`}>
          <Block size={[0.48, 4.65, 0.52]} position={[x, 2.34, 0]} material={m.turquoise} />
          <Block size={[0.61, 0.68, 0.64]} position={[x, 0.38, 0.06]} material={m.cream} />
          <Block size={[0.12, 0.52, 0.68]} position={[x - 0.19, 0.38, 0.11]} material={m.creamShade} />
        </React.Fragment>
      ))}
      <Block size={[10.55, 0.44, 0.62]} position={[0, 4.65, 0]} material={m.turquoise} />
      <Block size={[10.55, 1.08, 0.54]} position={[0, 5.36, 0.04]} material={m.cream} />
      <Block size={[10.7, 0.11, 0.68]} position={[0, 5.94, 0.02]} material={m.turquoiseLight} />
      <Block size={[10.2, 0.07, 0.06]} position={[0, 4.78, 0.36]} material={m.dark} />

      {/* Metal fencing flanks the entrance; small open gate leaves keep both lanes legible. */}
      {[-5.8, 5.8].map((x) => (
        <React.Fragment key={`fence-${x}`}>
          <Block size={[0.08, 1.35, 2.7]} position={[x, 0.83, 0.25]} material={m.metal} />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <Block key={i} size={[0.055, 1.28, 0.07]} position={[x + (i - 3) * 0.35, 0.82, 0.25]} material={m.metalLight} />
          ))}
          <Block size={[2.25, 0.08, 0.08]} position={[x, 1.38, 0.25]} material={m.metalLight} />
          <Block size={[2.25, 0.08, 0.08]} position={[x, 0.3, 0.25]} material={m.metalLight} />
        </React.Fragment>
      ))}
      {[-2.85, 2.85].map((x) => (
        <React.Fragment key={`gate-leaf-${x}`}>
          <Block size={[1.65, 0.92, 0.08]} position={[x, 0.65, 0.33]} material={m.metal} />
          {[-0.65, -0.32, 0, 0.32, 0.65].map((offset) => (
            <Block key={offset} size={[0.045, 0.87, 0.1]} position={[x + offset, 0.65, 0.38]} material={m.metalLight} />
          ))}
        </React.Fragment>
      ))}

      {/* Low warehouse blocks and a compact processing silo beyond the gate. */}
      <Block size={[3.15, 1.7, 2.2]} position={[-3.15, 0.86, -3.55]} material={m.warehouse} />
      <Block size={[3.4, 0.18, 2.42]} position={[-3.15, 1.78, -3.55]} material={m.warehouseRoof} />
      <Block size={[2.75, 1.55, 2.05]} position={[2.75, 0.78, -4.0]} material={m.warehouse} />
      <Block size={[2.95, 0.18, 2.25]} position={[2.75, 1.62, -4.0]} material={m.warehouseRoof} />
      <Block size={[0.72, 2.3, 0.12]} position={[-3.15, 0.78, -2.42]} material={m.window} />
      <mesh position={[5.35, 1.35, -3.7]}>
        <cylinderGeometry args={[0.55, 0.55, 2.7, 7]} />
        <primitive object={m.metalLight} attach="material" />
      </mesh>
      <mesh position={[5.35, 2.72, -3.7]}>
        <coneGeometry args={[0.55, 0.28, 7]} />
        <primitive object={m.metal} attach="material" />
      </mesh>

      {/* Small guard booth, date crates, delivery truck, and oasis palms. */}
      <Block size={[1.55, 1.45, 1.3]} position={[-6.15, 0.73, -0.25]} material={m.creamShade} />
      <Block size={[1.64, 0.18, 1.4]} position={[-6.15, 1.53, -0.25]} material={m.turquoise} />
      <Block size={[0.72, 0.46, 0.06]} position={[-6.15, 0.96, 0.42]} material={m.window} />
      <DateCrate position={[-4.45, 0.34, -2.4]} materials={m} />
      <DateCrate position={[-3.95, 0.34, -2.4]} materials={m} />
      <DateCrate position={[-4.2, 0.7, -2.4]} materials={m} />
      <DeliveryTruck materials={m} />
      <Palm position={[-7.55, 0, -3.2]} scale={0.76} materials={m} />
      <Palm position={[7.5, 0, -3.35]} scale={0.84} materials={m} />
      <Palm position={[6.6, 0, 1.4]} scale={0.57} materials={m} />
    </>
  );
}

export function FactoryMapLandmark({ locked = false }: { locked?: boolean }) {
  return (
    <View
      style={[styles.frame, locked && styles.locked]}
      pointerEvents="none"
      testID="map-landmark-factory-3d"
    >
      <Canvas
        dpr={1}
        shadows={false}
        gl={{ antialias: false }}
        frameloop="demand"
        camera={{ position: [0.8, 6.3, 13.5], fov: 32, near: 0.1, far: 80 }}
        onCreated={({ camera, scene }) => {
          camera.lookAt(0, 2.75, 0);
          camera.updateProjectionMatrix();
          scene.background = new THREE.Color('#C9D8DF');
        }}
      >
        <FactoryGeometry />
      </Canvas>
      <View style={styles.signText} pointerEvents="none">
        <Text style={styles.arabic} numberOfLines={1} adjustsFontSizeToFit>
          مصنع التمور بالأحساء
        </Text>
        <Text style={styles.english} numberOfLines={1} adjustsFontSizeToFit>
          AL-AHSA DATES FACTORY
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { ...StyleSheet.absoluteFill, overflow: 'hidden', backgroundColor: '#C9D8DF' },
  locked: { opacity: 0.45 },
  signText: {
    position: 'absolute',
    top: 5,
    left: '19%',
    width: '62%',
    height: 26,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  arabic: {
    color: '#315E4F',
    fontFamily: 'IBMPlexSansArabic_600SemiBold',
    fontSize: 9,
    lineHeight: 13,
    writingDirection: 'rtl',
    textAlign: 'center',
  },
  english: {
    color: '#416A59',
    fontFamily: 'IBMPlexSansArabic_600SemiBold',
    fontSize: 5.6,
    lineHeight: 8,
    letterSpacing: 0.35,
    textAlign: 'center',
  },
});
