import FormulaFormView from '@/components/sections/views/FormulaFormView';
import { FormulaStoreGate } from './formula-store-gate';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for the formula form. */
export function FormulaFormPage({ sectionId, editId }: { sectionId?: SectionId; editId?: string }) {
  if (editId) {
    return (
      <FormulaStoreGate sectionId={sectionId} id={editId}>
        <FormulaFormView sectionId={sectionId} editId={editId} />
      </FormulaStoreGate>
    );
  }
  return <FormulaFormView sectionId={sectionId} />;
}

export default FormulaFormPage;
