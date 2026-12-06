// ============================================================
// التحكم الكامل في شكل الأرقام في كل البرنامج من الإعدادات
// ============================================================

import { pushLocalSetting } from '@/lib/settings-sync';
import { DEFAULT_CURRENCY_CODE } from './currency-code';
import { getProgramCurrencyCode, refresh as refreshCurrencies } from './currencies';

export type DigitSystem = 'western' | 'arabic';

/** للتوافق مع الاستخدامات القديمة */
export type NumberLocale = 'en-US' | 'ar-EG';

export type DecimalSeparator = '.' | ',' | '٫';
export type ThousandsSeparator = '' | ',' | '.' | ' ' | '٬';

export interface NumberFormatConfig {
  /** شكل الأرقام: غربية 123 أو عربية ١٢٣ */
  digits: DigitSystem;
  /** عدد الخانات العشرية 0 - 4 */
  decimals: number;
  /** فاصل الجزء العشري */
  decimalSeparator: DecimalSeparator;
  /** فاصل آلاف (بدون = نص ملتصق) */
  thousandsSeparator: ThousandsSeparator;
}

export const DEFAULT_NUMBER_FORMAT: NumberFormatConfig = {
  /** الافتراضي في برافو ١: أرقام لاتينية (0-9) — قاعدة واحدة مع باقي منتجات المجموعة،
      وقابل للتغيير من الإعدادات لأرقام عربية-هندية. */
  digits: 'western',
  decimals: 3,
  decimalSeparator: '.',
  thousandsSeparator: ',',
};

const FORMAT_KEY = 'bravo_number_format_v1';
const LEGACY_LOCALE_KEY = 'bravo_number_locale_v2';

let numberFormat: NumberFormatConfig = { ...DEFAULT_NUMBER_FORMAT };

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

function clampDecimals(n: unknown): number {
  const num = Math.round(Number(n));
  if (!Number.isFinite(num)) return DEFAULT_NUMBER_FORMAT.decimals;
  return Math.min(4, Math.max(0, num));
}

function sanitize(input: Partial<NumberFormatConfig>): NumberFormatConfig {
  const cfg: NumberFormatConfig = { ...DEFAULT_NUMBER_FORMAT };
  if (input.digits === 'arabic' || input.digits === 'western') cfg.digits = input.digits;
  if (input.decimals !== undefined) cfg.decimals = clampDecimals(input.decimals);
  if (['.', ',', '٫'].includes(input.decimalSeparator as string)) {
    cfg.decimalSeparator = input.decimalSeparator as DecimalSeparator;
  }
  if (['', ',', '.', ' ', '٬'].includes(input.thousandsSeparator as string)) {
    cfg.thousandsSeparator = input.thousandsSeparator as ThousandsSeparator;
  }
  // منع تكرار نفس الفاصل للكسور والآلاف حتى لا يلتبس الرقم
  if (cfg.thousandsSeparator && cfg.thousandsSeparator === cfg.decimalSeparator) {
    cfg.thousandsSeparator = DEFAULT_NUMBER_FORMAT.thousandsSeparator;
  }
  return cfg;
}

export function getNumberFormat(): NumberFormatConfig {
  return numberFormat;
}

/** يحدّث جزئياً ويحفظ ويعيد الإعدادات الكاملة بعد التطهير */
export function setNumberFormat(partial: Partial<NumberFormatConfig>): NumberFormatConfig {
  numberFormat = sanitize({ ...numberFormat, ...partial });
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(FORMAT_KEY, JSON.stringify(numberFormat));
      pushLocalSetting(FORMAT_KEY);
    } catch {
      /* تجاهل أخطاء التخزين */
    }
  }
  return numberFormat;
}

