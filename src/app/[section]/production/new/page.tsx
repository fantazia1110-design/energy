import type { SectionId } from '@/config/sections';
import { ProductionFormPage } from '@/sections/production/pages';

export default async function SectionNewProductionPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <ProductionFormPage sectionId={sectionId} />;
}
