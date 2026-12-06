import { allDemoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return allDemoParams('suppliers');
}

import { SupplierMaterialsViewPage } from '@/sections/suppliers/pages';

export default async function SupplierMaterialsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SupplierMaterialsViewPage supplierId={id} />;
}
