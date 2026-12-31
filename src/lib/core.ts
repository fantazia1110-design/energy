'use client';
import type { BarcodeType } from '@/server';
/* ═══ core المركزي — ملفات مدموجة في core.ts (بانر باسم كل ملف أصلي). ═══ */

import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { SECTIONS, type SectionId } from '@/settings';
import { BCD_COLORS, CST_COLORS, DEFAULT_COLORS, DEFAULT_MODULES, DT_COLORS, type DesignColors, type ModuleOverride, QS_COLORS, THEME_PALETTES, VC_COLORS } from '@/design/palette/screens/core';
import { P } from '@/design/palette/shared';
import type { UiPolicy, EngineId, SettingState, SettingSpec, ThemePreset, UiLanguage, FontOption } from '@/design/system';
import { roundTo as roundTo__round } from '@/domain/costing/rounding';

export const DEFAULT_CURRENCY_CODE = 'EGP';
export { THEME_PALETTES } from '@/design/palette/screens/core';
export type { ThemePalette } from '@/design/palette/screens/core';
/* ═════════ src/lib/api-section.ts (مدمج) ═════════ */
/** القيم المسموحة لعمود section في قاعدة البيانات */
export const SECTION_VALUES: readonly SectionId[] = ['detergents'];

/** يحقن قيمة section قادمة من query parameter أو body ويعيد null إن كانت غير صالحة */
export function parseSectionValue(value: unknown): SectionId | null {
  if (typeof value !== 'string') return null;
  return (SECTION_VALUES as readonly string[]).includes(value) ? (value as SectionId) : null;
}

/**
 * حارس القسم لصفحات/نقاط التفاصيل: القسم المطلوب يأتي من ?section= صراحةً،
 * وإلا من مسار الصفحة التي أطلقت الطلب (Referer: /detergents/...).
 * بلا قسم مطلوب (صفحة عامة/إعدادات) لا حارس — كما كان.
 */
export function requestedSection(request: { nextUrl?: URL; url?: string; headers: Headers }): SectionId | null {
  try {
    const url = request.nextUrl ?? (request.url ? new URL(request.url) : null);
    const explicit = parseSectionValue(url?.searchParams.get('section'));
    if (explicit) return explicit;
    if (url?.searchParams.get('section')) return null; // غير صالح: يعالجه invalidSectionParam
  } catch { /* أكمل للـ Referer */ }
  try {
    const referer = request.headers.get('referer');
    if (!referer) return null;
    const first = new URL(referer).pathname.split('/').filter(Boolean)[0];
    return parseSectionValue(first);
  } catch {
    return null;
  }
}

/** ?section= مكتوب بقيمة غير صالحة — لا يعني «كل الأقسام». */
export function invalidSectionParam(request: { nextUrl?: URL; url?: string }): boolean {
  try {
    const url = request.nextUrl ?? (request.url ? new URL(request.url) : null);
    const raw = url?.searchParams.get('section');
    return !!raw && !parseSectionValue(raw);
  } catch {
    return false;
  }
}

/**
 * true لو السجل من قسم آخر غير المطلوب — يُخفى كأنه غير موجود (404).
 * سجل بلا قسم (مشترك/قديم) يظهر في كل قسم، فلا يُحجب.
 */
export function sectionGuardFails(
  recordSection: string | null | undefined,
  wanted: SectionId | null,
): boolean {
  return !!wanted && !!recordSection && recordSection !== wanted;
}

/** true لو التعديل يحاول نقل السجل لقسم آخر (قسم السجل ثابت لا يتحرك). */
export function isSectionMove(
  recordSection: string | null | undefined,
  bodySection: unknown,
): boolean {
  if (bodySection === undefined) return false;
  if (!recordSection) return false; // سجل مشترك بلا قسم: الإسناد ليس نقلًا من قسم آخر
  const next = parseSectionValue(bodySection);
  if (!next) return true; // مسح القسم أو قيمة غير صالحة = نقل لخارج القسم
  return next !== recordSection;
}

export const SECTION_MOVE_ERROR = 'لا يمكن نقل السجل إلى قسم آخر — قسم السجل ثابت';

/* ═════════ src/lib/download-file.ts (مدمج) ═════════ */
/**
 * مصدر واحد لآلية تنزيل الملفات في التطبيق:
 * Blob → رابط مؤقت → نقرة على <a> → سحب الرابط.
 * لا تحتوي ملفات الأقسام على أي نسخة يدوية من هذه الخطوات.
 */

export interface DownloadOptions {
  /**
   * مهلة سحب الرابط بالملي ثانية. تُستخدم فقط في المواضع التي كانت تؤجّل
   * السحب أصلاً؛ الباقي يُسحب فوراً كما كان.
   */
  revokeDelayMs?: number;
}

/** ينزّل محتوى Blob باسم ملف ونوع MIME محددين. */
export function downloadBlob(
  content: BlobPart[],
  filename: string,
  mime: string,
  options: DownloadOptions = {}
): void {
  const url = URL.createObjectURL(new Blob(content, { type: mime }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();

  const { revokeDelayMs = 0 } = options;
  if (revokeDelayMs > 0) {
    setTimeout(() => URL.revokeObjectURL(url), revokeDelayMs);
  } else {
    URL.revokeObjectURL(url);
  }
}

/** ينزّل نصاً (CSV/HTML/JSON جاهز) دون إنشاء Blob في موقع الاستدعاء. */
export function downloadText(
  text: string,
  filename: string,
  mime = 'text/plain;charset=utf-8',
  options?: DownloadOptions
): void {
  downloadBlob([text], filename, mime, options);
}

/** ينزّل قيمة قابلة للتسلسل كملف JSON منسّق. */
export function downloadJson(
  value: unknown,
  filename: string,
  options?: DownloadOptions
): void {
  downloadText(JSON.stringify(value, null, 2), filename, 'application/json', options);
}

/* ═════════ src/lib/barcode.ts (مدمج) ═════════ */
/**
 * غلاف عميل لمكتبة JsBarcode (D3) — Code128 / EAN-13.
 * تُستورَد المكتبة ديناميكياً لتجنّب الوصول إلى document/canvas أثناء SSR.
 */




export interface BarcodeRenderOptions {
  width?: number;
  height?: number;
  displayValue?: boolean;
  fontSize?: number;
  margin?: number;
  lineColor?: string;
  background?: string;
}

const DEFAULTS: Required<BarcodeRenderOptions> = {
  width: 2,
  height: 60,
  displayValue: true,
  fontSize: 16,
  margin: 4,
  lineColor: BCD_COLORS.black,
  background: BCD_COLORS.white,
};

function formatForJsBarcode(type: BarcodeType): string {
  return type === 'ean13' ? 'EAN13' : 'CODE128';
}

/** رسم باركود داخل عنصر <svg> موجود */
export async function renderBarcodeSvg(
  element: SVGSVGElement | null,
  value: string,
  type: BarcodeType,
  options: BarcodeRenderOptions = {}
): Promise<void> {
  if (!element) return;
  const JsBarcode = (await import('jsbarcode')).default;
  JsBarcode(element, value, {
    ...DEFAULTS,
    ...options,
    format: formatForJsBarcode(type),
  });
}

/** الحصول على SVG النصي لباركود (للعرض/التصدير) */
export async function barcodeSvgString(
  value: string,
  type: BarcodeType,
  options: BarcodeRenderOptions = {}
): Promise<string> {
  const JsBarcode = (await import('jsbarcode')).default;
  const holder = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  JsBarcode(holder, value, {
    ...DEFAULTS,
    ...options,
    format: formatForJsBarcode(type),
  });
  return new XMLSerializer().serializeToString(holder);
}

/** تنزيل ملف SVG */
export async function downloadBarcodeSvg(
  value: string,
  type: BarcodeType,
  filename: string,
  options: BarcodeRenderOptions = {}
): Promise<void> {
  const svg = await barcodeSvgString(value, type, options);
  downloadBlob(
    [svg],
    filename.endsWith('.svg') ? filename : `${filename}.svg`,
    'image/svg+xml;charset=utf-8'
  );
}

/* ═════════ src/lib/client-csrf.ts (مدمج) ═════════ */
/**
 * مصدر واحد لرمز CSRF في المتصفح.
 * كل عمليات التعديل الحساسة (إعدادات، نسخ احتياطي…) تقرأ الرمز من هنا،
 * فلا يتكرر جلب `/api/auth/csrf` ولا بناء Headers في كل شاشة.
 */
export async function getCsrfToken(): Promise<string | null> {
  try {
    const res = await fetch('/api/auth/csrf', { cache: 'no-store' });
    const json = await res.json().catch(() => null) as { data?: { csrfToken?: string } } | null;
    const token = json?.data?.csrfToken;
    return token ? String(token) : null;
  } catch {
    return null;
  }
}

/**
 * الكتابة الوحيدة في `/api/settings` من المتصفح — المسار المحمي بجلسة + CSRF.
 * يُرجع `null` إذا تعذّر جلب الرمز (لا تُرسل الكتابة أصلاً).
 */
export async function putSetting(
  key: string,
  value: unknown,
  organizationId: string | null = null,
): Promise<Response | null> {
  const csrf = await getCsrfToken();
  if (!csrf) return null;
  return fetch('/api/settings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
    body: JSON.stringify({ key, organizationId, value }),
  });
}

/* ═════════ src/lib/button-scale.ts (مدمج) ═════════ */
/** سلّم الأزرار: القيم الافتراضية = نفس قيم src/design/button-scale.css */
export interface ButtonScale { sm: number; md: number; lg: number; radius: number }
export const DEFAULT_BUTTON_SCALE: ButtonScale = { sm: 36, md: 48, lg: 56, radius: 10 };
export const BUTTON_SCALE_KEY = 'design.button_scale.v1';
const LS_KEY = 'bravo_button_scale_v1';
const LIMITS = { sm: [28, 48], md: [36, 64], lg: [44, 72], radius: [0, 28] } as const;

export function clampScale(v: Partial<ButtonScale> | null | undefined): ButtonScale {
  const out = { ...DEFAULT_BUTTON_SCALE };
  for (const k of ['sm', 'md', 'lg', 'radius'] as const) {
    const n = Number(v?.[k]);
    if (Number.isFinite(n)) out[k] = Math.min(LIMITS[k][1], Math.max(LIMITS[k][0], Math.round(n)));
  }
  return out;
}

/** يكتب المتغيرات على :root — button-scale.css يقرأها فتتغير كل الأزرار */
export function applyButtonScale(s: ButtonScale): void {
  if (typeof document === 'undefined') return;
  const st = document.documentElement.style;
  st.setProperty('--btn-h-sm', `${s.sm}px`);
  st.setProperty('--btn-h-md', `${s.md}px`);
  st.setProperty('--btn-h-lg', `${s.lg}px`);
  st.setProperty('--btn-radius', `${s.radius}px`);
}

export function loadLocalButtonScale(): ButtonScale {
  try { return clampScale(JSON.parse(window.localStorage.getItem(LS_KEY) || 'null')); } catch { return DEFAULT_BUTTON_SCALE; }
}

export async function loadButtonScale(): Promise<ButtonScale> {
  const local = loadLocalButtonScale();
  try {
    const res = await fetch(`/api/settings?key=${BUTTON_SCALE_KEY}`, { cache: 'no-store' });
    if (!res.ok) return local;
    const json = (await res.json()) as { values?: Record<string, unknown> };
    let v = json.values?.[BUTTON_SCALE_KEY];
    if (typeof v === 'string') { try { v = JSON.parse(v); } catch { /* ignore */ } }
    return v && typeof v === 'object' ? clampScale(v as Partial<ButtonScale>) : local;
  } catch { return local; }
}

export async function saveButtonScale(s: ButtonScale): Promise<boolean> {
  try { window.localStorage.setItem(LS_KEY, JSON.stringify(s)); } catch { /* ignore */ }
  const res = await putSetting(BUTTON_SCALE_KEY, s).catch(() => null);
  return !!res?.ok;
}

/** hook يُركَّب مرة واحدة في الـProvider ليُطبَّق السلّم المحفوظ عند فتح البرنامج */

export function useApplyButtonScale(): void {
  useEffect(() => {
    applyButtonScale(loadLocalButtonScale());
    let alive = true;
    void loadButtonScale().then((s) => { if (alive) applyButtonScale(s); });
    return () => { alive = false; };
  }, []);
}

/* ═════════ src/lib/category-store.ts (مدمج) ═════════ */
// مخزن أقسام/فئات التركيبات المحلي (localStorage).
// كل قسم له: اسم + لون أساسي وفاتح + صورة + القسم الرئيسي المرتبط به.
// يسمح بالتحكم الكامل في الأقسام (إضافة/تعديل/حذف) من داخل صفحة إضافة/تعديل التركيبة.

export interface CategoryDef {
  id: string;
  name: string;
  c: string;
  cl: string;
  section: string;
  /** مسار صورة القسم داخل public — اختياري للتوافق مع البيانات القديمة */
  image?: string;
}

const STORAGE_KEY__categorystore = 'bravo_formula_categories_v1';

/** صور الأقسام المتاحة للاختيار (موجودة في public/images/category-filters) */
export const CATEGORY_IMAGE_CHOICES = [
  { name: 'عام', image: '/images/category-filters/formula.svg' },
] as const;

export const DEFAULT_CATEGORY_IMAGE = '/images/category-filters/formula.svg';

/** الصورة المخزّنة أولًا، ثم المطابقة بالاسم (للبيانات القديمة)، ثم صورة عامة. */
export function categoryImage(cat: Pick<CategoryDef, 'name' | 'image'>): string {
  if (cat.image) return cat.image;
  return CATEGORY_IMAGE_CHOICES.find((c) => c.name === cat.name)?.image || DEFAULT_CATEGORY_IMAGE;
}

let seq = 0;
const cid = () => `cat-${++seq}-${Math.floor(Math.random() * 1e6).toString(36)}`;

// الأقسام الافتراضية بنفس الألوان والأشكال الحالية (لكل قسم رئيسي لوحده)
export const seedCategories: CategoryDef[] = [
  // المنظفات
  { id: 'المنظفات', name: 'المنظفات', c: CST_COLORS.blue600, cl: CST_COLORS.blue400, section: 'detergents', image: DEFAULT_CATEGORY_IMAGE },
  { id: 'الصابون', name: 'الصابون', c: CST_COLORS.green600, cl: CST_COLORS.green400, section: 'detergents', image: DEFAULT_CATEGORY_IMAGE },
  { id: 'معطرات الجو', name: 'معطرات الجو', c: CST_COLORS.teal600, cl: CST_COLORS.teal400, section: 'detergents', image: DEFAULT_CATEGORY_IMAGE },
  { id: 'التنظيف العام', name: 'التنظيف العام', c: CST_COLORS.sky600, cl: CST_COLORS.sky400, section: 'detergents', image: DEFAULT_CATEGORY_IMAGE },
];

export function loadCategories(): CategoryDef[] {
  if (typeof window === 'undefined') return seedCategories;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY__categorystore);
    if (raw) {
      const parsed = JSON.parse(raw) as CategoryDef[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    /* ignore */
  }
  window.localStorage.setItem(STORAGE_KEY__categorystore, JSON.stringify(seedCategories));
  return seedCategories;
}

/** مفتاح الحفظ المركزي في قاعدة البيانات (جدول settings). localStorage بقى نسخة سريعة فقط. */
export const FORMULA_CATEGORIES_SETTING_KEY = 'formula.categories';

let version = 0;
const listeners = new Set<() => void>();
let hydrated = false;
const bump = () => {
  version += 1;
  listeners.forEach((l) => l());
};

function writeLocal(list: CategoryDef[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY__categorystore, JSON.stringify(list));
  } catch {
    /* ignore */
  }
}

function pushToServer(list: CategoryDef[]) {
  void putSetting(FORMULA_CATEGORIES_SETTING_KEY, list)
    .then((res) => {
      if (!res || !res.ok) console.warn('تعذر حفظ أقسام التركيبات على الخادم (سجّل الدخول)');
    })
    .catch(() => undefined);
}

export function saveCategories(list: CategoryDef[]) {
  if (typeof window === 'undefined') return;
  writeLocal(list);
  pushToServer(list);
  bump();
}

/** يجلب الأقسام من الخادم مرة واحدة: لو موجودة تحل محل المحلي، ولو غير موجودة وفي المحلي تعديلات تُرفع (ترحيل). */
function hydrateOnce() {
  if (hydrated || typeof window === 'undefined') return;
  hydrated = true;
  void fetch(`/api/settings?key=${FORMULA_CATEGORIES_SETTING_KEY}`, { cache: 'no-store' })
    .then((r) => r.json())
    .then((j: { values?: Record<string, unknown> }) => {
      const remote = j?.values?.[FORMULA_CATEGORIES_SETTING_KEY];
      const local = loadCategories();
      if (Array.isArray(remote) && remote.length > 0) {
        if (JSON.stringify(remote) !== JSON.stringify(local)) {
          writeLocal(remote as CategoryDef[]);
          bump();
        }
      } else if (JSON.stringify(local) !== JSON.stringify(seedCategories)) {
        pushToServer(local);
      }
    })
    .catch(() => undefined);
}

/** hook: يعيد رقم نسخة يتغير لما تتغير الأقسام (حفظ أو وصول بيانات الخادم) فتعيد الشاشات الحساب. */
export function useCategoriesVersion(): number {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      hydrateOnce();
      return () => {
        listeners.delete(cb);
      };
    },
    () => version,
    () => 0,
  );
}

export function categoriesForSection(section: string): CategoryDef[] {
  return loadCategories().filter((c) => c.section === section);
}

export function getCategory(id: string): CategoryDef | undefined {
  return loadCategories().find((c) => c.id === id);
}

export function upsertCategory(cat: CategoryDef): CategoryDef[] {
  const list = loadCategories();
  const idx = list.findIndex((c) => c.id === cat.id);
  if (idx >= 0) {
    list[idx] = cat;
  } else {
    list.push({ ...cat, id: cat.id || cid() });
  }
  saveCategories(list);
  return list;
}

export function deleteCategory(id: string): CategoryDef[] {
  const list = loadCategories().filter((c) => c.id !== id);
  saveCategories(list);
  return list;
}

/* ═════════ src/lib/decimal.ts (مدمج) ═════════ */
/**
 * حساب عشري آمن للمال والكميات الكيميائية.
 * القيمة العشرية تُخزَّن كعدد صحيح مضروب في 10^6 (bigint) — بلا أخطاء الفاصلة العائمة.
 *
 * الاستخدام:
 *   const q = mul(batchSize, div(percentage, dec(100)));
 *   toFixed(q, 4) // نص جاهز لقاعدة البيانات
 */

export const DECIMAL_SCALE = 6;
const FACTOR = 10n ** BigInt(DECIMAL_SCALE);

export type Dec = bigint;

function abs(n: bigint): bigint {
  return n < 0n ? -n : n;
}

/** قسمة صحيحة بتقريب نصف بعيداً عن الصفر */
function divRound(n: bigint, d: bigint): bigint {
  if (d === 0n) throw new Error('القسمة على صفر غير مسموحة');
  const negative = n < 0n !== d < 0n;
  const a = abs(n);
  const b = abs(d);
  let q = a / b;
  const r = a % b;
  if (r * 2n >= b) q += 1n;
  return negative ? -q : q;
}

/** يحوّل قيمة (نص/رقم) إلى عدد عشري آمن. القيم غير الصالحة = صفر. */
export function dec(value: Dec | string | number | null | undefined): Dec {
  if (value === null || value === undefined || value === '') return 0n;
  if (typeof value === 'bigint') return value;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return 0n;
    value = value.toString();
  }
  let raw = String(value).trim();
  if (!raw) return 0n;
  // إزالة الفواصل الألفية والمسافات
  raw = raw.replace(/[,\s\u066c]/g, '');
  // الأرقام العربية إلى لاتينية
  raw = raw.replace(/[\u0660-\u0669]/g, (ch) => String(ch.charCodeAt(0) - 0x0660));
  let negative = false;
  if (raw.startsWith('-')) {
    negative = true;
    raw = raw.slice(1);
  } else if (raw.startsWith('+')) {
    raw = raw.slice(1);
  }
  // دعم الصيغة الأسية البسيطة (1e-3)
  const expMatch = raw.match(/^(\d*)(?:\.(\d*))?[eE]([+-]?\d+)$/);
  if (expMatch) {
    const intPart = expMatch[1] || '0';
    const fracPart = expMatch[2] || '';
    const exp = parseInt(expMatch[3], 10);
    raw = `${intPart}${fracPart}`;
    const pointAt = intPart.length + exp;
    if (pointAt <= 0) raw = `0.${'0'.repeat(-pointAt)}${raw}`;
    else if (pointAt >= raw.length) raw = `${raw}${'0'.repeat(pointAt - raw.length)}`;
    else raw = `${raw.slice(0, pointAt)}.${raw.slice(pointAt)}`;
  }
  if (!/^\d*(\.\d*)?$/.test(raw)) return 0n;
  const [intPartRaw = '0', fracRaw = ''] = raw.split('.');
  const intPart = intPartRaw.replace(/^0+(?=\d)/, '') || '0';
  const fracPadded = (fracRaw + '0'.repeat(DECIMAL_SCALE)).slice(0, DECIMAL_SCALE);
  const extraDigit = fracRaw.length > DECIMAL_SCALE ? Number(fracRaw[DECIMAL_SCALE]) : 0;
  let result = BigInt(intPart) * FACTOR + BigInt(fracPadded || '0');
  if (extraDigit >= 5) result += 1n;
  return negative ? -result : result;
}

export function add(...values: Array<Dec | string | number | null | undefined>): Dec {
  return values.reduce<bigint>((sum, v) => sum + (typeof v === 'bigint' ? v : dec(v)), 0n);
}

export function sub(a: Dec | string | number, b: Dec | string | number): Dec {
  return dec(a) - dec(b);
}

export function mul(a: Dec | string | number, b: Dec | string | number): Dec {
  return divRound(dec(a) * dec(b), FACTOR);
}

export function div(a: Dec | string | number, b: Dec | string | number): Dec {
  return divRound(dec(a) * FACTOR, dec(b));
}

/**
 * يحسب value × (multiply...) ÷ (divide...) بتقريب واحد فقط،
 * لتجنّب تراكم خطأ التقريب في التحويلات المتسلسلة.
 */
export function scaleDec(
  value: Dec | string | number,
  multiply: Array<Dec | string | number> = [],
  divide: Array<Dec | string | number> = []
): Dec {
  const m = multiply.length;
  const d = divide.length;
  let numerator = dec(value);
  for (const factor of multiply) numerator *= dec(factor);
  let denominator = 1n;
  for (const factor of divide) denominator *= dec(factor);
  const exponent = m - d;
  if (exponent >= 0) denominator *= FACTOR ** BigInt(exponent);
  else numerator *= FACTOR ** BigInt(-exponent);
  return divRound(numerator, denominator);
}

/** نسبة من مبلغ: amount × percent ÷ 100 */
export function percentOf(amount: Dec | string | number, percent: Dec | string | number): Dec {
  return scaleDec(amount, [percent], [100]);
}

export function neg(a: Dec | string | number): Dec {
  return -dec(a);
}

export function absDec(a: Dec | string | number): Dec {
  return abs(dec(a));
}

export function cmp(a: Dec | string | number, b: Dec | string | number): number {
  const x = dec(a);
  const y = dec(b);
  return x === y ? 0 : x > y ? 1 : -1;
}

export const gt = (a: Dec | string | number, b: Dec | string | number) => cmp(a, b) > 0;
export const gte = (a: Dec | string | number, b: Dec | string | number) => cmp(a, b) >= 0;
export const lt = (a: Dec | string | number, b: Dec | string | number) => cmp(a, b) < 0;
export const lte = (a: Dec | string | number, b: Dec | string | number) => cmp(a, b) <= 0;
export const isZero = (a: Dec | string | number) => dec(a) === 0n;
export const minDec = (a: Dec | string | number, b: Dec | string | number) => (lt(a, b) ? dec(a) : dec(b));

/** تقريب لعدد خانات عشرية محدد (نصف بعيداً عن الصفر) */
export function roundTo(value: Dec | string | number, decimals = 2): Dec {
  const d = Math.max(0, Math.min(DECIMAL_SCALE, Math.trunc(decimals)));
  const factor = 10n ** BigInt(DECIMAL_SCALE - d);
  return divRound(dec(value), factor) * factor;
}

/** نص ثابت لعدد الخانات — جاهز لحقول numeric في PostgreSQL */
export function toFixed(value: Dec | string | number, decimals = 6): string {
  const d = Math.max(0, Math.min(DECIMAL_SCALE, Math.trunc(decimals)));
  const rounded = roundTo(value, d);
  const negative = rounded < 0n;
  const n = abs(rounded);
  const intPart = (n / FACTOR).toString();
  const fracFull = (n % FACTOR).toString().padStart(DECIMAL_SCALE, '0');
  const frac = d > 0 ? `.${fracFull.slice(0, d)}` : '';
  return `${negative ? '-' : ''}${intPart}${frac}`;
}

/** يحوّل إلى رقم JS للعرض فقط — لا تستخدمه في الحسابات المالية */
export function toNumber(value: Dec | string | number): number {
  return Number(toFixed(value, DECIMAL_SCALE));
}

/** يحسب مجموع نسب ويضمن أنها 100 بالضبط (مع تقريب 6 خانات) */
export function percentTotal(values: Array<Dec | string | number>): Dec {
  return values.reduce<bigint>((s, v) => s + dec(v), 0n);
}

export function isPercentTotalValid(values: Array<Dec | string | number>, tolerance = 0n): boolean {
  return abs(percentTotal(values) - dec(100)) <= tolerance;
}

/* ═════════ src/lib/cheque-core.ts (مدمج) ═════════ */
/**
 * دورة حياة الشيكات — دوال نقية قابلة للاختبار الذهبي.
 *
 * صادر لمورد:  issued  -> cleared (صُرف من البنك) | bounced (ارتد) | cancelled
 * وارد من عميل: received -> cleared (حُصّل)        | bounced          | cancelled
 *
 * المحاسبة بحسابات وسيطة (أوراق دفع 2150 / أوراق قبض 1140) حتى لا يتحرك
 * رصيد البنك قبل الصرف/التحصيل الفعلي، ورصيد الطرف (مورد/عميل) يتحرك
 * عند الإصدار/الاستلام ويعود عند الارتداد/الإلغاء.
 */


export type ChequeDirection = 'issued' | 'received';
export type ChequeStatus = 'issued' | 'received' | 'cleared' | 'bounced' | 'cancelled';
export type ChequeAction = 'clear' | 'bounce' | 'cancel';
export type ChequeEvent = 'create' | ChequeAction;

const TRANSITIONS: Record<ChequeAction, ChequeStatus> = {
  clear: 'cleared',
  bounce: 'bounced',
  cancel: 'cancelled',
};

/** الشيك قيد التحصيل ما دامت حالته هي حالة إنشائه (issued/received). */
export function isPendingCheque(direction: ChequeDirection, status: ChequeStatus): boolean {
  return status === direction;
}

/** الحالة التالية لفعل على شيك، أو null لو الانتقال غير مسموح (حالة نهائية). */
export function nextChequeStatus(
  direction: ChequeDirection,
  status: ChequeStatus,
  action: ChequeAction
): ChequeStatus | null {
  if (!isPendingCheque(direction, status)) return null;
  return TRANSITIONS[action] ?? null;
}

export interface ChequeJournalLine {
  account: string;
  debit?: Dec;
  credit?: Dec;
  partyType?: 'customer' | 'supplier';
  partyId?: string | null;
}

/**
 * سطور قيد حدث شيك. الإلغاء يعكس قيد الإنشاء تمامًا مثل الارتداد،
 * والفرق بينهما توثيقي (سبب/تاريخ) لا محاسبي.
 */
export function chequeJournalLines(input: {
  direction: ChequeDirection;
  event: ChequeEvent;
  amount: Dec | string | number;
  supplierId?: string | null;
  customerId?: string | null;
}): ChequeJournalLine[] {
  const amount = dec(input.amount);
  if (input.direction === 'issued') {
    const ap: ChequeJournalLine = {
      account: 'ap_suppliers',
      partyType: 'supplier',
      partyId: input.supplierId ?? null,
    };
    switch (input.event) {
      case 'create':
        return [{ ...ap, debit: amount }, { account: 'cheques_payable', credit: amount }];
      case 'clear':
        return [{ account: 'cheques_payable', debit: amount }, { account: 'bank', credit: amount }];
      case 'bounce':
      case 'cancel':
        return [{ account: 'cheques_payable', debit: amount }, { ...ap, credit: amount }];
    }
  }
  const ar: ChequeJournalLine = {
    account: 'ar_customers',
    partyType: 'customer',
    partyId: input.customerId ?? null,
  };
  switch (input.event) {
    case 'create':
      return [{ account: 'cheques_receivable', debit: amount }, { ...ar, credit: amount }];
    case 'clear':
      return [{ account: 'bank', debit: amount }, { account: 'cheques_receivable', credit: amount }];
    case 'bounce':
    case 'cancel':
      return [{ ...ar, debit: amount }, { account: 'cheques_receivable', credit: amount }];
  }
}

/**
 * أثر حدث الشيك على رصيد الطرف الفرعي (مورد أو عميل) بإشارة:
 * الإصدار/الاستلام ينقص المستحق، والارتداد/الإلغاء يعيده، والصرف لا يمسّه.
 */
export function chequePartyBalanceDelta(event: ChequeEvent, amount: Dec | string | number): Dec {
  const value = dec(amount);
  if (event === 'create') return neg(value);
  if (event === 'bounce' || event === 'cancel') return value;
  return dec(0);
}

/* ═════════ src/lib/color-source.ts (مدمج) ═════════ */
/**
 * مصدر اللون الواحد — القراءة والكتابة والحفظ.
 * ------------------------------------------------------------
 * اللوحة (src/design/system/palette.css) هي المصدر الوحيد لكل لون،
 * وكل الطبقات التانية (--ds-* / --sys-* / --ui-* / --pc-*) أسماء مستعارة عليها.
 * لما المستخدم يغيّر توكن --p-* من واجهة التحكم، بنكتب القيمة على :root
 * فبتسري على كل قسم بيستهلك أي اسم مستعار بيشاور على التوكن ده.
 */
export const COLOR_SOURCE_KEY = 'bravo-color-source-v1';

export type ColorSourceOverrides = Record<string, string>;

const KEY_RE = /^[a-z0-9-]+$/;
const VALUE_RE = /^#[0-9a-fA-F]{3,8}$|^rgba?\([\d.,\s%]+\)$/;

/** التوكنات اللي الواجهة كتبتها على :root في الجلسة الحالية. */
const applied = new Set<string>();

export function loadColorSource(): ColorSourceOverrides {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(COLOR_SOURCE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const out: ColorSourceOverrides = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof value === 'string' && KEY_RE.test(key) && VALUE_RE.test(value.trim())) out[key] = value.trim();
    }
    return out;
  } catch {
    return {};
  }
}

export function saveColorSource(overrides: ColorSourceOverrides): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (Object.keys(overrides).length === 0) window.localStorage.removeItem(COLOR_SOURCE_KEY);
    else window.localStorage.setItem(COLOR_SOURCE_KEY, JSON.stringify(overrides));
    return true;
  } catch {
    return false;
  }
}

/** بيكتب القيم على :root. أي توكن مش في القايمة بيترجع لقيمته من اللوحة. */
export function applyColorSource(overrides: ColorSourceOverrides): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  for (const key of applied) {
    if (!(key in overrides)) root.style.removeProperty(`--p-${key}`);
  }
  applied.clear();
  for (const [key, value] of Object.entries(overrides)) {
    if (!KEY_RE.test(key) || !VALUE_RE.test(value.trim())) continue;
    root.style.setProperty(`--p-${key}`, value.trim());
    applied.add(key);
  }
}

/** بيرجّع كل توكن لقيمته الأصلية من اللوحة. */
export function clearColorSource(): void {
  if (typeof document === 'undefined') return;
  for (const key of applied) document.documentElement.style.removeProperty(`--p-${key}`);
  applied.clear();
  saveColorSource({});
}

/* ═════════ src/lib/control-sync.ts (مدمج) ═════════ */
/**
 * BRAVO — مزامنة سياسة الواجهة مع الخادم (`/api/v1/settings`).
 *
 * • الحفظ المحلي فوري (localStorage) — هذه الطبقة مزامنة صامتة في الخلفية.
 * • لو تعذّر الاتصال (بلا قاعدة بيانات / بلا جلسة) تفشل بهدوء ولا تُعطّل الواجهة.
 * • المصدر النهائي للحقيقة هو الخادم: عند الإقلاع نقرأ النسخة المحفوظة ونطبّقها.
 */

let pushTimer: number | null = null;
let suppressUntil = 0;
let unsubscribe: (() => void) | null = null;

async function push(policy: UiPolicy): Promise<void> {
  try {
    const csrf = await getCsrfToken();
    if (!csrf) return;
    await fetch('/api/v1/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify({ policy }),
    });
  } catch {
    /* صامت: العمل محليًا أهم من المزامنة */
  }
}

/** كتم صدى تطبيق سياسة الخادم: كتابتها محليًا لا تُعاد رفعها كأنها تعديل جديد. */
export function suppressPolicyPush(ms = 1500): void {
  suppressUntil = Date.now() + ms;
  if (pushTimer && typeof window !== 'undefined') {
    window.clearTimeout(pushTimer);
    pushTimer = null;
  }
}

/** جدولة مزامنة مؤجّلة (تجميع التعديلات المتتابعة في طلب واحد). */
export function schedulePolicyPush(policy: UiPolicy): void {
  if (typeof window === 'undefined') return;
  if (Date.now() < suppressUntil) return;
  if (pushTimer) window.clearTimeout(pushTimer);
  pushTimer = window.setTimeout(() => {
    pushTimer = null;
    void push(policy);
  }, 900);
}

/** بدء الاستماع لتغيّرات السياسة — مرة واحدة لكل جلسة متصفح. */
export function initControlSync(): void {
  if (typeof window === 'undefined' || unsubscribe) return;
  const handler = (event: Event) => {
    const detail = (event as CustomEvent<UiPolicy>).detail;
    if (detail) schedulePolicyPush(detail);
  };
  window.addEventListener(CONTROL_EVENT, handler);
  unsubscribe = () => window.removeEventListener(CONTROL_EVENT, handler);
}

/** قراءة السياسة من الخادم (تُرجع null لو غير متاح). */
export async function fetchServerPolicy(): Promise<UiPolicy | null> {
  try {
    const res = await fetch('/api/v1/settings', { cache: 'no-store' });
    if (!res.ok) return null;
    const json = (await res.json()) as { success?: boolean; policy?: unknown };
    if (!json?.success || !json.policy) return null;
    return mergePolicy(json.policy);
  } catch {
    return null;
  }
}

/* ═════════ src/lib/costing-integrity.ts (مدمج) ═════════ */
/**
 * حسابات سلامة الأرقام (P0) — دوال نقية قابلة للاختبار الذهبي.
 * كل القيم Dec (bigint ×10^6)؛ لا تحويل لنص إلا عبر toFixed.
 */


/** كمية العجز كنص جاهز لقاعدة البيانات — أبدًا shortage.toString() (×1,000,000). */
export function shortageQuantityString(requiredQty: Dec, available: Dec): string {
  const shortage = sub(requiredQty, available);
  return toFixed(gt(shortage, 0) ? shortage : dec(0), 6);
}

/** سعر وحدة العجز كنص — unitPrice Dec لا يُمرَّر بـString(). */
export function decToDbString(value: Dec | string | number | null | undefined): string {
  return toFixed(dec(value ?? '0'), 6);
}

export interface PackagingBomRow {
  packagingItemId: string;
  quantity: string;
}

/**
 * عبوة مختارة من شاشة الإنتاج تُضاف/تُبقى ضمن بوم التعبئة الكامل،
 * ولا تستبدله: الغطاء/المضخة/الملصق/الكرتونة المرتبطة بالمنتج تظل
 * تُفحص وتُحجز وتُستهلك وتُكلَّف.
 */
export function mergeSelectedPackaging<T extends PackagingBomRow>(rows: T[], selectedPackagingId?: string | null): Array<T | PackagingBomRow> {
  if (!selectedPackagingId) return [...rows];
  if (rows.some((r) => r.packagingItemId === selectedPackagingId)) return [...rows];
  return [...rows, { packagingItemId: selectedPackagingId, quantity: '1' }];
}

/** متوسط مرجّح متحرك. كمية قديمة صفر/سالبة ⇒ تكلفة الوارد وحدها. */
export function movingAverageCost(oldQty: Dec, oldAvg: Dec, inQty: Dec, inUnitCost: Dec): Dec {
  if (!gt(inQty, 0)) return oldAvg;
  if (!gt(oldQty, 0)) return inUnitCost;
  return div(add(mul(oldQty, oldAvg), mul(inQty, inUnitCost)), add(oldQty, inQty));
}

/** توزيع مبلغ (شحن/جمارك/خصم أمر) على البنود بنسبة قيمتها؛ الباقي للبند الأخير. */
export function allocateByValue(values: Dec[], amount: Dec): Dec[] {
  if (values.length === 0) return [];
  const total = values.reduce<bigint>((s, v) => s + (v > 0n ? v : 0n), 0n);
  if (!gt(total, 0) || amount === 0n) return values.map(() => dec(0));
  const shares: Dec[] = [];
  let assigned = dec(0);
  values.forEach((v, i) => {
    if (i === values.length - 1) {
      shares.push(sub(amount, assigned));
    } else {
      const share = div(mul(amount, v > 0n ? v : dec(0)), total);
      shares.push(share);
      assigned = add(assigned, share);
    }
  });
  return shares;
}

export interface ReceiptLineCostInput {
  /** الكمية بوحدة الشراء كما أُدخلت */
  purchaseQty: Dec;
  /** سعر وحدة الشراء بعملة الاستلام */
  unitPrice: Dec;
  /** الكمية بعد التحويل لوحدة التخزين */
  stockQty: Dec;
  /** سعر الصرف: وحدات العملة الأساسية لكل وحدة من عملة الاستلام */
  exchangeRate: Dec;
  /** خصم البند بعملة الاستلام */
  lineDiscount?: Dec;
  /** نصيب البند من خصم الأمر بعملة الاستلام */
  orderDiscountShare?: Dec;
  /** نصيب البند من الشحن+الجمارك بعملة الاستلام */
  landedShare?: Dec;
  /** نصيب البند من الضريبة بعملة الاستلام (لا تدخل تكلفة المخزون) */
  taxShare?: Dec;
}

export interface ReceiptLineCost {
  /** قيمة المخزون بالعملة الأساسية شاملة landed وبعد الخصم */
  inventoryValueBase: Dec;
  /** المستحق للمورد عن البضاعة بالأساسية (بعد الخصم + الضريبة، بلا شحن/جمارك) */
  payableBase: Dec;
  /** تكلفة وحدة التخزين بالأساسية — ما يدخل متوسط التكلفة */
  unitCostBase: Dec;
}

export function receiptLineCost(input: ReceiptLineCostInput): ReceiptLineCost {
  const rate = gt(input.exchangeRate, 0) ? input.exchangeRate : dec(1);
  const gross = mul(input.purchaseQty, input.unitPrice);
  const discounts = add(input.lineDiscount ?? dec(0), input.orderDiscountShare ?? dec(0));
  const netGoods = sub(gross, discounts);
  const inventoryForeign = add(netGoods, input.landedShare ?? dec(0));
  const payableForeign = add(netGoods, input.taxShare ?? dec(0));
  const inventoryValueBase = mul(inventoryForeign, rate);
  return {
    inventoryValueBase,
    payableBase: mul(payableForeign, rate),
    unitCostBase: gt(input.stockQty, 0) ? div(inventoryValueBase, input.stockQty) : dec(0),
  };
}

/** تكلفة رصيد افتتاحي/إضافة يدوية: التكلفة المُدخلة، وإلا السعر الحالي، وإلا المتوسط القائم. */
export function openingUnitCost(input: {
  explicitCost?: Dec | string | number | null;
  currentPrice?: Dec | string | number | null;
  existingAvg?: Dec | string | number | null;
}): Dec {
  const explicit = dec(input.explicitCost ?? '0');
  if (gt(explicit, 0)) return explicit;
  const price = dec(input.currentPrice ?? '0');
  if (gt(price, 0)) return price;
  return dec(input.existingAvg ?? '0');
}

/** متوسط تكلفة المنتج بعد إخراج دفعة إنتاج. */
export function productAvgAfterOutput(oldQty: Dec, oldAvg: Dec, outputQty: Dec, costPerUnit: Dec): Dec {
  return movingAverageCost(oldQty, oldAvg, outputQty, costPerUnit);
}

/** تكلفة وحدة البيع (COGS): المتوسط أولًا، ثم آخر تكلفة إنتاج، ثم سعر الشراء. */
export function cogsUnitCost(product: {
  avgCost?: string | number | null;
  productionCost?: string | number | null;
  purchasePrice?: string | number | null;
}): Dec {
  const avg = dec(product.avgCost ?? '0');
  if (gt(avg, 0)) return avg;
  const prod = dec(product.productionCost ?? '0');
  if (gt(prod, 0)) return prod;
  return dec(product.purchasePrice ?? '0');
}

/** كمية الاستهلاك عند الإكمال: الجيد + الهالك الفعلي (الهالك يُستهلك ولا يبقى وهميًا). */
export function consumptionQuantity(actualQuantity: Dec, wastage: Dec): Dec {
  return add(actualQuantity, gt(wastage, 0) ? wastage : dec(0));
}

/** هالك المعمل المخطط ككمية قطع إضافية فوق المخطط. */
export function labWastageQuantity(plannedQuantity: Dec, wastagePercent: Dec): Dec {
  if (!gt(wastagePercent, 0)) return dec(0);
  return div(mul(plannedQuantity, wastagePercent), dec(100));
}

/** القيد الأصلي الملغي (reversed) وقيد عكسه (posted) يُجمعان معًا فيصفر الصافي. */
export function journalStatusCountsInReports(status: string | null | undefined): boolean {
  return status === 'posted' || status === 'reversed';
}

export interface IncomeRow {
  code: string;
  type: string;
  d: string;
  c: string;
  normal_balance: string;
}

/**
 * قائمة الدخل: مردودات المبيعات (4200، طبيعتها مدينة) تُخصم من المبيعات
 * ولا تُجمع ضمن الإيرادات ثم تُخصم مرة واحدة فيبقى الصافي = المبيعات كاملة.
 */
export function incomeStatementTotals(rows: IncomeRow[]) {
  const natural = (r: IncomeRow) =>
    r.normal_balance === 'credit' ? sub(dec(r.c), dec(r.d)) : sub(dec(r.d), dec(r.c));
  const salesReturns = rows.filter((r) => r.code === '4200').reduce<bigint>((s, r) => s + natural(r), 0n);
  const revenue = rows
    .filter((r) => r.type === 'revenue' && r.code !== '4200')
    .reduce<bigint>((s, r) => s + natural(r), 0n);
  const expenses = rows.filter((r) => r.type === 'expense').reduce<bigint>((s, r) => s + natural(r), 0n);
  const cogs = rows.filter((r) => r.code === '5100').reduce<bigint>((s, r) => s + natural(r), 0n);
  const operating = sub(expenses, cogs);
  const netSales = sub(revenue, salesReturns);
  return {
    salesReturns,
    revenue,
    cogs,
    operating,
    netSales,
    grossProfit: sub(netSales, cogs),
    netProfit: sub(sub(netSales, cogs), operating),
  };
}

/** نصيب المرتجع من ضريبة الفاتورة بنسبة صافي المرتجع إلى الخاضع للضريبة. */
export function returnTaxShare(netReturn: Dec, invoiceTax: Dec, invoiceTaxable: Dec): Dec {
  if (!gt(invoiceTax, 0) || !gt(invoiceTaxable, 0) || !gt(netReturn, 0)) return dec(0);
  return div(mul(netReturn, invoiceTax), invoiceTaxable);
}

/** تحويل مبلغ بعملة العملية إلى العملة الأساسية بسعر الصرف المثبّت. */
export function toBaseCurrency(amount: Dec, exchangeRate: Dec): Dec {
  return mul(amount, gt(exchangeRate, 0) ? exchangeRate : dec(1));
}

export interface SaleBaseAmounts {
  subtotal: Dec;
  discount: Dec;
  taxable: Dec;
  tax: Dec;
  total: Dec;
  paid: Dec;
  remaining: Dec;
  profit: Dec;
}

/**
 * مبيعات بعملة أجنبية (مرآة الاستلام في المشتريات): المبالغ المُدخلة بعملة
 * الفاتورة، والمخزَّن/المرحَّل/رصيد العميل بالعملة الأساسية. التكلفة أصلًا
 * بالأساسية (متوسط التكلفة)، فالربح = الخاضع بالأساسية − التكلفة.
 */
export function saleAmountsBase(input: {
  subtotal: Dec;
  discount: Dec;
  tax: Dec;
  paid: Dec;
  costTotal: Dec;
  exchangeRate: Dec;
}): SaleBaseAmounts {
  const rate = gt(input.exchangeRate, 0) ? input.exchangeRate : dec(1);
  const subtotal = mul(input.subtotal, rate);
  const discount = mul(input.discount, rate);
  const taxable = sub(subtotal, discount);
  const tax = mul(input.tax, rate);
  const total = add(taxable, tax);
  const paid = mul(input.paid, rate);
  return {
    subtotal,
    discount,
    taxable,
    tax,
    total,
    paid,
    remaining: sub(total, paid),
    profit: sub(taxable, input.costTotal),
  };
}

export interface WarehouseStockRow {
  warehouseId: string;
  quantity: Dec;
  reservedQuantity: Dec;
}

/**
 * توزيع صرف على أرصدة المستودعات (الأكبر أولًا) دون رصيد سالب ودون قصّ صامت:
 * يرجع null لو مجموع المتاح لا يغطي الكمية — والمستدعي يفشل المعاملة كلها.
 * ignoreReserved لاستهلاك المحجوز نفسه (الحجز يُستهلك مع الصرف).
 */
export function allocateWarehouseOutbound(
  rows: WarehouseStockRow[],
  quantity: Dec,
  options: { ignoreReserved?: boolean } = {},
): Array<{ warehouseId: string; take: Dec }> | null {
  if (!gt(quantity, 0)) return [];
  const capacity = (r: WarehouseStockRow) =>
    options.ignoreReserved ? r.quantity : sub(r.quantity, r.reservedQuantity);
  const sorted = [...rows]
    .filter((r) => gt(capacity(r), 0))
    .sort((a, b) => (capacity(b) > capacity(a) ? 1 : capacity(b) < capacity(a) ? -1 : 0));
  const totalAvailable = sorted.reduce<bigint>((s, r) => s + capacity(r), 0n);
  if (totalAvailable < quantity) return null;
  const allocations: Array<{ warehouseId: string; take: Dec }> = [];
  let left = quantity;
  for (const row of sorted) {
    if (!gt(left, 0)) break;
    const take = capacity(row) < left ? capacity(row) : left;
    allocations.push({ warehouseId: row.warehouseId, take });
    left = sub(left, take);
  }
  return allocations;
}

/* ═════════ src/lib/density.ts (مدمج) ═════════ */
/**
 * كثافة المسافات المركزية — مضاعف واحد يمر عليه مقياس الفراغات كله
 * (--gap-r* في src/design/foundations.css).
 * 1 = الوضع الحالي بالحرف، أقل = أضيق، أكثر = أوسع.
 */
export const DENSITY_PRESETS = [
  { value: 0.85, label: 'مضغوط' },
  { value: 1, label: 'افتراضي' },
  { value: 1.15, label: 'موسّع' },
] as const;
export const DEFAULT_DENSITY = 1;
export const DENSITY_KEY = 'design.density.v1';
const LS_KEY__density = 'bravo_density_v1';
const MIN = 0.7, MAX = 1.4;

export function clampDensity(v: unknown): number {
  if (v === null || v === undefined || v === '') return DEFAULT_DENSITY;
  const n = Number(v);
  if (!Number.isFinite(n)) return DEFAULT_DENSITY;
  return Math.round(Math.min(MAX, Math.max(MIN, n)) * 100) / 100;
}

export function applyDensity(d: number): void {
  if (typeof document === 'undefined') return;
  document.documentElement.style.setProperty('--density', String(clampDensity(d)));
}

export function loadLocalDensity(): number {
  try { return clampDensity(window.localStorage.getItem(LS_KEY__density)); } catch { return DEFAULT_DENSITY; }
}

export async function loadDensity(): Promise<number> {
  const local = loadLocalDensity();
  try {
    const res = await fetch(`/api/settings?key=${DENSITY_KEY}`, { cache: 'no-store' });
    if (!res.ok) return local;
    const json = (await res.json()) as { values?: Record<string, unknown> };
    let v = json.values?.[DENSITY_KEY];
    if (typeof v === 'string') { try { v = JSON.parse(v); } catch { /* ignore */ } }
    return v == null ? local : clampDensity(v);
  } catch {
    return local;
  }
}

export async function saveDensity(d: number): Promise<boolean> {
  try { window.localStorage.setItem(LS_KEY__density, String(d)); } catch { /* ignore */ }
  const res = await putSetting(DENSITY_KEY, clampDensity(d)).catch(() => null);
  return !!res?.ok;
}

/** يُطبَّق مرة واحدة في الـProvider — على كل الصفحات */
export function useApplyDensity(): void {
  useEffect(() => {
    applyDensity(loadLocalDensity());
    let alive = true;
    void loadDensity().then((d) => { if (alive) applyDensity(d); });
    return () => { alive = false; };
  }, []);
}

/* ═════════ src/lib/design-tokens.ts (مدمج) ═════════ */
export { DEFAULT_COLORS, DEFAULT_MODULES, type DesignColors, type ModuleOverride };

/**
 * Design Tokens — مركزي تحكم الألوان والتصميم.
 * طبقة إضافية فقط: القيم الافتراضية مطابقة تمامًا لـ :root في globals.css
 * و SECTION_PALETTE في src/design/sections-palette.ts، فلا يتغير المظهر الافتراضي.
 */

export interface DesignEffects {
  radius: string; shadow: string; transitionFast: string; transitionNormal: string; transitionSlow: string; transitionBounce: string;
  motionEnabled: boolean; animateHover: boolean; hoverLiftPx: string; hoverScale: string; popupRadiusScale: string; overlayCustom: boolean; tableRowScale: string; tableHeadWeight: string; tableBorder: 'default'|'unified'|'none'; tableBorderColor: string; glowScale: string; navRadius: string; navHoverColor: string; navHoverCustom: boolean; badgeSizeScale: string; radiusScale: string; badgeRadius: string; navActiveCustom: boolean; cardShadow: string; btnShadow: string;
  /** نظام مرجع لمس Reducemotion: 'system' يتبع النظام (افتراضي) — 'on' يجبر التقليل — 'off' يعطّل التقليل وينهى بالحركة */
  reduceMotion: 'system' | 'on' | 'off';
}
export interface ThemeTokens { id: string; name: string; colors: DesignColors; modules: Record<string, ModuleOverride>; effects: DesignEffects; }

export const DEFAULT_EFFECTS: DesignEffects = {
  radius: 'var(--p-rem-1-5)', shadow: `0 var(--p-px-8) var(--p-px-16) -4px ${DT_COLORS.black10}`,
  transitionFast: '0.18s cubic-bezier(0.4, 0, 0.2, 1)',
  transitionNormal: '0.28s cubic-bezier(0.4, 0, 0.2, 1)',
  transitionSlow: '0.4s cubic-bezier(0.4, 0, 0.2, 1)',
  transitionBounce: '0.5s cubic-bezier(0.34, 1.56, 0.64, 1)',
  motionEnabled: true, animateHover: true, hoverLiftPx: '4', hoverScale: '1', popupRadiusScale: '1', overlayCustom: false, tableRowScale: '1', tableHeadWeight: '900', tableBorder: 'default', tableBorderColor: P['d6deea'], glowScale: '1', navRadius: '', navHoverColor: '', navHoverCustom: false, badgeSizeScale: '1', radiusScale: '1', badgeRadius: '', navActiveCustom: false, reduceMotion: 'off',
  cardShadow: `0 var(--p-px-8) var(--p-px-16) -4px ${DT_COLORS.black10}`, btnShadow: `0 var(--p-px-4) var(--p-px-12) -2px ${DT_COLORS.black10}`,
};

export const DEFAULT_THEME: ThemeTokens = { id: 'bravo-default', name: 'تصميم BRAVO الافتراضي', colors: DEFAULT_COLORS, modules: DEFAULT_MODULES, effects: DEFAULT_EFFECTS };

/* 20 ثيمًا مميزًا بصريًا (ألوان حقيقية مختلفة — ليست نسخًا مكررة).
   المصدر: THEME_PALETTES في src/design/theme-palette.ts (الموحّدة). */
const _paletteExtras: Record<string, {
  primary: string; secondary: string; background: string; surface: string;
  accent: string; textPrimary: string; radius: string;
}> = Object.fromEntries(
  THEME_PALETTES
    .filter((p) => !new Set(['bravo-default', 'calm-pro', 'modern', 'luxury', 'contrast']).has(p.id))
    .map((p) => [p.id, {
      primary: p.primary, secondary: p.secondary, background: p.background,
      surface: p.surface, accent: p.accent, textPrimary: p.textPrimary, radius: p.radius,
    }]),
);
const _extraThemes: Array<[string, string]> = [
  ['royal-blue', 'أزرق ملكي'], ['emerald', 'زمردي'], ['midnight', 'منتصف الليل'], ['pure-white', 'أبيض نقي'],
  ['graphite', 'جرافيت'], ['ocean', 'محيطي'], ['sapphire', 'ياقوتي'], ['forest', 'غاباتي'],
  ['burgundy', 'عنابي'], ['copper', 'نحاسي'], ['silver', 'فضي'], ['violet', 'بنفسجي'],
  ['teal', 'فيروزي'], ['rose', 'وردي'], ['sand', 'رملي'],
];
export function themeFromPalette(id: string, name: string): ThemeTokens {
  const p = _paletteExtras[id];
  if (!p) return { ...DEFAULT_THEME, id, name };
  return {
    id, name,
    colors: {
      ...DEFAULT_COLORS,
      primary: p.primary, secondary: p.secondary, background: p.background, surface: p.surface,
      accent: p.accent, textPrimary: p.textPrimary, btnPrimary: p.primary,
      inputBg: p.surface, selectBg: p.surface, navBg: p.surface,
      navActive: p.primary, headerBg: p.surface, modalBg: p.surface,
      tableRowHover: p.background, surfaceHover: p.background,
    },
    modules: DEFAULT_MODULES,
    effects: { ...DEFAULT_EFFECTS, radius: p.radius },
  };
}
export const BUILTIN_THEMES: ThemeTokens[] = [
  DEFAULT_THEME,
  { id: 'calm-pro', name: 'احترافي هادئ', colors: { ...DEFAULT_COLORS, primary: DT_COLORS.blue600, primaryLight: DT_COLORS.blue500, primaryDark: DT_COLORS.blue800, accent: DT_COLORS.blue500, background: DT_COLORS.slate50, surface: DT_COLORS.white, btnPrimary: DT_COLORS.blue600 }, modules: DEFAULT_MODULES, effects: { ...DEFAULT_EFFECTS, radius: 'var(--p-rem-1)', hoverLiftPx: '3', shadow: `0 var(--p-px-4) var(--p-px-8) -2px ${DT_COLORS.black08}`, cardShadow: `0 var(--p-px-4) var(--p-px-8) -2px ${DT_COLORS.black08}` } },
  { id: 'modern', name: 'عصري', colors: { ...DEFAULT_COLORS, primary: DT_COLORS.violet600, primaryLight: DT_COLORS.violet400, accent: DT_COLORS.violet400, background: DT_COLORS.violet50, surface: DT_COLORS.white, secondary: DT_COLORS.teal500 }, modules: DEFAULT_MODULES, effects: { ...DEFAULT_EFFECTS, radius: 'var(--p-rem-1-75)', hoverLiftPx: '5', shadow: `0 var(--p-px-16) var(--p-px-32) -8px ${DT_COLORS.violet600_20}` } },
  { id: 'luxury', name: 'فاخر', colors: { ...DEFAULT_COLORS, primary: DT_COLORS.amber800, primaryLight: DT_COLORS.amber700, primaryDark: DT_COLORS.amber900, accent: DT_COLORS.amber600, background: DT_COLORS.amber50, badgeNeutral: DT_COLORS.stone600 }, modules: DEFAULT_MODULES, effects: { ...DEFAULT_EFFECTS, radius: 'var(--p-rem-0-75)', hoverLiftPx: '3', cardShadow: `0 var(--p-px-16) var(--p-px-32) -12px ${DT_COLORS.amber800_25}` } },
  { id: 'contrast', name: 'عالي التباين', colors: { ...DEFAULT_COLORS, primary: DT_COLORS.black, background: DT_COLORS.white, surface: DT_COLORS.white, textPrimary: DT_COLORS.black, textSecondary: DT_COLORS.slate800, textMuted: DT_COLORS.slate700, border: DT_COLORS.slate400, badgeNeutral: DT_COLORS.slate700 }, modules: DEFAULT_MODULES, effects: { ...DEFAULT_EFFECTS, animateHover: false, motionEnabled: true } },
  ..._extraThemes.map(([id, name]) => themeFromPalette(id, name)),
];

/** أرشيف آمن للثيمات القديمة خارج العشرين: تُحفظ في localStorage ولا تُعرض كنشطة */
export const THEME_ARCHIVE_KEY = 'bravo-design-theme-archive-v1';
export function archiveForeignThemes(themes: ThemeTokens[]): ThemeTokens[] {
  try {
    const activeIds = new Set(BUILTIN_THEMES.map((t) => t.id));
    const foreign = themes.filter((t) => !activeIds.has(t.id));
    if (foreign.length) {
      const raw = window.localStorage.getItem(THEME_ARCHIVE_KEY);
      const prev = raw ? (JSON.parse(raw) as ThemeTokens[]) : [];
      window.localStorage.setItem(THEME_ARCHIVE_KEY, JSON.stringify([...prev, ...foreign]));
    }
  } catch { /* ignore */ }
  return themes;
}
export const STORAGE_KEY = 'bravo-design-theme-v1';

export function applyThemeTokens(theme: ThemeTokens): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const c = theme.colors;
  const set = (k: string, v: string) => root.style.setProperty(k, v);
  set('--primary', c.primary); set('--primary-light', c.primaryLight); set('--primary-dark', c.primaryDark);
  set('--secondary', c.secondary); set('--secondary-light', c.secondaryLight); set('--accent', c.accent);
  set('--background', c.background); set('--surface', c.surface); set('--surface-hover', c.surfaceHover);
  set('--border', c.border); set('--text-primary', c.textPrimary); set('--text-secondary', c.textSecondary); set('--text-muted', c.textMuted);
  set('--btn-primary', c.btnPrimary); set('--btn-save-fallback', c.btnSave); set('--btn-success', c.btnSuccess);
  set('--btn-warning', c.btnWarning); set('--btn-danger', c.btnDanger); set('--btn-info', c.btnInfo); set('--btn-neutral', c.btnNeutral);
  set('--success', c.success); set('--success-bg', c.successBg);
  set('--warning', c.warning); set('--warning-bg', c.warningBg);
  set('--error', c.error); set('--error-bg', c.errorBg);
  set('--info', c.info); set('--info-bg', c.infoBg);
  set('--badge-neutral-bg', c.badgeNeutral); set('--badge-blue-bg', c.badgeBlue); set('--badge-indigo-bg', c.badgeIndigo);
  set('--badge-green-bg', c.badgeGreen); set('--badge-amber-bg', c.badgeAmber); set('--badge-orange-bg', c.badgeOrange); set('--badge-red-bg', c.badgeRed);
  set('--table-head', c.tableHead);
  /* Phase-2 extra hooks consumed by design-overrides.css */
  set('--ds-input-bg', c.inputBg ?? DT_COLORS.white); set('--ds-select-bg', c.selectBg ?? DT_COLORS.white);
  set('--ds-nav-bg', c.navBg ?? DT_COLORS.white); set('--ds-nav-active', c.navActive ?? DT_COLORS.violet700);
  set('--ds-header-bg', c.headerBg ?? DT_COLORS.white);
  set('--ds-modal-bg', c.modalBg ?? DT_COLORS.white); set('--ds-modal-overlay', c.modalOverlay ?? DT_COLORS.slate900_50);
  set('--ds-table-row-hover', c.tableRowHover ?? DT_COLORS.slate50); set('--ds-card-border', c.cardBorder ?? DT_COLORS.white80);
  const e = theme.effects;
  set('--ds-radius', e.radius); set('--ds-shadow', e.shadow ?? ''); set('--ds-card-shadow', e.cardShadow ?? '');
  const motionDuration = (value: string) => value.trim().split(/\s+/)[0] || value;
  const slow = e.transitionSlow ?? DEFAULT_EFFECTS.transitionSlow;
  const bounce = e.transitionBounce ?? DEFAULT_EFFECTS.transitionBounce;
  set('--ds-transition-fast', e.transitionFast); set('--ds-transition-normal', e.transitionNormal);
  set('--ds-transition-slow', slow);
  set('--ds-transition-bounce', bounce);
  /* مدة فقط — للقواعد التي تستخدم transition-duration بدل shorthand. */
  set('--ds-duration-fast', motionDuration(e.transitionFast));
  set('--ds-duration-normal', motionDuration(e.transitionNormal));
  set('--ds-duration-slow', motionDuration(slow));
  set('--ds-duration-bounce', motionDuration(bounce));
  set('--ds-hover-lift', `translateY(-${e.hoverLiftPx}px)`); set('--ds-hover-lift-scale', e.hoverScale ?? '1'); set('--ds-popup-radius-scale', e.popupRadiusScale ?? '1'); root.dataset.dsOverlay = e.overlayCustom ? 'custom' : '';
  set('--sizing-table-cell-py', `calc(var(--p-rem-0-7) * ${e.tableRowScale ?? '1'})`);
  set('--ds-glow-scale', e.glowScale ?? '1');
  set('--ds-badge-size-scale', e.badgeSizeScale ?? '1');
  set('--ds-radius-scale', (e as DesignEffects).radiusScale ?? '1');
  if (e.badgeRadius) root.style.setProperty('--ds-badge-radius', e.badgeRadius); else root.style.removeProperty('--ds-badge-radius');
  set('--ds-nav-radius', e.navRadius || 'inherit'); set('--ds-nav-hover', e.navHoverColor || 'transparent');
  root.dataset.dsNavRadius = e.navRadius ? 'custom' : '';
  root.dataset.dsNavHover = e.navHoverCustom ? 'custom' : '';
  root.dataset.dsNavActive = e.navActiveCustom ? 'custom' : '';
  root.dataset.dsTableRows = (e.tableRowScale && e.tableRowScale !== '1') ? 'custom' : '';
  set('--ds-table-head-weight', e.tableHeadWeight ?? '900');
  set('--ds-table-border', e.tableBorderColor ?? P['d6deea']);
  root.dataset.dsTable = e.tableBorder === 'unified' ? 'custom' : (e.tableBorder === 'none' ? 'none' : '');
  root.dataset.dsThead = (e.tableHeadWeight && e.tableHeadWeight !== '900') ? 'custom' : '';
  root.dataset.designMotion = e.motionEnabled ? 'on' : 'off';
  root.dataset.designHover = e.animateHover ? 'on' : 'off';
  /* تقليل الحركة: 'system' يتبع النظام، 'on' يجبر التقليل، 'off' ينبيه حتى مع أمر النظام */
  const prefersReduce = typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;
  const effReduce = e.reduceMotion === 'on' ? true : e.reduceMotion === 'off' ? false : prefersReduce;
  root.dataset.reduce = effReduce ? 'on' : 'off';
}

/* النسخ المحفوظة قديما كانت تكتب textMuted = slate400 القديم (2.54:1 على الأبيض).
   نعيدها إلى الحبر المركزي عند القراءة فقط — بدون لمس localStorage ولا قاعدة البيانات،
   وأي لون مخصص آخر يبقى كما هو. */
const LEGACY_MUTED_INKS = new Set([DT_COLORS.slate400, DT_COLORS.slate400.toUpperCase()]);
function normalizeThemeColors(t: ThemeTokens): ThemeTokens {
  if (!t.colors || !LEGACY_MUTED_INKS.has(t.colors.textMuted)) return t;
  return { ...t, colors: { ...t.colors, textMuted: DEFAULT_COLORS.textMuted } };
}

function mergeThemeDefaults(t: ThemeTokens): ThemeTokens {
  return normalizeThemeColors({
    ...DEFAULT_THEME,
    ...t,
    colors: { ...DEFAULT_COLORS, ...(t.colors ?? {}) },
    modules: { ...DEFAULT_MODULES, ...(t.modules ?? {}) },
    effects: { ...DEFAULT_EFFECTS, ...(t.effects ?? {}) },
  } as ThemeTokens);
}

export function loadThemesFromStorage(): { themes: ThemeTokens[]; activeId: string } {
  if (typeof window === 'undefined') return { themes: BUILTIN_THEMES.map(mergeThemeDefaults), activeId: DEFAULT_THEME.id };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { themes: ThemeTokens[]; activeId: string };
      if (Array.isArray(parsed.themes) && parsed.themes.length) {
        const themes = parsed.themes.map(mergeThemeDefaults);
        if (!themes.some((t) => t.id === parsed.activeId)) parsed.activeId = DEFAULT_THEME.id;
        return { themes, activeId: parsed.activeId };
      }
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ themes: BUILTIN_THEMES.map(mergeThemeDefaults), activeId: DEFAULT_THEME.id }));
  } catch { /* ignore */ }
  return { themes: BUILTIN_THEMES.map(mergeThemeDefaults), activeId: DEFAULT_THEME.id };
}

export function persistThemes(themes: ThemeTokens[], activeId: string): void {
  try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ themes, activeId })); } catch { /* ignore */ }
}

export async function syncThemeToServer(themes: ThemeTokens[], activeId: string): Promise<boolean> {
  try {
    const res = await putSetting('design.theme.v1', { themes, activeId });
    return res?.ok ?? false;
  } catch { return false; }
}

export async function loadThemesFromServer(): Promise<{ themes: ThemeTokens[]; activeId: string } | null> {
  try {
    const res = await fetch('/api/settings?key=design.theme.v1', { method: 'GET' });
    if (!res.ok) return null;
    const json = await res.json() as { values?: Record<string, unknown> };
    const v = json.values?.['design.theme.v1'] as { themes: ThemeTokens[]; activeId: string } | undefined;
    if (v && Array.isArray(v.themes) && v.themes.length) {
      return { themes: v.themes.map(normalizeThemeColors), activeId: v.activeId };
    }
    return null;
  } catch { return null; }
}

/* ═════════ src/lib/detail-surface.ts (مدمج) ═════════ */
/** Make a card/row open details without stealing clicks from its own controls. */
export function detailSurface(open: () => void) {
  return {
    tabIndex: 0,
    'data-detail-surface': 'true',
    onClick: (event: React.MouseEvent<HTMLElement>) => {
      if ((event.target as HTMLElement).closest('a,button,input,select,textarea,[role="button"],[role="checkbox"]')) return;
      if (window.getSelection()?.toString()) return;
      open();
    },
    onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => {
      if (event.target !== event.currentTarget || !['Enter', ' '].includes(event.key)) return;
      event.preventDefault();
      open();
    },
  };
}

/* ═════════ src/lib/settings-sync.ts (مدمج) ═════════ */
/**
 * مزامنة إعدادات العرض (الأرقام، العملة، الوحدات، التاريخ، أسماء المواد) مع قاعدة البيانات.
 * - المصدر المركزي: جدول settings (مفاتيح display.*). localStorage بقى نسخة سريعة فقط.
 * - الكتابة: كل setter محلي يستدعي pushLocalSetting فيُرفع نفس النص المحفوظ.
 * - القراءة: hydrateSettingsFromServer مرة واحدة عند التشغيل؛ لو القيمة موجودة بالخادم تحل محل المحلي،
 *   ولو غير موجودة وفي الجهاز قيمة، تُرفع (ترحيل أول من قيم الجهاز الحالية).
 *
 * ضمانات المزامنة:
 * - أي تغيير قبل انتهاء القراءة الأولى لا يضيع ولا يُدهس بقيمة الخادم: يُعلَّم «متسخًا»
 *   ويُرفع بعد القراءة (القيمة الأحدث من المستخدم تغلب).
 * - الرفع لكل مفتاح متسلسل (طلب واحد في الطريق): التعديلات المتتابعة لا تصل الخادم
 *   بترتيب معكوس فترجع القيمة القديمة بعد إعادة التحميل.
 * - الترحيل من الجهاز لا يحدث إلا لو قراءة الخادم نجحت فعلًا؛ فشل القراءة
 *   (انقطاع/جلسة/قاعدة غير مهيأة) لا يحوّل قيم الجهاز القديمة إلى «حقيقة» تدهس الخادم.
 */


export const DISPLAY_SETTING_KEYS: Record<string, string> = {
  bravo_number_format_v1: 'display.number_format',
  bravo_program_currency_v1: 'display.program_currency',
  bravo_currencies_v1: 'display.currencies',
  bravo_currencies_rates_refreshed_at_v1: 'display.currencies_rates_refreshed_at',
  bravo_measurement_units_v1: 'display.measurement_units',
  bravo_date_format_v1: 'display.date_format',
  bravo_currency_style_v1: 'display.currency_style',
  bravo_notification_color_v1: 'display.notification_color',
  bravo_raw_material_name_display_v1: 'display.material_name',
};

let applying = false;
/** الدفع مؤجل لحد ما نقرأ قيم الخادم، حتى لا تمسح قيمة الجهاز القديمة قيمة الخادم */
let hydrated__settingssync = false;
/** آخر قيمة معروفة بالخادم لكل مفتاح، لتجنب رفع نفس القيمة مرة تانية */
const known = new Map<string, string>();
/** مفاتيح غيّرها المستخدم قبل انتهاء القراءة الأولى — تُرفع بعدها ولا تُدهس */
const dirtyBeforeHydrate = new Set<string>();
/** أحدث قيمة بانتظار الرفع لكل مفتاح (تُستبدل بالأحدث دائمًا) */
const pending = new Map<string, string>();
/** مفاتيح لها طلب رفع جارٍ حاليًا */
const inFlight = new Set<string>();
let onlineListenerReady = false;

function ensureOnlineRetry(): void {
  if (onlineListenerReady || typeof window === 'undefined') return;
  onlineListenerReady = true;
  window.addEventListener('online', () => {
    for (const localKey of [...pending.keys()]) flush(localKey);
  });
}

/** يرفع أحدث قيمة معلّقة لمفتاح واحد، متسلسلًا مع أي رفع جارٍ لنفس المفتاح. */
function flush(localKey: string): void {
  const dbKey = DISPLAY_SETTING_KEYS[localKey];
  if (!dbKey || inFlight.has(localKey)) return;
  const raw = pending.get(localKey);
  if (raw === undefined) return;
  if (known.get(dbKey) === raw) {
    pending.delete(localKey);
    return;
  }
  inFlight.add(localKey);
  void putSetting(dbKey, raw)
    .then((res) => {
      if (!res || !res.ok) {
        /* تبقى معلّقة: تُعاد عند عودة الاتصال أو عند التعديل التالي،
           ولا تُعلَّم كأنها وصلت الخادم. */
        console.warn('تعذر حفظ إعداد العرض على الخادم (سجّل الدخول):', dbKey);
        return;
      }
      known.set(dbKey, raw);
      if (pending.get(localKey) === raw) pending.delete(localKey);
    })
    .catch(() => undefined)
    .finally(() => {
      inFlight.delete(localKey);
      /* لو وصل تعديل أحدث أثناء الرفع، ارفعه الآن — بالترتيب دائمًا */
      if (pending.has(localKey) && pending.get(localKey) !== known.get(dbKey)) flush(localKey);
    });
}

/** يرفع القيمة المحلية الحالية لمفتاح localStorage إلى القاعدة (تجاهل صامت لو لا توجد جلسة) */
export function pushLocalSetting(localKey: string): void {
  if (applying || typeof window === 'undefined') return;
  const dbKey = DISPLAY_SETTING_KEYS[localKey];
  if (!dbKey) return;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(localKey);
  } catch {
    return;
  }
  if (raw === null) return;
  ensureOnlineRetry();
  pending.set(localKey, raw);
  if (!hydrated__settingssync) {
    dirtyBeforeHydrate.add(localKey);
    return;
  }
  flush(localKey);
}

/** يعيد مفاتيح localStorage التي تغيّرت بقيمة الخادم (ليعيد المستدعي تحميل الوحدات المقابلة) */
export async function hydrateSettingsFromServer(): Promise<string[]> {
  if (typeof window === 'undefined') return [];
  const changed: string[] = [];
  let readOk = false;
  try {
    const res = await fetch('/api/settings', { cache: 'no-store' });
    const json = (await res.json().catch(() => null)) as
      | { success?: boolean; database?: boolean; values?: Record<string, unknown> }
      | null;
    /* قراءة ناجحة فقط تصلح أساسًا للترحيل/الدهس. `database:false` يعني
       لا قاعدة أصلًا، و`success:false` خطأ خادم — في الحالتين نكمل محليًا. */
    readOk = res.ok && json?.success !== false && json?.database !== false;
    const values = readOk ? json?.values ?? {} : {};
    if (readOk) {
      for (const [localKey, dbKey] of Object.entries(DISPLAY_SETTING_KEYS)) {
        // jsonb يرجّع النص اللي شكله JSON ككائن؛ نعيده نصًا حتى يطابق قيمة localStorage
        const remoteVal = values[dbKey];
        const remote = typeof remoteVal === 'string' ? remoteVal : remoteVal != null ? JSON.stringify(remoteVal) : undefined;
        const local = window.localStorage.getItem(localKey);
        if (typeof remote === 'string' && remote.length > 0) {
          known.set(dbKey, remote);
          /* المستخدم غيّر القيمة أثناء القراءة: قيمته الأحدث تغلب وتُرفع،
             ولا ندهسها بقيمة الخادم الأقدم. */
          if (dirtyBeforeHydrate.has(localKey)) continue;
          if (remote !== local) {
            applying = true;
            try {
              window.localStorage.setItem(localKey, remote);
            } finally {
              applying = false;
            }
            changed.push(localKey);
          }
        } else if (local !== null) {
          /* ترحيل أول: الخادم فاضي والجهاز فيه قيمة — ارفعها */
          pending.set(localKey, local);
        }
      }
    }
  } catch {
    /* بلا خادم/جلسة: نكمل بقيم الجهاز، والتعديلات المعلّقة تُرفع عند عودة الاتصال */
  }
  hydrated__settingssync = true;
  dirtyBeforeHydrate.clear();
  /* ارفع كل ما تراكم: تعديلات قبل القراءة + ترحيل أول */
  for (const localKey of [...pending.keys()]) flush(localKey);
  return changed;
}

/* ═════════ src/lib/number-format.ts (مدمج) ═════════ */
// ============================================================
// التحكم الكامل في شكل الأرقام في كل البرنامج من الإعدادات
// ============================================================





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

export function formatCurrency__numberformat(amount: number | string, currency?: string): string {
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

/* ═════════ src/lib/measurement-units.ts (مدمج) ═════════ */
// ============================================================
// وحدات القياس — النموذج + الحفظ في التخزين المحلي + المساعدات
// ============================================================





export type UnitCategory = 'weight' | 'volume' | 'count';

export interface MeasurementUnit {
  id: string;
  /** الاسم الكامل (كيلوجرام) */
  name: string;
  /** الرمز المختصر (كجم) */
  symbol: string;
  category: UnitCategory;
  /** الوحدة الأساسية في فئتها */
  isBase: boolean;
  /** معامل التحويل إلى الأساسية: 1 وحدة = factor × الأساسية */
  factor: number;
  /** وضع الاحتواء: الوحدة تحتوي عدداً من وحدة أخرى (علبة تحتوي 12 قطعة) */
  hasContent?: boolean;
  contentQuantity?: number;
  contentUnitId?: string;
  /** وزن/حجم العبوة الواحدة (مثال: العلبة وزنها 25 كجم) — بوحدة وزن/حجم أخرى */
  unitWeight?: number;
  unitWeightUnitId?: string;
}

export const UNIT_CATEGORY_LABELS: Record<UnitCategory, string> = {
  weight: 'وزن',
  volume: 'حجم',
  count: 'عدد',
};

export const UNIT_CATEGORY_ORDER: UnitCategory[] = ['weight', 'volume', 'count'];

export const DEFAULT_UNITS: MeasurementUnit[] = [
  { id: 'kg', name: 'كيلوجرام', symbol: 'كجم', category: 'weight', isBase: true, factor: 1 },
  { id: 'g', name: 'جرام', symbol: 'جم', category: 'weight', isBase: false, factor: 0.001 },
  { id: 'ton', name: 'طن', symbol: 'طن', category: 'weight', isBase: false, factor: 1000 },
  { id: 'l', name: 'لتر', symbol: 'لتر', category: 'volume', isBase: true, factor: 1 },
  { id: 'ml', name: 'ملليلتر', symbol: 'مل', category: 'volume', isBase: false, factor: 0.001 },
  { id: 'pcs', name: 'قطعة', symbol: 'قطعة', category: 'count', isBase: true, factor: 1 },
  {
    id: 'box',
    name: 'علبة',
    symbol: 'علبة',
    category: 'count',
    isBase: false,
    factor: 1,
    hasContent: true,
    contentQuantity: 12,
    contentUnitId: 'pcs',
  },
  {
    id: 'carton',
    name: 'كرتونة',
    symbol: 'كرتونة',
    category: 'count',
    isBase: false,
    factor: 1,
    hasContent: true,
    contentQuantity: 24,
    contentUnitId: 'pcs',
  },
];

const UNITS_KEY = 'bravo_measurement_units_v1';

let units: MeasurementUnit[] = [];

function cloneDefaults(): MeasurementUnit[] {
  return DEFAULT_UNITS.map((u) => ({ ...u }));
}

function sanitizeUnit(u: MeasurementUnit, index: number): MeasurementUnit {
  const category: UnitCategory =
    u.category === 'volume' || u.category === 'count' || u.category === 'weight' ? u.category : 'count';
  const factor = Number(u.factor);
  const contentQuantity = Number(u.contentQuantity);
  const unitWeight = Number(u.unitWeight);
  return {
    id: String(u.id || `unit-${index}-${Date.now()}`),
    name: String(u.name || '').trim() || `وحدة ${index + 1}`,
    symbol: String(u.symbol || '').trim() || String(u.name || '').trim() || `u${index}`,
    category,
    isBase: Boolean(u.isBase),
    factor: Number.isFinite(factor) && factor > 0 ? factor : 1,
    hasContent: Boolean(u.hasContent),
    contentQuantity: Number.isFinite(contentQuantity) && contentQuantity >= 0 ? contentQuantity : undefined,
    contentUnitId: u.contentUnitId ? String(u.contentUnitId) : undefined,
    unitWeight: Number.isFinite(unitWeight) && unitWeight > 0 ? unitWeight : undefined,
    unitWeightUnitId: u.unitWeightUnitId ? String(u.unitWeightUnitId) : undefined,
  };
}

export function initUnits(): MeasurementUnit[] {
  if (typeof window === 'undefined') {
    units = cloneDefaults();
    return units;
  }
  try {
    const raw = localStorage.getItem(UNITS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MeasurementUnit[];
      /* قائمة محفوظة فارغة = المستخدم حذف كل الوحدات؛ لا نُعيد الافتراضية */
      if (Array.isArray(parsed)) {
        units = parsed.map(sanitizeUnit);
        // ضمان وجود أساسية واحدة على الأقل لكل فئة
        for (const cat of UNIT_CATEGORY_ORDER) {
          if (!units.some((u) => u.category === cat && u.isBase)) {
            const first = units.find((u) => u.category === cat);
            if (first) first.isBase = true;
          }
        }
        persist(units);
        return units;
      }
    }
  } catch {
    /* تجاهل واستخدام الافتراضي */
  }
  units = cloneDefaults();
  return units;
}

function persist(next: MeasurementUnit[]): void {
  try {
    localStorage.setItem(UNITS_KEY, JSON.stringify(next));
    pushLocalSetting(UNITS_KEY);
  } catch {
    /* تجاهل أخطاء التخزين */
  }
}

export function getUnits(): MeasurementUnit[] {
  /* أول قراءة: نحمّل من التخزين المحلي مرة واحدة بدل ما تفضل فاضية */
  if (!units.length && typeof window !== 'undefined') return initUnits();
  return units;
}

/**
 * يحفظ قائمة كاملة بعد تطهير القيم.
 *
 * قاعدة الأساسية الواحدة لكل فئة تُفرض هنا مركزيًا:
 * - لو وصلت أكثر من أساسية في فئة (المستخدم عيّن واحدة جديدة دون إلغاء
 *   القديمة) تغلب **الأخيرة** في القائمة، لا الأولى — وإلا تعيين أساسية
 *   جديدة من شاشة الإعدادات لا يعمل أبدًا ما دامت القديمة قبلها.
 * - عند تغيير الأساسية تُعاد معايرة معاملات الفئة بقسمتها على معامل
 *   الأساسية الجديدة القديم (الجرام 0.001 مقابل الكيلو ← الكيلو يصبح
 *   1000 مقابل الجرام)، وإلا تظهر «1 كجم = 1 جم». وحدات الاحتواء
 *   تتبع وحدة محتواها تلقائيًا فلا تُقسم مرتين.
 * - معامل الأساسية نفسها = 1 دائمًا.
 * `rescaleBaseChange:false` لاستعادة الافتراضية (قائمة جديدة كليًا بمعاملاتها).
 */
export function saveUnits(
  next: MeasurementUnit[],
  opts: { rescaleBaseChange?: boolean } = {},
): MeasurementUnit[] {
  const previous = units;
  const sanitized = next.map(sanitizeUnit);
  for (const u of sanitized) {
    const target = u.unitWeightUnitId ? sanitized.find((x) => x.id === u.unitWeightUnitId) : undefined;
    if (u.unitWeight != null && (!target || (target.category !== 'weight' && target.category !== 'volume'))) {
      u.unitWeight = undefined;
      u.unitWeightUnitId = undefined;
    }
    /* علاقة احتواء دائرية/ذاتية تُفصل بدل ما تلفّ الحسابات للأبد */
    if (u.hasContent && (!u.contentUnitId || u.contentUnitId === u.id || !sanitized.some((x) => x.id === u.contentUnitId))) {
      u.hasContent = false;
      u.contentQuantity = undefined;
      u.contentUnitId = undefined;
    }
  }
  for (const cat of UNIT_CATEGORY_ORDER) {
    const inCat = sanitized.filter((u) => u.category === cat);
    if (!inCat.length) continue;
    const bases = inCat.filter((u) => u.isBase);
    const base = bases.length ? bases[bases.length - 1] : inCat[0];
    for (const u of inCat) u.isBase = u.id === base.id;

    const prevBase = previous.find((u) => u.category === cat && u.isBase);
    const baseChanged = !prevBase || prevBase.id !== base.id;
    if (baseChanged && opts.rescaleBaseChange !== false && previous.length) {
      /* معامل الأساسية الجديدة بالنسبة للقديمة: من القائمة السابقة إن وُجدت
         (تعديل/حذف الأساسية)، وإلا من قيمتها الواصلة (وحدة جديدة كأساسية
         معاملها الواصل محسوب مقابل القديمة). */
      const prevSelf = previous.find((u) => u.id === base.id);
      /* وحدة نُقلت من فئة أخرى: معاملها القديم محسوب مقابل أساسية فئتها
         السابقة فلا يصلح مقسومًا هنا — معاملها الواصل هو المقسوم. */
      const divisor =
        prevSelf && prevSelf.category === cat ? effectiveFactorOf(prevSelf, previous) : base.factor;
      if (Number.isFinite(divisor) && divisor > 0 && divisor !== 1) {
        for (const u of inCat) {
          if (u.id === base.id) continue;
          const contentUnit = u.hasContent && u.contentUnitId
            ? sanitized.find((x) => x.id === u.contentUnitId)
            : undefined;
          /* الاحتواء داخل نفس الفئة يتبع محتواه المعاد معايرته تلقائيًا */
          if (contentUnit && contentUnit.category === cat) continue;
          u.factor = u.factor / divisor;
        }
      }
    }
    base.factor = 1;
  }
  units = sanitized;
  if (typeof window !== 'undefined') {
    persist(units);
    /* نعلن عن التغيير عشان كل الـUnitSelect والشارات تتحدّث فورًا */
    window.dispatchEvent(new Event('measurement-units-updated'));
  }
  return units;
}

export function unitById(id: string): MeasurementUnit | undefined {
  return units.find((u) => u.id === id);
}

export function baseUnitOf(category: UnitCategory): MeasurementUnit | undefined {
  return units.find((u) => u.category === category && u.isBase);
}

/** عامل الوحدة محسوباً حتى الاحتواء، متداخلًا (كرتونة 12 علبة × علبة 12 قطعة = 144) */
function effectiveFactorOf(u: MeasurementUnit, list: MeasurementUnit[], seen = new Set<string>()): number {
  if (u.hasContent && u.contentUnitId && !seen.has(u.id)) {
    const c = list.find((x) => x.id === u.contentUnitId);
    if (c) {
      seen.add(u.id);
      return (u.contentQuantity ?? 0) * effectiveFactorOf(c, list, seen);
    }
  }
  return Number(u.factor) || 1;
}

export function effectiveFactor(u: MeasurementUnit): number {
  return effectiveFactorOf(u, units.length ? units : [u]);
}

/**
 * مزامنة الوحدات مع قاعدة البيانات — مسار واحد لكل الشاشات
 * (الإعدادات، نماذج المواد، قوائم الوحدات) بجلسة + CSRF.
 * يُرجع جسم الرد عند النجاح (فيه ids قاعدة البيانات) أو null عند الفشل؛
 * الحفظ المحلي يبقى هو الأساس ولا تتعطل الواجهة.
 */
export async function syncUnitsToDb(
  local: MeasurementUnit[],
  deleteMissing = false,
): Promise<{ data?: Array<{ id: string; symbol: string }> } | null> {
  try {
    const csrf = await getCsrfToken();
    if (!csrf) return null;
    const payload = local.map((u) => ({
      id: u.id,
      name: u.name,
      symbol: u.symbol,
      type: u.category,
      isBase: u.isBase,
      conversionFactor: effectiveFactorOf(u, local),
    }));
    const res = await fetch('/api/units/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify({ units: payload, deleteMissing }),
    });
    if (!res.ok) return null;
    const json = (await res.json().catch(() => null)) as
      | { success?: boolean; failed?: unknown[]; data?: Array<{ id: string; symbol: string }> }
      | null;
    /* نجاح جزئي (failed[]) يُعامل كفشل حتى يُنبَّه المستخدم بدل الصمت */
    if (!json || json.success === false || (Array.isArray(json.failed) && json.failed.length > 0)) return null;
    return json;
  } catch {
    return null;
  }
}

export function formatFactor(f: number): string {
  return formatNumber(f, leanDecimals(f));
}

/* ═════════ src/lib/display-format.ts (مدمج) ═════════ */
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








/** عملة البرنامج الافتراضية — مصدرها الوحيد src/lib/currencies.ts */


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
    list = getUnits() || [];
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
  for (const u of DEFAULT_UNITS) {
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

/* ═════════ src/lib/display-mode.ts (مدمج) ═════════ */
/** وضع العرض على الهاتف — مصدر واحد لكل البرنامج.
 *  phone: شكل الهاتف المعتاد. desktop-phone: نفس شكل وترتيب الكمبيوتر بمقاسات هاتف مريحة. */
export type DisplayMode = 'phone' | 'desktop-phone';

export const DISPLAY_MODE_KEY = 'design.display_mode.v1';
const STORAGE_KEY__displaymode = 'bravo.displayMode.v1';
const EVENT = 'bravo:display-mode';
export const DEFAULT_DISPLAY_MODE: DisplayMode = 'desktop-phone';

export function isDisplayMode(v: unknown): v is DisplayMode {
  return v === 'phone' || v === 'desktop-phone';
}

export function loadDisplayMode(): DisplayMode {
  try {
    const v = window.localStorage.getItem(STORAGE_KEY__displaymode);
    if (isDisplayMode(v)) return v;
  } catch { /* تجاهل */ }
  return DEFAULT_DISPLAY_MODE;
}

/** هل اختار المستخدم وضعًا صراحة على هذا الجهاز؟ اختياره المحلي يسبق قاعدة البيانات دائمًا. */
export function hasLocalDisplayMode(): boolean {
  try {
    return isDisplayMode(window.localStorage.getItem(STORAGE_KEY__displaymode));
  } catch {
    return false;
  }
}

export function applyDisplayMode(mode: DisplayMode) {
  document.documentElement.dataset.bravoDisplayMode = mode;
}

export function setDisplayMode(mode: DisplayMode, sync = true) {
  applyDisplayMode(mode);
  try { window.localStorage.setItem(STORAGE_KEY__displaymode, mode); } catch { /* تجاهل */ }
  window.dispatchEvent(new CustomEvent<DisplayMode>(EVENT, { detail: mode }));
  if (sync) void putSetting(DISPLAY_MODE_KEY, mode).catch(() => null);
}

/** يطبّق المحفوظ فورًا. قاعدة البيانات تزرع الوضع فقط لو لم يختر المستخدم وضعًا على هذا الجهاز؛
 *  اختيار «شكل الهاتف» الصريح لا تتجاوزه قيمة قاعدة البيانات أبدًا. */
export function useApplyDisplayMode() {
  useEffect(() => {
    applyDisplayMode(loadDisplayMode());
    if (hasLocalDisplayMode()) {
      const onStorageOnly = (e: StorageEvent) => {
        if (e.key === STORAGE_KEY__displaymode && isDisplayMode(e.newValue)) applyDisplayMode(e.newValue);
      };
      window.addEventListener('storage', onStorageOnly);
      return () => window.removeEventListener('storage', onStorageOnly);
    }
    let alive = true;
    (async () => {
      try {
        const res = await fetch(`/api/settings?key=${encodeURIComponent(DISPLAY_MODE_KEY)}`, { cache: 'no-store' });
        const json = await res.json().catch(() => null) as { success?: boolean; values?: Record<string, unknown> } | null;
        const v = json?.values?.[DISPLAY_MODE_KEY];
        // لو اختار المستخدم أثناء الجلب، اختياره يكسب.
        if (alive && !hasLocalDisplayMode() && res.ok && json?.success && isDisplayMode(v)) setDisplayMode(v, false);
      } catch { /* المحلي يكفي */ }
    })();
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY__displaymode && isDisplayMode(e.newValue)) applyDisplayMode(e.newValue);
    };
    window.addEventListener('storage', onStorage);
    return () => { alive = false; window.removeEventListener('storage', onStorage); };
  }, []);
}

export function useDisplayMode(): [DisplayMode, (m: DisplayMode) => void] {
  const [mode, setMode] = useState<DisplayMode>(DEFAULT_DISPLAY_MODE);
  useEffect(() => {
    setMode(loadDisplayMode());
    const on = (e: Event) => setMode((e as CustomEvent<DisplayMode>).detail);
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  return [mode, (m) => { setMode(m); setDisplayMode(m); }];
}

/* ═════════ src/lib/encoding.ts (مدمج) ═════════ */
/* ══════════════════════════════════════════════════════════════════════
 *  إصلاح ترميز النصوص العربية (Double-Encoding عبر windows-1256)
 * ══════════════════════════════════════════════════════════════════════
 *  لو ملف اتقرا بـ PowerShell على إنه ANSI ( windows-1256 ) وبعدين اتكتب
 *  UTF-8، كل بايت عربي اتحول لمحرف واحد غريب. مثال:
 *      'كجم'  →  'ط¬ظ'
 *  العكس: لكل محرف نرجّع بايت windows-1256 الأصلي، وبعدين نقرا الناتج UTF-8.
 *
 *  الدالة `isMojibake` بتتأكد إن النص فعلاً تالف قبل ما نلمسه — عشان
 *  النص السليم (أرقام، إنجليزي، عربي عادي) يعدّي زي ما هو.
 */

let BACK: Map<string, number> | null = null;

function backTable(): Map<string, number> {
  if (BACK) return BACK;
  BACK = new Map();
  let dec: TextDecoder;
  try {
    dec = new TextDecoder('windows-1256');
  } catch {
    // بيئة من غير ICU — هنستخدم الخريطة اليدوية الصغيرة دي
    const manual: Record<string, number> = { '\u00A2': 0xAA, '\u00AC': 0xAC, '\u0637': 0xD7, '\u0638': 0xD8, '\u00AB': 0xAB, '\u00BB': 0xBB };
    BACK = new Map(Object.entries(manual));
    return BACK;
  }
  for (let b = 0; b < 256; b++) {
    const ch = dec.decode(Uint8Array.of(b));
    if (!BACK.has(ch)) BACK.set(ch, b);
  }
  return BACK;
}

/** علامات تنسيق معمولة في كلامنا — لو وحدها جوّه سطر عربي متبطّلش repair */
const PUNCT = new Set(['·', '«', '»', '×', '÷', '±', '©', '®', '°', '¢', '£', '¥', '²', '³', ' ', '–', '—']);

/** محارف artifacts لما يُقرأ UTF-8 على إنه windows-1256:
 *  Latin-1 Supplement (0xA1–0xFF) + علامات ترقيم مولّدة (0x2010–0x205F)
 *  + محرف البديل U+FFFD (بايتات مفقودة). */
function artifactCount(s: string): number {
  let n = 0;
  for (const c of s) {
    const p = c.codePointAt(0)!;
    if (PUNCT.has(c)) continue;
    if (p === 0xfffd) { n++; continue; }
    if (p >= 0xa1 && p <= 0xff) { n++; continue; }
    if (p >= 0x2010 && p <= 0x205f) { n++; continue; }
  }
  return n;
}

/** «اشتباه» بصري: محارف Latin/Currency التي تظهر في التالف ولو كانت من
 *  علامات الترقيم (زي ± · ¢). بتنفصل عن artifactCount عشان نكشف طبقة
 *  واحدة متبقية في كلمة قصيرة (زي «ط؛ظٹط±» → «غير»). */
function suspCount(s: string): number {
  let n = 0;
  for (const c of s) {
    const p = c.codePointAt(0)!;
    if (p === 0xfffd) n++;
    else if (p >= 0xa0 && p <= 0xff) n++;
    else if (p >= 0x2000 && p <= 0x205f) n++;
  }
  return n;
}

/** تكلفة التالف: كل ما قلّت كانت النسخة أنضف (بدون middot/بديل/؟/artifacts) */
function damagePenalty(s: string): number {
  let mid = 0, rep = 0, q = 0;
  for (const c of s) {
    if (c === '·') mid++;
    if (c === '\uFFFD') rep++;
    if (c === '?') q++;
  }
  return 5 * mid + 5 * artifactCount(s) + 10 * rep + 10 * q + 2 * suspCount(s);
}

/** هل السلسلة فيها بصمة تلف؟ (عربي + محارف ناتجة عن تلف الترميز) */
export function isMojibake(s: string): boolean {
  if (!s || !/[\u0600-\u06FF]/.test(s)) return false;
  return artifactCount(s) > 0;
}

/**
 * بايتات مفقودة في windows-1256 (0x85 / 0x8D / 0x8F / 0x90 / 0x9D) بتضيع
 *  أثناء التلف وبتصير محرف بديل (U+FFFD) — فلوحدها مش راجعة. لكن وحدات
 *  البرنامج معروفة، فبنطابقها على شكلها التالف ونرجّعها بالاسم الصحيح.
 * فبنطابقها على شكلها التالف ونرجّعها بالاسم الصحيح.
 */
const UNITS = ['كجم', 'جم', 'ملجم', 'غرام', 'طن', 'رطل', 'لتر', 'مل', 'سنتيمتر', 'مللي', 'مليلتر', 'عدد', 'قطعة', 'أنبوب', 'كرتون'];
let UNITS_MAP: Map<string, string> | null = null;

function unitsMojibake(): Map<string, string> {
  if (UNITS_MAP) return UNITS_MAP;
  UNITS_MAP = new Map();
  let dec: TextDecoder;
  try { dec = new TextDecoder('windows-1256'); } catch { return UNITS_MAP; }
  const enc = new TextEncoder();
  for (const u of UNITS) {
    // نحوّل النصين لنفس «الشكل التالف» عشان المطابقة تكون من غيرographics
    const m = dec.decode(enc.encode(u)).replace(/\uFFFD/g, '?');
    UNITS_MAP.set(m, u);
  }
  return UNITS_MAP;
}

/** محارف متصلة في التالف: عربي + Latin-1 + ترقيم/عملات.
 *  الحروف اللاتينية والأرقام والمسافات فواصل طبيعية (بايتات ASCII
 *  ما بتشارك في تسلسلات UTF-8 متعددة البايت). */
function isRunChar(cp: number): boolean {
  return (cp >= 0x600 && cp <= 0x6FF) || (cp >= 0xa0 && cp <= 0x2fff) || cp === 0xfffd || cp === 0x20ac;
}

/** مرور عكسي واحد: كل محرف → بايت windows-1256 → قراءة الناتج UTF-8 */
function unmojiOnce(s: string): string {
  const back = backTable();
  const bs: number[] = [];
  for (const c of s) {
    const b = back.get(c);
    bs.push(b === undefined ? 0x3f : b);
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(Uint8Array.from(bs));
}

/** إصلاح مقطع واحد تالف — التكرار ممكن يكون أكثر من طبقة
 *  (ملفات اتحفظت غلط أكتر من مرة)، بنجرّب لحد ١٢ مرور ونختار
 *  النسخة الأقل تكلفة (الغسول بيتوقف قبل ما يقلب النص السليم لغرب). */
function fixRun(s: string): string {
  const origP = damagePenalty(s);
  let best = s;
  let bestP = origP;
  let cur = s;
  for (let i = 0; i < 12; i++) {
    cur = unmojiOnce(cur);
    const p = damagePenalty(cur);
    // عند تساوي التكلفة: الأقصر هو الأصح (الترميز يضاعف الطول كل
    // طبقة، فالنص الصحيح دائماً أقصر من شكله التالف)
    if (p < bestP || (p === bestP && cur.length < best.length)) { bestP = p; best = cur; }
    if (cur.length <= 2 && best.length <= 2) break;
  }
  return bestP < origP || best !== s ? best : s;
}

/** بيرجّع النص لأصله، أو زي ما هو لو كان سليم */
export function fixMojibake(s: string): string {
  if (!s || !/[\u0600-\u06FF]/.test(s)) return s;

  // ① نفكّك النص لمقاطع متصلة (عربي/ترقيم) ونصلّح كل مقطع لوحده،
  //    عشان الإنجليزي/الأرقام/الكود ما تتلمس.
  let out = '';
  let cur = '';
  const flush = () => {
    if (cur.length >= 2) out += fixRun(cur);
    else out += cur;
    cur = '';
  };
  for (const c of s) {
    if (isRunChar(c.codePointAt(0)!)) cur += c;
    else { flush(); out += c; }
  }
  flush();
  if (out !== s) return out;

  // ② بايتات ضايعة → نجاوب من قاموس الوحدات
  const key = s.replace(/\uFFFD/g, '?');
  const unit = unitsMojibake().get(key);
  if (unit) return unit;

  return s;
}

/** بيشتغل على أي نص عادي أو مصفوفة/كائن بسيط */
export function fixText<T>(v: T): T {
  if (typeof v === 'string') return fixMojibake(v) as unknown as T;
  if (Array.isArray(v)) return v.map((x) => fixText(x)) as unknown as T;
  if (v && typeof v === 'object') {
    const o: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) o[k] = fixText(val);
    return o as unknown as T;
  }
  return v;
}

/* ══════════════════════════════════════════════════════════════════════
 *  تنظيف النصوص قبل تخزينها في قاعدة البيانات
 * ══════════════════════════════════════════════════════════════════════
 *  قاعدة البيانات بترميز windows-1256 (وليس UTF8)، فترفض Postgres أي
 *  محرف لا يمكن تمثيله فيه — ومنها الأرقام العربية (٠١٢٣) والإيموجي
 *  والرموز النادرة — فيفشل الحفظ بخطأ 500.
 *
 *  toDbSafe يطبّع النصوص قبل الإرسال:
 *    1) الأرقام العربية/الفارسية ← أرقام لاتينية (0-9)
 *    2) حذف كل محرف لا يمكن تمثيله في windows-1256
 *    3) الإبقاء على محارف التحكم المفيدة (tab/newline/cr) فقط
 * ══════════════════════════════════════════════════════════════════════ */

const ARABIC_INDIC = /[٠-٩]/g;
const PERSIAN_INDIC = /[۰-۹]/g;
const ARABIC_DIGIT_OFFSET = 0x0660;
const PERSIAN_DIGIT_OFFSET = 0x06f0;

/** كل محرف يمكن تمثيله في windows-1256 */
let win1256Chars: Set<string> | null = null;
function win1256Set(): Set<string> {
  if (win1256Chars) return win1256Chars;
  const set = new Set<string>();
  try {
    const dec = new TextDecoder('windows-1256');
    for (let b = 0; b < 256; b += 1) {
      const ch = dec.decode(Uint8Array.of(b));
      if (ch !== '\uFFFD' && ch >= ' ') set.add(ch);
    }
  } catch {
    for (let b = 0x20; b < 0x100; b += 1) set.add(String.fromCharCode(b));
  }
  win1256Chars = set;
  return set;
}

/** يحوّل الأرقام العربية/الفارسية إلى أرقام لاتينية */
export function normalizeDigits(text: string): string {
  return text
    .replace(ARABIC_INDIC, (ch) => String(ch.charCodeAt(0) - ARABIC_DIGIT_OFFSET))
    .replace(PERSIAN_INDIC, (ch) => String(ch.charCodeAt(0) - PERSIAN_DIGIT_OFFSET));
}

/** ينظّف نصًا واحدًا ليُخزَّن في قاعدة بترميز windows-1256 */
export function sanitizeForDbText(text: string): string {
  const allowed = win1256Set();
  const normalized = normalizeDigits(text);
  let out = '';
  for (const ch of normalized) {
    if (ch === '\n' || ch === '\t' || ch === '\r') {
      out += ch;
      continue;
    }
    if (allowed.has(ch)) out += ch;
  }
  return out;
}

/**
 * ينظّف أي قيمة قبل إرسالها لقاعدة البيانات (نصوص متداخلة في كائنات/مصفوفات).
 * الأرقام والتواريخ والمعرّفات لا تُمسّ.
 */
export function toDbSafe<T>(value: T): T {
  if (typeof value === 'string') return sanitizeForDbText(value) as unknown as T;
  if (Array.isArray(value)) return value.map((v) => toDbSafe(v)) as unknown as T;
  if (value && typeof value === 'object') {
    if (value instanceof Date) return value;
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) return value;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = toDbSafe(v);
    }
    return out as unknown as T;
  }
  return value;
}

/* ═════════ src/lib/eta-core.ts (مدمج) ═════════ */
/**
 * الفاتورة الإلكترونية ETA (مصلحة الضرائب المصرية) — بناء payload والتحقق منه.
 * دوال نقية بلا قاعدة بيانات وبلا أي إرسال خارجي أو بيانات اعتماد:
 * الإرسال والتوقيع الإلكتروني مرحلة لاحقة، وهذه الشريحة تنتج مستندًا
 * متسق الأرقام وتبلّغ عن كل نقص يمنع قبوله عند الإرسال مستقبلًا.
 *
 * شكل المستند يتبع مواصفة ETA (documentType I/C/D، إصدار 1.0):
 * issuer/receiver بعنوان branchID/governate/... وبنود invoiceLines
 * بضرائب taxableItems وإجماليات totalSalesAmount/netAmount/totalAmount.
 */


export interface EtaAddress {
  branchID?: string;
  country: string;
  governate?: string;
  regionCity?: string;
  street?: string;
  buildingNumber?: string;
  postalCode?: string;
  floor?: string;
  room?: string;
  landmark?: string;
  additionalInformation?: string;
}

export interface EtaParty {
  /** B منشأة | P فرد | F أجنبي (للمستلم فقط) */
  type: 'B' | 'P' | 'F';
  /** الرقم الضريبي (9 أرقام للمنشأة) أو الرقم القومي للفرد */
  id: string;
  name: string;
  address: EtaAddress;
}

export interface EtaLineInput {
  description: string;
  itemType: 'GS1' | 'EGS';
  itemCode: string;
  /** كود وحدة UN/ECE: EA قطعة، KGM كيلو، LTR لتر... */
  unitType: string;
  quantity: string | number;
  /** سعر الوحدة بالجنيه (amountEGP) */
  unitValueEgp: string | number;
  currencySold?: string;
  /** سعر الوحدة بعملة البيع لو غير الجنيه */
  amountSold?: string | number;
  currencyExchangeRate?: string | number;
  discountAmount?: string | number;
  internalCode?: string;
  /** نسبة ضريبة القيمة المضافة % — صفر/غياب = بلا ضريبة على البند */
  taxRate?: string | number;
  taxType?: string;
  taxSubType?: string;
}

export interface EtaBuildInput {
  issuer: EtaParty;
  receiver: EtaParty;
  documentType?: 'I' | 'C' | 'D';
  documentTypeVersion?: string;
  dateTimeIssued: string;
  taxpayerActivityCode: string;
  internalID: string;
  purchaseOrderReference?: string;
  salesOrderReference?: string;
  /** خصم إضافي على مستوى المستند (extraDiscountAmount) */
  extraDiscountAmount?: string | number;
  lines: EtaLineInput[];
}

export interface EtaIssue {
  path: string;
  code: string;
  message: string;
}

export interface EtaValidation {
  errors: EtaIssue[];
  warnings: EtaIssue[];
}

/** أكواد وحدات UN/ECE الشائعة المقبولة في ETA. */
export const ETA_UNIT_TYPES = new Set([
  'EA', 'KGM', 'GRM', 'TNE', 'LTR', 'MLT', 'MTR', 'CMT', 'MMT', 'MTK', 'MTQ',
  'PK', 'BX', 'CT', 'PR', 'SET', 'DAY', 'HUR', 'MIN', 'C62', 'NAR', 'XPK',
]);

/** خريطة رمز/اسم وحدة البرنامج إلى كود ETA — الغائب يبقى خطأ تحقق صريحًا. */
const UNIT_SYMBOL_MAP: Record<string, string> = {
  'قطعة': 'EA', 'حبة': 'EA', 'عدد': 'EA', 'ea': 'EA', 'pc': 'EA', 'pcs': 'EA', 'piece': 'EA',
  'كجم': 'KGM', 'كيلو': 'KGM', 'كيلوجرام': 'KGM', 'kg': 'KGM',
  'جم': 'GRM', 'جرام': 'GRM', 'g': 'GRM', 'gm': 'GRM',
  'طن': 'TNE', 'ton': 'TNE', 't': 'TNE',
  'لتر': 'LTR', 'l': 'LTR', 'liter': 'LTR', 'litre': 'LTR',
  'مل': 'MLT', 'مللي': 'MLT', 'ml': 'MLT',
  'متر': 'MTR', 'm': 'MTR',
  'سم': 'CMT', 'cm': 'CMT',
  'عبوة': 'PK', 'علبة': 'BX', 'كرتونة': 'CT', 'زوج': 'PR', 'طقم': 'SET',
};

export function etaUnitTypeForSymbol(symbol: string | null | undefined): string | null {
  if (!symbol) return null;
  const key = String(symbol).trim().toLowerCase();
  if (ETA_UNIT_TYPES.has(key.toUpperCase())) return key.toUpperCase();
  return UNIT_SYMBOL_MAP[key] ?? null;
}

const money = (v: Dec): number => toNumber(toFixed(v, 2));
const round2__etacore = (v: Dec): Dec => dec(toFixed(v, 2));

function cleanParty(party: EtaParty, isIssuer: boolean): Record<string, unknown> {
  const address: Record<string, unknown> = {
    ...(isIssuer ? { branchID: party.address.branchID || '0' } : {}),
    country: String(party.address.country || 'EG').toUpperCase(),
  };
  for (const key of ['governate', 'regionCity', 'street', 'buildingNumber', 'postalCode', 'floor', 'room', 'landmark', 'additionalInformation'] as const) {
    const value = party.address[key];
    if (value !== undefined && String(value).trim() !== '') address[key] = String(value).trim();
  }
  return {
    type: party.type,
    id: String(party.id || '').replace(/[\s-]/g, ''),
    name: String(party.name || '').trim(),
    address,
  };
}

/**
 * يبني مستند ETA متسق الإجماليات من مدخلات صريحة ثم يتحقق منه.
 * الضريبة تُحسب على صافي البند بعد توزيع الخصم الإضافي تناسبيًا.
 */
export function buildEtaDocument(input: EtaBuildInput): { payload: Record<string, unknown>; validation: EtaValidation } {
  const lines = Array.isArray(input.lines) ? input.lines : [];
  const extraDiscount = round2__etacore(dec(input.extraDiscountAmount ?? '0'));

  const prepared = lines.map((line) => {
    const quantity = dec(line.quantity);
    const unitEgp = dec(line.unitValueEgp);
    const salesTotal = round2__etacore(mul(quantity, unitEgp));
    const discount = round2__etacore(dec(line.discountAmount ?? '0'));
    const netTotal = sub(salesTotal, discount);
    return { line, quantity, unitEgp, salesTotal, discount, netTotal };
  });

  const totalSales = prepared.reduce<Dec>((s, l) => add(s, l.salesTotal), dec(0));
  const totalDiscount = prepared.reduce<Dec>((s, l) => add(s, l.discount), dec(0));
  const netAmount = sub(totalSales, totalDiscount);

  const taxByType = new Map<string, Dec>();
  const invoiceLines = prepared.map(({ line, quantity, unitEgp, salesTotal, discount, netTotal }) => {
    const taxRate = dec(line.taxRate ?? '0');
    const extraShare = gt(netAmount, 0) && gt(extraDiscount, 0)
      ? div(mul(extraDiscount, netTotal), netAmount)
      : dec(0);
    const taxBase = sub(netTotal, extraShare);
    const taxAmount = gt(taxRate, 0) ? round2__etacore(percentOf(taxBase, taxRate)) : dec(0);
    const taxType = line.taxType || 'T1';
    if (gt(taxRate, 0)) taxByType.set(taxType, add(taxByType.get(taxType) ?? dec(0), taxAmount));
    const currencySold = String(line.currencySold || 'EGP').toUpperCase();
    const unitValue: Record<string, unknown> = { currencySold, amountEGP: money(unitEgp) };
    if (currencySold !== 'EGP') {
      if (line.amountSold !== undefined) unitValue.amountSold = money(dec(line.amountSold));
      if (line.currencyExchangeRate !== undefined) {
        unitValue.currencyExchangeRate = toNumber(dec(line.currencyExchangeRate));
      }
    }
    return {
      description: String(line.description || '').trim(),
      itemType: line.itemType,
      itemCode: String(line.itemCode || '').trim(),
      unitType: String(line.unitType || '').trim().toUpperCase(),
      quantity: toNumber(quantity),
      ...(line.internalCode ? { internalCode: String(line.internalCode) } : {}),
      salesTotal: money(salesTotal),
      total: money(add(netTotal, taxAmount)),
      valueDifference: 0,
      totalTaxableFees: 0,
      netTotal: money(netTotal),
      itemsDiscount: 0,
      unitValue,
      discount: {
        rate: gt(salesTotal, 0) ? toNumber(div(mul(discount, dec(100)), salesTotal)) : 0,
        amount: money(discount),
      },
      taxableItems: gt(taxRate, 0)
        ? [{ taxType, subType: line.taxSubType || 'V009', rate: toNumber(taxRate), amount: money(taxAmount) }]
        : [],
    };
  });

  const taxTotals = [...taxByType.entries()].map(([taxType, amount]) => ({ taxType, amount: money(amount) }));
  const taxSum = taxTotals.reduce<Dec>((s, t) => add(s, dec(t.amount)), dec(0));
  const payload: Record<string, unknown> = {
    issuer: cleanParty(input.issuer, true),
    receiver: cleanParty(input.receiver, false),
    documentType: input.documentType || 'I',
    documentTypeVersion: input.documentTypeVersion || '1.0',
    dateTimeIssued: input.dateTimeIssued,
    taxpayerActivityCode: String(input.taxpayerActivityCode || '').trim(),
    internalID: String(input.internalID || '').trim(),
    ...(input.purchaseOrderReference ? { purchaseOrderReference: input.purchaseOrderReference } : {}),
    ...(input.salesOrderReference ? { salesOrderReference: input.salesOrderReference } : {}),
    invoiceLines,
    totalDiscountAmount: money(totalDiscount),
    totalSalesAmount: money(totalSales),
    netAmount: money(netAmount),
    taxTotals,
    totalAmount: money(add(sub(netAmount, extraDiscount), taxSum)),
    extraDiscountAmount: money(extraDiscount),
    totalItemsDiscountAmount: 0,
  };
  return { payload, validation: validateEtaDocument(payload) };
}

const isObj = (v: unknown): v is Record<string, unknown> =>
  Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const num = (v: unknown): Dec | null => {
  if (typeof v === 'number' && Number.isFinite(v)) return dec(v);
  if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v))) return dec(v);
  return null;
};
const near = (a: Dec, b: Dec, tolerance = '0.05'): boolean => {
  const diff = sub(a, b);
  return (diff < 0n ? dec(0) - diff : diff) <= dec(tolerance);
};

function validateParty(
  party: unknown,
  path: 'issuer' | 'receiver',
  errors: EtaIssue[]
): void {
  if (!isObj(party)) {
    errors.push({ path, code: 'party_missing', message: path === 'issuer' ? 'بيانات المُصدِر مطلوبة' : 'بيانات المستلم مطلوبة' });
    return;
  }
  const type = String(party.type || '');
  const allowed = path === 'issuer' ? ['B', 'P'] : ['B', 'P', 'F'];
  if (!allowed.includes(type)) {
    errors.push({ path: `${path}.type`, code: 'party_type', message: `نوع ${path === 'issuer' ? 'المُصدِر' : 'المستلم'} غير صالح` });
  }
  const id = String(party.id || '').replace(/[\s-]/g, '');
  if (type === 'B' && !/^\d{9}$/.test(id)) {
    errors.push({ path: `${path}.id`, code: 'tax_id', message: 'الرقم الضريبي للمنشأة يجب أن يكون 9 أرقام' });
  } else if (type === 'P' && !/^\d{14}$/.test(id)) {
    errors.push({ path: `${path}.id`, code: 'national_id', message: 'الرقم القومي للفرد يجب أن يكون 14 رقمًا' });
  } else if (type === 'F' && !id) {
    errors.push({ path: `${path}.id`, code: 'party_id', message: 'معرّف المستلم الأجنبي مطلوب' });
  }
  if (!String(party.name || '').trim()) {
    errors.push({ path: `${path}.name`, code: 'party_name', message: 'الاسم مطلوب' });
  }
  const address = party.address;
  if (!isObj(address)) {
    errors.push({ path: `${path}.address`, code: 'address_missing', message: 'العنوان مطلوب' });
    return;
  }
  if (path === 'issuer' && !String(address.branchID ?? '').trim()) {
    errors.push({ path: 'issuer.address.branchID', code: 'branch_id', message: 'كود الفرع (branchID) مطلوب للمُصدِر' });
  }
  if (!/^[A-Z]{2}$/.test(String(address.country || ''))) {
    errors.push({ path: `${path}.address.country`, code: 'country', message: 'كود الدولة يجب أن يكون حرفين (EG)' });
  }
  if (type !== 'F') {
    for (const key of ['governate', 'regionCity', 'street', 'buildingNumber'] as const) {
      if (!String(address[key] || '').trim()) {
        errors.push({ path: `${path}.address.${key}`, code: 'address_field', message: `حقل العنوان ${key} مطلوب` });
      }
    }
  }
}

/**
 * تحقق بنيوي وحسابي من مستند ETA جاهز (مبني هنا أو قادم من الخارج).
 * لا يتصل بالمصلحة ولا يوقّع؛ غياب التوقيع تحذير لأنه مطلوب قبل الإرسال فقط.
 */
export function validateEtaDocument(payload: unknown): EtaValidation {
  const errors: EtaIssue[] = [];
  const warnings: EtaIssue[] = [];
  if (!isObj(payload)) {
    return { errors: [{ path: '$', code: 'not_object', message: 'المستند يجب أن يكون كائن JSON' }], warnings };
  }

  validateParty(payload.issuer, 'issuer', errors);
  validateParty(payload.receiver, 'receiver', errors);

  if (!['I', 'C', 'D'].includes(String(payload.documentType || ''))) {
    errors.push({ path: 'documentType', code: 'document_type', message: 'نوع المستند يجب أن يكون I أو C أو D' });
  }
  const version = String(payload.documentTypeVersion || '');
  if (!['1.0', '0.9'].includes(version)) {
    errors.push({ path: 'documentTypeVersion', code: 'version', message: 'إصدار المستند يجب أن يكون 1.0' });
  } else if (version === '0.9') {
    warnings.push({ path: 'documentTypeVersion', code: 'version_old', message: 'الإصدار 0.9 قديم — يُفضّل 1.0' });
  }
  const issuedAt = Date.parse(String(payload.dateTimeIssued || ''));
  if (Number.isNaN(issuedAt)) {
    errors.push({ path: 'dateTimeIssued', code: 'issued_at', message: 'تاريخ/وقت الإصدار غير صالح (ISO 8601)' });
  } else if (issuedAt > Date.now() + 5 * 60 * 1000) {
    warnings.push({ path: 'dateTimeIssued', code: 'issued_future', message: 'تاريخ الإصدار في المستقبل' });
  }
  if (!/^\d{4}$/.test(String(payload.taxpayerActivityCode || ''))) {
    errors.push({ path: 'taxpayerActivityCode', code: 'activity_code', message: 'كود نشاط الممول يجب أن يكون 4 أرقام' });
  }
  if (!String(payload.internalID || '').trim()) {
    errors.push({ path: 'internalID', code: 'internal_id', message: 'الرقم الداخلي للمستند مطلوب' });
  }

  const lines = Array.isArray(payload.invoiceLines) ? payload.invoiceLines : null;
  if (!lines || lines.length === 0) {
    errors.push({ path: 'invoiceLines', code: 'lines_missing', message: 'يجب بند واحد على الأقل' });
    return { errors, warnings };
  }

  const extraDiscount = num(payload.extraDiscountAmount) ?? dec(0);
  let salesSum = dec(0);
  let discountSum = dec(0);
  let itemsDiscountSum = dec(0);
  const lineNets: Dec[] = [];
  const taxByType = new Map<string, Dec>();

  lines.forEach((raw, i) => {
    const at = `invoiceLines[${i}]`;
    if (!isObj(raw)) {
      errors.push({ path: at, code: 'line_not_object', message: 'البند غير صالح' });
      lineNets.push(dec(0));
      return;
    }
    if (!String(raw.description || '').trim()) {
      errors.push({ path: `${at}.description`, code: 'description', message: 'وصف البند مطلوب' });
    }
    const itemType = String(raw.itemType || '');
    const itemCode = String(raw.itemCode || '').trim();
    if (itemType === 'GS1') {
      if (!/^\d{8,14}$/.test(itemCode)) {
        errors.push({ path: `${at}.itemCode`, code: 'gs1_code', message: 'كود GS1 يجب أن يكون أرقامًا (8–14 رقمًا)' });
      }
    } else if (itemType === 'EGS') {
      if (!/^EGS-/i.test(itemCode)) {
        errors.push({ path: `${at}.itemCode`, code: 'egs_code', message: 'كود EGS يجب أن يبدأ بـ EGS-' });
      }
    } else {
      errors.push({ path: `${at}.itemType`, code: 'item_type', message: 'نوع كود الصنف يجب أن يكون GS1 أو EGS' });
    }
    if (!ETA_UNIT_TYPES.has(String(raw.unitType || '').toUpperCase())) {
      errors.push({ path: `${at}.unitType`, code: 'unit_type', message: 'كود وحدة القياس غير معروف في ETA' });
    }
    const quantity = num(raw.quantity);
    if (!quantity || !gt(quantity, 0)) {
      errors.push({ path: `${at}.quantity`, code: 'quantity', message: 'كمية البند يجب أن تكون أكبر من صفر' });
    }
    const unitValue = isObj(raw.unitValue) ? raw.unitValue : null;
    const amountEgp = unitValue ? num(unitValue.amountEGP) : null;
    if (!unitValue || !amountEgp || amountEgp < 0n) {
      errors.push({ path: `${at}.unitValue.amountEGP`, code: 'unit_value', message: 'سعر الوحدة بالجنيه مطلوب وغير سالب' });
    }
    const currencySold = String(unitValue?.currencySold || '');
    if (!/^[A-Z]{3}$/.test(currencySold)) {
      errors.push({ path: `${at}.unitValue.currencySold`, code: 'currency', message: 'عملة البيع يجب أن تكون كودًا من 3 حروف' });
    } else if (currencySold !== 'EGP') {
      const amountSold = num(unitValue?.amountSold);
      const rate = num(unitValue?.currencyExchangeRate);
      if (!amountSold || !gt(amountSold, 0) || !rate || !gt(rate, 0)) {
        errors.push({ path: `${at}.unitValue`, code: 'foreign_value', message: 'البيع بعملة أجنبية يتطلب amountSold وسعر الصرف' });
      }
    }
    const salesTotal = num(raw.salesTotal);
    const discountObj = isObj(raw.discount) ? raw.discount : null;
    const discount = discountObj ? num(discountObj.amount) : null;
    const netTotal = num(raw.netTotal);
    const itemsDiscount = num(raw.itemsDiscount) ?? dec(0);
    const total = num(raw.total);
    if (salesTotal === null || discount === null || netTotal === null || total === null) {
      errors.push({ path: at, code: 'line_amounts', message: 'مبالغ البند (salesTotal/discount/netTotal/total) مطلوبة' });
      lineNets.push(dec(0));
      return;
    }
    if (quantity && amountEgp && !near(salesTotal, mul(quantity, amountEgp))) {
      errors.push({ path: `${at}.salesTotal`, code: 'sales_total', message: 'إجمالي البند لا يساوي الكمية × سعر الوحدة' });
    }
    if (discount < 0n || gt(discount, salesTotal)) {
      errors.push({ path: `${at}.discount.amount`, code: 'discount', message: 'خصم البند غير صالح' });
    }
    if (!near(netTotal, sub(salesTotal, discount))) {
      errors.push({ path: `${at}.netTotal`, code: 'net_total', message: 'صافي البند لا يساوي الإجمالي ناقص الخصم' });
    }
    salesSum = add(salesSum, salesTotal);
    discountSum = add(discountSum, discount);
    itemsDiscountSum = add(itemsDiscountSum, itemsDiscount);
    lineNets.push(netTotal);

    const taxable = Array.isArray(raw.taxableItems) ? raw.taxableItems : [];
    let taxableSum = dec(0);
    taxable.forEach((taxRaw, j) => {
      const tat = `${at}.taxableItems[${j}]`;
      if (!isObj(taxRaw)) {
        errors.push({ path: tat, code: 'tax_not_object', message: 'بند الضريبة غير صالح' });
        return;
      }
      const taxType = String(taxRaw.taxType || '');
      if (!/^T\d+$/.test(taxType)) {
        errors.push({ path: `${tat}.taxType`, code: 'tax_type', message: 'نوع الضريبة يجب أن يكون مثل T1' });
      }
      if (!/^[A-Z]\d{3}$/.test(String(taxRaw.subType || ''))) {
        errors.push({ path: `${tat}.subType`, code: 'tax_subtype', message: 'النوع الفرعي للضريبة يجب أن يكون مثل V009' });
      }
      const rate = num(taxRaw.rate);
      const amount = num(taxRaw.amount);
      if (!rate || rate < 0n || gt(rate, dec(100)) || !amount || amount < 0n) {
        errors.push({ path: tat, code: 'tax_amount', message: 'نسبة/قيمة الضريبة غير صالحة' });
        return;
      }
      taxableSum = add(taxableSum, amount);
      taxByType.set(taxType, add(taxByType.get(taxType) ?? dec(0), amount));
    });
    if (!near(total, sub(add(netTotal, taxableSum), itemsDiscount))) {
      errors.push({ path: `${at}.total`, code: 'line_total', message: 'إجمالي البند لا يساوي الصافي + الضريبة' });
    }
  });

  // ضريبة كل بند على صافيّه بعد نصيبه من الخصم الإضافي
  const netAmountExpected = sub(salesSum, discountSum);
  lines.forEach((raw, i) => {
    if (!isObj(raw) || !Array.isArray(raw.taxableItems)) return;
    const extraShare = gt(netAmountExpected, 0) && gt(extraDiscount, 0)
      ? div(mul(extraDiscount, lineNets[i]), netAmountExpected)
      : dec(0);
    const taxBase = sub(lineNets[i], extraShare);
    raw.taxableItems.forEach((taxRaw, j) => {
      if (!isObj(taxRaw)) return;
      const rate = num(taxRaw.rate);
      const amount = num(taxRaw.amount);
      if (rate && amount && !near(amount, percentOf(taxBase, rate))) {
        errors.push({
          path: `invoiceLines[${i}].taxableItems[${j}].amount`,
          code: 'tax_calc',
          message: 'قيمة الضريبة لا تساوي النسبة × صافي البند بعد الخصم الإضافي',
        });
      }
    });
  });

  const header = (key: string): Dec | null => num(payload[key]);
  const totalSales = header('totalSalesAmount');
  const totalDiscount = header('totalDiscountAmount');
  const netAmount = header('netAmount');
  const totalAmount = header('totalAmount');
  const totalItemsDiscount = header('totalItemsDiscountAmount') ?? dec(0);
  if (totalSales === null || !near(totalSales, salesSum)) {
    errors.push({ path: 'totalSalesAmount', code: 'total_sales', message: 'إجمالي المبيعات لا يساوي مجموع البنود' });
  }
  if (totalDiscount === null || !near(totalDiscount, discountSum)) {
    errors.push({ path: 'totalDiscountAmount', code: 'total_discount', message: 'إجمالي الخصم لا يساوي مجموع خصومات البنود' });
  }
  if (netAmount === null || !near(netAmount, netAmountExpected)) {
    errors.push({ path: 'netAmount', code: 'net_amount', message: 'الصافي لا يساوي المبيعات ناقص الخصم' });
  }
  if (!near(totalItemsDiscount, itemsDiscountSum)) {
    errors.push({ path: 'totalItemsDiscountAmount', code: 'items_discount', message: 'إجمالي خصم الأصناف لا يساوي مجموع البنود' });
  }
  if (extraDiscount < 0n || gt(extraDiscount, netAmountExpected)) {
    errors.push({ path: 'extraDiscountAmount', code: 'extra_discount', message: 'الخصم الإضافي أكبر من الصافي' });
  }
  const taxTotals = Array.isArray(payload.taxTotals) ? payload.taxTotals : [];
  let taxSum = dec(0);
  const seenTaxTypes = new Set<string>();
  taxTotals.forEach((taxRaw, i) => {
    if (!isObj(taxRaw)) {
      errors.push({ path: `taxTotals[${i}]`, code: 'tax_total', message: 'إجمالي ضريبة غير صالح' });
      return;
    }
    const taxType = String(taxRaw.taxType || '');
    const amount = num(taxRaw.amount);
    seenTaxTypes.add(taxType);
    if (!amount || !near(amount, taxByType.get(taxType) ?? dec(0))) {
      errors.push({ path: `taxTotals[${i}].amount`, code: 'tax_total', message: 'إجمالي الضريبة لا يساوي مجموع بنودها' });
    }
    if (amount) taxSum = add(taxSum, amount);
  });
  for (const taxType of taxByType.keys()) {
    if (!seenTaxTypes.has(taxType)) {
      errors.push({ path: 'taxTotals', code: 'tax_total_missing', message: `إجمالي ضريبة ${taxType} مفقود` });
    }
  }
  if (totalAmount === null || !near(totalAmount, add(sub(netAmountExpected, extraDiscount), taxSum))) {
    errors.push({ path: 'totalAmount', code: 'total_amount', message: 'إجمالي المستند لا يساوي الصافي ناقص الخصم الإضافي زائد الضريبة' });
  }

  const signatures = payload.signatures;
  if (!Array.isArray(signatures) || signatures.length === 0) {
    warnings.push({ path: 'signatures', code: 'signature_missing', message: 'التوقيع الإلكتروني مطلوب قبل الإرسال للمصلحة (غير مُنفّذ في هذه المرحلة)' });
  }
  return { errors, warnings };
}

/* ═════════ src/lib/font-scale.ts (مدمج) ═════════ */
/**
 * مقياس الخط المركزي — مضاعف واحد يمر عليه مقياس الخطوط كله
 * (--fs-r* في src/design/foundations.css). 1 = الوضع الحالي بالحرف.
 */
export const DEFAULT_FONT_SCALE = 1;
export const FONT_SCALE_KEY = 'design.font_scale.v1';
const LS_KEY__fontscale = 'bravo_font_scale_v1';
const MIN__fontscale = 0.85, MAX__fontscale = 1.25;

export function clampFontScale(v: unknown): number {
  if (v === null || v === undefined || v === '') return DEFAULT_FONT_SCALE;
  const n = Number(v);
  if (!Number.isFinite(n)) return DEFAULT_FONT_SCALE;
  return Math.round(Math.min(MAX__fontscale, Math.max(MIN__fontscale, n)) * 100) / 100;
}

export function applyFontScale(v: number): void {
  if (typeof document === 'undefined') return;
  document.documentElement.style.setProperty('--font-scale', String(clampFontScale(v)));
}

export function loadLocalFontScale(): number {
  try { return clampFontScale(window.localStorage.getItem(LS_KEY__fontscale)); } catch { return DEFAULT_FONT_SCALE; }
}

export async function loadFontScale(): Promise<number> {
  const local = loadLocalFontScale();
  try {
    const res = await fetch(`/api/settings?key=${FONT_SCALE_KEY}`, { cache: 'no-store' });
    if (!res.ok) return local;
    const json = (await res.json()) as { values?: Record<string, unknown> };
    let v = json.values?.[FONT_SCALE_KEY];
    if (typeof v === 'string') { try { v = JSON.parse(v); } catch { /* ignore */ } }
    return v == null ? local : clampFontScale(v);
  } catch {
    return local;
  }
}

export async function saveFontScale(v: number): Promise<boolean> {
  try { window.localStorage.setItem(LS_KEY__fontscale, String(v)); } catch { /* ignore */ }
  const res = await putSetting(FONT_SCALE_KEY, clampFontScale(v)).catch(() => null);
  return !!res?.ok;
}

export function useApplyFontScale(): void {
  useEffect(() => {
    applyFontScale(loadLocalFontScale());
    let alive = true;
    void loadFontScale().then((v) => { if (alive) applyFontScale(v); });
    return () => { alive = false; };
  }, []);
}

/* ═════════ src/lib/font-stack.ts (مدمج) ═════════ */
/**
 * مصادر الخطوط: src/design/fonts/{arabic,english,french}.css
 * وخط الأرقام: src/design/numbers.css.
 * المستندات المستقرة (PDF / PNG / Excel) ما ترثش متغيرات الواجهة، فبنقرأ
 * القيمة من :root وقت التصدير بدل ما نكتب نسخة تانية من الـ stack.
 */
export type FontToken = '--font-ar' | '--font-en' | '--font-fr' | '--font-number';

export function cssFontStack(token: FontToken): string {
  if (typeof window === 'undefined') return 'sans-serif';
  const stack = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  return stack || 'sans-serif';
}

/** أول عائلة في الـ stack — الاسم الصالح لحقول الخط في Excel/Canvas. */
export function cssFontName(token: FontToken): string {
  const first = cssFontStack(token).split(',')[0].trim().replace(/^['"]|['"]$/g, '');
  return first || 'sans-serif';
}

/* ═════════ src/lib/image-upload.ts (مدمج) ═════════ */
/* نظام موحد لإضافة صور (الموردين / المواد الخام / التركيبات / المنتجات).
 * بعد اختيار الصورة يفتح حوار يسأل المستخدم: الاحتفاظ بالخلفية أم إزالتها تلقائياً.
 * تعمل بالكامل داخل المتصفح، وإزالة الخلفية تتم محلياً عبر @imgly/background-removal.
 */

export function fileToDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}



export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function downscaleForRemoval(src: string, maxDim = 640): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      let w = img.width;
      let h = img.height;
      if (!w || !h) { resolve(src); return; }
      if (Math.max(w, h) <= maxDim) { resolve(src); return; }
      const r = Math.min(maxDim / w, maxDim / h);
      w = Math.round(w * r);
      h = Math.round(h * r);
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d');
      if (!ctx) { resolve(src); return; }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(c.toDataURL('image/jpeg', policyCompressionQuality(0.85)));
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });
}

/**
 * تنظيف الحواف بعد إزالة الخلفية — إزالة البقع نهائياً.
 * - أي بكسل غير معبأ بالكامل (شفاف/شبه شفاف) يُستبدل لونه بلون أقرب بكسل معبأ
 *   (decontamination) فيختفي الهالة البيضاء/الملونة نهائياً.
 * - أي بكسل شبه شفاف حوله بكسلز شفافة يُقطع (شفاف تماماً) ليزيل البقع الخشنة.
 */
function defringeImage(dataUrl: string, erode = 1): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        const ctx = c.getContext('2d');
        if (!ctx) { resolve(dataUrl); return; }
        ctx.drawImage(img, 0, 0);
        const d = ctx.getImageData(0, 0, c.width, c.height);
        const px = d.data;
        const W = c.width;
        const H = c.height;
        const out = new Uint8ClampedArray(px);

        const alphaAt = (x: number, y: number) => px[(y * W + x) * 4 + 3];
        const nearestSolidColor = (sx: number, sy: number): { r: number; g: number; b: number } | null => {
          // نصف قطر 4 بدل 8: أسرع بشكل كبير، ونادراً ما يحتاج الهالات أكثر من 3-4 بكسلات
          for (let r = 1; r <= 4; r++) {
            for (let dy = -r; dy <= r; dy++) {
              for (let dx = -r; dx <= r; dx++) {
                if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
                const nx = sx + dx;
                const ny = sy + dy;
                if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
                if (alphaAt(nx, ny) > 245) {
                  return {
                    r: px[(ny * W + nx) * 4],
                    g: px[(ny * W + nx) * 4 + 1],
                    b: px[(ny * W + nx) * 4 + 2],
                  };
                }
              }
            }
          }
          return null;
        };

        // خطوة 1: تآكل أقوى — أي بكسل شبه شفاف محاط ببكسلات شفافة يُقطع نهائياً
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            const i = (y * W + x) * 4;
            const a = px[i + 3];
            if (a > 0 && a < 255) {
              let solid = 0;
              let transparent = 0;
              for (let dy = -erode; dy <= erode; dy++) {
                for (let dx = -erode; dx <= erode; dx++) {
                  const nx = x + dx;
                  const ny = y + dy;
                  if (nx >= 0 && ny >= 0 && nx < W && ny < H) {
                    const na = alphaAt(nx, ny);
                    if (na > 200) solid++;
                    else if (na < 30) transparent++;
                  }
                }
              }
              // التآكل الأكثر صرامة: يقطع أي بكسل شبه شفاف حوله شفافية أكثر من اللون
              if (transparent > solid && transparent >= 2) {
                out[i + 3] = 0;
              }
            }
          }
        }

        // خطوة 2: تسوية الحواف الصلبة — أي بكسل معبأ بالكامل محاط بـ 4 بكسلات شفافة
        // هو «ذيل/نتوء» ملتصق بالحواف، يُقطع نهائياً (يزيل بقايا الحواف الخشنة).
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            const i = (y * W + x) * 4;
            if (out[i + 3] >= 250) {
              let trans = 0;
              for (let dy = -1; dy <= 1; dy++) {
                for (let dx = -1; dx <= 1; dx++) {
                  if (dx === 0 && dy === 0) continue;
                  const nx = x + dx;
                  const ny = y + dy;
                  if (nx >= 0 && ny >= 0 && nx < W && ny < H && out[(ny * W + nx) * 4 + 3] < 30) trans++;
                }
              }
              if (trans >= 4) out[i + 3] = 0;
            }
          }
        }

        // خطوة 3: الاحتفاظ بأكبر المكونات المتصلة فقط — إزالة نهائية لأي بقع منفصلة.
        // نجمع كل الجزر المتصلة (8-اتجاهات) مع تخزين رقم المكوّن لكل بكسل،
        // ثم نمسح كل المكوّنات عدا الأكبر + الأجزاء الحقيقية الكبيرة الواضحة
        // (أي مكوّن حجمه ≥ نسبة من الجسم الرئيسي).
        // هذا يزيل كل البقع البيضاء/الملونة في الجوانب والفضاء مهما كان حجمها،
        // مع الحفاظ على المنتجات المركّبة من أكثر من جزء (غطاء، يد، ملحق...).
        // عتبة شمول منخفضة (alpha > 40): تدخل كل البكسلات شبه الشفافة في عدّ المكوّنات،
        // فيبقى الجسم بهالته مكوّن واحد ضخم، بينما كل البقع/الحبيبات الشفافة الباهتة
        // المنفصلة عن الجسم تصبح مكوّنات صغيرة مستقلة تُحذف نهائياً مهما كان لونها أو خفاؤها.
        const alive = (x: number, y: number) => out[(y * W + x) * 4 + 3] > 40;
        const visited = new Uint8Array(W * H);
        const stack = new Int32Array(Math.max(64, W * H));
        const compOf = new Uint32Array(W * H);
        const compSizes: number[] = [];
        for (let sy = 0; sy < H; sy++) {
          for (let sx = 0; sx < W; sx++) {
            const idx = sy * W + sx;
            if (visited[idx] || !alive(sx, sy)) continue;
            const cid = compSizes.length;
            let top = 0;
            let compLen = 0;
            stack[top++] = idx;
            visited[idx] = 1;
            while (top > 0) {
              const cur = stack[--top];
              compOf[cur] = cid;
              compLen++;
              const cx = cur % W;
              const cy = (cur / W) | 0;
              if (cx > 0) { const n = cur - 1; if (!visited[n] && alive(cx - 1, cy)) { visited[n] = 1; stack[top++] = n; } }
              if (cx < W - 1) { const n = cur + 1; if (!visited[n] && alive(cx + 1, cy)) { visited[n] = 1; stack[top++] = n; } }
              if (cy > 0) { const n = cur - W; if (!visited[n] && alive(cx, cy - 1)) { visited[n] = 1; stack[top++] = n; } }
              if (cy < H - 1) { const n = cur + W; if (!visited[n] && alive(cx, cy + 1)) { visited[n] = 1; stack[top++] = n; } }
              if (cx > 0 && cy > 0) { const n = cur - W - 1; if (!visited[n] && alive(cx - 1, cy - 1)) { visited[n] = 1; stack[top++] = n; } }
              if (cx < W - 1 && cy > 0) { const n = cur - W + 1; if (!visited[n] && alive(cx + 1, cy - 1)) { visited[n] = 1; stack[top++] = n; } }
              if (cx > 0 && cy < H - 1) { const n = cur + W - 1; if (!visited[n] && alive(cx - 1, cy + 1)) { visited[n] = 1; stack[top++] = n; } }
              if (cx < W - 1 && cy < H - 1) { const n = cur + W + 1; if (!visited[n] && alive(cx + 1, cy + 1)) { visited[n] = 1; stack[top++] = n; } }
            }
            compSizes.push(compLen);
          }
        }
        // تحديد المكوّنات المحتفظ بها: الأكبر دائماً + كل ما لا يقل عن 8% منه
        const keep = new Uint8Array(compSizes.length);
        let mainSize = 0;
        for (let ci = 0; ci < compSizes.length; ci++) if (compSizes[ci] > mainSize) mainSize = compSizes[ci];
        const keepMin = Math.max(300, mainSize * 0.08);
        for (let ci = 0; ci < compSizes.length; ci++) {
          if (compSizes[ci] >= keepMin) keep[ci] = 1;
        }
        // تمرير واحد: حذف كل البكسلات التي تنتمي لمكوّن غير محتفظ به (البقع)
        for (let i = 0; i < W * H; i++) {
          if (!alive(i % W, (i / W) | 0)) continue;
          if (!keep[compOf[i]]) out[i * 4 + 3] = 0;
        }

        // خطوة 4: decontamination — أعد لون أي بكسل شبه شفاف من أقرب بكسل معبأ
        // لو ما لقيش لون معبأ قريب (هالة بيضاء/ملونة منعزلة) يُمسح من الأساس.
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            const i = (y * W + x) * 4;
            const a = out[i + 3];
            if (a > 0 && a < 250) {
              const col = nearestSolidColor(x, y);
              if (!col) {
                out[i + 3] = 0;
              } else {
                out[i] = col.r;
                out[i + 1] = col.g;
                out[i + 2] = col.b;
              }
            }
          }
        }

        ctx.clearRect(0, 0, W, H);
        ctx.putImageData(new ImageData(out, W, H), 0, 0);
        resolve(c.toDataURL('image/png'));
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

async function removeImageBackground(src: string, onState?: (label: string, pct?: number) => void): Promise<string> {
  const { removeBackground } = await import('@imgly/background-removal');

  const report = (label: string, pct: number) => {
    onState?.(`${label} ${Math.round(Math.min(Math.max(pct, 0), 100))}%`, Math.round(Math.min(Math.max(pct, 0), 100)));
  };

  const start = Date.now();
  report('جارٍ تجهيز الصورة', 0);

  // تصغير الصورة قبل المعالجة لتقليل وقت الحساب (أسرع وأخف على المعالج)
  // 384 بدل 512: أسرع بشكل ملحوظ دون فقدان دقة إزالة الخلفية المطلوبة
  const smallSrc = await downscaleForRemoval(src, 384);
  report('جارٍ إزالة الخلفية', 5);

  let libRatio = 0;
  const makeConfig = (device: string) => ({
    model: 'isnet_quint8' as const,
    output: { format: 'image/png' as const },
    device,
    proxyToWorker: true,
    progress: (_key: string, current: number, total: number) => {
      const r = total > 0 ? current / total : 0;
      libRatio = Math.max(libRatio, r);
      // خريطة نسبة المكتبة من 5% حتى 85%
      report('جارٍ إزالة الخلفية', 5 + libRatio * 80);
    },
  });

  // CPU أولاً لأنه النموذج الأكثر توفراً من حيث الكاش (warm cache)
  // فلا يُعاد تحميل النموذج من الـ CDN، والرجوع للـ GPU عند الفشل.
  // مع إعادة محاولة تلقائية لتحميل النموذج (أخطاء الاتصال بالـ CDN وقتية غالباً).
  const runWithRetries = async (device: 'gpu' | 'cpu', attempts: number): Promise<Blob> => {
    let last: unknown;
    for (let i = 0; i < attempts; i++) {
      try {
        return await removeBackground(smallSrc, makeConfig(device) as never);
      } catch (e) {
        last = e;
        await new Promise((r) => setTimeout(r, 400));
      }
    }
    throw last;
  };

  let blob: Blob;
  try {
    blob = await runWithRetries('cpu', 1);
  } catch {
    blob = await runWithRetries('gpu', 2);
  }
  const outRaw = await blobToDataUrl(blob);

  report('تنظيف الحواف وإزالة البقع', 88);
  await new Promise((r) => setTimeout(r, 30));
  const out = await defringeImage(outRaw, 2);

  const took = Math.round((Date.now() - start) / 1000);
  report(`تمت الإزالة بنجاح (${took} ثوانٍ)`, 100);
  return out;
}

/**
 * حوار DOM خفيف: يسأل أولاً «مع الخلفية / بدون خلفية»، وعند اختيار «بدون خلفية»
 * يبدأ «جارٍ إزالة الخلفية» بشريط متعدد الألوان وعدّاد + مراحل ملونة بسلاسة.
 * يرجع: بيانات الصورة النهائية (base64) أو null عند الإلغاء.
 */
function askBgDialog(previewSrc: string): Promise<string | null> {
  return new Promise((resolve) => {
    if (typeof document === 'undefined') {
      resolve(previewSrc);
      return;
    }

    const overlay = document.createElement('div');
    overlay.className = 'iu-overlay';

    const card = document.createElement('div');
    card.className = 'iu-card';

    const closeBtn = document.createElement('button');
    closeBtn.textContent = '✕';
    closeBtn.setAttribute('aria-label', 'إلغاء');
    closeBtn.className = 'iu-close';
    card.appendChild(closeBtn);

    const img = document.createElement('img');
    img.src = previewSrc;
    img.alt = '';
    img.className = 'iu-preview iu-lift';

    const title = document.createElement('p');
    title.className = 'iu-title iu-lift';

    const sub = document.createElement('p');
    sub.className = 'iu-sub iu-lift';

    const row = document.createElement('div');
    row.className = 'iu-row';

    // تبديل محتوى الصف بسلاسة (تلاشي قصير)
    const swapContent = (nodes: Node[], dir: 'row' | 'column'): Promise<void> =>
      new Promise((res) => {
        row.style.opacity = '0';
        row.style.transform = 'translateY(var(--p-px-6))';
        setTimeout(() => {
          row.innerHTML = '';
          row.style.flexDirection = dir;
          nodes.forEach((n) => row.appendChild(n));
          requestAnimationFrame(() => {
            row.style.transition = 'opacity .16s ease, transform .18s ease';
            row.style.opacity = '1';
            row.style.transform = 'translateY(0)';
            setTimeout(res, 180);
          });
        }, 150);
      });

    const setTitle = (text: string, tone: 'default' | 'violet' | 'green' | 'red') => {
      title.textContent = text;
      title.className = `iu-title iu-lift iu-title--${tone}`;
    };

    // ===== مراحل ملونة تُمتلئ تباعاً حتى الاكتمال =====
    const chipsWrap = document.createElement('div');
    chipsWrap.className = 'iu-stages';
    const stages = [
      { key: 'prep', label: 'تجهيز' },
      { key: 'remove', label: 'إزالة الخلفية' },
      { key: 'clean', label: 'تنظيف الحواف' },
    ] as const;
    const chipEls = stages.map((s) => {
      const c = document.createElement('span');
      c.textContent = s.label;
      c.className = `iu-stage iu-stage--${s.key} iu-lift`;
      chipsWrap.appendChild(c);
      return { el: c, key: s.key };
    });

    const spin = document.createElement('div');
    spin.className = 'spinner iu-spinner iu-lift';

    const barWrap = document.createElement('div');
    barWrap.className = 'iu-bar-wrap';
    const barFill = document.createElement('div');
    barFill.className = 'iu-bar-fill iu-bar--prep';
    barWrap.appendChild(barFill);

    const msg = document.createElement('p');
    msg.className = 'iu-msg iu-lift';

    const buildButton = (variant: string, text: string): HTMLButtonElement => {
      const b = document.createElement('button');
      b.className = `iu-btn iu-btn--${variant}`;
      b.textContent = text;
      return b;
    };

    // ===== شاشة الاختيار: مع الخلفية / بدون خلفية =====
    const btnKeep = buildButton('keep', 'مع الخلفية');
    const btnRemove = buildButton('remove', 'بدون خلفية');

    row.append(btnRemove, btnKeep);
    card.append(img, title, sub, row);
    overlay.appendChild(card);
    document.body.appendChild(overlay);

    requestAnimationFrame(() => {
      overlay.classList.add('is-open');
      card.classList.add('is-open');
    });

    let done = false;
    let cancelled = false;
    let progressTimer: ReturnType<typeof setInterval> | null = null;
    let phase = 'choice';

    const finish = (value: string | null) => {
      if (done) return;
      done = true;
      if (progressTimer) clearInterval(progressTimer);
      overlay.classList.remove('is-open');
      overlay.classList.add('is-closing');
      setTimeout(() => overlay.remove(), 220);
      resolve(value);
    };

    setTitle('ماذا تريد أن تفعل بالصورة؟', 'default');
    sub.textContent = 'يمكنك إزالة الخلفية تلقائياً لتظهر الصورة بدون خلفية';
    btnKeep.onclick = () => finish(previewSrc);
    // زر الإغلاق شغال دائماً: أثناء الاختيار يلغي (يرجع null)، وأثناء المعالجة/النتيجة يلغي ويحتفظ بالصورة الأصلية
    closeBtn.onclick = () => {
      if (phase === 'choice') {
        finish(null);
      } else {
        cancelled = true;
        finish(previewSrc);
      }
    };

    const pctLabel = (pct: number) => {
      if (pct <= 5) return 'جارٍ تجهيز الصورة';
      if (pct < 86) return 'جارٍ إزالة الخلفية';
      if (pct < 100) return 'تنظيف الحواف وإزالة البقع';
      return 'تمت الإزالة بنجاح';
    };

    const setProgressStyle = (pct: number) => {
      const clamped = Math.min(Math.max(Math.round(pct), 0), 100);
      const isDone = clamped >= 100;
      const tone = isDone ? 'done' : clamped > 85 ? 'clean' : clamped > 5 ? 'remove' : 'prep';
      chipEls.forEach((s) => {
        const on = (s.key === 'prep' && clamped > 0) ||
          (s.key === 'remove' && clamped > 5) ||
          (s.key === 'clean' && clamped > 85) ||
          isDone;
        s.el.classList.toggle('is-on', on);
        s.el.classList.toggle('is-done', isDone);
      });
      barFill.style.width = `${clamped}%`;
      barFill.className = `iu-bar-fill iu-bar--${tone}`;
      msg.textContent = `${pctLabel(clamped)}... ${clamped}%`;
      msg.className = `iu-msg iu-lift iu-msg--${tone}`;
    };

    let retries = 0;
    const progRow = document.createElement('div');
    progRow.className = 'iu-progress-row';
    progRow.append(chipsWrap, spin, barWrap, msg);

    const runRemoval = async () => {
      if (cancelled) return;
      if (phase === 'error') await swapContent([progRow], 'column');
      phase = 'progress';
      setTitle('جارٍ إزالة الخلفية', 'violet');
      sub.textContent = retries > 0
        ? 'جارٍ إزالة الخلفية من جديد — حظ موفق هذه المرة'
        : 'إزالة الخلفية تعمل تلقائياً داخل المتصفح — لحظات وتنتهي';
      setProgressStyle(0);
      // امنح المتصفح فرصة لرسم الواجهة قبل بدء المعالجة الثقيلة (منع الإحساس بالتهنيج)
      await new Promise((r) => setTimeout(r, 80));

      const target = { value: 0 };
      const shown = { value: 0 };
      progressTimer = setInterval(() => {
        const next = shown.value + 1;
        if (next <= target.value) {
          shown.value = next;
          setProgressStyle(next);
        } else if (target.value >= 100 && shown.value >= 100) {
          if (progressTimer) clearInterval(progressTimer);
          progressTimer = null;
        }
      }, 50);

      const removal = removeImageBackground(previewSrc, (_s, pct) => {
        if (typeof pct === 'number') {
          target.value = Math.min(Math.max(pct, 0), 100);
        }
      });

      removal.then(async (out) => {
        if (cancelled) return;
        target.value = 100;
        await new Promise((r) => setTimeout(r, 250));
        if (cancelled) return;
        phase = 'done';
        setTitle('تمت إزالة الخلفية بنجاح', 'green');
        sub.textContent = 'راجع النتيجة ثم أكّد الصورة أو ألغِ';
        img.src = out;
        setProgressStyle(100);

        const btnCancel = buildButton('cancel', 'إلغاء');
        btnCancel.onclick = () => finish(null);

        const btnOk = buildButton('ok', 'تأكيد الصورة');
        btnOk.onclick = () => finish(out);

        await swapContent([btnOk, btnCancel], 'row');
      }).catch(async () => {
        if (cancelled) return;
        phase = 'error';
        setTitle('تعذر إزالة الخلفية', 'red');
        sub.textContent = 'تحقق من اتصال الإنترنت ثم حاول مجدداً';

        const btnRetry = buildButton('remove', 'إعادة المحاولة');
        btnRetry.onclick = () => { retries += 1; void runRemoval(); };

        const btnKeepBack = buildButton('keep', 'إبقاء الصورة بالخلفية');
        btnKeepBack.onclick = () => finish(previewSrc);

        await swapContent([btnRetry, btnKeepBack], 'row');
      });
    };

    const startRemoval = async () => {
      if (phase !== 'choice' || cancelled) return;
      phase = 'progress';
      btnKeep.classList.add('is-disabled');
      btnRemove.classList.add('is-disabled');

      setTitle('جارٍ إزالة الخلفية', 'violet');
      sub.textContent = 'إزالة الخلفية تعمل تلقائياً داخل المتصفح — لحظات وتنتهي';

      const btnKeepSmall = buildButton('keep-small', 'إبقاء الصورة بالخلفية');
      btnKeepSmall.onclick = () => finish(previewSrc);
      progRow.appendChild(btnKeepSmall);

      await swapContent([progRow], 'column');
      await runRemoval();
    };

    btnRemove.onclick = () => void startRemoval();
  });
}

/**
 * التدفق الموحد: تحقق الحجم + قراءة الصورة + حوار (بخلفية / بدون خلفية).
 * يرجع بيانات الصورة النهائية أو null عند الإلغاء.
 */
export async function processImageUpload(file: Blob, maxMB = policyUploadMaxMb(), onError?: (message: string) => void): Promise<string | null> {
  if (file.size > maxMB * 1024 * 1024) {
    onError?.(`حجم الصورة كبير — يرجى اختيار صورة أقل من ${maxMB} ميجابايت`);
    return null;
  }
  const src = await fileToDataUrl(file);
  return askBgDialog(src);
}

/* ═════════ src/lib/invoice-print-settings.ts (مدمج) ═════════ */
/** إعدادات طباعة الفاتورة — مفتاح واحد في جدول settings، يقرأه صفحة الطباعة ويكتبه قسم الإعدادات. */
export const INVOICE_PRINT_SETTING_KEY = 'invoice.print';

export interface InvoicePrintSettings {
  /** نص الملاحظات الافتراضي حين لا تحمل الفاتورة ملاحظة */
  defaultNote: string;
  showTerms: boolean;
  showSignatures: boolean;
}

export const DEFAULT_INVOICE_PRINT_SETTINGS: InvoicePrintSettings = {
  defaultNote: 'شكرًا لثقتكم — نعتز بتعاملكم معنا دائمًا.',
  showTerms: true,
  showSignatures: true,
};

export function normalizeInvoicePrintSettings(raw: unknown): InvoicePrintSettings {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Partial<InvoicePrintSettings>;
  return {
    defaultNote:
      typeof src.defaultNote === 'string'
        ? src.defaultNote.slice(0, 300)
        : DEFAULT_INVOICE_PRINT_SETTINGS.defaultNote,
    showTerms: typeof src.showTerms === 'boolean' ? src.showTerms : DEFAULT_INVOICE_PRINT_SETTINGS.showTerms,
    showSignatures:
      typeof src.showSignatures === 'boolean' ? src.showSignatures : DEFAULT_INVOICE_PRINT_SETTINGS.showSignatures,
  };
}

/* ═════════ src/lib/localization.ts (مدمج) ═════════ */
// نظام الترجمة - الإصدار العربي
export type Locale = 'ar' | 'en' | 'fr';

export const currentLocale: Locale = 'ar';

export const translations = {
  // عام
  app_name: 'BRAVO FORMULA & FACTORY',
  app_description: 'نظام متكامل لإدارة التركيبات والتصنيع',
  
  // القائمة الرئيسية
  nav: {
    dashboard: 'الصفحة الرئيسية',
    raw_materials: 'المواد الخام',
    suppliers: 'الموردون',
    formulas: 'التركيبات',
    formula_lab: 'معمل المنتجات',
    products: 'المنتجات',
    production: 'التصنيع',
    inventory: 'المخازن',
    sales: 'المبيعات',
    invoices: 'الفواتير',
    customers: 'العملاء',
    debts: 'المديونيات',
    expenses: 'المصروفات',
    reports: 'التقارير',
    academy: 'كورسات',
    books: 'الكتب الرقمية',
    settings: 'الإعدادات',
    users: 'المستخدمون',
    logout: 'تسجيل الخروج',
  },
  
  // الأزرار العامة
  buttons: {
    add: 'إضافة',
    edit: 'تعديل',
    delete: 'حذف',
    save: 'حفظ',
    cancel: 'إلغاء',
    confirm: 'تأكيد',
    close: 'إغلاق',
    search: 'بحث',
    filter: 'تصفية',
    export: 'تصدير',
    import: 'استيراد',
    print: 'طباعة',
    share: 'مشاركة',
    copy: 'نسخ',
    refresh: 'تحديث',
    back: 'رجوع',
    next: 'التالي',
    previous: 'السابق',
    view: 'عرض',
    details: 'التفاصيل',
    select: 'اختيار',
    select_all: 'اختيار الكل',
    deselect_all: 'إلغاء الاختيار',
    apply: 'تطبيق',
    reset: 'إعادة تعيين',
    calculate: 'حساب',
    create: 'إنشاء',
    duplicate: 'تكرار',
    archive: 'أرشفة',
    restore: 'استعادة',
  },
  
  // الرسائل
  messages: {
    success: 'تمت العملية بنجاح',
    error: 'حدث خطأ',
    warning: 'تحذير',
    info: 'معلومة',
    confirm_delete: 'هل أنت متأكد من الحذف؟',
    confirm_cancel: 'هل أنت متأكد من الإلغاء؟',
    no_data: 'لا توجد بيانات',
    loading: 'جاري التحميل...',
    saving: 'جاري الحفظ...',
    saved: 'تم الحفظ',
    deleted: 'تم الحذف',
    updated: 'تم التحديث',
    created: 'تم الإنشاء',
    required_field: 'هذا الحقل مطلوب',
    invalid_value: 'قيمة غير صالحة',
    connection_error: 'خطأ في الاتصال',
    offline: 'أنت غير متصل بالإنترنت',
    online: 'تم الاتصال بالإنترنت',
    sync_in_progress: 'جاري المزامنة...',
    sync_complete: 'تمت المزامنة',
  },
  
  // المواد الخام
  raw_materials: {
    title: 'المواد الخام',
    add_new: 'إضافة مادة خام',
    edit: 'تعديل المادة الخام',
    code: 'الكود',
    name: 'الاسم',
    scientific_name: 'الاسم العلمي',
    inci_name: 'اسم INCI',
    category: 'التصنيف',
    supplier: 'المورد',
    unit: 'الوحدة',
    function: 'الوظيفة',
    description: 'الوصف',
    usages: 'الاستخدامات',
    current_price: 'السعر الحالي',
    current_quantity: 'الكمية الحالية',
    reserved_quantity: 'الكمية المحجوزة',
    available_quantity: 'الكمية المتاحة',
    min_stock: 'الحد الأدنى',
    max_stock: 'الحد الأقصى',
    storage_conditions: 'ظروف التخزين',
    safety_instructions: 'تعليمات السلامة',
    warnings: 'التحذيرات',
    substitutes: 'البدائل',
    price_history: 'سجل الأسعار',
    related_formulas: 'التركيبات المرتبطة',
    low_stock: 'مخزون منخفض',
    out_of_stock: 'نفذ من المخزون',
  },
  
  // الموردون
  suppliers: {
    title: 'الموردون',
    add_new: 'إضافة مورد',
    edit: 'تعديل المورد',
    code: 'الكود',
    name: 'الاسم',
    contact_person: 'مسؤول التواصل',
    phone: 'الهاتف',
    email: 'البريد الإلكتروني',
    address: 'العنوان',
    balance: 'الرصيد',
    notes: 'ملاحظات',
  },
  
  // التركيبات
  formulas: {
    title: 'التركيبات',
    add_new: 'إضافة تركيبة',
    edit: 'تعديل التركيبة',
    code: 'الكود',
    name: 'الاسم',
    category: 'التصنيف',
    description: 'الوصف',
    base_batch_size: 'حجم الطلبية الأساسي',
    batch_unit: 'وحدة الطلبية',
    target_ph: 'درجة الحموضة المستهدفة',
    target_viscosity: 'اللزوجة المستهدفة',
    status: 'الحالة',
    version: 'الإصدار',
    ingredients: 'المكونات',
    steps: 'خطوات التصنيع',
    add_ingredient: 'إضافة مكون',
    add_step: 'إضافة خطوة',
    percentage: 'النسبة',
    quantity: 'الكمية',
    total_percentage: 'إجمالي النسب',
    total_cost: 'إجمالي التكلفة',
    material_cost: 'تكلفة المادة',
    notes: 'ملاحظات',
    safety_instructions: 'تعليمات السلامة',
    storage_instructions: 'تعليمات التخزين',
    packaging_instructions: 'تعليمات التعبئة',
    compare_versions: 'مقارنة الإصدارات',
    create_new_version: 'إنشاء إصدار جديد',
    status_draft: 'مسودة',
    status_testing: 'تحت الاختبار',
    status_approved: 'معتمدة',
    status_archived: 'مؤرشفة',
  },
  
  // معمل المنتجات
  formula_lab: {
    title: 'تكلفة وتسعير الطلبية',
    calculate: 'حساب التركيبة',
    batch_size: 'حجم الطلبية',
    scale_recipe: 'تغيير حجم الطلبية',
    cost_breakdown: 'تفاصيل التكلفة',
    raw_materials_cost: 'تكلفة المواد الخام',
    packaging_cost: 'تكلفة التعبئة',
    labor_cost: 'تكلفة العمالة',
    electricity_cost: 'تكلفة الكهرباء',
    water_cost: 'تكلفة المياه',
    transport_cost: 'تكلفة النقل',
    overhead_cost: 'المصروفات العامة',
    other_costs: 'مصروفات أخرى',
    wastage: 'الفاقد',
    profit_margin: 'هامش الربح',
    selling_price: 'سعر البيع',
    save_formula: 'حفظ التركيبة',
    copy_formula: 'نسخ التركيبة',
    percentage_warning: 'تحذير: مجموع النسب',
    stock_warning: 'تحذير: مخزون غير كافٍ',
  },
  
  // المنتجات
  products: {
    title: 'المنتجات',
    add_new: 'إضافة منتج',
    edit: 'تعديل المنتج',
    code: 'الكود',
    sku: 'رمز المنتج',
    name: 'الاسم',
    category: 'التصنيف',
    formula: 'التركيبة',
    formula_version: 'إصدار التركيبة',
    description: 'الوصف',
    package_size: 'حجم العبوة',
    package_unit: 'وحدة العبوة',
    packaging: 'التعبئة',
    production_cost: 'تكلفة الإنتاج',
    wholesale_price: 'سعر الجملة',
    retail_price: 'سعر التجزئة',
    current_quantity: 'الكمية الحالية',
    min_stock: 'الحد الأدنى',
  },
  
  // التصنيع
  production: {
    title: 'التصنيع',
    batches: 'طلبيات التصنيع',
    add_batch: 'إضافة طلبية تصنيع',
    batch_number: 'رقم الطلبية',
    product: 'المنتج',
    formula_version: 'إصدار التركيبة',
    planned_quantity: 'الكمية المخططة',
    actual_quantity: 'الكمية الفعلية',
    wastage: 'الفاقد',
    wastage_percentage: 'نسبة الفاقد',
    wastage_reason: 'سبب الفاقد',
    status: 'الحالة',
    planned_start: 'بداية مخططة',
    planned_end: 'نهاية مخططة',
    actual_start: 'بداية فعلية',
    actual_end: 'نهاية فعلية',
    total_cost: 'التكلفة الإجمالية',
    cost_per_unit: 'تكلفة الوحدة',
    check_stock: 'فحص المخزون',
    reserve_materials: 'حجز المواد',
    start_production: 'بدء التصنيع',
    complete_production: 'إنهاء التصنيع',
    quality_check: 'فحص الجودة',
    status_draft: 'مسودة',
    status_planned: 'مخطط',
    status_in_progress: 'جاري التصنيع',
    status_quality_check: 'فحص الجودة',
    status_completed: 'مكتمل',
    status_cancelled: 'ملغي',
    materials_required: 'المواد المطلوبة',
    materials_consumed: 'المواد المستهلكة',
  },
  
  // المخازن
  inventory: {
    title: 'المخازن',
    raw_materials: 'مخزون المواد الخام',
    products: 'مخزون المنتجات',
    packaging: 'مخزون التعبئة',
    movements: 'حركات المخزون',
    add_movement: 'إضافة حركة',
    item: 'الصنف',
    movement_type: 'نوع الحركة',
    quantity: 'الكمية',
    quantity_before: 'الكمية قبل',
    quantity_after: 'الكمية بعد',
    reference: 'المرجع',
    movement_purchase: 'شراء',
    movement_manual_add: 'إضافة يدوية',
    movement_production: 'استهلاك تصنيع',
    movement_sale: 'بيع',
    movement_return: 'مرتجع',
    movement_damaged: 'تالف',
    movement_expired: 'منتهي الصلاحية',
    movement_adjustment: 'تعديل',
    movement_transfer: 'نقل',
    low_stock_alert: 'تنبيه مخزون منخفض',
    expiring_soon: 'قرب انتهاء الصلاحية',
    inventory_value: 'قيمة المخزون',
  },
  
  // المبيعات
  sales: {
    title: 'المبيعات',
    new_sale: 'عملية بيع جديدة',
    customer: 'العميل',
    products: 'المنتجات',
    quantity: 'الكمية',
    unit_price: 'سعر الوحدة',
    discount: 'الخصم',
    tax: 'الضريبة',
    subtotal: 'المجموع الفرعي',
    total: 'الإجمالي',
    paid: 'المدفوع',
    remaining: 'المتبقي',
    payment_method: 'طريقة الدفع',
    confirm_sale: 'تأكيد البيع',
    today_sales: 'مبيعات اليوم',
    month_sales: 'مبيعات الشهر',
  },
  
  // الفواتير
  invoices: {
    title: 'الفواتير',
    add_new: 'إنشاء فاتورة',
    invoice_number: 'رقم الفاتورة',
    customer: 'العميل',
    date: 'التاريخ',
    due_date: 'تاريخ الاستحقاق',
    items: 'البنود',
    subtotal: 'المجموع الفرعي',
    discount: 'الخصم',
    tax: 'الضريبة',
    total: 'الإجمالي',
    paid: 'المدفوع',
    remaining: 'المتبقي',
    status: 'الحالة',
    status_draft: 'مسودة',
    status_confirmed: 'مؤكدة',
    status_paid: 'مدفوعة',
    status_partially_paid: 'مدفوعة جزئياً',
    status_cancelled: 'ملغية',
    print: 'طباعة الفاتورة',
    download_pdf: 'تحميل PDF',
    send: 'إرسال للعميل',
  },
  
  // العملاء
  customers: {
    title: 'العملاء',
    add_new: 'إضافة عميل',
    edit: 'تعديل العميل',
    code: 'الكود',
    name: 'الاسم',
    phone: 'الهاتف',
    email: 'البريد الإلكتروني',
    address: 'العنوان',
    credit_limit: 'الحد الائتماني',
    balance: 'الرصيد',
    total_purchases: 'إجمالي المشتريات',
    total_payments: 'إجمالي المدفوعات',
    account_statement: 'كشف الحساب',
    invoices: 'الفواتير',
    payments: 'المدفوعات',
  },
  
  // المديونيات
  debts: {
    title: 'المديونيات',
    customer: 'العميل',
    total_debt: 'إجمالي المديونية',
    overdue: 'متأخرة',
    due_soon: 'مستحقة قريباً',
    add_payment: 'إضافة دفعة',
    payment_history: 'سجل المدفوعات',
  },
  
  // المصروفات
  expenses: {
    title: 'المصروفات',
    add_new: 'إضافة مصروف',
    category: 'التصنيف',
    amount: 'المبلغ',
    date: 'التاريخ',
    description: 'الوصف',
    reference: 'المرجع',
    payment_method: 'طريقة الدفع',
    cat_electricity: 'كهرباء',
    cat_water: 'مياه',
    cat_labor: 'عمالة',
    cat_transport: 'نقل',
    cat_rent: 'إيجار',
    cat_maintenance: 'صيانة',
    cat_marketing: 'تسويق',
    cat_general: 'مصروفات عامة',
    cat_other: 'أخرى',
  },
  
  // التقارير
  reports: {
    title: 'التقارير',
    sales_report: 'تقرير المبيعات',
    profit_report: 'تقرير الأرباح',
    cost_report: 'تقرير التكاليف',
    inventory_report: 'تقرير المخزون',
    raw_materials_report: 'تقرير المواد الخام',
    production_report: 'تقرير التصنيع',
    wastage_report: 'تقرير الفاقد',
    customers_report: 'تقرير العملاء',
    debts_report: 'تقرير المديونيات',
    expenses_report: 'تقرير المصروفات',
    top_products: 'أكثر المنتجات مبيعاً',
    top_materials: 'أكثر المواد استخداماً',
    date_from: 'من تاريخ',
    date_to: 'إلى تاريخ',
    generate: 'إنشاء التقرير',
    export_excel: 'تصدير Excel',
    export_pdf: 'تصدير PDF',
  },
  
  // الأكاديمية
  academy: {
    title: 'كورسات',
    lessons: 'الدروس',
    categories: 'التصنيفات',
    lesson: 'الدرس',
    introduction: 'المقدمة',
    materials: 'المواد',
    formula: 'التركيبة',
    steps: 'الخطوات',
    temperature: 'درجة الحرارة',
    mixing_time: 'زمن الخلط',
    ph: 'درجة الحموضة',
    common_mistakes: 'الأخطاء الشائعة',
    tips: 'النصائح',
    safety: 'السلامة',
    video: 'الفيديو',
    attachments: 'المرفقات',
    mark_complete: 'تحديد كمكتمل',
    save_lesson: 'حفظ الدرس',
  },
  
  // الكتب
  books: {
    title: 'الكتب الرقمية',
    book: 'كتاب',
    author: 'المؤلف',
    pages: 'الصفحات',
    free: 'مجاني',
    paid: 'مدفوع',
    download: 'تحميل',
    read: 'قراءة',
    downloads: 'التحميلات',
  },
  
  // طرق الدفع
  payment_methods: {
    cash: 'نقدي',
    bank_transfer: 'تحويل بنكي',
    vodafone_cash: 'فودافون كاش',
    instapay: 'إنستاباي',
    other: 'أخرى',
  },
  
  // الوحدات
  units: {
    mg: 'مليجرام',
    g: 'جرام',
    kg: 'كيلوجرام',
    ml: 'ملليلتر',
    l: 'لتر',
    piece: 'قطعة',
    percent: 'نسبة مئوية',
  },
  
  // التصنيفات
  categories: {
    detergents: 'المنظفات',
    soap: 'الصابون',
    hair_care: 'العناية بالشعر',
    skin_care: 'العناية بالبشرة',
    personal_care: 'العناية الشخصية',
    raw_materials: 'المواد الخام',
  },
  
  // لوحة التحكم
  dashboard: {
    title: 'الصفحة الرئيسية',
    total_raw_materials: 'إجمالي المواد الخام',
    total_products: 'إجمالي المنتجات',
    total_formulas: 'إجمالي التركيبات',
    inventory_value: 'قيمة المخزون',
    today_sales: 'مبيعات اليوم',
    month_sales: 'مبيعات الشهر',
    total_debts: 'إجمالي المديونيات',
    low_stock_items: 'أصناف منخفضة المخزون',
    recent_production: 'آخر عمليات التصنيع',
    recent_invoices: 'آخر الفواتير',
    sales_chart: 'رسم بياني للمبيعات',
    top_products_chart: 'أكثر المنتجات مبيعاً',
    welcome: 'مرحباً بك في',
    quick_actions: 'إجراءات سريعة',
  },
  
  // الإعدادات
  settings: {
    title: 'الإعدادات',
    general: 'عام',
    organization: 'المؤسسة',
    users: 'المستخدمون',
    roles: 'الأدوار',
    permissions: 'الصلاحيات',
    categories: 'التصنيفات',
    units: 'الوحدات',
    backup: 'النسخ الاحتياطي',
    restore: 'الاستعادة',
    theme: 'المظهر',
    light_mode: 'الوضع الفاتح',
    language: 'اللغة',
    currency: 'العملة',
    tax_settings: 'إعدادات الضريبة',
    invoice_settings: 'إعدادات الفواتير',
    notification_settings: 'إعدادات الإشعارات',
  },
  
  // المستخدمون
  users: {
    title: 'المستخدمون',
    add_new: 'إضافة مستخدم',
    edit: 'تعديل المستخدم',
    name: 'الاسم',
    email: 'البريد الإلكتروني',
    phone: 'الهاتف',
    role: 'الدور',
    permissions: 'الصلاحيات',
    active: 'نشط',
    inactive: 'غير نشط',
    last_login: 'آخر دخول',
    role_admin: 'مدير النظام',
    role_manager: 'مدير',
    role_production_manager: 'مدير إنتاج',
    role_accountant: 'محاسب',
    role_warehouse_manager: 'مسؤول مخزن',
    role_sales_manager: 'مسؤول مبيعات',
    role_user: 'مستخدم',
  },
} as const;
export function t(key: string): string {
  const keys = key.split('.');
  let value: any = translations;
  for (const k of keys) {
    value = value?.[k];
  }
  return typeof value === 'string' ? value : key;
}

// دالة للحصول على الاسم باللغة الحالية
export function getLocalizedName(
  name: { ar: string; en?: string; fr?: string } | string | null | undefined
): string {
  if (!name) return '';
  if (typeof name === 'string') return name;
  return name[currentLocale] || name.ar || '';
}

/* ═════════ src/lib/lot-fefo.ts (مدمج) ═════════ */
/**
 * اللوتات والصلاحية وFEFO (المرحلة 1 من التدقيق) — دوال نقية قابلة للاختبار.
 *
 * القواعد:
 * - FEFO: الأقرب انتهاءً يُصرف أولاً؛ اللوت بلا تاريخ صلاحية آخراً؛
 *   عند تساوي الصلاحية الأقدم استلاماً أولاً (FIFO داخل نفس الصلاحية).
 * - تاريخ الصلاحية DATE شامل: اللوت صالح في يوم انتهائه، ومنتهٍ من اليوم
 *   التالي (نفس اتفاق goods_receipt_lines.expiry_date).
 * - المنتهي لا يُخصَّص افتراضياً (allowExpired=false) لكن كميته تُبلَّغ
 *   في expiredAvailable حتى لا تختفي من الصورة؛ حركات الإتلاف/الانتهاء
 *   تمرّر allowExpired=true لتصريفه.
 * - المتاح = الكمية − المحجوز، إلا عند استهلاك الحجز نفسه
 *   (ignoreReserved=true) فالمتاح = الكمية.
 * - اللوتات غير النشطة (quarantined/disposed/depleted) لا تُخصَّص أبداً.
 * كل الكميات Dec (bigint ×10^6) مثل بقية النظام — بلا فاصلة عائمة.
 */


export type LotItemType = 'raw_material' | 'product' | 'packaging';
export type LotStatus = 'active' | 'depleted' | 'quarantined' | 'disposed';

export interface LotLike {
  id: string;
  quantity: Dec | string | number;
  reservedQuantity?: Dec | string | number | null;
  expiryDate?: Date | string | null;
  manufactureDate?: Date | string | null;
  receivedAt?: Date | string | null;
  createdAt?: Date | string | null;
  status?: string | null;
  warehouseId?: string | null;
  lotNumber?: string | null;
}

/** يوم UTC بصيغة YYYY-MM-DD — مقارنة التواريخ على مستوى اليوم لا اللحظة. */
export function toDateOnly(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  if (typeof value === 'string') {
    const m = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return `${m[1]}-${m[2]}-${m[3]}`;
    const t = Date.parse(value);
    if (!Number.isFinite(t)) return null;
    return new Date(t).toISOString().slice(0, 10);
  }
  if (Number.isNaN(value.getTime())) return null;
  return value.toISOString().slice(0, 10);
}

function dayMs(dateOnly: string): number {
  return Date.parse(`${dateOnly}T00:00:00Z`);
}

/** أيام حتى الانتهاء (سالب = منتهٍ منذ كذا يوم)، null = بلا تاريخ صلاحية. */
export function daysUntilExpiry(lot: LotLike, at: Date): number | null {
  const expiry = toDateOnly(lot.expiryDate);
  if (!expiry) return null;
  const today = toDateOnly(at);
  if (!today) return null;
  return Math.round((dayMs(expiry) - dayMs(today)) / 86_400_000);
}

/** منتهٍ = تاريخ الصلاحية قبل اليوم (يوم الانتهاء نفسه ما زال صالحاً). */
export function isLotExpired(lot: LotLike, at: Date): boolean {
  const days = daysUntilExpiry(lot, at);
  return days !== null && days < 0;
}

export function isLotAllocatable(lot: LotLike): boolean {
  return !lot.status || lot.status === 'active';
}

/** الكمية القابلة للتخصيص من لوت واحد (لا تقل عن صفر أبداً). */
export function lotAvailable(
  lot: LotLike,
  options: { ignoreReserved?: boolean } = {},
): Dec {
  if (!isLotAllocatable(lot)) return 0n;
  const qty = dec(lot.quantity);
  const reserved = options.ignoreReserved ? 0n : dec(lot.reservedQuantity ?? '0');
  const available = sub(qty, reserved);
  return gt(available, 0) ? available : 0n;
}

function timeOf(value: Date | string | null | undefined): number {
  if (!value) return Number.POSITIVE_INFINITY;
  const t = value instanceof Date ? value.getTime() : Date.parse(value);
  return Number.isFinite(t) ? t : Number.POSITIVE_INFINITY;
}

/** ترتيب FEFO حتمي: صلاحية ↑ (بلا صلاحية آخراً)، ثم استلام ↑، ثم id. */
export function compareFefo(a: LotLike, b: LotLike): number {
  const ea = toDateOnly(a.expiryDate);
  const eb = toDateOnly(b.expiryDate);
  if (ea !== eb) {
    if (ea === null) return 1;
    if (eb === null) return -1;
    return ea < eb ? -1 : 1;
  }
  const ra = timeOf(a.receivedAt ?? a.createdAt);
  const rb = timeOf(b.receivedAt ?? b.createdAt);
  if (ra !== rb) return ra < rb ? -1 : 1;
  return a.id.localeCompare(b.id);
}

export function sortFefo<T extends LotLike>(lots: T[]): T[] {
  return [...lots].sort(compareFefo);
}

export interface FefoAllocation {
  lotId: string;
  lotNumber: string | null;
  warehouseId: string | null;
  expiryDate: string | null;
  expired: boolean;
  take: Dec;
}

export interface FefoResult {
  allocations: FefoAllocation[];
  /** مجموع ما خُصّص فعلاً */
  allocated: Dec;
  /** المطلوب − المخصّص (صفر عند التغطية الكاملة) */
  shortage: Dec;
  /** متاح غير منتهٍ في اللوتات المرشّحة قبل التخصيص */
  totalAvailable: Dec;
  /** متاح منتهٍ لم يُخصَّص (يُبلَّغ ولا يُخفى) */
  expiredAvailable: Dec;
}

export interface FefoOptions {
  at?: Date;
  allowExpired?: boolean;
  ignoreReserved?: boolean;
  /** قصر التخصيص على مستودع (اللوت بلا مستودع يُحتسب لأي مستودع) */
  warehouseId?: string | null;
}

/**
 * يخصّص كمية من اللوتات بترتيب FEFO. لا يرمي عند النقص — يرجع shortage
 * ويقرر المستدعي: صارم (يرفض الحركة) أو متساهل (الباقي رصيد قديم غير
 * متتبَّع بلوتات). كمية مطلوبة ≤ صفر = لا تخصيص ولا نقص.
 */
export function allocateFefo(
  lots: LotLike[],
  quantity: Dec | string | number,
  options: FefoOptions = {},
): FefoResult {
  const at = options.at ?? new Date();
  const wanted = dec(quantity);
  const candidates = sortFefo(
    lots.filter(
      (lot) =>
        !options.warehouseId || !lot.warehouseId || lot.warehouseId === options.warehouseId,
    ),
  );

  let totalAvailable = 0n;
  let expiredAvailable = 0n;
  for (const lot of candidates) {
    const available = lotAvailable(lot, options);
    if (!gt(available, 0)) continue;
    if (isLotExpired(lot, at)) expiredAvailable = add(expiredAvailable, available);
    else totalAvailable = add(totalAvailable, available);
  }

  const allocations: FefoAllocation[] = [];
  let remaining = wanted;
  if (gt(remaining, 0)) {
    for (const lot of candidates) {
      if (!gt(remaining, 0)) break;
      const expired = isLotExpired(lot, at);
      if (expired && !options.allowExpired) continue;
      const available = lotAvailable(lot, options);
      if (!gt(available, 0)) continue;
      const take = minDec(available, remaining);
      allocations.push({
        lotId: lot.id,
        lotNumber: lot.lotNumber ?? null,
        warehouseId: lot.warehouseId ?? null,
        expiryDate: toDateOnly(lot.expiryDate),
        expired,
        take,
      });
      remaining = sub(remaining, take);
    }
  }

  const allocated = gt(wanted, 0) ? sub(wanted, remaining) : 0n;
  return {
    allocations,
    allocated,
    shortage: gt(remaining, 0) ? remaining : 0n,
    totalAvailable,
    expiredAvailable: options.allowExpired ? 0n : expiredAvailable,
  };
}

export type ExpiryAlertLevel = 'expired' | 'critical' | 'warning' | 'ok' | 'none';

/**
 * مستوى تنبيه الصلاحية للوت ما زال فيه رصيد:
 * expired منتهٍ، critical خلال 7 أيام، warning خلال warnDays (افتراضي 30)،
 * ok أبعد من ذلك، none بلا تاريخ صلاحية أو بلا رصيد.
 */
export function expiryAlertLevel(
  lot: LotLike,
  at: Date,
  warnDays = 30,
): ExpiryAlertLevel {
  if (!gt(dec(lot.quantity), 0)) return 'none';
  const days = daysUntilExpiry(lot, at);
  if (days === null) return 'none';
  if (days < 0) return 'expired';
  if (days <= 7) return 'critical';
  if (days <= warnDays) return 'warning';
  return 'ok';
}

export interface ExpiryAlertSummary {
  expired: { lots: number; quantity: Dec };
  critical: { lots: number; quantity: Dec };
  warning: { lots: number; quantity: Dec };
  /** لوتات برصيد وبلا تاريخ صلاحية — فجوة تتبّع تُبلَّغ ولا تُخفى */
  noExpiry: { lots: number; quantity: Dec };
}

export function summarizeExpiryAlerts(
  lots: LotLike[],
  at: Date,
  warnDays = 30,
): ExpiryAlertSummary {
  const summary: ExpiryAlertSummary = {
    expired: { lots: 0, quantity: 0n },
    critical: { lots: 0, quantity: 0n },
    warning: { lots: 0, quantity: 0n },
    noExpiry: { lots: 0, quantity: 0n },
  };
  for (const lot of lots) {
    const qty = dec(lot.quantity);
    if (!gt(qty, 0)) continue;
    const level = expiryAlertLevel(lot, at, warnDays);
    const bucket =
      level === 'expired'
        ? summary.expired
        : level === 'critical'
          ? summary.critical
          : level === 'warning'
            ? summary.warning
            : level === 'none'
              ? summary.noExpiry
              : null;
    if (!bucket) continue;
    bucket.lots += 1;
    bucket.quantity = add(bucket.quantity, qty);
  }
  return summary;
}

/**
 * تاريخ صلاحية مشتق: تاريخ التصنيع/الاستلام + عمر افتراضي بالأيام
 * (shelf_life_days على الصنف). يرجع YYYY-MM-DD أو null عند غياب أيٍّ منهما.
 */
export function computeExpiryDate(
  baseDate: Date | string | null | undefined,
  shelfLifeDays: number | null | undefined,
): string | null {
  const base = toDateOnly(baseDate);
  if (!base || !shelfLifeDays || !Number.isFinite(shelfLifeDays) || shelfLifeDays <= 0) {
    return null;
  }
  const ms = dayMs(base) + Math.round(shelfLifeDays) * 86_400_000;
  return new Date(ms).toISOString().slice(0, 10);
}

/** تطبيع رقم اللوت: قصّ المسافات، فارغ = null، حد أقصى 100 محرف. */
export function normalizeLotNumber(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().slice(0, 100);
  return trimmed || null;
}

export interface LotInput {
  lotNumber?: string | null;
  expiryDate?: Date | string | null;
  manufactureDate?: Date | string | null;
  supplierId?: string | null;
  unitCost?: Dec | string | number | null;
  sourceType?: string | null;
  sourceId?: string | null;
  section?: string | null;
  notes?: string | null;
}

/** هل تحمل الحركة الواردة بيانات لوت تستحق إنشاء صف لوت؟ */
export function hasLotData(lot: LotInput | null | undefined): boolean {
  if (!lot) return false;
  return Boolean(
    normalizeLotNumber(lot.lotNumber) ||
      toDateOnly(lot.expiryDate) ||
      toDateOnly(lot.manufactureDate),
  );
}

/** خطأ صريح عند تواريخ لوت غير منطقية — لا حفظ صامت لبيانات فاسدة. */
export function validateLotInput(lot: LotInput): string | null {
  if (lot.expiryDate && !toDateOnly(lot.expiryDate)) return 'تاريخ الصلاحية غير صالح';
  if (lot.manufactureDate && !toDateOnly(lot.manufactureDate)) return 'تاريخ التصنيع غير صالح';
  const manufacture = toDateOnly(lot.manufactureDate);
  const expiry = toDateOnly(lot.expiryDate);
  if (manufacture && expiry && manufacture > expiry) {
    return 'تاريخ التصنيع بعد تاريخ الصلاحية';
  }
  return null;
}

/* ═════════ src/lib/material-name-display.ts (مدمج) ═════════ */
// ============================================================
// التحكم في أسماء المواد الخام التي تظهر في الجدول (من الإعدادات)
// ============================================================



/** الحقول المتاحة لاسم المادة */
export type MaterialNameField = 'ar' | 'en' | 'sci' | 'inci';

export const MATERIAL_NAME_FIELDS: MaterialNameField[] = ['ar', 'en', 'sci', 'inci'];

/** التسميات العربية لكل حقل */
export const MATERIAL_NAME_LABELS: Record<MaterialNameField, string> = {
  ar: 'الاسم العربي',
  en: 'الاسم الإنجليزي',
  sci: 'الاسم العلمي',
  inci: 'اسم INCI',
};

export interface MaterialNameDisplayConfig {
  /** الحقول المفعّلة — الترتيب مهم: العربي ثم الإنجليزي ثم العلمي ثم INCI */
  fields: MaterialNameField[];
}

export const DEFAULT_MATERIAL_NAME_DISPLAY: MaterialNameDisplayConfig = {
  fields: ['ar', 'en', 'sci', 'inci'],
};

/** اختصارات جاهزة للقوائم في الإعدادات */
export const MATERIAL_NAME_PRESETS: { id: string; label: string; fields: MaterialNameField[] }[] = [
  { id: 'all', label: 'الكل', fields: ['ar', 'en', 'sci', 'inci'] },
  { id: 'ar', label: 'العربي فقط', fields: ['ar'] },
  { id: 'sci', label: 'العلمي فقط', fields: ['sci'] },
  { id: 'en', label: 'الإنجليزي فقط', fields: ['en'] },
  { id: 'inci', label: 'INCI فقط', fields: ['inci'] },
  { id: 'ar-sci', label: 'العربي + العلمي', fields: ['ar', 'sci'] },
  { id: 'ar-en', label: 'العربي + الإنجليزي', fields: ['ar', 'en'] },
];

const DISPLAY_KEY = 'bravo_raw_material_name_display_v1';

let config: MaterialNameDisplayConfig = { fields: [...DEFAULT_MATERIAL_NAME_DISPLAY.fields] };

/** يزيل التكرار ويرتّب حسب الترتيب القياسي: ar ثم en ثم sci ثم inci */
function normalize(input: unknown): MaterialNameField[] {
  const raw = Array.isArray(input) ? input : [];
  const picked = MATERIAL_NAME_FIELDS.filter((f) => raw.includes(f));
  // لو الاختيار كله مitempty نرجع للافاضي عشان مايبقاش الجدول فاضي
  return picked.length > 0 ? picked : [...DEFAULT_MATERIAL_NAME_DISPLAY.fields];
}

export function getMaterialNameDisplay(): MaterialNameDisplayConfig {
  return config;
}

export function setMaterialNameDisplay(partial: Partial<MaterialNameDisplayConfig>): MaterialNameDisplayConfig {
  config = { fields: normalize(partial.fields) };
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(DISPLAY_KEY, JSON.stringify(config));
      pushLocalSetting(DISPLAY_KEY);
    } catch {
      /* تجاهل أخطاء التخزين */
    }
  }
  return config;
}

/** يفعّل/يعطّل حقل واحد مع الحفاظ على الترتيب القياسي */
export function toggleMaterialNameField(field: MaterialNameField, enabled: boolean): MaterialNameDisplayConfig {
  const next = enabled ? [...config.fields, field] : config.fields.filter((f) => f !== field);
  return setMaterialNameDisplay({ fields: next });
}

/** هل الاختيار الحالي يطابق اختصاراً معروفاً (لتلوين القوائم) */
export function matchedPreset(fields: MaterialNameField[]): string | null {
  const hit = MATERIAL_NAME_PRESETS.find((p) => p.fields.length === fields.length && p.fields.every((f, i) => p.fields[i] === fields[i]));
  return hit ? hit.id : null;
}

export function initMaterialNameDisplay(): void {
  if (typeof window === 'undefined') return;
  try {
    const saved = localStorage.getItem(DISPLAY_KEY);
    if (saved) {
      config = { fields: normalize(JSON.parse(saved)?.fields) };
      return;
    }
  } catch {
    config = { fields: [...DEFAULT_MATERIAL_NAME_DISPLAY.fields] };
  }
}

/* ═════════ src/lib/notification-prefs.ts (مدمج) ═════════ */
export const NOTIFICATION_PREFS_KEY = 'notifications.prefs';

export interface NotificationPrefs {
  sound: boolean;
  lowStock: boolean;
  overdueDebts: boolean;
}

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = { sound: true, lowStock: true, overdueDebts: true };

export function normalizeNotificationPrefs(raw: unknown): NotificationPrefs {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const pick = (k: keyof NotificationPrefs) => (typeof r[k] === 'boolean' ? (r[k] as boolean) : DEFAULT_NOTIFICATION_PREFS[k]);
  return { sound: pick('sound'), lowStock: pick('lowStock'), overdueDebts: pick('overdueDebts') };
}

/* ═════════ src/lib/notification-style.ts (مدمج) ═════════ */
/** لون الإشعارات: semantic = خطأ أحمر وتحذير كهرماني (نجاح/معلومة بلون القسم)، section = كلها بلون القسم */
export type NotificationColorMode = 'semantic' | 'section';
export const NOTIFICATION_COLOR_KEY = 'bravo_notification_color_v1'; /* ↔ display.notification_color */
const EVENT__notificationstyle = 'bravo:format-changed';

export function getNotificationColorMode(): NotificationColorMode {
  if (typeof window === 'undefined') return 'semantic';
  try { return window.localStorage.getItem(NOTIFICATION_COLOR_KEY) === 'section' ? 'section' : 'semantic'; } catch { return 'semantic'; }
}
function subscribe(cb: () => void) {
  window.addEventListener(EVENT__notificationstyle, cb);
  window.addEventListener('storage', cb);
  return () => { window.removeEventListener(EVENT__notificationstyle, cb); window.removeEventListener('storage', cb); };
}

export function useNotificationColorMode(): NotificationColorMode {
  return useSyncExternalStore(subscribe, getNotificationColorMode, () => 'semantic');
}

/* ═════════ src/lib/offline-images.ts (مدمج) ═════════ */
/**
 * Cache only the fixed public application icons via the service worker.
 * Customer images, attachments and API responses are not cached for offline use.
 * Old bravo-images-* caches remain untouched and require an operator-led review.
 */

const IMAGE_MESSAGE = 'bravo-images-offline';
const WARM_MESSAGE = 'bravo-images-warm';

let started = false;

function enabled(): boolean {
  return policyBool('media', 'syncImagesOffline', true);
}

function activeWorker(): ServiceWorker | null {
  try {
    return navigator.serviceWorker?.controller ?? null;
  } catch {
    return null;
  }
}

function pushConfig(): void {
  const worker = activeWorker();
  if (!worker) return;
  worker.postMessage({ type: IMAGE_MESSAGE, enabled: enabled() });
}

/** العامل نفسه يقبل أيقونات البرنامج العامة فقط ويرفض أي مسار آخر. */
function warmVisibleImages(): void {
  const worker = activeWorker();
  if (!worker || !enabled() || typeof document === 'undefined') return;
  const urls = Array.from(document.images)
    .map((img) => img.currentSrc || img.src)
    .filter((src) => src.startsWith(window.location.origin))
    .slice(0, 120);
  if (urls.length === 0) return;
  worker.postMessage({ type: WARM_MESSAGE, urls });
}

export function initOfflineImages(): void {
  if (typeof window === 'undefined') return;
  if (!('serviceWorker' in navigator)) return;
  if (started) return;
  started = true;

  try {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then(async () => {
        await navigator.serviceWorker.ready;
        pushConfig();
        warmVisibleImages();
      })
      .catch(() => {
        /* بلا Service Worker (HTTP غير آمن مثلًا) — نكمل عادي */
      });
  } catch {
    return;
  }

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    pushConfig();
  });
  window.addEventListener(CONTROL_EVENT, () => {
    pushConfig();
    warmVisibleImages();
  });
  window.addEventListener('online', warmVisibleImages);
  /* بعد اكتمال أول رسم تكون الصور موجودة في DOM */
  window.setTimeout(warmVisibleImages, 1500);
}

/* ═════════ src/lib/offline-thresholds.ts (مدمج) ═════════ */
/**
 * BRAVO — «تسجيل تعارض حدود العمل دون إنترنت» (`permissions_workflow.flagOfflineThresholdConflicts`).
 *
 * الفكرة: لما الجهاز يبقى بلا إنترنت، حدود المخزون (الحد الأدنى) بتتقارن بنسخة محلية
 * ممكن تكون قديمة. أي صنف عند/تحت الحد في الحالة دي بيتسجل «تعارض محتاج مراجعة»
 * بدل ما يعدّي بصمت — ويظهر في «سجل التدقيق» بمحرك التحكم مع زر مسح.
 *
 * • التخزين محلي فقط (`localStorage`) ومسقوف بـ200 سجل، بلا أي إرسال للخادم.
 * • التفعيل من المحرك: لو الإعداد اتقفل، لا يُسجَّل شيء (والقائمة القديمة تفضل للعرض).
 * • لو الجهاز متصل، الدالة ترجع 0 ولا تكتب حاجة (المقارنة على الخادم هي الحقيقة).
 */

export interface ThresholdConflict {
  /** مفتاح فريد: النوع + الصنف + مستوى المخزون لحظة التسجيل */
  id: string;
  kind: 'raw' | 'product';
  refId: string;
  name: string;
  stock: number;
  min: number;
  at: string;
}

export interface ThresholdCandidate {
  id: string;
  name: string;
  stock: number;
  min: number;
  kind?: 'raw' | 'product';
}

export const OFFLINE_CONFLICTS_KEY = 'bravo.offline.thresholds.v1';
const MAX_RECORDS = 200;

export function offlineConflictsEnabled(): boolean {
  return policyBool('permissions_workflow', 'flagOfflineThresholdConflicts', true);
}

export function isOffline(): boolean {
  if (typeof navigator === 'undefined') return false;
  return navigator.onLine === false;
}

export function listOfflineThresholdConflicts(): ThresholdConflict[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(OFFLINE_CONFLICTS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((row): row is ThresholdConflict => {
      const r = row as Partial<ThresholdConflict>;
      return typeof r?.id === 'string' && typeof r?.name === 'string' && typeof r?.at === 'string';
    });
  } catch {
    return [];
  }
}

function persist__offlinethresholds(rows: ThresholdConflict[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(OFFLINE_CONFLICTS_KEY, JSON.stringify(rows.slice(0, MAX_RECORDS)));
  } catch {
    /* التخزين ممتلئ/ممنوع — لا نكسر الشاشة */
  }
}

/**
 * يسجّل الأصناف اللي عند/تحت الحد الأدنى أثناء انقطاع الشبكة.
 * @returns عدد التعارضات الجديدة المسجّلة
 */
export function recordOfflineThresholdConflicts(candidates: ThresholdCandidate[]): number {
  if (typeof window === 'undefined') return 0;
  if (!offlineConflictsEnabled() || !isOffline() || candidates.length === 0) return 0;

  const existing = listOfflineThresholdConflicts();
  const seen = new Set(existing.map((row) => row.id));
  const fresh: ThresholdConflict[] = [];
  const at = new Date().toISOString();

  for (const item of candidates) {
    if (!Number.isFinite(item.stock) || !Number.isFinite(item.min)) continue;
    /* الحد الأدنى صفر = غير مفروض على الصنف */
    if (item.min <= 0 || item.stock > item.min) continue;
    const kind = item.kind ?? 'raw';
    const id = `${kind}:${item.id}:${item.stock}`;
    if (seen.has(id)) continue;
    seen.add(id);
    fresh.push({ id, kind, refId: item.id, name: item.name, stock: item.stock, min: item.min, at });
  }

  if (fresh.length === 0) return 0;
  persist__offlinethresholds([...fresh, ...existing]);
  try {
    window.dispatchEvent(new CustomEvent('bravo:offline-conflicts-changed', { detail: fresh.length }));
  } catch {
    /* بيئة بلا CustomEvent */
  }
  return fresh.length;
}

export function clearOfflineThresholdConflicts(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(OFFLINE_CONFLICTS_KEY);
  } catch {
    /* تجاهل */
  }
  try {
    window.dispatchEvent(new CustomEvent('bravo:offline-conflicts-changed', { detail: 0 }));
  } catch {
    /* تجاهل */
  }
}

/* ═════════ src/lib/packaging-types.ts (مدمج) ═════════ */
/** Containers offered for new packaging choices; legacy accessory records stay intact. */
export const CONTAINER_PACKAGING_TYPES = ['bottle','jar','box','bag','drum','barrel','bucket','jerrycan','container','pouch','sack','tank','can'] as const;
export function isContainerPackagingType(type:unknown):boolean {
  return typeof type==='string' && (CONTAINER_PACKAGING_TYPES as readonly string[]).includes(type.toLowerCase());
}

/* ═════════ src/lib/password.ts (مدمج) ═════════ */
/**
 * Phase 0.1 — واجهة TypeScript للنافذة المركزية في password-core.mjs
 * (الخوارزمية في مكان واحد — لا تكرار)
 */

/* ═════════ src/lib/permissions.ts (مدمج) ═════════ */
/**
 * كتالوج الصلاحيات — مصدر واحد للواجهة والـ API.
 * الصلاحية = `module:action`. الدور يعطي مجموعة جاهزة، ويقدر المدير يضيف صلاحيات لمستخدم بعينه (users.permissions).
 * المدير (admin) يملك كل شيء دائماً ولا يتأثر بأي قائمة.
 */
export const PERMISSION_ACTIONS = ['view', 'create', 'edit', 'delete'] as const;
export type PermissionAction = (typeof PERMISSION_ACTIONS)[number];

export const PERMISSION_ACTION_LABELS: Record<PermissionAction, string> = {
  view: 'عرض',
  create: 'إضافة',
  edit: 'تعديل',
  delete: 'حذف',
};

export const PERMISSION_MODULES = [
  { key: 'pos', label: 'الكاشير' },
  { key: 'sales', label: 'المبيعات والفواتير' },
  { key: 'customers', label: 'العملاء والديون' },
  { key: 'purchases', label: 'المشتريات' },
  { key: 'suppliers', label: 'الموردون' },
  { key: 'inventory', label: 'المخزون والمخازن' },
  { key: 'raw_materials', label: 'المواد الخام' },
  { key: 'products', label: 'المنتجات والعبوات' },
  { key: 'formulas', label: 'التركيبات والتسعير' },
  { key: 'production', label: 'الإنتاج' },
  { key: 'expenses', label: 'المصروفات' },
  { key: 'reports', label: 'التقارير' },
  { key: 'accounting', label: 'المحاسبة' },
  { key: 'academy', label: 'الأكاديمية والكتب' },
  { key: 'settings', label: 'الإعدادات' },
  { key: 'users', label: 'المستخدمون والأدوار' },
] as const;
export type PermissionModule = (typeof PERMISSION_MODULES)[number]['key'];

export type Permission = `${PermissionModule}:${PermissionAction}`;

export const ROLE_LABELS: Record<string, string> = {
  admin: 'مدير النظام',
  manager: 'مدير',
  production_manager: 'مدير إنتاج',
  accountant: 'محاسب',
  warehouse_manager: 'أمين مخزن',
  sales_manager: 'مدير مبيعات',
  user: 'مستخدم',
};

const ALL_ACTIONS: PermissionAction[] = ['view', 'create', 'edit', 'delete'];
const RW: PermissionAction[] = ['view', 'create', 'edit'];
const VIEW: PermissionAction[] = ['view'];

function grant(entries: Array<[PermissionModule, PermissionAction[]]>): Permission[] {
  return entries.flatMap(([m, actions]) => actions.map((a) => `${m}:${a}` as Permission));
}

/** صلاحيات كل دور (admin يتجاوزها ويملك الكل) */
export const ROLE_PRESETS: Record<string, Permission[]> = {
  admin: grant(PERMISSION_MODULES.map((m) => [m.key, ALL_ACTIONS] as [PermissionModule, PermissionAction[]])),
  manager: grant(
    PERMISSION_MODULES.filter((m) => m.key !== 'users' && m.key !== 'settings').map(
      (m) => [m.key, ALL_ACTIONS] as [PermissionModule, PermissionAction[]],
    ),
  ).concat(grant([['settings', VIEW]])),
  production_manager: grant([
    ['production', ALL_ACTIONS],
    ['formulas', RW],
    ['raw_materials', RW],
    ['products', RW],
    ['inventory', RW],
    ['purchases', VIEW],
    ['suppliers', VIEW],
    ['reports', VIEW],
  ]),
  accountant: grant([
    ['sales', RW],
    ['customers', RW],
    ['purchases', RW],
    ['suppliers', RW],
    ['expenses', ALL_ACTIONS],
    ['reports', VIEW],
    ['accounting', RW],
    ['inventory', VIEW],
    ['products', VIEW],
  ]),
  warehouse_manager: grant([
    ['inventory', ALL_ACTIONS],
    ['raw_materials', RW],
    ['products', RW],
    ['purchases', RW],
    ['suppliers', VIEW],
    ['reports', VIEW],
  ]),
  sales_manager: grant([
    ['pos', ALL_ACTIONS],
    ['sales', ALL_ACTIONS],
    ['customers', ALL_ACTIONS],
    ['products', VIEW],
    ['inventory', VIEW],
    ['reports', VIEW],
  ]),
  user: grant([['products', VIEW], ['customers', VIEW]]),
};

export function isPermission(value: unknown): value is Permission {
  if (typeof value !== 'string') return false;
  const [m, a] = value.split(':');
  return (
    PERMISSION_MODULES.some((x) => x.key === m) && (PERMISSION_ACTIONS as readonly string[]).includes(a)
  );
}

/**
 * الصلاحيات الفعلية: الدور المخصص (users.role_key ← جدول roles) يتقدّم على
 * الدور الجاهز ويحلّ محله — لا يُضاف فوقه، وإلا دور مخصص مقيِّد لا يقيّد شيئًا.
 * customRolePermissions: undefined = لا دور مخصص؛ مصفوفة (حتى فارغة) = دور
 * مخصص مُحسوم. صلاحيات المستخدم الإضافية تُضاف في الحالتين. admin يملك الكل.
 */
export function effectivePermissions(role: string, extra: unknown, customRolePermissions?: unknown): Set<Permission> {
  const base = Array.isArray(customRolePermissions)
    ? customRolePermissions.filter(isPermission)
    : (ROLE_PRESETS[role] ?? ROLE_PRESETS.user);
  const set = new Set<Permission>(base);
  if (Array.isArray(extra)) for (const p of extra) if (isPermission(p)) set.add(p);
  return set;
}

export function hasPermission(role: string, extra: unknown, permission: Permission, customRolePermissions?: unknown): boolean {
  if (role === 'admin') return true;
  return effectivePermissions(role, extra, customRolePermissions).has(permission);
}

/* ═════════ src/lib/permission-routes.ts (مدمج) ═════════ */
/** يربط مسار الصفحة أو الـ API بوحدة الصلاحيات. دالة بحتة تستخدمها الواجهة والـ proxy. */
const SEGMENT_MODULE: Record<string, PermissionModule> = {
  pos: 'pos',
  sales: 'sales',
  invoices: 'sales',
  'price-lists': 'sales',
  customers: 'customers',
  debts: 'customers',
  purchases: 'purchases',
  'purchase-orders': 'purchases',
  'goods-receipts': 'purchases',
  'purchase-returns': 'purchases',
  cheques: 'accounting',
  eta: 'accounting',
  suppliers: 'suppliers',
  inventory: 'inventory',
  warehouses: 'inventory',
  'warehouse-sections': 'inventory',
  'raw-materials': 'raw_materials',
  'raw-material-form-options': 'raw_materials',
  products: 'products',
  packaging: 'products',
  formulas: 'formulas',
  'formula-lab': 'formulas',
  'lab-formulas': 'formulas',
  production: 'production',
  'production-batches': 'production',
  expenses: 'expenses',
  reports: 'reports',
  accounting: 'accounting',
  'formula-pricing': 'formulas',
  audit: 'settings',
  academy: 'academy',
  books: 'academy',
  settings: 'settings',
  backups: 'settings',
  'audit-logs': 'settings',
  categories: 'settings',
  currencies: 'settings',
  units: 'settings',
  rates: 'settings',
  users: 'users',
};

const SECTIONS__permissionroutes = new Set(['detergents']);
/** مسارات مفتوحة لأي مستخدم مسجّل (بيانات مرجعية تحتاجها كل الشاشات) */
const AUTH_ONLY_API = new Set(['auth', 'health', 'app-version', 'notifications']);

export interface RouteRequirement {
  /** أي واحدة من هذه تكفي */
  anyOf: Permission[];
}

const ACTION_BY_METHOD: Record<string, PermissionAction> = {
  GET: 'view',
  HEAD: 'view',
  POST: 'create',
  PUT: 'edit',
  PATCH: 'edit',
  DELETE: 'delete',
};

/** Fail closed for unknown API families in SaaS mode. Public endpoints are exempted by the proxy. */
export function isKnownApiFamily(pathname: string): boolean {
  const parts = pathname.split('/').filter(Boolean);
  if (parts[0] !== 'api') return false;
  const segment = parts[parts[1] === 'v1' ? 2 : 1];
  if (parts[1] === 'v1') return segment === 'settings' || segment === 'audit';
  return !!segment && (Object.prototype.hasOwnProperty.call(SEGMENT_MODULE, segment) || AUTH_ONLY_API.has(segment));
}

export function requirementFor(pathname: string, method: string): RouteRequirement | null {
  const parts = pathname.split('/').filter(Boolean);
  const isApi = parts[0] === 'api';
  let seg = parts[isApi ? (parts[1] === 'v1' ? 2 : 1) : SECTIONS__permissionroutes.has(parts[0] ?? '') ? 1 : 0];
  if (!seg) return null;
  if (isApi && AUTH_ONLY_API.has(seg)) return null;
  // لوحة القسم نفسها وصفحات الطباعة: دخول فقط
  if (!isApi && seg === 'print') seg = 'sales';
  const mod = SEGMENT_MODULE[seg];
  if (!mod) return null;
  const action = ACTION_BY_METHOD[method.toUpperCase()] ?? 'view';
  // القراءة المرجعية: إعدادات/تصنيفات/وحدات/عملات/أسعار تُقرأ من كل الشاشات
  if (isApi && mod === 'settings' && action === 'view') return null;
  // الصفحات تُفتح بصلاحية العرض فقط
  const effective: PermissionAction = isApi ? action : 'view';
  const anyOf: Permission[] = [`${mod}:${effective}`];
  // الكاشير يُنشئ فواتير ويقرأ عملاء ومنتجات
  if (isApi && mod === 'sales') anyOf.push(`pos:${effective}`);
  if (isApi && (mod === 'customers' || mod === 'products' || mod === 'inventory') && effective === 'view') {
    anyOf.push('pos:view', 'sales:view');
  }
  return { anyOf };
}

/* ═════════ src/lib/product-media.ts (مدمج) ═════════ */
/**
 * ============================================================
 *  مساعدات عرض المنتج والتعبئة (صالحة للعميل والخادم معًا)
 *  ------------------------------------------------------------
 *  - firstImage: أول صورة من قائمة jsonb
 *  - formatDimensions: أبعاد العبوة jsonb كنص مقروء
 *  - formatPackagingMeta: سطر يجمع الحجم والمادة والأبعاد
 *  تُستخدم في الواجهة (اختيار الصور) وفي طباعة تقارير التصنيع.
 * ============================================================
 */

/** أول صورة من قائمة الصور (jsonb string[]) */
export function firstImage(images: string[] | null | undefined): string | null {
  if (!Array.isArray(images)) return null;
  for (const img of images) {
    if (typeof img === 'string' && img.trim()) return img;
  }
  return null;
}

/** أبعاد العبوة — تقبل نصًا حرًا أو كائن jsonb */
export function formatDimensions(dimensions: unknown): string {
  if (!dimensions) return '';
  if (typeof dimensions === 'string') return dimensions.trim();
  if (typeof dimensions !== 'object') return '';
  const obj = dimensions as Record<string, unknown>;
  const free = obj.text;
  if (typeof free === 'string' && free.trim()) return free.trim();
  const labels: Record<string, string> = {
    length: 'الطول',
    width: 'العرض',
    height: 'الارتفاع',
    depth: 'العمق',
    weight: 'الوزن',
    diameter: 'القطر',
  };
  const parts = Object.entries(obj)
    .filter(([k, v]) => k !== 'text' && v !== null && v !== undefined && v !== '')
    .map(([k, v]) => `${labels[k] ?? k}: ${String(v)}`);
  return parts.join(' · ');
}

/** سطر مختصر يجمع حجم العبوة ومادتها وأبعادها */
export function formatPackagingMeta(params: {
  capacity?: string | number | null;
  capacityUnit?: string | null;
  material?: string | null;
  dimensions?: string | null;
}): string {
  const parts: string[] = [];
  if (params.capacity != null && params.capacity !== '' && Number(params.capacity) > 0) {
    parts.push(`الحجم: ${params.capacity}${params.capacityUnit ? ` ${params.capacityUnit}` : ''}`);
  }
  if (params.material) parts.push(`المادة: ${params.material}`);
  if (params.dimensions) parts.push(params.dimensions);
  return parts.join(' · ');
}

/* ═════════ src/lib/quality-store.ts (مدمج) ═════════ */
// مخزن درجات جودة التركيبات المحلي (localStorage) — عام لكل الأقسام.
// كل جودة لها: اسم + لون أساسي وفاتح. إضافة/تعديل/حذف من نافذة إدارة الجودات.

export interface QualityDef {
  id: string;
  name: string;
  c: string;
  cl: string;
  /** شرح قصير يظهر تحت الاسم */
  desc?: string;
  /** صورة الجودة (data URL أو مسار) — تُعرض مكان الإيموجي على الكارت */
  image?: string;
  /** جودة عدّلها المستخدم صراحةً — قيمها تُحترم ولا تُفرض عليها FIXED_META */
  custom?: boolean;
}

const STORAGE_KEY__qualitystore = 'bravo_formula_qualities_v1';

let seq__qualitystore = 0;
const qid = () => `qlt-${++seq__qualitystore}-${Math.floor(Math.random() * 1e6).toString(36)}`;

// البيانات الثابتة للدرجات المدمجة — تُفرض دائمًا حتى مع بيانات مخزنة قديمة،
// فيتحدّث الاسم والشرح والألوان لأي مستخدم عنده تخزين قديم بمجرد فتح البرنامج.
// شعبية = موف، متوسطة = أزرق، عالية VIP = ذهبي
const FIXED_META: Record<string, { c: string; cl: string; name: string; desc: string }> = {
  popular: { c: QS_COLORS.violet600, cl: QS_COLORS.violet400, name: 'جودة شعبية تجارية', desc: 'خامات اقتصادية بسعر منافس للسوق الشعبي' },
  medium: { c: QS_COLORS.blue600, cl: QS_COLORS.blue300, name: 'جودة متوسطة', desc: 'توازن مثالي بين الجودة والسعر' },
  vip: { c: QS_COLORS.amber500, cl: QS_COLORS.amber200, name: 'جودة عالية VIP', desc: 'أفخر الخامات بأعلى تركيز للتميز في الإضافة والتعديل وكل مكان' },
};

export const seedQualities: QualityDef[] = [
  { id: 'popular', name: FIXED_META.popular.name, c: FIXED_META.popular.c, cl: FIXED_META.popular.cl, desc: FIXED_META.popular.desc },
  { id: 'medium', name: FIXED_META.medium.name, c: FIXED_META.medium.c, cl: FIXED_META.medium.cl, desc: FIXED_META.medium.desc },
  { id: 'vip', name: FIXED_META.vip.name, c: FIXED_META.vip.c, cl: FIXED_META.vip.cl, desc: FIXED_META.vip.desc },
];

function withFixedMeta(list: QualityDef[]): QualityDef[] {
  let changed = false;
  const out = list.map((q) => {
    const f = FIXED_META[q.id];
    if (f && !q.custom && (q.c !== f.c || q.cl !== f.cl || q.name !== f.name || q.desc !== f.desc)) {
      changed = true;
      return { ...q, c: f.c, cl: f.cl, name: f.name, desc: f.desc };
    }
    return q;
  });
  if (changed) saveQualities(out);
  return out;
}

export function loadQualities(): QualityDef[] {
  if (typeof window === 'undefined') return seedQualities;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY__qualitystore);
    if (raw) {
      const parsed = JSON.parse(raw) as QualityDef[];
      if (Array.isArray(parsed) && parsed.length > 0) return withFixedMeta(parsed);
    }
  } catch {
    /* ignore */
  }
  window.localStorage.setItem(STORAGE_KEY__qualitystore, JSON.stringify(seedQualities));
  return seedQualities;
}

export function saveQualities(list: QualityDef[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY__qualitystore, JSON.stringify(list));
  } catch {
    /* ignore */
  }
}

export function getQuality(id: string): QualityDef | undefined {
  return loadQualities().find((q) => q.id === id);
}

export function upsertQuality(q: QualityDef): QualityDef[] {
  const list = loadQualities();
  const idx = list.findIndex((x) => x.id === q.id);
  if (idx >= 0) {
    // أي تعديل صريح من واجهة الإدارة يصبح ملك المستخدم — لا تُعاد كتابته بالقيم المدمجة
    list[idx] = { ...q, custom: true };
  } else {
    list.push({ ...q, id: q.id || qid() });
  }
  saveQualities(list);
  return list;
}

export function deleteQuality(id: string): QualityDef[] {
  const list = loadQualities().filter((q) => q.id !== id);
  saveQualities(list);
  return list;
}

/* ═════════ src/lib/rate-limit.ts (مدمج) ═════════ */
/**
 * Phase 0.1 — Rate Limiting لتسجيل الدخول: في الذاكرة، لخادم محلي واحد (Electron عملية واحدة).
 * مناسب لـ desktop/local — ليس حلًا لبيئة متعددة العمليات/الخوادم (سيُستبدل لاحقًا بـ Redis إن لزم).
 *
 * الحد المعتمد:
 *   5 محاولات لكل (IP + Email معياري) / 30 ثانية
 *   10 محاولات لكل (IP وحده) / 30 ثانية
 *   تجاوز الحد → 429 (ليس حظرًا دائمًا) حتى نهاية النافذة
 */

export const LOGIN_LIMIT_PER_IP_EMAIL = 5;
export const LOGIN_LIMIT_PER_IP = 10;
export const LOGIN_WINDOW_MS = 30_000;

interface Bucket {
  count: number;
  windowStart: number;
}

const ipEmailBuckets = new Map<string, Bucket>();
const ipBuckets = new Map<string, Bucket>();

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function getBucket(map: Map<string, Bucket>, key: string, now: number): Bucket {
  const existing = map.get(key);
  if (!existing || now - existing.windowStart >= LOGIN_WINDOW_MS) {
    const fresh: Bucket = { count: 0, windowStart: now };
    map.set(key, fresh);
    return fresh;
  }
  return existing;
}

export interface RateLimitCheck {
  allowed: boolean;
  retryAfterSeconds: number | null;
  used: number;
  limit: number;
}

export function checkLoginAllowed(ip: string, email: string, now = Date.now()): RateLimitCheck {
  const normalized = normalizeEmail(email);
  const perEmail = getBucket(ipEmailBuckets, `${ip}:${normalized}`, now);
  const perIp = getBucket(ipBuckets, ip, now);
  const overEmail = perEmail.count >= LOGIN_LIMIT_PER_IP_EMAIL;
  const overIp = perIp.count >= LOGIN_LIMIT_PER_IP;
  if (overEmail || overIp) {
    const windowEnd = Math.max(perEmail.windowStart, perIp.windowStart) + LOGIN_WINDOW_MS;
    const retry = Math.max(1, Math.ceil((windowEnd - now) / 1000));
    return {
      allowed: false,
      retryAfterSeconds: retry,
      used: overEmail ? perEmail.count : perIp.count,
      limit: overEmail ? LOGIN_LIMIT_PER_IP_EMAIL : LOGIN_LIMIT_PER_IP,
    };
  }
  return { allowed: true, retryAfterSeconds: null, used: Math.max(perEmail.count, perIp.count), limit: LOGIN_LIMIT_PER_IP_EMAIL };
}

export function recordLoginAttempt(ip: string, email: string, now = Date.now()): void {
  const normalized = normalizeEmail(email);
  getBucket(ipEmailBuckets, `${ip}:${normalized}`, now).count++;
  getBucket(ipBuckets, ip, now).count++;
}

/** يقصّ السجلات المنتهية كل دقيقة حتى لا تنمو الذاكرة بلا حدود */
setInterval(() => {
  const now = Date.now();
  for (const [key, b] of ipEmailBuckets.entries()) {
    if (now - b.windowStart >= LOGIN_WINDOW_MS && b.count === 0) ipEmailBuckets.delete(key);
    else if (now - b.windowStart >= LOGIN_WINDOW_MS) ipEmailBuckets.delete(key);
  }
  for (const [key, b] of ipBuckets.entries()) {
    if (now - b.windowStart >= LOGIN_WINDOW_MS) ipBuckets.delete(key);
  }
}, 60_000);

/* ═════════ src/lib/raw-materials-sample.ts (مدمج) ═════════ */
export interface RawMaterial {
  id: string;
  code: string;
  name: { ar: string; en?: string };
  scientificName?: string;
  inciName?: string;
  categoryName?: { ar: string };
  categoryColor?: string | null;
  supplierName?: { ar: string };
  unitSymbol: string;
  unitType?: string | null;
  currentPrice: string;
  currentQuantity: string;
  reservedQuantity: string;
  minStock: string;
  isActive: boolean;
  /** صورة/أيقونة المادة — بتظهر في كارت الشبكة بمربع ثابت */
  emoji?: string;
  images?: string[];
}

/** يحول صف قاعدة البيانات إلى شكل عرض الصفحة */
export function mapApiMaterial(m: Record<string, unknown>): RawMaterial {
  return {
    id: String(m.id),
    code: (m.code as string) || '',
    name: (m.name as RawMaterial['name']) || { ar: 'بدون اسم' },
    scientificName: (m.scientificName as string) || undefined,
    inciName: (m.inciName as string) || undefined,
    categoryName: (m.categoryName as RawMaterial['categoryName']) || undefined,
    categoryColor: (m.categoryColor as string | null) || undefined,
    supplierName: (m.supplierName as RawMaterial['supplierName']) || undefined,
    unitSymbol: (m.unitSymbol as string) || 'وحدة',
    unitType: (m.unitType as string | null) || undefined,
    currentPrice: (m.currentPrice as string) || '0',
    currentQuantity: (m.currentQuantity as string) || '0',
    reservedQuantity: (m.reservedQuantity as string) || '0',
    minStock: (m.minStock as string) || '0',
    isActive: (m.isActive as boolean) ?? true,
    emoji: (m.emoji as string) || undefined,
    images: Array.isArray(m.images) ? (m.images as string[]) : [],
  };
}

/* ═════════ src/lib/round.ts (مدمج) ═════════ */
/**
 * تقريب **عرض** للشاشات — طبقة متسامحة فوق سياسات التقريب في `src/domain/costing`.
 *
 * الرياضيات نفسها من `roundTo__round` (لا تنفيذ ثانٍ للقسمة على 10^d). الفرق الوحيد
 * أن `roundTo__round` يرمي على NaN/Infinity لأنه عقد حسابي، أما هنا فالقيمة غير
 * المنتهية تُعاد كما هي — نفس سلوك الدوال المحلية القديمة التي كانت
 * `Math.round(n * 100) / 100` بلا فحص، فلا يتغير أي مخرج على الشاشة.
 *
 * القاعدة (قرار المالك): لا معادلة مالية جديدة هنا — تقريب عرض فقط.
 */


/** منزلتان — سياسة عرض المال والكميات القصيرة. */
export const round2 = (n: number): number => (Number.isFinite(n) ? roundTo__round(n, 2) : n);

/** أربع منازل — سياسة عرض الكميات/النسب الدقيقة في شاشات التركيبات. */
export const round4 = (n: number): number => (Number.isFinite(n) ? roundTo__round(n, 4) : n);

/* ═════════ src/lib/section-api.ts (مدمج) ═════════ */
export interface ApiListResult<T> {
  data: T[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  /** true لو تعذّر جلب كل الصفحات فالقائمة ناقصة — لا تُعرض كأنها كاملة */
  truncated?: boolean;
}

function pageUrl(url: string, page: number): string {
  const [path, query = ''] = url.split('?');
  const params = new URLSearchParams(query);
  params.set('page', String(page));
  if (!params.has('limit')) params.set('limit', '500');
  return `${path}?${params.toString()}`;
}

/**
 * يجلب قائمة من نقطة API بكل صفحاتها من غير سقف عددي، ويعيد null عند أي فشل
 * (قاعدة البيانات غير متاحة / استجابة غير صالحة) ليتعامل معها الـ Hook
 * بحالة خطأ واضحة — لا بقائمة فارغة مضللة.
 */
export async function fetchApiList<T>(url: string): Promise<ApiListResult<T> | null> {
  try {
    // حدّ صريح في الرابط (limit=…) اختيار مقصود من الشاشة: صفحة واحدة
    // مع علم truncated لو الإجمالي أكبر. بلا حدّ: كل الصفحات.
    const explicitLimit = new URLSearchParams(url.split('?')[1] ?? '').has('limit');
    const first = await fetch(explicitLimit ? url : pageUrl(url, 1), { cache: 'no-store' });
    if (!first.ok) return null;
    const json = await first.json();
    if (!json?.success || !Array.isArray(json.data)) return null;
    const data = [...(json.data as T[])];
    const pagination = json.pagination as ApiListResult<T>['pagination'];
    const totalPages = Math.max(1, Number(pagination?.totalPages) || 1);
    let truncated = false;
    // كل الصفحات من غير سقف، على دفعات متوازية صغيرة عشان البيانات الكبيرة
    const pages: number[] = [];
    for (let page = 2; !explicitLimit && page <= totalPages; page += 1) pages.push(page);
    for (let i = 0; i < pages.length; i += 6) {
      const batch = await Promise.all(pages.slice(i, i + 6).map(async (page) => {
        const res = await fetch(pageUrl(url, page), { cache: 'no-store' });
        if (!res.ok) return null;
        const pageJson = await res.json();
        return pageJson?.success && Array.isArray(pageJson.data) ? (pageJson.data as T[]) : null;
      }));
      for (const rows of batch) {
        if (!rows) return null;
        data.push(...rows);
      }
    }
    if (pagination && typeof pagination.total === 'number' && data.length < pagination.total) {
      truncated = true;
    }
    return { data, pagination, truncated };
  } catch {
    return null;
  }
}

/** يبني رابطاً داخلياً ضمن نطاق القسم، أو الرابط العام عند غياب القسم */
export function sectionHref(sectionId: SectionId | undefined | null, subpath: string): string {
  if (!sectionId) return subpath;
  return `${SECTIONS[sectionId].basePath}${subpath}`;
}

/** يجلب كل صفحات قائمة ويرجعها بشكل استجابة API المعتاد، من غير سقف عددي. */
export async function fetchAllListJson<T = any>(url: string): Promise<{ success: boolean; error?: string; data: T[]; pagination?: ApiListResult<T>['pagination'] }> {
  const [path, query = ''] = url.split('?');
  const params = new URLSearchParams(query);
  params.delete('limit');
  params.delete('page');
  const clean = params.toString() ? `${path}?${params.toString()}` : path;
  const result = await fetchApiList<T>(clean);
  if (!result || result.truncated) return { success: false, data: [] };
  return { success: true, data: result.data, pagination: result.pagination };
}

/* ═════════ src/lib/seq-number.ts (مدمج) ═════════ */
/**
 * توليد أرقام تسلسلية بشرية آمنة للمستندات (INV/GRN/PO/RET) بدون سباق COUNT(*)+1.
 * ندخل: السنة + أكبر رقم ظاهري (MAX) من نفس الجذر + نص فريد قصير.
 * القاعدة: رقم تسلسلي = MAX(seq)+1 ضمن نفس السنة — يتوافق تاريخيًا عن حد COUNT.
 * أي تعارض واقعي تحت قفل صفوف الفواتير عند الإنشاء متزامنًا يُعالج بإضافة suffix فريد.
 */
export function invoiceNumberFor(date: Date, maxSeq: number) {
  return `INV-${date.getFullYear()}-${String(maxSeq + 1).padStart(4, '0')}`;
}
export function seqNumberFor(prefix: string, date: Date, maxSeq: number) {
  return `${prefix}-${date.getFullYear()}-${String(maxSeq + 1).padStart(4, '0')}`;
}
export function maxFromNumbers(numbers: Array<string | null | undefined>, prefix: string, year: number): number {
  const re = new RegExp(`^${escapeRegExp(prefix)}-${year}-(\\d+)$`);
  let max = 0;
  for (const n of numbers) {
    const m = String(n || '').match(re);
    if (m) {
      const v = Number(m[1]);
      if (Number.isFinite(v) && v > max) max = v;
    }
  }
  return max;
}
function escapeRegExp(s: string): string { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

/* ═════════ src/lib/server-db.ts (مدمج) ═════════ */
/** عميل قاعدة البيانات (خارج المعاملة) */
export type DbClient = NodePgDatabase;

/** عميل داخل معاملة Drizzle — نفس واجهة الاستعلامات */
export type DbTx = Parameters<Parameters<DbClient['transaction']>[0]>[0];

export type DbExecutor = DbClient | DbTx;

/* ═════════ src/lib/shadow-scale.ts (مدمج) ═════════ */
/**
 * سلّم الظلال المركزي (5 مستويات) — مصدره src/design/cards.css.
 * المستوى 3 هو المعتمد للبطاقات حاليًا (نفس قيمة --card-shadow الحالية بالحرف).
 * التطبيق: متغير --card-shadow على :root — فيسري على كل البطاقات في البرنامج.
 */
export const SHADOW_LEVELS = [1, 2, 3, 4, 5] as const;
export type ShadowLevel = (typeof SHADOW_LEVELS)[number];
export const DEFAULT_SHADOW_LEVEL: ShadowLevel = 3;
export const SHADOW_LEVEL_KEY = 'design.shadow_level.v1';
const LS_KEY__shadowscale = 'bravo_shadow_level_v1';

export function clampShadowLevel(v: unknown): ShadowLevel {
  /* null/'' يجب أن تعطي الافتراضي 3 — Number(null) = 0 وإلا سقط على 1 */
  if (v === null || v === undefined || v === '') return DEFAULT_SHADOW_LEVEL;
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return DEFAULT_SHADOW_LEVEL;
  const c = Math.min(5, Math.max(1, n));
  return c as ShadowLevel;
}

/** يكتب الظل على :root — cards.css يقرأه فتتغير كل البطاقات */
export function applyShadowLevel(level: ShadowLevel): void {
  if (typeof document === 'undefined') return;
  const v = `var(--shadow-${level})`;
  document.documentElement.style.setProperty('--card-shadow', v);
  /* النوافذ المنبثقة تقرأ --ds-card-shadow — نفس المستوى حتى تتوحّد كل الأسطح المرتفعة */
  document.documentElement.style.setProperty('--ds-card-shadow', v);
  document.documentElement.style.setProperty('--shadow-level', String(level));
}

export function loadLocalShadowLevel(): ShadowLevel {
  try { return clampShadowLevel(window.localStorage.getItem(LS_KEY__shadowscale)); } catch { return DEFAULT_SHADOW_LEVEL; }
}

export async function loadShadowLevel(): Promise<ShadowLevel> {
  const local = loadLocalShadowLevel();
  try {
    const res = await fetch(`/api/settings?key=${SHADOW_LEVEL_KEY}`, { cache: 'no-store' });
    if (!res.ok) return local;
    const json = (await res.json()) as { values?: Record<string, unknown> };
    let v = json.values?.[SHADOW_LEVEL_KEY];
    if (typeof v === 'string') { try { v = JSON.parse(v); } catch { /* ignore */ } }
    return v == null ? local : clampShadowLevel(v);
  } catch {
    return local;
  }
}

export async function saveShadowLevel(level: ShadowLevel): Promise<boolean> {
  try { window.localStorage.setItem(LS_KEY__shadowscale, String(level)); } catch { /* ignore */ }
  const res = await putSetting(SHADOW_LEVEL_KEY, level).catch(() => null);
  return !!res?.ok;
}

/** يطبّق المستوى المحفوظ ثم مستوى الخادم عند الإقلاع — على كل الصفحات */
export function useApplyShadowLevel(): void {
  useEffect(() => {
    applyShadowLevel(loadLocalShadowLevel());
    let alive = true;
    void loadShadowLevel().then((l) => { if (alive) applyShadowLevel(l); });
    return () => { alive = false; };
  }, []);
}

/* ═════════ src/lib/shortage-pdf.ts (مدمج) ═════════ */
/** Browser-side PDF export: no popups, print frames or server/database writes.
 * Canvas preserves the browser's Arabic shaping and the active program font. */
export async function createShortagePdf({title,subtitle,headings,rows,fontStack}:{title:string;subtitle:string;headings:string[];rows:string[][];fontStack:string}){
 const {jsPDF}=await import('jspdf');
 await Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,2000))]);
 const pdf=new jsPDF({orientation:'landscape',unit:'mm',format:'a4',compress:true});
 const width=1500,height=1060,pad=50,widths=[400,150,200,200,200,250];
 const previews:string[]=[];
 let canvas:HTMLCanvasElement,ctx:CanvasRenderingContext2D,y=0,pages=0;
 const setFont=(size:number)=>{ctx.font=`800 ${size}px ${fontStack}`;};
 const drawText=(value:string,x:number,top:number,size:number,color:string)=>{setFont(size);ctx.fillStyle=color;ctx.direction='rtl';ctx.textAlign='right';ctx.textBaseline='top';ctx.fillText(value,x,top);};
 const wrap=(value:string,max:number)=>{const lines:string[]=[];let line='';for(const word of value.split(/\s+/)){const candidate=line?`${line} ${word}`:word;if(ctx.measureText(candidate).width>max&&line){lines.push(line);line=word;}else line=candidate;}lines.push(line);return lines;};
 const addPage=()=>{if(pages)pdf.addPage();const image=canvas.toDataURL('image/png');previews.push(image);pdf.addImage(image,'PNG',0,0,297,210);pages++;};
 const start=()=>{
  canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const context=canvas.getContext('2d');if(!context)throw new Error('تعذر تجهيز ملف PDF');ctx=context;ctx.fillStyle='white';ctx.fillRect(0,0,width,height);
  drawText(title,width-pad,48,32,'firebrick');drawText(subtitle,width-pad,104,23,'black');
  y=170;let right=width-pad;
  headings.forEach((heading,i)=>{const w=widths[i];ctx.fillStyle='firebrick';ctx.fillRect(right-w,y,w,65);drawText(heading,right-18,y+18,24,'white');right-=w;});y+=65;
 };
 start();
 for(const [index,row] of rows.entries()){
  setFont(24);const wrapped=row.map((cell,i)=>wrap(cell,widths[i]-36));const h=Math.max(72,Math.max(...wrapped.map(lines=>lines.length))*37+26);
  if(y+h>height-65){addPage();start();}
  let right=width-pad;
  wrapped.forEach((lines,i)=>{const w=widths[i];ctx.fillStyle=i===4?'mistyrose':index%2?'whitesmoke':'white';ctx.fillRect(right-w,y,w,h);ctx.strokeStyle='silver';ctx.lineWidth=1;ctx.strokeRect(right-w,y,w,h);lines.forEach((line,n)=>drawText(line,right-18,y+13+n*37,24,i===4?'firebrick':'black'));right-=w;});y+=h;
 }
 if(!rows.length)drawText('لا توجد نواقص في هذه الطلبية',width-pad,y+25,24,'black');
 addPage();pdf.setProperties({title,subject:'بيان نواقص طلبية التصنيع'});return {blob:pdf.output('blob'),previews};
}

/* ═════════ src/lib/style-controls.ts (مدمج) ═════════ */
/**
 * ضوابط الشكل الإضافية (خط/وزن/حدود/أيقونات/حركة) — مصدر واحد يكتب سمات على <html>
 * وتقرأها src/design/style-controls.css. الافتراضي = بدون أي سمة = الشكل الحالي بالحرف.
 */
export interface StyleControls {
  fontFamily: 'default' | 'system' | 'tahoma';
  fontWeight: 'default' | 'light' | 'bold';
  borderWidth: number; /* 0 = الافتراضي (بدون تدخّل)، وإلا px */
  iconScale: number; /* 1 = الافتراضي */
  motionScale: number; /* 1 = الافتراضي، 0 = بدون حركة */
  errorColor: string; /* '' = الافتراضي (الأحمر الحالي) */
  disabledOpacity: number; /* 0 = الافتراضي (بدون تدخّل) */
}
export const DEFAULT_STYLE_CONTROLS: StyleControls = {
  fontFamily: 'default', fontWeight: 'default', borderWidth: 0, iconScale: 1, motionScale: 1, errorColor: '', disabledOpacity: 0,
};
export const STYLE_CONTROLS_KEY = 'design.style_controls.v1';
const LS_KEY__stylecontrols = 'bravo_style_controls_v1';
const FAMILIES: Record<string, string> = {
  system: "'Segoe UI', system-ui, -apple-system, sans-serif",
  tahoma: "Tahoma, 'Segoe UI', sans-serif",
};

export function clampStyleControls(v: unknown): StyleControls {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<StyleControls>;
  const d = DEFAULT_STYLE_CONTROLS;
  const num = (x: unknown, lo: number, hi: number, def: number) => {
    const n = Number(x); return x == null || x === '' || !Number.isFinite(n) ? def : Math.min(hi, Math.max(lo, Math.round(n * 100) / 100));
  };
  return {
    fontFamily: o.fontFamily === 'system' || o.fontFamily === 'tahoma' ? o.fontFamily : d.fontFamily,
    fontWeight: o.fontWeight === 'light' || o.fontWeight === 'bold' ? o.fontWeight : d.fontWeight,
    borderWidth: num(o.borderWidth, 0, 3, d.borderWidth),
    iconScale: num(o.iconScale, 0.7, 1.4, d.iconScale),
    motionScale: num(o.motionScale, 0, 2, d.motionScale),
    errorColor: typeof o.errorColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(o.errorColor) ? o.errorColor : '',
    disabledOpacity: num(o.disabledOpacity, 0, 0.9, d.disabledOpacity),
  };
}

let motionBase: Record<string, number> | null = null;
function applyMotion(scale: number) {
  const root = document.documentElement;
  if (!motionBase) {
    motionBase = {};
    const cs = getComputedStyle(root);
    for (const sheet of Array.from(document.styleSheets)) {
      let rules: CSSRuleList;
      try { rules = sheet.cssRules; } catch { continue; }
      for (const r of Array.from(rules)) {
        const st = (r as CSSStyleRule).style;
        if (!st) continue;
        for (const name of Array.from(st)) {
          if (name.startsWith('--ds-t-') && !(name in motionBase)) {
            const val = cs.getPropertyValue(name).trim();
            const m = /^([\d.]+)s$/.exec(val);
            if (m) motionBase[name] = Number(m[1]);
          }
        }
      }
    }
  }
  for (const [name, base] of Object.entries(motionBase)) {
    if (scale === 1) root.style.removeProperty(name);
    else root.style.setProperty(name, `${Math.round(base * scale * 1000) / 1000}s`);
  }
}

export function applyStyleControls(input: StyleControls): void {
  if (typeof document === 'undefined') return;
  const c = clampStyleControls(input);
  const root = document.documentElement;
  const set = (attr: string, on: boolean, val = '') => { if (on) root.setAttribute(attr, val || '1'); else root.removeAttribute(attr); };
  if (c.fontFamily === 'default') root.style.removeProperty('--font-ar'); else root.style.setProperty('--font-ar', FAMILIES[c.fontFamily]);
  set('data-fw', c.fontWeight !== 'default', c.fontWeight);
  if (c.borderWidth) { root.style.setProperty('--ctl-bw', `${c.borderWidth}px`); set('data-bw', true); } else { root.style.removeProperty('--ctl-bw'); set('data-bw', false); }
  if (c.iconScale !== 1) { root.style.setProperty('--ctl-icon', String(c.iconScale)); set('data-icon', true); } else { root.style.removeProperty('--ctl-icon'); set('data-icon', false); }
  if (c.errorColor) { root.style.setProperty('--ds-color-red-600', c.errorColor); root.style.setProperty('--error', c.errorColor); }
  else { root.style.removeProperty('--ds-color-red-600'); root.style.removeProperty('--error'); }
  if (c.disabledOpacity) { root.style.setProperty('--ctl-dis', String(c.disabledOpacity)); set('data-dis', true); } else { root.style.removeProperty('--ctl-dis'); set('data-dis', false); }
  applyMotion(c.motionScale);
}

export function loadLocalStyleControls(): StyleControls {
  try { return clampStyleControls(JSON.parse(window.localStorage.getItem(LS_KEY__stylecontrols) || 'null')); } catch { return DEFAULT_STYLE_CONTROLS; }
}
export async function loadStyleControls(): Promise<StyleControls> {
  const local = loadLocalStyleControls();
  try {
    const res = await fetch(`/api/settings?key=${STYLE_CONTROLS_KEY}`, { cache: 'no-store' });
    if (!res.ok) return local;
    const json = (await res.json()) as { values?: Record<string, unknown> };
    let v = json.values?.[STYLE_CONTROLS_KEY];
    if (typeof v === 'string') { try { v = JSON.parse(v); } catch { /* ignore */ } }
    return v == null ? local : clampStyleControls(v);
  } catch { return local; }
}
export async function saveStyleControls(v: StyleControls): Promise<boolean> {
  const c = clampStyleControls(v);
  try { window.localStorage.setItem(LS_KEY__stylecontrols, JSON.stringify(c)); } catch { /* ignore */ }
  const res = await putSetting(STYLE_CONTROLS_KEY, c).catch(() => null);
  return !!res?.ok;
}
export function useApplyStyleControls(): void {
  useEffect(() => {
    applyStyleControls(loadLocalStyleControls());
    let alive = true;
    void loadStyleControls().then((v) => { if (alive) applyStyleControls(v); });
    return () => { alive = false; };
  }, []);
}

/* ═════════ src/lib/utils.ts (مدمج) ═════════ */
// حساب كمية المادة بناءً على النسبة وحجم الطلبية
export function calculateQuantityFromPercentage(
  batchSize: number,
  percentage: number
): number {
  return (batchSize * percentage) / 100;
}

// ضبط نسب مئوية بحيث يكون مجموعها يساوي 100.00 بالضبط (بدقة منزلتين عشريتين)
// باستخدام طريقة "أكبر باقٍ" (Largest Remainder Method) على أساس 10000 جزء.
export function normalizePercentages(values: number[]): number[] {
  const total = values.reduce((s, v) => s + (v >= 0 ? v : 0), 0);
  if (total <= 0) return values.map(() => 0);
  const scale = 10000;
  const raw = values.map((v) => ((v >= 0 ? v : 0) / total) * scale);
  const floor = raw.map((x) => Math.floor(x));
  const order = raw
    .map((x, i) => ({ i, frac: x - Math.floor(x) }))
    .sort((a, b) => b.frac - a.frac);
  const result = [...floor];
  let remaining = scale - result.reduce((s, x) => s + x, 0);
  let k = 0;
  while (remaining > 0) {
    result[order[k % order.length].i] += 1;
    remaining--;
    k++;
  }
  return result.map((x) => x / 100);
}

// التحقق من صحة مجموع النسب
export function validatePercentageSum(percentages: number[]): {
  valid: boolean;
  sum: number;
  message: string;
} {
  const sum = percentages.reduce((acc, p) => acc + p, 0);
  const roundedSum = Math.round(sum * 100) / 100;
  
  if (Math.abs(roundedSum - 100) < 0.01) {
    return { valid: true, sum: roundedSum, message: 'مجموع النسب صحيح (100%)' };
  } else if (roundedSum < 100) {
    return { valid: false, sum: roundedSum, message: `مجموع النسب أقل من 100% (${roundedSum}%)` };
  } else {
    return { valid: false, sum: roundedSum, message: `مجموع النسب أكبر من 100% (${roundedSum}%)` };
  }
}

// التحقق من توفر المخزون
export function checkStockAvailability(
  availableQuantity: number,
  requiredQuantity: number
): {
  available: boolean;
  shortage: number;
} {
  if (availableQuantity >= requiredQuantity) {
    return { available: true, shortage: 0 };
  }
  return {
    available: false,
    shortage: requiredQuantity - availableQuantity,
  };
}

// ── تحويل الوحدات وحساب التكلفة لكل منتج ────────────────────────────────────
// عامل التحويل إلى الوحدة الأساسية للعائلة (كجم للوزن / لتر للحجم)
const TO_BASE_FACTOR: Record<string, number> = {
  'طن': 1000,
  'كجم': 1,
  'جم': 0.001,
  'ملجم': 0.000001,
  'لتر': 1,
  'مل': 0.001,
};

/**
 * هل هذه الوحدة معروفة؟ (سجل الوحدات المُعدَّل من الإعدادات أو الخريطة الاحتياطية)
 * تُستخدم للتحقق قبل التقريب: `toBaseFactor` ترجع 1 لأي وحدة مجهولة، و1 تعني
 * «جرام» — فلا يمكن التمييز بين وحدة مجهولة ووحدة جرام صحيحة إلا بهذا الفحص.
 */
export function isKnownUnit(unit: string): boolean {
  const key = String(unit ?? '').trim().toLowerCase();
  if (!key) return false;
  const inRegistry = getUnits().some(
    (u) =>
      String(u.symbol).trim().toLowerCase() === key ||
      String(u.id).trim().toLowerCase() === key ||
      String(u.name).trim().toLowerCase() === key,
  );
  if (inRegistry) return true;
  return Object.keys(TO_BASE_FACTOR).some((k) => k.trim().toLowerCase() === key);
}

/**
 * نتيجة حلّ وحدة: معروفة ومعاملها صالح، أم لا.
 * `known=false` يعني: إما الاسم غير مسجّل (`reason='unknown'`)، أو الاسم مسجّل
 * لكن معامله ليس رقمًا منتهيًا موجبًا (`reason='invalid-factor'`).
 * **لا يُعاد أي معامل افتراضي** — القرار للمستهلك المالي.
 */
export type UnitResolution = {
  known: boolean;
  factor: number | null;
  name: string;
  reason: 'unknown' | 'invalid-factor' | null;
};

export function resolveUnit(unit: string): UnitResolution {
  const name = String(unit ?? '').trim();
  if (!name) return { known: false, factor: null, name, reason: 'unknown' };
  const key = name.toLowerCase();
  const found = getUnits().find(
    (u) =>
      String(u.symbol).trim().toLowerCase() === key ||
      String(u.id).trim().toLowerCase() === key ||
      String(u.name).trim().toLowerCase() === key,
  );
  let factor: number | undefined;
  if (found) {
    /* نحسب المعامل من الحقول الخام — **لا** عبر effectiveFactor لأنها تُرجع 1
       عندما يكون المعامل 0 أو NaN (`Number(u.factor) || 1`)، فيختفي التالف. */
    if (found.hasContent && found.contentUnitId) {
      const content = getUnits().find((u) => u.id === found.contentUnitId);
      const contentFactor = content ? Number(content.factor) : Number.NaN;
      factor = Number(found.contentQuantity ?? 0) * contentFactor;
    } else {
      factor = Number(found.factor);
    }
  } else if (Object.prototype.hasOwnProperty.call(TO_BASE_FACTOR, name)) factor = TO_BASE_FACTOR[name];
  else return { known: false, factor: null, name, reason: 'unknown' };

  if (typeof factor !== 'number' || !Number.isFinite(factor) || factor <= 0) {
    return { known: false, factor: null, name, reason: 'invalid-factor' };
  }
  return { known: true, factor, name, reason: null };
}

export function toBaseFactor(unit: string): number {
  /* إعدادات وحدات القياس هي المصدر الأول — أي تعديل في المعامل أو وحدة
     جديدة مضافة من شاشة الإعدادات ينعكس هنا فورًا، والخريطة القديمة احتياطية. */
  const key = String(unit ?? '').trim().toLowerCase();
  const found = getUnits().find(
    (u) =>
      String(u.symbol).trim().toLowerCase() === key ||
      String(u.id).trim().toLowerCase() === key ||
      String(u.name).trim().toLowerCase() === key,
  );
  if (found) return effectiveFactor(found) || 1;
  return TO_BASE_FACTOR[unit] ?? 1;
}

/* ═════════ src/lib/visual-control.ts (مدمج) ═════════ */
/**
 * BRAVO Visual Control Engine — محرك التحكم البصري الكامل.
 * مسؤول عن: الألوان، المكونات، التصميمات، الثيمات، الظلال، الحركات،
 * Hover/Focus/Active، تخصيص الأقسام والمكونات والعناصر الفردية.
 * مستقل تمامًا عن نظام المقاسات (Adaptive Sizing) — لا يغيّر Breakpoints
 * ولا توزيع الصفحات ولا عرض الحاويات.
 */

export type VisualState =
  | 'normal' | 'hover' | 'focus' | 'focusVisible' | 'active' | 'pressed'
  | 'disabled' | 'loading' | 'selected' | 'expanded' | 'open' | 'closed'
  | 'error' | 'success' | 'warning';

export type VisualKind =
  | 'button' | 'actionButton' | 'input' | 'select' | 'popup' | 'modal'
  | 'sectionHeader' | 'table' | 'card' | 'form' | 'sidebar' | 'bottomNav'
  | 'badge' | 'tabs' | 'notification' | 'searchField' | 'iconButton'
  | 'composite' | 'stat' | 'misc';

export interface VisualKindDef {
  id: VisualKind;
  label: string;
  labelAr: string;
  /** محدّدات CSS حقيقية تطابق عناصر BRAVO الفعلية */
  selectors: string[];
  states: VisualState[];
  /** المكونات الحقيقية التابعة لهذه الفئة */
  components: { name: string; file: string }[];
  description: string;
}

export interface VisualProps {
  background?: string;
  backgroundImage?: string;
  color?: string;
  borderColor?: string;
  borderWidth?: string;
  borderStyle?: string;
  borderRadius?: string;
  borderTopLeftRadius?: string;
  borderTopRightRadius?: string;
  borderBottomLeftRadius?: string;
  borderBottomRightRadius?: string;
  outline?: string;
  boxShadow?: string;
  fontSize?: string;
  fontWeight?: string;
  fontFamily?: string;
  lineHeight?: string;
  letterSpacing?: string;
  textAlign?: string;
  textTransform?: string;
  width?: string;
  height?: string;
  minWidth?: string;
  maxWidth?: string;
  minHeight?: string;
  maxHeight?: string;
  padding?: string;
  margin?: string;
  gap?: string;
  iconSize?: string;
  iconColor?: string;
  transitionDuration?: string;
  transitionTimingFunction?: string;
  transitionProperty?: string;
  transform?: string;
  opacity?: string;
  animationName?: string;
  animationDuration?: string;
  animationTimingFunction?: string;
  animationIterationCount?: string;
  overlayColor?: string;
  placeholderColor?: string;
  shadowX?: string;
  shadowY?: string;
  shadowBlur?: string;
  shadowSpread?: string;
  shadowColor?: string;
  shadowOpacity?: string;
}

export interface LayeredVisualProps {
  normal: VisualProps;
  hover: VisualProps;
  focus: VisualProps;
  focusVisible: VisualProps;
  active: VisualProps;
  pressed: VisualProps;
  disabled: VisualProps;
  selected: VisualProps;
  open: VisualProps;
  closed: VisualProps;
  error: VisualProps;
  success: VisualProps;
  warning: VisualProps;
  loading: VisualProps;
  expanded: VisualProps;
}

export function emptyLayered(): LayeredVisualProps {
  return {
    normal: {}, hover: {}, focus: {}, focusVisible: {}, active: {}, pressed: {},
    disabled: {}, selected: {}, open: {}, closed: {}, error: {}, success: {},
    warning: {}, loading: {}, expanded: {},
  };
}

export function mergeVisualProps(...layers: Array<VisualProps | undefined>): VisualProps {
  const out: VisualProps = {};
  for (const l of layers) {
    if (!l) continue;
    for (const [k, v] of Object.entries(l)) {
      if (v !== undefined && v !== '') (out as Record<string, string>)[k] = v;
    }
  }
  return out;
}

export function mergeLayered(...layers: Array<LayeredVisualProps | undefined>): LayeredVisualProps {
  const base = emptyLayered();
  for (const l of layers) {
    if (!l) continue;
    for (const state of Object.keys(base) as VisualState[]) {
      base[state] = mergeVisualProps(base[state], (l as LayeredVisualProps)[state]);
    }
  }
  return base;
}

/** خريطة تخزين: global → section → component → instance */
export interface OverrideStore {
  global: Partial<Record<VisualKind, LayeredVisualProps>>;
  section: Record<string, Partial<Record<VisualKind, LayeredVisualProps>>>;
  component: Record<string, LayeredVisualProps>;
  instance: Record<string, LayeredVisualProps>;
}

export function emptyOverrideStore(): OverrideStore {
  return { global: {}, section: {}, component: {}, instance: {} };
}

export const OVERRIDES_STORAGE_KEY = 'bravo-visual-overrides-v1';

/* ================== الفئات العشرون ================== */

const BTN_SELECTORS = ['.btn', '.rm-action-btn', '.action-menu-trigger', 'button.btn', '.hdr-action-btn', '.hdr-io-btn'];
const ACTION_SELECTORS = ['.rm-action-btn', '.btn.btn-save', '.btn-danger', '.btn-success', '.btn-copy-solid', '.btn-red-solid', '.btn-violet-solid', '.btn-del-confirm', '.btn-del-cancel'];
const INPUT_SELECTORS = ['.input', '.fa-input', 'input.input', 'textarea.input'];
const SELECT_SELECTORS = ['.select-trigger', 'select.input', '.select-value'];
const POPUP_SELECTORS = ['.select-popup', '.action-menu-popup', '.select-trigger'];
const MODAL_SELECTORS = ['.modal', '.modal-overlay', '.modal-close'];
const HEADER_SELECTORS = ['.card-header', '.page-header-icon', '.section-header-bar', 'h1', 'h2'];
const TABLE_SELECTORS = ['.table', '.table th', '.table td', '.table-container', '.rm-table-card'];
const CARD_SELECTORS = ['.card', '.stat-card', '.form-card', '.card-body', '.card-footer'];
const FORM_SELECTORS = ['.input-group', '.input-label', '.field-addon', '.error-message', '.form-grid'];
const SIDEBAR_SELECTORS = ['.sidebar', '.section-sidebar', '.nav-item', '.sidebar-header'];
const BOTTOMNAV_SELECTORS = ['.bottom-nav', '.bottom-nav-item'];
const BADGE_SELECTORS = ['.rm-status-pill', '.badge', '.currency-badge', '.unit-badge', '.badge-primary', '.badge-success'];
const TAB_SELECTORS = ['.form-tabs', '.form-tab', '.tab-item', '.nav-item'];
const NOTIFY_SELECTORS = ['.toast-item', '.toast-container', '.toast-title', '.toast-message'];
export const SEARCH_SELECTORS = ['input[type="search"]', 'input[placeholder*="بحث"]', '.search-input', '.hdr-search-input', '.header-search-input', '.page-header-search .input', '.lab-pick-search', '.lab-search-input'];
const ICONBTN_SELECTORS = ['.btn-icon', '.icon-btn', '.modal-close', '.toast-close', '.btn-close-danger', '.hdr-io-btn', '.hdr-search-btn'];
const COMPOSITE_SELECTORS = ['.field-addon', '.input-group', '.pd-bit', '.price-entry', '.rm-restore-choice'];
const STAT_SELECTORS = ['.stat-card', '.stat-value', '.stat-label', '.stat-icon'];
const MISC_SELECTORS = ['.empty-state', '.template-block', '.scroll-btn', '.smooth-scroll'];

export const VISUAL_KINDS: VisualKindDef[] = [
  { id: 'button', label: 'Button', labelAr: 'أزرار عادية', selectors: BTN_SELECTORS, states: ['normal','hover','focus','focusVisible','active','pressed','disabled','loading','selected','expanded','open','closed'], components: [], description: 'أزرار .btn العامة' },
  { id: 'actionButton', label: 'Action Button', labelAr: 'أزرار إجراءات', selectors: ACTION_SELECTORS, states: ['normal','hover','focus','focusVisible','active','pressed','disabled','loading'], components: [{name:'ScrollButtons',file:'src/components/shell/ScrollButtons.tsx'}], description: 'أزرار إجراءات الجداول .rm-action-btn' },
  { id: 'input', label: 'Input', labelAr: 'خانات إدخال', selectors: INPUT_SELECTORS, states: ['normal','hover','focus','focusVisible','disabled','error','success','warning'], components: [{name:'Field',file:'src/design/primitives/Field.tsx'},{name:'NumberField',file:'src/design/primitives/field/NumberField.tsx'},{name:'MeasureField',file:'src/design/primitives/field/MeasureField.tsx'},{name:'AutoGrowTextarea',file:'src/design/primitives/field/AutoGrowTextarea.tsx'}], description: 'حقول .input' },
  { id: 'select', label: 'Select', labelAr: 'قوائم منسدلة', selectors: SELECT_SELECTORS, states: ['normal','hover','focus','focusVisible','disabled','error','open','closed'], components: [{name:'Select',file:'src/design/primitives/field/Select.tsx'},{name:'UnitSelect',file:'src/design/primitives/field/UnitSelect.tsx'}], description: 'قوائم .select-trigger' },
  { id: 'popup', label: 'Popup', labelAr: 'قوائم منبثقة', selectors: POPUP_SELECTORS, states: ['normal','hover','focus','open','closed','selected'], components: [{name:'ActionMenu',file:'src/design/primitives/overlay/ActionMenu.tsx'},{name:'Select',file:'src/design/primitives/field/Select.tsx'}], description: 'قوائم منبثقة' },
  { id: 'modal', label: 'Modal', labelAr: 'نوافذ وحوار', selectors: MODAL_SELECTORS, states: ['normal','hover','focus','open','closed','error'], components: [{name:'Modal',file:'src/design/primitives/overlay/Modal.tsx'},{name:'DeleteConfirm',file:'src/design/primitives/overlay/DeleteConfirm.tsx'}], description: 'نوافذ .modal' },
  { id: 'sectionHeader', label: 'Section Header', labelAr: 'رؤوس أقسام', selectors: HEADER_SELECTORS, states: ['normal','hover','selected'], components: [{name:'PageHeader',file:'src/components/shell/PageHeader.tsx'},{name:'SectionHeaderBar',file:'src/components/shell/SectionHeaderBar.tsx'}], description: 'رؤوس الأقسام' },
  { id: 'table', label: 'Table', labelAr: 'جداول', selectors: TABLE_SELECTORS, states: ['normal','hover','selected','loading','error'], components: [{name:'DataTable',file:'src/design/primitives/table/DataTable.tsx'}], description: 'جداول .table' },
  { id: 'card', label: 'Card', labelAr: 'بطاقات', selectors: CARD_SELECTORS, states: ['normal','hover','focus','selected','expanded','loading'], components: [{name:'ProductCard',file:'src/design/primitives/card/ProductCard.tsx'},{name:'SupplierCard',file:'src/design/primitives/card/SupplierCard.tsx'}], description: 'بطاقات .card' },
  { id: 'form', label: 'Form', labelAr: 'نماذج وفورم', selectors: FORM_SELECTORS, states: ['normal','hover','focus','focusVisible','disabled','error','success','warning'], components: [{name:'Field',file:'src/design/primitives/Field.tsx'}], description: 'نماذج كاملة' },
  { id: 'sidebar', label: 'Sidebar', labelAr: 'قوائم جانبية', selectors: SIDEBAR_SELECTORS, states: ['normal','hover','focus','active','selected','expanded','open','closed'], components: [{name:'Sidebar',file:'src/components/shell/Sidebar.tsx'},{name:'SectionSidebar',file:'src/components/shell/SectionSidebar.tsx'},{name:'TemplatesSidebar',file:'src/components/shell/TemplatesSidebar.tsx'}], description: 'القوائم الجانبية' },
  { id: 'bottomNav', label: 'BottomNav', labelAr: 'قوائم سفلية', selectors: BOTTOMNAV_SELECTORS, states: ['normal','hover','focus','active','selected'], components: [{name:'BottomNav',file:'src/components/shell/BottomNav.tsx'}], description: 'الشريط السفلي' },
  { id: 'badge', label: 'Badge', labelAr: 'شارات وحالة', selectors: BADGE_SELECTORS, states: ['normal','hover','focus','active','success','warning','error','selected'], components: [{name:'UnitBadge',file:'src/design/primitives/UnitBadge.tsx'}], description: 'شارات الحالة' },
  { id: 'tabs', label: 'Tabs', labelAr: 'تبويبات', selectors: TAB_SELECTORS, states: ['normal','hover','focus','selected','active','disabled'], components: [{name:'FormTabs',file:'src/design/primitives/FormTabs.tsx'}], description: 'تبويبات' },
  { id: 'notification', label: 'Notification', labelAr: 'إشعارات', selectors: NOTIFY_SELECTORS, states: ['normal','hover','success','warning','error','loading'], components: [{name:'Toast',file:'src/design/primitives/feedback/Toast.tsx'}], description: 'إشعارات Toast' },
  { id: 'searchField', label: 'Search Field', labelAr: 'حقول بحث', selectors: SEARCH_SELECTORS, states: ['normal','hover','focus','focusVisible','disabled','error'], components: [{name:'Field',file:'src/design/primitives/Field.tsx'}], description: 'حقول بحث' },
  { id: 'iconButton', label: 'IconButton', labelAr: 'أزرار أيقونات', selectors: ICONBTN_SELECTORS, states: ['normal','hover','focus','focusVisible','active','pressed','disabled'], components: [{name:'FieldIcon',file:'src/design/primitives/field/FieldIcon.tsx'},{name:'HeaderImportExport',file:'src/design/primitives/HeaderImportExport.tsx'}], description: 'أزرار أيقونات' },
  { id: 'composite', label: 'Composite', labelAr: 'عناصر مركبة', selectors: COMPOSITE_SELECTORS, states: ['normal','hover','focus','focusVisible','active','disabled','error'], components: [{name:'FieldAddon',file:'src/design/primitives/field/FieldAddon.tsx'}], description: 'عناصر مركبة' },
  { id: 'stat', label: 'Stat', labelAr: 'عرض وإحصائيات', selectors: STAT_SELECTORS, states: ['normal','hover','selected','loading','success'], components: [], description: 'إحصائيات' },
  { id: 'misc', label: 'Misc', labelAr: 'بقية العناصر', selectors: MISC_SELECTORS, states: ['normal','hover','focus','loading','error'], components: [{name:'EmptyState',file:'src/design/primitives/feedback/EmptyState.tsx'},{name:'TemplateBlockView',file:'src/design/blocks/TemplateBlockView.tsx'}], description: 'بقية العناصر المكتشفة' },
];

export function kindById(id: string): VisualKindDef | undefined {
  return VISUAL_KINDS.find((k) => k.id === id);
}

/** أقسام BRAVO الفعلية (MODULE_COLORS keys + أقسام المنتجات الثلاثة) */
export const VISUAL_SECTIONS: { id: string; label: string }[] = [
  { id: 'dashboard', label: 'لوحة التحكم' },
  { id: 'raw-materials', label: 'الخامات' },
  { id: 'suppliers', label: 'الموردون' },
  { id: 'purchases', label: 'المشتريات' },
  { id: 'formulas', label: 'التركيبات' },
  { id: 'formula-lab', label: 'معمل التركيبات' },
  { id: 'products', label: 'المنتجات' },
  { id: 'production', label: 'التصنيع' },
  { id: 'inventory', label: 'المخزون والمخازن' },
  { id: 'warehouses', label: 'المخازن' },
  { id: 'sales', label: 'المبيعات والفواتير' },
  { id: 'invoices', label: 'الفواتير' },
  { id: 'customers', label: 'العملاء والحسابات' },
  { id: 'debts', label: 'الديون' },
  { id: 'expenses', label: 'المصروفات' },
  { id: 'reports', label: 'التقارير' },
  { id: 'books', label: 'الكتب والكورسات' },
  { id: 'academy', label: 'الأكاديمية' },
  { id: 'packaging', label: 'التعبئة' },
  { id: 'pos', label: 'نقطة البيع' },
  { id: 'settings', label: 'الإعدادات' },
  { id: 'detergents', label: 'المنظفات' },
  { id: 'global', label: 'البرنامج كاملاً (عام)' },
];

/** كل المكونات المرتبطة فعليًا (32 في المكتبات الحالية) */
export const VISUAL_COMPONENTS: { id: string; name: string; kind: VisualKind; file: string }[] = [
  { id: 'cmp-action-menu', name: 'ActionMenu', kind: 'popup', file: 'src/design/primitives/overlay/ActionMenu.tsx' },
  { id: 'cmp-bottom-nav', name: 'BottomNav', kind: 'bottomNav', file: 'src/components/shell/BottomNav.tsx' },
  { id: 'cmp-scroll-buttons', name: 'ScrollButtons', kind: 'actionButton', file: 'src/components/shell/ScrollButtons.tsx' },
  { id: 'cmp-form-tabs', name: 'FormTabs', kind: 'tabs', file: 'src/design/primitives/FormTabs.tsx' },
  { id: 'cmp-field', name: 'Field', kind: 'input', file: 'src/design/primitives/Field.tsx' },
  { id: 'cmp-field-addon', name: 'FieldAddon', kind: 'composite', file: 'src/design/primitives/field/FieldAddon.tsx' },
  { id: 'cmp-field-icon', name: 'FieldIcon', kind: 'iconButton', file: 'src/design/primitives/field/FieldIcon.tsx' },
  { id: 'cmp-number-field', name: 'NumberField', kind: 'input', file: 'src/design/primitives/field/NumberField.tsx' },
  { id: 'cmp-measure-field', name: 'MeasureField', kind: 'input', file: 'src/design/primitives/field/MeasureField.tsx' },
  { id: 'cmp-autogrow', name: 'AutoGrowTextarea', kind: 'input', file: 'src/design/primitives/field/AutoGrowTextarea.tsx' },
  { id: 'cmp-header-import', name: 'HeaderImportExport', kind: 'iconButton', file: 'src/design/primitives/HeaderImportExport.tsx' },
  { id: 'cmp-select', name: 'Select', kind: 'select', file: 'src/design/primitives/field/Select.tsx' },
  { id: 'cmp-unit-select', name: 'UnitSelect', kind: 'select', file: 'src/design/primitives/field/UnitSelect.tsx' },
  { id: 'cmp-modal', name: 'Modal', kind: 'modal', file: 'src/design/primitives/overlay/Modal.tsx' },
  { id: 'cmp-delete-confirm', name: 'DeleteConfirm', kind: 'modal', file: 'src/design/primitives/overlay/DeleteConfirm.tsx' },
  { id: 'cmp-data-table', name: 'DataTable', kind: 'table', file: 'src/design/primitives/table/DataTable.tsx' },
  { id: 'cmp-product-card', name: 'ProductCard', kind: 'card', file: 'src/design/primitives/card/ProductCard.tsx' },
  { id: 'cmp-supplier-card', name: 'SupplierCard', kind: 'card', file: 'src/design/primitives/card/SupplierCard.tsx' },
  { id: 'cmp-empty-state', name: 'EmptyState', kind: 'misc', file: 'src/design/primitives/feedback/EmptyState.tsx' },
  { id: 'cmp-template-block', name: 'TemplateBlockView', kind: 'misc', file: 'src/design/blocks/TemplateBlockView.tsx' },
  { id: 'cmp-unit-badge', name: 'UnitBadge', kind: 'badge', file: 'src/design/primitives/UnitBadge.tsx' },
  { id: 'cmp-country-flag', name: 'CountryFlag', kind: 'iconButton', file: 'src/design/primitives/CountryFlag.tsx' },
  { id: 'cmp-section-sidebar', name: 'SectionSidebar', kind: 'sidebar', file: 'src/components/shell/SectionSidebar.tsx' },
  { id: 'cmp-sidebar', name: 'Sidebar', kind: 'sidebar', file: 'src/components/shell/Sidebar.tsx' },
  { id: 'cmp-templates-sidebar', name: 'TemplatesSidebar', kind: 'sidebar', file: 'src/components/shell/TemplatesSidebar.tsx' },
  { id: 'cmp-page-header', name: 'PageHeader', kind: 'sectionHeader', file: 'src/components/shell/PageHeader.tsx' },
  { id: 'cmp-section-header-bar', name: 'SectionHeaderBar', kind: 'sectionHeader', file: 'src/components/shell/SectionHeaderBar.tsx' },
  { id: 'cmp-app-shell', name: 'AppShell', kind: 'misc', file: 'src/components/shell/AppShell.tsx' },
  { id: 'cmp-section-page', name: 'SectionPage', kind: 'sectionHeader', file: 'src/components/shell/SectionPage.tsx' },
  { id: 'cmp-smooth-scroll', name: 'SmoothScroll', kind: 'misc', file: 'src/components/shell/SmoothScroll.tsx' },
  { id: 'cmp-stable-span', name: 'StableSpan', kind: 'misc', file: 'src/design/primitives/StableSpan.tsx' },
  { id: 'cmp-toast', name: 'Toast', kind: 'notification', file: 'src/design/primitives/feedback/Toast.tsx' },
];

/* ================== 20 قالبًا مستقلًا لكل فئة ================== */

export interface VisualTemplate {
  id: string;
  name: string;
  kind: VisualKind;
  /** خصائص الحالة الطبيعية + hover/active */
  layered: LayeredVisualProps;
  description: string;
  /** هل يختلف عن الباقين بصريًا (للتحقق البرمجي) */
  signature: string;
}

function L(normal: VisualProps, hover: VisualProps = {}, active: VisualProps = {}, focusVisible: VisualProps = {}): LayeredVisualProps {
  const e = emptyLayered();
  e.normal = normal;
  e.hover = hover;
  e.active = active;
  e.pressed = active;
  e.focusVisible = focusVisible;
  e.focus = focusVisible;
  return e;
}

/** 20 وصفات حقيقية مختلفة: لون/تدرج/حد/ظل/انحناء/إضاءة.
 * مبدأ الحفاظ على التأثيرات: Hover/Activity يبدلان السطح/النص فقط — لا يحذفان
 * الرفعة/اللمعان/الظل الأساسيين، حتى تظل التأثيرات موجودة في كل شيء. */
const RECIPES: { name: string; desc: string; layered: LayeredVisualProps }[] = [
  { name: 'مصمت كلاسيكي', desc: 'خلفية صلبة + ظل متوسط', layered: L({ background: 'var(--ds-primary)', color: `${VC_COLORS.hex_ffffff}`, borderRadius: 'var(--p-rem-0-75)', borderWidth: 'var(--p-px-2)', borderColor: `${VC_COLORS.hex_1e40af}`, boxShadow: `0 var(--p-px-8) var(--p-px-20) -6px ${VC_COLORS.rgb_0_0_0_0_25}` }, { background: `${VC_COLORS.hex_1d4ed8}` }, { background: `${VC_COLORS.hex_1e3a8a}` }) },
  { name: 'حدود شفافة', desc: 'خلفية بيضاء + حد ملوّن', layered: L({ background: `${VC_COLORS.hex_ffffff}`, color: 'var(--ds-primary)', borderWidth: 'var(--p-px-2)', borderColor: 'var(--ds-primary)', borderStyle: 'solid', borderRadius: 'var(--p-rem-0-75)', boxShadow: 'none' }, { background: `${VC_COLORS.hex_eff6ff}`, color: `${VC_COLORS.hex_1d4ed8}` }, { background: `${VC_COLORS.hex_dbeafe}` }) },
  { name: 'ناعم فاتح', desc: 'خلفية فاتحة + نص ملوّن', layered: L({ background: `${VC_COLORS.hex_dbeafe}`, color: `${VC_COLORS.hex_1e40af}`, borderRadius: 'var(--p-px-9999)', borderWidth: 'var(--p-px-1)', borderColor: 'transparent', boxShadow: 'none' }, { background: `${VC_COLORS.hex_bfdbfe}` }, { background: `${VC_COLORS.hex_93c5fd}` }) },
  { name: 'تدرج خطي', desc: 'تدرج سماوي→أزرق', layered: L({ backgroundImage: `linear-gradient(135deg, ${VC_COLORS.hex_38bdf8}, var(--ds-primary))`, color: `${VC_COLORS.hex_ffffff}`, borderRadius: 'var(--p-rem-1)', borderWidth: 'var(--p-px-1)', borderColor: 'transparent', boxShadow: `0 var(--p-px-10) var(--p-px-28) -8px ${VC_COLORS.rgb_37_99_235_0_5}` }, { background: 'var(--ds-primary)' }, { background: `${VC_COLORS.hex_1e3a8a}` }) },
  { name: 'زجاجي', desc: 'خلفية بيضاء شفافة + blur', layered: L({ background: `${VC_COLORS.rgb_255_255_255_0_55}`, color: 'var(--ds-text-primary)', borderWidth: 'var(--p-px-1)', borderColor: `${VC_COLORS.rgb_255_255_255_0_8}`, borderRadius: 'var(--p-rem-1-25)', boxShadow: `0 var(--p-px-8) var(--p-px-32) -8px ${VC_COLORS.rgb_0_0_0_0_18}` }, { background: `${VC_COLORS.rgb_255_255_255_0_75}` }, { background: `${VC_COLORS.rgb_255_255_255_0_85}` }) },
  { name: 'نيومورفيك', desc: 'ظل مزدوج بارز وغائر', layered: L({ background: `${VC_COLORS.hex_e8eef5}`, color: `${VC_COLORS.hex_334155}`, borderRadius: 'var(--p-rem-1)', borderWidth: 'var(--p-px-0)', borderColor: 'transparent', boxShadow: `var(--p-px-6) var(--p-px-6) var(--p-px-12) ${VC_COLORS.rgb_163_177_198_0_5}, -6px -6px var(--p-px-12) ${VC_COLORS.rgb_255_255_255_0_9}` }, { boxShadow: `inset var(--p-px-4) var(--p-px-4) var(--p-px-8) ${VC_COLORS.rgb_163_177_198_0_5}, inset -4px -4px var(--p-px-8) ${VC_COLORS.rgb_255_255_255_0_9}` }, { boxShadow: `inset var(--p-px-6) var(--p-px-6) var(--p-px-12) ${VC_COLORS.rgb_163_177_198_0_6}, inset -6px -6px var(--p-px-12) ${VC_COLORS.rgb_255_255_255_0_9}` }) },
  { name: 'مرتفع مرح', desc: 'رفع كبير + ظل عميق', layered: L({ background: 'var(--ds-primary-light)', color: `${VC_COLORS.hex_ffffff}`, borderRadius: 'var(--p-rem-1-5)', borderWidth: 'var(--p-px-2)', borderColor: `${VC_COLORS.hex_5b21b6}`, boxShadow: `0 var(--p-px-12) var(--p-px-28) -8px ${VC_COLORS.rgb_124_58_237_0_45}`, transitionDuration: '0.35s' }, { background: 'var(--ds-primary-dark)', boxShadow: `0 var(--p-px-16) var(--p-px-36) -10px ${VC_COLORS.rgb_124_58_237_0_55}` }, { background: `${VC_COLORS.hex_5b21b6}` }) },
  { name: 'أدنى حد', desc: 'بدون خلفية أو ظل', layered: L({ background: 'transparent', color: `${VC_COLORS.hex_475569}`, borderRadius: 'var(--p-rem-0-5)', borderWidth: 'var(--p-px-0)', borderColor: 'transparent', boxShadow: 'none' }, { background: `${VC_COLORS.hex_f1f5f9}`, color: 'var(--ds-text-primary)' }, { background: `${VC_COLORS.hex_e2e8f0}` }) },
  { name: 'توهج نيون', desc: 'توهج خارجي بلون العنصر', layered: L({ background: 'var(--ds-text-primary)', color: `${VC_COLORS.hex_22d3ee}`, borderRadius: 'var(--p-rem-0-75)', borderWidth: 'var(--p-px-2)', borderColor: `${VC_COLORS.hex_22d3ee}`, boxShadow: `0 0 var(--p-px-18) ${VC_COLORS.rgb_34_211_238_0_55}, 0 0 var(--p-px-42) ${VC_COLORS.rgb_34_211_238_0_25}` }, { boxShadow: `0 0 var(--p-px-26) ${VC_COLORS.rgb_34_211_238_0_8}, 0 0 var(--p-px-60) ${VC_COLORS.rgb_34_211_238_0_4}` }, { boxShadow: `0 0 var(--p-px-8) ${VC_COLORS.rgb_34_211_238_0_4}` }) },
  { name: 'حبة دواء', desc: 'انحناء كامل Pill', layered: L({ background: `${VC_COLORS.hex_059669}`, color: `${VC_COLORS.hex_ffffff}`, borderRadius: 'var(--p-px-9999)', borderWidth: 'var(--p-px-2)', borderColor: `${VC_COLORS.hex_047857}`, boxShadow: `0 var(--p-px-6) var(--p-px-16) -4px ${VC_COLORS.rgb_5_150_105_0_4}` }, { background: `${VC_COLORS.hex_047857}` }, { background: `${VC_COLORS.hex_065f46}` }) },
  { name: 'مربع حاد', desc: 'زوايا صفرية + حد عريض', layered: L({ background: `${VC_COLORS.hex_ffffff}`, color: 'var(--ds-text-primary)', borderRadius: 'var(--p-px-0)', borderWidth: 'var(--p-px-3)', borderColor: 'var(--ds-text-primary)', boxShadow: 'none' }, { background: 'var(--ds-text-primary)', color: `${VC_COLORS.hex_ffffff}` }, { background: `${VC_COLORS.hex_1e293b}` }) },
  { name: 'شبحي دافئ', desc: 'خلفية شفافة + نص أساسي', layered: L({ background: 'transparent', color: 'var(--ds-primary-dark)', borderRadius: 'var(--p-rem-0-75)', borderWidth: 'var(--p-px-2)', borderColor: 'transparent', boxShadow: 'none' }, { background: `${VC_COLORS.hex_f5f3ff}`, borderColor: `${VC_COLORS.hex_ddd6fe}` }, { background: `${VC_COLORS.hex_ede9fe}` }) },
  { name: 'ثلاثي الأبعاد', desc: 'حد سفلي سميك + ظل حاد', layered: L({ background: `${VC_COLORS.hex_f59e0b}`, color: `${VC_COLORS.hex_ffffff}`, borderRadius: 'var(--p-rem-0-75)', borderWidth: 'var(--p-px-2)', borderColor: `${VC_COLORS.hex_b45309}`, boxShadow: `0 var(--p-px-6) 0 ${VC_COLORS.hex_92400e}, 0 var(--p-px-12) var(--p-px-24) -8px ${VC_COLORS.rgb_0_0_0_0_35}` }, { background: `${VC_COLORS.hex_d97706}` }, { background: `${VC_COLORS.hex_b45309}`, boxShadow: `0 var(--p-px-2) 0 ${VC_COLORS.hex_92400e}` }) },
  { name: 'معدني', desc: 'تدرج رمادي لامع', layered: L({ backgroundImage: `linear-gradient(180deg, ${VC_COLORS.hex_f8fafc} 0%, ${VC_COLORS.hex_cbd5e1} 45%, ${VC_COLORS.hex_94a3b8} 55%, ${VC_COLORS.hex_e2e8f0} 100%)`, color: `${VC_COLORS.hex_1e293b}`, borderRadius: 'var(--p-rem-0-5)', borderWidth: 'var(--p-px-1)', borderColor: `${VC_COLORS.hex_64748b}`, boxShadow: `inset 0 var(--p-px-1) 0 ${VC_COLORS.rgb_255_255_255_0_9}, 0 var(--p-px-4) var(--p-px-10) -2px ${VC_COLORS.rgb_0_0_0_0_25}` }, { background: `${VC_COLORS.hex_e2e8f0}` }, { background: `${VC_COLORS.hex_cbd5e1}` }) },
  { name: 'متحرك لامع', desc: 'مع لمعة عند المرور', layered: L({ background: `var(--ds-danger, ${VC_COLORS.hex_dc2626})`, color: `${VC_COLORS.hex_ffffff}`, borderRadius: 'var(--p-rem-1)', borderWidth: 'var(--p-px-2)', borderColor: `${VC_COLORS.hex_991b1b}`, boxShadow: `0 var(--p-px-10) var(--p-px-24) -8px ${VC_COLORS.rgb_220_38_38_0_55}`, transitionDuration: '0.45s' }, { background: `${VC_COLORS.hex_b91c1c}` }, { background: `${VC_COLORS.hex_991b1b}` }) },
  { name: 'فاخر ذهبي', desc: 'خلفية داكنة + إطار ذهبي', layered: L({ background: `${VC_COLORS.hex_111827}`, color: `${VC_COLORS.hex_fbbf24}`, borderRadius: 'var(--p-rem-0-5)', borderWidth: 'var(--p-px-2)', borderColor: `${VC_COLORS.hex_d97706}`, boxShadow: `0 var(--p-px-8) var(--p-px-24) -8px ${VC_COLORS.rgb_217_119_6_0_6}` }, { color: `${VC_COLORS.hex_fde68a}` }, { color: `${VC_COLORS.hex_fbbf24}` }) },
  { name: 'مسطح نظيف', desc: 'ألوان مسطحة بدون ظل', layered: L({ background: `${VC_COLORS.hex_0ea5e9}`, color: `${VC_COLORS.hex_ffffff}`, borderRadius: 'var(--p-rem-0-5)', borderWidth: 'var(--p-px-0)', borderColor: 'transparent', boxShadow: 'none' }, { background: `${VC_COLORS.hex_0284c7}` }, { background: `${VC_COLORS.hex_0369a1}` }) },
  { name: 'محدد غامق', desc: 'حد سفلي ملوّن فقط', layered: L({ background: `${VC_COLORS.hex_ffffff}`, color: 'var(--ds-text-primary)', borderRadius: 'var(--p-rem-0-75)', borderWidth: 'var(--p-px-0)', borderColor: 'transparent', boxShadow: 'inset 0 -4px 0 var(--ds-primary)' }, { boxShadow: 'inset 0 -6px 0 var(--ds-primary)' }, { boxShadow: 'inset 0 -2px 0 var(--ds-primary)' }) },
  { name: 'ظل ملوّن', desc: 'ظل على شكل العنصر', layered: L({ background: `${VC_COLORS.hex_ffffff}`, color: `${VC_COLORS.hex_065f46}`, borderRadius: 'var(--p-rem-1)', borderWidth: 'var(--p-px-2)', borderColor: `${VC_COLORS.hex_a7f3d0}`, boxShadow: `0 var(--p-px-16) var(--p-px-32) -8px ${VC_COLORS.rgb_16_185_129_0_45}` }, { boxShadow: `0 var(--p-px-20) var(--p-px-36) -10px ${VC_COLORS.rgb_16_185_129_0_5}` }, { boxShadow: `0 var(--p-px-8) var(--p-px-20) -6px ${VC_COLORS.rgb_16_185_129_0_4}` }) },
  { name: 'مخصص مركب', desc: 'تدرج + حد + ظل + انحناء', layered: L({ backgroundImage: `linear-gradient(90deg, ${VC_COLORS.hex_ec4899}, ${VC_COLORS.hex_8b5cf6})`, color: `${VC_COLORS.hex_ffffff}`, borderRadius: 'var(--p-rem-2)', borderWidth: 'var(--p-px-3)', borderColor: `${VC_COLORS.hex_ffffff}`, boxShadow: `0 var(--p-px-12) var(--p-px-30) -8px ${VC_COLORS.rgb_236_72_153_0_55}, inset 0 var(--p-px-1) 0 ${VC_COLORS.rgb_255_255_255_0_4}` }, { background: `${VC_COLORS.hex_8b5cf6}` }, { background: 'var(--ds-primary-light)' }) },
];

export function templatesForKind(kind: VisualKind): VisualTemplate[] {
  return RECIPES.map((r, i) => ({
    id: `${kind}-${String(i + 1).padStart(2, '0')}`,
    name: r.name,
    kind,
    layered: r.layered,
    description: r.desc,
    signature: JSON.stringify(r.layered.normal),
  }));
}

export function allTemplatesDistinct(kind: VisualKind): boolean {
  const sigs = new Set(templatesForKind(kind).map((t) => t.signature));
  return sigs.size === 20;
}

/* ================== بناء CSS وتطبيقه ================== */

function esc(v: string | undefined): string {
  return String(v ?? '').replace(/</g, '').trim();
}

function propsToDecls(p: VisualProps): string {
  const d: string[] = [];
  /* الخلفية shorthand أولًا ثم image longhand: عندما يُعيّن المستخدم لونًا فقط
     يُلغى تدرّج inline داخل المكونات (HeaderActionButton/ActionButton) بحيث
     يظهر الإعداد بصريًا، وعند وجود تدرج مطلوب يُستعاد فوق اللون مباشرةً. */
  const bgColor = p.background ? esc(p.background) : '';
  const bgImg = p.backgroundImage ? esc(p.backgroundImage) : '';
  if (bgColor) {
    d.push(`background: ${bgColor}`);
    if (bgImg) d.push(`background-image: ${bgImg}`);
  } else if (bgImg) {
    d.push(`background-image: ${bgImg}`);
  }
  if (p.color) d.push(`color: ${esc(p.color)}`);
  if (p.borderColor) d.push(`border-color: ${esc(p.borderColor)}`);
  if (p.borderWidth) d.push(`border-width: ${esc(p.borderWidth)}`);
  if (p.borderStyle) d.push(`border-style: ${esc(p.borderStyle)}`);
  if (p.borderRadius) d.push(`border-radius: ${esc(p.borderRadius)}`);
  if (p.boxShadow) d.push(`box-shadow: ${esc(p.boxShadow)}`);
  if (p.fontSize) d.push(`font-size: ${esc(p.fontSize)}`);
  if (p.fontWeight) d.push(`font-weight: ${esc(p.fontWeight)}`);
  if (p.fontFamily) d.push(`font-family: ${esc(p.fontFamily)}`);
  if (p.lineHeight) d.push(`line-height: ${esc(p.lineHeight)}`);
  if (p.width) d.push(`width: ${esc(p.width)}`);
  if (p.height) d.push(`height: ${esc(p.height)}`);
  if (p.minWidth) d.push(`min-width: ${esc(p.minWidth)}`);
  if (p.maxWidth) d.push(`max-width: ${esc(p.maxWidth)}`);
  if (p.padding) d.push(`padding: ${esc(p.padding)}`);
  if (p.margin) d.push(`margin: ${esc(p.margin)}`);
  if (p.gap) d.push(`gap: ${esc(p.gap)}`);
  if (p.transitionDuration) d.push(`transition-duration: ${esc(p.transitionDuration)}`);
  if (p.transitionTimingFunction) d.push(`transition-timing-function: ${esc(p.transitionTimingFunction)}`);
  if (p.transform) d.push(`transform: ${esc(p.transform)}`);
  if (p.opacity) d.push(`opacity: ${esc(p.opacity)}`);
  if (p.outline) d.push(`outline: ${esc(p.outline)}`);
  return d.join(' !important;') + (d.length ? ' !important' : '');
}

function stateSuffix(state: VisualState): string {
  switch (state) {
    case 'normal': return '';
    case 'hover': return ':hover';
    case 'focus': return ':focus';
    case 'focusVisible': return ':focus-visible';
    case 'active': return ':active';
    case 'pressed': return ':active';
    case 'disabled': return ':disabled';
    case 'open': return '[aria-expanded="true"]';
    case 'closed': return '[aria-expanded="false"]';
    case 'selected': return '[aria-selected="true"]';
    case 'expanded': return '[aria-expanded="true"]';
    case 'error': return '.is-error, [data-state="error"]';
    case 'success': return '.is-success, [data-state="success"]';
    case 'warning': return '.is-warning, [data-state="warning"]';
    case 'loading': return '[data-loading="true"], .is-loading';
    default: return '';
  }
}

/** توليد CSS overrides من المخزن (كل القواعد مربوطة بمحدّدات حقيقية).
 * ملحوظة أولوية: القواعد المولّدة تتعارض أحيانًا مع قواعد مركبة ذات أولوية
 * عالية (مثل .sidebar .sidebar-nav .nav-item:hover) فتُحسم بـ !important +
 * محدّد لا يغيّر الدلالة يرفع الأولوية :not(#vc-bravo) حتى لا يخسر تخصيص
 * المستخدم، مع بقاء عنصر <style> في نهاية <head> (انظر applyOverridesToDOM).
 */
export function buildOverridesCss(store: OverrideStore): string {
  const rules: string[] = [];
  const boost = (fullSel: string) =>
    fullSel
      .split(',')
      .map((part) => {
        const p = part.trim();
        return p.endsWith(':not(#vc-bravo)') ? p : `${p}:not(#vc-bravo)`;
      })
      .join(',');
  const sectifyBtnDecls = (decls: string): string => {
    /* الأزرار في النطاق العام والقسمي تبقى بلون القسم (--sc):
       نعيد صياغة الخلفية/التدرج/الحد لترث لون القسم، والنص يصلي --sc-on فقط
       عندما تكون الخلفية صبغة من لون القسم (تجنّب تلوين نص أزرق على أحمر). */
    let out = decls.replace(/background: (#[0-9a-fA-F]{6})(?![0-9a-fA-F])/g, 'background: var(--sc, $1)');
    out = out.replace(/background-image: ([^;]+)/g, (_m, g) => 'background-image: ' + g.replace(/#[0-9a-fA-F]{6}/g, (h: string) => `color-mix(in srgb, var(--sc) 75%, ${h})`));
    out = out.replace(/border-color: (#[0-9a-fA-F]{6})(?![0-9a-fA-F])/g, 'border-color: var(--sc, $1)');
    if (out.includes('background: var(--sc,')) {
      out = out.replace(/color: (#[0-9a-fA-F]{6})(?![0-9a-fA-F])/g, 'color: var(--sc-on, $1)');
    }
    return out;
  };
  const emit = (scope: string, kind: VisualKind, layered: LayeredVisualProps, scopeKind: 'global' | 'section') => {
    const def = kindById(kind);
    if (!def) return;
    for (const sel of def.selectors) {
      for (const state of Object.keys(layered) as VisualState[]) {
        let decls = propsToDecls(layered[state]);
        if (!decls) continue;
        /* أزرار العام/القسم تلتزم بلون القسم --sc (قاعدة البرنامج). */
        if ((scopeKind === 'global' || scopeKind === 'section') && (kind === 'button' || kind === 'actionButton')) {
          decls = sectifyBtnDecls(decls);
        }
        const fullSel = `${scope}${sel}${stateSuffix(state)}`;
        rules.push(`${boost(fullSel)}{${decls}}`);
      }
    }
  };
  for (const [kind, layered] of Object.entries(store.global) as Array<[VisualKind, LayeredVisualProps]>) {
    if (layered) emit('', kind, layered, 'global');
  }
  for (const [section, byKind] of Object.entries(store.section)) {
    for (const [kind, layered] of Object.entries(byKind) as Array<[VisualKind, LayeredVisualProps]>) {
      if (layered) emit(`[data-section="${section}"] `, kind, layered, 'section');
    }
  }
  // مكونات وعناصر فردية: عبر data-vc-id مستقر
  for (const [compId, layered] of Object.entries(store.component)) {
    for (const state of Object.keys(layered) as VisualState[]) {
      const decls = propsToDecls(layered[state]);
      if (!decls) continue;
      rules.push(`${boost(`[data-vc-id="${compId}"]${stateSuffix(state)}`)}{${decls}}`);
    }
  }
  for (const [instId, layered] of Object.entries(store.instance)) {
    for (const state of Object.keys(layered) as VisualState[]) {
      const decls = propsToDecls(layered[state]);
      if (!decls) continue;
      rules.push(`${boost(`[data-vc-id="${instId}"]${stateSuffix(state)}`)}{${decls}}`);
    }
  }
  return rules.join('\n');
}

/** حقن/تحديث عنصر <style> واحد (الأداء: لا تعيد رسم التطبيق كله).
 * يُعاد إلحاق العنصر بنهاية <head> في كل تطبيق حتى يبقى آخر قاعدة
 * (إلا قواعد runtime لاحقة)، فلا تُكسبه قواعد متأخرة أولوية زائفة. */
export function applyOverridesToDOM(css: string): void {
  if (typeof document === 'undefined') return;
  let el = document.getElementById('vc-overrides-style');
  if (!el) {
    el = document.createElement('style');
    el.id = 'vc-overrides-style';
  }
  document.head.appendChild(el);
  el.textContent = css ? `/* BRAVO Visual Control overrides — مولّد برمجيًا */\n${css}` : '';
}

export function loadOverridesFromStorage(): OverrideStore {
  if (typeof window === 'undefined') return emptyOverrideStore();
  try {
    const raw = window.localStorage.getItem(OVERRIDES_STORAGE_KEY);
    if (!raw) return emptyOverrideStore();
    const parsed = JSON.parse(raw) as OverrideStore;
    return { ...emptyOverrideStore(), ...parsed };
  } catch { return emptyOverrideStore(); }
}

export function persistOverrides(store: OverrideStore): void {
  try { window.localStorage.setItem(OVERRIDES_STORAGE_KEY, JSON.stringify(store)); } catch { /* ignore */ }
}

export async function syncOverridesToServer(store: OverrideStore): Promise<boolean> {
  try {
    const res = await putSetting('design.overrides.v1', store);
    return res?.ok ?? false;
  } catch { return false; }
}

export async function loadOverridesFromServer(): Promise<OverrideStore | null> {
  try {
    const res = await fetch('/api/settings?key=design.overrides.v1', { method: 'GET' });
    if (!res.ok) return null;
    const json = await res.json() as { values?: Record<string, unknown> };
    const v = json.values?.['design.overrides.v1'] as OverrideStore | undefined;
    if (v && typeof v === 'object') return { ...emptyOverrideStore(), ...v };
    return null;
  } catch { return null; }
}

/* الثيمات العشرون الموحّدة الآن في src/design/theme-palette.ts (مصدر واحد). */

/* ═════════ src/lib/currencies.ts (مدمج) ═════════ */
/** العملة الافتراضية الوحيدة للبرنامج — كل قيم EGP الأخرى تشير إلى هذا الثابت */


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
const STORAGE_KEY__currencies = 'bravo_currencies_v1';

export function refresh(): CurrencyOption[] {
  if (typeof window === 'undefined') return [...DEFAULT_CURRENCIES];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY__currencies);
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
    window.localStorage.setItem(STORAGE_KEY__currencies, JSON.stringify(list));
    pushLocalSetting(STORAGE_KEY__currencies);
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
export function formatFactor__currencies(f: number | string): string {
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
const refreshCurrencies = refresh;

/* ═════════ src/lib/currency-style.ts (مدمج) ═════════ */
/**
 * شكل رمز العملة في كل البرنامج: text = رمز صغير بجانب الرقم، badge = شارة ملونة.
 *
 * المصدر المركزي الوحيد هو سياسة التحكم (`currency_units.currencyDisplay`:
 * badge/plain) — نفس ما يقرأه CSS عبر `data-currency-display` وما تعدّله
 * شاشتا مركز التحكم. هذا الملف مجرد واجهة بنفس الاسم القديم فوق السياسة،
 * حتى لا يوجد إعدادان متنافسان أحدهما محفوظ ولا يُطبَّق.
 * المفتاح المحلي القديم يُكتب مرآةً فقط لمزامنة display.currency_style.
 */
export type CurrencyStyle = 'text' | 'badge';
export const CURRENCY_STYLE_KEY = 'bravo_currency_style_v1'; /* ↔ display.currency_style في settings-sync */
const EVENT__currencystyle = 'bravo:format-changed';

export function getCurrencyStyle(): CurrencyStyle {
  if (typeof window === 'undefined') return 'badge';
  const cell = readPolicy().currency_units?.currencyDisplay;
  if (!cell || cell.enabled === false) return 'badge';
  return cell.value === 'plain' ? 'text' : 'badge';
}

export function setCurrencyStyle(style: CurrencyStyle): void {
  if (typeof window === 'undefined') return;
  /* كتابة السياسة تُطبّق data-currency-display فورًا وتُزامَن مع الخادم
     عبر CONTROL_EVENT (control-sync) — نفس مسار مركز التحكم بالحرف. */
  writePolicy(setSetting(readPolicy(), 'currency_units', 'currencyDisplay', {
    value: style === 'text' ? 'plain' : 'badge',
    enabled: true,
  }));
  try { window.localStorage.setItem(CURRENCY_STYLE_KEY, style); } catch { /* ignore */ }
  pushLocalSetting(CURRENCY_STYLE_KEY);
  window.dispatchEvent(new Event(EVENT__currencystyle));
}

function subscribe__currencystyle(cb: () => void) {
  window.addEventListener(EVENT__currencystyle, cb);
  window.addEventListener(CONTROL_EVENT, cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener(EVENT__currencystyle, cb);
    window.removeEventListener(CONTROL_EVENT, cb);
    window.removeEventListener('storage', cb);
  };
}

export function useCurrencyStyle(): CurrencyStyle {
  return useSyncExternalStore(subscribe__currencystyle, getCurrencyStyle, () => 'badge');
}

/* ═════════ أقسام الوحدات (unit-defaults + unit-order + units) — نُقلت من units.ts لكسر دورة التقييم ═════════ */
/* ═════════ src/lib/unit-defaults.ts (مدمج) ═════════ */
/**
 * رموز وحدات القياس الأساسية في مكان واحد (من إعدادات وحدات القياس الافتراضية).
 * تُستخدم كقيمة احتياطية في الحسابات والنماذج بدل كتابة 'كجم' / 'جم' في كل ملف.
 */
const symbolOf__unitdefaults = (id: string, fallback: string): string =>
  DEFAULT_UNITS.find((u) => u.id === id)?.symbol || fallback;

export const UNIT_KG = symbolOf__unitdefaults('kg', 'كجم');
export const UNIT_G = symbolOf__unitdefaults('g', 'جم');
export const UNIT_L = symbolOf__unitdefaults('l', 'لتر');
export const UNIT_ML = symbolOf__unitdefaults('ml', 'مل');

/* ═════════ src/lib/unit-order.ts (مدمج) ═════════ */
// ============================================================
// ترتيب وحدات القياس — مصدر واحد للتطابق مع شاشة الإعدادات
// ============================================================
// شاشة «وحدات القياس» بتحفظ الترتيب كترتيب مصفوفة في localStorage
// (بدون عمود sort_order في قاعدة البيانات). الدوال هنا بتنقل نفس
// الترتيب لأي قائمة وحدات جاية من API أو من أي مصدر تاني، مع الحفاظ
// على المعرّف الأصلي (UUID في قاعدة البيانات) عشان الحفظ ما ينكسرش.



/** وحدة مرجعية: رمز اللي بيظهر في القوائم + الاسم الكامل */
export interface UnitRef {
  symbol: string;
  name: string;
}

/** صف وحدة قادم من قاعدة البيانات أو من واجهة الإعدادات */
export interface UnitRowLike {
  id?: string;
  symbol?: unknown;
  name?: unknown;
}

const norm__unitorder = (value: unknown): string => String(value ?? '').trim().toLowerCase();

/** الرمز والاسم (العربي) لنفس الصف — بيتقبل name كنص أو كائن {ar} */
function rowKeys__unitorder(row: UnitRowLike): string[] {
  const raw = row.name;
  const ar = raw && typeof raw === 'object' ? (raw as { ar?: unknown }).ar : undefined;
  const name = typeof raw === 'string' ? raw : ar;
  return [norm__unitorder(row.symbol), norm__unitorder(name)].filter(Boolean);
}

function refKeys__unitorder(ref: UnitRef): string[] {
  return [norm__unitorder(ref.symbol), norm__unitorder(ref.name)].filter(Boolean);
}

function matches__unitorder(row: UnitRowLike, ref: UnitRef): boolean {
  const keys = rowKeys__unitorder(row);
  const wanted = refKeys__unitorder(ref);
  return keys.some((key) => wanted.includes(key));
}

/**
 * ترتيب صفوف قاعدة البيانات بنفس ترتيب الإعدادات.
 * الوحدات اللي مش موجودة في الإعدادات تفضل في الآخر بترتيبها الأصلي
 * (عشان بيانات قديمة ما تضيعش من الشاشات اللي بتقرأها).
 */
export function orderUnitsBySettings<T extends UnitRowLike>(rows: T[], refs: readonly UnitRef[] = DEFAULT_UNITS): T[] {
  const ranked = rows.map((row, index) => {
    const found = refs.findIndex((ref) => matches__unitorder(row, ref));
    return { row, index, rank: found < 0 ? refs.length : found };
  });
  ranked.sort((a, b) => a.rank - b.rank || a.index - b.index);
  return ranked.map((item) => item.row);
}

/**
 * قائمة الوحدات اللي بتظهر في القوائم: بالترتيب وبالاسم من الإعدادات،
 * ومعاها معرّف قاعدة البيانات لو الوحدة متزامنة.
 * `extraIds` بتخلّي الوحدة الحالية ظاهرة لو كانت من وحدة قديمة مش في الإعدادات،
 * عشان تعديل سجل قديم ما يحوّلش القيمة المختارة فجأة.
 */
export function unitsInSettingsOrder<T extends UnitRowLike>(
  rows: T[],
  refs: readonly UnitRef[],
  extraIds: Array<string | null | undefined> = [],
): T[] {
  const list: T[] = [];
  for (const ref of refs) {
    const row = rows.find((candidate) => matches__unitorder(candidate, ref));
    if (row && !list.some((added) => added.id === row.id)) list.push(row);
  }
  for (const id of extraIds) {
    if (!id) continue;
    const row = rows.find((candidate) => candidate.id === id);
    if (row && !list.some((added) => added.id === row.id)) list.push(row);
  }
  return list;
}

/* ═════════ src/lib/units.ts (مدمج) ═════════ */
export interface UnitOption {
  id: string;
  name: string;
  symbol: string;
}

/** القائمة الافتراضية = إعدادات وحدات القياس نفسها بنفس الترتيب بالضبط */
export const DEFAULT_UNITS__units: UnitOption[] = DEFAULT_UNITS.map((u) => ({
  id: u.id,
  name: u.name,
  symbol: u.symbol,
}));

function unitLabel__units(u: UnitOption): string {
  /* الرمز فقط — هو المعروض في كل قوائم الوحدات بالبرنامج */
  return u.symbol || u.name || 'وحدة';
}

/** ترتيب الإعدادات نفسه بالضبط: ترتيب المصفوفة المحفوظة في شاشة وحدات القياس */
function orderedSettingsUnits__units(): UnitOption[] {
  const list: MeasurementUnit[] = getUnits();
  return list.map((u) => ({ id: u.id, name: u.name, symbol: u.symbol }));
}

/**
 * وحدات القياس من قسم الإعدادات «وحدات القياس» — المصدر الرسمي الوحيد:
 * نفس القائمة ونفس الترتيب ونفس الأسماء في كل الصفحات والأقسام،
 * وتتحدّث فورًا مع أي تعديل في الإعدادات.
 */
export function useAllUnits() {
  const [units, setUnits] = useState<UnitOption[]>(DEFAULT_UNITS__units);

  useEffect(() => {
    let cancelled = false;
    const sync = () => {
      if (cancelled) return;
      try {
        setUnits(orderedSettingsUnits__units());
      } catch {
        /* البقاء على الافتراضي */
      }
    };
    sync();
    window.addEventListener('measurement-units-updated', sync);
    window.addEventListener('storage', sync);
    return () => {
      cancelled = true;
      window.removeEventListener('measurement-units-updated', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const options = units.map((u) => ({ value: u.symbol, label: unitLabel__units(u) }));
  const symbols = units.map((u) => u.symbol);

  return { units, options, symbols, loaded: true };
}

/* ─── قسما المواصفات والثيمات (نُقلا من design/system إلى core.ts مع قسم السياسة) ─── */
/* ═════════ src/design/system/palette.ts (مدمج) ═════════ */
/* ⚠️ ملف مُولَّد آليًا — لا تُحرّره يدويًا.
 * المصدر الوحيد: توكنات --p-* في src/design/styles/01-tokens.css
 * التوليد: npm run palette:gen   ·   التحقق: npm run palette:check
 * عدد التوكنات: 1057
 */

/* الإعداد المنطقي مفعّل دائمًا كـ«مفتاح» — قيمته الافتراضية (true/false) شيء آخر. */
const bool__specs = (engine: EngineId, key: string, labelAr: string, labelEn: string, def: boolean, hintAr?: string): SettingSpec => ({
  engine, key, labelAr, labelEn, type: 'boolean', defaultValue: def, defaultEnabled: true, hintAr,
});

const num__specs = (
  engine: EngineId, key: string, labelAr: string, labelEn: string, def: number, min: number, max: number, unitAr?: string,
): SettingSpec => ({ engine, key, labelAr, labelEn, type: 'number', defaultValue: def, defaultEnabled: true, min, max, unitAr });

const select = (
  engine: EngineId, key: string, labelAr: string, labelEn: string, def: string,
  options: { value: string; labelAr: string }[],
): SettingSpec => ({ engine, key, labelAr, labelEn, type: 'select', defaultValue: def, defaultEnabled: true, options });

const color = (engine: EngineId, key: string, labelAr: string, labelEn: string, def: string): SettingSpec => ({
  engine, key, labelAr, labelEn, type: 'color', defaultValue: def, defaultEnabled: true,
});

export const DEFAULT_SETTINGS_SPECS: SettingSpec[] = [
  /* ── 1) التخطيط (4) ── */
  bool__specs('layout', 'sidebarCollapsed', 'طي القائمة الجانبية', 'Collapse sidebar', false, 'تُفتح القائمة مطويّة عند بدء التشغيل.'),
  select('layout', 'density', 'كثافة الواجهة', 'Interface density', 'comfortable', [
    { value: 'compact', labelAr: 'مضغوطة' },
    { value: 'comfortable', labelAr: 'مريحة' },
    { value: 'spacious', labelAr: 'واسعة' },
  ]),
  select('layout', 'maxWidth', 'اتساع لوحات التحكم', 'Dashboard max width', 'full', [
    { value: '1440', labelAr: '1440 بكسل' },
    { value: '1920', labelAr: '1920 بكسل' },
    { value: 'full', labelAr: 'كامل (حتى 2560)' },
  ]),
  bool__specs('layout', 'showMobileBottomBar', 'القائمة السفلية للهاتف', 'Mobile bottom bar', true),

  /* ── 2) الثيمات والألوان (9) ── */
  /* الثيمات اتشالت: البرنامج ثيم فاتح واحد، والتمييز اللوني بيجي من لون القسم
     (`--sc`) على الهيدر والأزرار والبطاقات والنوافذ والقوائم. */
  color('theme', 'deptColorDetergents', 'لون قسم المنظفات', 'Detergents color', P['2563eb']),
  color('theme', 'deptColorInventory', 'لون المخازن', 'Inventory color', P['059669']),
  color('theme', 'deptColorManufacturing', 'لون التصنيع', 'Manufacturing color', P['e11d48']),
  color('theme', 'deptColorAccounting', 'لون الحسابات', 'Accounting color', P['1e3a8a']),
  num__specs('theme', 'fontScale', 'حجم خط البرنامج بالكامل', 'Global font scale', 100, 85, 135, '%'),
  bool__specs('theme', 'highContrastText', 'توضيح النصوص العالي (WCAG)', 'High contrast text', true),

  /* ── 3) الحركة (7) ── */
  bool__specs('animation', 'pageTransitions', 'انتقالات الصفحات', 'Page transitions', true),
  bool__specs('animation', 'hoverEffects', 'تأثيرات التحويم', 'Hover effects', true),
  bool__specs('animation', 'pressRipple', 'تأثير الضغط والموجة', 'Press & ripple', true),
  bool__specs('animation', 'glowEffects', 'توهج البطاقات والأقسام', 'Glow & spotlight', true),
  bool__specs('animation', 'zoomPreview', 'التكبير السلس للصور', 'Smooth zoom', true),
  bool__specs('animation', 'skeletonShimmer', 'مؤثرات التحميل', 'Skeleton shimmer', true),
  num__specs('animation', 'durationMs', 'سرعة الحركة', 'Motion duration', 220, 0, 600, 'ms'),
  bool__specs('animation', 'shineEffects', 'لمعان المرور واللمس', 'Shine effects', true),
  num__specs('animation', 'shineIntensity', 'شدة اللمعان', 'Shine intensity', 70, 0, 100, '%'),
  num__specs('animation', 'hoverLift', 'شدة رفع المرور', 'Hover lift', 100, 0, 150, '%'),

  /* ── 4) المؤثرات البصرية (4) ── */
  bool__specs('visual_effects', 'glassmorphism', 'البطاقات الزجاجية', 'Glass blur', true),
  bool__specs('visual_effects', 'elevationShadows', 'ظلال العمق الفاخرة', 'Elevation shadows', true),
  num__specs('visual_effects', 'borderRadiusPx', 'استدارة الزوايا', 'Corner radius', 14, 4, 28, 'px'),
  select('visual_effects', 'iconStyle', 'نمط الأيقونات', 'Icon style', '3d', [
    { value: '3d', labelAr: 'ثلاثية الأبعاد' },
    { value: 'emoji', labelAr: 'إيموجي ملوّن' },
  ]),
  select('visual_effects', 'scrollbarStyle', 'شكل أشرطة التمرير', 'Scrollbar style', 'colored', [
    { value: 'colored', labelAr: 'عريض ملوّن بلون القسم' },
    { value: 'thin', labelAr: 'رفيع' },
    { value: 'hidden', labelAr: 'مخفي' },
  ]),

  /* ── 5) الجداول والشبكات (4) ── */
  select('table_grid', 'defaultViewMode', 'وضع العرض الافتراضي', 'Default view mode', 'table', [
    { value: 'table', labelAr: 'جدول' },
    { value: 'grid', labelAr: 'شبكة بطاقات' },
  ]),
  bool__specs('table_grid', 'stickyHeaders', 'تثبيت رؤوس الأعمدة', 'Sticky headers', true),
  select('table_grid', 'tableText', 'التفاف نصوص الجداول', 'Table text wrapping', 'nowrap', [
    { value: 'nowrap', labelAr: 'سطر واحد مع تمرير أفقي' },
    { value: 'wrap', labelAr: 'التفاف الكلمات داخل الخلية' },
  ]),
  select('table_grid', 'headerFill', 'تعبئة الرؤوس', 'Header fill', 'solid', [
    { value: 'solid', labelAr: 'لون القسم الكامل' },
    { value: 'soft', labelAr: 'لون خفيف فاتح' },
  ]),
  select('table_grid', 'pageSize', 'عدد الصفوف في الصفحة', 'Rows per page', '20', [
    { value: '10', labelAr: '10 صفوف' },
    { value: '20', labelAr: '20 صفًا' },
    { value: '50', labelAr: '50 صفًا' },
    { value: '100', labelAr: '100 صف' },
  ]),
  bool__specs('table_grid', 'enableMultiSelect', 'التحديد المتعدد والتصدير', 'Multi-select & export', true),

  /* ── 6) الصور والوسائط (3) ── */
  num__specs('media', 'maxUploadMb', 'الحد الأقصى لحجم الصورة', 'Max upload size', 5, 1, 25, 'MB'),
  num__specs('media', 'compressionQuality', 'جودة ضغط الصور', 'Compression quality', 82, 40, 100, '%'),
  bool__specs('media', 'syncImagesOffline', 'تخزين أيقونات البرنامج العامة فقط', 'Cache public app icons only', true),

  /* ── 7) اللغات والتوطين (3) ── */
  select('localization', 'language', 'اللغة واتجاه الصفحة', 'Language & direction', 'ar', [
    { value: 'ar', labelAr: 'العربية (RTL)' },
    { value: 'en', labelAr: 'English (LTR)' },
    { value: 'fr', labelAr: 'Français (LTR)' },
  ]),
  select('localization', 'numeralStyle', 'شكل الأرقام', 'Numeral style', 'western', [
    { value: 'western', labelAr: '123 إنجليزي' },
    { value: 'arabic_indic', labelAr: '١٢٣ عربي' },
  ]),
  select('localization', 'countryCode', 'الدولة الافتراضية', 'Default country', 'EG', [
    { value: 'EG', labelAr: 'مصر' },
    { value: 'SA', labelAr: 'السعودية' },
    { value: 'AE', labelAr: 'الإمارات' },
    { value: 'KW', labelAr: 'الكويت' },
    { value: 'MA', labelAr: 'المغرب' },
    { value: 'FR', labelAr: 'فرنسا' },
  ]),

  /* ── 8) العملات والوحدات (10) ── */
  select('currency_units', 'baseCurrency', 'العملة الأساسية', 'Base currency', 'EGP', [
    { value: 'EGP', labelAr: 'جنيه مصري' },
    { value: 'USD', labelAr: 'دولار أمريكي' },
    { value: 'EUR', labelAr: 'يورو أوروبي' },
    { value: 'SAR', labelAr: 'ريال سعودي' },
    { value: 'AED', labelAr: 'درهم إماراتي' },
    { value: 'KWD', labelAr: 'دينار كويتي' },
    { value: 'QAR', labelAr: 'ريال قطري' },
    { value: 'BHD', labelAr: 'دينار بحريني' },
    { value: 'OMR', labelAr: 'ريال عماني' },
    { value: 'JOD', labelAr: 'دينار أردني' },
    { value: 'MAD', labelAr: 'درهم مغربي' },
    { value: 'GBP', labelAr: 'جنيه إسترليني' },
    { value: 'TRY', labelAr: 'ليرة تركية' },
    { value: 'CHF', labelAr: 'فرنك سويسري' },
  ]),
  select('currency_units', 'currencyDisplay', 'شكل عرض العملة', 'Currency display', 'badge', [
    { value: 'badge', labelAr: 'شارة عملة' },
    { value: 'plain', labelAr: 'نص عادي' },
  ]),
  select('currency_units', 'unitDisplay', 'شكل عرض وحدة القياس', 'Unit display', 'badge', [
    { value: 'badge', labelAr: 'شارة وحدة' },
    { value: 'plain', labelAr: 'نص عادي' },
  ]),
  bool__specs('currency_units', 'autoSyncFx', 'تحديث أسعار الصرف تلقائيًا', 'Auto-sync FX rates', true, 'الأسعار مربوطة بالدولار الأمريكي كنقطة مرجعية.'),
  bool__specs('currency_units', 'showCurrencyChips', 'شارة العملة بجانب كل سعر', 'Currency chip beside every price', true),
  bool__specs('currency_units', 'currencyGleamEnabled', 'لمعان شارات العملات المتحرّك', 'Animated currency gleam', true),
  select('currency_units', 'currencyGleamSpeed', 'سرعة لمعان شارة العملة', 'Currency gleam speed', 'balanced', [
    { value: 'calm', labelAr: 'هادئ' },
    { value: 'balanced', labelAr: 'متوازن' },
    { value: 'lively', labelAr: 'نشيط' },
  ]),
  select('currency_units', 'currencyGleamIntensity', 'شدة لمعان شارة العملة', 'Currency gleam intensity', 'rich', [
    { value: 'soft', labelAr: 'خفيف' },
    { value: 'rich', labelAr: 'فاخر' },
    { value: 'brilliant', labelAr: 'قوي' },
  ]),
  select('currency_units', 'currencyBadgeLanguage', 'لغة عرض شارات العملات', 'Currency badge language', 'auto', [
    { value: 'auto', labelAr: 'تلقائي حسب لغة البرنامج' },
    { value: 'ar', labelAr: 'عربي دائمًا' },
    { value: 'en', labelAr: 'إنجليزي دائمًا' },
    { value: 'fr', labelAr: 'فرنسي دائمًا' },
  ]),
  num__specs('currency_units', 'moneyDecimals', 'الخانات العشرية للمبالغ', 'Money decimals', 2, 0, 4),
  num__specs('currency_units', 'fxRefreshHours', 'فترة تحديث أسعار الصرف', 'FX refresh period', 1, 1, 168, 'ساعة'),
  bool__specs('currency_units', 'requireDensityForConversion', 'إلزام الكثافة عند التحويل', 'Require density for conversion', true),

  /* ── 9) الصلاحيات وسير العمل (4) ── */
  select('permissions_workflow', 'accountingMode', 'الوضع المحاسبي', 'Accounting mode', 'full', [
    { value: 'simplified', labelAr: 'مبسّط' },
    { value: 'full', labelAr: 'قيد مزدوج كامل' },
  ]),
  bool__specs('permissions_workflow', 'autoPostJournals', 'ترحيل القيود تلقائيًا', 'Auto-post journals', true),
  bool__specs('permissions_workflow', 'requireQcBeforeFgReceipt', 'اعتماد الجودة قبل الاستلام', 'Require QC before FG receipt', true),
  bool__specs('permissions_workflow', 'flagOfflineThresholdConflicts', 'تسجيل تعارض حدود العمل دون إنترنت', 'Flag offline threshold conflicts', true),

  /* ── 10) الأمان والنسخ الاحتياطي (6) ── */
  num__specs('security_backup', 'sessionTtlHours', 'مدة صلاحية الجلسة', 'Session TTL', 24, 1, 168, 'ساعة'),
  num__specs('security_backup', 'maxDevicesPerUser', 'الحد الأقصى للأجهزة لكل مستخدم', 'Max devices per user', 2, 1, 10),
  bool__specs('security_backup', 'preventAccountSharing', 'منع مشاركة الحساب', 'Prevent account sharing', true),
  select('security_backup', 'autoBackupFrequency', 'تكرار النسخ التلقائي', 'Auto backup frequency', 'daily', [
    { value: 'hourly', labelAr: 'كل ساعة' },
    { value: 'daily', labelAr: 'يوميًا' },
    { value: 'weekly', labelAr: 'أسبوعيًا' },
  ]),
  bool__specs('security_backup', 'encryptBackupsAes256', 'تشفير النسخ AES-256-GCM', 'AES-256-GCM encryption', true),
  num__specs('security_backup', 'apiRateLimitPerMin', 'حد طلبات API في الدقيقة', 'API rate limit / min', 240, 30, 2000),
];

/** عدد إعدادات محرك معيّن. */
export function countEngineSettings(engine: EngineId): number {
  return DEFAULT_SETTINGS_SPECS.filter((s) => s.engine === engine).length;
}

/** إعدادات محرك معيّن. */
export function settingsOfEngine(engine: EngineId): SettingSpec[] {
  return DEFAULT_SETTINGS_SPECS.filter((s) => s.engine === engine);
}

/* ═════════ src/design/system/control/themes.ts (مدمج) ═════════ */
/**
 * BRAVO — الثيمات الفاخرة الستة.
 * كل ثيم يحدد: خلفية أساسية/سطح/مرتفعة + لونين للتمييز + ألوان النص والحدود.
 * لا يُكرَّر أي لون في الشاشات: البطاقات تقرأ `THEME_BY_ID[preset]`.
 */
/**
 * BRAVO — ثيم واحد موحّد.
 * كانت المنصة فيها 6 ثيمات (5 داكنة) فتطلع الشاشات بأشكال غير متناسقة.
 * القرار: ثيم فاتح واحد فقط، والتمييز بيجي من **لون القسم** (`--sc`) لا من ثيم عام.
 * نحتفظ بالمصفوفة بشكلها حتى تظل بقية الملفات (ControlCenter/policy) تقرأ من
 * نفس المصدر بلا تغيير في الشكل. (ThemeStudio القديم اتشال في B61.)
 */
export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'light_professional', nameAr: 'الفاتح الموحّد (هوية البرنامج)', nameEn: 'Unified Light', mode: 'light',
    bgBase: P['f0f4f8'], bgSurface: P['ffffff'], bgElevated: P['f8fafc'],
    accent: P['2563eb'], accentSecondary: P['3b82f6'], accentDeep: P['1d4ed8'], secondary: P['10b981'],
    textPrimary: P['0f172a'], textSecondary: P['475569'], border: P['e2e8f0'],
  },
];

export const THEME_BY_ID: Record<string, ThemePreset> = Object.fromEntries(
  THEME_PRESETS.map((t) => [t.id, t]),
);

export const DEFAULT_THEME_ID = 'light_professional';


/* ثوابت الخطوط الافتراضية (نُقلت من design/system مع قسم السياسة) */
export const DEFAULT_AR_FONT='tajawal'; export const DEFAULT_EN_FONT='inter'; export const DEFAULT_FR_FONT='inter';
export const DEFAULT_UI_FONT = 'tajawal';
export const DEFAULT_NUM_FONT = 'inter';
/* ─── قسم الخطوط (نُقل من design/system/control/fonts.ts إلى core.ts مع قسم السياسة) ─── */
/* ═════════ src/design/system/control/fonts.ts (مدمج) ═════════ */
/**
 * BRAVO — استوديو الخطوط والأرقام.
 * 6 خطوط عربية للنصوص + 7 خطوط مستقلة للأرقام المالية.
 * الخطوط تُحمَّل من Google Fonts مرة واحدة عند فتح الاستوديو (رابط واحد)،
 * والتبديل يتم عبر متغيري CSS: --font-ui و --font-num.
 */
export const UI_FONTS: FontOption[] = [
  { id: 'ibm_plex', labelAr: 'IBM Plex عربي', labelEn: 'IBM Plex Arabic', stack: '"IBM Plex Sans Arabic", var(--font-ar), sans-serif', tracking: '0', google: 'IBM+Plex+Sans+Arabic:wght@400;500;600;700' },
  { id: 'tajawal', labelAr: 'تجوّل (Tajawal)', labelEn: 'Tajawal', stack: 'Tajawal, var(--font-ar), sans-serif', tracking: '0', google: 'Tajawal:wght@400;500;700;800' },
  { id: 'almarai', labelAr: 'المراعي (Almarai)', labelEn: 'Almarai', stack: 'Almarai, var(--font-ar), sans-serif', tracking: '0', google: 'Almarai:wght@400;700;800' },
  { id: 'cairo', labelAr: 'كايرو (Cairo)', labelEn: 'Cairo', stack: 'Cairo, var(--font-ar), sans-serif', tracking: '0', google: 'Cairo:wght@400;500;600;700' },
  { id: 'rubik', labelAr: 'روبيك (Rubik)', labelEn: 'Rubik', stack: 'Rubik, var(--font-ar), sans-serif', tracking: '0', google: 'Rubik:wght@400;500;600;700' },
  { id: 'noto_kufi', labelAr: 'نوتو كوفي', labelEn: 'Noto Kufi Arabic', stack: '"Noto Kufi Arabic", var(--font-ar), sans-serif', tracking: '0', google: 'Noto+Kufi+Arabic:wght@400;500;700' },
  { id: 'noto_naskh', labelAr: 'نوتو نسخ', labelEn: 'Noto Naskh Arabic', stack: '"Noto Naskh Arabic", var(--font-ar), sans-serif', tracking: '0', google: 'Noto+Naskh+Arabic:wght@400;500;700' },
  { id: 'alexandria', labelAr: 'إسكندرية', labelEn: 'Alexandria', stack: 'Alexandria, var(--font-ar), sans-serif', tracking: '0', google: 'Alexandria:wght@400;500;700;800' },
  { id: 'mada', labelAr: 'مدى', labelEn: 'Mada', stack: 'Mada, var(--font-ar), sans-serif', tracking: '0', google: 'Mada:wght@400;500;700;800' },
  { id: 'changa', labelAr: 'تشانغا', labelEn: 'Changa', stack: 'Changa, var(--font-ar), sans-serif', tracking: '0', google: 'Changa:wght@400;500;700;800' },
  { id: 'el_messiri', labelAr: 'المسيري', labelEn: 'El Messiri', stack: '"El Messiri", var(--font-ar), sans-serif', tracking: '0', google: 'El+Messiri:wght@400;500;700' },
  { id: 'amiri', labelAr: 'أميري', labelEn: 'Amiri', stack: 'Amiri, var(--font-ar), serif', tracking: '0', google: 'Amiri:wght@400;700' },
  { id: 'harmattan', labelAr: 'هرمطان', labelEn: 'Harmattan', stack: 'Harmattan, var(--font-ar), sans-serif', tracking: '0', google: 'Harmattan:wght@400;500;700' },
];
export const AR_FONTS = UI_FONTS;
export const EN_FONTS: FontOption[] = [
  { id:'inter',labelAr:'Inter',labelEn:'Inter',stack:'Inter, system-ui, sans-serif',tracking:'0',google:'Inter:wght@400;500;600;700;800' },
  { id:'roboto',labelAr:'Roboto',labelEn:'Roboto',stack:'Roboto, system-ui, sans-serif',tracking:'0',google:'Roboto:wght@400;500;700' },
  { id:'open_sans',labelAr:'Open Sans',labelEn:'Open Sans',stack:'"Open Sans", system-ui, sans-serif',tracking:'0',google:'Open+Sans:wght@400;600;700;800' },
  { id:'lato',labelAr:'Lato',labelEn:'Lato',stack:'Lato, system-ui, sans-serif',tracking:'0',google:'Lato:wght@400;700;900' },
  { id:'montserrat',labelAr:'Montserrat',labelEn:'Montserrat',stack:'Montserrat, system-ui, sans-serif',tracking:'0',google:'Montserrat:wght@400;600;700;800' },
  { id:'poppins',labelAr:'Poppins',labelEn:'Poppins',stack:'Poppins, system-ui, sans-serif',tracking:'0',google:'Poppins:wght@400;500;600;700' },
];
export const FR_FONTS: FontOption[] = [
  { id:'inter',labelAr:'Inter (فرنسي)',labelEn:'Inter',stack:'Inter, system-ui, sans-serif',tracking:'0',google:'Inter:wght@400;500;600;700;800' },
  { id:'source_sans',labelAr:'Source Sans',labelEn:'Source Sans 3',stack:'"Source Sans 3", system-ui, sans-serif',tracking:'0',google:'Source+Sans+3:wght@400;600;700;800' },
  { id:'fira_sans',labelAr:'Fira Sans',labelEn:'Fira Sans',stack:'"Fira Sans", system-ui, sans-serif',tracking:'0',google:'Fira+Sans:wght@400;500;700' },
  { id:'work_sans',labelAr:'Work Sans',labelEn:'Work Sans',stack:'"Work Sans", system-ui, sans-serif',tracking:'0',google:'Work+Sans:wght@400;500;700;800' },
  { id:'nunito',labelAr:'Nunito Sans',labelEn:'Nunito Sans',stack:'"Nunito Sans", system-ui, sans-serif',tracking:'0',google:'Nunito+Sans:wght@400;600;700;800' },
  { id:'merriweather',labelAr:'Merriweather',labelEn:'Merriweather',stack:'Merriweather, Georgia, serif',tracking:'0',google:'Merriweather:wght@400;700;900' },
];
export function fontByLang(lang:string,id:string):FontOption{const list=lang==='en'?EN_FONTS:lang==='fr'?FR_FONTS:AR_FONTS;return list.find(f=>f.id===id)??list[0];}

export const NUM_FONTS: FontOption[] = [
  { id: 'inter', labelAr: 'Inter مالي', labelEn: 'Inter', stack: 'Inter, var(--font-ar), sans-serif', tracking: '-0.01em', google: 'Inter:wght@400;500;600;700' },
  { id: 'ibm_plex', labelAr: 'IBM Plex', labelEn: 'IBM Plex Sans', stack: '"IBM Plex Sans", Inter, sans-serif', tracking: '-0.005em', google: 'IBM+Plex+Sans:wght@400;500;600' },
  { id: 'dm_sans', labelAr: 'DM Sans', labelEn: 'DM Sans', stack: '"DM Sans", Inter, sans-serif', tracking: '-0.01em', google: 'DM+Sans:wght@400;500;700' },
  { id: 'jakarta', labelAr: 'Plus Jakarta', labelEn: 'Plus Jakarta Sans', stack: '"Plus Jakarta Sans", Inter, sans-serif', tracking: '-0.01em', google: 'Plus+Jakarta+Sans:wght@400;500;600;700' },
  { id: 'rubik', labelAr: 'Rubik', labelEn: 'Rubik', stack: 'Rubik, Inter, sans-serif', tracking: '0em', google: 'Rubik:wght@400;500;600' },
  { id: 'inherit', labelAr: 'نفس خط النظام', labelEn: 'Inherit UI font', stack: 'var(--font-ui, var(--font-ar))', tracking: '0em', google: '' },
  { id: 'mono', labelAr: 'JetBrains Mono', labelEn: 'JetBrains Mono', stack: '"JetBrains Mono", ui-monospace, monospace', tracking: '-0.02em', google: 'JetBrains+Mono:wght@400;500;600' },
];

/** أسماء المواصفة الرسمية للاستوديو: 6 إعدادات لخط الواجهة و7 لخط الأرقام. */
export const UI_FONT_PRESETS: FontOption[] = UI_FONTS;
export const NUM_FONT_PRESETS: FontOption[] = NUM_FONTS;


export function uiFontById(id: string): FontOption {
  return UI_FONTS.find((f) => f.id === id) ?? UI_FONTS[0];
}

export function numFontById(id: string): FontOption {
  return NUM_FONTS.find((f) => f.id === id) ?? NUM_FONTS[0];
}

/** رابط Google Fonts الواحد الذي يحمّل كل خطوط الاستوديو. */
export function studioFontsHref(): string {
  const families = [...UI_FONTS, ...EN_FONTS, ...FR_FONTS, ...NUM_FONTS]
    .map((f) => f.google)
    .filter(Boolean)
    .filter((v, i, arr) => arr.indexOf(v) === i)
    .map((f) => `family=${f}`)
    .join('&');
  return `https://fonts.googleapis.com/css2?${families}&display=swap`;
}

/** تحويل الأرقام الغربية إلى عربية-هندية للعرض. */
export function toArabicIndic(input: string): string {
  const map: Record<string, string> = {
    '0': '٠', '1': '١', '2': '٢', '3': '٣', '4': '٤', '5': '٥', '6': '٦', '7': '٧', '8': '٨', '9': '٩',
  };
  return input.replace(/[0-9]/g, (d) => map[d] ?? d);
}


/* ─── قسم السياسة (نُقل من design/system/control/policy.ts إلى core.ts لكسر دورة core→system→views) ─── */
/* ═════════ src/design/system/control/policy.ts (مدمج) ═════════ */
/**
 * BRAVO — مخزن سياسة الواجهة (UiPolicy) وتطبيقها على المستند.
 *
 * • الحفظ الفوري: localStorage أولًا (استجابة بدون وميض).
 * • المزامنة مع الخادم: تُطبَّق لاحقًا عبر `/api/v1/settings` (انظر settings-sync).
 * • كل تغيير يُسجَّل في سجل تغييرات محلي (قبل/بعد) يظهر في تبويب سجل التدقيق.
 */

export const POLICY_KEY = 'bravo.control.policy.v2';
/** مفتاح الإصدار السابق — يُقرأ مرة واحدة للترحيل ثم يبقى مكانه (لا حذف لبيانات المستخدم). */
export const LEGACY_POLICY_KEY = 'bravo.control.policy.v1';
export const CHANGELOG_KEY = 'bravo.control.changelog.v1';
export const THEMING_KEY = 'bravo.control.section-theming.v1';
export const VIEW_PREFS_KEY = 'bravo.control.view-prefs.v1';
export const CONTROL_EVENT = 'bravo:control-changed';

/** القيمة الافتراضية لنصف قطر الزوايا في المواصفة — الجسر يبدأ منها. */
export const DEFAULT_RADIUS_PX = 14;
/** نصف قطر الشارات/الكروت الحالي في نظام التصميم (1.5rem) — أساس تحويل المقياس. */
const DS_RADIUS_BASE_PX = 24;

/**
 * هل الإعداد مُعدَّل عن قيمته الافتراضية في المواصفة؟
 * الجسور مع بقية النظام تعمل فقط عند التعديل، عشان الشكل الافتراضي مايتغيرش أبدًا
 * ولو تغيّرت القيم الافتراضية في specs.ts لاحقًا.
 */
/** قيمة منطقية من السياسة (للمفاتيح اللي بتقرأها مكوّنات الشِل). */
export function policyBool(engine: EngineId, key: string, fallback = false): boolean {
  if (typeof window === 'undefined') return fallback;
  const spec = DEFAULT_SETTINGS_SPECS.find((s2) => s2.engine === engine && s2.key === key);
  const cell = readPolicy()[engine]?.[key];
  if (cell?.enabled === false) return fallback;
  if (typeof cell?.value === 'boolean') return cell.value;
  return typeof spec?.defaultValue === 'boolean' ? spec.defaultValue : fallback;
}

/** شكل العرض الافتراضي للجداول/الشبكات من محرك الجداول. */
export function policyDefaultViewMode(fallback: 'grid' | 'table' = 'grid'): 'grid' | 'table' {
  if (typeof window === 'undefined') return fallback;
  const raw = String(readValue(readPolicy(), 'table_grid', 'defaultViewMode', 'table'));
  return raw === 'grid' ? 'grid' : raw === 'table' ? 'table' : fallback;
}

/** حد رفع الصور الفعلي (ميجابايت) من محرك الصور والوسائط. */
export function policyUploadMaxMb(fallback = 5): number {
  if (typeof window === 'undefined') return fallback;
  const raw = Number(readValue(readPolicy(), 'media', 'maxUploadMb', 5));
  return Number.isFinite(raw) && raw > 0 ? raw : fallback;
}

/** جودة ضغط الصور (0–1) من محرك الصور والوسائط. */
export function policyCompressionQuality(fallback = 0.82): number {
  if (typeof window === 'undefined') return fallback;
  const raw = Number(readValue(readPolicy(), 'media', 'compressionQuality', 82));
  if (!Number.isFinite(raw) || raw <= 0) return fallback;
  return Math.min(1, Math.max(0.4, raw / 100));
}

/** حجم الصفحة الفعلي للجداول — يقرأ «عدد الصفوف في الصفحة» من التحكم المركزي. */
export function policyPageSize(fallback = 20): number {
  if (typeof window === 'undefined') return fallback;
  const raw = Number(readValue(readPolicy(), 'table_grid', 'pageSize', '20'));
  return Number.isFinite(raw) && raw > 0 ? raw : fallback;
}

export function isOverridden(policy: UiPolicy, engine: EngineId, key: string): boolean {
  const spec = DEFAULT_SETTINGS_SPECS.find((s) => s.engine === engine && s.key === key);
  const cell = policy[engine]?.[key];
  if (!spec || !cell) return false;
  if (cell.enabled === false) return false;
  return JSON.stringify(cell.value) !== JSON.stringify(spec.defaultValue);
}

/** سطر في سجل التغييرات المحلي. */
export interface ChangeLogEntry {
  id: string;
  at: string;
  engine: EngineId | 'system';
  key: string;
  labelAr: string;
  oldValue: unknown;
  newValue: unknown;
  actor: string;
}

/** بناء السياسة الافتراضية من المواصفة. */
export function buildDefaultPolicy(): UiPolicy {
  const policy = {} as UiPolicy;
  for (const spec of DEFAULT_SETTINGS_SPECS) {
    if (!policy[spec.engine]) policy[spec.engine] = {};
    policy[spec.engine][spec.key] = { value: spec.defaultValue, enabled: spec.defaultEnabled };
  }
  return policy;
}

/** دمج أي سياسة محفوظة مع الافتراضيات (يضمن وجود كل مفتاح جديد). */
export function mergePolicy(saved: unknown): UiPolicy {
  const base = buildDefaultPolicy();
  if (!saved || typeof saved !== 'object') return base;
  const raw = saved as Record<string, Record<string, SettingState>>;
  for (const engine of Object.keys(base) as EngineId[]) {
    const savedEngine = raw[engine];
    if (!savedEngine || typeof savedEngine !== 'object') continue;
    for (const key of Object.keys(base[engine])) {
      const v = savedEngine[key];
      if (!v || typeof v !== 'object') continue;
      const spec = DEFAULT_SETTINGS_SPECS.find((s) => s.engine === engine && s.key === key);
      const fallback = base[engine][key];
      let value = v.value;
      if (spec?.type === 'number') {
        const n = Number(value);
        value = Number.isFinite(n) ? n : fallback.value;
      } else if (spec?.type === 'boolean') {
        value = value === true || value === 'true';
      } else if (spec?.type === 'select' && spec.options && !spec.options.some((o) => o.value === String(value))) {
        value = fallback.value;
      }
      base[engine][key] = { value: value as string | number | boolean, enabled: v.enabled !== false };
    }
  }
  return base;
}

/** قراءة السياسة من المتصفح (آمنة على الخادم). */
export function readPolicy(): UiPolicy {
  if (typeof window === 'undefined') return buildDefaultPolicy();
  try {
    const raw = window.localStorage.getItem(POLICY_KEY);
    if (raw) return mergePolicy(JSON.parse(raw));

    /* ترحيل v1 → v2: الثيم الافتراضي القديم (dark_luxury) بقى light_professional
       المطابق لهوية البرنامج. نحفظ كل اختيارات المستخدم ونصحّح الثيم فقط لتفادي
       انقلاب الشاشة إلى الداكن لمجرد تغيير الافتراضي. */
    const legacyRaw = window.localStorage.getItem(LEGACY_POLICY_KEY);
    if (legacyRaw) {
      const migrated = mergePolicy(JSON.parse(legacyRaw));
      migrated.theme = { ...migrated.theme, preset: { value: DEFAULT_THEME_ID, enabled: true } };
      try {
        window.localStorage.setItem(POLICY_KEY, JSON.stringify(migrated));
      } catch {
        /* التخزين ممتلئ — نكمل بالقيمة في الذاكرة */
      }
      return migrated;
    }

    return mergePolicy(null);
  } catch {
    return buildDefaultPolicy();
  }
}

/** قراءة قيمة إعداد واحد. */
export function readValue<K extends string | number | boolean>(policy: UiPolicy, engine: EngineId, key: string, fallback: K): K {
  const cell = policy[engine]?.[key];
  if (!cell) return fallback;
  return (cell.enabled === false ? fallback : (cell.value as K)) ?? fallback;
}

function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** تسجيل تغيير (قبل/بعد) في السجل المحلي. */
export function logChange(entry: Omit<ChangeLogEntry, 'id' | 'at'>): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(CHANGELOG_KEY);
    const list = raw ? (JSON.parse(raw) as ChangeLogEntry[]) : [];
    list.unshift({ ...entry, id: uid(), at: new Date().toISOString() });
    window.localStorage.setItem(CHANGELOG_KEY, JSON.stringify(list.slice(0, 300)));
  } catch {
    /* التخزين ممتلئ أو محظور — لا نُسقط الواجهة */
  }
}

export function readChangeLog(): ChangeLogEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CHANGELOG_KEY);
    return raw ? (JSON.parse(raw) as ChangeLogEntry[]) : [];
  } catch {
    return [];
  }
}
/** حفظ السياسة كاملة. */
export function writePolicy(policy: UiPolicy): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(POLICY_KEY, JSON.stringify(policy));
  } catch {
    /* تجاهل */
  }
  applyPolicy(policy);
  try {
    window.dispatchEvent(new CustomEvent(CONTROL_EVENT, { detail: policy }));
  } catch {
    /* بيئة قديمة */
  }
}

/** تعديل إعداد واحد مع تسجيل التغيير. */
export function setSetting(policy: UiPolicy, engine: EngineId, key: string, patch: Partial<SettingState>, actor = 'المستخدم الحالي'): UiPolicy {
  const spec = DEFAULT_SETTINGS_SPECS.find((s) => s.engine === engine && s.key === key);
  if (!spec) return policy;
  const before = policy[engine]?.[key] ?? { value: spec.defaultValue, enabled: spec.defaultEnabled };
  const next: SettingState = { ...before, ...patch };
  const result: UiPolicy = { ...policy, [engine]: { ...policy[engine], [key]: next } };
  logChange({
    engine,
    key,
    labelAr: spec.labelAr,
    oldValue: before.value,
    newValue: next.value,
    actor,
  });
  return result;
}

/** إعادة ضبط محرك واحد على القيمة الافتراضية. */
export function resetEnginePolicy(policy: UiPolicy, engine: EngineId): UiPolicy {
  const next: UiPolicy = { ...policy, [engine]: {} };
  for (const spec of DEFAULT_SETTINGS_SPECS.filter((s) => s.engine === engine)) {
    next[engine][spec.key] = { value: spec.defaultValue, enabled: spec.defaultEnabled };
    logChange({
      engine,
      key: spec.key,
      labelAr: spec.labelAr,
      oldValue: policy[engine]?.[spec.key]?.value,
      newValue: spec.defaultValue,
      actor: 'إعادة ضبط المحرك',
    });
  }
  return next;
}

/** استعادة كل الإعدادات الافتراضية. */
export function resetAllPolicy(_policy: UiPolicy): UiPolicy {
  const fresh = buildDefaultPolicy();
  logChange({ engine: 'system', key: 'all', labelAr: 'استعادة كل الإعدادات الافتراضية', oldValue: null, newValue: 'defaults', actor: 'إعادة ضبط شاملة' });
  return fresh;
}

/** حالة تفعيل «ألوان الأقسام». */
export function readSectionTheming(): boolean {
  if (typeof window === 'undefined') return true;
  const v = window.localStorage.getItem(THEMING_KEY);
  return v === null ? true : v === '1';
}

export function writeSectionTheming(on: boolean): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(THEMING_KEY, on ? '1' : '0');
  applySectionTheming(on);
  try {
    window.dispatchEvent(new CustomEvent(CONTROL_EVENT));
  } catch {
    /* تجاهل */
  }
}

function bool(policy: UiPolicy, engine: EngineId, key: string, fallback: boolean): boolean {
  const cell = policy[engine]?.[key];
  if (!cell || cell.enabled === false) return fallback;
  return cell.value === true;
}

/**
 * تطبيق السياسة على `<html>` عبر `data-*` وخصائص CSS.
 * كل الأنماط تقرأ هذه السمات — لا يوجد مكوّن يفرض شكلًا بنفسه.
 */
export function applyPolicy(policy: UiPolicy): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const set = (k: string, v: string) => root.style.setProperty(k, v);

  /* التخطيط */
  root.dataset.density = String(readValue(policy, 'layout', 'density', 'comfortable'));
  const maxWidth = String(readValue(policy, 'layout', 'maxWidth', 'full'));
  set('--ct-max-width', maxWidth === 'full' ? '2560px' : `${maxWidth}px`);
  root.dataset.wideLayout = maxWidth === '1440' ? 'narrow' : maxWidth === '1920' ? 'medium' : 'full';
  root.dataset.sidebarCollapsed = bool(policy, 'layout', 'sidebarCollapsed', false) ? '1' : '0';
  root.dataset.mobileBar = bool(policy, 'layout', 'showMobileBottomBar', true) ? 'on' : 'off';

  /* الحركة */
  root.dataset.pageAnim = bool(policy, 'animation', 'pageTransitions', true) ? 'on' : 'off';
  root.dataset.hover = bool(policy, 'animation', 'hoverEffects', true) ? 'on' : 'off';
  root.dataset.press = bool(policy, 'animation', 'pressRipple', true) ? 'on' : 'off';
  root.dataset.glow = bool(policy, 'animation', 'glowEffects', true) ? 'on' : 'off';
  root.dataset.zoom = bool(policy, 'animation', 'zoomPreview', true) ? 'on' : 'off';
  root.dataset.shimmer = bool(policy, 'animation', 'skeletonShimmer', true) ? 'on' : 'off';
  root.dataset.shine = bool(policy, 'animation', 'shineEffects', true) ? 'on' : 'off';
  set('--ds-shine-opacity', String(Math.min(100, Math.max(0, Number(readValue(policy, 'animation', 'shineIntensity', 70)) || 0)) / 100));
  root.dataset.currencyDisplay = String(readValue(policy, 'currency_units', 'currencyDisplay', 'badge'));
  root.dataset.unitDisplay = String(readValue(policy, 'currency_units', 'unitDisplay', 'badge'));
  const duration = Number(readValue(policy, 'animation', 'durationMs', 220));
  set('--anim-ms', `${Number.isFinite(duration) ? duration : 220}ms`);

  /* المؤثرات البصرية */
  root.dataset.glass = bool(policy, 'visual_effects', 'glassmorphism', true) ? 'on' : 'off';
  root.dataset.shadows = bool(policy, 'visual_effects', 'elevationShadows', true) ? 'on' : 'off';
  root.dataset.iconStyle = String(readValue(policy, 'visual_effects', 'iconStyle', '3d'));
  root.dataset.scrollbarStyle = String(readValue(policy, 'visual_effects', 'scrollbarStyle', 'colored'));
  /* `data-ambient` اتشال مع الخلفيات: النظام بقى أسطحًا مسطّحة بلا هالات. */
  const radius = Number(readValue(policy, 'visual_effects', 'borderRadiusPx', 14));
  set('--radius-card', `${Number.isFinite(radius) ? radius : 14}px`);

  /* الجداول */
  root.dataset.viewMode = String(readValue(policy, 'table_grid', 'defaultViewMode', 'table'));
  root.dataset.stickyHead = bool(policy, 'table_grid', 'stickyHeaders', true) ? 'on' : 'off';
  root.dataset.tableText = String(readValue(policy, 'table_grid', 'tableText', 'nowrap'));
  root.dataset.headerFill = String(readValue(policy, 'table_grid', 'headerFill', 'solid'));
  root.dataset.multiSelect = bool(policy, 'table_grid', 'enableMultiSelect', true) ? 'on' : 'off';
  set('--ct-page-size', String(readValue(policy, 'table_grid', 'pageSize', '20')));

  /* الوسائط */
  set('--ct-upload-max', `${Number(readValue(policy, 'media', 'maxUploadMb', 5)) || 5}MB`);
  set('--ct-compress', String(Number(readValue(policy, 'media', 'compressionQuality', 82)) || 82));

  /* اللغات */
  const lang = String(readValue(policy, 'localization', 'language', 'ar')) as UiLanguage;
  root.lang = lang;
  root.dir = lang === 'ar' ? 'rtl' : 'ltr';
  root.dataset.numerals = String(readValue(policy, 'localization', 'numeralStyle', 'western'));
  root.dataset.country = String(readValue(policy, 'localization', 'countryCode', 'EG'));
  applyFontSelection(readFontSelection());

  /* الثيم: نُفعّل متغيرات الثيم المختار على مستوى المستند */
  const presetId = String(readValue(policy, 'theme', 'preset', DEFAULT_THEME_ID));
  const preset = THEME_BY_ID[presetId] ?? THEME_BY_ID[DEFAULT_THEME_ID];
  root.dataset.theme = preset.id;
  root.dataset.themeMode = preset.mode;
  set('--ct-accent', preset.accent);
  set('--ct-accent-2', preset.accentSecondary);
  set('--ct-bg-base', preset.bgBase);
  set('--ct-bg-surface', preset.bgSurface);
  set('--ct-bg-elevated', preset.bgElevated);
  set('--ct-text', preset.textPrimary);
  set('--ct-text-2', preset.textSecondary);
  set('--ct-border', preset.border);

  /* ألوان الأقسام القابلة للتخصيص (أربعة ألوان) */
  const deptMap: Array<[string, string]> = [
    ['detergents', String(readValue(policy, 'theme', 'deptColorDetergents', P['2563eb']))],
    ['inventory', String(readValue(policy, 'theme', 'deptColorInventory', P['059669']))],
    ['manufacturing', String(readValue(policy, 'theme', 'deptColorManufacturing', P['e11d48']))],
    ['accounting', String(readValue(policy, 'theme', 'deptColorAccounting', P['1e3a8a']))],
  ];
  for (const [id, color] of deptMap) {
    set(`--sc-override-${id}`, color);
  }

  /* حجم الخط العام + توضيح النصوص (WCAG) */
  const fontScale = Number(readValue(policy, 'theme', 'fontScale', 100));
  const safeScale = Number.isFinite(fontScale) ? Math.min(135, Math.max(85, fontScale)) : 100;
  set('--font-scale', String(safeScale / 100));
  root.dataset.fontScale = String(safeScale);
  root.dataset.textClarity = bool(policy, 'theme', 'highContrastText', true) ? 'high' : 'standard';

  /* العملات: العملة النشطة، المزامنة، الشارة، اللمعان، اللغة */
  root.dataset.currency = String(readValue(policy, 'currency_units', 'baseCurrency', 'EGP'));
  root.dataset.fxAuto = bool(policy, 'currency_units', 'autoSyncFx', true) ? 'on' : 'off';
  root.dataset.currChips = bool(policy, 'currency_units', 'showCurrencyChips', true) ? 'on' : 'off';
  root.dataset.currGleam = bool(policy, 'currency_units', 'currencyGleamEnabled', true) ? 'on' : 'off';
  root.dataset.currencyLang = String(readValue(policy, 'currency_units', 'currencyBadgeLanguage', 'auto'));

  const gleamSpeeds: Record<string, [string, string]> = {
    calm: ['9.5s', '11.5s'],
    balanced: ['5.6s', '6.8s'],
    lively: ['3.6s', '4.4s'],
  };
  const speedId = String(readValue(policy, 'currency_units', 'currencyGleamSpeed', 'balanced'));
  const [gleamDur, chipDur] = gleamSpeeds[speedId] ?? gleamSpeeds.balanced;
  set('--curr-gleam-dur', gleamDur);
  set('--curr-chip-dur', chipDur);

  const gleamAlphas: Record<string, [string, string]> = {
    soft: ['0.30', '0.24'],
    rich: ['0.62', '0.50'],
    brilliant: ['0.86', '0.72'],
  };
  const intensityId = String(readValue(policy, 'currency_units', 'currencyGleamIntensity', 'rich'));
  const [gleamAlpha, chipAlpha] = gleamAlphas[intensityId] ?? gleamAlphas.rich;
  set('--curr-gleam-alpha', gleamAlpha);
  set('--curr-chip-alpha', chipAlpha);

  const decimals = Number(readValue(policy, 'currency_units', 'moneyDecimals', 2));
  set('--ct-money-decimals', String(Number.isFinite(decimals) ? decimals : 2));
  const fxHours = Number(readValue(policy, 'currency_units', 'fxRefreshHours', 1));
  set('--ct-fx-refresh-h', String(Number.isFinite(fxHours) ? fxHours : 1));

  /* ── الجسر مع بقية نظام التصميم ──────────────────────────────
     المحركات بتتحكم في توكنات التصميم الفعلية (مش متغيرات التحكم المركزي بس):
     · اللمعان  → --ds-glow-scale
     · التحويم → --ds-hover-lift-scale
     · الزوايا  → --ds-radius-scale (فقط لو الإعداد اتغيّر عن 14px)
     · الثيم    → --ds-theme-* (فقط لو الثيم المختار غير الافتراضي)
     القاعدة: الافتراضي مايلمسش أي توكن ⇒ الشكل الحالي زي ما هو بالحرف. */
  set('--ds-glow-scale', bool(policy, 'animation', 'glowEffects', true) ? '1' : '0');
  set('--ds-hover-lift-scale', bool(policy, 'animation', 'hoverEffects', true) ? String(Math.min(150, Math.max(0, Number(readValue(policy, 'animation', 'hoverLift', 100)) || 0)) / 100) : '0');

  if (radius !== DEFAULT_RADIUS_PX) {
    set('--ds-radius-scale', String(Math.round((radius / DS_RADIUS_BASE_PX) * 1000) / 1000));
  } else {
    root.style.removeProperty('--ds-radius-scale');
  }

  /* الثيم يُطبَّق دائمًا — والافتراضي (light_professional) قيمه مطابقة حرفيًا
     لهوية البرنامج الحالية، فالشكل الافتراضي صفر تغيير، وأي ثيم آخر يعيد تلوين
     كل الأقسام والصفحات فورًا. */
  set('--ds-theme-primary', preset.accent);
  set('--ds-theme-primary-light', preset.accentSecondary);
  set('--ds-theme-primary-dark', preset.accentDeep ?? preset.accent);
  set('--ds-theme-accent', preset.accentSecondary);
  set('--ds-theme-secondary', preset.secondary ?? preset.accentSecondary);
  set('--ds-theme-background', preset.bgBase);
  set('--ds-theme-surface', preset.bgSurface);
  set('--ds-theme-surface-hover', preset.bgElevated);
  set('--ds-theme-border', preset.border);
  set('--ds-theme-text-primary', preset.textPrimary);
  set('--ds-theme-text-secondary', preset.textSecondary);
  root.style.colorScheme = preset.mode === 'light' ? 'light' : 'dark';

  /* ألوان الأقسام على المستند */
  applySectionTheming(readSectionTheming());
}

/** تشغيل/إيقاف طبقة ألوان الأقسام. */
export function applySectionTheming(on: boolean): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.sectionTheming = on ? 'on' : 'off';
}export const DEFAULT_FONT_SELECTION = { ui: DEFAULT_UI_FONT, ar: DEFAULT_AR_FONT, en: DEFAULT_EN_FONT, fr: DEFAULT_FR_FONT, num: DEFAULT_NUM_FONT };

/* ── استوديو الخطوط: اختيار مستقل عن محركات الإعدادات الـ 54 ── */
export const FONTS_KEY = 'bravo.control.fonts.v1';

export interface FontSelection { ui: string; ar: string; en: string; fr: string; num: string; }

export function readFontSelection(): FontSelection {
  if (typeof window === 'undefined') return { ...DEFAULT_FONT_SELECTION };
  try {
    const raw = window.localStorage.getItem(FONTS_KEY);
    if (!raw) return { ...DEFAULT_FONT_SELECTION };
    const parsed = JSON.parse(raw) as Partial<FontSelection>;
    return { ui: parsed.ui ?? parsed.ar ?? DEFAULT_UI_FONT, ar: parsed.ar ?? parsed.ui ?? DEFAULT_AR_FONT, en: parsed.en ?? DEFAULT_EN_FONT, fr: parsed.fr ?? DEFAULT_FR_FONT, num: parsed.num ?? DEFAULT_NUM_FONT };
  } catch {
    return { ...DEFAULT_FONT_SELECTION };
  }
}

/** تطبيق الخطوط على المستند فورًا. */
export function applyFontSelection(selection: FontSelection): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const lang = root.lang || 'ar';
  const ar = fontByLang('ar', selection.ar || selection.ui);
  const en = fontByLang('en', selection.en);
  const fr = fontByLang('fr', selection.fr);
  const ui = lang === 'en' ? en : lang === 'fr' ? fr : ar;
  const num = numFontById(selection.num);
  if (!document.getElementById('bravo-studio-fonts')) { const l=document.createElement('link'); l.id='bravo-studio-fonts'; l.rel='stylesheet'; l.href=studioFontsHref(); document.head.appendChild(l); }
  root.style.setProperty('--font-ar', ar.stack);
  root.style.setProperty('--font-en', en.stack);
  root.style.setProperty('--font-fr', fr.stack);
  root.style.setProperty('--font-ui', ui.stack);
  root.style.setProperty('--sys-font', ui.stack);
  root.style.setProperty('--font-num', num.stack);
  root.style.setProperty('--font-num-tracking', num.tracking);
  root.dataset.uiFont = ui.id; root.dataset.fontAr = ar.id; root.dataset.fontEn = en.id; root.dataset.fontFr = fr.id;
  root.dataset.numFont = selection.num;
}

export function writeFontSelection(selection: FontSelection, actor = 'المستخدم الحالي'): FontSelection {
  if (typeof window === 'undefined') return selection;
  try {
    window.localStorage.setItem(FONTS_KEY, JSON.stringify(selection));
  } catch {
    /* تجاهل */
  }
  applyFontSelection(selection);
  logChange({ engine: 'theme', key: 'font', labelAr: 'خط الواجهة والأرقام', oldValue: null, newValue: `${selection.ui}/${selection.num}`, actor });
  try {
    window.dispatchEvent(new CustomEvent(CONTROL_EVENT));
  } catch {
    /* تجاهل */
  }
  return selection;
}

/* ═══ من lib/accounting (مدمج): بذرة الحسابات ونوعها ═══ */
export type AccountSeedRow = [string, string, string, string, string | null, string | null, boolean];

export const ACCOUNT_SEED: AccountSeedRow[] = [
  ['1000', 'الأصول', 'asset', 'debit', null, null, false],
  ['1100', 'النقدية والبنوك', 'asset', 'debit', '1000', null, false],
  ['1110', 'الصندوق', 'asset', 'debit', '1100', 'cash', true],
  ['1120', 'البنك', 'asset', 'debit', '1100', 'bank', true],
  ['1130', 'المحافظ الإلكترونية', 'asset', 'debit', '1100', 'wallet', true],
  ['1140', 'أوراق قبض (شيكات تحت التحصيل)', 'asset', 'debit', '1100', 'cheques_receivable', true],
  ['1200', 'العملاء', 'asset', 'debit', '1000', 'ar_customers', true],
  ['1300', 'المخزون', 'asset', 'debit', '1000', null, false],
  ['1310', 'مخزون منتجات تامة', 'asset', 'debit', '1300', 'inv_product', true],
  ['1320', 'مخزون خامات', 'asset', 'debit', '1300', 'inv_raw', true],
  ['1330', 'مخزون عبوات', 'asset', 'debit', '1300', 'inv_packaging', true],
  ['2000', 'الخصوم', 'liability', 'credit', null, null, false],
  ['2100', 'الموردون', 'liability', 'credit', '2000', 'ap_suppliers', true],
  ['2150', 'أوراق دفع (شيكات صادرة)', 'liability', 'credit', '2000', 'cheques_payable', true],
  ['2200', 'ضريبة مبيعات مستحقة', 'liability', 'credit', '2000', 'tax_payable', true],
  ['3000', 'حقوق الملكية', 'equity', 'credit', null, null, false],
  ['3100', 'رأس المال', 'equity', 'credit', '3000', 'capital', true],
  ['3900', 'أرصدة افتتاحية', 'equity', 'credit', '3000', 'opening_equity', true],
  ['4000', 'الإيرادات', 'revenue', 'credit', null, null, false],
  ['4100', 'المبيعات', 'revenue', 'credit', '4000', 'sales', true],
  ['4200', 'مردودات المبيعات', 'revenue', 'debit', '4000', 'sales_returns', true],
  ['5000', 'التكاليف والمصروفات', 'expense', 'debit', null, null, false],
  ['5100', 'تكلفة البضاعة المباعة', 'expense', 'debit', '5000', 'cogs', true],
  ['5200', 'مصروفات التشغيل', 'expense', 'debit', '5000', null, false],
  ['5290', 'مصروفات متنوعة', 'expense', 'debit', '5200', 'expense_misc', true],
]

/* ═══ من lib/accounting (مدمج): منشئ تقارير Excel وواجهاته ═══ */
export interface ReportColumn {
  key: string;
  label: string;
  width?: number;
  numeric?: boolean;
}

export interface ReportSheet {
  title: string;
  subtitle?: string;
  columns: ReportColumn[];
  rows: Record<string, string | number | null | undefined>[];
  totalsRow?: Record<string, string | number | null | undefined>;
}

export async function buildReportWorkbook(sheets: ReportSheet[], creator = 'BRAVO — المحاسبة'): Promise<Blob> {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = creator;
  wb.created = new Date();

  for (const sheet of sheets) {
    const ws = wb.addWorksheet(sheet.title.slice(0, 28) || 'تقرير');
    ws.views = [{ rightToLeft: true, state: 'frozen', ySplit: sheet.subtitle ? 3 : 2 }];
    ws.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };

    ws.columns = sheet.columns.map((c) => ({ width: c.width ?? (c.numeric ? 16 : 26) }));

    const titleCell = ws.getCell('A1');
    titleCell.value = sheet.title;
    titleCell.font = { name: 'Arial', size: 16, bold: true, color: { argb: 'FF0F172A' } };
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
    ws.mergeCells(1, 1, 1, sheet.columns.length);
    ws.getRow(1).height = 28;

    if (sheet.subtitle) {
      const sub = ws.getCell('A2');
      sub.value = sheet.subtitle;
      sub.font = { name: 'Arial', size: 10, color: { argb: 'FF64748B' } };
      sub.alignment = { horizontal: 'center' };
      ws.mergeCells(2, 1, 2, sheet.columns.length);
    }

    const headerRowIdx = sheet.subtitle ? 3 : 2;
    const header = ws.getRow(headerRowIdx);
    sheet.columns.forEach((c, i) => {
      const cell = header.getCell(i + 1);
      cell.value = c.label;
      cell.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.border = { bottom: { style: 'thin', color: { argb: 'FF1E3A8A' } } };
    });
    header.height = 22;
    header.commit();

    sheet.rows.forEach((r, ri) => {
      const row = ws.getRow(headerRowIdx + 1 + ri);
      sheet.columns.forEach((c, ci) => {
        const cell = row.getCell(ci + 1);
        const v = r[c.key];
        if (c.numeric) {
          const n = Number(v ?? 0);
          cell.value = Number.isFinite(n) ? n : 0;
          cell.numFmt = '#,##0.00';
          cell.alignment = { horizontal: 'left' };
        } else {
          cell.value = v === null || v === undefined ? '' : String(v);
          cell.alignment = { horizontal: 'right' };
        }
        cell.font = { name: 'Arial', size: 10 };
        if (ri % 2 === 1) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
      });
    });

    if (sheet.totalsRow) {
      const row = ws.getRow(headerRowIdx + 1 + sheet.rows.length);
      sheet.columns.forEach((c, ci) => {
        const cell = row.getCell(ci + 1);
        const v = sheet.totalsRow?.[c.key];
        if (c.numeric) {
          const n = Number(v ?? 0);
          cell.value = Number.isFinite(n) ? n : 0;
          cell.numFmt = '#,##0.00';
        } else {
          cell.value = v === null || v === undefined ? '' : String(v);
        }
        cell.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FF0F172A' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
      });
    }
  }

  const buf = await wb.xlsx.writeBuffer();
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
