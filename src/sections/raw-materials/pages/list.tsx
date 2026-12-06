import RawMaterialsView from '@/components/sections/views/RawMaterialsView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for the raw-materials list. */
export function RawMaterialsListPage({ sectionId }: { sectionId?: SectionId }) {
  return <RawMaterialsView sectionId={sectionId} />;
}

export default RawMaterialsListPage;
