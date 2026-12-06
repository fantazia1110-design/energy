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
