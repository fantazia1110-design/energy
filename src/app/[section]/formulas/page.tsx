import type { SectionId } from '@/config/sections';
import { FormulasListPage } from '@/sections/formulas/pages';

/** صفحة التركيبات داخل القسم */
export default async function SectionFormulasPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <FormulasListPage sectionId={sectionId} />;
}
