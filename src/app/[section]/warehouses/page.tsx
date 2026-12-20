import type { SectionId } from '@/config/sections';
import InventoryWarehousesTabs from '@/components/sections/InventoryWarehousesTabs';

/** المخازن والمستودعات في صفحة واحدة بتابات — نفس الشاشات بنفس الوظائف */
export default async function Page({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <InventoryWarehousesTabs sectionId={sectionId} initialTab="warehouses" />;
}
