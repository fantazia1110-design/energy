import { Suspense } from 'react';
import type { SectionId } from '@/config/sections';
import { InvoicesTabsClient } from './InvoicesTabsClient';

/** الفواتير والمبيعات وقوائم الأسعار والفاتورة الإلكترونية في صفحة واحدة بتابات */
export default async function Page({
  params,
}: {
  params: Promise<{ section: SectionId }>;
}) {
  const { section: sectionId } = await params;
  return (
    <Suspense fallback={null}>
      <InvoicesTabsClient sectionId={sectionId} />
    </Suspense>
  );
}
