import DebtsView from '@/components/sections/views/DebtsView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for the debts list. */
export function DebtsListPage({ sectionId }: { sectionId?: SectionId }) {
  return <DebtsView sectionId={sectionId} />;
}

export default DebtsListPage;
