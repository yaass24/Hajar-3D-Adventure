export interface Coordinate { latitude: number; longitude: number }
export interface PlayerLocation extends Coordinate { accuracy: number | null; timestamp: number }
export interface Destination extends Coordinate {
  id: string; name: string; pointName: string; description: string; source: string; sourceName: string;
}
const UNESCO = 'https://whc.unesco.org/en/list/1563/maps/';
export const DESTINATIONS: Destination[] = [
  {
    id: 'oasis', name: 'واحة الأحساء', pointName: 'حديقة عين نجم · نقطة زيارة للواحة',
    latitude: 25.4064199, longitude: 49.5579167,
    description: 'الواحة منطقة واسعة، وليست نقطة واحدة. اخترنا حديقة عين نجم في المبرز للتعرف على تراث عيون الأحساء؛ العلامة للحديقة لا لمركز الواحة أو حدودها. تحقق من إتاحة الدخول قبل الزيارة.',
    source: 'https://sa.near-place.com/ain-najim-park-al-mubarraz', sourceName: 'دليل Near Place · حديقة عين نجم',
  },
  {
    id: 'qarah', name: 'جبل القارة', pointName: 'مدخل جبل القارة · أرض الحضارات',
    latitude: 25.4117884, longitude: 49.6923905,
    description: 'نقطة المدخل السياحي قرب كهوف الجبل، وليست قمة الجبل. تحقق من مواعيد الدخول وشروطه قبل الزيارة.',
    source: 'https://sa.near-place.com/qara-mountain-entrance-land-of-civilizations-altwythyr', sourceName: 'دليل Near Place · مدخل جبل القارة',
  },
  {
    id: 'palace', name: 'قصر إبراهيم الأثري', pointName: 'قصر إبراهيم الأثري · حي الكوت بالهفوف',
    latitude: 25 + 22 / 60 + 44.12 / 3600, longitude: 49 + 35 / 60 + 12.51 / 3600,
    description: 'معلم يجمع المسجد ذا القبة والتحصينات. الإحداثيات نقطة الموقع المسجلة لدى اليونسكو، ولا تضمن موضع بوابة الدخول.',
    source: UNESCO, sourceName: 'اليونسكو · المكون 1563-004',
  },
  {
    id: 'market', name: 'سوق القيصرية', pointName: 'سوق القيصرية · وسط الهفوف',
    latitude: 25 + 22 / 60 + 35.08 / 3600, longitude: 49 + 35 / 60 + 20.93 / 3600,
    description: 'سوق تراثي بممرات ومحلات. الإحداثيات نقطة الموقع المسجلة لدى اليونسكو، وليست بوابة أو موقف سيارات محددًا.',
    source: UNESCO, sourceName: 'اليونسكو · المكون 1563-005',
  },
  {
    id: 'jawatha', name: 'مسجد جواثا', pointName: 'مسجد جواثا · شمال شرق الأحساء',
    latitude: 25 + 28 / 60 + 11.31 / 3600, longitude: 49 + 40 / 60 + 42.53 / 3600,
    description: 'المسجد المرمّم وسوره المحيط به. الإحداثيات نقطة الموقع المسجلة لدى اليونسكو، ولا تضمن موضع البوابة أو موقف السيارات.',
    source: UNESCO, sourceName: 'اليونسكو · المكون 1563-009',
  },
  {
    id: 'asfar', name: 'بحيرة الأصفر', pointName: 'بحيرة الأصفر · شرق الواحة',
    latitude: 25 + 31 / 60 + 54.16 / 3600, longitude: 49 + 47 / 60 + 39.69 / 3600,
    description: 'منطقة بحيرة واسعة بين الكثبان تتجمع فيها مياه الصرف من الواحة. الإحداثيات نقطة المكون المسجلة لدى اليونسكو، والبحيرة أوسع من نقطة واحدة.',
    source: UNESCO, sourceName: 'اليونسكو · المكون 1563-012',
  },
  {
    id: 'uqair', name: 'ميناء العقير', pointName: 'ميناء العقير التاريخي · ساحل الخليج العربي',
    latitude: 25 + 38 / 60 + 39 / 3600, longitude: 50 + 12 / 60 + 54 / 3600,
    description: 'الميناء التاريخي على ساحل الخليج، ويبعد عن الواحة بالسيارة مسافة طويلة. الإحداثيات تقريبية لموقع العقير، وليست بوابة محددة.',
    source: 'https://en.wikipedia.org/wiki/Uqair', sourceName: 'ويكيبيديا · العقير',
  },
];
// Great-circle distance, not driving distance or a routing service.
export function distanceMeters(a: Coordinate, b: Coordinate) {
  const rad = (x: number) => x * Math.PI / 180;
  const dLat = rad(b.latitude - a.latitude), dLon = rad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 6371008.8 * 2 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, h))));
}
export function formatDistance(meters: number) {
  return meters < 1000
    ? `${(Math.round(meters / 10) * 10).toLocaleString('ar-SA')} م`
    : `${(meters / 1000).toLocaleString('ar-SA', { maximumFractionDigits: 1 })} كم`;
}
