import { ImageSourcePropType } from 'react-native';

export type StageId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;
export type StageKey = 'oasis' | 'qarah' | 'palace' | 'market' | 'uqair' | 'factory' | 'exhibition' | 'jawatha' | 'harah' | 'farms' | 'asfar';

export interface StageInfo {
  id: StageId;
  key: StageKey;
  name: string;
  short: string;
  route: string;
  image: ImageSourcePropType | null;
  mapImage: ImageSourcePropType | null;
  intro: string;
  goal: string;
  contribution: string;
}

/** Premium illustrated environments (backgrounds only; characters and objects are native). */
export const SCENES: Record<StageKey, ImageSourcePropType | null> = {
  oasis: require('@/assets/images/stage-renders/oasis.jpg'),
  qarah: require('@/assets/images/stage-renders/qarah.jpg'),
  palace: require('@/assets/images/stage-renders/palace.jpg'),
  market: require('@/assets/images/stage-renders/market.jpg'),
  uqair: null,
  factory: require('@/assets/images/stage-renders/factory.jpg'),
  exhibition: require('@/assets/images/stage-renders/exhibition.jpg'),
  jawatha: require('@/assets/images/stage-renders/jawatha.jpg'),
  harah: require('@/assets/images/stage-renders/harah.jpg'),
  farms: require('@/assets/images/stage-renders/farms.jpg'),
  asfar: require('@/assets/images/stage-renders/asfar.jpg'),
};

/** Independent landscape captures from the matching playable 3D scenes, framed for the map cards. */
export const MAP_SCENES: Record<StageKey, ImageSourcePropType | null> = {
  oasis: require('@/assets/images/map-renders/oasis.jpg'),
  qarah: require('@/assets/images/map-renders/qarah.jpg'),
  palace: require('@/assets/images/map-renders/palace.jpg'),
  market: require('@/assets/images/map-renders/market.jpg'),
  uqair: require('@/assets/images/map-renders/uqair.jpg'),
  factory: require('@/assets/images/map-renders/factory.jpg'),
  exhibition: require('@/assets/images/map-renders/exhibition.jpg'),
  jawatha: require('@/assets/images/map-renders/jawatha.jpg'),
  harah: require('@/assets/images/map-renders/harah.jpg'),
  farms: require('@/assets/images/map-renders/farms.jpg'),
  asfar: require('@/assets/images/map-renders/asfar.jpg'),
};

