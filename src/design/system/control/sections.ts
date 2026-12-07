import { P } from '@/design/system/palette';
import type { SectionTheme } from './types';

/**
 * BRAVO — الهوية اللونية الكاملة لأقسام النظام الـ 17.
 *
 * كل قسم له: لون رئيسي + لون مضيء + لون غامق + لون ثانوي + خلفية كاملة.
 * هذه هي «الخريطة الواحدة» التي كانت مفقودة: أي صفحة تعرف قسمها من مسارها،
 * فتأخذ لوحتها كاملة (تدرجات + هالة + شبكة نقطية + لون تمييز) من هنا فقط.
 */
export const SECTION_THEMES: SectionTheme[] = [
  {
    id: 'dashboard', nameAr: 'لوحة القيادة', nameEn: 'Dashboard', route: '/', aliases: ['/dashboard'],
    accent: P['d97706'], icon: 'LayoutDashboard',
  },
  {
    id: 'formulations', nameAr: 'التركيبات الصناعية', nameEn: 'Formulations', route: '/formulas', aliases: ['/formulations'],
    accent: P['7c3aed'], icon: 'Beaker',
  },
  {
    id: 'costing', nameAr: 'حاسبة التكاليف', nameEn: 'Costing', route: '/formula-lab', aliases: ['/costing'],
    accent: P['ea580c'], icon: 'Calculator',
  },
  {
    id: 'inventory', nameAr: 'المواد والمخازن', nameEn: 'Inventory', route: '/inventory', aliases: ['/warehouses', '/raw-materials', '/products'],
    accent: P['059669'], icon: 'Boxes',
  },
  {
    id: 'manufacturing', nameAr: 'التصنيع والإنتاج', nameEn: 'Manufacturing', route: '/production', aliases: ['/packaging'],
    accent: P['e11d48'], icon: 'Factory',
  },
  {
    id: 'qc', nameAr: 'مراقبة الجودة', nameEn: 'Quality Control', route: '/qc', aliases: ['/quality'],
    accent: P['0891b2'], icon: 'BadgeCheck',
  },
  {
    id: 'purchasing', nameAr: 'المشتريات', nameEn: 'Purchasing', route: '/purchases', aliases: ['/suppliers'],
    accent: P['4f46e5'], icon: 'ShoppingCart',
  },
  {
    id: 'sales', nameAr: 'المبيعات والفواتير', nameEn: 'Sales', route: '/sales', aliases: ['/invoices', '/debts'],
    accent: P['0284c7'], icon: 'ReceiptText',
  },
  {
    id: 'pos', nameAr: 'نقطة البيع والكاشير', nameEn: 'POS', route: '/pos', aliases: ['/cashier'],
    accent: P['16a34a'], icon: 'ScanBarcode',
  },
  {
    id: 'partners', nameAr: 'العملاء والموردون', nameEn: 'Partners', route: '/customers', aliases: ['/partners'],
    accent: P['db2777'], icon: 'Users',
  },
  {
    id: 'accounting', nameAr: 'المحاسبة وشجرة الحسابات', nameEn: 'Accounting', route: '/accounting', aliases: ['/expenses'],
    accent: P['2563eb'], icon: 'Scale',
  },
  {
    id: 'reports', nameAr: 'التقارير والأرباح', nameEn: 'Reports', route: '/reports', aliases: [],
    accent: P['0d9488'], icon: 'BarChart3',
  },
  {
    id: 'courses', nameAr: 'الكورسات والكتب', nameEn: 'Courses & Books', route: '/academy', aliases: ['/books'],
    /* لون الكورسات — لسه مش في اللوحة، هيتحول لتوكن --p-* في مرحلة المولّد */
    accent: '#b47806', icon: 'GraduationCap',
  },
  {
    id: 'control_plane', nameAr: 'إدارة العملاء والتراخيص', nameEn: 'Control Plane', route: '/control-plane', aliases: ['/control'],
    accent: P['c026d3'], icon: 'ServerCog',
  },
  {
    id: 'sync_center', nameAr: 'المزامنة ووضع Offline', nameEn: 'Sync Center', route: '/sync', aliases: ['/sync-center'],
    accent: P['4d7c0f'], icon: 'RefreshCw',
  },
  {
    id: 'update_center', nameAr: 'مركز التحديثات', nameEn: 'Update Center', route: '/updates', aliases: ['/update-center'],
    accent: P['dc2626'], icon: 'DownloadCloud',
  },
  {
    id: 'settings', nameAr: 'التحكم المركزي', nameEn: 'Control & Settings', route: '/settings', aliases: ['/control-center'],
    accent: P['475569'], icon: 'SlidersHorizontal',
  },
];

