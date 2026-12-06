import InvoiceDetailView from '@/components/sections/views/InvoiceDetailView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for invoice details. */
export function InvoiceDetailViewPage({ id, sectionId }: { id: string; sectionId?: SectionId }) {
  return <InvoiceDetailView id={id} sectionId={sectionId} />;
}

export default InvoiceDetailViewPage;
