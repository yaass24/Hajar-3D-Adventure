/**
 * HAJAR duo (two-player online) — shared protocol and the server-authoritative rules.
 * Imported by the Cloudflare worker (worker/room.ts) and by the client. No browser or RN imports here.
 */

export type Slot = 'p1' | 'p2';
export type DateStage = 'kimri' | 'khalal' | 'rutab' | 'tamr' | 'damaged';

/** Room codes avoid look-alike characters (0/O, 1/I/L). */
export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 6;
export const isRoomCode = (c: unknown): c is string => typeof c === 'string' && c.length === CODE_LENGTH && [...c].every(ch => CODE_ALPHABET.includes(ch));

export interface PlayerView { slot: Slot; name: string; ready: boolean; connected: boolean; x: number; z: number; yaw: number; moving: boolean; hero: string; outfit: string }

/* ---------------- Level 1 duo: the oasis harvest ---------------- */

/** Harvest palms and bunches — the same positions and stages as constants/oasisWorld.ts (checked in CI). */
export const DUO_PALMS: { id: string; x: number; z: number }[] = [
  { id: 'p1', x: -3.6, z: 2.2 }, { id: 'p2', x: -7.4, z: 0.4 }, { id: 'p3', x: -4.4, z: -3.8 }, { id: 'p4', x: -8.8, z: -6.2 },
  { id: 'p5', x: -4.8, z: -10.4 }, { id: 'p6', x: -9.4, z: -13.2 }, { id: 'p7', x: -5.2, z: -17.0 }, { id: 'p8', x: -10.2, z: -20.4 },
];
export const DUO_BUNCHES: { id: string; palm: string; stage: DateStage }[] = [
  { id: 'b1', palm: 'p1', stage: 'tamr' }, { id: 'b2', palm: 'p1', stage: 'khalal' }, { id: 'b3', palm: 'p2', stage: 'tamr' },
  { id: 'b4', palm: 'p3', stage: 'damaged' }, { id: 'b5', palm: 'p3', stage: 'tamr' }, { id: 'b6', palm: 'p4', stage: 'tamr' },
  { id: 'b7', palm: 'p4', stage: 'rutab' }, { id: 'b8', palm: 'p5', stage: 'tamr' }, { id: 'b9', palm: 'p6', stage: 'damaged' },
  { id: 'b10', palm: 'p6', stage: 'tamr' }, { id: 'b11', palm: 'p7', stage: 'tamr' }, { id: 'b12', palm: 'p7', stage: 'kimri' },
  { id: 'b13', palm: 'p8', stage: 'tamr' }, { id: 'b14', palm: 'p8', stage: 'damaged' }, { id: 'b15', palm: 'p2', stage: 'rutab' },
  { id: 'b16', palm: 'p5', stage: 'khalal' }, { id: 'b17', palm: 'p6', stage: 'kimri' }, { id: 'b18', palm: 'p8', stage: 'rutab' },
];
/** The sorting table by the grove entrance, and the two handles of the cart that both players must lift together. */
export const DUO_TABLE = { x: 1.2, z: 4.2 };
export const DUO_CART = { x: -1.4, z: 7.6 };
export const DUO_HANDLES: Record<Slot, { x: number; z: number }> = { p1: { x: -2.3, z: 7.6 }, p2: { x: -0.5, z: 7.6 } };
export const DUO_TARGET = 6;
export type Bin = 'tamr' | 'fresh' | 'reject';
/** Which bin each stage belongs in: tamr stores (factory), rutab is sold fresh, the rest are set aside. */
export const BIN_FOR: Record<DateStage, Bin> = { tamr: 'tamr', rutab: 'fresh', khalal: 'reject', kimri: 'reject', damaged: 'reject' };
export const BIN_NAMES: Record<Bin, string> = { tamr: 'صندوق التمر (للمصنع)', fresh: 'سلة الرطب (يُباع طازجًا)', reject: 'جانبًا (ما يصلح الحين)' };

export interface OasisDuoState {
  picked: string[];
  crate: string[];
  bins: Record<Bin, string[]>;
  mistakes: number;
  lift: Partial<Record<Slot, number>>;
  done: boolean;
}
export const emptyOasisDuo = (): OasisDuoState => ({ picked: [], crate: [], bins: { tamr: [], fresh: [], reject: [] }, mistakes: 0, lift: {}, done: false });

export type DuoAction =
  | { kind: 'pick'; bunch: string }
  | { kind: 'sort'; bunch: string; bin: Bin }
  | { kind: 'lift' }
  | { kind: 'lever' }
  | { kind: 'press' }
  | { kind: 'code'; symbols: number[] }
  | { kind: 'mark'; place: string }
  | { kind: 'buy'; item: MarketItem; shop: string }
  | { kind: 'approve' }
  | { kind: 'reject' }
  | { kind: 'motif'; motif: number }
  | { kind: 'place'; card: number; slot: number }
  | { kind: 'answer'; choice: number }
  | { kind: 'valve'; valve: number }
  | { kind: 'release' };
