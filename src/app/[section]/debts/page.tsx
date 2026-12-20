import type { SectionId } from '@/config/sections';
import { DebtsListPage } from '@/sections/debts/pages';

/** صفحة الديون داخل القسم */
export default async function SectionDebtsPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <DebtsListPage sectionId={sectionId} />;
}
