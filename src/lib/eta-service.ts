/**
 * ربط الفاتورة الإلكترونية ETA ببيانات البرنامج: يبني payload من فاتورة
 * قائمة (عميل/بنود/منتجات/بيانات المؤسسة) ويحفظه مع نتيجة التحقق.
 * لا إرسال للمصلحة ولا توقيع ولا بيانات اعتماد في هذه الشريحة — المستند
 * الجاهز (ready) ينتظر مرحلة الإرسال، والناقص (draft) يحمل أخطاءه صريحة.
 */
import { and, desc, eq, inArray, isNull, or, sql } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import {
  customers,
  etaDocuments,
  invoiceItems,
  invoices,
  organizations,
  products,
  settings,
  units,
} from '@/db/schema';
import { add, dec, div, gt, mul, sub, toFixed } from './decimal';
import {
  buildEtaDocument,
  etaUnitTypeForSymbol,
  type EtaAddress,
  type EtaLineInput,
  type EtaParty,
} from './eta-core';
import type { DbClient, DbExecutor } from './server-db';

export class EtaError extends Error {
  status = 400;
  details?: unknown;
  constructor(message: string, details?: unknown) {
    super(message);
    this.name = 'EtaError';
    this.details = details;
    if (details && typeof details === 'object' && 'status' in details) {
      const status = Number((details as { status?: unknown }).status);
      if (Number.isInteger(status) && status >= 400 && status <= 599) this.status = status;
    }
  }
}

export interface EtaPartyOverride {
  type?: 'B' | 'P' | 'F';
  id?: string;
  name?: string;
  address?: Partial<EtaAddress>;
}

export interface EtaLineOverride {
  itemCode?: string;
  itemType?: 'GS1' | 'EGS';
  unitType?: string;
  taxRate?: string | number;
  taxSubType?: string;
  description?: string;
}

export interface CreateEtaDocumentParams {
  invoiceId: string;
  documentType?: 'I' | 'C' | 'D';
  taxpayerActivityCode: string;
  internalID?: string;
  dateTimeIssued?: string;
  issuer?: EtaPartyOverride;
  receiver?: EtaPartyOverride;
  /** تجاوزات بنود بمفتاح productId (كود الصنف/الوحدة/الضريبة) */
  lineOverrides?: Record<string, EtaLineOverride>;
  organizationId?: string | null;
  createdBy?: string | null;
  /** قسم الصفحة الطالبة: فاتورة من قسم آخر تُخفى كأنها غير موجودة. */
  section?: string | null;
}

const str = (v: unknown): string | null =>
  typeof v === 'string' && v.trim() ? v.trim() : null;

function localizedName(name: unknown): string {
  if (typeof name === 'string') return name;
  if (name && typeof name === 'object') {
    const n = name as { ar?: string; en?: string };
    return n.ar || n.en || '';
  }
  return '';
}

function mergeParty(base: EtaParty, override?: EtaPartyOverride): EtaParty {
  if (!override) return base;
  return {
    type: override.type || base.type,
    id: override.id || base.id,
    name: override.name || base.name,
    address: { ...base.address, ...(override.address || {}) },
  };
}