export type DuoStage = 'oasis' | 'qarah' | 'palace' | 'market' | 'jawatha' | 'harah';
export const DUO_STAGES: { key: DuoStage; name: string }[] = [{ key: 'oasis', name: 'المرحلة ١: واحة الأحساء — حصاد التمور' }, { key: 'qarah', name: 'المرحلة ٢: جبل القارة — نقوش الصخر' }, { key: 'palace', name: 'المرحلة ٣: قصر إبراهيم — اتبع المرشد' }, { key: 'market', name: 'المرحلة ٤: سوق القيصرية — هوية المنتج' }, { key: 'jawatha', name: 'المرحلة ٥: مسجد جواثا — ثاني جمعة في الإسلام' }, { key: 'harah', name: 'المرحلة ٦: عين الحارة — عيون الأحساء' }];
/** Where each player starts in each duo stage. */
export const DUO_START: Record<DuoStage, Record<Slot, { x: number; z: number; yaw: number }>> = {
  oasis: { p1: { x: -1.4, z: 6.2, yaw: Math.PI }, p2: { x: 0.2, z: 6.2, yaw: Math.PI } },
  qarah: { p1: { x: -1.0, z: 11, yaw: Math.PI }, p2: { x: 1.0, z: 11, yaw: Math.PI } },
  palace: { p1: { x: -1.0, z: 9, yaw: Math.PI }, p2: { x: 1.0, z: 9, yaw: Math.PI } },
  market: { p1: { x: -2.5, z: 11, yaw: Math.PI }, p2: { x: 0.5, z: 11, yaw: Math.PI } },
  jawatha: { p1: { x: -1.0, z: 13, yaw: Math.PI }, p2: { x: 1.0, z: 13, yaw: Math.PI } },
  harah: { p1: { x: -2.0, z: 12, yaw: Math.PI }, p2: { x: 0.5, z: 12, yaw: Math.PI } },
};

const dist = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
export const REACH = { palm: 3.2, table: 2.6, handle: 1.4 };
export const LIFT_WINDOW_MS = 1500;

/**
 * Server rules for the oasis. Roles: p1 harvests (only p1 can pick, only by a palm), p2 sorts (only p2, only at the table).
 * The harvester never sees stage names — the sorter has the ripening guide — so they must talk.
 * Returns the new state and a message for the players, or an error (state unchanged).
 */
export function applyOasisAction(s: OasisDuoState, who: Slot, at: { x: number; z: number }, a: DuoAction, now: number):
  { state: OasisDuoState; event?: string; error?: string } {
  if (s.done) return { state: s, error: 'المرحلة انتهت.' };
  if (a.kind === 'pick') {
    if (who !== 'p1') return { state: s, error: 'القطف مهمة الحاصد (اللاعب الأول).' };
    const b = DUO_BUNCHES.find(x => x.id === a.bunch);
    if (!b || s.picked.includes(b.id)) return { state: s, error: 'هذا العذق غير متاح.' };
    const palm = DUO_PALMS.find(p => p.id === b.palm)!;
    if (dist(at, palm) > REACH.palm) return { state: s, error: 'اقترب من النخلة أولًا.' };
    if (s.crate.length >= 4) return { state: s, error: 'الصندوق ممتلئ: انتظر شريكك يفرز.' };
    const wasted = b.stage !== 'tamr' && b.stage !== 'rutab';
    return { state: { ...s, picked: [...s.picked, b.id], crate: [...s.crate, b.id], mistakes: s.mistakes + (wasted ? 1 : 0) },
      event: wasted ? 'انقطف عذق ما نضج: ضاع من المحصول.' : 'عذق جديد في صندوق الفرز.' };
  }
  if (a.kind === 'sort') {
    if (who !== 'p2') return { state: s, error: 'الفرز مهمة الفارز (اللاعب الثاني).' };
    if (dist(at, DUO_TABLE) > REACH.table) return { state: s, error: 'ارجع لطاولة الفرز.' };
    if (!s.crate.includes(a.bunch) || !(a.bin in s.bins)) return { state: s, error: 'هذا العذق مو في الصندوق.' };
    const b = DUO_BUNCHES.find(x => x.id === a.bunch)!;
    if (BIN_FOR[b.stage] !== a.bin) return { state: { ...s, mistakes: s.mistakes + 1 }, event: 'فرز غلط. راجع دليل مراحل النضج.' };
    return { state: { ...s, crate: s.crate.filter(x => x !== a.bunch), bins: { ...s.bins, [a.bin]: [...s.bins[a.bin], a.bunch] } }, event: 'انفرز صح.' };
  }
  if (a.kind !== 'lift') return { state: s, error: 'غير متاح هنا.' };
  // lift: both players at their cart handle, pressing within LIFT_WINDOW_MS of each other
  if (s.bins.tamr.length < DUO_TARGET) return { state: s, error: `نحتاج ${DUO_TARGET} عذوق تمر مفروزة أولًا.` };
  if (dist(at, DUO_HANDLES[who]) > REACH.handle) return { state: s, error: 'قف عند مقبضك من العربة.' };
  const lift = { ...s.lift, [who]: now };
  const other = lift[who === 'p1' ? 'p2' : 'p1'];
  if (other !== undefined && now - other <= LIFT_WINDOW_MS) return { state: { ...s, lift, done: true }, event: 'رفعتوا العربة معًا! وصل التمر للمخزن.' };
  return { state: { ...s, lift }, event: 'رفعت مقبضك… شريكك لازم يرفع معك في نفس اللحظة.' };
}


