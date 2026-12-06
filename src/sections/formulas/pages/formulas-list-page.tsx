import FormulasView from '@/components/sections/views/FormulasView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for the formulas list. */
export function FormulasListPage({ sectionId }: { sectionId?: SectionId }) {
  return <FormulasView sectionId={sectionId} />;
}

export default FormulasListPage;
