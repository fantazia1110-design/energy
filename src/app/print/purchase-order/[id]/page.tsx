
/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
export const dynamicParams = true;

export function generateStaticParams() {
  return [{ id: 'demo-1' }, { id: 'demo-2' }];
}

import { getOrganizationProfile } from '@/lib/server';
import { headers } from 'next/headers';
import { getSessionFromRequest } from '@/lib/server';
import { notFound } from 'next/navigation';
import { db } from '@/db';
import { organizations } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { getPurchaseOrder } from '@/lib/server';
import { PurchaseOrderDocument } from '@/components/purchases';
import PrintActions from '@/app/print/PrintActions';

export const dynamic = 'force-dynamic';

/**
 * عرض فاتورة أمر الشراء — المستند فقط، بصفحة مستقلة لمن يفتحه برابط مباشر.
 * نفس المكوّن الذي يظهر داخل نفس الصفحة (طبقة المعاينة بدون أي أزرار).
 */
export default async function PurchaseOrderPrintPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSessionFromRequest(await headers());
  if (!session) notFound();

  let po: Awaited<ReturnType<typeof getPurchaseOrder>>;
  try {
    po = await getPurchaseOrder(db, id);
  } catch {
    notFound();
  }

  if (po.organizationId && po.organizationId !== session.organizationId) notFound();
  const org = await getOrganizationProfile(session.organizationId);

  return (
    <>
      <PrintActions />
      <PurchaseOrderDocument
      variant="page"
      po={{
        ...po,
        organization: org
          ? { id: org.id, name: org.name, address: org.address ?? null, phone: org.phone ?? null, email: org.email ?? null, taxNumber: org.taxNumber ?? null }
          : null,
      }}
      />
    </>
  );
}
