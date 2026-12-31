import type { SectionId } from '@/settings';
import { PurchasesPageView } from '@/sections/pages';

export default async function SectionPurchasesAccountsPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <PurchasesPageView sectionId={sectionId} defaultTab="accounts" />;
}
