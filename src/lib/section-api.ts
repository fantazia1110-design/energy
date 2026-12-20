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
  /** true لو تعذّر جلب كل الصفحات فالقائمة ناقصة — لا تُعرض كأنها كاملة */
  truncated?: boolean;
}

const MAX_PAGES = 50;

function pageUrl(url: string, page: number): string {
  const [path, query = ''] = url.split('?');
  const params = new URLSearchParams(query);
  params.set('page', String(page));
  if (!params.has('limit')) params.set('limit', '500');
  return `${path}?${params.toString()}`;
}

/**
 * يجلب قائمة من نقطة API بكل صفحاتها (حتى حد أمان) ويعيد null عند أي فشل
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
    for (let page = 2; !explicitLimit && page <= Math.min(totalPages, MAX_PAGES); page += 1) {
      const res = await fetch(pageUrl(url, page), { cache: 'no-store' });
      if (!res.ok) return null;
      const pageJson = await res.json();
      if (!pageJson?.success || !Array.isArray(pageJson.data)) return null;
      data.push(...(pageJson.data as T[]));
    }
    if (totalPages > MAX_PAGES) truncated = true;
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