/* ---------------- Level 2 duo: Jabal Al-Qarah ---------------- */

/** Rock symbols carved in the two caves (names only; the art is drawn in the game). */
export const QARAH_SYMBOLS = ['نخلة', 'شمس', 'موجة', 'جمل', 'نجمة', 'قوس'] as const;
/** p1 works the west cave, p2 the east slot; levers open the OTHER player's wall; two stones by the gnomon must be pressed together. */
export const QARAH_SPOTS = {
  lever: { p1: { x: -7.4, z: 5.0 }, p2: { x: 6.9, z: -2.0 } } as Record<Slot, { x: number; z: number }>,
  stone: { p1: { x: -6.3, z: -12.0 }, p2: { x: -3.7, z: -12.0 } } as Record<Slot, { x: number; z: number }>,
  panel: { p1: { x: -1.0, z: 7.5 }, p2: { x: 1.0, z: 7.5 } } as Record<Slot, { x: number; z: number }>,
};
export interface QarahDuoState {
  /** the 4-symbol code (indexes into QARAH_SYMBOLS); p1's wall shows symbols 3–4, p2's wall shows 1–2 */
  code: number[];
  levers: Partial<Record<Slot, boolean>>;
  press: Partial<Record<Slot, number>>;
  chamber: boolean;
  entered: Partial<Record<Slot, number[]>>;
  mistakes: number;
  done: boolean;
}
export function newQarahDuo(rand: () => number = Math.random): QarahDuoState {
  const pool = [0, 1, 2, 3, 4, 5].sort(() => rand() - 0.5);
  return { code: pool.slice(0, 4), levers: {}, press: {}, chamber: false, entered: {}, mistakes: 0, done: false };
}
/** What a player can read on their own cave wall: only after the partner has pulled the lever that lights it. */
export function qarahWallFor(s: QarahDuoState, who: Slot): number[] | null {
  const other: Slot = who === 'p1' ? 'p2' : 'p1';
  if (!s.levers[other]) return null;
  return who === 'p1' ? s.code.slice(2, 4) : s.code.slice(0, 2);
}
/** p1 enters symbols 1–2 (which only p2 can see), p2 enters 3–4 (which only p1 can see): they must tell each other. */
export const qarahHalf = (who: Slot): readonly [number, number] => (who === 'p1' ? [0, 2] : [2, 4]);

export function applyQarahAction(s: QarahDuoState, who: Slot, at: { x: number; z: number }, a: DuoAction, now: number):
  { state: QarahDuoState; event?: string; error?: string } {
  if (s.done) return { state: s, error: 'المرحلة انتهت.' };
  if (a.kind === 'lever') {
    if (dist(at, QARAH_SPOTS.lever[who]) > 1.8) return { state: s, error: 'روح لعتلتك داخل كهفك.' };
    if (s.levers[who]) return { state: s, error: 'العتلة مسحوبة.' };
    return { state: { ...s, levers: { ...s.levers, [who]: true } }, event: who === 'p1' ? 'انسحبت عتلة الكهف الغربي: انفتح الضوء على جدار الشق الشرقي.' : 'انسحبت عتلة الشق الشرقي: انفتح الضوء على جدار الكهف الغربي.' };
  }
  if (a.kind === 'press') {
    if (!s.levers.p1 || !s.levers.p2) return { state: s, error: 'افتحوا الجدارين بالعتلتين أولًا.' };
    if (dist(at, QARAH_SPOTS.stone[who]) > 1.4) return { state: s, error: 'قف على حجرك عند المزولة.' };
    const press = { ...s.press, [who]: now }, other = press[who === 'p1' ? 'p2' : 'p1'];
    if (other !== undefined && now - other <= LIFT_WINDOW_MS) return { state: { ...s, press, chamber: true }, event: 'ضغطتوا الحجرين معًا: انفتحت لوحة الرموز عند الكتاب.' };
    return { state: { ...s, press }, event: 'ضغطت حجرك… لازم شريكك يضغط في نفس اللحظة.' };
  }
  if (a.kind === 'code') {
    if (!s.chamber) return { state: s, error: 'افتحوا لوحة الرموز بالحجرين أولًا.' };
    if (dist(at, QARAH_SPOTS.panel[who]) > 1.6) return { state: s, error: 'قف عند لوحتك قرب الكتاب.' };
    const [a0, a1] = qarahHalf(who);
    const want = s.code.slice(a0, a1);
    if (a.symbols.length !== 2 || a.symbols.some((v, i) => v !== want[i])) {
      return { state: { ...s, mistakes: s.mistakes + 1, entered: { ...s.entered, [who]: undefined } }, event: 'الرموز غلط. اسأل شريكك عن اللي على جداره بالترتيب.' };
    }
    const entered = { ...s.entered, [who]: a.symbols };
    const done = !!entered.p1 && !!entered.p2;
    return { state: { ...s, entered, done }, event: done ? 'انفتح الممر! حلّيتوا لغز نقوش القارة معًا.' : 'نصفك صحيح. بانتظار شريكك.' };
  }
  return { state: s, error: 'غير متاح هنا.' };
}