export function initNumberFormat(): void {
  if (typeof window === 'undefined') return;
  try {
    const saved = localStorage.getItem(FORMAT_KEY);
    if (saved) {
      numberFormat = sanitize(JSON.parse(saved));
      return;
    }
    // ترحيل الإعداد القديم إن وجد
    const legacy = localStorage.getItem(LEGACY_LOCALE_KEY);
    /* الترحيل القديم كان بيحوّل مستخدمي ar-EG لأرقام عربية-هندية تلقائياً.
       اتشال عشان الافتراضي اللاتيني يمشي على كل المستخدمين. */
    void legacy;
  } catch {
    numberFormat = { ...DEFAULT_NUMBER_FORMAT };
  }
}

/**
 * يحوّل النص المدخل من المستخدم إلى رقم وفق إعدادات البرنامج:
 * - يقبل الأرقام العربية ٠-٩ والغربية 0-9
 * - يفهم فاصل الآلاف وفاصل الكسور وفق الإعدادات الحالية
 * - يتعامل مع بدائل الفواصل الشائعة (الفاصلة/النقطة/٬/٫)
 */
export function parseLocalizedNumber(input: string | number): number {
  if (typeof input === 'number') return Number.isFinite(input) ? input : NaN;
  let s = String(input ?? '').trim();
  if (!s) return NaN;

  let neg = false;
  if (s.startsWith('-') || s.startsWith('−')) {
    neg = true;
    s = s.slice(1).trim();
  }
  // توحيد الأرقام العربية إلى غربية للتحويل
  s = s.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660));

  const dec = numberFormat.decimalSeparator;
  const thou = numberFormat.thousandsSeparator;

  // وحّد فواصل الكسور المقبولة (المضبوطة +٫) إلى وسيط داخلي قبل إزالة
  // فواصل الآلاف؛ الوسيط يُحوَّل إلى "." بعدها لأن "." قد تكون فاصل آلاف.
  const DECIMAL_TOKEN = '\u0001';
  for (const sep of Array.from(new Set([dec, '٫']))) {
    s = s.split(sep).join(DECIMAL_TOKEN);
  }

  // فواصل الآلاف: المضبوطة plus البدائل الشائعة، باستثناء فاصل الكسور.
  const thousands = new Set(['٬', ' ', thou].filter(Boolean) as string[]);
  thousands.delete(dec);
  thousands.delete('٫');
  for (const sep of thousands) s = s.split(sep).join('');

  s = s.split(DECIMAL_TOKEN).join('.');
  s = s.replace(/[^0-9.-]/g, '');
  const num = parseFloat(s);
  if (!Number.isFinite(num)) return NaN;
  return neg ? -num : num;
}

// ---- التوافق مع الواجهات القديمة ----

export function getNumberLocale(): NumberLocale {
  return numberFormat.digits === 'arabic' ? 'ar-EG' : 'en-US';
}

export function setNumberLocale(locale: NumberLocale): void {
  setNumberFormat({ digits: locale === 'ar-EG' ? 'arabic' : 'western' });
}

export function initNumberLocale(): void {
  initNumberFormat();
}

// ---- التحويل الفعلي ----

function groupThousands(intPart: string, sep: string): string {
  if (!sep) return intPart;
  return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
}

function toArabicDigits(s: string): string {
  return s.replace(/[0-9]/g, (d) => ARABIC_DIGITS[Number(d)]);
}

/**
 * ينسق رقماً حسب إعدادات البرنامج.
 * إذا مُرر عدد خانات صريح فهو يتجاوز الإعداد العام (يُستخدم للأعداد الصحيحة مثل عدادات البطاقات)
 */
export function formatNumber(num: number | string, decimals?: number): string {
  const n = typeof num === 'string' ? parseFloat(num.replace(/,/g, '')) : num;
  const value = Number.isFinite(n) ? n : 0;
  // عدد صحيح بدون عدد خانات صريح (عدادات: كتب، فواتير...) يُعرض بلا كسور؛ الإعداد العام للخانات يسري على الأعداد الكسرية.
  const places = decimals !== undefined ? clampDecimals(decimals) : Number.isInteger(value) ? 0 : numberFormat.decimals;

  const fixed = Math.abs(value).toFixed(places);
  const [intPartRaw, fracPart] = fixed.split('.');
  let out = groupThousands(intPartRaw, numberFormat.thousandsSeparator);
  if (fracPart !== undefined) out += numberFormat.decimalSeparator + fracPart;
  if (value < 0) out = '-' + out;
  if (numberFormat.digits === 'arabic') out = toArabicDigits(out);
  return out;
}

