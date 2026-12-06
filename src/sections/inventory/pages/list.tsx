import InventoryView from '@/components/sections/views/InventoryView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for the inventory list. */
export function InventoryListPage({ sectionId }: { sectionId?: SectionId }) {
  return <InventoryView sectionId={sectionId} />;
}

export default InventoryListPage;