/* ---------------- Level 3 duo: Ibrahim Palace ---------------- */

/** The three places of the palace tour and the fact each one teaches (Saudipedia — Ibrahim Palace / Al-Qubba Mosque). */
export const PALACE_PLACES = [
  { id: 'courtyard', name: 'الفناء', x: -5, z: 1, fact: 'جدران القصر من الطين المخلوط بالقش، والأسقف من جذوع النخيل وخشب الشندل.' },
  { id: 'corridor', name: 'الرواق', x: 4, z: -6, fact: 'يضم القصر مبنى الديوان ومسجدًا ذا قبة وحمّامًا تركيًا.' },
  { id: 'room', name: 'مسجد القبة', x: 0, z: -14, fact: 'استغرق بناء مسجد القبة نحو خمس سنوات، من 974هـ إلى 979هـ (1566–1571م).' },
] as const;
export interface PalaceDuoState { route: number[]; step: number; mistakes: number; done: boolean }
export function newPalaceDuo(rand: () => number = Math.random): PalaceDuoState {
  return { route: [0, 1, 2].sort(() => rand() - 0.5), step: 0, mistakes: 0, done: false };
}
/** The guide tells each player a different half: p1 where the tour starts, p2 where it ends. The middle is worked out together. */
export function palaceClueFor(s: PalaceDuoState, who: Slot): string {
  return who === 'p1' ? `المرشد همس لك: «جولتنا تبدأ من ${PALACE_PLACES[s.route[0]].name}».` : `المرشد همس لك: «جولتنا تنتهي عند ${PALACE_PLACES[s.route[2]].name}».`;
}
export function applyPalaceAction(s: PalaceDuoState, who: Slot, at: { x: number; z: number }, partner: { x: number; z: number } | undefined, a: DuoAction):
  { state: PalaceDuoState; event?: string; error?: string } {
  if (s.done) return { state: s, error: 'المرحلة انتهت.' };
  if (a.kind !== 'mark') return { state: s, error: 'غير متاح هنا.' };
  const place = PALACE_PLACES.findIndex(p => p.id === a.place);
  if (place < 0) return { state: s, error: 'مكان غير معروف.' };
  const P = PALACE_PLACES[place];
  if (dist(at, P) > 2.6) return { state: s, error: `اقترب من ${P.name}.` };
  if (!partner || dist(partner, P) > 2.6) return { state: s, error: 'الختم يحتاج يدين: شريكك لازم يكون معك عند نفس المكان.' };
  if (s.route[s.step] !== place) return { state: { ...s, step: 0, mistakes: s.mistakes + 1 }, event: `${P.name} مو المحطة الصحيحة الحين. ارجعوا لأول الجولة وراجعوا همسات المرشد.` };
  const step = s.step + 1;
  return { state: { ...s, step, done: step === 3 }, event: step === 3 ? 'أكملتوا جولة القصر بالترتيب الصحيح!' : `ختمتوا ${P.name}. ${P.fact}` };
}

/* ---------------- Level 4 duo: Al-Qaisariya souq ---------------- */

export type MarketItem = 'glass' | 'cap' | 'label';
export const MARKET_ITEMS: Record<MarketItem, string> = { glass: 'زجاجة', cap: 'غطاء محكم', label: 'ملصق بالاسم والمكونات' };
/** Shops each player may buy from (alley shops), with their own prices: neither sees the other's offers. */
export const MARKET_SHOPS: { id: string; slot: Slot; name: string; x: number; z: number; offers: Partial<Record<MarketItem, number>> }[] = [
  { id: 'syrup', slot: 'p1', name: 'دكان الدبس', x: -16.95, z: -9.35, offers: { glass: 13 } },
  { id: 'dates', slot: 'p1', name: 'دكان التمور', x: -16.95, z: 1.35, offers: { cap: 4, label: 8 } },
  { id: 'packaging', slot: 'p2', name: 'دكان التغليف', x: 20.15, z: -3.35, offers: { glass: 9, cap: 6 } },
  { id: 'paste', slot: 'p2', name: 'دكان العجوة', x: 16.95, z: 9.95, offers: { label: 5 } },
];
export const MARKET_BUDGET = 20;
export const MARKET_MOTIFS = ['نقش القارة', 'قوس القصر', 'نخلة الواحة'] as const;
export interface MarketDuoState {
  spent: number;
  bought: Partial<Record<MarketItem, { by: Slot; shop: string; price: number }>>;
  pending?: { by: Slot; item: MarketItem; shop: string; price: number };
  motif: Partial<Record<Slot, number>>;
  mistakes: number;
  done: boolean;
}
export const newMarketDuo = (): MarketDuoState => ({ spent: 0, bought: {}, motif: {}, mistakes: 0, done: false });
const marketDone = (s: MarketDuoState) => !!(s.bought.glass && s.bought.cap && s.bought.label) && s.motif.p1 !== undefined && s.motif.p1 === s.motif.p2;

