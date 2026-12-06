import InventoryAddView from '@/components/sections/views/InventoryAddView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for adding an inventory movement. */
export function InventoryAddViewPage({ sectionId }: { sectionId?: SectionId }) {
  return <InventoryAddView sectionId={sectionId} />;
}

export default InventoryAddViewPage;
