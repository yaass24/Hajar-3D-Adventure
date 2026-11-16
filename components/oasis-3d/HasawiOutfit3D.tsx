import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from './runtime';
import { buildPanel, deformCloth, GarmentAction, PanelSpec, personPose } from './garmentMath';
import { PLAYER_COSTUMES, PlayerCostumeKey } from '@/constants/playerCostumes';
import { palette as P } from '@/constants/colors';

/** Woven bisht cloth with a subtle basket weave and fine slub texture. */
function weaveTexture(color: 'copper' | 'black') {
  const N = 64, data = new Uint8Array(N * N * 4);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const warp = ((x >> 1) + (y >> 1)) % 2 ? 10 : -6, n = (rnd() - 0.5) * 18;
    const i = (y * N + x) * 4;
    if (color === 'black') {
      const neutral = Math.max(12, Math.min(20, 16 + warp * 0.12 + n * 0.08));
      data[i] = neutral; data[i + 1] = neutral; data[i + 2] = neutral;
    } else {
      data[i] = 168 + warp + n; data[i + 1] = 112 + warp * 0.7 + n * 0.7; data[i + 2] = 72 + warp * 0.4 + n * 0.5;
    }
    data[i + 3] = 255;
  }
  const t = new THREE.DataTexture(data, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3);
  t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
}

/** Broad gold band with fine gold lattice and silver/gold diamond chain down the middle. */
function bandTexture(color: 'copper' | 'black', detailed = false) {
  const W = detailed ? 64 : 32, H = detailed ? 128 : 64, data = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    let c: [number, number, number] = (x + y) % 4 === 0 || (x - y + 64) % 4 === 0 ? [170, 124, 34] : [214, 168, 62];
    if (x < 3 || x > W - 4) c = [236, 196, 92];
    else if (x === 3 || x === W - 4 || x === 9 || x === W - 10) c = color === 'black' ? [206, 211, 216] : [200, 204, 206];
    else if (x > 9 && x < W - 10) {
      const cy = ((y % 16) - 8), cx = x - W / 2 + 0.5, d = Math.abs(cx) + Math.abs(cy);
      if (d < 3) c = [240, 200, 90]; else if (d < 6) c = color === 'black' ? [198, 203, 208] : [198, 202, 206];
    }
    if (detailed && color === 'black') {
      const edge = Math.min(x, W - 1 - x);
      const motifX = ((x + Math.floor(y / 16) * 8) % 16) - 8;
      const motifY = (y % 16) - 8;
      const diamond = Math.abs(motifX) + Math.abs(motifY);
      if (edge < 2) c = [36, 32, 27];
      else if (edge === 2 || edge === 5) c = [243, 198, 93];
      else if (edge === 3 || edge === 4) c = [235, 229, 211];
      else if (diamond < 2) c = [247, 207, 112];
      else if (diamond < 3.5) c = [231, 224, 202];
      else if (diamond > 6 && (x + y) % 13 < 2) c = [47, 39, 28];
    }
    data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255;
  }
  const t = new THREE.DataTexture(data, W, H); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter;
  if (detailed) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true; return t;
}

