import ProductionDetailView from '@/components/sections/views/ProductionDetailView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for a production batch detail. */
export function ProductionDetailPage({ sectionId, id }: { sectionId?: SectionId; id: string }) {
  return <ProductionDetailView sectionId={sectionId} id={id} />;
}

export default ProductionDetailPage;
