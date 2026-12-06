import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('detergents', 'raw-materials');
}

import { RawMaterialDetailsPage } from '@/sections/raw-materials/pages';

export default function DetergentsRawMaterialDetailsPage() {
  return <RawMaterialDetailsPage sectionId="detergents" />;
}
