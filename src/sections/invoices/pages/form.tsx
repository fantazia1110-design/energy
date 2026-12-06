import InvoiceFormView from '@/components/sections/views/InvoiceFormView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for the invoice form. */
export function InvoiceFormPage({ sectionId, title }: { sectionId?: SectionId; title?: string }) {
  return <InvoiceFormView sectionId={sectionId} title={title} />;
}

export default InvoiceFormPage;
