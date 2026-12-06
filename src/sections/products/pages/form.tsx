import ProductFormView from '@/components/sections/views/ProductFormView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for product create/edit. */
export function ProductFormPage({ sectionId, id }: { sectionId?: SectionId; id?: string }) {
  return <ProductFormView sectionId={sectionId} id={id} />;
}

export default ProductFormPage;
