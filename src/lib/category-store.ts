import { useSyncExternalStore } from 'react';
import { CST_COLORS } from '@/design/palette/screens/inventory';
import { putSetting } from '@/lib/client-csrf';
// مخزن أقسام/فئات التركيبات المحلي (localStorage).
// كل قسم له: اسم + لون أساسي وفاتح + صورة + القسم الرئيسي المرتبط به.
// يسمح بالتحكم الكامل في الأقسام (إضافة/تعديل/حذف) من داخل صفحة إضافة/تعديل التركيبة.

export interface CategoryDef {
  id: string;
  name: string;
  c: string;
  cl: string;
  section: string;
  /** مسار صورة القسم داخل public — اختياري للتوافق مع البيانات القديمة */
  image?: string;
}

const STORAGE_KEY = 'bravo_formula_categories_v1';

/** صور الأقسام المتاحة للاختيار (موجودة في public/images/category-filters) */
export const CATEGORY_IMAGE_CHOICES = [
  { name: 'العطور', image: '/images/category-filters/perfumes.svg' },
  { name: 'عطور رجالي', image: '/images/category-filters/men.svg' },
  { name: 'عطور حريمي', image: '/images/category-filters/women.svg' },
  { name: 'عطور نيش', image: '/images/category-filters/niche.svg' },
  { name: 'دهن العود', image: '/images/category-filters/oud.svg' },
  { name: 'المسك', image: '/images/category-filters/musk.svg' },
  { name: 'عام', image: '/images/category-filters/formula.svg' },
] as const;

export const DEFAULT_CATEGORY_IMAGE = '/images/category-filters/formula.svg';

/** الصورة المخزّنة أولًا، ثم المطابقة بالاسم (للبيانات القديمة)، ثم صورة عامة. */
export function categoryImage(cat: Pick<CategoryDef, 'name' | 'image'>): string {
  if (cat.image) return cat.image;
  return CATEGORY_IMAGE_CHOICES.find((c) => c.name === cat.name)?.image || DEFAULT_CATEGORY_IMAGE;
}

let seq = 0;
const cid = () => `cat-${++seq}-${Math.floor(Math.random() * 1e6).toString(36)}`;

// الأقسام الافتراضية بنفس الألوان والأشكال الحالية (لكل قسم رئيسي لوحده)
export const seedCategories: CategoryDef[] = [
  // المنظفات
  { id: 'المنظفات', name: 'المنظفات', c: CST_COLORS.blue600, cl: CST_COLORS.blue400, section: 'detergents', image: DEFAULT_CATEGORY_IMAGE },
  { id: 'الصابون', name: 'الصابون', c: CST_COLORS.green600, cl: CST_COLORS.green400, section: 'detergents', image: DEFAULT_CATEGORY_IMAGE },
  { id: 'معطرات الجو', name: 'معطرات الجو', c: CST_COLORS.teal600, cl: CST_COLORS.teal400, section: 'detergents', image: DEFAULT_CATEGORY_IMAGE },
  { id: 'التنظيف العام', name: 'التنظيف العام', c: CST_COLORS.sky600, cl: CST_COLORS.sky400, section: 'detergents', image: DEFAULT_CATEGORY_IMAGE },
  // العطور
  { id: 'العطور', name: 'العطور', c: CST_COLORS.amber600, cl: CST_COLORS.amber400, section: 'perfumes', image: '/images/category-filters/perfumes.svg' },
  { id: 'عطور رجالي', name: 'عطور رجالي', c: CST_COLORS.slate600, cl: CST_COLORS.slate400, section: 'perfumes', image: '/images/category-filters/men.svg' },
  { id: 'عطور حريمي', name: 'عطور حريمي', c: CST_COLORS.pink500, cl: CST_COLORS.pink300, section: 'perfumes', image: '/images/category-filters/women.svg' },
  { id: 'عطور نيش', name: 'عطور نيش', c: CST_COLORS.violet600, cl: CST_COLORS.violet400, section: 'perfumes', image: '/images/category-filters/niche.svg' },
  { id: 'دهن العود', name: 'دهن العود', c: CST_COLORS.yellow700, cl: CST_COLORS.yellow500, section: 'perfumes', image: '/images/category-filters/oud.svg' },
  { id: 'المسك', name: 'المسك', c: CST_COLORS.orange600, cl: CST_COLORS.orange400, section: 'perfumes', image: '/images/category-filters/musk.svg' },
  // مستحضرات التجميل
  { id: 'مستحضرات التجميل', name: 'مستحضرات التجميل', c: CST_COLORS.pink600, cl: CST_COLORS.pink400, section: 'cosmetics', image: DEFAULT_CATEGORY_IMAGE },
  { id: 'العناية بالبشرة', name: 'العناية بالبشرة', c: CST_COLORS.cyan600, cl: CST_COLORS.cyan400, section: 'cosmetics', image: DEFAULT_CATEGORY_IMAGE },
  { id: 'العناية بالشعر', name: 'العناية بالشعر', c: CST_COLORS.rose600, cl: CST_COLORS.rose400, section: 'cosmetics', image: DEFAULT_CATEGORY_IMAGE },
  { id: 'العناية الشخصية', name: 'العناية الشخصية', c: CST_COLORS.indigo600, cl: CST_COLORS.indigo400, section: 'cosmetics', image: DEFAULT_CATEGORY_IMAGE },
  { id: 'مكياج الوجه', name: 'مكياج الوجه', c: CST_COLORS.fuchsia600, cl: CST_COLORS.fuchsia400, section: 'cosmetics', image: DEFAULT_CATEGORY_IMAGE },
  { id: 'العناية بالأظافر', name: 'العناية بالأظافر', c: CST_COLORS.red600, cl: CST_COLORS.red400, section: 'cosmetics', image: DEFAULT_CATEGORY_IMAGE },
];

