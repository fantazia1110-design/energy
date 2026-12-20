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
