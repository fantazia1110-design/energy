import type { SectionId } from '@/config/sections';
import { ReportsListPage } from '@/sections/reports/pages';

/** صفحة التقارير داخل القسم */
export default async function SectionReportsPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <ReportsListPage sectionId={sectionId} />;
}
