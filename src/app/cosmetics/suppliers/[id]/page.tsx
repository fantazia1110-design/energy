import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('cosmetics', 'suppliers');
}

import { SupplierDetailViewPage } from '@/sections/suppliers/pages';

export default function CosmeticsSupplierDetailsPage() {
  return <SupplierDetailViewPage sectionId="cosmetics" />;
}
