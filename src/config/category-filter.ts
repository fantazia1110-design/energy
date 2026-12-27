/**
 * بيانات فلتر «تصفية حسب القسم» داخل قسم العطور.
 * كل قسم له صورة واضحة مستقلة (SVG متجهي يبقى حاداً بأي حجم) + اسم + عدّاد.
 * الألوان ليست هنا — معرّفة كتوكنز في src/design/screens/category-filter-gallery.css
 * ويُشار إليها باسم `tone`، التزاماً بوحدة الألوان في المشروع.
 */

export interface FilterCategory {
  id: string;
  label: string;
  /** عدد التركيبات داخل هذا القسم */
  count: number;
  /** مسار الصورة الواضحة داخل public */
  image: string;
  /** اسم التوكن اللوني للقسم (يُستخدم كـ class: sfg-cat-<tone>) */
  tone: string;
}

export const FILTER_CATEGORIES: FilterCategory[] = [
  { id: 'all', label: 'الكل', count: 6, image: '/images/category-filters/all.svg', tone: 'all' },
];

export interface FilterDesignDef {
  id: number;
  title: string;
  desc: string;
}

/** تعريفات التصاميم — التصميم المختار */
export const FILTER_DESIGNS: FilterDesignDef[] = [
  { id: 9, title: 'أشرطة ملوّنة', desc: 'أشرطة ملوّنة بالأقسام مع صورة واسم وعدّاد لكل قسم' },
];

/** مفتاح حفظ التصميم المختار */
export const FILTER_DESIGN_STORAGE_KEY = 'bravo_section_filter_design_v1';

/** حدّ التصاميم — يُستخدم للتحقق من القيمة المحفوظة */
export const FILTER_DESIGN_COUNT = FILTER_DESIGNS.length;
