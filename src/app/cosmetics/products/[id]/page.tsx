import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('cosmetics', 'products');
}

import { ProductDetailViewPage } from '@/sections/products/pages';

/** تفاصيل منتج مع الحاسبة - قسم مستحضرات التجميل */
export default async function CosmeticsProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProductDetailViewPage id={id} sectionId="cosmetics" />;
}
