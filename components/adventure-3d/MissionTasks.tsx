import { router } from 'expo-router';
import { UQAIR_INFO } from '@/constants/uqairInfo';
import { ASFAR_INFO, FARMS_INFO, HARAH_INFO, JAWATHA_INFO } from '@/constants/newStagesInfo';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Svg, { Line, Path, Rect } from 'react-native-svg';
import { F, GameButton, T } from '@/components/ui';
import { BISHT_DESIGNS, DesignMotif, PACKAGING_STYLES } from '@/constants/adventure';
import { WorldKey, WorldNode } from '@/constants/adventure3dLayout';
import { MissionValues, readWorldProgress, UQAIR_SORT_MATCHES, uqairCargoSorted, WorldProgress } from '@/constants/worldProgress';
import { useGame } from '@/context/GameContext';
import { palette as P } from '@/constants/colors';

interface Props {
  stage: WorldKey; node: WorldNode; data: WorldProgress;
  change: (key: string, value: MissionValues[string]) => void;
  solve: (id: string, values?: MissionValues) => void;
  fail: (message: string) => void;
  announce?: (message: string) => void;
  availableMotifs: DesignMotif[];
}
const number = (v: unknown, fallback = 0) => typeof v === 'number' && Number.isFinite(v) ? v : fallback;
const nums = (v: unknown, fallback: number[] = []) => Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number' && Number.isFinite(x)) : fallback;
const strings = (v: unknown) => Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
const MOTIF_NAMES: Record<DesignMotif, string> = { none: 'بلا نقش', rock: 'نقش القارة', arch: 'قوس القصر', both: 'القارة والقصر معًا' };
export function MissionTasks(p: Props) {
  if (p.data.done.includes(p.node.id)) return <T accessibilityRole="alert" style={s.text}>{'اكتشفت هذا الركن بالفعل. تابع العلامة التالية، أو أعد المرحلة من قائمة الاستراحة.'}</T>;
  return p.stage === 'qarah' ? <QarahTask {...p} /> :
    p.stage === 'palace' ? <PalaceTask {...p} /> :
      p.stage === 'market' ? <MarketTask {...p} /> :
        p.stage === 'uqair' ? <UqairTask {...p} /> :
          p.stage === 'factory' ? <FactoryTask {...p} /> :
            p.stage === 'jawatha' ? <JawathaTask {...p} /> :
              p.stage === 'harah' ? <HarahTask {...p} /> :
                p.stage === 'farms' ? <FarmsTask {...p} /> :
                  p.stage === 'asfar' ? <AsfarTask {...p} /> : <ExhibitionTask {...p} />;
}
function Choice({ label, onPress, selected, testID, mark }: { label: string; onPress: () => void; selected?: boolean; testID: string; mark?: keyof typeof Feather.glyphMap }) {
  return <Pressable testID={testID} accessibilityRole="button" accessibilityState={{ selected: !!selected }} onPress={onPress} style={[s.choice, selected && s.selected]}>
    <Feather name={mark ?? (selected ? 'check-circle' : 'circle')} color={selected ? P.palm : P.inkSoft} size={20} />
    <T weight="semi" style={[s.text, { flex: 1 }]}>{label}</T>
  </Pressable>;
}
type CargoSymbolKind = 'palm' | 'fabric' | 'pottery';
function CargoSymbol({ kind, size = 36 }: { kind: CargoSymbolKind; size?: number }) {
  return <Svg width={size} height={size} viewBox="0 0 48 48">
    {kind === 'palm' ? <>
      <Path d="M24 42V20M24 21C16 12 10 13 5 14c7 2 11 6 14 10M24 21c5-9 11-10 18-9-7 3-11 7-14 12M24 18C20 9 16 6 11 4c4 6 6 11 7 16M25 18c3-9 8-13 13-15-3 7-5 12-9 17" fill="none" stroke="#3E7046" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M20 42h8" stroke="#9B693C" strokeWidth="4" strokeLinecap="round" />
    </> : null}
    {kind === 'fabric' ? <>
      <Rect x="8" y="9" width="32" height="30" rx="3" fill="#E8D9BD" stroke="#8F5A42" strokeWidth="2.5" />
      {[16, 24, 32].map(x => <Line key={`v${x}`} x1={x} y1="11" x2={x} y2="37" stroke="#A9503D" strokeWidth="1.8" />)}
      {[17, 25, 33].map(y => <Line key={`h${y}`} x1="10" y1={y} x2="38" y2={y} stroke="#A9503D" strokeWidth="1.8" />)}
      <Path d="m11 12 25 24m1-24L12 36" fill="none" stroke="#C49A55" strokeWidth="1.2" />
    </> : null}
    {kind === 'pottery' ? <>
      <Path d="M19 7h10l-2 6c5 3 8 8 8 15 0 8-5 13-14 13S7 36 7 28c0-7 3-12 8-15l-2-6h10" fill="#B97743" stroke="#7D5036" strokeWidth="2.5" strokeLinejoin="round" />
      <Path d="M14 22h20M12 29h24" stroke="#E2B675" strokeWidth="2" />
    </> : null}
  </Svg>;
}
const QARAH_SRC = 'المصدر: سعوديبيديا — جبل القارة';
/** Jabal Al-Qarah: three hands-on lessons, each from a verified Saudipedia fact. */
function QarahTask({ node, data, change, solve, fail }: Props) {
  if (node.id === 'echo') {
    // measure the cave: step in with the thermometer, read it, then say what you found
    const step = number(data.values.step);
    const temps = [44, 36, 27, 20];
    const t = temps[Math.min(step, 3)];
    const pct = (t - 15) / 35;
    return <View style={s.gap}>
      <T weight="bold" style={s.text}>قِس حرارة المغارة بالمحرار</T>
      <T style={s.text}>برا الجبل الظهر حار. ادخل المغارة خطوة خطوة وراقب المحرار.</T>
      <View style={s.thermo}><View style={[s.thermoFill, { height: `${Math.round(pct * 100)}%`, backgroundColor: t > 30 ? '#C8553D' : '#3D7EA6' }]} /></View>
      <T weight="black" style={[s.text, { textAlign: 'center', fontSize: 22 }]}>{`${t.toLocaleString('ar-SA')}°`}</T>
      <T style={[s.text, { textAlign: 'center' }]}>{['عند مدخل المغارة', 'خطوة للداخل', 'أعمق في الممر', 'في قلب المغارة'][Math.min(step, 3)]}</T>
      {step < 3 ? <GameButton label="ادخل خطوة" icon="arrow-left" testID="qarah-step-in" onPress={() => change('step', step + 1)} /> : <>
        <T style={s.text}>كم تبقى حرارة مغارات القارة تقريبًا في عز الصيف؟</T>
        <View style={s.row}>{[['20', 'حوالي ٢٠°'], ['40', 'حوالي ٤٠°'], ['0', 'تحت الصفر']].map(([k, l]) => <Choice key={k} testID={`qarah-temp-${k}`} label={l} onPress={() => k === '20' ? solve(node.id) : fail(k === '40' ? 'هذي حرارة برا الجبل. شوف قراءة المحرار في قلب المغارة.' : 'المغارة باردة بس مو متجمدة. ارجع للمحرار.')} />)}</View>
      </>}
      <T style={s.note}>{`في الجبل ١٢ مغارة، وتبقى حرارتها حوالي ٢٠° حتى لما تتجاوز الحرارة برا ٤٠°. ${QARAH_SRC}`}</T>
    </View>;
  }
  if (node.id === 'light') {
    // inspect three rock samples and pick the one the mountain is made of
    const seen = strings(data.values.seen);
    const SAMPLES = [
      { id: 'sed', name: 'صخر رسوبي', look: 'طبقات فوق بعض، لونه يميل للأحمر، وينفرك بالإصبع.', colors: ['#B5643F', '#C98A5B', '#A9573A', '#D19A6A'] },
      { id: 'bas', name: 'صخر بركاني (بازلت)', look: 'أسود ثقيل فيه فقاعات صغيرة، بلا طبقات.', colors: ['#2B2B2E', '#3A3A3E', '#2B2B2E', '#3A3A3E'] },
      { id: 'gra', name: 'جرانيت', look: 'حبيبات بيضاء وسوداء ووردية متداخلة، صلب جدًا.', colors: ['#D8CFC8', '#6B6060', '#E2B9AE', '#D8CFC8'] },
    ];
    return <View style={s.gap}>
      <T weight="bold" style={s.text}>افحص عينات الصخر</T>
      <T style={s.text}>المرشد جاب ثلاث عينات. اضغط على كل وحدة وتفحّصها، بعدين اختر الصخر اللي يتكوّن منه جبل القارة.</T>
      {SAMPLES.map(x => <Pressable key={x.id} testID={`qarah-rock-${x.id}`} accessibilityRole="button" onPress={() => { if (!seen.includes(x.id)) change('seen', [...seen, x.id]); }} style={[s.choice, { justifyContent: 'flex-start' }]}>
        <View style={{ width: 40, height: 40, borderRadius: 8, overflow: 'hidden' }}>{x.colors.map((c, i) => <View key={i} style={{ flex: 1, backgroundColor: c }} />)}</View>
        <T style={[s.text, { flex: 1 }]}>{seen.includes(x.id) ? `${x.name}: ${x.look}` : 'اضغط لتفحص العينة'}</T>
      </Pressable>)}
      {seen.length === 3 ? <View style={s.row}>{SAMPLES.map(x => <Choice key={x.id} testID={`qarah-pick-${x.id}`} label={x.name} onPress={() => x.id === 'sed' ? solve(node.id) : fail('قارن لون صخور الجبل حولك: طبقات تميل للأحمر.')} />)}</View> : null}
      <T style={s.note}>{`جبل القارة من صخور رسوبية تميل للون الأحمر. ${QARAH_SRC}`}</T>
    </View>;
  }
  // the lookout: place the mountain on the map, then name the villages around it
  const spot = typeof data.values.spot === 'string' ? data.values.spot : '';
  const villages = strings(data.values.villages);
  const OK_V = ['القارة', 'الدالوة', 'التهيمية', 'التويثير'];
  const ALL_V = ['القارة', 'العقير', 'الدالوة', 'التهيمية', 'جواثا', 'التويثير'];
  return <View style={s.gap}>
    <T weight="bold" style={s.text}>من الإطلالة: وين الجبل على الخريطة؟</T>
    {spot !== 'e' ? <>
      <T style={s.text}>جبل القارة على بُعد حوالي ١٥ كم من مدينة الهفوف. في أي اتجاه منها؟</T>
      <Svg width="100%" height={150} viewBox="0 0 200 150">
        <Rect x={0} y={0} width={200} height={150} rx={12} fill="#E9DFC8" />
        <Path d="M100 75 m-9 0 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0" fill="#7A5A3A" />
        <Line x1={100} y1={10} x2={100} y2={30} stroke="#5A4A37" strokeWidth={2} />
        <Path d="M100 6 l-5 8 h10 z" fill="#5A4A37" />
      </Svg>
      <T style={[s.text, { textAlign: 'center', marginTop: -8 }]}>الهفوف في الوسط · السهم للشمال</T>
      <View style={s.row}>{[['n', 'شمالها'], ['e', 'شرقها'], ['s', 'جنوبها'], ['w', 'غربها']].map(([k, l]) => <Choice key={k} testID={`qarah-dir-${k}`} label={l} onPress={() => k === 'e' ? change('spot', 'e') : fail('مو هذا الاتجاه. الجبل وسط الواحة جهة شروق الشمس من الهفوف.')} />)}</View>
    </> : <>
      <T style={s.text}>صح، شرق الهفوف. الحين اختر القرى اللي يطل عليها الجبل (أربع قرى).</T>
      <View style={s.row}>{ALL_V.map(v => <Choice key={v} testID={`qarah-v-${v}`} label={v} selected={villages.includes(v)} mark={villages.includes(v) ? 'check' : undefined} onPress={() => {
        if (!OK_V.includes(v)) { fail(v === 'العقير' ? 'العقير على ساحل الخليج، بعيد عن الجبل.' : 'جواثا في شمال الواحة، مو حول جبل القارة.'); return; }
        const next = villages.includes(v) ? villages : [...villages, v]; change('villages', next);
        if (next.length === OK_V.length) solve(node.id);
      }} />)}</View>
    </>}
    <T style={s.note}>{`يقع الجبل وسط الواحة على بُعد نحو ١٥ كم شرق الهفوف، ويطل على قرى القارة والدالوة والتهيمية والتويثير. ${QARAH_SRC}`}</T>
  </View>;
}
function PalaceTask({ node, data, change, solve, fail }: Props) {
  if (node.id === 'guide') return <View style={s.gap}>
    <T weight="bold" style={s.text}>الجد · مرشد خيالي</T>
    <T style={s.text}>«إذا تبي تعرف سر هجر، اتبعني!»</T>
    <T style={s.text}>اتبع الجد إلى علامات الاكتشاف الثلاث. إذا ابتعدت، ينتظرك.</T>
    <GameButton label="أتبع الجد" testID="palace-follow-guide" onPress={() => solve(node.id)} />
  </View>;
  const SRC = 'المصدر: سعوديبيديا — قصر إبراهيم الأثري ومسجد القبة';
  const picked = strings(data.values[`${node.id}Picked`]);
  const pick = (v: string, ok: string[], wrong: string) => {
    if (!ok.includes(v)) { fail(wrong); return; }
    const next = picked.includes(v) ? picked : [...picked, v];
    change(`${node.id}Picked`, next);
    if (next.length === ok.length) solve(node.id);
  };
  if (node.id === 'courtyard') {
    // inspect the walls and the roof: what was the palace built from?
    const OK = ['طين مخلوط بالقش', 'جذوع النخيل', 'خشب الشندل'];
    return <View style={s.gap}>
      <T weight="bold" style={s.text}>افحص الجدار والسقف</T>
      <T style={s.text}>المس الجدار وارفع عينك للسقف. اختر المواد الثلاث اللي انبنى منها القصر.</T>
      <View style={s.row}>{['طين مخلوط بالقش', 'إسمنت مسلّح', 'جذوع النخيل', 'حديد', 'خشب الشندل', 'زجاج'].map(v => <Choice key={v} testID={`palace-mat-${v}`} label={v} selected={picked.includes(v)} mark={picked.includes(v) ? 'check' : undefined} onPress={() => pick(v, OK, `${v} ما كان من مواد البناء وقتها. شوف لون الجدار وخشب السقف.`)} />)}</View>
      <T style={s.note}>{`جدران القصر من الطين المخلوط بالقش، والأسقف من جذوع النخيل وخشب الشندل والحجارة. ${SRC}`}</T>
    </View>;
  }
  if (node.id === 'corridor') {
    // collect evidence of what stands inside the walls
    const OK = ['مبنى الديوان', 'مسجد القبة', 'حمّام تركي'];
    return <View style={s.gap}>
      <T weight="bold" style={s.text}>اجمع أدلة: وش داخل أسوار القصر؟</T>
      <T style={s.text}>امشِ مع الرواق وتعرّف على المباني. اختر الثلاثة الموجودة داخل القصر.</T>
      <View style={s.row}>{['مبنى الديوان', 'ميناء', 'مسجد القبة', 'سوق التمور', 'حمّام تركي'].map(v => <Choice key={v} testID={`palace-part-${v}`} label={v} selected={picked.includes(v)} mark={picked.includes(v) ? 'check' : undefined} onPress={() => pick(v, OK, `${v} مو داخل القصر.`)} />)}</View>
      <T style={s.note}>{`يضم القصر مبنى الديوان ومسجدًا ذا قبة وحمّامًا تركيًا، وهو أبرز تراث عمراني من الفترة العثمانية في الهفوف. ${SRC}`}</T>
    </View>;
  }
  // order the palace's story on a timeline
  const ORDER = ['qubba', 'afaisan', 'abdulaziz'];
  const EV: Record<string, string> = {
    abdulaziz: 'الملك عبدالعزيز يستعيد الأحساء (1331هـ / 1913م)',
    qubba: 'بناء مسجد القبة داخل الأسوار (974–979هـ / 1566–1571م)',
    afaisan: 'إبراهيم بن عفيصان حاكمًا على الأحساء في الدولة السعودية الأولى، ومنه اسم القصر',
  };
  return <View style={s.gap}>
    <T weight="bold" style={s.text}>رتّب قصة القصر من الأقدم للأحدث</T>
    {picked.length ? <View style={s.gap}>{picked.map((k, i) => <T key={k} style={s.text}>{`${(i + 1).toLocaleString('ar-SA')}. ${EV[k]}`}</T>)}</View> : null}
    <View style={s.gap}>{['abdulaziz', 'qubba', 'afaisan'].filter(k => !picked.includes(k)).map(k => <Choice key={k} testID={`palace-ev-${k}`} label={EV[k]} onPress={() => {
      if (ORDER[picked.length] !== k) { change(`${node.id}Picked`, []); fail('الترتيب مو صحيح. انتبه للسنوات وابدأ من الأقدم.'); return; }
      const next = [...picked, k]; change(`${node.id}Picked`, next);
      if (next.length === ORDER.length) solve(node.id);
    }} />)}</View>
    <T style={s.note}>{SRC}</T>
  </View>;
}
function MarketTask({ node, data, change, solve, fail, availableMotifs }: Props) {
  if (node.id === 'bisht') {
    const examined = strings(data.values.examined);
    return <View style={s.gap}>
       <T style={s.text}>نخول: «القيصرية مشهورة بحرفها، ومنها البشوت. وش رايك نستفيد من تطريزها؟»</T>
       <T style={s.text}>الحرفي: «تفحّص الحواف والزخارف، ثم اختر إلهامًا للعبوة.»</T>
      {['الحافة الأمامية', 'الكتف', 'طرف الكم'].map((part, i) => <Choice key={part} testID={`bisht-examine-${i}`} label={part} selected={examined.includes(part)} onPress={() => change('examined', [...new Set([...examined, part])])} />)}
      <T style={s.text}>اختيار جمالي داخل اللعبة؛ لا ندعي أن زخرفة العبوات حرفة تاريخية للبشوت.</T>
      {BISHT_DESIGNS.map(d => <Choice key={d.key} testID={`bisht-design-${d.key}`} label={d.name} selected={data.values.embroidery === d.key} onPress={() => examined.length >= 3 ? solve(node.id, { embroidery: d.key }) : fail('تفحّص تفاصيل التطريز الثلاثة أولًا.')} />)}
    </View>;
  }
  if (node.id === 'packaging') {
    // a real budget: buy what a liquid needs, stay within 30 riyals
    const ITEMS = [
      { k: 'glass', n: 'زجاجة', price: 12, why: 'تحفظ السائل ولا تتفاعل معه' },
      { k: 'cap', n: 'غطاء محكم', price: 4, why: 'يمنع التسرب والتلوث' },
      { k: 'bag', n: 'كيس بلاستيك', price: 3, why: 'ما يناسب سائل كثيف' },
      { k: 'box', n: 'علبة كرتون', price: 6, why: 'تتشرب السائل' },
      { k: 'label', n: 'ملصق بالاسم والمكونات', price: 5, why: 'هوية المنتج ومعلومات المستهلك' },
    ];
    const BUDGET = 30, cart = strings(data.values.cart);
    const spent = cart.reduce((t, k) => t + (ITEMS.find(i => i.k === k)?.price ?? 0), 0);
    return <View style={s.gap}>
      <T weight="bold" style={s.text}>{`ميزانيتك ${BUDGET.toLocaleString('ar-SA')} ريال · صرفت ${spent.toLocaleString('ar-SA')} · باقي ${(BUDGET - spent).toLocaleString('ar-SA')}`}</T>
      <T style={s.text}>منتجك دبس، سائل كثيف. اشترِ اللي يحتاجه فعلًا وخلك داخل الميزانية.</T>
      <View style={s.row}>{ITEMS.map(i => <Choice key={i.k} testID={`market-buy-${i.k}`} label={`${i.n} · ${i.price.toLocaleString('ar-SA')} ر`} selected={cart.includes(i.k)} mark={cart.includes(i.k) ? 'check' : undefined} onPress={() => {
        if (cart.includes(i.k)) { change('cart', cart.filter(c => c !== i.k)); return; }
        if (i.k === 'bag' || i.k === 'box') { fail(`${i.n}: ${i.why}.`); return; }
        if (spent + i.price > BUDGET) { fail('تعديت الميزانية.'); return; }
        change('cart', [...cart, i.k]);
      }} />)}</View>
      <T weight="bold" style={s.text}>النقش على الملصق</T>
      {availableMotifs.map(m => <Choice key={m} testID={`market-motif-${m}`} label={MOTIF_NAMES[m]} selected={(data.values.motif ?? 'both') === m} onPress={() => change('motif', m)} />)}
      <GameButton label="ادفع واحفظ هوية المنتج" testID="market-save-container" onPress={() => ['glass', 'cap', 'label'].every(k => cart.includes(k)) ? solve(node.id, { motif: String(data.values.motif ?? availableMotifs.at(-1) ?? 'none'), container: 'glass', budgetLeft: BUDGET - spent }) : fail('ناقصك شي: الدبس يحتاج زجاجة وغطاء محكم وملصق.')} />
    </View>;
  }
  if (node.id === 'dates') {
    // Hasawi date varieties: find the one the oasis grows most of
    const seen = strings(data.values.seenDates);
    const TRAYS = [
      { k: 'khalas', n: 'الخلاص', look: 'متوسط الحجم بيضاوي، لونه كهرماني محمر وقشرته رقيقة لامعة.' },
      { k: 'shishi', n: 'الشيشي', look: 'صنف أحسائي معروف، من أبرز أصناف رطب الأحساء.' },
      { k: 'ruzeiz', n: 'الرزيز', look: 'من أصناف الأحساء المشهورة اللي تتصدر أسواق المنطقة.' },
    ];
    return <View style={s.gap}>
      <T weight="bold" style={s.text}>تفحّص صواني التمر الحساوي</T>
      <T style={s.text}>التاجر: «عندي أشهر أصناف الأحساء. افحص كل صينية، وبعدين قل لي: أي صنف هو الأعلى إنتاجًا في الأحساء؟»</T>
      {TRAYS.map(t => <Choice key={t.k} testID={`market-tray-${t.k}`} label={seen.includes(t.k) ? `${t.n}: ${t.look}` : `صينية ${t.n}`} selected={seen.includes(t.k)} onPress={() => { if (!seen.includes(t.k)) change('seenDates', [...seen, t.k]); }} />)}
      {seen.length === 3 ? <View style={s.row}>{TRAYS.map(t => <Choice key={t.k} testID={`market-best-${t.k}`} label={t.n} onPress={() => t.k === 'khalas' ? solve(node.id) : fail('صنف مشهور، بس مو الأعلى إنتاجًا. فكّر في التمر اللي ارتبط اسمه بالأحساء.')} />)}</View> : null}
      <T style={s.note}>من أصناف تمور الأحساء الغر والطيار والخلاص والشيشي والخنيزي والشهل والهلالي، ويشتهر الخلاص بأنه الأعلى إنتاجًا. المصدر: سعوديبيديا — تمور الأحساء وتمر الخلاص</T>
    </View>;
  }
  // paste or syrup: tell the products apart by inspecting their texture
  const isPaste = node.id === 'paste';
  const tipped = data.values[`${node.id}Tipped`] === true;
  return <View style={s.gap}>
    <T weight="bold" style={s.text}>{isPaste ? 'افحص منتج دكان العجوة' : 'افحص منتج دكان الدبس'}</T>
    <T style={s.text}>اقلب الجرة شوي وشوف كيف يتحرك المنتج.</T>
    {!tipped ? <GameButton label="اقلب الجرة" icon="rotate-ccw" testID={`market-tip-${node.id}`} onPress={() => change(`${node.id}Tipped`, true)} /> : <>
      <T style={s.text}>{isPaste ? 'ما تحرك! كتلة مهروسة متماسكة تنقطع بالسكين.' : 'انساب ببطء! سائل كثيف لونه بني غامق لامع.'}</T>
      <T style={s.text}>وش هذا المنتج؟</T>
      <View style={s.row}>{[['paste', 'عجينة تمر (عجوة)'], ['syrup', 'دبس تمر'], ['raw', 'تمر كامل']].map(([k, l]) => <Choice key={k} testID={`market-id-${node.id}-${k}`} label={l} onPress={() => k === node.id ? solve(node.id) : fail(isPaste ? 'المنتج متماسك ما يسيل، فمو دبس. وما فيه حبات كاملة.' : 'المنتج يسيل، فهو مستخلص سائل مو عجينة.')} />)}</View>
    </>}
    <T style={s.note}>{isPaste ? 'عجينة التمر تمر منزوع النوى مهروس ومكبوس، أما الدبس فسائل مستخلص من التمر.' : 'دبس التمر مستخلص سائل مركّز من التمر، وبنمر بخطوات صنعه في المصنع.'}</T>
  </View>;
}
/** Hold and release is real timed input, stops on unmount/background via parent pause. */
function Pump({ value, onChange, onComplete, label, testID }: { value: number; onChange: (n: number) => void; onComplete?: () => void; label: string; testID: string }) {
  const [held, setHeld] = useState(false);
  const cb = useRef({ value, onChange, onComplete });
  cb.current = { value, onChange, onComplete };
  useEffect(() => {
    if (!held) return;
    const timer = setInterval(() => {
      const c = cb.current, next = Math.min(1, c.value + 0.06);
      c.onChange(next); if (next >= 1) { setHeld(false); c.onComplete?.(); }
    }, 120);
    return () => clearInterval(timer);
  }, [held]);
  return <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={`${label}، اضغط مطولًا أو اضغط عدة مرات`} onPressIn={() => setHeld(true)} onPressOut={() => setHeld(false)} onPress={() => {
    const next = Math.min(1, cb.current.value + 0.12);
    onChange(next); if (next >= 1) onComplete?.();
  }} style={[s.pump, held && s.selected]}>
    <Feather name="activity" size={24} color={P.palm} /><T weight="bold" style={s.text}>{`${label} · ${Math.round(value * 100).toLocaleString('ar-SA')}٪`}</T>
    <View style={s.track}><View style={[s.fill, { width: `${value * 100}%` }]} /></View>
  </Pressable>;
}
function FactoryTask(p: Props) {
  const { node, data, change, solve, fail, availableMotifs } = p;
  const { state } = useGame();
  const adv = state.adventure;
  const v = data.values, progress = Math.min(1, number(v.progress)), step = number(v.step);
  if (node.id === 'wash') {
    const removed = nums(v.removed);
    const dates = adv.dates;
    const labels = ['تمر سليم', 'تمر متضرر', 'تمر سليم', 'تمر سليم', 'حجر صغير', 'تمر سليم', 'ورقة جافة', 'تمر سليم'];
    return <View style={s.gap}>
      <View style={s.carry}><Feather name="shopping-bag" size={18} color={P.palmDeep} /><T style={[s.text, { flex: 1 }]}>{dates > 0 ? `هذا تمرك من الواحة: ${dates.toLocaleString('ar-SA')} عذوق في مرحلة التمر · جودة الحصاد ${adv.rawScore.toLocaleString('ar-SA')}/١٠٠` : 'ما جمعت تمر من الواحة بعد، فنشتغل على تمر تجريبي من المصنع.'}</T></View>
      <T style={s.text}>أزل التمر المتضرر والشوائب فقط، ثم شغّل الغسيل.</T>
      <View style={s.grid}>{labels.map((label, i) => <Pressable key={i} disabled={removed.includes(i)} testID={`factory-sort-${i}`} style={[s.sortItem, removed.includes(i) && { opacity: 0.3 }]} onPress={() => [1, 4, 6].includes(i) ? change('removed', [...removed, i]) : fail('هذه تمرة سليمة؛ اتركها على السير.')}><T style={{ fontSize: 12 }}>{removed.includes(i) ? 'أُزيل' : label}</T></Pressable>)}</View>
      {[1, 4, 6].every(i => removed.includes(i)) ? <Pump testID="factory-wash-hold" label="شغّل الغسيل" value={progress} onChange={n => change('progress', n)} onComplete={() => solve(node.id, { step: 0, progress: 0 })} /> : null}
    </View>;
  }
  if (node.id === 'extract' || node.id === 'filter') {
    const labels = node.id === 'extract' ? ['نقل التمور النظيفة', 'إضافة الماء', 'التسخين والخلط'] : ['نقل الخليط إلى المرشح', 'تشغيل المرشح', 'جمع المستخلص الصافي'];
    return <View style={s.gap}><T style={s.text}>رتّب خطوات المحطة ثم شغّلها. هذا تبسيط تعليمي بلا درجات حرارة صناعية.</T>
      {[2, 0, 1].map(i => <Choice key={i} testID={`factory-sequence-${i}`} label={labels[i]} selected={i < step} onPress={() => i < step ? undefined : i === step ? change('step', step + 1) : fail('هذه الخطوة تأتي لاحقًا؛ راجع تسلسل تدفق التمور والسائل.')} />)}
      {step >= 3 ? <Pump testID="factory-process-hold" label={node.id === 'extract' ? 'استخلاص المستخلص' : 'تشغيل الترشيح'} value={progress} onChange={n => change('progress', n)} onComplete={() => solve(node.id, { step: 0, progress: 0 })} /> : null}
    </View>;
  }
  if (node.id === 'concentrate') return <ConcentrationTask {...p} />;
  const checks = nums(v.checks), fill = Math.min(1, number(v.fill)), sealed = v.sealed === true;
  const market = readWorldProgress('market', state).values;
  const bought = market.container === 'glass';
  return <View style={s.gap}>
    <View style={s.carry}><Feather name="package" size={18} color={P.palmDeep} /><T style={[s.text, { flex: 1 }]}>{bought ? `زجاجتك وغطاؤها وملصقك من سوق القيصرية${typeof market.budgetLeft === 'number' ? ` (بقي من ميزانيتك ${market.budgetLeft.toLocaleString('ar-SA')} ريال)` : ''}.` : 'ما اشتريت مواد التغليف من السوق بعد، فنستخدم زجاجة المصنع.'}</T></View>
    <T style={s.text}>افحص العلامات الثلاث، عبّئ الزجاجة ثم أغلقها. هذا فحص بصري مبسط.</T>
    {['لون كهرماني داكن متجانس', 'لا شوائب مرئية في العينة', 'قوام كثيف ينساب ببطء'].map((c, i) => <Choice key={c} testID={`factory-check-${i}`} label={c} selected={checks.includes(i)} onPress={() => change('checks', [...new Set([...checks, i])])} />)}
    {checks.length === 3 && fill < 1 ? <Pump testID="factory-fill-hold" label="تعبئة الزجاجة" value={fill} onChange={n => change('fill', n)} /> : null}
    {fill >= 0.99 && !sealed ? <GameButton testID="factory-seal" label="أغلق الزجاجة بإحكام" onPress={() => change('sealed', true)} /> : null}
    {sealed ? <>
      <T weight="black" style={s.text}>تغليف منتجك</T>
      {PACKAGING_STYLES.map(style => <Choice key={style.key} testID={`packaging-${style.key}`} label={style.name} selected={v.packaging === style.key} onPress={() => change('packaging', style.key)} />)}
      {availableMotifs.map(m => <Choice key={m} testID={`factory-motif-${m}`} label={MOTIF_NAMES[m]} selected={v.motif === m} onPress={() => change('motif', m)} />)}
      <GameButton testID="factory-finish-bottle" label="احفظ زجاجة دبس هجر للمعرض" onPress={() => solve(node.id)} />
    </> : null}
  </View>;
}
function ConcentrationTask({ change, solve, fail, node }: Props) {
  const [running, setRunning] = useState(false), [gauge, setGauge] = useState(0);
  const value = useRef(0), cb = useRef(change); cb.current = change;
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => { value.current = (value.current + 2) % 102; setGauge(value.current); cb.current('progress', value.current / 100); }, 80);
    return () => clearInterval(timer);
  }, [running]);
   return <View style={s.gap}><T style={s.text}>ركز المستخلص بالتبخير. أوقف المؤشر داخل الأخضر؛ المؤشر للعب فقط.</T>
    <View style={s.gauge}><View style={s.greenZone} /><View style={[s.needle, { left: `${gauge}%` }]} /></View>
    <GameButton testID="factory-concentrate" label={running ? 'أوقف التركيز' : 'ابدأ التركيز'} onPress={() => {
      if (!running) { value.current = 0; setGauge(0); setRunning(true); }
      else { setRunning(false); gauge >= 58 && gauge <= 74 ? solve(node.id, { progress: 0 }) : fail('أوقف المؤشر عندما يدخل الشريط الأخضر، ثم حاول مجددًا.'); }
    }} />
  </View>;
}
function ExhibitionTask({ node, data, change, solve, fail }: Props) {
  const { state } = useGame();
  if (node.id === 'booth') {
    const placed = strings(data.values.placed);
    const adv = state.adventure;
    const factoryDone = readWorldProgress('factory', state).done.includes('fill');
    const album = strings(readWorldProgress('asfar', state).values.album).length;
    const marketVals = readWorldProgress('market', state).values;
    const product = typeof marketVals.productName === 'string' ? marketVals.productName : 'دبس هجر';
    return <View style={s.gap}>
      <T weight="black" style={s.text}>جناح هجر</T>
       <T style={s.text}>اختر التخطيط والزينة، ثم ضع المنتج وسلة التمر ولوحة النقوش.</T>
      {['podium', 'shelves', 'tasting'].map((l, i) => <Choice key={l} testID={`exhibition-layout-${l}`} label={['منصة مركزية', 'رفوف جدارية', 'طاولة تذوق'][i]} selected={data.values.layout === l} onPress={() => change('layout', l)} />)}
      {['palms', 'lanterns', 'heritage'].map((d, i) => <Choice key={d} testID={`exhibition-decor-${d}`} label={['زينة النخيل', 'فوانيس دافئة', 'ألواح نقوش تراثية'][i]} selected={data.values.decoration === d} onPress={() => change('decoration', d)} />)}
      <T weight="bold" style={s.text}>اللي جبته من رحلتك</T>
      {['bottle', 'basket', 'panel', 'album'].map((item, i) => <Choice key={item} testID={`exhibition-place-${item}`}
        label={[
          factoryDone ? `زجاجة «${product}» اللي صنعتها في المصنع` : 'زجاجة عيّنة من المعرض (ما أكملت المصنع)',
          adv.dates > 0 ? `سلة تمر الواحة: ${adv.dates.toLocaleString('ar-SA')} عذوق` : 'سلة تمر عيّنة (ما حصدت من الواحة)',
          'لوحة النقوش من القارة والقصر',
          album > 0 ? `ألبوم بحيرة الأصفر: ${album.toLocaleString('ar-SA')} صور` : 'ألبوم الطيور (ما صوّرت في الأصفر بعد)',
        ][i]} selected={placed.includes(item)} onPress={() => change('placed', [...new Set([...placed, item])])} />)}
      <GameButton label="الجناح جاهز للزوار" testID="exhibition-booth-ready" onPress={() => placed.length >= 3 && data.values.layout && data.values.decoration ? solve(node.id) : fail('اختر تخطيطًا وزينة وضع عناصر العرض الثلاثة أولًا.')} />
    </View>;
  }
  const visitors = [
    { q: 'وش قصة زخرفة العبوة؟', options: ['استلهمناها من القارة وقصر إبراهيم وتفاصيل البشوت في رحلتنا', 'اخترناها عشوائيًا بلا علاقة بالرحلة', 'نؤكد أن كل عبوات الدبس القديمة كانت بهذا التطريز'], correct: 0 },
    { q: 'كيف صار تمر الواحة دبسًا؟', options: ['جمعناه وعبأناه مباشرة', 'فرز وغسيل، استخلاص بالماء، ترشيح، تركيز، فحص وتعبئة', 'خلطنا التمر باللومي حتى صار سائلًا'], correct: 1 },
    { q: 'هل التغليف هدية؟ وهل المنتج معتمد؟', options: ['نعم، الأفضل والمعتمد عالميًا', 'هذا منتج تجريبي داخل اللعبة؛ نعرض خيارات تغليف منها الهدية دون ادعاء اعتماد', 'كل نوع تمر له الاعتماد نفسه بلا فحص'], correct: 1 },
  ];
  const index = Number(node.id.replace('visitor', '')), visitor = visitors[index];
  return <View style={s.gap}><T style={s.text}>{visitor.q}</T>{visitor.options.map((option, i) => <Choice key={option} label={option} testID={`visitor-answer-${i}`} onPress={() => {
    const correct = i === visitor.correct;
    if (!correct) fail('الزائر يقدّر الإجابة الدقيقة؛ تم تسجيل ملاحظته.');
    solve(node.id, { [`answer${index}`]: correct ? 1 : 0, [`preference${index}`]: index === 2 && data.values.packaging === 'gift' ? 1 : 0 });
  }} />)}</View>;
}

