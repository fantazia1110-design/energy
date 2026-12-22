import { pushLocalSetting } from '@/lib/settings-sync';
import { getCsrfToken } from '@/lib/client-csrf';
import { DEFAULT_CURRENCY_CODE } from './currency-code';
import { formatNumber, leanDecimals } from './number-format';

/** العملة الافتراضية الوحيدة للبرنامج — كل قيم EGP الأخرى تشير إلى هذا الثابت */
export { DEFAULT_CURRENCY_CODE } from './currency-code';

/** رمز العملة الاحتياطي الوحيد في البرنامج (يُستخدم كـ placeholder في الحقول فقط) */
export const DEFAULT_CURRENCY_SYMBOL = 'ج.م';

export interface CurrencyOption {
  id: string;
  code: string;
  name: { ar: string; en?: string; fr?: string };
  symbol: string;
  rate: string;
  isDefault: boolean;
  isActive: boolean;
  sortOrder?: number;
}

/* ── ذاكرة عملة البرنامج ── */
const PROGRAM_KEY = 'bravo_program_currency_v1';

export function getProgramCurrencyCode(): string {
  if (typeof window === 'undefined') return DEFAULT_CURRENCY_CODE;
  try {
    return window.localStorage.getItem(PROGRAM_KEY) || DEFAULT_CURRENCY_CODE;
  } catch {
    return DEFAULT_CURRENCY_CODE;
  }
}

export function setProgramCurrencyCode(code: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PROGRAM_KEY, code || DEFAULT_CURRENCY_CODE);
    pushLocalSetting(PROGRAM_KEY);
    window.dispatchEvent(new Event('bravo:currency-changed'));
  } catch {
    /* local storage غير متاح */
  }
}

/* ── عملات افتراضية (كل عملات المنطقة العربية والعالمية الرئيسية) ──
   سعر الصرف = قيمة 1 وحدة من العملة مقابل عملة البرنامج (EGP). */
