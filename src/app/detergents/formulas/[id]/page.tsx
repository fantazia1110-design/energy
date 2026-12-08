import { demoParams } from '@/lib/demo-static-params';

/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
export const dynamicParams = true;

export function generateStaticParams() {
  return demoParams('detergents', 'formulas');
}

import { FormulaDetailPage } from '@/sections/formulas/pages';

/** تفاصيل تركيبة - قسم المنظفات */
export default async function DetergentsFormulaDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <FormulaDetailPage sectionId="detergents" id={id} />;
}
