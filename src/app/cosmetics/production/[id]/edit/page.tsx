import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('cosmetics', 'production');
}

import { ProductionFormPage } from '@/sections/production/pages';

export default async function CosmeticsEditProductionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProductionFormPage sectionId="cosmetics" id={id} />;
}
