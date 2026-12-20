import type { SectionId } from '@/config/sections';
import { InventoryMovementsViewPage } from '@/sections/inventory/pages';

export default async function SectionInventoryMovementsPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <InventoryMovementsViewPage sectionId={sectionId} />;
}