export function loadCategories(): CategoryDef[] {
  if (typeof window === 'undefined') return seedCategories;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CategoryDef[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    /* ignore */
  }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seedCategories));
  return seedCategories;
}

/** مفتاح الحفظ المركزي في قاعدة البيانات (جدول settings). localStorage بقى نسخة سريعة فقط. */
export const FORMULA_CATEGORIES_SETTING_KEY = 'formula.categories';

let version = 0;
const listeners = new Set<() => void>();
let hydrated = false;
const bump = () => {
  version += 1;
  listeners.forEach((l) => l());
};

function writeLocal(list: CategoryDef[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
}

function pushToServer(list: CategoryDef[]) {
  void putSetting(FORMULA_CATEGORIES_SETTING_KEY, list)
    .then((res) => {
      if (!res || !res.ok) console.warn('تعذر حفظ أقسام التركيبات على الخادم (سجّل الدخول)');
    })
    .catch(() => undefined);
}

export function saveCategories(list: CategoryDef[]) {
  if (typeof window === 'undefined') return;
  writeLocal(list);
  pushToServer(list);
  bump();
}

/** يجلب الأقسام من الخادم مرة واحدة: لو موجودة تحل محل المحلي، ولو غير موجودة وفي المحلي تعديلات تُرفع (ترحيل). */
function hydrateOnce() {
  if (hydrated || typeof window === 'undefined') return;
  hydrated = true;
  void fetch(`/api/settings?key=${FORMULA_CATEGORIES_SETTING_KEY}`, { cache: 'no-store' })
    .then((r) => r.json())
    .then((j: { values?: Record<string, unknown> }) => {
      const remote = j?.values?.[FORMULA_CATEGORIES_SETTING_KEY];
      const local = loadCategories();
      if (Array.isArray(remote) && remote.length > 0) {
        if (JSON.stringify(remote) !== JSON.stringify(local)) {
          writeLocal(remote as CategoryDef[]);
          bump();
        }
      } else if (JSON.stringify(local) !== JSON.stringify(seedCategories)) {
        pushToServer(local);
      }
    })
    .catch(() => undefined);
}

/** hook: يعيد رقم نسخة يتغير لما تتغير الأقسام (حفظ أو وصول بيانات الخادم) فتعيد الشاشات الحساب. */
export function useCategoriesVersion(): number {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      hydrateOnce();
      return () => {
        listeners.delete(cb);
      };
    },
    () => version,
    () => 0,
  );
}

export function categoriesForSection(section: string): CategoryDef[] {
  return loadCategories().filter((c) => c.section === section);
}

export function getCategory(id: string): CategoryDef | undefined {
  return loadCategories().find((c) => c.id === id);
}

export function upsertCategory(cat: CategoryDef): CategoryDef[] {
  const list = loadCategories();
  const idx = list.findIndex((c) => c.id === cat.id);
  if (idx >= 0) {
    list[idx] = cat;
  } else {
    list.push({ ...cat, id: cat.id || cid() });
  }
  saveCategories(list);
  return list;
}

export function deleteCategory(id: string): CategoryDef[] {
  const list = loadCategories().filter((c) => c.id !== id);
  saveCategories(list);
  return list;
}
