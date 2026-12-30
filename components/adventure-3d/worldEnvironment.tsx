/** Stable integration boundary between geometry and the native game shell. */
export { StageEnvironment } from './Environments';
import { WorldKey } from '@/constants/adventure3dLayout';
import { PackagingStyle, DesignMotif, BishtDesign } from '@/constants/adventure';
export interface EnvironmentsProps {
  stage: WorldKey;
  completed: string[];
  process: number;
  bottle: { packaging: PackagingStyle; motif: DesignMotif; bishtDesign: BishtDesign | null };
  placed: string[];
  layout: string | null;
  selected: string | null;
  nearbyId?: string | null;
  decoration?: string | null;
  sailing?: boolean;
  /** Duo mode keeps the original compact palace. */
  legacyPalace?: boolean;
}
