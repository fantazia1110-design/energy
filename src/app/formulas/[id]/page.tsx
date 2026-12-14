import { allDemoParams } from '@/lib/demo-static-params';

/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
export const dynamicParams = true;

export function generateStaticParams() {
  return allDemoParams('formulas');
}

import { FormulaDetailPage } from '@/sections/formulas/pages';

/** تفاصيل تركيبة - لعرض المكونات وطريقة العمل والتحذيرات والنصائح */
export default async function FormulaDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <FormulaDetailPage id={id} />;
}
