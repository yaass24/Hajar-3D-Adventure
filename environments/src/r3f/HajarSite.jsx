// غلاف React Three Fiber. على الويب من '@react-three/fiber'، وعلى الجوال الأصلي بدّل السطر إلى '@react-three/fiber/native'
import React, { useEffect, useMemo, useState } from 'react';
import { libraryModel } from '@/components/assets/library';
import { assetsSupported, useGLB } from '@/components/assets/loaders';
import { setPalmModel } from '../core/palms.js';
import { useFrame, useThree } from '@/components/oasis-3d/runtime';
import { createSite } from '../sites/index.js';
import { createLighting } from '../core/lighting.js';
/** Waits for the game's realistic date-palm model (up to 8 s), then builds the site with it. */
export function HajarSite(props) {
  const gltf = useGLB(libraryModel('oasis.palm-mature'));
  const [late, setLate] = useState(false);
  useEffect(() => { const t = setTimeout(() => setLate(true), 8000); return () => clearTimeout(t); }, []);
  const palm = useMemo(() => { setPalmModel(gltf ? gltf.scene : null); return gltf ? 'model' : 'pack'; }, [gltf]);
  if (!gltf && !late && assetsSupported()) return null;
  return <SiteScene {...props} palm={palm} />;
}

function SiteScene({ id, data, quality = 'mobile', lighting = true, createCharacter, onReady, palm }) {
  const camera = useThree((s) => s.camera), scene = useThree((s) => s.scene);
  const site = useMemo(() => createSite(id, { data, quality, createCharacter }), [id, data, quality, createCharacter, palm]);
  const light = useMemo(() => (lighting ? createLighting(quality) : null), [lighting, quality]);
  useEffect(() => { onReady?.(site); }, [site]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => site.dispose(), [site]);
  useEffect(() => { if (!light) return undefined; const old = scene.fog; scene.fog = light.fog; return () => { scene.fog = old; }; }, [light, scene]);
  useFrame(({ clock }) => { site.update(camera.position.x, camera.position.z, clock.elapsedTime); light?.update(camera.position.x, camera.position.z); });
  return (<><primitive object={site.group} />{light && <primitive object={light.group} />}</>);
}
