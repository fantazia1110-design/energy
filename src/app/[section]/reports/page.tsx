import type { SectionId } from '@/settings';
import { ReportsListPage } from '@/sections/pages';

/** صفحة التقارير داخل القسم */
export default async function SectionReportsPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <ReportsListPage sectionId={sectionId} />;
}
