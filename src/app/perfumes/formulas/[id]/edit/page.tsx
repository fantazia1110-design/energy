import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('perfumes', 'formulas');
}

import { FormulaFormPage } from '@/sections/formulas/pages';

/** تعديل تركيبة - قسم العطور */
export default async function PerfumesEditFormulaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <FormulaFormPage sectionId="perfumes" editId={id} />;
}
