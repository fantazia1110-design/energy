import type { SectionId } from '@/config/sections';
import FormulaLabTabs from '@/components/sections/FormulaLabTabs';

/** تسعير الطلبية ومسوداته في صفحة واحدة بتابين — نفس الشاشتين بنفس الوظائف */
export default async function Page({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <FormulaLabTabs sectionId={sectionId} initialTab="drafts" />;
}
