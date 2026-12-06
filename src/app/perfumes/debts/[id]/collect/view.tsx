'use client';

import { use } from 'react';
import { DebtsCollectDetailPage } from '@/sections/debts/pages';

export default function PerfumesDebtsCollectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <DebtsCollectDetailPage sectionId="perfumes" debtId={id} />;
}