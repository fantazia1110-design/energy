/**
 * الأرصدة الافتتاحية — قيد واحد sourceType='opening' يوم التفعيل.
 *
 * الفكرة: البرنامج اشتغل قبل المحاسبة، فالعملاء والموردين عندهم أرصدة في الـsubledger.
 * القيد ده بيفتح الدفاتر على نفس الأرصدة:
 *   مدين 1200 العملاء     = مجموع customers.balance الموجبة (سطر لكل عميل)
 *   دائن 2100 الموردون    = مجموع suppliers.balance الموجبة (سطر لكل مورد)
 *   مدين المخزون          = تقدير: كمية × تكلفة (منتجات / خامات / عبوات)
 *   مدين النقدية/البنك/المحافظ = أرقام يدخلها المستخدم
 *   والفرق يقفل على 3900 «أرصدة افتتاحية» (دائن لو الأصول أكبر).
 *
 * القيد بيتعمل مرة واحدة بس: لو فيه قيد opening موجود بيترفض.
 */
import { eq, gt as sqlGt, sql } from 'drizzle-orm';
import { customers, journalEntries, journalLines, packagingItems, products, rawMaterials, suppliers } from '@/db/schema';
import { add, dec, mul, sub, toFixed, type Dec } from './decimal';
import { AccountingError, postEntry, type JournalLineInput } from './accounting-service';
import type { DbExecutor } from './server-db';

export interface OpeningPartyRow {
  id: string;
  name: string;
  /** رصيد الـsubledger (customers.balance / suppliers.balance) */
  balance: string;
  /** اللي اترحّل بالفعل في الدفتر لنفس الطرف */
  inGl: string;
  /** المطلوب ترحيله = balance - inGl (مش بنكرّر اللي في الدفتر) */
  opening: string;
}

export interface OpeningInventory {
  products: string;
  raw: string;
  packaging: string;
  total: string;
}

export interface OpeningPreview {
  ar: { total: string; rows: OpeningPartyRow[] };
  ap: { total: string; rows: OpeningPartyRow[] };
  inventory: OpeningInventory;
  alreadyPosted: { id: string; entryNumber: string; entryDate: string } | null;
}

const nameOf = (n: unknown): string => {
  const v = n as { ar?: string; en?: string } | string | null;
  if (!v) return '';
  if (typeof v === 'string') return v;
  return v.ar || v.en || '';
};

/** معاينة الأرصدة الافتتاحية قبل أي كتابة — بتقرأ من القاعدة نفسها. */
export async function previewOpeningBalances(tx: DbExecutor): Promise<OpeningPreview> {
  const cust = await tx
    .select({ id: customers.id, name: customers.name, balance: customers.balance })
    .from(customers)
    .where(sqlGt(customers.balance, '0'));
  const supp = await tx
    .select({ id: suppliers.id, name: suppliers.name, balance: suppliers.balance })
    .from(suppliers)
    .where(sqlGt(suppliers.balance, '0'));

  // الجداول التلاتة مختلفة، فبنجمع كل واحد لوحده (الـjoin فوق بيفضل صف واحد لكل منتج)
  const [raw] = await tx
    .select({
      v: sql<string>`coalesce(sum(greatest(coalesce(${rawMaterials.currentQuantity},0),0) * greatest(coalesce(${rawMaterials.avgCost},0),0)),0)`,
    })
    .from(rawMaterials);
  const [pack] = await tx
    .select({
      v: sql<string>`coalesce(sum(greatest(coalesce(${packagingItems.currentQuantity},0),0) * greatest(coalesce(${packagingItems.avgCost},0),0)),0)`,
    })
    .from(packagingItems);
  const [prod] = await tx
    .select({
      v: sql<string>`coalesce(sum(greatest(coalesce(${products.currentQuantity},0),0) * greatest(coalesce(nullif(${products.avgCost},0), nullif(${products.productionCost},0), ${products.purchasePrice}, 0),0)),0)`,
    })
    .from(products);

  const [posted] = await tx
    .select({ id: journalEntries.id, entryNumber: journalEntries.entryNumber, entryDate: journalEntries.entryDate })
    .from(journalEntries)
    .where(eq(journalEntries.sourceType, 'opening'))
    .limit(1);

  // اللي اترحّل بالفعل لكل طرف في الدفتر — عشان قيد الافتتاحي ميعدّش الرصيد مرتين
  const glCust = await tx
    .select({ partyId: journalLines.partyId, net: sql<string>`coalesce(sum(${journalLines.debit} - ${journalLines.credit}),0)` })
    .from(journalLines)
    .innerJoin(journalEntries, eq(journalEntries.id, journalLines.entryId))
    .where(sql`${journalEntries.status} in ('posted','reversed') and ${journalLines.partyType} = 'customer' and ${journalLines.partyId} is not null`)
    .groupBy(journalLines.partyId);
  const glSupp = await tx
    .select({ partyId: journalLines.partyId, net: sql<string>`coalesce(sum(${journalLines.credit} - ${journalLines.debit}),0)` })
    .from(journalLines)
    .innerJoin(journalEntries, eq(journalEntries.id, journalLines.entryId))
    .where(sql`${journalEntries.status} in ('posted','reversed') and ${journalLines.partyType} = 'supplier' and ${journalLines.partyId} is not null`)
    .groupBy(journalLines.partyId);
  const glCustMap = new Map(glCust.map((r) => [r.partyId as string, dec(r.net)]));
  const glSuppMap = new Map(glSupp.map((r) => [r.partyId as string, dec(r.net)]));

  const mk = (id: string, nm: unknown, bal: string | number | null | undefined, glNet: Dec): OpeningPartyRow => {
    const balance = dec(bal ?? '0');
    const opening = sub(balance, glNet);
    return {
      id,
      name: nameOf(nm),
      balance: toFixed(balance, 2),
      inGl: toFixed(glNet, 2),
      opening: toFixed(opening > 0n ? opening : 0n as Dec, 2),
    };
  };
  const arRows = cust.map((c) => mk(c.id, c.name, c.balance, glCustMap.get(c.id) ?? (0n as Dec)));
  const apRows = supp.map((s) => mk(s.id, s.name, s.balance, glSuppMap.get(s.id) ?? (0n as Dec)));
  const invProducts = toFixed(dec(prod?.v), 2);
  const invRaw = toFixed(dec(raw?.v), 2);
  const invPack = toFixed(dec(pack?.v), 2);

  return {
    ar: { total: toFixed(arRows.reduce((s, r) => add(s, dec(r.opening)), 0n as Dec), 2), rows: arRows },
    ap: { total: toFixed(apRows.reduce((s, r) => add(s, dec(r.opening)), 0n as Dec), 2), rows: apRows },
    inventory: {
      products: invProducts,
      raw: invRaw,
      packaging: invPack,
      total: toFixed(add(add(dec(invProducts), dec(invRaw)), dec(invPack)), 2),
    },
    alreadyPosted: posted ? { id: posted.id, entryNumber: posted.entryNumber, entryDate: String(posted.entryDate) } : null,
  };
}

