import { allDemoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return allDemoParams('suppliers');
}

import { SupplierDetailViewPage } from '@/sections/suppliers/pages';

export default function SupplierDetailsPage() {
  return <SupplierDetailViewPage />;
}
