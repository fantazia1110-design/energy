import type { SectionId } from '@/config/sections';
import { FormulaFormPage } from '@/sections/formulas/pages';

/** إضافة تركيبة جديدة - القسم */
export default async function SectionNewFormulaPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <FormulaFormPage sectionId={sectionId} />;
}
