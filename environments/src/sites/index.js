// سجل المواقع الإحدى عشرة. status: ready = مبني، planned = لم يُبنَ بعد
import { buildQasrIbrahim } from './qasrIbrahim.js';
export const ATTRIBUTION = '© OpenStreetMap contributors';
export const SITES = [
  { order: 1, id: 'oasis', name: 'واحة الأحساء', lat: 25.402167, lon: 49.630567, radius: 400, status: 'planned' },
  { order: 2, id: 'qarah', name: 'جبل القارة', lat: 25.409992, lon: 49.688547, radius: 500, status: 'planned' },
  { order: 3, id: 'qasr-ibrahim', name: 'قصر إبراهيم الأثري', lat: 25.378922, lon: 49.586808, radius: 400, status: 'ready', build: buildQasrIbrahim },
  { order: 4, id: 'qaisariya', name: 'سوق القيصرية', lat: 25.376411, lon: 49.589147, radius: 350, status: 'planned' },
  { order: 5, id: 'jawatha', name: 'مسجد جواثا', lat: 25.469808, lon: 49.678481, radius: 400, status: 'planned' },
  // عين الحارة: الإحداثيات غير مؤكدة، فأداة التحميل تبحث عنها بالاسم وتعرض النتائج
  { order: 6, id: 'ain-alharrah', name: 'عين الحارة', lat: null, lon: null, radius: 350, status: 'planned', find: 'عين الحار' },
  { order: 7, id: 'farms', name: 'مزارع الأحساء', lat: null, lon: null, radius: 350, status: 'planned' },
  { order: 8, id: 'asfar', name: 'بحيرة الأصفر', lat: 25.531711, lon: 49.794358, radius: 500, status: 'planned' },
  { order: 9, id: 'factory', name: 'مصنع التمور', indoor: true, status: 'planned' },
  { order: 10, id: 'uqair', name: 'ميناء العقير', lat: 25.64417, lon: 50.215, radius: 450, status: 'planned' }, // ويكيبيديا: 25°38′39″N 50°12′54″E
  { order: 11, id: 'expo', name: 'معرض التمور', indoor: true, status: 'planned' },
];
export function createSite(id, options) { const s = SITES.find((x) => x.id === id); if (!s) throw new Error('موقع غير معروف: ' + id); if (!s.build) throw new Error('الموقع لم يُبنَ بعد: ' + s.name); return s.build(options); }
