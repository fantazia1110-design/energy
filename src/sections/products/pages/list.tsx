import ProductsView from '@/components/sections/views/ProductsView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for the products list. */
export function ProductsListPage({ sectionId }: { sectionId?: SectionId }) {
  return <ProductsView sectionId={sectionId} />;
}

export default ProductsListPage;
