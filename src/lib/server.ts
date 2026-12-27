/* ═══ server المركزي — ملفات مدموجة في server.ts (بانر باسم كل ملف أصلي). ═══ */

import { type SQL, and, asc, desc, eq, inArray, isNotNull, isNull, ne, or, sql, gt as sqlGt } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { alias } from 'drizzle-orm/pg-core';
import { ACCOUNT_SEED as SEED } from '@/lib/accounting';
import { areaOf, componentLabel, isValidSha256, validateManifest, verifyBufferSha256 } from '@/lib/backup';
import { type ChequeAction, type ChequeDirection, type ChequeEvent, type ChequeStatus, type DbClient, type DbExecutor, type Dec, type EtaAddress, type EtaLineInput, type EtaParty, type FefoAllocation, type LotInput, type LotItemType, type Permission, absDec, add, allocateByValue, allocateFefo, allocateWarehouseOutbound, buildEtaDocument, chequeJournalLines, chequePartyBalanceDelta, cmp, cogsUnitCost, computeExpiryDate, consumptionQuantity, daysUntilExpiry, dec, div, etaUnitTypeForSymbol, expiryAlertLevel, firstImage, formatDimensions, gt, gte, hasLotData, hasPermission, invoiceNumberFor, isContainerPackagingType, isPercentTotalValid, isZero, lt, maxFromNumbers, mergeSelectedPackaging, minDec, movingAverageCost, mul, neg, nextChequeStatus, normalizeLotNumber, percentOf, percentTotal, productAvgAfterOutput, receiptLineCost, requirementFor, returnTaxShare, roundTo, saleAmountsBase, scaleDec, seqNumberFor, sub, summarizeExpiryAlerts, toBaseCurrency, toDateOnly, toFixed, toNumber, validateLotInput } from '@/lib/core';
import { DEFAULT_CURRENCY_CODE } from '@/lib/currency';
import { type PriceSource, type PriceType, choosePriceList, isValidPriceTypeInput, parsePriceType, resolveDefaultUnitPriceBase } from '@/lib/pricing';
import { type ActualConsumptionInput, OPERATING_COST_FIELDS, type OperatingCosts, type QualityResult, type WipStage, bulkYield, canAdvanceWipStage, canCompleteFromStatus, consumptionVariance, isWipStage, normalizeCoaNumber, normalizeQualityResult, parseActualConsumption, qualityGate, resumeStatusForWipStage, statusForWipStage, summarizeVariance, wipStageForStatus } from '@/lib/production';
import { type PurchaseReturnRefundMethod, avgCostAfterReturn, maxReturnableQuantity, receiptLineReturnAmounts, settlePurchaseReturn } from '@/lib/purchases';
import { type NextRequest, NextResponse } from 'next/server';
import { execFile, spawn } from 'node:child_process';
import * as crypto from 'node:crypto';
import { createHash } from 'node:crypto';
import { closeSync, existsSync, fsyncSync, mkdirSync, openSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync, writeSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';
import { brotliDecompressSync } from 'node:zlib';
import { Pool } from 'pg';
import { db } from '@/db';
import { accounts, auditLogs, categories, chequeEvents, cheques, currencies, customerAccountMovements, customers, etaDocuments, formulaIngredients, formulaSteps, formulaVersions, formulas, goodsReceiptLines, goodsReceipts, idempotencyKeys, inventoryMovements, invoiceItems, invoicePayments, invoices, journalEntries, journalLines, organizations, packaging, packagingItems, payments, posHeldSales, posShifts, priceListItems, priceLists, productBarcodes, productPackaging, productionBatches, productionConsumption, productionPackagingConsumption, products, purchaseOrderLines, purchaseOrders, purchaseReturnLines, purchaseReturns, rawMaterialPrices, rawMaterials, roles, salesReturnItems, salesReturns, settings, stockLotAllocations, stockLots, stockReservations, stockTransferLines, stockTransfers, stocktakeLines, stocktakes, supplierAccountMovements, supplierPayments, suppliers, units, userSessions, users, warehouseStocks, warehouses } from '@/db/schema';
import { EXF_COLORS } from '@/design/palette/screens/core';
import { localClientMode } from '@/saas/local-client-policy.mjs';
import { verifyPlatformSession } from '@/saas/platform-auth.mjs';
import { type TenantIdentity, withTenantDrizzle } from '@/saas/tenant-drizzle.mjs';
import { v4 as uuidv4 } from 'uuid';
import 'server-only';
export { SCRYPT_N, SCRYPT_R, SCRYPT_P, SCRYPT_KEYLEN, SCRYPT_SALT_BYTES, SCRYPT_MAXMEM } from './password-core.mjs';
export { formatStoredHash, getActiveScryptCount, hashPassword, SemaphoreFullError, verifyPassword } from './password-core.mjs';
export type { ParsedStoredHash } from './password-core.mjs';

/* ═════════ src/lib/custom-role.ts (مدمج) ═════════ */
/**
 * صلاحيات الدور المخصص للمستخدم (users.role_key ← roles.permissions).
 * يرجع undefined لو لا دور مخصص، ومصفوفة (قد تكون فارغة) لو الدور مُحسوم —
 * ولو المفتاح يشير لدور غير موجود يرجع [] (فشل مغلق، لا رجوع للدور الجاهز).
 */
export async function loadCustomRolePermissions(
  database: NodePgDatabase,
  roleKey: string | null | undefined,
  organizationId: string | null | undefined,
): Promise<string[] | undefined> {
  if (!roleKey) return undefined;
  const [custom] = await database
    .select({ permissions: roles.permissions })
    .from(roles)
    .where(and(
      eq(roles.key, roleKey),
      // بلا منظمة على المستخدم (وضع الشركة الواحدة) يُبحث بالمفتاح فقط.
      organizationId
        ? or(eq(roles.organizationId, organizationId), isNull(roles.organizationId))
        : undefined,
    ))
    .limit(1);
  return Array.isArray(custom?.permissions) ? custom.permissions : [];
}

/* ═════════ src/lib/security-settings.ts (مدمج) ═════════ */
export const SECURITY_ENFORCE_KEY = 'security.enforce';
let cache: { at: number; value: boolean } | null = null;

/**
 * هل فرض الصلاحيات مفعّل؟ الافتراضي مفعّل (فشل مغلق) متى وُجدت قاعدة بيانات.
 * · `BRAVO_ENFORCE_PERMISSIONS=1` يفرضه دائمًا، و`=0` يوقفه صراحة (خارج SaaS/المحلي).
 * · إيقافه من الإعدادات يتطلب حفظ `security.enforce=false` صراحة؛ غياب الصف = مفعّل.
 * · بدون قاعدة بيانات (معاينة/تطوير) مفيش مستخدمين ولا جلسات أصلًا ⇒ الفرض
 *   مغلق بدل ما يرمي استثناء يخلّي `/api/auth/can` يرجّع 500 والبروكسي
 *   يحوّل **كل** صفحة إلى `/forbidden`.
 * · المدير (admin) يتجاوز كل الصلاحيات دائمًا، فالفرض لا يقفل حساب المدير.
 * · أي خطأ حقيقي في قراءة القاعدة يظل يظهر كخطأ (مش بنخفي أعطال الإنتاج).
 */
export async function isEnforcementOn(): Promise<boolean> {
  if (localClientMode() || process.env.BRAVO_SAAS_MODE === '1' || process.env.BRAVO_ENFORCE_PERMISSIONS === '1') return true;
  if (process.env.BRAVO_ENFORCE_PERMISSIONS === '0') return false;
  if (cache && Date.now() - cache.at < 2000) return cache.value;
  if (!process.env.DATABASE_URL) return false;
  const [row] = await db.select({ value: settings.value }).from(settings).where(eq(settings.key, SECURITY_ENFORCE_KEY)).limit(1);
  const value = row?.value !== false;
  cache = { at: Date.now(), value };
  return value;
}

/* ═════════ src/lib/academy-api.ts (مدمج) ═════════ */
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function fail(error: string, status = 400) {
  return NextResponse.json({ success: false, error }, { status });
}

/** نص اختياري: يرجع null لو فاضي، ويقص الطول */
export function optText(v: unknown, max = 5000): string | null {
  if (v == null) return null;
  const s = String(v).trim();
  return s ? s.slice(0, max) : null;
}

/** نص متعدد اللغات { ar } أو null */
export function optLocalized(v: unknown, max = 20000): { ar: string } | null {
  const s = optText(v, max);
  return s ? { ar: s } : null;
}

/** رابط http/https أو مسار داخلي فقط */
export function safeUrl(v: unknown): string | null | undefined {
  const s = optText(v, 2000);
  if (!s) return null;
  if (s.startsWith('/') && !s.startsWith('//')) return s;
  try {
    const u = new URL(s);
    return u.protocol === 'http:' || u.protocol === 'https:' ? s : undefined;
  } catch {
    return undefined;
  }
}

export function optUuid(v: unknown): string | null | undefined {
  if (v == null || v === '') return null;
  return typeof v === 'string' && UUID_RE.test(v) ? v : undefined;
}

/** هل صاحب الطلب يقدر يرى المسودات؟ (academy:edit). لو فرض الصلاحيات مقفول: نعم، زي باقي البرنامج. */
export async function canManageAcademy(request: NextRequest): Promise<boolean> {
  if (!(await isEnforcementOn())) return true;
  const session = await getSessionFromRequest(request.headers);
  if (!session) return false;
  const [row] = await db
    .select({ role: users.role, roleKey: users.roleKey, permissions: users.permissions, isActive: users.isActive, organizationId: users.organizationId })
    .from(users)
    .where(eq(users.id, session.userId));
  if (!row || !row.isActive) return false;
  const custom = await loadCustomRolePermissions(db, row.roleKey, row.organizationId);
  return hasPermission(row.role, row.permissions, 'academy:edit', custom);
}

export const MANAGE_FORBIDDEN = 'ليست لديك صلاحية لعرض المسودات';

/**
 * تحليل جسم كتاب (إنشاء/تعديل) — مكانه هنا لأن ملفات route لا يجوز أن تُصدّر
 * غير معالجات HTTP؛ التصدير من route.ts يوقف `next build` (تحقق أنواع المسارات).
 */
export function parseBookBody(body: Record<string, unknown>) {
  const title = optText(body.title, 255);
  if (!title) return { error: 'عنوان الكتاب مطلوب' } as const;
  const categoryId = optUuid(body.categoryId);
  if (categoryId === undefined) return { error: 'التصنيف غير صالح' } as const;
  const pdfUrl = safeUrl(body.pdfUrl);
  if (pdfUrl === undefined) return { error: 'رابط الملف غير صالح' } as const;
  const isFree = body.isFree !== false;
  const price = Number(body.price ?? 0);
  if (!isFree && (!Number.isFinite(price) || price <= 0)) return { error: 'سعر الكتاب المدفوع يجب أن يكون أكبر من صفر' } as const;
  const pages = body.pageCount == null || body.pageCount === '' ? null : Math.trunc(Number(body.pageCount));
  if (pages !== null && (!Number.isFinite(pages) || pages < 1)) return { error: 'عدد الصفحات غير صالح' } as const;
  const isPublished = body.isPublished === true;
  return {
    value: {
      title: { ar: title },
      categoryId,
      description: optLocalized(body.description),
      author: optText(body.author, 255),
      pdfUrl,
      pageCount: pages,
      isFree,
      price: isFree ? '0' : String(price),
      isPublished,
    },
    isPublished,
  } as const;
}

/* ═════════ src/lib/control-policy-server.ts (مدمج) ═════════ */
/**
 * BRAVO — قراءة سياسة التحكم المركزي من الخادم (settings['ui.policy']).
 *
 * تُستخدم في المسارات اللي لازم تحترم إعدادات المحرك عند التنفيذ على الخادم
 * (مدة الجلسة، سقف الأجهزة …). أي فشل قراءة ⇒ القيمة الافتراضية بهدوء.
 */

const POLICY_SETTING_KEY = 'ui.policy';

type PolicyShape = Record<string, Record<string, { value?: unknown; enabled?: boolean }> | undefined>;

export async function readServerPolicy(database: DbExecutor = db): Promise<PolicyShape | null> {
  try {
    const [row] = await database
      .select({ value: settings.value })
      .from(settings)
      .where(eq(settings.key, POLICY_SETTING_KEY))
      .limit(1);
    const value = row?.value;
    return value && typeof value === 'object' ? (value as PolicyShape) : null;
  } catch (error) {
    // Tenant mode must not silently substitute default policy on DB errors.
    if (process.env.BRAVO_TENANT_ROUTING_REQUIRED === '1') throw error;
    return null;
  }
}

/** قراءة رقم من السياسة على الخادم مع fallback. */
export async function policyNumberOnServer(engine: string, key: string, fallback: number): Promise<number> {
  const policy = await readServerPolicy();
  const cell = policy?.[engine]?.[key];
  if (cell?.enabled === false) return fallback;
  const value = Number(cell?.value);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

/** قراءة قيمة منطقية من السياسة على الخادم مع fallback. */
export async function policyBoolOnServer(engine: string, key: string, fallback: boolean): Promise<boolean> {
  const policy = await readServerPolicy();
  const cell = policy?.[engine]?.[key];
  if (cell?.enabled === false) return fallback;
  return typeof cell?.value === 'boolean' ? cell.value : fallback;
}

/** خلية السياسة كما خزّنها المستخدم (بلا أي افتراضي). */
export async function readServerCell(
  engine: string,
  key: string,
  database?: DbExecutor,
): Promise<{ value?: unknown; enabled?: boolean } | undefined> {
  const policy = await readServerPolicy(database);
  return policy?.[engine]?.[key];
}

/**
 * قيمة منطقية **فقط لو المستخدم خزّنها فعلًا**؛ غير كده `undefined`
 * (يُترك السلوك الحالي كما هو — نفس فلسفة `isOverridden` في الواجهة).
 */
export async function policyBoolIfSet(engine: string, key: string, database?: DbExecutor): Promise<boolean | undefined> {
  const cell = await readServerCell(engine, key, database);
  if (!cell || cell.enabled === false) return undefined;
  return typeof cell.value === 'boolean' ? cell.value : undefined;
}

/** قيمة اختيارية من نوع محدَّد، أو `undefined` لو غير مخزّنة/غير مسموحة. */
export async function policyChoiceIfSet(
  engine: string,
  key: string,
  allowed: readonly string[],
  database?: DbExecutor,
): Promise<string | undefined> {
  const cell = await readServerCell(engine, key, database);
  if (!cell || cell.enabled === false) return undefined;
  return typeof cell.value === 'string' && allowed.includes(cell.value) ? cell.value : undefined;
}

/** مدة الجلسة بالساعات من محرك الأمان — الافتراضي 8 ساعات (مطابق للسلوك الحالي). */
export async function sessionTtlHoursOnServer(): Promise<number> {
  return policyNumberOnServer('security_backup', 'sessionTtlHours', 8);
}

/* ═════════ src/lib/accounting-service.ts (مدمج) ═════════ */
/**
 * خدمة المحاسبة — المرحلة 1: شجرة الحسابات + وضع مبسط/محاسبي.
 *
 * مفيش أرصدة متخزنة في الشجرة. الأرصدة بتتحسب من الـsubledger الموجود:
 *   1200 العملاء  = مجموع customers.balance (مدين)
 *   2100 الموردون = مجموع suppliers.balance (دائن)
 * وباقي الحسابات صفر لحد ما القيود تبدأ في المرحلة 2.
 *
 * كل الدوال بتاخد DbExecutor (نفس نمط sales-service وpurchasing-service).
 */







export type AccountingMode = 'simple' | 'full';
export const ACCOUNTING_MODE_KEY = 'accounting_mode';
export const DEFAULT_ACCOUNTING_MODE: AccountingMode = 'simple';

export class AccountingError extends Error {
  status = 400;
  constructor(message: string, public details?: unknown) {
    super(message);
    this.name = 'AccountingError';
  }
}

export type AccountType = 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';
export type NormalBalance = 'debit' | 'credit';

/**
 * seed كسول وآمن للتكرار. الشجرة القائمة لا تُعاد كتابتها، لكن حسابات
 * النظام الجديدة (مثل أوراق القبض/الدفع 1140/2150) تُضاف لو غائبة —
 * وإلا فشلت قيود الشيكات على قواعد بيانات زُرعت قبل وجودها.
 */
export async function ensureChart(tx: DbExecutor): Promise<void> {
  const [row] = await tx.select({ n: sql<number>`count(*)` }).from(accounts);
  if (Number(row?.n || 0) > 0) {
    const existing = await tx.select({ code: accounts.code, systemKey: accounts.systemKey }).from(accounts);
    const codes = new Set(existing.map((a) => a.code));
    const keys = new Set(existing.map((a) => a.systemKey).filter(Boolean));
    const missing = SEED.filter(([, , , , , key]) => key && !keys.has(key));
    if (missing.length === 0) return;
    const parents = await tx.select({ id: accounts.id, code: accounts.code }).from(accounts);
    const byCode = new Map(parents.map((a) => [a.code, a.id]));
    for (const [code, ar, type, normal, parent, key, postable] of missing) {
      if (codes.has(code)) continue; // الكود مستخدم لحساب آخر — لا نكسر الشجرة
      const [ins] = await tx
        .insert(accounts)
        .values({
          code,
          name: { ar },
          type,
          normalBalance: normal,
          parentId: parent ? byCode.get(parent) ?? null : null,
          isPostable: postable,
          isSystem: true,
          systemKey: key,
        })
        .onConflictDoNothing()
        .returning({ id: accounts.id });
      if (ins) byCode.set(code, ins.id);
    }
    return;
  }
  const ids = new Map<string, string>();
  for (const [code, ar, type, normal, parent, key, postable] of SEED) {
    const [ins] = await tx
      .insert(accounts)
      .values({
        code,
        name: { ar },
        type,
        normalBalance: normal,
        parentId: parent ? ids.get(parent) ?? null : null,
        isPostable: postable,
        isSystem: true,
        systemKey: key,
      })
      .onConflictDoNothing()
      .returning({ id: accounts.id });
    if (ins) ids.set(code, ins.id);
  }
}

export async function resolveAccount(tx: DbExecutor, ref: string) {
  const where = ref.startsWith('id:') ? eq(accounts.id, ref.slice(3)) : eq(accounts.systemKey, ref);
  const [a] = await tx.select().from(accounts).where(where).limit(1);
  if (!a) throw new AccountingError(`حساب غير موجود: ${ref}`);
  if (!a.isPostable || !a.isActive) throw new AccountingError(`الحساب ${a.code} غير قابل للترحيل`);
  return a;
}

/** حساب مصروف لتصنيف: يُنشئ فرع تحت 5200 أول مرة. بدون تصنيف → 5290. */
export async function getExpenseAccountRef(
  tx: DbExecutor,
  categoryId?: string | null,
  categoryName?: string
): Promise<string> {
  if (!categoryId) return 'expense_misc';
  // Serialize account allocation and recheck after acquiring the lock. The
  // pre-seeded 5290 account must not make every new category collide at 5289.
  await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext('bravo-expense-account-codes'))`);
  const [ex] = await tx
    .select({ id: accounts.id })
    .from(accounts)
    .where(eq(accounts.categoryId, categoryId))
    .limit(1);
  if (ex) return `id:${ex.id}`;
  const [parent] = await tx.select({ id: accounts.id }).from(accounts).where(eq(accounts.code, '5200')).limit(1);
  if (!parent) return 'expense_misc';
  const used = await tx.select({ code: accounts.code }).from(accounts)
    .where(sql`${accounts.code} >= '5201' AND ${accounts.code} <= '5289'`);
  const occupied = new Set(used.map((row) => row.code));
  const next = Array.from({ length: 89 }, (_, index) => String(5201 + index)).find((code) => !occupied.has(code));
  if (!next) throw new AccountingError('لا توجد أكواد متاحة لحسابات تصنيفات المصروفات');
  const [created] = await tx
    .insert(accounts)
    .values({
      code: next,
      name: { ar: categoryName || 'مصروف' },
      type: 'expense',
      normalBalance: 'debit',
      parentId: parent.id,
      categoryId,
      isPostable: true,
    })
    .returning({ id: accounts.id });
  return `id:${created.id}`;
}

/** الوضع الحالي: 'simple' افتراضياً لو مفيش صف في settings. */
export async function getAccountingMode(tx: DbExecutor): Promise<AccountingMode> {
  /* التحكم المركزي (permissions_workflow.accountingMode) له الأولوية لو المستخدم خزّنه فعلًا:
     'simplified' ⇒ simple، و'full' ⇒ full. غير كده نقرأ إعداد البرنامج المحلي كما هو. */
  const engineMode = await policyChoiceIfSet('permissions_workflow', 'accountingMode', ['simplified', 'full'], tx);
  if (engineMode) return engineMode === 'full' ? 'full' : 'simple';
  const [row] = await tx
    .select({ v: settings.value })
    .from(settings)
    .where(eq(settings.key, ACCOUNTING_MODE_KEY))
    .limit(1);
  const raw = row?.v as unknown;
  const value = typeof raw === 'string' ? raw : (raw as { value?: string } | null)?.value;
  return value === 'full' ? 'full' : DEFAULT_ACCOUNTING_MODE;
}

export interface AccountNode {
  id: string;
  code: string;
  name: string;
  type: AccountType;
  normalBalance: NormalBalance;
  isPostable: boolean;
  isSystem: boolean;
  systemKey: string | null;
  /** الرصيد باتجاه الحساب الطبيعي: موجب = مدين للأصول/المصروف، دائن للخصوم/الحقوق/الإيراد */
  balance: string;
  children: AccountNode[];
}

interface FlatAccount {
  id: string;
  parentId: string | null;
  code: string;
  name: { ar?: string; en?: string } | null;
  type: string;
  normalBalance: string;
  isPostable: boolean;
  isSystem: boolean;
  systemKey: string | null;
}

export interface ChartTree {
  roots: AccountNode[];
  totals: { ar: string; ap: string; arSubledger: string; apSubledger: string };
}

/** تحويل رصيد الحساب لاصطلاح المدين-موجب */
function toDebitPositive(node: AccountNode): Dec {
  return node.normalBalance === 'debit' ? dec(node.balance) : sub(0, dec(node.balance));
}

/**
 * الشجرة كاملة بأرصدة مجمعة. المرحلة 1: أرصدة حسابي التحكم بس من الـsubledger.
 * التجميع بالمدين-موجب (debit - credit)، وبعدها الإشارة بتتقلب للحسابات الدائنة.
 */
export async function buildTree(tx: DbExecutor): Promise<ChartTree> {
  await ensureChart(tx);

  const rows = (await tx
    .select({
      id: accounts.id,
      parentId: accounts.parentId,
      code: accounts.code,
      name: accounts.name,
      type: accounts.type,
      normalBalance: accounts.normalBalance,
      isPostable: accounts.isPostable,
      isSystem: accounts.isSystem,
      systemKey: accounts.systemKey,
    })
    .from(accounts)
    .orderBy(accounts.code)) as FlatAccount[];

  const [arRow] = await tx.select({ s: sql<string>`coalesce(sum(${customers.balance}), 0)` }).from(customers);
  const [apRow] = await tx.select({ s: sql<string>`coalesce(sum(${suppliers.balance}), 0)` }).from(suppliers);
  const arTotal = dec(arRow?.s ?? 0);
  const apTotal = dec(apRow?.s ?? 0);

  const leafSigned = new Map<string, Dec>();
  for (const a of rows) {
    if (a.systemKey === 'ar_customers') leafSigned.set(a.id, arTotal);
    else if (a.systemKey === 'ap_suppliers') leafSigned.set(a.id, sub(0, apTotal));
    else leafSigned.set(a.id, dec(0));
  }

  const byParent = new Map<string | null, FlatAccount[]>();
  for (const a of rows) {
    const key = a.parentId ?? null;
    const list = byParent.get(key) ?? [];
    list.push(a);
    byParent.set(key, list);
  }

  const build = (parentId: string | null): AccountNode[] => {
    const list = (byParent.get(parentId) ?? []).sort((x, y) => (x.code < y.code ? -1 : x.code > y.code ? 1 : 0));
    return list.map((a) => {
      const children = build(a.id);
      let s = leafSigned.get(a.id) ?? dec(0);
      if (children.length > 0) s = children.reduce<Dec>((acc, c) => add(acc, toDebitPositive(c)), dec(0));
      const natural = a.normalBalance === 'debit' ? s : sub(0, s);
      return {
        id: a.id,
        code: a.code,
        name: a.name?.ar || a.name?.en || a.code,
        type: a.type as AccountType,
        normalBalance: (a.normalBalance as NormalBalance) ?? 'debit',
        isPostable: a.isPostable,
        isSystem: a.isSystem,
        systemKey: a.systemKey,
        balance: toFixed(natural, 2),
        children,
      };
    });
  };

  return {
    roots: build(null),
    totals: {
      ar: toFixed(arTotal, 2),
      ap: toFixed(apTotal, 2),
      arSubledger: toFixed(arTotal, 2),
      apSubledger: toFixed(apTotal, 2),
    },
  };
}

// ============================================================
// المرحلة 2 — القيود المزدوجة
// ============================================================

export type JournalSource =
  | 'invoice'
  | 'invoice_payment'
  | 'invoice_cancel'
  | 'invoice_payment_cancel'
  | 'customer_payment'
  | 'sales_return'
  | 'goods_receipt'
  | 'purchase_return'
  | 'supplier_payment'
  | 'cheque_issue'
  | 'cheque_receive'
  | 'cheque_clear'
  | 'cheque_bounce'
  | 'cheque_cancel'
  | 'expense'
  | 'expense_cancel'
  | 'expense_update'
  | 'opening'
  | 'manual';

export interface JournalLineInput {
  /** systemKey، أو 'id:<uuid>' لحساب بعينه */
  account: string;
  debit?: Dec | string | number;
  credit?: Dec | string | number;
  partyType?: 'customer' | 'supplier';
  partyId?: string | null;
  description?: string;
}

export interface PostEntryParams {
  sourceType: JournalSource;
  sourceId: string | null;
  description: string;
  lines: JournalLineInput[];
  date?: Date;
  section?: string | null;
  organizationId?: string | null;
  createdBy?: string | null;
  reversesEntryId?: string | null;
}

/** طريقة الدفع → حساب الصندوق/البنك/المحفظة */
export function methodAccountKey(method?: string | null): string {
  if (method === 'bank_transfer' || method === 'instapay') return 'bank';
  if (method === 'vodafone_cash') return 'wallet';
  return 'cash';
}

/**
 * ترحيل قيد متوازن. idempotent بالمفتاح (sourceType, sourceId).
 * لو القيد غير متوازن بيرمي AccountingError — والنداء كله جوه معاملة العملية،
 * فإما القيد والعملية ينجحوا سوا أو يفشلوا سوا.
 */
export async function postEntry(tx: DbExecutor, p: PostEntryParams) {
  await ensureChart(tx);

  /* الوضع المحاسبي من التحكم المركزي: 'simplified' ⇒ لا قيود تلقائية من العمليات
     (القيود اليدوية فقط). غير كده — بما فيهم الافتراضي 'full' — السلوك الحالي زي ما هو. */
  const engineMode = await policyChoiceIfSet('permissions_workflow', 'accountingMode', ['simplified', 'full'], tx);
  if (engineMode === 'simplified' && p.sourceType !== 'manual') return null;

  /* الترحيل التلقائي: لو المستخدم قفله ⇒ القيد يُسجَّل كمسودة بدل مرحَّل */
  const autoPost = await policyBoolIfSet('permissions_workflow', 'autoPostJournals', tx);
  const entryStatus = autoPost === false ? 'draft' : 'posted';

  if (p.sourceId) {
    const [dup] = await tx
      .select()
      .from(journalEntries)
      .where(and(eq(journalEntries.sourceType, p.sourceType), eq(journalEntries.sourceId, p.sourceId)))
      .limit(1);
    if (dup) return dup;
  }

  const lines = p.lines
    .map((l) => ({ ...l, d: dec(toFixed(l.debit ?? 0, 2)), c: dec(toFixed(l.credit ?? 0, 2)) }))
    .filter((l) => gt(l.d, 0) || gt(l.c, 0));
  if (lines.length < 2) return null;

  const td = lines.reduce<Dec>((s, l) => add(s, l.d), dec(0));
  const tc = lines.reduce<Dec>((s, l) => add(s, l.c), dec(0));
  if (cmp(td, tc) !== 0) {
    throw new AccountingError('القيد غير متوازن', {
      debit: toFixed(td, 2),
      credit: toFixed(tc, 2),
      source: p.sourceType,
    });
  }

  const resolved = new Map<string, { id: string }>();
  for (const l of lines) {
    if (!resolved.has(l.account)) resolved.set(l.account, await resolveAccount(tx, l.account));
  }

  const seq = (await tx.execute(sql`select nextval('journal_entry_seq') as n`)) as unknown as {
    rows?: Array<{ n: string }>;
  };
  const n = Number(seq?.rows?.[0]?.n ?? 0);
  const date = p.date ?? new Date();
  const entryNumber = `JE-${date.getFullYear()}-${String(n).padStart(6, '0')}`;

  const [entry] = await tx
    .insert(journalEntries)
    .values({
      organizationId: p.organizationId ?? null,
      entryNumber,
      entryDate: date,
      section: p.section ?? null,
      sourceType: p.sourceType,
      sourceId: p.sourceId,
      description: p.description,
      status: entryStatus,
      reversesEntryId: p.reversesEntryId ?? null,
      totalDebit: toFixed(td, 2),
      totalCredit: toFixed(tc, 2),
      createdBy: p.createdBy ?? null,
    })
    .returning();

  await tx.insert(journalLines).values(
    lines.map((l, i) => ({
      entryId: entry.id,
      lineNo: i + 1,
      accountId: resolved.get(l.account)!.id,
      debit: toFixed(l.d, 2),
      credit: toFixed(l.c, 2),
      partyType: l.partyType ?? null,
      partyId: l.partyId ?? null,
      section: p.section ?? null,
      description: l.description ?? null,
    }))
  );

  return entry;
}

/** عكس قيد بالكامل: نفس السطور بعد تبديل مدين/دائن، والقيد الأصلي بيبقى status='reversed'. */
export async function reverseEntryBySource(
  tx: DbExecutor,
  from: { sourceType: JournalSource; sourceId: string },
  to: { sourceType: JournalSource; description: string; date?: Date; createdBy?: string | null }
) {
  const [orig] = await tx
    .select()
    .from(journalEntries)
    .where(and(eq(journalEntries.sourceType, from.sourceType), eq(journalEntries.sourceId, from.sourceId)))
    .limit(1);
  if (!orig) return null; // فاتورة قديمة قبل تفعيل الدفتر — مفيش قيد يتعكس

  const ls = await tx.select().from(journalLines).where(eq(journalLines.entryId, orig.id));
  const entry = await postEntry(tx, {
    sourceType: to.sourceType,
    sourceId: from.sourceId,
    description: to.description,
    date: to.date,
    section: orig.section,
    organizationId: orig.organizationId,
    createdBy: to.createdBy ?? null,
    reversesEntryId: orig.id,
    lines: ls.map((l) => ({
      account: `id:${l.accountId}`,
      debit: l.credit,
      credit: l.debit,
      partyType: (l.partyType as 'customer' | 'supplier' | null) ?? undefined,
      partyId: l.partyId,
      description: l.description ?? undefined,
    })),
  });

  await tx.update(journalEntries).set({ status: 'reversed' }).where(eq(journalEntries.id, orig.id));
  return entry;
}

/* ═════════ src/lib/accounting-opening.ts (مدمج) ═════════ */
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

/* ═════════ src/lib/audit-service.ts (مدمج) ═════════ */
/** أنواع العمليات المسجّلة في سجل التدقيق (نصية للحفاظ على المرونة) */
export type AuditAction =
  | 'create'
  | 'update'
  | 'delete'
  | 'archive'
  | 'approve'
  | 'cancel'
  | 'complete'
  | 'post'
  | 'transfer'
  | 'pay'
  | 'receive'
  | 'sell'
  | 'return'
  | 'login'
  | 'logout'
  | (string & {});

export interface AuditRecordInput {
  userId?: string | null;
  organizationId?: string | null;
  action: AuditAction;
  entityType: string;
  /** يجب أن يكون UUID صالحاً لجدول audit_logs، وإلا يُتجاهل */
  entityId?: string | null;
  oldData?: unknown;
  newData?: unknown;
  ipAddress?: string | null;
  userAgent?: string | null;
}

const UUID_RE__auditservice =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function asUuidOrNull(value: string | null | undefined): string | null {
  if (!value) return null;
  return UUID_RE__auditservice.test(value) ? value : null;
}

/**
 * يسجّل عملية في سجل التدقيق داخل نفس معاملة العملية الأصلية (atomic).
 * لا يُسقط العملية التجارية إذا فشل التسجيل (يُكتفى بالتنبيه في السجل).
 */
export async function recordAudit(
  tx: DbExecutor,
  input: AuditRecordInput
): Promise<void> {
  try {
    await tx.insert(auditLogs).values({
      organizationId: asUuidOrNull(input.organizationId),
      userId: asUuidOrNull(input.userId),
      action: String(input.action).slice(0, 50),
      entityType: String(input.entityType).slice(0, 50),
      entityId: asUuidOrNull(input.entityId),
      oldData: input.oldData ?? null,
      newData: input.newData ?? null,
      ipAddress: input.ipAddress ?? null,
      userAgent: input.userAgent ?? null,
    });
  } catch (error) {
    console.error('recordAudit failed:', error);
  }
}

/** يستخرج سياق الطلب (IP + User-Agent) لتسجيله في سجل التدقيق */
export function requestAuditContext(request: {
  headers: { get(name: string): string | null };
}): { ipAddress: string | null; userAgent: string | null } {
  const forwarded = request.headers.get('x-forwarded-for');
  const ip = forwarded ? forwarded.split(',')[0]!.trim() : request.headers.get('x-real-ip');
  return {
    ipAddress: ip || null,
    userAgent: request.headers.get('user-agent'),
  };
}

/* ═════════ src/lib/backup-store.ts (مدمج) ═════════ */
﻿/**
 * BRAVO Backup Store — server-side access to the backup directory.
 * Read-only helpers by design; mutations happen via dedicated routes.
 * Path validation lives in src/lib/backup-guard.ts (shared with sandbox tests).
 */







export const BACKUP_ROOT__backupstore = String(process.env.BRAVO_BACKUP_ROOT || 'D:\\البرنامج\\نسخ احتياطية كوميت');

/**
 * Validate the backup root before touching anything.
 * Rejects: empty, relative, drive-less, inside PROJECT_ROOT, equal to cwd.
 * Returns { ok, root, reason? }.
 */
export function validateBackupRoot(): { ok: boolean; root: string; reason?: string } {
  const raw = String(process.env.BRAVO_BACKUP_ROOT || BACKUP_ROOT__backupstore).trim();
  if (!raw) return { ok: false, root: BACKUP_ROOT__backupstore, reason: 'BRAVO_BACKUP_ROOT is empty' };
  // Absolute + non-UNC on Windows; reject paths with '..' which would sneak out
  if (/\\/.test(raw) && /^[a-zA-Z]:[\\/]/.test(raw)) {
    // ok — drive absolute
  } else if (/^\\\\/.test(raw)) {
    return { ok: false, root: BACKUP_ROOT__backupstore, reason: 'UNC share not allowed as backup root' };
  } else if (/^\//.test(raw)) {
    // posix absolute allowed only if it normalizes to itself
    if (raw.includes('..')) return { ok: false, root: BACKUP_ROOT__backupstore, reason: 'path contains ..' };
  } else {
    return { ok: false, root: BACKUP_ROOT__backupstore, reason: 'BRAVO_BACKUP_ROOT must be absolute (drive-letter)' };
  }
  if (raw.includes('..')) return { ok: false, root: BACKUP_ROOT__backupstore, reason: 'path contains ..' };
  // Reject root inside project tree
  const projectRoot = process.cwd();
  const normRoot = raw.replaceAll('\\', '/').replace(/\/+$/, '').toLowerCase();
  const normProject = projectRoot.replaceAll('\\', '/').replace(/\/+$/, '').toLowerCase();
  if (normRoot === normProject || normRoot.startsWith(normProject + '/')) {
    return { ok: false, root: BACKUP_ROOT__backupstore, reason: 'backup root must not be inside the project tree' };
  }
  return { ok: true, root: raw };
}
const SAFE_GLOB = /^[A-Za-z0-9._-]+$/;

function readJsonl(p: string, limit = 500) {
  if (!existsSync(p)) return [];
  const text = readFileSync(p, 'utf8');
  const out: any[] = [];
  for (const raw of text.split('\n')) {
    if (!raw.trim()) continue;
    try { out.push(JSON.parse(raw)); } catch { /* ignore malformed */ }
    if (out.length >= limit) break;
  }
  return out;
}

export type LogEntry = {
  ts: string;
  op?: string;
  path?: string;
  shaBefore?: string | null;
  shaAfter?: string | null;
  task?: string | null;
  commit?: string | null;
  testStatus?: string;
  bytesBefore?: number | null;
  bytesAfter?: number | null;
  sizeDelta?: number | null;
  id?: string;
};

export function listLog(opts: { limit?: number; since?: string; until?: string; pathContains?: string } = {}) {
  const file = join(BACKUP_ROOT__backupstore, 'logs', 'log.jsonl');
  const rows = readJsonl(file, 2000);
  const { limit = 200, since, until, pathContains } = opts;
  return rows
    .filter((r: any) => !since || String(r.ts) >= since)
    .filter((r: any) => !until || String(r.ts) <= until)
    .filter((r: any) => !pathContains || String(r.path || '').includes(pathContains))
    .sort((a: any, b: any) => String(b.ts).localeCompare(String(a.ts)))
    .slice(0, limit);
}

export function listSnapshots(limit = 100) {
  const dir = join(BACKUP_ROOT__backupstore, 'snapshots');
  if (!existsSync(dir)) return [];
  const entries: any[] = [];
  for (const id of readdirSync(dir, { withFileTypes: true })) {
    if (!id.isDirectory()) continue;
    if (!SAFE_GLOB.test(id.name)) continue;
    const mf = join(dir, id.name, 'manifest.json');
    if (!existsSync(mf)) continue;
    try {
      const j = JSON.parse(readFileSync(mf, 'utf8'));
      entries.push({ id: j.id || id.name, createdAt: j.createdAt, branch: j.branch || null, commit: j.commit || null, files: Array.isArray(j.files) ? j.files.length : 0, dir: join(dir, id.name) });
    } catch { /* skip */ }
  }
  return entries.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, limit);
}

export function listCommitBackups(limit = 100) {
  const dir = join(BACKUP_ROOT__backupstore, 'commits');
  if (!existsSync(dir)) return [];
  const entries: any[] = [];
  for (const name of readdirSync(dir)) {
    if (!name.endsWith('.json')) continue;
    try {
      const j = JSON.parse(readFileSync(join(dir, name), 'utf8'));
      entries.push(j);
    } catch { /* skip */ }
  }
  return entries.sort((a, b) => String(b.linkedAt || '').localeCompare(String(a.linkedAt || ''))).slice(0, limit);
}

export function getStats() {
  const blobsDir = join(BACKUP_ROOT__backupstore, 'blobs');
  let count = 0, bytes = 0;
  if (existsSync(blobsDir)) {
    const walk = (d: string) => {
      for (const e of readdirSync(d, { withFileTypes: true })) {
        const full = join(d, e.name);
        if (e.isDirectory()) walk(full);
        else { try { count++; bytes += statSync(full).size; } catch {} }
      }
    };
    walk(blobsDir);
  }
  const logFile = join(BACKUP_ROOT__backupstore, 'logs', 'log.jsonl');
  const logBytes = existsSync(logFile) ? statSync(logFile).size : 0;
  const logLines = existsSync(logFile) ? readFileSync(logFile, 'utf8').split('\n').filter((l) => l.trim()).length : 0;
  return { blobs: count, blobBytes: bytes, logBytes, logLines, root: BACKUP_ROOT__backupstore };
}

/**
 * Read and VERIFY a blob. Returns null if missing, corrupt, or hash-mismatch.
 * Never returns unverified bytes. A null result MUST abort any restore.
 */
export function readEntry(sha: string): Buffer | null {
  if (!/^[a-f0-9]{64}$/.test(sha)) return null;
  const dir = join(BACKUP_ROOT__backupstore, 'blobs', sha.slice(0, 2), sha.slice(2, 4));
  const file = join(dir, sha);
  if (!existsSync(file)) return null;
  let buf: Buffer;
  try { buf = readFileSync(file); } catch { return null; }
  let raw: Buffer;
  try { raw = brotliDecompressSync(buf); } catch { return null; }
  if (createHash('sha256').update(raw).digest('hex') !== sha) return null;
  return raw;
}

/**
 * Safety snapshot of the CURRENT state of the given files.
 * Each entry: { rel, abs } — the file is copied into safety/<tag>/<rel>
 * and recorded in safety/<tag>/safety.json with { exists, bytes, sha256 }.
 * Every saved entry is hash-verified after copy; any failure aborts
 * the whole snapshot and returns null (no partial safety state).
 */
export function makeSafetySnapshot(tag: string, affected?: Array<{ rel: string; abs: string }>): string | null {
  const dir = join(BACKUP_ROOT__backupstore, 'safety', tag);
  if (existsSync(dir)) return null;
  mkdirSync(dir, { recursive: true });

  const records: Array<{ rel: string; exists: boolean; bytes: number | null; sha256: string | null }> = [];

  for (const f of affected || []) {
    const rel = f.rel;
    const abs = f.abs;
    const dest = join(dir, ...rel.split('/'));
    if (!existsSync(abs)) {
      records.push({ rel, exists: false, bytes: null, sha256: null });
      continue;
    }
    try {
      const buf = readFileSync(abs);
      mkdirSync(dirname(dest), { recursive: true });
      writeFileSync(dest, buf, { flag: 'wx' });
      const srcHash = createHash('sha256').update(buf).digest('hex');
      const back = readFileSync(dest);
      if (createHash('sha256').update(back).digest('hex') !== srcHash) {
        throw new Error('safety copy hash mismatch for ' + rel);
      }
      records.push({ rel, exists: true, bytes: buf.length, sha256: srcHash });
    } catch (e) {
      try { rmSync(dir, { recursive: true, force: true }); } catch {}
      return null;
    }
  }

  const payload = {
    tag,
    createdAt: new Date().toISOString(),
    recent: listSnapshots(10).map((s) => s.id),
    files: records,
  };
  const fd = openSync(join(dir, 'safety.json'), 'w');
  try { writeSync(fd, JSON.stringify(payload, null, 2)); fsyncSync(fd); } finally { closeSync(fd); }
  return dir;
}

/* ═════════ src/lib/backup-analysis.ts (مدمج) ═════════ */
/**
 * ============================================================================
 * BRAVO Backup — تحليل اللقطات (خادم فقط، قراءة فقط)
 * ----------------------------------------------------------------------------
 * يقارن محتويات لقطة بسابقتها عبر الـ manifests/hashes (إضافة/تعديل/حذف/إعادة
 * تسمية)، ويقارن بشجرة Git عند توافره، ويستخرج «آخر تعديل معروف» من أوقات
 * تعديل الملفات (mtime) — وليس من تاريخ حفظ النسخة أبدًا.
 *
 * لا يكتب أي شيء في مخزن النسخ. لا يعدّل اللقطات القديمة.
 * ============================================================================
 */










const execFileP = promisify(execFile);
const PROJECT_ROOT = process.cwd();
export const BACKUP_ROOT = String(process.env.BRAVO_BACKUP_ROOT || 'D:\\البرنامج\\نسخ احتياطية كوميت');

const ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,119}$/;
const GIT_TIMEOUT_MS = 20000;
const MAX_LIST = 200;
const BINARY_EXTS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'ico', 'pdf', 'zip', '7z', 'exe', 'dll', 'node', 'wasm', 'woff', 'woff2', 'ttf', 'eot']);

function isBinaryByExt(path: string): boolean {
  const m = /\.([A-Za-z0-9]+)$/.exec(String(path || ''));
  return m ? BINARY_EXTS.has(m[1].toLowerCase()) : false;
}

/**
 * هاش نسخة الملف المحفوظة في الـ manifest بعد تطبيع نهايات الأسطر CRLF→LF
 * (نفس ما يفعله git عند الالتزام مع `eol=lf`). يُستخدم فقط للملفات النصية
 * (لا بايت NUL في أول 8KB وغير ثنائية الامتداد). يعيد null عند الفشل.
 */
function lfNormalizedSha256(sha256: string): string | null {
  try {
    const raw = readEntry(sha256);
    if (!raw) return null;
    // تحويل بايتي: كل 0D 0A → 0A، مع ترك \n المفرد كما هو
    const out = Buffer.allocUnsafe(raw.length);
    let oi = 0;
    for (let i = 0; i < raw.length; i++) {
      if (raw[i] === 0x0d && raw[i + 1] === 0x0a) continue; // احذف CR
      out[oi++] = raw[i];
    }
    return createHash('sha256').update(out.subarray(0, oi)).digest('hex');
  } catch {
    return null;
  }
}

function safeId(id: unknown): string | null {
  const s = String(id || '').trim();
  if (!ID_RE.test(s) || s.includes('..')) return null;
  return s;
}

type ManifestFile = { path: string; sha256: string; bytes: number };
type Manifest = {
  id: string;
  createdAt: string | null;
  commit: string | null;
  branch: string | null;
  task: string | null;
  files: ManifestFile[];
};

function readManifest(id: string): Manifest | null {
  const p = join(BACKUP_ROOT, 'snapshots', id, 'manifest.json');
  if (!existsSync(p)) return null;
  try {
    const j = JSON.parse(readFileSync(p, 'utf8'));
    const files: ManifestFile[] = [];
    for (const f of Array.isArray(j.files) ? j.files : []) {
      if (!f || typeof f.path !== 'string' || !isValidSha256(f.sha256)) continue;
      const bytes = Number(f.bytes);
      files.push({ path: f.path, sha256: f.sha256, bytes: Number.isFinite(bytes) && bytes >= 0 ? bytes : 0 });
    }
    return {
      id: String(j.id || id),
      createdAt: typeof j.createdAt === 'string' ? j.createdAt : null,
      commit: typeof j.commit === 'string' && j.commit ? j.commit : null,
      branch: typeof j.branch === 'string' && j.branch ? j.branch : null,
      task: typeof j.task === 'string' ? j.task : null,
      files,
    };
  } catch {
    return null;
  }
}

/** كل اللقطات مرتبة من الأقدم إلى الأحدث. */
function listManifestsAsc(): Manifest[] {
  const dir = join(BACKUP_ROOT, 'snapshots');
  if (!existsSync(dir)) return [];
  const rows: Array<{ id: string; createdAt: string }> = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (!e.isDirectory() || !ID_RE.test(e.name)) continue;
    const p = join(dir, e.name, 'manifest.json');
    if (!existsSync(p)) continue;
    try {
      const j = JSON.parse(readFileSync(p, 'utf8'));
      rows.push({ id: e.name, createdAt: String(j.createdAt || '') });
    } catch { /* skip */ }
  }
  rows.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return rows.map((r) => readManifest(r.id)).filter((m): m is Manifest => !!m);
}

export type FileDelta = {
  path: string;
  label: string | null;   // تسمية عربية للمكوّن عند توافرها
  area: string;           // منطقة الملف (تصنيف تقني)
  bytes: number;
  bytesBefore: number | null;
  mtime: string | null;   // آخر تعديل للملف (ISO) — فقط إذا كان القرص يطابق محتوى اللقطة
  mtimeNote?: 'changed-after-snapshot' | 'missing' | null;
  gitStatus: 'matches' | 'differs' | 'untracked' | 'in-tree-deleted' | 'unknown';
  otherPath?: string;     // لإعادة التسمية: المسار السابق
};

export type SnapshotDelta = {
  added: FileDelta[];
  modified: FileDelta[];
  deleted: FileDelta[];
  renamed: FileDelta[];
  counts: { added: number; modified: number; deleted: number; renamed: number; changed: number };
  bytesAdded: number;
  bytesRemoved: number;
  lastKnownModified: string | null;
};

/**
 * وقت تعديل الملف على القرص — لكنه يُعتبر «معروفًا» فقط إذا كان محتوى القرص
 * الحالي يطابق الـ sha256 المخزّن في الـ manifest (أي أن اللقطة تحوي هذه
 * النسخة بالفعل). إن تغيّر الملف بعد الحفظ فلا ننسب وقته إلى النسخة —
 * نعيد null ونعلّم mtimeNote بدل عرض وقت مضلل.
 */
function mtimeIfContentMatches(relPath: string, expectedSha: string): { mtime: string | null; note: 'changed-after-snapshot' | 'missing' | null } {
  try {
    const abs = join(PROJECT_ROOT, ...String(relPath).split('/'));
    if (!existsSync(abs)) return { mtime: null, note: 'missing' };
    const buf = readFileSync(abs);
    if (createHash('sha256').update(buf).digest('hex') !== expectedSha) {
      return { mtime: null, note: 'changed-after-snapshot' };
    }
    return { mtime: statSync(abs).mtime.toISOString(), note: null };
  } catch {
    return { mtime: null, note: 'missing' };
  }
}

/** مقارنة بين لقطتين متتاليتين. prev=null تعني أن اللقطة هي الأولى. */
function buildDelta(prev: Manifest | null, cur: Manifest): SnapshotDelta | null {
  if (!prev) return null;
  const prevMap = new Map(prev.files.map((f) => [f.path, f] as const));
  const curMap = new Map(cur.files.map((f) => [f.path, f] as const));

  const added: FileDelta[] = [];
  const modified: FileDelta[] = [];
  const deleted: FileDelta[] = [];

  for (const [path, f] of curMap) {
    const old = prevMap.get(path);
    const base = { path, label: componentLabel(path), area: areaOf(path), bytes: f.bytes, gitStatus: 'unknown' as const };
    if (!old) {
      const { mtime, note } = mtimeIfContentMatches(path, f.sha256);
      added.push({ ...base, bytesBefore: null, mtime, mtimeNote: note });
    } else if (old.sha256 !== f.sha256) {
      const { mtime, note } = mtimeIfContentMatches(path, f.sha256);
      modified.push({ ...base, bytesBefore: old.bytes, mtime, mtimeNote: note });
    }
  }
  for (const [path, f] of prevMap) {
    if (!curMap.has(path)) {
      deleted.push({ path, label: componentLabel(path), area: areaOf(path), bytes: f.bytes, bytesBefore: f.bytes, mtime: null, gitStatus: 'unknown' });
    }
  }

  // كشف إعادة التسمية: نفس الـ sha256 بين مسار محذوف ومسار مضاف
  const addedBySha = new Map<string, FileDelta[]>();
  for (const a of added) {
    const sha = curMap.get(a.path)!.sha256;
    const arr = addedBySha.get(sha) || [];
    arr.push(a);
    addedBySha.set(sha, arr);
  }
  const renamed: FileDelta[] = [];
  const consumedAdds = new Set<string>();
  const remainingDeleted: FileDelta[] = [];
  for (const d of deleted) {
    const sha = prevMap.get(d.path)!.sha256;
    const candidates = (addedBySha.get(sha) || []).filter((a) => !consumedAdds.has(a.path));
    if (candidates.length === 1) {
      const target = candidates[0];
      consumedAdds.add(target.path);
      renamed.push({ ...target, otherPath: d.path, gitStatus: 'unknown' });
    } else {
      remainingDeleted.push(d);
    }
  }
  const finalAdded = added.filter((a) => !consumedAdds.has(a.path));

  const allChanged = [...finalAdded, ...modified];
  let lastKnownModified: string | null = null;
  for (const f of allChanged) {
    if (f.mtime && (!lastKnownModified || f.mtime > lastKnownModified)) lastKnownModified = f.mtime;
  }

  const bytesAdded = finalAdded.reduce((s, f) => s + f.bytes, 0);
  const bytesRemoved = remainingDeleted.reduce((s, f) => s + f.bytes, 0);

  return {
    added: finalAdded,
    modified,
    deleted: remainingDeleted,
    renamed,
    counts: {
      added: finalAdded.length,
      modified: modified.length,
      deleted: remainingDeleted.length,
      renamed: renamed.length,
      changed: finalAdded.length + modified.length + remainingDeleted.length + renamed.length,
    },
    bytesAdded,
    bytesRemoved,
    lastKnownModified,
  };
}

/* ── Git: شجرة الالتزام ومقارنتها ─────────────────────────────── */

async function gitShowCommit(commit: string): Promise<{ sha: string; short: string; subject: string; author: string; date: string } | null> {
  try {
    const { stdout } = await execFileP('git', ['show', '-s', '--format=%H%n%an%n%aI%n%s', commit], { cwd: PROJECT_ROOT, timeout: GIT_TIMEOUT_MS, maxBuffer: 4 * 1024 * 1024 });
    const lines = String(stdout).split('\n');
    if (lines.length < 4 || !/^[0-9a-f]{40}$/.test(lines[0].trim())) return null;
    const sha = lines[0].trim();
    return { sha, short: sha.slice(0, 8), author: lines[1].trim(), date: lines[2].trim(), subject: lines.slice(3).join('\n').trim() };
  } catch {
    return null;
  }
}

/** خريطة path → git blob sha1 لشجرة الالتزام. null عند تعذر Git. */
async function gitTreeMap(commit: string): Promise<Map<string, string> | null> {
  try {
    const { stdout } = await execFileP('git', ['ls-tree', '-rz', commit], { cwd: PROJECT_ROOT, timeout: GIT_TIMEOUT_MS, maxBuffer: 128 * 1024 * 1024 });
    const map = new Map<string, string>();
    for (const entry of String(stdout).split('\0')) {
      if (!entry) continue;
      const tab = entry.indexOf('\t');
      if (tab < 0) continue;
      const m = entry.slice(0, tab).match(/^(\d+) (blob|tree) ([0-9a-f]{40})$/);
      if (!m || m[2] !== 'blob') continue;
      map.set(entry.slice(tab + 1), m[3]);
    }
    return map;
  } catch {
    return null;
  }
}

/**
 * هاشات git blobs: النسخة الخام + كشف وجود NUL (0x00) في أول 8KB — نفس قاعدة
 * git لاعتبار الملف نصيًا. لا نطبع تحويلًا عكسيًا على الـ blob (LF→CRLF) لأنه
 * يفسد الملفات مختلطة الأسطر؛ المقارنة الصحيحة تُطبَّق على نسخة الـ manifest
 * نفسها (CRLF→LF) أدناه.
 */
async function sha256OfManifestBlobs(tree: Map<string, string>, manifest: Manifest): Promise<Map<string, { rawSha: string; hasNul: boolean }> | null> {
  const targets: Array<{ path: string; sha1: string }> = [];
  for (const f of manifest.files) {
    const sha1 = tree.get(f.path);
    if (sha1) targets.push({ path: f.path, sha1 });
  }
  if (targets.length === 0) return new Map();
  return new Promise((resolvePromise) => {
    let child: ReturnType<typeof spawn>;
    try {
      child = spawn('git', ['cat-file', '--batch'], { cwd: PROJECT_ROOT, stdio: ['pipe', 'pipe', 'ignore'] });
    } catch {
      resolvePromise(null);
      return;
    }
    const chunks: Buffer[] = [];
    let total = 0;
    let settled = false;
    const done = (v: Map<string, { rawSha: string; hasNul: boolean }> | null) => { if (!settled) { settled = true; resolvePromise(v); } };
    const timer = setTimeout(() => { try { child.kill(); } catch {} done(null); }, GIT_TIMEOUT_MS);
    child.stdout!.on('data', (c: Buffer) => {
      chunks.push(c);
      total += c.length;
      if (total > 512 * 1024 * 1024) { try { child.kill(); } catch {} done(null); }
    });
    child.on('error', () => { clearTimeout(timer); done(null); });
    child.on('close', () => {
      clearTimeout(timer);
      try {
        const buf = Buffer.concat(chunks);
        const out = new Map<string, { rawSha: string; hasNul: boolean }>();
        let offset = 0;
        for (const t of targets) {
          // الترويسة: "<sha1> blob <size>\n"
          const headerEnd = buf.indexOf(0x0a, offset);
          if (headerEnd === -1) return done(null);
          const header = buf.toString('latin1', offset, headerEnd);
          const m = header.match(/^[0-9a-f]{40} blob (\d+)$/);
          if (!m) return done(null);
          const size = Number(m[1]);
          const start = headerEnd + 1;
          const end = start + size;
          if (buf.length < end + 1) return done(null); // محتوى + newline
          const content = buf.subarray(start, end);
          const rawSha = createHash('sha256').update(content).digest('hex');
          const hasNul = content.subarray(0, Math.min(content.length, 8000)).includes(0);
          out.set(t.path, { rawSha, hasNul });
          offset = end + 1; // تخطي الـ newline الفاصلة
        }
        done(out);
      } catch {
        done(null);
      }
    });
    try {
      child.stdin!.write(targets.map((t) => t.sha1).join('\n') + '\n', 'utf8');
      child.stdin!.end();
    } catch {
      clearTimeout(timer);
      done(null);
    }
  });
}

/* ── حالة الاختبار من السجل ───────────────────────────────────── */

function scanTestStatus(snap: Manifest): { status: 'passed' | 'failed' | 'unknown'; detail: string } {
  const logFile = join(BACKUP_ROOT, 'logs', 'log.jsonl');
  if (!existsSync(logFile)) return { status: 'unknown', detail: 'لا توجد نتائج اختبار مسجلة لهذه النسخة' };
  try {
    const lines = readFileSync(logFile, 'utf8').split('\n').filter((l) => l.trim());
    let best: { ts: string; testStatus?: string } | null = null;
    for (const line of lines) {
      let r: any;
      try { r = JSON.parse(line); } catch { continue; }
      if (!r || String(r.op || '').toLowerCase() !== 'test') continue;
      const linked = (snap.commit && String(r.commit || '') === snap.commit) || (r.id && String(r.id) === snap.id) || (r.note && String(r.note).includes(snap.id));
      if (!linked) continue;
      const ts = String(r.ts || '');
      if (!best || ts > best.ts) best = { ts, testStatus: r.testStatus };
    }
    if (!best) return { status: 'unknown', detail: 'لا توجد نتائج اختبار مسجلة لهذه النسخة' };
    const s = String(best.testStatus || '').toLowerCase();
    if (s === 'passed' || s === 'success' || s === 'ok') return { status: 'passed', detail: 'ناجح — اختبار مسجل مرتبط بهذه النسخة' };
    if (s === 'failed' || s === 'fail') return { status: 'failed', detail: 'فشل — اختبار مسجل مرتبط بهذه النسخة' };
    return { status: 'unknown', detail: 'اختبار مسجل بدون حالة نجاح/فشل واضحة' };
  } catch {
    return { status: 'unknown', detail: 'تعذر قراءة السجل' };
  }
}

/* ── الملخص العربي ─────────────────────────────────────────────── */

function buildSummary(d: SnapshotDelta | null, commitInfo: { short: string; subject: string } | null): string[] {
  const out: string[] = [];
  if (!d) {
    out.push('هذه أول نقطة استعادة مسجلة — لا توجد مقارنة سابقة.');
  } else if (d.counts.changed === 0) {
    out.push('لا توجد ملفات متغيرة مقارنة بالنسخة السابقة.');
  } else {
    const areaStats = new Map<string, { added: number; modified: number; deleted: number; renamed: number; bytes: number }>();
    const bump = (area: string, kind: 'added' | 'modified' | 'deleted' | 'renamed', bytes = 0) => {
      const e = areaStats.get(area) || { added: 0, modified: 0, deleted: 0, renamed: 0, bytes: 0 };
      e[kind] += 1;
      if (bytes) e.bytes += bytes;
      areaStats.set(area, e);
    };
    for (const f of d.added) bump(f.area, 'added', f.bytes);
    for (const f of d.modified) bump(f.area, 'modified', Math.abs((f.bytes || 0) - (f.bytesBefore || 0)));
    for (const f of d.deleted) bump(f.area, 'deleted', f.bytes);
    for (const f of d.renamed) bump(f.area, 'renamed');
    const parts: string[] = [];
    for (const [area, s] of areaStats) {
      const seg: string[] = [];
      if (s.added) seg.push(`${s.added} أُضيفت`);
      if (s.modified) seg.push(`${s.modified} عُدّلت`);
      if (s.deleted) seg.push(`${s.deleted} حُذفت`);
      if (s.renamed) seg.push(`${s.renamed} أُعيدت تسميتها`);
      parts.push(`${area}: ${seg.join('، ')}`);
    }
    out.push(`إجمالًا: ${d.counts.added} أُضيفت، ${d.counts.modified} عُدّلت، ${d.counts.deleted} حُذفت، ${d.counts.renamed} أُعيدت تسميتها.`);
    out.push(...parts);
  }
  if (commitInfo) {
    out.push(`مرتبطة بالالتزام ${commitInfo.short}: ${commitInfo.subject}`);
  } else {
    out.push('تعديل غير موصوف — لا توجد رسالة التزام أو سجل يربط هذه اللقطة بتعديل بعينه.');
  }
  return out;
}

/* ── التحليل الكامل (مع كاش — اللقطة محتوى غير متغير) ─────────── */

const analysisCache = new Map<string, any>();

export async function analyzeSnapshot(rawId: unknown, opts: { deep?: boolean } = {}) {
  const id = safeId(rawId);
  if (!id) return { ok: false as const, error: 'معرف نسخة غير صالح' };
  const deep = !!opts.deep;
  const cacheKey = id + (deep ? ':deep' : ':shallow');
  const cached = analysisCache.get(cacheKey);
  if (cached) return cached;

  const all = listManifestsAsc();
  const idx = all.findIndex((m) => m.id === id);
  if (idx === -1) return { ok: false as const, error: 'النسخة غير موجودة' };
  const cur = all[idx];
  const prev = idx > 0 ? all[idx - 1] : null;

  const delta = buildDelta(prev, cur);

  // Git: قراءة بيانات الالتزام المرتبط دائمًا (رخيصة)، والمقارنة العميقة
  // مع الشجرة فقط عند طلب deep=1 — تفكيك ضغط كل الـ blobs والمقارنة
  // بـ SHA-256 مكلفة وتُحسب مرة واحدة وتُبنى عليها النتائج في الكاش.
  const commit = cur.commit;
  const commitInfo = commit ? await gitShowCommit(commit) : null;
  const tree = deep && commit ? await gitTreeMap(commit) : null;
  let matches = 0, differsPaths: string[] = [], untrackedPaths: string[] = [];
  let gitComparable = false;
  if (tree) {
    gitComparable = true;
    const shaMap = await sha256OfManifestBlobs(tree, cur);
    if (shaMap) {
      for (const f of cur.files) {
        if (!tree.has(f.path)) { untrackedPaths.push(f.path); continue; }
        const g = shaMap.get(f.path);
        if (!g) { differsPaths.push(f.path); continue; }
        if (g.rawSha === f.sha256) { matches += 1; continue; }                      // تطابق خام
        if (!isBinaryByExt(f.path) && !g.hasNul && lfNormalizedSha256(f.sha256) === g.rawSha) { matches += 1; continue; }  // تطابق بعد تطبيع نهايات الأسطر فقط
        differsPaths.push(f.path);
      }
    } else {
      gitComparable = false;
    }
  }
  const differsSet = new Set(differsPaths);
  const untrackedSet = new Set(untrackedPaths);
  const markGit = (f: FileDelta, inTree: boolean): FileDelta => ({
    ...f,
    gitStatus: !tree ? 'unknown' : untrackedSet.has(f.path) ? 'untracked' : differsSet.has(f.path) ? 'differs' : inTree || tree.has(f.path) ? 'matches' : 'untracked',
  });
  if (delta && tree) {
    delta.added = delta.added.map((f) => markGit(f, true));
    delta.modified = delta.modified.map((f) => markGit(f, true));
    delta.renamed = delta.renamed.map((f) => markGit(f, true));
    delta.deleted = delta.deleted.map((f) => ({ ...f, gitStatus: tree.has(f.path) ? 'in-tree-deleted' : 'untracked' }));
  }

  const test = scanTestStatus(cur);
  const totalBytes = cur.files.reduce((s, f) => s + f.bytes, 0);
  const reason = commitInfo ? commitInfo.subject : 'تعديل غير موصوف';
  const treeSummary = deep && gitComparable
    ? `مقارنة شجرة الالتزام: تطابق ${matches} ملفًا، يختلف ${differsPaths.length}، غير متعقب ${untrackedPaths.length}.`
    : null;
  const summary = buildSummary(delta, commitInfo ? { short: commitInfo.short, subject: commitInfo.subject } : null);
  if (treeSummary) summary.push(treeSummary);

  const result = {
    ok: true as const,
    id: cur.id,
    createdAt: cur.createdAt,
    branch: cur.branch,
    commit: cur.commit,
    task: cur.task,
    filesCount: cur.files.length,
    totalBytes,
    previous: prev ? { id: prev.id, createdAt: prev.createdAt, files: prev.files.length } : null,
    isFirst: !prev,
    delta,
    lastKnownModified: delta ? delta.lastKnownModified : null,
    git: deep
      ? {
          commit: cur.commit,
          commitInfo,
          shallow: false as const,
          comparable: gitComparable,
          matches,
          differs: differsPaths.slice(0, MAX_LIST),
          differsTotal: differsPaths.length,
          untracked: untrackedPaths.slice(0, MAX_LIST),
          untrackedTotal: untrackedPaths.length,
        }
      : {
          commit: cur.commit,
          commitInfo,
          shallow: true as const,
          comparable: false,
          matches: null as number | null,
          differs: [] as string[],
          differsTotal: null as number | null,
          untracked: [] as string[],
          untrackedTotal: null as number | null,
        },
    test,
    summary,
    reason,
  };
  analysisCache.set(cacheKey, result);
  return result;
}

/* ═════════ src/lib/barcode-service.ts (مدمج) ═════════ */
/**
 * خدمة باركودات المنتجات — عدة باركودات لكل منتج (Code128 / EAN-13).
 * products.barcode يبقى عموداً رئيسياً/قديماً ويُزامَن مع الصف الأساسي في product_barcodes.
 * كل العمليات داخل معاملة واحدة من المستدعي.
 */





export type BarcodeType = 'code128' | 'ean13';

export class BarcodeError extends Error {
  status = 400;
  details?: unknown;
  constructor(message: string, details?: unknown) {
    super(message);
    this.name = 'BarcodeError';
    this.details = details;
    if (details && typeof details === 'object' && 'status' in details) {
      const status = Number((details as { status?: unknown }).status);
      if (Number.isInteger(status) && status >= 400 && status <= 599) this.status = status;
    }
  }
}

const MAX_BARCODE_LENGTH = 100;
const PRINTABLE_ASCII_RE = /^[\x20-\x7E]+$/;
const EAN13_RE = /^\d{13}$/;
const TWELVE_DIGITS_RE = /^\d{12}$/;

function isUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const code = (error as { code?: unknown }).code;
  if (code === '23505') return true;
  const cause = (error as { cause?: unknown }).cause;
  return Boolean(cause && typeof cause === 'object' && (cause as { code?: unknown }).code === '23505');
}

function asBarcodeError(error: unknown): BarcodeError {
  if (error instanceof BarcodeError) return error;
  if (isUniqueViolation(error)) {
    return new BarcodeError('هذا الباركود مسجّل مسبقاً', { status: 409 });
  }
  return error instanceof Error ? new BarcodeError(error.message) : new BarcodeError('حدث خطأ في الباركود');
}

export function normalizeBarcodeType(value: unknown): BarcodeType {
  if (value === undefined || value === null || value === '') return 'code128';
  if (typeof value !== 'string') throw new BarcodeError('نوع الباركود يجب أن يكون Code128 أو EAN-13');
  const normalized = value.trim().toLowerCase();
  if (normalized === 'code128' || normalized === 'code-128' || normalized === 'c128') return 'code128';
  if (normalized === 'ean13' || normalized === 'ean-13' || normalized === 'ean 13') return 'ean13';
  throw new BarcodeError('نوع الباركود غير معروف (code128 أو ean13)');
}

export function normalizeBarcode(value: unknown): string {
  if (typeof value !== 'string') throw new BarcodeError('الباركود مطلوب');
  const barcode = value.trim();
  if (!barcode) throw new BarcodeError('الباركود مطلوب');
  if (barcode.length > MAX_BARCODE_LENGTH) {
    throw new BarcodeError(`الباركود يجب ألا يتجاوز ${MAX_BARCODE_LENGTH} حرفاً`);
  }
  if (/[\u0000-\u001F\u007F]/.test(barcode)) {
    throw new BarcodeError('الباركود يحتوي على أحرف تحكم غير مقبولة');
  }
  return barcode;
}

export function ean13CheckDigit(firstTwelve: string): string {
  const digits = firstTwelve.trim();
  if (!TWELVE_DIGITS_RE.test(digits)) {
    throw new BarcodeError('EAN-13 يجب أن يبدأ بـ 12 رقماً قبل رقم التحقق');
  }
  let sum = 0;
  for (let i = 0; i < 12; i += 1) {
    const digit = Number(digits[i]);
    sum += i % 2 === 0 ? digit : digit * 3;
  }
  return String((10 - (sum % 10)) % 10);
}

export function isValidEan13(value: string): boolean {
  const barcode = value.trim();
  if (!EAN13_RE.test(barcode)) return false;
  return ean13CheckDigit(barcode.slice(0, 12)) === barcode[12];
}

export function validateBarcodeForType(barcode: string, type: BarcodeType): string {
  const value = normalizeBarcode(barcode);
  if (type === 'ean13') {
    if (!EAN13_RE.test(value)) {
      throw new BarcodeError('EAN-13 يجب أن يكون 13 رقماً بالضبط');
    }
    if (!isValidEan13(value)) {
      throw new BarcodeError('رقم EAN-13 غير صحيح (رقم التحقق لا يطابق)');
    }
    return value;
  }

  if (!PRINTABLE_ASCII_RE.test(value)) {
    throw new BarcodeError('باركود Code128 يجب أن يكون نصاً قابلاً للطباعة (ASCII) بطول 1–100 حرف');
  }
  return value;
}

/** النوع المستنتج للحقل القديم products.barcode: رقم EAN-13 صحيح → ean13، وإلا code128 */
export function inferBarcodeType(barcode: string): BarcodeType {
  const value = barcode.trim();
  if (EAN13_RE.test(value) && isValidEan13(value)) return 'ean13';
  return 'code128';
}

function randomDigits(length: number): string {
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += String(Math.floor(Math.random() * 10));
  }
  return out;
}

/** توليد مرشح Code128 فريد — تُتحقق الفرادة في قاعدة البيانات عند الإضافة */
export function generateCode128(prefix?: string | null): string {
  const cleanPrefix = (prefix || 'BC').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '') || 'BC';
  const suffix = `${Date.now().toString(36).toUpperCase()}${randomDigits(4)}`;
  return `${cleanPrefix}-${suffix}`.slice(0, MAX_BARCODE_LENGTH);
}

/** توليد مرشح EAN-13 برقم تحقق صحيح (بادئة 622 + 9 أرقام عشوائية) */
export function generateEan13(): string {
  const firstTwelve = `622${randomDigits(9)}`;
  return `${firstTwelve}${ean13CheckDigit(firstTwelve)}`;
}

async function loadProduct(tx: DbExecutor, productId: string) {
  const [product] = await (tx as DbExecutor)
    .select()
    .from(products)
    .where(eq(products.id, productId))
    .limit(1);
  if (!product) throw new BarcodeError('المنتج غير موجود', { status: 404 });
  return product;
}

async function assertBarcodeAvailable(
  tx: DbExecutor,
  barcode: string,
  productId: string,
  options?: { allowSameProduct?: boolean }
): Promise<void> {
  const [existingRow] = await (tx as DbExecutor)
    .select({ productId: productBarcodes.productId, id: productBarcodes.id })
    .from(productBarcodes)
    .where(eq(productBarcodes.barcode, barcode))
    .limit(1);
  if (existingRow && !(options?.allowSameProduct && existingRow.productId === productId)) {
    throw new BarcodeError('هذا الباركود مسجّل مسبقاً', {
      status: 409,
      existingProductId: existingRow.productId,
      existingBarcodeId: existingRow.id,
    });
  }

  const [legacy] = await (tx as DbExecutor)
    .select({ id: products.id })
    .from(products)
    .where(and(eq(products.barcode, barcode), ne(products.id, productId)))
    .limit(1);
  if (legacy) {
    throw new BarcodeError('هذا الباركود مسجّل كباركود رئيسي لمنتج آخر', {
      status: 409,
      existingProductId: legacy.id,
    });
  }
}

async function demoteProductBarcodes(tx: DbExecutor, productId: string): Promise<void> {
  await (tx as DbExecutor)
    .update(productBarcodes)
    .set({ isPrimary: false })
    .where(eq(productBarcodes.productId, productId));
}

export async function listProductBarcodes(tx: DbExecutor, productId: string) {
  await loadProduct(tx, productId);
  return (tx as DbExecutor)
    .select()
    .from(productBarcodes)
    .where(eq(productBarcodes.productId, productId))
    .orderBy(sql`${productBarcodes.isPrimary} DESC`, asc(productBarcodes.createdAt), asc(productBarcodes.id));
}

export interface AddProductBarcodeParams {
  barcode?: string | null;
  type?: BarcodeType | string | null;
  isPrimary?: boolean | null;
  generate?: boolean | null;
  prefix?: string | null;
  organizationId?: string | null;
}

export async function addProductBarcode(
  tx: DbExecutor,
  productId: string,
  params: AddProductBarcodeParams
) {
  try {
    const product = await loadProduct(tx, productId);
    const type = normalizeBarcodeType(params.type);

    let barcode: string;
    if (params.generate || !params.barcode?.toString().trim()) {
      if (!params.generate) throw new BarcodeError('الباركود مطلوب');
      // توليد مع إعادة محاولة عند التصادم
      let candidate = type === 'ean13' ? generateEan13() : generateCode128(params.prefix);
      let attempts = 0;
      while (attempts < 20) {
        try {
          await assertBarcodeAvailable(tx, candidate, productId);
          break;
        } catch (error) {
          if (error instanceof BarcodeError && error.status === 409 && attempts < 19) {
            candidate = type === 'ean13' ? generateEan13() : generateCode128(params.prefix);
            attempts += 1;
            continue;
          }
          throw error;
        }
      }
      barcode = candidate;
    } else {
      barcode = validateBarcodeForType(params.barcode, type);
      await assertBarcodeAvailable(tx, barcode, productId);
    }

    const existingRows = await (tx as DbExecutor)
      .select({ id: productBarcodes.id, isPrimary: productBarcodes.isPrimary })
      .from(productBarcodes)
      .where(eq(productBarcodes.productId, productId));
    const hasLegacy = Boolean(product.barcode && product.barcode.trim());
    const isPrimary = params.isPrimary === true || (existingRows.length === 0 && !hasLegacy);

    if (isPrimary) await demoteProductBarcodes(tx, productId);

    const [created] = await (tx as DbExecutor)
      .insert(productBarcodes)
      .values({
        id: uuidv4(),
        organizationId: params.organizationId ?? product.organizationId ?? null,
        productId,
        barcode,
        type,
        isPrimary,
      })
      .returning();

    if (isPrimary) {
      await (tx as DbExecutor)
        .update(products)
        .set({ barcode, updatedAt: new Date() })
        .where(eq(products.id, productId));
    }

    return created;
  } catch (error) {
    throw asBarcodeError(error);
  }
}

export async function setPrimaryBarcode(tx: DbExecutor, productId: string, barcodeId: string) {
  try {
    await loadProduct(tx, productId);
    const [row] = await (tx as DbExecutor)
      .select()
      .from(productBarcodes)
      .where(and(eq(productBarcodes.id, barcodeId), eq(productBarcodes.productId, productId)))
      .limit(1);
    if (!row) throw new BarcodeError('الباركود غير موجود لهذا المنتج', { status: 404 });

    await demoteProductBarcodes(tx, productId);
    const [updated] = await (tx as DbExecutor)
      .update(productBarcodes)
      .set({ isPrimary: true })
      .where(eq(productBarcodes.id, barcodeId))
      .returning();

    await (tx as DbExecutor)
      .update(products)
      .set({ barcode: updated.barcode, updatedAt: new Date() })
      .where(eq(products.id, productId));

    return updated;
  } catch (error) {
    throw asBarcodeError(error);
  }
}

export async function deleteProductBarcode(tx: DbExecutor, productId: string, barcodeId: string) {
  try {
    await loadProduct(tx, productId);
    const [row] = await (tx as DbExecutor)
      .select()
      .from(productBarcodes)
      .where(and(eq(productBarcodes.id, barcodeId), eq(productBarcodes.productId, productId)))
      .limit(1);
    if (!row) throw new BarcodeError('الباركود غير موجود لهذا المنتج', { status: 404 });

    await (tx as DbExecutor)
      .delete(productBarcodes)
      .where(eq(productBarcodes.id, barcodeId));

    let primaryBarcode: string | null = null;
    if (row.isPrimary) {
      const [next] = await (tx as DbExecutor)
        .select()
        .from(productBarcodes)
        .where(eq(productBarcodes.productId, productId))
        .orderBy(asc(productBarcodes.createdAt), asc(productBarcodes.id))
        .limit(1);
      if (next) {
        await (tx as DbExecutor)
          .update(productBarcodes)
          .set({ isPrimary: true })
          .where(eq(productBarcodes.id, next.id));
        primaryBarcode = next.barcode;
      }
      await (tx as DbExecutor)
        .update(products)
        .set({ barcode: primaryBarcode, updatedAt: new Date() })
        .where(eq(products.id, productId));
    }

    return { deleted: true, id: barcodeId, primaryBarcode };
  } catch (error) {
    throw asBarcodeError(error);
  }
}

export interface SyncPrimaryBarcodeOptions {
  /** عند تمرير قيمة فارغة: إزالة الأساسي (إلغاء التحديد) وتفريغ products.barcode */
  clearWhenEmpty?: boolean;
  type?: BarcodeType | string | null;
  organizationId?: string | null;
}

/**
 * مزامنة products.barcode مع الصف الأساسي — تُستخدم عند إنشاء/تعديل المنتج.
 * - قيمة غير فارغة: تُجعل أساسية (تُنشأ إن غابت)، مع فحص التكرار (409).
 * - قيمة فارغة مع clearWhenEmpty: تُفرَّغ products.barcode ويُلغى تحديد الأساسي.
 * - undefined: لا تغيير.
 */
export async function syncPrimaryBarcodeValue(
  tx: DbExecutor,
  productId: string,
  value: string | null | undefined,
  options: SyncPrimaryBarcodeOptions = {}
) {
  if (value === undefined) return null;
  try {
    const product = await loadProduct(tx, productId);
    const trimmed = typeof value === 'string' ? value.trim() : '';

    if (!trimmed) {
      if (!options.clearWhenEmpty) return null;
      await (tx as DbExecutor)
        .update(productBarcodes)
        .set({ isPrimary: false })
        .where(eq(productBarcodes.productId, productId));
      await (tx as DbExecutor)
        .update(products)
        .set({ barcode: null, updatedAt: new Date() })
        .where(eq(products.id, productId));
      return null;
    }

    const type = options.type ? normalizeBarcodeType(options.type) : inferBarcodeType(trimmed);
    const barcode = validateBarcodeForType(trimmed, type);
    await assertBarcodeAvailable(tx, barcode, productId, { allowSameProduct: true });

    const [existing] = await (tx as DbExecutor)
      .select()
      .from(productBarcodes)
      .where(and(eq(productBarcodes.productId, productId), eq(productBarcodes.barcode, barcode)))
      .limit(1);
    if (existing) {
      await demoteProductBarcodes(tx, productId);
      await (tx as DbExecutor)
        .update(productBarcodes)
        .set({ isPrimary: true, type })
        .where(eq(productBarcodes.id, existing.id));
    } else {
      await demoteProductBarcodes(tx, productId);
      await (tx as DbExecutor)
        .insert(productBarcodes)
        .values({
          id: uuidv4(),
          organizationId: options.organizationId ?? product.organizationId ?? null,
          productId,
          barcode,
          type,
          isPrimary: true,
        });
    }

    await (tx as DbExecutor)
      .update(products)
      .set({ barcode, updatedAt: new Date() })
      .where(eq(products.id, productId));
    return barcode;
  } catch (error) {
    throw asBarcodeError(error);
  }
}

/* ═════════ src/lib/cheques-service.ts (مدمج) ═════════ */
/**
 * الشيكات الصادرة والواردة — دورة حياة كاملة في معاملة واحدة لكل حدث:
 * إصدار/استلام (رصيد الطرف + حساب وسيط)، صرف/تحصيل (بنك)، ارتداد/إلغاء
 * (عكس الإنشاء وإعادة رصيد الطرف)، مع سجل أحداث وقيد لكل انتقال.
 */








export class ChequeError extends Error {
  status = 400;
  details?: unknown;
  constructor(message: string, details?: unknown) {
    super(message);
    this.name = 'ChequeError';
    this.details = details;
    if (details && typeof details === 'object' && 'status' in details) {
      const status = Number((details as { status?: unknown }).status);
      if (Number.isInteger(status) && status >= 400 && status <= 599) this.status = status;
    }
  }
}

export interface CreateChequeParams {
  direction: ChequeDirection;
  chequeNumber: string;
  bankName: string;
  branchName?: string | null;
  amount: string | number;
  currencyCode?: string | null;
  issueDate?: string | null;
  dueDate: string;
  supplierId?: string | null;
  customerId?: string | null;
  section?: string | null;
  referenceType?: string | null;
  referenceId?: string | null;
  notes?: string | null;
  organizationId?: string | null;
  createdBy?: string | null;
}

function localizedName(name: unknown): string {
  if (typeof name === 'string') return name;
  if (name && typeof name === 'object') {
    const n = name as { ar?: string; en?: string };
    return n.ar || n.en || 'بدون اسم';
  }
  return 'بدون اسم';
}

function parseDate(value: string | null | undefined, label: string): string {
  const text = String(value || '').trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text) || Number.isNaN(Date.parse(text))) {
    throw new ChequeError(`${label} غير صالح`);
  }
  return text;
}

const JOURNAL_SOURCE: Record<ChequeDirection, Record<ChequeEvent, JournalSource>> = {
  issued: {
    create: 'cheque_issue', clear: 'cheque_clear', bounce: 'cheque_bounce', cancel: 'cheque_cancel',
  },
  received: {
    create: 'cheque_receive', clear: 'cheque_clear', bounce: 'cheque_bounce', cancel: 'cheque_cancel',
  },
};

const EVENT_LABEL: Record<ChequeDirection, Record<ChequeEvent, string>> = {
  issued: { create: 'إصدار شيك', clear: 'صرف شيك', bounce: 'ارتداد شيك', cancel: 'إلغاء شيك' },
  received: { create: 'استلام شيك', clear: 'تحصيل شيك', bounce: 'ارتداد شيك', cancel: 'إلغاء شيك' },
};

/** يحرّك رصيد الطرف الفرعي ويسجّل حركته — بلا أثر عند الصرف/التحصيل. */
async function applyPartyBalance(
  tx: DbExecutor,
  cheque: { id: string; direction: ChequeDirection; supplierId: string | null; customerId: string | null; chequeNumber: string },
  event: ChequeEvent,
  amount: ReturnType<typeof dec>,
  now: Date
) {
  const delta = chequePartyBalanceDelta(event, amount);
  if (delta === 0n) return;
  const description = `${EVENT_LABEL[cheque.direction][event]} ${cheque.chequeNumber}`;
  if (cheque.direction === 'issued' && cheque.supplierId) {
    const [supplier] = await tx.select().from(suppliers)
      .where(eq(suppliers.id, cheque.supplierId)).for('update').limit(1);
    if (!supplier) throw new ChequeError('المورد غير موجود', { status: 404 });
    const before = dec(supplier.balance);
    const after = add(before, delta);
    await tx.update(suppliers).set({ balance: toFixed(after, 2), updatedAt: now })
      .where(eq(suppliers.id, supplier.id));
    await tx.insert(supplierAccountMovements).values({
      id: uuidv4(),
      supplierId: supplier.id,
      movementType: delta < 0n ? 'debit' : 'credit',
      amount: toFixed(amount, 2),
      balanceBefore: toFixed(before, 2),
      balanceAfter: toFixed(after, 2),
      referenceType: 'cheque',
      referenceId: cheque.id,
      description,
      createdAt: now,
    });
  } else if (cheque.direction === 'received' && cheque.customerId) {
    const [customer] = await tx.select().from(customers)
      .where(eq(customers.id, cheque.customerId)).for('update').limit(1);
    if (!customer) throw new ChequeError('العميل غير موجود', { status: 404 });
    const before = dec(customer.balance);
    const after = add(before, delta);
    await tx.update(customers).set({ balance: toFixed(after, 2), updatedAt: now })
      .where(eq(customers.id, customer.id));
    await tx.insert(customerAccountMovements).values({
      id: uuidv4(),
      customerId: customer.id,
      movementType: delta < 0n ? 'credit' : 'debit',
      amount: toFixed(amount, 2),
      balanceBefore: toFixed(before, 2),
      balanceAfter: toFixed(after, 2),
      referenceType: 'cheque',
      referenceId: cheque.id,
      description,
      createdAt: now,
    });
  }
}

export async function createCheque(tx: DbExecutor, params: CreateChequeParams) {
  if (params.direction !== 'issued' && params.direction !== 'received') {
    throw new ChequeError('اتجاه الشيك غير صالح (issued أو received)');
  }
  const chequeNumber = String(params.chequeNumber || '').trim();
  const bankName = String(params.bankName || '').trim();
  if (!chequeNumber) throw new ChequeError('رقم الشيك مطلوب');
  if (!bankName) throw new ChequeError('اسم البنك مطلوب');
  const amount = dec(params.amount);
  if (!gt(amount, 0)) throw new ChequeError('مبلغ الشيك يجب أن يكون أكبر من صفر');
  const issueDate = parseDate(params.issueDate || new Date().toISOString().slice(0, 10), 'تاريخ الإصدار');
  const dueDate = parseDate(params.dueDate, 'تاريخ الاستحقاق');
  if (dueDate < issueDate) throw new ChequeError('تاريخ الاستحقاق قبل تاريخ الإصدار');

  const now = new Date();
  let partyName: string;
  let partySection: string | null = null;
  let supplierId: string | null = null;
  let customerId: string | null = null;

  // سقف الشيك هو المستحق على الطرف — مثل سقف الدفعة، بلا رصيد سالب صامت.
  if (params.direction === 'issued') {
    if (!params.supplierId) throw new ChequeError('الشيك الصادر يتطلب موردًا');
    const [supplier] = await tx.select().from(suppliers)
      .where(eq(suppliers.id, params.supplierId)).for('update').limit(1);
    if (!supplier) throw new ChequeError('المورد غير موجود', { status: 404 });
    if (params.organizationId && supplier.organizationId && supplier.organizationId !== params.organizationId) {
      throw new ChequeError('المورد غير موجود', { status: 404 });
    }
    if (params.section && supplier.section && supplier.section !== params.section) {
      throw new ChequeError('المورد غير موجود', { status: 404 });
    }
    partySection = supplier.section ?? null;
    if (gt(amount, dec(supplier.balance))) {
      throw new ChequeError('مبلغ الشيك يتجاوز رصيد المورد المستحق', {
        balance: toFixed(dec(supplier.balance), 2),
        amount: toFixed(amount, 2),
      });
    }
    supplierId = supplier.id;
    partyName = localizedName(supplier.name);
  } else {
    if (!params.customerId) throw new ChequeError('الشيك الوارد يتطلب عميلًا');
    const [customer] = await tx.select().from(customers)
      .where(eq(customers.id, params.customerId)).for('update').limit(1);
    if (!customer) throw new ChequeError('العميل غير موجود', { status: 404 });
    if (params.organizationId && customer.organizationId && customer.organizationId !== params.organizationId) {
      throw new ChequeError('العميل غير موجود', { status: 404 });
    }
    if (params.section && customer.section && customer.section !== params.section) {
      throw new ChequeError('العميل غير موجود', { status: 404 });
    }
    partySection = customer.section ?? null;
    if (gt(amount, dec(customer.balance))) {
      throw new ChequeError('مبلغ الشيك يتجاوز رصيد العميل المستحق', {
        balance: toFixed(dec(customer.balance), 2),
        amount: toFixed(amount, 2),
      });
    }
    customerId = customer.id;
    partyName = localizedName(customer.name);
  }

  const chequeId = uuidv4();
  let created: typeof cheques.$inferSelect;
  try {
    [created] = await tx.insert(cheques).values({
      id: chequeId,
      organizationId: params.organizationId || null,
      // بلا قسم صريح: قسم الشيك هو قسم طرفه، فلا يظهر في كل الأقسام.
      section: params.section || partySection,
      direction: params.direction,
      status: params.direction,
      chequeNumber,
      bankName,
      branchName: params.branchName?.trim() || null,
      amount: toFixed(amount, 2),
      currencyCode: params.currencyCode?.trim().toUpperCase() || null,
      issueDate,
      dueDate,
      supplierId,
      customerId,
      partyName,
      referenceType: params.referenceType?.trim() || null,
      referenceId: params.referenceId || null,
      notes: params.notes?.trim() || null,
      createdBy: params.createdBy || null,
      createdAt: now,
      updatedAt: now,
    }).returning();
  } catch (error) {
    const pgCode = (error as { code?: string })?.code
      ?? (error as { cause?: { code?: string } })?.cause?.code;
    if (pgCode === '23505') {
      throw new ChequeError(`رقم الشيك «${chequeNumber}» مستخدم بالفعل على نفس البنك والاتجاه`, { status: 409 });
    }
    throw error;
  }

  await tx.insert(chequeEvents).values({
    id: uuidv4(),
    chequeId,
    fromStatus: null,
    toStatus: params.direction,
    eventDate: issueDate,
    createdBy: params.createdBy || null,
    createdAt: now,
  });

  await applyPartyBalance(tx, {
    id: chequeId, direction: params.direction, supplierId, customerId, chequeNumber,
  }, 'create', amount, now);

  await postEntry(tx, {
    sourceType: JOURNAL_SOURCE[params.direction].create,
    sourceId: chequeId,
    description: `${EVENT_LABEL[params.direction].create} ${chequeNumber} — ${partyName}`,
    date: now,
    section: params.section || partySection,
    organizationId: params.organizationId || null,
    createdBy: params.createdBy || null,
    lines: chequeJournalLines({ direction: params.direction, event: 'create', amount, supplierId, customerId }),
  });

  return created;
}

export interface TransitionChequeParams {
  action: ChequeAction;
  date?: string | null;
  reason?: string | null;
  organizationId?: string | null;
  createdBy?: string | null;
}

export async function transitionCheque(tx: DbExecutor, chequeId: string, params: TransitionChequeParams) {
  if (!['clear', 'bounce', 'cancel'].includes(params.action)) {
    throw new ChequeError('فعل الشيك غير صالح (clear أو bounce أو cancel)');
  }
  const [cheque] = await tx.select().from(cheques)
    .where(eq(cheques.id, chequeId)).for('update').limit(1);
  if (!cheque) throw new ChequeError('الشيك غير موجود', { status: 404 });
  if (params.organizationId && cheque.organizationId && cheque.organizationId !== params.organizationId) {
    throw new ChequeError('الشيك غير موجود', { status: 404 });
  }
  const direction = cheque.direction as ChequeDirection;
  const status = cheque.status as ChequeStatus;
  const target = nextChequeStatus(direction, status, params.action);
  if (!target) {
    // إعادة إرسال نفس الانتقال الناجح آمنة: نعيد الحالة كما هي بلا قيد مكرر.
    const already = { clear: 'cleared', bounce: 'bounced', cancel: 'cancelled' }[params.action];
    if (status === already) return cheque;
    throw new ChequeError(`لا يمكن تنفيذ «${params.action}» على شيك حالته ${status}`, { status: 409 });
  }

  const now = new Date();
  const eventDate = parseDate(params.date || now.toISOString().slice(0, 10), 'تاريخ الحدث');
  const amount = dec(cheque.amount);

  const [updated] = await tx.update(cheques).set({
    status: target,
    ...(params.action === 'clear' ? { clearedDate: eventDate } : {}),
    ...(params.action === 'bounce' ? { bouncedDate: eventDate, bounceReason: params.reason?.trim() || null } : {}),
    ...(params.action === 'cancel' ? { cancelledDate: eventDate } : {}),
    updatedAt: now,
  }).where(eq(cheques.id, chequeId)).returning();

  await tx.insert(chequeEvents).values({
    id: uuidv4(),
    chequeId,
    fromStatus: status,
    toStatus: target,
    eventDate,
    reason: params.reason?.trim() || null,
    createdBy: params.createdBy || null,
    createdAt: now,
  });

  await applyPartyBalance(tx, {
    id: chequeId,
    direction,
    supplierId: cheque.supplierId,
    customerId: cheque.customerId,
    chequeNumber: cheque.chequeNumber,
  }, params.action, amount, now);

  await postEntry(tx, {
    sourceType: JOURNAL_SOURCE[direction][params.action],
    sourceId: chequeId,
    description: `${EVENT_LABEL[direction][params.action]} ${cheque.chequeNumber} — ${cheque.partyName || ''}`.trim(),
    date: now,
    section: cheque.section,
    organizationId: params.organizationId || cheque.organizationId || null,
    createdBy: params.createdBy || null,
    lines: chequeJournalLines({
      direction, event: params.action, amount,
      supplierId: cheque.supplierId, customerId: cheque.customerId,
    }),
  });

  return updated;
}

export async function listCheques(
  dbClient: DbClient,
  filters: {
    direction?: string | null; status?: string | null; supplierId?: string | null;
    customerId?: string | null; section?: string | null; dueBefore?: string | null;
    limit?: number; organizationId?: string;
  } = {}
) {
  const conditions = [];
  if (filters.organizationId) {
    conditions.push(or(eq(cheques.organizationId, filters.organizationId), isNull(cheques.organizationId))!);
  }
  if (filters.direction) conditions.push(eq(cheques.direction, filters.direction));
  if (filters.status) conditions.push(eq(cheques.status, filters.status));
  if (filters.supplierId) conditions.push(eq(cheques.supplierId, filters.supplierId));
  if (filters.customerId) conditions.push(eq(cheques.customerId, filters.customerId));
  if (filters.section) conditions.push(eq(cheques.section, filters.section));
  const rows = await dbClient.select().from(cheques)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(cheques.dueDate, desc(cheques.createdAt))
    .limit(Math.min(500, filters.limit || 100));
  return filters.dueBefore ? rows.filter((r) => r.dueDate <= filters.dueBefore!) : rows;
}

export async function getCheque(dbClient: DbClient, id: string, organizationId?: string) {
  const [row] = await dbClient.select().from(cheques)
    .where(and(
      eq(cheques.id, id),
      organizationId ? or(eq(cheques.organizationId, organizationId), isNull(cheques.organizationId)) : undefined
    ))
    .limit(1);
  if (!row) return null;
  const events = await dbClient.select().from(chequeEvents)
    .where(eq(chequeEvents.chequeId, id))
    .orderBy(chequeEvents.createdAt);
  return { ...row, events };
}

/* ═════════ src/lib/eta-service.ts (مدمج) ═════════ */
/**
 * ربط الفاتورة الإلكترونية ETA ببيانات البرنامج: يبني payload من فاتورة
 * قائمة (عميل/بنود/منتجات/بيانات المؤسسة) ويحفظه مع نتيجة التحقق.
 * لا إرسال للمصلحة ولا توقيع ولا بيانات اعتماد في هذه الشريحة — المستند
 * الجاهز (ready) ينتظر مرحلة الإرسال، والناقص (draft) يحمل أخطاءه صريحة.
 */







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

function localizedName__etaservice(name: unknown): string {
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
    name: str(profile.name) || localizedName__etaservice(org?.name),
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
    name: localizedName__etaservice(customer.name),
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
      description: override?.description || localizedName__etaservice(product?.name) || 'صنف',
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

/* ═════════ src/lib/expense-category-defaults.ts (مدمج) ═════════ */
/** تصنيفات المصروفات الابتدائية — تُزرع في قاعدة البيانات مرة واحدة فقط لو الجدول فاضي، وبعدها الإعدادات هي المصدر. */
const DEFAULT_EXPENSE_CATEGORIES = [
  { name: 'كهرباء', icon: 'Zap', color: EXF_COLORS.yellow500 },
  { name: 'مياه', icon: 'Droplet', color: EXF_COLORS.blue500 },
  { name: 'عمالة', icon: 'Users', color: EXF_COLORS.green600 },
  { name: 'نقل', icon: 'Truck', color: EXF_COLORS.violet500 },
  { name: 'إيجار', icon: 'Building', color: EXF_COLORS.slate500 },
  { name: 'صيانة', icon: 'Wrench', color: EXF_COLORS.orange500 },
  { name: 'تسويق', icon: 'Megaphone', color: EXF_COLORS.pink500 },
  { name: 'أخرى', icon: 'FileText', color: EXF_COLORS.slate500 },
];

export async function ensureDefaultExpenseCategories(): Promise<void> {
  const [any] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(and(eq(categories.type, 'expense'), eq(categories.isActive, true)))
    .limit(1);
  if (any) return;
  await db.insert(categories).values(
    DEFAULT_EXPENSE_CATEGORIES.map((c, i) => ({
      id: uuidv4(),
      name: { ar: c.name },
      type: 'expense',
      section: null,
      icon: c.icon,
      color: c.color,
      sortOrder: i,
      isActive: true,
    })),
  );
}

/* ═════════ src/lib/units-server.ts (مدمج) ═════════ */
/**
 * تحويل وحدات القياس على الخادم مع احترام فرق الوزن/الحجم عبر الكثافة.
 * لا نفترض أبداً أن الجرام = المليلتر.
 */


export type ServerUnit = {
  id: string;
  symbol: string;
  type: string;
  conversionFactor: string | null;
  isBase: boolean;
};

export class UnitConversionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UnitConversionError';
  }
}

export type UnitMap = Map<string, ServerUnit>;

export function toUnitMap(rows: ServerUnit[]): UnitMap {
  return new Map(rows.map((u) => [u.id, u]));
}

/** الكثافة المتوقعة: جم/مل (تساوي كجم/لتر رقمياً) */
function requireDensity(
  density: string | number | null | undefined,
  from: ServerUnit,
  to: ServerUnit,
  enforce = true
): Dec {
  const d = dec(density);
  if (d <= 0n) {
    /* currency_units.requireDensityForConversion = false ⇒ نكمل بكثافة الماء (1 جم/مل) بدل الرفض */
    if (!enforce) return dec(1);
    throw new UnitConversionError(
      `لا يمكن التحويل من «${from.symbol}» إلى «${to.symbol}» بدون كثافة. أدخل كثافة المادة (جم/مل) أولاً.`
    );
  }
  return d;
}

/**
 * تحويل كمية من وحدة إلى أخرى.
 * @param value الكمية بوحدة fromUnitId
 * @param density كثافة المادة جم/مل (مطلوبة فقط عند التحويل بين وزن وحجم)
 */
export function convertQuantity(
  value: string | number | Dec,
  fromUnitId: string | null | undefined,
  toUnitId: string | null | undefined,
  units: UnitMap,
  density?: string | number | null,
  options?: { requireDensity?: boolean }
): Dec {
  const amount = dec(value);
  if (!fromUnitId || !toUnitId || fromUnitId === toUnitId) return amount;

  const from = units.get(fromUnitId);
  const to = units.get(toUnitId);
  if (!from || !to) {
    throw new UnitConversionError('وحدة القياس غير موجودة في قاعدة البيانات');
  }

  const fromFactor = dec(from.conversionFactor || '1');
  const toFactor = dec(to.conversionFactor || '1');
  if (fromFactor <= 0n || toFactor <= 0n) {
    throw new UnitConversionError('معامل تحويل الوحدة غير صالح');
  }

  if (from.type === to.type) {
    return scaleDec(amount, [fromFactor], [toFactor]);
  }

  const weightToVolume = from.type === 'weight' && to.type === 'volume';
  const volumeToWeight = from.type === 'volume' && to.type === 'weight';
  if (!weightToVolume && !volumeToWeight) {
    throw new UnitConversionError(`لا يمكن التحويل بين «${from.symbol}» و«${to.symbol}» لأن نوعيهما مختلفان.`);
  }

  const densityValue = requireDensity(density, from, to, options?.requireDensity !== false);

  // الوحدات الأساسية: الوزن كجم، الحجم لتر. الكثافة جم/مل = كجم/لتر.
  if (weightToVolume) {
    return scaleDec(amount, [fromFactor], [densityValue, toFactor]);
  }
  return scaleDec(amount, [fromFactor, densityValue], [toFactor]);
}

/** نفس التحويل لكن يعيد نصاً جاهزاً لقاعدة البيانات */
export function convertQuantityToFixed(
  value: string | number | Dec,
  fromUnitId: string | null | undefined,
  toUnitId: string | null | undefined,
  units: UnitMap,
  density?: string | number | null,
  decimals = 4
): string {
  return toFixed(convertQuantity(value, fromUnitId, toUnitId, units, density), decimals);
}

/* ═════════ src/lib/formula-service.ts (مدمج) ═════════ */
/**
 * خدمة التركيبات — تحقق صارم من النسب (100% بالضبط)، حساب الكميات على الخادم،
 * وحفظ التركيبة وإصدارها ومكوناتها وخطواتها داخل معاملة واحدة.
 */







export class FormulaError extends Error {
  status = 400;
  details?: unknown;
  constructor(message: string, details?: unknown) {
    super(message);
    this.name = 'FormulaError';
    this.details = details;
  }
}

type Localized = { ar: string; en?: string; fr?: string };

export interface FormulaIngredientInput {
  rawMaterialId?: string;
  materialId?: string;
  percentage: string | number;
  unitId?: string | null;
  sortOrder?: number;
  notes?: string;
  isOptional?: boolean;
}

export interface FormulaStepInput {
  title?: string | Localized;
  description?: string | Localized;
  duration?: number | string | null;
  temperature?: string | number | null;
  mixingSpeed?: string;
  notes?: string;
}

export interface FormulaInput {
  section: 'detergents';
  code?: string;
  name: string | Localized;
  categoryId?: string | null;
  image?: string | null;
  images?: string[];
  description?: string | Localized | null;
  baseBatchSize: string | number;
  batchUnitId: string;
  targetPh?: string | number | null;
  targetViscosity?: string | null;
  notes?: string | null;
  safetyInstructions?: string | null;
  storageInstructions?: string | null;
  packagingInstructions?: string | null;
  status?: 'draft' | 'testing' | 'approved' | 'archived';
  ingredients: FormulaIngredientInput[];
  steps?: FormulaStepInput[];
  organizationId?: string | null;
  createdBy?: string | null;
}

function localized(value: string | Localized | null | undefined): Localized | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') return value.trim() ? { ar: value.trim() } : null;
  if (typeof value === 'object' && typeof value.ar === 'string' && value.ar.trim()) {
    return { ...value, ar: value.ar.trim() };
  }
  return null;
}

async function loadUnits(tx: DbExecutor): Promise<UnitMap> {
  const rows = await (tx as DbExecutor).select().from(units);
  return toUnitMap(
    rows.map((u) => ({
      id: u.id,
      symbol: u.symbol,
      type: u.type,
      conversionFactor: u.conversionFactor,
      isBase: u.isBase,
    }))
  );
}

export interface PreparedIngredient {
  rawMaterialId: string;
  percentage: Dec;
  quantity: Dec;
  unitId: string;
  sortOrder: number;
  notes: string | null;
  isOptional: boolean;
  unitCost?: Dec;
}

export interface PreparedFormula {
  name: Localized;
  baseBatchSize: Dec;
  batchUnitId: string;
  ingredients: PreparedIngredient[];
  steps: Array<{
    stepNumber: number;
    title: Localized;
    description: Localized | null;
    duration: number | null;
    temperature: string | null;
    mixingSpeed: string | null;
    notes: string | null;
  }>;
}

/**
 * يتحقق من مدخلات التركيبة ويحسب كميات المكونات على الخادم.
 * قاعدة إلزامية: مجموع النسب = 100.000000 بالضبط.
 */
export async function prepareFormula(tx: DbExecutor, input: FormulaInput): Promise<PreparedFormula> {
  const name = localized(input.name);
  if (!name) throw new FormulaError('اسم التركيبة مطلوب');

  const baseBatchSize = dec(input.baseBatchSize);
  if (!gt(baseBatchSize, 0)) {
    throw new FormulaError('حجم الطلبية مطلوب ويجب أن يكون أكبر من صفر');
  }
  if (!input.batchUnitId) throw new FormulaError('وحدة قياس الطلبية مطلوبة');

  const unitMap = await loadUnits(tx);
  if (!unitMap.has(input.batchUnitId)) {
    throw new FormulaError('وحدة قياس الطلبية غير موجودة');
  }

  const rawIngredients = input.ingredients || [];
  if (!Array.isArray(rawIngredients) || rawIngredients.length === 0) {
    throw new FormulaError('يجب إضافة مكوّن واحد على الأقل للتركيبة');
  }

  const seen = new Set<string>();
  const prepared: PreparedIngredient[] = [];

  for (const [index, item] of rawIngredients.entries()) {
    const rawMaterialId = item.rawMaterialId || item.materialId;
    if (!rawMaterialId) throw new FormulaError(`المكوّن رقم ${index + 1}: المادة الخام مطلوبة`);

    if (seen.has(rawMaterialId)) {
      throw new FormulaError('لا يمكن تكرار نفس المادة الخام في التركيبة');
    }
    seen.add(rawMaterialId);

    const percentage = dec(item.percentage);
    if (!gt(percentage, 0)) {
      throw new FormulaError(`المكوّن رقم ${index + 1}: النسبة يجب أن تكون أكبر من صفر`);
    }
    if (gt(percentage, dec(100))) {
      throw new FormulaError(`المكوّن رقم ${index + 1}: النسبة لا يمكن أن تتجاوز 100%`);
    }

    const [material] = await (tx as DbExecutor)
      .select()
      .from(rawMaterials)
      .where(eq(rawMaterials.id, rawMaterialId))
      .limit(1);
    if (!material) {
      throw new FormulaError(`المكوّن رقم ${index + 1}: المادة الخام غير موجودة`);
    }
    if (!material.isActive) {
      throw new FormulaError(`المكوّن رقم ${index + 1}: المادة الخام غير نشطة`);
    }

    const unitId = item.unitId || input.batchUnitId;
    if (!unitMap.has(unitId)) {
      throw new FormulaError(`المكوّن رقم ${index + 1}: وحدة القياس غير موجودة`);
    }

    // الكمية الأساسية = حجم الطلبية × النسبة ÷ 100 (بوحدة الطلبية)
    const baseQuantity = div(mul(baseBatchSize, percentage), dec(100));
    let quantity = baseQuantity;
    if (unitId !== input.batchUnitId) {
      try {
        quantity = convertQuantity(
          baseQuantity,
          input.batchUnitId,
          unitId,
          unitMap,
          material.density
        );
      } catch (error) {
        if (error instanceof UnitConversionError) {
          throw new FormulaError(`المكوّن رقم ${index + 1}: ${error.message}`);
        }
        throw error;
      }
    }

    prepared.push({
      rawMaterialId,
      percentage,
      quantity,
      unitId,
      sortOrder: item.sortOrder ?? index,
      notes: item.notes?.trim() || null,
      isOptional: Boolean(item.isOptional),
      // G3: سعر التكلفة المرجّح إن توفر (avgCost>0) وإلا سعر السوق — يُستخدم لحفظ totalCost عند الإنشاء.
      unitCost: ((): Dec => {
        const avg = (material as { avgCost?: string | null }).avgCost;
        const avgDec = avg ? dec(avg) : 0n;
        return gt(avgDec, 0n) ? avgDec : dec(material.currentPrice ?? '0');
      })(),
    });
  }

  const percentages = prepared.map((p) => p.percentage);
  if (!isPercentTotalValid(percentages, 0n)) {
    const total = toFixed(percentTotal(percentages), 6);
    throw new FormulaError(
      `مجموع نسب المكونات يجب أن يساوي 100% بالضبط. المجموع الحالي: ${total}%`,
      { total, expected: '100.000000' }
    );
  }

  const steps = (input.steps || []).map((step, index) => {
    const title = localized(step.title);
    if (!title) throw new FormulaError(`الخطوة رقم ${index + 1}: عنوان الخطوة مطلوب`);
    const duration =
      step.duration === null || step.duration === undefined || step.duration === ''
        ? null
        : Math.max(0, Math.trunc(Number(step.duration)));
    const temperature =
      step.temperature === null || step.temperature === undefined || step.temperature === ''
        ? null
        : String(step.temperature);
    return {
      stepNumber: index + 1,
      title,
      description: localized(step.description),
      duration: Number.isFinite(duration) ? duration : null,
      temperature,
      mixingSpeed: step.mixingSpeed?.trim() || null,
      notes: step.notes?.trim() || null,
    };
  });

  return { name, baseBatchSize, batchUnitId: input.batchUnitId, ingredients: prepared, steps };
}

function ingredientValues(versionId: string, prepared: PreparedIngredient[]) {
  return prepared.map((ing) => ({
    id: uuidv4(),
    formulaVersionId: versionId,
    rawMaterialId: ing.rawMaterialId,
    percentage: toFixed(ing.percentage, 6),
    quantity: toFixed(ing.quantity, 6),
    unitId: ing.unitId,
    sortOrder: ing.sortOrder,
    notes: ing.notes,
    isOptional: ing.isOptional,
  }));
}

function stepValues(versionId: string, prepared: PreparedFormula['steps']) {
  return prepared.map((step) => ({
    id: uuidv4(),
    formulaVersionId: versionId,
    stepNumber: step.stepNumber,
    title: step.title,
    description: step.description,
    duration: step.duration,
    temperature: step.temperature,
    mixingSpeed: step.mixingSpeed,
    notes: step.notes,
  }));
}

export async function createFormula(tx: DbExecutor, input: FormulaInput) {
  const prepared = await prepareFormula(tx, input);
  const now = new Date();
  const formulaId = uuidv4();
  const versionId = uuidv4();

  const [created] = await (tx as DbExecutor)
    .insert(formulas)
    .values({
      id: formulaId,
      organizationId: input.organizationId || null,
      section: input.section,
      code: input.code?.trim() || `FRM-${Date.now()}`,
      name: prepared.name,
      categoryId: input.categoryId || null,
      description: localized(input.description),
      ...((input.images !== undefined || input.image !== undefined) && { images: Array.isArray(input.images) ? input.images.filter((src): src is string => typeof src === 'string') : input.image ? [input.image] : [] }),
      baseBatchSize: toFixed(prepared.baseBatchSize, 4),
      batchUnitId: prepared.batchUnitId,
      targetPh: input.targetPh === null || input.targetPh === undefined || input.targetPh === ''
        ? null
        : toFixed(dec(input.targetPh), 2),
      targetViscosity: input.targetViscosity || null,
      notes: input.notes || null,
      safetyInstructions: input.safetyInstructions || null,
      storageInstructions: input.storageInstructions || null,
      packagingInstructions: input.packagingInstructions || null,
      status: input.status || 'draft',
      currentVersion: 1,
      isActive: true,
      createdBy: input.createdBy || null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  await (tx as DbExecutor).insert(formulaVersions).values({
    id: versionId,
    formulaId,
    version: 1,
    baseBatchSize: toFixed(prepared.baseBatchSize, 4),
    batchUnitId: prepared.batchUnitId,
    totalCost: toFixed(prepared.ingredients.reduce((s, ing) => s + mul(ing.quantity, ing.unitCost ?? 0n), 0n), 4),
    createdBy: input.createdBy || null,
    createdAt: now,
  });

  await (tx as DbExecutor)
    .insert(formulaIngredients)
    .values(ingredientValues(versionId, prepared.ingredients));

  if (prepared.steps.length > 0) {
    await (tx as DbExecutor).insert(formulaSteps).values(stepValues(versionId, prepared.steps));
  }

  return { formula: created, versionId };
}

export async function updateFormula(tx: DbExecutor, formulaId: string, input: FormulaInput) {
  const [existing] = await (tx as DbExecutor)
    .select()
    .from(formulas)
    .where(eq(formulas.id, formulaId))
    .for('update')
    .limit(1);
  if (!existing || !existing.isActive) throw new FormulaError('التركيبة غير موجودة', { status: 404 });

  const prepared = await prepareFormula(tx, input);
  const now = new Date();
  const version = existing.currentVersion + 1;
  const versionId = uuidv4();

  const [updated] = await (tx as DbExecutor)
    .update(formulas)
    .set({
      section: input.section,
      code: input.code?.trim() || existing.code,
      name: prepared.name,
      categoryId: input.categoryId || null,
      description: localized(input.description),
      ...((input.images !== undefined || input.image !== undefined) && { images: Array.isArray(input.images) ? input.images.filter((src): src is string => typeof src === 'string') : input.image ? [input.image] : [] }),
      baseBatchSize: toFixed(prepared.baseBatchSize, 4),
      batchUnitId: prepared.batchUnitId,
      targetPh: input.targetPh === null || input.targetPh === undefined || input.targetPh === ''
        ? null
        : toFixed(dec(input.targetPh), 2),
      targetViscosity: input.targetViscosity || null,
      notes: input.notes || null,
      safetyInstructions: input.safetyInstructions || null,
      storageInstructions: input.storageInstructions || null,
      packagingInstructions: input.packagingInstructions || null,
      ...(input.status !== undefined && { status: input.status }),
      currentVersion: version,
      updatedAt: now,
    })
    .where(eq(formulas.id, formulaId))
    .returning();

  await (tx as DbExecutor).insert(formulaVersions).values({
    id: versionId,
    formulaId,
    version,
    baseBatchSize: toFixed(prepared.baseBatchSize, 4),
    batchUnitId: prepared.batchUnitId,
    changeReason: 'تحديث من واجهة التركيبات',
    totalCost: toFixed(prepared.ingredients.reduce((s, ing) => s + mul(ing.quantity, ing.unitCost ?? 0n), 0n), 4),
    createdBy: input.createdBy || null,
    createdAt: now,
  });

  await (tx as DbExecutor)
    .insert(formulaIngredients)
    .values(ingredientValues(versionId, prepared.ingredients));

  if (prepared.steps.length > 0) {
    await (tx as DbExecutor).insert(formulaSteps).values(stepValues(versionId, prepared.steps));
  }

  return { formula: updated, versionId };
}

export async function getFormulaDetails(tx: DbExecutor, formulaId: string, organizationId?: string) {
  const [formula] = await (tx as DbExecutor)
    .select()
    .from(formulas)
    .where(and(eq(formulas.id, formulaId), organizationId ? or(eq(formulas.organizationId, organizationId), isNull(formulas.organizationId)) : undefined))
    .limit(1);
  if (!formula) throw new FormulaError('التركيبة غير موجودة', { status: 404 });

  // كل نسخ التركيبة (لاختيار النسخة عند إنشاء أمر تصنيع) — الأحدث أولاً.
  const versions = await (tx as DbExecutor)
    .select()
    .from(formulaVersions)
    .where(eq(formulaVersions.formulaId, formulaId))
    .orderBy(desc(formulaVersions.version));

  const version = versions[0];

  const ingredients = version
    ? await (tx as DbExecutor)
        .select({
          id: formulaIngredients.id,
          rawMaterialId: formulaIngredients.rawMaterialId,
          percentage: formulaIngredients.percentage,
          quantity: formulaIngredients.quantity,
          unitId: formulaIngredients.unitId,
          unitSymbol: units.symbol,
          sortOrder: formulaIngredients.sortOrder,
          notes: formulaIngredients.notes,
          isOptional: formulaIngredients.isOptional,
          materialName: rawMaterials.name,
          materialCode: rawMaterials.code,
          materialPrice: rawMaterials.currentPrice,
        })
        .from(formulaIngredients)
        .leftJoin(rawMaterials, organizationId ? and(eq(formulaIngredients.rawMaterialId, rawMaterials.id), or(eq(rawMaterials.organizationId, organizationId), isNull(rawMaterials.organizationId))) : eq(formulaIngredients.rawMaterialId, rawMaterials.id))
        .leftJoin(units, organizationId ? and(eq(formulaIngredients.unitId, units.id), or(eq(units.organizationId, organizationId), isNull(units.organizationId))) : eq(formulaIngredients.unitId, units.id))
        .where(and(eq(formulaIngredients.formulaVersionId, version.id), organizationId ? isNotNull(rawMaterials.id) : undefined,
          organizationId ? or(isNull(formulaIngredients.unitId), isNotNull(units.id)) : undefined))
        .orderBy(formulaIngredients.sortOrder)
    : [];

  const steps = version
    ? await (tx as DbExecutor)
        .select()
        .from(formulaSteps)
        .where(eq(formulaSteps.formulaVersionId, version.id))
        .orderBy(formulaSteps.stepNumber)
    : [];

  const unitRows = formula.batchUnitId
    ? await (tx as DbExecutor)
        .select({ batchUnitSymbol: units.symbol, id: units.id })
        .from(units)
        .where(and(eq(units.id, formula.batchUnitId), organizationId ? or(eq(units.organizationId, organizationId), isNull(units.organizationId)) : undefined))
        .limit(1)
        .catch(() => [{ batchUnitSymbol: '', id: null }])
    : [{ batchUnitSymbol: '', id: null }];
  const categoryRows =
    formula.categoryId
      ? await (tx as DbExecutor)
          .select({ name: categories.name, id: categories.id })
          .from(categories)
          .where(and(eq(categories.id, formula.categoryId), organizationId ? or(eq(categories.organizationId, organizationId), isNull(categories.organizationId)) : undefined))
          .limit(1)
      : [];
  const productRows = await (tx as DbExecutor)
    .select({ name: products.name, formulaId: products.formulaId })
    .from(products)
    .where(and(eq(products.formulaId, formulaId), organizationId ? or(eq(products.organizationId, organizationId), isNull(products.organizationId)) : undefined))
    .limit(100)
    .catch(() => []);
  const productNames = productRows.map((p) => {
    const n = p.name as unknown as { ar?: string; en?: string };
    if (typeof n === 'string') return n;
    if (n && typeof n === 'object') return (n.ar && n.ar.trim()) || (n.en && n.en.trim()) || '';
    return '';
  }).filter(Boolean);
  const allowedUnits = organizationId ? new Set((await tx.select({ id: units.id }).from(units)
    .where(or(eq(units.organizationId, organizationId), isNull(units.organizationId)))).map(u => u.id)) : null;
  const safeVersions = allowedUnits ? versions.map(v => ({ ...v, batchUnitId: v.batchUnitId && allowedUnits.has(v.batchUnitId) ? v.batchUnitId : null })) : versions;
  return { ...formula, ...(organizationId && { categoryId: categoryRows[0]?.id ?? null, batchUnitId: unitRows[0]?.id ?? null, images: null }),
    batchUnitSymbol: unitRows[0]?.batchUnitSymbol ?? '', categoryName: categoryRows[0]?.name ?? null, products: productNames,
    version: safeVersions[0], versions: safeVersions, ingredients,
    steps: organizationId ? steps.map(step => ({ ...step, images: null })) : steps };
}

export async function archiveFormula(tx: DbExecutor, formulaId: string) {
  const [formula] = await (tx as DbExecutor)
    .select()
    .from(formulas)
    .where(eq(formulas.id, formulaId))
    .for('update')
    .limit(1);
  if (!formula) throw new FormulaError('التركيبة غير موجودة', { status: 404 });

  const linked = await (tx as DbExecutor)
    .select({ id: products.id })
    .from(products)
    .where(and(eq(products.formulaId, formulaId), eq(products.isActive, true)))
    .limit(1);
  if (linked.length > 0) {
    throw new FormulaError('لا يمكن حذف تركيبة مرتبطة بمنتج نشط. افصل المنتج عن التركيبة أولاً.');
  }

  const [updated] = await (tx as DbExecutor)
    .update(formulas)
    .set({ isActive: false, updatedAt: new Date() })
    .where(eq(formulas.id, formulaId))
    .returning({ id: formulas.id });
  return updated;
}

/* ═════════ src/lib/idempotency.ts (مدمج) ═════════ */
/**
 * منع تكرار العمليات المالية (D1 — Idempotency).
 *
 * المشكلة: ضغط «تسجيل الدفع» مرتين، أو إعادة إرسال الطلب عند فشل الشبكة،
 * يُنشئ عمليتين ماليتين منفصلتين. خطأ مالي صامت لا يمكن اكتشافه لاحقًا.
 *
 * الحل: مفتاح فريد لكل محاولة منطقية، يُحجز **داخل نفس معاملة** العملية.
 * أي محاولة مكرّرة تصطدم بالقيد الفريد `idempotency_keys_scope_key_uidx`
 * على مستوى قاعدة البيانات — لا على مستوى التطبيق — فلا تنجح حتى مع
 * طلبات متزامنة تمامًا.
 *
 * دورة الحياة:
 *   1. claim()   — يحجز المفتاح (status='pending'). يفشل إن كان محجوزًا.
 *   2. complete() — يضع result_id و status='done' بعد نجاح العملية.
 *   3. release()  — يحرّر الحجز (status='failed') عند فشل العملية،
 *                   فيسمح بإعادة المحاولة بنفس المفتاح.
 *
 * كل الدوال تعمل على DbExecutor (عميل أو معاملة) — لا تفتح معاملة بنفسها.
 */




/** نطاقات العمليات المدعومة — تُستخدم كنصف أول من المفتاح الفريد. */
export const IdempotencyScope = {
  INVOICE_CREATE: 'invoice.create',
  CUSTOMER_PAYMENT: 'customer_payment.create',
  SUPPLIER_PAYMENT: 'supplier_payment.create',
  INVOICE_RETURN: 'invoice_return.create',
  GOODS_RECEIPT: 'goods_receipt.create',
  INVENTORY_ADJUST: 'inventory_adjust.create',
  TRANSFER: 'transfer.create',
  STOCKTAKE_POST: 'stocktake.post',
  PRODUCTION_COMPLETE: 'production.complete',
} as const;

export type IdempotencyScopeValue = (typeof IdempotencyScope)[keyof typeof IdempotencyScope];

export class IdempotencyConflictError extends Error {
  constructor(
    readonly scope: string,
    readonly key: string,
    readonly existingResultId: string | null,
    readonly existingStatus: string
  ) {
    super('تمّت معالجة هذه العملية بالفعل');
    this.name = 'IdempotencyConflictError';
  }
}

/** نتيجة محاولة الحجز. */
export type ClaimResult =
  | { claimed: true }
  | { claimed: false; resultId: string | null; status: string };

/**
 * يحجز مفتاحًا جديدًا. يجب أن يُستدعى **داخل** معاملة العملية نفسها،
 * قبل أي إدراج مالي، حتى يشارك الحجز مصير العملية (commit/rollback).
 *
 * @throws IdempotencyConflictError إذا كان المفتاح محجوزًا وناجحًا سابقًا.
 */
export async function claim(
  tx: DbExecutor,
  params: {
    scope: IdempotencyScopeValue | string;
    key: string;
    organizationId?: string | null;
    requestHash?: string | null;
  }
): Promise<ClaimResult> {
  const scope = String(params.scope || '').trim();
  const key = String(params.key || '').trim();

  if (!scope) throw new Error('idempotency: scope مطلوب');
  if (!key) throw new Error('idempotency: key مطلوب');
  if (key.length > 200) throw new Error('idempotency: key طويل جدًا');

  // المحاولة الأولى: إدراج مباشر. إن نجح، فالمفتاح لنا.
  // ON CONFLICT DO NOTHING يجعلها ذرّية دون انتظار أو استثناء.
  const inserted = await (tx as DbExecutor)
    .insert(idempotencyKeys)
    .values({
      scope,
      key,
      organizationId: params.organizationId ?? null,
      requestHash: params.requestHash ?? null,
      status: 'pending',
    })
    .onConflictDoNothing({ target: [idempotencyKeys.scope, idempotencyKeys.key] })
    .returning({ id: idempotencyKeys.id });

  if (inserted.length > 0) return { claimed: true };

  // المفتاح موجود مسبقًا — نقرأ حالته لنقرر: مكتمل (نُعيد النتيجة) أم جارٍ/فاشل.
  const [existing] = await (tx as DbExecutor)
    .select({
      resultId: idempotencyKeys.resultId,
      status: idempotencyKeys.status,
      requestHash: idempotencyKeys.requestHash,
    })
    .from(idempotencyKeys)
    .where(and(eq(idempotencyKeys.scope, scope), eq(idempotencyKeys.key, key)))
    .limit(1);

  if (!existing) {
    // حالة نادرة: حُذف بين الإدراج والقراءة. نعتبرها تعارضًا آمنًا.
    throw new IdempotencyConflictError(scope, key, null, 'unknown');
  }

  // Callers opting into payload binding must never replay a key for a different
  // request, including an older key that was stored without a hash.
  if (params.requestHash != null && existing.requestHash !== params.requestHash) {
    throw new IdempotencyConflictError(scope, key, existing.resultId ?? null, 'payload_mismatch');
  }

  if (existing.status === 'done') {
    return { claimed: false, resultId: existing.resultId ?? null, status: 'done' };
  }

  // 'pending' أو 'failed': المفتاح ما زال محجوزًا من محاولة لم تكتمل.
  // 'failed' يُحرَّر صريحًا بـ release() فلا يصل هنا، لكن نتعامل بأمان.
  return { claimed: false, resultId: existing.resultId ?? null, status: existing.status };
}

/**
 * يُثبت نجاح العملية ويربطها بالكيان المُنشأ.
 * بعد هذا، أي إعادة إرسال بنفس المفتاح تُعيد نفس النتيجة دون تنفيذ.
 */
export async function complete(
  tx: DbExecutor,
  params: { scope: string; key: string; resultId: string }
): Promise<void> {
  await (tx as DbExecutor)
    .update(idempotencyKeys)
    .set({ status: 'done', resultId: params.resultId, completedAt: new Date() })
    .where(and(eq(idempotencyKeys.scope, params.scope), eq(idempotencyKeys.key, params.key)));
}

/**
 * يحرّر الحجز عند فشل العملية، فيسمح بإعادة المحاولة بنفس المفتاح.
 * يُستدعى داخل معاملة منفصلة فقط (لأن معاملة العملية تكون قد تراجعت).
 */
export async function release(tx: DbExecutor, params: { scope: string; key: string }): Promise<void> {
  await (tx as DbExecutor)
    .delete(idempotencyKeys)
    .where(and(eq(idempotencyKeys.scope, params.scope), eq(idempotencyKeys.key, params.key), eq(idempotencyKeys.status, 'pending')));
}

/**
 * يتحقّق أن المفتاح صالح كمعرّف طلب: نص غير فارغ بطول معقول.
 * مفاتيح UUID مفضّلة، لكن نقبل أي نص قصير (لتوافق العملاء).
 */
export function isValidKey(key: unknown): key is string {
  return typeof key === 'string' && key.trim().length > 0 && key.trim().length <= 200;
}

/* ═════════ src/lib/lot-service.ts (مدمج) ═════════ */
/**
 * خدمة اللوتات (هجرة 023) — كتابة/صرف/حجز اللوتات داخل معاملة المستدعي.
 *
 * طبقة تفصيل فوق الرصيد المجمع: لا تغيّر current_quantity ولا
 * warehouse_stocks أبداً (ذلك عمل inventory-service)، بل توزّع نفس الكمية
 * على لوتات بتواريخ صلاحية وتسجّل كل تخصيص في stock_lot_allocations.
 * غياب اللوتات (رصيد قديم) ليس خطأ هنا: الصرف يرجع shortage والقرار
 * للمستدعي (متساهل افتراضياً في inventory-service، صارم عند strictLots).
 */







export class LotError extends Error {
  status = 400;
  constructor(message: string) {
    super(message);
    this.name = 'LotError';
  }
}

export type LotRow = typeof stockLots.$inferSelect;

const ITEM_TABLES = {
  raw_material: rawMaterials,
  product: products,
  packaging: packagingItems,
} as const;

/** كميات اللوتات 4 خانات مثل أرصدة المخزون تماماً. */
const q4 = (value: Dec): Dec => roundTo(value, 4);

async function itemSectionAndShelfLife(
  tx: DbExecutor,
  itemType: LotItemType,
  itemId: string,
): Promise<{ section: string | null; shelfLifeDays: number | null }> {
  const table = ITEM_TABLES[itemType];
  const rows = await (tx as DbExecutor)
    .select()
    .from(table)
    .where(eq(table.id, itemId))
    .limit(1);
  const row = rows[0] as Record<string, unknown> | undefined;
  return {
    section: typeof row?.section === 'string' ? row.section : null,
    shelfLifeDays:
      typeof row?.shelfLifeDays === 'number' ? row.shelfLifeDays : null,
  };
}

export interface InboundLotParams {
  itemType: LotItemType;
  itemId: string;
  quantity: Dec | string | number;
  warehouseId?: string | null;
  unitId?: string | null;
  organizationId?: string | null;
  movementId?: string | null;
  referenceType?: string | null;
  referenceId?: string | null;
  createdBy?: string | null;
  lot: LotInput;
}

/**
 * ينشئ لوتاً وارداً أو يدمج في لوت قائم بنفس (الصنف، المستودع، رقم اللوت،
 * الصلاحية) — استلام نفس دفعة المورد على مرتين لوت واحد لا لوتان.
 * الصلاحية الغائبة تُشتق من تاريخ التصنيع + shelf_life_days للصنف إن وجدا.
 * يرجع معرف اللوت، أو null إن لم تحمل الحركة بيانات لوت أصلاً.
 */
export async function recordInboundLot(
  tx: DbExecutor,
  params: InboundLotParams,
): Promise<string | null> {
  const quantity = q4(dec(params.quantity));
  if (!gt(quantity, 0)) return null;
  const invalid = validateLotInput(params.lot);
  if (invalid) throw new LotError(invalid);

  const meta = await itemSectionAndShelfLife(tx, params.itemType, params.itemId);
  const manufactureDate = toDateOnly(params.lot.manufactureDate);
  const expiryDate =
    toDateOnly(params.lot.expiryDate) ??
    computeExpiryDate(manufactureDate, meta.shelfLifeDays);
  let lotNumber = normalizeLotNumber(params.lot.lotNumber);
  if (!lotNumber && !expiryDate && !manufactureDate) return null;
  if (!lotNumber) {
    const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    lotNumber = `LOT-${stamp}-${uuidv4().slice(0, 8).toUpperCase()}`;
  }
  const warehouseId = params.warehouseId?.trim() || null;
  const unitCost = dec(params.lot.unitCost ?? '0');
  const now = new Date();

  const [existing] = await (tx as DbExecutor)
    .select()
    .from(stockLots)
    .where(
      and(
        eq(stockLots.itemType, params.itemType),
        eq(stockLots.itemId, params.itemId),
        eq(stockLots.lotNumber, lotNumber),
        warehouseId
          ? eq(stockLots.warehouseId, warehouseId)
          : isNull(stockLots.warehouseId),
        expiryDate
          ? eq(stockLots.expiryDate, expiryDate)
          : isNull(stockLots.expiryDate),
        inArray(stockLots.status, ['active', 'depleted']),
      ),
    )
    .for('update')
    .limit(1);

  let lotId: string;
  if (existing) {
    lotId = existing.id;
    const beforeQty = dec(existing.quantity);
    const afterQty = add(beforeQty, quantity);
    const beforeCost = dec(existing.unitCost);
    // تكلفة اللوت المدمج: متوسط مرجّح بالكمية إن عُرفت التكلفتان.
    const mergedCost =
      gt(unitCost, 0) && gt(beforeQty, 0) && gt(beforeCost, 0)
        ? div(add(mul(beforeQty, beforeCost), mul(quantity, unitCost)), afterQty)
        : gt(unitCost, 0)
          ? unitCost
          : beforeCost;
    await (tx as DbExecutor)
      .update(stockLots)
      .set({
        quantity: toFixed(afterQty, 4),
        initialQuantity: toFixed(add(dec(existing.initialQuantity), quantity), 4),
        unitCost: toFixed(mergedCost, 6),
        manufactureDate: existing.manufactureDate ?? manufactureDate,
        supplierId: existing.supplierId ?? params.lot.supplierId ?? null,
        status: 'active',
        updatedAt: now,
      })
      .where(eq(stockLots.id, lotId));
  } else {
    lotId = uuidv4();
    await (tx as DbExecutor).insert(stockLots).values({
      id: lotId,
      organizationId: params.organizationId || null,
      section: params.lot.section || meta.section,
      itemType: params.itemType,
      itemId: params.itemId,
      lotNumber,
      warehouseId,
      quantity: toFixed(quantity, 4),
      reservedQuantity: '0',
      initialQuantity: toFixed(quantity, 4),
      unitId: params.unitId || null,
      unitCost: toFixed(unitCost, 6),
      manufactureDate,
      expiryDate,
      receivedAt: now,
      supplierId: params.lot.supplierId || null,
      sourceType: params.lot.sourceType || params.referenceType || null,
      sourceId: params.lot.sourceId || params.referenceId || null,
      status: 'active',
      notes: params.lot.notes || null,
      createdBy: params.createdBy || null,
      createdAt: now,
      updatedAt: now,
    });
  }

  await (tx as DbExecutor).insert(stockLotAllocations).values({
    id: uuidv4(),
    organizationId: params.organizationId || null,
    lotId,
    itemType: params.itemType,
    itemId: params.itemId,
    warehouseId,
    quantity: toFixed(quantity, 4),
    direction: 'in',
    movementId: params.movementId || null,
    referenceType: params.referenceType || params.lot.sourceType || null,
    referenceId: params.referenceId || params.lot.sourceId || null,
    unitCost: gt(unitCost, 0) ? toFixed(unitCost, 6) : null,
    createdBy: params.createdBy || null,
    createdAt: now,
  });
  return lotId;
}

/** يقفل لوتات صنف نشطة فيها رصيد، بترتيب FEFO (صلاحية ↑، بلا صلاحية آخراً). */
async function lockActiveLots(
  tx: DbExecutor,
  itemType: LotItemType,
  itemId: string,
  warehouseId?: string | null,
): Promise<LotRow[]> {
  const conditions: SQL[] = [
    eq(stockLots.itemType, itemType),
    eq(stockLots.itemId, itemId),
    eq(stockLots.status, 'active'),
    sqlGt(stockLots.quantity, '0'),
  ];
  if (warehouseId) {
    // لوت بلا مستودع (وضع قديم) يُحتسب لأي مستودع بدل تجميده للأبد.
    conditions.push(
      or(eq(stockLots.warehouseId, warehouseId), isNull(stockLots.warehouseId))!,
    );
  }
  return (tx as DbExecutor)
    .select()
    .from(stockLots)
    .where(and(...conditions))
    .orderBy(
      sql`${stockLots.expiryDate} ASC NULLS LAST`,
      asc(stockLots.receivedAt),
      asc(stockLots.createdAt),
      asc(stockLots.id),
    )
    .for('update');
}

export interface LotConsumptionResult {
  allocations: FefoAllocation[];
  allocated: Dec;
  shortage: Dec;
  expiredAvailable: Dec;
  /** تكلفة الكمية المخصّصة بتكلفة لوتاتها (للتتبع، لا تغيّر متوسط التكلفة) */
  allocatedCost: Dec;
}

interface ConsumeParams {
  itemType: LotItemType;
  itemId: string;
  quantity: Dec | string | number;
  warehouseId?: string | null;
  organizationId?: string | null;
  movementId?: string | null;
  referenceType?: string | null;
  referenceId?: string | null;
  createdBy?: string | null;
  allowExpired?: boolean;
  at?: Date;
  notes?: string | null;
}

async function applyOutboundAllocations(
  tx: DbExecutor,
  lots: LotRow[],
  allocations: FefoAllocation[],
  params: ConsumeParams,
  opts: { releaseReserved: boolean },
): Promise<{ allocated: Dec; allocatedCost: Dec }> {
  const byId = new Map(lots.map((lot) => [lot.id, lot]));
  const now = new Date();
  let allocated = 0n;
  let allocatedCost = 0n;
  for (const allocation of allocations) {
    const lot = byId.get(allocation.lotId);
    if (!lot) continue;
    const take = q4(allocation.take);
    if (!gt(take, 0)) continue;
    const nextQty = sub(dec(lot.quantity), take);
    const reserved = dec(lot.reservedQuantity);
    const nextReserved = opts.releaseReserved
      ? sub(reserved, minDec(reserved, take))
      : reserved;
    await (tx as DbExecutor)
      .update(stockLots)
      .set({
        quantity: toFixed(gt(nextQty, 0) ? nextQty : 0n, 4),
        reservedQuantity: toFixed(gt(nextReserved, 0) ? nextReserved : 0n, 4),
        status: gt(nextQty, 0) ? lot.status : 'depleted',
        updatedAt: now,
      })
      .where(eq(stockLots.id, lot.id));
    await (tx as DbExecutor).insert(stockLotAllocations).values({
      id: uuidv4(),
      organizationId: params.organizationId || lot.organizationId || null,
      lotId: lot.id,
      itemType: params.itemType,
      itemId: params.itemId,
      warehouseId: lot.warehouseId,
      quantity: toFixed(take, 4),
      direction: 'out',
      movementId: params.movementId || null,
      referenceType: params.referenceType || null,
      referenceId: params.referenceId || null,
      unitCost: lot.unitCost,
      notes: params.notes || null,
      createdBy: params.createdBy || null,
      createdAt: now,
    });
    allocated = add(allocated, take);
    allocatedCost = add(allocatedCost, mul(take, dec(lot.unitCost)));
  }
  return { allocated, allocatedCost };
}

/**
 * صرف FEFO: يخصّص من أقرب اللوتات انتهاءً (المنتهي مستبعد ما لم
 * allowExpired). لا يرمي عند نقص تغطية اللوتات — يرجع shortage.
 */
export async function consumeLotsFefo(
  tx: DbExecutor,
  params: ConsumeParams,
): Promise<LotConsumptionResult> {
  const wanted = q4(dec(params.quantity));
  if (!gt(wanted, 0)) {
    return { allocations: [], allocated: 0n, shortage: 0n, expiredAvailable: 0n, allocatedCost: 0n };
  }
  const lots = await lockActiveLots(tx, params.itemType, params.itemId, params.warehouseId);
  if (lots.length === 0) {
    return { allocations: [], allocated: 0n, shortage: wanted, expiredAvailable: 0n, allocatedCost: 0n };
  }
  const plan = allocateFefo(lots, wanted, {
    at: params.at,
    allowExpired: params.allowExpired,
    warehouseId: params.warehouseId,
  });
  const { allocated, allocatedCost } = await applyOutboundAllocations(
    tx,
    lots,
    plan.allocations,
    params,
    { releaseReserved: false },
  );
  return {
    allocations: plan.allocations,
    allocated,
    shortage: sub(wanted, allocated),
    expiredAvailable: plan.expiredAvailable,
    allocatedCost,
  };
}

/** حجز FEFO: يرفع reserved_quantity على أقرب اللوتات انتهاءً. */
export async function reserveLotsFefo(
  tx: DbExecutor,
  params: ConsumeParams & { referenceType: string; referenceId: string },
): Promise<LotConsumptionResult> {
  const wanted = q4(dec(params.quantity));
  if (!gt(wanted, 0)) {
    return { allocations: [], allocated: 0n, shortage: 0n, expiredAvailable: 0n, allocatedCost: 0n };
  }
  const lots = await lockActiveLots(tx, params.itemType, params.itemId, params.warehouseId);
  const plan = allocateFefo(lots, wanted, {
    at: params.at,
    allowExpired: params.allowExpired,
    warehouseId: params.warehouseId,
  });
  const byId = new Map(lots.map((lot) => [lot.id, lot]));
  const now = new Date();
  let allocated = 0n;
  for (const allocation of plan.allocations) {
    const lot = byId.get(allocation.lotId);
    if (!lot) continue;
    const take = q4(allocation.take);
    if (!gt(take, 0)) continue;
    await (tx as DbExecutor)
      .update(stockLots)
      .set({
        reservedQuantity: toFixed(add(dec(lot.reservedQuantity), take), 4),
        updatedAt: now,
      })
      .where(eq(stockLots.id, lot.id));
    await (tx as DbExecutor).insert(stockLotAllocations).values({
      id: uuidv4(),
      organizationId: params.organizationId || lot.organizationId || null,
      lotId: lot.id,
      itemType: params.itemType,
      itemId: params.itemId,
      warehouseId: lot.warehouseId,
      quantity: toFixed(take, 4),
      direction: 'reserve',
      referenceType: params.referenceType,
      referenceId: params.referenceId,
      unitCost: lot.unitCost,
      createdBy: params.createdBy || null,
      createdAt: now,
    });
    allocated = add(allocated, take);
  }
  return {
    allocations: plan.allocations,
    allocated,
    shortage: sub(wanted, allocated),
    expiredAvailable: plan.expiredAvailable,
    allocatedCost: 0n,
  };
}

/** صافي المحجوز لكل لوت لمرجع معيّن (حجز − تحرير − صرف من الحجز لاحقاً). */
async function netReservedByLot(
  tx: DbExecutor,
  referenceType: string,
  referenceId: string,
): Promise<Map<string, Dec>> {
  const rows = await (tx as DbExecutor)
    .select()
    .from(stockLotAllocations)
    .where(
      and(
        eq(stockLotAllocations.referenceType, referenceType),
        eq(stockLotAllocations.referenceId, referenceId),
        inArray(stockLotAllocations.direction, ['reserve', 'release']),
      ),
    );
  const net = new Map<string, Dec>();
  for (const row of rows) {
    const signed = row.direction === 'reserve' ? dec(row.quantity) : sub(0n, dec(row.quantity));
    net.set(row.lotId, add(net.get(row.lotId) ?? 0n, signed));
  }
  for (const [lotId, qty] of net) {
    if (!gt(qty, 0)) net.delete(lotId);
  }
  return net;
}

/** تحرير كل حجوزات لوتات مرجع (إلغاء أمر تصنيع مثلاً). يرجع الكمية المحرّرة. */
export async function releaseLotReservations(
  tx: DbExecutor,
  referenceType: string,
  referenceId: string,
  organizationId?: string | null,
): Promise<Dec> {
  const net = await netReservedByLot(tx, referenceType, referenceId);
  if (net.size === 0) return 0n;
  const lots = await (tx as DbExecutor)
    .select()
    .from(stockLots)
    .where(inArray(stockLots.id, [...net.keys()]))
    .for('update');
  const now = new Date();
  let released = 0n;
  for (const lot of lots) {
    const amount = minDec(net.get(lot.id) ?? 0n, dec(lot.reservedQuantity));
    if (!gt(amount, 0)) continue;
    await (tx as DbExecutor)
      .update(stockLots)
      .set({
        reservedQuantity: toFixed(sub(dec(lot.reservedQuantity), amount), 4),
        updatedAt: now,
      })
      .where(eq(stockLots.id, lot.id));
    await (tx as DbExecutor).insert(stockLotAllocations).values({
      id: uuidv4(),
      organizationId: organizationId || lot.organizationId || null,
      lotId: lot.id,
      itemType: lot.itemType,
      itemId: lot.itemId,
      warehouseId: lot.warehouseId,
      quantity: toFixed(amount, 4),
      direction: 'release',
      referenceType,
      referenceId,
      createdAt: now,
    });
    released = add(released, amount);
  }
  return released;
}

/**
 * استهلاك كمية محجوزة: أولاً من اللوتات المحجوزة لهذا المرجع بعينه
 * (تنقص الكمية والمحجوز معاً)، ثم الباقي FEFO من المتاح غير المحجوز.
 * نقص تغطية اللوتات يرجع shortage ولا يرمي (رصيد قديم غير متتبَّع).
 */
export async function consumeReservedLots(
  tx: DbExecutor,
  params: ConsumeParams & { referenceType: string; referenceId: string },
): Promise<LotConsumptionResult> {
  const wanted = q4(dec(params.quantity));
  if (!gt(wanted, 0)) {
    return { allocations: [], allocated: 0n, shortage: 0n, expiredAvailable: 0n, allocatedCost: 0n };
  }
  const net = await netReservedByLot(tx, params.referenceType, params.referenceId);
  let allocated = 0n;
  let allocatedCost = 0n;
  const allocations: FefoAllocation[] = [];

  if (net.size > 0) {
    const reservedLots = await (tx as DbExecutor)
      .select()
      .from(stockLots)
      .where(inArray(stockLots.id, [...net.keys()]))
      .for('update');
    // نفس ترتيب FEFO داخل لوتات الحجز
    const ordered = [...reservedLots].sort((a, b) => {
      const ea = a.expiryDate ?? '9999-12-31';
      const eb = b.expiryDate ?? '9999-12-31';
      return ea === eb ? a.id.localeCompare(b.id) : ea < eb ? -1 : 1;
    });
    for (const lot of ordered) {
      if (!gt(sub(wanted, allocated), 0)) break;
      const take = minDec(
        minDec(net.get(lot.id) ?? 0n, dec(lot.quantity)),
        sub(wanted, allocated),
      );
      if (!gt(take, 0)) continue;
      const applied = await applyOutboundAllocations(
        tx,
        [lot],
        [{
          lotId: lot.id,
          lotNumber: lot.lotNumber,
          warehouseId: lot.warehouseId,
          expiryDate: lot.expiryDate,
          expired: false,
          take,
        }],
        params,
        { releaseReserved: true },
      );
      // إغلاق الحجز في الدفتر حتى لا يُحرَّر مرة ثانية عند الإلغاء
      await (tx as DbExecutor).insert(stockLotAllocations).values({
        id: uuidv4(),
        organizationId: params.organizationId || lot.organizationId || null,
        lotId: lot.id,
        itemType: lot.itemType,
        itemId: lot.itemId,
        warehouseId: lot.warehouseId,
        quantity: toFixed(applied.allocated, 4),
        direction: 'release',
        referenceType: params.referenceType,
        referenceId: params.referenceId,
        notes: 'استهلاك الحجز',
        createdAt: new Date(),
      });
      allocations.push({
        lotId: lot.id,
        lotNumber: lot.lotNumber,
        warehouseId: lot.warehouseId,
        expiryDate: lot.expiryDate,
        expired: false,
        take: applied.allocated,
      });
      allocated = add(allocated, applied.allocated);
      allocatedCost = add(allocatedCost, applied.allocatedCost);
    }
  }

  const remaining = sub(wanted, allocated);
  let expiredAvailable = 0n;
  if (gt(remaining, 0)) {
    const rest = await consumeLotsFefo(tx, { ...params, quantity: remaining });
    allocations.push(...rest.allocations);
    allocated = add(allocated, rest.allocated);
    allocatedCost = add(allocatedCost, rest.allocatedCost);
    expiredAvailable = rest.expiredAvailable;
  }
  return {
    allocations,
    allocated,
    shortage: sub(wanted, allocated),
    expiredAvailable,
    allocatedCost,
  };
}

export interface ListLotsFilters {
  itemType?: LotItemType | null;
  itemId?: string | null;
  warehouseId?: string | null;
  section?: string | null;
  status?: string | null;
  organizationId?: string | null;
  /** فقط لوتات تنتهي خلال N يوم (تشمل المنتهية) */
  expiringWithinDays?: number | null;
  expiredOnly?: boolean;
  includeDepleted?: boolean;
  warnDays?: number;
  limit?: number;
  page?: number;
  at?: Date;
}

/** قائمة اللوتات + تنبيهات الصلاحية — مصدر API /api/inventory/lots. */
export async function listLotsWithAlerts(database: DbExecutor, filters: ListLotsFilters) {
  const at = filters.at ?? new Date();
  const warnDays = filters.warnDays ?? 30;
  const conditions: SQL[] = [];
  if (filters.organizationId) {
    conditions.push(eq(stockLots.organizationId, filters.organizationId));
  }
  if (filters.itemType) conditions.push(eq(stockLots.itemType, filters.itemType));
  if (filters.itemId) conditions.push(eq(stockLots.itemId, filters.itemId));
  if (filters.warehouseId) conditions.push(eq(stockLots.warehouseId, filters.warehouseId));
  if (filters.section) {
    // لوت بلا قسم (عبوات مشتركة/صنف مشترك) يظهر في القسم، ولوت قديم بلا
    // قسم لصنف من قسم آخر لا يظهر — القسم يُشتق من الصنف عند غيابه.
    const sec = filters.section;
    conditions.push(or(
      eq(stockLots.section, sec),
      and(isNull(stockLots.section), or(
        eq(stockLots.itemType, 'packaging'),
        and(eq(stockLots.itemType, 'raw_material'), or(isNull(rawMaterials.section), eq(rawMaterials.section, sec))),
        and(eq(stockLots.itemType, 'product'), or(isNull(products.section), eq(products.section, sec))),
      )),
    )!);
  }
  if (filters.status) conditions.push(eq(stockLots.status, filters.status));
  else if (!filters.includeDepleted) conditions.push(eq(stockLots.status, 'active'));
  if (!filters.includeDepleted) conditions.push(sqlGt(stockLots.quantity, '0'));
  const today = toDateOnly(at)!;
  if (filters.expiredOnly) {
    conditions.push(sql`${stockLots.expiryDate} IS NOT NULL AND ${stockLots.expiryDate} < ${today}::date`);
  } else if (filters.expiringWithinDays !== null && filters.expiringWithinDays !== undefined) {
    const until = new Date(at.getTime() + filters.expiringWithinDays * 86_400_000)
      .toISOString()
      .slice(0, 10);
    conditions.push(sql`${stockLots.expiryDate} IS NOT NULL AND ${stockLots.expiryDate} <= ${until}::date`);
  }

  const rows = await (database as DbExecutor)
    .select({
      lot: stockLots,
      warehouseName: warehouses.name,
      rawMaterialName: rawMaterials.name,
      productName: products.name,
      packagingName: packagingItems.name,
    })
    .from(stockLots)
    .leftJoin(warehouses, eq(stockLots.warehouseId, warehouses.id))
    .leftJoin(
      rawMaterials,
      and(eq(stockLots.itemType, 'raw_material'), eq(stockLots.itemId, rawMaterials.id)),
    )
    .leftJoin(
      products,
      and(eq(stockLots.itemType, 'product'), eq(stockLots.itemId, products.id)),
    )
    .leftJoin(
      packagingItems,
      and(eq(stockLots.itemType, 'packaging'), eq(stockLots.itemId, packagingItems.id)),
    )
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(
      sql`${stockLots.expiryDate} ASC NULLS LAST`,
      asc(stockLots.receivedAt),
      asc(stockLots.id),
    );

  const summary = summarizeExpiryAlerts(rows.map((r) => r.lot), at, warnDays);
  const limit = Math.min(Math.max(filters.limit ?? 500, 1), 500);
  const page = Math.max(filters.page ?? 1, 1);
  const pageRows = rows.slice((page - 1) * limit, page * limit);

  return {
    data: pageRows.map((row) => ({
      ...row.lot,
      itemName: row.rawMaterialName ?? row.productName ?? row.packagingName ?? null,
      warehouseName: row.warehouseName ?? null,
      availableQuantity: toFixed(
        sub(dec(row.lot.quantity), dec(row.lot.reservedQuantity)),
        4,
      ),
      daysUntilExpiry: daysUntilExpiry(row.lot, at),
      alertLevel: expiryAlertLevel(row.lot, at, warnDays),
    })),
    summary: {
      expired: { lots: summary.expired.lots, quantity: toFixed(summary.expired.quantity, 4) },
      critical: { lots: summary.critical.lots, quantity: toFixed(summary.critical.quantity, 4) },
      warning: { lots: summary.warning.lots, quantity: toFixed(summary.warning.quantity, 4) },
      noExpiry: { lots: summary.noExpiry.lots, quantity: toFixed(summary.noExpiry.quantity, 4) },
      warnDays,
    },
    pagination: {
      page,
      limit,
      total: rows.length,
      totalPages: Math.max(1, Math.ceil(rows.length / limit)),
    },
  };
}

/* ═════════ src/lib/inventory-service.ts (مدمج) ═════════ */
/**
 * خدمة المخزون المركزية — كل زيادة/نقص/حجز يجب أن يمر من هنا.
 * - تقفل صف الصنف داخل المعاملة (SELECT ... FOR UPDATE)
 * - تمنع الرصيد السالب
 * - تسجّل حركة مخزون لكل تغيير
 */









export type InventoryItemType = 'raw_material' | 'product' | 'packaging';

export class InventoryError extends Error {
  status = 400;
  constructor(message: string) {
    super(message);
    this.name = 'InventoryError';
  }
}

export interface StockSnapshot {
  id: string;
  name: string;
  current: Dec;
  reserved: Dec;
  unitId: string | null;
  price: Dec;
}

const TABLES = {
  raw_material: rawMaterials,
  product: products,
  packaging: packagingItems,
} as const;

/**
 * مزامنة رصيد المستودعات — صارمة دائمًا:
 * - أي خطأ يفشل المعاملة كلها (لا ابتلاع، لا قصّ صامت عند الصفر).
 * - الصرف بلا مستودع محدد يُوزَّع على أرصدة المستودعات (الأكبر أولًا)؛
 *   لو مجموع المتاح لا يغطي الكمية تفشل الحركة بدل انفصال الرصيدين بصمت.
 * - الإضافة بلا مستودع تذهب لمستودع الصنف/الافتراضي/الرئيسي الوحيد؛
 *   لو توجد مستودعات نشطة ولا يمكن الحسم تفشل الحركة.
 * - الاستثناء الوحيد: لا مستودعات نشطة أصلًا (وضع قديم) أو صرف صنف لا
 *   أرصدة مستودعات له بعد (رصيد سابق للمستودعات) ⇒ لا مزامنة، والانفصال
 *   القائم ينكمش مع الصرف. في وضع العزل (strict) حتى هذا يفشل.
 * يرجع المستودع الفعلي للحركة ليُسجَّل عليها.
 */
async function syncWarehouseStockForMovement(
  tx: DbExecutor,
  params: {
    itemType: InventoryItemType;
    itemId: string;
    delta: Dec;
    warehouseId?: string | null;
    organizationId?: string | null;
    strict?: boolean;
    /** استهلاك محجوز: الحجز نفسه يُستهلك، فالمتاح = الكمية لا الكمية−المحجوز */
    consumeReserved?: boolean;
  }
): Promise<{ warehouseId: string | null; allocations: Array<{ warehouseId: string; take: Dec }> }> {
  if (isZero(params.delta)) return { warehouseId: params.warehouseId?.trim() || null, allocations: [] };
  const explicitWhId = params.warehouseId?.trim() || null;

  const lockRows = (warehouseId?: string) =>
    (tx as DbExecutor)
      .select()
      .from(warehouseStocks)
      .where(
        warehouseId
          ? and(eq(warehouseStocks.warehouseId, warehouseId), eq(warehouseStocks.itemType, params.itemType), eq(warehouseStocks.itemId, params.itemId))
          : and(eq(warehouseStocks.itemType, params.itemType), eq(warehouseStocks.itemId, params.itemId))
      )
      .orderBy(desc(warehouseStocks.quantity))
      .for('update');

  const applyDelta = async (row: typeof warehouseStocks.$inferSelect, delta: Dec) => {
    const nextQty = add(dec(row.quantity), delta);
    if (nextQty < 0n) throw new InventoryError('رصيد المستودع غير كافٍ لهذه الحركة');
    const reserved = dec(row.reservedQuantity);
    const nextReserved = params.consumeReserved && delta < 0n
      ? sub(reserved, absDec(delta) < reserved ? absDec(delta) : reserved)
      : reserved;
    await (tx as DbExecutor)
      .update(warehouseStocks)
      .set({ quantity: toFixed(nextQty, 4), reservedQuantity: toFixed(nextReserved, 4), updatedAt: new Date() })
      .where(eq(warehouseStocks.id, row.id));
  };

  if (params.delta > 0n) {
    let targetWhId = explicitWhId;
    if (!targetWhId) {
      const table = TABLES[params.itemType];
      const rows = await (tx as DbExecutor).select().from(table).where(eq(table.id, params.itemId)).limit(1);
      const home = (rows[0] as Record<string, unknown> | undefined)?.warehouseId;
      if (typeof home === 'string' && home) targetWhId = home;
    }
    if (!targetWhId && params.organizationId) {
      const defRows = await (tx as DbExecutor)
        .select({ id: warehouses.id })
        .from(warehouses)
        .where(and(eq(warehouses.organizationId, params.organizationId), eq(warehouses.isDefault, true), eq(warehouses.isActive, true)))
        .limit(2);
      if (defRows.length === 1) targetWhId = defRows[0].id;
    }
    if (!targetWhId) {
      const mains = await (tx as DbExecutor)
        .select({ id: warehouses.id })
        .from(warehouses)
        .where(and(eq(warehouses.isActive, true), eq(warehouses.type, 'main')))
        .limit(2);
      if (mains.length === 1) targetWhId = mains[0].id;
      else if (mains.length > 1) throw new InventoryError('حدّد المستودع لهذه الحركة — توجد أكثر من مستودع رئيسي');
    }
    if (!targetWhId) {
      const anyActive = await (tx as DbExecutor)
        .select({ id: warehouses.id })
        .from(warehouses)
        .where(eq(warehouses.isActive, true))
        .limit(1);
      if (anyActive.length > 0 || params.strict) {
        throw new InventoryError('المستودع مطلوب لحركة المخزون');
      }
      return { warehouseId: null, allocations: [] };
    }
    const [row] = await lockRows(targetWhId);
    if (row) await applyDelta(row, params.delta);
    else {
      await (tx as DbExecutor).insert(warehouseStocks).values({
        id: uuidv4(),
        warehouseId: targetWhId,
        itemType: params.itemType,
        itemId: params.itemId,
        quantity: toFixed(params.delta, 4),
        reservedQuantity: '0',
        minStock: '0',
      });
    }
    return { warehouseId: targetWhId, allocations: [{ warehouseId: targetWhId, take: params.delta }] };
  }

  // صرف: مستودع محدد أو توزيع على كل الأرصدة
  const rows = await lockRows(explicitWhId ?? undefined);
  if (rows.length === 0) {
    if (explicitWhId || params.strict) throw new InventoryError('رصيد المستودع غير كافٍ لهذه الحركة');
    return { warehouseId: null, allocations: [] };
  }
  const allocations = allocateWarehouseOutbound(
    rows.map((r) => ({ warehouseId: r.warehouseId, quantity: dec(r.quantity), reservedQuantity: dec(r.reservedQuantity) })),
    absDec(params.delta),
    { ignoreReserved: params.consumeReserved },
  );
  if (!allocations) throw new InventoryError('رصيد المستودعات المتاح غير كافٍ لهذه الحركة');
  for (const allocation of allocations) {
    const row = rows.find((r) => r.warehouseId === allocation.warehouseId)!;
    await applyDelta(row, neg(allocation.take));
  }
  return { warehouseId: allocations[0]?.warehouseId ?? explicitWhId, allocations };
}


function itemLabel(type: InventoryItemType): string {
  if (type === 'raw_material') return 'المادة الخام';
  if (type === 'product') return 'المنتج';
  return 'صنف التعبئة';
}

function localizedName__inventoryservice(name: unknown): string {
  if (!name) return 'بدون اسم';
  if (typeof name === 'string') return name;
  if (typeof name === 'object') {
    const n = name as { ar?: string; en?: string };
    return n.ar || n.en || 'بدون اسم';
  }
  return 'بدون اسم';
}

/** يقرأ الصنف مع قفل الصف داخل المعاملة */
export async function lockStockItem(
  tx: DbExecutor,
  itemType: InventoryItemType,
  itemId: string
): Promise<StockSnapshot> {
  const table = TABLES[itemType];
  if (!table) throw new InventoryError('نوع الصنف غير معروف');

  const rows = await (tx as DbExecutor)
    .select()
    .from(table)
    .where(eq(table.id, itemId))
    .for('update')
    .limit(1);

  const row = rows[0] as Record<string, unknown> | undefined;
  if (!row) {
    throw new InventoryError(`${itemLabel(itemType)} غير موجود في المخزون`);
  }

  return {
    id: String(row.id),
    name: localizedName__inventoryservice(row.name),
    current: dec(row.currentQuantity as string),
    reserved: dec(row.reservedQuantity as string),
    unitId: (row.unitId as string) || (row.packageUnitId as string) || null,
    price: dec(
      (row.currentPrice as string) ??
        (row.productionCost as string) ??
        (row.purchasePrice as string) ??
        '0'
    ),
  };
}

export function availableQuantity(snapshot: StockSnapshot): Dec {
  return sub(snapshot.current, snapshot.reserved);
}

async function writeStock(
  tx: DbExecutor,
  itemType: InventoryItemType,
  itemId: string,
  current: Dec,
  reserved?: Dec
) {
  const table = TABLES[itemType];
  const patch: Record<string, string> = { currentQuantity: toFixed(current, 4) };
  if (reserved !== undefined) patch.reservedQuantity = toFixed(reserved, 4);
  await (tx as DbExecutor)
    .update(table)
    .set(patch)
    .where(eq(table.id, itemId));
}

export interface MoveStockParams {
  itemType: InventoryItemType;
  itemId: string;
  /** كمية موجبة للزيادة أو سالبة للنقص */
  delta: Dec | string | number;
  movementType:
    | 'purchase'
    | 'manual_add'
    | 'production_consumption'
    | 'production_output'
    | 'sale'
    | 'return'
    | 'damaged'
    | 'expired'
    | 'adjustment'
    | 'transfer';
  referenceType?: string;
  referenceId?: string;
  unitId?: string | null;
  /** المستودع الذي حدثت فيه الحركة (اختياري) */
  warehouseId?: string | null;
  /** Fail the transaction if warehouse synchronization fails. */
  strictWarehouse?: boolean;
  notes?: string;
  organizationId?: string | null;
  createdBy?: string | null;
  /**
   * بيانات لوت الحركة الواردة (رقم دفعة/صلاحية/تصنيع) — عند وجودها يُنشأ
   * أو يُدمج صف في stock_lots (هجرة 023). بلا بيانات لا لوت، كما كان.
   */
  lot?: LotInput | null;
  /**
   * صرف اللوتات FEFO عند الخروج: افتراضياً يعمل متى وُجدت لوتات (ولا أثر
   * له قبلها)، و'none' يوقفه صراحةً (تحويلات تُدار لوتاتها خارجياً مثلاً).
   */
  lotAllocation?: 'fefo' | 'none';
  /**
   * صارم: يفشل الخروج إن لم تغطِّ اللوتات الصالحة الكمية كلها. افتراضياً
   * متساهل — الباقي رصيد قديم غير متتبَّع بلوتات فلا ينكسر بيع/تصنيع قائم.
   */
  strictLots?: boolean;
  /** السماح بصرف لوتات منتهية (افتراضياً لحركتي expired/damaged فقط) */
  allowExpiredLots?: boolean;
}

export interface MoveStockResult extends StockSnapshot {
  lotId: string | null;
  lotAllocations: LotConsumptionResult['allocations'];
  /** كمية خرجت بلا تغطية لوتات (رصيد غير متتبَّع) — صفر عند التغطية الكاملة */
  lotShortage: Dec;
}

/** يغيّر رصيد صنف ويسجّل الحركة — يرفض النقص الذي يجعل الرصيد سالباً */
export async function moveStock(tx: DbExecutor, params: MoveStockParams): Promise<MoveStockResult> {
  const snapshot = await lockStockItem(tx, params.itemType, params.itemId);
  const delta = dec(params.delta);
  if (isZero(delta)) return { ...snapshot, lotId: null, lotAllocations: [], lotShortage: 0n };
  if (delta > 0n && hasLotData(params.lot)) {
    const invalid = validateLotInput(params.lot!);
    if (invalid) throw new InventoryError(invalid);
  }

  const after = add(snapshot.current, delta);
  if (lt(after, 0)) {
    throw new InventoryError(
      `الرصيد غير كافٍ في «${snapshot.name}». المتاح: ${toFixed(snapshot.current, 4)}، المطلوب نقصه: ${toFixed(absDec(delta), 4)}`
    );
  }

  await writeStock(tx, params.itemType, params.itemId, after);

  const warehouseSync = await syncWarehouseStockForMovement(tx, {
    itemType: params.itemType,
    itemId: params.itemId,
    delta,
    warehouseId: params.warehouseId,
    organizationId: params.organizationId,
    strict: params.strictWarehouse,
  });
  const resolvedWarehouseId = warehouseSync.warehouseId;
  const movementId = uuidv4();

  await (tx as DbExecutor).insert(inventoryMovements).values({
    id: movementId,
    organizationId: params.organizationId || null,
    itemType: params.itemType,
    itemId: params.itemId,
    movementType: params.movementType,
    quantity: toFixed(absDec(delta), 4),
    unitId: params.unitId || snapshot.unitId || null,
    quantityBefore: toFixed(snapshot.current, 4),
    quantityAfter: toFixed(after, 4),
    referenceType: params.referenceType || null,
    referenceId: params.referenceId || null,
    warehouseId: resolvedWarehouseId,
    notes: params.notes || null,
    createdBy: params.createdBy || null,
  });

  // طبقة اللوتات (023): دخول ببيانات لوت ينشئ/يدمج لوتاً، وخروج يصرف FEFO
  // من كل مستودع صُرفت منه الكمية فعلاً. بلا لوتات لا يتغير أي سلوك قائم.
  let lotId: string | null = null;
  let lotAllocations: LotConsumptionResult['allocations'] = [];
  let lotShortage: Dec = 0n;
  if (delta > 0n && hasLotData(params.lot)) {
    lotId = await recordInboundLot(tx, {
      itemType: params.itemType,
      itemId: params.itemId,
      quantity: delta,
      warehouseId: resolvedWarehouseId,
      unitId: params.unitId || snapshot.unitId || null,
      organizationId: params.organizationId,
      movementId,
      referenceType: params.referenceType,
      referenceId: params.referenceId,
      createdBy: params.createdBy,
      lot: params.lot!,
    });
  } else if (delta < 0n && params.lotAllocation !== 'none') {
    const allowExpired =
      params.allowExpiredLots ??
      (params.movementType === 'expired' || params.movementType === 'damaged');
    const slices = warehouseSync.allocations.length > 0
      ? warehouseSync.allocations
      : [{ warehouseId: resolvedWarehouseId as string, take: absDec(delta) }];
    let allocatedTotal: Dec = 0n;
    for (const slice of slices) {
      const result = await consumeLotsFefo(tx, {
        itemType: params.itemType,
        itemId: params.itemId,
        quantity: slice.take,
        warehouseId: slice.warehouseId || null,
        organizationId: params.organizationId,
        movementId,
        referenceType: params.referenceType,
        referenceId: params.referenceId,
        createdBy: params.createdBy,
        allowExpired,
        notes: params.notes,
      });
      lotAllocations = [...lotAllocations, ...result.allocations];
      allocatedTotal = add(allocatedTotal, result.allocated);
    }
    lotShortage = sub(absDec(delta), allocatedTotal);
    if (params.strictLots && gt(lotShortage, 0)) {
      throw new InventoryError(
        `لوتات «${snapshot.name}» الصالحة لا تغطي الكمية المطلوبة FEFO. غير المغطى: ${toFixed(lotShortage, 4)}`
      );
    }
    if (lotAllocations.length === 1) lotId = lotAllocations[0].lotId;
  }
  if (lotId) {
    await (tx as DbExecutor)
      .update(inventoryMovements)
      .set({ lotId })
      .where(eq(inventoryMovements.id, movementId));
  }

  return { ...snapshot, current: after, lotId, lotAllocations, lotShortage };
}

export interface ReserveStockParams {
  itemType: InventoryItemType;
  itemId: string;
  quantity: Dec | string | number;
  referenceType: string;
  referenceId: string;
  organizationId?: string | null;
  /** مستودع الحجز/الاستهلاك للوتات (اختياري — بلا تحديد كل المستودعات) */
  warehouseId?: string | null;
  lotAllocation?: 'fefo' | 'none';
  strictLots?: boolean;
  allowExpiredLots?: boolean;
}

/** يحجز كمية دون إنقاص الرصيد الفعلي — تظهر في reservedQuantity */
export async function reserveStock(tx: DbExecutor, params: ReserveStockParams) {
  const qty = dec(params.quantity);
  if (qty <= 0n) throw new InventoryError('كمية الحجز يجب أن تكون أكبر من صفر');

  const snapshot = await lockStockItem(tx, params.itemType, params.itemId);
  const available = availableQuantity(snapshot);
  if (gt(qty, available)) {
    throw new InventoryError(
      `الرصيد المتاح من «${snapshot.name}» غير كافٍ. المتاح: ${toFixed(available, 4)}، المطلوب: ${toFixed(qty, 4)}`
    );
  }

  const reservedAfter = add(snapshot.reserved, qty);
  await writeStock(tx, params.itemType, params.itemId, snapshot.current, reservedAfter);

  await (tx as DbExecutor).insert(stockReservations).values({
    id: uuidv4(),
    organizationId: params.organizationId || null,
    itemType: params.itemType,
    itemId: params.itemId,
    quantity: toFixed(qty, 4),
    referenceType: params.referenceType,
    referenceId: params.referenceId,
    status: 'active',
  });

  // حجز لوتات FEFO بالتوازي (023) — متساهل افتراضياً كصرف اللوتات.
  let lotShortage: Dec = 0n;
  if (params.lotAllocation !== 'none') {
    const lotResult = await reserveLotsFefo(tx, {
      itemType: params.itemType,
      itemId: params.itemId,
      quantity: qty,
      warehouseId: params.warehouseId,
      organizationId: params.organizationId,
      referenceType: params.referenceType,
      referenceId: params.referenceId,
      allowExpired: params.allowExpiredLots,
    });
    lotShortage = lotResult.shortage;
    if (params.strictLots && gt(lotShortage, 0)) {
      throw new InventoryError(
        `لوتات «${snapshot.name}» الصالحة لا تغطي كمية الحجز FEFO. غير المغطى: ${toFixed(lotShortage, 4)}`
      );
    }
  }

  return { snapshot, reservedAfter, lotShortage };
}

/** يستهلك كمية محجوزة: ينقص الفعلي والمحجوز معاً ويسجّل الحركة */
export async function consumeReservedStock(
  tx: DbExecutor,
  params: ReserveStockParams & { movementType: MoveStockParams['movementType']; notes?: string }
) {
  const qty = dec(params.quantity);
  const snapshot = await lockStockItem(tx, params.itemType, params.itemId);
  if (gt(qty, snapshot.current)) {
    throw new InventoryError(
      `الرصيد الفعلي من «${snapshot.name}» غير كافٍ للاستهلاك. المتاح: ${toFixed(snapshot.current, 4)}`
    );
  }

  const reservedAfter = sub(snapshot.reserved, qty);
  const currentAfter = sub(snapshot.current, qty);

  await writeStock(tx, params.itemType, params.itemId, currentAfter, lt(reservedAfter, 0) ? 0n : reservedAfter);

  // استهلاك المحجوز يزامن المستودع أيضًا (كان لا يزامن أصلًا فينفصل الرصيدان)
  const warehouseSync = await syncWarehouseStockForMovement(tx, {
    itemType: params.itemType,
    itemId: params.itemId,
    delta: neg(qty),
    warehouseId: params.warehouseId,
    organizationId: params.organizationId,
    consumeReserved: true,
  });
  const resolvedWarehouseId = warehouseSync.warehouseId;
  const movementId = uuidv4();

  await (tx as DbExecutor).insert(inventoryMovements).values({
    id: movementId,
    organizationId: params.organizationId || null,
    itemType: params.itemType,
    itemId: params.itemId,
    movementType: params.movementType,
    quantity: toFixed(qty, 4),
    unitId: snapshot.unitId,
    quantityBefore: toFixed(snapshot.current, 4),
    quantityAfter: toFixed(currentAfter, 4),
    referenceType: params.referenceType,
    referenceId: params.referenceId,
    warehouseId: resolvedWarehouseId,
    notes: params.notes || null,
  });

  // استهلاك لوتات الحجز نفسه أولاً ثم FEFO للباقي (023) — متساهل افتراضياً.
  let lotShortage: Dec = 0n;
  let lotAllocations: LotConsumptionResult['allocations'] = [];
  if (params.lotAllocation !== 'none') {
    const lotResult = await consumeReservedLots(tx, {
      itemType: params.itemType,
      itemId: params.itemId,
      quantity: qty,
      warehouseId: params.warehouseId || resolvedWarehouseId,
      organizationId: params.organizationId,
      movementId,
      referenceType: params.referenceType,
      referenceId: params.referenceId,
      allowExpired: params.allowExpiredLots,
      notes: params.notes,
    });
    lotShortage = lotResult.shortage;
    lotAllocations = lotResult.allocations;
    if (params.strictLots && gt(lotShortage, 0)) {
      throw new InventoryError(
        `لوتات «${snapshot.name}» الصالحة لا تغطي كمية الاستهلاك FEFO. غير المغطى: ${toFixed(lotShortage, 4)}`
      );
    }
    if (lotAllocations.length === 1) {
      await (tx as DbExecutor)
        .update(inventoryMovements)
        .set({ lotId: lotAllocations[0].lotId })
        .where(eq(inventoryMovements.id, movementId));
    }
  }

  await (tx as DbExecutor)
    .update(stockReservations)
    .set({ status: 'consumed', consumedAt: new Date() })
    .where(
      and(
        eq(stockReservations.referenceType, params.referenceType),
        eq(stockReservations.referenceId, params.referenceId),
        eq(stockReservations.itemType, params.itemType),
        eq(stockReservations.itemId, params.itemId),
        eq(stockReservations.status, 'active')
      )
    );

  return { ...snapshot, current: currentAfter, reserved: reservedAfter, lotShortage, lotAllocations };
}

/** يحرر كل حجوزات مرجع معيّن (إلغاء أمر تصنيع مثلاً) */
export async function releaseReservations(
  tx: DbExecutor,
  referenceType: string,
  referenceId: string
) {
  const rows = await (tx as DbExecutor)
    .select()
    .from(stockReservations)
    .where(
      and(
        eq(stockReservations.referenceType, referenceType),
        eq(stockReservations.referenceId, referenceId),
        eq(stockReservations.status, 'active')
      )
    );

  for (const row of rows) {
    const itemType = row.itemType as InventoryItemType;
    const snapshot = await lockStockItem(tx, itemType, row.itemId);
    const reservedAfter = sub(snapshot.reserved, dec(row.quantity));
    await writeStock(tx, itemType, row.itemId, snapshot.current, lt(reservedAfter, 0) ? 0n : reservedAfter);
    await (tx as DbExecutor)
      .update(stockReservations)
      .set({ status: 'released', releasedAt: new Date() })
      .where(eq(stockReservations.id, row.id));
  }

  // تحرير حجوزات اللوتات لنفس المرجع (023) — بلا لوتات لا أثر.
  await releaseLotReservations(tx, referenceType, referenceId);

  return rows.length;
}

/** يتحقق من توفر كمية دون تغيير أي شيء */
export async function checkAvailability(
  tx: DbExecutor,
  itemType: InventoryItemType,
  itemId: string,
  required: Dec | string | number
): Promise<{ snapshot: StockSnapshot; available: Dec; sufficient: boolean }> {
  const snapshot = await lockStockItem(tx, itemType, itemId);
  const available = availableQuantity(snapshot);
  return { snapshot, available, sufficient: !gt(required, available) };
}

/* ═════════ src/lib/platform-targets.ts (مدمج) ═════════ */
/** Values are supplied only by server environment. Never return URLs to clients. */
function configuredTargets(): Record<string, string> {
  const raw = process.env.BRAVO_TENANT_DATABASE_MAP;
  if (!raw) return {};
  if (raw.length > 32000) throw new Error('Invalid target configuration');
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || Object.keys(parsed).length > 50) throw new Error('Invalid target configuration');
  const entries = Object.entries(parsed);
  for (const [key, value] of entries) {
    if (!/^[a-z0-9][a-z0-9_-]{0,47}$/.test(key) || typeof value !== 'string') throw new Error('Invalid target configuration');
    const url = new URL(value);
    if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname || !url.username || url.pathname === '/') throw new Error('Invalid target configuration');
    // Best-effort guard; aliases can still refer to the same database.
    for (const reserved of [process.env.CENTRAL_DATABASE_URL, process.env.DATABASE_URL]) {
      if (!reserved) continue;
      const other = new URL(reserved);
      if (url.hostname.toLowerCase() === other.hostname.toLowerCase() && (url.port || '5432') === (other.port || '5432') && url.pathname === other.pathname) throw new Error('Target overlaps an existing database');
    }
  }
  return Object.fromEntries(entries) as Record<string, string>;
}

export function platformTargetNames(): string[] { return Object.keys(configuredTargets()).sort(); }
export async function resolvePlatformTarget(ref: string): Promise<string> {
  const targets = configuredTargets();
  if (!Object.prototype.hasOwnProperty.call(targets, ref)) throw new Error('Unknown target');
  return targets[ref];
}

/* ═════════ src/lib/tenant-pilot-server.ts (مدمج) ═════════ */
const state = globalThis as typeof globalThis & { __bravoPilotCentralPool?: Pool };

/** Experimental, explicitly enabled API only; unrelated to platform admin login. */
export function pilotDependencies() {
  if (localClientMode() || process.env.BRAVO_SAAS_MODE !== '1' || process.env.BRAVO_TENANT_PILOT_API !== '1') throw new Error('Pilot disabled');
  const url = process.env.CENTRAL_DATABASE_URL;
  if (!url) throw new Error('Central database not configured');
  if (!state.__bravoPilotCentralPool) {
    const pool = new Pool({ connectionString: url, max: 5, connectionTimeoutMillis: 5000 });
    // Idle connections can fail asynchronously; avoid uncaught errors or logging secrets.
    pool.on('error', () => {});
    state.__bravoPilotCentralPool = pool;
  }
  return { centralPool: state.__bravoPilotCentralPool, resolveSecret: resolvePlatformTarget };
}

/* ═════════ src/lib/isolated-tenant-mutation.ts (مدمج) ═════════ */
const headers = { 'Cache-Control': 'private, no-store', Vary: 'Authorization' };
const fail__isolatedtenantmutation = (status: number) => NextResponse.json({ success: false }, { status, headers });
class RejectedResponse extends Error {
  constructor(readonly response: NextResponse) { super('REQUEST_REJECTED'); }
}

/** Explicitly migrated writes only; an error response rolls the transaction back. */
export async function isolatedTenantMutation(
  request: NextRequest,
  path: '/api/customers' | '/api/suppliers' | '/api/raw-materials' | '/api/products' | '/api/formulas' | '/api/invoices' | '/api/expenses' | '/api/warehouses' | '/api/warehouse-sections' | '/api/price-lists' | '/api/purchase-orders' | '/api/goods-receipts' | '/api/purchase-returns' | '/api/cheques' | '/api/eta/documents',
  entityId: string | null,
  handler: (request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) => Promise<NextResponse>,
  legacyDatabase: NodePgDatabase,
): Promise<NextResponse> {
  if (process.env.BRAVO_TENANT_ROUTING_REQUIRED !== '1') return handler(request, legacyDatabase, null);
  if (process.env.BRAVO_SAAS_MODE !== '1' || process.env.BRAVO_TENANT_PILOT_API !== '1') return fail__isolatedtenantmutation(503);
  if (!['POST', 'PUT', 'DELETE'].includes(request.method) || !checkLoginOrigin(request.headers) || request.headers.get('x-bravo-tenant-request') !== '1') return fail__isolatedtenantmutation(403);
  const token = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(request.headers.get('authorization') ?? '')?.[1];
  if (!token) return fail__isolatedtenantmutation(401);
  const requirement = requirementFor(path, request.method);
  if (!requirement) return fail__isolatedtenantmutation(403);
  let keyedBody: unknown;
  const keyedScope = request.method === 'POST' && path === '/api/expenses' ? 'expense.create'
    : request.method === 'POST' && path === '/api/purchase-orders' ? 'purchase_order.create'
    : request.method === 'POST' && path === '/api/goods-receipts' ? 'goods_receipt.create' : null;
  const keyedRequest = keyedScope ? request.headers.get('idempotency-key') : null;
  if (keyedScope) {
    if (!isValidKey(keyedRequest)) return fail__isolatedtenantmutation(400);
    try { keyedBody = await request.clone().json(); } catch { return fail__isolatedtenantmutation(400); }
    if (!keyedBody || typeof keyedBody !== 'object' || Array.isArray(keyedBody)) return fail__isolatedtenantmutation(400);
  }
  try {
    const result = await withTenantDrizzle(pilotDependencies(), token, async (database, identity) => {
      const [user] = await database.select({ role: users.role, roleKey: users.roleKey, permissions: users.permissions, active: users.isActive })
        .from(users).where(and(eq(users.id, identity.userId), eq(users.organizationId, identity.organizationId))).limit(1);
      const custom = user ? await loadCustomRolePermissions(database, user.roleKey, identity.organizationId) : undefined;
      if (!user || !user.active || !requirement.anyOf.some((permission) => hasPermission(user.role, user.permissions, permission, custom))) return { allowed: false as const };
      const response = await database.transaction(async (tx) => {
        // Lock and check target ownership before invoking legacy update/delete handlers.
        // Null ownership is retained only for compatibility with old tenant data.
        let targetSection: string | null = null;
        if (entityId && ['PUT', 'DELETE'].includes(request.method)) {
          const table = path === '/api/customers' ? customers : path === '/api/suppliers' ? suppliers
            : path === '/api/products' ? products : path === '/api/raw-materials' ? rawMaterials : path === '/api/formulas' ? formulas : null;
          if (table) {
            const [target] = await tx.select({ id: table.id, section: table.section }).from(table)
              .where(and(eq(table.id, entityId), or(eq(table.organizationId, identity.organizationId), isNull(table.organizationId))))
              .for('update').limit(1);
            if (!target) throw new RejectedResponse(fail__isolatedtenantmutation(404));
            targetSection = target.section;
          }
        }
        if (path === '/api/suppliers' && request.method === 'PUT') {
          let body: unknown;
          try { body = await request.clone().json(); } catch { throw new RejectedResponse(fail__isolatedtenantmutation(400)); }
          if (!body || typeof body !== 'object' || Array.isArray(body)) throw new RejectedResponse(fail__isolatedtenantmutation(400));
          if ('balance' in body) throw new RejectedResponse(NextResponse.json({ success: false, error: 'تعديل رصيد المورد مباشرة غير متاح في وضع العزل' }, { status: 409 }));
        }
        if ((path === '/api/raw-materials' || path === '/api/products') && ['POST', 'PUT'].includes(request.method)) {
          let input: Record<string, unknown>;
          try {
            const body: unknown = await request.clone().json();
            if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('invalid body');
            input = body as Record<string, unknown>;
          } catch { throw new RejectedResponse(fail__isolatedtenantmutation(400)); }
          // A version has no organization column; keep it closed until its parent/version
          // association can be validated consistently on create and update.
          if (input.formulaVersionId) throw new RejectedResponse(fail__isolatedtenantmutation(409));
          if (request.method === 'POST' && input.currentQuantity != null && input.currentQuantity !== '') {
            const quantity = String(input.currentQuantity);
            if (!/^\d{1,10}(?:\.\d{1,4})?$/.test(quantity)) throw new RejectedResponse(fail__isolatedtenantmutation(400));
            if (Number(quantity) > 0 && !input.warehouseId) throw new RejectedResponse(fail__isolatedtenantmutation(400));
          }
          const checks = path === '/api/raw-materials'
            ? [['categoryId', categories], ['supplierId', suppliers], ['unitId', units], ['warehouseId', warehouses]] as const
            : [['categoryId', categories], ['formulaId', formulas], ['unitId', units], ['packageUnitId', units], ['packagingId', packaging], ['warehouseId', warehouses]] as const;
          const section = request.method === 'POST' ? input.section : targetSection;
          for (const [field, table] of checks) {
            const value = input[field];
            if (value === undefined || value === null || value === '') continue;
            if (typeof value !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) throw new RejectedResponse(fail__isolatedtenantmutation(400));
            const sectionCondition = 'section' in table && typeof section === 'string'
              ? or(eq(table.section, section), isNull(table.section)) : undefined;
            const activeCondition = 'isActive' in table ? eq(table.isActive, true) : undefined;
            const [ref] = await tx.select({ id: table.id }).from(table)
              .where(and(eq(table.id, value), or(eq(table.organizationId, identity.organizationId), isNull(table.organizationId)), sectionCondition, activeCondition))
              .for('share').limit(1);
            if (!ref) throw new RejectedResponse(fail__isolatedtenantmutation(404));
          }
        }
        if (path === '/api/formulas' && ['POST', 'PUT'].includes(request.method)) {
          let input: Record<string, unknown>;
          try {
            const body: unknown = await request.clone().json();
            if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('invalid body');
            input = body as Record<string, unknown>;
          } catch { throw new RejectedResponse(fail__isolatedtenantmutation(400)); }
          const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
          const isUuid = (id: unknown): id is string => typeof id === 'string' && uuid.test(id);
          const numeric = (v: unknown) => /^\d{1,9}(?:\.\d{1,6})?$/.test(String(v));
          if (!['detergents'].includes(String(input.section)) ||
            (request.method === 'PUT' && targetSection && input.section !== targetSection) ||
            !isUuid(input.batchUnitId) || !numeric(input.baseBatchSize) ||
            !Array.isArray(input.ingredients) || input.ingredients.length === 0 || input.ingredients.length > 500 ||
            (input.steps !== undefined && (!Array.isArray(input.steps) || input.steps.length > 500))) throw new RejectedResponse(fail__isolatedtenantmutation(400));
          const ingredients = input.ingredients as Array<Record<string, unknown>>;
          if (ingredients.some(item => !item || typeof item !== 'object' || Array.isArray(item) ||
            !isUuid(item.rawMaterialId || item.materialId) || !numeric(item.percentage) || (item.unitId && !isUuid(item.unitId)))) throw new RejectedResponse(fail__isolatedtenantmutation(400));
          const unitIds = [...new Set([input.batchUnitId, ...ingredients.map(item => item.unitId).filter(Boolean)])].sort();
          for (const id of unitIds) {
            if (!isUuid(id)) throw new RejectedResponse(fail__isolatedtenantmutation(400));
            const [unit] = await tx.select({ id: units.id }).from(units)
              .where(and(eq(units.id, id), or(eq(units.organizationId, identity.organizationId), isNull(units.organizationId)))).for('share').limit(1);
            if (!unit) throw new RejectedResponse(fail__isolatedtenantmutation(400));
          }
          for (const id of [...new Set(ingredients.map(item => String(item.rawMaterialId || item.materialId)))].sort()) {
            const [material] = await tx.select({ id: rawMaterials.id }).from(rawMaterials)
              .where(and(eq(rawMaterials.id, id), eq(rawMaterials.isActive, true),
                or(eq(rawMaterials.organizationId, identity.organizationId), isNull(rawMaterials.organizationId)),
                or(eq(rawMaterials.section, String(input.section)), isNull(rawMaterials.section)))).for('share').limit(1);
            if (!material) throw new RejectedResponse(fail__isolatedtenantmutation(400));
          }
          if (input.categoryId) {
            if (!isUuid(input.categoryId)) throw new RejectedResponse(fail__isolatedtenantmutation(400));
            const [category] = await tx.select({ id: categories.id }).from(categories)
              .where(and(eq(categories.id, input.categoryId), eq(categories.type, 'formula'), eq(categories.isActive, true),
                or(eq(categories.organizationId, identity.organizationId), isNull(categories.organizationId)),
                or(eq(categories.section, String(input.section)), isNull(categories.section)))).for('share').limit(1);
            if (!category) throw new RejectedResponse(fail__isolatedtenantmutation(400));
          }
        }
        if (keyedScope && keyedRequest) {
          const canonical = JSON.stringify({ userId: identity.userId, body: keyedBody }, (_key, value: unknown) =>
            value && typeof value === 'object' && !Array.isArray(value)
              ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b))) : value);
          const result = await claim(tx, { scope: keyedScope, key: keyedRequest, organizationId: identity.organizationId,
            requestHash: createHash('sha256').update(canonical).digest('hex') });
          if (!result.claimed) {
            if (result.status !== 'done' || !result.resultId) throw new Error('Request still pending');
            return NextResponse.json({ success: true, duplicated: true, data: { id: result.resultId } });
          }
        }
        const response = await handler(request, tx as unknown as NodePgDatabase, identity);
        if (!response.ok) throw new RejectedResponse(response);
        let id = entityId;
        if (request.method === 'POST') {
          const body = await response.clone().json() as { duplicated?: unknown; data?: { id?: unknown; invoiceId?: unknown } };
          const duplicated = path === '/api/invoices' && body.duplicated === true;
          const value = duplicated ? body.data?.invoiceId : body.data?.id;
          if (typeof value !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) throw new Error('Missing created record ID');
          if (duplicated) return response;
          id = value;
        }
        if (keyedScope && keyedRequest && id) await complete(tx, { scope: keyedScope, key: keyedRequest, resultId: id });
        await tx.insert(auditLogs).values({
          organizationId: identity.organizationId, userId: identity.userId,
          action: request.method === 'POST' ? path === '/api/invoices' ? 'sell' : path === '/api/goods-receipts' ? 'receive' : 'create' : request.method === 'PUT' ? 'update' : path === '/api/formulas' ? 'archive' : 'delete',
          entityType: ({ '/api/customers': 'customer', '/api/suppliers': 'supplier', '/api/raw-materials': 'raw_material', '/api/products': 'product', '/api/formulas': 'formula', '/api/invoices': 'invoice', '/api/expenses': 'expense', '/api/warehouses': 'warehouse', '/api/warehouse-sections': 'warehouse', '/api/price-lists': 'price_list', '/api/purchase-orders': 'purchase_order', '/api/goods-receipts': 'goods_receipt', '/api/purchase-returns': 'purchase_return', '/api/cheques': 'cheque', '/api/eta/documents': 'eta_document' } as const)[path], entityId: id,
        });
        return response;
      });
      return { allowed: true as const, response };
    });
    if (!result) return fail__isolatedtenantmutation(401);
    if (!result.allowed) return fail__isolatedtenantmutation(403);
    result.response.headers.set('Cache-Control', headers['Cache-Control']);
    result.response.headers.set('Vary', headers.Vary);
    return result.response;
  } catch (error) {
    if (error instanceof IdempotencyConflictError) return fail__isolatedtenantmutation(409);
    if (error instanceof RejectedResponse) {
      error.response.headers.set('Cache-Control', headers['Cache-Control']);
      error.response.headers.set('Vary', headers.Vary);
      return error.response;
    }
    return fail__isolatedtenantmutation(503);
  }
}

/* ═════════ src/lib/isolated-tenant-read.ts (مدمج) ═════════ */
const headers__isolatedtenantread = { 'Cache-Control': 'private, no-store', Vary: 'Authorization' };
const fail__isolatedtenantread = (status: number) => NextResponse.json({ success: false }, { status, headers: headers__isolatedtenantread });

/** Isolated experimental reads: legacy mode remains unchanged; mutations are not enabled. */
export async function isolatedTenantRead(
  request: NextRequest,
  path: '/api/raw-materials' | '/api/products' | '/api/customers' | '/api/suppliers' | '/api/formulas' | '/api/invoices' | '/api/expenses' | '/api/production-batches' | '/api/packaging' | '/api/warehouses' | '/api/warehouse-sections' | '/api/price-lists' | '/api/categories' | '/api/units' | '/api/currencies' | '/api/purchase-orders' | '/api/goods-receipts' | '/api/purchase-returns' | '/api/cheques' | '/api/eta/documents' | '/api/audit-logs' | '/api/inventory/movements' | '/api/inventory/lots' | '/api/raw-material-form-options' | '/api/users' | '/api/notifications',
  handler: (request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) => Promise<NextResponse>,
  legacyDatabase: NodePgDatabase,
): Promise<NextResponse> {
  if (process.env.BRAVO_TENANT_ROUTING_REQUIRED !== '1') return handler(request, legacyDatabase, null);
  if (process.env.BRAVO_SAAS_MODE !== '1' || process.env.BRAVO_TENANT_PILOT_API !== '1') return fail__isolatedtenantread(503);
  const token = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(request.headers.get('authorization') ?? '')?.[1];
  if (!token) return fail__isolatedtenantread(401);
  // Audit data is sensitive, unlike the public-to-authenticated reference lists.
  const requirement = path === '/api/audit-logs' ? { anyOf: ['settings:view' as const] }
    : path === '/api/users' ? { anyOf: ['users:view' as const] }
    : path === '/api/notifications' ? { anyOf: ['raw_materials:view' as const, 'products:view' as const, 'sales:view' as const] }
    : requirementFor(path, 'GET');
  // Only these reference-data routes intentionally require authentication alone.
  if (!requirement && !['/api/categories', '/api/units', '/api/currencies'].includes(path)) return fail__isolatedtenantread(403);
  try {
    const result = await withTenantDrizzle(pilotDependencies(), token, async (database, identity) => {
      const [user] = await database.select({ role: users.role, roleKey: users.roleKey, permissions: users.permissions, active: users.isActive })
        .from(users).where(and(eq(users.id, identity.userId), eq(users.organizationId, identity.organizationId))).limit(1);
      const custom = user ? await loadCustomRolePermissions(database, user.roleKey, identity.organizationId) : undefined;
      if (!user || !user.active || (requirement && !requirement.anyOf.some((p) => hasPermission(user.role, user.permissions, p, custom)))) return { allowed: false as const };
      return { allowed: true as const, response: await handler(request, database, identity) };
    });
    if (!result) return fail__isolatedtenantread(401);
    if (!result.allowed) return fail__isolatedtenantread(403);
    result.response.headers.set('Cache-Control', headers__isolatedtenantread['Cache-Control']);
    result.response.headers.set('Vary', headers__isolatedtenantread.Vary);
    return result.response;
  } catch {
    return fail__isolatedtenantread(503);
  }
}

/* ═════════ src/lib/organization-profile.ts (مدمج) ═════════ */
export interface OrganizationProfile {
  id: string;
  name: { ar: string; en?: string; fr?: string };
  address: string | null;
  phone: string | null;
  email: string | null;
  taxNumber: string | null;
  logo: string | null;
}

const str__organizationprofile = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);

/**
 * بيانات المؤسسة للطباعة: ما حُفظ من شاشة الإعدادات (organization.profile / organization.logo)
 * يتقدم على صف جدول organizations، والصف احتياطي.
 */
export async function getOrganizationProfile(organizationId?: string | null): Promise<OrganizationProfile> {
  const rows = organizationId
    ? await db.select().from(organizations).where(eq(organizations.id, organizationId)).limit(1)
    : await db.select().from(organizations).limit(1);
  const org = rows[0];
  const settingRows = await db
    .select({ key: settings.key, value: settings.value, organizationId: settings.organizationId })
    .from(settings)
    .where(inArray(settings.key, ['organization.profile', 'organization.logo']));
  const pick = (key: string) => {
    const mine = settingRows.filter((r) => r.key === key);
    return (mine.find((r) => org && r.organizationId === org.id) ?? mine.find((r) => !r.organizationId) ?? mine[0])?.value;
  };
  const profile = (pick('organization.profile') ?? {}) as Record<string, unknown>;
  const logo = pick('organization.logo');
  const savedName = str__organizationprofile(profile.name);
  return {
    id: org?.id ?? '',
    name: savedName ? { ...(org?.name ?? {}), ar: savedName } : (org?.name ?? { ar: 'برافو' }),
    address: str__organizationprofile(profile.address) ?? org?.address ?? null,
    phone: str__organizationprofile(profile.phone) ?? org?.phone ?? null,
    email: str__organizationprofile(profile.email) ?? org?.email ?? null,
    taxNumber: str__organizationprofile(profile.taxNumber) ?? org?.taxNumber ?? null,
    logo: typeof logo === 'string' && logo.startsWith('data:image/') ? logo : (org?.logo ?? null),
  };
}

/* ═════════ src/lib/platform-server.ts (مدمج) ═════════ */
const globalCentral = globalThis as typeof globalThis & { __bravoCentralPool?: Pool };
export const PLATFORM_COOKIE = 'bravo_platform_session';

/** Platform APIs are opt-in and always separate from the tenant's DATABASE_URL. */
export function platformPool(): Pool {
  if (localClientMode() || process.env.BRAVO_SAAS_MODE !== '1' || process.env.BRAVO_PLATFORM_API !== '1') throw new Error('Platform API disabled');
  const url = process.env.CENTRAL_DATABASE_URL;
  if (!url) throw new Error('Central database not configured');
  if (!globalCentral.__bravoCentralPool) globalCentral.__bravoCentralPool = new Pool({ connectionString: url, max: 5, connectionTimeoutMillis: 5000 });
  return globalCentral.__bravoCentralPool;
}

export async function platformSession(headers: Headers) {
  if (localClientMode()) throw new Error('Platform API disabled');
  const token = parseCookies(headers.get('cookie'))[PLATFORM_COOKIE];
  if (!token) return null;
  return verifyPlatformSession(platformPool(), token);
}

export function platformCookie(token: string, expiresAt: Date): string {
  const secure = process.env.BRAVO_PLATFORM_COOKIE_SECURE === '1' || process.env.NODE_ENV === 'production';
  return `${PLATFORM_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Strict; Expires=${expiresAt.toUTCString()}${secure ? '; Secure' : ''}`;
}

export function clearPlatformCookie(): string {
  const secure = process.env.BRAVO_PLATFORM_COOKIE_SECURE === '1' || process.env.NODE_ENV === 'production';
  return `${PLATFORM_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure ? '; Secure' : ''}`;
}

/* ═════════ src/lib/pos-service.ts (مدمج) ═════════ */
/**
 * خدمة الكاشير POS — الورديات، الدرج النقدي، الفواتير المعلّقة،
 * وتقارير مبيعات الوردية. كل العمليات الحسابية على الخادم.
 */






export type PosSection = 'detergents';

const SECTIONS: PosSection[] = ['detergents'];

export class PosError extends Error {
  status = 400;
  details?: unknown;
  constructor(message: string, details?: unknown) {
    super(message);
    this.name = 'PosError';
    this.details = details;
  }
}

function normalizeSection(value: unknown): PosSection {
  if (typeof value === 'string' && (SECTIONS as string[]).includes(value)) {
    return value as PosSection;
  }
  throw new PosError('القسم مطلوب (detergents فقط)');
}

function localizedName__posservice(name: unknown): string {
  if (!name) return 'بدون اسم';
  if (typeof name === 'string') return name;
  if (typeof name === 'object') {
    const n = name as { ar?: string; en?: string };
    return n.ar || n.en || 'بدون اسم';
  }
  return 'بدون اسم';
}

/* ============================================================
   العميل النقدي النظامي (D2)
   ============================================================ */

export async function ensureCashCustomer(tx: DbExecutor, section: string) {
  const normalized = normalizeSection(section);
  const code = `CASH-${normalized.toUpperCase()}`;

  const [existing] = await (tx as DbExecutor)
    .select()
    .from(customers)
    .where(and(eq(customers.code, code), eq(customers.section, normalized)))
    .limit(1);
  if (existing) return existing;

  const now = new Date();
  const [created] = await (tx as DbExecutor)
    .insert(customers)
    .values({
      id: uuidv4(),
      section: normalized,
      code,
      name: { ar: 'عميل نقدي', en: 'Cash Customer' },
      phone: null,
      balance: '0',
      creditLimit: '0',
      totalPurchases: '0',
      totalPayments: '0',
      notes: 'عميل نظامي لبيع الكاشير النقدي — لا يُحذف',
      isActive: true,
      createdAt: now,
      updatedAt: now,
    })
    .returning();
  return created;
}

/* ============================================================
   الورديات
   ============================================================ */

export async function getOpenShift(tx: DbExecutor, section: string) {
  const normalized = normalizeSection(section);
  const [shift] = await (tx as DbExecutor)
    .select()
    .from(posShifts)
    .where(and(eq(posShifts.section, normalized), eq(posShifts.status, 'open')))
    .orderBy(desc(posShifts.openedAt))
    .limit(1);
  return shift ?? null;
}

export interface OpenShiftParams {
  section: string;
  openingCash?: string | number;
  userId?: string | null;
  organizationId?: string | null;
  notes?: string;
}

export async function openShift(tx: DbExecutor, params: OpenShiftParams) {
  const section = normalizeSection(params.section);
  const openingCash = dec(params.openingCash ?? '0');
  if (lt(openingCash, 0)) throw new PosError('النقدية الافتتاحية لا يمكن أن تكون سالبة');

  const existing = await getOpenShift(tx, section);
  if (existing) {
    throw new PosError('توجد وردية مفتوحة بالفعل لهذا القسم — أغلقها أولاً', {
      shiftId: existing.id,
    });
  }

  const now = new Date();
  const [shift] = await (tx as DbExecutor)
    .insert(posShifts)
    .values({
      id: uuidv4(),
      organizationId: params.organizationId || null,
      userId: params.userId || null,
      section,
      openedAt: now,
      openingCash: toFixed(openingCash, 2),
      expectedCash: toFixed(openingCash, 2),
      status: 'open',
      notes: params.notes || null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  return shift;
}

export interface ShiftStats {
  shiftId: string;
  invoicesCount: number;
  salesTotal: string;
  paidTotal: string;
  creditTotal: string;
  returnsTotal: string;
  refundTotal: string;
  cashSales: string;
  nonCashSales: string;
  expectedCash: string;
  openingCash: string;
  paymentBreakdown: Record<string, string>;
}

export async function getShiftStats(tx: DbExecutor, shiftId: string): Promise<ShiftStats> {
  const [shift] = await (tx as DbExecutor)
    .select()
    .from(posShifts)
    .where(eq(posShifts.id, shiftId))
    .limit(1);
  if (!shift) throw new PosError('الوردية غير موجودة', { status: 404 });

  const shiftInvoices = await (tx as DbExecutor)
    .select({
      id: invoices.id,
      total: invoices.total,
      paidAmount: invoices.paidAmount,
      remainingAmount: invoices.remainingAmount,
      status: invoices.status,
    })
    .from(invoices)
    .where(eq(invoices.posShiftId, shiftId));

  const invoiceIds = shiftInvoices.map((row) => row.id);
  const liveInvoiceIds = new Set(
    shiftInvoices.filter((row) => row.status !== 'cancelled').map((row) => row.id)
  );

  let salesTotal = 0n;
  let paidTotal = 0n;
  let creditTotal = 0n;
  for (const row of shiftInvoices) {
    if (row.status === 'cancelled') continue;
    salesTotal = add(salesTotal, dec(row.total));
    paidTotal = add(paidTotal, dec(row.paidAmount));
    creditTotal = add(creditTotal, dec(row.remainingAmount));
  }

  const paymentBreakdown: Record<string, string> = {};
  let cashSales = 0n;
  let nonCashSales = 0n;

  if (invoiceIds.length > 0) {
    const paymentRows = await (tx as DbExecutor)
      .select({
        method: invoicePayments.method,
        amount: invoicePayments.amount,
        invoiceId: invoicePayments.invoiceId,
      })
      .from(invoicePayments)
      .where(inArray(invoicePayments.invoiceId, invoiceIds));

    for (const row of paymentRows) {
      if (!liveInvoiceIds.has(row.invoiceId)) continue;
      const amount = dec(row.amount);
      paymentBreakdown[row.method] = toFixed(
        add(paymentBreakdown[row.method] ?? '0', amount),
        2
      );
      if (row.method === 'cash') cashSales = add(cashSales, amount);
      else nonCashSales = add(nonCashSales, amount);
    }
  }

  let returnsTotal = 0n;
  let refundTotal = 0n;
  if (liveInvoiceIds.size > 0) {
    const returnRows = await (tx as DbExecutor)
      .select({
        total: salesReturns.total,
        refundAmount: salesReturns.refundAmount,
      })
      .from(salesReturns)
      .where(
        and(
          inArray(salesReturns.invoiceId, Array.from(liveInvoiceIds)),
          eq(salesReturns.status, 'confirmed')
        )
      );
    for (const row of returnRows) {
      returnsTotal = add(returnsTotal, dec(row.total));
      refundTotal = add(refundTotal, dec(row.refundAmount));
    }
  }

  // النقدية المتوقعة = افتتاحي + مبيعات نقدية − المرتجعات النقدية (المستردّة)
  const expectedCash = sub(add(dec(shift.openingCash), cashSales), refundTotal);

  return {
    shiftId: shift.id,
    invoicesCount: liveInvoiceIds.size,
    salesTotal: toFixed(salesTotal, 2),
    paidTotal: toFixed(paidTotal, 2),
    creditTotal: toFixed(creditTotal, 2),
    returnsTotal: toFixed(returnsTotal, 2),
    refundTotal: toFixed(refundTotal, 2),
    cashSales: toFixed(cashSales, 2),
    nonCashSales: toFixed(nonCashSales, 2),
    expectedCash: toFixed(expectedCash, 2),
    openingCash: toFixed(dec(shift.openingCash), 2),
    paymentBreakdown,
  };
}

export interface CloseShiftParams {
  shiftId: string;
  countedCash: string | number;
  notes?: string;
}

export async function closeShift(tx: DbExecutor, params: CloseShiftParams) {
  const counted = dec(params.countedCash);
  if (lt(counted, 0)) throw new PosError('النقدية المعدودة لا يمكن أن تكون سالبة');

  const [shift] = await (tx as DbExecutor)
    .select()
    .from(posShifts)
    .where(eq(posShifts.id, params.shiftId))
    .for('update')
    .limit(1);
  if (!shift) throw new PosError('الوردية غير موجودة', { status: 404 });
  if (shift.status !== 'open') throw new PosError('الوردية مغلقة بالفعل');

  const stats = await getShiftStats(tx, shift.id);
  const expected = dec(stats.expectedCash);
  const difference = sub(counted, expected);
  const now = new Date();

  const [updated] = await (tx as DbExecutor)
    .update(posShifts)
    .set({
      closedAt: now,
      expectedCash: toFixed(expected, 2),
      countedCash: toFixed(counted, 2),
      difference: toFixed(difference, 2),
      status: 'closed',
      notes: params.notes !== undefined ? params.notes || null : shift.notes,
      updatedAt: now,
    })
    .where(eq(posShifts.id, shift.id))
    .returning();

  return { shift: updated, stats };
}

export async function getShiftReport(tx: DbExecutor, shiftId: string) {
  const [shift] = await (tx as DbExecutor)
    .select()
    .from(posShifts)
    .where(eq(posShifts.id, shiftId))
    .limit(1);
  if (!shift) throw new PosError('الوردية غير موجودة', { status: 404 });
  const stats = await getShiftStats(tx, shiftId);
  return { shift, stats };
}

export async function listShifts(tx: DbExecutor, section: string, limit = 20) {
  const normalized = normalizeSection(section);
  return (tx as DbExecutor)
    .select()
    .from(posShifts)
    .where(eq(posShifts.section, normalized))
    .orderBy(desc(posShifts.openedAt))
    .limit(Math.min(Math.max(limit, 1), 100));
}

/* ============================================================
   الفواتير المعلّقة
   ============================================================ */

export interface HoldSaleParams {
  shiftId?: string | null;
  section: string;
  label?: string;
  payload: unknown;
  organizationId?: string | null;
}

export async function holdSale(tx: DbExecutor, params: HoldSaleParams) {
  const section = normalizeSection(params.section);
  if (!params.payload || typeof params.payload !== 'object') {
    throw new PosError('بيانات الفاتورة المعلّقة غير صالحة');
  }

  const now = new Date();
  const [held] = await (tx as DbExecutor)
    .insert(posHeldSales)
    .values({
      id: uuidv4(),
      organizationId: params.organizationId || null,
      shiftId: params.shiftId || null,
      section,
      label: params.label?.trim() || 'فاتورة معلّقة',
      payload: params.payload,
      createdAt: now,
    })
    .returning();
  return held;
}

export async function listHeldSales(
  tx: DbExecutor,
  filters: { section?: string | null; shiftId?: string | null }
) {
  const conditions = [];
  if (filters.section) conditions.push(eq(posHeldSales.section, normalizeSection(filters.section)));
  if (filters.shiftId) conditions.push(eq(posHeldSales.shiftId, filters.shiftId));

  const base = (tx as DbExecutor).select().from(posHeldSales);
  const filtered = conditions.length > 0 ? base.where(and(...conditions)) : base;
  return filtered.orderBy(desc(posHeldSales.createdAt));
}

export async function getHeldSale(tx: DbExecutor, id: string) {
  const [held] = await (tx as DbExecutor)
    .select()
    .from(posHeldSales)
    .where(eq(posHeldSales.id, id))
    .limit(1);
  if (!held) throw new PosError('الفاتورة المعلّقة غير موجودة', { status: 404 });
  return held;
}

export async function deleteHeldSale(tx: DbExecutor, id: string) {
  const [deleted] = await (tx as DbExecutor)
    .delete(posHeldSales)
    .where(eq(posHeldSales.id, id))
    .returning();
  if (!deleted) throw new PosError('الفاتورة المعلّقة غير موجودة', { status: 404 });
  return deleted;
}

export { localizedName__posservice, normalizeSection };

/* ═════════ src/lib/price-list-server.ts (مدمج) ═════════ */
/** تحقق خادمي من قائمة أسعار العميل — خطأ 400 واضح بدل خطأ FK 500. */




const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** يرجع رسالة خطأ عربية أو null لو القائمة صالحة/غير مطلوبة. */
export async function priceListAssignmentError(
  database: NodePgDatabase,
  priceListId: unknown,
  section?: string | null
): Promise<string | null> {
  if (priceListId === undefined || priceListId === null || priceListId === '') return null;
  if (typeof priceListId !== 'string' || !UUID.test(priceListId)) {
    return 'قائمة أسعار العميل غير صالحة';
  }
  const [list] = await database
    .select({ id: priceLists.id, section: priceLists.section })
    .from(priceLists)
    .where(eq(priceLists.id, priceListId))
    .limit(1);
  if (!list) return 'قائمة أسعار العميل غير موجودة';
  if (section && list.section && list.section !== section) {
    return 'قائمة أسعار العميل تخص قسماً آخر';
  }
  return null;
}

/* ═════════ src/lib/production-service.ts (مدمج) ═════════ */
/**
 * خدمة التصنيع — تفكيك التركيبة، فحص النواقص، الحجز، الاستهلاك، وإخراج المنتج.
 * كل العمليات داخل معاملة واحدة (transaction) ولا تُنفَّذ مرتين.
 */















export type { ActualConsumptionInput, QualityResult, WipStage };

export class ProductionError extends Error {
  status = 400;
  details?: unknown;
  constructor(message: string, details?: unknown) {
    super(message);
    this.name = 'ProductionError';
    this.details = details;
    // بعض الاستدعاءات تمرّر { status: 404 } كتفاصيل — نرفع الحالة الصحيحة للاستجابة.
    if (details && typeof details === 'object' && 'status' in details) {
      const status = Number((details as { status?: unknown }).status);
      if (Number.isInteger(status) && status >= 400 && status <= 599) this.status = status;
    }
  }
}

/** Manufacturing must update both the item total and the chosen warehouse, or roll back. */
async function moveProductionStock(tx:DbExecutor,params:Parameters<typeof moveStock>[1]) {
  if(!params.warehouseId)throw new ProductionError('حدد مخزن استهلاك الخامات ومخزن استلام المنتج قبل التنفيذ');
  const where=and(eq(warehouseStocks.warehouseId,params.warehouseId),eq(warehouseStocks.itemType,params.itemType),eq(warehouseStocks.itemId,params.itemId));
  const [before]=await tx.select().from(warehouseStocks).where(where).for('update').limit(1);
  const expected=add(dec(before?.quantity),dec(params.delta));
  if(expected<0n)throw new ProductionError('رصيد الصنف في مخزن التصنيع المختار غير كافٍ؛ انقل الكمية إلى المخزن أولًا');
  const moved=await moveStock(tx,params);
  const [after]=await tx.select().from(warehouseStocks).where(where).limit(1);
  if(!after || dec(after.quantity)!==dec(toFixed(expected,4)))throw new ProductionError('تعذر مطابقة حركة المخزن؛ تم التراجع عن عملية التصنيع بالكامل');
  return moved;
}

export interface RequirementLine {
  kind: 'raw_material' | 'packaging';
  percentage?: string;
  id: string;
  name: string;
  pricingGrams?: Dec;
  requiredQty: Dec;
  stockUnitId: string | null;
  /** رمز وحدة المخزون (كجم/لتر/...) لعرضها في الواجهة */
  stockUnitSymbol?: string;
  unitPrice: Dec;
  cost: Dec;
  available: Dec;
  sufficient: boolean;
  optional: boolean;
  /** الكمية المطلوبة بوحدة التركيبة (قبل التحويل) */
  sourceQty: Dec;
  sourceUnitId: string | null;
  /** الفائض = المتاح − المطلوب (صفر إذا كان الصنف ناقصًا) */
  surplusQty: Dec;
  /** رصيد الصنف في كل مستودع — الربط بالمخزن */
  warehouseStocks: Array<{ warehouseId: string; warehouseName: string; quantity: Dec }>;
  /** كود الصنف — يظهر في تقرير النواقص المطبوع */
  code: string | null;
  /** صورة الصنف (المنتج/العبوة) */
  image: string | null;
  /** حجم العبوة ووحدتها (للتعبئة فقط) */
  capacity: Dec;
  capacityUnitSymbol: string;
  /** مادة العبوة وأبعادها */
  material: string | null;
  dimensions: string | null;
}

export interface ComputedPlan {
  productId: string;
  productName: string;
  productImage: string | null;
  formulaId: string;
  formulaVersionId: string;
  formulaName: string;
  remainder?: {quantity:string;unit:string};
  pieceSpec?: {size:string;unitId:string;symbol:string};
  requestedProduction?: {quantity:string; unitId:string; symbol:string};
  pricingUnitGrams?: string;
  plannedQuantity: Dec;
  batchQuantity: Dec;
  baseBatchSize: Dec;
  scale: Dec;
  requirements: RequirementLine[];
  shortages: RequirementLine[];
  rawMaterialsCost: Dec;
  packagingCost: Dec;
  totalCost: Dec;
  unit: string;
  /** أصناف التعبئة المستثناة من هذه الدفعة (أزالها المستخدم) */
  selectedPackagingId?: string | null;
  /** نسبة هالك المعمل المطبقة على خامات الخطة (%) */
  labWastagePercent?: string;
    packagingWarehouseId?: string | null;
  excludedPackagingIds: string[];
  /** تفاصيل العبوات المستثناة — لعرضها وإعادة إرجاعها */
  excludedPackaging: RequirementLine[];
  /** عبوات محجوزة لهذه الدفعة فقط (تُحجز ولا تُستهلك) */
  reservedPackagingIds: string[];
  /** تفاصيل العبوات المحجوزة */
  reservedPackaging: RequirementLine[];
}

export interface BatchPlan extends ComputedPlan {
  batchId: string;
  batchNumber: string;
}

/** حالة المخزون المشتقة من الخطة: جاهز للتصنيع أو ناقص مواد. */
export function derivePlanStatus(plan: Pick<ComputedPlan, 'shortages'>): 'ready' | 'shortage' {
  return plan.shortages.length > 0 ? 'shortage' : 'ready';
}

function localized__productionservice(name: unknown): string {
  if (!name) return 'بدون اسم';
  if (typeof name === 'string') return name;
  const n = name as { ar?: string; en?: string };
  return n.ar || n.en || 'بدون اسم';
}

async function loadUnits__productionservice(tx: DbExecutor) {
  const rows = await (tx as DbExecutor).select().from(units);
  return toUnitMap(
    rows.map((u) => ({
      id: u.id,
      symbol: u.symbol,
      type: u.type,
      conversionFactor: u.conversionFactor,
      isBase: u.isBase,
    }))
  );
}

/**
 * يحسب كمية الدفعة بوحدة التركيبة الأساسية.
 * - إذا كان المنتج له حجم عبوة: الكمية المخططة = عدد العبوات، فتُضرب في حجم العبوة.
 * - وإلا: الكمية المخططة بوحدة التركيبة مباشرة.
 */
function computeBatchQuantity(params: {
  planned: Dec;
  packageSize: Dec;
  packageUnitId: string | null;
  formulaUnitId: string | null;
  units: ReturnType<typeof toUnitMap>;
  productDensity?: string | null;
  requireDensity?: boolean;
}): Dec {
  const { planned, packageSize, packageUnitId, formulaUnitId, units, productDensity } = params;
  if (gt(packageSize, 0) && packageUnitId && formulaUnitId) {
    const totalInPackageUnit = mul(planned, packageSize);
    return convertQuantity(totalInPackageUnit, packageUnitId, formulaUnitId, units, productDensity, {
      requireDensity: params.requireDensity !== false,
    });
  }
  return planned;
}

/**
 * يحسب خطة الإنتاج (تفكيك BOM + فحص التوفر + التكلفة) لمنتج وكمية،
 * دون الحاجة إلى أمر تصنيع محفوظ. تُستخدم للمعاينة الفورية قبل الإنشاء،
 * وكذلك لحساب خطة أمر قائم عبر `buildBatchPlan`.
 */
export async function computeProductionPlan(
  tx: DbExecutor,
  params: {
    productId: string;
    plannedQuantity: Dec | string | number;
    quantityUnitId?: string | null;
    pieceSize?: string | null;
    pieceUnitId?: string | null;
    formulaVersionId?: string | null;
    /** أصناف التعبئة المستثناة من هذه الدفعة — يختارها المستخدم ليحذف عبوة */
    selectedPackagingId?: string | null;
    packagingWarehouseId?: string | null;
    excludedPackagingIds?: string[] | null;
    /** عبوات محجوزة لهذه الدفعة فقط — تُحجز عند البدء ولا تُستهلك */
    reservedPackagingIds?: string[] | null;
    /** false عند إكمال الدفعة: الاستهلاك = الجيد + الهالك الفعلي، بلا هالك معمل مخطط فوقه */
    applyLabWastage?: boolean;
  }
): Promise<ComputedPlan> {
  if(params.packagingWarehouseId){
    const [warehouse]=await (tx as DbExecutor).select({id:warehouses.id,isActive:warehouses.isActive}).from(warehouses).where(eq(warehouses.id,params.packagingWarehouseId)).limit(1);
    if(!warehouse?.isActive)throw new ProductionError('مستودع استهلاك العبوات غير موجود أو غير مفعّل');
  }
  const excludedPackagingIds = Array.from(
    new Set((params.excludedPackagingIds ?? []).map((v) => String(v)).filter(Boolean))
  );
  const reservedPackagingIds = Array.from(
    new Set((params.reservedPackagingIds ?? []).map((v) => String(v)).filter(Boolean))
  ).filter((v) => !excludedPackagingIds.includes(v));
  const [product] = await (tx as DbExecutor)
    .select()
    .from(products)
    .where(eq(products.id, params.productId))
    .limit(1);
  if (!product) throw new ProductionError('المنتج غير موجود');

  if (!product.formulaId) {
    throw new ProductionError('هذا المنتج غير مرتبط بتركيبة. اربط المنتج بتركيبة قبل التصنيع.');
  }

  const [formula] = await (tx as DbExecutor)
    .select()
    .from(formulas)
    .where(eq(formulas.id, product.formulaId))
    .limit(1);
  if (!formula) throw new ProductionError('التركيبة المرتبطة بالمنتج غير موجودة');

  const versionId = params.formulaVersionId || product.formulaVersionId || null;
  let version: typeof formulaVersions.$inferSelect | undefined;
  if (versionId) {
    [version] = await (tx as DbExecutor)
      .select()
      .from(formulaVersions)
      .where(and(eq(formulaVersions.id, versionId), eq(formulaVersions.formulaId, formula.id)))
      .limit(1);
    // نسخة محددة صراحةً لكنها لا تتبع تركيبة المنتج — خطأ واضح بدل الرجوع الصامت.
    if (!version && params.formulaVersionId) {
      throw new ProductionError('نسخة التركيبة المختارة لا تتبع تركيبة هذا المنتج');
    }
  }
  if (!version) {
    [version] = await (tx as DbExecutor)
      .select()
      .from(formulaVersions)
      .where(eq(formulaVersions.formulaId, formula.id))
      .orderBy(desc(formulaVersions.version))
      .limit(1);
  }
  if (!version) throw new ProductionError('لا يوجد إصدار محفوظ للتركيبة');

  const unitMap = await loadUnits__productionservice(tx);
  /* currency_units.requireDensityForConversion: افتراضي المحرك إلزام الكثافة
     (لو المستخدم قفله ⇒ التحويل بين الوزن والحجم يكمل بكثافة الماء بدل الرفض) */
  const requireDensity = (await policyBoolIfSet('currency_units', 'requireDensityForConversion', tx)) !== false;
  /* عبوات التعبئة تُحسب بالقطعة — السعة (مل/جم) سِمة للعبوة لا وحدة قياس الرصيد */
  const pieceUnit =
    unitMap.values().find((u) => u.type === 'piece' && u.isBase) ||
    Array.from(unitMap.values()).find((u) => u.type === 'piece');
  const pieceUnitId = pieceUnit?.id ?? null;
  const hasPieceSpec=params.pieceSize !== undefined && params.pieceSize !== null;
  const pieceSize=hasPieceSpec ? dec(params.pieceSize) : dec(product.packageSize);
  const sizeUnitId=hasPieceSpec ? params.pieceUnitId : product.packageUnitId;
  if(hasPieceSpec && (pieceSize<=0n || !sizeUnitId || !['weight','volume'].includes(unitMap.get(sizeUnitId)?.type ?? ''))) throw new ProductionError('حدد وزن/حجم القطعة ووحدتها');
  let planned = dec(params.plannedQuantity);
  if (planned <= 0n) throw new ProductionError('الكمية المخططة يجب أن تكون أكبر من صفر');

  const baseBatchSize = dec(version.baseBatchSize);
  if (baseBatchSize <= 0n) throw new ProductionError('حجم دفعة التركيبة غير صالح');

  const formulaUnitId = version.batchUnitId || formula.batchUnitId;
  let requestedProduction: ComputedPlan['requestedProduction'];
  let batchQuantity: Dec;
  let remainder: ComputedPlan['remainder'];
  if (params.quantityUnitId) {
    const selectedUnit=unitMap.get(params.quantityUnitId);
    if (!selectedUnit || !['weight','volume'].includes(selectedUnit.type)) throw new ProductionError('اختر وحدة وزن أو حجم صالحة');
    if (!formulaUnitId) throw new ProductionError('حدد وحدة دفعة التركيبة أولًا');
    requestedProduction={quantity:toFixed(planned,6),unitId:params.quantityUnitId,symbol:selectedUnit.symbol};
    batchQuantity=convertQuantity(planned,params.quantityUnitId,formulaUnitId,unitMap,product.density,{requireDensity:true});
    if (gt(pieceSize,0) && sizeUnitId) {
      // Count pieces from the requested amount directly, not a rounded trip through the formula unit.
      const inPackageUnit=convertQuantity(planned,params.quantityUnitId,sizeUnitId,unitMap,product.density,{requireDensity:true});
      planned=hasPieceSpec ? (inPackageUnit/pieceSize)*dec(1) : div(inPackageUnit,pieceSize);
      if(hasPieceSpec) remainder={quantity:toFixed(sub(inPackageUnit,mul(planned,pieceSize)),6),unit:unitMap.get(sizeUnitId)?.symbol || ''};
      if(planned<=0n) throw new ProductionError('حجم الطلبية لا يكفي قطعة كاملة');
    } else { throw new ProductionError('حدد وزن/حجم القطعة لحساب عدد المنتجات'); }
  } else {
    batchQuantity = computeBatchQuantity({planned,packageSize:pieceSize,packageUnitId:sizeUnitId ?? null,formulaUnitId,units:unitMap,productDensity:product.density,requireDensity});
  }
  const scale = div(batchQuantity, baseBatchSize);

  const ingredientRows = await (tx as DbExecutor)
    .select()
    .from(formulaIngredients)
    .where(eq(formulaIngredients.formulaVersionId, version.id));

  const materialIds = Array.from(new Set(ingredientRows.map((r) => r.rawMaterialId)));
  const materialRows = materialIds.length
    ? await (tx as DbExecutor).select().from(rawMaterials).where(inArray(rawMaterials.id, materialIds))
    : [];
  const materialMap = new Map(materialRows.map((m) => [m.id, m]));

  // Lab wastage % (formula-pricing snapshot) inflates planned raw-material
  // requirements so quoted cost and production plan agree. Completion passes
  // applyLabWastage:false and consumes actual+wastage instead (no double count).
  let labWastagePercent = dec(0);
  if (params.applyLabWastage !== false) {
    const snapRows = await (tx as DbExecutor)
      .select({ value: settings.value, organizationId: settings.organizationId })
      .from(settings)
      .where(and(eq(settings.key, `formula-pricing:${formula.id}`),
        product.organizationId
          ? or(eq(settings.organizationId, product.organizationId), isNull(settings.organizationId))
          : isNull(settings.organizationId)));
    const snap = (snapRows.find((r) => r.organizationId === product.organizationId) ?? snapRows[0])?.value as
      | { pricing?: { wastagePercent?: unknown }; wastagePercent?: unknown }
      | undefined;
    const pct = dec(String(snap?.pricing?.wastagePercent ?? snap?.wastagePercent ?? '0'));
    if (gt(pct, 0) && pct <= dec(100)) labWastagePercent = pct;
  }
  const labWasteFactor = add(dec(1), div(labWastagePercent, dec(100)));

  const requirements: RequirementLine[] = [];
  /** العبوات المستبعدة — تُحسب تفاصيلها لعرضها وإعادة إرجاعها */
  const excludedPackaging: RequirementLine[] = [];
  /** العبوات المحجوزة لهذه الدفعة فقط — تُحجز ولا تُستهلك */
  const reservedPackaging: RequirementLine[] = [];

  for (const ing of ingredientRows) {
    const material = materialMap.get(ing.rawMaterialId);
    if (!material) continue;

    const sourceQty = mul(mul(dec(ing.quantity), scale), labWasteFactor);
    const stockUnitId = material.unitId || ing.unitId;
    let requiredQty = sourceQty;
    try {
      requiredQty = convertQuantity(
        sourceQty,
        ing.unitId || stockUnitId,
        stockUnitId,
        unitMap,
        material.density,
        { requireDensity }
      );
    } catch (error) {
      if (error instanceof UnitConversionError) {
        throw new ProductionError(
          `تعذر تحويل وحدة «${localized__productionservice(material.name)}»: ${error.message}`,
          { itemId: material.id }
        );
      }
      throw error;
    }

    const available = sub(dec(material.currentQuantity), dec(material.reservedQuantity));
    // G3: التكلفة بمتوسط التكلفة المرجّح إن توفر، وإلا سعر السوق — يوحد أساس التكلفة مع GRN.
    const avgCost = dec((material as { avgCost?: string | null }).avgCost ?? '0');
    const unitPrice = gt(avgCost, 0n) ? avgCost : dec(material.currentPrice);
    const cost = mul(requiredQty, unitPrice);
    // Pricing summary needs true mass, never assume a litre weighs a kilogram.
    let pricingGrams:Dec|undefined;
    const weightUnit=Array.from(unitMap.values()).find(unit=>unit.type==='weight');
    if(stockUnitId&&weightUnit){
      try{pricingGrams=mul(mul(convertQuantity(requiredQty,stockUnitId,weightUnit.id,unitMap,material.density,{requireDensity:true}),dec(weightUnit.conversionFactor||'1')),dec(1000));}
      catch(error){if(!(error instanceof UnitConversionError))throw error;}
    }

    requirements.push({
      pricingGrams,
      kind: 'raw_material',
      id: material.id,
      name: localized__productionservice(material.name),
      requiredQty,
      stockUnitId,
      stockUnitSymbol: stockUnitId ? unitMap.get(stockUnitId)?.symbol || '' : '',
      unitPrice,
      cost,
      available,
      sufficient: !gt(requiredQty, available),
      optional: Boolean(ing.isOptional),
      percentage: String(ing.percentage),
      sourceQty,
      sourceUnitId: ing.unitId || stockUnitId,
      surplusQty: gt(available, requiredQty) ? sub(available, requiredQty) : 0n,
      warehouseStocks: [],
      code: material.code ?? null,
      image: firstImage((material as { images?: string[] | null }).images),
      capacity: 0n,
      capacityUnitSymbol: '',
      material: null,
      dimensions: null,
    });
  }

  // التعبئة المرتبطة بالمنتج (مع استثناء ما حذفه المستخدم)
  let packagingRows: {packagingItemId:string;quantity:string}[] = await (tx as DbExecutor)
    .select()
    .from(productPackaging)
    .where(eq(productPackaging.productId, product.id));

  if(params.selectedPackagingId){
    const [selectedPackage]=await (tx as DbExecutor).select().from(packagingItems).where(eq(packagingItems.id,params.selectedPackagingId));
    if(!selectedPackage || !selectedPackage.isActive || !isContainerPackagingType(selectedPackage.type))throw new ProductionError('العبوة المختارة غير موجودة أو غير نشطة');
    // Selected container joins the full packaging BOM; it never replaces it
    // (cap/pump/label/carton linked to the product are still consumed+costed).
    packagingRows=mergeSelectedPackaging(packagingRows, selectedPackage.id);
  }

  if (packagingRows.length > 0) {
    const pkgIds = packagingRows.map((p) => p.packagingItemId);
    const pkgItems = await (tx as DbExecutor)
      .select()
      .from(packagingItems)
      .where(inArray(packagingItems.id, pkgIds));
    const pkgMap = new Map(pkgItems.map((p) => [p.id, p]));

    for (const link of packagingRows) {
      const item = pkgMap.get(link.packagingItemId);
      if (!item) continue;
      const packageRequirement=mul(planned,dec(link.quantity));
      const wholePiece=dec(1);
      // Packaging stock is counted in indivisible pieces, not volume fractions.
      const requiredQty=packageRequirement>0n ? ((packageRequirement+wholePiece-1n)/wholePiece)*wholePiece : packageRequirement;
      const available = sub(dec(item.currentQuantity), dec(item.reservedQuantity));
      const avgCost = dec((item as { avgCost?: string | null }).avgCost ?? '0');
      const unitPrice = gt(avgCost, 0n) ? avgCost : dec(item.currentPrice);
      const pkgUnitId = item.capacityUnitId;
      const line: RequirementLine = {
        kind: 'packaging',
        id: item.id,
        name: localized__productionservice(item.name),
        requiredQty,
        stockUnitId: pieceUnitId,
        stockUnitSymbol: pieceUnit?.symbol || '',
        unitPrice,
        cost: mul(requiredQty, unitPrice),
        available,
        sufficient: !gt(requiredQty, available),
        optional: false,
        sourceQty: requiredQty,
        sourceUnitId: pieceUnitId,
        surplusQty: gt(available, requiredQty) ? sub(available, requiredQty) : 0n,
        warehouseStocks: [],
        code: item.code ?? null,
        image: firstImage((item as { images?: string[] | null }).images),
        capacity: dec(item.capacity),
        capacityUnitSymbol: pkgUnitId ? unitMap.get(pkgUnitId)?.symbol || '' : '',
        material: item.material ?? null,
        dimensions: formatDimensions((item as { dimensions?: unknown }).dimensions) || null,
      };
      /* ثلاث حالات للعبوة: مستخدمة · محجوزة لهذه الدفعة · مستبعدة */
      if (excludedPackagingIds.includes(link.packagingItemId)) excludedPackaging.push(line);
      else if (reservedPackagingIds.includes(link.packagingItemId)) reservedPackaging.push(line);
      else requirements.push(line);
    }
  }

  /* الربط بالمخزن: رصيد كل صنف في كل مستودع */
  const requiredItemIds = Array.from(new Set(requirements.map((r) => r.id)));
  if (requiredItemIds.length > 0) {
    const stockRows = await (tx as DbExecutor)
      .select({
        itemId: warehouseStocks.itemId,
        quantity: warehouseStocks.quantity,
        warehouseId: warehouseStocks.warehouseId,
        warehouseName: warehouses.name,
      })
      .from(warehouseStocks)
      .leftJoin(warehouses, eq(warehouseStocks.warehouseId, warehouses.id))
      .where(inArray(warehouseStocks.itemId, requiredItemIds));

    const byItem = new Map<string, Array<{ warehouseId: string; warehouseName: string; quantity: Dec }>>();
    for (const row of stockRows) {
      const list = byItem.get(row.itemId) || [];
      list.push({
        warehouseId: row.warehouseId,
        warehouseName: localized__productionservice(row.warehouseName),
        quantity: dec(row.quantity),
      });
      byItem.set(row.itemId, list);
    }
    for (const line of requirements) {
      line.warehouseStocks = (byItem.get(line.id) || []).sort((a, b) =>
        b.quantity > a.quantity ? 1 : b.quantity < a.quantity ? -1 : 0
      );
      if(line.kind==='packaging'&&params.packagingWarehouseId){
        const stock=line.warehouseStocks.find(row=>row.warehouseId===params.packagingWarehouseId)?.quantity ?? 0n;
        line.available=stock<line.available?stock:line.available;
        line.sufficient=gte(line.available,line.requiredQty);
        line.surplusQty=gt(line.available,line.requiredQty)?sub(line.available,line.requiredQty):0n;
      }
    }
  }

  const rawMaterialsCost = requirements
    .filter((r) => r.kind === 'raw_material')
    .reduce<bigint>((s, r) => s + r.cost, 0n);
  const packagingCost = requirements
    .filter((r) => r.kind === 'packaging')
    .reduce<bigint>((s, r) => s + r.cost, 0n);
  const shortages = requirements.filter((r) => !r.optional && !r.sufficient);

  const formulaUnit = version.batchUnitId || formula.batchUnitId;
  const unitSymbol = formulaUnit ? unitMap.get(formulaUnit)?.symbol || '' : '';

  return {
    productId: product.id,
    productName: localized__productionservice(product.name),
    productImage: firstImage((product as { images?: string[] | null }).images),
    formulaId: formula.id,
    formulaVersionId: version.id,
    formulaName: localized__productionservice(formula.name),
    remainder,
    pieceSpec:hasPieceSpec && sizeUnitId ? {size:toFixed(pieceSize,6),unitId:sizeUnitId,symbol:unitMap.get(sizeUnitId)?.symbol || ''} : undefined,
    requestedProduction,
    plannedQuantity: planned,
    batchQuantity,
    baseBatchSize,
    scale,
    requirements,
    shortages,
    rawMaterialsCost,
    packagingCost,
    totalCost: add(rawMaterialsCost, packagingCost),
    unit: unitSymbol,
    pricingUnitGrams:sizeUnitId&&unitMap.get(sizeUnitId)?.type==='weight' ? toFixed(mul(dec(unitMap.get(sizeUnitId)?.conversionFactor||'1'),dec(1000)),9) : sizeUnitId&&unitMap.get(sizeUnitId)?.type==='volume'&&dec(product.density)>0n ? toFixed(mul(mul(dec(unitMap.get(sizeUnitId)?.conversionFactor||'1'),dec(product.density)),dec(1000)),9) : '0',
    selectedPackagingId:params.selectedPackagingId || null,
    labWastagePercent:toFixed(labWastagePercent,4),
    packagingWarehouseId:params.packagingWarehouseId || null,
    excludedPackagingIds,
    excludedPackaging,
    reservedPackagingIds,
    reservedPackaging,
  };
}

export async function buildBatchPlan(
  tx: DbExecutor,
  batchId: string,
  overrideQuantity?: Dec | string | number,
  options?: { applyLabWastage?: boolean }
): Promise<BatchPlan> {
  const [batch] = await (tx as DbExecutor)
    .select()
    .from(productionBatches)
    .where(eq(productionBatches.id, batchId))
    .limit(1);
  if (!batch) throw new ProductionError('أمر التصنيع غير موجود', { status: 404 });

  /* العبوات المستثناة والمحجوزة محفوظة مع الأمر — تُطبَّق في كل إعادة حساب للخطة */
  const snapshot = (batch.formulaSnapshot ?? null) as {
    selectedPackagingId?: string | null;
    packagingWarehouseId?: string | null;
    excludedPackagingIds?: unknown;
    reservedPackagingIds?: unknown;
    pieceSpec?: ComputedPlan['pieceSpec'];
  } | null;
  const excludedPackagingIds = Array.isArray(snapshot?.excludedPackagingIds)
    ? (snapshot.excludedPackagingIds as unknown[]).map((v) => String(v)).filter(Boolean)
    : [];
  const reservedPackagingIds = Array.isArray(snapshot?.reservedPackagingIds)
    ? (snapshot.reservedPackagingIds as unknown[]).map((v) => String(v)).filter(Boolean)
    : [];

  const plan = await computeProductionPlan(tx, {
    productId: batch.productId,
    plannedQuantity: overrideQuantity ?? batch.plannedQuantity,
    pieceSize:snapshot?.pieceSpec?.size,
    pieceUnitId:snapshot?.pieceSpec?.unitId,
    formulaVersionId: batch.formulaVersionId,
    selectedPackagingId:snapshot?.selectedPackagingId,
    packagingWarehouseId:snapshot?.packagingWarehouseId,
    excludedPackagingIds,
    reservedPackagingIds,
    applyLabWastage: options?.applyLabWastage,
  });

  return { ...plan, ...((batch.formulaSnapshot as Record<string,unknown> | null)?.requestedProduction ? {requestedProduction:(batch.formulaSnapshot as unknown as {requestedProduction:NonNullable<ComputedPlan['requestedProduction']>}).requestedProduction}:{}), batchId: batch.id, batchNumber: batch.batchNumber };
}

/** معاينة خطة الإنتاج قبل إنشاء أمر التصنيع — لا تحفظ أي بيانات. */
export async function previewBatchPlan(
  tx: DbExecutor,
  params: {
    productId: string;
    plannedQuantity: Dec | string | number;
    quantityUnitId?: string | null;
    pieceSize?: string | null;
    pieceUnitId?: string | null;
    formulaVersionId?: string | null;
    selectedPackagingId?: string | null;
    packagingWarehouseId?: string | null;
    excludedPackagingIds?: string[] | null;
    /** عبوات محجوزة لهذه الدفعة فقط — تُحجز ولا تُستهلك */
    reservedPackagingIds?: string[] | null;
  }
): Promise<ComputedPlan> {
  return computeProductionPlan(tx, params);
}

export function serializePlan(plan: ComputedPlan) {
  return {
    remainder:plan.remainder,
    pieceSpec:plan.pieceSpec,
    requestedProduction: plan.requestedProduction,
    pricingUnitGrams:plan.pricingUnitGrams,
    formulaId: plan.formulaId,
    formulaVersionId: plan.formulaVersionId,
    formulaName: plan.formulaName,
    productId: plan.productId,
    productName: plan.productName,
    baseBatchSize: toFixed(plan.baseBatchSize, 6),
    batchQuantity: toFixed(plan.batchQuantity, 6),
    scale: toFixed(plan.scale, 6),
    unit: plan.unit,
    /** العبوات المستثناة — تُحفظ مع الأمر فتُطبَّق في كل إعادة حساب */
    selectedPackagingId:plan.selectedPackagingId,
    labWastagePercent:plan.labWastagePercent ?? '0',
    packagingWarehouseId:plan.packagingWarehouseId,
    excludedPackagingIds: plan.excludedPackagingIds,
    /** العبوات المحجوزة — تُحفظ مع الأمر فتُطبَّق في كل إعادة حساب */
    reservedPackagingIds: plan.reservedPackagingIds,
    computedAt: new Date().toISOString(),
    requirements: plan.requirements.map((r) => ({
      kind: r.kind,
      id: r.id,
      name: r.name,
      pricingGrams:r.pricingGrams===undefined?null:toFixed(r.pricingGrams,6),
      requiredQty: toFixed(r.requiredQty, 6),
      available: toFixed(r.available, 6),
      surplusQty: toFixed(r.surplusQty, 6),
      unitPrice: toFixed(r.unitPrice, 6),
      cost: toFixed(r.cost, 6),
      optional: r.optional,
      sufficient: r.sufficient,
      unit: r.stockUnitSymbol || '',
      code: r.code,
      image: r.image,
      capacity: toFixed(r.capacity, 4),
      capacityUnit: r.capacityUnitSymbol,
      material: r.material,
      dimensions: r.dimensions,
      warehouseStocks: r.warehouseStocks.map((w) => ({
        warehouseId: w.warehouseId,
        warehouseName: w.warehouseName,
        quantity: toFixed(w.quantity, 4),
      })),
    })),
  };
}

/** يحوّل خطة الإنتاج إلى استجابة API كاملة (للمعاينة وعرض النواقص). */
export function serializePlanResponse(plan: ComputedPlan) {
  return {
    productId: plan.productId,
    productName: plan.productName,
    productImage: plan.productImage,
    remainder:plan.remainder,
    pieceSpec:plan.pieceSpec,
    requestedProduction: plan.requestedProduction,
    pricingUnitGrams:plan.pricingUnitGrams,
    formulaId: plan.formulaId,
    formulaVersionId: plan.formulaVersionId,
    formulaName: plan.formulaName,
    plannedQuantity: toFixed(plan.plannedQuantity, 4),
    batchQuantity: toFixed(plan.batchQuantity, 6),
    baseBatchSize: toFixed(plan.baseBatchSize, 6),
    scale: toFixed(plan.scale, 6),
    unit: plan.unit,
    status: derivePlanStatus(plan),
    rawMaterialsCost: toFixed(plan.rawMaterialsCost, 4),
    packagingCost: toFixed(plan.packagingCost, 4),
    totalCost: toFixed(plan.totalCost, 4),
    selectedPackagingId:plan.selectedPackagingId,
    packagingWarehouseId:plan.packagingWarehouseId,
    excludedPackagingIds: plan.excludedPackagingIds,
    reservedPackagingIds: plan.reservedPackagingIds,
    /** العبوات المستبعدة — تظهر في الواجهة بخيار الإرجاع */
    excludedPackaging: plan.excludedPackaging.map((r) => ({
      kind: r.kind,
      id: r.id,
      name: r.name,
      code: r.code,
      image: r.image,
      percentage: r.percentage,
      pricingGrams:r.pricingGrams===undefined?null:toFixed(r.pricingGrams,6),
      requiredQty: toFixed(r.requiredQty, 6),
      available: toFixed(r.available, 6),
      surplusQty: toFixed(r.surplusQty, 6),
      unitPrice: toFixed(r.unitPrice, 6),
      cost: toFixed(r.cost, 6),
      sufficient: r.sufficient,
      optional: r.optional,
      unit: r.stockUnitSymbol || '',
      capacity: toFixed(r.capacity, 4),
      capacityUnit: r.capacityUnitSymbol,
      material: r.material,
      dimensions: r.dimensions,
      warehouseStocks: r.warehouseStocks.map((w) => ({
        warehouseId: w.warehouseId,
        warehouseName: w.warehouseName,
        quantity: toFixed(w.quantity, 4),
      })),
    })),
    /** العبوات المحجوزة لهذه الدفعة — تظهر في الواجهة */
    reservedPackaging: plan.reservedPackaging.map((r) => ({
      kind: r.kind,
      id: r.id,
      name: r.name,
      code: r.code,
      image: r.image,
      percentage: r.percentage,
      pricingGrams:r.pricingGrams===undefined?null:toFixed(r.pricingGrams,6),
      requiredQty: toFixed(r.requiredQty, 6),
      available: toFixed(r.available, 6),
      surplusQty: toFixed(r.surplusQty, 6),
      unitPrice: toFixed(r.unitPrice, 6),
      cost: toFixed(r.cost, 6),
      sufficient: r.sufficient,
      optional: r.optional,
      unit: r.stockUnitSymbol || '',
      capacity: toFixed(r.capacity, 4),
      capacityUnit: r.capacityUnitSymbol,
      material: r.material,
      dimensions: r.dimensions,
      warehouseStocks: r.warehouseStocks.map((w) => ({
        warehouseId: w.warehouseId,
        warehouseName: w.warehouseName,
        quantity: toFixed(w.quantity, 4),
      })),
    })),
    requirements: plan.requirements.map((r) => ({
      kind: r.kind,
      id: r.id,
      name: r.name,
      code: r.code,
      image: r.image,
      percentage: r.percentage,
      pricingGrams:r.pricingGrams===undefined?null:toFixed(r.pricingGrams,6),
      requiredQty: toFixed(r.requiredQty, 6),
      available: toFixed(r.available, 6),
      surplusQty: toFixed(r.surplusQty, 6),
      unitPrice: toFixed(r.unitPrice, 6),
      cost: toFixed(r.cost, 6),
      sufficient: r.sufficient,
      optional: r.optional,
      unit: r.stockUnitSymbol || '',
      capacity: toFixed(r.capacity, 4),
      capacityUnit: r.capacityUnitSymbol,
      material: r.material,
      dimensions: r.dimensions,
      warehouseStocks: r.warehouseStocks.map((w) => ({
        warehouseId: w.warehouseId,
        warehouseName: w.warehouseName,
        quantity: toFixed(w.quantity, 4),
      })),
    })),
    shortages: plan.shortages.map((s) => ({
      kind: s.kind,
      id: s.id,
      name: s.name,
      code: s.code,
      image: s.image,
      requiredQty: toFixed(s.requiredQty, 6),
      available: toFixed(s.available, 6),
      shortageQty: toFixed(sub(s.requiredQty, s.available), 6),
      surplusQty: toFixed(s.surplusQty, 6),
      unitPrice: toFixed(s.unitPrice, 6),
      cost: toFixed(s.cost, 6),
      unit: s.stockUnitSymbol || '',
      warehouseStocks: s.warehouseStocks.map((w) => ({
        warehouseId: w.warehouseId,
        warehouseName: w.warehouseName,
        quantity: toFixed(w.quantity, 4),
      })),
    })),
    /** الفائض: أصناف متوفرة أكثر من المطلوب */
    surpluses: plan.requirements
      .filter((r) => gt(r.surplusQty, 0n))
      .map((r) => ({
        kind: r.kind,
        id: r.id,
        name: r.name,
        code: r.code,
        percentage: r.percentage,
      pricingGrams:r.pricingGrams===undefined?null:toFixed(r.pricingGrams,6),
      requiredQty: toFixed(r.requiredQty, 6),
        available: toFixed(r.available, 6),
        surplusQty: toFixed(r.surplusQty, 6),
        unit: r.stockUnitSymbol || '',
      })),
  };
}

export async function validateProductionPieceSpec(tx:DbExecutor,plan:ComputedPlan) {
  if(plan.pieceSpec) {
    const [target]=await tx.select().from(products).where(eq(products.id,plan.productId)).limit(1);
    if(!target?.packageUnitId || dec(target.packageSize)<=0n) throw new ProductionError('سجّل وزن/حجم القطعة في بطاقة المنتج أولًا لحماية رصيد المخزن والكاشير');
    const unitMap=await loadUnits__productionservice(tx);
    const sizeInProductUnit=convertQuantity(dec(plan.pieceSpec.size),plan.pieceSpec.unitId,target.packageUnitId,unitMap,target.density,{requireDensity:true});
    if(sizeInProductUnit!==dec(target.packageSize)) throw new ProductionError('حجم القطعة مختلف عن بطاقة المنتج؛ أنشئ صنف منتج مستقل لهذا الحجم حتى لا تختلط أحجام مختلفة في رصيد واحد');
  }
}

export interface CreateBatchParams {
  section: string;
  productId: string;
  plannedQuantity: Dec | string | number;
  quantityUnitId?: string | null;
  pieceSize?: string | null;
  pieceUnitId?: string | null;
  operatingCosts?: Partial<OperatingCosts>;
  formulaVersionId?: string | null;
  /** أصناف التعبئة المستثناة من هذه الدفعة — يحذفها المستخدم من الخطة */
  selectedPackagingId?: string | null;
    packagingWarehouseId?: string | null;
  excludedPackagingIds?: string[] | null;
  /** عبوات محجوزة لهذه الدفعة فقط — تُحجز ولا تُستهلك */
  reservedPackagingIds?: string[] | null;
  plannedStartDate?: Date | null;
  plannedEndDate?: Date | null;
  notes?: string | null;
  organizationId?: string | null;
  createdBy?: string | null;
  batchNumber: string;
  /** مستودع استهلاك الخامات (اختياري — الافتراضي: المستودع الافتراضي) */
  consumptionWarehouseId?: string | null;
  /** مستودع استلام المنتج النهائي (اختياري — الافتراضي: المستودع الافتراضي) */
  outputWarehouseId?: string | null;
}

/**
 * ينشئ أمر تصنيع جديداً: يحسب خطة BOM، يحفظها كلقطة `formulaSnapshot`،
 * ويضبط الحالة على «جاهز» أو «ناقص مواد» حسب توفر المخزون لحظة الإنشاء.
 */
export async function createBatch(tx: DbExecutor, params: CreateBatchParams) {
  const planned = dec(params.plannedQuantity);
  if (planned <= 0n) throw new ProductionError('الكمية المخططة يجب أن تكون أكبر من صفر');

  const plan = await computeProductionPlan(tx, {
    productId: params.productId,
    plannedQuantity: planned,
    quantityUnitId:params.quantityUnitId,
    pieceSize:params.pieceSize,
    pieceUnitId:params.pieceUnitId,
    formulaVersionId: params.formulaVersionId ?? null,
    selectedPackagingId:params.selectedPackagingId,
    packagingWarehouseId:params.packagingWarehouseId,
    excludedPackagingIds: params.excludedPackagingIds ?? null,
    reservedPackagingIds: params.reservedPackagingIds ?? null,
  });

  await validateProductionPieceSpec(tx,plan);

  const operatingPatch = Object.fromEntries(OPERATING_COST_FIELDS.map(([key])=>{
    const value=dec(params.operatingCosts?.[key] ?? '0');
    if(value<0n) throw new ProductionError('تكاليف التشغيل لا يمكن أن تكون سالبة');
    return [key,toFixed(value,4)];
  }));
  const estimatedTotal=OPERATING_COST_FIELDS.reduce((sum,[key])=>add(sum,dec(operatingPatch[key])),plan.totalCost);
  const status = derivePlanStatus(plan);
  const now = new Date();

  const consumptionWarehouseId = params.consumptionWarehouseId?.trim() || null;
  const outputWarehouseId = params.outputWarehouseId?.trim() || null;
  for (const whId of [consumptionWarehouseId, outputWarehouseId]) {
    if (!whId) continue;
    const [wh] = await (tx as DbExecutor)
      .select({ id: warehouses.id, isActive: warehouses.isActive })
      .from(warehouses)
      .where(eq(warehouses.id, whId))
      .limit(1);
    if (!wh) throw new ProductionError('المستودع المحدد غير موجود', { status: 404 });
    if (!wh.isActive) throw new ProductionError('المستودع المحدد غير مفعّل');
  }

  const [batch] = await (tx as DbExecutor)
    .insert(productionBatches)
    .values({
      id: uuidv4(),
      organizationId: params.organizationId ?? null,
      section: params.section,
      batchNumber: params.batchNumber,
      productId: params.productId,
      formulaVersionId: plan.formulaVersionId,
      plannedQuantity: toFixed(plan.plannedQuantity, 4),
      status,
      formulaSnapshot: serializePlan(plan),
      rawMaterialsCost: toFixed(plan.rawMaterialsCost, 4),
      packagingCost: toFixed(plan.packagingCost, 4),
      ...operatingPatch,
      totalCost: toFixed(estimatedTotal, 4),
      costPerUnit:toFixed(div(estimatedTotal,plan.plannedQuantity),4),
      plannedStartDate: params.plannedStartDate ?? undefined,
      plannedEndDate: params.plannedEndDate ?? undefined,
      consumptionWarehouseId,
      outputWarehouseId,
      notes: params.notes ?? undefined,
      createdBy: params.createdBy ?? null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  return {
    batch,
    plan: { ...plan, batchId: batch.id, batchNumber: batch.batchNumber } as BatchPlan,
    status,
  };
}

/** يبدأ التصنيع: يفحص النواقص ثم يحجز كل المكونات */
export async function startBatch(tx: DbExecutor, batchId: string, packagingDeclaration?: { confirmed: boolean; note: string }) {
  const [batch] = await (tx as DbExecutor)
    .select()
    .from(productionBatches)
    .where(eq(productionBatches.id, batchId))
    .for('update')
    .limit(1);
  if (!batch) throw new ProductionError('أمر التصنيع غير موجود', { status: 404 });
  if (batch.status === 'completed') throw new ProductionError('أمر التصنيع مكتمل بالفعل');
  if (batch.status === 'cancelled') throw new ProductionError('أمر التصنيع ملغي');
  if (batch.reservationStatus === 'reserved') {
    return { alreadyReserved: true, plan: await buildBatchPlan(tx, batchId) };
  }

  const plan = await buildBatchPlan(tx, batchId);
  if(!batch.consumptionWarehouseId || !batch.outputWarehouseId)throw new ProductionError('حدد مخزن استهلاك الخامات ومخزن استلام المنتج قبل بدء التصنيع');
  for(const line of plan.requirements) {
    if(line.optional && !line.sufficient)continue;
    const [stock]=await tx.select().from(warehouseStocks).where(and(eq(warehouseStocks.warehouseId,line.kind==='packaging'?(plan.packagingWarehouseId||batch.consumptionWarehouseId):batch.consumptionWarehouseId),eq(warehouseStocks.itemType,line.kind),eq(warehouseStocks.itemId,line.id))).for('update').limit(1);
    if(dec(stock?.quantity)<line.requiredQty)throw new ProductionError(`رصيد «${line.name}» في مخزن التصنيع المختار غير كافٍ؛ سجّل التوريد أو التحويل المخزني أولًا`);
  }
  const packagingShortages = plan.shortages.filter(line => line.kind === 'packaging');
  const acknowledged = packagingDeclaration?.confirmed === true && packagingDeclaration.note.trim().length >= 5;
  if (packagingDeclaration?.confirmed && !acknowledged) throw new ProductionError('اكتب سبب الإقرار بتوفر العبوات (خمسة أحرف على الأقل)');
  const blockingShortages = plan.shortages;
  if (blockingShortages.length > 0) {
    throw new ProductionError('لا يمكن بدء التصنيع — توجد نواقص في المخزون', {
      shortages: blockingShortages.map((s) => ({
        id: s.id,
        kind: s.kind,
        name: s.name,
        required: toFixed(s.requiredQty, 4),
        available: toFixed(s.available, 4),
        shortage: toFixed(sub(s.requiredQty, s.available), 4),
      })),
    });
  }

  for (const line of plan.requirements) {
    if (line.optional && !line.sufficient) continue;
    if (acknowledged && line.kind === 'packaging' && !line.sufficient) continue;
    await reserveStock(tx, {
      itemType: line.kind,
      itemId: line.id,
      quantity: line.requiredQty,
      referenceType: 'production_batch',
      referenceId: batchId,
      organizationId: batch.organizationId,
      /* حجز اللوتات FEFO من مخزن الاستهلاك نفسه لا من كل المستودعات */
      warehouseId: line.kind==='packaging'?(plan.packagingWarehouseId||batch.consumptionWarehouseId):batch.consumptionWarehouseId,
    });
  }

  /* العبوات المحجوزة لهذه الدفعة فقط — تُحجز فلا يأخذها أمر آخر، ولا تُستهلك */
  for (const line of plan.reservedPackaging) {
    if (acknowledged && !line.sufficient) continue;
    await reserveStock(tx, {
      itemType: 'packaging',
      itemId: line.id,
      quantity: line.requiredQty,
      referenceType: 'production_batch',
      referenceId: batchId,
      organizationId: batch.organizationId,
      warehouseId: plan.packagingWarehouseId||batch.consumptionWarehouseId,
    });
  }

  const now = new Date();
  const [updated] = await (tx as DbExecutor)
    .update(productionBatches)
    .set({
      status: 'in_progress',
      reservationStatus: 'reserved',
      /* بدء التصنيع يفتح مرحلة الخلطة تحت التشغيل (WIP) ما لم تكن متقدمة */
      wipStage: isWipStage(batch.wipStage) && batch.wipStage !== 'finished' ? batch.wipStage : 'bulk',
      formulaVersionId: plan.formulaVersionId,
      actualStartDate: batch.actualStartDate || now,
      formulaSnapshot: {
        ...serializePlan(plan),
        ...(acknowledged && packagingShortages.length > 0 ? { packagingDeclaration: {
          confirmed: true, note: packagingDeclaration!.note.trim(), at: new Date().toISOString(),
          items: packagingShortages.map(line=>({id:line.id,name:line.name,required:toFixed(line.requiredQty,6),available:toFixed(line.available,6)})),
          pendingInventoryReceipt: true,
        }} : {}),
      },
      rawMaterialsCost: toFixed(plan.rawMaterialsCost, 4),
      packagingCost: toFixed(plan.packagingCost, 4),
      totalCost: toFixed(plan.totalCost, 4),
      updatedAt: now,
    })
    .where(eq(productionBatches.id, batchId))
    .returning();

  return { alreadyReserved: false, plan, batch: updated };
}

/** رقم COA واحد لدفعة واحدة داخل المنظمة — تكراره يخلط شهادات دفعتين. */
export async function assertCoaNumberAvailable(
  tx: DbExecutor,
  batchId: string,
  organizationId: string | null | undefined,
  coaNumber: string
) {
  const rows = await (tx as DbExecutor)
    .select({ id: productionBatches.id, batchNumber: productionBatches.batchNumber, organizationId: productionBatches.organizationId, coaNumber: productionBatches.coaNumber })
    .from(productionBatches)
    .where(sql`lower(trim(${productionBatches.coaNumber})) = ${coaNumber.toLowerCase()}`)
    .limit(20);
  const clash = rows.find(
    (row) =>
      row.id !== batchId &&
      (row.organizationId ?? null) === (organizationId ?? null) &&
      String(row.coaNumber ?? '').trim().toLowerCase() === coaNumber.toLowerCase()
  );
  if (clash) {
    throw new ProductionError(`رقم شهادة التحليل COA مستخدم بالفعل في أمر التصنيع ${clash.batchNumber}`, { status: 422 });
  }
}

export interface CompleteBatchParams {
  actualQuantity?: Dec | string | number;
  wastage?: Dec | string | number;
  wastageReason?: string;
  qualityNotes?: string;
  /** نتيجة فحص الجودة: passed | conditional | failed (failed تمنع الاستلام) */
  qualityResult?: QualityResult | string | null;
  coaNumber?: string | null;
  qualityCheckedBy?: string | null;
  /** كمية الخلطة قبل التعبئة بوحدات المنتج */
  bulkQuantity?: Dec | string | number | null;
  /**
   * الاستهلاك الفعلي لكل صنف بوحدة مخزونه. السطر الغائب = الفعلي هو
   * المخطط؛ الانحراف يُسجَّل على سطر الاستهلاك وعلى الدفعة.
   */
  actualConsumption?: ActualConsumptionInput[] | null;
  laborCost?: Dec | string | number;
  electricityCost?: Dec | string | number;
  waterCost?: Dec | string | number;
  transportCost?: Dec | string | number;
  overheadCost?: Dec | string | number;
  otherCosts?: Dec | string | number;
}

/** يكمل التصنيع: يستهلك الخامات والتعبئة مرة واحدة، ويضيف المنتج النهائي */
export async function completeBatch(tx: DbExecutor, batchId: string, params: CompleteBatchParams = {}) {
  const [batch] = await (tx as DbExecutor)
    .select()
    .from(productionBatches)
    .where(eq(productionBatches.id, batchId))
    .for('update')
    .limit(1);
  if (!batch) throw new ProductionError('أمر التصنيع غير موجود', { status: 404 });
  if (batch.status === 'completed') throw new ProductionError('تم إكمال أمر التصنيع بالفعل — لا يمكن استهلاك المواد مرتين');
  if (batch.status === 'cancelled') throw new ProductionError('أمر التصنيع ملغي');
  /* لا إتمام من مسودة/جاهز/متوقف: الاستلام يمر ببدء فعلي وحجز، والمتوقف يُستأنف أولًا */
  if (!canCompleteFromStatus(batch.status)) {
    throw new ProductionError(
      batch.status === 'paused'
        ? 'استأنف التصنيع أولًا قبل اعتماد الدفعة وإتمامها'
        : 'ابدأ التصنيع أولًا قبل اعتماد الدفعة وإتمامها'
    );
  }

  /* permissions_workflow.requireQcBeforeFgReceipt: لا استلام للمنتج النهائي بدون اعتماد جودة.
     المستخدم يقدر يقفل الإعداد من التحكم المركزي فيمرّ الاستلام عادي —
     إلا نتيجة «غير مطابقة» فتمنع الاستلام دائمًا. */
  const requireQc = (await policyBoolIfSet('permissions_workflow', 'requireQcBeforeFgReceipt', tx)) !== false;
  const qualityNotes = String(params.qualityNotes ?? batch.qualityNotes ?? '').trim();
  const qualityResult = normalizeQualityResult(params.qualityResult ?? batch.qualityResult);
  if (params.qualityResult !== undefined && params.qualityResult !== null && params.qualityResult !== '' && !qualityResult) {
    throw new ProductionError('نتيجة فحص الجودة غير صالحة', { status: 422 });
  }
  let coaNumber: string | null;
  try {
    coaNumber = normalizeCoaNumber(params.coaNumber ?? batch.coaNumber);
  } catch (error) {
    throw new ProductionError(error instanceof Error ? error.message : 'رقم شهادة التحليل COA غير صالح', { status: 422 });
  }
  const gate = qualityGate({ requireQc, qualityResult, qualityNotes, coaNumber });
  if (!gate.allowed) throw new ProductionError(gate.reason!, { status: 422 });
  if (coaNumber) await assertCoaNumberAvailable(tx, batchId, batch.organizationId, coaNumber);
  const bulkQuantity = params.bulkQuantity === undefined || params.bulkQuantity === null
    ? dec(batch.bulkQuantity)
    : dec(params.bulkQuantity);
  if (bulkQuantity < 0n) throw new ProductionError('كمية الخلطة لا يمكن أن تكون سالبة');
  let actualConsumption: Map<string, Dec>;
  try {
    actualConsumption = parseActualConsumption(params.actualConsumption);
  } catch (error) {
    throw new ProductionError(error instanceof Error ? error.message : 'الاستهلاك الفعلي غير صالح', { status: 422 });
  }

  const actualQuantity = dec(params.actualQuantity ?? batch.actualQuantity);
  if (actualQuantity <= 0n) throw new ProductionError('الكمية الفعلية يجب أن تكون أكبر من صفر');
  if((batch.formulaSnapshot as {pieceSpec?:unknown}|null)?.pieceSpec && actualQuantity%dec(1)!==0n)throw new ProductionError('سجّل عددًا صحيحًا من القطع المكتملة؛ الباقي غير المعبأ ليس منتجًا قابلًا للبيع');

  // نحرّر أي حجوزات سابقة أولاً حتى لا تُحسب مرتين، ثم نستهلك الكمية الفعلية مرة واحدة.
  const reservationActive = batch.reservationStatus === 'reserved';
  if (reservationActive) {
    await releaseReservations(tx, 'production_batch', batchId);
  }

  const wastageQty = dec(params.wastage ?? batch.wastage);
  if (wastageQty < 0n) throw new ProductionError('الهالك لا يمكن أن يكون سالبًا');
  // Consume materials+packaging for good units AND wasted units; only good
  // units enter finished stock, so unit cost carries the waste.
  const plan = await buildBatchPlan(tx, batchId, consumptionQuantity(actualQuantity, wastageQty), { applyLabWastage: false });

  /* الاستهلاك الفعلي: كل سطر يجب أن يقابل مكوّنًا في الخطة، ولا يتجاوز المتاح.
     النقص يُحسب على الكمية الفعلية لا المخططة: استهلاك فعلي أقل من المخطط
     يكفيه رصيد لا يكفي المخطط، والعكس يمنعه المتاح. */
  const planKeys = new Set(plan.requirements.map((line) => `${line.kind}:${line.id}`));
  for (const key of actualConsumption.keys()) {
    if (!planKeys.has(key)) throw new ProductionError('الاستهلاك الفعلي يحتوي صنفًا ليس من مكونات هذه الدفعة', { status: 422 });
  }
  const effectiveShortages = plan.requirements.flatMap((line) => {
    const actual = actualConsumption.get(`${line.kind}:${line.id}`);
    if (line.optional && !line.sufficient && actual === undefined) return [];
    const effectiveQty = actual ?? line.requiredQty;
    return effectiveQty > line.available ? [{ line, effectiveQty }] : [];
  });
  if (effectiveShortages.length > 0) {
    throw new ProductionError('لا يمكن إكمال التصنيع — الاستهلاك الفعلي أكبر من الرصيد المتاح؛ سجّل التوريد أو التحويل أولًا', {
      shortages: effectiveShortages.map(({ line, effectiveQty }) => ({
        id: line.id,
        kind: line.kind,
        name: line.name,
        required: toFixed(effectiveQty, 4),
        available: toFixed(line.available, 4),
        shortage: toFixed(sub(effectiveQty, line.available), 4),
      })),
    });
  }

  const now = new Date();
  const consumed: Array<{ kind: string; id: string; qty: string; cost: string; plannedQty: string; varianceQty: string; varianceCost: string; lotAllocations: Array<{ lotId: string; lotNumber: string | null; expiryDate: string | null; quantity: string }>; lotShortage: string }> = [];
  const varianceLines: ReturnType<typeof consumptionVariance>[] = [];
  let actualRawCost = 0n;
  let actualPackagingCost = 0n;

  for (const line of plan.requirements) {
    const actualOverride = actualConsumption.get(`${line.kind}:${line.id}`);
    if (line.optional && !line.sufficient && actualOverride === undefined) continue;
    const actualQty = actualOverride ?? line.requiredQty;
    const variance = consumptionVariance(line.requiredQty, actualQty, line.unitPrice);
    varianceLines.push(variance);
    if (line.kind === 'raw_material') actualRawCost = add(actualRawCost, variance.actualCost);
    else actualPackagingCost = add(actualPackagingCost, variance.actualCost);
    /* الاستهلاك يصرف اللوتات FEFO (الأقرب انتهاءً أولاً) داخل moveStock */
    const consumedMove = await moveProductionStock(tx, {
      itemType: line.kind,
      itemId: line.id,
      delta: -actualQty,
      movementType: 'production_consumption',
      referenceType: 'production_batch',
      referenceId: batchId,
      warehouseId: line.kind==='packaging'?(plan.packagingWarehouseId||batch.consumptionWarehouseId||null):(batch.consumptionWarehouseId||null),
      organizationId: batch.organizationId,
      notes: `استهلاك أمر تصنيع ${batch.batchNumber}`,
    });
    consumed.push({
      kind: line.kind,
      id: line.id,
      qty: toFixed(actualQty, 6),
      cost: toFixed(variance.actualCost, 6),
      plannedQty: toFixed(line.requiredQty, 6),
      varianceQty: toFixed(variance.varianceQty, 6),
      varianceCost: toFixed(variance.varianceCost, 6),
      lotAllocations: consumedMove.lotAllocations.map((a) => ({
        lotId: a.lotId, lotNumber: a.lotNumber, expiryDate: a.expiryDate, quantity: toFixed(a.take, 4),
      })),
      lotShortage: toFixed(consumedMove.lotShortage, 4),
    });

    if (line.kind === 'raw_material') {
      await (tx as DbExecutor).insert(productionConsumption).values({
        id: uuidv4(),
        batchId,
        rawMaterialId: line.id,
        /* المخطط والفعلي بوحدة المخزون نفسها (unitId) حتى يصح الانحراف */
        plannedQuantity: toFixed(line.requiredQty, 6),
        actualQuantity: toFixed(actualQty, 6),
        varianceQuantity: toFixed(variance.varianceQty, 6),
        varianceCost: toFixed(variance.varianceCost, 4),
        unitId: line.stockUnitId,
        priceAtTime: toFixed(line.unitPrice, 6),
        totalCost: toFixed(variance.actualCost, 4),
      });
    } else {
      await (tx as DbExecutor).insert(productionPackagingConsumption).values({
        id: uuidv4(),
        batchId,
        packagingItemId: line.id,
        quantity: toFixed(actualQty, 4),
        plannedQuantity: toFixed(line.requiredQty, 4),
        actualQuantity: toFixed(actualQty, 4),
        varianceQuantity: toFixed(variance.varianceQty, 4),
        varianceCost: toFixed(variance.varianceCost, 4),
        priceAtTime: toFixed(line.unitPrice, 4),
        totalCost: toFixed(variance.actualCost, 4),
      });
    }
  }

  // إضافة المنتج النهائي للمخزون
  const [product] = await (tx as DbExecutor)
    .select()
    .from(products)
    .where(eq(products.id, batch.productId))
    .limit(1);
  if (!product) throw new ProductionError('المنتج النهائي غير موجود');

  for(const [key] of OPERATING_COST_FIELDS) {
    if(dec(params[key] ?? batch[key])<0n) throw new ProductionError('تكاليف التشغيل لا يمكن أن تكون سالبة');
  }
  const labor = dec(params.laborCost ?? batch.laborCost);
  const electricity = dec(params.electricityCost ?? batch.electricityCost);
  const water = dec(params.waterCost ?? batch.waterCost);
  const transport = dec(params.transportCost ?? batch.transportCost);
  const overhead = dec(params.overheadCost ?? batch.overheadCost);
  const other = dec(params.otherCosts ?? batch.otherCosts);

  /* التكلفة من الاستهلاك الفعلي المسجل، لا من خطة تشمل أصنافًا اختيارية لم تُستهلك */
  const varianceSummary = summarizeVariance(varianceLines);
  const totalCost = add(
    actualRawCost,
    actualPackagingCost,
    labor,
    electricity,
    water,
    transport,
    overhead,
    other
  );
  const costPerUnit = div(totalCost, actualQuantity);

  const outputMove = await moveProductionStock(tx, {
    itemType: 'product',
    itemId: batch.productId,
    delta: actualQuantity,
    movementType: 'production_output',
    referenceType: 'production_batch',
    referenceId: batchId,
    warehouseId: batch.outputWarehouseId || null,
    organizationId: batch.organizationId,
    unitId: product.unitId || null,
    notes: `إنتاج دفعة ${batch.batchNumber}`,
    /* المنتج النهائي يدخل لوتاً برقم الدفعة؛ الصلاحية = التصنيع + shelf_life_days */
    lot: {
      lotNumber: batch.batchNumber,
      manufactureDate: now,
      unitCost: costPerUnit,
      sourceType: 'production_batch',
      sourceId: batchId,
      section: batch.section ?? null,
    },
  });

  const [updated] = await (tx as DbExecutor)
    .update(productionBatches)
    .set({
      status: 'completed',
      wipStage: 'finished',
      bulkQuantity: bulkQuantity > 0n ? toFixed(bulkQuantity, 4) : batch.bulkQuantity,
      actualQuantity: toFixed(actualQuantity, 4),
      wastage: toFixed(dec(params.wastage ?? batch.wastage), 4),
      wastageReason: params.wastageReason ?? batch.wastageReason,
      qualityNotes: params.qualityNotes ?? batch.qualityNotes,
      qualityResult,
      coaNumber,
      qualityCheckedBy: params.qualityCheckedBy?.trim() || batch.qualityCheckedBy,
      qualityCheckedAt: qualityResult || qualityNotes || coaNumber ? now : batch.qualityCheckedAt,
      consumptionVarianceCost: toFixed(varianceSummary.varianceCost, 4),
      actualEndDate: now,
      rawMaterialsCost: toFixed(actualRawCost, 4),
      packagingCost: toFixed(actualPackagingCost, 4),
      laborCost: toFixed(labor, 4),
      electricityCost: toFixed(electricity, 4),
      waterCost: toFixed(water, 4),
      transportCost: toFixed(transport, 4),
      overheadCost: toFixed(overhead, 4),
      otherCosts: toFixed(other, 4),
      totalCost: toFixed(totalCost, 4),
      costPerUnit: toFixed(costPerUnit, 4),
      reservationStatus: 'consumed',
      formulaSnapshot: {...serializePlan(plan), lotConsumption: consumed, outputLotId: outputMove.lotId,
        quality: { result: qualityResult, coaNumber, checkedBy: params.qualityCheckedBy?.trim() || batch.qualityCheckedBy, checkedAt: (qualityResult || qualityNotes || coaNumber ? now : batch.qualityCheckedAt)?.toISOString?.() ?? null, notes: qualityNotes || null },
        consumptionVariance: { plannedCost: toFixed(varianceSummary.plannedCost, 4), actualCost: toFixed(varianceSummary.actualCost, 4), varianceCost: toFixed(varianceSummary.varianceCost, 4), variancePercent: varianceSummary.variancePercent === null ? null : toFixed(varianceSummary.variancePercent, 4), deviatingLines: varianceSummary.deviatingLines },
        bulkYield: (() => { const y = bulkYield(bulkQuantity > 0n ? bulkQuantity : dec(batch.bulkQuantity), actualQuantity, wastageQty); return { bulkQuantity: toFixed(y.bulkQuantity, 4), outputQuantity: toFixed(y.outputQuantity, 4), varianceQty: toFixed(y.varianceQty, 4), yieldPercent: y.yieldPercent === null ? null : toFixed(y.yieldPercent, 4) }; })(), ...((batch.formulaSnapshot as Record<string,unknown> | null)?.packagingDeclaration ? {
        packagingDeclaration: {...((batch.formulaSnapshot as Record<string,unknown>).packagingDeclaration as Record<string,unknown>), pendingInventoryReceipt:false},
      }: {})},
      updatedAt: now,
    })
    .where(eq(productionBatches.id, batchId))
    .returning();

  if (gt(costPerUnit, 0)) {
    const newAvgCost = productAvgAfterOutput(
      dec(product.currentQuantity),
      cogsUnitCost(product),
      actualQuantity,
      costPerUnit
    );
    await (tx as DbExecutor)
      .update(products)
      .set({
        productionCost: toFixed(costPerUnit, 4),
        avgCost: toFixed(newAvgCost, 6),
        productType:'manufactured',
        sourceBatchId: batchId,
        updatedAt: now,
      })
      .where(eq(products.id, batch.productId));
  }

  return {
    batch: updated,
    plan,
    totalCost,
    costPerUnit,
    consumed,
    outputLotId: outputMove.lotId,
    bulkYield: (() => { const y = bulkYield(bulkQuantity > 0n ? bulkQuantity : dec(batch.bulkQuantity), actualQuantity, wastageQty); return { bulkQuantity: toFixed(y.bulkQuantity, 4), outputQuantity: toFixed(y.outputQuantity, 4), varianceQty: toFixed(y.varianceQty, 4), yieldPercent: y.yieldPercent === null ? null : toFixed(y.yieldPercent, 4) }; })(),
    variance: {
      plannedCost: toFixed(varianceSummary.plannedCost, 4),
      actualCost: toFixed(varianceSummary.actualCost, 4),
      varianceCost: toFixed(varianceSummary.varianceCost, 4),
      variancePercent: varianceSummary.variancePercent === null ? null : toFixed(varianceSummary.variancePercent, 4),
      deviatingLines: varianceSummary.deviatingLines,
    },
  };
}

/**
 * ينقل أمرًا جاريًا بين مراحل المنتج تحت التشغيل (خلطة ← تعبئة ← فحص جودة)
 * دون أي حركة مخزون. مرحلة فحص الجودة تضبط الحالة quality_check، والرجوع
 * منها يعيد الحالة in_progress. «منتج نهائي» عبر إتمام التصنيع فقط.
 */
export async function advanceWipStage(
  tx: DbExecutor,
  batchId: string,
  stage: WipStage | string,
  options: { bulkQuantity?: Dec | string | number | null } = {}
) {
  if (!isWipStage(stage)) throw new ProductionError('مرحلة التصنيع غير صالحة', { status: 422 });
  const [batch] = await (tx as DbExecutor)
    .select()
    .from(productionBatches)
    .where(eq(productionBatches.id, batchId))
    .for('update')
    .limit(1);
  if (!batch) throw new ProductionError('أمر التصنيع غير موجود', { status: 404 });
  if (batch.status === 'completed' || batch.status === 'cancelled') {
    throw new ProductionError('لا يمكن تغيير مرحلة أمر مغلق');
  }
  if (!['in_progress', 'paused', 'quality_check'].includes(batch.status)) {
    throw new ProductionError('ابدأ التصنيع أولًا قبل نقل الأمر بين مراحل التشغيل');
  }
  const from = isWipStage(batch.wipStage) ? batch.wipStage : wipStageForStatus(batch.status);
  if (stage === from) return batch;
  if (!canAdvanceWipStage(from, stage)) {
    throw new ProductionError(
      stage === 'finished'
        ? 'الوصول للمنتج النهائي يكون بإتمام التصنيع واعتماد الجودة، لا بنقل المرحلة يدويًا'
        : 'نقل المرحلة يكون خطوة واحدة للأمام أو للخلف لإعادة المعالجة'
    );
  }
  const bulkQuantity = options.bulkQuantity === undefined || options.bulkQuantity === null
    ? batch.bulkQuantity
    : toFixed(dec(options.bulkQuantity), 4);
  if (dec(bulkQuantity) < 0n) throw new ProductionError('كمية الخلطة لا يمكن أن تكون سالبة');
  /* التعبئة تبدأ من خلطة مقاسة: بلا كمية خلطة لا عائد ولا متابعة WIP */
  if (from === 'bulk' && stage === 'filling' && dec(bulkQuantity) <= 0n) {
    throw new ProductionError('سجّل كمية الخلطة قبل التعبئة أولًا من لوحة التنفيذ والجودة', { status: 422 });
  }
  const [updated] = await (tx as DbExecutor)
    .update(productionBatches)
    .set({
      wipStage: stage,
      bulkQuantity,
      status: statusForWipStage(stage, batch.status),
      updatedAt: new Date(),
    })
    .where(eq(productionBatches.id, batchId))
    .returning();
  return updated;
}

export async function cancelBatch(tx: DbExecutor, batchId: string) {
  const [batch] = await (tx as DbExecutor)
    .select()
    .from(productionBatches)
    .where(eq(productionBatches.id, batchId))
    .for('update')
    .limit(1);
  if (!batch) throw new ProductionError('أمر التصنيع غير موجود', { status: 404 });
  if (batch.status === 'completed') {
    throw new ProductionError('لا يمكن إلغاء أمر مكتمل لأن مواده تم استهلاكها بالفعل');
  }
  if (batch.status === 'cancelled') return batch;

  await releaseReservations(tx, 'production_batch', batchId);
  const [updated] = await (tx as DbExecutor)
    .update(productionBatches)
    .set({ status: 'cancelled', reservationStatus: 'released', updatedAt: new Date() })
    .where(eq(productionBatches.id, batchId))
    .returning();
  return updated;
}

/** يوقف أمر تصنيع قيد التنفيذ مع الإبقاء على الحجوزات (متوقف). */
export async function pauseBatch(tx: DbExecutor, batchId: string) {
  const [batch] = await (tx as DbExecutor)
    .select()
    .from(productionBatches)
    .where(eq(productionBatches.id, batchId))
    .for('update')
    .limit(1);
  if (!batch) throw new ProductionError('أمر التصنيع غير موجود', { status: 404 });
  if (!['in_progress', 'quality_check'].includes(batch.status)) {
    throw new ProductionError('يمكن إيقاف الأوامر قيد التنفيذ أو فحص الجودة فقط');
  }
  const [updated] = await (tx as DbExecutor)
    .update(productionBatches)
    .set({ status: 'paused', updatedAt: new Date() })
    .where(eq(productionBatches.id, batchId))
    .returning();
  return updated;
}

/** يستأنف أمر تصنيع متوقف. */
export async function resumeBatch(tx: DbExecutor, batchId: string) {
  const [batch] = await (tx as DbExecutor)
    .select()
    .from(productionBatches)
    .where(eq(productionBatches.id, batchId))
    .for('update')
    .limit(1);
  if (!batch) throw new ProductionError('أمر التصنيع غير موجود', { status: 404 });
  if (batch.status !== 'paused') {
    throw new ProductionError('يمكن استئناف الأوامر المتوقفة فقط');
  }
  const [updated] = await (tx as DbExecutor)
    .update(productionBatches)
    .set({
      status: resumeStatusForWipStage(isWipStage(batch.wipStage) ? batch.wipStage : wipStageForStatus(batch.status)),
      updatedAt: new Date(),
    })
    .where(eq(productionBatches.id, batchId))
    .returning();
  return updated;
}


/** Permanent removal is reserved for untouched drafts, with no inventory history. */
export async function deleteUntouchedDraft(tx: DbExecutor, batchId: string) {
 const [batch]=await tx.select().from(productionBatches).where(eq(productionBatches.id,batchId)).for('update').limit(1);
 if(!batch)throw new ProductionError('الطلبية غير موجودة',{status:404});
 if(batch.status!=='draft'||batch.actualStartDate||batch.actualEndDate||batch.formulaSnapshot||Number(batch.actualQuantity||0)>0||!['none',null].includes(batch.reservationStatus))throw new ProductionError('الحذف متاح للمسودة التي لم يبدأ تنفيذها فقط؛ استخدم إلغاء الطلبية للحفاظ على سجلها');
 const [raw,packaging,movements,reservations]=await Promise.all([
  tx.select({id:productionConsumption.id}).from(productionConsumption).where(eq(productionConsumption.batchId,batchId)).limit(1),
  tx.select({id:productionPackagingConsumption.id}).from(productionPackagingConsumption).where(eq(productionPackagingConsumption.batchId,batchId)).limit(1),
  tx.select({id:inventoryMovements.id}).from(inventoryMovements).where(eq(inventoryMovements.referenceId,batchId)).limit(1),
  tx.select({id:stockReservations.id}).from(stockReservations).where(eq(stockReservations.referenceId,batchId)).limit(1),
 ]);
 if(raw.length||packaging.length||movements.length||reservations.length)throw new ProductionError('للطلبية ارتباطات مخزنية؛ لا يمكن حذف سجلها نهائيًا');
 await tx.delete(productionBatches).where(eq(productionBatches.id,batchId));
 return batch;
}

/* ═════════ src/lib/purchasing-service.ts (مدمج) ═════════ */
/**
 * خدمة المشتريات والاستلام — أوامر الشراء، الاستلام (GRN)، تحديث المخزون
 * وسجل الأسعار ومتوسط التكلفة، حساب المورد ومدفوعاته. كل الحركات في معاملة واحدة.
 */













export type PurchaseItemType = 'raw_material' | 'packaging' | 'product';

export class PurchaseError extends Error {
  status = 400;
  details?: unknown;
  constructor(message: string, details?: unknown) {
    super(message);
    this.name = 'PurchaseError';
    this.details = details;
    // بعض الاستدعاءات تمرّر { status: 404 } كتفاصيل — نرفع الحالة الصحيحة للاستجابة.
    if (details && typeof details === 'object' && 'status' in details) {
      const status = Number((details as { status?: unknown }).status);
      if (Number.isInteger(status) && status >= 400 && status <= 599) this.status = status;
    }
  }
}

const ITEM_LABELS: Record<PurchaseItemType, string> = {
  raw_material: 'المادة الخام',
  packaging: 'صنف التعبئة',
  product: 'المنتج',
};

function normalizeItemType(value: unknown): PurchaseItemType {
  if (value === 'raw_material' || value === 'packaging' || value === 'product') return value;
  throw new PurchaseError('نوع الصنف غير معروف (raw_material / packaging / product)');
}

function localizedName__purchasingservice(name: unknown): string {
  if (!name) return 'بدون اسم';
  if (typeof name === 'string') return name;
  if (typeof name === 'object') {
    const n = name as { ar?: string; en?: string };
    return n.ar || n.en || 'بدون اسم';
  }
  return 'بدون اسم';
}

async function loadItem(tx: DbExecutor, itemType: PurchaseItemType, itemId: string) {
  if (itemType === 'raw_material') {
    const [row] = await (tx as DbExecutor)
      .select()
      .from(rawMaterials)
      .where(eq(rawMaterials.id, itemId))
      .limit(1);
    return row ?? null;
  }
  if (itemType === 'packaging') {
    const [row] = await (tx as DbExecutor)
      .select()
      .from(packagingItems)
      .where(eq(packagingItems.id, itemId))
      .limit(1);
    return row ?? null;
  }
  const [row] = await (tx as DbExecutor)
    .select()
    .from(products)
    .where(eq(products.id, itemId))
    .limit(1);
  return row ?? null;
}

/** المتوسط المرجّح المتحرك: (كمية قديمة×تكلفة قديمة + كمية واردة×سعر) ÷ الإجمالي */
function movingAverage(oldQty: Dec, oldAvg: Dec, inQty: Dec, inPrice: Dec): Dec {
  return movingAverageCost(oldQty, oldAvg, inQty, inPrice);
}

/* ============================================================
   أوامر الشراء
   ============================================================ */

export interface PurchaseLineInput {
  itemType: PurchaseItemType | string;
  itemId: string;
  unitId?: string | null;
  quantity: string | number;
  unitPrice: string | number;
  discountAmount?: string | number;
  notes?: string | null;
}

export interface CreatePurchaseOrderParams {
  supplierId: string;
  section?: string | null;
  orderDate?: string | null;
  expectedDate?: string | null;
  discountAmount?: string | number;
  taxAmount?: string | number;
  /** شحن/جمارك بعملة الأمر — landed cost يدخل متوسط التكلفة عند الاستلام */
  shippingAmount?: string | number;
  customsAmount?: string | number;
  notes?: string | null;
  organizationId?: string | null;
  createdBy?: string | null;
  /** رقم الأمر — اتركه فارغًا (أو لا تُرسله) للترقيم التلقائي PO-YYYY-NNNN */
  poNumber?: string | null;
  // Phase 1d: عملة العملية (اختيارية — الافتراضي من جدول isDefault، ولا تخمين EGP مسبق إن غاب الأساس).
  currencyCode?: string | null;
  lines: PurchaseLineInput[];
}

/**
 * Phase 1d: تثبيت عملة العملية + سعر الصرف وقت الإنشاء (لا إعادة تقييم لاحقًا).
 * تحقق من وجود العملة ونشاطها وسعرها — مرفوض عند التثبيت المخالف. لا تحويل صامت.
 */
export async function loadPinnedCurrency(tx: DbExecutor, requested?: string | null) {
  const rows = await (tx as DbExecutor).select().from(currencies);
  const norm = (c?: string | null) => String(c || '').trim().toUpperCase();
  const baseRow = rows.find((r) => r.isDefault) || rows.find((r) => norm(r.code) === DEFAULT_CURRENCY_CODE);
  const base = baseRow ? norm(baseRow.code) : DEFAULT_CURRENCY_CODE;
  const code = norm(requested) || base;
  const row = rows.find((r) => norm(r.code) === code);
  if (!requested && !row) return { currency_code: code, base_currency_code: base, exchange_rate: null as string | null };
  if (!row) throw new PurchaseError(`عملة غير موجودة: ${code}`, { status: 400 });
  if (!row.isActive) throw new PurchaseError(`عملة غير نشطة: ${code}`, { status: 400 });
  const rate = String((row as { rate?: unknown }).rate ?? '1');
  if (!Number.isFinite(Number(rate)) || Number(rate) <= 0) throw new PurchaseError(`سعر صرف غير صالح: ${code}`, { status: 400 });
  return { currency_code: code, base_currency_code: base, exchange_rate: code === base ? '1' : rate };
}

/** Validate tenant-owned references before allowing experimental tenant writes. */
export async function validateTenantPurchaseOrder(tx: DbExecutor, params: CreatePurchaseOrderParams, organizationId: string) {
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const allowed = (owner: string | null, section?: string | null) =>
    (!owner || owner === organizationId) && (!section || section === params.section);
  if (!params.section || !params.supplierId || !uuid.test(params.supplierId)) throw new PurchaseError('القسم والمورد مطلوبان');
  const [supplier] = await tx.select().from(suppliers).where(eq(suppliers.id, params.supplierId)).limit(1);
  if (!supplier || !supplier.isActive || !allowed(supplier.organizationId, supplier.section)) throw new PurchaseError('المورد غير موجود', { status: 404 });
  if (!Array.isArray(params.lines) || params.lines.length < 1 || params.lines.length > 500) throw new PurchaseError('عدد البنود غير صالح');
  const validAmount = (value: unknown, required = false) => {
    if (value == null || value === '') return !required;
    const text = String(value).trim();
    return /^\d{1,10}(?:\.\d{1,4})?$/.test(text);
  };
  if (!validAmount(params.discountAmount) || !validAmount(params.taxAmount)) throw new PurchaseError('الخصم أو الضريبة غير صالحين');
  for (const line of params.lines) {
    if (!line || typeof line !== 'object' || !validAmount(line.quantity, true) || !validAmount(line.unitPrice, true) || !validAmount(line.discountAmount)) throw new PurchaseError('قيم البند غير صالحة');
    const type = normalizeItemType(line.itemType);
    if (!line.itemId || !uuid.test(line.itemId)) throw new PurchaseError('معرف الصنف غير صالح');
    const item = await loadItem(tx, type, line.itemId);
    if (!item || !item.isActive || !allowed(item.organizationId, 'section' in item ? item.section : null)) throw new PurchaseError('الصنف غير موجود', { status: 404 });
    if (line.unitId) {
      if (!uuid.test(line.unitId)) throw new PurchaseError('معرف الوحدة غير صالح');
      const [unit] = await tx.select().from(units).where(eq(units.id, line.unitId)).limit(1);
      if (!unit || !allowed(unit.organizationId)) throw new PurchaseError('الوحدة غير موجودة', { status: 404 });
    }
  }
}

export async function createPurchaseOrder(tx: DbExecutor, params: CreatePurchaseOrderParams) {
  if (!params.supplierId) throw new PurchaseError('المورد مطلوب');
  const lines = Array.isArray(params.lines) ? params.lines : [];
  if (lines.length === 0) throw new PurchaseError('يجب إضافة بند واحد على الأقل');

  const [supplier] = await (tx as DbExecutor)
    .select()
    .from(suppliers)
    .where(eq(suppliers.id, params.supplierId))
    .limit(1);
  if (!supplier) throw new PurchaseError('المورد غير موجود', { status: 404 });

  const now = new Date();
  const prepared: Array<{
    itemType: PurchaseItemType;
    itemId: string;
    unitId: string | null;
    quantity: Dec;
    unitPrice: Dec;
    discount: Dec;
    lineTotal: Dec;
    notes: string | null;
  }> = [];

  for (const [index, line] of lines.entries()) {
    const itemType = normalizeItemType(line.itemType);
    if (!line.itemId) throw new PurchaseError(`البند رقم ${index + 1}: الصنف مطلوب`);
    const item = await loadItem(tx, itemType, line.itemId);
    if (!item) throw new PurchaseError(`البند رقم ${index + 1}: ${ITEM_LABELS[itemType]} غير موجود`);

    const quantity = dec(line.quantity);
    if (!gt(quantity, 0)) throw new PurchaseError(`البند رقم ${index + 1}: الكمية يجب أن تكون أكبر من صفر`);
    const unitPrice = dec(line.unitPrice);
    if (gt(unitPrice, 0) === false && unitPrice < 0n) {
      throw new PurchaseError(`البند رقم ${index + 1}: السعر لا يمكن أن يكون سالباً`);
    }
    const discount = dec(line.discountAmount ?? '0');
    const lineTotal = sub(mul(quantity, unitPrice), discount);
    if (lineTotal < 0n) throw new PurchaseError(`البند رقم ${index + 1}: إجمالي البند سالب`);

    prepared.push({
      itemType,
      itemId: line.itemId,
      unitId: line.unitId || null,
      quantity,
      unitPrice,
      discount,
      lineTotal,
      notes: line.notes?.trim() || null,
    });
  }

  const subtotal = prepared.reduce<bigint>((s, l) => s + l.lineTotal, 0n);
  const orderDiscount = dec(params.discountAmount ?? '0');
  const tax = dec(params.taxAmount ?? '0');
  const shipping = dec(params.shippingAmount ?? '0');
  const customs = dec(params.customsAmount ?? '0');
  if (orderDiscount < 0n || tax < 0n || shipping < 0n || customs < 0n) throw new PurchaseError('الخصم والضريبة والشحن والجمارك لا يمكن أن تكون سالبة');
  // الخصم على الأمر لا يتجاوز المجموع الفرعي — بدون هذا الحارس اختلف الإجمالي المحفوظ عن المعاينة المعروضة.
  if (gt(orderDiscount, subtotal)) throw new PurchaseError('خصم على الأمر أكبر من المجموع الفرعي');
  const total = add(add(sub(subtotal, orderDiscount), tax), shipping, customs);
  if (total < 0n) throw new PurchaseError('إجمالي أمر الشراء لا يمكن أن يكون سالباً');

  /* رقم الأمر: المكتوب يدويًا (بعد فحص التكرار) أو تلقائي PO-YYYY-NNNN من الأكبر الحالي */
  const requestedPo = String(params.poNumber ?? '').trim();
  let poNumber: string;
  if (requestedPo) {
    if (requestedPo.length > 50) {
      throw new PurchaseError('رقم الأمر طويل جدًا — الحد الأقصى 50 حرفًا');
    }
    const [existing] = await (tx as DbExecutor)
      .select({ id: purchaseOrders.id })
      .from(purchaseOrders)
      .where(eq(purchaseOrders.poNumber, requestedPo))
      .limit(1);
    if (existing) {
      throw new PurchaseError(`رقم الأمر «${requestedPo}» مستخدم بالفعل — اختر رقمًا آخر أو اتركه فارغًا للترقيم التلقائي`);
    }
    poNumber = requestedPo;
  } else {
    await (tx as DbExecutor).execute(sql`select pg_advisory_xact_lock(hashtext('doc-number:po'))`);
    const countResult = await (tx as DbExecutor)
      .select({ poNumber: purchaseOrders.poNumber })
      .from(purchaseOrders)
      .where(sql`${purchaseOrders.poNumber} LIKE ${`PO-${now.getFullYear()}-%`}`);
    poNumber = seqNumberFor('PO', now, maxFromNumbers(countResult.map((r) => r.poNumber), 'PO', now.getFullYear()));
  }

  const poId = uuidv4();
  // Phase 1d: تثبيت عملة أمر الشراء وقت إنشائه.
  const poPin = await loadPinnedCurrency(tx, params.currencyCode);
  const [po] = await (tx as DbExecutor)
    .insert(purchaseOrders)
    .values({
      id: poId,
      organizationId: params.organizationId || null,
      section: params.section || null,
      poNumber,
      supplierId: params.supplierId,
      orderDate: params.orderDate ? new Date(params.orderDate) : now,
      expectedDate: params.expectedDate ? new Date(params.expectedDate) : null,
      status: 'draft',
      subtotal: toFixed(subtotal, 2),
      discountAmount: toFixed(orderDiscount, 2),
      taxAmount: toFixed(tax, 2),
      shippingAmount: toFixed(shipping, 2),
      customsAmount: toFixed(customs, 2),
      total: toFixed(total, 2),
      paidAmount: '0',
      currencyCode: poPin.currency_code,
      baseCurrencyCode: poPin.base_currency_code,
      exchangeRate: poPin.exchange_rate,
      notes: params.notes || null,
      createdBy: params.createdBy || null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  await (tx as DbExecutor).insert(purchaseOrderLines).values(
    prepared.map((l) => ({
      id: uuidv4(),
      poId,
      itemType: l.itemType,
      itemId: l.itemId,
      unitId: l.unitId,
      quantity: toFixed(l.quantity, 4),
      unitPrice: toFixed(l.unitPrice, 4),
      discountAmount: toFixed(l.discount, 2),
      lineTotal: toFixed(l.lineTotal, 2),
      receivedQuantity: '0',
      notes: l.notes,
      createdAt: now,
    }))
  );

  return po;
}

/** Tenant-mode state transition: lock first and never move a received order backwards. */
export async function transitionTenantPurchaseOrder(tx: DbExecutor, poId: string, organizationId: string, action: 'approve' | 'cancel') {
  const [po] = await tx.select().from(purchaseOrders)
    .where(and(eq(purchaseOrders.id, poId), or(eq(purchaseOrders.organizationId, organizationId), isNull(purchaseOrders.organizationId))))
    .for('update').limit(1);
  if (!po) throw new PurchaseError('أمر الشراء غير موجود', { status: 404 });
  const target = action === 'approve' ? 'approved' : 'cancelled';
  if (po.status === target) return po;
  if (action === 'approve' ? po.status !== 'draft' : !['draft', 'approved'].includes(po.status)) {
    throw new PurchaseError('لا يمكن تنفيذ العملية في حالة أمر الشراء الحالية', { status: 409 });
  }
  const [updated] = await tx.update(purchaseOrders).set({ status: target, updatedAt: new Date() })
    .where(eq(purchaseOrders.id, po.id)).returning();
  return updated;
}

export async function approvePurchaseOrder(tx: DbExecutor, poId: string) {
  const [po] = await (tx as DbExecutor)
    .select()
    .from(purchaseOrders)
    .where(eq(purchaseOrders.id, poId))
    .for('update')
    .limit(1);
  if (!po) throw new PurchaseError('أمر الشراء غير موجود', { status: 404 });
  if (po.status === 'cancelled') throw new PurchaseError('أمر الشراء ملغى');
  if (po.status === 'received') throw new PurchaseError('أمر الشراء مستلم بالكامل');
  const [updated] = await (tx as DbExecutor)
    .update(purchaseOrders)
    .set({ status: 'approved', updatedAt: new Date() })
    .where(eq(purchaseOrders.id, poId))
    .returning();
  return updated;
}

export async function cancelPurchaseOrder(tx: DbExecutor, poId: string) {
  const [po] = await (tx as DbExecutor)
    .select()
    .from(purchaseOrders)
    .where(eq(purchaseOrders.id, poId))
    .for('update')
    .limit(1);
  if (!po) throw new PurchaseError('أمر الشراء غير موجود', { status: 404 });
  if (po.status === 'received' || po.status === 'partial') {
    throw new PurchaseError('لا يمكن إلغاء أمر شراء تم استلامه جزئياً أو كلياً');
  }
  if (po.status === 'cancelled') return po;
  const [updated] = await (tx as DbExecutor)
    .update(purchaseOrders)
    .set({ status: 'cancelled', updatedAt: new Date() })
    .where(eq(purchaseOrders.id, poId))
    .returning();
  return updated;
}

/* ============================================================
   الاستلام (GRN)
   ============================================================ */

export interface ReceiptLineInput {
  poLineId?: string | null;
  itemType: PurchaseItemType | string;
  itemId: string;
  unitId?: string | null;
  quantity: string | number;
  unitPrice: string | number;
  /** خصم البند بعملة الاستلام (يُخصم من التكلفة والمستحق) */
  discountAmount?: string | number;
  batchNumber?: string | null;
  expiryDate?: string | null;
  /** تاريخ تصنيع اللوت — مع shelf_life_days يشتق الصلاحية عند غيابها */
  manufactureDate?: string | null;
  notes?: string | null;
}

export interface ReceiveGoodsParams {
  supplierId?: string | null;
  poId?: string | null;
  section?: string | null;
  receiptDate?: string | null;
  isCredit?: boolean;
  notes?: string | null;
  organizationId?: string | null;
  createdBy?: string | null;
  // Phase 1d: عملة الاستلام (اختيارية — الافتراضي من isDefault).
  currencyCode?: string | null;
  /** خصم/ضريبة/شحن/جمارك بعملة الاستلام؛ غيابها مع أمر شراء = تناسب من الأمر */
  discountAmount?: string | number;
  taxAmount?: string | number;
  shippingAmount?: string | number;
  customsAmount?: string | number;
  /** المستودع الذي تُستلم فيه الأصناف (اختياري — الافتراضي: المستودع الافتراضي) */
  warehouseId?: string | null;
  lines: ReceiptLineInput[];
}

/** Restricted tenant pilot: one PO raw-material line in the stock unit and an explicit warehouse. */
export async function validateTenantReceipt(tx: DbExecutor, params: ReceiveGoodsParams, organizationId: string) {
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const validId = (v: unknown): v is string => typeof v === 'string' && uuid.test(v);
  const owned = (v: string | null) => !v || v === organizationId;
  const inSection = (v: string | null) => !v || v === params.section;
  if (!params.section || !validId(params.poId) || !validId(params.warehouseId)) throw new PurchaseError('أمر شراء ومستودع وقسم مطلوبة');
  if (!Array.isArray(params.lines) || params.lines.length !== 1) throw new PurchaseError('الاستلام التجريبي يقبل بندًا واحدًا فقط');
  const line = params.lines[0];
  if (!line || line.itemType !== 'raw_material' || !validId(line.itemId) || !validId(line.poLineId) || !validId(line.unitId)) throw new PurchaseError('يلزم بند خامة مرتبط بأمر شراء ووحدة تخزينه');
  if (!/^\d{1,10}(?:\.\d{1,4})?$/.test(String(line.quantity)) || !/^\d{1,10}(?:\.\d{1,4})?$/.test(String(line.unitPrice))) throw new PurchaseError('قيم الاستلام غير صالحة');
  if (params.receiptDate && Number.isNaN(Date.parse(params.receiptDate))) throw new PurchaseError('تاريخ الاستلام غير صالح');
  if (line.expiryDate && Number.isNaN(Date.parse(line.expiryDate))) throw new PurchaseError('تاريخ الصلاحية غير صالح');
  if (line.manufactureDate && Number.isNaN(Date.parse(line.manufactureDate))) throw new PurchaseError('تاريخ التصنيع غير صالح');
  const [po] = await tx.select().from(purchaseOrders).where(eq(purchaseOrders.id, params.poId)).for('update').limit(1);
  if (!po || !owned(po.organizationId) || !inSection(po.section)) throw new PurchaseError('أمر الشراء غير موجود', { status: 404 });
  if (!['approved', 'partial'].includes(po.status)) throw new PurchaseError('أمر الشراء غير جاهز للاستلام', { status: 409 });
  if (params.supplierId && params.supplierId !== po.supplierId) throw new PurchaseError('المورد لا يطابق أمر الشراء');
  const [supplier] = await tx.select().from(suppliers).where(eq(suppliers.id, po.supplierId)).for('update').limit(1);
  if (!supplier || !supplier.isActive || !owned(supplier.organizationId) || !inSection(supplier.section)) throw new PurchaseError('المورد غير موجود', { status: 404 });
  const [warehouse] = await tx.select().from(warehouses).where(eq(warehouses.id, params.warehouseId)).limit(1);
  if (!warehouse || !warehouse.isActive || !owned(warehouse.organizationId) || !inSection(warehouse.section)) throw new PurchaseError('المستودع غير موجود', { status: 404 });
  const [poLine] = await tx.select().from(purchaseOrderLines).where(eq(purchaseOrderLines.id, line.poLineId)).limit(1);
  if (!poLine || poLine.poId !== po.id || poLine.itemType !== line.itemType || poLine.itemId !== line.itemId || poLine.unitId !== line.unitId) throw new PurchaseError('البند لا يطابق أمر الشراء');
  // Lock before reading weighted average: concurrent receipts must see committed prior cost.
  await lockStockItem(tx, 'raw_material', line.itemId);
  const [material] = await tx.select().from(rawMaterials).where(eq(rawMaterials.id, line.itemId)).limit(1);
  if (!material || !material.isActive || !owned(material.organizationId) || !inSection(material.section) || material.unitId !== line.unitId) throw new PurchaseError('الخامة أو وحدة التخزين غير صالحة');
  const [unit] = await tx.select().from(units).where(eq(units.id, line.unitId)).limit(1);
  if (!unit || !owned(unit.organizationId)) throw new PurchaseError('الوحدة غير موجودة', { status: 404 });
  // Global sequence generation is otherwise a read-max race between distinct POs.
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext('doc-number:grn'))`);
}

export async function receiveGoods(tx: DbExecutor, params: ReceiveGoodsParams, options: { strictWarehouse?: boolean } = {}) {
  const rawLines = Array.isArray(params.lines) ? params.lines : [];
  // تجميع الأسطر المكررة لنفس بند أمر الشراء (نفس الصنف والسعر والوحدة)
  // قبل فحص سقف المتبقي، وإلا تجاوز مجموعها السقف رغم سلامة كل سطر وحده.
  const aggregated = new Map<string, (typeof rawLines)[number]>();
  const lines: typeof rawLines = [];
  for (const line of rawLines) {
    if (!line.poLineId) { lines.push(line); continue; }
    const key = [line.poLineId, line.itemType, line.itemId, line.unitId ?? '', String(line.unitPrice), line.batchNumber?.trim() ?? '', line.expiryDate ?? '', line.manufactureDate ?? ''].join('|');
    const prev = aggregated.get(key);
    if (prev) prev.quantity = toFixed(add(dec(prev.quantity), dec(line.quantity)), 6);
    else { const copy = { ...line }; aggregated.set(key, copy); lines.push(copy); }
  }
  if (lines.length === 0) throw new PurchaseError('يجب إضافة بند استلام واحد على الأقل');

  let po: typeof purchaseOrders.$inferSelect | undefined;
  if (params.poId) {
    [po] = await (tx as DbExecutor)
      .select()
      .from(purchaseOrders)
      .where(eq(purchaseOrders.id, params.poId))
      .for('update')
      .limit(1);
    if (!po) throw new PurchaseError('أمر الشراء غير موجود', { status: 404 });
    if (po.status === 'cancelled') throw new PurchaseError('أمر الشراء ملغى');
    if (po.status === 'received') throw new PurchaseError('أمر الشراء مستلم بالكامل');
    // G4: الاستلام المرتبط بأمر شراء يشترط الاعتماد. الاستلام المباشر (بدون poId) مسموح كحالة موثقة.
    if (po.status === 'draft') throw new PurchaseError('يجب اعتماد أمر الشراء قبل الاستلام');
  }

  const supplierId = params.supplierId || po?.supplierId;
  if (!supplierId) throw new PurchaseError('المورد مطلوب');

  const [supplier] = await (tx as DbExecutor)
    .select()
    .from(suppliers)
    .where(eq(suppliers.id, supplierId))
    .for('update')
    .limit(1);
  if (!supplier) throw new PurchaseError('المورد غير موجود', { status: 404 });

  const warehouseId = params.warehouseId?.trim() || null;
  if (warehouseId) {
    const [wh] = await (tx as DbExecutor)
      .select({ id: warehouses.id, isActive: warehouses.isActive })
      .from(warehouses)
      .where(eq(warehouses.id, warehouseId))
      .limit(1);
    if (!wh) throw new PurchaseError('المستودع المحدد غير موجود', { status: 404 });
    if (!wh.isActive) throw new PurchaseError('المستودع المحدد غير مفعّل');
  }

  const now = new Date();
  const receiptId = uuidv4();

  // Currency pinned once; a PO-linked receipt inherits the PO's pinned rate
  // (not today's rate) unless a currency was explicitly requested.
  const receiptPin = await loadPinnedCurrency(tx, params.currencyCode ?? po?.currencyCode);
  const pinnedRate = !params.currencyCode && po?.exchangeRate ? po.exchangeRate : receiptPin.exchange_rate;
  const exchangeRate = dec(pinnedRate ?? '1');
  if (receiptPin.currency_code !== receiptPin.base_currency_code && !gt(exchangeRate, 0)) {
    throw new PurchaseError(`سعر صرف غير صالح لعملة الاستلام: ${receiptPin.currency_code}`);
  }
  const unitRows = await (tx as DbExecutor).select().from(units);
  const unitMap = toUnitMap(unitRows.map((u) => ({
    id: u.id, symbol: u.symbol, type: u.type, conversionFactor: u.conversionFactor, isBase: u.isBase,
  })));
  const basePieceUnitId = unitRows.find((u) => u.type === 'piece' && u.isBase)?.id
    ?? unitRows.find((u) => u.type === 'piece')?.id ?? null;

  const prepared: Array<{
    poLineId: string | null;
    itemType: PurchaseItemType;
    itemId: string;
    unitId: string | null;
    stockUnitId: string | null;
    quantity: Dec;
    stockQty: Dec;
    unitPrice: Dec;
    lineDiscount: Dec;
    netGoods: Dec;
    lineTotal: Dec;
    payable: Dec;
    unitCostBase: Dec;
    batchNumber: string | null;
    expiryDate: Date | null;
    manufactureDate: Date | null;
    lineId: string;
    notes: string | null;
  }> = [];

  for (const [index, line] of lines.entries()) {
    const itemType = normalizeItemType(line.itemType);
    if (!line.itemId) throw new PurchaseError(`بند الاستلام رقم ${index + 1}: الصنف مطلوب`);
    let poLineDiscount = dec(0);
    if (line.poLineId) {
      if (!po) throw new PurchaseError(`بند الاستلام رقم ${index + 1}: ربط بند بأمر شراء يتطلب poId`);
      const [poLine] = await (tx as DbExecutor)
        .select()
        .from(purchaseOrderLines)
        .where(eq(purchaseOrderLines.id, line.poLineId))
        .limit(1);
      if (!poLine) throw new PurchaseError(`بند الاستلام رقم ${index + 1}: بند أمر الشراء غير موجود`);
      if (poLine.poId !== po.id) throw new PurchaseError(`بند الاستلام رقم ${index + 1}: بند أمر الشراء يتبع أمرًا آخر`);
      if (String(poLine.itemId) !== String(line.itemId)) throw new PurchaseError(`بند الاستلام رقم ${index + 1}: الصنف لا يطابق بند أمر الشراء`);
      if (String(poLine.itemType) !== String(itemType)) throw new PurchaseError(`بند الاستلام رقم ${index + 1}: نوع الصنف لا يطابق بند أمر الشراء`);
      const alreadyReceived = dec(poLine.receivedQuantity);
      const remainingQty = sub(dec(poLine.quantity), alreadyReceived);
      const requestedQty = dec(line.quantity);
      if (gt(requestedQty, remainingQty)) {
        throw new PurchaseError(
          `بند الاستلام رقم ${index + 1}: الكمية (${toFixed(requestedQty, 2)}) تتجاوز المتبقي في أمر الشراء (${toFixed(remainingQty, 2)})`
        );
      }
      // PO line discount prorated to the received fraction of that line.
      if (gt(dec(poLine.quantity), 0)) {
        poLineDiscount = div(mul(dec(poLine.discountAmount), requestedQty), dec(poLine.quantity));
      }
    }
    const item = await loadItem(tx, itemType, line.itemId);
    if (!item) throw new PurchaseError(`بند الاستلام رقم ${index + 1}: ${ITEM_LABELS[itemType]} غير موجود`);

    const quantity = dec(line.quantity);
    if (!gt(quantity, 0)) throw new PurchaseError(`بند الاستلام رقم ${index + 1}: الكمية يجب أن تكون أكبر من صفر`);
    const unitPrice = dec(line.unitPrice);
    if (unitPrice < 0n) throw new PurchaseError(`بند الاستلام رقم ${index + 1}: السعر لا يمكن أن يكون سالباً`);
    const lineDiscount = line.discountAmount !== undefined ? dec(line.discountAmount) : poLineDiscount;
    if (lineDiscount < 0n || gt(lineDiscount, mul(quantity, unitPrice))) {
      throw new PurchaseError(`بند الاستلام رقم ${index + 1}: خصم البند غير صالح`);
    }

    // Purchase-unit -> stock-unit conversion (1 tonne into a kg-stocked
    // material adds 1000 kg at tonne-price/1000, not 1 kg at tonne price).
    const stockUnitId = (item as { unitId?: string | null }).unitId ?? basePieceUnitId;
    let stockQty = quantity;
    if (line.unitId && stockUnitId && line.unitId !== stockUnitId) {
      try {
        stockQty = convertQuantity(quantity, line.unitId, stockUnitId, unitMap,
          (item as { density?: string | null }).density, { requireDensity: true });
      } catch (error) {
        if (error instanceof UnitConversionError) {
          throw new PurchaseError(`بند الاستلام رقم ${index + 1}: ${error.message}`);
        }
        throw error;
      }
    } else if (line.unitId && !unitMap.has(line.unitId)) {
      throw new PurchaseError(`بند الاستلام رقم ${index + 1}: وحدة قياس غير معروفة — لا يمكن الاستلام.`);
    }
    if (!gt(stockQty, 0)) throw new PurchaseError(`بند الاستلام رقم ${index + 1}: الكمية بعد تحويل الوحدة غير صالحة`);
    const lotInvalid = validateLotInput({
      lotNumber: line.batchNumber, expiryDate: line.expiryDate, manufactureDate: line.manufactureDate,
    });
    if (lotInvalid) throw new PurchaseError(`بند الاستلام رقم ${index + 1}: ${lotInvalid}`);

    prepared.push({
      poLineId: line.poLineId || null,
      itemType,
      itemId: line.itemId,
      unitId: line.unitId || null,
      stockUnitId,
      quantity,
      stockQty,
      unitPrice,
      lineDiscount,
      netGoods: sub(mul(quantity, unitPrice), lineDiscount),
      lineTotal: dec(0),
      payable: dec(0),
      unitCostBase: dec(0),
      batchNumber: line.batchNumber?.trim() || null,
      expiryDate: line.expiryDate ? new Date(line.expiryDate) : null,
      manufactureDate: line.manufactureDate ? new Date(line.manufactureDate) : null,
      lineId: uuidv4(),
      notes: line.notes?.trim() || null,
    });
  }

  // Order-level discount/tax/shipping/customs: explicit receipt values win;
  // otherwise prorate the PO amounts by this receipt's share of PO subtotal.
  const netGoodsTotal = prepared.reduce<bigint>((s, l) => s + l.netGoods, 0n);
  const poShare = po && gt(dec(po.subtotal), 0)
    ? (gt(div(netGoodsTotal, dec(po.subtotal)), dec(1)) ? dec(1) : div(netGoodsTotal, dec(po.subtotal)))
    : dec(0);
  const orderAmount = (explicit: string | number | undefined, poValue: string | null | undefined): Dec => {
    const value = explicit !== undefined ? dec(explicit) : mul(dec(poValue ?? '0'), poShare);
    if (value < 0n) throw new PurchaseError('الخصم والضريبة والشحن والجمارك لا يمكن أن تكون سالبة');
    return value;
  };
  const orderDiscount = orderAmount(params.discountAmount, po?.discountAmount);
  const taxTotal = orderAmount(params.taxAmount, po?.taxAmount);
  const shippingTotal = orderAmount(params.shippingAmount, po?.shippingAmount);
  const customsTotal = orderAmount(params.customsAmount, po?.customsAmount);
  if (gt(orderDiscount, netGoodsTotal)) throw new PurchaseError('خصم الاستلام أكبر من قيمة البضاعة');

  const discountShares = allocateByValue(prepared.map((l) => l.netGoods), orderDiscount);
  const landedShares = allocateByValue(prepared.map((l) => l.netGoods), add(shippingTotal, customsTotal));
  const taxShares = allocateByValue(prepared.map((l) => l.netGoods), taxTotal);
  prepared.forEach((l, i) => {
    const cost = receiptLineCost({
      purchaseQty: l.quantity,
      unitPrice: l.unitPrice,
      stockQty: l.stockQty,
      exchangeRate,
      lineDiscount: l.lineDiscount,
      orderDiscountShare: discountShares[i],
      landedShare: landedShares[i],
      taxShare: taxShares[i],
    });
    l.lineTotal = cost.inventoryValueBase;
    l.payable = cost.payableBase;
    l.unitCostBase = cost.unitCostBase;
  });

  const payableTotal = prepared.reduce<bigint>((s, l) => s + l.payable, 0n);
  const landedBaseTotal = mul(add(shippingTotal, customsTotal), exchangeRate);
  const taxBaseTotal = mul(taxTotal, exchangeRate);
  const discountBaseTotal = mul(add(orderDiscount, prepared.reduce<bigint>((s, l) => s + l.lineDiscount, 0n)), exchangeRate);
  // Receipt total (base currency) = goods payable + shipping/customs paid out.
  const total = add(payableTotal, landedBaseTotal);

  const grnRows = await (tx as DbExecutor)
    .select({ grnNumber: goodsReceipts.grnNumber })
    .from(goodsReceipts)
    .where(sql`${goodsReceipts.grnNumber} LIKE ${`GRN-${now.getFullYear()}-%`}`);
  const grnNumber = `GRN-${now.getFullYear()}-${String(maxFromNumbers(grnRows.map((r) => r.grnNumber), 'GRN', now.getFullYear()) + 1).padStart(4, '0')}`;

  const [receipt] = await (tx as DbExecutor)
    .insert(goodsReceipts)
    .values({
      id: receiptId,
      organizationId: params.organizationId || po?.organizationId || null,
      section: params.section || po?.section || null,
      grnNumber,
      poId: po?.id || null,
      supplierId,
      receiptDate: params.receiptDate ? new Date(params.receiptDate) : now,
      status: 'posted',
      isCredit: Boolean(params.isCredit),
      total: toFixed(total, 2),
      discountAmount: toFixed(discountBaseTotal, 2),
      taxAmount: toFixed(taxBaseTotal, 2),
      shippingAmount: toFixed(mul(shippingTotal, exchangeRate), 2),
      customsAmount: toFixed(mul(customsTotal, exchangeRate), 2),
      currencyCode: receiptPin.currency_code,
      baseCurrencyCode: receiptPin.base_currency_code,
      exchangeRate: pinnedRate,
      warehouseId,
      notes: params.notes || null,
      createdBy: params.createdBy || null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  await (tx as DbExecutor).insert(goodsReceiptLines).values(
    prepared.map((l) => ({
      id: l.lineId,
      receiptId,
      poLineId: l.poLineId,
      itemType: l.itemType,
      itemId: l.itemId,
      unitId: l.unitId,
      quantity: toFixed(l.quantity, 4),
      unitPrice: toFixed(l.unitPrice, 4),
      lineTotal: toFixed(l.lineTotal, 2),
      batchNumber: l.batchNumber,
      expiryDate: l.expiryDate ? l.expiryDate.toISOString().slice(0, 10) : null,
      notes: l.notes,
      createdAt: now,
    }))
  );

  for (const line of prepared) {
    // الرصيد الحالي ومتوسط التكلفة قبل الاستلام
    const item = await loadItem(tx, line.itemType, line.itemId);
    const oldQty = item ? dec(item.currentQuantity) : 0n;
    const oldAvg = item ? dec((item as { avgCost?: string }).avgCost ?? '0') : 0n;

    // زيادة المخزون (يسجّل حركة مخزون) — رقم التشغيلة/الصلاحية/التصنيع
    // تنشئ لوتاً في stock_lots (023) يُصرف لاحقاً FEFO في التصنيع والبيع.
    const moved = await moveStock(tx, {
      itemType: line.itemType,
      itemId: line.itemId,
      delta: line.stockQty,
      movementType: 'purchase',
      referenceType: 'goods_receipt',
      referenceId: receiptId,
      unitId: line.stockUnitId,
      warehouseId,
      strictWarehouse: options.strictWarehouse,
      organizationId: params.organizationId || po?.organizationId || null,
      createdBy: params.createdBy || null,
      notes: `استلام مشتريات ${grnNumber}`,
      lot: hasLotData({ lotNumber: line.batchNumber, expiryDate: line.expiryDate, manufactureDate: line.manufactureDate })
        ? {
            lotNumber: line.batchNumber,
            expiryDate: line.expiryDate,
            manufactureDate: line.manufactureDate,
            supplierId,
            unitCost: line.unitCostBase,
            sourceType: 'goods_receipt',
            sourceId: receiptId,
            section: params.section || po?.section || null,
          }
        : null,
    });
    if (moved.lotId) {
      await (tx as DbExecutor)
        .update(goodsReceiptLines)
        .set({ lotId: moved.lotId })
        .where(eq(goodsReceiptLines.id, line.lineId));
    }

    // Avg cost in base currency per stock unit, landed and after discount.
    const newAvg = movingAverage(oldQty, oldAvg, line.stockQty, line.unitCostBase);

    if (line.itemType === 'raw_material') {
      await (tx as DbExecutor)
        .update(rawMaterials)
        .set({
          currentPrice: toFixed(line.unitCostBase, 4),
          avgCost: toFixed(newAvg, 6),
          updatedAt: now,
        })
        .where(eq(rawMaterials.id, line.itemId));
      await (tx as DbExecutor).insert(rawMaterialPrices).values({
        id: uuidv4(),
        rawMaterialId: line.itemId,
        price: toFixed(line.unitCostBase, 4),
        effectiveDate: now,
        supplierId,
        notes: `استلام مشتريات ${grnNumber}`,
        createdAt: now,
      });
    } else if (line.itemType === 'packaging') {
      await (tx as DbExecutor)
        .update(packagingItems)
        .set({
          currentPrice: toFixed(line.unitCostBase, 4),
          avgCost: toFixed(newAvg, 6),
          updatedAt: now,
        })
        .where(eq(packagingItems.id, line.itemId));
    } else {
      await (tx as DbExecutor)
        .update(products)
        .set({
          purchasePrice: toFixed(line.unitCostBase, 4),
          avgCost: toFixed(newAvg, 6),
          updatedAt: now,
        })
        .where(eq(products.id, line.itemId));
    }

    // تحديث الكمية المستلمة في بند أمر الشراء
    if (line.poLineId) {
      await (tx as DbExecutor)
        .update(purchaseOrderLines)
        .set({
          receivedQuantity: sql`${purchaseOrderLines.receivedQuantity} + ${toFixed(line.quantity, 4)}`,
        })
        .where(eq(purchaseOrderLines.id, line.poLineId));
    }
  }

  // تحديث حالة أمر الشراء (كامل/جزئي)
  if (po) {
    const poLines = await (tx as DbExecutor)
      .select()
      .from(purchaseOrderLines)
      .where(eq(purchaseOrderLines.poId, po.id));
    const fullyReceived = poLines.every((l) => gte(dec(l.receivedQuantity), dec(l.quantity)));
    const anyReceived = poLines.some((l) => gt(dec(l.receivedQuantity), 0));
    const status = fullyReceived ? 'received' : anyReceived ? 'partial' : po.status;
    await (tx as DbExecutor)
      .update(purchaseOrders)
      .set({ status, updatedAt: now })
      .where(eq(purchaseOrders.id, po.id));
  }

  // الآجل: نزيد رصيد المورد بمقدار الاستلام ونُسجّل حركة الحساب
  if (params.isCredit) {
    const balanceBefore = dec(supplier.balance);
    const balanceAfter = add(balanceBefore, payableTotal);
    await (tx as DbExecutor)
      .update(suppliers)
      .set({ balance: toFixed(balanceAfter, 2), updatedAt: now })
      .where(eq(suppliers.id, supplierId));
    await (tx as DbExecutor).insert(supplierAccountMovements).values({
      id: uuidv4(),
      supplierId,
      movementType: 'credit',
      amount: toFixed(payableTotal, 2),
      balanceBefore: toFixed(balanceBefore, 2),
      balanceAfter: toFixed(balanceAfter, 2),
      referenceType: 'receipt',
      referenceId: receiptId,
      description: `استلام مشتريات ${grnNumber} (آجل)`,
      createdAt: now,
    });
  }

  // قيد الاستلام: المخزون مدين حسب نوع البند، والمقابل مورد دائن (آجل) أو صندوق دائن (نقدي)
  {
    const byType = new Map<string, Dec>();
    for (const l of prepared) {
      const key = l.itemType === 'raw_material' ? 'inv_raw' : l.itemType === 'packaging' ? 'inv_packaging' : 'inv_product';
      byType.set(key, add(byType.get(key) ?? dec(0), l.lineTotal));
    }
    await postEntry(tx, {
      sourceType: 'goods_receipt',
      sourceId: receiptId,
      description: `استلام مشتريات ${grnNumber}`,
      date: now,
      section: params.section ?? null,
      organizationId: params.organizationId || null,
      createdBy: params.createdBy || null,
      lines: [
        ...[...byType].map(([account, v]) => ({ account, debit: v })),
        // Input tax nets against tax payable; it is not inventory cost.
        { account: 'tax_payable', debit: taxBaseTotal },
        params.isCredit
          ? { account: 'ap_suppliers', credit: payableTotal, partyType: 'supplier' as const, partyId: supplierId }
          : { account: 'cash', credit: payableTotal },
        // Shipping/customs are paid out (landed), not owed to the supplier.
        { account: 'cash', credit: landedBaseTotal },
      ],
    });
  }

  return { receipt, total };
}

/* ============================================================
   مدفوعات الموردين
   ============================================================ */

export interface SupplierPaymentParams {
  supplierId: string;
  amount: string | number;
  paymentMethod?: string;
  paymentDate?: string | null;
  referenceNumber?: string | null;
  notes?: string | null;
  organizationId?: string | null;
  createdBy?: string | null;
}

export async function createSupplierPayment(tx: DbExecutor, params: SupplierPaymentParams) {
  if (!params.supplierId) throw new PurchaseError('المورد مطلوب');
  const amount = dec(params.amount);
  if (!gt(amount, 0)) throw new PurchaseError('مبلغ الدفعة يجب أن يكون أكبر من صفر');

  const [supplier] = await (tx as DbExecutor)
    .select()
    .from(suppliers)
    .where(eq(suppliers.id, params.supplierId))
    .for('update')
    .limit(1);
  if (!supplier) throw new PurchaseError('المورد غير موجود', { status: 404 });

  const now = new Date();
  const balanceBefore = dec(supplier.balance);
  // سقف مدفوعات المورد (G9): لا دفع يتجاوز الدين المستحق — يمنع رصيدًا سالبًا صامتًا.
  if (gt(amount, balanceBefore)) {
    throw new PurchaseError('مبلغ الدفعة يتجاوز رصيد المورد المستحق', {
      balance: toFixed(balanceBefore, 2),
      amount: toFixed(amount, 2),
    });
  }
  const balanceAfter = sub(balanceBefore, amount);
  const paymentId = uuidv4();

  await (tx as DbExecutor).insert(supplierPayments).values({
    id: paymentId,
    organizationId: params.organizationId || null,
    supplierId: params.supplierId,
    amount: toFixed(amount, 2),
    paymentMethod: params.paymentMethod || 'cash',
    paymentDate: params.paymentDate ? new Date(params.paymentDate) : now,
    referenceNumber: params.referenceNumber || null,
    notes: params.notes || null,
    createdBy: params.createdBy || null,
    createdAt: now,
  });

  await (tx as DbExecutor)
    .update(suppliers)
    .set({ balance: toFixed(balanceAfter, 2), updatedAt: now })
    .where(eq(suppliers.id, params.supplierId));

  await postEntry(tx, {
    sourceType: 'supplier_payment',
    sourceId: paymentId,
    description: 'سداد للمورد',
    date: now,
    organizationId: params.organizationId || null,
    createdBy: params.createdBy || null,
    lines: [
      { account: 'ap_suppliers', debit: amount, partyType: 'supplier' as const, partyId: params.supplierId },
      { account: methodAccountKey(params.paymentMethod), credit: amount },
    ],
  });

  await (tx as DbExecutor).insert(supplierAccountMovements).values({
    id: uuidv4(),
    supplierId: params.supplierId,
    movementType: 'debit',
    amount: toFixed(amount, 2),
    balanceBefore: toFixed(balanceBefore, 2),
    balanceAfter: toFixed(balanceAfter, 2),
    referenceType: 'payment',
    referenceId: paymentId,
    description: `سداد للمورد${params.referenceNumber ? ` — ${params.referenceNumber}` : ''}`,
    createdAt: now,
  });

  return { id: paymentId, amount: toFixed(amount, 2), balanceAfter: toFixed(balanceAfter, 2) };
}

export interface SuggestedOrderLine {
  itemType: 'raw_material' | 'packaging' | 'product';
  itemId: string;
  name: string;
  quantity: string;
  unitPrice: string;
  supplierId: string | null;
}

/**
 * يحوّل نواقص أمر تصنيع إلى أوامر شراء فعلية — واحدة لكل مورد.
 * كل صنف ناقص يذهب لمورده: المادة الخام لموردها، والعبوة لموردها.
 * النتيجة: أمر شراء «مسودة» لكل مورد ينتظر الاعتماد من صفحة المشتريات.
 */
export async function createPurchaseOrdersFromShortages(
  tx: DbExecutor,
  params: {
    section?: string | null;
    lines: SuggestedOrderLine[];
    notes?: string | null;
    organizationId?: string | null;
    createdBy?: string | null;
    /** يُضاف لكل أمر: مرجع أمر التصنيع */
    referenceNumber?: string | null;
  }
): Promise<
  Array<{
    poId: string;
    poNumber: string;
    supplierId: string;
    supplierName: string;
    lines: number;
    total: string;
  }>
> {
  const bySupplier = new Map<string, SuggestedOrderLine[]>();
  for (const line of params.lines) {
    if (!line.supplierId) continue;
    const list = bySupplier.get(line.supplierId) || [];
    list.push(line);
    bySupplier.set(line.supplierId, list);
  }
  if (bySupplier.size === 0) {
    throw new PurchaseError('لا توجد نواقص قابلة للتحويل — كل بند إما متوفر أو بلا مورد');
  }

  const now = new Date();
  await (tx as DbExecutor).execute(sql`select pg_advisory_xact_lock(hashtext('doc-number:po'))`);
  const existing = await (tx as DbExecutor)
    .select({ poNumber: purchaseOrders.poNumber })
    .from(purchaseOrders);
  let seq = maxFromNumbers(existing.map((r) => r.poNumber), 'PO', now.getFullYear());

  const created: Array<{
    poId: string;
    poNumber: string;
    supplierId: string;
    supplierName: string;
    lines: number;
    total: string;
  }> = [];

  for (const [supplierId, lines] of bySupplier.entries()) {
    const [supplier] = await (tx as DbExecutor)
      .select({ name: suppliers.name })
      .from(suppliers)
      .where(eq(suppliers.id, supplierId))
      .limit(1);
    if (!supplier) continue;

    const poNumber = seqNumberFor('PO', now, seq);
    seq += 1;    const po = await createPurchaseOrder(tx, {
      supplierId,
      section: params.section ?? null,
      orderDate: now.toISOString(),
      discountAmount: '0',
      taxAmount: '0',
      notes: params.notes ?? null,
      poNumber,
      organizationId: params.organizationId ?? null,
      createdBy: params.createdBy ?? null,
      lines: lines.map((l) => ({
        itemType: l.itemType,
        itemId: l.itemId,
        quantity: l.quantity,
        unitPrice: l.unitPrice,
        discountAmount: '0',
        notes: l.name,
      })),
    });

    created.push({
      poId: po.id,
      poNumber: po.poNumber,
      supplierId,
      supplierName: localizedName__purchasingservice(supplier.name),
      lines: lines.length,
      total: po.total,
    });
  }

  if (created.length === 0) {
    throw new PurchaseError('تعذّر إنشاء أوامر الشراء — تحقق من بيانات الموردين');
  }
  return created;
}

/* ============================================================
   القراءة / التقارير
   ============================================================ */

export async function listPurchaseOrders(
  dbClient: DbClient,
  filters: { supplierId?: string | null; status?: string | null; section?: string | null; limit?: number; organizationId?: string } = {}
) {
  const conditions = [];
  if (filters.organizationId) conditions.push(or(eq(purchaseOrders.organizationId, filters.organizationId), isNull(purchaseOrders.organizationId))!);
  if (filters.supplierId) conditions.push(eq(filters.organizationId ? suppliers.id : purchaseOrders.supplierId, filters.supplierId));
  if (filters.status) conditions.push(eq(purchaseOrders.status, filters.status));
  if (filters.section) conditions.push(eq(purchaseOrders.section, filters.section));

  const rows = await dbClient
    .select({
      id: purchaseOrders.id,
      poNumber: purchaseOrders.poNumber,
      section: purchaseOrders.section,
      supplierId: filters.organizationId ? suppliers.id : purchaseOrders.supplierId,
      supplierName: suppliers.name,
      orderDate: purchaseOrders.orderDate,
      expectedDate: purchaseOrders.expectedDate,
      status: purchaseOrders.status,
      subtotal: purchaseOrders.subtotal,
      discountAmount: purchaseOrders.discountAmount,
      taxAmount: purchaseOrders.taxAmount,
      total: purchaseOrders.total,
      paidAmount: purchaseOrders.paidAmount,
      notes: purchaseOrders.notes,
      createdAt: purchaseOrders.createdAt,
    })
    .from(purchaseOrders)
    .leftJoin(suppliers, filters.organizationId ? and(eq(purchaseOrders.supplierId, suppliers.id), or(eq(suppliers.organizationId, filters.organizationId), isNull(suppliers.organizationId))) : eq(purchaseOrders.supplierId, suppliers.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(purchaseOrders.createdAt))
    .limit(Math.min(500, filters.limit || 100));

  return rows.map((r) => ({ ...r, supplierName: localizedName__purchasingservice(r.supplierName) }));
}

async function scopedPurchaseLines<T extends { itemType: string; itemId: string; unitId: string | null }>(dbClient: DbClient, lines: T[], organizationId: string) {
  const ids = [...new Set(lines.map(line => line.itemId))];
  const unitIds = [...new Set(lines.flatMap(line => line.unitId ? [line.unitId] : []))];
  const [raw, pack, product, allowedUnits] = await Promise.all([
    ids.length ? dbClient.select({ id: rawMaterials.id, name: rawMaterials.name }).from(rawMaterials).where(and(inArray(rawMaterials.id, ids), or(eq(rawMaterials.organizationId, organizationId), isNull(rawMaterials.organizationId)))) : [],
    ids.length ? dbClient.select({ id: packagingItems.id, name: packagingItems.name }).from(packagingItems).where(and(inArray(packagingItems.id, ids), or(eq(packagingItems.organizationId, organizationId), isNull(packagingItems.organizationId)))) : [],
    ids.length ? dbClient.select({ id: products.id, name: products.name }).from(products).where(and(inArray(products.id, ids), or(eq(products.organizationId, organizationId), isNull(products.organizationId)))) : [],
    unitIds.length ? dbClient.select({ id: units.id }).from(units).where(and(inArray(units.id, unitIds), or(eq(units.organizationId, organizationId), isNull(units.organizationId)))) : [],
  ]);
  const names = new Map<string, string>();
  for (const [type, rows] of [['raw_material', raw], ['packaging', pack], ['product', product]] as const) {
    for (const row of rows) names.set(`${type}:${row.id}`, localizedName__purchasingservice(row.name));
  }
  const validUnits = new Set(allowedUnits.map(row => row.id));
  return { names, lines: lines.filter(line => names.has(`${line.itemType}:${line.itemId}`) && (!line.unitId || validUnits.has(line.unitId))) };
}

export async function getPurchaseOrder(dbClient: DbClient, poId: string, organizationId?: string) {
  const [po] = await dbClient
    .select()
    .from(purchaseOrders)
    .where(and(eq(purchaseOrders.id, poId), organizationId ? or(eq(purchaseOrders.organizationId, organizationId), isNull(purchaseOrders.organizationId)) : undefined))
    .limit(1);
  if (!po) throw new PurchaseError('أمر الشراء غير موجود', { status: 404 });

  const lines = await dbClient
    .select({
      id: purchaseOrderLines.id,
      itemType: purchaseOrderLines.itemType,
      itemId: purchaseOrderLines.itemId,
      unitId: purchaseOrderLines.unitId,
      quantity: purchaseOrderLines.quantity,
      unitPrice: purchaseOrderLines.unitPrice,
      discountAmount: purchaseOrderLines.discountAmount,
      lineTotal: purchaseOrderLines.lineTotal,
      receivedQuantity: purchaseOrderLines.receivedQuantity,
      notes: purchaseOrderLines.notes,
      unitSymbol: units.symbol,
    })
    .from(purchaseOrderLines)
    .leftJoin(units, eq(purchaseOrderLines.unitId, units.id))
    .where(eq(purchaseOrderLines.poId, poId));

  if (organizationId) {
    const scoped = await scopedPurchaseLines(dbClient, lines, organizationId);
    const [supplier] = await dbClient.select({ id: suppliers.id, name: suppliers.name }).from(suppliers)
      .where(and(eq(suppliers.id, po.supplierId), or(eq(suppliers.organizationId, organizationId), isNull(suppliers.organizationId)))).limit(1);
    return { ...po, supplierId: supplier?.id ?? null, createdBy: null,
      supplierName: supplier ? localizedName__purchasingservice(supplier.name) : null,
      lines: scoped.lines.map(line => ({ ...line, itemName: scoped.names.get(`${line.itemType}:${line.itemId}`) })) };
  }
  const itemIds = lines.map((l) => l.itemId);
  const names = new Map<string, string>();
  if (itemIds.length) {
    const rms = await dbClient
      .select({ id: rawMaterials.id, name: rawMaterials.name })
      .from(rawMaterials)
      .where(inArray(rawMaterials.id, itemIds));
    const pkgs = await dbClient
      .select({ id: packagingItems.id, name: packagingItems.name })
      .from(packagingItems)
      .where(inArray(packagingItems.id, itemIds));
    for (const r of [...rms, ...pkgs]) names.set(r.id, localizedName__purchasingservice(r.name));
  }

  const [supplier] = await dbClient
    .select({ name: suppliers.name })
    .from(suppliers)
    .where(eq(suppliers.id, po.supplierId))
    .limit(1);

  return {
    ...po,
    supplierName: localizedName__purchasingservice(supplier?.name),
    lines: lines.map((l) => ({ ...l, itemName: names.get(l.itemId) || ITEM_LABELS[l.itemType as PurchaseItemType] || 'صنف' })),
  };
}

export async function listGoodsReceipts(
  dbClient: DbClient,
  filters: { supplierId?: string | null; poId?: string | null; section?: string | null; limit?: number; organizationId?: string } = {}
) {
  const conditions = [];
  if (filters.organizationId) conditions.push(or(eq(goodsReceipts.organizationId, filters.organizationId), isNull(goodsReceipts.organizationId))!);
  if (filters.supplierId) conditions.push(eq(filters.organizationId ? suppliers.id : goodsReceipts.supplierId, filters.supplierId));
  if (filters.poId) conditions.push(eq(filters.organizationId ? purchaseOrders.id : goodsReceipts.poId, filters.poId));
  if (filters.section) conditions.push(eq(goodsReceipts.section, filters.section));

  const rows = await dbClient
    .select({
      id: goodsReceipts.id,
      grnNumber: goodsReceipts.grnNumber,
      section: goodsReceipts.section,
      poId: filters.organizationId ? purchaseOrders.id : goodsReceipts.poId,
      supplierId: filters.organizationId ? suppliers.id : goodsReceipts.supplierId,
      supplierName: suppliers.name,
      receiptDate: goodsReceipts.receiptDate,
      status: goodsReceipts.status,
      isCredit: goodsReceipts.isCredit,
      total: goodsReceipts.total,
      notes: goodsReceipts.notes,
      warehouseId: filters.organizationId ? warehouses.id : goodsReceipts.warehouseId,
      warehouseName: warehouses.name,
      createdAt: goodsReceipts.createdAt,
    })
    .from(goodsReceipts)
    .leftJoin(suppliers, filters.organizationId ? and(eq(goodsReceipts.supplierId, suppliers.id), or(eq(suppliers.organizationId, filters.organizationId), isNull(suppliers.organizationId))) : eq(goodsReceipts.supplierId, suppliers.id))
    .leftJoin(warehouses, filters.organizationId ? and(eq(goodsReceipts.warehouseId, warehouses.id), or(eq(warehouses.organizationId, filters.organizationId), isNull(warehouses.organizationId))) : eq(goodsReceipts.warehouseId, warehouses.id))
    .leftJoin(purchaseOrders, filters.organizationId ? and(eq(goodsReceipts.poId, purchaseOrders.id), or(eq(purchaseOrders.organizationId, filters.organizationId), isNull(purchaseOrders.organizationId))) : eq(goodsReceipts.poId, purchaseOrders.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(goodsReceipts.createdAt))
    .limit(Math.min(500, filters.limit || 100));

  return rows.map((r) => ({
    ...r,
    supplierName: localizedName__purchasingservice(r.supplierName),
    warehouseName: r.warehouseName ? localizedName__purchasingservice(r.warehouseName) : null,
  }));
}

export async function getGoodsReceipt(dbClient: DbClient, receiptId: string, organizationId?: string) {
  const [receipt] = await dbClient
    .select()
    .from(goodsReceipts)
    .where(and(eq(goodsReceipts.id, receiptId), organizationId ? or(eq(goodsReceipts.organizationId, organizationId), isNull(goodsReceipts.organizationId)) : undefined))
    .limit(1);
  if (!receipt) throw new PurchaseError('إذن الاستلام غير موجود', { status: 404 });

  const lines = await dbClient
    .select({
      id: goodsReceiptLines.id,
      poLineId: goodsReceiptLines.poLineId,
      itemType: goodsReceiptLines.itemType,
      itemId: goodsReceiptLines.itemId,
      unitId: goodsReceiptLines.unitId,
      quantity: goodsReceiptLines.quantity,
      unitPrice: goodsReceiptLines.unitPrice,
      lineTotal: goodsReceiptLines.lineTotal,
      batchNumber: goodsReceiptLines.batchNumber,
      expiryDate: goodsReceiptLines.expiryDate,
      notes: goodsReceiptLines.notes,
      unitSymbol: units.symbol,
    })
    .from(goodsReceiptLines)
    .leftJoin(units, eq(goodsReceiptLines.unitId, units.id))
    .where(eq(goodsReceiptLines.receiptId, receiptId));

  if (organizationId) {
    const scoped = await scopedPurchaseLines(dbClient, lines, organizationId);
    const [supplier, warehouse, po] = await Promise.all([
      dbClient.select({ id: suppliers.id }).from(suppliers).where(and(eq(suppliers.id, receipt.supplierId), or(eq(suppliers.organizationId, organizationId), isNull(suppliers.organizationId)))).limit(1),
      receipt.warehouseId ? dbClient.select({ id: warehouses.id }).from(warehouses).where(and(eq(warehouses.id, receipt.warehouseId), or(eq(warehouses.organizationId, organizationId), isNull(warehouses.organizationId)))).limit(1) : [],
      receipt.poId ? dbClient.select({ id: purchaseOrders.id }).from(purchaseOrders).where(and(eq(purchaseOrders.id, receipt.poId), or(eq(purchaseOrders.organizationId, organizationId), isNull(purchaseOrders.organizationId)))).limit(1) : [],
    ]);
    const orderLines = po[0] ? await dbClient.select({ id: purchaseOrderLines.id, itemId: purchaseOrderLines.itemId, itemType: purchaseOrderLines.itemType })
      .from(purchaseOrderLines).where(eq(purchaseOrderLines.poId, po[0].id)) : [];
    const safePoLines = new Set(orderLines.map(line => `${line.id}:${line.itemType}:${line.itemId}`));
    return { ...receipt, supplierId: supplier[0]?.id ?? null, warehouseId: warehouse[0]?.id ?? null, poId: po[0]?.id ?? null, createdBy: null,
      lines: scoped.lines.map(line => ({ ...line, poLineId: line.poLineId && safePoLines.has(`${line.poLineId}:${line.itemType}:${line.itemId}`) ? line.poLineId : null })) };
  }
  return { ...receipt, lines };
}

export async function getSupplierAccount(dbClient: DbClient, supplierId: string) {
  const [supplier] = await dbClient
    .select()
    .from(suppliers)
    .where(eq(suppliers.id, supplierId))
    .limit(1);
  if (!supplier) throw new PurchaseError('المورد غير موجود', { status: 404 });

  const movements = await dbClient
    .select()
    .from(supplierAccountMovements)
    .where(eq(supplierAccountMovements.supplierId, supplierId))
    .orderBy(desc(supplierAccountMovements.createdAt))
    .limit(300);

  const receipts = await dbClient
    .select({
      id: goodsReceipts.id,
      grnNumber: goodsReceipts.grnNumber,
      receiptDate: goodsReceipts.receiptDate,
      total: goodsReceipts.total,
      isCredit: goodsReceipts.isCredit,
    })
    .from(goodsReceipts)
    .where(eq(goodsReceipts.supplierId, supplierId))
    .orderBy(desc(goodsReceipts.createdAt))
    .limit(100);

  const payments = await dbClient
    .select()
    .from(supplierPayments)
    .where(eq(supplierPayments.supplierId, supplierId))
    .orderBy(desc(supplierPayments.createdAt))
    .limit(100);

  return {
    supplier: { ...supplier, name: localizedName__purchasingservice(supplier.name), balance: supplier.balance },
    movements,
    receipts,
    payments,
  };
}

/**
 * تقرير مشتريات: إجمالي المشتريات والمدفوعات والرصيد لكل مورد.
 * نُجمّع كل جدول على حدة (GROUP BY) ثم ندمج في JS — تفادياً لعدم موثوقية
 * الاستعلامات الفرعية المترابطة في هذه النسخة من Drizzle.
 */
export async function purchasesSummary(dbClient: DbClient, filters: { section?: string | null; organizationId?: string | null } = {}) {
  // فلتر القسم: بدونه تختلط أقسام البرنامج في تقرير المشتريات وبطاقات الإحصائيات.
  // ونطاق المؤسسة على كل استعلام (صفوف قديمة بلا مؤسسة تبقى ظاهرة كالمعتاد).
  const orgScope = (col: typeof suppliers.organizationId | typeof goodsReceipts.organizationId | typeof supplierPayments.organizationId | typeof purchaseOrders.organizationId) =>
    filters.organizationId ? or(eq(col, filters.organizationId), isNull(col))! : undefined;
  const supplierConditions: SQL[] = [eq(suppliers.isActive, true), ...(orgScope(suppliers.organizationId) ? [orgScope(suppliers.organizationId)!] : [])];
  if (filters.section) supplierConditions.push(eq(suppliers.section, filters.section));

  const supplierRows = await dbClient
    .select({
      supplierId: suppliers.id,
      supplierName: suppliers.name,
      balance: suppliers.balance,
    })
    .from(suppliers)
    .where(and(...supplierConditions))
    .orderBy(desc(suppliers.createdAt));

  const receiptConditions: SQL[] = [eq(goodsReceipts.status, 'posted'), ...(orgScope(goodsReceipts.organizationId) ? [orgScope(goodsReceipts.organizationId)!] : [])];
  if (filters.section) receiptConditions.push(eq(goodsReceipts.section, filters.section));

  const receivedRows = await dbClient
    .select({
      supplierId: goodsReceipts.supplierId,
      total: sql<string>`COALESCE(SUM(${goodsReceipts.total}), 0)`,
    })
    .from(goodsReceipts)
    .where(and(...receiptConditions))
    .groupBy(goodsReceipts.supplierId);

  const paidRows = await dbClient
    .select({
      supplierId: supplierPayments.supplierId,
      total: sql<string>`COALESCE(SUM(${supplierPayments.amount}), 0)`,
    })
    .from(supplierPayments)
    .where(orgScope(supplierPayments.organizationId))
    .groupBy(supplierPayments.supplierId);

  const orderRows = await dbClient
    .select({
      supplierId: purchaseOrders.supplierId,
      count: sql<number>`COUNT(*)::int`,
    })
    .from(purchaseOrders)
    .where(and(
      filters.section ? eq(purchaseOrders.section, filters.section) : undefined,
      orgScope(purchaseOrders.organizationId),
    ))
    .groupBy(purchaseOrders.supplierId);

  const receivedMap = new Map(receivedRows.map((r) => [r.supplierId, r.total]));
  const paidMap = new Map(paidRows.map((r) => [r.supplierId, r.total]));
  const orderMap = new Map(orderRows.map((r) => [r.supplierId, r.count]));

  return supplierRows.map((r) => ({
    supplierId: r.supplierId,
    supplierName: localizedName__purchasingservice(r.supplierName),
    balance: r.balance,
    totalReceived: receivedMap.get(r.supplierId) ?? '0',
    totalPaid: paidMap.get(r.supplierId) ?? '0',
    ordersCount: orderMap.get(r.supplierId) ?? 0,
  }));
}

export { isZero };

/* ═════════ src/lib/purchase-returns-service.ts (مدمج) ═════════ */
/**
 * مرتجعات المشتريات — إرجاع بنود إذن استلام مرحَّل إلى المورد.
 * يعكس في معاملة واحدة: المخزون (بنفس تكلفة الاستلام الأصلية ومتوسطها)،
 * رصيد المورد أو استردادًا نقديًا، كمية الاستلام على أمر الشراء، وقيدًا
 * محاسبيًا متوازنًا. لا إعادة تسعير بسعر اليوم ولا رصيد مورد سالب صامت.
 */












export interface PurchaseReturnLineInput {
  receiptLineId: string;
  quantity: string | number;
  notes?: string | null;
}

export interface CreatePurchaseReturnParams {
  receiptId: string;
  lines: PurchaseReturnLineInput[];
  /** balance (افتراضي للاستلام الآجل) | cash (افتراضي للنقدي) */
  refundMethod?: PurchaseReturnRefundMethod;
  landedRecovered?: boolean;
  returnDate?: string | null;
  reason?: string | null;
  notes?: string | null;
  organizationId?: string | null;
  createdBy?: string | null;
}

const round2 = (v: Dec): Dec => dec(toFixed(v, 2));

async function loadItemRow(tx: DbExecutor, itemType: PurchaseItemType, itemId: string) {
  const table = itemType === 'raw_material' ? rawMaterials : itemType === 'packaging' ? packagingItems : products;
  const [row] = await tx.select().from(table).where(eq(table.id, itemId)).limit(1);
  return row ?? null;
}

export async function createPurchaseReturn(
  tx: DbExecutor,
  params: CreatePurchaseReturnParams,
  options: { strictWarehouse?: boolean } = {}
) {
  if (!params.receiptId) throw new PurchaseError('إذن الاستلام مطلوب');
  if (!Array.isArray(params.lines) || params.lines.length === 0) {
    throw new PurchaseError('يجب إضافة بند مرتجع واحد على الأقل');
  }
  if (params.refundMethod !== undefined && !['balance', 'cash'].includes(params.refundMethod)) {
    throw new PurchaseError('طريقة التسوية غير صالحة (balance أو cash)');
  }

  const [receipt] = await tx
    .select()
    .from(goodsReceipts)
    .where(eq(goodsReceipts.id, params.receiptId))
    .for('update')
    .limit(1);
  if (!receipt) throw new PurchaseError('إذن الاستلام غير موجود', { status: 404 });
  if (params.organizationId && receipt.organizationId && receipt.organizationId !== params.organizationId) {
    throw new PurchaseError('إذن الاستلام غير موجود', { status: 404 });
  }
  if (receipt.status !== 'posted') throw new PurchaseError('لا يمكن إرجاع بنود إذن استلام غير مرحَّل');

  const [supplier] = await tx
    .select()
    .from(suppliers)
    .where(eq(suppliers.id, receipt.supplierId))
    .for('update')
    .limit(1);
  if (!supplier) throw new PurchaseError('المورد غير موجود', { status: 404 });

  const receiptLines = await tx
    .select()
    .from(goodsReceiptLines)
    .where(eq(goodsReceiptLines.receiptId, receipt.id));
  if (receiptLines.length === 0) throw new PurchaseError('إذن الاستلام بلا بنود');
  const receiptLineById = new Map(receiptLines.map((l) => [l.id, l]));

  // مرتجعات سابقة مرحَّلة على نفس البنود — سقف الإرجاع تراكمي.
  const priorRows = await tx
    .select({
      receiptLineId: purchaseReturnLines.receiptLineId,
      quantity: purchaseReturnLines.quantity,
    })
    .from(purchaseReturnLines)
    .innerJoin(purchaseReturns, eq(purchaseReturnLines.returnId, purchaseReturns.id))
    .where(and(eq(purchaseReturns.receiptId, receipt.id), eq(purchaseReturns.status, 'posted')));
  const alreadyReturned = new Map<string, Dec>();
  for (const row of priorRows) {
    alreadyReturned.set(
      row.receiptLineId,
      add(alreadyReturned.get(row.receiptLineId) ?? dec(0), dec(row.quantity))
    );
  }

  // تجميع البنود المكررة قبل فحص السقف، وإلا تجاوز مجموعها المتاح.
  const aggregated = new Map<string, PurchaseReturnLineInput>();
  for (const line of params.lines) {
    if (!line?.receiptLineId) throw new PurchaseError('بند المرتجع يجب أن يرتبط ببند إذن استلام');
    const prev = aggregated.get(line.receiptLineId);
    if (prev) prev.quantity = toFixed(add(dec(prev.quantity), dec(line.quantity)), 6);
    else aggregated.set(line.receiptLineId, { ...line });
  }

  const unitRows = await tx.select().from(units);
  const unitMap = toUnitMap(unitRows.map((u) => ({
    id: u.id, symbol: u.symbol, type: u.type, conversionFactor: u.conversionFactor, isBase: u.isBase,
  })));
  const basePieceUnitId = unitRows.find((u) => u.type === 'piece' && u.isBase)?.id
    ?? unitRows.find((u) => u.type === 'piece')?.id ?? null;

  const receiptInventoryTotal = receiptLines.reduce<Dec>((s, l) => add(s, dec(l.lineTotal)), dec(0));
  const receiptLandedTotal = add(dec(receipt.shippingAmount), dec(receipt.customsAmount));
  const receiptTaxTotal = dec(receipt.taxAmount);

  const prepared: Array<{
    receiptLine: (typeof receiptLines)[number];
    itemType: PurchaseItemType;
    quantity: Dec;
    stockQuantity: Dec;
    stockUnitId: string | null;
    inventory: Dec;
    tax: Dec;
    landed: Dec;
    netGoods: Dec;
    payable: Dec;
    notes: string | null;
  }> = [];

  for (const input of aggregated.values()) {
    const receiptLine = receiptLineById.get(input.receiptLineId);
    if (!receiptLine) throw new PurchaseError('بند إذن الاستلام غير موجود في هذا الإذن');
    const quantity = dec(input.quantity);
    if (!gt(quantity, 0)) throw new PurchaseError('كمية المرتجع يجب أن تكون أكبر من صفر');
    const maxReturnable = maxReturnableQuantity(
      receiptLine.quantity,
      alreadyReturned.get(receiptLine.id) ?? dec(0)
    );
    if (gt(quantity, maxReturnable)) {
      throw new PurchaseError(
        `كمية المرتجع أكبر من المتاح. المتاح: ${toFixed(maxReturnable, 4)}`,
        { receiptLineId: receiptLine.id }
      );
    }
    const itemType = receiptLine.itemType as PurchaseItemType;
    const item = await loadItemRow(tx, itemType, receiptLine.itemId);
    if (!item) throw new PurchaseError('صنف بند الاستلام غير موجود');

    // نفس تحويل وحدة الشراء إلى وحدة التخزين الذي حدث عند الاستلام.
    const stockUnitId = (item as { unitId?: string | null }).unitId ?? basePieceUnitId;
    let stockQuantity = quantity;
    if (receiptLine.unitId && stockUnitId && receiptLine.unitId !== stockUnitId) {
      try {
        stockQuantity = convertQuantity(quantity, receiptLine.unitId, stockUnitId, unitMap,
          (item as { density?: string | null }).density, { requireDensity: true });
      } catch (error) {
        if (error instanceof UnitConversionError) throw new PurchaseError(error.message);
        throw error;
      }
    }

    const amounts = receiptLineReturnAmounts({
      receiptLineQuantity: receiptLine.quantity,
      receiptLineInventoryValue: receiptLine.lineTotal,
      receiptInventoryTotal,
      receiptTaxTotal,
      receiptLandedTotal,
      returnQuantity: quantity,
    });
    // تقريب البند أولًا واشتقاق الصافي/المستحق منه، فيتوازن القيد بالقرش
    // وتطابق إجماليات الرأس مجموع البنود المحفوظة.
    const inventory = round2(amounts.inventory);
    const tax = round2(amounts.tax);
    const landed = round2(amounts.landed);
    prepared.push({
      receiptLine,
      itemType,
      quantity,
      stockQuantity,
      stockUnitId,
      inventory,
      tax,
      landed,
      netGoods: sub(inventory, landed),
      payable: sub(add(inventory, tax), landed),
      notes: input.notes?.trim() || null,
    });
  }

  const subtotal = prepared.reduce<Dec>((s, l) => add(s, l.netGoods), dec(0));
  const taxTotal = prepared.reduce<Dec>((s, l) => add(s, l.tax), dec(0));
  const landedTotal = prepared.reduce<Dec>((s, l) => add(s, l.landed), dec(0));
  const inventoryTotal = prepared.reduce<Dec>((s, l) => add(s, l.inventory), dec(0));
  const payableTotal = prepared.reduce<Dec>((s, l) => add(s, l.payable), dec(0));

  const refundMethod: PurchaseReturnRefundMethod =
    params.refundMethod ?? (receipt.isCredit ? 'balance' : 'cash');
  const settlement = settlePurchaseReturn({
    payable: payableTotal,
    landed: landedTotal,
    landedRecovered: Boolean(params.landedRecovered),
    refundMethod,
    supplierBalance: supplier.balance ?? '0',
  });

  const now = new Date();
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext('doc-number:purchase-return'))`);
  const numberRows = await tx
    .select({ returnNumber: purchaseReturns.returnNumber })
    .from(purchaseReturns)
    .where(sql`${purchaseReturns.returnNumber} LIKE ${`PR-${now.getFullYear()}-%`}`);
  const returnNumber = seqNumberFor('PR', now, maxFromNumbers(numberRows.map((r) => r.returnNumber), 'PR', now.getFullYear()));
  const returnId = uuidv4();

  const [created] = await tx
    .insert(purchaseReturns)
    .values({
      id: returnId,
      organizationId: params.organizationId || receipt.organizationId || null,
      section: receipt.section,
      returnNumber,
      receiptId: receipt.id,
      supplierId: receipt.supplierId,
      returnDate: params.returnDate ? new Date(params.returnDate) : now,
      status: 'posted',
      refundMethod,
      landedRecovered: Boolean(params.landedRecovered),
      subtotal: toFixed(subtotal, 2),
      taxAmount: toFixed(taxTotal, 2),
      landedAmount: toFixed(landedTotal, 2),
      inventoryAmount: toFixed(inventoryTotal, 2),
      total: toFixed(payableTotal, 2),
      balanceApplied: toFixed(settlement.balanceApplied, 2),
      refundAmount: toFixed(settlement.cashRefund, 2),
      currencyCode: receipt.currencyCode,
      baseCurrencyCode: receipt.baseCurrencyCode,
      exchangeRate: receipt.exchangeRate,
      warehouseId: receipt.warehouseId,
      reason: params.reason?.trim() || null,
      notes: params.notes?.trim() || null,
      createdBy: params.createdBy || null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  await tx.insert(purchaseReturnLines).values(
    prepared.map((l) => ({
      id: uuidv4(),
      returnId,
      receiptLineId: l.receiptLine.id,
      itemType: l.itemType,
      itemId: l.receiptLine.itemId,
      unitId: l.receiptLine.unitId,
      quantity: toFixed(l.quantity, 4),
      stockQuantity: toFixed(l.stockQuantity, 4),
      unitPrice: l.receiptLine.unitPrice,
      lineTotal: toFixed(l.inventory, 2),
      payableAmount: toFixed(l.payable, 2),
      taxAmount: toFixed(l.tax, 2),
      batchNumber: l.receiptLine.batchNumber,
      notes: l.notes,
      createdAt: now,
    }))
  );

  // إخراج المخزون وعكس متوسط التكلفة بنفس تكلفة وحدة الاستلام الأصلية.
  for (const line of prepared) {
    const item = await loadItemRow(tx, line.itemType, line.receiptLine.itemId);
    const currentQty = item ? dec(item.currentQuantity) : dec(0);
    const currentAvg = item ? dec((item as { avgCost?: string }).avgCost ?? '0') : dec(0);
    await moveStock(tx, {
      itemType: line.itemType,
      itemId: line.receiptLine.itemId,
      delta: sub(dec(0), line.stockQuantity),
      movementType: 'return',
      referenceType: 'purchase_return',
      referenceId: returnId,
      unitId: line.stockUnitId,
      warehouseId: receipt.warehouseId,
      strictWarehouse: options.strictWarehouse,
      organizationId: params.organizationId || receipt.organizationId || null,
      createdBy: params.createdBy || null,
      notes: `مرتجع مشتريات ${returnNumber} — إذن ${receipt.grnNumber}`,
    });
    const returnUnitCost = gt(line.stockQuantity, 0) ? div(line.inventory, line.stockQuantity) : dec(0);
    const newAvg = avgCostAfterReturn({
      currentQuantity: currentQty,
      currentAvg,
      returnStockQuantity: line.stockQuantity,
      returnUnitCost,
    });
    const table = line.itemType === 'raw_material' ? rawMaterials
      : line.itemType === 'packaging' ? packagingItems : products;
    await tx.update(table).set({ avgCost: toFixed(newAvg, 6), updatedAt: now })
      .where(eq(table.id, line.receiptLine.itemId));
  }

  // عكس كمية الاستلام على بنود أمر الشراء وإعادة حساب حالته.
  const affectedPoIds = new Set<string>();
  for (const line of prepared) {
    if (!line.receiptLine.poLineId) continue;
    const [poLine] = await tx
      .select()
      .from(purchaseOrderLines)
      .where(eq(purchaseOrderLines.id, line.receiptLine.poLineId))
      .for('update')
      .limit(1);
    if (!poLine) continue;
    const receivedAfter = sub(dec(poLine.receivedQuantity), line.quantity);
    await tx.update(purchaseOrderLines)
      .set({ receivedQuantity: toFixed(gt(receivedAfter, 0) ? receivedAfter : dec(0), 4) })
      .where(eq(purchaseOrderLines.id, poLine.id));
    affectedPoIds.add(poLine.poId);
  }
  for (const poId of affectedPoIds) {
    const poLines = await tx.select().from(purchaseOrderLines).where(eq(purchaseOrderLines.poId, poId));
    const fullyReceived = poLines.every((l) => gte(dec(l.receivedQuantity), dec(l.quantity)));
    const anyReceived = poLines.some((l) => gt(dec(l.receivedQuantity), 0));
    await tx.update(purchaseOrders)
      .set({ status: fullyReceived ? 'received' : anyReceived ? 'partial' : 'approved', updatedAt: now })
      .where(eq(purchaseOrders.id, poId));
  }

  // رصيد المورد: يُخصم منه المطبَّق فقط، والفائض استرداد نقدي في القيد.
  if (gt(settlement.balanceApplied, 0)) {
    const balanceBefore = dec(supplier.balance);
    const balanceAfter = sub(balanceBefore, settlement.balanceApplied);
    await tx.update(suppliers)
      .set({ balance: toFixed(balanceAfter, 2), updatedAt: now })
      .where(eq(suppliers.id, supplier.id));
    await tx.insert(supplierAccountMovements).values({
      id: uuidv4(),
      supplierId: supplier.id,
      movementType: 'debit',
      amount: toFixed(settlement.balanceApplied, 2),
      balanceBefore: toFixed(balanceBefore, 2),
      balanceAfter: toFixed(balanceAfter, 2),
      referenceType: 'purchase_return',
      referenceId: returnId,
      description: `مرتجع مشتريات ${returnNumber} — إذن ${receipt.grnNumber}`,
      createdAt: now,
    });
  }

  // القيد: مورد/نقدي/مصروف landed مدين — مخزون وضريبة دائن.
  const byType = new Map<string, Dec>();
  for (const l of prepared) {
    const key = l.itemType === 'raw_material' ? 'inv_raw' : l.itemType === 'packaging' ? 'inv_packaging' : 'inv_product';
    byType.set(key, add(byType.get(key) ?? dec(0), l.inventory));
  }
  await postEntry(tx, {
    sourceType: 'purchase_return',
    sourceId: returnId,
    description: `مرتجع مشتريات ${returnNumber} — إذن ${receipt.grnNumber}`,
    date: now,
    section: receipt.section,
    organizationId: params.organizationId || receipt.organizationId || null,
    createdBy: params.createdBy || null,
    lines: [
      { account: 'ap_suppliers', debit: settlement.balanceApplied, partyType: 'supplier', partyId: supplier.id },
      { account: 'cash', debit: settlement.cashRefund },
      { account: 'expense_misc', debit: settlement.landedExpense },
      ...[...byType].map(([account, v]) => ({ account, credit: v })),
      { account: 'tax_payable', credit: taxTotal },
    ],
  });

  return {
    purchaseReturn: created,
    balanceApplied: toFixed(settlement.balanceApplied, 2),
    refundAmount: toFixed(settlement.cashRefund, 2),
  };
}

export async function listPurchaseReturns(
  dbClient: DbClient,
  filters: { supplierId?: string | null; receiptId?: string | null; section?: string | null; limit?: number; organizationId?: string } = {}
) {
  const conditions = [];
  if (filters.organizationId) {
    conditions.push(or(eq(purchaseReturns.organizationId, filters.organizationId), isNull(purchaseReturns.organizationId))!);
  }
  if (filters.supplierId) conditions.push(eq(purchaseReturns.supplierId, filters.supplierId));
  if (filters.receiptId) conditions.push(eq(purchaseReturns.receiptId, filters.receiptId));
  if (filters.section) conditions.push(eq(purchaseReturns.section, filters.section));
  return dbClient
    .select()
    .from(purchaseReturns)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(purchaseReturns.createdAt))
    .limit(Math.min(500, filters.limit || 100));
}

export async function getPurchaseReturn(dbClient: DbClient, id: string, organizationId?: string) {
  const [row] = await dbClient
    .select()
    .from(purchaseReturns)
    .where(and(
      eq(purchaseReturns.id, id),
      organizationId
        ? or(eq(purchaseReturns.organizationId, organizationId), isNull(purchaseReturns.organizationId))
        : undefined
    ))
    .limit(1);
  if (!row) return null;
  const lines = await dbClient
    .select()
    .from(purchaseReturnLines)
    .where(eq(purchaseReturnLines.returnId, id));
  return { ...row, lines };
}

/* ═════════ src/lib/sales-service.ts (مدمج) ═════════ */
/**
 * خدمة المبيعات — إنشاء الفاتورة، خصم المخزون، حساب التكلفة والربح،
 * تحديث حساب العميل، الإلغاء، والمرتجعات. كل شيء داخل معاملة واحدة.
 */











export class SalesError extends Error {
  status = 400;
  details?: unknown;
  constructor(message: string, details?: unknown) {
    super(message);
    this.name = 'SalesError';
    this.details = details;
    // بعض الاستدعاءات تمرّر { status: 404 } كتفاصيل — نرفع الحالة الصحيحة للاستجابة.
    if (details && typeof details === 'object' && 'status' in details) {
      const status = Number((details as { status?: unknown }).status);
      if (Number.isInteger(status) && status >= 400 && status <= 599) this.status = status;
    }
  }
}

export interface SaleItemInput {
  productId: string;
  quantity: string | number;
  unitPrice?: string | number;
  discountAmount?: string | number;
  notes?: string;
}

export interface SalePaymentInput {
  method: 'cash' | 'bank_transfer' | 'vodafone_cash' | 'instapay' | 'other';
  amount: string | number;
  referenceNumber?: string;
}

export interface CreateSaleParams {
  customerId: string;
  section: 'detergents';
  items: SaleItemInput[];
  discountAmount?: string | number;
  discountPercentage?: string | number;
  taxAmount?: string | number;
  taxPercentage?: string | number;
  paidAmount?: string | number;
  paymentMethod?: 'cash' | 'bank_transfer' | 'vodafone_cash' | 'instapay' | 'other';
  /** دفعات متعددة (دفع مختلط) — تتجاوز paidAmount/paymentMethod عند تمريرها. */
  payments?: SalePaymentInput[];
  /** ربط الفاتورة بوردية كاشير مفتوحة. */
  shiftId?: string | null;
  dueDate?: string | null;
  notes?: string;
  organizationId?: string | null;
  createdBy?: string | null;
  // Phase 1d: عملة العملية (اختيارية — الافتراضي = isDefault من جدول currencies).
  currencyCode?: string | null;
  /**
   * المرحلة 2: نوع سعر الفاتورة (جملة/تجزئة) وقائمة أسعار صريحة.
   * عند طلب أيٍّ منهما — أو وجود قائمة معيّنة للعميل — يُحسب السعر من
   * القائمة/نوع السعر ولا يُؤخذ unitPrice المُرسل (الواجهات الحالية ترسل
   * سعر التجزئة دائمًا)، إلا إذا كان priceOverride=true فيُحترم السعر اليدوي.
   * بدون أيٍّ منها يبقى السلوك القديم: unitPrice أو سعر تجزئة المنتج.
   */
  priceType?: PriceType | string | null;
  priceListId?: string | null;
  priceOverride?: boolean;
}



const PAYMENT_METHODS = new Set(['cash', 'bank_transfer', 'vodafone_cash', 'instapay', 'other']);

function statusFor(total: Dec, paid: Dec): 'paid' | 'partially_paid' | 'confirmed' {
  if (gte(paid, total)) return 'paid';
  if (gt(paid, 0)) return 'partially_paid';
  return 'confirmed';
}

/** Phase 1d: تثبيت عملة الفاتورة وقت إنشائها (لا إعادة تقييم لاحقًا). */
async function loadPinnedCurrency__salesservice(tx: DbExecutor, requested?: string | null, tenantId?: string) {
  const rows = await (tx as DbExecutor).select().from(currencies)
    .where(tenantId ? or(eq(currencies.organizationId, tenantId), isNull(currencies.organizationId)) : undefined);
  const norm = (c?: string | null) => String(c || '').trim().toUpperCase();
  const baseRow = rows.find((r) => r.isDefault) || rows.find((r) => norm(r.code) === DEFAULT_CURRENCY_CODE);
  const base = baseRow ? norm(baseRow.code) : DEFAULT_CURRENCY_CODE;
  const code = norm(requested) || base;
  const row = rows.find((r) => norm(r.code) === code);
  if (!row) throw new SalesError(`عملة غير موجودة: ${code}`);
  if (!row.isActive) throw new SalesError(`عملة غير نشطة: ${code}`);
  const rate = String((row as { rate?: unknown }).rate ?? '1');
  if (!Number.isFinite(Number(rate)) || Number(rate) <= 0) throw new SalesError(`سعر صرف غير صالح: ${code}`);
  return { currencyCode: code, baseCurrencyCode: base, exchangeRate: code === base ? '1' : rate };
}

export async function createSale(tx: DbExecutor, params: CreateSaleParams, options: { tenantOrganizationId?: string } = {}) {
  const tenantId = options.tenantOrganizationId;
  const owned = (owner: string | null) => !owner || owner === tenantId;
  const sectionMatches = (section: string | null) => !section || section === params.section;
  const amount = (value: unknown, required = false) => value == null || value === '' ? !required : /^\d{1,10}(?:\.\d{1,4})?$/.test(String(value));
  if (tenantId) {
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuid.test(params.customerId || '') || !Array.isArray(params.items) || params.items.length !== 1 || !uuid.test(params.items[0]?.productId || '')) throw new SalesError('البيع التجريبي يتطلب عميلًا وبند منتج واحد');
    if (params.shiftId) throw new SalesError('البيع في وردية غير متاح في تجربة العزل');
    const item = params.items[0];
    if (!amount(item.quantity, true) || !amount(item.unitPrice) || !amount(item.discountAmount) ||
        !amount(params.discountAmount) || !amount(params.discountPercentage) || !amount(params.taxAmount) || !amount(params.taxPercentage) || !amount(params.paidAmount) ||
        Number(params.discountPercentage || 0) > 100 || Number(params.taxPercentage || 0) > 100 ||
        (params.dueDate && Number.isNaN(Date.parse(params.dueDate))) ||
        (params.payments && (!Array.isArray(params.payments) || params.payments.length > 10 || params.payments.some(p => !p || !amount(p.amount, true))))) throw new SalesError('قيم البيع غير صالحة');
    if (params.currencyCode) {
      const [currency] = await tx.select().from(currencies).where(eq(currencies.code, params.currencyCode.trim().toUpperCase())).limit(1);
      if (!currency || !currency.isActive || !owned(currency.organizationId)) throw new SalesError('العملة غير متاحة');
    }
  }
  if (!params.customerId) throw new SalesError('العميل مطلوب');
  if (!params.items || params.items.length === 0) throw new SalesError('يجب إضافة منتج واحد على الأقل');

  const [customer] = await (tx as DbExecutor)
    .select()
    .from(customers)
    .where(eq(customers.id, params.customerId))
    .for('update')
    .limit(1);
  if (!customer || (tenantId && (!customer.isActive || !owned(customer.organizationId) || !sectionMatches(customer.section)))) throw new SalesError('العميل غير موجود', { status: 404 });

  const now = new Date();
  const invoiceId = uuidv4();
  // عملة الفاتورة تُثبّت قبل التسعير: المبالغ المُدخلة بعملة الفاتورة،
  // والمخزَّن والمرحَّل ورصيد العميل بالعملة الأساسية (مرآة استلام المشتريات).
  const currencyPin = await loadPinnedCurrency__salesservice(tx, params.currencyCode, tenantId);
  const exchangeRate = dec(currencyPin.exchangeRate);
  if (currencyPin.currencyCode !== currencyPin.baseCurrencyCode && !gt(exchangeRate, 0)) {
    throw new SalesError(`سعر صرف غير صالح لعملة الفاتورة: ${currencyPin.currencyCode}`);
  }
  // ---- المرحلة 2: حلّ قائمة الأسعار/نوع السعر قبل تسعير البنود ----
  if (!isValidPriceTypeInput(params.priceType)) {
    throw new SalesError('نوع السعر غير صالح (retail أو wholesale)');
  }
  const requestedPriceType = parsePriceType(params.priceType);
  const candidateLists = await (tx as DbExecutor)
    .select()
    .from(priceLists)
    .where(and(
      or(eq(priceLists.section, params.section), isNull(priceLists.section)),
      tenantId ? or(eq(priceLists.organizationId, tenantId), isNull(priceLists.organizationId)) : undefined,
    ));
  const chosen = choosePriceList(candidateLists, {
    requestedId: params.priceListId ?? null,
    customerListId: customer.priceListId ?? null,
    priceType: requestedPriceType,
    section: params.section,
    at: now,
  });
  if (chosen.error) throw new SalesError(chosen.error);
  // التسعير المحسوب يتغلّب على unitPrice فقط عند طلب صريح أو قائمة سارية فعلًا
  // (قائمة عميل منتهية بلا بديل لا تلغي سعرًا يدويًا متفقًا عليه).
  const pricingRequested = Boolean(params.priceListId || requestedPriceType || chosen.list);
  const chosenListItems = chosen.list
    ? await (tx as DbExecutor)
        .select()
        .from(priceListItems)
        .where(and(
          eq(priceListItems.priceListId, chosen.list.id),
          inArray(priceListItems.productId, params.items.map((i) => i.productId)),
        ))
    : [];

  const prepared: Array<{
    productId: string;
    quantity: Dec;
    unitPrice: Dec;
    priceSource: PriceSource;
    discount: Dec;
    total: Dec;
    cost: Dec;
    costTotal: Dec;
    warehouseId?: string;
    notes?: string;
  }> = [];

  for (const item of params.items) {
    const quantity = dec(item.quantity);
    if (quantity <= 0n) throw new SalesError('كمية البيع يجب أن تكون أكبر من صفر');

    const [product] = await (tx as DbExecutor)
      .select()
      .from(products)
      .where(eq(products.id, item.productId))
      .for('update')
      .limit(1);
    if (!product || (tenantId && (!owned(product.organizationId) || !sectionMatches(product.section)))) throw new SalesError('أحد المنتجات غير موجود', { status: 404 });
    if (!product.isActive) throw new SalesError(`المنتج «${localizedName__salesservice(product.name)}» غير نشط`);

    // سعر يدوي صريح يُحترم دائمًا مع priceOverride، وبدون أي طلب تسعير
    // (سلوك الواجهات الحالية). عند طلب قائمة/نوع سعر أو قائمة عميل معيّنة
    // يحلّ السعر المحسوب محلّ unitPrice المُرسل حتى لا يبقى سعر الجملة ميتًا.
    const hasExplicitPrice = item.unitPrice !== undefined && item.unitPrice !== null;
    let unitPrice: Dec;
    let priceSource: PriceSource;
    if (hasExplicitPrice && (params.priceOverride || !pricingRequested)) {
      unitPrice = dec(item.unitPrice);
      priceSource = 'explicit';
    } else {
      const resolved = resolveDefaultUnitPriceBase({
        product,
        priceType: chosen.priceType,
        listItems: chosenListItems,
        quantity,
      });
      unitPrice = div(resolved.priceBase, exchangeRate);
      priceSource = resolved.source;
    }
    if (lt(unitPrice, 0)) throw new SalesError('سعر الوحدة لا يمكن أن يكون سالباً');
    const discount = dec(item.discountAmount ?? '0');
    const lineTotal = sub(mul(quantity, unitPrice), discount);
    if (lt(lineTotal, 0)) throw new SalesError('إجمالي البند لا يمكن أن يكون سالباً');

    const available = sub(dec(product.currentQuantity), dec(product.reservedQuantity));
    if (gt(quantity, available)) {
      throw new SalesError(
        `الرصيد المتاح من «${localizedName__salesservice(product.name)}» غير كافٍ. المتاح: ${toFixed(available, 4)}، المطلوب: ${toFixed(quantity, 4)}`,
        { productId: product.id, available: toFixed(available, 4), required: toFixed(quantity, 4) }
      );
    }

    let warehouseId: string | undefined;
    if (tenantId) {
      // A sale may draw from one authorized warehouse with enough unreserved stock.
      // The product lock is held until commit; warehouse stock is rechecked by moveStock.
      const [stock] = await tx.select({ warehouseId: warehouseStocks.warehouseId }).from(warehouseStocks)
        .innerJoin(warehouses, eq(warehouses.id, warehouseStocks.warehouseId))
        .where(and(eq(warehouseStocks.itemType, 'product'), eq(warehouseStocks.itemId, product.id),
          eq(warehouses.isActive, true), or(eq(warehouses.organizationId, tenantId), isNull(warehouses.organizationId)),
          or(eq(warehouses.section, params.section), isNull(warehouses.section)),
          sql`${warehouseStocks.quantity} - ${warehouseStocks.reservedQuantity} >= ${toFixed(quantity, 4)}`))
        .orderBy(desc(warehouseStocks.quantity), warehouses.id).limit(1);
      if (!stock) throw new SalesError('لا يوجد مستودع مسموح به يملك رصيدًا كافيًا', { status: 409 });
      warehouseId = stock.warehouseId;
    }
    // COGS from moving-average cost, not the last production batch.
    const unitCost = cogsUnitCost(product);
    prepared.push({
      productId: product.id,
      quantity,
      unitPrice,
      priceSource,
      discount,
      total: lineTotal,
      cost: unitCost,
      costTotal: mul(quantity, unitCost),
      warehouseId,
      notes: item.notes,
    });
  }

  const subtotal = prepared.reduce<bigint>((s, i) => s + i.total, 0n);
  const discount = gt(dec(params.discountAmount ?? '0'), 0)
    ? dec(params.discountAmount ?? '0')
    : percentOf(subtotal, dec(params.discountPercentage ?? '0'));
  const taxable = sub(subtotal, discount);
  if (tenantId && lt(taxable, 0)) throw new SalesError('الخصم يتجاوز إجمالي الفاتورة');
  const tax = gt(dec(params.taxAmount ?? '0'), 0)
    ? dec(params.taxAmount ?? '0')
    : percentOf(taxable, dec(params.taxPercentage ?? '0'));
  const total = add(taxable, tax);
  if (lt(total, 0)) throw new SalesError('إجمالي الفاتورة لا يمكن أن يكون سالباً');

  // ---- الدفعات (مفردة أو مختلطة) ----
  const inputPayments = Array.isArray(params.payments) && params.payments.length > 0 ? params.payments : null;
  let requestedPaid: Dec;
  let cashTendered = 0n;
  const tenderRows: Array<{ method: SalePaymentInput['method']; amount: Dec; referenceNumber: string | null }> = [];

  if (inputPayments) {
    requestedPaid = 0n;
    for (const payment of inputPayments) {
      if (!PAYMENT_METHODS.has(payment.method)) {
        throw new SalesError('طريقة دفع غير معروفة');
      }
      const amount = dec(payment.amount ?? '0');
      if (lt(amount, 0)) throw new SalesError('مبلغ الدفعة لا يمكن أن يكون سالباً');
      if (isZero(amount)) continue;
      requestedPaid = add(requestedPaid, amount);
      if (payment.method === 'cash') cashTendered = add(cashTendered, amount);
      tenderRows.push({
        method: payment.method,
        amount,
        referenceNumber: payment.referenceNumber?.trim() || null,
      });
    }
  } else {
    requestedPaid = dec(params.paidAmount ?? '0');
    if (lt(requestedPaid, 0)) throw new SalesError('المبلغ المدفوع لا يمكن أن يكون سالباً');
    if (gt(requestedPaid, 0)) {
      const method = params.paymentMethod || 'cash';
      if (!PAYMENT_METHODS.has(method)) throw new SalesError('طريقة دفع غير معروفة');
      if (method === 'cash') cashTendered = requestedPaid;
      tenderRows.push({ method, amount: requestedPaid, referenceNumber: null });
    }
  }

  const paid = minDec(requestedPaid, total);
  const change = sub(requestedPaid, paid);
  if (gt(change, cashTendered)) {
    throw new SalesError('المبلغ المدفوع يتجاوز الإجمالي بدون نقدي كافٍ للفكة');
  }
  const remaining = sub(total, paid);

  // العميل النقدي النظامي لا يحمل أرصدة آجلة.
  if (remaining > 0n && typeof customer.code === 'string' && customer.code.startsWith('CASH-')) {
    throw new SalesError('البيع الآجل غير مسموح للعميل النقدي. اختر عميلاً آخر أو ادفع كامل المبلغ.');
  }

  // توزيع المدفوع فعلياً على طرق الدفع (دون تجاوز إجمالي الفاتورة).
  const allocations: Array<{ method: SalePaymentInput['method']; amount: Dec; referenceNumber: string | null }> = [];
  let toAllocate = paid;
  for (const row of tenderRows) {
    if (!gt(toAllocate, 0)) break;
    const applied = minDec(row.amount, toAllocate);
    if (gt(applied, 0)) {
      allocations.push({ method: row.method, amount: applied, referenceNumber: row.referenceNumber });
      toAllocate = sub(toAllocate, applied);
    }
  }

  const effectivePaymentMethod: CreateSaleParams['paymentMethod'] | null =
    allocations.length === 1 ? allocations[0].method : allocations.length > 1 ? 'other' : null;

  // من هنا كل المبالغ بالعملة الأساسية: الفاتورة والبنود والعميل والقيود والدفعات.
  const costTotalFx = prepared.reduce<bigint>((s, i) => s + i.costTotal, 0n);
  const base = saleAmountsBase({ subtotal, discount, tax, paid, costTotal: costTotalFx, exchangeRate });
  const changeBase = toBaseCurrency(change, exchangeRate);
  // تحويل توزيع الدفعات مع ضبط فرق التقريب على آخر دفعة حتى يساوي المدفوع بالأساسية.
  let allocatedBase = 0n;
  allocations.forEach((row, index) => {
    row.amount = index === allocations.length - 1
      ? sub(base.paid, allocatedBase)
      : toBaseCurrency(row.amount, exchangeRate);
    allocatedBase = add(allocatedBase, row.amount);
  });

  // ---- التحقق من الوردية ----
  if (params.shiftId) {
    const [shift] = await (tx as DbExecutor)
      .select()
      .from(posShifts)
      .where(eq(posShifts.id, params.shiftId))
      .for('update')
      .limit(1);
    if (!shift) throw new SalesError('الوردية غير موجودة', { status: 404 });
    if (shift.status !== 'open') throw new SalesError('لا يمكن البيع في وردية مغلقة');
    if (shift.section && shift.section !== params.section) {
      throw new SalesError('الوردية المفتوحة تخص قسماً آخر');
    }
  }

  const costTotal = costTotalFx;
  // الربح = الإيراد بعد الخصم قبل الضريبة (بالأساسية) − تكلفة البضاعة المباعة
  const profit = base.profit;

  // ترقيم آمن بدون سباق COUNT(*)+1: نقرأ أكبر رقم ظاهري لهذه السنة (مع قفل ضمن نفس المعاملة)
  const year = now.getFullYear();
  const salePrefix = `INV-${year}-`;
  await (tx as DbExecutor).execute(sql`select pg_advisory_xact_lock(hashtext('doc-number:invoice'))`);
  const numberRows = await (tx as DbExecutor)
    .select({ invoiceNumber: invoices.invoiceNumber })
    .from(invoices)
    .where(sql`${invoices.invoiceNumber} LIKE ${salePrefix + '%'}`);
  const maxSeq = maxFromNumbers(numberRows.map((r) => r.invoiceNumber), 'INV', year);
  const invoiceNumber = invoiceNumberFor(now, maxSeq);

  const [invoice] = await (tx as DbExecutor)
    .insert(invoices)
    .values({
      id: invoiceId,
      organizationId: params.organizationId || null,
      section: params.section,
      invoiceNumber,
      customerId: params.customerId,
      posShiftId: params.shiftId || null,
      invoiceDate: now,
      dueDate: params.dueDate ? new Date(params.dueDate) : null,
      subtotal: toFixed(base.subtotal, 2),
      discountAmount: toFixed(base.discount, 2),
      discountPercentage: toFixed(dec(params.discountPercentage ?? '0'), 2),
      taxAmount: toFixed(base.tax, 2),
      taxPercentage: toFixed(dec(params.taxPercentage ?? '0'), 2),
      total: toFixed(base.total, 2),
      paidAmount: toFixed(base.paid, 2),
      remainingAmount: toFixed(base.remaining, 2),
      status: statusFor(base.total, base.paid),
      costTotal: toFixed(costTotal, 2),
      profit: toFixed(profit, 2),
      paymentMethod: effectivePaymentMethod,
      // Phase 1d: تثبيت عملة الفاتورة وقت إنشائها (NULL للسجلات القديمة — لا تخمين EGP).
      currencyCode: currencyPin.currencyCode,
      baseCurrencyCode: currencyPin.baseCurrencyCode,
      exchangeRate: currencyPin.exchangeRate,
      priceType: chosen.priceType,
      priceListId: chosen.list?.id ?? null,
      notes: params.notes || null,
      createdBy: params.createdBy || null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  await (tx as DbExecutor).insert(invoiceItems).values(
    prepared.map((item) => ({
      id: uuidv4(),
      invoiceId,
      productId: item.productId,
      quantity: toFixed(item.quantity, 4),
      unitPrice: toFixed(item.unitPrice, 4),
      discountAmount: toFixed(toBaseCurrency(item.discount, exchangeRate), 2),
      total: toFixed(toBaseCurrency(item.total, exchangeRate), 2),
      costAtTime: toFixed(item.cost, 4),
      priceSource: item.priceSource,
      notes: item.notes || null,
    }))
  );

  for (const item of prepared) {
    await moveStock(tx, {
      itemType: 'product',
      itemId: item.productId,
      delta: -item.quantity,
      movementType: 'sale',
      referenceType: 'invoice',
      referenceId: invoiceId,
      warehouseId: item.warehouseId,
      strictWarehouse: Boolean(tenantId),
      organizationId: params.organizationId,
      notes: `فاتورة ${invoiceNumber}`,
    });
  }

  const balanceBefore = dec(customer.balance);
  const balanceAfterInvoice = add(balanceBefore, base.total);
  const balanceAfter = sub(balanceAfterInvoice, base.paid);

  await (tx as DbExecutor)
    .update(customers)
    .set({
      balance: toFixed(balanceAfter, 2),
      totalPurchases: toFixed(add(dec(customer.totalPurchases), base.total), 2),
      totalPayments: toFixed(add(dec(customer.totalPayments), base.paid), 2),
      updatedAt: now,
    })
    .where(eq(customers.id, params.customerId));

  await (tx as DbExecutor).insert(customerAccountMovements).values({
    id: uuidv4(),
    customerId: params.customerId,
    movementType: 'debit',
    amount: toFixed(base.total, 2),
    balanceBefore: toFixed(balanceBefore, 2),
    balanceAfter: toFixed(balanceAfterInvoice, 2),
    referenceType: 'invoice',
    referenceId: invoiceId,
    description: `فاتورة رقم ${invoiceNumber}`,
    createdAt: now,
  });

  // الترحيل المحاسبي للفاتورة (شغال في الوضعين — المفتاح بيخفي الشاشات بس)
  await postEntry(tx, {
    sourceType: 'invoice',
    sourceId: invoiceId,
    description: `فاتورة ${invoiceNumber}`,
    date: now,
    section: params.section ?? null,
    organizationId: params.organizationId || null,
    createdBy: params.createdBy || null,
    lines: [
      { account: 'ar_customers', debit: base.total, partyType: 'customer', partyId: params.customerId },
      { account: 'sales', credit: base.taxable },
      { account: 'tax_payable', credit: base.tax },
      { account: 'cogs', debit: costTotal },
      { account: 'inv_product', credit: costTotal },
    ],
  });

  if (gt(base.paid, 0)) {
    await (tx as DbExecutor).insert(customerAccountMovements).values({
      id: uuidv4(),
      customerId: params.customerId,
      movementType: 'credit',
      amount: toFixed(base.paid, 2),
      balanceBefore: toFixed(balanceAfterInvoice, 2),
      balanceAfter: toFixed(balanceAfter, 2),
      referenceType: 'payment',
      referenceId: invoiceId,
      description: `دفعة على فاتورة ${invoiceNumber}`,
      createdAt: now,
    });

    await (tx as DbExecutor).insert(payments).values(
      allocations.map((row) => ({
        id: uuidv4(),
        organizationId: params.organizationId || null,
        customerId: params.customerId,
        invoiceId,
        amount: toFixed(row.amount, 2),
        paymentMethod: row.method,
        paymentDate: now,
        referenceNumber: row.referenceNumber,
        notes: `دفعة فاتورة ${invoiceNumber}`,
        createdBy: params.createdBy || null,
        createdAt: now,
      }))
    );

    await (tx as DbExecutor).insert(invoicePayments).values(
      allocations.map((row) => ({
        id: uuidv4(),
        organizationId: params.organizationId || null,
        invoiceId,
        method: row.method,
        amount: toFixed(row.amount, 2),
        referenceNumber: row.referenceNumber,
        notes: `دفعة فاتورة ${invoiceNumber}`,
        createdAt: now,
      }))
    );

    await postEntry(tx, {
      sourceType: 'invoice_payment',
      sourceId: invoiceId,
      description: `دفعة فاتورة ${invoiceNumber}`,
      date: now,
      section: params.section ?? null,
      organizationId: params.organizationId || null,
      createdBy: params.createdBy || null,
      lines: [
        ...allocations.map((a) => ({ account: methodAccountKey(a.method), debit: a.amount })),
        { account: 'ar_customers', credit: base.paid, partyType: 'customer' as const, partyId: params.customerId },
      ],
    });
  }

  return {
    invoice,
    change: toFixed(changeBase, 2),
    remaining: toFixed(base.remaining, 2),
    costTotal,
    profit,
    payments: allocations.map((row) => ({
      method: row.method,
      amount: toFixed(row.amount, 2),
    })),
  };
}

export interface CancelInvoiceOptions {
  /**
   * مصير المبلغ المدفوع على الفاتورة عند إلغائها:
   * credit (الافتراضي): يبقى رصيدًا دائنًا للعميل يُخصم من مشترياته القادمة.
   * cash: يُسترد نقدًا — قيد صرف سالب في سجل الدفعات على نفس طريقة دفع الفاتورة.
   */
  refundMethod?: 'cash' | 'credit';
}

/** إلغاء فاتورة: يرجع المخزون ويعكس أثر حساب العميل */
export async function cancelInvoice(tx: DbExecutor, invoiceId: string, opts?: CancelInvoiceOptions) {
  if (opts?.refundMethod !== undefined && opts.refundMethod !== 'cash' && opts.refundMethod !== 'credit') {
    throw new SalesError('طريقة استرداد غير صالحة', { status: 400 });
  }
  const refundMethod = opts?.refundMethod === 'cash' ? 'cash' : 'credit';
  const [invoice] = await (tx as DbExecutor)
    .select()
    .from(invoices)
    .where(eq(invoices.id, invoiceId))
    .for('update')
    .limit(1);
  if (!invoice) throw new SalesError('الفاتورة غير موجودة', { status: 404 });
  if (invoice.status === 'cancelled') return invoice;

  const returns = await (tx as DbExecutor)
    .select({ count: sql<number>`count(*)` })
    .from(salesReturns)
    .where(and(eq(salesReturns.invoiceId, invoiceId), eq(salesReturns.status, 'confirmed')));
  if (Number(returns[0]?.count || 0) > 0) {
    throw new SalesError('لا يمكن إلغاء فاتورة عليها مرتجعات. اعكس المرتجع أولاً.');
  }

  const items = await (tx as DbExecutor)
    .select()
    .from(invoiceItems)
    .where(eq(invoiceItems.invoiceId, invoiceId));

  for (const item of items) {
    await moveStock(tx, {
      itemType: 'product',
      itemId: item.productId,
      delta: dec(item.quantity),
      movementType: 'return',
      referenceType: 'invoice_cancel',
      referenceId: invoiceId,
      notes: `إلغاء فاتورة ${invoice.invoiceNumber}`,
    });
  }

  const [customer] = await (tx as DbExecutor)
    .select()
    .from(customers)
    .where(eq(customers.id, invoice.customerId))
    .for('update')
    .limit(1);

  const now = new Date();

  // عكس قيد الفاتورة وقيد دفعاتها (لو موجودين) — الإلغاء بيرجّع الصافي صفر
  await reverseEntryBySource(
    tx,
    { sourceType: 'invoice_payment', sourceId: invoiceId },
    { sourceType: 'invoice_payment_cancel', description: `إلغاء دفعات فاتورة ${invoice.invoiceNumber}`, date: now }
  );
  await reverseEntryBySource(
    tx,
    { sourceType: 'invoice', sourceId: invoiceId },
    { sourceType: 'invoice_cancel', description: `إلغاء فاتورة ${invoice.invoiceNumber}`, date: now }
  );

  if (customer) {
    const balanceBefore = dec(customer.balance);
    const remaining = dec(invoice.remainingAmount);
    const paidOnInvoice = dec(invoice.paidAmount);
    // اختيار المستخدم عند الإلغاء: credit (الافتراضي) يحوّل المدفوع رصيدًا دائنًا،
    // cash يسترده نقدًا بقيد صرف في سجل الدفعات.
    const keepAsCredit = refundMethod === 'credit' && gt(paidOnInvoice, 0);
    const afterDebtRemoval = sub(balanceBefore, remaining);
    const balanceAfter = keepAsCredit ? sub(afterDebtRemoval, paidOnInvoice) : afterDebtRemoval;

    await (tx as DbExecutor)
      .update(customers)
      .set({
        balance: toFixed(balanceAfter, 2),
        totalPurchases: toFixed(sub(dec(customer.totalPurchases), dec(invoice.total)), 2),
        // عند الاسترداد النقدي يُخصم المدفوع من إجمالي المدفوعات؛ وعند تحويله
        // رصيدًا دائنًا يبقى ضمن الإجمالي لأن المال ما زال محتجزًا لصالح العميل.
        ...(refundMethod === 'cash'
          ? { totalPayments: toFixed(sub(dec(customer.totalPayments), paidOnInvoice), 2) }
          : {}),
        updatedAt: now,
      })
      .where(eq(customers.id, customer.id));

    if (gt(remaining, 0)) {
      await (tx as DbExecutor).insert(customerAccountMovements).values({
        id: uuidv4(),
        customerId: customer.id,
        movementType: 'credit',
        amount: toFixed(remaining, 2),
        balanceBefore: toFixed(balanceBefore, 2),
        balanceAfter: toFixed(afterDebtRemoval, 2),
        referenceType: 'invoice',
        referenceId: invoiceId,
        description: `إلغاء فاتورة ${invoice.invoiceNumber}`,
        createdAt: now,
      });
    }

    if (keepAsCredit) {
      await (tx as DbExecutor).insert(customerAccountMovements).values({
        id: uuidv4(),
        customerId: customer.id,
        movementType: 'credit',
        amount: toFixed(paidOnInvoice, 2),
        balanceBefore: toFixed(afterDebtRemoval, 2),
        balanceAfter: toFixed(balanceAfter, 2),
        referenceType: 'invoice',
        referenceId: invoiceId,
        description: `رصيد دائن من إلغاء فاتورة ${invoice.invoiceNumber}`,
        createdAt: now,
      });
    } else if (gt(paidOnInvoice, 0)) {
      // قيد استرداد نقدي لأي مبلغ مدفوع على الفاتورة الملغاة — بغيابه كان المدفوع
      // يختفي من الدفاتر (خاصة الفاتورة المدفوعة بالكامل: رصيد العميل لا يتغير
      // عند الإلغاء والمال المسترد لا يُوثَّق في أي مكان).
      await (tx as DbExecutor).insert(payments).values({
        id: uuidv4(),
        organizationId: invoice.organizationId || null,
        customerId: invoice.customerId,
        invoiceId: invoice.id,
        amount: toFixed(neg(paidOnInvoice), 2),
        paymentMethod:
          typeof invoice.paymentMethod === 'string' && PAYMENT_METHODS.has(invoice.paymentMethod)
            ? (invoice.paymentMethod as 'cash' | 'bank_transfer' | 'vodafone_cash' | 'instapay' | 'other')
            : 'cash',
        paymentDate: now,
        notes: `استرداد إلغاء فاتورة ${invoice.invoiceNumber}`,
        createdAt: now,
      });
    }
  }

  const [updated] = await (tx as DbExecutor)
    .update(invoices)
    .set({
      status: 'cancelled',
      remainingAmount: '0',
      profit: '0',
      updatedAt: now,
    })
    .where(eq(invoices.id, invoiceId))
    .returning();

  return updated;
}

export interface ReturnItemInput {
  invoiceItemId?: string;
  productId: string;
  quantity: string | number;
}

export interface CreateReturnParams {
  invoiceId: string;
  items: ReturnItemInput[];
  refundAmount?: string | number;
  /** طريقة الاسترداد: cash (الافتراضي — حتى المبلغ المدفوع فعلاً) أو credit (رصيد دائن للعميل). */
  refundMethod?: 'cash' | 'credit';
  reason?: string;
  organizationId?: string | null;
  createdBy?: string | null;
}

export async function createReturn(tx: DbExecutor, params: CreateReturnParams) {
  if (!params.items || params.items.length === 0) throw new SalesError('يجب إضافة بند مرتجع واحد على الأقل');

  const [invoice] = await (tx as DbExecutor)
    .select()
    .from(invoices)
    .where(eq(invoices.id, params.invoiceId))
    .for('update')
    .limit(1);
  if (!invoice) throw new SalesError('الفاتورة غير موجودة', { status: 404 });
  if (invoice.status === 'cancelled') throw new SalesError('لا يمكن إرجاع بنود فاتورة ملغاة');

  const items = await (tx as DbExecutor)
    .select()
    .from(invoiceItems)
    .where(eq(invoiceItems.invoiceId, params.invoiceId));

  const returnedRows = await (tx as DbExecutor)
    .select({
      invoiceItemId: salesReturnItems.invoiceItemId,
      quantity: salesReturnItems.quantity,
    })
    .from(salesReturnItems)
    .innerJoin(salesReturns, eq(salesReturnItems.returnId, salesReturns.id))
    .where(and(eq(salesReturns.invoiceId, params.invoiceId), eq(salesReturns.status, 'confirmed')));

  const returnedByItem = new Map<string, Dec>();
  for (const row of returnedRows) {
    if (!row.invoiceItemId) continue;
    returnedByItem.set(row.invoiceItemId, add(returnedByItem.get(row.invoiceItemId) || 0n, dec(row.quantity)));
  }

  const now = new Date();
  const returnId = uuidv4();
  // قيمة المرتجع تُحسب بعد خصم الفاتورة: كل بند يُقيَّم بنصيبه من الصافي الفعلي،
  // لا بسعره قبل الخصم (وإلا ربح العميل فرق الخصم أو خسره).
  const invoiceSubtotal = dec(invoice.subtotal);
  const invoiceDiscountFactor = gt(invoiceSubtotal, 0)
    ? div(sub(invoiceSubtotal, dec(invoice.discountAmount)), invoiceSubtotal)
    : dec(1);
  const prepared: Array<{
    invoiceItemId: string | null;
    productId: string;
    quantity: Dec;
    unitPrice: Dec;
    total: Dec;
    cost: Dec;
    unitCost: Dec;
  }> = [];

  if (params.refundAmount !== undefined && dec(params.refundAmount) < 0n) {
    throw new SalesError('مبلغ الاسترداد لا يمكن أن يكون سالبًا');
  }
  // تجميع البنود المكررة لنفس بند الفاتورة قبل فحص السقف، وإلا تجاوز
  // مجموعُها المتاحَ رغم أن كل سطر منفردًا يبدو داخل الحد.
  const aggregatedItems = new Map<string, (typeof params.items)[number]>();
  for (const input of params.items) {
    const key = input.invoiceItemId ? `id:${input.invoiceItemId}` : `product:${input.productId}`;
    const prev = aggregatedItems.get(key);
    if (prev) prev.quantity = toFixed(add(dec(prev.quantity), dec(input.quantity)), 6);
    else aggregatedItems.set(key, { ...input });
  }
  for (const input of aggregatedItems.values()) {
    const invoiceItem = input.invoiceItemId
      ? items.find((i) => i.id === input.invoiceItemId)
      : items.find((i) => i.productId === input.productId);
    if (!invoiceItem) throw new SalesError('بند الفاتورة غير موجود');

    const quantity = dec(input.quantity);
    if (quantity <= 0n) throw new SalesError('كمية المرتجع يجب أن تكون أكبر من صفر');

    const alreadyReturned = returnedByItem.get(invoiceItem.id) || 0n;
    const maxReturnable = sub(dec(invoiceItem.quantity), alreadyReturned);
    if (gt(quantity, maxReturnable)) {
      throw new SalesError(
        `كمية المرتجع أكبر من المتاح. المتاح: ${toFixed(maxReturnable, 4)}`,
        { invoiceItemId: invoiceItem.id }
      );
    }

    const unitPrice = dec(invoiceItem.unitPrice);
    const netUnitPrice =
      gt(dec(invoiceItem.quantity), 0)
        ? div(dec(invoiceItem.total), dec(invoiceItem.quantity))
        : unitPrice;
    const proratedUnitPrice = mul(netUnitPrice, invoiceDiscountFactor);
    prepared.push({
      invoiceItemId: invoiceItem.id,
      productId: invoiceItem.productId,
      quantity,
      unitPrice: proratedUnitPrice,
      total: mul(quantity, proratedUnitPrice),
      cost: mul(quantity, dec(invoiceItem.costAtTime)),
      unitCost: dec(invoiceItem.costAtTime),
    });
  }

  const netTotal = prepared.reduce<bigint>((s, i) => s + i.total, 0n);
  const costTotal = prepared.reduce<bigint>((s, i) => s + i.cost, 0n);
  // Reverse the return's share of invoice tax; customer is credited gross.
  const invoiceTaxable = sub(dec(invoice.subtotal), dec(invoice.discountAmount));
  const taxShare = returnTaxShare(netTotal, dec(invoice.taxAmount), invoiceTaxable);
  const total = add(netTotal, taxShare);
  const remaining = dec(invoice.remainingAmount);
  const creditApplied = minDec(total, remaining);
  // ما يتجاوز المديونية المتبقية يعود للعميل: نقدًا (الافتراضي — بسقف المدفوع فعلاً
  // ناقص ما استُرد سابقًا) أو رصيدًا دائنًا على حسابه حسب اختيار الكاشير.
  const owedToCustomer = sub(total, creditApplied);
  const refundMethod: 'cash' | 'credit' = params.refundMethod === 'credit' ? 'credit' : 'cash';
  const prevRefundRows = await (tx as DbExecutor)
    .select({ refundAmount: salesReturns.refundAmount })
    .from(salesReturns)
    .where(and(eq(salesReturns.invoiceId, params.invoiceId), eq(salesReturns.status, 'confirmed')));
  const alreadyRefunded = prevRefundRows.reduce<bigint>((s, r) => add(s, dec(r.refundAmount)), 0n);
  const paidCap = sub(dec(invoice.paidAmount), alreadyRefunded);
  const refundableCap = gt(paidCap, 0) ? paidCap : dec(0);
  const requestedCap = params.refundAmount !== undefined ? dec(params.refundAmount) : refundableCap;
  const refund =
    refundMethod === 'cash' ? minDec(owedToCustomer, minDec(refundableCap, requestedCap)) : dec(0);
  const customerCredit = refundMethod === 'credit' ? owedToCustomer : dec(0);
  const newRemaining = sub(remaining, creditApplied);
  const newProfit = add(sub(dec(invoice.profit), netTotal), costTotal);

  const year = now.getFullYear();
  const returnPrefix = `RET-${year}-`;
  await (tx as DbExecutor).execute(sql`select pg_advisory_xact_lock(hashtext('doc-number:return'))`);
  const retRows = await (tx as DbExecutor)
    .select({ returnNumber: salesReturns.returnNumber })
    .from(salesReturns)
    .where(sql`${salesReturns.returnNumber} LIKE ${returnPrefix + '%'}`);
  const maxRetSeq = maxFromNumbers(retRows.map((r) => r.returnNumber), 'RET', year);
  const returnNumber = seqNumberFor('RET', now, maxRetSeq);

  const [created] = await (tx as DbExecutor)
    .insert(salesReturns)
    .values({
      id: returnId,
      organizationId: params.organizationId || invoice.organizationId || null,
      section: invoice.section,
      returnNumber,
      invoiceId: invoice.id,
      customerId: invoice.customerId,
      returnDate: now,
      subtotal: toFixed(netTotal, 2),
      taxAmount: toFixed(taxShare, 2),
      total: toFixed(total, 2),
      refundAmount: toFixed(refund, 2),
      reason: params.reason || null,
      status: 'confirmed',
      createdBy: params.createdBy || null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  await (tx as DbExecutor).insert(salesReturnItems).values(
    prepared.map((item) => ({
      id: uuidv4(),
      returnId,
      invoiceItemId: item.invoiceItemId,
      productId: item.productId,
      quantity: toFixed(item.quantity, 4),
      unitPrice: toFixed(item.unitPrice, 4),
      total: toFixed(item.total, 2),
      costAtTime: toFixed(item.unitCost, 4),
    }))
  );

  for (const item of prepared) {
    await moveStock(tx, {
      itemType: 'product',
      itemId: item.productId,
      delta: item.quantity,
      movementType: 'return',
      referenceType: 'sales_return',
      referenceId: returnId,
      organizationId: params.organizationId,
      notes: `مرتجع ${returnNumber} — فاتورة ${invoice.invoiceNumber}`,
    });
  }

  // قيد المرتجع: مردودات مدين، العميل دائن بالباقي، الصندوق دائن بالاسترداد، والمخزون يرجع
  await postEntry(tx, {
    sourceType: 'sales_return',
    sourceId: returnId,
    description: `مرتجع ${returnNumber}`,
    date: now,
    section: invoice.section ?? null,
    organizationId: params.organizationId || null,
    createdBy: params.createdBy || null,
    lines: [
      { account: 'sales_returns', debit: netTotal },
      { account: 'tax_payable', debit: taxShare },
      { account: 'ar_customers', credit: sub(total, refund), partyType: 'customer', partyId: invoice.customerId },
      { account: 'cash', credit: refund },
      { account: 'inv_product', debit: costTotal },
      { account: 'cogs', credit: costTotal },
    ],
  });

  const [customer] = await (tx as DbExecutor)
    .select()
    .from(customers)
    .where(eq(customers.id, invoice.customerId))
    .for('update')
    .limit(1);

  if (customer) {
    const balanceBefore = dec(customer.balance);
    const balanceAfterCredit = sub(balanceBefore, creditApplied);
    const balanceAfter = sub(balanceAfterCredit, customerCredit);
    const newTotalPurchases = sub(dec(customer.totalPurchases), total);
    const newTotalPayments = sub(dec(customer.totalPayments), refund);

    await (tx as DbExecutor)
      .update(customers)
      .set({
        balance: toFixed(balanceAfter, 2),
        totalPurchases: toFixed(newTotalPurchases, 2),
        totalPayments: toFixed(newTotalPayments, 2),
        updatedAt: now,
      })
      .where(eq(customers.id, customer.id));

    if (gt(creditApplied, 0)) {
      await (tx as DbExecutor).insert(customerAccountMovements).values({
        id: uuidv4(),
        customerId: customer.id,
        movementType: 'credit',
        amount: toFixed(creditApplied, 2),
        balanceBefore: toFixed(balanceBefore, 2),
        balanceAfter: toFixed(balanceAfterCredit, 2),
        referenceType: 'return',
        referenceId: returnId,
        description: `مرتجع ${returnNumber} — فاتورة ${invoice.invoiceNumber}`,
        createdAt: now,
      });
    }

    if (gt(customerCredit, 0)) {
      await (tx as DbExecutor).insert(customerAccountMovements).values({
        id: uuidv4(),
        customerId: customer.id,
        movementType: 'credit',
        amount: toFixed(customerCredit, 2),
        balanceBefore: toFixed(balanceAfterCredit, 2),
        balanceAfter: toFixed(balanceAfter, 2),
        referenceType: 'return_credit',
        referenceId: returnId,
        description: `رصيد دائن مرتجع ${returnNumber} — فاتورة ${invoice.invoiceNumber}`,
        createdAt: now,
      });
    }

    if (gt(refund, 0)) {
      await (tx as DbExecutor).insert(payments).values({
        id: uuidv4(),
        organizationId: params.organizationId || invoice.organizationId || null,
        customerId: customer.id,
        invoiceId: invoice.id,
        amount: toFixed(neg(refund), 2),
        paymentMethod: 'cash',
        paymentDate: now,
        notes: `استرداد نقدي مرتجع ${returnNumber} — فاتورة ${invoice.invoiceNumber}`,
        createdBy: params.createdBy || null,
        createdAt: now,
      });
    }
  }

  const newReturnAmount = add(dec(invoice.returnAmount), total);
  const [updatedInvoice] = await (tx as DbExecutor)
    .update(invoices)
    .set({
      remainingAmount: toFixed(newRemaining, 2),
      returnAmount: toFixed(newReturnAmount, 2),
      profit: toFixed(newProfit, 2),
      status: isZero(newRemaining) ? (gte(dec(invoice.paidAmount), sub(dec(invoice.total), newReturnAmount)) ? 'paid' : 'partially_paid') : invoice.status,
      updatedAt: now,
    })
    .where(eq(invoices.id, invoice.id))
    .returning();

  return { returnRecord: created, total, refund, creditApplied, customerCredit, refundMethod, costTotal, invoice: updatedInvoice };
}

function localizedName__salesservice(name: unknown): string {
  if (!name) return 'منتج';
  if (typeof name === 'string') return name;
  const n = name as { ar?: string; en?: string };
  return n.ar || n.en || 'منتج';
}


/* ═════════ src/lib/session.ts (مدمج) ═════════ */
/**
 * Phase 0.1 — الجلسات Server-side:
 * - الرمز الخام: 32 بايت عشوائي (crypto.randomBytes) — يُعرض في Cookie مرة واحدة.
 * - قاعدة البيانات: SHA-256 hex digest فقط.
 * - مدة 8 ساعات، تجديد عند أقل من 25% (= ساعتان) بتحديث شرطي ذرّي، نفس الرمز.
 * - last_seen_at: مرة كل 5 دقائق كحد أدنى (تحديث شرطي)، لا يُستخدم دليلًا وحده للصلاحية.
 */

export const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
/** «تذكرني» على الجهاز: 30 يوم */
export const SESSION_REMEMBER_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const SESSION_RENEW_THRESHOLD_MS = 25 / 100 * SESSION_TTL_MS; // 2 ساعات
export const SESSION_LAST_SEEN_MIN_MS = 5 * 60 * 1000;

export interface SessionRecord {
  id: string;
  userId: string;
  organizationId: string;
  csrfToken: string;
  expiresAt: Date;
  revokedAt: Date | null;
  lastSeenAt: Date;
}

export function generateRawSessionToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

export function generateCsrfToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

export function digestSessionToken(raw: string): string {
  return crypto.createHash('sha256').update(raw, 'utf8').digest('hex');
}

export async function createSession(
  userId: string,
  organizationId: string,
  opts?: { ip?: string; userAgent?: string; remember?: boolean }
): Promise<{ rawToken: string; sessionId: string; csrfToken: string; expiresAt: Date }> {
  const rawToken = generateRawSessionToken();
  const csrfToken = generateCsrfToken();
  /* مدة الجلسة من محرك الأمان (security_backup.sessionTtlHours) — الافتراضي 8 ساعات. */
  const ttlHours = await sessionTtlHoursOnServer();
  const ttlMs = Number.isFinite(ttlHours) && ttlHours > 0 ? ttlHours * 60 * 60 * 1000 : SESSION_TTL_MS;
  const expiresAt = new Date(Date.now() + (opts?.remember ? SESSION_REMEMBER_TTL_MS : ttlMs));
  const [row] = await db
    .insert(userSessions)
    .values({
      userId,
      organizationId,
      sessionToken: digestSessionToken(rawToken),
      csrfToken,
      ip: opts?.ip ?? null,
      userAgent: opts?.userAgent ?? null,
      expiresAt,
    })
    .returning({ id: userSessions.id });
  await enforceDeviceCap(userId);
  return { rawToken, sessionId: row.id, csrfToken, expiresAt };
}

/**
 * سقف الأجهزة/الجلسات النشطة لكل مستخدم من محرك الأمان:
 * security_backup.preventAccountSharing = مفتاح التفعيل،
 * security_backup.maxDevicesPerUser = العدد (افتراضي 2).
 * عند التجاوز نُبطل أقدم الجلسات (revokedAt) ولا نمنع الدخول الجديد.
 */
async function enforceDeviceCap(userId: string): Promise<void> {
  try {
    const prevent = await policyBoolOnServer('security_backup', 'preventAccountSharing', true);
    if (!prevent) return;
    const raw = await policyNumberOnServer('security_backup', 'maxDevicesPerUser', 2);
    const cap = Math.max(1, Math.round(raw));
    const rows = await db
      .select({ id: userSessions.id, createdAt: userSessions.createdAt })
      .from(userSessions)
      .where(and(eq(userSessions.userId, userId), isNull(userSessions.revokedAt)))
      .orderBy(desc(userSessions.createdAt));
    const extra = rows.slice(cap);
    for (const session of extra) {
      await db.update(userSessions).set({ revokedAt: new Date() }).where(eq(userSessions.id, session.id));
    }
  } catch {
    /* لا نُفشل تسجيل الدخول بسبب إعداد غير مقروء */
  }
}

/** ينضم لقاعدة المهمة الرئيسية: وجود الـuser/org + active */
async function checkUserActive(userId: string, organizationId: string): Promise<boolean> {
  const [u] = await db
    .select({ organizationId: users.organizationId, isActive: users.isActive })
    .from(users)
    .where(eq(users.id, userId));
  if (!u || !u.isActive) return false;
  if (u.organizationId !== organizationId) return false;
  const [o] = await db.select({ id: organizations.id }).from(organizations).where(eq(organizations.id, organizationId));
  return !!o;
}

export async function verifySession(rawToken: string): Promise<SessionRecord | null> {
  const digest = digestSessionToken(rawToken);
  const [s] = await db.select().from(userSessions).where(eq(userSessions.sessionToken, digest));
  if (!s) return null;
  if (s.revokedAt) return null;
  if (new Date(s.expiresAt) <= new Date()) return null;
  const ok = await checkUserActive(s.userId, s.organizationId);
  if (!ok) return null;
  const record: SessionRecord = {
    id: s.id,
    userId: s.userId,
    organizationId: s.organizationId,
    csrfToken: s.csrfToken,
    expiresAt: new Date(s.expiresAt),
    revokedAt: s.revokedAt ? new Date(s.revokedAt) : null,
    lastSeenAt: new Date(s.lastSeenAt),
  };
  // تحديث last_seen_at (مرة كل 5 دقائق) — شرطي ولا يُخدم كدليل وحيد
  if (Date.now() - record.lastSeenAt.getTime() >= SESSION_LAST_SEEN_MIN_MS) {
    await db
      .update(userSessions)
      .set({ lastSeenAt: new Date() })
      .where(
        and(
          eq(userSessions.id, record.id),
          sql`${userSessions.revokedAt} IS NULL`,
          sql`${userSessions.expiresAt} > now()`,
          sql`${userSessions.lastSeenAt} < now() - INTERVAL '5 minutes'`
        )
      );
  }
  // تجديد شرطي إذا بقي < 25% — لا قفل على كل طلب
  const remaining = record.expiresAt.getTime() - Date.now();
  if (remaining < SESSION_RENEW_THRESHOLD_MS && remaining > 0) {
    await renewSessionIfNeeded(record.id);
  }
  return record;
}

/**
 * تجديد غير تنافسي: UPDATE شرطي ذري.
 * يُنشئ نفس الفُتحة السارية الجديدة فقط عند الاقتراب من الانتهاء، ويمنع تمديدات متضاربة.
 */
export async function renewSessionIfNeeded(sessionId: string): Promise<boolean> {
  const now = new Date();
  const newExpires = new Date(now.getTime() + SESSION_TTL_MS);
  const updated = await db
    .update(userSessions)
    .set({ expiresAt: newExpires })
    .where(
      and(
        eq(userSessions.id, sessionId),
        sql`${userSessions.revokedAt} IS NULL`,
        sql`${userSessions.expiresAt} > now()`,
        sql`${userSessions.expiresAt} < now() + INTERVAL '2 hours'`
      )
    )
    .returning({ id: userSessions.id });
  return updated.length > 0;
}

export async function revokeSession(sessionId: string): Promise<void> {
  await db.update(userSessions).set({ revokedAt: new Date() }).where(eq(userSessions.id, sessionId));
}

/**
 * وضع المعاينة التجريبي بدون تسجيل دخول (BRAVO_DEMO_NO_LOGIN=1):
 * عند غياب جلسة صالحة يُنشئ جلسة حقيقية واحدة لمستخدم الديمو
 * (BRAVO_DEMO_EMAIL أو admin@bravo.local افتراضيًا) ويعيد استخدامها،
 * فتعمل القراءة والكتابة وفحص CSRF بنفس مسارات الجلسة العادية تمامًا.
 * مقيّد ببيئة معاينة E2B ومُغلق في أوضاع SaaS والتوجيه المعزول،
 * ويفشل مغلقًا (null) عندما لا يوجد مستخدم ديمو نشط مرتبط بمنظمة.
 */
let demoNoLoginSessionCache: Promise<SessionRecord | null> | null = null;

export function demoNoLoginEnabled(): boolean {
  return (
    process.env.BRAVO_DEMO_NO_LOGIN === '1' &&
    !!process.env.E2B_SANDBOX &&
    process.env.BRAVO_SAAS_MODE !== '1' &&
    process.env.BRAVO_TENANT_ROUTING_REQUIRED !== '1'
  );
}

export function getDemoNoLoginSession(): Promise<SessionRecord | null> {
  if (!demoNoLoginEnabled()) return Promise.resolve(null);
  if (!demoNoLoginSessionCache) {
    demoNoLoginSessionCache = (async (): Promise<SessionRecord | null> => {
      const email = (process.env.BRAVO_DEMO_EMAIL || 'admin@bravo.local').trim().toLowerCase();
      const [u] = await db
        .select({ id: users.id, organizationId: users.organizationId, isActive: users.isActive })
        .from(users)
        .where(eq(users.email, email))
        .limit(1);
      if (!u || !u.isActive || !u.organizationId) return null;
      const { rawToken } = await createSession(u.id, u.organizationId, { userAgent: 'bravo-demo-no-login-preview' });
      return verifySession(rawToken);
    })().catch(() => null);
    // الفشل لا يُخزَّن — تتم إعادة المحاولة في الطلب التالي (مثلًا بعد زرع الديمو).
    void demoNoLoginSessionCache.then((s) => { if (!s) demoNoLoginSessionCache = null; });
  }
  return demoNoLoginSessionCache;
}

/* ═════════ src/lib/user-admin-guard.ts (مدمج) ═════════ */
export interface AuthedUser {
  session: SessionRecord;
  userId: string;
  role: string;
  permissions: unknown;
  organizationId: string;
}

/**
 * حارس إدارة المستخدمين: جلسة صالحة + صلاحية، وللتعديل Origin/CSRF.
 * يُطبَّق دائماً على مسارات المستخدمين (مسارات جديدة، لا تتأثر بمفتاح enforce).
 */
export async function requireUserPermission(
  request: NextRequest,
  permission: Permission,
  opts: { mutation?: boolean } = {},
): Promise<{ ok: true; user: AuthedUser } | { ok: false; response: NextResponse }> {
  const session = await getSessionFromRequest(request.headers);
  if (!session) {
    return { ok: false, response: NextResponse.json({ success: false, error: 'غير مصرح — سجّل الدخول' }, { status: 401 }) };
  }
  if (opts.mutation && !checkMutationOriginAndCsrf(request.headers, session)) {
    return { ok: false, response: NextResponse.json({ success: false, error: 'طلب مرفوض — Origin/CSRF غير صالح' }, { status: 403 }) };
  }
  const [row] = await db
    .select({
      role: users.role,
      roleKey: users.roleKey,
      permissions: users.permissions,
      organizationId: users.organizationId,
    })
    .from(users)
    .where(eq(users.id, session.userId));
  if (!row || !row.organizationId) {
    return { ok: false, response: NextResponse.json({ success: false, error: 'غير مصرح' }, { status: 401 }) };
  }
  /* الدور المخصص يحلّ محل الجاهز (لا يُضاف فوقه) */
  const custom = await loadCustomRolePermissions(db, row.roleKey, row.organizationId);
  if (!hasPermission(row.role, row.permissions, permission, custom)) {
    return { ok: false, response: NextResponse.json({ success: false, error: 'ليست لديك صلاحية لهذا الإجراء' }, { status: 403 }) };
  }
  return {
    ok: true,
    user: { session, userId: session.userId, role: row.role, permissions: row.permissions, organizationId: row.organizationId },
  };
}

/* ═════════ src/lib/warehouse-service.ts (مدمج) ═════════ */
/**
 * خدمة المستودعات — المصدر الوحيد لكل عمليات المستودع:
 * - تعريف المستودعات (warehouses)
 * - أرصدة الأصناف داخل كل مستودع (warehouse_stocks)
 * - التحويل بين المستودعات (stock_transfers) دون تغيير الإجمالي العام
 * - الجرد وترحيله مع مواءمة الرصيد العام عبر moveStock (stocktakes)
 */









export type WarehouseItemType = 'raw_material' | 'product' | 'packaging';

const ITEM_LABELS__warehouseservice: Record<WarehouseItemType, string> = {
  raw_material: 'المادة الخام',
  product: 'المنتج',
  packaging: 'صنف التعبئة',
};

export class WarehouseError extends Error {
  status = 400;
  constructor(message: string) {
    super(message);
    this.name = 'WarehouseError';
  }
}

function localizedName__warehouseservice(value: unknown): string {
  if (!value) return 'بدون اسم';
  if (typeof value === 'string') return value;
  if (typeof value === 'object') {
    const n = value as { ar?: string; en?: string };
    return n.ar || n.en || 'بدون اسم';
  }
  return 'بدون اسم';
}

function normalizeItemType__warehouseservice(value: unknown): WarehouseItemType {
  if (value === 'product' || value === 'packaging' || value === 'raw_material') return value;
  throw new WarehouseError('نوع الصنف غير معروف (raw_material / product / packaging)');
}

/* ============================================================
   قفل وتهيئة رصيد المستودع
   ============================================================ */

async function readWarehouseStock(
  tx: DbExecutor,
  warehouseId: string,
  itemType: WarehouseItemType,
  itemId: string
) {
  const rows = await (tx as DbExecutor)
    .select()
    .from(warehouseStocks)
    .where(
      and(
        eq(warehouseStocks.warehouseId, warehouseId),
        eq(warehouseStocks.itemType, itemType),
        eq(warehouseStocks.itemId, itemId)
      )
    )
    .for('update')
    .limit(1);
  return rows[0];
}

/** يقفل صف رصيد المستودع (ينشئه بقيمة صفر لو غير موجود) */
export async function lockWarehouseStock(
  tx: DbExecutor,
  warehouseId: string,
  itemType: WarehouseItemType,
  itemId: string
): Promise<{ current: Dec; reserved: Dec }> {
  let row = await readWarehouseStock(tx, warehouseId, itemType, itemId);
  if (!row) {
    await (tx as DbExecutor)
      .insert(warehouseStocks)
      .values({
        id: uuidv4(),
        warehouseId,
        itemType,
        itemId,
        quantity: '0',
        reservedQuantity: '0',
        minStock: '0',
      })
      .onConflictDoNothing();
    row = await readWarehouseStock(tx, warehouseId, itemType, itemId);
  }
  if (!row) throw new WarehouseError('تعذر تهيئة رصيد المستودع لهذا الصنف');
  return { current: dec(row.quantity), reserved: dec(row.reservedQuantity) };
}

async function setWarehouseQuantity(
  tx: DbExecutor,
  warehouseId: string,
  itemType: WarehouseItemType,
  itemId: string,
  quantity: Dec
) {
  await (tx as DbExecutor)
    .update(warehouseStocks)
    .set({ quantity: toFixed(quantity, 4), updatedAt: new Date() })
    .where(
      and(
        eq(warehouseStocks.warehouseId, warehouseId),
        eq(warehouseStocks.itemType, itemType),
        eq(warehouseStocks.itemId, itemId)
      )
    );
}

/* ============================================================
   تعريف المستودعات
   ============================================================ */

export interface WarehouseInput {
  organizationId?: string | null;
  code?: string | null;
  name: { ar: string; en?: string };
  type?: string;
  section?: string | null;
  address?: string | null;
  manager?: string | null;
  phone?: string | null;
  notes?: string | null;
  isDefault?: boolean;
}

export async function createWarehouse(dbClient: DbClient, input: WarehouseInput, options: { tenantOrganizationId?: string } = {}) {
  if (!input.name?.ar?.trim()) throw new WarehouseError('اسم المستودع مطلوب');
  return dbClient.transaction(async (tx) => {
    if (input.isDefault) {
      if (options.tenantOrganizationId) await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`warehouse-default:${options.tenantOrganizationId}`}, 0))`);
      await tx.update(warehouses).set({ isDefault: false }).where(and(eq(warehouses.isDefault, true),
        options.tenantOrganizationId ? eq(warehouses.organizationId, options.tenantOrganizationId) : undefined));
    }
    const [row] = await tx
      .insert(warehouses)
      .values({
        id: uuidv4(),
        organizationId: input.organizationId || null,
        code: input.code?.trim() || `WH-${Date.now()}`,
        name: { ar: input.name.ar.trim(), en: input.name.en },
        type: input.type || 'main',
        section: input.section || null,
        address: input.address || null,
        manager: input.manager || null,
        phone: input.phone || null,
        notes: input.notes || null,
        isDefault: Boolean(input.isDefault),
        isActive: true,
      })
      .returning();
    if (!options.tenantOrganizationId) await recordAudit(tx, {
      organizationId: input.organizationId || null,
      action: 'create',
      entityType: 'warehouse',
      entityId: row.id,
      newData: { code: row.code, name: input.name.ar.trim() },
    });
    return row;
  });
}

export async function updateWarehouse(
  dbClient: DbClient,
  id: string,
  input: Partial<WarehouseInput> & { isActive?: boolean }
) {
  return dbClient.transaction(async (tx) => {
    const existing = await tx.select().from(warehouses).where(eq(warehouses.id, id)).limit(1);
    if (!existing[0]) throw new WarehouseError('المستودع غير موجود');
    if (input.isDefault) {
      await tx.update(warehouses).set({ isDefault: false }).where(eq(warehouses.isDefault, true));
    }
    const patch: Record<string, unknown> = { updatedAt: new Date() };
    if (input.code !== undefined) patch.code = input.code?.trim() || null;
    if (input.name !== undefined) patch.name = { ar: input.name.ar.trim(), en: input.name.en };
    if (input.type !== undefined) patch.type = input.type;
    if (input.section !== undefined) patch.section = input.section || null;
    if (input.address !== undefined) patch.address = input.address || null;
    if (input.manager !== undefined) patch.manager = input.manager || null;
    if (input.phone !== undefined) patch.phone = input.phone || null;
    if (input.notes !== undefined) patch.notes = input.notes || null;
    if (input.isDefault !== undefined) patch.isDefault = Boolean(input.isDefault);
    if (input.isActive !== undefined) patch.isActive = Boolean(input.isActive);
    const [row] = await tx.update(warehouses).set(patch).where(eq(warehouses.id, id)).returning();
    await recordAudit(tx, {
      action: 'update',
      entityType: 'warehouse',
      entityId: id,
      newData: { isActive: row.isActive, isDefault: row.isDefault },
    });
    return row;
  });
}

export async function listWarehouses(
  dbClient: DbClient,
  filters: { section?: string | null; search?: string | null; includeInactive?: boolean; organizationId?: string } = {}
) {
  const conditions = [];
  if (filters.organizationId) conditions.push(or(eq(warehouses.organizationId, filters.organizationId), isNull(warehouses.organizationId))!);
  if (!filters.includeInactive) conditions.push(eq(warehouses.isActive, true));
  // مستودعات القسم + المستودعات العامة (بلا قسم: الرئيسي والخامات) — حتى لا تختفي من قوائم الاختيار داخل الأقسام.
  if (filters.section) conditions.push(sql`(${warehouses.section} = ${filters.section} or ${warehouses.section} is null)`);
  if (filters.search) {
    conditions.push(sql`(${warehouses.name}->>'ar' ilike ${`%${filters.search}%`} or ${warehouses.name}->>'en' ilike ${`%${filters.search}%`} or ${warehouses.code} ilike ${`%${filters.search}%`})`);
  }
  const rows = await dbClient
    .select()
    .from(warehouses)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(warehouses.isDefault), asc(warehouses.createdAt));

  const stats = await warehouseStatsMap(dbClient, filters.organizationId);
  return rows.map((w) => ({
    ...w,
    name: localizedName__warehouseservice(w.name),
    stats: stats.get(w.id) ?? { itemsCount: 0, totalQuantity: '0', totalValue: '0' },
  }));
}

/** يحسب لكل مستودع: عدد الأصناف، إجمالي الكميات، وإجمالي القيمة */
async function warehouseStatsMap(dbClient: DbClient, organizationId?: string) {
  const [stocks, rms, prs, pkgs] = await Promise.all([
    dbClient
      .select({
        warehouseId: warehouseStocks.warehouseId,
        itemType: warehouseStocks.itemType,
        itemId: warehouseStocks.itemId,
        quantity: warehouseStocks.quantity,
      })
      .from(warehouseStocks),
    dbClient.select({ id: rawMaterials.id, price: rawMaterials.currentPrice }).from(rawMaterials)
      .where(organizationId ? or(eq(rawMaterials.organizationId, organizationId), isNull(rawMaterials.organizationId)) : undefined),
    dbClient
      .select({ id: products.id, cost: products.productionCost, purchase: products.purchasePrice })
      .from(products).where(organizationId ? or(eq(products.organizationId, organizationId), isNull(products.organizationId)) : undefined),
    dbClient.select({ id: packagingItems.id, price: packagingItems.currentPrice }).from(packagingItems)
      .where(organizationId ? or(eq(packagingItems.organizationId, organizationId), isNull(packagingItems.organizationId)) : undefined),
  ]);

  const rmPrice = new Map(rms.map((r) => [r.id, dec(r.price)]));
  const prPrice = new Map(
    prs.map((p) => [p.id, gt(dec(p.cost), 0) ? dec(p.cost) : dec(p.purchase)])
  );
  const pkgPrice = new Map(pkgs.map((p) => [p.id, dec(p.price)]));

  const result = new Map<string, { itemsCount: number; totalQuantity: Dec; totalValue: Dec }>();
  for (const s of stocks) {
    const itemType = s.itemType as WarehouseItemType;
    if (organizationId && !(itemType === 'raw_material' ? rmPrice.has(s.itemId) : itemType === 'product' ? prPrice.has(s.itemId) : itemType === 'packaging' && pkgPrice.has(s.itemId))) continue;
    const qty = dec(s.quantity);
    let price: Dec = 0n;
    if (itemType === 'raw_material') price = rmPrice.get(s.itemId) ?? 0n;
    else if (itemType === 'product') price = prPrice.get(s.itemId) ?? 0n;
    else if (itemType === 'packaging') price = pkgPrice.get(s.itemId) ?? 0n;
    const entry = result.get(s.warehouseId) ?? { itemsCount: 0, totalQuantity: 0n, totalValue: 0n };
    entry.itemsCount += 1;
    entry.totalQuantity = add(entry.totalQuantity, qty);
    entry.totalValue = add(entry.totalValue, sqlMul(qty, price));
    result.set(s.warehouseId, entry);
  }
  const out = new Map<
    string,
    { itemsCount: number; totalQuantity: string; totalValue: string }
  >();
  for (const [id, v] of result.entries()) {
    out.set(id, {
      itemsCount: v.itemsCount,
      totalQuantity: toFixed(v.totalQuantity, 4),
      totalValue: toFixed(v.totalValue, 2),
    });
  }
  return out;
}

function sqlMul(a: Dec, b: Dec): Dec {
  // a * b مع قيمة عشرية مضروبة في 10^6 — نرجعها لمقياس 10^6
  const FACTOR = 10n ** 6n;
  return (a * b) / FACTOR;
}

/* ============================================================
   أرصدة مستودع معيّن
   ============================================================ */

export interface WarehouseStockLine {
  id: string;
  itemType: WarehouseItemType;
  itemId: string;
  name: string;
  code: string;
  unit: string;
  quantity: string;
  reservedQuantity: string;
  available: string;
  minStock: string;
  location: string | null;
}

export async function getWarehouseStock(
  dbClient: DbClient,
  warehouseId: string,
  organizationId?: string,
): Promise<WarehouseStockLine[]> {
  const baseWhere = eq(warehouseStocks.warehouseId, warehouseId);

  const rawRows = await dbClient
    .select({
      id: warehouseStocks.id,
      itemType: warehouseStocks.itemType,
      itemId: warehouseStocks.itemId,
      quantity: warehouseStocks.quantity,
      reservedQuantity: warehouseStocks.reservedQuantity,
      minStock: warehouseStocks.minStock,
      location: warehouseStocks.location,
      name: rawMaterials.name,
      code: rawMaterials.code,
      unit: units.symbol,
    })
    .from(warehouseStocks)
    .innerJoin(rawMaterials, and(eq(warehouseStocks.itemId, rawMaterials.id), organizationId ? or(eq(rawMaterials.organizationId, organizationId), isNull(rawMaterials.organizationId)) : undefined))
    .leftJoin(units, and(eq(rawMaterials.unitId, units.id), organizationId ? or(eq(units.organizationId, organizationId), isNull(units.organizationId)) : undefined))
    .where(and(baseWhere, eq(warehouseStocks.itemType, 'raw_material')));

  const productRows = await dbClient
    .select({
      id: warehouseStocks.id,
      itemType: warehouseStocks.itemType,
      itemId: warehouseStocks.itemId,
      quantity: warehouseStocks.quantity,
      reservedQuantity: warehouseStocks.reservedQuantity,
      minStock: warehouseStocks.minStock,
      location: warehouseStocks.location,
      name: products.name,
      code: products.code,
      unit: units.symbol,
    })
    .from(warehouseStocks)
    .innerJoin(products, and(eq(warehouseStocks.itemId, products.id), organizationId ? or(eq(products.organizationId, organizationId), isNull(products.organizationId)) : undefined))
    .leftJoin(units, and(eq(products.unitId, units.id), organizationId ? or(eq(units.organizationId, organizationId), isNull(units.organizationId)) : undefined))
    .where(and(baseWhere, eq(warehouseStocks.itemType, 'product')));

  const packagingRows = await dbClient
    .select({
      id: warehouseStocks.id,
      itemType: warehouseStocks.itemType,
      itemId: warehouseStocks.itemId,
      quantity: warehouseStocks.quantity,
      reservedQuantity: warehouseStocks.reservedQuantity,
      minStock: warehouseStocks.minStock,
      location: warehouseStocks.location,
      name: packagingItems.name,
      code: packagingItems.code,
      unit: units.symbol,
    })
    .from(warehouseStocks)
    .innerJoin(packagingItems, and(eq(warehouseStocks.itemId, packagingItems.id), organizationId ? or(eq(packagingItems.organizationId, organizationId), isNull(packagingItems.organizationId)) : undefined))
    .leftJoin(units, and(eq(packagingItems.capacityUnitId, units.id), organizationId ? or(eq(units.organizationId, organizationId), isNull(units.organizationId)) : undefined))
    .where(and(baseWhere, eq(warehouseStocks.itemType, 'packaging')));

  const map = (rows: typeof rawRows): WarehouseStockLine[] =>
    rows.map((r) => ({
      id: r.id,
      itemType: r.itemType as WarehouseItemType,
      itemId: r.itemId,
      name: localizedName__warehouseservice(r.name),
      code: r.code ?? '',
      unit: r.unit ?? '',
      quantity: toFixed(dec(r.quantity), 4),
      reservedQuantity: toFixed(dec(r.reservedQuantity), 4),
      available: toFixed(sub(dec(r.quantity), dec(r.reservedQuantity)), 4),
      minStock: toFixed(dec(r.minStock), 4),
      location: r.location,
    }));

  return [...map(rawRows), ...map(productRows), ...map(packagingRows)].sort((a, b) =>
    a.name.localeCompare(b.name, 'ar')
  );
}

/* ============================================================
   التحويل بين المستودعات
   ============================================================ */

export interface TransferLineInput {
  itemType: string;
  itemId: string;
  quantity: string | number;
  unitId?: string | null;
  notes?: string;
}

export interface TransferInput {
  fromWarehouseId: string;
  toWarehouseId: string;
  lines: TransferLineInput[];
  notes?: string | null;
  organizationId?: string | null;
  createdBy?: string | null;
  section?: string | null;
  transferNumber?: string;
}

export async function transferStock(dbClient: DbClient, input: TransferInput) {
  if (!input.fromWarehouseId || !input.toWarehouseId) {
    throw new WarehouseError('يجب تحديد المستودع المصدر والمستودع الهدف');
  }
  if (input.fromWarehouseId === input.toWarehouseId) {
    throw new WarehouseError('لا يمكن التحويل إلى نفس المستودع');
  }
  const lines = (input.lines || []).filter((l) => l && l.itemId && gt(dec(l.quantity), 0));
  if (lines.length === 0) {
    throw new WarehouseError('يجب إضافة صنف واحد على الأقل بكمية أكبر من صفر');
  }

  return dbClient.transaction(async (tx) => {
    const transferId = uuidv4();
    const number = input.transferNumber || `TR-${Date.now()}-${uuidv4().slice(0, 8)}`;
    await tx.insert(stockTransfers).values({
      id: transferId,
      organizationId: input.organizationId || null,
      transferNumber: number,
      section: input.section || null,
      fromWarehouseId: input.fromWarehouseId,
      toWarehouseId: input.toWarehouseId,
      status: 'completed',
      notes: input.notes || null,
      createdBy: input.createdBy || null,
      transferredAt: new Date(),
    });

    for (const raw of lines) {
      const itemType = normalizeItemType__warehouseservice(raw.itemType);
      const qty = dec(raw.quantity);

      const src = await lockWarehouseStock(tx, input.fromWarehouseId, itemType, raw.itemId);
      const available = sub(src.current, src.reserved);
      if (gt(qty, available)) {
        throw new WarehouseError(
          `الكمية غير كافية في المستودع المصدر. المتاح من ${ITEM_LABELS__warehouseservice[itemType]}: ${toFixed(available, 4)}`
        );
      }
      const afterSrc = sub(src.current, qty);
      await setWarehouseQuantity(tx, input.fromWarehouseId, itemType, raw.itemId, afterSrc);
      await tx.insert(inventoryMovements).values({
        id: uuidv4(),
        organizationId: input.organizationId || null,
        itemType,
        itemId: raw.itemId,
        movementType: 'transfer',
        quantity: toFixed(qty, 4),
        unitId: raw.unitId || null,
        quantityBefore: toFixed(src.current, 4),
        quantityAfter: toFixed(afterSrc, 4),
        referenceType: 'stock_transfer',
        referenceId: transferId,
        warehouseId: input.fromWarehouseId,
        notes: `تحويل صادر إلى مستودع آخر (${number})`,
        createdBy: input.createdBy || null,
      });

      const dst = await lockWarehouseStock(tx, input.toWarehouseId, itemType, raw.itemId);
      const afterDst = add(dst.current, qty);
      await setWarehouseQuantity(tx, input.toWarehouseId, itemType, raw.itemId, afterDst);
      await tx.insert(inventoryMovements).values({
        id: uuidv4(),
        organizationId: input.organizationId || null,
        itemType,
        itemId: raw.itemId,
        movementType: 'transfer',
        quantity: toFixed(qty, 4),
        unitId: raw.unitId || null,
        quantityBefore: toFixed(dst.current, 4),
        quantityAfter: toFixed(afterDst, 4),
        referenceType: 'stock_transfer',
        referenceId: transferId,
        warehouseId: input.toWarehouseId,
        notes: `تحويل وارد من مستودع آخر (${number})`,
        createdBy: input.createdBy || null,
      });

      await tx.insert(stockTransferLines).values({
        id: uuidv4(),
        transferId,
        itemType,
        itemId: raw.itemId,
        quantity: toFixed(qty, 4),
        unitId: raw.unitId || null,
        notes: raw.notes || null,
      });
    }

    await recordAudit(tx, {
      userId: input.createdBy || null,
      organizationId: input.organizationId || null,
      action: 'transfer',
      entityType: 'stock_transfer',
      entityId: transferId,
      newData: {
        transferNumber: number,
        fromWarehouseId: input.fromWarehouseId,
        toWarehouseId: input.toWarehouseId,
        linesCount: lines.length,
      },
    });

    return { id: transferId, transferNumber: number, linesCount: lines.length };
  });
}

/**
 * توزيع الرصيد العام الحالي كرصيد افتتاحي على مستودع، دون تغيير الإجمالي العام.
 * يوزّع فقط الجزء غير الموزّع بعد على أي مستودع (global - مجموع أرصدة كل المستودعات)،
 * فالعملية آمنة ومتكررة (idempotent) ولا تسبب ازدواجاً.
 */
export async function seedWarehouseStock(dbClient: DbClient, warehouseId: string) {
  return dbClient.transaction(async (tx) => {
    const wh = await tx.select().from(warehouses).where(eq(warehouses.id, warehouseId)).limit(1);
    if (!wh[0]) throw new WarehouseError('المستودع غير موجود');

    const rawRows = await tx
      .select({ id: rawMaterials.id, qty: rawMaterials.currentQuantity })
      .from(rawMaterials)
      .where(sql`${rawMaterials.currentQuantity} > 0`);
    const prodRows = await tx
      .select({ id: products.id, qty: products.currentQuantity })
      .from(products)
      .where(sql`${products.currentQuantity} > 0`);
    const pkgRows = await tx
      .select({ id: packagingItems.id, qty: packagingItems.currentQuantity })
      .from(packagingItems)
      .where(sql`${packagingItems.currentQuantity} > 0`);

    const items: { itemType: WarehouseItemType; itemId: string; qty: Dec }[] = [
      ...rawRows.map((r) => ({ itemType: 'raw_material' as const, itemId: r.id, qty: dec(r.qty) })),
      ...prodRows.map((r) => ({ itemType: 'product' as const, itemId: r.id, qty: dec(r.qty) })),
      ...pkgRows.map((r) => ({ itemType: 'packaging' as const, itemId: r.id, qty: dec(r.qty) })),
    ];

    const assignedRows = await tx
      .select({
        itemType: warehouseStocks.itemType,
        itemId: warehouseStocks.itemId,
        qty: warehouseStocks.quantity,
      })
      .from(warehouseStocks);
    const assignedMap = new Map<string, Dec>();
    for (const a of assignedRows) {
      const k = `${a.itemType}:${a.itemId}`;
      assignedMap.set(k, add(assignedMap.get(k) ?? 0n, dec(a.qty)));
    }

    let assignedCount = 0;
    let totalAssigned: Dec = 0n;
    for (const it of items) {
      const k = `${it.itemType}:${it.itemId}`;
      const already = assignedMap.get(k) ?? 0n;
      const unassigned = sub(it.qty, already);
      if (!gt(unassigned, 0)) continue;
      const ws = await lockWarehouseStock(tx, warehouseId, it.itemType, it.itemId);
      await setWarehouseQuantity(tx, warehouseId, it.itemType, it.itemId, add(ws.current, unassigned));
      assignedCount += 1;
      totalAssigned = add(totalAssigned, unassigned);
    }

    await recordAudit(tx, {
      action: 'update',
      entityType: 'warehouse_stock',
      entityId: warehouseId,
      newData: { seed: true, assignedCount, totalAssigned: toFixed(totalAssigned, 4) },
    });

    return { assignedCount, totalAssigned: toFixed(totalAssigned, 4) };
  });
}

export async function listTransfers(
  dbClient: DbClient,
  filters: { warehouseId?: string | null; limit?: number; offset?: number } = {}
) {
  const fromWh = alias(warehouses, 'from_wh');
  const toWh = alias(warehouses, 'to_wh');
  const conditions = [];
  if (filters.warehouseId) {
    conditions.push(
      sql`(${stockTransfers.fromWarehouseId} = ${filters.warehouseId} or ${stockTransfers.toWarehouseId} = ${filters.warehouseId})`
    );
  }
  const limit = Math.min(500, Math.max(1, filters.limit ?? 500));
  const offset = Math.max(0, filters.offset ?? 0);

  const rows = await dbClient
    .select({
      id: stockTransfers.id,
      transferNumber: stockTransfers.transferNumber,
      status: stockTransfers.status,
      notes: stockTransfers.notes,
      transferredAt: stockTransfers.transferredAt,
      fromWarehouseId: stockTransfers.fromWarehouseId,
      toWarehouseId: stockTransfers.toWarehouseId,
      fromName: fromWh.name,
      toName: toWh.name,
      linesCount: sql<number>`(select count(*)::int from ${stockTransferLines} where ${stockTransferLines.transferId} = ${stockTransfers.id})`,
    })
    .from(stockTransfers)
    .leftJoin(fromWh, eq(stockTransfers.fromWarehouseId, fromWh.id))
    .leftJoin(toWh, eq(stockTransfers.toWarehouseId, toWh.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(stockTransfers.createdAt))
    .limit(limit)
    .offset(offset);

  return rows.map((r) => ({
    ...r,
    fromName: localizedName__warehouseservice(r.fromName),
    toName: localizedName__warehouseservice(r.toName),
  }));
}

export async function getTransferLines(dbClient: DbClient, transferIds: string[]) {
  if (transferIds.length === 0) return [];
  const rows = await dbClient
    .select()
    .from(stockTransferLines)
    .where(inArray(stockTransferLines.transferId, transferIds));
  return rows;
}

/* ============================================================
   الجرد
   ============================================================ */

export interface StocktakeLineInput {
  itemType: string;
  itemId: string;
  countedQuantity: string | number;
  unitId?: string | null;
  notes?: string;
}

export interface StocktakeInput {
  warehouseId: string;
  lines?: StocktakeLineInput[];
  notes?: string | null;
  organizationId?: string | null;
  createdBy?: string | null;
  section?: string | null;
  stocktakeNumber?: string;
}

export async function createStocktake(dbClient: DbClient, input: StocktakeInput) {
  if (!input.warehouseId) throw new WarehouseError('يجب تحديد المستودع');
  return dbClient.transaction(async (tx) => {
    const stocktakeId = uuidv4();
    let lines = input.lines;

    if (!lines || lines.length === 0) {
      const existing = await tx
        .select({
          itemType: warehouseStocks.itemType,
          itemId: warehouseStocks.itemId,
          quantity: warehouseStocks.quantity,
        })
        .from(warehouseStocks)
        .where(eq(warehouseStocks.warehouseId, input.warehouseId));
      if (existing.length === 0) {
        throw new WarehouseError('لا توجد أصناف في هذا المستودع لبدء جرد');
      }
      lines = existing.map((r) => ({
        itemType: r.itemType,
        itemId: r.itemId,
        countedQuantity: r.quantity,
      }));
    }

    const number = input.stocktakeNumber || `ST-${Date.now()}-${uuidv4().slice(0, 8)}`;
    await tx.insert(stocktakes).values({
      id: stocktakeId,
      organizationId: input.organizationId || null,
      stocktakeNumber: number,
      section: input.section || null,
      warehouseId: input.warehouseId,
      status: 'counting',
      countDate: new Date(),
      notes: input.notes || null,
      createdBy: input.createdBy || null,
    });

    for (const line of lines) {
      const itemType = normalizeItemType__warehouseservice(line.itemType);
      const counted = dec(line.countedQuantity);
      if (lt(counted, 0)) throw new WarehouseError('الكمية المجرودة لا يمكن أن تكون سالبة');
      const src = await lockWarehouseStock(tx, input.warehouseId, itemType, line.itemId);
      const system = src.current;
      const diff = sub(counted, system);
      await tx.insert(stocktakeLines).values({
        id: uuidv4(),
        stocktakeId,
        itemType,
        itemId: line.itemId,
        systemQuantity: toFixed(system, 4),
        countedQuantity: toFixed(counted, 4),
        difference: toFixed(diff, 4),
        unitId: line.unitId || null,
        notes: line.notes || null,
      });
    }

    await recordAudit(tx, {
      userId: input.createdBy || null,
      organizationId: input.organizationId || null,
      action: 'create',
      entityType: 'stocktake',
      entityId: stocktakeId,
      newData: { stocktakeNumber: number, warehouseId: input.warehouseId, linesCount: lines.length },
    });

    return { id: stocktakeId, stocktakeNumber: number, linesCount: lines.length };
  });
}

export async function postStocktake(dbClient: DbClient, stocktakeId: string) {
  return dbClient.transaction(async (tx) => {
    const head = await tx
      .select()
      .from(stocktakes)
      .where(eq(stocktakes.id, stocktakeId))
      .for('update')
      .limit(1);
    const st = head[0];
    if (!st) throw new WarehouseError('الجرد غير موجود');
    if (st.status === 'posted') throw new WarehouseError('تم ترحيل هذا الجرد مسبقاً');
    if (st.status === 'cancelled') throw new WarehouseError('هذا الجرد ملغى');

    const lines = await tx
      .select()
      .from(stocktakeLines)
      .where(eq(stocktakeLines.stocktakeId, stocktakeId));

    let adjusted = 0;
    for (const line of lines) {
      const itemType = normalizeItemType__warehouseservice(line.itemType);
      const ws = await lockWarehouseStock(tx, st.warehouseId, itemType, line.itemId);
      const system = ws.current;
      const counted = dec(line.countedQuantity);
      const diff = sub(counted, system);

      // مسار واحد فقط: moveStock يحدّث الرصيد العام ورصيد المستودع معًا.
      // (ضبط كمية المستودع هنا ثم moveStock كان يضيف الفرق مرتين.)
      if (!isZero(diff)) {
        // مواءمة الرصيد العام بفرق الجرد — moveStock يقفل الصنف ويرفض السالب
        await moveStock(tx, {
          itemType,
          itemId: line.itemId,
          delta: diff,
          movementType: 'adjustment',
          referenceType: 'stocktake',
          referenceId: stocktakeId,
          warehouseId: st.warehouseId,
          organizationId: st.organizationId,
          notes: `تسوية جرد ${st.stocktakeNumber}`,
        });
        adjusted += 1;
      }

      await tx
        .update(stocktakeLines)
        .set({ systemQuantity: toFixed(system, 4), difference: toFixed(diff, 4) })
        .where(eq(stocktakeLines.id, line.id));
    }

    await tx
      .update(stocktakes)
      .set({ status: 'posted', updatedAt: new Date() })
      .where(eq(stocktakes.id, stocktakeId));

    await recordAudit(tx, {
      userId: st.createdBy || null,
      organizationId: st.organizationId || null,
      action: 'post',
      entityType: 'stocktake',
      entityId: stocktakeId,
      newData: { stocktakeNumber: st.stocktakeNumber, adjusted },
    });

    return { id: stocktakeId, adjusted };
  });
}

export async function listStocktakes(
  dbClient: DbClient,
  filters: { warehouseId?: string | null; limit?: number; offset?: number } = {}
) {
  const conditions = [];
  if (filters.warehouseId) conditions.push(eq(stocktakes.warehouseId, filters.warehouseId));
  const limit = Math.min(500, Math.max(1, filters.limit ?? 500));
  const offset = Math.max(0, filters.offset ?? 0);

  const rows = await dbClient
    .select({
      id: stocktakes.id,
      stocktakeNumber: stocktakes.stocktakeNumber,
      status: stocktakes.status,
      countDate: stocktakes.countDate,
      notes: stocktakes.notes,
      warehouseId: stocktakes.warehouseId,
      warehouseName: warehouses.name,
      linesCount: sql<number>`(select count(*)::int from ${stocktakeLines} where ${stocktakeLines.stocktakeId} = ${stocktakes.id})`,
    })
    .from(stocktakes)
    .leftJoin(warehouses, eq(stocktakes.warehouseId, warehouses.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(stocktakes.createdAt))
    .limit(limit)
    .offset(offset);

  return rows.map((r) => ({ ...r, warehouseName: localizedName__warehouseservice(r.warehouseName) }));
}

export async function getStocktakeLines(dbClient: DbClient, stocktakeId: string) {
  return dbClient.select().from(stocktakeLines).where(eq(stocktakeLines.stocktakeId, stocktakeId));
}

export async function getWarehouseById(dbClient: DbClient, id: string, organizationId?: string) {
  const rows = await dbClient.select().from(warehouses).where(and(eq(warehouses.id, id),
    organizationId ? or(eq(warehouses.organizationId, organizationId), isNull(warehouses.organizationId)) : undefined)).limit(1);
  if (!rows[0]) throw new WarehouseError('المستودع غير موجود');
  return { ...rows[0], name: localizedName__warehouseservice(rows[0].name) };
}


export async function countTransfers(dbClient: DbClient, filters: { warehouseId?: string | null } = {}) {
  const rows = await dbClient.select({ total: sql<number>`count(*)::int` }).from(stockTransfers)
    .where(filters.warehouseId ? sql`(${stockTransfers.fromWarehouseId} = ${filters.warehouseId} or ${stockTransfers.toWarehouseId} = ${filters.warehouseId})` : undefined);
  return Number(rows[0]?.total ?? 0);
}

export async function countStocktakes(dbClient: DbClient, filters: { warehouseId?: string | null } = {}) {
  const rows = await dbClient.select({ total: sql<number>`count(*)::int` }).from(stocktakes)
    .where(filters.warehouseId ? eq(stocktakes.warehouseId, filters.warehouseId) : undefined);
  return Number(rows[0]?.total ?? 0);
}

/* ═════════ src/lib/auth.ts (مدمج — نُقل من core.ts لفصل حدود الخادم/العميل) ═════════ */
/**
 * Phase 0.1 — المصادقة والإعدادات.
 *
 * - لا X-Forwarded-Host/Proto، لا شيء من Forwarded لتحديد الأصل.
 * - AllowedOrigins تُبنى من بيئة التشغيل (PORT / ALLOWED_ORIGINS)، بلا منافذ افتراضية وهمية.
 * - Login: Origin صارمة (غائب أو غير مطابق → 403).
 * - بعد الدخول (عد ما يعدل): Origin إن وجد يجب أن يطابق؛ إن غاب لكن Referer موجود يتحقق أصله؛
 *   إن غاب الاثنان يسمح فقط بـ X-CSRF-Token صحيح (سياسة تطبيقية صريحة ومُختبرة).
 * - Cookie: HttpOnly + SameSite=Strict؛ Secure=true فقط عند HTTPS (false على HTTP المحلي).
 */

export const SESSION_COOKIE_NAME = 'bravo_session';
const PREVIEW_SESSION_COOKIE_NAME = 'bravo_preview_session';

export function parseCookies(cookieHeader: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const k = part.slice(0, i).trim();
    const v = part.slice(i + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

export function getAllowedOrigins(): string[] {
  const envRaw = process.env.ALLOWED_ORIGINS?.trim();
  const origins: string[] = [];
  if (envRaw) {
    for (const o of envRaw.split(',')) {
      const t = o.trim();
      if (t) origins.push(t);
    }
  }
  // Electron/محلي ديناميكي: process.env.PORT هو المصدر الوحيد المعتمد من main.cjs
  const port = process.env.PORT?.trim() || '3000';
  origins.push(`http://127.0.0.1:${port}`);
  origins.push(`http://localhost:${port}`);
  // deduplicate
  return [...new Set(origins)];
}

export function getOrigin(headers: Headers): string | null {
  const origin = headers.get('origin');
  if (origin) return origin;
  const referer = headers.get('referer');
  if (referer) {
    try {
      const u = new URL(referer);
      return u.origin;
    } catch {
      return null;
    }
  }
  return null;
}

export function isSecureRequest(headers: Headers): boolean {
  // Secure=true عند تشغيل HTTPS فقط
  return headers.get('x-forwarded-proto') === 'https' ? false : isSecureByEnvDesign();
}

function isSecureByEnvDesign(): boolean {
  // لا تبديل Secure=true داخل HTTP المحلي (127.0.0.1 / localhost) — بعض المتصفحات تدل على 127.0.0.1 كآمنة
  // لكن نحتفظ بـ false هنا الا اذا أجبرت بيئة HTTPS (ALLOW_SECURE_COOKIE=true)
  return process.env.ALLOW_SECURE_COOKIE === 'true';
}

// The Arena development preview is embedded cross-site. Scope this exception to
// that explicit sandbox runtime and an allowed HTTPS origin; production and
// ordinary local deployments keep their existing Strict cookie policy.
function embeddedPreviewCookie(headers?: Headers): boolean {
  if (process.env.BRAVO_PREVIEW_RUNTIME !== '1' || !process.env.E2B_SANDBOX || !headers) return false;
  // The preview gateway may rewrite or omit X-Forwarded-Proto. The cookie is
  // always Secure; HTTPS is guaranteed by the explicitly allowed origin below.
  const origin = getOrigin(headers);
  if (origin && getAllowedOrigins().includes(origin)) {
    try {
      const url = new URL(origin);
      if (url.protocol === 'https:' && /^[a-z0-9-]+\.e2b\.app$/i.test(url.hostname) && !url.port) return true;
    } catch { /* Fall through to the host check. */ }
  }
  const host = headers.get('host')?.toLowerCase();
  if (!host || !/^[a-z0-9-]+\.e2b\.app$/.test(host)) return false;
  return getAllowedOrigins().includes(`https://${host}`);
}

export function serializeSessionCookie(rawToken: string, headers?: Headers, maxAgeSeconds: number = 8 * 60 * 60): string {
  const embedded = embeddedPreviewCookie(headers);
  const secure = embedded || (headers ? isSecureRequest(headers) : isSecureByEnvDesign());
  const parts = [
    `${embedded ? PREVIEW_SESSION_COOKIE_NAME : SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'HttpOnly',
    embedded ? 'SameSite=None' : 'SameSite=Strict',
    'Path=/',
    `Max-Age=${Math.round(maxAgeSeconds)}`,
  ];
  if (secure) parts.push('Secure');
  if (embedded) parts.push('Partitioned');
  return parts.join('; ');
}

export function serializeClearCookie(headers?: Headers): string {
  return embeddedPreviewCookie(headers)
    ? `${PREVIEW_SESSION_COOKIE_NAME}=; HttpOnly; SameSite=None; Secure; Partitioned; Path=/; Max-Age=0`
    : `${SESSION_COOKIE_NAME}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`;
}

/**
 * استخراج التوكن بترتيب المصدر المعتمد: x-bravo-session ثم Authorization: Bearer
 * ثم كوكي bravo_session. الأولوية للهيدر لأن التطبيقات والوكلاء ما يضمنوش الكوكي.
 */
export function sessionTokenFromHeaders(headers: Headers): string | null {
  const direct = headers.get('x-bravo-session')?.trim();
  if (direct) return direct;
  const authorization = headers.get('authorization')?.trim();
  if (authorization) {
    const match = /^Bearer\s+(.+)$/i.exec(authorization);
    const token = match?.[1]?.trim();
    if (token) return token;
  }
  return null;
}

export async function getSessionFromRequest(headers: Headers): Promise<SessionRecord | null> {
  const cookies = parseCookies(headers.get('cookie'));
  // The embedded session has its own name so stale Strict cookies cannot win
  // over a fresh partitioned session. Never accept it outside the sandbox.
  const explicit = sessionTokenFromHeaders(headers);
  if (explicit) return verifySession(explicit);
  const preview = process.env.BRAVO_PREVIEW_RUNTIME === '1' && process.env.E2B_SANDBOX;
  const candidates = preview
    ? [cookies[PREVIEW_SESSION_COOKIE_NAME], cookies[SESSION_COOKIE_NAME]]
    : [cookies[SESSION_COOKIE_NAME]];
  for (const raw of new Set(candidates)) {
    if (!raw) continue;
    const session = await verifySession(raw);
    if (session) return session;
  }
  // معاينة تجريبية بدون دخول: جلسة ديمو حقيقية عند تفعيل الوضع فقط — وإلا null كالسابق تمامًا.
  return getDemoNoLoginSession();
}

export function checkLoginOrigin(headers: Headers): boolean {
  const origin = headers.get('origin');
  if (!origin) return false;
  return getAllowedOrigins().includes(origin);
}

export function checkMutationOriginAndCsrf(headers: Headers, session: SessionRecord): boolean {
  const origin = getOrigin(headers);
  const allowed = getAllowedOrigins();
  if (origin) {
    if (!allowed.includes(origin)) return false;
    // Origin موجودة ومطابقة → CSRF لا يزال مطلوبًا
    const csrf = headers.get('x-csrf-token');
    return !!csrf && csrf === session.csrfToken;
  }
  // Origin غائب
  const referer = headers.get('referer');
  if (referer) {
    try {
      const o = new URL(referer).origin;
      if (!allowed.includes(o)) return false;
    } catch {
      return false;
    }
    const csrf = headers.get('x-csrf-token');
    return !!csrf && csrf === session.csrfToken;
  }
  // Origin + Referer غائبان: يقبل فقط إذا CSRF صحيح (سياسة تطبيقية صريحة — تُختبر)
  const csrf = headers.get('x-csrf-token');
  return !!csrf && csrf === session.csrfToken;
}

/* ═════════ src/lib/academy-lesson-body.ts (مدمج — نُقل من core.ts لفصل حدود الخادم/العميل) ═════════ */
export function parseLessonBody(body: Record<string, unknown>) {
  const title = optText(body.title, 255);
  if (!title) return { error: 'عنوان الدرس مطلوب' } as const;
  const categoryId = optUuid(body.categoryId);
  if (categoryId === undefined) return { error: 'التصنيف غير صالح' } as const;
  const videoUrl = safeUrl(body.videoUrl);
  if (videoUrl === undefined) return { error: 'رابط الفيديو غير صالح' } as const;
  return {
    value: {
      title: { ar: title },
      categoryId,
      introduction: optLocalized(body.introduction),
      materialsDescription: optLocalized(body.materialsDescription),
      manufacturingSteps: optLocalized(body.manufacturingSteps),
      temperature: optText(body.temperature, 50),
      mixingTime: optText(body.mixingTime, 50),
      targetPh: optText(body.targetPh, 20),
      commonMistakes: optLocalized(body.commonMistakes),
      tips: optLocalized(body.tips),
      safetyInstructions: optLocalized(body.safetyInstructions),
      videoUrl,
      isPublished: body.isPublished === true,
      isFree: body.isFree !== false,
    },
  } as const;
}

/* ═════════ src/lib/demo-static-params.ts (مدمج — نُقل من core.ts لفصل حدود الخادم/العميل) ═════════ */
// معرّفات تجريبية ثابتة لتصدير صفحات التفاصيل في المعاينة (STATIC_EXPORT).
// البيانات جاية من public/demo-mock.js وبتتولد بنفس الترتيب كل مرة، فالـ ids ثابتة.
export type DemoEntity = 'customers' | 'suppliers' | 'raw-materials' | 'products' | 'invoices' | 'expenses' | 'formulas' | 'production' | 'debts' | 'academy';

const IDS: Record<string, Partial<Record<DemoEntity, string[]>>> = {
  detergents: {
    'customers': ['00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000012', '00000000-0000-4000-8000-000000000013', '00000000-0000-4000-8000-000000000014', '00000000-0000-4000-8000-000000000015', '00000000-0000-4000-8000-000000000016', '00000000-0000-4000-8000-000000000017', '00000000-0000-4000-8000-000000000018', '00000000-0000-4000-8000-000000000019', '00000000-0000-4000-8000-000000000020', '00000000-0000-4000-8000-000000000021', '00000000-0000-4000-8000-000000000022'],
    'suppliers': ['00000000-0000-4000-8000-000000000023', '00000000-0000-4000-8000-000000000024', '00000000-0000-4000-8000-000000000025', '00000000-0000-4000-8000-000000000026', '00000000-0000-4000-8000-000000000027', '00000000-0000-4000-8000-000000000028', '00000000-0000-4000-8000-000000000029', '00000000-0000-4000-8000-000000000030'],
    'raw-materials': ['00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000032', '00000000-0000-4000-8000-000000000033', '00000000-0000-4000-8000-000000000034', '00000000-0000-4000-8000-000000000035', '00000000-0000-4000-8000-000000000036', '00000000-0000-4000-8000-000000000037', '00000000-0000-4000-8000-000000000038', '00000000-0000-4000-8000-000000000039', '00000000-0000-4000-8000-000000000040', '00000000-0000-4000-8000-000000000041', '00000000-0000-4000-8000-000000000042', '00000000-0000-4000-8000-000000000043', '00000000-0000-4000-8000-000000000044', '00000000-0000-4000-8000-000000000045', '00000000-0000-4000-8000-000000000046', '00000000-0000-4000-8000-000000000047', '00000000-0000-4000-8000-000000000048', '00000000-0000-4000-8000-000000000049', '00000000-0000-4000-8000-000000000050'],
    'products': ['00000000-0000-4000-8000-000000000051', '00000000-0000-4000-8000-000000000052', '00000000-0000-4000-8000-000000000053', '00000000-0000-4000-8000-000000000054', '00000000-0000-4000-8000-000000000055', '00000000-0000-4000-8000-000000000056', '00000000-0000-4000-8000-000000000057', '00000000-0000-4000-8000-000000000058', '00000000-0000-4000-8000-000000000059', '00000000-0000-4000-8000-000000000060', '00000000-0000-4000-8000-000000000061', '00000000-0000-4000-8000-000000000062', '00000000-0000-4000-8000-000000000063', '00000000-0000-4000-8000-000000000064', '00000000-0000-4000-8000-000000000065'],
    'invoices': ['00000000-0000-4000-8000-000000000066', '00000000-0000-4000-8000-000000000067', '00000000-0000-4000-8000-000000000068', '00000000-0000-4000-8000-000000000069', '00000000-0000-4000-8000-000000000070', '00000000-0000-4000-8000-000000000071', '00000000-0000-4000-8000-000000000072', '00000000-0000-4000-8000-000000000073', '00000000-0000-4000-8000-000000000074', '00000000-0000-4000-8000-000000000075', '00000000-0000-4000-8000-000000000076', '00000000-0000-4000-8000-000000000077', '00000000-0000-4000-8000-000000000078', '00000000-0000-4000-8000-000000000079', 'demo-partial'],
    'expenses': ['00000000-0000-4000-8000-000000000080', '00000000-0000-4000-8000-000000000081', '00000000-0000-4000-8000-000000000082', '00000000-0000-4000-8000-000000000083', '00000000-0000-4000-8000-000000000084', '00000000-0000-4000-8000-000000000085', '00000000-0000-4000-8000-000000000086', '00000000-0000-4000-8000-000000000087', '00000000-0000-4000-8000-000000000088', '00000000-0000-4000-8000-000000000089'],
    'formulas': ['frm-001','frm-002','frm-003','frm-004','frm-005','frm-006','frm-007','frm-008','frm-009','frm-010','frm-011','frm-012','frm-013','frm-014'],
    'production': ['PB-D101', 'PB-D102', 'PB-D103', 'PB-D104', 'PB-D105', 'PB-D106'],
    'debts': ['demo-1', 'demo-2', 'demo-3'],
    'academy': ['demo-1', 'demo-2', 'demo-3'],
  },
};

export function demoParams(section: string, entity: DemoEntity): { id: string }[] {
  return (IDS[section]?.[entity] ?? []).map((id) => ({ id }));
}

export function allDemoParams(entity: DemoEntity): { id: string }[] {
  const ids = new Set<string>();
  for (const section of Object.keys(IDS)) (IDS[section]?.[entity] ?? []).forEach((id) => ids.add(id));
  return [...ids].map((id) => ({ id }));
}

