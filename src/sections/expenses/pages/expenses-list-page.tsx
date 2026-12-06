import ExpensesView from '@/components/sections/views/ExpensesView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for the expenses list. */
export function ExpensesListPage({ sectionId }: { sectionId?: SectionId }) {
  return <ExpensesView sectionId={sectionId} />;
}

export default ExpensesListPage;
