import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('perfumes', 'formulas');
}

import { FormulaVersionsPage } from '@/sections/formulas/pages';

export default async function PerfumesFormulaVersionsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <FormulaVersionsPage sectionId="perfumes" id={id} />;
}
