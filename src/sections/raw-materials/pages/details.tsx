import RawMaterialDetailsView from '@/components/sections/views/RawMaterialDetailsView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for material details. */
export function RawMaterialDetailsPage({ sectionId }: { sectionId?: SectionId }) {
  return <RawMaterialDetailsView sectionId={sectionId} />;
}

export default RawMaterialDetailsPage;
