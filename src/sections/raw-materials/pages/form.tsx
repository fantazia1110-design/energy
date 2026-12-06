import RawMaterialForm from '@/components/sections/views/RawMaterialForm';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for create/edit forms. */
export function RawMaterialFormPage({ id, sectionId }: { id?: string; sectionId?: SectionId }) {
  return <RawMaterialForm id={id} sectionId={sectionId} />;
}

export default RawMaterialFormPage;
