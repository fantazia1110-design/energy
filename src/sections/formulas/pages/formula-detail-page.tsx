import FormulaDetailView from '@/components/sections/views/FormulaDetailView';
import { FormulaStoreGate } from './formula-store-gate';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for a formula detail. */
export function FormulaDetailPage({ sectionId, id }: { sectionId?: SectionId; id: string }) {
  return (
    <FormulaStoreGate sectionId={sectionId} id={id}>
      <FormulaDetailView sectionId={sectionId} id={id} />
    </FormulaStoreGate>
  );
}

export default FormulaDetailPage;