function useCloth(spec: PanelSpec) {
  return useMemo(() => {
    const p = buildPanel(spec), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p.positions.slice(), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(p.uvs, 2));
    g.setIndex(p.indices); g.computeVertexNormals();
    return { geo: g, base: p.positions, drop: p.drop };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/** Thin vertical trim ribbon following a panel edge at angle theta. */
function useEdge(theta: number, rTop: number, rBot: number, yTop: number, yBot: number, width: number) {
  return useCloth({ theta0: theta - width / ((rTop + rBot) / 2) / 2, theta1: theta + width / ((rTop + rBot) / 2) / 2, rTop: rTop + 0.006, rBot: rBot + 0.006, yTop, yBot, cols: 1, rows: 10 });
}

// Garment dimensions (m). Torso r=0.25, arm pivot x=±0.27 r=0.075, hip x=±0.105, leg r=0.072.
const BACK: PanelSpec = { theta0: Math.PI * 0.62, theta1: Math.PI * 1.38, rTop: 0.39, rBot: 0.47, yTop: 1.36, yBot: 0.2, cols: 10, rows: 10 };
const FRONT_L: PanelSpec = { theta0: -Math.PI * 0.62, theta1: -Math.PI * 0.13, rTop: 0.385, rBot: 0.45, yTop: 1.36, yBot: 0.22, cols: 7, rows: 10 };
const FRONT_R: PanelSpec = { theta0: Math.PI * 0.13, theta1: Math.PI * 0.62, rTop: 0.385, rBot: 0.45, yTop: 1.36, yBot: 0.22, cols: 7, rows: 10 };
const DRAPED_BACK: PanelSpec = {
  ...BACK, rTop: 0.42, rBot: 0.56, yBot: 0.16, cols: 14, rows: 12, folds: 6, foldAmplitude: 0.012,
};
const DRAPED_FRONT_L: PanelSpec = {
  ...FRONT_L, rTop: 0.415, rBot: 0.55, yBot: 0.17, cols: 11, rows: 12, folds: 4, foldAmplitude: 0.01,
};
const DRAPED_FRONT_R: PanelSpec = {
  ...FRONT_R, rTop: 0.415, rBot: 0.55, yBot: 0.17, cols: 11, rows: 12, folds: 4, foldAmplitude: 0.01,
};

function HasawiBisht3D({ walking = false, action = 'idle', harvest = 0, color = 'copper', draped = false }: {
  walking?: boolean;
  action?: GarmentAction;
  harvest?: number;
  color?: 'copper' | 'black';
  draped?: boolean;
}) {
  const weave = useMemo(() => weaveTexture(color), [color]), band = useMemo(() => bandTexture(color, draped), [color, draped]);
  const backSpec = draped ? DRAPED_BACK : BACK, frontLSpec = draped ? DRAPED_FRONT_L : FRONT_L, frontRSpec = draped ? DRAPED_FRONT_R : FRONT_R;
  const back = useCloth(backSpec), fl = useCloth(frontLSpec), fr = useCloth(frontRSpec);
  const edgeWidth = draped ? 0.09 : 0.07;
  const edgeL = useEdge(frontLSpec.theta1, frontLSpec.rTop, frontLSpec.rBot, frontLSpec.yTop, frontLSpec.yBot, edgeWidth);
  const edgeR = useEdge(frontRSpec.theta0, frontRSpec.rTop, frontRSpec.rBot, frontRSpec.yTop, frontRSpec.yBot, edgeWidth);
  const hemB = useCloth(draped
    ? { ...DRAPED_BACK, rTop: 0.56, rBot: 0.568, yTop: 0.22, yBot: 0.16, rows: 1, folds: 0, foldAmplitude: 0 }
    : { ...BACK, rTop: 0.47, rBot: 0.476, yTop: 0.27, yBot: 0.2, rows: 1 });
  const leftPivot = useRef<THREE.Group>(null), rightPivot = useRef<THREE.Group>(null);
  const live = useRef({ walking, action, harvest }); live.current = { walking, action, harvest };
  const all = [back, fl, fr];
  useEffect(() => () => { weave.dispose(); band.dispose(); [back, fl, fr, edgeL, edgeR, hemB].forEach(c => c.geo.dispose()); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useFrame(({ clock }) => {
    const { walking: w, action: a, harvest: h } = live.current, t = clock.elapsedTime;
    const since = Date.now() / 1000 - h, pick = h && since < 1 ? Math.sin(Math.max(0, since) * Math.PI) * 1.8 : 0;
    const pose = personPose({ t, walking: w, action: a, pick });
    const sway = w ? -0.05 - Math.abs(Math.sin(t * 9)) * 0.03 : Math.sin(t * 1.3) * 0.012;
    // Front panels hang from the shoulder and follow each arm's pitch partially (bounded) so lifted arms never pierce cloth.
    if (leftPivot.current) leftPivot.current.rotation.x = Math.max(-0.9, pose.leftArm * 0.45);
    if (rightPivot.current) rightPivot.current.rotation.x = Math.max(-0.9, pose.rightArm * 0.45);
    all.forEach((c, i) => {
      const attr = c.geo.attributes.position as THREE.BufferAttribute;
      deformCloth(c.base, c.drop, attr.array as Float32Array, pose, sway, draped ? 0.045 : 0.02);
      attr.needsUpdate = true;
    });
    [[hemB, back]].forEach(([trim, src]) => {
      const attr = trim.geo.attributes.position as THREE.BufferAttribute;
      deformCloth(trim.base, trim.drop.map(() => 1), attr.array as Float32Array, pose, sway, 0.02); attr.needsUpdate = true;
      void src;
    });
  });
  const bishtFabric = <meshStandardMaterial map={weave} roughness={0.94} side={THREE.DoubleSide} />;
  const gold = <meshStandardMaterial map={band} roughness={0.42} metalness={0.44} side={THREE.DoubleSide} />;
  return <group>
    <mesh geometry={back.geo}>{bishtFabric}</mesh>
    <mesh geometry={hemB.geo}>{gold}</mesh>
    <group ref={leftPivot} position={[0, 1.36, 0]}><group position={[0, -1.36, 0]}>
      <mesh geometry={fl.geo}>{bishtFabric}</mesh><mesh geometry={edgeL.geo}>{gold}</mesh>
    </group></group>
    <group ref={rightPivot} position={[0, 1.36, 0]}><group position={[0, -1.36, 0]}>
      <mesh geometry={fr.geo}>{bishtFabric}</mesh><mesh geometry={edgeR.geo}>{gold}</mesh>
    </group></group>
    {!draped ? <mesh position={[0, 1.37, -0.02]} scale={[1, 0.14, 0.9]}><sphereGeometry args={[0.4, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />{bishtFabric}</mesh> : null}
    {!draped ? [-1, 1].map((side) => <group key={side} position={[side * 0.24, 1.35, 0.29]} rotation={[0, 0, side * -0.28]}>
       {[0, 1, 2].map((i) => <mesh key={i} position={[0, 0, 0.035 + i * 0.028]} rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[0.055, 0.055, 0.018]} /><meshStandardMaterial color={color === 'black' ? (i === 1 ? '#E3B654' : '#C8CDD0') : (i === 1 ? '#C7CDD0' : '#D6AB48')} metalness={0.45} roughness={0.4} /></mesh>)}
     </group>) : null}
  </group>;
}

function checkTexture(color: 'red' | 'blue' = 'red') {
  const N = 64, data = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4, cell = ((x >> 3) + (y >> 3)) % 2;
    const thread = x % 8 === 0 || y % 8 === 0;
    const c: [number, number, number] = color === 'blue'
      ? thread ? [38, 60, 78] : cell ? [54, 105, 132] : [233, 222, 197]
      : thread ? [112, 45, 40] : cell ? [173, 58, 52] : [235, 220, 199];
    data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255;
  }
  const texture = new THREE.DataTexture(data, N, N);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 2);
  texture.magFilter = THREE.NearestFilter; texture.minFilter = THREE.NearestFilter;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function Headwear3D({ costume, farmerScarfTexture }: { costume: PlayerCostumeKey; farmerScarfTexture?: THREE.Texture }) {
  const config = PLAYER_COSTUMES[costume];
  if (config.headwear === 'farmer-shemagh') {
    const scarfMaterial = <meshStandardMaterial map={farmerScarfTexture} color={farmerScarfTexture ? '#FFFFFF' : config.headwearColor} roughness={1} side={THREE.DoubleSide} />;
    return <group>
      <mesh position={[0, 1.79, -0.025]} scale={[1.05, 0.6, 1]}>
        <sphereGeometry args={[0.21, 12, 8]} />{scarfMaterial}
      </mesh>
      {[-1, 1].map(side => <mesh key={side} position={[side * 0.18, 1.53, -0.07]} rotation={[0, 0, side * 0.12]} scale={[0.3, 1, 0.6]}>
        <sphereGeometry args={[0.21, 10, 6]} />
        <meshStandardMaterial map={farmerScarfTexture} color={farmerScarfTexture ? '#FFFFFF' : config.headwearColor} roughness={1} side={THREE.DoubleSide} />
      </mesh>)}
      <mesh position={[0, 1.52, 0.1]} scale={[1, 0.6, 0.5]}>
        <sphereGeometry args={[0.14, 10, 8]} /><meshStandardMaterial color="#6C6259" roughness={1} />
      </mesh>
    </group>;
  }
  if (config.headwear === 'ghutra' || config.headwear === 'light-drape') {
    return <group>
      <mesh position={[0, 1.8, -0.02]} scale={[1.12, 0.55, 1.12]}>
        <sphereGeometry args={[0.215, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
        <meshStandardMaterial color={config.headwearColor} roughness={1} side={THREE.DoubleSide} />
      </mesh>
      {[-1, 1].map(side => <mesh key={side} position={[side * 0.2, 1.6, -0.07]} rotation={[0.12, 0, side * 0.1]} scale={[0.28, 1, 0.75]}>
        <sphereGeometry args={[0.22, 10, 7]} /><meshStandardMaterial color={config.headwearColor} roughness={1} />
      </mesh>)}
      <mesh position={[0, 1.56, -0.17]} scale={[1, 1.1, 0.35]}>
        <sphereGeometry args={[0.2, 10, 7]} /><meshStandardMaterial color={config.headwearColor} roughness={1} />
      </mesh>
      {config.agal ? [1.84, 1.875].map(y => <mesh key={y} position={[0, y, -0.02]} rotation={[Math.PI / 2 - 0.12, 0, 0]}>
        <torusGeometry args={[0.2, 0.016, 6, 22]} /><meshStandardMaterial color="#1E1A17" roughness={0.6} />
      </mesh>) : null}
    </group>;
  }

  return <group>
    <mesh position={[0, 1.79, -0.02]}><cylinderGeometry args={[0.19, 0.205, 0.13, 16]} />
      <meshStandardMaterial color={config.headwearColor} roughness={0.95} /></mesh>
    <mesh position={[0, 1.855, -0.02]}><sphereGeometry args={[0.19, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshStandardMaterial color={config.headwearColor} roughness={0.95} side={THREE.DoubleSide} /></mesh>
    {config.headwear === 'kufi' ? <mesh position={[0, 1.74, -0.02]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.201, 0.009, 4, 20]} /><meshStandardMaterial color="#E4DCCF" roughness={1} />
    </mesh> : null}
    {config.headwear === 'crochet-cap' ? <>
      {[1.735, 1.76, 1.785, 1.81, 1.835, 1.86].map((y, i) => <mesh key={y} position={[0, y, -0.02]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.2 - (y - 1.735) * 0.3, 0.004, 4, 20]} />
        <meshStandardMaterial color={i % 2 === 0 ? '#B7A68A' : '#E3DCCF'} roughness={1} />
      </mesh>)}
      {Array.from({ length: 14 }, (_, i) => {
        const angle = i * Math.PI * 2 / 14;
        return <mesh key={`stitch-${i}`} position={[Math.sin(angle) * 0.196, 1.81, -0.02 + Math.cos(angle) * 0.196]}>
          <sphereGeometry args={[0.009, 5, 4]} />
          <meshStandardMaterial color={i % 2 ? '#A89473' : '#E8E0D2'} roughness={1} />
        </mesh>;
      })}
    </> : null}
  </group>;
}

export function HasawiOutfit3D({ costume = 'formal', walking = false, action = 'idle', harvest = 0, farmerScarfTexture, farmerWrapTexture, drapedBisht = false }: {
  costume?: PlayerCostumeKey;
  walking?: boolean;
  action?: GarmentAction;
  harvest?: number;
  farmerScarfTexture?: THREE.Texture;
  farmerWrapTexture?: THREE.Texture;
  drapedBisht?: boolean;
}) {
  const config = PLAYER_COSTUMES[costume];
  const garmentStyle = config.garmentStyle ?? 'thobe';
  const checks = useMemo(() => costume === 'sailor' ? checkTexture() : costume === 'nakhuda' ? checkTexture('blue') : null, [costume]);
  useEffect(() => () => checks?.dispose(), [checks]);
  return <group>
    {garmentStyle === 'thobe' ? <mesh position={[0, 0.56, 0]}><cylinderGeometry args={[0.258, 0.34, 0.88, 20, 1, true]} />
      <meshStandardMaterial color={config.fabricColor} roughness={0.96} side={THREE.DoubleSide} /></mesh> : null}
    <mesh position={[0, 1.02, 0]}><cylinderGeometry args={[0.25, 0.22, 0.7, 12]} />
      <meshStandardMaterial color={config.fabricColor} roughness={0.95} /></mesh>
    {config.lowerWrap === 'izar' && farmerWrapTexture ? <mesh position={[0, 0.59, 0]}>
      <cylinderGeometry args={[0.31, 0.33, 0.48, 14, 1, true]} />
      <meshStandardMaterial map={farmerWrapTexture} roughness={1} side={THREE.DoubleSide} />
    </mesh> : null}
    {config.bisht ? <HasawiBisht3D color="black" walking={walking} action={action} harvest={harvest} draped={drapedBisht} /> : null}
    {config.beltColor ? <mesh position={[0, 0.79, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.305, 0.022, 5, 24]} /><meshStandardMaterial color={config.beltColor} roughness={0.95} />
    </mesh> : null}
    {config.vestColor ? <group>
      {[-1, 1].map(side => <mesh key={side} position={[side * 0.11, 1.08, 0.275]} rotation={[0, 0, side * -0.1]}>
        <boxGeometry args={[0.14, 0.48, 0.04]} /><meshStandardMaterial color={config.vestColor} roughness={0.92} />
      </mesh>)}
      <mesh position={[0, 1.25, 0.26]}><boxGeometry args={[0.21, 0.045, 0.04]} />
        <meshStandardMaterial color={config.vestColor} roughness={0.92} /></mesh>
    </group> : null}
    {config.apronColor ? <group>
      <mesh position={[0, 0.82, 0]}><cylinderGeometry args={[0.275, 0.36, 0.53, 18, 1, true, -0.62, 1.24]} />
        <meshStandardMaterial color={config.apronColor} roughness={1} side={THREE.DoubleSide} /></mesh>
      {[-1, 1].map(side => <mesh key={side} position={[side * 0.09, 1.1, 0.285]} rotation={[0.1, 0, side * 0.18]}>
        <boxGeometry args={[0.035, 0.3, 0.025]} /><meshStandardMaterial color={config.apronColor} roughness={1} />
      </mesh>)}
    </group> : null}
    {(config.waistWrap === 'red-checkered' || config.waistWrap === 'blue-checkered') && checks ? <group>
      <mesh position={[0, 0.64, 0]}><cylinderGeometry args={[0.265, 0.25, 0.56, 24, 2, true]} />
        <meshStandardMaterial map={checks} roughness={0.95} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 0.92, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.267, 0.012, 4, 24]} /><meshStandardMaterial color={costume === 'sailor' ? '#F4EBDD' : '#E5D9C5'} roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.36, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.252, 0.014, 4, 24]} /><meshStandardMaterial color={costume === 'sailor' ? '#A83F38' : '#355C76'} roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.64, 0.253]}><boxGeometry args={[0.024, 0.5, 0.012]} />
        <meshStandardMaterial color={costume === 'sailor' ? '#F2EBDD' : '#F5F0E6'} roughness={1} /></mesh>
    </group> : null}
    {config.shoulderCloth === 'blue-striped' ? <group>
      {[0.276, -0.276].map((z, i) => <group key={i} position={[0, 1.06, z]} rotation={[0, i ? Math.PI : 0, 0]}>
        <group rotation={[0, 0, 0.4]}>
          <mesh><boxGeometry args={[0.16, 0.96, 0.025]} />
            <meshStandardMaterial color="#315D78" roughness={0.98} side={THREE.DoubleSide} /></mesh>
          {[-0.045, 0.045].map((x) => <mesh key={x} position={[x, 0, 0.015]}>
            <boxGeometry args={[0.022, 0.96, 0.012]} />
            <meshStandardMaterial color={P.heritageCream} roughness={1} side={THREE.DoubleSide} />
          </mesh>)}
        </group>
      </group>)}
    </group> : null}
    <Headwear3D costume={costume} farmerScarfTexture={farmerScarfTexture} />
  </group>;
}
