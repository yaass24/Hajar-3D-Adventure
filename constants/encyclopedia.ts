// موسوعة هجر — verified educational content. Every entry carries its source; nothing here is invented.
// level 1 = essential (unlocked when the stage is completed), level 2 = optional ("هل تعلم؟" with Nakhool).
// status: 'official' = UNESCO, Saudipedia (Ministry of Media), hadith collections; 'press' = Saudi press reporting.

export type EncyCategory =
  | 'landmarks' | 'history' | 'architecture' | 'palms' | 'water' | 'agriculture'
  | 'crafts' | 'clothing' | 'food' | 'trade' | 'dialect' | 'nature';

export const ENCY_CATEGORIES: { key: EncyCategory; name: string }[] = [
  { key: 'landmarks', name: 'معالم الأحساء' }, { key: 'history', name: 'تاريخ الأحساء' },
  { key: 'architecture', name: 'العمارة' }, { key: 'palms', name: 'النخيل والتمور' },
  { key: 'water', name: 'العيون والمياه' }, { key: 'agriculture', name: 'الزراعة' },
  { key: 'crafts', name: 'الحرف التقليدية' }, { key: 'clothing', name: 'الأزياء الشعبية' },
  { key: 'food', name: 'الأكلات الشعبية' }, { key: 'trade', name: 'التجارة والصناعة' },
  { key: 'dialect', name: 'اللهجة الأحسائية' }, { key: 'nature', name: 'الطبيعة والبيئة' },
];

export type EncyLandmark = 'oasis' | 'qarah' | 'palace' | 'market' | 'jawatha' | 'harah' | 'farms' | 'factory' | 'uqair' | 'lake';
export type EncyCharacter = 'nakhool' | 'grandfather' | 'farmer' | 'guide' | 'craftsman' | 'nokhatha' | 'merchant' | 'tailor' | 'worker';

export type EncyEntry = {
  id: string; title: string; short: string; detail?: string;
  category: EncyCategory; landmark: EncyLandmark; character: EncyCharacter; level: 1 | 2;
  source: { name: string; url: string }; status: 'official' | 'press';
};

const UNESCO_DECISION = { name: 'اليونسكو — قرار 42 COM 8B.16', url: 'https://whc.unesco.org/en/decisions/?id_decision=7129' };
const ICOMOS = { name: 'اليونسكو — تقييم إيكوموس لواحة الأحساء', url: 'https://whc.unesco.org/document/168727' };
const SP_QARAH = { name: 'سعوديبيديا — جبل القارة', url: 'https://saudipedia.com/article/10819/' };
const SP_PALACE = { name: 'سعوديبيديا — قصر إبراهيم الأثري', url: 'https://saudipedia.com/قصر-إبراهيم-الأثري' };
const SP_QUBBA = { name: 'سعوديبيديا — مسجد القبة بالأحساء', url: 'https://saudipedia.com/مسجد-القبة-بالأحساء' };
const SP_SOUQ = { name: 'سعوديبيديا — سوق القيصرية التاريخي', url: 'https://saudipedia.com/ar/%D8%B3%D9%88%D9%82-%D8%A7%D9%84%D9%82%D9%8A%D8%B5%D8%B1%D9%8A%D8%A9-%D8%A7%D9%84%D8%AA%D8%A7%D8%B1%D9%8A%D8%AE%D9%8A' };
const SP_UQAIR = { name: 'سعوديبيديا — ميناء العقير التاريخي', url: 'https://saudipedia.com/%D9%85%D9%8A%D9%86%D8%A7%D8%A1-%D8%A7%D9%84%D8%B9%D9%82%D9%8A%D8%B1-%D8%A7%D9%84%D8%AA%D8%A7%D8%B1%D9%8A%D8%AE%D9%8A' };
const FAO_DATES = { name: 'منظمة الأغذية والزراعة (فاو) — ثمار النخيل: فسلجتها، جنيها، تداولها', url: 'https://iraqi-datepalms.net/wp-content/uploads/2018/11/ثمار-النخيل-فسلجتها،-جنيها،-تداولها-و-.....pdf' };
const TIKRIT_DATES = { name: 'جامعة تكريت — كلية الزراعة: مراحل نضوج ثمرة التمر', url: 'https://cagr.tu.edu.iq/images/mohadharat/uloom%20aghthya/ahmd%20mhsn/mnwt/tmwr%20mly%201.pdf' };
const BUKHARI = { name: 'صحيح البخاري 892 — الدرر السنية', url: 'https://dorar.net/hadith/sharh/10872' };

