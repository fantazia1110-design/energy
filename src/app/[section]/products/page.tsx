import type { SectionId } from '@/config/sections';
import { ProductsListPage } from '@/sections/products/pages';

/** صفحة المنتجات داخل القسم */
export default async function SectionProductsPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <ProductsListPage sectionId={sectionId} />;
}
