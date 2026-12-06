import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('detergents', 'suppliers');
}

import { SupplierMaterialsViewPage } from '@/sections/suppliers/pages';

export default async function DetergentsSupplierMaterialsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SupplierMaterialsViewPage supplierId={id} sectionId="detergents" />;
}