export const STAGES: StageInfo[] = [
  {
    id: 1, key: 'oasis', name: 'واحة الأحساء', short: 'حصاد التمور', route: '/stage/oasis', image: SCENES.oasis, mapImage: MAP_SCENES.oasis,
    intro: 'هذي واحتنا! التمر اللي نقطفه اليوم هو المادة الخام لمنتج المعرض، فخلنا ننتقي الأفضل.',
    goal: 'امشِ بعصا التحكم نحو نخيل الخلاص، وتفحّص العذوق واجمع ستة مناسبة للدبس. اكتشاف الكنار وبحيرة الأصفر أنشطة اختيارية.',
    contribution: 'المادة الخام: تمور ناضجة',
  },
  {
    id: 2, key: 'qarah', name: 'جبل القارة', short: 'نقش الصخر', route: '/stage/qarah', image: SCENES.qarah, mapImage: MAP_SCENES.qarah,
    intro: 'الصخور هنا نحتتها الرياح عبر الزمن. أحس إن فيه نقش مخفي يصلح لهوية منتجنا!',
    goal: 'استكشف الممرات الصخرية، وحل ثلاثة ألغاز بيئية لتكشف نقش الصخر: العنصر الأول لهوية المنتج.',
    contribution: 'عنصر التصميم الأول: نقش الصخر',
  },
  {
    id: 3, key: 'palace', name: 'قصر إبراهيم الأثري', short: 'اتبع المرشد', route: '/stage/palace', image: SCENES.palace, mapImage: MAP_SCENES.palace,
    intro: 'أنا نخول، ووصلنا إلى قصر إبراهيم! الجد ينتظرنا لجولة بين الفناء والأروقة. شوف القبة البيضاء والمئذنة والأقواس!',
    goal: 'حرّك شخصيتك بعصا التحكم، واتبع المرشد عبر ثلاث محطات داخل القصر لتكتشف نقش القوس.',
    contribution: 'عنصر التصميم الثاني: نقش القوس',
  },
  {
    id: 4, key: 'market', name: 'سوق القيصرية', short: 'هوية المنتج', route: '/stage/market', image: SCENES.market, mapImage: MAP_SCENES.market,
    intro: 'سوق القيصرية مليان منتجات تمر. خلنا نفهم الفرق بينها ونختار عبوة تناسب الدبس.',
    goal: 'زر أكشاك التمر والعجينة والدبس ودكان البشوت. تفحّص التطريز واحفظ إلهامًا للهوية، ثم اختر حاوية محكمة للدبس ونقوش رحلتك.',
    contribution: 'عبوة زجاجية ونقوش الرحلة وإلهام التطريز',
  },
  {
    id: 8, key: 'jawatha', name: 'مسجد جواثا', short: 'ثاني جمعة في الإسلام', route: '/stage/jawatha', image: SCENES.jawatha, mapImage: MAP_SCENES.jawatha,
    intro: 'وصلنا مسجد جواثا، من أقدم المساجد في الجزيرة العربية. المرشد بيعرّفنا عليه، فخلنا نمشي بهدوء ونحترم المكان.',
    goal: 'قابل المرشد، واقرأ لوحات المعلومات الثلاث حول المسجد، ثم رتّب أحداث تاريخه بالتسلسل الصحيح.',
    contribution: 'ختم مسجد جواثا',
  },
  {
    id: 9, key: 'harah', name: 'عين الحارة', short: 'عيون الأحساء', route: '/stage/harah', image: SCENES.harah, mapImage: MAP_SCENES.harah,
    intro: 'هذي عين الحارة في المبرز! العيون هي اللي سقت نخيل الأحساء من زمان. الفلاح بيعلّمنا كيف يوصل الماء للنخل.',
    goal: 'قابل الفلاح، واكتشف معلومتين عن العين وأنهارها، ثم افتح بوابات الري بالترتيب لتسقي مجموعات النخل الثلاث.',
    contribution: 'ختم عين الحارة',
  },
  {
    id: 10, key: 'farms', name: 'مزارع الأحساء', short: 'الورد واللومي والأرز', route: '/stage/farms', image: SCENES.farms, mapImage: MAP_SCENES.farms,
    intro: 'ماء العين يوصل للمزارع! هنا ما نشوف بس نخل: الورد الحساوي واللومي الحساوي والأرز الحساوي. الفلاح بيعرّفنا عليها، وناخذ للمعرض باقة ورد.',
    goal: 'سلّم على الفلاح، ثم اقطف الورد الحساوي المتفتّح، واجمع اللومي الأخضر، واكتشف حقل الأرز وركن الجميد.',
    contribution: 'ختم مزارع الأحساء',
  },
  {
    id: 11, key: 'asfar', name: 'بحيرة الأصفر', short: 'محمية الطيور المهاجرة', route: '/stage/asfar', image: SCENES.asfar, mapImage: MAP_SCENES.asfar,
    intro: 'وصلنا بحيرة الأصفر شرق الواحة! هنا تتجمع مياه الواحة بين الكثبان، وتنزل فيها الطيور المهاجرة في الشتاء. والمرشد البيئي بيعطينا منظار.',
    goal: 'قابل المرشد البيئي، واقرأ لوحة المحمية ولوحة الماء، ثم امشِ إلى شاطئ البحيرة وارصد الطيور بالمنظار.',
    contribution: 'ختم بحيرة الأصفر',
  },
  {
    id: 5, key: 'factory', name: 'مصنع التمور بالأحساء', short: 'خمس محطات', route: '/stage/factory', image: SCENES.factory, mapImage: MAP_SCENES.factory,
    intro: 'جمعنا التمر والتصميم والعبوة وحكاية الأحساء. الحين يتحول تمر الواحة إلى دبس لمعرضنا! خمس محطات، وكل خطوة دقيقة ترفع جودته.',
    goal: 'مرّ بالفرز والغسيل، ثم الاستخلاص، ثم الترشيح، ثم التركيز بإيقاف المؤشر في المنطقة المستهدفة، ثم الفحص والتعبئة.',
    contribution: 'المنتج النهائي: دبس التمر',
  },
  {
    id: 7, key: 'uqair', name: 'ميناء العقير', short: 'ميناء الأحساء التاريخي', route: '/stage/uqair', image: SCENES.uqair, mapImage: MAP_SCENES.uqair,
    intro: 'دبسنا جاهز! وصلنا ميناء العقير، والنوخذة بيبحر بعيّنات منه لتاجر في الهند ونعزمه على معرضنا.',
    goal: 'قابل النوخذة، واكتشف مبنى الجمارك والخان والفرضة. اجمع ثلاثة صناديق دبس، رتّب الشحنة، وحمّلها على المركب ثم عُد إليه.',
    contribution: 'ختم ميناء العقير التجاري',
  },
  {
    id: 6, key: 'exhibition', name: 'معرض التمور', short: 'جناح هجر', route: '/festival', image: SCENES.exhibition, mapImage: MAP_SCENES.exhibition,
    intro: 'جاء يوم الافتتاح! كل اللي جمعناه في الرحلة ينتظرنا في جناح هجر، والزوار والتاجر اللي قابلناه في العقير متحمسين.',
    goal: 'ابحث عن جناح هجر، اختر تخطيط الجناح، رتّب العرض وضع زجاجة الدبس، ثم قدّم المنتج لثلاثة زوار.',
    contribution: 'عرض المنتج للزوار',
  },
];

