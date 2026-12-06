import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('perfumes', 'products');
}

import { ProductDetailViewPage } from '@/sections/products/pages';

/** تفاصيل منتج مع الحاسبة - قسم العطور */
export default async function PerfumesProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProductDetailViewPage id={id} sectionId="perfumes" />;
}
