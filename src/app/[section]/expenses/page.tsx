import type { SectionId } from '@/config/sections';
import { ExpensesListPage } from '@/sections/expenses/pages';

/** صفحة المصروفات داخل القسم */
export default async function SectionExpensesPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <ExpensesListPage sectionId={sectionId} />;
}
