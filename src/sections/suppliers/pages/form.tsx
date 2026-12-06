import SuppliersForm from '@/components/sections/views/SuppliersForm';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for create/edit forms. */
export function SupplierFormPage({ id, sectionId }: { id?: string; sectionId?: SectionId }) {
  return <SuppliersForm id={id} sectionId={sectionId} />;
}

export default SupplierFormPage;
