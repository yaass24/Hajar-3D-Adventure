import { C } from '@/components/home/kit';
import React, { useCallback, useEffect, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Card, GameButton, MenuBar, T, TopBar, useEdges } from '@/components/ui';
import { DESTINATIONS, distanceMeters, formatDistance } from '@/constants/geography';
import GeographicMap from '@/components/geographic-map/GeographicMap';
import { MapViewState } from '@/components/geographic-map/document';
import { usePlayerLocation } from '@/hooks/usePlayerLocation';

const MESSAGES = {
  idle: 'عرض موقعك اختياري. اضغط «أظهر موقعي» للسماح بقراءة واحدة عند الاستخدام.',
  loading: 'جار طلب الموقع… قد يستغرق ذلك بضع ثوان.',
  ready: 'النقطة الزرقاء آخر قراءة لموقعك، والدائرة حولها تمثل الدقة التقريبية.',
  denied: 'لم يُسمح بالموقع. يمكنك مشاهدة المعالم ومتابعة اللعب دون الإذن. يمكنك تغيير الإذن من إعدادات التطبيق أو المتصفح.',
  disabled: 'تعذر تحديد الموقع. فعّل خدمات الموقع أو GPS في إعدادات جهازك ثم حاول مجددًا.',
  timeout: 'انتهت مهلة تحديد الموقع. جرّب في مكان مكشوف ثم حدّث الموقع.',
  error: 'تعذر الحصول على موقعك. تحقق من إذن الموقع وخدمات الجهاز ثم أعد المحاولة.',
};
export default function Geography() {
  const { bottom } = useEdges();
  const { player, status, blocked, locate } = usePlayerLocation();
  const [selected, setSelected] = useState(DESTINATIONS[0].id);
  const [center, setCenter] = useState<MapViewState['center']>('overview');
  const [command, setCommand] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [mapStatus, setMapStatus] = useState('loading');
  const [linkError, setLinkError] = useState(false);
  const destination = DESTINATIONS.find(p => p.id === selected)!;
  const recenter = (mode: MapViewState['center']) => { setCenter(mode); setCommand(n => n + 1); };
  useEffect(() => { if (player) { setCenter('player'); setCommand(n => n + 1); } }, [player]);
  useEffect(() => {
    const timer = setTimeout(() => setMapStatus(current => current === 'loading' ? 'error' : current), 20000);
    return () => clearTimeout(timer);
  }, [attempt]);
  const event = useCallback((type: string, id?: string) => {
    if (type === 'select' && DESTINATIONS.some(p => p.id === id)) setSelected(id!);
    if (['ready', 'loading', 'offline', 'error'].includes(type)) setMapStatus(type);
    if (type === 'reconnected') setMapStatus('reconnected');
  }, []);
  const open = (url: string) => { setLinkError(false); Linking.openURL(url).catch(() => setLinkError(true)); };
  const failed = ['error', 'offline', 'reconnected'].includes(mapStatus);
  const poor = player && (player.accuracy === null || player.accuracy > 100);
  return <View style={{ flex: 1, backgroundColor: C.ground }}>
    <TopBar title="خريطة الأحساء" section="/geography" />
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: bottom + 20, gap: 12, width: '100%', maxWidth: 900, alignSelf: 'center' }}>
      <T style={styles.note}>خريطة جغرافية تفاعلية منفصلة عن خريطة المغامرة. اسحب للتنقل، واستخدم + و− للتقريب. لا يلزم زيارة المعالم لفتح المراحل.</T>
      <View style={styles.map} testID="geographic-map">
        <GeographicMap key={attempt} value={{ player, selected, center, command }} onEvent={event} />
      </View>
      {mapStatus !== 'ready' ? <Card>
        <T testID="map-status" style={styles.note}>
          {mapStatus === 'loading' ? 'جار تحميل الخريطة…' : mapStatus === 'offline' ? 'لا يوجد اتصال بالإنترنت. الخريطة تحتاج اتصالًا؛ بيانات المعالم واللعب ما زالت متاحة.' : mapStatus === 'reconnected' ? 'عاد الاتصال. أعد تحميل الخريطة للمتابعة.' : 'تعذر تحميل الخريطة أو بعض أجزائها. تحقق من الإنترنت وأعد المحاولة؛ يمكنك الاستمرار باللعب.'}
        </T>
        {failed ? <GameButton testID="retry-map" label="إعادة تحميل الخريطة" icon="refresh-cw" small onPress={() => { setMapStatus('loading'); setAttempt(n => n + 1); }} /> : null}
      </Card> : null}
      <GameButton testID="locate-player" label={status === 'loading' ? 'جار تحديد الموقع' : player ? 'تحديث موقعي' : 'أظهر موقعي'} icon="crosshair" disabled={status === 'loading'} onPress={() => { void locate(); }} />
      <T testID="location-status" style={styles.note}>{MESSAGES[status]}</T>
      {blocked && Platform.OS !== 'web' ? <GameButton label="فتح إعدادات الإذن" variant="cream" small onPress={() => { Linking.openSettings().catch(() => setLinkError(true)); }} /> : null}
      {player ? <>
        <T style={styles.note}>{`آخر قراءة: ${new Date(player.timestamp).toLocaleTimeString('ar-SA')} · الدقة: ${player.accuracy === null ? 'غير معروفة' : `نحو ${Math.round(player.accuracy).toLocaleString('ar-SA')} م`}`}</T>
        {poor ? <T style={{ color: C.yellow, lineHeight: 24 }}>دقة الموقع منخفضة أو غير معروفة. موقعك والمسافة تقديريان؛ حدّث القراءة في مكان مكشوف.</T> : null}
        <GameButton testID="recenter-player" label="تمركز على آخر موقع" variant="cream" icon="crosshair" small onPress={() => recenter('player')} />
      </> : null}
      <GameButton testID="show-all-landmarks" label="عرض كل المعالم" icon="maximize" variant="cream" small onPress={() => recenter('overview')} />
      <T weight="black" style={{ fontSize: 20 }}>اختر وجهتك</T>
      <View style={styles.choices}>
        {DESTINATIONS.map((p, i) => <Pressable key={p.id} testID={`destination-${p.id}`} accessibilityRole="button" accessibilityState={{ selected: selected === p.id }}
          onPress={() => { setSelected(p.id); recenter('destination'); }} style={[styles.choice, selected === p.id && { borderColor: C.yellow, backgroundColor: C.panel }]}>
          <T weight="bold">{`${(i + 1).toLocaleString('ar-SA')} · ${p.name}`}</T>
        </Pressable>)}
      </View>
      <Card>
        <T weight="black" style={{ fontSize: 19 }} testID="destination-name">{destination.pointName}</T>
        <T style={styles.note}>{destination.description}</T>
        <T style={styles.coordinate}>{`${destination.latitude.toFixed(6)} N, ${destination.longitude.toFixed(6)} E`}</T>
        <T weight="bold" testID="destination-distance" style={{ color: C.white, lineHeight: 27 }}>{player ? `المسافة المباشرة التقريبية: ${formatDistance(distanceMeters(player, destination))}` : 'اسمح بالموقع لحساب المسافة المباشرة إلى هذه النقطة.'}</T>
        <T style={styles.note}>هذه مسافة بين نقطتين على سطح الأرض، وليست طول طريق أو وقت وصول. لا يوفر التطبيق ملاحة منعطفًا بمنعطف.</T>
        <GameButton testID="center-destination" label="تمركز على الوجهة" small icon="map-pin" onPress={() => recenter('destination')} />
        <GameButton label="مصدر الإحداثيات" small variant="ghost" icon="external-link" onPress={() => open(destination.source)} />
        <T style={styles.note}>{destination.sourceName}</T>
      </Card>
      <T style={styles.note}>خصوصيتك: يُقرأ الموقع بطلبك فقط، ولا يُحفظ في التقدم أو على خادم، ولا يوجد تتبع في الخلفية. مزود الخرائط يستقبل طلبات صور المنطقة المعروضة وعنوان الاتصال، لا قراءة GPS مباشرة.</T>
      <T style={styles.note}>خرائط © مساهمي OpenStreetMap · يحتاج تحميل الخرائط ومكتبة Leaflet إلى الإنترنت. لا تتوفر خرائط محملة بالكامل دون اتصال.</T>
      <GameButton label="حقوق بيانات الخريطة" icon="external-link" variant="ghost" small onPress={() => open('https://www.openstreetmap.org/copyright')} />
      <T style={styles.note}>حديقة عين نجم نقطة زيارة مختارة وليست تمثيلًا كاملًا للواحة. توثيق كونها متنزهًا: سعوديبيديا، محافظة الأحساء، فقرة عيون المحافظة.</T>
      <GameButton label="عن عيون الأحساء" variant="ghost" small onPress={() => open('https://saudipedia.com/محافظة-الأحساء')} />
      <T style={styles.note}>معرض التمور نهاية خيالية داخل اللعبة فقط، وليس وجهة جغرافية.</T>
      {linkError ? <T style={{ color: C.bad }}>تعذر فتح الرابط أو الإعدادات. حاول مجددًا من جهازك.</T> : null}
      <GameButton testID="geography-back-to-game" label="العودة للمغامرة دون موقع" icon="arrow-right" variant="cream" onPress={() => router.canGoBack() ? router.back() : router.replace('/map')} />
    </ScrollView>
    <MenuBar section="/geography" />
  </View>;
}
const styles = StyleSheet.create({
  map: { height: 340, borderRadius: 8, overflow: 'hidden', borderWidth: 1, borderColor: C.line, backgroundColor: C.raised },
  note: { fontSize: 14, lineHeight: 25, color: C.soft },
  coordinate: { fontSize: 13, textAlign: 'left', writingDirection: 'ltr', color: C.soft },
  choices: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8 },
  choice: { paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1.5, borderColor: C.line, borderRadius: 8 },
});
