import CustomerFormView from '@/components/sections/views/CustomerFormView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for create/edit forms. */
export function CustomerFormPage({ id, sectionId }: { id?: string; sectionId?: SectionId }) {
  return <CustomerFormView id={id} sectionId={sectionId} />;
}

export default CustomerFormPage;
