import type { SectionId } from '@/config/sections';
import { PurchasesPageView } from '@/sections/purchases/pages';

export default async function SectionPurchasesNewPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <PurchasesPageView sectionId={sectionId} defaultTab="orders" initialCreate />;
}
