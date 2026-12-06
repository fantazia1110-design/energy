import InventoryMovementsView from '@/components/sections/views/InventoryMovementsView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for inventory movements. */
export function InventoryMovementsViewPage({ sectionId }: { sectionId?: SectionId }) {
  return <InventoryMovementsView sectionId={sectionId} />;
}

export default InventoryMovementsViewPage;
