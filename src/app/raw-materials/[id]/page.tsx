import { allDemoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return allDemoParams('raw-materials');
}

import { RawMaterialDetailsPage as DetailsViewPage } from '@/sections/raw-materials/pages';

export default function RawMaterialDetailsPage() {
  return <DetailsViewPage />;
}
