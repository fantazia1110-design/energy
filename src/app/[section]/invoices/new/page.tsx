import type { SectionId } from '@/config/sections';
import { InvoiceFormPage } from '@/sections/invoices/pages';

export default async function SectionNewInvoicePage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <InvoiceFormPage sectionId={sectionId} />;
}
