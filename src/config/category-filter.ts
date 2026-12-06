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
  { id: 'perfumes', label: 'العطور', count: 1, image: '/images/category-filters/perfumes.svg', tone: 'perfumes' },
  { id: 'men', label: 'عطور رجالي', count: 1, image: '/images/category-filters/men.svg', tone: 'men' },
  { id: 'women', label: 'عطور حريمي', count: 1, image: '/images/category-filters/women.svg', tone: 'women' },
  { id: 'niche', label: 'عطور نيش', count: 1, image: '/images/category-filters/niche.svg', tone: 'niche' },
  { id: 'oud', label: 'دهن العود', count: 1, image: '/images/category-filters/oud.svg', tone: 'oud' },
  { id: 'musk', label: 'المسك', count: 1, image: '/images/category-filters/musk.svg', tone: 'musk' },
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
