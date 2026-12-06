import ProductDetailView from '@/components/sections/views/ProductDetailView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for product details. */
export function ProductDetailViewPage({ id, sectionId }: { id: string; sectionId?: SectionId }) {
  return <ProductDetailView id={id} sectionId={sectionId} />;
}

export default ProductDetailViewPage;
