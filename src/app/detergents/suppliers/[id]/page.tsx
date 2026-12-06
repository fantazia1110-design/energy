import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('detergents', 'suppliers');
}

import { SupplierDetailViewPage } from '@/sections/suppliers/pages';

export default function DetergentsSupplierDetailsPage() {
  return <SupplierDetailViewPage sectionId="detergents" />;
}
