import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('detergents', 'raw-materials');
}

import { RawMaterialPricesPage } from '@/sections/raw-materials/pages';

export default function DetergentsRawMaterialPricesPage() {
  return <RawMaterialPricesPage sectionId="detergents" />;
}
