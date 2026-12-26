import React, { useEffect, useRef, useState } from 'react';
import { Linking, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Feather } from '@expo/vector-icons';
import { GameButton, T } from '@/components/ui';
import { palette as P } from '@/constants/colors';

/**
 * Fishing off Uqair beach. The species are those a local angler names for Uqair beach in Al-Yaum
 * (alyaum.com/ampArticle/6090267): sobaity, shaari, sheiam, khathaq and safi. Each card says only
 * what its cited source says.
 */
export type Fish = { id: string; name: string; latin?: string; colors: [string, string]; fact: string; source: { name: string; url: string } };

const ALYAUM = { name: 'جريدة اليوم: شاطئ العقير وصيد الأسماك', url: 'https://www.alyaum.com/ampArticle/6090267' };
export const UQAIR_FISH: Fish[] = [
  { id: 'shaari', name: 'الشعري', colors: ['#B9A27C', '#7E6A4C'], fact: 'من أسماك شاطئ العقير. يعيش قرب القاع في المناطق الرملية بجانب الصخور والشعاب المرجانية، ويصل طوله إلى ٨٠ سم.', source: { name: 'مجلة FACT: Spangled Emperor (الشعري)', url: 'https://issuu.com/factmagazine/docs/hadag_feb_mar_2016/s/23299744' } },
  { id: 'sobaity', name: 'السبيطي', colors: ['#A9AEB2', '#5C6166'], fact: 'من أسماك شاطئ العقير. سمكة قاعية تعيش قرب المناطق الصخرية والشعاب المرجانية، ويصل طولها إلى ٥٠ سم.', source: { name: 'مجلة FACT: Sobaity Sea bream', url: 'https://issuu.com/factmagazine/docs/hadag_oct_nov_2015/s/23356857' } },
  { id: 'sheiam', name: 'الشعم', colors: ['#E6E4DE', '#A7A49B'], fact: 'من أسماك شاطئ العقير. لونه أبيض ولا يتجاوز طوله ٥٠ سم، ويتكاثر في الربيع، وهو الأكثر انتشارًا قرب سواحل الخليج في السعودية.', source: { name: 'جريدة الوطن: سمك الشعم', url: 'https://www.alwatan.com.sa/ampArticle/1051375' } },
  { id: 'safi', name: 'الصافي', colors: ['#9C9A6A', '#5E5D3C'], fact: 'من أسماك شاطئ العقير، ومن أشهر أسماك الخليج العربي.', source: { name: 'مدونة المجلة العربية للعلوم: أسماك الخليج', url: 'https://blog.ajsrp.com/%d8%a3%d9%86%d9%88%d8%a7%d8%b9-%d8%a7%d9%84%d8%a3%d8%b3%d9%85%d8%a7%d9%83-%d9%81%d9%8a-%d8%a7%d9%84%d8%ae%d9%84%d9%8a%d8%ac-%d8%a7%d9%84%d8%b9%d8%b1%d8%a8%d9%8a/' } },
  { id: 'khathaq', name: 'الخثاق', colors: ['#C8B98F', '#8A7B55'], fact: 'من الأسماك التي يذكرها صيادو شاطئ العقير، حيث المرعى الجيد للأسماك.', source: ALYAUM },
];

function FishArt({ fish, size = 120 }: { fish: Fish; size?: number }) {
  const [a, b] = fish.colors;
  return <Svg width={size} height={size * 0.55} viewBox="0 0 120 66" accessibilityLabel={fish.name}>
    <Path d="M8 33 C30 6, 78 4, 98 33 C78 62, 30 60, 8 33 Z" fill={a} />
    <Path d="M8 33 C30 6, 78 4, 98 33 L8 33 Z" fill={b} opacity={0.5} />
    <Path d="M96 33 L118 14 L112 33 L118 52 Z" fill={b} />
    <Path d="M46 12 L58 2 L66 12 Z" fill={b} />
    <Circle cx={24} cy={29} r={4.5} fill="#1E1E1E" /><Circle cx={25.2} cy={27.8} r={1.4} fill="#FFF" />
  </Svg>;
}

type Step = 'ready' | 'waiting' | 'bite' | 'caught' | 'missed';

