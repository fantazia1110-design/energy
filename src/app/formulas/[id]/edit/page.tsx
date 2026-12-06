import { allDemoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return allDemoParams('formulas');
}

import { FormulaFormPage } from '@/sections/formulas/pages';

/** تعديل تركيبة - المكونات وطريقة العمل والتحذيرات والنصائح */
export default async function EditFormulaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <FormulaFormPage editId={id} />;
}
