/* خطافات موحّدة — كل خطافات src/lib في ملف مركزي واحد. */
import { getUnits, syncUnitsToDb } from '@/lib/core';
import { fetchApiList } from '@/lib/core';
import { orderUnitsBySettings } from '@/lib/units';
import { useSettings } from '@/components/providers';
import type { SectionId } from '@/config/sections';
import { currencySymbol, formatDate, formatDateTime, formatMoney, formatMoneyLean, formatPercent, formatQty, formatTime, unitSymbol } from '@/lib/core';
import { getLocalizedName } from '@/lib/core';
import { formatDigits, formatNumber, formatWeight, getProgramCurrencyName, getProgramCurrencySymbol } from '@/lib/core';
import { requirementFor } from '@/lib/core';
import { countLowStock, estimateStockValue, loadRawMaterialList, loadSectionInsightsSources } from '@/lib/section-loaders.mjs';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

/* ═════════ use-academy-data.ts (مدمج في hooks.ts) ═════════ */


export interface LocalizedText { ar?: string }
export interface TopicOption { id: string; name: string }

/** يقرأ قائمة من API ويعيد حالة التحميل والخطأ. manage=1 يشمل المسودات */
export function useApiRows<T>(url: string) {
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch(url, { cache: 'no-store' });
        const json = await res.json();
        if (!alive) return;
        if (!res.ok || !json?.success || !Array.isArray(json.data)) throw new Error('bad');
        setRows(json.data as T[]);
        setError(false);
      } catch {
        if (alive) setError(true);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [url, tick]);
  const refresh = useCallback(() => setTick((n) => n + 1), []);
  return { rows, loading, error, refresh };
}

/** تصنيفات المعرفة (نوع lesson) المشتركة بين الدروس والكتب */
export function useTopics() {
  const { rows, refresh } = useApiRows<{ id: string; name: LocalizedText }>('/api/categories?type=lesson');
  const topics: TopicOption[] = rows.map((r) => ({ id: r.id, name: r.name?.ar ?? '' })).filter((r) => r.name);
  return { topics, refresh };
}

export async function createTopic(name: string): Promise<string | null> {
  try {
    const res = await fetch('/api/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: { ar: name.trim() }, type: 'lesson' }),
    });
    const json = await res.json();
    return json?.success ? (json.data?.id as string) : null;
  } catch {
    return null;
  }
}

/** طلب كتابة موحّد: يرجع { ok, error } برسالة عربية من الخادم */
export async function sendJson(url: string, method: 'POST' | 'PUT' | 'DELETE', body?: unknown): Promise<{ ok: boolean; error?: string; data?: unknown }> {
  try {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.success) return { ok: false, error: json?.error ?? 'تعذّر تنفيذ العملية' };
    return { ok: true, data: json.data };
  } catch {
    return { ok: false, error: 'تعذّر الاتصال بالخادم' };
  }
}

/* ═════════ use-db-units.ts (مدمج في hooks.ts) ═════════ */

// وحدات قاعدة البيانات بعد مزامنتها مع شاشة «وحدات القياس».
// شاشة الإعدادات بتحفظ الترتيب محلياً وبتبعت نسخة '/api/units/sync'،
// لكن لو المستخدم فتح نموذج قبل أول حفظ (أو قاعدة البيانات قديمة) بتفتقد
// بعض الوحدات الافتراضية (زي كرتونة). هنا بنضمن وجودها مرة واحدة لكل جلسة
// عشان القوائم المعتمدة على UUID تقدر تعرض كل وحدات الإعدادات وتحفظها.




export interface DbUnit {
  id: string;
  name?: string | { ar?: string };
  symbol: string;
}

let syncPromise: Promise<void> | null = null;

function syncSettingsToDb(): Promise<void> {
  if (syncPromise) return syncPromise;
  syncPromise = syncUnitsToDb(getUnits()).then((res) => {
    /* اسمح بإعادة المحاولة عند فتح نموذج تالي لو الاتصال/الصلاحية فشلت */
    if (!res) syncPromise = null;
  });
  return syncPromise;
}

