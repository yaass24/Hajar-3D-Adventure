import { C } from '@/components/home/kit';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Card, GameButton, T, TopBar, useEdges } from '@/components/ui';
import { UQAIR_INFO } from '@/constants/uqairInfo';

/** Background page about Al-Uqair: location, the name and the port's history. */
export default function AboutUqair() {
  const { bottom } = useEdges();
  return <View style={{ flex: 1, backgroundColor: C.ground }} testID="about-uqair">
    <TopBar title="عن ميناء العقير" />
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: bottom + 20, gap: 12, width: '100%', maxWidth: 760, alignSelf: 'center' }}>
      <T weight="semi" style={styles.lead}>{UQAIR_INFO.intro}</T>
      {UQAIR_INFO.sections.map(section => <Card key={section.title}>
        <View style={styles.head}>
          <View style={styles.icon}><Feather name={section.icon} size={18} color={C.white} /></View>
          <T weight="black" style={styles.title}>{section.title}</T>
        </View>
        {section.body.map((line, i) => <T key={i} style={styles.body}>{line}</T>)}
      </Card>)}
      <T style={styles.note}>من المراجع: معجم البلدان للحموي، المناسك للحربي، رحلات الريحاني وفيلبي، و«صيد الذاكرة الباصرة» للدكتور تنيضب الفايدي.</T>
      <GameButton testID="about-uqair-back" label="رجوع" icon="arrow-right" variant="cream" onPress={() => router.canGoBack() ? router.back() : router.replace('/map')} />
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
  lead: { fontSize: 17, lineHeight: 30, color: C.white, textAlign: 'right' },
  head: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10 },
  icon: { width: 34, height: 34, borderRadius: 17, backgroundColor: C.raised, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 20, color: C.white },
  body: { fontSize: 15, lineHeight: 28, color: C.white, textAlign: 'right' },
  note: { fontSize: 13, lineHeight: 24, color: C.soft, textAlign: 'right' },
});
