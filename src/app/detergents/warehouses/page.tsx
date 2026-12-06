import InventoryWarehousesTabs from '@/components/sections/InventoryWarehousesTabs';

/** المخازن والمستودعات في صفحة واحدة بتابات — نفس الشاشات بنفس الوظائف */
export default function Page() {
  return <InventoryWarehousesTabs sectionId="detergents" initialTab="warehouses" />;
}
