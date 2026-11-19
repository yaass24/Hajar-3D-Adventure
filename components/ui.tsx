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
} from 'react-native';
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

export const F = {
  regular: 'IBMPlexSansArabic_400Regular',
  medium: 'IBMPlexSansArabic_500Medium',
  semi: 'IBMPlexSansArabic_600SemiBold',
  bold: 'IBMPlexSansArabic_700Bold',
  black: 'IBMPlexSansArabic_700Bold',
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
      <T weight="medium" numberOfLines={2} style={{ color: P.cream, fontSize: 15, lineHeight: 23, textAlign: 'center' }}>{text}</T>
    </View>
  );
}

type Variant = 'primary' | 'accent' | 'ghost' | 'cream' | 'replay' | 'oasis';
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
  outlined = false,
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
  outlined?: boolean;
}) {
  const bg = { primary: P.palm, accent: P.terracotta, ghost: 'transparent', cream: P.cream, replay: P.heritageCream, oasis: P.oasisGreen }[variant];
  const replayButton = variant === 'replay';
  const buttonBg = replayButton ? P.heritageCream : bg;
  const fg = replayButton ? P.oasisGreen : variant === 'primary' || variant === 'accent' || variant === 'oasis' ? P.cream : P.palmDeep;
  const base = replayButton ? P.oasisGreen : { primary: P.palmDeep, accent: P.terracottaDeep, ghost: 'transparent', cream: P.cream, replay: P.oasisGreen, oasis: P.palmDeep }[variant];
  const insetOutline = outlined && variant === 'cream';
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
        s.btnWrap,
        { backgroundColor: replayButton ? P.oasisGreen : insetOutline ? P.palm : base, opacity: disabled ? 0.45 : 1 },
        replayButton && { minHeight: small ? 58 : 64, borderWidth: 2, borderColor: P.oasisGreen, borderRadius: 32, overflow: 'hidden' },
        (variant === 'ghost' || variant === 'cream') && !insetOutline && { borderWidth: 1.5, borderColor: P.palm },
        insetOutline && { padding: 1.5, minHeight: small ? 55 : 61, overflow: 'hidden' },
        style,
      ]}
    >
      {({ pressed }) => (
        <View style={[s.btn, small && s.btnSmall, insetOutline && { borderRadius: 30.5 }, replayButton && { borderRadius: 30 }, { backgroundColor: buttonBg, transform: [{ translateY: pressed || replayButton || variant === 'ghost' || variant === 'cream' ? 0 : -3 }] }, contentStyle]}>
          <T weight="semi" style={[s.btnText, small && { fontSize: 16 }, { color: fg }]} numberOfLines={small ? 1 : 2} adjustsFontSizeToFit minimumFontScale={0.8}>
            {label}
          </T>
          {icon ? <Feather name={icon} size={small ? 18 : 22} color={fg} /> : null}
        </View>
      )}
    </Pressable>
  );
}

