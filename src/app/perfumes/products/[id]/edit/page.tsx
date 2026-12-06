import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('perfumes', 'products');
}

import { ProductFormPage } from '@/sections/products/pages';

export default async function PerfumesEditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProductFormPage id={id} sectionId="perfumes" />;
}
