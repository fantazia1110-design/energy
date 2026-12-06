import { allDemoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return allDemoParams('raw-materials');
}

import { RawMaterialPricesPage as PricesViewPage } from '@/sections/raw-materials/pages';

export default function RawMaterialPricesPage() {
  return <PricesViewPage />;
}
