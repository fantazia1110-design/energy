import type { SectionId } from '@/settings';
import { ProductionFormPage } from '@/sections/pages';

export default async function SectionNewProductionPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <ProductionFormPage sectionId={sectionId} />;
}