/** قراءة وحدات قاعدة البيانات بترتيب الإعدادات، بعد التأكد من مزامنتها */
export function useDbUnits(): DbUnit[] {
  const [units, setUnits] = useState<DbUnit[]>([]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch('/api/units', { cache: 'no-store' });
        const json = await res.json();
        if (!cancelled && json?.success && Array.isArray(json.data)) {
          setUnits(orderUnitsBySettings(json.data as DbUnit[]));
        }
      } catch {
        /* تبقى القائمة فاضية لحد ما تتعمل مزامنة تانية */
      }
    };
    void load();
    void syncSettingsToDb().then(() => {
      if (!cancelled) void load();
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return units;
}

/* ═════════ use-expense-categories.ts (مدمج في hooks.ts) ═════════ */



export interface ExpenseCategoryOption {
  id: string;
  name: string;
  /** مفتاح أيقونة lucide كما هو مخزن في الإعدادات (اختياري) */
  iconKey: string | null;
  color: string | null;
}

/** تصنيفات المصروفات من الإعدادات (جدول categories، النوع expense) — لا قوائم مكتوبة في الصفحات. */
export function useExpenseCategories(sectionId?: SectionId): {
  categories: ExpenseCategoryOption[];
  loading: boolean;
} {
  const [categories, setCategories] = useState<ExpenseCategoryOption[]>([]);
  const [loading, setLoading] = useState(true);

  const apply = useCallback((rows: ExpenseCategoryOption[] | null) => {
    if (rows) setCategories(rows);
    setLoading(false);
  }, []);

  useEffect(() => {
    let alive = true;
    const qs = `type=expense${sectionId ? `&section=${sectionId}` : ''}`;
    fetch(`/api/categories?${qs}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { success?: boolean; data?: Array<Record<string, unknown>> } | null) => {
        if (!alive) return;
        if (!json?.success || !Array.isArray(json.data)) return apply(null);
        const rows = json.data
          .map((c) => ({
            id: String(c.id),
            name: String((c.name as { ar?: string } | null)?.ar ?? ''),
            iconKey: typeof c.icon === 'string' ? c.icon : null,
            color: typeof c.color === 'string' ? c.color : null,
            sortOrder: typeof c.sortOrder === 'number' ? c.sortOrder : 0,
          }))
          .filter((c) => c.name)
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map(({ sortOrder: _s, ...rest }) => rest);
        apply(rows);
      })
      .catch(() => alive && apply(null));
    return () => {
      alive = false;
    };
  }, [sectionId, apply]);

  return { categories, loading };
}

/* ═════════ use-format.ts (مدمج في hooks.ts) ═════════ */

/**
 * مزود واحد للتنسيق: يقرأ إعدادات الأرقام/العملة/الوحدات ويعيد دوال التنسيق الموحّدة.
 * استخدمه في أي مكوّن بدل toFixed/toLocaleString/Intl أو كتابة رمز العملة يدويًا.
 * يشترك في SettingsContext فيُعاد رسم المكوّن عند تغيير إعداد الأرقام (بلا تغيير في الشكل الحالي).
 */



export function useFormat() {
  const { numberFormatConfig, numberLocale } = useSettings();
  return {
    /** إعدادات الأرقام الحالية (للقراءة فقط) */
    numberFormat: numberFormatConfig,
    numberLocale,
    number: formatNumber,
    weight: formatWeight,
    digits: formatDigits,
    money: formatMoney,
    moneyLean: formatMoneyLean,
    percent: formatPercent,
    date: formatDate,
    time: formatTime,
    dateTime: formatDateTime,
    qty: formatQty,
    unitSymbol,
    currencySymbol,
    programCurrencySymbol: getProgramCurrencySymbol,
    programCurrencyName: getProgramCurrencyName,
  } as const;
}

/* ═════════ use-idempotency-key.ts (مدمج في hooks.ts) ═════════ */


/**
 * مفتاح منع التكرار للعمليات المالية من الواجهة (D1 — Idempotency).
 *
 * العقد:
 *  - مفتاح واحد ثابت يولَّد عند أول محاولة لعملية منطقية ويُعاد استخدامه
 *    عند إعادة المحاولة بعد فشل الشبكة أو انتهاء المهلة — فالخادم يعيد
 *    نفس النتيجة بدل تسجيل عملية ثانية.
 *  - `resetKey()` بعد نجاح العملية فقط: العملية المنطقية التالية تحصل
 *    على مفتاح جديد.
 *  - إعادة العرض (re-render) لا تغيّر المفتاح، والزر يبقى معطّلًا أثناء
 *    الإرسال، والضمان الأساسي على مستوى قاعدة البيانات.
 *  - لا يُولَّد مفتاح عند العرض (تجنّب مشاكل SSR) بل عند أول إرسال.
 */
export function useIdempotencyKey() {
  const keyRef = useRef<string | null>(null);

  const getKey = useCallback((): string => {
    if (!keyRef.current) {
      keyRef.current =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `idem-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
    }
    return keyRef.current;
  }, []);

  const resetKey = useCallback((): void => {
    keyRef.current = null;
  }, []);

  return { getKey, resetKey };
}

/* ═════════ use-navigation-intent.ts (مدمج في hooks.ts) ═════════ */



/** Warm only the destination the user intends to open, not the whole sidebar.
 * Delay mouse hover to avoid compiling many routes when crossing the menu. */
export function useNavigationIntent() {
  const router = useRouter();
  const pending = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const warmed = useRef(new Map<string, number>());
  const cancel = () => clearTimeout(pending.current);
  useEffect(() => () => clearTimeout(pending.current), []);
  const warm = (href: string) => {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (connection?.saveData || connection?.effectiveType === '2g' || connection?.effectiveType === 'slow-2g') return;
    if (Date.now() - (warmed.current.get(href) ?? 0) < 30_000) return;
    if (warmed.current.size > 16) warmed.current.clear();
    warmed.current.set(href, Date.now());
    router.prefetch(href);
  };
  return (href: string) => ({
    onPointerEnter: () => { cancel(); pending.current = setTimeout(() => warm(href), 250); },
    onPointerLeave: cancel,
    onFocus: () => { cancel(); pending.current = setTimeout(() => warm(href), 150); },
    onBlur: cancel,
    onTouchStart: () => warm(href),
  });
}

/* ═════════ use-permissions.ts (مدمج في hooks.ts) ═════════ */



interface PermissionState {
  loaded: boolean;
  enforced: boolean;
  all: boolean;
  permissions: Set<string>;
}

const INITIAL: PermissionState = { loaded: false, enforced: false, all: true, permissions: new Set() };
let shared: Promise<PermissionState> | null = null;

function load(): Promise<PermissionState> {
  if (!shared) {
    shared = fetch('/api/auth/session', { cache: 'no-store' })
      .then(async (r) => {
        if (!r.ok) return { loaded: true, enforced: false, all: true, permissions: new Set<string>() };
        const j = (await r.json()) as { data?: { enforced?: boolean; permissions?: string[] } };
        const list = j.data?.permissions ?? [];
        return { loaded: true, enforced: !!j.data?.enforced, all: list.includes('*'), permissions: new Set(list) };
      })
      .catch(() => ({ loaded: true, enforced: false, all: true, permissions: new Set<string>() }));
  }
  return shared;
}

/** صلاحيات المستخدم الحالي للواجهة. لو الفرض مغلق أو المستخدم مدير أو لا جلسة: كل شيء ظاهر. */
export function usePermissions() {
  const [state, setState] = useState<PermissionState>(INITIAL);
  useEffect(() => {
    let alive = true;
    void load().then((s) => {
      if (alive) setState(s);
    });
    return () => {
      alive = false;
    };
  }, []);
  const canOpen = (href: string): boolean => {
    if (!state.loaded || !state.enforced || state.all) return true;
    const need = requirementFor(href, 'GET');
    return !need || need.anyOf.some((p) => state.permissions.has(p));
  };
  /** صلاحية محددة (مثل academy:edit) لإظهار/إخفاء أزرار الإجراءات */
  const can = (permission: string): boolean => {
    if (!state.loaded || !state.enforced || state.all) return true;
    return state.permissions.has(permission);
  };
  return { ...state, canOpen, can };
}

/* ═════════ use-raw-material-list.ts (مدمج في hooks.ts) ═════════ */



/** Bounded complete list; failed or incomplete loads are never treated as empty. */
export function useRawMaterialList(sectionId?: SectionId) {
  const [data, setData] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError(false); setData([]);
    void loadRawMaterialList(sectionId, { signal: controller.signal }).then(rows => {
      if (!controller.signal.aborted) { setData(rows); setLoading(false); }
    }).catch(() => { if (!controller.signal.aborted) { setError(true); setLoading(false); } });
    return () => controller.abort();
  }, [sectionId, attempt]);
  return { data, loading, error, refresh: () => setAttempt(n => n + 1) };
}

