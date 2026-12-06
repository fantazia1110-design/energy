import WarehousesView from '@/components/sections/views/WarehousesView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for the warehouses list. */
export function WarehousesListPage({ sectionId }: { sectionId?: SectionId }) {
  return <WarehousesView sectionId={sectionId} />;
}

export default WarehousesListPage;
