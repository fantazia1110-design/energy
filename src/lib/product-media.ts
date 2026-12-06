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