export const DEFAULT_CURRENCIES: CurrencyOption[] = [
  { id: 'c-egp', code: DEFAULT_CURRENCY_CODE, name: { ar: 'جنيه مصري', en: 'Egyptian Pound' }, symbol: 'ج.م', rate: '1', isDefault: true, isActive: true, sortOrder: 0 },
  { id: 'c-usd', code: 'USD', name: { ar: 'دولار أمريكي', en: 'US Dollar' }, symbol: '$', rate: '51.8269', isDefault: false, isActive: true, sortOrder: 1 },
  { id: 'c-eur', code: 'EUR', name: { ar: 'يورو', en: 'Euro' }, symbol: '€', rate: '59.8122', isDefault: false, isActive: true, sortOrder: 2 },
  { id: 'c-gbp', code: 'GBP', name: { ar: 'جنيه إسترليني', en: 'British Pound' }, symbol: '£', rate: '69.9203', isDefault: false, isActive: true, sortOrder: 3 },
  { id: 'c-sar', code: 'SAR', name: { ar: 'ريال سعودي', en: 'Saudi Riyal' }, symbol: 'ر.س', rate: '13.8114', isDefault: false, isActive: true, sortOrder: 4 },
  { id: 'c-aed', code: 'AED', name: { ar: 'درهم إماراتي', en: 'UAE Dirham' }, symbol: 'د.إ', rate: '14.1028', isDefault: false, isActive: true, sortOrder: 5 },
  { id: 'c-kwd', code: 'KWD', name: { ar: 'دينار كويتي', en: 'Kuwaiti Dinar' }, symbol: 'د.ك', rate: '167.5884', isDefault: false, isActive: true, sortOrder: 6 },
  { id: 'c-bhd', code: 'BHD', name: { ar: 'دينار بحريني', en: 'Bahraini Dinar' }, symbol: 'د.ب', rate: '137.7410', isDefault: false, isActive: true, sortOrder: 7 },
  { id: 'c-omr', code: 'OMR', name: { ar: 'ريال عماني', en: 'Omani Rial' }, symbol: 'ر.ع', rate: '134.6983', isDefault: false, isActive: true, sortOrder: 8 },
  { id: 'c-jod', code: 'JOD', name: { ar: 'دينار أردني', en: 'Jordanian Dinar' }, symbol: 'د.أ', rate: '73.0514', isDefault: false, isActive: true, sortOrder: 9 },
  { id: 'c-qar', code: 'QAR', name: { ar: 'ريال قطري', en: 'Qatari Riyal' }, symbol: 'ر.ق', rate: '14.2286', isDefault: false, isActive: true, sortOrder: 10 },
  { id: 'c-tnd', code: 'TND', name: { ar: 'دينار تونسي', en: 'Tunisian Dinar' }, symbol: 'د.ت', rate: '17.7261', isDefault: false, isActive: true, sortOrder: 11 },
  { id: 'c-lyd', code: 'LYD', name: { ar: 'دينار ليبي', en: 'Libyan Dinar' }, symbol: 'د.ل', rate: '8.1204', isDefault: false, isActive: true, sortOrder: 12 },
  { id: 'c-dzd', code: 'DZD', name: { ar: 'دينار جزائري', en: 'Algerian Dinar' }, symbol: 'د.ج', rate: '0.3866', isDefault: false, isActive: true, sortOrder: 13 },
  { id: 'c-mad', code: 'MAD', name: { ar: 'درهم مغربي', en: 'Moroccan Dirham' }, symbol: 'د.م', rate: '5.4666', isDefault: false, isActive: true, sortOrder: 14 },
  { id: 'c-lbp', code: 'LBP', name: { ar: 'ليرة لبنانية', en: 'Lebanese Pound' }, symbol: 'ل.ل', rate: '0.0006', isDefault: false, isActive: true, sortOrder: 15 },
  { id: 'c-try', code: 'TRY', name: { ar: 'ليرة تركية', en: 'Turkish Lira' }, symbol: '₺', rate: '1.0656', isDefault: false, isActive: true, sortOrder: 16 },
  { id: 'c-cny', code: 'CNY', name: { ar: 'يوان صيني', en: 'Chinese Yuan' }, symbol: '¥', rate: '7.7012', isDefault: false, isActive: true, sortOrder: 17 },
  { id: 'c-jpy', code: 'JPY', name: { ar: 'ين ياباني', en: 'Japanese Yen' }, symbol: '¥', rate: '0.3352', isDefault: false, isActive: true, sortOrder: 18 },
  { id: 'c-inr', code: 'INR', name: { ar: 'روبية هندية', en: 'Indian Rupee' }, symbol: '₹', rate: '0.5422', isDefault: false, isActive: true, sortOrder: 19 },
];

function normalizeCurrency(c: CurrencyOption): CurrencyOption {
  const meta = CURRENCY_META[c.code.toUpperCase()];
  const hasAr = typeof c.name?.ar === 'string' && c.name.ar.trim().length > 0;
  if (!meta && hasAr) return c;
  return {
    ...c,
    name: {
      ar: hasAr ? c.name!.ar : meta?.ar ?? c.code,
      en: c.name?.en || meta?.en,
    },
    symbol: c.symbol && c.symbol.trim() ? c.symbol : meta?.ar ?? c.code,
  };
}

/* ── تخزين محلي ── */
const STORAGE_KEY = 'bravo_currencies_v1';

export function refresh(): CurrencyOption[] {
  if (typeof window === 'undefined') return [...DEFAULT_CURRENCIES];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [...DEFAULT_CURRENCIES];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return [...DEFAULT_CURRENCIES];
    /* القائمة المحفوظة هي الحقيقة: عملة افتراضية حذفها المستخدم لا ترجع
       عند كل تحميل. الافتراضية تُزرع فقط عند غياب أي قائمة محفوظة أصلًا
       (أو قائمة فارغة تالفة — الأساسية لا تُحذف من الواجهة). */
    return parsed.map(normalizeCurrency);
  } catch {
    return [...DEFAULT_CURRENCIES];
  }
}

