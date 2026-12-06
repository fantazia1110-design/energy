import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('perfumes', 'suppliers');
}

import { SupplierMaterialsViewPage } from '@/sections/suppliers/pages';

export default async function PerfumesSupplierMaterialsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SupplierMaterialsViewPage supplierId={id} sectionId="perfumes" />;
}
