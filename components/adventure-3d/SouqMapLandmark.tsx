import React, { useEffect, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import * as THREE from 'three';
import { Canvas } from '@/components/oasis-3d/runtime';

type Point3 = [number, number, number];

function makeArchPanel(width: number, height: number, pointed: boolean) {
  const radius = width / 2;
  const spring = height - radius;
  const shape = new THREE.Shape();
  shape.moveTo(-radius, 0);
  if (pointed) {
    shape.lineTo(-radius, height * 0.58);
    shape.lineTo(0, height);
    shape.lineTo(radius, height * 0.58);
    shape.lineTo(radius, 0);
  } else {
    shape.lineTo(-radius, spring);
    shape.absarc(0, spring, radius, Math.PI, 0, true);
    shape.lineTo(radius, 0);
  }
  shape.lineTo(-radius, 0);
  return new THREE.ExtrudeGeometry(shape, { depth: 0.035, bevelEnabled: false, steps: 1 });
}

function ArchPanel({
  width,
  height,
  position,
  color,
  pointed = false,
}: {
  width: number;
  height: number;
  position: Point3;
  color: string;
  pointed?: boolean;
}) {
  const geometry = useMemo(() => makeArchPanel(width, height, pointed), [width, height, pointed]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} position={position}>
      <meshStandardMaterial color={color} roughness={0.95} />
    </mesh>
  );
}

function ArchedOpening({
  x,
  bottom,
  z,
  width,
  height,
  frame = '#D8C7A9',
  inset = '#402E22',
  pointed = false,
}: {
  x: number;
  bottom: number;
  z: number;
  width: number;
  height: number;
  frame?: string;
  inset?: string;
  pointed?: boolean;
}) {
  const border = Math.min(0.13, width * 0.15);
  return (
    <>
      <ArchPanel width={width} height={height} position={[x, bottom, z]} color={frame} pointed={pointed} />
      <ArchPanel
        width={width - border * 2}
        height={height - border}
        position={[x, bottom + border * 0.35, z + 0.045]}
        color={inset}
        pointed={pointed}
      />
    </>
  );
}

function Window({ x, z }: { x: number; z: number }) {
  return (
    <group>
      <ArchedOpening x={x} bottom={4.72} z={z} width={0.48} height={0.92} frame="#D9C9AE" inset="#4B3426" />
      <mesh position={[x, 5.03, z + 0.105]}>
        <boxGeometry args={[0.055, 0.61, 0.045]} />
        <meshStandardMaterial color="#6A472C" roughness={0.92} />
      </mesh>
      <mesh position={[x, 5.0, z + 0.11]}>
        <boxGeometry args={[0.3, 0.055, 0.045]} />
        <meshStandardMaterial color="#6A472C" roughness={0.92} />
      </mesh>
    </group>
  );
}

function Crenellations({ x, count, width, y, z }: { x: number; count: number; width: number; y: number; z: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, index) => (
        <mesh key={index} position={[x - width / 2 + ((index + 0.5) * width) / count, y, z]}>
          <boxGeometry args={[0.22, 0.34, 0.72]} />
          <meshStandardMaterial color="#D7C7AB" roughness={1} />
        </mesh>
      ))}
    </>
  );
}