export function saveCurrencies(list: CurrencyOption[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    pushLocalSetting(STORAGE_KEY);
    /* كل الشاشات (شارة العملة، القوائم) تتحدّث فورًا — مش بس عند تغيير الأساسية */
    window.dispatchEvent(new Event('bravo:currency-changed'));
  } catch {
    /* local storage غير متاح */
  }
}

/**
 * تعيين عملة البرنامج الأساسية من أي مكان (قسم العملات، بيانات المؤسسة،
 * مركز التحكم) — مسار واحد مركزي:
 * الأسعار مخزّنة «قيمة 1 وحدة مقابل الأساسية»، فعند تغيير الأساسية تُعاد
 * معايرة كل الأسعار بقسمتها على سعر العملة الجديدة القديم (مثال: الدولار
 * 51 مقابل الجنيه ← يصبح الجنيه 1/51 مقابل الدولار)، لا بتركها كما هي.
 * يُرجع القائمة الجديدة، أو null لو العملة غير موجودة/سعرها غير صالح.
 */
export function setBaseCurrency(
  code: string,
  onSynced?: (ok: boolean) => void,
): CurrencyOption[] | null {
  if (typeof window === 'undefined') return null;
  const targetCode = String(code || '').trim().toUpperCase();
  const list = refresh();
  const target = list.find((c) => c.code.toUpperCase() === targetCode);
  if (!target) return null;
  const divisor = Number(String(target.rate).replace(/[,٬]/g, ''));
  if (!target.isDefault && (!Number.isFinite(divisor) || divisor <= 0)) return null;
  const next = list.map((c) => {
    const isDef = c.code.toUpperCase() === targetCode;
    if (isDef) return { ...c, isDefault: true, isActive: true, rate: '1' };
    const r = Number(String(c.rate).replace(/[,٬]/g, ''));
    return {
      ...c,
      isDefault: false,
      rate: target.isDefault || !Number.isFinite(r) || r <= 0 ? c.rate : String(r / divisor),
    };
  });
  saveCurrencies(next);
  setProgramCurrencyCode(target.code);
  /* نتيجة المزامنة تُبلَّغ للمستدعي ليعرض تنبيهًا بدل الفشل الصامت */
  void syncCurrenciesToDb(next).then((ok) => onSynced?.(ok));
  return next;
}

/* ── مزامنة مع قاعدة البيانات ── */
export async function syncCurrenciesToDb(list: CurrencyOption[], deleteMissing = false): Promise<boolean> {
  try {
    const csrf = await getCsrfToken();
    if (!csrf) return false;
    const base = getProgramCurrencyCode();
    const payload = list.map((c) => ({
      code: c.code,
      name: c.name,
      symbol: c.symbol,
      rate: c.code === base ? '1' : c.rate,
      isDefault: c.isDefault,
      isActive: c.isActive,
      sortOrder: c.sortOrder,
    }));
    const res = await fetch('/api/currencies/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify({ currencies: payload, deleteMissing }),
    });
    if (!res.ok) return false;
    /* نجاح جزئي (failed[]) ليس نجاحًا: المستدعي لازم يعرف ويُنبّه */
    const json = (await res.json().catch(() => null)) as
      | { success?: boolean; failed?: unknown[] }
      | null;
    return json?.success !== false && !(Array.isArray(json?.failed) && json.failed.length > 0);
  } catch {
    /* فشل الاتصال — يبقى الحفظ محلياً */
    return false;
  }
}

/* ── مساعدات البحث ── */
export function currencyById(id: string): CurrencyOption | undefined {
  return refresh().find((c) => c.id === id);
}

export function baseCurrencyOf(): CurrencyOption | undefined {
  return refresh().find((c) => c.isDefault) || DEFAULT_CURRENCIES[0];
}

