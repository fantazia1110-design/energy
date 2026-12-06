import SuppliersView from '@/components/sections/views/SuppliersView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for the suppliers list. */
export function SuppliersListPage({ sectionId }: { sectionId?: SectionId }) {
  return <SuppliersView sectionId={sectionId} />;
}

export default SuppliersListPage;
