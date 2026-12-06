import RawMaterialPricesListView from '@/components/sections/views/RawMaterialPricesListView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for the global price list. */
export function RawMaterialPriceListPage({ sectionId }: { sectionId?: SectionId }) {
  return <RawMaterialPricesListView sectionId={sectionId} />;
}

export default RawMaterialPriceListPage;