/* ── تنسيق سعر الصرف ── */
export function formatFactor(f: number | string): string {
  const n = typeof f === 'string' ? parseFloat(f) : f;
  if (!Number.isFinite(n)) return formatNumber(0, 0);
  /* نفس مصدر الأرقام في كل البرنامج — الفواصل ونظام الأرقام من الإعدادات.
     الأسعار الصغيرة جداً لازم تحتفظ بخاناتها بدل ما تظهر صفر. */
  const decimals = n > 0 && n < 0.01 ? Math.max(6, leanDecimals(n)) : leanDecimals(n);
  return formatNumber(n, decimals);
}

/* ── أعلام البلدان المقابلة للعملات ── */
export interface CurrencyMeta {
  ar: string;
  en: string;
  country: string;
}

export const CURRENCY_META: Record<string, CurrencyMeta> = {
  [DEFAULT_CURRENCY_CODE]: { ar: 'جنيه مصري', en: 'Egyptian Pound', country: 'EG' },
  SAR: { ar: 'ريال سعودي', en: 'Saudi Riyal', country: 'SA' },
  AED: { ar: 'درهم إماراتي', en: 'UAE Dirham', country: 'AE' },
  USD: { ar: 'دولار أمريكي', en: 'US Dollar', country: 'US' },
  EUR: { ar: 'يورو', en: 'Euro', country: 'EU' },
  GBP: { ar: 'جنيه إسترليني', en: 'British Pound', country: 'GB' },
  BHD: { ar: 'دينار بحريني', en: 'Bahraini Dinar', country: 'BH' },
  KWD: { ar: 'دينار كويتي', en: 'Kuwaiti Dinar', country: 'KW' },
  LBP: { ar: 'ليرة لبنانية', en: 'Lebanese Pound', country: 'LB' },
  LYD: { ar: 'دينار ليبي', en: 'Libyan Dinar', country: 'LY' },
  MAD: { ar: 'درهم مغربي', en: 'Moroccan Dirham', country: 'MA' },
  OMR: { ar: 'ريال عماني', en: 'Omani Rial', country: 'OM' },
  QAR: { ar: 'ريال قطري', en: 'Qatari Riyal', country: 'QA' },
  TND: { ar: 'دينار تونسي', en: 'Tunisian Dinar', country: 'TN' },
  TRY: { ar: 'ليرة تركية', en: 'Turkish Lira', country: 'TR' },
  CNY: { ar: 'يوان صيني', en: 'Chinese Yuan', country: 'CN' },
  JPY: { ar: 'ين ياباني', en: 'Japanese Yen', country: 'JP' },
  INR: { ar: 'روبية هندية', en: 'Indian Rupee', country: 'IN' },
  DZD: { ar: 'دينار جزائري', en: 'Algerian Dinar', country: 'DZ' },
  JOD: { ar: 'دينار أردني', en: 'Jordanian Dinar', country: 'JO' },
};

/** رمز البلد (ISO 3166-1 alpha-2) المقابل للعملة — يُستخدم لحل مسار ملف العلم */
export function currencyFlagCountry(code: string): string {
  const meta = CURRENCY_META[code.toUpperCase()];
  if (meta?.country && /^[A-Z]{2}$/.test(meta.country)) return meta.country;
  const fallback = code.slice(0, 2).toUpperCase();
  return /^[A-Z]{2}$/.test(fallback) ? fallback : '';
}

/* ── Phase 1d: تحويل العملات عبر الأساس (لا يُنفَّذ إلا بعد D1) ──
   amount_to = amount_from × rate_from ÷ rate_to
   حيث rate = قيمة وحدة واحدة من العملة مقابل العملة الأساسية (isDefault).
   لا افتراض EGP، لا سعر مباشر مفترض، لا تحويل صامت للنشطة/المفقودة/الصفرية. */
