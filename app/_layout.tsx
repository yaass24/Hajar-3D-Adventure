import { installMusic } from '@/constants/sound';
import { installGamepadUI } from '@/constants/gamepadUI';
import React, { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import {
  IBMPlexSansArabic_400Regular,
  IBMPlexSansArabic_500Medium,
  IBMPlexSansArabic_600SemiBold,
  IBMPlexSansArabic_700Bold,
  useFonts,
} from '@expo-google-fonts/ibm-plex-sans-arabic';
import { Changa_400Regular, Changa_600SemiBold, Changa_800ExtraBold } from '@expo-google-fonts/changa';
import { Stack } from 'expo-router';
import Head from 'expo-router/head';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { GameProvider } from '@/context/GameContext';
import { GameGate } from '@/components/ui';
import { palette } from '@/constants/colors';

SplashScreen.preventAutoHideAsync();

const PAGE_TITLE = 'هجر | مغامرة في قلب الأحساء';

function RootLayoutNav() {
  return (
    <GameGate>
      {/* Browser tab and shared-link title on web. */}
      <Head>
        <title>{PAGE_TITLE}</title>
        <meta name="description" content="هجر: لعبة مغامرات ثلاثية الأبعاد مستوحاة من تاريخ الأحساء وتراثها." />
        <meta property="og:title" content={PAGE_TITLE} />
      </Head>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.sand }, animation: 'slide_from_left' }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="how-to" options={{ presentation: 'modal' }} />
        <Stack.Screen name="about-name" />
        <Stack.Screen name="geography" />
        <Stack.Screen name="about-uqair" />
        <Stack.Screen name="map" />
        <Stack.Screen name="story" options={{ animation: 'fade' }} />
        <Stack.Screen name="stage/oasis" />
        <Stack.Screen name="stage/qarah" />
        <Stack.Screen name="stage/palace" />
        <Stack.Screen name="stage/jawatha" />
        <Stack.Screen name="stage/harah" />
        <Stack.Screen name="stage/farms" />
        <Stack.Screen name="stage/asfar" />
        <Stack.Screen name="stage/market" />
        <Stack.Screen name="stage/uqair" />
        <Stack.Screen name="stage/factory" />
        <Stack.Screen name="festival" />
        <Stack.Screen name="achievements" />
      </Stack>
    </GameGate>
  );
}

export default function RootLayout() {
  useEffect(() => { installMusic(); installGamepadUI(); }, []);
  const [fontsLoaded, fontError] = useFonts({
    IBMPlexSansArabic_400Regular,
    IBMPlexSansArabic_500Medium,
    IBMPlexSansArabic_600SemiBold,
    IBMPlexSansArabic_700Bold,
    Changa_400Regular,
    Changa_600SemiBold,
    Changa_800ExtraBold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
          <GameProvider>
            <GestureHandlerRootView style={{ flex: 1 }}>
              <KeyboardProvider>
                <StatusBar style="dark" />
                <RootLayoutNav />
              </KeyboardProvider>
            </GestureHandlerRootView>
          </GameProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