/** فهرس سريع بالمعرّف. */
export const SECTION_THEME_BY_ID: Record<string, SectionTheme> = Object.fromEntries(
  SECTION_THEMES.map((s) => [s.id, s]),
);

/** أقسام «العالَم» الثلاثة التي تُلوّن لوحة القيادة تلقائيًا. */
export const WORLD_SECTIONS: Record<string, SectionTheme> = {
  detergents: {
    id: 'detergents', nameAr: 'عالم المنظفات', nameEn: 'Detergents', route: '/detergents', aliases: [],
    accent: P['2563eb'], icon: 'Droplets',
  },
  cosmetics: {
    id: 'cosmetics', nameAr: 'عالم مستحضرات التجميل', nameEn: 'Cosmetics', route: '/cosmetics', aliases: [],
    accent: P['7c3aed'], icon: 'Sparkles',
  },
  perfumes: {
    id: 'perfumes', nameAr: 'عالم العطور', nameEn: 'Perfumes', route: '/perfumes', aliases: [],
    accent: P['d97706'], icon: 'FlaskConical',
  },
};

/** الأقسام الثلاثة ذات «العالَم» — تُستخدم في لوحة القيادة. */
export const WORLD_IDS = Object.keys(WORLD_SECTIONS);

function matches(pathname: string, baseish: string): boolean {
  if (baseish === '/') return pathname === '/';
  return pathname === baseish || pathname.startsWith(`${baseish}/`);
}

/**
 * استخراج قسم الصفحة من المسار.
 * الأولوية: أطول بادئة تطابق (حتى لا يسرق `/sales` صفحة `/sales/returns/x` بشكل خاطئ).
 */
export function sectionIdFromPathname(pathname: string): string {
  const clean = (pathname || '/').split('?')[0].replace(/\/+$/, '') || '/';
  const world = clean.split('/').filter(Boolean)[0];
  if (world && WORLD_SECTIONS[world]) {
    const rest = clean.slice(world.length + 1) || '/';
    const inner = sectionIdFromPath(rest);
    return inner === 'dashboard' ? world : inner;
  }
  return sectionIdFromPath(clean);
}

function sectionIdFromPath(clean: string): string {
  let best: { id: string; len: number } = { id: 'dashboard', len: 0 };
  for (const theme of SECTION_THEMES) {
    const candidates = [theme.route, ...theme.aliases];
    for (const c of candidates) {
      if (!matches(clean, c)) continue;
      if (c.length > best.len) best = { id: theme.id, len: c.length };
    }
  }
  return best.id;
}

/**
 * لون القسم مع تكيّف لوحة القيادة مع العالَم النشط:
 * لو الصفحة لوحة قيادة و`activeWorld` معروف، نرجع لون العالَم.
 */
export function getSectionTheme(sectionId: string, activeWorld?: string | null): SectionTheme {
  if (activeWorld && WORLD_SECTIONS[activeWorld] && sectionId === 'dashboard') return WORLD_SECTIONS[activeWorld];
  return SECTION_THEME_BY_ID[sectionId] ?? SECTION_THEME_BY_ID.dashboard;
}

/** أقسام مُعرَّفة بلا شاشة بعد — تظهر في الشبكة للمعاينة فقط. */
const NON_ROUTED = new Set(['qc', 'control_plane', 'sync_center', 'update_center']);

export function isSectionNavigable(sectionId: string): boolean {
  return !NON_ROUTED.has(sectionId);
}

/** كل الأقسام القابلة للعرض في الشبكة (17 قسمًا + 3 عوالم). */
export const ALL_SECTION_THEMES: SectionTheme[] = [...SECTION_THEMES, ...Object.values(WORLD_SECTIONS)];
