import { Suspense } from 'react';
import { InvoicesTabsClient } from './InvoicesTabsClient';

/** الفواتير والمبيعات وقوائم الأسعار والفاتورة الإلكترونية في صفحة واحدة بتابات */
export default function Page() {
  return (
    <Suspense fallback={null}>
      <InvoicesTabsClient />
    </Suspense>
  );
}
