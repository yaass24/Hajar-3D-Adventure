import React, { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextProps,
  TextStyle,
  View,
  ViewStyle,
  useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { getPrefs } from '@/constants/prefs';
import { playSfx } from '@/constants/sound';
import { router } from 'expo-router';
import { palette as P } from '@/constants/colors';
import { LandmarkIcon, Mood } from '@/components/Art';
import { STAGES } from '@/constants/content';
import { useGame } from '@/context/GameContext';
import { C, shade, X } from '@/components/home/kit';

export const F = {
  regular: 'Changa_400Regular',
  medium: 'Changa_400Regular',
  semi: 'Changa_600SemiBold',
  bold: 'Changa_600SemiBold',
  black: 'Changa_800ExtraBold',
};

export function useEdges() {
  const i = useSafeAreaInsets();
  // Small floor so content never touches the screen edge on devices that report no inset.
  return { top: Math.max(i.top, Platform.OS === 'web' ? 12 : 0), bottom: Math.max(i.bottom, Platform.OS === 'web' ? 12 : 0), left: i.left, right: i.right };
}

export function tap(kind: 'light' | 'success' | 'warn' = 'light') {
  playSfx(kind);
  if (Platform.OS === 'web' || !getPrefs().vibration) return;
  if (kind === 'light') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  else Haptics.notificationAsync(kind === 'success' ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning).catch(() => {});
}

export function T({ style, weight = 'medium', ...rest }: TextProps & { weight?: keyof typeof F; style?: StyleProp<TextStyle> }) {
  return <Text {...rest} style={[s.text, { fontFamily: F[weight] }, style]} />;
}

export function useTransientNotice(durationMs = 2600) {
  const [notice, setNotice] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hideNotice = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setNotice('');
  }, []);
  const showNotice = useCallback((text: string) => {
    if (timer.current) clearTimeout(timer.current);
    setNotice(text);
    timer.current = setTimeout(() => {
      timer.current = null;
      setNotice('');
    }, durationMs);
  }, [durationMs]);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  return { notice, showNotice, hideNotice };
}

export function GameNotice({ text, offset = 116 }: { text: string; offset?: number }) {
  const { bottom } = useEdges();
  if (!text) return null;
  return (
    <View
      pointerEvents="none"
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[s.notice, { bottom: bottom + offset }]}
    >
      <T weight="medium" numberOfLines={2} style={{ color: C.white, fontSize: 15, lineHeight: 23, textAlign: 'center' }}>{text}</T>
    </View>
  );
}

type Variant = 'primary' | 'accent' | 'ghost' | 'cream' | 'replay' | 'oasis' | 'action';
/** The main in-stage action: yellow when something is in reach, a quiet dark strip when nothing is. */
function ActionButton({ label, onPress, icon, disabled, testID, style }: { label: string; onPress: () => void; icon?: keyof typeof Feather.glyphMap; disabled?: boolean; testID?: string; style?: StyleProp<ViewStyle> }) {
  const fg = disabled ? C.soft : C.ink;
  return <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={() => { tap(); onPress(); }}
    style={({ pressed }) => [s.action, { backgroundColor: disabled ? shade(0.86) : C.yellow, opacity: pressed ? 0.85 : 1 }, style]}>
    <X w={disabled ? 'semi' : 'black'} numberOfLines={2} style={{ color: fg, fontSize: disabled ? 16 : 20, lineHeight: disabled ? 25 : 30, textAlign: 'center', flexShrink: 1 }}>{label}</X>
    {icon && !disabled ? <Feather name={icon} size={20} color={fg} /> : null}
  </Pressable>;
}

export function GameButton({
  label,
  onPress,
  icon,
  variant = 'primary',
  disabled,
  testID,
  style,
  contentStyle,
  small,
}: {
  label: string;
  onPress: () => void;
  icon?: keyof typeof Feather.glyphMap;
  variant?: Variant;
  disabled?: boolean;
  testID?: string;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  small?: boolean;
}) {
  if (variant === 'action') return <ActionButton {...{ label, onPress, icon, disabled, testID, style }} />;
  const main = variant === 'primary' || variant === 'oasis';
  const danger = variant === 'accent';
  const fg = main ? C.ink : C.white;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [
        s.btn,
        small && s.btnSmall,
        { backgroundColor: main ? C.yellow : danger ? '#B23A24' : pressed ? C.line : C.raised, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 },
        variant === 'ghost' && { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: C.line },
        contentStyle,
        style,
      ]}
    >
      <T weight={main ? 'black' : 'semi'} style={[s.btnText, small && { fontSize: 16, lineHeight: 25 }, { color: fg }]} numberOfLines={2}>
        {label}
      </T>
      {icon ? <Feather name={icon} size={small ? 18 : 21} color={fg} style={icon === 'play' ? { transform: [{ scaleX: -1 }] } : undefined} /> : null}
    </Pressable>
  );
}