function UqairTask({ node, data, change, solve, fail, announce }: Props) {
  if (node.id === 'meet') return <DialogueSequence
    testPrefix="uqair-intro"
    finalLabel="ابدأ الجولة"
    lines={[
      { speaker: 'النوخذة', text: 'حياك الله في ميناء العقير! هذا ميناء الأحساء الرئيسي على الخليج، ومنه تبحر التمور إلى الهند والصين وبلاد فارس.' },
      { speaker: 'نخول', text: 'ليش اسمه العقير؟' },
      { speaker: 'النوخذة', text: 'العقير تصغير العُقر، يعني الفرجة بين شيئين، لأنه مدخل صغير من ساحل الخليج. وأهل الخليج يقولون له العجير.' },
      { speaker: 'النوخذة', text: 'ويقول المؤرخون إن الميناء قديم جدًا، من زمن الجرهائيين قبل نحو ٦٠٠ سنة من الميلاد. جاهز تساعدنا نجهز السفينة؟' },
      { speaker: 'نخول', text: 'يلا نساعده ونكتشف الميناء!' },
    ]}
    onComplete={() => solve(node.id)}
  />;
  if (['customs', 'khan', 'fardah'].includes(node.id)) {
    const detail: Record<string, string> = UQAIR_INFO.landmarks;
    return <View style={s.gap}>
      <T style={s.text}>{detail[node.id]}</T>
      <GameButton label="سجّل اكتشاف الموقع" testID={`uqair-discover-${node.id}`} onPress={() => solve(node.id)} />
      <GameButton label="اقرأ عن العقير" testID={`uqair-about-${node.id}`} icon="book-open" variant="ghost" small onPress={() => router.push('/about-uqair' as never)} />
    </View>;
  }
  if (node.id.startsWith('crate')) return <View style={s.gap}>
    <T style={s.text}>وجدت صندوق دبس مخصصًا للشحنة. اجمعه ليظهر على قائمة الحمولة، ثم ابحث عن الصندوقين الآخرين.</T>
    <GameButton label="اجمع الصندوق" testID={`uqair-collect-${node.id}`} icon="package" onPress={() => solve(node.id)} />
  </View>;
  if (node.id === 'sort') {
    const boxes = [
      { label: 'مكتمل الفحص', hint: 'علامة النخلة', symbol: 'palm' as const },
      { label: 'جاهز للشحن', hint: 'علامة النسيج', symbol: 'fabric' as const },
      { label: 'قيد المراجعة', hint: 'علامة الجرّة', symbol: 'pottery' as const },
    ];
    const destinations = [
      { id: 'customs', label: 'الجمارك' },
      { id: 'khan', label: 'الخان' },
      { id: 'fardah', label: 'الفرضة' },
    ];
    const assigned = strings(data.values.sortAssignments);
    return <View style={s.gap}>
      <T style={s.text}>صنّف الصناديق من سجل الشحنة. المكتمل فحصه يُحفظ في الخان، والجاهز للشحن يذهب للفرضة؛ ضع الصندوق المتبقي عند الجمارك. لا تكرر الوجهة.</T>
      {boxes.map((box, i) => <View key={box.label} style={s.sortGroup}>
        <View style={s.cargoCard}>
          <View style={s.crateIcon}><Feather name="package" size={20} color={P.terracottaDeep} /><CargoSymbol kind={box.symbol} size={34} /></View>
          <View style={{ flex: 1 }}><T weight="semi" style={s.cargoTitle}>{box.label}</T><T style={s.cargoHint}>{box.hint}</T></View>
        </View>
        <View style={s.row}>{destinations.map(destination => <Choice key={destination.id} testID={`uqair-sort-${i}-${destination.id}`} label={destination.label} selected={assigned[i] === destination.id} onPress={() => {
          const next = [...assigned];
          next[i] = destination.id;
          change('sortAssignments', next);
        }} />)}</View>
        {assigned[i] ? <T accessibilityRole="status" style={[s.sortFeedback, { color: assigned[i] === UQAIR_SORT_MATCHES[i] ? P.palmDeep : P.terracottaDeep }]}>{assigned[i] === UQAIR_SORT_MATCHES[i] ? 'ممتاز! اخترت الوجهة الصحيحة.' : 'جرّب اختيار وجهة أخرى.'}</T> : null}
      </View>)}
      <GameButton label="تحقق من الفرز" testID="uqair-sort-check" onPress={() => uqairCargoSorted(assigned)
        ? solve(node.id, { sortAssignments: assigned })
        : fail('راجع سجل الشحنة وتأكد أن لكل صندوق وجهة مختلفة وصحيحة.')} />
    </View>;
  }
  if (node.id === 'load') return <UqairBalance data={data} change={change} solve={solve} fail={fail} />;
  if (node.id === 'approach') return <View style={s.gap}>
    <T style={s.text}>وصلت إلى رصيف السفينة. اصعد عبر الممر الخشبي حتى تصل إلى سطحها.</T>
    <GameButton label="وصلت إلى نقطة الصعود" testID="uqair-approach-ship" icon="anchor" onPress={() => solve(node.id)} />
  </View>;
  if (node.id === 'board') return <View style={s.gap}>
    <T style={s.text}>وصلت إلى سطح السفينة. تحرّك إلى منطقة الحمولة، ثم أفرغ الصناديق الثلاثة.</T>
    <GameButton label="تأكيد الصعود إلى السفينة" testID="uqair-board-ship" icon="anchor" onPress={() => solve(node.id)} />
  </View>;
  if (node.id === 'unload') {
    const cargo = ['crate1', 'crate2', 'crate3'];
    const unloaded = strings(data.values.unloaded);
    const next = cargo.find(id => !unloaded.includes(id));
    return <View style={s.gap}>
      <T style={s.text}>{`تفريغ الشحنة: ${unloaded.length.toLocaleString('ar-SA')}/٣. أفرغ الصندوق التالي من منطقة الحمولة.`}</T>
      {next ? <GameButton label={`أفرغ الصندوق ${cargo.indexOf(next) + 1}`} testID="uqair-unload-crate" icon="download" onPress={() => {
        const updated = [...unloaded, next];
        if (updated.length === cargo.length) solve(node.id, { unloaded: updated });
        else {
          change('unloaded', updated);
          announce?.(`تم تفريغ الصناديق: ${updated.length.toLocaleString('ar-SA')}/٣`);
        }
      }} /> : null}
    </View>;
  }
  if (node.id === 'voyage') return <View style={s.gap}>
    <T style={s.text}>الطلبية جاهزة: ثلاثة صناديق دبس عيّنات لسفينة التاجر، ونعزمه على المعرض. أبحر وسلّمها ثم ارجع إلى ميناء العقير.</T>
    <GameButton label="أبحر وسلّم الطلبية" testID="uqair-return-voyage" icon="anchor" onPress={() => solve(node.id)} />
  </View>;
  return <DialogueSequence
    testPrefix="uqair-finale"
    finalLabel="إنهاء الحديث"
    lines={[
      { speaker: 'النوخذة', text: 'عساك على القوة يا سعود! وصلت الشحنة ورجعت بالسلامة.' },
      { speaker: 'نخول', text: 'أحسنت! اكتملت رحلة ميناء العقير.' },
    ]}
    onComplete={() => solve(node.id)}
  />;
}