export function IconBtn({ icon, onPress, testID, label, color = P.date }: { icon: keyof typeof Feather.glyphMap; onPress: () => void; testID?: string; label: string; color?: string }) {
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

export function TopBar({ title, right, progress, step, color, onBack }: { title: string; right?: ReactNode; progress?: number; step?: string; color?: string; onBack?: () => void }) {
  const { top } = useEdges();
  const idx = STAGES.findIndex((x) => x.name === title);
  const icon = idx === 0 ? 'palm' : idx === 1 ? 'mountain' : idx === 2 ? 'fort' : idx === 3 ? 'arch' : title.includes('خريطة') || title.includes('رحلة') ? 'palm' : null;
  const prog = progress ?? (idx >= 0 ? (idx + 1) / STAGES.length : undefined);
  const stepLabel = step ?? (idx >= 0 ? `${(idx + 1).toLocaleString('ar-SA')}/${STAGES.length.toLocaleString('ar-SA')}` : undefined);
  return (
    <View>
      <View style={[s.topBar, { paddingTop: top + 6 }, color ? { backgroundColor: color } : null]}>
        <IconBtn icon="arrow-right" label="رجوع" testID="back-button" color={P.cream} onPress={onBack ?? (() => goBackOr('/map'))} />
        <View style={s.titleRow}>
          <T weight="black" style={s.topTitle} numberOfLines={1}>{title}</T>
          {icon ? <LandmarkIcon kind={icon} size={24} /> : null}
        </View>
        <View style={{ minWidth: 48, alignItems: 'flex-start' }}>{right}</View>
      </View>
      {prog !== undefined ? (
        <View style={s.progWrap}>
          <View style={s.progCard}>
            {stepLabel ? <T weight="bold" style={{ fontSize: 13, color: P.palmDeep }}>{stepLabel}</T> : null}
            <View style={s.progTrack}>
              <View style={[s.progFill, { width: `${Math.max(0, Math.min(1, prog)) * 100}%` }]} />
            </View>
          </View>
        </View>
      ) : <View style={{ height: 10 }} />}
    </View>
  );
}

export function PointsPill({ points }: { points: number }) {
  return (
    <View style={s.pill} testID="points-pill">
      <Feather name="star" size={16} color={P.gold} />
      <T weight="bold" style={{ color: P.cream, fontSize: 15 }}>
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
        <View style={s.bubbleTail} />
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
          <T weight="bold" style={{ color: P.date, fontSize: 15 }}>تخطَّ</T>
          <Feather name="chevrons-left" size={18} color={P.date} />
        </Pressable>
      </View>
      <Bubble text={intro} size={120} />
      <Card style={{ marginTop: 18 }}>
        <View style={s.goalHead}>
          <Feather name="flag" size={20} color={P.terracotta} />
          <T weight="black" style={{ fontSize: 18, color: P.terracotta }}>هدف المحطة</T>
        </View>
        <T weight="semi" style={{ fontSize: 17, lineHeight: 30 }}>{goal}</T>
        {completed ? (
          <T style={{ marginTop: 8, color: P.inkSoft, fontSize: 14 }}>أكملت هذه المحطة من قبل. يمكنك اللعب مجددًا للمتعة، والنقاط محفوظة لك مرة واحدة.</T>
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
      <Card style={{ marginTop: 14, backgroundColor: P.palm, borderColor: P.palmDeep }}>
        <View style={s.goalHead}>
          <Feather name="award" size={22} color={P.gold} />
          <T weight="black" style={{ fontSize: 20, color: P.cream }}>{awarded ? '+١٠٠ نقطة' : 'النقاط محفوظة مسبقًا'}</T>
        </View>
        <T style={{ color: P.sand, fontSize: 15 }}>{awarded ? 'اكتملت المحطة وفُتحت المحطة التالية على الخريطة.' : 'أعدت اللعب بنجاح! النقاط تُمنح مرة واحدة لكل محطة.'}</T>
      </Card>
      {fact ? (
        <Card style={{ marginTop: 12 }}>
          <View style={s.goalHead}>
            <Feather name="book-open" size={20} color={P.terracotta} />
            <T weight="black" style={{ fontSize: 17, color: P.terracotta }}>هل تعلم؟</T>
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
          <Feather name="help-circle" size={40} color={P.gold} />
          <T weight="black" style={{ fontSize: 21, textAlign: 'center' }}>{title}</T>
          <T style={{ fontSize: 16, textAlign: 'center', color: P.inkSoft, lineHeight: 26 }}>{message}</T>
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
      <Feather name="alert-triangle" size={18} color={P.cream} />
      <T weight="semi" style={{ color: P.cream, flex: 1, fontSize: 14 }}>تعذّر حفظ التقدّم على الجهاز.</T>
      <Pressable testID="retry-save" onPress={retrySave} style={s.saveBtn}>
        <T weight="bold" style={{ color: P.error, fontSize: 14 }}>أعد المحاولة</T>
      </Pressable>
    </View>
  );
}

export function GameGate({ children }: { children: ReactNode }) {
  const { status, reload } = useGame();
  if (status === 'loading')
    return (
      <View style={s.center}>
        <ActivityIndicator color={P.palm} style={{ marginTop: 16 }} />
        <T weight="bold" style={{ marginTop: 8, fontSize: 17 }}>نجهّز الواحة...</T>
      </View>
    );
  if (status === 'error')
    return (
      <View style={[s.center, { padding: 28 }]}>
        <Feather name="alert-circle" size={44} color={P.gold} />
        <T weight="black" style={{ fontSize: 20, marginTop: 12, textAlign: 'center' }}>تعذّر تحميل تقدّمك المحفوظ</T>
        <T style={{ fontSize: 15, color: P.inkSoft, textAlign: 'center', marginVertical: 10 }}>لم نستطع قراءة بيانات اللعبة من الجهاز. حاول مرة أخرى.</T>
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
  text: { color: P.ink, textAlign: 'right', writingDirection: 'rtl' },
  btnWrap: { borderRadius: 32, minHeight: 58 },
  btn: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: 32, minHeight: 58, paddingHorizontal: 22, paddingVertical: 10 },
  btnSmall: { minHeight: 52 },
  btnText: { fontSize: 19, textAlign: 'center' },
  iconBtn: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  topBar: { flexDirection: 'row-reverse', alignItems: 'center', paddingHorizontal: 10, paddingBottom: 12, gap: 6, backgroundColor: P.palm, borderBottomLeftRadius: 26, borderBottomRightRadius: 26 },
  titleRow: { flex: 1, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 8 },
  progWrap: { paddingHorizontal: 16, marginTop: 10, marginBottom: 6 },
  progCard: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10, backgroundColor: P.cream, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: P.dune },
  progTrack: { flex: 1, height: 8, borderRadius: 4, backgroundColor: P.sandDeep, overflow: 'hidden', flexDirection: 'row-reverse' },
  progFill: { height: '100%', backgroundColor: P.palm, borderRadius: 4 },
  topTitle: { fontSize: 21, textAlign: 'center', color: P.cream },
  pill: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,250,241,0.16)', borderWidth: 1, borderColor: 'rgba(255,250,241,0.35)', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20 },
  bubbleRow: { flexDirection: 'row-reverse', alignItems: 'flex-end', gap: 6 },
  bubble: { flex: 1, backgroundColor: P.cream, borderRadius: 20, padding: 14, borderWidth: 1, borderColor: P.dune, marginBottom: 20 },
  bubbleTail: { position: 'absolute', right: -9, bottom: 18, width: 16, height: 16, backgroundColor: P.cream, borderRightWidth: 1, borderBottomWidth: 1, borderColor: P.dune, transform: [{ rotate: '-45deg' }] },
  bubbleText: { fontSize: 16, lineHeight: 27 },
  card: { backgroundColor: P.cream, borderRadius: 22, padding: 16, borderWidth: 1, borderColor: P.dune, gap: 6, shadowColor: P.shadow, shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 1 },
  introWrap: { flex: 1, paddingHorizontal: 20, paddingTop: 4 },
  skip: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: P.sandDeep, borderRadius: 20 },
  goalHead: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8 },
  complete: { paddingHorizontal: 20, paddingTop: 8 },
  modalBack: { flex: 1, backgroundColor: P.overlay, alignItems: 'center', justifyContent: 'center', padding: 24 },
  modal: { backgroundColor: P.cream, borderRadius: 28, padding: 22, alignItems: 'center', gap: 8, width: '100%', maxWidth: 380, borderWidth: 1, borderColor: P.dune },
  saveErr: { position: 'absolute', left: 12, right: 12, bottom: 40, backgroundColor: P.error, borderRadius: 16, padding: 12, flexDirection: 'row-reverse', alignItems: 'center', gap: 8 },
  saveBtn: { backgroundColor: P.cream, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: P.sand },
  notice: { position: 'absolute', left: 16, right: 16, alignSelf: 'center', maxWidth: 460, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16, borderWidth: 1, borderColor: P.gold, backgroundColor: P.palmDeep, zIndex: 20, elevation: 8 },
});
