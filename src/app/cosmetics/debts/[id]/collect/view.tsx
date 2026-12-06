'use client';

import { use } from 'react';
import { DebtsCollectDetailPage } from '@/sections/debts/pages';

export default function CosmeticsDebtsCollectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <DebtsCollectDetailPage sectionId="cosmetics" debtId={id} />;
}