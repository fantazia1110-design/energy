import InvoicesView from '@/components/sections/views/InvoicesView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for the invoices list. */
export function InvoicesListPage({ sectionId }: { sectionId?: SectionId }) {
  return <InvoicesView sectionId={sectionId} />;
}

export default InvoicesListPage;