/** Load the dhow so it sits level: crates go to port, starboard or over the keel (one crate only fits there). */
const UQAIR_CRATES = [{ id: 'crate1', kg: 40 }, { id: 'crate2', kg: 25 }, { id: 'crate3', kg: 15 }];
const WATER_KG = 30; // fresh-water jars already lashed on the starboard side
function UqairBalance({ data, change, solve, fail }: Pick<Props, 'data' | 'change' | 'solve' | 'fail'>) {
  const place = strings(data.values.place);
  const at = (i: number) => place[i] ?? '';
  const right = WATER_KG + UQAIR_CRATES.reduce((t, c, i) => t + (at(i) === 'R' ? c.kg : 0), 0);
  const left = UQAIR_CRATES.reduce((t, c, i) => t + (at(i) === 'L' ? c.kg : 0), 0);
  const tilt = right - left, allPlaced = UQAIR_CRATES.every((_, i) => at(i));
  const set = (i: number, side: string) => {
    if (side === 'M' && place.some((p, j) => p === 'M' && j !== i)) { fail('فوق القاعدة (الوسط) ما يتسع إلا صندوق واحد.'); return; }
    const next = UQAIR_CRATES.map((_, j) => (j === i ? side : at(j))); change('place', next);
  };
  return <View style={s.gap}>
    <T weight="bold" style={s.text}>وازن حمولة السفينة</T>
    <T style={s.text}>{`النوخذة: «جرار الماء (${WATER_KG.toLocaleString('ar-SA')} كجم) مربوطة على اليمين. وزّع الصناديق بحيث ما تميل السفينة أكثر من ١٠ كجم لأي جهة.»`}</T>
    <Svg width="100%" height={110} viewBox="0 0 240 110">
      <Rect x={0} y={78} width={240} height={32} fill="#7FB3C8" />
      <Path d={`M40 70 L200 70 L182 92 L58 92 Z`} fill="#8C5E35" transform={`rotate(${Math.max(-14, Math.min(14, tilt / 4))} 120 80)`} />
      <Line x1={120} y1={18} x2={120} y2={70} stroke="#5A3D25" strokeWidth={3} transform={`rotate(${Math.max(-14, Math.min(14, tilt / 4))} 120 80)`} />
    </Svg>
    <T weight="bold" style={[s.text, { textAlign: 'center', color: Math.abs(tilt) <= 10 ? P.palmDeep : P.terracottaDeep }]}>{tilt === 0 ? 'متوازنة تمامًا' : `تميل ${tilt > 0 ? 'لليمين' : 'لليسار'} ${Math.abs(tilt).toLocaleString('ar-SA')} كجم`}</T>
    {UQAIR_CRATES.map((c, i) => <View key={c.id} style={s.sortGroup}>
      <T weight="semi" style={s.text}>{`صندوق دبس ${(i + 1).toLocaleString('ar-SA')} · ${c.kg.toLocaleString('ar-SA')} كجم`}</T>
      <View style={s.row}>{[['L', 'يسار'], ['M', 'الوسط'], ['R', 'يمين']].map(([k, l]) => <Choice key={k} testID={`uqair-place-${i}-${k}`} label={l} selected={at(i) === k} onPress={() => set(i, k)} />)}</View>
    </View>)}
    <GameButton label="ثبّت الحمولة" testID="uqair-balance-check" icon="anchor" onPress={() => !allPlaced ? fail('وزّع الصناديق الثلاثة أولًا.') : Math.abs(tilt) <= 10
      ? solve('load', { loaded: UQAIR_CRATES.map(c => c.id), place, tilt })
      : fail(`السفينة تميل ${Math.abs(tilt).toLocaleString('ar-SA')} كجم. انقل صندوقًا للجهة الثانية.`)} />
    <T style={s.note}>توزيع الحمولة يحفظ توازن السفينة في البحر. الأوزان هنا تبسيط للعب.</T>
  </View>;
}

