import { allDemoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return allDemoParams('formulas');
}

import { FormulaVersionsPage as FormulaVersionsPageView } from '@/sections/formulas/pages';

export default async function FormulaVersionsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <FormulaVersionsPageView id={id} />;
}
