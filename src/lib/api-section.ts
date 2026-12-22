import type { SectionId } from '@/config/sections';

/** القيم المسموحة لعمود section في قاعدة البيانات */
export const SECTION_VALUES: readonly SectionId[] = ['detergents', 'cosmetics', 'perfumes'];

/** يحقن قيمة section قادمة من query parameter أو body ويعيد null إن كانت غير صالحة */
export function parseSectionValue(value: unknown): SectionId | null {
  if (typeof value !== 'string') return null;
  return (SECTION_VALUES as readonly string[]).includes(value) ? (value as SectionId) : null;
}