export function applyMarketAction(s: MarketDuoState, who: Slot, at: { x: number; z: number }, a: DuoAction):
  { state: MarketDuoState; event?: string; error?: string } {
  if (s.done) return { state: s, error: 'المرحلة انتهت.' };
  if (a.kind === 'buy') {
    const shop = MARKET_SHOPS.find(x => x.id === a.shop);
    const price = shop?.offers[a.item];
    if (!shop || price === undefined) return { state: s, error: 'هذا الدكان ما يبيع هالشي.' };
    if (shop.slot !== who) return { state: s, error: 'هذا دكان شريكك: هو اللي يشتري منه.' };
    if (dist(at, shop) > 2.6) return { state: s, error: `ادخل ${shop.name} أولًا.` };
    if (s.bought[a.item]) return { state: s, error: 'اشتريتوا هالقطعة.' };
    if (s.pending) return { state: s, error: 'فيه شراء ينتظر موافقة شريكك.' };
    if (s.spent + price > MARKET_BUDGET) return { state: { ...s, mistakes: s.mistakes + 1 }, event: `ما تكفي الميزانية (${MARKET_BUDGET} ريال). اسأل شريكك عن أسعار دكاكينه.` };
    // the bottle is the big purchase: both players must agree on it
    if (a.item === 'glass') return { state: { ...s, pending: { by: who, item: a.item, shop: shop.id, price } }, event: `طلب شراء ${MARKET_ITEMS.glass} بـ${price} ريال: شريكك لازم يوافق.` };
    return { state: { ...s, spent: s.spent + price, bought: { ...s.bought, [a.item]: { by: who, shop: shop.id, price } } }, event: `اشتريت ${MARKET_ITEMS[a.item]} بـ${price} ريال.` };
  }
  if (a.kind === 'approve' || a.kind === 'reject') {
    const p = s.pending;
    if (!p) return { state: s, error: 'ما فيه طلب ينتظر.' };
    if (p.by === who) return { state: s, error: 'الموافقة من شريكك، مو منك.' };
    if (a.kind === 'reject') return { state: { ...s, pending: undefined }, event: 'رفض شريكك الشراء. دوّروا عرض أرخص.' };
    if (s.spent + p.price > MARKET_BUDGET) return { state: { ...s, pending: undefined }, error: 'ما تكفي الميزانية.' };
    return { state: { ...s, pending: undefined, spent: s.spent + p.price, bought: { ...s.bought, [p.item]: { by: p.by, shop: p.shop, price: p.price } } }, event: `وافق شريكك: اشتريتوا ${MARKET_ITEMS[p.item]} بـ${p.price} ريال.` };
  }
  if (a.kind === 'motif') {
    const motif = { ...s.motif, [who]: a.motif };
    const next = { ...s, motif };
    const done = marketDone(next);
    const other = motif[who === 'p1' ? 'p2' : 'p1'];
    return { state: { ...next, done }, event: done ? 'هوية المنتج جاهزة: المواد مشتراة والنقش متفق عليه!' : other === undefined ? 'اخترت نقشك. بانتظار شريكك.' : other !== a.motif ? 'اخترتوا نقشين مختلفين: اتفقوا على واحد.' : 'اتفقتوا على النقش. كمّلوا شراء المواد.' };
  }
  return { state: s, error: 'غير متاح هنا.' };
}

/* ---------------- Level 5 duo: Jawatha Mosque (respectful: reading and reasoning only, outside the prayer hall) ---------------- */