export function IconBtn({ icon, onPress, testID, label, color = C.white }: { icon: keyof typeof Feather.glyphMap; onPress: () => void; testID?: string; label: string; color?: string }) {
  return (
    <Pressable testID={testID} accessibilityLabel={label} onPress={onPress} hitSlop={10} style={({ pressed }) => [s.iconBtn, pressed && { transform: [{ scale: 0.92 }] }]}>
      <Feather name={icon} size={24} color={color} />
    </Pressable>
  );
}

/**
 * Return to the journey map without stacking a second copy of it. Using replace('/map') from a
 * stage pushed on top of the map left Home → Map → Map → … in the stack, and every hidden map kept
 * its 3D landmark canvases (GL contexts) alive, which eventually crashes phones.
 */
export function goToMap() {
  router.dismissTo('/map' as never);
}

export function goBackOr(path: string) {
  if (router.canGoBack()) router.back();
  else router.replace(path as never);
}

type MenuPath = '/map' | '/geography' | '/encyclopedia' | '/passport' | '/achievements' | '/story';
const MENU: { path: MenuPath; label: string; icon: keyof typeof Feather.glyphMap; id: string }[] = [
  { path: '/map', label: 'الرحلة', icon: 'map', id: 'menu-map' },
  { path: '/encyclopedia', label: 'الموسوعة', icon: 'book', id: 'map-encyclopedia' },
  { path: '/passport', label: 'الجواز', icon: 'bookmark', id: 'map-passport' },
  { path: '/achievements', label: 'الأختام', icon: 'award', id: 'map-achievements' },
  { path: '/geography', label: 'الأحساء', icon: 'map-pin', id: 'open-geography' },
];

function openMenu(path: MenuPath, active: string) {
  tap();
  if (path === active) return;
  if (path === '/map') goToMap();
  else if (active === '/map') router.push(path as never);
  else router.replace(path as never);
}

/** Wide screens carry the sections in the header; phones get them as a bar under the thumb. */
function useMenuInHeader() {
  return useWindowDimensions().width >= 900;
}

/** One header for every menu screen: back, title, sections on wide screens, then the screen's own controls. */
export function TopBar({ title, right, onBack, section }: { title: string; right?: ReactNode; onBack?: () => void; section?: MenuPath }) {
  const { top } = useEdges();
  const tabs = useMenuInHeader() && !!section;
  return (
    <View style={[s.topBar, { paddingTop: top + 8 }]}>
      <IconBtn icon="arrow-right" label="رجوع" testID="back-button" onPress={onBack ?? (() => goBackOr('/map'))} />
      <T weight="black" style={[s.topTitle, !tabs && { flex: 1 }]} numberOfLines={1}>{title}</T>
      {tabs ? <View style={s.topTabs}>{MENU.map(m => {
        const on = m.path === section;
        return <Pressable key={m.path} testID={m.id} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={m.label} onPress={() => openMenu(m.path, section)}
          style={({ pressed }) => [s.topTab, on && { borderColor: C.yellow }, pressed && { opacity: 0.7 }]}>
          <T weight="semi" style={{ fontSize: 17, lineHeight: 28, color: on ? C.white : C.soft }}>{m.label}</T>
        </Pressable>;
      })}</View> : null}
      <View style={{ minWidth: 48, alignItems: 'flex-start' }}>{right}</View>
    </View>
  );
}

/** The phone version of the header sections. Draws nothing on wide screens. */
export function MenuBar({ section }: { section: MenuPath }) {
  const { bottom } = useEdges();
  if (useMenuInHeader()) return null;
  return <View style={[s.menuBar, { paddingBottom: bottom + 4 }]} testID="menu-bar">
    {MENU.map(m => {
      const on = m.path === section;
      return <Pressable key={m.path} testID={m.id} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={m.label} onPress={() => openMenu(m.path, section)}
        style={({ pressed }) => [s.menuItem, on && { borderColor: C.yellow }, pressed && { opacity: 0.7 }]}>
        <Feather name={m.icon} size={20} color={on ? C.yellow : C.white} />
        <T weight="semi" numberOfLines={1} style={{ fontSize: 12, lineHeight: 19, color: on ? C.yellow : C.white }}>{m.label}</T>
      </Pressable>;
    })}
  </View>;
}

export function PointsPill({ points }: { points: number }) {
  return (
    <View style={s.pill} testID="points-pill">
      <Feather name="star" size={16} color={C.yellow} />
      <T weight="bold" style={{ color: C.white, fontSize: 15 }}>
        {points.toLocaleString('ar-SA')}
      </T>
    </View>
  );
}