/** Cast, wait for the float to dip, pull in time, and learn about the fish you caught. */
export function UqairFishing({ visible, onClose, caught, onCatch }: { visible: boolean; onClose: () => void; caught: string[]; onCatch: (id: string) => void }) {
  const [step, setStep] = useState<Step>('ready');
  const [fish, setFish] = useState<Fish | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clear = () => { if (timer.current) clearTimeout(timer.current); timer.current = null; };
  useEffect(() => () => clear(), []);
  useEffect(() => { if (!visible) { clear(); setStep('ready'); } }, [visible]);
  const cast = () => {
    clear(); setStep('waiting');
    timer.current = setTimeout(() => {
      setStep('bite');
      timer.current = setTimeout(() => setStep('missed'), 1400);
    }, 1500 + Math.random() * 2500);
  };
  const pull = () => {
    if (step !== 'bite') { clear(); setStep('missed'); return; }
    clear();
    // favour species not caught yet so the whole list can be completed
    const fresh = UQAIR_FISH.filter(f => !caught.includes(f.id));
    const pool = fresh.length && Math.random() < 0.7 ? fresh : UQAIR_FISH;
    const f = pool[Math.floor(Math.random() * pool.length)];
    setFish(f); setStep('caught'); onCatch(f.id);
  };
  return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <View style={s.back}>
      <View style={s.sheet}>
        <View style={s.head}>
          <T weight="black" style={{ fontSize: 19, flex: 1 }}>صيد السمك في العقير</T>
          <Pressable accessibilityRole="button" accessibilityLabel="إغلاق" onPress={onClose} hitSlop={10}><Feather name="x" size={24} color={P.date} /></Pressable>
        </View>
        <T style={{ fontSize: 13, color: P.inkSoft }}>{`اصطدت ${caught.length.toLocaleString('ar-SA')} من ${UQAIR_FISH.length.toLocaleString('ar-SA')} أنواع من أسماك شاطئ العقير`}</T>
        <ScrollView contentContainerStyle={{ gap: 12, paddingVertical: 10 }}>
          <View style={s.water}>
            {step === 'ready' ? <T weight="bold" style={s.waterText}>ارمِ السنارة في البحر</T> : null}
            {step === 'waiting' ? <T weight="bold" style={s.waterText}>انتظر… راقب العوّامة</T> : null}
            {step === 'bite' ? <T weight="black" style={[s.waterText, { color: '#FFE07A', fontSize: 24 }]}>السمكة علقت! اسحب الحين</T> : null}
            {step === 'missed' ? <T weight="bold" style={s.waterText}>هربت السمكة. جرّب مرة ثانية</T> : null}
            {step === 'caught' && fish ? <View style={{ alignItems: 'center', gap: 6 }}><FishArt fish={fish} size={150} /><T weight="black" style={[s.waterText, { fontSize: 22 }]}>{`صدت ${fish.name}!`}</T></View> : null}
            <View style={[s.float, step === 'bite' && { transform: [{ translateY: 10 }], backgroundColor: '#E2533B' }]} />
          </View>
          {step === 'caught' && fish ? <View style={s.card}>
            <T style={{ fontSize: 14.5, lineHeight: 24 }}>{fish.fact}</T>
            <Pressable accessibilityRole="link" onPress={() => Linking.openURL(fish.source.url)}><T style={{ fontSize: 12, color: P.palm, textDecorationLine: 'underline' }}>{`المصدر: ${fish.source.name}`}</T></Pressable>
          </View> : null}
          {step === 'bite' ? <GameButton label="اسحب!" icon="arrow-up" testID="fish-pull" onPress={pull} /> :
            step === 'waiting' ? <GameButton label="اسحب" icon="arrow-up" variant="cream" testID="fish-pull-early" onPress={pull} /> :
            <GameButton label={step === 'ready' ? 'ارمِ السنارة' : 'ارمِ مرة ثانية'} icon="anchor" testID="fish-cast" onPress={cast} />}
          <View style={s.grid}>
            {UQAIR_FISH.map(f => <View key={f.id} style={[s.tile, !caught.includes(f.id) && { opacity: 0.35 }]}>
              <FishArt fish={f} size={70} />
              <T weight="bold" style={{ fontSize: 13 }}>{caught.includes(f.id) ? f.name : '؟'}</T>
            </View>)}
          </View>
        </ScrollView>
      </View>
    </View>
  </Modal>;
}

const s = StyleSheet.create({
  back: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: P.cream, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18, maxHeight: '88%', gap: 4 },
  head: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8 },
  water: { height: 190, borderRadius: 18, backgroundColor: '#2F7E92', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  waterText: { color: '#FFFAF1', fontSize: 18, textAlign: 'center' },
  float: { position: 'absolute', bottom: 22, width: 16, height: 16, borderRadius: 8, backgroundColor: '#F2E8D5', borderWidth: 2, borderColor: '#3B2A1E' },
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 14, gap: 6 },
  grid: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  tile: { width: 96, alignItems: 'center', gap: 2, backgroundColor: '#FFFFFF', borderRadius: 14, paddingVertical: 8 },
});
