// غلاف React Three Fiber. على الويب من '@react-three/fiber'، وعلى الجوال الأصلي بدّل السطر إلى '@react-three/fiber/native'
import React, { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@/components/oasis-3d/runtime';
import { createSite } from '../sites/index.js';
import { createLighting } from '../core/lighting.js';
export function HajarSite({ id, data, quality = 'mobile', lighting = true, createCharacter, onReady }) {
  const camera = useThree((s) => s.camera), scene = useThree((s) => s.scene);
  const site = useMemo(() => createSite(id, { data, quality, createCharacter }), [id, data, quality, createCharacter]);
  const light = useMemo(() => (lighting ? createLighting(quality) : null), [lighting, quality]);
  useEffect(() => { onReady?.(site); }, [site]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => site.dispose(), [site]);
  useEffect(() => { if (!light) return undefined; const old = scene.fog; scene.fog = light.fog; return () => { scene.fog = old; }; }, [light, scene]);
  useFrame(({ clock }) => { site.update(camera.position.x, camera.position.z, clock.elapsedTime); light?.update(camera.position.x, camera.position.z); });
  return (<><primitive object={site.group} />{light && <primitive object={light.group} />}</>);
}