export function convertCurrency(
  amount: number | string,
  fromCode: string,
  toCode: string,
): number {
  const from = String(fromCode || '').trim().toUpperCase();
  const to = String(toCode || '').trim().toUpperCase();
  if (!from || !to) throw new Error('عملة غير محددة.');
  const amtCheck = typeof amount === 'string' ? Number(String(amount).replace(/[,٬]/g, '')) : Number(amount);
  if (!Number.isFinite(amtCheck)) throw new Error('المبلغ غير صالح.');
  if (from === to) return amtCheck;
  const list = refresh();
  const f = list.find((c) => c.code.toUpperCase() === from);
  const t = list.find((c) => c.code.toUpperCase() === to);
  if (!f || !t) throw new Error(`عملة غير موجودة: ${from}/${to}.`);
  if (!f.isActive || !t.isActive) throw new Error(`عملة غير نشطة: ${from}/${to}.`);
  const rateFrom = Number(f.rate);
  const rateTo = Number(t.rate);
  if (!Number.isFinite(rateFrom) || !Number.isFinite(rateTo) || rateFrom <= 0 || rateTo <= 0) {
    throw new Error(`سعر صرف غير صالح: ${from}/${to}.`);
  }
  const amt = typeof amount === 'string' ? Number(String(amount).replace(/[,٬]/g, '')) : Number(amount);
  if (!Number.isFinite(amt)) throw new Error('المبلغ غير صالح.');
  return (amt * rateFrom) / rateTo;
}

/* ── التحديث التلقائي للأسعار في الخلفية على مستوى التطبيق ──
   يعمل حتى وشاشة العملات في الإعدادات مقفولة: نفس المزودين ونفس الحفظ في قاعدة البيانات */
const RATES_REFRESHED_AT_KEY = 'bravo_currencies_rates_refreshed_at_v1';

export function lastRatesRefreshAt(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(RATES_REFRESHED_AT_KEY);
    const n = raw ? Date.parse(raw) : NaN;
    return Number.isFinite(n) ? n : 0;
  } catch {
    return 0;
  }
}

let ratesRefreshInFlight: Promise<{ ok: boolean; updated: number }> | null = null;

export function refreshCurrencyRatesFromServer(): Promise<{ ok: boolean; updated: number }> {
  if (typeof window === 'undefined') return Promise.resolve({ ok: false, updated: 0 });
  if (ratesRefreshInFlight) return ratesRefreshInFlight;
  ratesRefreshInFlight = (async () => {
    const list = refresh();
    const base = getProgramCurrencyCode();
    let rateMap: Record<string, number> | null = null;
    try {
      const res = await fetch(`/api/rates?base=${encodeURIComponent(base)}`);
      if (res.ok) {
        const data = await res.json();
        if (data?.rates && typeof data.rates === 'object') rateMap = data.rates;
      }
    } catch {
      /* لا يوجد اتصال — تبقى الأسعار الحالية كما هي */
    }
    if (!rateMap) return { ok: false, updated: 0 };
    let updated = 0;
    /* ادمج الأسعار في القائمة الحالية لحظة التطبيق — لا تدهس تعديل/حذف/ترتيب
       عمله المستخدم أثناء جلب الأسعار من الشبكة. */
    void list;
    /* الأساسية اتغيّرت أثناء الجلب: الأسعار دي محسوبة على أساس قديم — لا تُطبَّق */
    if (getProgramCurrencyCode() !== base) return { ok: false, updated: 0 };
    const next = refresh().map((c) => {
      if (c.isDefault) return { ...c, rate: '1' };
      const factor = rateMap![c.code];
      if (typeof factor !== 'number' || !Number.isFinite(factor) || factor <= 0) return c;
      const rate = String(1 / factor);
      if (rate !== c.rate) updated += 1;
      return { ...c, rate };
    });
    saveCurrencies(next);
    void syncCurrenciesToDb(next);
    try {
      window.localStorage.setItem(RATES_REFRESHED_AT_KEY, new Date().toISOString());
      pushLocalSetting(RATES_REFRESHED_AT_KEY);
    } catch {
      /* local storage غير متاح */
    }
    window.dispatchEvent(new Event('bravo:currency-changed'));
    return { ok: true, updated };
  })().finally(() => {
    ratesRefreshInFlight = null;
  });
  return ratesRefreshInFlight;
}