interface DialogueLine { speaker: string; text: string }
/* ---------------- Stage 8: Jawatha Mosque ---------------- */
/** Read the sign, then show you understood it: one question from what the sign says. */
const READ_CHECKS: Record<string, { q: string; options: string[]; correct: number }> = {
  info1: { q: 'من بنى مسجد جواثا؟', options: ['بنو عبد القيس، سكان الأحساء', 'تجار قدموا من البحر', 'العثمانيون'], correct: 0 },
  info2: { q: 'بعد أي مسجد صُلّيت الجمعة في جواثا؟', options: ['مسجد رسول الله ﷺ في المدينة المنورة', 'مسجد القبة في قصر إبراهيم', 'لا يوجد مسجد قبله'], correct: 0 },
  info3: { q: 'كم رواقًا في بيت الصلاة، وكيف تتجه؟', options: ['ثلاثة أروقة موازية لجدار القبلة', 'رواق واحد دائري', 'خمسة أروقة متعامدة على القبلة'], correct: 0 },
  spring: { q: 'كيف يوصف ماء عين الحارة؟', options: ['حار عذب صافٍ', 'مالح بارد', 'عكر لا يُشرب'], correct: 0 },
  rivers: { q: 'أي نخيل كانت تسقيه أنهار عين الحارة؟', options: ['المبرز والشعبة والبطالية', 'العقير وسلوى', 'نخيل القصيم'], correct: 0 },
  rice: { q: 'في أي تربة ينمو الأرز الحساوي؟', options: ['تربة طينية تحتفظ بالماء', 'رمل جاف', 'صخر رسوبي'], correct: 0 },
  jameed: { q: 'كيف يُجهّز الجميد (اللومي المجفف)؟', options: ['يجفّ تحت الشمس ويُحفظ في جرار ليتعتّق', 'يُطبخ بالماء ويُشرب فورًا', 'يُخزَّن أخضر في الثلاجة'], correct: 0 },
  reserve: { q: 'متى صارت بحيرة الأصفر محمية، وكم نوعًا من الطيور رُصد فيها؟', options: ['٢٠١٩م، ونحو ١٠٠ نوع', '١٩٥٠م، ونوعان فقط', 'ما صارت محمية'], correct: 0 },
  drain: { q: 'وش دور بحيرة الأصفر لماء الواحة؟', options: ['منطقة تصريف تتجمع فيها مياه الواحة', 'مصدر ماء البحر للنخيل', 'سد يحبس ماء المطر في الجبل'], correct: 0 },
};
function ReadCheck({ id, text, solve, fail, testPrefix }: { id: string; text: string; testPrefix: string } & Pick<Props, 'solve' | 'fail'>) {
  const [read, setRead] = useState(false);
  const c = READ_CHECKS[id];
  // the options are shown in a fixed shuffled order so the right answer isn't always first
  const order = [[1, 0, 2], [2, 1, 0], [0, 2, 1]][id.length % 3];
  return <View style={s.gap}>
    <T style={s.text}>{text}</T>
    {!read || !c ? <GameButton label="قرأت اللوحة" testID={`${testPrefix}-read-${id}`} icon="book-open" onPress={() => c ? setRead(true) : solve(id)} /> : <>
      <T weight="bold" style={s.text}>{`تأكد من فهمك: ${c.q}`}</T>
      {order.map(i => <Choice key={i} testID={`${testPrefix}-check-${id}-${i}`} label={c.options[i]} onPress={() => i === c.correct ? solve(id) : fail('ارجع للوحة واقرأها مرة ثانية.')} />)}
    </>}
  </View>;
}

