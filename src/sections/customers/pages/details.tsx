import CustomerDetailView from '@/components/sections/views/CustomerDetailView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for customer details. */
export function CustomerDetailViewPage({ id, sectionId }: { id: string; sectionId?: SectionId }) {
  return <CustomerDetailView id={id} sectionId={sectionId} />;
}

export default CustomerDetailViewPage;
