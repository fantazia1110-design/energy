import type { SectionId } from '@/settings';
import { FormulaFormPage } from '@/sections/pages';

/** إضافة تركيبة جديدة - القسم */
export default async function SectionNewFormulaPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <FormulaFormPage sectionId={sectionId} />;
}