function JawathaTask({ node, data, change, solve, fail }: Props) {
  if (node.id === 'guide') return <DialogueSequence testPrefix="jawatha-guide" finalLabel="ابدأ الجولة"
    lines={[
      { speaker: 'المرشد', text: JAWATHA_INFO.guide[0] },
      { speaker: 'نخول', text: 'وش يميّز هالمسجد؟' },
      { speaker: 'المرشد', text: JAWATHA_INFO.guide[1] },
    ]} onComplete={() => solve('guide')} />;
  if (node.id.startsWith('info')) return <ReadCheck key={node.id} id={node.id} text={JAWATHA_INFO[node.id as 'info1' | 'info2' | 'info3']} testPrefix="jawatha" solve={solve} fail={fail} />;
  // Timeline: tap the events from earliest to latest. A wrong pick clears the order.
  const picked = nums(data.values.timeline);
  const pick = (i: number) => {
    if (picked.includes(i)) return;
    if (i !== picked.length) { change('timeline', []); fail('الترتيب مو صحيح. ابدأ من أقدم حدث، وتذكّر ما قرأته في اللوحات.'); return; }
    const next = [...picked, i];
    change('timeline', next);
    if (next.length === JAWATHA_INFO.timeline.length) solve('timeline', { timeline: next });
  };
  return <View style={s.gap}>
    <T style={s.text}>رتّب أحداث تاريخ مسجد جواثا من الأقدم إلى الأحدث. اضغط الأحداث بالترتيب.</T>
    {JAWATHA_INFO.shuffle.map(i => {
      const at = picked.indexOf(i);
      return <Choice key={i} testID={`jawatha-event-${i}`} label={at >= 0 ? `${(at + 1).toLocaleString('ar-SA')}. ${JAWATHA_INFO.timeline[i]}` : JAWATHA_INFO.timeline[i]}
        selected={at >= 0} onPress={() => pick(i)} />;
    })}
    <T style={[s.text, { fontSize: 13, color: P.inkSoft }]}>{`رتّبت ${picked.length.toLocaleString('ar-SA')} من ${JAWATHA_INFO.timeline.length.toLocaleString('ar-SA')}`}</T>
  </View>;
}

