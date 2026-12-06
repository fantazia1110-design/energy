/* ============================================================
   ثوابت شاشة المشتريات — مُستخرجة كما هي من PurchasesView.tsx
   (الألوان تبقى في الملف الأصلي لأنها ضمن ميزانية الأنماط القديمة)
   ============================================================ */

export const PAYMENT_METHODS = [
  { value: 'cash', label: 'نقدي' },
  { value: 'bank', label: 'تحويل بنكي' },
  { value: 'check', label: 'شيك' },
  { value: 'card', label: 'بطاقة' },
];

export const PO_STATUSES = [
  { value: '', label: 'كل الحالات' },
  { value: 'draft', label: 'مسودة' },
  { value: 'approved', label: 'معتمد' },
  { value: 'partial', label: 'مستلم جزئياً' },
  { value: 'received', label: 'مستلم بالكامل' },
  { value: 'cancelled', label: 'ملغي' },
];
