'use client';

import { useParams } from 'next/navigation';
import type { SectionId } from '@/settings';

import { ExpenseFormPage } from '@/sections/pages';

export default function SectionNewExpensePage() {
  const sectionId = useParams().section as SectionId;
  return <ExpenseFormPage sectionId={sectionId} />;
}