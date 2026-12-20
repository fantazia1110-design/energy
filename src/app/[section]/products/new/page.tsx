import type { SectionId } from '@/config/sections';
import { ProductFormPage } from '@/sections/products/pages';

export default async function SectionNewProductPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <ProductFormPage sectionId={sectionId} />;
}