/** Events earliest first (Saudipedia / Okaz). p1 holds cards 0 and 2, p2 holds 1 and 3; nobody sees the other's cards. */
export const JAWATHA_EVENTS = [
  'إسلام بني عبد القيس طوعًا',
  'بناء مسجد جواثا في السنة السابعة للهجرة',
  'تجديد المسجد سنة ١٢١٠هـ على يد الشيخ أحمد بن عمر آل ملا',
  'تطوير المسجد ضمن مشروع الأمير محمد بن سلمان لتطوير المساجد التاريخية',
] as const;
export const JAWATHA_CARDS: Record<Slot, number[]> = { p1: [0, 2], p2: [1, 3] };
export const JAWATHA_BOARD = { x: -0.6, z: 7.6 };
/** Each player reads one sign; the final question asks each about the sign only the partner read. */
export const JAWATHA_SIGNS: Record<Slot, { x: number; z: number; text: string }> = {
  p1: { x: -6.5, z: 5.2, text: 'بنى بنو عبد القيس، سكان الأحساء، مسجد جواثا في السنة السابعة للهجرة بعد أن أسلموا طوعًا.' },
  p2: { x: 6.8, z: 4.9, text: 'مسجد جواثا ثاني مسجد صُلّيت فيه صلاة الجمعة في الإسلام، بعد مسجد رسول الله ﷺ في المدينة المنورة.' },
};
export const JAWATHA_QUESTIONS: Record<Slot, { q: string; options: string[]; correct: number }> = {
  p1: { q: 'بعد أي مسجد صُلّيت الجمعة في جواثا؟', options: ['مسجد رسول الله ﷺ في المدينة المنورة', 'مسجد القبة في قصر إبراهيم', 'لا يوجد مسجد قبله'], correct: 0 },
  p2: { q: 'من بنى مسجد جواثا؟', options: ['العثمانيون', 'بنو عبد القيس، سكان الأحساء', 'تجار قدموا من البحر'], correct: 1 },
};
export interface JawathaDuoState { placed: (number | null)[]; timeline: boolean; lastCorrect?: number; answered: Partial<Record<Slot, boolean>>; mistakes: number; done: boolean }
export const newJawathaDuo = (): JawathaDuoState => ({ placed: [null, null, null, null], timeline: false, answered: {}, mistakes: 0, done: false });

export function applyJawathaAction(s: JawathaDuoState, who: Slot, at: { x: number; z: number }, a: DuoAction):
  { state: JawathaDuoState; event?: string; error?: string } {
  if (s.done) return { state: s, error: 'المرحلة انتهت.' };
  if (a.kind === 'place') {
    if (s.timeline) return { state: s, error: 'الخط الزمني مكتمل.' };
    if (!JAWATHA_CARDS[who].includes(a.card)) return { state: s, error: 'هذي البطاقة مع شريكك.' };
    if (dist(at, JAWATHA_BOARD) > 3) return { state: s, error: 'روح للوحة الخط الزمني عند المرشد.' };
    if (a.slot < 0 || a.slot > 3 || s.placed[a.slot] !== null) return { state: s, error: 'هذي الخانة مشغولة.' };
    if (s.placed.includes(a.card)) return { state: s, error: 'حطيت هالبطاقة.' };
    const placed = s.placed.map((v, i) => (i === a.slot ? a.card : v));
    if (placed.some(v => v === null)) return { state: { ...s, placed }, event: 'انحطت البطاقة على اللوحة.' };
    const correct = placed.filter((v, i) => v === i).length;
    if (correct === 4) return { state: { ...s, placed, timeline: true, lastCorrect: 4 }, event: 'الخط الزمني صحيح! الحين كل واحد يجاوب عن لوحة شريكه.' };
    return { state: { ...s, placed: [null, null, null, null], mistakes: s.mistakes + 1, lastCorrect: correct }, event: `${correct.toLocaleString('ar-SA')} من ٤ في مكانها الصحيح. رتبوا من جديد وتكلموا عن بطاقاتكم.` };
  }
  if (a.kind === 'answer') {
    if (!s.timeline) return { state: s, error: 'رتبوا الخط الزمني أولًا.' };
    if (s.answered[who]) return { state: s, error: 'جاوبت.' };
    if (a.choice !== JAWATHA_QUESTIONS[who].correct) return { state: { ...s, mistakes: s.mistakes + 1 }, event: 'الجواب مو صحيح. اسأل شريكك وش مكتوب في لوحته.' };
    const answered = { ...s.answered, [who]: true };
    const done = !!answered.p1 && !!answered.p2;
    return { state: { ...s, answered, done }, event: done ? 'جمعتوا الأدلة كلها: اكتملت قصة مسجد جواثا.' : 'جواب صحيح. بانتظار شريكك.' };
  }
  return { state: s, error: 'غير متاح هنا.' };
}

/* ---------------- Level 6 duo: Ain Al-Harrah ---------------- */

