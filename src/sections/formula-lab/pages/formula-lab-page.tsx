import FormulaLabView from '@/components/sections/views/FormulaLabView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for the formula lab. */
export function FormulaLabPage({ sectionId }: { sectionId?: SectionId }) {
  return <FormulaLabView sectionId={sectionId} />;
}

export default FormulaLabPage;
