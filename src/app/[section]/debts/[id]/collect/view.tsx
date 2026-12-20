'use client';

import type { SectionId } from '@/config/sections';

import { use } from 'react';
import { DebtsCollectDetailPage } from '@/sections/debts/pages';

export default function SectionDebtsCollectDetailPage({ params }: { params: Promise<{ section: SectionId; id: string }> }) {
  const { section: sectionId, id } = use(params);
  return <DebtsCollectDetailPage sectionId={sectionId} debtId={id} />;
}