export function Bubble({ text, mood = 'happy', size = 86 }: { text: string; mood?: Mood; size?: number }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    a.setValue(0);
    Animated.spring(a, { toValue: 1, useNativeDriver: Platform.OS !== 'web', friction: 6 }).start();
  }, [text, a]);
  return (
    <View style={s.bubbleRow}>
      {/* No Nakhool picture in the UI: he appears only in 3D inside the stages. */}
      <Animated.View style={[s.bubble, { opacity: a, transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }] }]}>
        <T weight="semi" style={s.bubbleText}>
          {text}
        </T>
      </Animated.View>
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.card, style]}>{children}</View>;
}

/** Mascot intro + goal shown before each stage, skippable */
export function StageIntro({ name, intro, goal, onStart, completed }: { name: string; intro: string; goal: string; onStart: () => void; completed: boolean }) {
  const { bottom } = useEdges();
  return (
    <View style={[s.introWrap, { paddingBottom: bottom + 20 }]}>
      <View style={{ alignItems: 'flex-start' }}>
        <Pressable testID="skip-intro" onPress={onStart} style={s.skip} hitSlop={8}>
          <T weight="bold" style={{ color: C.white, fontSize: 15 }}>تخطَّ</T>
          <Feather name="chevrons-left" size={18} color={C.white} />
        </Pressable>
      </View>
      <Bubble text={intro} size={120} />
      <Card style={{ marginTop: 18 }}>
        <View style={s.goalHead}>
          <Feather name="flag" size={20} color={C.yellow} />
          <T weight="black" style={{ fontSize: 18, color: C.yellow }}>هدف المحطة</T>
        </View>
        <T weight="semi" style={{ fontSize: 17, lineHeight: 30 }}>{goal}</T>
        {completed ? (
          <T style={{ marginTop: 8, color: C.soft, fontSize: 14 }}>أكملت هذه المحطة من قبل. يمكنك اللعب مجددًا للمتعة، والنقاط محفوظة لك مرة واحدة.</T>
        ) : null}
      </Card>
      <View style={{ flex: 1 }} />
      <GameButton testID="start-stage" label={`ابدأ ${name}`} icon="play" onPress={onStart} />
    </View>
  );
}

export function CompletionPanel({
  title,
  fact,
  awarded,
  onContinue,
  onReplay,
  continueLabel = 'العودة إلى الخريطة',
}: {
  title: string;
  fact?: string;
  awarded: boolean;
  onContinue: () => void;
  onReplay: () => void;
  continueLabel?: string;
}) {
  return (
    <View style={s.complete} testID="stage-complete">
      <Bubble text={title} mood="cheer" size={110} />
      <Card style={{ marginTop: 14, backgroundColor: C.raised }}>
        <View style={s.goalHead}>
          <Feather name="award" size={22} color={C.yellow} />
          <T weight="black" style={{ fontSize: 20, color: C.white }}>{awarded ? '+١٠٠ نقطة' : 'النقاط محفوظة مسبقًا'}</T>
        </View>
        <T style={{ color: C.white, fontSize: 15 }}>{awarded ? 'اكتملت المحطة وفُتحت المحطة التالية على الخريطة.' : 'أعدت اللعب بنجاح! النقاط تُمنح مرة واحدة لكل محطة.'}</T>
      </Card>
      {fact ? (
        <Card style={{ marginTop: 12 }}>
          <View style={s.goalHead}>
            <Feather name="book-open" size={20} color={C.yellow} />
            <T weight="black" style={{ fontSize: 17, color: C.yellow }}>هل تعلم؟</T>
          </View>
          <T weight="semi" style={{ fontSize: 16, lineHeight: 28 }}>{fact}</T>
        </Card>
      ) : null}
      <View style={{ gap: 14, marginTop: 20 }}>
        <GameButton testID="complete-continue" label={continueLabel} icon="map" onPress={onContinue} />
        <GameButton testID="complete-replay" label="العب مرة أخرى" icon="rotate-ccw" variant="replay" onPress={onReplay} small />
      </View>
    </View>
  );
}

