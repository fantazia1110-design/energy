import type { SectionId } from '@/settings';
import { FormulasListPage } from '@/sections/pages';

/** صفحة التركيبات داخل القسم */
export default async function SectionFormulasPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <FormulasListPage sectionId={sectionId} />;
}
