import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('detergents', 'production');
}

import { ProductionDetailPage } from '@/sections/production/pages';

export default async function DetergentsProductionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProductionDetailPage sectionId="detergents" id={id} />;
}
