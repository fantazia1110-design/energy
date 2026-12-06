import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('perfumes', 'suppliers');
}

import { SupplierDetailViewPage } from '@/sections/suppliers/pages';

export default function PerfumesSupplierDetailsPage() {
  return <SupplierDetailViewPage sectionId="perfumes" />;
}
