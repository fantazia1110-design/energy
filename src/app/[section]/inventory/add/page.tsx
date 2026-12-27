import type { SectionId } from '@/config/sections';
import { InventoryAddViewPage } from '@/sections/pages';

export default async function SectionAddInventoryMovementPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <InventoryAddViewPage sectionId={sectionId} />;
}