export const ENCYCLOPEDIA: EncyEntry[] = [
  { id: 'oasis-date-stages', title: 'مراحل نضج التمر الخمس', short: 'تمر ثمرة النخلة بخمس مراحل: الحبابوك ثم الكمري (الجمري) ثم الخلال ثم الرطب ثم التمر.',
    detail: 'الكمري أخضر قاسٍ، والخلال يتلوّن بالأصفر أو الأحمر ويبقى صلبًا، والرطب يلين ويغمق، والتمر أجفّ وأغمق ويتحمل الخزن.',
    category: 'palms', landmark: 'oasis', character: 'farmer', level: 1, source: FAO_DATES, status: 'official' },
  { id: 'oasis-tamr-storage', title: 'لماذا نقطف في مرحلة التمر للتصنيع؟', short: 'مرحلة التمر هي آخر مراحل الثمرة، وتمرها قابل للخزن والتصنيع، بينما الرطب طري ويُؤكل طازجًا.',
    category: 'palms', landmark: 'oasis', character: 'farmer', level: 1, source: TIKRIT_DATES, status: 'official' },
  // — Al-Ahsa Oasis —
  { id: 'oasis-unesco', title: 'الأحساء في قائمة التراث العالمي', short: 'أدرجت اليونسكو واحة الأحساء في قائمة التراث العالمي عام 2018 بوصفها «منظرًا ثقافيًا آخذًا بالتطور».',
    category: 'landmarks', landmark: 'oasis', character: 'grandfather', level: 1, source: UNESCO_DECISION, status: 'official' },
  { id: 'oasis-largest', title: 'أكبر واحة في العالم', short: 'تضم الواحة أكثر من 2.5 مليون نخلة، وتصفها اليونسكو بأنها أكبر واحة في العالم.',
    category: 'palms', landmark: 'oasis', character: 'farmer', level: 1, source: UNESCO_DECISION, status: 'official' },
  { id: 'oasis-canals', title: 'قنوات الري المكشوفة', short: 'يتوزع ماء العيون على البساتين عبر شبكة من القنوات المكشوفة، وهي من عناصر المنظر الثقافي للواحة.',
    category: 'water', landmark: 'oasis', character: 'farmer', level: 1, source: UNESCO_DECISION, status: 'official' },
  { id: 'oasis-12-parts', title: 'اثنا عشر موقعًا', short: 'يتكوّن موقع التراث العالمي من 12 جزءًا، منها الواحة الشرقية وقصر إبراهيم وسوق القيصرية ومسجد جواثا وبحيرة الأصفر.',
    category: 'landmarks', landmark: 'oasis', character: 'nakhool', level: 2, source: ICOMOS, status: 'official' },
  { id: 'oasis-neolithic', title: 'استيطان منذ العصر الحجري', short: 'تمثل الواحة آثار استيطان بشري مستمر في منطقة الخليج من العصر الحجري الحديث حتى اليوم.',
    category: 'history', landmark: 'oasis', character: 'grandfather', level: 2, source: UNESCO_DECISION, status: 'official' },
  { id: 'oasis-hajar-name', title: 'اسم «هجر»', short: 'عُرفت الأحساء منذ أقدم العصور باسم «هَجَر»، وورد الاسم في النقوش القديمة وكتب المؤرخين والرحالة.',
    category: 'history', landmark: 'oasis', character: 'grandfather', level: 2, source: { name: 'صحيفة الوطن', url: 'https://www.alwatan.com.sa/article/1171952' }, status: 'press' },

  // — Jabal Al-Qarah —
  { id: 'qarah-location', title: 'موقع جبل القارة', short: 'يقع جبل القارة وسط واحة الأحساء، على بعد نحو 15 كم شرق مدينة الهفوف.',
    category: 'landmarks', landmark: 'qarah', character: 'grandfather', level: 1, source: SP_QARAH, status: 'official' },
  { id: 'qarah-caves', title: 'مغارات باردة صيفًا', short: 'في الجبل 12 مغارة، وتبقى حرارتها في حدود 20 درجة مئوية حتى حين تتجاوز الحرارة خارجها 40 درجة.',
    category: 'nature', landmark: 'qarah', character: 'nakhool', level: 1, source: SP_QARAH, status: 'official' },
  { id: 'qarah-base', title: 'قاعدة واسعة', short: 'تمتد قاعدة الجبل على مساحة نحو 14 كم²، ويرتفع 210 م فوق سطح البحر.',
    category: 'nature', landmark: 'qarah', character: 'nakhool', level: 1, source: SP_QARAH, status: 'official' },
  { id: 'qarah-rock', title: 'صخور رسوبية', short: 'يتكوّن الجبل من صخور رسوبية تميل إلى اللون الأحمر.',
    category: 'nature', landmark: 'qarah', character: 'nakhool', level: 1, source: { name: 'مجلة سيدتي', url: 'https://www.sayidaty.net/node/825811' }, status: 'press' },
  { id: 'qarah-name', title: 'معنى «القارة»', short: 'القارة في اللغة هي الجبل الصغير المنقطع عن الجبال، ويُسمى أيضًا «الشبعان» لأن النخيل يطوّقه من كل جانب.',
    category: 'dialect', landmark: 'qarah', character: 'grandfather', level: 2, source: { name: 'صحيفة الاقتصادية', url: 'https://www.aleqt.com/2017/10/19/article_1269631.html' }, status: 'press' },
  { id: 'qarah-villages', title: 'قرى حول الجبل', short: 'يطل الجبل على قرى القارة والدالوة والتهيمية والتويثير، ومن قرية القارة أخذ اسمه.',
    category: 'landmarks', landmark: 'qarah', character: 'grandfather', level: 2, source: { name: 'مجلة سيدتي', url: 'https://www.sayidaty.net/node/825811' }, status: 'press' },
  { id: 'qarah-unesco', title: 'جزء من الواحة الشرقية', short: 'يقع جبل القارة ضمن «الواحة الشرقية»، أحد الأجزاء الاثني عشر لموقع التراث العالمي.',
    category: 'landmarks', landmark: 'qarah', character: 'nakhool', level: 2, source: ICOMOS, status: 'official' },

  // — Ibrahim Palace —
  { id: 'palace-location', title: 'قصر في حي الكوت', short: 'يقع قصر إبراهيم في حي الكوت بمدينة الهفوف على مساحة 16,900 م².',
    category: 'landmarks', landmark: 'palace', character: 'guide', level: 1, source: SP_PALACE, status: 'official' },
  { id: 'palace-materials', title: 'مواد البناء', short: 'بُنيت جدران القصر من الطين المخلوط بالقش، والأسقف من جذوع النخيل وخشب الشندل والحجارة.',
    category: 'architecture', landmark: 'palace', character: 'guide', level: 1, source: SP_PALACE, status: 'official' },
  { id: 'palace-qubba', title: 'مسجد القبة', short: 'استغرق بناء مسجد القبة داخل أسوار القصر نحو خمس سنوات، من 974هـ/1566م إلى 979هـ/1571م.',
    category: 'architecture', landmark: 'palace', character: 'guide', level: 1, source: SP_QUBBA, status: 'official' },
  { id: 'palace-parts', title: 'ما في داخل القصر', short: 'يضم القصر مبنى الديوان ومسجدًا ذا قبة وحمّامًا تركيًا، وهو أبرز تراث عمراني من الفترة العثمانية في الهفوف.',
    category: 'architecture', landmark: 'palace', character: 'guide', level: 1, source: ICOMOS, status: 'official' },
  { id: 'palace-1913', title: 'عام 1913', short: 'استعاد الملك عبدالعزيز الأحساء ضمن أجزاء الدولة السعودية عام 1331هـ/1913م.',
    category: 'history', landmark: 'palace', character: 'grandfather', level: 2, source: SP_PALACE, status: 'official' },
  { id: 'palace-name', title: 'سبب التسمية', short: 'يُنسب القصر إلى إبراهيم بن عفيصان، الذي عيّنه الإمام سعود بن عبدالعزيز حاكمًا على الأحساء في الدولة السعودية الأولى.',
    category: 'history', landmark: 'palace', character: 'grandfather', level: 2, source: { name: 'صحيفة الوطن', url: 'https://www.alwatan.com.sa/article/1171952' }, status: 'press' },

  // — Al-Qaisariya Souq —
  { id: 'souq-1822', title: 'سوق منذ 1822', short: 'بُني سوق القيصرية عام 1238هـ/1822م، وهو صفوف من المحلات في ممرات مغلقة ومسقوفة.',
    category: 'trade', landmark: 'market', character: 'merchant', level: 1, source: SP_SOUQ, status: 'official' },
  { id: 'souq-size', title: '422 محلًا', short: 'يضم السوق أكثر من 422 محلًا تجاريًا و14 بوابة دخول.',
    category: 'architecture', landmark: 'market', character: 'merchant', level: 1, source: SP_SOUQ, status: 'official' },
  { id: 'souq-crafts', title: 'حرف السوق', short: 'تتنوع في السوق حرف صناعة الأحذية والسدو والنحاسيات والعقل والمشالح (البشوت) والجلود.',
    category: 'crafts', landmark: 'market', character: 'craftsman', level: 1, source: SP_SOUQ, status: 'official' },
  { id: 'souq-food', title: 'أكلات وعطارة', short: 'في السوق منطقة خاصة بالأكلات الشعبية والتمور الأحسائية ودكاكين العطارة.',
    category: 'food', landmark: 'market', character: 'merchant', level: 2, source: SP_SOUQ, status: 'official' },
  { id: 'souq-fire', title: 'بعد الحريق', short: 'أُعيد بناء السوق بعد حريق كبير، ويُعدّ اليوم أحد الأجزاء الاثني عشر لموقع التراث العالمي.',
    category: 'history', landmark: 'market', character: 'grandfather', level: 2, source: ICOMOS, status: 'official' },

  // — Jawatha Mosque —
  { id: 'jawatha-friday', title: 'ثاني جمعة في الإسلام', short: 'روى البخاري عن ابن عباس أن أول جمعة جُمِّعت بعد جمعة المسجد النبوي كانت في مسجد عبد القيس بجواثى من البحرين.',
    category: 'history', landmark: 'jawatha', character: 'guide', level: 1, source: BUKHARI, status: 'official' },
  { id: 'jawatha-bahrain', title: '«البحرين» قديمًا', short: 'كان اسم «البحرين» يُطلق قديمًا على إقليم يشمل البحرين الحالية والأحساء والقطيف.',
    category: 'history', landmark: 'jawatha', character: 'guide', level: 1, source: BUKHARI, status: 'official' },
  { id: 'jawatha-abdulqays', title: 'بنو عبد القيس', short: 'يذكر المؤرخون أن بني عبد القيس بنوا المسجد في السنة السابعة للهجرة بعد إسلامهم، وكان زعيمهم المنذر بن عائد الملقب بالأشج.',
    category: 'history', landmark: 'jawatha', character: 'grandfather', level: 1, source: { name: 'مجلة سيدتي', url: 'https://www.sayidaty.net/node/1130256' }, status: 'press' },
  { id: 'jawatha-rebuilt', title: 'المسجد اليوم', short: 'المسجد الحالي إعادة بناء كاملة على الموقع الأصلي، ويحيط به سور.',
    category: 'architecture', landmark: 'jawatha', character: 'guide', level: 1, source: ICOMOS, status: 'official' },
  { id: 'jawatha-site', title: 'موقع جواثا الأثري', short: 'قرب المسجد موقع أثري مسوّر مساحته 284 هكتارًا، وهو جزء من موقع التراث العالمي.',
    category: 'landmarks', landmark: 'jawatha', character: 'nakhool', level: 2, source: ICOMOS, status: 'official' },
  { id: 'jawatha-distance', title: 'أين يقع؟', short: 'يقع المسجد على بعد نحو 20 كم شمال شرق مدينة الهفوف.',
    category: 'landmarks', landmark: 'jawatha', character: 'nakhool', level: 2, source: { name: 'صحيفة عاجل', url: 'https://ajel.sa/misc/tvxrcr' }, status: 'press' },

  // — Ain Al-Harah —
  { id: 'harah-mubarraz', title: 'عين في المبرز', short: 'عين الحارة في مدينة المبرز من أشهر عيون الأحساء، ولها قيمة تاريخية عند أهل المنطقة.',
    category: 'water', landmark: 'harah', character: 'farmer', level: 1, source: { name: 'صحيفة المدينة', url: 'https://www.al-madina.com/ampArticle/375843' }, status: 'press' },
  { id: 'harah-flow', title: 'ثلاث فوهات', short: 'كان ماء العين يصل إلى السطح عبر 3 فوهات مكوّنًا بحيرة كبيرة، وقُدّر تدفقه بعشرين ألف جالون في الدقيقة.',
    category: 'water', landmark: 'harah', character: 'farmer', level: 1, source: { name: 'صحيفة المدينة', url: 'https://www.al-madina.com/ampArticle/375843' }, status: 'press' },
  { id: 'harah-1980s', title: 'مصدر الماء الأول', short: 'ظلت عيون الأحساء المصدر الرئيس للمياه لكل الاستخدامات في الواحة حتى مطلع الثمانينيات الميلادية.',
    category: 'water', landmark: 'harah', character: 'grandfather', level: 1, source: { name: 'صحيفة الاقتصادية', url: 'https://www.aleqt.com/2009/05/01/article_27029.html' }, status: 'press' },
  { id: 'harah-revive', title: 'إعادة الماء', short: 'أعلنت المؤسسة العامة للري مشروعًا لإعادة ضخ المياه إلى عين الحارة بعد نضوبها.',
    category: 'water', landmark: 'harah', character: 'farmer', level: 2, source: { name: 'صحيفة الوطن', url: 'https://www.alwatan.com.sa/article/1037967' }, status: 'press' },

  // — Farms & dates —
  { id: 'dates-season', title: 'ترتيب الصرام', short: 'يبدأ صرام الشيشي منتصف أغسطس، ثم الخلاص بداية سبتمبر، ثم الرزيز في نهاية سبتمبر وأكتوبر.',
    category: 'palms', landmark: 'farms', character: 'farmer', level: 1, source: { name: 'صحيفة اليوم', url: 'https://www.alyaum.com/ampArticle/6043062' }, status: 'press' },
  { id: 'dates-types', title: 'نحو 37 صنفًا', short: 'في الأحساء ما يقارب 37 صنفًا من التمور، منها أصناف نادرة.',
    category: 'palms', landmark: 'farms', character: 'farmer', level: 1, source: { name: 'صحيفة اليوم', url: 'https://www.alyaum.com/ampArticle/6043062' }, status: 'press' },
  { id: 'dates-khalas', title: 'الخلاص في الصدارة', short: 'تنتج نخيل الواحة نحو 200 ألف طن من التمور سنويًا، والخلاص هو الأكثر مبيعًا يليه الشيشي والشبيبي والرزيز.',
    category: 'trade', landmark: 'factory', character: 'worker', level: 1, source: { name: 'صحيفة الاقتصادية (عن واس)', url: 'https://www.aleqt.com/2024/10/16/article_2751482.html' }, status: 'press' },
  { id: 'dates-auction', title: 'مزاد الصرام', short: 'يُقام مزاد صرام التمور في مدينة الملك عبدالله للتمور بالأحساء بإشراف المركز الوطني للنخيل والتمور.',
    category: 'trade', landmark: 'factory', character: 'worker', level: 2, source: { name: 'صحيفة الاقتصادية (عن واس)', url: 'https://www.aleqt.com/2024/10/16/article_2751482.html' }, status: 'press' },

  // — Al-Uqair —
  { id: 'uqair-buildings', title: 'مباني الميناء', short: 'أنشأ الملك عبدالعزيز في العقير الجمارك والجوازات والفرضة والخان ومبنى الإمارة والحصن والمسجد وعين الماء وبرج أبو زهمول.',
    category: 'architecture', landmark: 'uqair', character: 'nokhatha', level: 1, source: SP_UQAIR, status: 'official' },
  { id: 'uqair-customs', title: 'مبنى الجمارك', short: 'سُجّل مبنى الجمارك في سجل الآثار الوطني، ورُمّمت مباني الخان والإمارة والحصن عام 1418هـ/1997م.',
    category: 'history', landmark: 'uqair', character: 'nokhatha', level: 1, source: SP_UQAIR, status: 'official' },
  { id: 'uqair-tower', title: 'برج أبو زهمول', short: 'برج أسطواني على تل مرتفع، يُصعد إليه بسلم حلزوني إلى أدواره الثلاثة، ويحيط به سور دائري بينهما بئر ماء عذب.',
    category: 'architecture', landmark: 'uqair', character: 'nokhatha', level: 1, source: { name: 'صحيفة عكاظ', url: 'https://www.okaz.com.sa/article/474739' }, status: 'press' },
  { id: 'uqair-trade', title: 'من الهند والصين', short: 'كانت البضائع والأغذية تصل من الهند والصين إلى الرياض وما حولها عبر ميناء العقير.',
    category: 'trade', landmark: 'uqair', character: 'nokhatha', level: 2, source: { name: 'صحيفة سبق', url: 'https://sabq.org/article/31AKd2K' }, status: 'press' },
  { id: 'uqair-decline', title: 'بعد النفط', short: 'تقلّصت أهمية ميناء العقير بعد اكتشاف النفط وإنشاء ميناء الدمام.',
    category: 'history', landmark: 'uqair', character: 'nokhatha', level: 2, source: { name: 'صحيفة سبق', url: 'https://sabq.org/article/31AKd2K' }, status: 'press' },

  // — Al-Asfar Lake —
  { id: 'lake-drainage', title: 'بحيرة تصريف زراعي', short: 'بحيرة الأصفر منطقة تصريف تتجمع فيها مياه الواحة، ومساحتها في موقع التراث العالمي 2,170 هكتارًا وفيها منطقة مانغروف.',
    category: 'nature', landmark: 'lake', character: 'nakhool', level: 1, source: ICOMOS, status: 'official' },
  { id: 'lake-migration', title: 'محطة الطيور المهاجرة', short: 'تستقر في البحيرة شتاءً طيور كثيرة في موسم هجرتها من أوروبا وروسيا وأواسط آسيا.',
    category: 'nature', landmark: 'lake', character: 'nakhool', level: 1, source: { name: 'صحيفة الاقتصادية', url: 'https://www.aleqt.com/2021/03/14/article_2049711.html' }, status: 'press' },
  { id: 'lake-reserve', title: 'محمية طبيعية', short: 'تحوّلت بحيرة الأصفر إلى محمية طبيعية عام 2019.',
    category: 'nature', landmark: 'lake', character: 'nakhool', level: 1, source: { name: 'صحيفة اليوم', url: 'https://www.alyaum.com/articles/6358396' }, status: 'press' },
  { id: 'lake-resident', title: 'طيور مقيمة', short: 'من الطيور المقيمة في البحيرة دجاج الماء، وهي طيور تطير لمسافات قصيرة.',
    category: 'nature', landmark: 'lake', character: 'nakhool', level: 2, source: { name: 'صحيفة اليوم', url: 'https://www.alyaum.com/ampArticle/6075161' }, status: 'press' },
  { id: 'lake-100', title: 'نحو 100 نوع', short: 'رصد أحد الباحثين على مدى عشر سنوات نحو 100 نوع من الطيور المقيمة والمهاجرة في البحيرة.',
    category: 'nature', landmark: 'lake', character: 'nakhool', level: 2, source: { name: 'صحيفة المواطن', url: 'https://www.almowaten.net/2021/03/%d8%a8%d8%ad%d9%8a%d8%b1%d8%a9-%d8%a7%d9%84%d8%a3%d8%b5%d9%81%d8%b1-%d9%81%d9%8a-%d8%a7%d9%84%d8%a3%d8%ad%d8%b3%d8%a7%d8%a1-%d9%85%d8%ad%d9%85%d9%8a%d8%a9-%d8%b7%d8%a8%d9%8a%d8%b9%d9%8a%d8%a9/' }, status: 'press' },
];