/** Each field is fed by two channels; a channel runs only when both its valves are open. A field needs exactly one running channel (two floods it). */
export const HARAH_FIELDS: Record<'A' | 'B' | 'C' | 'D', { name: string; feeds: [number, number][] }> = {
  A: { name: 'بستان النخيل', feeds: [[1, 4], [2, 5]] },
  B: { name: 'حقل الأرز', feeds: [[2, 6], [3, 4]] },
  C: { name: 'مزرعة اللومي', feeds: [[1, 6], [3, 5]] },
  D: { name: 'حوض البرسيم', feeds: [[1, 5], [2, 4]] },
};
/** p1 works valves 1–3 on the west bank, p2 valves 4–6 on the east bank. */
export const HARAH_VALVES: Record<number, { slot: Slot; x: number; z: number }> = {
  1: { slot: 'p1', x: -6, z: 3.5 }, 2: { slot: 'p1', x: -6, z: 5.5 }, 3: { slot: 'p1', x: -6, z: 7.5 },
  4: { slot: 'p2', x: 6.4, z: 3.5 }, 5: { slot: 'p2', x: 6.4, z: 5.5 }, 6: { slot: 'p2', x: 6.4, z: 7.5 },
};
export const HARAH_GATES: Record<Slot, { x: number; z: number }> = { p1: { x: -2, z: 2.8 }, p2: { x: 2, z: 2.8 } };
export const HARAH_STAGES: ('A' | 'B' | 'C' | 'D')[][] = [['A', 'B'], ['A', 'B', 'C', 'D']];
export interface HarahDuoState { valves: boolean[]; stage: number; press: Partial<Record<Slot, number>>; mistakes: number; done: boolean }
export const newHarahDuo = (): HarahDuoState => ({ valves: [false, false, false, false, false, false, false], stage: 0, press: {}, mistakes: 0, done: false });
export function harahFlow(valves: boolean[]): Record<'A' | 'B' | 'C' | 'D', number> {
  const out = {} as Record<'A' | 'B' | 'C' | 'D', number>;
  (Object.keys(HARAH_FIELDS) as ('A' | 'B' | 'C' | 'D')[]).forEach(f => { out[f] = HARAH_FIELDS[f].feeds.filter(([a, b]) => valves[a] && valves[b]).length; });
  return out;
}
export function applyHarahAction(s: HarahDuoState, who: Slot, at: { x: number; z: number }, a: DuoAction, now: number):
  { state: HarahDuoState; event?: string; error?: string } {
  if (s.done) return { state: s, error: 'المرحلة انتهت.' };
  if (a.kind === 'valve') {
    const v = HARAH_VALVES[a.valve];
    if (!v) return { state: s, error: 'بوابة غير معروفة.' };
    if (v.slot !== who) return { state: s, error: 'هذي بوابة شريكك على الضفة الثانية.' };
    if (dist(at, v) > 1.8) return { state: s, error: 'اقترب من البوابة.' };
    const valves = s.valves.map((x, i) => (i === a.valve ? !x : x));
    return { state: { ...s, valves, press: {} }, event: `${valves[a.valve] ? 'فتحت' : 'سكّرت'} البوابة ${a.valve.toLocaleString('ar-SA')}.` };
  }
  if (a.kind === 'release') {
    if (dist(at, HARAH_GATES[who]) > 1.6) return { state: s, error: 'قف عند بوابة العين حقتك.' };
    const press = { ...s.press, [who]: now }, other = press[who === 'p1' ? 'p2' : 'p1'];
    if (other === undefined || now - other > LIFT_WINDOW_MS) return { state: { ...s, press }, event: 'رفعت بوابة العين… شريكك لازم يرفع معك في نفس اللحظة.' };
    const flow = harahFlow(s.valves), need = HARAH_STAGES[s.stage];
    const flooded = need.filter(f => flow[f] > 1), dry = need.filter(f => flow[f] === 0);
    if (flooded.length || dry.length) {
      const msg = [flooded.length ? `غرق: ${flooded.map(f => HARAH_FIELDS[f].name).join('، ')}` : '', dry.length ? `عطشان: ${dry.map(f => HARAH_FIELDS[f].name).join('، ')}` : ''].filter(Boolean).join(' · ');
      return { state: { ...s, press: {}, mistakes: s.mistakes + 1 }, event: `جرى الماء: ${msg}. عدّلوا البوابات.` };
    }
    const stage = s.stage + 1, done = stage >= HARAH_STAGES.length;
    return { state: { ...s, press: {}, stage: done ? s.stage : stage, done }, event: done ? 'وصل الماء للحقول الأربعة بالتساوي!' : 'ارتوى البستان وحقل الأرز. الحين وزّعوا الماء على الحقول الأربعة.' };
  }
  return { state: s, error: 'غير متاح هنا.' };
}

/* ---------------- Messages ---------------- */

export type ClientMsg =
  | { t: 'hello'; token?: string; name: string; hero?: string; outfit?: string }
  | { t: 'ready'; ready: boolean }
  | { t: 'start' }
  | { t: 'pos'; x: number; z: number; yaw: number; moving: boolean }
  | { t: 'act'; a: DuoAction }
  | { t: 'lobby' }
  | { t: 'stage'; stage: DuoStage };

