import SalesInvoicesTabs from '@/components/sections/SalesInvoicesTabs';

/** الفواتير والمبيعات في صفحة واحدة بتابين — نفس الشاشتين بنفس الوظائف */
export default function Page() {
  return <SalesInvoicesTabs sectionId="detergents" initialTab="invoices" />;
}
