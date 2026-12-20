'use client';

import { useParams } from 'next/navigation';
import type { SectionId } from '@/config/sections';

import { DebtsCollectPage } from '@/sections/debts/pages';

export default function SectionDebtsCollectPage() {
  const sectionId = useParams().section as SectionId;
  return <DebtsCollectPage sectionId={sectionId} />;
}