import type { SectionId } from '@/config/sections';

/** القيم المسموحة لعمود section في قاعدة البيانات */
export const SECTION_VALUES: readonly SectionId[] = ['detergents', 'cosmetics', 'perfumes'];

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
