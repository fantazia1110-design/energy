import type { SectionId } from '@/config/sections';
import { ProductionListPage } from '@/sections/production/pages';

/** صفحة التصنيع داخل القسم */
export default async function SectionProductionPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <ProductionListPage sectionId={sectionId} />;
}
