import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { Feather } from '@expo/vector-icons';
import { palette as P } from '@/constants/colors';
import { T } from '@/components/ui';

type StampKey = 'oasis' | 'qarah' | 'palace' | 'market' | 'uqair' | 'factory' | 'exhibition' | 'jawatha' | 'harah' | 'farms' | 'asfar';

/** One round passport-style stamp per stage, in the style of the Al-Uqair port stamp. */
const STAMPS: Record<StampKey, { title: string; sub: string; caption: string; art: React.ReactNode }> = {
  oasis: {
    title: 'الواحة', sub: 'حصاد التمور', caption: 'ختم واحة الأحساء',
    art: <Svg width={64} height={44} viewBox="0 0 64 44">
      <Path d="M31 42c1-10 1-20-1-28" stroke="#8A6340" strokeWidth={4} fill="none" strokeLinecap="round" />
      <Path d="M30 14c-8-6-17-6-24 0 8-2 15-1 24 3zM30 14c7-7 17-8 26-3-9-1-17 1-26 6zM30 14c-4-7-3-11 3-14-2 5-2 9-3 14zM30 14c-9 0-15 4-18 10 6-4 11-6 18-6zM30 14c8 0 15 3 19 9-7-3-12-5-19-5z" fill="#6E9A3A" />
      <Circle cx={27} cy={20} r={2.6} fill="#9A5A2A" /><Circle cx={33} cy={21} r={2.6} fill="#9A5A2A" /><Circle cx={30} cy={24} r={2.6} fill="#9A5A2A" />
      <Path d="M4 42h56" stroke="#C9A86A" strokeWidth={2} />
    </Svg>,
  },
  qarah: {
    title: 'القارة', sub: 'أرض الحضارات', caption: 'ختم جبل القارة',
    art: <Svg width={64} height={44} viewBox="0 0 64 44">
      <Path d="M4 42c2-14 5-24 10-26 4-2 6 4 8 2 3-8 8-12 13-10 4 2 3 8 7 6 5-3 10 2 12 8 2 6 4 12 6 20z" fill="#C79A62" />
      <Path d="M22 42c1-8 3-14 7-15 4-1 5 6 5 15z" fill="#8A6340" />
      <Path d="M14 22c2 4 2 8 1 12M45 20c-2 5-2 10 0 14" stroke="#A47C4C" strokeWidth={1.6} fill="none" />
    </Svg>,
  },
  palace: {
    title: 'قصر إبراهيم', sub: 'الهفوف', caption: 'ختم قصر إبراهيم الأثري',
    art: <Svg width={64} height={44} viewBox="0 0 64 44">
      <Path d="M18 22a14 14 0 0 1 28 0z" fill="#E9DCC3" stroke="#9B805F" strokeWidth={1.4} />
      <Path d="M32 8v-6" stroke="#6E9A3A" strokeWidth={2} />
      <Rect x={14} y={22} width={36} height={20} fill="#E9DCC3" stroke="#9B805F" strokeWidth={1.4} />
      <Path d="M27 42v-9a5 5 0 0 1 10 0v9z" fill="#76583A" />
      <Rect x={54} y={10} width={6} height={32} fill="#E9DCC3" stroke="#9B805F" strokeWidth={1.2} />
      <Path d="M2 42h60" stroke="#C9A86A" strokeWidth={2} />
    </Svg>,
  },
  market: {
    title: 'القيصرية', sub: 'سوق تاريخي', caption: 'ختم سوق القيصرية',
    art: <Svg width={64} height={44} viewBox="0 0 64 44">
      <Path d="M8 42V14h48v28z" fill="#E4CFA6" stroke="#9B805F" strokeWidth={1.4} />
      {[10, 18, 26, 34, 42, 50].map(x => <Rect key={x} x={x} y={8} width={4} height={6} fill="#E4CFA6" stroke="#9B805F" strokeWidth={1} />)}
      <Path d="M22 42V28a10 10 0 0 1 20 0v14z" fill="#76583A" />
      <Path d="M20 30q12-14 24 0" stroke="#C9A86A" strokeWidth={2} fill="none" />
    </Svg>,
  },
  uqair: {
    title: 'العقير', sub: 'ميناء تاريخي', caption: 'ختم ميناء العقير التجاري',
    art: <Svg width={64} height={42} viewBox="0 0 64 42">
      <Path d="M5 25h54l-9 11H15z" fill="#76583A" />
      <Path d="M32 24V4" stroke="#654B32" strokeWidth={2.5} />
      <Path d="M30 7 14 23h16z" fill="#E9D7B8" stroke="#9B805F" strokeWidth={1} />
      <Path d="M34 9 49 23H34z" fill="#D6B779" stroke="#9B805F" strokeWidth={1} />
      <Path d="M3 39c8-3 14-3 22 0 8-3 14-3 22 0 5-2 9-2 14 0" fill="none" stroke="#4F9E98" strokeWidth={2} />
    </Svg>,
  },
  factory: {
    title: 'المصنع', sub: 'دبس التمر', caption: 'ختم مصنع التمور بالأحساء',
    art: <Svg width={64} height={44} viewBox="0 0 64 44">
      <Path d="M26 4h12v6c6 3 9 8 9 14v16a4 4 0 0 1-4 4H21a4 4 0 0 1-4-4V24c0-6 3-11 9-14z" fill="#7A3F1E" stroke="#5A2E15" strokeWidth={1.4} />
      <Rect x={24} y={2} width={16} height={5} rx={1.5} fill="#C9A86A" />
      <Rect x={20} y={24} width={24} height={11} rx={2} fill="#F3E3C0" />
      <Path d="M27 29.5h10" stroke="#3E9FA5" strokeWidth={2.2} strokeLinecap="round" />
    </Svg>,
  },
  exhibition: {
    title: 'المعرض', sub: 'جناح هجر', caption: 'ختم معرض التمور',
    art: <Svg width={64} height={44} viewBox="0 0 64 44">
      <Path d="M24 2l8 12 8-12" stroke="#3E9FA5" strokeWidth={5} fill="none" />
      <Circle cx={32} cy={27} r={14} fill="#D8B04A" stroke="#A9832E" strokeWidth={2} />
      <Path d="M32 18l2.8 5.8 6.2.9-4.5 4.4 1 6.2-5.5-2.9-5.5 2.9 1-6.2-4.5-4.4 6.2-.9z" fill="#FFF3D1" />
    </Svg>,
  },
  jawatha: {
    title: 'جواثا', sub: 'مسجد تاريخي', caption: 'ختم مسجد جواثا',
    art: <Svg width={64} height={44} viewBox="0 0 64 44">
      <Rect x={14} y={18} width={36} height={24} fill="#F2EEE4" stroke="#9B805F" strokeWidth={1.4} />
      {[8, 50].map(x => <React.Fragment key={x}><Rect x={x} y={12} width={8} height={30} rx={4} fill="#F2EEE4" stroke="#9B805F" strokeWidth={1.2} />
        <Path d={`M${x} 12h2v-3h2v3h2v-3h2v3`} stroke="#9B805F" strokeWidth={1} fill="none" /></React.Fragment>)}
      <Path d="M27 42v-11a5 5 0 0 1 10 0v11z" fill="#B07A3E" />
      <Path d="M2 42h60" stroke="#C9A86A" strokeWidth={2} />
    </Svg>,
  },
  farms: {
    title: 'المزارع', sub: 'ورد ولومي', caption: 'ختم مزارع الأحساء',
    art: <Svg width={64} height={44} viewBox="0 0 64 44">
      {[0, 72, 144, 216, 288].map(a => <Path key={a} d="M22 22 C18 16 19 10 22 10 C25 10 26 16 22 22Z" fill="#E77FA0" transform={`rotate(${a} 22 22)`} />)}
      <Path d="M22 19a3 3 0 1 0 0.1 0Z" fill="#C9477A" />
      <Path d="M22 26v14" stroke="#5E8A3A" strokeWidth={2} />
      <Path d="M44 18c7 0 10 5 10 10s-4 10-10 10-10-5-10-10 3-10 10-10Z" fill="#6FAE35" />
      <Path d="M44 18l2-4" stroke="#5E8A3A" strokeWidth={1.6} />
      <Path d="M2 42h60" stroke="#C9A86A" strokeWidth={2} />
    </Svg>,
  },
  asfar: {
    title: 'بحيرة الأصفر', sub: 'محمية الطيور', caption: 'ختم بحيرة الأصفر',
    art: <Svg width={64} height={44} viewBox="0 0 64 44">
      <Path d="M2 34c8-10 20-12 30-10s20 2 30-4v24H2z" fill="#E2BE7E" />
      <Path d="M8 38c10-6 38-6 48 0-10 4-38 4-48 0z" fill="#2F8E99" />
      <Path d="M14 16q5-5 10 0q5-5 10 0M36 10q4-4 8 0q4-4 8 0" stroke="#5B4A3A" strokeWidth={2} fill="none" strokeLinecap="round" />
      {[10, 14, 50, 54].map(x => <Path key={x} d={`M${x} 38v-9`} stroke="#7E8F45" strokeWidth={1.6} />)}
    </Svg>,
  },
  harah: {
    title: 'عين الحارة', sub: 'المبرز', caption: 'ختم عين الحارة',
    art: <Svg width={64} height={44} viewBox="0 0 64 44">
      <Path d="M6 30h52l-6 10H12z" fill="#D8D2C3" stroke="#9B805F" strokeWidth={1.2} />
      <Path d="M10 31h44l-4 6H14z" fill="#2F8E99" />
      <Path d="M22 22c0-4 4-6 4-10M32 22c0-5 4-7 4-12M42 22c0-4 4-6 4-10" stroke="#4F9E98" strokeWidth={2} fill="none" strokeLinecap="round" />
      <Path d="M28 33q4-3 8 0" stroke="#E6FAF6" strokeWidth={1.5} fill="none" />
    </Svg>,
  },
};

