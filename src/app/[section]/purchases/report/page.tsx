import type { SectionId } from '@/settings';
import { PurchasesPageView } from '@/sections/pages';

export default async function SectionPurchasesReportPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <PurchasesPageView sectionId={sectionId} defaultTab="report" />;
}