/* ---------------- Stage 10: the farms ---------------- */
function FarmsTask({ node, data, change, solve, fail }: Props) {
  if (node.id === 'farmer') return <DialogueSequence testPrefix="farms-farmer" finalLabel="يلا نبدأ"
    lines={[
      { speaker: 'الفلاح', text: FARMS_INFO.farmer[0] },
      { speaker: 'نخول', text: 'يعني مب بس أنا وأهلي النخل نعيش هنا؟' },
      { speaker: 'الفلاح', text: FARMS_INFO.farmer[1] },
      { speaker: 'نخول', text: FARMS_INFO.note },
    ]} onComplete={() => solve('farmer')} />;
  if (node.id === 'rice' || node.id === 'jameed') return <ReadCheck key={node.id} id={node.id} text={FARMS_INFO[node.id]} testPrefix="farms" solve={solve} fail={fail} />;
  return <FarmPicking kind={node.id === 'roses' ? 'roses' : 'lemon'} data={data} change={change} solve={solve} fail={fail} />;
}

/** Pick only the ready ones: open pink roses (not buds) or fresh green lemons (not withered). */
const FARM_PICK = {
  roses: { good: [0, 2, 3, 5, 6, 8], key: 'pickedRoses', need: 6, label: 'ورود', bad: 'هذي برعم لسا ما تفتّح، خلّها على الشجيرة.' },
  lemon: { good: [1, 2, 4, 5, 6, 7], key: 'pickedLemons', need: 6, label: 'حبات لومي', bad: 'هذي حبة ذابلة، اللومي الطازج أخضر.' },
} as const;
function FarmPicking({ kind, data, change, solve, fail }: { kind: 'roses' | 'lemon' } & Pick<Props, 'data' | 'change' | 'solve' | 'fail'>) {
  const cfg = FARM_PICK[kind];
  const picked = nums(data.values[cfg.key]);
  const pick = (i: number) => {
    if (picked.includes(i)) return;
    if (!(cfg.good as readonly number[]).includes(i)) { fail(cfg.bad); return; }
    const next = [...picked, i];
    change(cfg.key, next);
    if (next.length >= cfg.need) solve(kind, { [cfg.key]: next });
  };
  return <View style={s.gap}>
    <T style={s.text}>{kind === 'roses' ? FARMS_INFO.roses : FARMS_INFO.lemon}</T>
    <View style={[s.row, { gap: 10 }]}>
      {Array.from({ length: 9 }, (_, i) => {
        const good = (cfg.good as readonly number[]).includes(i), got = picked.includes(i);
        return <Pressable key={i} testID={`farms-${kind}-${i}`} accessibilityRole="button" accessibilityLabel={kind === 'roses' ? (good ? 'وردة متفتّحة' : 'برعم') : (good ? 'لومي أخضر' : 'لومي ذابل')}
          onPress={() => pick(i)} style={[s.pickCell, got && s.pickCellDone]}>
          <Svg width={46} height={46} viewBox="0 0 46 46">
            {kind === 'roses' ? (good
              ? <>{[0, 72, 144, 216, 288].map(a => <Path key={a} d="M23 23 C17 15 19 7 23 7 C27 7 29 15 23 23Z" fill={got ? '#E9B7C6' : '#E77FA0'} transform={`rotate(${a} 23 23)`} />)}<Path d="M23 18a5 5 0 1 0 0.1 0Z" fill="#C9477A" /></>
              : <><Path d="M23 36V20" stroke="#5E8A3A" strokeWidth={2.4} /><Path d="M23 10c-5 4-5 10 0 12 5-2 5-8 0-12Z" fill="#7FAF4A" /><Path d="M23 13c-2 2-2 5 0 6 2-1 2-4 0-6Z" fill="#E77FA0" /></>)
              : (good
                ? <><Path d="M23 9c9 0 14 6 14 14s-6 14-14 14S9 31 9 23 14 9 23 9Z" fill={got ? '#B9D78F' : '#6FAE35'} /><Path d="M23 9l3-4" stroke="#5E8A3A" strokeWidth={2} /><Path d="M17 17c2-2 4-3 6-3" stroke="#C9E6A2" strokeWidth={2} fill="none" /></>
                : <><Path d="M23 12c7 0 11 5 11 11s-5 11-11 11-11-5-11-11 4-11 11-11Z" fill="#B59A4A" /><Path d="M16 20c3 2 9 2 12-1M17 27c3 1 8 1 11-1" stroke="#8D7536" strokeWidth={1.4} fill="none" /></>)}
          </Svg>
          {got ? <View style={s.pickTick}><Feather name="check" size={12} color={P.cream} /></View> : null}
        </Pressable>;
      })}
    </View>
    <T weight="bold" style={[s.text, { textAlign: 'center' }]}>{`${picked.length.toLocaleString('ar-SA')} / ${cfg.need.toLocaleString('ar-SA')} ${cfg.label}`}</T>
  </View>;
}

