import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('cosmetics', 'formulas');
}

import { FormulaDetailPage } from '@/sections/formulas/pages';

/** تفاصيل تركيبة - قسم مستحضرات التجميل */
export default async function CosmeticsFormulaDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <FormulaDetailPage sectionId="cosmetics" id={id} />;
}