function SouqLandmarkGeometry() {
  return (
    <group scale={[1, 0.86, 1]} position={[0, 0.02, 0]}>
      {/* Broad entrance block and the taller offset tower above it. */}
      <mesh position={[0, 2.56, 0]}>
        <boxGeometry args={[4.5, 4.45, 1.05]} />
        <meshStandardMaterial color="#D9CBB2" roughness={1} />
      </mesh>
      <mesh position={[0.62, 5.88, 0.03]}>
        <boxGeometry args={[3.15, 2.35, 1.08]} />
        <meshStandardMaterial color="#E0D2BA" roughness={1} />
      </mesh>

      {/* Main pointed entrance and the two smaller flanking arches. */}
      <ArchedOpening x={0} bottom={0.12} z={0.56} width={1.62} height={2.46} frame="#BCA57D" inset="#DDCBA9" />
      <ArchedOpening x={0} bottom={0.24} z={0.66} width={1.38} height={2.28} frame="#E8D8BA" inset="#493222" pointed />
      <ArchedOpening x={-1.55} bottom={0.3} z={0.56} width={0.68} height={1.52} frame="#E6D7BD" inset="#574332" />
      <ArchedOpening x={1.55} bottom={0.3} z={0.56} width={0.68} height={1.52} frame="#E6D7BD" inset="#574332" />
      <mesh position={[0, 1.1, 0.78]}>
        <boxGeometry args={[0.075, 1.56, 0.055]} />
        <meshStandardMaterial color="#795431" roughness={1} />
      </mesh>
      <mesh position={[0, 1.75, 0.78]}>
        <boxGeometry args={[0.72, 0.06, 0.05]} />
        <meshStandardMaterial color="#795431" roughness={1} />
      </mesh>
      {[-0.94, 0.94].map((x) => (
        <mesh key={x} position={[x, 2.22, 0.78]} rotation={[0, 0, Math.PI / 4]}>
          <boxGeometry args={[0.2, 0.2, 0.07]} />
          <meshStandardMaterial color="#C1A77D" roughness={1} />
        </mesh>
      ))}

      {/* The three tall, wooden arched windows and projecting support beam. */}
      {[-0.3, 0.62, 1.54].map((x) => <Window key={x} x={x} z={0.59} />)}
      {[-0.62, -0.22, 0.18, 0.58, 0.98, 1.38, 1.78].map((x) => (
        <mesh key={x} position={[x, 4.56, 0.7]} rotation={[0, 0, -0.08]}>
          <boxGeometry args={[0.12, 0.22, 0.45]} />
          <meshStandardMaterial color="#67462C" roughness={1} />
        </mesh>
      ))}
      <mesh position={[0.62, 4.43, 0.76]}>
        <boxGeometry args={[2.35, 0.13, 0.57]} />
        <meshStandardMaterial color="#705033" roughness={1} />
      </mesh>

      {/* Open upper-left balcony arch, with dark timber lattice at its edge. */}
      <mesh position={[-1.72, 5.2, 0.14]}>
        <boxGeometry args={[0.14, 1.35, 0.18]} />
        <meshStandardMaterial color="#D3C1A2" roughness={1} />
      </mesh>
      <mesh position={[-0.82, 5.2, 0.14]}>
        <boxGeometry args={[0.14, 1.35, 0.18]} />
        <meshStandardMaterial color="#D3C1A2" roughness={1} />
      </mesh>
      <mesh position={[-1.27, 5.94, 0.14]}>
        <torusGeometry args={[0.45, 0.13, 5, 12, Math.PI]} />
        <meshStandardMaterial color="#D8C7A9" roughness={1} />
      </mesh>
      <mesh position={[-1.27, 4.62, 0.78]}>
        <boxGeometry args={[1.18, 0.12, 0.24]} />
        <meshStandardMaterial color="#67482F" roughness={1} />
      </mesh>
      {[-1.7, -1.47, -1.24, -1.01, -0.84].map((x) => (
        <mesh key={x} position={[x, 4.86, 0.88]}>
          <boxGeometry args={[0.045, 0.4, 0.045]} />
          <meshStandardMaterial color="#704D30" roughness={1} />
        </mesh>
      ))}

      {/* Roof parapets, traditional crenellations, and subtle plaster relief. */}
      <mesh position={[0.62, 7.13, 0]}>
        <boxGeometry args={[3.42, 0.18, 1.25]} />
        <meshStandardMaterial color="#CBB999" roughness={1} />
      </mesh>
      <Crenellations x={0.62} count={8} width={3.5} y={7.37} z={0} />
      <Crenellations x={-3.85} count={8} width={3.7} y={3.94} z={0} />
      <Crenellations x={3.75} count={9} width={4.35} y={3.94} z={0} />
      <mesh position={[0, 2.34, 0.54]}>
        <boxGeometry args={[2.2, 0.08, 0.07]} />
        <meshStandardMaterial color="#B99C73" roughness={1} />
      </mesh>

      {/* Low side wings with repeated shaded market arches. */}
      <mesh position={[-4.08, 1.93, 0]}>
        <boxGeometry args={[3.9, 3.45, 0.85]} />
        <meshStandardMaterial color="#D5C5A8" roughness={1} />
      </mesh>
      <mesh position={[4.1, 1.93, 0]}>
        <boxGeometry args={[4.55, 3.45, 0.85]} />
        <meshStandardMaterial color="#D5C5A8" roughness={1} />
      </mesh>
      {[-5.28, -4.05, -2.82, 2.77, 4.0, 5.23].map((x) => (
        <ArchedOpening key={x} x={x} bottom={0.15} z={0.46} width={0.88} height={2.28} frame="#E4D3B6" inset="#51402F" />
      ))}
      {[-4.65, -3.42, 3.38, 4.61].map((x) => (
        <mesh key={x} position={[x, 1.12, 0.58]}>
          <boxGeometry args={[0.54, 1.55, 0.06]} />
          <meshStandardMaterial color="#805A36" roughness={1} />
        </mesh>
      ))}

      {/* Small light canvas awnings and restrained stall goods. */}
      {[-4.03, 4.0].map((x) => (
        <mesh key={x} position={[x, 2.42, 0.91]} rotation={[-0.2, 0, 0]}>
          <boxGeometry args={[1.35, 0.08, 0.88]} />
          <meshStandardMaterial color="#E9DFC9" roughness={1} />
        </mesh>
      ))}
      {[-4.0, 4.0].map((x, i) => (
        <group key={x} position={[x, 0, 1.13]}>
          <mesh position={[0, 0.54, 0]}>
            <boxGeometry args={[1.0, 0.12, 0.44]} />
            <meshStandardMaterial color="#795538" roughness={1} />
          </mesh>
          {[0, 1, 2].map((j) => (
            <mesh key={j} position={[-0.28 + j * 0.28, 0.7, 0]}>
              <sphereGeometry args={[0.13, 6, 5]} />
              <meshStandardMaterial color={i ? ['#8A5B2E', '#A4834F', '#6C3F22'][j] : ['#8C7051', '#647366', '#9B7A55'][j]} roughness={1} />
            </mesh>
          ))}
        </group>
      ))}

      {/* A freestanding sign plinth to the left, kept separate from the tower. */}
      <mesh position={[-6.35, 1.02, 0.15]}>
        <boxGeometry args={[0.92, 1.95, 0.2]} />
        <meshStandardMaterial color="#A9906C" roughness={1} />
      </mesh>
      <mesh position={[-6.35, 1.03, 0.27]}>
        <boxGeometry args={[0.72, 1.55, 0.08]} />
        <meshStandardMaterial color="#563B28" roughness={1} />
      </mesh>
      <mesh position={[-6.35, 2.0, 0.32]}>
        <boxGeometry args={[0.8, 0.08, 0.08]} />
        <meshStandardMaterial color="#C5A66F" roughness={1} />
      </mesh>

      {/* Stone entry apron. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0.8]}>
        <planeGeometry args={[13.8, 2.4]} />
        <meshStandardMaterial color="#C7B89E" roughness={1} />
      </mesh>
      {[-5.6, -3.8, -2, 0, 2, 4, 5.6].map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.05, 1.55]}>
          <planeGeometry args={[0.03, 1.45]} />
          <meshStandardMaterial color="#AFA088" roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

function SouqMapScene() {
  return (
    <>
      <hemisphereLight args={['#E7EEF0', '#86745C', 1.6]} />
      <directionalLight position={[-5, 12, 9]} intensity={2.1} color="#FFF8E9" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -1.8]}>
        <planeGeometry args={[28, 26]} />
        <meshStandardMaterial color="#BFAF91" roughness={1} />
      </mesh>
      <SouqLandmarkGeometry />
    </>
  );
}

export function SouqMapLandmark({ locked = false }: { locked?: boolean }) {
  return (
    <View style={[styles.frame, locked && styles.locked]} pointerEvents="none" testID="map-landmark-souq-3d">
      <Canvas
        dpr={1}
        shadows={false}
        gl={{ antialias: false }}
        frameloop="demand"
        camera={{ position: [0.8, 6.3, 13.5], fov: 32, near: 0.1, far: 80 }}
        onCreated={({ camera, scene }) => {
          camera.lookAt(0, 3.2, 0);
          camera.updateProjectionMatrix();
          scene.background = new THREE.Color('#C9D8DF');
        }}
      >
        <SouqMapScene />
      </Canvas>
      <View style={styles.signText} pointerEvents="none">
        <Text style={styles.arabic} numberOfLines={1} adjustsFontSizeToFit>
          القيصرية بالأحساء
        </Text>
        <Text style={styles.english} numberOfLines={1} adjustsFontSizeToFit>
          Al-Qaisariyah in Al-Ahsa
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
    left: 5,
    bottom: 5,
    width: 94,
    height: 38,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
    backgroundColor: '#563B28',
    borderColor: '#D3B77F',
    borderWidth: 1,
  },
  arabic: {
    color: '#F4E9D3',
    fontFamily: 'IBMPlexSansArabic_600SemiBold',
    fontSize: 9,
    lineHeight: 14,
    writingDirection: 'rtl',
    textAlign: 'center',
  },
  english: {
    color: '#E3D4B9',
    fontFamily: 'IBMPlexSansArabic_400Regular',
    fontSize: 6.2,
    lineHeight: 10,
    textAlign: 'center',
  },
});
