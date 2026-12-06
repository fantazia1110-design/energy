import ExpenseForm from '@/components/sections/views/ExpenseForm';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for the expense form. */
export function ExpenseFormPage({ sectionId, expenseId }: { sectionId?: SectionId; expenseId?: string }) {
  return <ExpenseForm sectionId={sectionId} expenseId={expenseId} />;
}

export default ExpenseFormPage;
