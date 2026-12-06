/**
 * ============================================================
 *  النظام المركزي الموحّد للعرض — أرقام / عملات / وحدات قياس
 * ============================================================
 * القاعدة الصارمة في كل البرنامج:
 *  - كل رقم يمر عبر formatNumber (أرقام عربية/غربية + فاصلة عشرية + فاصل آلاف + عدد الخانات) من الإعدادات.
 *  - كل مبلغ يمر عبر formatMoney (رقم + رمز عملة البرنامج من قسم العملات) — لا يوجد نص عملة مكتوب يدوياً.
 *  - كل وحدة قياس تُعرض برمزها كما هو محفوظ في قسم وحدات القياس — لا يوجد خريطة وحدات مكتوبة يدوياً.
 *  - يُمنع منعاً باتاً استخدام toFixed / toLocaleString / toLocaleDateString داخل العرض.
 *  كل صفحة وكل قسم يستورد من هنا فقط.
 * ============================================================
 */
import { pushLocalSetting } from '@/lib/settings-sync';
import { formatDigits, formatNumber, getNumberFormat, leanDecimals, parseLocalizedNumber, programCurrencyInfo } from './number-format';
import type { CurrencyOption } from './currencies';
import { getUnits as getMeasurementUnits, type MeasurementUnit } from './measurement-units';
import { DEFAULT_UNITS as FALLBACK_DB_UNITS } from './units';

export {
  formatNumber,
  formatDigits,
  formatWeight,
  parseLocalizedNumber,
  getNumberFormat,
  type NumberFormatConfig,
  type DigitSystem,
  type DecimalSeparator,
  type ThousandsSeparator,
} from './number-format';

/** عملة البرنامج الافتراضية — مصدرها الوحيد src/lib/currencies.ts */
export { DEFAULT_CURRENCY_CODE } from './currencies';
export type { CurrencyOption, MeasurementUnit };

/* ------------------------------------------------------------------ */
/*  العملة                                                              */
/* ------------------------------------------------------------------ */

/** رمز العملة المستخدم في كل البرنامج (مثال: ج.م / $ / €) */
export function currencySymbol(code?: string): string {
  return programCurrencyInfo(code).symbol;
}

/** اسم العملة (مثال: جنيه / دولار) — للتلميحات والعناوين فقط */
export function currencyName(code?: string): string {
  return programCurrencyInfo(code).name;
}

export interface MoneyOptions {
  decimals?: number;
  code?: string;
  /** true = اسم العملة بدل الرمز (للعناوين والتلميحات) */
  longName?: boolean;
  /** true = بدون رمز العملة (لحقول الإدخال) */
  bare?: boolean;
}

/** المبلغ الكامل: رقم بإعدادات البرنامج + رمز العملة — الشكل الرسمي الموحد */
export function formatMoney(amount: number | string | null | undefined, opts: MoneyOptions = {}): string {
  const n = typeof amount === 'number' ? amount : parseLocalizedNumber(amount ?? 0);
  const value = Number.isFinite(n) ? n : 0;
  const num = formatNumber(value, opts.decimals);
  if (opts.bare) return num;
  return `${num} ${opts.longName ? currencyName(opts.code) : currencySymbol(opts.code)}`;
}

/** مبلغ نظيف للبطاقات والمؤشرات: الأرقام الصحيحة بلا كسر، والكسور بمنزلتين بالكتير.
 *  بيفادّي شكل «13,500.000 ج.م» التقيل اللي بيطلع من الإعداد العام (3 منازل)،
 *  مع احترام إعدادات البرنامج للفواصل ونظام الأرقام ورمز العملة. */
export function formatMoneyLean(amount: number | string | null | undefined, opts: MoneyOptions = {}): string {
  if (opts.decimals !== undefined) return formatMoney(amount, opts);
  const n = typeof amount === 'number' ? amount : parseLocalizedNumber(amount ?? 0);
  const value = Number.isFinite(n) ? n : 0;
  return formatMoney(value, { ...opts, decimals: leanDecimals(value) });
}

/** نفس النظام المركزي — يبقى للتوافق مع كل الاستدعاءات القديمة */
export function formatCurrency(amount: number | string, code?: string): string {
  const n = typeof amount === 'string' ? parseLocalizedNumber(amount) : amount;
  const value = Number.isFinite(n) ? n : 0;
  return `${formatNumber(value, leanDecimals(value))} ${currencySymbol(code)}`;
}

/** نسبة مئوية: رقم بإعدادات البرنامج + علامة % — بلا أصفار زايدة (.000) */
export function formatPercent(value: number | string | null | undefined, decimals?: number): string {
  const n = typeof value === 'number' ? value : parseLocalizedNumber(value ?? 0);
  const safe = Number.isFinite(n) ? n : 0;
  return `${formatNumber(safe, decimals ?? leanDecimals(safe))}%`;
}

/* ------------------------------------------------------------------ */
/*  أرقام الإرسال إلى الخادم (إنجليزية ASCII دائماً — لا تتأثر بإعدادات العرض) */
/* ------------------------------------------------------------------ */

