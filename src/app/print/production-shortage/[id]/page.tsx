
/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
export const dynamicParams = true;

export function generateStaticParams() {
  return [{ id: 'demo-1' }, { id: 'demo-2' }];
}

import { getOrganizationProfile } from '@/lib/organization-profile';
import { headers } from 'next/headers';
import { getSessionFromRequest } from '@/lib/auth';
import { notFound } from 'next/navigation';
import { db } from '@/db';
import { organizations, productionBatches } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { buildBatchPlan } from '@/lib/production-service';
import { mul, toFixed, toNumber } from '@/lib/decimal';
import ProductionShortageDocument, {
  type ShortageRow,
} from '@/components/production/ProductionShortageDocument';
import PrintActions from '@/app/print/PrintActions';

export const dynamic = 'force-dynamic';

/**
 * تقرير النواقص المطبوع لأمر التصنيع — «فاتورة» بالشكل نفسه الذي تُطبع
 * به فاتورة المشتريات: يجمع كل صنف ناقص باسمه وكميته الناقصة، وكل
 * صنف فائض بكميته الفائضة، مع التكلفة التقديرية للصرف.
 */
export default async function ProductionShortagePrintPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{quantity?: string; kind?: string}>;
}) {
  const { id } = await params;
  const session = await getSessionFromRequest(await headers());
  if (!session) notFound();
  const [guardBatch] = await db.select({ organizationId: productionBatches.organizationId }).from(productionBatches).where(eq(productionBatches.id, id)).limit(1);
  if (!guardBatch || (guardBatch.organizationId && guardBatch.organizationId !== session.organizationId)) notFound();
  const query = await searchParams;
  const kind = ['raw_material','packaging'].includes(query.kind || '') ? query.kind : undefined;

  let plan: Awaited<ReturnType<typeof buildBatchPlan>>;
  try {
    plan = await db.transaction(async (tx) => buildBatchPlan(tx, id, query.quantity));
  } catch {
    notFound();
  }

  const [batch] = await db
    .select()
    .from(productionBatches)
    .where(eq(productionBatches.id, id))
    .limit(1);
  if (!batch) notFound();

  const org = await getOrganizationProfile(session.organizationId);

  const toRow = (line: (typeof plan.requirements)[number], mode: 'short' | 'extra'): ShortageRow => ({
    kind: line.kind,
    name: line.name,
    code: line.code,
    requiredQty: toFixed(line.requiredQty, 4),
    availableQty: toFixed(line.available, 4),
    shortageQty:
      mode === 'short' ? toFixed(line.requiredQty - line.available, 4) : '0',
    surplusQty: mode === 'extra' ? toFixed(line.surplusQty, 4) : '0',
    unit: line.stockUnitSymbol || '',
    unitPrice: toFixed(line.unitPrice, 4),
    // تكلفة الصرف على الكمية الناقصة فقط — line.cost تكلفة المطلوب كله.
    estimatedCost:
      mode === 'short'
        ? toFixed(mul(line.requiredQty - line.available, line.unitPrice), 2)
        : '0',
  });

  const shortages = plan.shortages.filter(line => !kind || line.kind === kind).map((line) => toRow(line, 'short'));
  const surpluses = plan.requirements
    .filter((line) => (!kind || line.kind === kind) && line.surplusQty > 0n)
    .map((line) => toRow(line, 'extra'));

  const rawLines = plan.requirements.filter((line) => line.kind === 'raw_material');
  const packagingLines = plan.requirements.filter((line) => line.kind === 'packaging');
  // الكميات مخزّنة كأعداد صحيحة مُسلّطة (bigint × 6 خانات) — لازم toNumber
  // لتقسيمها على المعامل قبل العرض، وإلا ظهرت بملايين.
  const pieces = packagingLines.reduce((sum, line) => sum + toNumber(line.requiredQty), 0);

  return (
    <>
      <PrintActions />
      <ProductionShortageDocument
      data={{
        batchNumber: plan.batchNumber,
        productName: plan.productName,
        productImage: plan.productImage,
        formulaName: plan.formulaName,
        plannedQuantity: toFixed(plan.plannedQuantity, 4),
        batchQuantity: toFixed(plan.batchQuantity, 4),
        unit: plan.unit,
        rawCount: rawLines.length,
        packagingCount: packagingLines.length,
        pieces: String(pieces),
        createdAt: batch.createdAt ? new Date(batch.createdAt).toISOString() : null,
        organization: org
          ? {
              id: org.id,
              name: org.name,
              address: org.address ?? null,
              phone: org.phone ?? null,
              email: org.email ?? null,
              taxNumber: org.taxNumber ?? null,
            }
          : null,
      }}
      shortages={shortages}
      surpluses={surpluses}
      />
    </>
  );
}
