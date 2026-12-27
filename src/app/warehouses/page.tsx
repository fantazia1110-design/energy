import { InventoryWarehousesTabs } from '@/components/sections/shared';

/** المخازن والمستودعات في صفحة واحدة بتابات — نفس الشاشات بنفس الوظائف */
export default function Page() {
  return <InventoryWarehousesTabs initialTab="warehouses" />;
}
