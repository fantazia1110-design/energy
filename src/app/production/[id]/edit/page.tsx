import { allDemoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return allDemoParams('production');
}

import { ProductionFormPage } from '@/sections/production/pages';

export default async function EditProductionOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProductionFormPage id={id} />;
}