export interface RoomView { code: string; phase: 'lobby' | 'play'; stage: DuoStage; players: PlayerView[]; oasis: OasisDuoState; qarah: QarahDuoState; palace: PalaceDuoState; market: MarketDuoState; jawatha: JawathaDuoState; harah: HarahDuoState;
  /** your own valves only (the partner's are hidden) */
  harahMine?: number[];
  /** how many channels reach each field right now */
  harahFlow?: Record<'A' | 'B' | 'C' | 'D', number>;
  /** your own whisper from the guide */
  palaceClue?: string;
  /** only the symbols on YOUR wall (the server never sends the full code before the end) */
  qarahWall?: number[] | null }
export type ServerMsg =
  | { t: 'welcome'; you: Slot; token: string; room: RoomView }
  | { t: 'room'; room: RoomView }
  | { t: 'pos'; slot: Slot; x: number; z: number; yaw: number; moving: boolean }
  | { t: 'event'; text: string; by: Slot }
  | { t: 'error'; text: string; code?: 'full' | 'bad' | 'rate' };

const num = (v: unknown, lo: number, hi: number) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
const str = (v: unknown, max: number) => typeof v === 'string' && v.length <= max;

/** Validates an incoming message; anything malformed or out of range is rejected. */
export function parseClientMsg(raw: string): ClientMsg | null {
  if (raw.length > 512) return null;
  let m: unknown;
  try { m = JSON.parse(raw); } catch { return null; }
  if (!m || typeof m !== 'object') return null;
  const o = m as Record<string, unknown>;
  switch (o.t) {
    case 'hello': return str(o.name, 24) && (o.token === undefined || str(o.token, 64)) ? { t: 'hello', name: (o.name as string).trim() || 'لاعب', token: o.token as string | undefined,
      hero: o.hero === 'girl' ? 'girl' : 'saud', outfit: typeof o.outfit === 'string' && /^(stage|ghutra|shemagh|bisht|abaya|abayaGold)$/.test(o.outfit) ? o.outfit : undefined } : null;
    case 'ready': return typeof o.ready === 'boolean' ? { t: 'ready', ready: o.ready } : null;
    case 'start': return { t: 'start' };
    case 'lobby': return { t: 'lobby' };
    case 'stage': return o.stage === 'oasis' || o.stage === 'qarah' || o.stage === 'palace' || o.stage === 'market' || o.stage === 'jawatha' || o.stage === 'harah' ? { t: 'stage', stage: o.stage } : null;
    case 'pos': return num(o.x, -60, 60) && num(o.z, -60, 60) && num(o.yaw, -100, 100) && typeof o.moving === 'boolean' ? { t: 'pos', x: o.x as number, z: o.z as number, yaw: o.yaw as number, moving: o.moving } : null;
    case 'act': {
      const a = o.a as Record<string, unknown> | undefined;
      if (!a || typeof a !== 'object') return null;
      if (a.kind === 'pick' && str(a.bunch, 8)) return { t: 'act', a: { kind: 'pick', bunch: a.bunch as string } };
      if (a.kind === 'sort' && str(a.bunch, 8) && (a.bin === 'tamr' || a.bin === 'fresh' || a.bin === 'reject')) return { t: 'act', a: { kind: 'sort', bunch: a.bunch as string, bin: a.bin } };
      if (a.kind === 'lift') return { t: 'act', a: { kind: 'lift' } };
      if (a.kind === 'buy' && (a.item === 'glass' || a.item === 'cap' || a.item === 'label') && str(a.shop, 12)) return { t: 'act', a: { kind: 'buy', item: a.item, shop: a.shop as string } };
      if (a.kind === 'approve') return { t: 'act', a: { kind: 'approve' } };
      if (a.kind === 'reject') return { t: 'act', a: { kind: 'reject' } };
      if (a.kind === 'motif' && Number.isInteger(a.motif) && (a.motif as number) >= 0 && (a.motif as number) < 3) return { t: 'act', a: { kind: 'motif', motif: a.motif as number } };
      if (a.kind === 'place' && Number.isInteger(a.card) && Number.isInteger(a.slot)) return { t: 'act', a: { kind: 'place', card: a.card as number, slot: a.slot as number } };
      if (a.kind === 'answer' && Number.isInteger(a.choice)) return { t: 'act', a: { kind: 'answer', choice: a.choice as number } };
      if (a.kind === 'valve' && Number.isInteger(a.valve)) return { t: 'act', a: { kind: 'valve', valve: a.valve as number } };
      if (a.kind === 'release') return { t: 'act', a: { kind: 'release' } };
      if (a.kind === 'mark' && str(a.place, 12)) return { t: 'act', a: { kind: 'mark', place: a.place as string } };
      if (a.kind === 'lever') return { t: 'act', a: { kind: 'lever' } };
      if (a.kind === 'press') return { t: 'act', a: { kind: 'press' } };
      if (a.kind === 'code' && Array.isArray(a.symbols) && a.symbols.length === 2 && a.symbols.every(v => Number.isInteger(v) && v >= 0 && v < 6)) return { t: 'act', a: { kind: 'code', symbols: a.symbols as number[] } };
      return null;
    }
    default: return null;
  }
}
