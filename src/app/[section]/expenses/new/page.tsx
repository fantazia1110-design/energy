'use client';

import { useParams } from 'next/navigation';
import type { SectionId } from '@/config/sections';

import { ExpenseFormPage } from '@/sections/expenses/pages';

export default function SectionNewExpensePage() {
  const sectionId = useParams().section as SectionId;
  return <ExpenseFormPage sectionId={sectionId} />;
}