import SalesView from '@/components/sections/views/SalesView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for the sales list. */
export function SalesListPage({ sectionId }: { sectionId?: SectionId }) {
  return <SalesView sectionId={sectionId} />;
}

export default SalesListPage;
