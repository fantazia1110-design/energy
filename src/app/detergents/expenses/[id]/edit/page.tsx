import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('detergents', 'expenses');
}

import { ExpenseFormPage } from '@/sections/expenses/pages';

export default async function EditExpensePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ExpenseFormPage sectionId="detergents" expenseId={id} />;
}
