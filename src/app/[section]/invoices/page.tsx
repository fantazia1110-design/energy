import type { SectionId } from '@/config/sections';
import SalesInvoicesTabs from '@/components/sections/SalesInvoicesTabs';

/** الفواتير والمبيعات في صفحة واحدة بتابين — نفس الشاشتين بنفس الوظائف */
export default async function Page({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <SalesInvoicesTabs sectionId={sectionId} initialTab="invoices" />;
}
