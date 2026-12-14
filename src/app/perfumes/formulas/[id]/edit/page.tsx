import { demoParams } from '@/lib/demo-static-params';

/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
export const dynamicParams = true;

export function generateStaticParams() {
  return demoParams('perfumes', 'formulas');
}

import { FormulaFormPage } from '@/sections/formulas/pages';

/** تعديل تركيبة - قسم العطور */
export default async function PerfumesEditFormulaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <FormulaFormPage sectionId="perfumes" editId={id} />;
}
