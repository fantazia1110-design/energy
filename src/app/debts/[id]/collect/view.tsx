'use client';

import { use } from 'react';
import { DebtsCollectDetailPage as DebtsCollectDetailPageView } from '@/sections/debts/pages';

export default function DebtsCollectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <DebtsCollectDetailPageView debtId={id} />;
}