/**
 * يطبّع نص رقم مكتوب داخل حقل إدخال إلى صيغة خام موحّدة:
 * أرقام غربية، فاصلة عشرية "."، وبدون فواصل آلاف.
 * الهدف إن الحقل يعرض 1.000.000 بينما القيمة اللي بتتحفظ تفضل 1000000.
 */
export function normalizeNumberInput(input: string | number): string {
  const cfg = numberFormat;
  let s = String(input ?? '').trim();
  if (!s) return '';

  let negative = false;
  if (s.startsWith('-') || s.startsWith('−')) {
    negative = true;
    s = s.slice(1).trim();
  }

  s = s.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660));
  if (cfg.thousandsSeparator) s = s.split(cfg.thousandsSeparator).join('');
  if (cfg.decimalSeparator !== '.') s = s.split(cfg.decimalSeparator).join('.');
  /* فواصل أخرى شائعة قد تأتي من نسخ/لصق */
  s = s.split('٬').join('').split(',').join('');
  s = s.split('٫').join('.');
  s = s.replace(/[^0-9.]/g, '');

  const firstDot = s.indexOf('.');
  if (firstDot !== -1) {
    s = s.slice(0, firstDot + 1) + s.slice(firstDot + 1).replace(/\./g, '');
  }
  if (!s) return negative ? '-' : '';
  s = s.replace(/^0+(?=\d)/, '');
  return negative ? `-${s}` : s;
}

/**
 * شكل الرقم أثناء الكتابة: يجمّع الآلاف فورًا (1.000.000) ويحافظ على
 * الكسور اللي بيكتبها المستخدم بدل ما يقرّبها أو يشيل أصفارها.
 */
export function formatNumberInput(input: string | number): string {
  const raw = normalizeNumberInput(input);
  if (!raw || raw === '-' || raw === '.') return raw;

  const negative = raw.startsWith('-');
  const unsigned = negative ? raw.slice(1) : raw;
  const dot = unsigned.indexOf('.');
  const intPartRaw = dot >= 0 ? unsigned.slice(0, dot) : unsigned;
  const fracPart = dot >= 0 ? unsigned.slice(dot + 1) : '';

  const intPart = groupThousands(intPartRaw || '0', numberFormat.thousandsSeparator);
  let out = `${negative ? '-' : ''}${intPart}`;
  if (dot >= 0) out += numberFormat.decimalSeparator + fracPart;
  if (numberFormat.digits === 'arabic') out = toArabicDigits(out);
  return out;
}

/**
 * يُنسّق الأوزان (كيلو/جرامات):
 * - إذا كان الوزن كيلو صحيحًا (بلا جرامات) يُعرض عددًا صحيحًا مثل 60.
 * - وإذا كانت هناك قيمة كسرية (جرامات) تُعرض بـ 3 خانات مع الأصفار، مثل 15.650.
 */
export function formatWeight(num: number | string, decimals?: number): string {
  const n = typeof num === 'string' ? parseFloat(num.replace(/,/g, '')) : num;
  const value = Number.isFinite(n) ? n : 0;
  const places = Math.max(3, decimals !== undefined ? clampDecimals(decimals) : numberFormat.decimals);

  const isWholeKilo = Number.isInteger(value);
  if (isWholeKilo) {
    return formatNumber(value, 0);
  }

  const negative = value < 0;
  const av = Math.abs(value);
  const [intPartRaw, fracPart] = av.toFixed(places).split('.');
  const intPart = groupThousands(intPartRaw, numberFormat.thousandsSeparator);
  let out = intPart + numberFormat.decimalSeparator + fracPart;
  if (negative) out = '-' + out;
  if (numberFormat.digits === 'arabic') out = toArabicDigits(out);
  return out;
}

