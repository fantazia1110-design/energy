import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('perfumes', 'production');
}

import { ProductionDetailPage } from '@/sections/production/pages';

export default async function PerfumesProductionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProductionDetailPage sectionId="perfumes" id={id} />;
}
