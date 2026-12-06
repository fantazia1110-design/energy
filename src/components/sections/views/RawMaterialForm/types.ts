/* ============================================================
   أنواع نموذج المادة الخام — مُستخرجة كما هي من RawMaterialForm.tsx
   ============================================================ */
import type { SectionId } from '@/config/sections';

export const sectionOptions: { value: SectionId; label: string }[] = [
  { value: 'detergents', label: 'قسم المنظفات' },
  { value: 'cosmetics', label: 'قسم التجميل' },
  { value: 'perfumes', label: 'قسم العطور' },
];

export interface FormData {
  code: string;
  nameAr: string;
  nameEn: string;
  scientificName: string;
  inciName: string;
  section: string;
  categoryId: string;
  supplierId: string;
  unitId: string;
  functionAr: string;
  descriptionAr: string;
  usagesAr: string;
  currentPrice: string;
  currentQuantity: string;
  warehouseId: string;
  minStock: string;
  storageConditions: string;
  safetyInstructions: string;
  warnings: string;
}

export const initialFormData: FormData = {
  code: '',
  nameAr: '',
  nameEn: '',
  scientificName: '',
  inciName: '',
  section: '',
  categoryId: '',
  supplierId: '',
  unitId: '',
  functionAr: '',
  descriptionAr: '',
  usagesAr: '',
  currentPrice: '',
  currentQuantity: '0',
  warehouseId: '',
  minStock: '',
  storageConditions: '',
  safetyInstructions: '',
  warnings: '',
};

export type UnitRelationMode = 'base' | 'factor' | 'content';
