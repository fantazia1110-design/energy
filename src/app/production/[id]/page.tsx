import { allDemoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return allDemoParams('production');
}

import { ProductionDetailPage } from '@/sections/production/pages';

export default async function ProductionOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProductionDetailPage id={id} />;
}
