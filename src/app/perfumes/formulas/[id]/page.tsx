import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('perfumes', 'formulas');
}

import { FormulaDetailPage } from '@/sections/formulas/pages';

/** تفاصيل تركيبة - قسم العطور */
export default async function PerfumesFormulaDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <FormulaDetailPage sectionId="perfumes" id={id} />;
}
