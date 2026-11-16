/** Pure, versioned adventure data. Old product/package fields remain intact. */
export type PackagingStyle = 'heritage' | 'modern' | 'gift';
export type DesignMotif = 'none' | 'rock' | 'arch' | 'both';
export type PatternKey = 'rock' | 'arch';
export type BishtDesign = 'gold' | 'palm' | 'sand';
export type OasisDiscovery = 'lime' | 'rice' | 'kanar' | 'lake';
export const OASIS_DISCOVERY_POINTS = 10;
export const OASIS_DISCOVERY_LABELS: Record<OasisDiscovery, string> = {
  lime: 'لومي حساوي', rice: 'الأرز الحساوي', kanar: 'الكنار', lake: 'بحيرة الأصفر',
};
export interface AdventureState {
  introSeen: boolean;
  nameSeen: boolean;
  dates: number;
  patterns: PatternKey[];
  container: 'glass' | null;
  packaging: PackagingStyle;
  motif: DesignMotif;
  bishtDesign: BishtDesign | null;
  oasisDiscoveries: OasisDiscovery[];
  rawScore: number;
  productionScore: number;
  visitorScore: number;
}
export const EMPTY_ADVENTURE: AdventureState = {
  introSeen: false, nameSeen: false, dates: 0, patterns: [], container: null,
  packaging: 'heritage', motif: 'none', bishtDesign: null, oasisDiscoveries: [], rawScore: 0, productionScore: 0, visitorScore: 0,
};
export const PACKAGING_STYLES: { key: PackagingStyle; name: string; description: string }[] = [
  { key: 'heritage', name: 'تراث الأحساء', description: 'زجاج كهرماني، شريط أخضر ونقوش الرحلة' },
  { key: 'modern', name: 'عصرية فاخرة', description: 'زجاج شفاف وملصق كريمي بتفاصيل ذهبية' },
  { key: 'gift', name: 'هدية أنيقة', description: 'زجاج داكن، شريط هدية وغطاء مزخرف' },
];
export const OPENING_DIALOGUE = 'عندي خبر! بنشارك في معرض منتجات التمور، بس للحين ما جهزنا منتجنا! وش رايك نبدأ مغامرة في هجر ونصنع شي يستاهل العرض؟';
export const NAME_DIALOGUE = 'تدري إن هجر اسم تاريخي قديم ارتبط بالأحساء؟ ومن هنا جت تسمية مغامرتنا!';
export const BISHT_DESIGNS: { key: BishtDesign; name: string; color: string; cloth: string }[] = [
  { key: 'gold', name: 'زري ذهبي', color: '#C9A24E', cloth: '#27231E' },
  { key: 'palm', name: 'أخضر النخيل', color: '#355E3B', cloth: '#FFF9EE' },
  { key: 'sand', name: 'رمل ونحاس', color: '#B96B4C', cloth: '#F3E6CC' },
];
export function scoreSelections(correct: number, mistakes: number, target: number): number {
  return Math.max(0, Math.min(100, Math.round((correct / Math.max(1, target)) * 100) - mistakes * 10));
}
export function finalScore(points: number, adventure: AdventureState): number {
  return points + adventure.rawScore + adventure.productionScore + adventure.visitorScore
    + adventure.oasisDiscoveries.length * OASIS_DISCOVERY_POINTS;
}
