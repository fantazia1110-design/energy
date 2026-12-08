import { BookOpen, BookText, Hourglass, Landmark, ListTree, Scale, TrendingUp, type LucideIcon } from 'lucide-react';

/**
 * إعدادات الشاشات — المصدر المركزي الوحيد لهُوية الصفحة (عنوان · وصف · أيقونة · مسارات).
 *
 * النطاق الحالي: شاشات المحاسبة السبع التي تخدم 32 مسارًا (4 أقسام × 8 مسارات).
 * الشاشات الأخرى تظل مخصّصة بهُويتها داخل مكوّنها — لا يُضاف هنا إلا شاشة
 * تصلح لـ`PageRenderer` فعلًا (رأس ثابت + جسم مخصّص).
 *
 * أي تغيير في عنوان/وصف/أيقونة أي شاشة من هذه السبع يتم من هنا فقط.
 */
export type PageId = 'accounts-tree' | 'aging' | 'ledger' | 'trial-balance' | 'balance-sheet' | 'income-statement' | 'journal';

export interface PageSetting {
  readonly id: PageId;
  /** عنوان الصفحة كما يظهر في الهيدر */
  readonly title: string;
  /**
   * الوصف الأساسي الثابت. غائب = الشاشة تبني وصفها من البيانات (تاريخ/فترة)
   * وتمرّره لـ`PageRenderer` صريحًا.
   */
  readonly subtitle?: string;
  readonly icon: LucideIcon;
  /** القسم المالك (للهوية اللونية --sc) */
  readonly section: 'accounting';
  /** المسارات التي تخدمها الشاشة — نفس المكوّن يخدم الأقسام الأربعة */
  readonly paths: readonly string[];
}

/** مسارات المحاسبة: الجذر + الأقسام الثلاثة الملوّنة (بنفس اقتصاد الحسابات) */
const SECTION_ROOTS = ['', '/cosmetics', '/detergents', '/perfumes'] as const;

const pathsFor = (suffix: string) => SECTION_ROOTS.map((root) => `${root}/accounting${suffix}`);

export const PAGE_SETTINGS: Readonly<Record<PageId, PageSetting>> = {
  'accounts-tree': {
    id: 'accounts-tree',
    title: 'شجرة الحسابات',
    subtitle: 'الأرصدة مجمعة لأعلى الشجرة',
    icon: ListTree,
    section: 'accounting',
    paths: [...pathsFor(''), ...pathsFor('/accounts')],
  },
  aging: {
    id: 'aging',
    title: 'أعمار الديون',
    subtitle: 'أرصدة العملاء المتبقية موزعة على شرائح عمر الفاتورة',
    icon: Hourglass,
    section: 'accounting',
    paths: pathsFor('/aging'),
  },
  ledger: {
    id: 'ledger',
    title: 'دفتر الأستاذ',
    subtitle: 'حركات الحساب بالترتيب مع رصيد جاري',
    icon: BookText,
    section: 'accounting',
    paths: pathsFor('/ledger'),
  },
  'trial-balance': {
    id: 'trial-balance',
    title: 'ميزان المراجعة',
    subtitle: 'أرصدة كل الحسابات حتى تاريخ محدد',
    icon: Scale,
    section: 'accounting',
    paths: pathsFor('/trial-balance'),
  },
  'balance-sheet': {
    id: 'balance-sheet',
    title: 'الميزانية العمومية',
    icon: Landmark,
    section: 'accounting',
    paths: pathsFor('/balance-sheet'),
  },
  'income-statement': {
    id: 'income-statement',
    title: 'قائمة الدخل',
    icon: TrendingUp,
    section: 'accounting',
    paths: pathsFor('/income-statement'),
  },
  journal: {
    id: 'journal',
    title: 'القيود اليومية',
    subtitle: 'كل قيد متوازن مدين = دائن',
    icon: BookOpen,
    section: 'accounting',
    paths: pathsFor('/journal'),
  },
};

/** كل المسارات المُدارة من هذا المصدر (32 مسارًا) — يستخدمها فحص الاتساق. */
export const MANAGED_PAGE_PATHS: readonly string[] = Object.values(PAGE_SETTINGS).flatMap((p) => p.paths);