const CURRENCY_NAMES: Record<string, string> = {
  [DEFAULT_CURRENCY_CODE]: 'جنيه',
  SAR: 'ريال',
  AED: 'درهم',
  USD: 'دولار',
  EUR: 'يورو',
};

let currencyCache: { at: number; code: string; name: string; symbol: string } | null = null;

/**
 * عملة البرنامج من قسم العملات (رمز + اسم) مع تخزين مؤقت ٣٠٠ مللي ثانية
 * حتى لا تُقرأ localStorage مع كل مبلغ في الجداول الكبيرة.
 */
export function programCurrencyInfo(code?: string): { code: string; name: string; symbol: string } {
  const target = (code || getProgramCurrencyCode() || DEFAULT_CURRENCY_CODE).toUpperCase();
  const now = Date.now();
  if (currencyCache && currencyCache.code === target && now - currencyCache.at < 300) return currencyCache;

  let name = '';
  let symbol = '';
  try {
    const list = refreshCurrencies() || [];
    const found =
      list.find((c: { code?: string }) => (c.code || '').toUpperCase() === target) ||
      list.find((c: { isDefault?: boolean }) => c.isDefault) ||
      list[0];
    if (found) {
      name = (found.name && (typeof found.name === 'string' ? found.name : found.name.ar)) || '';
      symbol = found.symbol || '';
    }
  } catch {
    /* تجاهل — نبقى على الكود */
  }
  if (!name) name = CURRENCY_NAMES[target] || target;
  if (!symbol) symbol = name;
  currencyCache = { at: now, code: target, name, symbol };
  return currencyCache;
}

/** اسم العملة: المحفوظ في قسم العملات أولاً ثم الاسم الثابت ثم الكود */
export function getProgramCurrencyName(): string {
  return programCurrencyInfo().name;
}

/** رمز العملة المحفوظ في قسم العملات — هو المستخدم في كل شاشات البرنامج */
export function getProgramCurrencySymbol(): string {
  return programCurrencyInfo().symbol;
}

/**
 * خانات العرض النظيفة للمبالغ: الأرقام الصحيحة بلا كسر، والكسور بمنزلتين بالكتير،
 * والمبالغ الدقيقة جدًا بمنزلة إضافية عشان ما تظهرش «0.00» أو «13,500.000».
 * الإعداد العام للبرنامج (3 منازل) يفضل كما هو للحقول/Historical data.
 */
export function leanDecimals(amount: number): number {
  const value = Number.isFinite(amount) ? amount : 0;
  if (value === 0) return 0;
  const frac = String(Math.abs(value)).split('.')[1];
  if (!frac) return 0;
  const decimals = Math.min(2, frac.length);
  /* لو التقريب لأقرب منزلتين بيقتل القيمة الصغيرة، نزود منزلة واحدة */
  if (Math.abs(value) < Math.pow(10, -decimals) / 2) return Math.min(6, Math.max(3, frac.length));
  return decimals;
}

export function formatCurrency(amount: number | string, currency?: string): string {
  const num = typeof amount === 'string' ? parseFloat(String(amount).replace(/,/g, '')) : amount;
  const value = Number.isFinite(num) ? num : 0;
  return `${formatNumber(value, leanDecimals(value))} ${programCurrencyInfo(currency).symbol}`;
}

/**
 * يحوّل الأرقام داخل أي نص حسب الإعدادات (مثلاً RM-001 → RM-٠٠١ عند عربي)
 * لا يُغيّر أحرف عربية/إنجليزية — فقط الأرقام 0-9
 */
export function formatDigits(text: string): string {
  if (!text) return text;
  if (numberFormat.digits === 'arabic') {
    return toArabicDigits(text);
  }
  // غربي: حوّل أي أرقام عربية (٠-٩) إلى غربية
  return text.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}
