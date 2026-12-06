import { SECTIONS } from '@/config/sections';
import type { SectionId } from '@/config/sections';

export interface ApiListResult<T> {
  data: T[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/**
 * يجلب قائمة من نقطة API ويعيد null عند أي فشل
 * (قاعدة البيانات غير متاحة / استجابة غير صالحة) ليتعامل معها الـ Hook بالاحتياطي
 */
export async function fetchApiList<T>(url: string): Promise<ApiListResult<T> | null> {
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return null;
    const json = await res.json();
    if (!json?.success || !Array.isArray(json.data)) return null;
    return { data: json.data as T[], pagination: json.pagination };
  } catch {
    return null;
  }
}

/** يبني رابطاً داخلياً ضمن نطاق القسم، أو الرابط العام عند غياب القسم */
export function sectionHref(sectionId: SectionId | undefined | null, subpath: string): string {
  if (!sectionId) return subpath;
  return `${SECTIONS[sectionId].basePath}${subpath}`;
}
