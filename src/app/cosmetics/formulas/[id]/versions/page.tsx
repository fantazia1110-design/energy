import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('cosmetics', 'formulas');
}

import { FormulaVersionsPage } from '@/sections/formulas/pages';

export default async function CosmeticsFormulaVersionsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <FormulaVersionsPage sectionId="cosmetics" id={id} />;
}
