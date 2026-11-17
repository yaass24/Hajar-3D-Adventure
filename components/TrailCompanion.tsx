import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { palette as P } from '@/constants/colors';

/** Kept inside the header: Nakhool the palm tree follows every step without covering touch targets. */
export function TrailCompanion() {
  return (
    <View testID="nakhool-companion" accessible accessibilityLabel="نخول رفيقك في كل خطوة" style={styles.wrap}>
      <Image source={require('@/assets/images/nakhool-badge.png')} style={styles.badge} accessibilityIgnoresInvertColors />
      <Text style={styles.name}>نخول</Text>
    </View>
  );
}
const styles = StyleSheet.create({
  wrap: { width: 36, alignItems: 'center' },
  badge: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, borderColor: P.gold },
  name: { fontFamily: 'IBMPlexSansArabic_600SemiBold', color: P.cream, fontSize: 11, lineHeight: 17 },
});