/* ---------------- Stage 9: Ain Al-Harah ---------------- */
function AsfarTask({ node, solve, fail }: Props) {
  if (node.id === 'guide') return <DialogueSequence testPrefix="asfar-guide" finalLabel="خذ المنظار"
    lines={[
      { speaker: 'المرشد البيئي', text: ASFAR_INFO.guide[0] },
      { speaker: 'نخول', text: 'يعني الماء اللي سقى النخل يجي هنا بعدين؟' },
      { speaker: 'المرشد البيئي', text: ASFAR_INFO.guide[1] },
    ]} onComplete={() => solve('guide')} />;
  if (node.id === 'reserve' || node.id === 'drain') return <ReadCheck key={node.id} id={node.id} text={ASFAR_INFO[node.id]} testPrefix="asfar" solve={solve} fail={fail} />;
  return <AsfarBinoculars solve={solve} fail={fail} />;
}

/** Shore binoculars: spot the four groups of birds through the binoculars, then answer three questions from the signs. */
function AsfarBinoculars({ solve, fail }: Pick<Props, 'solve' | 'fail'>) {
  const [album, setAlbum] = useState<number[]>([]);
  const [focus, setFocus] = useState<number | null>(null);
  const [step, setStep] = useState(0);
  const allSeen = album.length === ASFAR_INFO.spots.length;
  if (!allSeen) return <View style={s.gap}>
    <T weight="bold" style={s.text}>{`ارفع المنظار والكاميرا: ألبوم الرصد ${album.length.toLocaleString('ar-SA')}/${ASFAR_INFO.spots.length.toLocaleString('ar-SA')}`}</T>
    <T style={s.text}>اختر مشهدًا، وصوّره من بعيد بالتقريب. لا تقترب من الطيور حتى ما تنزعج.</T>
    {ASFAR_INFO.spots.map((label, i) => <Choice key={i} testID={`asfar-spot-${i}`} label={label} selected={album.includes(i) || focus === i} mark={album.includes(i) ? 'image' : 'eye'}
      onPress={() => { if (!album.includes(i)) setFocus(i); }} />)}
    {focus !== null ? <View style={s.row}>
      <GameButton small testID="asfar-zoom-photo" icon="camera" label="قرّب العدسة وصوّر" onPress={() => { setAlbum([...album, focus]); setFocus(null); }} />
      <GameButton small variant="cream" testID="asfar-walk-closer" icon="alert-triangle" label="امشِ أقرب للطيور" onPress={() => { setFocus(null); fail('الطيور طارت! في المحمية نرصد من مسافة بعيدة بالمنظار والعدسة، بدون ما نقترب.'); }} />
    </View> : null}
  </View>;
  const q = ASFAR_INFO.quiz[step];
  return <View style={s.gap}>
    <View style={s.carry}><Feather name="image" size={18} color={P.palmDeep} /><T style={[s.text, { flex: 1 }]}>{`صار عندك ألبوم فيه ${album.length.toLocaleString('ar-SA')} صور، وبيُعرض في جناح المعرض.`}</T></View>
    <T weight="bold" style={s.text}>{`سؤال ${(step + 1).toLocaleString('ar-SA')} من ${ASFAR_INFO.quiz.length.toLocaleString('ar-SA')}: ${q.q}`}</T>
    {q.options.map((o, i) => <Choice key={o} testID={`asfar-quiz-${step}-${i}`} label={o} onPress={() => {
      if (i !== q.correct) { fail('مو هذي. ارجع للوحات اللي قريتها وجرّب مرة ثانية.'); return; }
      if (step + 1 < ASFAR_INFO.quiz.length) setStep(step + 1); else solve('birds', { album: album.map(String) });
    }} />)}
  </View>;
}

function HarahTask({ node, data, change, solve, fail }: Props) {
  if (node.id === 'farmer') return <DialogueSequence testPrefix="harah-farmer" finalLabel="يلا نكتشف"
    lines={[
      { speaker: 'الفلاح', text: HARAH_INFO.farmer[0] },
      { speaker: 'نخول', text: 'يعني أنا وأهلي النخل نشرب من هالعين؟' },
      { speaker: 'الفلاح', text: HARAH_INFO.farmer[1] },
    ]} onComplete={() => solve('farmer')} />;
  if (node.id === 'spring' || node.id === 'rivers') return <ReadCheck key={node.id} id={node.id} text={HARAH_INFO[node.id]} testPrefix="harah" solve={solve} fail={fail} />;
  return <HarahGates data={data} change={change} solve={solve} fail={fail} />;
}

