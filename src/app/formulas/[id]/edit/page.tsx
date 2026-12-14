import { allDemoParams } from '@/lib/demo-static-params';

/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
export const dynamicParams = true;

export function generateStaticParams() {
  return allDemoParams('formulas');
}

import { FormulaFormPage } from '@/sections/formulas/pages';

/** تعديل تركيبة - المكونات وطريقة العمل والتحذيرات والنصائح */
export default async function EditFormulaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <FormulaFormPage editId={id} />;
}
