import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('cosmetics', 'products');
}

import { ProductFormPage } from '@/sections/products/pages';

export default async function CosmeticsEditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProductFormPage id={id} sectionId="cosmetics" />;
}
