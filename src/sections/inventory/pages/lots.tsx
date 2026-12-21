import LotsView from '@/components/sections/views/LotsView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for stock lots / expiry (FEFO). */
export function InventoryLotsViewPage({ sectionId }: { sectionId?: SectionId }) {
  return <LotsView sectionId={sectionId} />;
}

export default InventoryLotsViewPage;
