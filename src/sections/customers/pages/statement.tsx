import CustomerStatementView from '@/components/sections/views/CustomerStatementView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for the customer statement. */
export function CustomerStatementViewPage({ id, sectionId }: { id: string; sectionId?: SectionId }) {
  return <CustomerStatementView id={id} sectionId={sectionId} />;
}

export default CustomerStatementViewPage;
