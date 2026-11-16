import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { palette as P } from '@/constants/colors';
import { Bubble, Card, GameButton, goBackOr, T, TopBar, useEdges } from '@/components/ui';

const STEPS: { icon: keyof typeof Feather.glyphMap; title: string; text: string }[] = [
  { icon: 'map', title: 'تنقّل على الخريطة', text: 'اختر المحطة المفتوحة. كل محطة تُكملها تفتح التي بعدها.' },
  { icon: 'target', title: 'اقرأ الهدف', text: 'يخبرك نخول بالمهمة قبل كل محطة، ويرافقك بتلميحات اختيارية.' },
  { icon: 'star', title: 'اجمع النقاط', text: 'تحصل على ١٠٠ نقطة عند إكمال كل محطة لأول مرة.' },
  { icon: 'refresh-cw', title: 'لا تقلق من الخطأ', text: 'الأخطاء تخفض نتيجة المحاكاة قليلًا، ويمكنك المحاولة دائمًا. زر الإيقاف المؤقت يوقف الوقت والحركة.' },
  { icon: 'gift', title: 'معرض التمور', text: 'كل محطة تضيف للمنتج: تمور، نقشان، عبوة، دبس، ثم العرض في جناح هجر ضمن المحطة السادسة.' },
  { icon: 'save', title: 'تقدّمك محفوظ', text: 'يُحفظ تقدّمك على جهازك، فتكمل من حيث توقفت.' },
];

export default function HowTo() {
  const { bottom } = useEdges();
  return (
    <View style={{ flex: 1, backgroundColor: P.sand }}>
      <TopBar title="طريقة اللعب" />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: bottom + 24, gap: 12 }}>
        <Bubble text="أنا نخول! برافقك في رحلة هجر. هذي قواعد المغامرة باختصار." />
        {STEPS.map((st, i) => (
          <Card key={i} style={styles.row}>
            <View style={styles.icon}>
              <Feather name={st.icon} size={24} color={P.cream} />
            </View>
            <View style={{ flex: 1 }}>
              <T weight="black" style={{ fontSize: 17 }}>{st.title}</T>
              <T style={{ fontSize: 15, color: P.inkSoft, lineHeight: 25 }}>{st.text}</T>
            </View>
          </Card>
        ))}
        <GameButton testID="howto-done" label="فهمت، هيا بنا" icon="check" onPress={() => goBackOr('/')} style={{ marginTop: 8 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row-reverse', alignItems: 'center', gap: 14 },
  icon: { width: 50, height: 50, borderRadius: 16, backgroundColor: P.terracotta, alignItems: 'center', justifyContent: 'center' },
});
