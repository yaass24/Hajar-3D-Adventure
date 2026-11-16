import React, { useCallback, useEffect, useState } from 'react';
import { AccessibilityInfo, AppState, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Mascot } from '@/components/Art';
import { palette as P } from '@/constants/colors';

/** Kept inside the header: follows every step without covering touch targets. */
export function TrailCompanion() {
  const [focused, setFocused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [foreground, setForeground] = useState(AppState.currentState === 'active');
  useFocusEffect(useCallback(() => {
    setFocused(true);
    return () => setFocused(false);
  }, []));
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (active) setReducedMotion(value);
    }).catch(() => {});
    const motion = AccessibilityInfo.addEventListener('reduceMotionChanged', setReducedMotion);
    const app = AppState.addEventListener('change', (state) => setForeground(state === 'active'));
    return () => { active = false; motion.remove(); app.remove(); };
  }, []);
  return (
    <View testID="nakhool-companion" accessible accessibilityLabel="نخول رفيقك في كل خطوة" style={styles.wrap}>
      <Mascot size={30} still walking={focused && foreground && !reducedMotion} />
      <Text style={styles.name}>نخول</Text>
    </View>
  );
}
const styles = StyleSheet.create({
  wrap: { width: 36, alignItems: 'center' },
  name: { fontFamily: 'IBMPlexSansArabic_600SemiBold', color: P.cream, fontSize: 11, lineHeight: 17 },
});
