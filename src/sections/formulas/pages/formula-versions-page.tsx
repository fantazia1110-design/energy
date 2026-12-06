import FormulaVersionsView from '@/components/sections/views/FormulaVersionsView';
import { FormulaStoreGate } from './formula-store-gate';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for the formula versions list. */
export function FormulaVersionsPage({ sectionId, id }: { sectionId?: SectionId; id: string }) {
  return (
    <FormulaStoreGate sectionId={sectionId} id={id}>
      <FormulaVersionsView sectionId={sectionId} id={id} />
    </FormulaStoreGate>
  );
}

export default FormulaVersionsPage;
