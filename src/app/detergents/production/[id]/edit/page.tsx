import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('detergents', 'production');
}

import { ProductionFormPage } from '@/sections/production/pages';

export default async function DetergentsEditProductionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProductionFormPage sectionId="detergents" id={id} />;
}
