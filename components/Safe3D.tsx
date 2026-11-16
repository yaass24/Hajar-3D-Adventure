import React, { Component, ReactNode, useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';

/**
 * Contains a failure inside a decorative 3D canvas (no WebGL, lost GL context, out of memory)
 * so it shows `fallback` instead of taking down the whole screen through the root ErrorBoundary.
 */
export class Safe3D extends Component<{ children: ReactNode; fallback?: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: unknown) {
    if (__DEV__) console.warn('[Safe3D] 3D scene disabled:', error);
  }
  render() {
    return this.state.failed ? (this.props.fallback ?? null) : this.props.children;
  }
}

/**
 * True while the screen is the visible one in the stack. Screens underneath stay mounted in a
 * native stack, so a canvas there would keep rendering and holding a GL context; hosts use this
 * to unmount their canvas while hidden.
 */
export function useScreenFocused() {
  const [focused, setFocused] = useState(true);
  useFocusEffect(useCallback(() => {
    setFocused(true);
    return () => setFocused(false);
  }, []));
  return focused;
}
