import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('detergents', 'products');
}

import { ProductDetailViewPage } from '@/sections/products/pages';

/** تفاصيل منتج مع الحاسبة - قسم المنظفات */
export default async function DetergentsProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProductDetailViewPage id={id} sectionId="detergents" />;
}
