import ProductionView from '@/components/sections/views/ProductionView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for the production list. */
export function ProductionListPage({ sectionId }: { sectionId?: SectionId }) {
  return <ProductionView sectionId={sectionId} />;
}

export default ProductionListPage;