export async function buildEtaDocumentForInvoice(tx: DbExecutor, params: CreateEtaDocumentParams) {
  if (!params.invoiceId) throw new EtaError('الفاتورة مطلوبة');
  if (!params.taxpayerActivityCode) throw new EtaError('كود نشاط الممول مطلوب');

  const [invoice] = await tx.select().from(invoices).where(eq(invoices.id, params.invoiceId)).limit(1);
  if (!invoice) throw new EtaError('الفاتورة غير موجودة', { status: 404 });
  if (params.organizationId && invoice.organizationId && invoice.organizationId !== params.organizationId) {
    throw new EtaError('الفاتورة غير موجودة', { status: 404 });
  }
  if (params.section && invoice.section && invoice.section !== params.section) {
    throw new EtaError('الفاتورة غير موجودة', { status: 404 });
  }
  if (invoice.status === 'cancelled') throw new EtaError('لا يمكن بناء مستند ETA لفاتورة ملغاة');

  const [customer] = await tx.select().from(customers).where(eq(customers.id, invoice.customerId)).limit(1);
  if (!customer) throw new EtaError('عميل الفاتورة غير موجود', { status: 404 });

  const items = await tx.select().from(invoiceItems).where(eq(invoiceItems.invoiceId, invoice.id));
  if (items.length === 0) throw new EtaError('الفاتورة بلا بنود');
  const productRows = await tx.select().from(products)
    .where(inArray(products.id, [...new Set(items.map((i) => i.productId))]));
  const productById = new Map(productRows.map((p) => [p.id, p]));
  const unitIds = [...new Set(productRows.map((p) => p.unitId).filter(Boolean))] as string[];
  const unitRows = unitIds.length
    ? await tx.select().from(units).where(inArray(units.id, unitIds))
    : [];
  const unitSymbolById = new Map(unitRows.map((u) => [u.id, u.symbol]));

  // بيانات المُصدِر: إعدادات المؤسسة المحفوظة تتقدم على صف organizations.
  const orgId = params.organizationId || invoice.organizationId || null;
  const [org] = orgId
    ? await tx.select().from(organizations).where(eq(organizations.id, orgId)).limit(1)
    : await tx.select().from(organizations).limit(1);
  const [profileRow] = await tx.select().from(settings)
    .where(eq(settings.key, 'organization.profile')).limit(1);
  const profile = (profileRow?.value ?? {}) as Record<string, unknown>;

  const issuerBase: EtaParty = {
    type: 'B',
    id: str(profile.taxNumber) || org?.taxNumber || '',
    name: str(profile.name) || localizedName(org?.name),
    address: {
      branchID: '0',
      country: 'EG',
      street: str(profile.address) || org?.address || undefined,
    },
  };
  const issuer = mergeParty(issuerBase, params.issuer);

  const customerTaxId = customer.taxNumber || '';
  const receiverBase: EtaParty = {
    type: /^\d{9}$/.test(customerTaxId.replace(/[\s-]/g, '')) ? 'B' : 'P',
    id: customerTaxId,
    name: localizedName(customer.name),
    address: { country: 'EG', street: customer.address || undefined },
  };
  const receiver = mergeParty(receiverBase, params.receiver);

  // نسبة الضريبة: المحفوظة على الفاتورة، وإلا مشتقة من قيمتها على الخاضع.
  const taxable = sub(dec(invoice.subtotal), dec(invoice.discountAmount));
  const taxRate = gt(dec(invoice.taxPercentage), 0)
    ? dec(invoice.taxPercentage)
    : gt(dec(invoice.taxAmount), 0) && gt(taxable, 0)
      ? div(mul(dec(invoice.taxAmount), dec(100)), taxable)
      : dec(0);

  const currencySold = (invoice.currencyCode || invoice.baseCurrencyCode || 'EGP').toUpperCase();
  const exchangeRate = dec(invoice.exchangeRate ?? '1');

  const lines: EtaLineInput[] = items.map((item) => {
    const product = productById.get(item.productId);
    const override = params.lineOverrides?.[item.productId];
    const quantity = dec(item.quantity);
    // إجمالي البند وخصمه محفوظان بالأساسية؛ سعر الوحدة بالجنيه يُشتق منهما.
    const unitValueEgp = gt(quantity, 0)
      ? div(add(dec(item.total), dec(item.discountAmount)), quantity)
      : dec(0);
    const barcode = product?.barcode?.trim() || '';
    const fallbackCode = product?.sku?.trim() || product?.code?.trim() || '';
    const itemCode = override?.itemCode
      || product?.etaItemCode?.trim()
      || barcode
      || (fallbackCode && issuer.id ? `EGS-${issuer.id.replace(/[\s-]/g, '')}-${fallbackCode}` : fallbackCode);
    const itemType = override?.itemType
      || (product?.etaItemType as 'GS1' | 'EGS' | null)
      || (/^\d{8,14}$/.test(itemCode) ? 'GS1' : 'EGS');
    const unitType = override?.unitType
      || product?.etaUnitType?.trim()
      || etaUnitTypeForSymbol(product?.unitId ? unitSymbolById.get(product.unitId) : null)
      || '';
    return {
      description: override?.description || localizedName(product?.name) || 'صنف',
      itemType,
      itemCode,
      unitType,
      quantity: toFixed(quantity, 4),
      unitValueEgp: toFixed(unitValueEgp, 4),
      currencySold,
      ...(currencySold !== 'EGP'
        ? { amountSold: item.unitPrice, currencyExchangeRate: toFixed(exchangeRate, 6) }
        : {}),
      discountAmount: item.discountAmount ?? '0',
      internalCode: product?.code || product?.sku || undefined,
      taxRate: override?.taxRate ?? toFixed(taxRate, 4),
      ...(override?.taxSubType ? { taxSubType: override.taxSubType } : {}),
    };
  });

  const built = buildEtaDocument({
    issuer,
    receiver,
    documentType: params.documentType || 'I',
    dateTimeIssued: params.dateTimeIssued || new Date(invoice.invoiceDate).toISOString(),
    taxpayerActivityCode: params.taxpayerActivityCode,
    internalID: params.internalID || invoice.invoiceNumber,
    extraDiscountAmount: invoice.discountAmount ?? '0',
    lines,
  });
  return { ...built, invoiceSection: invoice.section ?? null };
}

