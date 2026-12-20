import type { SectionId } from '@/config/sections';
import { PurchasesPageView } from '@/sections/purchases/pages';

export default async function SectionPurchasesReceiptsPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <PurchasesPageView sectionId={sectionId} defaultTab="receipts" />;
}