export interface PostOpeningParams {
  date?: Date;
  cash?: string;
  bank?: string;
  wallet?: string;
  includeInventory?: boolean;
  createdBy?: string | null;
  organizationId?: string | null;
}

/** ترحيل قيد الافتتاحي — بيترفض لو فيه قيد opening سابق. */
export async function postOpeningBalances(tx: DbExecutor, p: PostOpeningParams = {}) {
  const preview = await previewOpeningBalances(tx);
  if (preview.alreadyPosted) {
    throw new AccountingError(`الأرصدة الافتتاحية اترحّلت قبل كده في القيد ${preview.alreadyPosted.entryNumber}`);
  }

  const arTotal = dec(preview.ar.total);
  const apTotal = dec(preview.ap.total);
  const cash = dec(p.cash ?? '0');
  const bank = dec(p.bank ?? '0');
  const wallet = dec(p.wallet ?? '0');
  const inv = p.includeInventory === false ? { products: '0', raw: '0', packaging: '0', total: '0' } : preview.inventory;

  const lines: JournalLineInput[] = [];
  for (const r of preview.ar.rows) {
    if (dec(r.opening) > 0n) lines.push({ account: 'ar_customers', debit: r.opening, partyType: 'customer', partyId: r.id });
  }
  for (const r of preview.ap.rows) {
    if (dec(r.opening) > 0n) lines.push({ account: 'ap_suppliers', credit: r.opening, partyType: 'supplier', partyId: r.id });
  }
  if (dec(inv.products) > 0n) lines.push({ account: 'inv_product', debit: inv.products });
  if (dec(inv.raw) > 0n) lines.push({ account: 'inv_raw', debit: inv.raw });
  if (dec(inv.packaging) > 0n) lines.push({ account: 'inv_packaging', debit: inv.packaging });
  if (cash > 0n) lines.push({ account: 'cash', debit: cash });
  if (bank > 0n) lines.push({ account: 'bank', debit: bank });
  if (wallet > 0n) lines.push({ account: 'wallet', debit: wallet });

  const debitTotal = lines.reduce((s, l) => add(s, dec(l.debit ?? '0')), 0n as Dec);
  const creditTotal = lines.reduce((s, l) => add(s, dec(l.credit ?? '0')), 0n as Dec);
  const diff = sub(debitTotal, creditTotal);
  if (diff > 0n) lines.push({ account: 'opening_equity', credit: diff });
  else if (diff < 0n) lines.push({ account: 'opening_equity', debit: sub(0n as Dec, diff) });

  if (lines.length === 0) throw new AccountingError('مفيش أرصدة تترحّل: العملاء والموردين والمخزون والنقدية كلهم صفر');

  const entry = await postEntry(tx, {
    sourceType: 'opening',
    sourceId: null,
    description: 'أرصدة افتتاحية',
    date: p.date ?? new Date(),
    createdBy: p.createdBy ?? null,
    organizationId: p.organizationId ?? null,
    lines,
  });
  return { entry, preview };
}
