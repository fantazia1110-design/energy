import SupplierDetailsView from '@/components/sections/views/SupplierDetailsView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for supplier details. */
export function SupplierDetailViewPage({ sectionId }: { sectionId?: SectionId }) {
  return <SupplierDetailsView sectionId={sectionId} />;
}

export default SupplierDetailViewPage;
