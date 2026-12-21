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
import { and, eq, sql } from 'drizzle-orm';
import { accounts, customers, journalEntries, journalLines, settings, suppliers } from '@/db/schema';
import { add, cmp, dec, gt, sub, toFixed, type Dec } from './decimal';
import type { DbExecutor } from './server-db';
import { policyBoolIfSet, policyChoiceIfSet } from './control-policy-server';
import { ACCOUNT_SEED as SEED } from './accounting-chart-seed';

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