export function ConfirmModal({ visible, title, message, confirmLabel, onConfirm, onCancel }: { visible: boolean; title: string; message: string; confirmLabel: string; onConfirm: () => void; onCancel: () => void }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={s.modalBack}>
        <View style={s.modal} testID="confirm-modal">
          <Feather name="help-circle" size={40} color={C.yellow} />
          <T weight="black" style={{ fontSize: 21, textAlign: 'center' }}>{title}</T>
          <T style={{ fontSize: 16, textAlign: 'center', color: C.soft, lineHeight: 26 }}>{message}</T>
          <View style={{ alignSelf: 'stretch', gap: 12, marginTop: 8 }}>
            <GameButton testID="confirm-yes" label={confirmLabel} variant="accent" onPress={onConfirm} small />
            <GameButton testID="confirm-no" label="إلغاء" variant="cream" onPress={onCancel} small />
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function SaveErrorBanner() {
  const { saveError, retrySave } = useGame();
  if (!saveError) return null;
  return (
    <View style={s.saveErr}>
      <Feather name="alert-triangle" size={18} color={C.white} />
      <T weight="semi" style={{ color: C.white, flex: 1, fontSize: 14 }}>تعذّر حفظ التقدّم على الجهاز.</T>
      <Pressable testID="retry-save" onPress={retrySave} style={s.saveBtn}>
        <T weight="bold" style={{ color: C.bad, fontSize: 14 }}>أعد المحاولة</T>
      </Pressable>
    </View>
  );
}

export function GameGate({ children }: { children: ReactNode }) {
  const { status, reload } = useGame();
  if (status === 'loading')
    return (
      <View style={s.center}>
        <ActivityIndicator color={C.white} style={{ marginTop: 16 }} />
        <T weight="bold" style={{ marginTop: 8, fontSize: 17 }}>نجهّز الواحة...</T>
      </View>
    );
  if (status === 'error')
    return (
      <View style={[s.center, { padding: 28 }]}>
        <Feather name="alert-circle" size={44} color={C.yellow} />
        <T weight="black" style={{ fontSize: 20, marginTop: 12, textAlign: 'center' }}>تعذّر تحميل تقدّمك المحفوظ</T>
        <T style={{ fontSize: 15, color: C.soft, textAlign: 'center', marginVertical: 10 }}>لم نستطع قراءة بيانات اللعبة من الجهاز. حاول مرة أخرى.</T>
        <GameButton testID="retry-load" label="أعد المحاولة" icon="refresh-cw" onPress={reload} />
      </View>
    );
  return (
    <>
      {children}
      <SaveErrorBanner />
    </>
  );
}

export const s = StyleSheet.create({
  text: { color: C.white, textAlign: 'right', writingDirection: 'rtl' },
  btn: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: 8, minHeight: 58, paddingHorizontal: 20, paddingVertical: 8 },
  btnSmall: { minHeight: 48 },
  btnText: { fontSize: 20, lineHeight: 31, textAlign: 'center', flexShrink: 1 },
  iconBtn: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  topBar: { flexDirection: 'row-reverse', alignItems: 'center', paddingHorizontal: 12, paddingBottom: 8, gap: 8, backgroundColor: C.deep },
  topTitle: { fontSize: 22, lineHeight: 34 },
  topTabs: { flex: 1, flexDirection: 'row-reverse', gap: 4, paddingHorizontal: 20 },
  topTab: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 14, borderBottomWidth: 3, borderColor: 'transparent' },
  menuBar: { flexDirection: 'row-reverse', backgroundColor: C.deep, paddingHorizontal: 6 },
  menuItem: { flex: 1, minHeight: 54, alignItems: 'center', justifyContent: 'center', gap: 1, borderTopWidth: 3, borderColor: 'transparent' },
  pill: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, paddingHorizontal: 8, minHeight: 44 },
  bubbleRow: { flexDirection: 'row-reverse', alignItems: 'flex-end', gap: 6 },
  bubble: { flex: 1, backgroundColor: C.panel, borderRadius: 8, padding: 14 },
  bubbleText: { fontSize: 16, lineHeight: 27 },
  card: { backgroundColor: C.panel, borderRadius: 8, padding: 16, gap: 6, },
  introWrap: { flex: 1, paddingHorizontal: 20, paddingTop: 4 },
  skip: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: C.raised, borderRadius: 8 },
  goalHead: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8 },
  complete: { paddingHorizontal: 20, paddingTop: 8 },
  modalBack: { flex: 1, backgroundColor: shade(0.78), alignItems: 'center', justifyContent: 'center', padding: 24 },
  modal: { backgroundColor: C.panel, borderRadius: 8, padding: 22, alignItems: 'center', gap: 8, width: '100%', maxWidth: 380 },
  saveErr: { position: 'absolute', left: 12, right: 12, bottom: 40, backgroundColor: P.error, borderRadius: 8, padding: 12, flexDirection: 'row-reverse', alignItems: 'center', gap: 8 },
  saveBtn: { backgroundColor: C.panel, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.ground },
  action: { minHeight: 60, borderRadius: 8, paddingHorizontal: 18, paddingVertical: 8, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 10 },
  notice: { position: 'absolute', left: 16, right: 16, alignSelf: 'center', maxWidth: 460, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 8, backgroundColor: C.ground, zIndex: 20, },
});