/** رقم إنجليزي ASCII بصيغة ثابتة يُرسل للـ API أو يُكتب في ملف Excel */
export function toApiNumber(value: number | string | null | undefined, decimals = 2): string {
  const n = typeof value === 'number' ? value : parseLocalizedNumber(value ?? 0);
  const v = Number.isFinite(n) ? n : 0;
  return Math.abs(v)
    .toFixed(decimals)
    .replace(/^/, v < 0 ? '-' : '');
}

/* ------------------------------------------------------------------ */
/*  صيغة التاريخ: إعداد واحد bravo_date_format_v1 = dmy | ymd | long      */
/* ------------------------------------------------------------------ */

export type DateFormatId = 'dmy' | 'ymd' | 'long';
export const DATE_FORMAT_KEY = 'bravo_date_format_v1';
export const DATE_FORMAT_EVENT = 'bravo:format-changed';

export function getDateFormat(): DateFormatId {
  try {
    if (typeof window === 'undefined') return 'dmy';
    const v = window.localStorage.getItem(DATE_FORMAT_KEY);
    return v === 'ymd' || v === 'long' ? v : 'dmy';
  } catch {
    return 'dmy';
  }
}

/** يحفظ الصيغة ويُبلّغ SettingsProvider ليعيد رسم الصفحات */
export function setDateFormat(id: DateFormatId): void {
  try {
    window.localStorage.setItem(DATE_FORMAT_KEY, id);
    pushLocalSetting(DATE_FORMAT_KEY);
    window.dispatchEvent(new Event(DATE_FORMAT_EVENT));
  } catch {
    /* التخزين غير متاح */
  }
}

const pad2 = (n: number) => String(n).padStart(2, '0');

function toDate(value: Date | string | number | null | undefined): Date | null {
  if (value === null || value === undefined || value === '') return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function datePart(d: Date): string {
  const fmt = getDateFormat();
  if (fmt === 'ymd') return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  if (fmt === 'long') {
    return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { year: 'numeric', month: 'long', day: 'numeric' }).format(d);
  }
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/** التاريخ فقط حسب صيغة الإعدادات (الافتراضي DD/MM/YYYY) مع أرقام الإعدادات */
export function formatDate(value: Date | string | number | null | undefined): string {
  const d = toDate(value);
  return d ? formatDigits(datePart(d)) : '—';
}

/** الوقت فقط HH:mm مع أرقام الإعدادات */
export function formatTime(value: Date | string | number | null | undefined): string {
  const d = toDate(value);
  return d ? formatDigits(`${pad2(d.getHours())}:${pad2(d.getMinutes())}`) : '—';
}

/** التاريخ والوقت بصيغة موحّدة مع أرقام الإعدادات */
export function formatDateTime(value: Date | string | number | null | undefined): string {
  const d = toDate(value);
  return d ? formatDigits(`${datePart(d)} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`) : '—';
}

/* ------------------------------------------------------------------ */
/*  وحدات القياس                                                        */
/* ------------------------------------------------------------------ */

let unitCache: { at: number; list: MeasurementUnit[] } | null = null;

function measurementUnitList(): MeasurementUnit[] {
  const now = Date.now();
  if (unitCache && now - unitCache.at < 300) return unitCache.list;
  let list: MeasurementUnit[] = [];
  try {
    list = getMeasurementUnits() || [];
  } catch {
    list = [];
  }
  unitCache = { at: now, list };
  return list;
}

function normalizeUnitKey(v: string): string {
  return v.trim().toLowerCase().replace(/\s+/g, ' ').replace(/[ىي]/g, 'ي').replace(/ة/g, 'ه');
}

type UnitInfo = { symbol: string; name: string; category?: string; unitType?: string };

/** يبحث عن وحدة بالـ id أو الرمز أو الاسم في كل مصادر الوحدات (إعدادات + قاعدة البيانات) */
function findUnit(unit?: string | null): UnitInfo | null {
  if (!unit) return null;
  const key = normalizeUnitKey(String(unit));
  if (!key) return null;

  for (const u of measurementUnitList()) {
    if (normalizeUnitKey(u.id) === key || normalizeUnitKey(u.symbol) === key || normalizeUnitKey(u.name) === key) {
      return { symbol: u.symbol, name: u.name, category: u.category, unitType: u.category };
    }
  }
  for (const u of FALLBACK_DB_UNITS) {
    if (normalizeUnitKey(u.id) === key || normalizeUnitKey(u.symbol) === key || normalizeUnitKey(u.name) === key) {
      return { symbol: u.symbol, name: u.name };
    }
  }
  return null;
}

/** رمز وحدة القياس كما هو في الإعدادات — هذا ما يُعرض في كل صفحات البرنامج */
export function unitSymbol(unit?: string | null): string {
  const found = findUnit(unit);
  if (found?.symbol) return found.symbol;
  const raw = String(unit ?? '').trim();
  return raw || '';
}

/** الكمية: رقم بإعدادات البرنامج + رمز الوحدة */
export function formatQty(value: number | string | null | undefined, unit?: string | null, decimals?: number): string {
  const n = typeof value === 'number' ? value : parseLocalizedNumber(value ?? 0);
  const num = formatNumber(Number.isFinite(n) ? n : 0, decimals);
  const sym = unitSymbol(unit);
  return sym ? `${num} ${sym}` : num;
}
