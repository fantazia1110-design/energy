import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('cosmetics', 'raw-materials');
}

import { RawMaterialDetailsPage } from '@/sections/raw-materials/pages';

export default function CosmeticsRawMaterialDetailsPage() {
  return <RawMaterialDetailsPage sectionId="cosmetics" />;
}