/** The landmark drawing of a stamp on its own, for the journey map. */
export function StageArt({ stage, scale = 1 }: { stage: string; scale?: number }) {
  const st = STAMPS[stage as StampKey];
  return st ? <View style={{ width: 64 * scale, height: 44 * scale, alignItems: 'center', justifyContent: 'center' }}><View style={{ transform: [{ scale }] }}>{st.art}</View></View> : null;
}

export function StageStamp({ stage, done = true, size = 128, caption = true }: { stage: string; done?: boolean; size?: number; caption?: boolean }) {
  const st = STAMPS[stage as StampKey];
  if (!st) return null;
  const scale = size / 128;
  return <View style={{ alignItems: 'center', gap: 6, width: Math.max(size + 16, 140) }} testID={`stamp-${stage}`}>
    <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 3, borderColor: done ? P.terracotta : '#3B5244', borderStyle: done ? 'solid' : 'dashed', alignItems: 'center', justifyContent: 'center', backgroundColor: done ? '#FFF6E6' : 'transparent', transform: [{ rotate: done ? '-4deg' : '0deg' }] }}>
      {done ? <>
        <View style={{ transform: [{ scale }] }}>{st.art}</View>
        <T weight="black" style={{ color: P.terracottaDeep, fontSize: 12 * scale, lineHeight: 18 * scale, textAlign: 'center' }}>{st.title}</T>
        <T weight="semi" style={{ color: P.terracottaDeep, fontSize: 10 * scale, lineHeight: 15 * scale, textAlign: 'center' }}>{st.sub}</T>
      </> : <Feather name="lock" size={26 * scale} color="#D5DDD7" />}
    </View>
    {caption ? <T weight="black" style={{ color: done ? '#FFFFFF' : '#D5DDD7', textAlign: 'center', fontSize: 14 }}>{st.caption}</T> : null}
  </View>;
}