/* ═════════ use-section-insights.ts (مدمج في hooks.ts) ═════════ */






/** مؤشرات لوحة التحكم — تُحسب من واجهات البرنامج الموجودة، لا من أرقام تجريبية. */
export interface SectionInsights {
  sales: {
    net: number;
    profit: number;
    margin: number;
    invoices: number;
    units: number;
    monthly: { month: string; sales: number; cost: number }[];
    topProducts: { name: string; quantity: number; revenue: number }[];
  };
  purchases: {
    received: number;
    paid: number;
    balances: number;
    suppliers: number;
    orders: number;
  };
  expenses: number;
  debts: { total: number; overdue: number; customers: number };
  inventory: { value: number | null; rawValue: number | null; productValue: number | null; lowStock: number | null; items: number };
  production: { running: number; completed: number; total: number };
}

const sum = (rows: unknown[], key: string) =>
  rows.reduce<number>((total, row) => total + (Number((row as Record<string, unknown>)?.[key]) || 0), 0);

const rowsOf = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value) ? (value as Record<string, unknown>[]) : [];

export function useSectionInsights(sectionId: SectionId) {
  const [insights, setInsights] = useState<SectionInsights | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    (async () => {
      setLoading(true);
      setError(false);
      setInsights(null);
      try {
      const { report, purchases, expenses, debts, rawMaterials, products, batches } = await loadSectionInsightsSources(sectionId, {signal: controller.signal});
      const reportData = report.data as Record<string, unknown>;
      const reportStats = reportData.stats as Record<string, unknown>;
      const purchaseRows = rowsOf(purchases.data);
      const debtRows = rowsOf(debts.data);
      const rawRows = rowsOf(rawMaterials.data);
      const productRows = rowsOf(products.data);
      const batchRows = rowsOf(batches.data);
      const expenseSummary = expenses.summary as Record<string, unknown>;
      const monthly = rowsOf(reportData.salesData).slice(-6).map((row) => ({
        month: String(row.month ?? ''),
        sales: Number(row.sales) || 0,
        cost: Number(row.cost) || 0,
      }));
      const topProducts = rowsOf(reportData.topProducts).slice(0, 5).map((product) => ({
        name: getLocalizedName(product.name as { ar: string; en?: string; fr?: string } | string),
        quantity: Number(product.quantity) || 0,
        revenue: Number(product.revenue) || 0,
      }));

      const rawValue = estimateStockValue(rawRows, ['currentPrice']);
      const productValue = estimateStockValue(productRows, ['productionCost', 'purchasePrice']);
      const rawLow = countLowStock(rawRows), productLow = countLowStock(productRows);
      const next: SectionInsights = {
        sales: {
          net: Number(reportStats.netSales) || 0,
          profit: Number(reportStats.grossProfit) || 0,
          margin: Number(reportStats.profitMargin) || 0,
          invoices: Number(reportStats.totalInvoices) || 0,
          units: Number(reportStats.totalUnitsSold) || 0,
          monthly,
          topProducts,
        },
        purchases: {
          received: sum(purchaseRows, 'totalReceived'),
          paid: sum(purchaseRows, 'totalPaid'),
          balances: sum(purchaseRows, 'balance'),
          suppliers: purchaseRows.length,
          orders: sum(purchaseRows, 'ordersCount'),
        },
        expenses: Number(expenseSummary.totalAmount) || 0,
        debts: {
          total: sum(debtRows, 'remainingDebt'),
          overdue: debtRows.filter((row) => row.status === 'warning' || row.status === 'critical').length,
          customers: debtRows.length,
        },
        inventory: {
          rawValue, productValue,
          value: rawValue === null || productValue === null ? null : rawValue + productValue,
          lowStock: rawLow === null || productLow === null ? null : rawLow + productLow,
          items: rawRows.length + productRows.length,
        },
        production: {
          running: batchRows.filter((row) => row.status === 'in_progress').length,
          completed: batchRows.filter((row) => row.status === 'completed').length,
          total: batchRows.length,
        },
      };

      if (active) {
        setInsights(next);
        setError(false);
        setLoading(false);
      }
      } catch {
        if (active && !controller.signal.aborted) {
          setInsights(null);
          setError(true);
          setLoading(false);
        }
      }
    })();

    return () => {
      active = false;
      controller.abort();
    };
  }, [sectionId, reloadKey]);

  const retry = useCallback(() => setReloadKey((key) => key + 1), []);

  return { insights, loading, error, retry };
}