export async function createEtaDocument(tx: DbExecutor, params: CreateEtaDocumentParams) {
  const { payload, validation, invoiceSection } = await buildEtaDocumentForInvoice(tx, params);
  const documentType = String(payload.documentType || 'I');
  const internalId = String(payload.internalID || '');
  const organizationId = params.organizationId || null;
  const status = validation.errors.length === 0 ? 'ready' : 'draft';
  const now = new Date();
  const values = {
    organizationId,
    // قسم المستند هو قسم فاتورته دائمًا — كان يبقى NULL فيظهر في كل الأقسام.
    section: invoiceSection,
    invoiceId: params.invoiceId,
    documentType,
    documentTypeVersion: String(payload.documentTypeVersion || '1.0'),
    internalId,
    status,
    issuerTaxId: String((payload.issuer as { id?: string })?.id || '') || null,
    receiverTaxId: String((payload.receiver as { id?: string })?.id || '') || null,
    payload,
    validationErrors: validation.errors,
    validationWarnings: validation.warnings,
    totalAmount: toFixed(dec(String(payload.totalAmount ?? '0')), 2),
    createdBy: params.createdBy || null,
    updatedAt: now,
  };

  // إعادة البناء لنفس الرقم الداخلي تحدّث المسودة/الجاهز بدل التكرار،
  // لكن مستندًا أُرسل فعلًا لا يُمسّ (مرحلة الإرسال لاحقة).
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`eta:${organizationId || ''}:${documentType}:${internalId}`}))`);
  const [existing] = await tx.select().from(etaDocuments)
    .where(and(
      eq(etaDocuments.documentType, documentType),
      eq(etaDocuments.internalId, internalId),
      organizationId
        ? or(eq(etaDocuments.organizationId, organizationId), isNull(etaDocuments.organizationId))
        : isNull(etaDocuments.organizationId)
    ))
    .limit(1);
  if (existing) {
    if (existing.invoiceId && existing.invoiceId !== params.invoiceId) {
      throw new EtaError('يوجد مستند ETA بنفس الرقم الداخلي لفاتورة أخرى', { status: 409 });
    }
    if (!['draft', 'ready'].includes(existing.status)) {
      throw new EtaError('يوجد مستند ETA بنفس الرقم الداخلي وقد تجاوز مرحلة البناء', { status: 409 });
    }
    const [updated] = await tx.update(etaDocuments).set(values)
      .where(eq(etaDocuments.id, existing.id)).returning();
    return { document: updated, validation };
  }
  const [created] = await tx.insert(etaDocuments)
    .values({ id: uuidv4(), ...values, createdAt: now }).returning();
  return { document: created, validation };
}

export async function listEtaDocuments(
  dbClient: DbClient,
  filters: { invoiceId?: string | null; status?: string | null; limit?: number; organizationId?: string; section?: string | null } = {}
) {
  const conditions = [];
  if (filters.section) {
    // مستندات قديمة بلا قسم: قسمها هو قسم فاتورتها، لا «كل الأقسام».
    conditions.push(sql`(coalesce(${etaDocuments.section}, ${invoices.section}) = ${filters.section} or coalesce(${etaDocuments.section}, ${invoices.section}) is null)`);
  }
  if (filters.organizationId) {
    conditions.push(or(eq(etaDocuments.organizationId, filters.organizationId), isNull(etaDocuments.organizationId))!);
  }
  if (filters.invoiceId) conditions.push(eq(etaDocuments.invoiceId, filters.invoiceId));
  if (filters.status) conditions.push(eq(etaDocuments.status, filters.status));
  const rows = await dbClient.select({ doc: etaDocuments, invoiceSection: invoices.section })
    .from(etaDocuments)
    .leftJoin(invoices, eq(etaDocuments.invoiceId, invoices.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(etaDocuments.createdAt))
    .limit(Math.min(500, filters.limit || 100));
  return rows.map((r) => ({ ...r.doc, section: r.doc.section ?? r.invoiceSection ?? null }));
}

export async function getEtaDocument(dbClient: DbClient, id: string, organizationId?: string) {
  const [joined] = await dbClient.select({ doc: etaDocuments, invoiceSection: invoices.section })
    .from(etaDocuments)
    .leftJoin(invoices, eq(etaDocuments.invoiceId, invoices.id))
    .where(and(
      eq(etaDocuments.id, id),
      organizationId
        ? or(eq(etaDocuments.organizationId, organizationId), isNull(etaDocuments.organizationId))
        : undefined
    ))
    .limit(1);
  return joined ? { ...joined.doc, section: joined.doc.section ?? joined.invoiceSection ?? null } : null;
}
