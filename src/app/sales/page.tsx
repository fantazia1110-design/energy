import { SalesInvoicesTabs } from '@/components/sections/shared';

/** الفواتير والمبيعات في صفحة واحدة بتابين — نفس الشاشتين بنفس الوظائف */
export default function Page() {
  return <SalesInvoicesTabs initialTab="sales" />;
}
