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
    accent: '#d97706', accentBright: '#fbbf24', accentDeep: '#92400e', accentAlt: '#fbbf24',
    bgBase: '#110c04', icon: 'LayoutDashboard',
  },
  {
    id: 'formulations', nameAr: 'التركيبات الصناعية', nameEn: 'Formulations', route: '/formulas', aliases: ['/formulations'],
    accent: '#7c3aed', accentBright: '#c4b5fd', accentDeep: '#4c1d95', accentAlt: '#a855f7',
    bgBase: '#0b0518', icon: 'Beaker',
  },
  {
    id: 'costing', nameAr: 'حاسبة التكاليف', nameEn: 'Costing', route: '/formula-lab', aliases: ['/costing'],
    accent: '#ea580c', accentBright: '#fdba74', accentDeep: '#9a3412', accentAlt: '#f97316',
    bgBase: '#140803', icon: 'Calculator',
  },
  {
    id: 'inventory', nameAr: 'المواد والمخازن', nameEn: 'Inventory', route: '/inventory', aliases: ['/warehouses', '/raw-materials', '/products'],
    accent: '#059669', accentBright: '#6ee7b7', accentDeep: '#065f46', accentAlt: '#10b981',
    bgBase: '#03120c', icon: 'Boxes',
  },
  {
    id: 'manufacturing', nameAr: 'التصنيع والإنتاج', nameEn: 'Manufacturing', route: '/production', aliases: ['/packaging'],
    accent: '#e11d48', accentBright: '#fda4af', accentDeep: '#881337', accentAlt: '#f43f5e',
    bgBase: '#14040a', icon: 'Factory',
  },
  {
    id: 'qc', nameAr: 'مراقبة الجودة', nameEn: 'Quality Control', route: '/qc', aliases: ['/quality'],
    accent: '#0891b2', accentBright: '#67e8f9', accentDeep: '#155e75', accentAlt: '#06b6d4',
    bgBase: '#031016', icon: 'BadgeCheck',
  },
  {
    id: 'purchasing', nameAr: 'المشتريات', nameEn: 'Purchasing', route: '/purchases', aliases: ['/suppliers'],
    accent: '#4f46e5', accentBright: '#a5b4fc', accentDeep: '#312e81', accentAlt: '#6366f1',
    bgBase: '#07081c', icon: 'ShoppingCart',
  },
  {
    id: 'sales', nameAr: 'المبيعات والفواتير', nameEn: 'Sales', route: '/sales', aliases: ['/invoices', '/debts'],
    accent: '#0284c7', accentBright: '#7dd3fc', accentDeep: '#075985', accentAlt: '#0ea5e9',
    bgBase: '#030e19', icon: 'ReceiptText',
  },
  {
    id: 'pos', nameAr: 'نقطة البيع والكاشير', nameEn: 'POS', route: '/pos', aliases: ['/cashier'],
    accent: '#16a34a', accentBright: '#86efac', accentDeep: '#166534', accentAlt: '#22c55e',
    bgBase: '#031208', icon: 'ScanBarcode',
  },
  {
    id: 'partners', nameAr: 'العملاء والموردون', nameEn: 'Partners', route: '/customers', aliases: ['/partners'],
    accent: '#db2777', accentBright: '#f9a8d4', accentDeep: '#831843', accentAlt: '#ec4899',
    bgBase: '#14040e', icon: 'Users',
  },
  {
    id: 'accounting', nameAr: 'المحاسبة وشجرة الحسابات', nameEn: 'Accounting', route: '/accounting', aliases: ['/expenses'],
    accent: '#2563eb', accentBright: '#93c5fd', accentDeep: '#1e3a8a', accentAlt: '#3b82f6',
    bgBase: '#040b1b', icon: 'Scale',
  },
  {
    id: 'reports', nameAr: 'التقارير والأرباح', nameEn: 'Reports', route: '/reports', aliases: [],
    accent: '#0d9488', accentBright: '#5eead4', accentDeep: '#115e59', accentAlt: '#14b8a6',
    bgBase: '#031211', icon: 'BarChart3',
  },
  {
    id: 'courses', nameAr: 'الكورسات والكتب', nameEn: 'Courses & Books', route: '/academy', aliases: ['/books'],
    accent: '#b47806', accentBright: '#fde047', accentDeep: '#713f12', accentAlt: '#eab308',
    bgBase: '#120e03', icon: 'GraduationCap',
  },
  {
    id: 'control_plane', nameAr: 'إدارة العملاء والتراخيص', nameEn: 'Control Plane', route: '/control-plane', aliases: ['/control'],
    accent: '#c026d3', accentBright: '#f0abfc', accentDeep: '#701a75', accentAlt: '#d946ef',
    bgBase: '#120417', icon: 'ServerCog',
  },
  {
    id: 'sync_center', nameAr: 'المزامنة ووضع Offline', nameEn: 'Sync Center', route: '/sync', aliases: ['/sync-center'],
    accent: '#4d7c0f', accentBright: '#bef264', accentDeep: '#365314', accentAlt: '#84cc16',
    bgBase: '#0a1203', icon: 'RefreshCw',
  },
  {
    id: 'update_center', nameAr: 'مركز التحديثات', nameEn: 'Update Center', route: '/updates', aliases: ['/update-center'],
    accent: '#dc2626', accentBright: '#fca5a5', accentDeep: '#7f1d1d', accentAlt: '#ef4444',
    bgBase: '#150404', icon: 'DownloadCloud',
  },
  {
    id: 'settings', nameAr: 'التحكم المركزي', nameEn: 'Control & Settings', route: '/settings', aliases: ['/control-center'],
    accent: '#475569', accentBright: '#cbd5e1', accentDeep: '#1e293b', accentAlt: '#64748b',
    bgBase: '#080c14', icon: 'SlidersHorizontal',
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
    accent: '#0284c7', accentBright: '#7dd3fc', accentDeep: '#075985', accentAlt: '#0ea5e9',
    bgBase: '#030d17', icon: 'Droplets',
  },
  cosmetics: {
    id: 'cosmetics', nameAr: 'عالم مستحضرات التجميل', nameEn: 'Cosmetics', route: '/cosmetics', aliases: [],
    accent: '#7c3aed', accentBright: '#e9d5ff', accentDeep: '#4c1d95', accentAlt: '#a855f7',
    bgBase: '#0b0518', icon: 'Sparkles',
  },
  perfumes: {
    id: 'perfumes', nameAr: 'عالم العطور', nameEn: 'Perfumes', route: '/perfumes', aliases: [],
    accent: '#c2831a', accentBright: '#fde68a', accentDeep: '#784807', accentAlt: '#d99b26',
    bgBase: '#110c04', icon: 'FlaskConical',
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
