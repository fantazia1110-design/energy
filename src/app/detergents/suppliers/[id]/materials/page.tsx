import { demoParams } from '@/lib/demo-static-params';

/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
export const dynamicParams = true;

export function generateStaticParams() {
  return demoParams('detergents', 'suppliers');
}

import { SupplierMaterialsViewPage } from '@/sections/suppliers/pages';

export default async function DetergentsSupplierMaterialsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SupplierMaterialsViewPage supplierId={id} sectionId="detergents" />;
}
