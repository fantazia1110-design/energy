import ProductionFormView from '@/components/sections/views/ProductionFormView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for the production form. */
export function ProductionFormPage({ sectionId, id }: { sectionId?: SectionId; id?: string }) {
  return <ProductionFormView sectionId={sectionId} id={id} />;
}

export default ProductionFormPage;
