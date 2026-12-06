import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('perfumes', 'raw-materials');
}

import { RawMaterialPricesPage } from '@/sections/raw-materials/pages';

export default function PerfumesRawMaterialPricesPage() {
  return <RawMaterialPricesPage sectionId="perfumes" />;
}
