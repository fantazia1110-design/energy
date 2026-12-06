import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('cosmetics', 'raw-materials');
}

import { RawMaterialPricesPage } from '@/sections/raw-materials/pages';

export default function CosmeticsRawMaterialPricesPage() {
  return <RawMaterialPricesPage sectionId="cosmetics" />;
}
