import RawMaterialPricesView from '@/components/sections/views/RawMaterialPricesView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for one material's price history. */
export function RawMaterialPricesPage({ sectionId }: { sectionId?: SectionId }) {
  return <RawMaterialPricesView sectionId={sectionId} />;
}

export default RawMaterialPricesPage;
