import { allDemoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return allDemoParams('products');
}

import { ProductDetailViewPage } from '@/sections/products/pages';

/** تفاصيل منتج مع الحاسبة */
export default async function ProductDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProductDetailViewPage id={id} />;
}