function HarahGates({ data, change, solve, fail }: Pick<Props, 'data' | 'change' | 'solve' | 'fail'>) {
  const gates = number(data.values.gates);
  const watered = nums(data.values.watered);
  const [fill, setFill] = useState(0);
  const open = [0, 1, 2].filter(i => gates & (1 << i));
  // While exactly one gate is open, its grove fills up over about three seconds.
  useEffect(() => {
    if (open.length !== 1 || watered.includes(open[0])) { setFill(0); return; }
    const grove = open[0];
    let v = 0;
    const timer = setInterval(() => {
      v = Math.min(1, v + 0.06); setFill(v);
      if (v >= 1) { clearInterval(timer); change('watered', [...watered, grove]); }
    }, 180);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gates, watered.join(',')]);
  const toggle = (i: number) => {
    const isOpen = !!(gates & (1 << i));
    if (!isOpen && open.length > 0) { fail('ماء العين ما يكفي قناتين مع بعض. سكّر البوابة المفتوحة أول.'); return; }
    const next = isOpen ? gates & ~(1 << i) : gates | (1 << i);
    change('gates', next);
    if (isOpen && watered.length === 3 && next === 0) solve('water', { gates: 0 });
  };
  const allWatered = watered.length === 3;
  return <View style={s.gap}>
    <T style={s.text}>{HARAH_INFO.water}</T>
    <Svg width="100%" height={150} viewBox="0 0 300 150">
      <Rect x={115} y={4} width={70} height={30} rx={6} fill="#2F8E99" />
      <Path d="M150 34 V70" stroke="#3FA6B0" strokeWidth={10} />
      {[0, 1, 2].map(i => {
        const x = [45, 150, 255][i];
        const on = !!(gates & (1 << i));
        const done = watered.includes(i);
        return <React.Fragment key={i}>
          <Path d={`M150 70 L${x} 105`} stroke={on ? '#3FA6B0' : '#B8AD98'} strokeWidth={9} strokeLinecap="round" />
          <Rect x={x - 22} y={108} width={44} height={10} rx={5} fill="#E7D9C3" />
          <Rect x={x - 22} y={108} width={44 * (done ? 1 : on ? fill : 0)} height={10} rx={5} fill="#5E9A3A" />
          <Path d={`M${x} 146 V126 M${x} 126 q-12 -6 -18 2 M${x} 126 q12 -6 18 2 M${x} 126 q-6 -12 -14 -10 M${x} 126 q6 -12 14 -10`} stroke={done ? '#4F8A2E' : '#A79572'} strokeWidth={3} fill="none" />
        </React.Fragment>;
      })}
    </Svg>
    <View style={s.row}>
      {[0, 1, 2].map(i => {
        const on = !!(gates & (1 << i));
        return <GameButton key={i} small testID={`harah-gate-${i}`} icon={on ? 'unlock' : 'lock'} variant={on ? undefined : 'cream'}
          label={`${on ? 'سكّر' : 'افتح'} ${HARAH_INFO.groves[i]}${watered.includes(i) ? ' ✓' : ''}`} onPress={() => toggle(i)} />;
      })}
    </View>
    <T style={[s.text, { fontSize: 13, color: P.inkSoft }]}>{allWatered ? 'ارتوت المجموعات الثلاث. سكّر البوابة المفتوحة لتحفظ ماء العين.' : `ارتوى ${watered.length.toLocaleString('ar-SA')} من ٣`}</T>
    <T style={[s.text, { fontSize: 12, color: P.inkSoft }]}>{HARAH_INFO.note}</T>
  </View>;
}

function DialogueSequence({ lines, finalLabel, onComplete, testPrefix }: { lines: DialogueLine[]; finalLabel: string; onComplete: () => void; testPrefix: string }) {
  const [index, setIndex] = useState(0);
  const line = lines[index];
  const last = index === lines.length - 1;
  return <View style={s.dialogue}>
    <View style={s.speaker}>
      <Feather name="user" size={18} color={P.palmDeep} />
      <T weight="semi" style={s.speakerName}>{line.speaker}</T>
      <T weight="medium" style={s.dialogueCount}>{`${(index + 1).toLocaleString('ar-SA')} / ${lines.length.toLocaleString('ar-SA')}`}</T>
    </View>
    <View style={s.dialogueBubble}>
      <T testID={`${testPrefix}-line-${index + 1}`} weight="medium" style={s.dialogueText}>{line.text}</T>
    </View>
    <GameButton
      testID={last ? `${testPrefix}-finish` : `${testPrefix}-next`}
      label={last ? finalLabel : 'التالي'}
      icon={last ? 'check' : 'chevron-left'}
      onPress={() => last ? onComplete() : setIndex(current => current + 1)}
    />
  </View>;
}
const s = StyleSheet.create({
  pickCell: { width: 64, height: 64, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F3EBDD', borderWidth: 1.5, borderColor: '#D9C7A2' },
  pickCellDone: { backgroundColor: '#E4EDD8', borderColor: P.palm },
  pickTick: { position: 'absolute', top: 4, right: 4, width: 18, height: 18, borderRadius: 9, backgroundColor: P.palm, alignItems: 'center', justifyContent: 'center' },
  text: { fontFamily: F.medium, fontSize: 15, lineHeight: 25 },
  note: { fontFamily: F.medium, fontSize: 12, lineHeight: 19, color: '#6B5A45' },
  carry: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, backgroundColor: '#EEF3E6', borderRadius: 12, padding: 10 },
  thermo: { alignSelf: 'center', width: 26, height: 120, borderRadius: 13, borderWidth: 2, borderColor: '#5A4A37', justifyContent: 'flex-end', overflow: 'hidden', backgroundColor: '#FFF8EC' },
  thermoFill: { width: '100%' }, gap: { gap: 10 }, row: { flexDirection: 'row', gap: 8, justifyContent: 'center', flexWrap: 'wrap' },
  dialogue: { gap: 12, padding: 12, backgroundColor: P.sand, borderRadius: 18, borderWidth: 1, borderColor: P.dune },
  speaker: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8 },
  speakerName: { color: P.palmDeep, fontSize: 16 },
  dialogueCount: { marginStart: 'auto', color: P.inkSoft, fontSize: 13 },
  dialogueBubble: { backgroundColor: P.cream, borderRadius: 14, borderWidth: 1, borderColor: P.dune, paddingHorizontal: 14, paddingVertical: 12, minHeight: 64, justifyContent: 'center' },
  dialogueText: { fontSize: 17, lineHeight: 28, textAlign: 'right' },
  sortFeedback: { fontFamily: F.medium, fontSize: 14, lineHeight: 21, textAlign: 'right' },
  choice: { padding: 12, minHeight: 48, minWidth: 86, borderWidth: 1, borderColor: P.dune, borderRadius: 14, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: P.cream },
  sortGroup: { gap: 8, padding: 10, borderWidth: 1, borderColor: P.dune, borderRadius: 15, backgroundColor: '#F8F0DF' },
  cargoCard: { minHeight: 48, flexDirection: 'row-reverse', alignItems: 'center', gap: 10 },
  crateIcon: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4 },
  cargoTitle: { color: P.ink, fontSize: 15, lineHeight: 22 },
  cargoHint: { color: P.inkSoft, fontSize: 13, lineHeight: 19 },
  symbolChoice: { minWidth: 74, minHeight: 54, paddingHorizontal: 8, paddingVertical: 5, borderWidth: 1, borderColor: P.dune, borderRadius: 12, backgroundColor: P.cream, alignItems: 'center', justifyContent: 'center', gap: 1 },
  symbolLabel: { fontSize: 12, lineHeight: 18, color: P.ink },
  selectedSymbol: { borderColor: P.palm, backgroundColor: P.sandDeep },
  selected: { borderColor: P.palm, backgroundColor: P.sandDeep }, blocked: { opacity: 0.38, backgroundColor: P.date },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, maxWidth: 300, alignSelf: 'center' },
  tile: { width: 82, height: 64, backgroundColor: P.sand, borderRadius: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: P.dune },
  stone: { backgroundColor: P.sandDeep, padding: 14, gap: 10, alignItems: 'center', borderRadius: 12 },
  shadowTrack: { height: 60, marginHorizontal: 20, backgroundColor: P.sand, borderRadius: 12 },
  target: { position: 'absolute', top: 9, height: 42, width: 20, borderWidth: 2, borderColor: P.gold },
  shadowDot: { position: 'absolute', top: 16, height: 28, width: 14, backgroundColor: P.date, borderRadius: 8 },
  sortItem: { padding: 12, backgroundColor: P.sand, borderRadius: 10, width: '46%', minHeight: 44 },
  pump: { padding: 15, borderWidth: 2, borderColor: P.palm, borderRadius: 16, gap: 8, alignItems: 'center', backgroundColor: P.cream },
  track: { width: '100%', height: 8, borderRadius: 8, backgroundColor: P.dune, overflow: 'hidden' },
  fill: { backgroundColor: P.palm, height: '100%' },
  gauge: { height: 38, backgroundColor: P.sandDeep, borderRadius: 8, marginHorizontal: 10 },
  greenZone: { position: 'absolute', top: 0, bottom: 0, left: '58%', width: '16%', backgroundColor: P.success },
  needle: { position: 'absolute', top: -4, bottom: -4, width: 4, backgroundColor: P.date },
});
