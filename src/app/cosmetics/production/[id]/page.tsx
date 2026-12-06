import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('cosmetics', 'production');
}

import { ProductionDetailPage } from '@/sections/production/pages';

export default async function CosmeticsProductionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProductionDetailPage sectionId="cosmetics" id={id} />;
}