/* ═════════ use-section-list.ts (مدمج في hooks.ts) ═════════ */




/**
 * Hook موحد لجلب قوائم البيانات حسب القسم مع سقوط آمن:
 * - نجح الجلب → البيانات الحقيقية من قاعدة البيانات
 * - فشل (قاعدة البيانات غير متاحة) → البيانات التجريبية الممررة كاحتياطي
 */
export function useSectionList<T>(
  endpoint: string,
  sectionId?: SectionId,
  fallback: T[] = []
): { data: T[]; loading: boolean; usingFallback: boolean; error: boolean; truncated: boolean; refresh: () => void } {
  const [data, setData] = useState<T[]>(fallback);
  const [loading, setLoading] = useState(true);
  const [usingFallback, setUsingFallback] = useState(false);
  const [error, setError] = useState(false);
  const [truncated, setTruncated] = useState(false);
  const [tick, setTick] = useState(0);
  const fallbackRef = useRef(fallback);
  useEffect(() => {
    fallbackRef.current = fallback;
  }, [fallback]);

  const url = sectionId
    ? `${endpoint}${endpoint.includes('?') ? '&' : '?'}section=${sectionId}`
    : endpoint;

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      setLoading(true);
      const result = await fetchApiList<T>(url);
      if (cancelled) return;
      if (result) {
        setData(result.data);
        setUsingFallback(false);
        setError(false);
        setTruncated(Boolean(result.truncated));
      } else {
        // فشل الجلب حالة خطأ صريحة — لا قائمة فارغة تُعرض كأنها الحقيقة.
        // الاحتياطي يبقى متاحًا للشاشات التي تعرضه مع تنبيه usingFallback.
        setData(fallbackRef.current);
        setUsingFallback(true);
        setError(true);
        setTruncated(false);
      }
      setLoading(false);
    };
    void run();
    return () => { cancelled = true; };
  }, [url, tick]);

  const refresh = () => setTick((t) => t + 1);

  return { data, loading, usingFallback, error, truncated, refresh };
}
