import SupplierMaterialsView from '@/components/sections/views/SupplierMaterialsView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for a supplier's materials. */
export function SupplierMaterialsViewPage({ supplierId, sectionId }: { supplierId: string; sectionId?: SectionId }) {
  return <SupplierMaterialsView supplierId={supplierId} sectionId={sectionId} />;
}

export default SupplierMaterialsViewPage;