/** Display and progression order. IDs 5 and 6 stay attached to existing saves. */
export const STAGE_ORDER: StageId[] = STAGES.map(stage => stage.id);
export function stageNumber(id: number): number {
  const index = STAGE_ORDER.indexOf(id as StageId);
  return index < 0 ? 0 : index + 1;
}
export function previousStageId(id: number): StageId | undefined {
  const index = STAGE_ORDER.indexOf(id as StageId);
  return index > 0 ? STAGE_ORDER[index - 1] : undefined;
}
export function nextStageId(id: number): StageId | undefined {
  const index = STAGE_ORDER.indexOf(id as StageId);
  return index >= 0 ? STAGE_ORDER[index + 1] : undefined;
}

export const POINTS_PER_STAGE = 100;

export const OASIS_FACT =
  'واحة الأحساء من أكبر واحات النخيل في العالم، وأدرجتها منظمة اليونسكو في قائمة التراث العالمي عام ٢٠١٨م.';

export interface QuizOption {
  text: string;
  icon: string;
}
export interface QuizQuestion {
  id: string;
  question: string;
  options: QuizOption[];
  correct: number;
  explain: string;
  hint: string;
}

export const QUIZ: QuizQuestion[] = [
  {
    id: 'oasis',
    question: 'لماذا تعد الأحساء مشهدًا ثقافيًا، لا مجرد مجموعة نخيل؟',
    options: [
      { text: 'لأن قيمتها تقتصر على عدد النخيل', icon: 'palm-tree' },
      { text: 'لترابط الزراعة والمياه والعمران عبر الزمن', icon: 'water' },
      { text: 'لأنها بساتين طبيعية لم يتدخل فيها الإنسان', icon: 'tree' },
    ],
    correct: 1,
    explain: 'تصف اليونسكو الواحة بأنها مشهد ثقافي متطور؛ تضم بساتين وقنوات وعيونًا وآبارًا ومباني تاريخية، وتشهد على تفاعل الإنسان والبيئة.',
    hint: 'فكر في علاقة المزارع بالماء والقرى المحيطة.',
  },
  {
    id: 'qarah',
    question: 'أي مقارنة تميز جبل القارة عن قصر إبراهيم؟',
    options: [
      { text: 'الجبل تحصين مبني، والقصر تكوين طبيعي', icon: 'wall' },
      { text: 'كلاهما مبنى شيده الحرفيون من الصفر', icon: 'hammer' },
      { text: 'الجبل تكوين طبيعي، والقصر عمارة بناها الإنسان', icon: 'image-filter-hdr' },
    ],
    correct: 2,
    explain: 'جبل القارة معلم طبيعي بتكويناته الصخرية وكهوفه، بينما قصر إبراهيم معلم معماري يضم المسجد والتحصينات.',
    hint: 'قارن بين أصل الصخور ووظيفة الأسوار.',
  },
  {
    id: 'unesco',
    question: 'أي وصف أدق لتسجيل واحة الأحساء لدى اليونسكو عام ٢٠١٨م؟',
    options: [
      { text: 'مشهد ثقافي متطور يضم مواقع متعددة', icon: 'bank' },
      { text: 'تسجيل كل أراضي المحافظة ضمن موقع واحد', icon: 'map' },
      { text: 'تسجيل النخيل فقط دون المباني وقنوات الماء', icon: 'palm-tree' },
    ],
    correct: 0,
    explain: 'الموقع المسجل تراث ثقافي تسلسلي من ١٢ مكونًا، ولا يساوي كامل الحدود الإدارية لمحافظة الأحساء.',
    hint: 'ميّز بين حدود موقع التراث وحدود المحافظة.',
  },
  {
    id: 'palace',
    question: 'كيف يجمع قصر إبراهيم بين العمارة الدينية والعسكرية؟',
    options: [
      { text: 'الأقواس للري، والأبراج لتخزين التمر فقط', icon: 'water' },
      { text: 'المسجد وقبته للعبادة، والأسوار والأبراج للحماية', icon: 'bank' },
      { text: 'القبة للمراقبة، والمسجد لتحصين السور فقط', icon: 'tower-beach' },
    ],
    correct: 1,
    explain: 'يجمع القصر بين المسجد ذي القبة والأقواس، والتحصينات المتمثلة في الأسوار والأبراج؛ وتختلف وظيفة كل عنصر.',
    hint: 'اربط شكل كل عنصر بوظيفته، لا بلونه.',
  },
  {
    id: 'craft',
    question: 'أي زوج يربط حرفة أحسائية بمادتها المناسبة؟',
    options: [
      { text: 'الخوص بالطين، والفخار بسعف النخيل', icon: 'basket' },
      { text: 'الخوص بالأخشاب المنقوشة، والفخار بالسعف', icon: 'hammer' },
      { text: 'الخوص بسعف النخيل، والفخار بالطين', icon: 'palm-tree' },
    ],
    correct: 2,
    explain: 'يُجدل الخوص من سعف النخيل، بينما يُشكّل الفخار من الطين. وتستمد الحرف التقليدية موادها من البيئة المحلية.',
    hint: 'تخيل المادة المرنة التي يمكن جدلها في سلة.',
  },
  {
    id: 'water',
    question: 'أي تفسير يربط عيون الماء باستقرار الزراعة في الواحة؟',
    options: [
      { text: 'تنقل القنوات الماء إلى المزارع فتساعد على استمرار الزراعة', icon: 'water' },
      { text: 'تقوم الأسوار وحدها بري النخيل دون قنوات', icon: 'wall' },
      { text: 'الماء مهم للسوق فقط ولا علاقة له بالبساتين', icon: 'store' },
    ],
    correct: 0,
    explain: 'وفرة الماء وشبكات الري من عناصر الواحة الأساسية؛ تصل القنوات بين موارد الماء والمناطق الزراعية وتدعم الاستقرار.',
    hint: 'فكر كيف يصل الماء من العين إلى النخيل.',
  },
];

