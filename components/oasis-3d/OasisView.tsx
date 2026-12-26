import { C } from '@/components/home/kit';
import React, { Component, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Canvas } from './runtime';
import { OasisScene, OasisSceneProps } from './OasisScene';
import { GameButton, T } from '@/components/ui';
import { CAMERA_FOLLOW_PROFILES, createFollowCameraState, followCameraPose } from '@/constants/cameraFollow';
import { ENTRANCE_CAMERA } from '@/constants/oasisWorld';
import { useGraphics } from '@/hooks/useGraphics';
import { PerfOverlay, perfRequested, StatsProbe } from '@/components/rendering/StatsProbe';
import { CameraMode, profileForCameraMode } from '@/constants/cameraFollow';

class RenderBoundary extends Component<{ children: React.ReactNode; onRetry: () => void; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() {
    return this.state.failed ? <View style={s.error}>
      <T weight="bold" style={{ textAlign: 'center' }}>تعذر تشغيل المشهد ثلاثي الأبعاد على هذا الجهاز. لم يُحذف تقدمك.</T>
      <GameButton label="إعادة محاولة المشهد" testID="oasis-render-retry" onPress={() => { this.setState({ failed: false }); this.props.onRetry(); }} />
    </View> : this.props.children;
  }
}

export function OasisView(props: OasisSceneProps & { onRetry: () => void; onReady: () => void; onFailure: () => void; cameraMode?: CameraMode }) {
  const profile = profileForCameraMode(CAMERA_FOLLOW_PROFILES.oasis, props.cameraMode ?? 'follow');
  const graphics = useGraphics();
  // MSAA is fixed when the GL context is created; later tier changes only adjust resolution and effects.
  const [antialias] = useState(graphics.antialias);
  const initial = followCameraPose(
    props.engine.current,
    createFollowCameraState(props.engine.current.yaw, props.orbit?.current ?? 0, profile),
    profile,
  );
  return <View style={StyleSheet.absoluteFill} testID="oasis-3d-scene">
    <RenderBoundary onRetry={props.onRetry} onFailure={props.onFailure}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Canvas shadows frameloop={props.active || props.intro ? 'always' : 'demand'} dpr={graphics.dpr} gl={{ antialias }} onCreated={props.onReady}
          camera={{ position: initial.position, fov: ENTRANCE_CAMERA.fov, near: 0.1, far: 100 }}>
          <OasisScene {...props} />
          <StatsProbe />
        </Canvas>
      </View>
      {perfRequested() ? <PerfOverlay /> : null}
    </RenderBoundary>
  </View>;
}
const s = StyleSheet.create({ error: { flex: 1, justifyContent: 'center', padding: 24, gap: 20, backgroundColor: C.panel } });
