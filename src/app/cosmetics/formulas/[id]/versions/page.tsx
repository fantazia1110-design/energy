import { demoParams } from '@/lib/demo-static-params';

/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
export const dynamicParams = true;

export function generateStaticParams() {
  return demoParams('cosmetics', 'formulas');
}

import { FormulaVersionsPage } from '@/sections/formulas/pages';

export default async function CosmeticsFormulaVersionsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <FormulaVersionsPage sectionId="cosmetics" id={id} />;
}