export type HeritageKey = 'dome' | 'arches' | 'tower';
export const HERITAGE_CARDS: { key: HeritageKey; name: string }[] = [
  { key: 'dome', name: 'القبة' },
  { key: 'arches', name: 'الأقواس' },
  { key: 'tower', name: 'السور والأبراج' },
];
export const HERITAGE_DESCRIPTIONS: { key: HeritageKey; text: string }[] = [
  { key: 'tower', text: 'جدران سميكة وأبراج مرتفعة تحيط بالقصر للحماية والمراقبة.' },
  { key: 'dome', text: 'سقف دائري مرتفع يميّز مسجد القصر ويُرى من بعيد.' },
  { key: 'arches', text: 'ممرات مقوّسة متتالية تمنح الظل وتزيّن الفناء.' },
];
export const PALACE_DESCRIPTION =
  'قصر إبراهيم معلم تاريخي في مدينة الهفوف بالأحساء، يتميّز بأسواره وأبراجه ومسجده ذي القبة.';

export type ProductKey = 'syrup' | 'paste';
export const PRODUCTS: Record<ProductKey, { name: string; desc: string; steps: string[] }> = {
  syrup: {
    name: 'دبس التمر',
    desc: 'سائل حلو داكن يُستخلص من التمر',
    steps: [
      'فرز التمور وتنظيفها',
      'نقع التمور في ماء دافئ',
      'تصفية العصير من الألياف',
      'تركيز العصير بالتسخين حتى يثخن',
      'تعبئة الدبس في عبوات نظيفة',
    ],
  },
  paste: {
    name: 'عجينة التمر',
    desc: 'عجينة طرية تُستخدم في المعمول والحلويات',
    steps: [
      'فرز التمور وتنظيفها',
      'إزالة النوى من التمور',
      'فرم التمور فرمًا ناعمًا',
      'عجن التمر حتى يتماسك',
      'تعبئة العجينة في عبوات نظيفة',
    ],
  },
};
// initial shuffled order (indices into steps) — never already solved
export const SHUFFLE = [2, 0, 4, 1, 3];

export type PackageKey = 'khoos' | 'clay' | 'door';
export const PACKAGES: { key: PackageKey; name: string; desc: string }[] = [
  { key: 'khoos', name: 'سلة الخوص', desc: 'مستوحاة من سعف النخيل المجدول' },
  { key: 'clay', name: 'الجرّة الفخارية', desc: 'مستوحاة من فخار الأحساء' },
  { key: 'door', name: 'علبة النقوش', desc: 'مستوحاة من الأبواب الخشبية المزخرفة' },
];
