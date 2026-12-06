import CustomersView from '@/components/sections/views/CustomersView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for the customers list. */
export function CustomersListPage({ sectionId }: { sectionId?: SectionId }) {
  return <CustomersView sectionId={sectionId} />;
}

export default CustomersListPage;
