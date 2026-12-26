import { C } from '@/components/home/kit';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Bubble, Card, GameButton, goBackOr, T, TopBar, useEdges } from '@/components/ui';

import { useWideScreen } from '@/components/Game';

const STEPS: { icon: keyof typeof Feather.glyphMap; title: string; text: string }[] = [
  { icon: 'map', title: 'رحلة من ١٠ محطات', text: 'الواحة ← جبل القارة ← قصر إبراهيم الأثري ← سوق القيصرية ← مسجد جواثا ← عين الحارة ← مزارع الأحساء ← المصنع ← ميناء العقير ← معرض التمور. كل محطة تكملها تفتح اللي بعدها.' },
  { icon: 'gift', title: 'نجهّز لمعرض التمور', text: 'كل محطة تضيف شي لجناح هجر: تمر الواحة، ونقوش القارة والقصر، وعبوة القيصرية، والدبس من المصنع، وتعرضها للزوار في المحطة الأخيرة. ومع كل محطة ختم جديد في جواز المعرض.' },
  { icon: 'smartphone', title: 'الجوال والآيباد', text: 'العصا يسار الشاشة للمشي. اسحب بإصبعك على المشهد عشان تطالع حولك وترفع راسك. واضغط الزر الكبير للتفاعل لما تقرب من مكان. تقدر تلعب والجهاز بالطول أو بالعرض.' },
  { icon: 'monitor', title: 'الكيبورد', text: 'الأسهم أو W A S D للمشي، وE أو Enter أو المسافة للتفاعل، وEsc للإيقاف. اسحب بالماوس على المشهد عشان تطالع حولك.' },
  { icon: 'target', title: 'يد البلايستيشن', text: 'اربطها بالبلوتوث واضغط أي زر مرة. العصا اليسرى للمشي، واليمنى للنظر حولك. ✕ للتفاعل والضغط على الأزرار، ○ للرجوع، وOptions للإيقاف. وفي القوائم تتنقل بالأسهم.' },
  { icon: 'flag', title: 'اتبع العلامات', text: 'شريط المهمة فوق يقول لك وش التالي. أسماء الأماكن تطلع فوقها في المشهد، واللي خلصته يصير عليه ✓. وقبل كل مهمة تطلع لك تعليمات قصيرة عن المكان، اقرأها واضغط «فهمت» عشان تكمل.' },
  { icon: 'refresh-cw', title: 'لا تقلق من الخطأ', text: 'تقدر تحاول مرة ثانية دايم. زر الإيقاف يوقف الحركة، وفيه كتم الصوت والموسيقى.' },
  { icon: 'save', title: 'تقدّمك محفوظ', text: 'يُحفظ تقدّمك على جهازك، فتكمل من حيث وقفت. وخريطة الأحساء الحقيقية تعرض لك أماكن المعالم على الواقع.' },
];

export default function HowTo() {
  const { bottom } = useEdges();
  const wide = useWideScreen();
  return (
    <View style={{ flex: 1, backgroundColor: C.ground }}>
      <TopBar title="طريقة اللعب" />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: bottom + 24, gap: 12, width: '100%', maxWidth: 1140, alignSelf: 'center' }}>
        <Bubble text="أنا نخول! برافقك في رحلة هجر. هذي قواعد المغامرة باختصار." />
        <View style={wide ? styles.grid : { gap: 10 }}>{STEPS.map((st, i) => (
          <Card key={i} style={[styles.row, wide && { width: '49.4%' }]}>
            <View style={styles.icon}>
              <Feather name={st.icon} size={26} color={C.yellow} />
            </View>
            <View style={{ flex: 1 }}>
              <T weight="black" style={{ fontSize: 17 }}>{st.title}</T>
              <T style={{ fontSize: 15, color: C.soft, lineHeight: 25 }}>{st.text}</T>
            </View>
          </Card>
        ))}</View>
        <GameButton testID="howto-done" label="فهمت، هيا بنا" icon="check" onPress={() => goBackOr('/')} style={{ marginTop: 8 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row-reverse', alignItems: 'flex-start', gap: 14 },
  icon: { width: 36, alignItems: 'center' },
  grid: { flexDirection: 'row-reverse', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
});