export const LANDMARK_NAMES: Record<EncyLandmark, string> = {
  oasis: 'واحة الأحساء', qarah: 'جبل القارة', palace: 'قصر إبراهيم', market: 'سوق القيصرية', jawatha: 'مسجد جواثا',
  harah: 'عين الحارة', farms: 'مزارع الأحساء', factory: 'مصنع التمور', uqair: 'ميناء العقير', lake: 'بحيرة الأصفر',
};

export const CHARACTER_NAMES: Record<EncyCharacter, string> = {
  nakhool: 'نخول', grandfather: 'الجد', farmer: 'الفلاح', guide: 'المرشد', craftsman: 'الحرفي',
  nokhatha: 'النوخذة', merchant: 'التاجر', tailor: 'الخياط', worker: 'عامل المصنع',
};

/** Stage key (from content.ts) → encyclopedia landmark. The exhibition has no entries of its own. */
export const STAGE_LANDMARK: Record<string, EncyLandmark | undefined> = {
  oasis: 'oasis', qarah: 'qarah', palace: 'palace', market: 'market', jawatha: 'jawatha',
  harah: 'harah', farms: 'farms', factory: 'factory', uqair: 'uqair', lake: 'lake', asfar: 'lake',
};

export const entriesFor = (landmark: EncyLandmark, level?: 1 | 2) =>
  ENCYCLOPEDIA.filter(e => e.landmark === landmark && (level === undefined || e.level === level));

/** Everything a stage teaches, in reading order: the essentials first, then the rest. */
export function lessonsFor(stageKey: string): EncyEntry[] {
  const landmark = STAGE_LANDMARK[stageKey];
  return landmark ? [...entriesFor(landmark, 1), ...entriesFor(landmark, 2)] : [];
}

/** How many of a stage's lessons must be read by now: spread over the tasks, all of them once the tasks are done. */
export function lessonsDue(lessons: number, done: number, tasks: number): number {
  return done >= tasks ? lessons : Math.min(lessons, Math.ceil(lessons * (done + 1) / (tasks + 1)));
}

const IDS = new Set(ENCYCLOPEDIA.map(e => e.id));
export const isEncyId = (id: unknown): id is string => typeof id === 'string' && IDS.has(id);
