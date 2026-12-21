import type { SectionId } from '@/config/sections';
import { InventoryLotsViewPage } from '@/sections/inventory/pages';

export default async function SectionInventoryLotsPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <InventoryLotsViewPage sectionId={sectionId} />;
}
