import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('cosmetics', 'formulas');
}

import { FormulaFormPage } from '@/sections/formulas/pages';

/** تعديل تركيبة - قسم مستحضرات التجميل */
export default async function CosmeticsEditFormulaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <FormulaFormPage sectionId="cosmetics" editId={id} />;
}
