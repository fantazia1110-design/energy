'use client';
import Link from 'next/link';
import React from 'react';
/* ═══ shell المركزي — ملفات مدموجة في shell.tsx (بانر باسم كل ملف أصلي). ═══ */

import { AlertTriangle, ArrowDownRight, Award, Banknote, BarChart3, Beaker, Bell, BookOpen, Boxes, Calculator, Calendar, CheckCircle, CheckSquare, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Clock, CreditCard, DollarSign, Droplets, Eye, Factory, FileBarChart2, FileText, Filter, FlaskConical, GraduationCap, Home, Layers, LayoutDashboard, LayoutGrid, LogOut, type LucideIcon, Mail, Menu, Package, PackageCheck, Pencil, Phone, Plus, Receipt, RefreshCw, Search, Settings, ShoppingCart, Sparkles, Trash2, TrendingUp, Truck, UserRound, Users, Wallet, Warehouse, X, XCircle } from 'lucide-react';
import { useDesign } from '@/components/providers';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { SECTION_NAV_ITEMS, buildSectionNav } from '@/config/navigation';
import { PAGE_SETTINGS, type PageId } from '@/config/page-settings';
import { FALLBACK_SECTION_COLOR, MODULE_COLORS, SECTIONS, type SectionId, getSectionFromPathname, moduleCssVars, moduleKeyFromPathname, sectionColor, sectionCssVars, sectionModuleVars, sectionStyleVars } from '@/config/sections';
import { SECTION_TEMPLATES } from '@/config/templates';
import { useControl } from '@/design/control';
import { SBR_COLORS, SHELL_COLORS } from '@/design/palette/screens/core';
import { Button, ButtonLink, CardShell, CountText, EntityDetailsModal, ErrorState, FormCard, HeaderActionButton, HeaderImportExport, Img, MoneyAmount, NumberText, PageTabs, PercentText, resolve3DIcon, Icon3DGlyph, Select, Skeleton, SkeletonText, StatCard, StatRow, StatusBadge, TBody, TD, TH, THead, TR, Table, TextField, toDetailsData, useToast } from '@/design/primitives';
import { CONTROL_EVENT, ICON_3D, getSectionTheme, policyBool, sectionIdFromPathname } from '@/design/system';
import { getCsrfToken } from '@/lib/core';
import { detailSurface } from '@/lib/core';
import { currencySymbol, formatNumber as formatDisplayNumber, formatMoneyLean } from '@/lib/core';
import { downloadJson } from '@/lib/core';
import { type SectionInsights, useNavigationIntent, usePermissions, useSectionInsights } from '@/lib/hooks';
import { DEFAULT_NOTIFICATION_PREFS, NOTIFICATION_PREFS_KEY, type NotificationPrefs, normalizeNotificationPrefs } from '@/lib/core';
import { useNotificationColorMode } from '@/lib/core';
import { ROLE_LABELS } from '@/lib/core';
import { type LabUnit, type LearningTab, type TradeTab, calculateLabEstimate, convertLabQuantity, estimateIngredientQuantity, loadSectionDashboard, loadSectionLabMaterials, loadSectionLearning, loadSectionTrade, mapSectionFormula, mapSectionMaterial, mapSectionProduct, mapSectionProduction, mapSectionSupplier, parseLabNumber, productionCompletion } from '@/lib/section-loaders.mjs';
import { formatCurrency } from '@/lib/core';

/* ═════════ src/components/shell/AcademyBooksTabs.tsx (مدمج) ═════════ */
/** تبويبات «الكورسات والكتب»: صفحتين تحت مدخل واحد في القائمة، نفس المسارات القديمة. */
export function AcademyBooksTabs() {
  const pathname = usePathname() || '';
  const m = pathname.match(/^(.*?)\/(academy|books)(?:\/|$)/);
  const base = m ? m[1] : '';
  const current = m ? m[2] : 'academy';
  return (
    <PageTabs
      active={current}
      ariaLabel="الكورسات والكتب"
      tabs={[
        { key: 'academy', label: 'الكورسات', href: `${base}/academy`, icon: <GraduationCap size={18} /> },
        { key: 'books', label: 'الكتب الرقمية', href: `${base}/books`, icon: <BookOpen size={18} /> },
      ]}
    />
  );
}

/* ═════════ src/components/shell/colors.ts (مدمج) ═════════ */
/** نقل حرفي لـ pickOnColor من AppShell — مصدر واحد لاختيار لون النص فوق لون القسم. */

/** أقرب لون مقروء (أبيض/أسود) فوق لون القسم — تباين ≥4.5 دون حاجة لخبرة لونية */
export function pickOnColor(hex: string | undefined): string {
  if (!hex) return SHELL_COLORS.white;
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return SHELL_COLORS.white;
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.45 ? SHELL_COLORS.slate900 : SHELL_COLORS.white;
}

/* ═════════ src/components/shell/Brand.tsx (مدمج) ═════════ */
/**
 * الشعار الموحّد للسايدبارات الثلاثة.
 * البنية واحدة (هيدر → مارك → عنوان/عنوان فرعي)، وكل ما يختلف بين
 * السايدبارات يُمرَّر كـ props حتى يبقى الـDOM والأنماط كما هي حرفيًا.
 */
export interface BrandProps {
  /** className للحاوية الخارجية (.sidebar-header في الحالات الثلاث) */
  headerClassName?: string;
  headerStyle?: React.CSSProperties;
  /** غيابه يعني <div> بدل <Link> — حالة TemplatesSidebar */
  href?: string;
  linkClassName?: string;
  markClassName?: string;
  markStyle?: React.CSSProperties;
  mark: React.ReactNode;
  /** SectionSidebar يخفي النص أثناء الطي */
  showCopy?: boolean;
  copyClassName?: string;
  titleClassName?: string;
  subtitleClassName?: string;
  /** لغة عنوان/العنوان الفرعي — يُمرَّر 'en' أو 'fr' للنصوص الإنجليزية/الفرنسية */
  lang?: string;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  /** محتوى إضافي بعد الشعار داخل الهيدر (شارة القسم في SectionSidebar) */
  children?: React.ReactNode;
}

export function Brand({
  headerClassName = 'sidebar-header',
  headerStyle,
  href,
  linkClassName,
  markClassName,
  markStyle,
  mark,
  showCopy = true,
  copyClassName,
  titleClassName,
  subtitleClassName,
  lang,
  title = 'BRAVO',
  subtitle = 'Formula & Factory',
  children,
}: BrandProps) {
  const brand = (
    <>
      <div className={markClassName} style={markStyle}>{mark}</div>
      {showCopy && (
        <div className={copyClassName}>
          <h1 className={titleClassName} lang={lang}>{title}</h1>
          {subtitle && <p className={subtitleClassName} lang={lang}>{subtitle}</p>}
          <p style={{ fontSize: 10, opacity: 0.6, margin: 0, lineHeight: 1.3 }} lang="ar">نسخة 28-12-2026 — جولة ٦٣</p>
        </div>
      )}
    </>
  );

  return (
    <div className={headerClassName} style={headerStyle}>
      {href ? (
        <Link href={href} className={linkClassName}>{brand}</Link>
      ) : (
        <div className={linkClassName}>{brand}</div>
      )}
      {children}
    </div>
  );
}

/* ═════════ src/components/shell/MobileSidebarToggle.tsx (مدمج) ═════════ */
export interface MobileSidebarToggleProps {
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  className?: string;
  labels?: { open: string; close: string };
}

/** زر فتح القائمة + الخلفية المعتمة — كان مكررًا في Sidebar وSectionSidebar. */
export function MobileSidebarToggle({
  isOpen,
  onToggle,
  onClose,
  className = 'sidebar-toggle',
  labels = { open: 'فتح القائمة', close: 'إغلاق القائمة' },
}: MobileSidebarToggleProps) {
  return (
    <>
      <Button
        bare
        className={className}
        onClick={onToggle}
        ariaLabel={isOpen ? labels.close : labels.open}
        ariaExpanded={isOpen}
      >
        {isOpen ? <X size={24} /> : <Menu size={24} />}
      </Button>
      {isOpen && <div className="sidebar-overlay" onClick={onClose} />}
    </>
  );
}

/* ═════════ src/components/shell/SidebarCollapseButton.tsx (مدمج) ═════════ */
export interface SidebarCollapseLabels {
  /** aria-label في حالة الطي */
  expand: string;
  /** aria-label في حالة التوسيع */
  collapse: string;
  /** النص الظاهر في حالة التوسيع */
  visible?: string;
}

export interface SidebarCollapseButtonProps {
  collapsed: boolean;
  onToggle: () => void;
  /** يُمرَّر كما هو (يحتوي على is-collapsed وصنافات كل سايدبار) */
  className?: string;
  /** يُمرَّر كما هو — ألوان كل سايدبار خاصة به */
  style?: React.CSSProperties;
  labels: SidebarCollapseLabels;
  /** 17 للسايدبار العام/التمبليت، 18 لسايدبار الأقسام */
  iconSize?: number;
  /** وجوده يلفّ السهم في <span> (سايدبار الأقسام) */
  iconClassName?: string;
  /** صنف النص الظاهر حين يُلفّ في span (سايدبار الأقسام) */
  labelClassName?: string;
  /** حاوية اختيارية حول الزر (سايدبار الأقسام) */
  wrapperClassName?: string;
  wrapperStyle?: React.CSSProperties;
}

/** زر الطي/القفل الموحّد للسايدبارات الثلاثة — بلا تغيير في الـDOM أو الأنماط. */
export function SidebarCollapseButton({
  collapsed,
  onToggle,
  className,
  style,
  labels,
  iconSize = 17,
  iconClassName,
  labelClassName,
  wrapperClassName,
  wrapperStyle,
}: SidebarCollapseButtonProps) {
  const chevron = collapsed
    ? <ChevronLeft size={iconSize} strokeWidth={3} />
    : <ChevronRight size={iconSize} strokeWidth={3} />;

  const button = (
    <Button
      bare
      onClick={onToggle}
      ariaLabel={collapsed ? labels.expand : labels.collapse}
      className={className}
      style={style}
    >
      {iconClassName ? <span className={iconClassName}>{chevron}</span> : chevron}
      {!collapsed && labels.visible !== undefined && (
        labelClassName
          ? <span className={labelClassName}>{labels.visible}</span>
          : <span>{labels.visible}</span>
      )}
    </Button>
  );

  if (wrapperClassName || wrapperStyle) {
    return <div className={wrapperClassName} style={wrapperStyle}>{button}</div>;
  }
  return button;
}

/* ═════════ src/components/shell/SidebarLogoutButton.tsx (مدمج) ═════════ */
export interface SidebarLogoutButtonProps {
  collapsed: boolean;
  /** يُمرَّر كما هو: "nav-item nav-logout w-full dsr-chip" */
  className?: string;
  /** يُمرَّر كما هو — متغيرات اللون خاصة بكل سايدبار */
  style?: React.CSSProperties;
  type?: 'button' | 'submit' | 'reset';
  /** التمبليت يستخدم أيقونة بلا strokeWidth */
  icon?: React.ReactNode;
  /** التمبليت لا يلفّ الأيقونة في span */
  wrappedIcon?: boolean;
  iconWrapperClassName?: string;
  iconWrapperStyle?: React.CSSProperties;
  label?: React.ReactNode;
  labelClassName?: string;
}

/** زر تسجيل الخروج الموحّد في السايدبار — نفس الـclassNames والأنماط. */
export function SidebarLogoutButton({
  collapsed,
  className = 'nav-item nav-logout w-full dsr-chip',
  style,
  type,
  icon = <LogOut size={20} strokeWidth={2.4} />,
  wrappedIcon = true,
  iconWrapperClassName = 'nav-item-icon nav-logout-icon',
  iconWrapperStyle,
  label = 'تسجيل الخروج',
  labelClassName = 'font-bold',
}: SidebarLogoutButtonProps) {
  const router = useRouter();
  const toast = useToast();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      const csrf = await getCsrfToken();
      if (!csrf) {
        toast.error('تعذر تسجيل الخروج', 'تعذر الحصول على رمز التحقق — حاول مرة أخرى');
        return;
      }
      const res = await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'x-csrf-token': csrf },
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null) as { error?: string } | null;
        toast.error('تعذر تسجيل الخروج', json?.error || 'حدث خطأ أثناء تسجيل الخروج');
        return;
      }
      router.replace('/');
      router.refresh();
    } catch {
      toast.error('تعذر تسجيل الخروج', 'تعذر الاتصال بالخادم');
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <Button bare type={type} className={className} style={style} onClick={handleLogout} disabled={loggingOut}
      ariaLabel={typeof label === 'string' ? label : 'تسجيل الخروج'}>
      {wrappedIcon
        ? <span className={iconWrapperClassName} style={iconWrapperStyle}>{icon}</span>
        : icon}
      {!collapsed && <span className={labelClassName}>{label}</span>}
    </Button>
  );
}

/* ═════════ src/components/shell/Sidebar.tsx (مدمج) ═════════ */
interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  color: string;
}

const navItems: NavItem[] = [
  { label: 'المنظفات', href: '/detergents', icon: <Droplets size={20} />, color: 'text-[color:var(--c-blue-500)]' },
];

export function Sidebar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const section = getSectionFromPathname(pathname);
  const pricingTheme = pathname.includes('/formula-lab') ? MODULE_COLORS['formula-lab'] : null;
  const secColor = section?.color || pricingTheme?.main || SBR_COLORS.violet600;
  const secColorLight = section?.colorLight || pricingTheme?.light || SBR_COLORS.violet500;

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  };

  return (
    <>
      {/* زر فتح القائمة للموبايل — داخل ارتفاع الشريط العلوي حتى لا يتداخل معه */}
      <MobileSidebarToggle
        isOpen={isOpen}
        onToggle={() => setIsOpen(!isOpen)}
        onClose={() => setIsOpen(false)}
      />

      {/* القائمة الجانبية */}
      <aside
        className={`sidebar ${isOpen ? 'open' : ''} ${collapsed ? 'collapsed' : ''} sbr-auto-1`}
        
       style={{ ['--sbr-dyn-1' as string]: isOpen ? 'translateX(0)' : undefined, ['--section-color' as string]: secColor, ['--section-color-light' as string]: secColorLight, ['--section-color-border' as string]: secColor + '26' }}>
        {/* الشعار */}
        <Brand
          linkClassName="flex items-center gap-3"
          markClassName="w-12 h-12 dsr-control bg-white/20 flex items-center justify-center backdrop-blur"
          mark={<Beaker className="text-white" size={28} />}
          titleClassName="text-xl font-extrabold text-white"
          subtitleClassName="text-xs text-white/80 font-semibold"
          lang="en"
        />

        <SidebarCollapseButton
          collapsed={collapsed}
          onToggle={() => setCollapsed(!collapsed)}
          className={`nav-collapse ${collapsed ? 'is-collapsed' : ''} sbr-auto-2`}
          
          labels={{ expand: 'توسيع القائمة', collapse: 'طي القائمة', visible: 'قفل' }}
          wrapperStyle={{ padding: '0.6rem 0.85rem', display: 'flex', justifyContent: collapsed ? 'center' : 'flex-end' }}
         style={{ ['--sbr-dyn-2' as string]: collapsed ? 'var(--sdb-white-60)' : `linear-gradient(135deg, var(--sdb-white-92), ${secColor}10)`, ['--sbr-dyn-3' as string]: `var(--px-1-5) solid ${secColor}33`, ['--sbr-dyn-4' as string]: secColor, ['--sbr-dyn-5' as string]: collapsed ? '0 var(--rem-0-65)' : '0 var(--rem-1-05) 0 var(--rem-0-8)' }} />

        {/* القائمة */}
        <nav className="sidebar-nav">
          {navItems.map((item, index) => (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-item ${isActive(item.href) ? 'active' : ''} sbr-auto-3`}
              data-nav-key={item.href === '/formula-lab' ? 'formula-lab' : undefined}
              onClick={() => setIsOpen(false)}
              
              title={collapsed ? item.label : undefined}
             style={{ ['--sbr-dyn-6' as string]: collapsed ? 'center' : 'flex-start', ['--sbr-dyn-7' as string]: collapsed ? 'var(--rem-0-85)' : 'var(--rem-0-8) var(--rem-1)', ['--sbr-dyn-8' as string]: collapsed ? '0' : 'var(--rem-0-9)', ['--sbr-dyn-9' as string]: collapsed ? undefined : 'var(--rem-0-92)' }}>
              <span
                className={`nav-item-icon ${isActive(item.href) ? 'text-[var(--primary)]' : item.color} sbr-auto-4`}
                
               style={{ ['--sbr-dyn-10' as string]: collapsed ? '0' : undefined }}>
                {item.icon}
              </span>
              {!collapsed && <span>{item.label}</span>}
            </Link>
          ))}
        </nav>

        {/* تسجيل الخروج — زر الوضع الليلي أصبح في الشريط العلوي */}
        <div className="sidebar-footer">
          <SidebarLogoutButton
            collapsed={collapsed}
            
            iconWrapperStyle={{ display: 'inline-flex', flexShrink: 0, ['--nav-c' as string]: 'var(--sdb-red-600)' }}
           className="sbr-auto-5" style={{ ['--sbr-dyn-6' as string]: collapsed ? 'center' : 'flex-start', ['--sbr-dyn-11' as string]: collapsed ? 'var(--rem-0-9)' : 'var(--rem-0-85) var(--rem-1-1)', ['--sbr-dyn-12' as string]: collapsed ? '0' : 'var(--rem-1)', ['--sbr-dyn-13' as string]: 'var(--sdb-red-600)', ['--sbr-dyn-14' as string]: 'var(--px-2) solid var(--sdb-red-200)', ['--sbr-dyn-15' as string]: 'var(--sdb-white-95)' }} />
        </div>
      </aside>
    </>
  );
}

/* ═════════ src/components/shell/SectionSidebar.tsx (مدمج) ═════════ */
/**
 * القائمة الجانبية الموحدة للأقسام الثلاثة
 * - موحدة: تعريف واحد (src/config/navigation.ts) يحكم العناصر والترتيب والألوان في كل الأقسام
 * - منفصلة: كل قسم يستعرض روابطه الخاصة فقط داخل نطاقه (/detergents/raw-materials ... إلخ)
 * - نزلة: كل عنصر له قائمة نزلة تحته، لو فيه عناصر فرعية ليه
 */
export function SectionSidebar({ sectionId }: { sectionId: SectionId }) {
  const pathname = usePathname();
  const router = useRouter();
  const navigationIntent = useNavigationIntent();
  const searchParams = useSearchParams();
  const [isOpen, setIsOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  /* «طي القائمة الجانبية» من التحكم المركزي — يتزامن مع أي تغيير هناك،
     ولا يلمس الحالة اليدوية للمستخدم إلا لما قيمة المحرك تتغيّر فعلًا. */
  const appliedCollapsed = useRef<boolean | null>(null);
  useEffect(() => {
    const sync = () => {
      const next = policyBool('layout', 'sidebarCollapsed', false);
      if (appliedCollapsed.current === next) return;
      appliedCollapsed.current = next;
      setCollapsed(next);
    };
    const timer = window.setTimeout(sync, 0);
    window.addEventListener(CONTROL_EVENT, sync);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(CONTROL_EVENT, sync);
    };
  }, []);
  /** العناصر المفتوحة نزولها — والمفتوح تلقائياً لو فيه وجه نشط جواه */
  const [openKeys, setOpenKeys] = useState<Record<string, boolean>>({});

  const section = SECTIONS[sectionId];
  const { canOpen } = usePermissions();
  /** الوضع المحاسبي: عنصر «الحسابات» بيظهر بس في الوضع المحاسبي — الافتراضي مبسط */
  const [accountingMode, setAccountingMode] = useState<'simple' | 'full'>('simple');
  useEffect(() => {
    let alive = true;
    fetch('/api/settings?key=accounting_mode', { cache: 'no-store' })
      .then((r) => r.json())
      .then((j: { values?: Record<string, unknown> }) => {
        if (alive) setAccountingMode(j?.values?.accounting_mode === 'full' ? 'full' : 'simple');
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  const navItems = buildSectionNav(sectionId)
    .filter((i) => canOpen(i.href))
    .filter((i) => accountingMode === 'full' || i.key !== 'accounting');
  const sectionIconCount = navItems.filter((i) => i.scope === 'section').length;
  const SectionIcon = section.icon;

  /** العنوان الحالي كامل بالمسار والاستعلام — عشان الوجوه اللي فيها ?view= تتظبط */
  const here = searchParams?.get('view') ? `${pathname}?view=${searchParams.get('view')}` : pathname;

  const isActive = (href: string) => {
    if (href === section.basePath) return pathname === href;
    if (pathname === href) return true;
    // نشِط إذا كنا داخل صفحة فرعية من نفس النطاق (مثال: /detergents/raw-materials/new)
    const rest = pathname.startsWith(href + '/') ? pathname.slice(href.length) : null;
    if (!rest) return false;
    // لا يسرق تنشيط العنصر من عنصر آخر أقصر مساراً (/formulas مقابل /formula-lab)
    const siblings = navItems.map((i) => i.href);
    return !siblings.some((other) => other !== href && other.startsWith(href) && rest.startsWith(other.slice(href.length)));
  };

  /** مطابقة دقيقة للوجوه الفرعية — بتشمل ?view= */
  const isSubActive = (href: string) => here === href;

  const toggleKey = (key: string) => setOpenKeys((v) => ({ ...v, [key]: !v[key] }));
  const seenNavGroups = new Set<string>();

  return (
    <>
      {/* زر فتح القائمة للموبايل */}
      <MobileSidebarToggle
        isOpen={isOpen}
        onToggle={() => setIsOpen(!isOpen)}
        onClose={() => setIsOpen(false)}
      />

      <aside
        className={`sidebar ${isOpen ? 'open' : ''} ${collapsed ? 'collapsed' : ''} ssb-auto-1`}
        
       style={{ ['--ssb-dyn-1' as string]: isOpen ? 'translateX(0)' : undefined, ['--ssb-dyn-2' as string]: collapsed ? 'var(--px-72)' : undefined, ['--section-color' as string]: section.color, ['--section-color-light' as string]: section.colorLight, ['--section-color-border' as string]: section.color + '26' }}>
        {/* الهيدر: الشعار وشارة القسم */}
        <Brand
          linkClassName="sidebar-brand"
          markClassName="sidebar-brand-mark"
          markStyle={{ flexShrink: 0 }}
          mark={<Beaker className="text-white" size={28} />}
          showCopy={!collapsed}
          copyClassName="sidebar-brand-copy"
          titleClassName="sidebar-brand-name"
          subtitleClassName="sidebar-brand-subtitle"
          lang="en"
          subtitle="Formula & Factory"
        >
          {!collapsed && (
            <div
              key={section.id}
              className="sidebar-section-badge"
            >
              <SectionIcon size={16} />
              <span>قسم {section.name}</span>
            </div>
          )}
        </Brand>

        {/* زر الطي — سهم بلون القسم */}
        <SidebarCollapseButton
          collapsed={collapsed}
          onToggle={() => setCollapsed(!collapsed)}
          className={`sidebar-collapse ${collapsed ? 'is-collapsed' : ''}`}
          labels={{ expand: 'توسيع القائمة', collapse: 'طي القائمة', visible: 'طي القائمة' }}
          iconSize={18}
          iconClassName="sidebar-collapse-icon"
          labelClassName="sidebar-collapse-label"
          wrapperClassName="sidebar-collapse-wrap"
          wrapperStyle={{ padding: '0.85rem 0.85rem 0.35rem', display: 'flex', justifyContent: collapsed ? 'center' : 'stretch' }}
        />

        {/* الصفحة الرئيسية ولوحة التحكم — جزء من نفس قائمة الأقسام */}
        <nav className="sidebar-nav" aria-label={`أقسام ${section.name}`}>
          {!collapsed && <div className="nav-group-heading" aria-hidden="true"><span>الوصول السريع</span></div>}
          <div className="nav-row-pair ssb-auto-2"  style={{ ['--ssb-dyn-3' as string]: collapsed ? 0 : 2 }}>
            <Button
              bare
              type="button"
              className={`nav-item nav-flat w-full dsr-chip ${pathname === '/' ? 'active' : ''} ssb-auto-3`}
              onClick={() => { setIsOpen(false); router.push('/'); }}
              {...navigationIntent('/')}
              title={collapsed ? 'الصفحة الرئيسية' : undefined}
             style={{ ['--ssb-dyn-4' as string]: collapsed ? 'center' : 'flex-start', ['--ssb-dyn-5' as string]: collapsed ? 'var(--rem-0-85)' : 'var(--rem-0-8) var(--rem-1)', ['--ssb-dyn-6' as string]: collapsed ? '0' : 'var(--rem-0-9)', ['--ssb-dyn-7' as string]: collapsed ? undefined : 'var(--rem-0-92)' }}>
              <span className={`nav-item-icon text-[color:var(--c-slate-600)] ssb-auto-4`}  style={{ ['--ssb-dyn-8' as string]: collapsed ? '0' : undefined }}><Home size={18} /></span>
              {!collapsed && <span className="w-full">الصفحة الرئيسية</span>}
            </Button>
          </div>
          <div className="nav-row-pair ssb-auto-2"  style={{ ['--ssb-dyn-3' as string]: collapsed ? 0 : 2 }}>
            <Button
              bare
              type="button"
              className={`nav-item nav-flat w-full dsr-chip ${isActive(section.basePath) ? 'active' : ''} ssb-auto-3`}
              onClick={() => { setIsOpen(false); router.push(section.basePath); }}
              {...navigationIntent(section.basePath)}
              title={collapsed ? `لوحة تحكم ${section.name}` : undefined}
             style={{ ['--ssb-dyn-4' as string]: collapsed ? 'center' : 'flex-start', ['--ssb-dyn-5' as string]: collapsed ? 'var(--rem-0-85)' : 'var(--rem-0-8) var(--rem-1)', ['--ssb-dyn-6' as string]: collapsed ? '0' : 'var(--rem-0-9)', ['--ssb-dyn-7' as string]: collapsed ? undefined : 'var(--rem-0-92)' }}>
              <span className={`nav-item-icon ssb-auto-5`}  style={{ ['--ssb-dyn-9' as string]: section.color, ['--ssb-dyn-8' as string]: collapsed ? '0' : undefined }}><LayoutDashboard size={18} /></span>
              {!collapsed && <span className="w-full">لوحة التحكم</span>}
            </Button>
          </div>
          {navItems.map((item, index) => {
            const Icon = item.icon;
            const kids = item.children ?? [];
            const hasKids = kids.length > 0;
            const kidActive = hasKids && kids.some((c) => isSubActive(c.href));
            const active = isActive(item.href) || kidActive || (item.key === 'academy' && pathname.startsWith(`${section.basePath}/books`));
            const open = hasKids && !collapsed && (openKeys[item.key] ?? Boolean(kidActive));
            const showGroupHeading = Boolean(item.group && !collapsed && !seenNavGroups.has(item.group));
            if (item.group) seenNavGroups.add(item.group);
            return (
              <React.Fragment key={item.key}>
                {showGroupHeading && (
                  <div className="nav-group-heading" aria-hidden="true"><span>{item.group}</span></div>
                )}
                {/* العنصر + زر النزلة جنبه */}
                <div className="nav-row-pair ssb-auto-2"  style={{ ['--ssb-dyn-3' as string]: collapsed ? 0 : 2 }}>
                  <Link
                    href={item.href}
                    {...navigationIntent(item.href)}
                    className={`nav-item ${active ? 'active' : ''}`}
                    onClick={() => setIsOpen(false)}
                    style={{
                      justifyContent: collapsed ? 'center' : 'flex-start',
                      padding: collapsed ? 'var(--rem-0-85)' : 'var(--rem-0-8) var(--rem-1)',
                      gap: collapsed ? '0' : 'var(--rem-0-9)',
                      fontSize: collapsed ? undefined : 'var(--rem-0-92)',
                      opacity: item.scope === 'global' && !collapsed ? 0.92 : undefined,
                      flex: hasKids && !collapsed ? '1 1 auto' : undefined,
                      minWidth: 0,
                      /* لون الوحدة: تُقرأ منه حدود العنصر وأيقونته
                         وخلفيته عند الوقوف. colorClass في navigation.ts
                         يعطي لون الأيقونة، وهذا يعطي لون العنصر كله. */
                      ['--nav-c' as string]: MODULE_COLORS[item.module]?.main,
                    }}
                    title={collapsed ? item.label : undefined}
                  >
                    <span
                      className={`nav-item-icon ${active ? 'text-[var(--primary)]' : item.colorClass} ssb-auto-4`}
                      
                     style={{ ['--ssb-dyn-8' as string]: collapsed ? '0' : undefined }}>
                      <Icon size={20} />
                    </span>
                    {!collapsed && <span className="w-full">{item.label}</span>}
                  </Link>

                  {/* زر النزلة — جزء من العنصر مش مربع طائر جنبه */}
                  {hasKids && !collapsed && (
                    <Button
                      bare
                      type="button"
                      onClick={() => toggleKey(item.key)}
                      ariaExpanded={open}
                      ariaLabel={open ? `طي قائمة ${item.label}` : `إظهار قائمة ${item.label}`}
                      title={open ? `طي قائمة ${item.label}` : `إظهار قائمة ${item.label}`}
                      className={`nav-caret ${open ? 'is-open' : ''} ${active ? 'on-active' : ''}`}
                    >
                      <ChevronDown
                        size={18}
                        strokeWidth={2.8}
                        className="nav-caret-icon"
                      />
                    </Button>
                  )}
                </div>

                {/* القائمة النزلة */}
                {open && hasKids && (
                  <div
                    className="nav-sub ssb-auto-6"
                    
                   style={{ ['--ssb-dyn-12' as string]: 'var(--px-2) solid var(--section-color-border)', ['--ssb-dyn-13' as string]: 'navSubIn var(--ds-t-0p2) var(--ds-ease-default) both' }}>
                    {kids.map((c) => {
                      const CIcon = c.icon ?? ChevronRight;
                      const cActive = isSubActive(c.href);
                      return (
                        <Link
                          key={c.key}
                          href={c.href}
                          {...navigationIntent(c.href)}
                          onClick={() => setIsOpen(false)}
                          title={c.label}
                          className={`nav-sub-item ${cActive ? 'active' : ''} ssb-auto-7`}
                          
                        >
                          <span  className="ssb-auto-8">
                            <CIcon size={15} strokeWidth={2.6} />
                          </span>
                          <span  className="ssb-auto-9">
                            {c.label}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </React.Fragment>
            );
          })}
          {!collapsed && <div className="nav-group-heading" aria-hidden="true"><span>إنهاء الجلسة</span></div>}
          <div className="nav-row-pair ssb-auto-2"  style={{ ['--ssb-dyn-3' as string]: collapsed ? 0 : 2 }}>
            <SidebarLogoutButton
              collapsed={collapsed}
              type="button"
              
              iconWrapperStyle={{
                margin: collapsed ? '0' : undefined,
                display: 'inline-flex',
                flexShrink: 0,
                ['--nav-c' as string]: 'var(--ssb-red-600)',
              }}
             className="ssb-auto-10" style={{ ['--ssb-dyn-4' as string]: collapsed ? 'center' : 'flex-start', ['--ssb-dyn-14' as string]: collapsed ? 'var(--rem-0-9)' : 'var(--rem-0-85) var(--rem-1-1)', ['--ssb-dyn-15' as string]: collapsed ? '0' : 'var(--rem-1)' }} />
          </div>
        </nav>
      </aside>

      <style>{`
        /* هندسة القائمة الجانبية وهامش المحتوى مصدرهما الوحيد:
           src/app/responsive-system.css — لا تُضاف قواعد margin هنا. */
        @keyframes navSubIn {
          from { opacity: 0; transform: translateY(-4px); }
          to { opacity: 1; transform: none; }
        }
      `}</style>
    </>
  );
}

/* ═════════ src/components/shell/ScrollButtons.tsx (مدمج) ═════════ */
/**
 * أزرار طلوع/نزول ذكية تظهر في كل الصفحات:
 * - زر "نزول لأسفل" يختفي في أسفل الصفحة.
 * - زر "طلوع لأعلى" يختفي في أعلى الصفحة.
 * تلتقط حاوية التمرير الفعلية (نافذة أو عنصر داخلي) وتستمع لحدث التمرير.
 */
export function ScrollButtons() {
  const [atTop, setAtTop] = useState(true);
  const [atBottom, setAtBottom] = useState(false);
  const [scrollable, setScrollable] = useState(true);

  // النافذة/الحاوية بتتحدد مرة ويتم تخزينها — كان كل حدث تمرير بيعمل
  // querySelectorAll + قراءة scrollHeight (forced reflow) في كل فريم.
  const cached = useRef<{ el: HTMLElement; win: boolean } | null>(null);
  const raf = useRef(0);
  const fabRef = useRef<HTMLDivElement>(null);

  const getScroller = useCallback((): { el: HTMLElement; win: boolean } => {
    if (cached.current) return cached.current;
    const scrollEl = document.scrollingElement || document.documentElement;
    const max = scrollEl.scrollHeight - scrollEl.clientHeight;
    let result: { el: HTMLElement; win: boolean };
    if (max > 0) {
      result = { el: scrollEl as HTMLElement, win: true };
    } else {
      // البحث عن حاوية تمرير داخلية قابلة للتمرير
      const inner = Array.from(
        document.querySelectorAll<HTMLElement>(
          '.main-content, .overflow-auto, .overflow-y-auto, [data-scroll]'
        )
      ).find((n) => n.scrollHeight > n.clientHeight + 1);
      result = inner
        ? { el: inner, win: false }
        : { el: scrollEl as HTMLElement, win: true };
    }
    cached.current = result;
    return result;
  }, []);

  // حدث التمرير بييجي عشرات المرات في الثانية — نجمع القراءات في فريم واحد
  const update = useCallback(() => {
    if (raf.current) return;
    raf.current = requestAnimationFrame(() => {
      raf.current = 0;
      const { el } = getScroller();
      const max = el.scrollHeight - el.clientHeight;
      const st = el.scrollTop ?? 0;
      setScrollable(max > 0);
      setAtTop(st <= 40);
      setAtBottom(st >= max - 40);
    });
  }, [getScroller]);

  useEffect(() => {
    const invalidate = () => {
      cached.current = null;
      update();
    };
    Promise.resolve().then(update);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', invalidate, { passive: true });
    const { el, win } = getScroller();
    if (!win) el.addEventListener('scroll', update, { passive: true });
    // إبطال الكاش عند تغيّر أبعاد الصفحة (نمو محتوى/طي قائمة) بـ ResizeObserver
    // بدل polling كل ٦٠٠ms كان يقرأ التخطيط باستمرار ويسبب تكتكة — جولة ٦٠
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => { cached.current = null; update(); }) : null;
    if (ro) {
      ro.observe(document.documentElement);
      if (document.body) ro.observe(document.body);
    }
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', invalidate);
      if (!win) el.removeEventListener('scroll', update);
      ro?.disconnect();
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [update, getScroller]);

  // زر القائمة العائم يجلس فوق عمود الأزرار مباشرة — نعلن المسافة الفعلية من
  // أسفل الشاشة إلى أعلى العمود (تتغيّر مع عدد الأزرار ومع المقاس: 12px على
  // الهاتف و96px على اللوح) بدل رقم ثابت يتداخل معه.
  useEffect(() => {
    const publish = () => {
      const rect = fabRef.current?.getBoundingClientRect();
      const space = rect ? Math.max(0, window.innerHeight - rect.top) : 0;
      document.documentElement.style.setProperty('--rs-scroll-fab-space', `${space}px`);
    };
    const id = requestAnimationFrame(publish);
    window.addEventListener('resize', publish);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener('resize', publish);
      document.documentElement.style.removeProperty('--rs-scroll-fab-space');
    };
  }, [atTop, atBottom, scrollable]);

  const go = (dir: 'top' | 'bottom') => {
    const { el, win } = getScroller();
    if (!win) {
      el.scrollTo({ top: dir === 'top' ? 0 : el.scrollHeight, behavior: 'smooth' });
    } else {
      const max = el.scrollHeight - el.clientHeight;
      (window as Window & { scrollTo: (o: ScrollToOptions) => void }).scrollTo({
        top: dir === 'top' ? 0 : max,
        behavior: 'smooth',
      });
    }
  };

  if (!scrollable || (atTop && atBottom)) return null;

  return (
    <div ref={fabRef} className="bravo-scroll-fab fixed bottom-24 left-4 z-[9999] flex flex-col items-center gap-3">
      {!atTop && (
        <Button
          bare
          type="button"
          ariaLabel="طلوع لأعلى الصفحة"
          title="طلوع لأعلى الصفحة"
          onClick={() => go('top')}
          className="group grid h-14 w-14 place-items-center dsr-pill border-2 border-violet-300/60 bg-gradient-to-br from-violet-500 to-purple-700 text-white sb-av-1 transition-all duration-300 hover:scale-110 hover:border-[color:var(--c-violet-200)] sb-av-2 active:scale-95 animate-scale-in"
        >
          <ChevronUp className="h-7 w-7 transition-transform duration-300 group-hover:-translate-y-0.5" />
        </Button>
      )}
      {!atBottom && (
        <Button
          bare
          type="button"
          ariaLabel="نزول لأسفل الصفحة"
          title="نزول لأسفل الصفحة"
          onClick={() => go('bottom')}
          className="group grid h-14 w-14 place-items-center dsr-pill border-2 border-emerald-300/60 bg-gradient-to-br from-emerald-400 to-teal-600 text-white sb-av-3 transition-all duration-300 hover:scale-110 hover:border-[color:var(--c-emerald-200)] sb-av-4 active:scale-95 animate-scale-in"
        >
          <ChevronDown className="h-7 w-7 transition-transform duration-300 group-hover:translate-y-0.5" />
        </Button>
      )}
    </div>
  );
}

/* ═════════ src/components/shell/SmoothScroll.tsx (مدمج) ═════════ */
/**
 * Native browser scrolling is intentional: intercepting wheel events and
 * animating scrollTop every frame caused visible desktop lag on long pages.
 * Kept as a component so existing shell imports remain stable.
 */
export function SmoothScroll() {
  return null;
}

/* ═════════ src/components/shell/BottomNavItems.tsx (مدمج) ═════════ */
export interface BottomNavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  match: string;
  color?: string;
}

/** اختصارات التشغيل بنفس مسارات وأيقونات القائمة الجانبية. */
export function buildBottomNavItems(base: string): BottomNavItem[] {
  const shortcuts = [
    { key: 'formulas', label: 'التركيبات' },
    { key: 'inventory', label: 'المخزن' },
    { key: 'pos', label: 'الكاشير' },
  ];
  return [
    { label: 'الرئيسية', href: base, icon: <Home size={22} />, match: base },
    ...shortcuts.flatMap(({ key, label }) => {
      const item = SECTION_NAV_ITEMS.find((entry) => entry.key === key);
      if (!item) return [];
      const Icon = item.icon;
      const href = `${base}${item.path}`;
      return [{ label, href, match: href, icon: <Icon size={22} />, color: MODULE_COLORS[item.module]?.main }];
    }),
  ];
}

/** منطق التنشيط نفسه المستخدم في BottomNav — دون تغيير في السلوك. */
export function isBottomNavItemActive(match: string, pathname: string): boolean {
  if (match === '/' || /^\/detergents$/.test(match)) return pathname === match;
  return pathname === match || pathname.startsWith(`${match}/`);
}

/* ═════════ src/components/shell/BottomNav.tsx (مدمج) ═════════ */
/**
 * BottomNav — تنقّل سفلي للهواتف فقط (max-width: 767px عبر CSS).
 * روابط موجودة فعليًا فقط — لا مسارات وهمية ولا تغيير صلاحيات.
 * زر "القائمة" يفتح نفس Drawer الجانبي الموجود (يُفعّل زر .sidebar-toggle).
 */
export function BottomNav() {
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const root = document.documentElement;
    const measure = () => root.style.setProperty('--bottom-nav-occupied-height', `${Math.ceil(nav.getBoundingClientRect().height)}px`);
    const observer = new ResizeObserver(measure);
    observer.observe(nav);
    measure();
    return () => { observer.disconnect(); root.style.removeProperty('--bottom-nav-occupied-height'); };
  }, []);
  const pathname = usePathname();
  const section = getSectionFromPathname(pathname);

  const { canOpen } = usePermissions();
  const items = buildBottomNavItems(section?.basePath || '/detergents').filter((item) => canOpen(item.href));

  const isActive = (href: string) => isBottomNavItemActive(href, pathname);

  const openDrawer = () => {
    const toggle = document.querySelector<HTMLButtonElement>('.sidebar-toggle');
    if (toggle) toggle.click();
  };

  return (
    <nav ref={navRef} className="bottom-nav" aria-label="التنقل السريع" style={{ '--section-color': section?.color || 'var(--primary)' } as React.CSSProperties}>
      {items.map((item) => (
        <Link
          key={item.label}
          href={item.href}
          style={{ '--nav-c': item.color } as React.CSSProperties}
          className={isActive(item.match) ? 'active' : undefined}
          aria-current={isActive(item.match) ? 'page' : undefined}
        >
          <span className="bottom-nav-icon" aria-hidden="true">{item.icon}</span>
          <span className="bottom-nav-label">{item.label}</span>
        </Link>
      ))}
      <Button bare type="button" onClick={openDrawer} ariaLabel="فتح القائمة الكاملة">
        <span className="bottom-nav-icon" aria-hidden="true"><Menu size={22} /></span>
        <span className="bottom-nav-label">القائمة</span>
      </Button>
    </nav>
  );
}

/* ═════════ src/components/shell/TemplatesSidebar.tsx (مدمج) ═════════ */
/**
 * القائمة الجانبية في صفحة «معرض القوالب» — مبدّل أقسام البرنامج.
 *
 * نفس مكان وشكل القائمة الأساسية في البرنامج (BRAVO + قفل + footer)،
 * بس محتواها أقسام البرنامج الـ17 عشان تشوف تمبلت كل قسم.
 */
export function TemplatesSidebar() {
  const router = useRouter();
  const params = useSearchParams();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  /* نفس درج القوائم الأخرى: لازم زر فتح على ≤1024px وإلا تبقى القائمة مخفية بلا سبيل لفتحها */
  const [isOpen, setIsOpen] = useState(false);

  const active = params.get('section') || SECTION_TEMPLATES[0].key;
  /* نفس دالة الألوان اللي بتغذّي <SectionHeader /> — يعني لون القائمة = لون القسم بالظبط */
  const pal = sectionColor(active);
  const sc = pal.sc;
  const scLight = pal.scLight;

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--sc', sc);
    root.style.setProperty('--sc-light', scLight);
    root.style.setProperty('--sc-soft', pal.scSoft);
  }, [sc, scLight, pal.scSoft]);

  const go = (key: string) => {
    router.push(`${pathname}?section=${encodeURIComponent(key)}`, { scroll: false });
  };

  return (
    <>
      <MobileSidebarToggle
        isOpen={isOpen}
        onToggle={() => setIsOpen(!isOpen)}
        onClose={() => setIsOpen(false)}
      />
      <aside
        className={`sidebar tsb ${isOpen ? 'open' : ''} ${collapsed ? 'collapsed' : ''}`}
        style={{
          transform: isOpen ? 'translateX(0)' : undefined,
          ...sectionStyleVars(active),
          /* متغيرات القائمة الأساسية — كلها لون القسم الثابت */
          ['--section-color' as string]: sc,
          ['--section-color-light' as string]: sc,
          ['--section-color-border' as string]: 'var(--tsb-white-28)',
          /* خلفية القائمة كلها = لون القسم الثابت */
          background: sc,
          borderInlineEndColor: 'var(--tsb-white-25)',
          boxShadow: `inset -1px 0 0 var(--tsb-white-18), 0 var(--px-20) var(--px-45) -22px ${sc}`,
        } as React.CSSProperties}
        aria-label="تبديل القسم"
      >
      <Brand
        headerStyle={{
          background: `linear-gradient(135deg, ${sc} 0%, ${sectionColor(active).scLight} 100%)`,
          borderBottom: 'var(--px-1) solid var(--tsb-white-28)',
        }}
        linkClassName="flex items-center gap-3"
        markClassName="w-12 h-12 dsr-control flex items-center justify-center"
        markStyle={{ background: 'var(--tsb-white)', boxShadow: `0 8px 18px -8px ${sc}` }}
        mark={<LayoutGrid size={28}   className="tsb-auto-1" style={{ ['--tsb-dyn-2' as string]: sc }} />}
        title="التمبليت"
        subtitle="قوالب البرنامج"
        titleClassName="text-xl font-extrabold text-white"
        subtitleClassName="text-xs text-white/80 font-semibold"
      />

      <SidebarCollapseButton
        collapsed={collapsed}
        onToggle={() => setCollapsed(!collapsed)}
        className={`nav-collapse ${collapsed ? 'is-collapsed' : ''} tsb-auto-2`}
        
        labels={{ expand: 'افتح القائمة', collapse: 'قفل القائمة', visible: 'قفل' }}
        wrapperStyle={{ padding: '0.6rem 0.85rem', display: 'flex', justifyContent: collapsed ? 'center' : 'flex-end' }}
       style={{ ['--tsb-dyn-3' as string]: collapsed ? 'var(--tsb-white-75)' : 'var(--tsb-white)', ['--tsb-dyn-4' as string]: `var(--px-1-5) solid ${pal.tint(45)}`, ['--tsb-dyn-2' as string]: sc, ['--tsb-dyn-5' as string]: collapsed ? '0 var(--rem-0-65)' : '0 var(--rem-1-05) 0 var(--rem-0-8)' }} />

      <nav className="sidebar-nav">
        {SECTION_TEMPLATES.map((item) => {
          const isActive = item.key === active;
          const Icon = item.icon;
          const isFormulaLab = item.key === 'formula-lab';
          return (
            <Button
              bare
              key={item.key}
              type="button"
              onClick={() => go(item.key)}
              className={`nav-item ${isActive ? 'active' : ''} ${isFormulaLab ? 'formula-lab-item' : ''} tsb-auto-3`}
              ariaCurrent={isActive ? 'true' : undefined}
              title={collapsed ? item.label : undefined}
              
             style={{ ['--tsb-dyn-6' as string]: collapsed ? 'center' : 'flex-start', ['--tsb-dyn-7' as string]: collapsed ? 'var(--rem-0-85)' : 'var(--rem-0-8) var(--rem-1)', ['--tsb-dyn-8' as string]: collapsed ? '0' : 'var(--rem-0-9)', ['--tsb-dyn-9' as string]: collapsed ? undefined : 'var(--rem-0-92)', ['--tsb-dyn-10' as string]: isActive ? 'var(--tsb-white)' : 'var(--tsb-white-16)', ['--tsb-dyn-11' as string]: isActive ? 'var(--tsb-white)' : 'var(--tsb-white-30)', ['--tsb-dyn-12' as string]: isActive ? sc : 'var(--tsb-white)' }}>
              <span
                className="nav-item-icon tsb-auto-4"
                
               style={{ ['--tsb-dyn-13' as string]: collapsed ? '0' : undefined, ['--tsb-dyn-14' as string]: isActive ? sc : 'var(--tsb-white-92)', ...(isFormulaLab ? { background: 'linear-gradient(135deg, var(--tsb-amber-400), var(--tsb-amber-600))', borderRadius: 8, padding: 'var(--px-4)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' } : {}) }}>
                <Icon size={20}   className="tsb-auto-5" style={{ ['--tsb-dyn-15' as string]: isFormulaLab ? 'white' : undefined }} />
              </span>
              {!collapsed && <span>{item.label}</span>}
            </Button>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <SidebarLogoutButton
          collapsed={collapsed}
          type="button"
          
          icon={<LogOut size={20} />}
          wrappedIcon={false}
          labelClassName="font-bold tsb-logout-label"
         className="tsb-auto-6" style={{ ['--tsb-dyn-6' as string]: collapsed ? 'center' : 'flex-start', ['--tsb-dyn-16' as string]: collapsed ? 'var(--rem-0-9)' : 'var(--rem-0-85) var(--rem-1-1)', ['--tsb-dyn-17' as string]: collapsed ? '0' : 'var(--rem-1)' }} />
      </div>
      </aside>
    </>
  );
}

/* ═════════ src/components/shell/AppShell.tsx (مدمج) ═════════ */
/**
 * غلاف التطبيق - يبدّل القائمة الجانبية تلقائياً حسب المسار:
 * - الصفحة الرئيسية / : بدون سايدبار
 * - الأقسام /detergents وما بداخلها : القائمة الموحدة المنفصلة لكل قسم
 * - باقي الصفحات العامة (dashboard, academy, books, settings...) : السايدبار العام
 */
/* exported as before — implementation now lives in the single shell source */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLanding = pathname === '/';
  /* صفحة الدخول بلا غلاف: لا قائمة جانبية ولا تنقّل سفلي ولا أزرار عائمة */
  const isAuthPage = pathname === '/login' || pathname === '/platform/login';
  const isTemplates = pathname === '/templates';
  /* مستندات الطباعة بلا غلاف: لا قائمة جانبية ولا تنقّل سفلي حول الورقة أو داخلها */
  const isPrint = pathname.startsWith('/print/');
  const section = getSectionFromPathname(pathname);
  const design = useDesign();
  const { policy } = useControl();

  /* ألوان الصفحة على مستوى التطبيق كله. كل القيم من المصدر الموحد
     src/config/sections.ts — لا تُكتب هنا أي قيمة لون.

     · --section-color* → لون القسم (غلاف القائمة + لوحة القسم)
     · --sc*            → لون الوحدة (ألوان أزرار وبطاقات الصفحة)

     القاعدة: لون صفحة الوحدة = لون أيقونتها في القائمة الجانبية.
     وكلاهما يقرأ من MODULE_COLORS، فلا يمكن أن يختلفا.

     نكتبها على <html> أيضاً لأن الـportal (الإشعارات) يقع على
     document.body خارج الحاوية. */
  /* ── هوية القسم الكاملة (17 قسمًا) — مصدرها الواحد control/sections.ts ──
     تُكتب كمتغيرات CSS على <html> و<div> الحاوية، فيأخذ كل عنصر في الصفحة
     لون القسم (`--sc*`): الهيدر والأزرار والإحصائيات والنوافذ والقوائم.
     الخلفيات مسطّحة — لا تدرّجات ولا هالات ولا شبكة نقطية. */
  const sectionTheme = useMemo(() => {
    const worldId = pathname.split('/').filter(Boolean)[0] ?? '';
    const base = getSectionTheme(sectionIdFromPathname(pathname), worldId);
    const overrides: Record<string, string> = {
      detergents: 'deptColorDetergents',
      inventory: 'deptColorInventory',
      manufacturing: 'deptColorManufacturing',
      accounting: 'deptColorAccounting',
    };
    const key = overrides[base.id];
    const cell = key ? policy.theme?.[key] : undefined;
    const accent = cell?.enabled !== false && typeof cell?.value === 'string' ? (cell.value as string) : base.accent;
    return { ...base, accent: accent || base.accent };
  }, [pathname, policy.theme]);

  const vars = useMemo(() => {
    const moduleKey = moduleKeyFromPathname(pathname);
    const designMod = moduleKey ? design.active.modules[moduleKey] : undefined;
    const base = sectionCssVars(section);
    const mod = moduleKey ? moduleCssVars(moduleKey) : {};
    const moduleVars = designMod
      ? { '--module-color': designMod.main, '--module-color-light': designMod.light, '--module-color-soft': designMod.soft,
          '--sc': designMod.main, '--sc-light': designMod.light, '--sc-soft': designMod.soft }
      : mod;
    /* لون القسم الفرعي يصبغ الصفحة كلها مركزيًا عبر --sc*. */
    const resolved = { ...base, ...sectionModuleVars(section), ...moduleVars };
    const scOn = pickOnColor(resolved['--sc'] as string);
    return { ...resolved, '--sc-on': scOn };
  }, [section, pathname, design.active]);

  useEffect(() => {
    const root = document.documentElement;
    for (const [key, value] of Object.entries(vars)) {
      root.style.setProperty(key, value);
    }
  }, [vars]);

  const shellModuleKey = moduleKeyFromPathname(pathname);
  const shellSection = shellModuleKey ?? section?.id ?? 'dashboard';
  if (isAuthPage || isPrint) {
    return (
      <div className="min-h-screen" style={vars as React.CSSProperties} data-section={isPrint ? 'print' : 'login'}>
        {children}
      </div>
    );
  }
  if (isLanding) {
    return (
      <div className="min-h-screen" style={vars as React.CSSProperties} data-section="dashboard">
        {children}
        <SmoothScroll />
        <ScrollButtons />
      </div>
    );
  }
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      {/* اللون يُكتب هنا أيضاً (inline) لا في useEffect فقط، حتى
          يظهر صحيحاً من أول إطار مرسوم بلا وميض. */}
      {/* حاوية مساحة العمل: محرك مقاسات الكمبيوتر يضبط أبعادها في وضع النافذة.
          في وضع ملء الشاشة تبقى بلا قيود (المساحة المتاحة كاملة). */}
      <div
        id="bravo-workspace"
        className="min-h-screen app-shell ash-auto-1"
        
        data-section={shellSection}
        data-sc-on={(vars)['--sc-on'] as string}
       style={{ ...(vars as React.CSSProperties) }}>
        {isTemplates ? (
          /* في صفحة التمبليت القائمة تتحوّل لمبدّل أقسام البرنامج */
          <Suspense fallback={null}>
            <TemplatesSidebar />
          </Suspense>
        ) : section ? (
          <SectionSidebar key={section.id} sectionId={section.id} />
        ) : (
          <Sidebar />
        )}
        <main className="main-content">
          {children}
        </main>
        <SmoothScroll />
        <BottomNav />
        <ScrollButtons />
      </div>
    </Suspense>
  );
}

/* ═════════ src/components/shell/NotificationBell.tsx (مدمج) ═════════ */
interface Item {
  id: string;
  kind: 'low_stock' | 'overdue_debt';
  title: string;
  body: string;
  href: string;
}

const POLL_MS = 60_000;
const SEEN_KEY = 'bravo_notifications_seen_v1';

function beep() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.5);
    osc.onended = () => void ctx.close();
  } catch {
    /* المتصفح منع الصوت قبل أي تفاعل — يتجاهل */
  }
}

function readSeen(): Set<string> {
  try {
    return new Set(JSON.parse(window.localStorage.getItem(SEEN_KEY) || '[]') as string[]);
  } catch {
    return new Set();
  }
}

/**
 * جرس الإشعارات للشريط العلوي: عدّاد + قائمة + صوت (يُضبط من الإعدادات).
 * لا يظهر لو مفيش جلسة. التركيب: `<NotificationBell />` في الهيدر.
 */
export function NotificationBell({ className, color }: { className?: string; color?: string }) {
  const colorMode = useNotificationColorMode();
  const [items, setItems] = useState<Item[]>([]);
  const [signedIn, setSignedIn] = useState(true);
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState<Set<string>>(() => (typeof window === 'undefined' ? new Set() : readSeen()));
  const [prefs, setPrefs] = useState<NotificationPrefs>(DEFAULT_NOTIFICATION_PREFS);
  const prevIds = useRef<Set<string> | null>(null);
  const prefsRef = useRef(prefs);
  const box = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [panelPos, setPanelPos] = useState<{ top: number; left: number } | null>(null);

  useEffect(() => {
    prefsRef.current = prefs;
  }, [prefs]);

  const loadPrefs = useCallback(() => {
    void fetch(`/api/settings?key=${NOTIFICATION_PREFS_KEY}`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((j: { values?: Record<string, unknown> }) => setPrefs(normalizeNotificationPrefs(j?.values?.[NOTIFICATION_PREFS_KEY])))
      .catch(() => undefined);
  }, []);

  const poll = useCallback(() => {
    void fetch('/api/notifications', { cache: 'no-store' })
      .then(async (r) => {
        if (r.status === 401) {
          setSignedIn(false);
          return;
        }
        setSignedIn(true);
        const j = (await r.json()) as { data?: Item[] };
        const p = prefsRef.current;
        const next = (j.data ?? []).filter((i) => (i.kind === 'low_stock' ? p.lowStock : p.overdueDebts));
        setItems(next);
        const prev = prevIds.current;
        const known = readSeen();
        const fresh = next.filter((i) => !known.has(i.id) && (!prev || !prev.has(i.id)));
        if (prev && fresh.length > 0 && p.sound) beep();
        prevIds.current = new Set(next.map((i) => i.id));
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    loadPrefs();
    const onPrefs = () => {
      loadPrefs();
      poll();
    };
    window.addEventListener('bravo-notification-prefs-changed', onPrefs);
    const first = window.setTimeout(poll, 400);
    const timer = window.setInterval(poll, POLL_MS);
    return () => {
      window.removeEventListener('bravo-notification-prefs-changed', onPrefs);
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [loadPrefs, poll]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (box.current?.contains(t) || panelRef.current?.contains(t)) return;
      setOpen(false);
    };
    const onScroll = () => setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, { capture: true });
    window.addEventListener('resize', onScroll);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('resize', onScroll);
    };
  }, [open]);

  const unread = signedIn ? items.filter((i) => !seen.has(i.id)).length : 0;

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (!next) return;
    const rect = box.current?.getBoundingClientRect();
    if (rect) {
      const width = Math.min(320, window.innerWidth - 16);
      const left = Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8));
      setPanelPos({ top: rect.bottom + 6, left });
    }
    const all = new Set([...seen, ...items.map((i) => i.id)]);
    setSeen(all);
    try {
      window.localStorage.setItem(SEEN_KEY, JSON.stringify([...all].slice(-300)));
    } catch {
      /* لا يهم */
    }
  };

  return (
    <div ref={box} className={className} style={{ position: 'relative', display: 'inline-block', ...(color ? { ['--bell-color' as string]: color } : null) }}>
      <Button type="button" variant="secondary" className="notification-bell-btn" ariaLabel="الإشعارات" ariaExpanded={open} onClick={toggle} style={{ position: 'relative' }}>
        <Bell size={18} />
        {unread > 0 && (
          <span
            className="notification-bell-count"
            aria-label={`${unread} إشعار جديد`}
            style={{
              position: 'absolute',
              top: 2,
              insetInlineStart: 2,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              minWidth: 20,
              height: 20,
              padding: '0 var(--px-4)',
              borderRadius: 999,
              background: colorMode === 'section' ? 'var(--bell-color, var(--section-color, var(--ds-color-blue-600)))' : 'var(--danger, var(--ds-color-red-600))',
              color: 'var(--ds-color-white)',
              fontSize: 'var(--fs-xs)',
              lineHeight: 1,
              fontWeight: 700,
            }}
          >
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </Button>
      {open && panelPos && createPortal(
        <div ref={panelRef} style={{ position: 'fixed', top: panelPos.top, left: panelPos.left, width: 320, maxWidth: 'calc(100vw - 16px)', zIndex: 300 }}>
        <CardShell role="dialog"
          style={{ width: '100%', maxHeight: 380, overflowY: 'auto' }}>
          <div className="card-body" style={{ padding: 8 }}>
            {!signedIn ? (
              <div style={{ padding: 12, textAlign: 'center', opacity: 0.7 }}>سجّل الدخول لعرض الإشعارات</div>
            ) : items.length === 0 ? (
              <div style={{ padding: 12, textAlign: 'center', opacity: 0.7 }}>لا توجد إشعارات</div>
            ) : (
              items.map((i) => (
                <Link key={i.id} href={i.href} onClick={() => setOpen(false)} style={{ display: 'block', padding: 'var(--px-8) var(--px-10)', borderBottom: 'var(--px-1) solid var(--ds-color-black-06)' }}>
                  <div style={{ fontWeight: 600, fontSize: "var(--type-body)" }}>{i.title}</div>
                  <div style={{ fontSize: "var(--type-caption)", opacity: 0.75 }}>{i.body}</div>
                </Link>
              ))
            )}
          </div>
        </CardShell>
        </div>,
        document.body,
      )}
    </div>
  );
}

/* ═════════ src/components/shell/HomeWelcomeBanner.tsx (مدمج) ═════════ */
export interface HomeWelcomeBannerProps {
  /** رابط زر الكتب (من تعريف القائمة) */
  booksHref: string;
  sectionName?: string;
  sectionDescription?: string;
  /** صورة القسم — خلفية مدمجة في البانر (جولة ٦٢) */
  image?: string;
}

/**
 * بانر الترحيب بالصفحة الرئيسية للقسم: خلفية تدرّج بلون القسم الحالي، أفاتار، وثلاثة أزرار زجاجية
 * (الإشعارات والخروج). الإشعارات والخروج بيستخدموا نفس المكوّنات الحالية.
 */
export function HomeWelcomeBanner({ sectionName, sectionDescription, image }: HomeWelcomeBannerProps) {
  const [roleLabel, setRoleLabel] = useState(ROLE_LABELS.user);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/session', { cache: 'no-store' })
      .then((r) => r.json())
      .then((j: { data?: { role?: string }; user?: { role?: string } }) => {
        const role = j?.data?.role ?? j?.user?.role;
        if (!cancelled) setRoleLabel(role ? (ROLE_LABELS[role] ?? ROLE_LABELS.user) : ROLE_LABELS.user);
      })
      .catch(() => { if (!cancelled) setRoleLabel(ROLE_LABELS.user); });
    return () => { cancelled = true; };
  }, []);

  return (
    <div className={`hw-banner${image ? ' hw-banner--media' : ''}`} data-home-welcome="">
      {image && (
        <div className="hw-banner-media" aria-hidden="true">
          <Img src={image} alt="" draggable={false} width={1408} height={768} loading="eager" fetchPriority="high" />
        </div>
      )}
      <div className="hw-avatar">
        <Img src="/images/3d/avatar.png" alt="" draggable={false} width={270} height={320} loading="eager" fetchPriority="high" />
        <span className="hw-avatar-fallback" aria-hidden="true"><UserRound size={34} strokeWidth={2.2} /></span>
      </div>
      <div className="hw-welcome">
        <small>أهلا بك في BRAVO</small>
        <strong>{roleLabel}</strong>
        {sectionName && <span className="hw-section">{sectionName}</span>}
        {sectionDescription && <p className="hw-desc">{sectionDescription}</p>}
      </div>
      {/* جولة ٦١: أزرار الإشعارات/الحساب/الإعدادات/الخروج حُذفت من بانر اللوحة (مكررة مع الشريط الجانبي والهيدر) — البانر صار سطر ترحيب مضغوط */}
    </div>
  );
}

/* ═════════ src/components/shell/Icon3d.tsx (مدمج) ═════════ */
/** أيقونة ثلاثية الأبعاد بنفس صور موقع المرجع. لو المفتاح مالوش أيقونة بيرجع null. */
export function Icon3d({ name, className }: { name: string; className?: string }) {
  const file = ICON_3D[name];
  if (!file) return null;
  return <Img src={`/images/3d/${file}.png`} alt="" draggable={false} width={320} height={300} loading="eager" className={`icon3d${className ? ` ${className}` : ''}`} />;
}

/* ═════════ src/components/shell/useHeaderActionsLayout.ts (مدمج) ═════════ */
/** Move the entire toolbar below the identity when it cannot fit, never one orphan action. */
export function useHeaderActionsLayout() {
 const ref=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{
  const header=ref.current;if(!header)return;
  let frame=0;
  const measure=()=>{
   const identity=header.querySelector<HTMLElement>(':scope > .page-header-identity');
   const actions=header.querySelector<HTMLElement>(':scope > .page-header-actions');
   if(!identity||!actions)return;
   const style=getComputedStyle(header),gap=parseFloat(style.columnGap)||16;
   const width=header.clientWidth-parseFloat(style.paddingInlineStart)-parseFloat(style.paddingInlineEnd);
   const controls=Array.from(actions.children).flatMap(child=>getComputedStyle(child).display==='contents'?Array.from(child.children):[child]).filter(child=>getComputedStyle(child).display!=='none');
   const controlGap=parseFloat(getComputedStyle(actions).columnGap)||10;
   const needed=controls.reduce((sum,child)=>sum+(child.classList.contains('page-header-search')?180:child.getBoundingClientRect().width),0)+Math.max(0,controls.length-1)*controlGap;
   header.dataset.headerActionsWrap=needed+identity.getBoundingClientRect().width+gap>width?'true':'false';
  };
  const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(measure);};
  const resize=new ResizeObserver(schedule);resize.observe(header);
  const mutation=new MutationObserver(schedule);mutation.observe(header,{childList:true,subtree:true});
  schedule();return()=>{cancelAnimationFrame(frame);resize.disconnect();mutation.disconnect();};
 },[]);
 return ref;
}

/* ═════════ src/components/shell/PageHeaderChrome.tsx (مدمج) ═════════ */
/** حلّ ألوان --sc / --sc-light كما في PageHeader الأصلي — مصدر واحد للهيدر. */
export function resolveHeaderColors(color?: string, colorLight?: string): { sc: string; scLight: string } {
  const sc = color || 'var(--sc, var(--primary))';
  const scLight = colorLight || (color ? color : 'color-mix(in srgb, var(--sc, var(--primary)) 38%, white)');
  return { sc, scLight };
}

/** تدرّج الهيدر الموحّد (فاتح ← غامق). */
export function headerGradient(light: string, dark: string): string {
  return `linear-gradient(145deg, ${light}, ${dark})`;
}

export interface PageHeaderChromeProps {
  icon: React.ReactNode;
  sc: string;
  scLight: string;
  className?: string;
}

/** مربع أيقونة الهيدر — الـclassName نفسه يمرّره كل مستهلك. */
export function PageHeaderChrome({ icon, sc, scLight, className }: PageHeaderChromeProps) {
  /* قيمة مبنية على --sc نفسه (var(--sc, ...)) لا تُكتب inline على نفس العنصر:
     تعريف --sc بدلالة --sc يصنع دورة فيبطل المتغير ويضيع لون الوحدة الموروث
     (كان يطلّع مربع الأيقونة باهتًا في صفحات النماذج). نتركه يرث من الأب. */
  const selfRef = (v: string) => v.includes('var(--sc,') || v.includes('var(--sc)');
  const style = {
    ...(selfRef(sc) ? null : { '--sc': sc }),
    ...(selfRef(scLight) ? null : { '--sc-light': scLight }),
  } as React.CSSProperties;
  return (
    <div className={`${className} phc-auto-1`} style={style}>
      {icon}
    </div>
  );
}

/* ═════════ src/components/shell/PageHeader.tsx (مدمج) ═════════ */
/**
 * الهيدر الموحّد لكل شاشات البرنامج — نفس قالب المواد الخام والموردين:
 * أيقونة بتدرّج لون القسم (--sc) + عنوان + وصف + بحث + أزرار.
 *
 *   اللون: بياخده من var(--sc) لو مفيش color صريح، فأي قسم جديد
 *   بياخد لونه تلقائيًا. الشكل كله في globals.css (.page-header*).
 */
export function PageHeader({
  icon,
  title,
  subtitle,
  color,
  colorLight,
  search,
  actions,
  children,
  className,
}: {
  icon?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  /** لون صريح (لو فاضي بياخد --sc من القسم تلقائيًا) */
  color?: string;
  colorLight?: string;
  /** حقل بحث موحّد */
  search?: {
    value: string;
    onChange: (v: string) => void;
    placeholder?: string;
  };
  /** أزرار الهيدر (HeaderActionButton / أزرار عادية) */
  actions?: React.ReactNode;
  /** أي محتوى إضافي في مساحة الأزرار */
  children?: React.ReactNode;
  className?: string;
}) {
  const headerRef=useHeaderActionsLayout();
  const { sc, scLight } = resolveHeaderColors(color, colorLight);
  const emojiIcon = resolve3DIcon(icon);
  return (
    <>
    <div ref={headerRef} data-header-template="standard" className={`page-header${className ? ` ${className}` : ''}`}>
      <div className="page-header-identity flex items-center gap-4 min-w-0">
        {icon && (
          <PageHeaderChrome
            className="page-header-icon w-12 h-12 dsr-control flex items-center justify-center shadow-sm shrink-0"
            sc={sc}
            scLight={scLight}
            icon={emojiIcon
              ? <Icon3DGlyph icon={icon} />
              : React.isValidElement(icon)
                ? React.cloneElement(icon as React.ReactElement<{ size?: number | string; className?: string; style?: React.CSSProperties }>, {
                    size: 28,
                    className: 'text-white',
                    style: { color: 'var(--sc-on, #fff)' },
                  })
                : icon}
          />
        )}
        <div className="page-header-copy min-w-0">
          <h1 className="page-title">{title}</h1>
          {subtitle && <p className="page-subtitle text-sm mt-1">{subtitle}</p>}
        </div>
      </div>
      {(search || actions || children) && (
        <div className="page-header-actions" aria-label="أدوات الصفحة">
          {search && (
            <div className="page-header-search">
              <Search size={15} />
              <TextField
                bare
                placeholder={search.placeholder || 'بحث...'}
                value={search.value}
                onChange={search.onChange}
              />
            </div>
          )}
          {actions}
          {children}
        </div>
      )}
    </div>
    <div data-header-tabs-slot="" />
    </>
  );
}

/* ═════════ src/components/shell/PageRenderer.tsx (مدمج) ═════════ */
/**
 * إطار الصفحة الموحّد للشاشات المُدارة من `config/page-settings.ts`.
 *
 * صغير بقصد: يملك **الإطار والهيدر فقط** (حاوية الصفحة + عنوان/وصف/أيقونة من المصدر
 * المركزي) ويترك الجسم كما هو في شاشته. حالات التحميل/الخطأ/الفراغ تظل من
 * `LoadingState`/`ErrorState`/`PanelMessage` — فلا شروط ولا استثناءات هنا.
 *
 * الشاشات ذات السلوك الخاص لا تستخدمه: تبقى مخصّصة بهيدرها.
 */
export function PageRenderer({
  page,
  actions,
  subtitle,
  children,
}: {
  page: PageId;
  /** أزرار/أدوات الهيدر كما تكتبها الشاشة */
  actions?: React.ReactNode;
  /** وصف متغيّر بالبيانات — لو فاضي يُستخدم وصف الإعدادات */
  subtitle?: string;
  children: React.ReactNode;
}) {
  const setting = PAGE_SETTINGS[page];
  const Icon = setting.icon;
  return (
    <div className="p-4 md:p-6" dir="rtl">
      <PageHeader icon={<Icon />} title={setting.title} subtitle={subtitle ?? setting.subtitle} actions={actions} />
      {children}
    </div>
  );
}

/* ═════════ src/components/shell/RouteLoading.tsx (مدمج) ═════════ */
/**
 * هيكل تحميل موحّد للتنقّل بين الصفحات.
 * بيفتح كـSuspense fallback من `loading.tsx` في جذر التطبيق وفي جذور الأقسام،
 * فالمستخدم بيشوف استجابة فورية بدل ما الصفحة القديمة تتجمّد لحد ما الجديدة تجهز.
 * كل القياسات من التوكنات (مفيش أرقام محلية).
 */


export function RouteLoading({ label = 'جاري تحميل الشاشة…' }: { label?: string }) {
  return (
    <div className="space-y-[var(--sp-3)] p-[var(--sp-3)]" role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      <div className="rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-[var(--sp-3)]">
        <Skeleton height="var(--p-rem-1-6)" width="40%" radius="var(--r-chip)" />
        <div className="mt-[var(--sp-2)]">
          <SkeletonText lines={2} />
        </div>
      </div>
      <div className="grid gap-[var(--sp-3)] sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <div
            key={index}
            className="rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-[var(--sp-3)]"
          >
            <Skeleton height="var(--p-rem-1-2)" width="55%" radius="var(--r-chip)" />
            <div className="mt-[var(--sp-2)]">
              <SkeletonText lines={3} />
            </div>
          </div>
        ))}
      </div>
      <div className="rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-[var(--sp-3)]">
        <SkeletonText lines={5} />
      </div>
    </div>
  );
}

/* ═════════ src/components/shell/SectionAreasGrid.tsx (مدمج) ═════════ */
/** نغمة كل بطاقة (تدرّج خفيف) — بالتناوب زي موقع المرجع */
const TONES = ['blue', 'gold', 'pink', 'teal'] as const;

/**
 * «المجالات الرئيسية»: شبكة بطاقات (3 في الصف على الموبايل) بأيقونات ثلاثية كبيرة،
 * كل بطاقة رابط لصفحة موجودة فعلًا في قايمة القسم. لا روابط جديدة ولا تغيير صلاحيات.
 */
export function SectionAreasGrid({ sectionId }: { sectionId: SectionId }) {
  const items = buildSectionNav(sectionId).filter((i) => ICON_3D[i.key]);
  return (
    <section className="areas" data-section-areas="">
      <h2 className="areas-title">الأقسام الرئيسية</h2>
      <div className="areas-grid">
        {items.map((item, i) => (
          <Link key={item.key} href={item.href} className={`area-card tone-${TONES[i % TONES.length]}`}>
            <span className="area-ico"><Icon3d name={item.key} /></span>
            <b>{item.label}</b>
          </Link>
        ))}
      </div>
    </section>
  );
}

/* ═════════ src/components/shell/SectionPage.parts.tsx (مدمج) ═════════ */
/* لون الإجراء السريع = لون القسم فقط (مفيش لون لكل إجراء). */
export function QuickActionLink({ action, index, sectionColor }: { action: { label: string; href: string; icon: React.ReactNode }; index: number; sectionColor: string; }) {
  const sc = sectionColor || 'var(--sc)';
  const emojiIcon = resolve3DIcon(action.icon);
  return (
    <Link href={action.href}
      className="bravo-quick-action group relative flex flex-col items-center justify-center overflow-hidden animate-slide-up spp-auto-1"
      style={{
        ['--spp-dyn-1' as string]: `${0.15 + Math.min(index, 4) * 0.07}s`,
        ['--qa-color' as string]: sc,
        ['--qa-color-light' as string]: `color-mix(in srgb, ${sc} 78%, var(--ds-color-white))`,
        ['--qa-idle-shadow' as string]: `0 var(--px-4) var(--px-14) -4px color-mix(in srgb, ${sc} 28%, transparent)`,
        ['--qa-hover-shadow' as string]: `0 0 var(--px-18) -4px color-mix(in srgb, ${sc} 45%, transparent), 0 var(--px-14) var(--px-28) -6px color-mix(in srgb, ${sc} 35%, transparent)`,
      }}>
      <div className="bravo-quick-action-icon">{emojiIcon ? <Icon3DGlyph icon={action.icon} /> : action.icon}</div>
      <span className="bravo-quick-action-label">{action.label}</span>
    </Link>
  );
}
export function SectionLink({ label, color, href, onClick }: { label: string; color: string; href?: string; onClick?: () => void }) {
  const style = { ['--sl-color' as string]: color } as React.CSSProperties;
  const content = <>{label}<ChevronLeft size={16} /></>;
  return href
    ? <Link href={href} className="bravo-section-link" style={style}>{content}</Link>
    : <div className="bravo-section-link" style={style} onClick={onClick}>{content}</div>;
}
export function AddButton({ label, color, colorLight, href }: { label: string; color: string; colorLight: string; href?: string; }) {
  const style = {
    ['--ab-color' as string]: color,
    ['--ab-hover-bg' as string]: `linear-gradient(135deg, ${colorLight}, ${color})`,
    ['--ab-idle-shadow' as string]: `0 4px 12px -2px color-mix(in srgb, ${color} 27%, transparent)`,
    ['--ab-hover-shadow' as string]: `0 8px 16px -4px color-mix(in srgb, ${color} 40%, transparent)`,
  } as React.CSSProperties;
  const content = (
    <>
      <span className="bravo-add-btn-icon"><Plus size={16} /></span>
      <span className="bravo-add-btn-label">{label}</span>
    </>
  );
  return href
    ? <Link href={href} className="bravo-add-btn" style={style}>{content}</Link>
    : <div className="bravo-add-btn" style={style}>{content}</div>;
}
/**
 * كارت الجدول الموحّد في صفحات الأقسام: ترويسة فورم واحدة (أيقونة + عنوان +
 * إجراءات) وجسم بتباعد موحّد وجدول قابل للتمرير. يحل محل الكارت القديم
 * `.card > .card-header + .card-body.p-0` في كل تبويبات الأقسام.
 */
export function SectionTableCard({
  title, subtitle, icon: Icon, actions, sectionId, color, children,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon: LucideIcon;
  actions?: React.ReactNode;
  sectionId: string;
  color: string;
  children: React.ReactNode;
}) {
  return (
    <div className="form-tinted" data-section={sectionId} style={{ ['--sc' as string]: color } as React.CSSProperties}>
      <FormCard title={title} subtitle={subtitle} icon={Icon} actions={actions}>
        <div className="space-y-5">
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="جدول قابل للتمرير أفقياً">{children}</div>
        </div>
      </FormCard>
    </div>
  );
}
export function ListItem({ name, subtitle, badge, emoji, color, value }: { name: string; subtitle?: React.ReactNode; badge?: string; emoji?: React.ReactNode; color: string; value?: React.ReactNode; }) {
  return (
    <div
      className="bravo-list-item"
      style={{
        ['--li-color' as string]: color,
        ['--li-border' as string]: `color-mix(in srgb, ${color} 8%, transparent)`,
        ['--li-color-soft' as string]: `color-mix(in srgb, ${color} 8%, transparent)`,
        ['--li-hover-bg' as string]: `linear-gradient(to left, color-mix(in srgb, ${color} 4%, transparent), transparent)`,
        ['--li-hover-shadow' as string]: `-4px 0 0 0 ${color}, 0 4px 12px -2px color-mix(in srgb, ${color} 13%, transparent)`,
        ['--li-visual-idle-bg' as string]: `linear-gradient(135deg, color-mix(in srgb, ${color} 8%, transparent), color-mix(in srgb, ${color} 3%, transparent))`,
        ['--li-visual-hover-bg' as string]: `linear-gradient(135deg, ${color}, color-mix(in srgb, ${color} 87%, black))`,
        ['--li-visual-hover-shadow' as string]: `0 6px 18px -4px color-mix(in srgb, ${color} 33%, transparent)`,
      } as React.CSSProperties}
    >
      {emoji && (
        <div className="bravo-list-item-visual">
          {emoji}
        </div>
      )}
      <div className="bravo-list-item-body">
        <h2 className="bravo-list-item-title truncate">{name}</h2>
        {subtitle && <p className="bravo-list-item-subtitle">{subtitle}</p>}
      </div>
      {value && <span className="bravo-list-item-value">{value}</span>}
      {badge && <StatusBadge status={badge} />}
    </div>
  );
}
export function TableRowWithHover({ children, color, onOpen }: { children: React.ReactNode; color: string; onOpen?: () => void }) { return (<TR {...(onOpen ? detailSurface(onOpen) : {})} className="bravo-hover-row" style={{ ['--hr-border' as string]: `color-mix(in srgb, ${color} 7%, transparent)` } as React.CSSProperties}>{children}</TR>); }
export function ProgressBar({ progress, color, colorLight }: { progress: number; color: string; colorLight: string }) {
  return (
    <div className="bravo-progress" style={{ ['--pg-color' as string]: color, ['--pg-light' as string]: colorLight, ['--pg-value' as string]: `${progress}%` } as React.CSSProperties}>
      <div className="bravo-progress-track"><div className="bravo-progress-fill" /></div>
      <span className="bravo-progress-label">{progress}%</span>
    </div>
  );
}

interface SaleItem { id: string; invoiceNumber: string; customer: string; products: { name: string; quantity: number; price: number }[]; total: number; paid: number; status: string; date: string; }
interface InvoiceItem { id: string; number: string; customer: string; total: number; paid: number; remaining: number; status: string; date: string; dueDate?: string; }
interface CustomerItem { id: string; name: string; phone: string; email: string; totalOrders: number; totalSpent: number; lastOrderDate?: string; status: string; }
export interface DebtItem { id: string; type: 'customer' | 'supplier' | string; name: string; amount: number; dueDate: string; status: string; phone?: string; }
export interface ExpenseItem { id: string; category: string; description: string; amount: number; date: string; method: string; status: string; }
export interface LabItem { id: string; name: string; category: string; status: string; progress: number; ingredients: number; result?: string; date: string; }
export interface AcademyCourse { id: string; title: string; instructor: string; duration: string; level: string; progress: number; enrolled: number; status: string; }
export interface BookItem { id: string; title: string; author: string; category: string; pages: number; rating: number; status: string; }

export interface SectionPageProps {
  section: { id: string; name: string; description: string; image: string; color: string; colorLight: string; icon: React.ReactNode; };
  rawMaterials: { id?: string; name: string; code?: string; scientificName?: string; stock: number | null; unit: string; min: number | null; status: string; price?: number | null; reserved?: number | null; available?: number | null }[];
  formulas: { id?: string; name: string; status: string; ingredients: number | null; category: string }[];
  products: { id?: string; name: string; price: number | null; stock: number | null; category: string; isLow?: boolean | null; minStock?: number | null }[];
  suppliers: { id?: string; name: string; material: string; phone: string; materialsCount?: number | null; balance?: number | null }[];
  recentProduction: { id?: string; batch: string; product: string; qty: string | null; status: string; progress: number | null }[];
  totals: { rawMaterials: number; formulas: number; products: number; suppliers: number; production: number };
  sales?: SaleItem[]; invoices?: InvoiceItem[]; customers?: CustomerItem[];
  debts?: DebtItem[]; expenses?: ExpenseItem[]; labExperiments?: LabItem[]; academyCourses?: AcademyCourse[]; books?: BookItem[];
  formulaEmojis?: Record<string, string>;
}

/* ═════════ src/components/shell/SectionHeaderBar.tsx (مدمج) ═════════ */
// AUTH-BELL: جرس الإشعارات (من feature/auth-phase1) — يُركَّب في الهيدر الموحّد




interface SectionHeaderBarProps {
  title: string;
  subtitle?: string;
  /** مكوّن أيقونة أو عنصر أيقونة جاهز (صفحات الأقسام تمرّر العنصر من إعداد القسم) */
  icon: LucideIcon | React.ReactNode;
  /** نص زر الإضافة (يظهر فقط لو موجود) */
  primary?: string;
  /** رابط زر الإضافة */
  primaryHref?: string;
  /** فعل زر الإضافة (بديل الرابط) */
  primaryOnClick?: () => void;
  searchPlaceholder?: string;
  color: string;
  colorLight: string;
  /** أزرار إضافية تخص القسم (زي «الأقسام» في التركيبات) */
  extraActions?: React.ReactNode;
  /** عناصر تظهر مباشرة جنب العنوان (زي مبدّل شبكة/جدول) */
  titleActions?: React.ReactNode;
  /** عناصر تظهر قبل مربع البحث — أول حاجة يمين العنوان (زي زر «رجوع») */
  beforeSearch?: React.ReactNode;
  /** البحث — يتحكم فيه القسم من بره */
  search: { value: string; onChange: (v: string) => void };
  /** إخفاء البحث */
  hideSearch?: boolean;
  /** نص زر الفلترة */
  filterLabel?: string;
  /** إخفاء زر الفلترة */
  hideFilter?: boolean;
  /** الفلترة — تتحدد من بره */
  filtersOpen: boolean;
  onToggleFilters: () => void;
  /** بديل زر «تحديد» الثابت (الأقسام اللي بتغيّر اللينك مع التحديد) */
  selectAction?: React.ReactNode;
  /** إخفاء زر «تحديد» */
  hideSelect?: boolean;
  /** نص زر «تحديد» */
  selectLabel?: string;
  /** هل وضع التحديد شغّال؟ */
  selectionActive?: boolean;
  /** فعل زر «تحديد» الافتراضي */
  onToggleSelect?: () => void;
  /** بديل الاستيراد/التصدير الثابت */
  importExport?: React.ReactNode;
  /** إخفاء زر الاستيراد/التصدير */
  hideImportExport?: boolean;
  importExportLabel?: string;
  importLabel?: string;
  exportLabel?: string;
  /** فعل الاستيراد الافتراضي */
  onImport?: () => void;
  /** فعل التصدير الافتراضي */
  onExport?: () => void;
  /** بديل زر «الإحصائيات» الثابت */
  statsAction?: React.ReactNode;
  /** إخفاء زر «الإحصائيات» */
  hideStats?: boolean;
  /** نص زر «الإحصائيات» */
  statsLabel?: string;
  /** هل لوحة الإحصائيات مفتوحة؟ (بيقلب لون الزر أحمر زي باقي الصفحات) */
  statsActive?: boolean;
  /** فعل زر «الإحصائيات» الافتراضي */
  onToggleStats?: () => void;
  /** الأدوات (بحث + أزرار) تنزل سطر كامل تحت العنوان — عشان ما تلتفّش */
  actionsOnNewRow?: boolean;
  /** أزرار الترويسة بتدرّج لوني (فاتح ← لون القسم) زي كروت الإحصائيات */
  gradientButtons?: boolean;
}

/**
 * ترويسة القسم الموحّدة — واحدة بس في البرنامج كله.
 * كل الأزرار بنفس الشكل واللون والتأثير (زر ملوّن بلون القسم +
 * مربع أيقونة أبيض + لمعة + رفعة عند الوقوف)، وكل زر مربوط بفعله:
 * بحث ← فلترة ← تحديد ← استيراد/تصدير ← إحصائيات ← إضافة.
 * اللون بييجي من القسم نفسه، فكل قسم بيظهر بلونه تلقائيًا.
 */
export function SectionHeaderBar({
  title,
  subtitle,
  icon,
  primary,
  primaryHref,
  primaryOnClick,
  searchPlaceholder = 'بحث...',
  color,
  colorLight,
  extraActions,
  titleActions,
  beforeSearch,
  search,
  hideSearch = false,
  filterLabel = 'فلترة',
  hideFilter = false,
  filtersOpen,
  onToggleFilters,
  selectAction,
  hideSelect = true,
  selectLabel = 'تحديد',
  selectionActive = false,
  onToggleSelect,
  importExport,
  hideImportExport = true,
  importExportLabel,
  importLabel,
  exportLabel,
  onImport,
  onExport,
  statsAction,
  hideStats = false,
  statsLabel = 'الإحصائيات',
  statsActive = false,
  onToggleStats,
  actionsOnNewRow = false,
  gradientButtons = false,
}: SectionHeaderBarProps) {
  const headerRef=useHeaderActionsLayout();
  const emojiIcon = resolve3DIcon(icon);
  const headerIcon = emojiIcon
    ? <Icon3DGlyph icon={icon} />
    : React.isValidElement(icon)
      ? icon
      : React.createElement(icon as LucideIcon, { className: 'text-white', size: 28 });

  return (
    <>
    <div
      ref={headerRef}
      className="page-header"
      data-header-template="standard"
      data-section-header-bar=""
      data-actions-new-row={actionsOnNewRow || undefined}
    >
      <div className="page-header-identity flex items-center gap-4">
        <PageHeaderChrome
          className="page-header-icon w-12 h-12 dsr-control flex items-center justify-center shadow-sm"
          sc={color}
          scLight={colorLight}
          icon={headerIcon}
        />
        <div className="page-header-copy">
          <h1 className="page-title">{title}</h1>
          {subtitle && <p className="page-subtitle text-sm mt-1">{subtitle}</p>}
        </div>
        <NotificationBell color={color} /> {/* AUTH-BELL: بجانب العنوان في كل صفحات القوائم */}
      </div>

      <div
        className="page-header-actions"
        aria-label="أدوات الصفحة"
      >
        {titleActions && <div className="page-header-view-controls">{titleActions}</div>}
        {beforeSearch}

        {!hideSearch && (
          <div className="page-header-search">
            <Search size={15} />
            <TextField
              bare
              placeholder={searchPlaceholder}
              className="hdr-search-input header-search-input"
              value={search.value}
              onChange={search.onChange}
            />
          </div>
        )}

        {!hideFilter && (
          <HeaderActionButton
            label={filterLabel}
            icon={<Filter size={20} />}
            color={color}
            colorLight={colorLight}
            gradient={gradientButtons}
            gradientIcon={gradientButtons}
            index={0}
            onClick={onToggleFilters}
          />
        )}

        {!hideSelect && (selectAction ?? (
          <HeaderActionButton
            label={selectionActive ? 'إلغاء التحديد' : selectLabel}
            icon={<CheckSquare size={16} />}
            color={color}
            colorLight={colorLight}
            gradient={gradientButtons}
            gradientIcon={gradientButtons}
            index={1}
            active={selectionActive}
            onClick={onToggleSelect}
          />
        ))}

        {!hideImportExport && (importExport ?? (
          <HeaderImportExport
            color={color}
            colorLight={colorLight}
            index={2}
            label={importExportLabel}
            importLabel={importLabel}
            exportLabel={exportLabel}
            onImport={onImport ?? (() => {})}
            onExport={onExport ?? (() => {})}
          />
        ))}

        {!hideStats && (statsAction ?? (
          <HeaderActionButton
            label={statsLabel}
            icon={<BarChart3 size={20} />}
            color={color}
            colorLight={colorLight}
            gradient={gradientButtons}
            gradientIcon={gradientButtons}
            index={3}
            onClick={onToggleStats}
          />
        ))}

        {extraActions}

        {primary && (
          <HeaderActionButton
            label={primary}
            icon={<Plus size={20} />}
            color={color}
            colorLight={colorLight}
            gradient={gradientButtons}
            gradientIcon={gradientButtons}
            index={4}
            href={primaryHref}
            onClick={primaryOnClick}
          />
        )}
      </div>
    </div>
    <div data-header-tabs-slot="" />
    </>
  );
}

/* ═════════ src/components/shell/SectionDashboardInsights.tsx (مدمج) ═════════ */
interface SectionDashboardInsightsProps {
  sectionId: string;
  sectionName: string;
  color: string;
  colorLight: string;
  insights: SectionInsights | null;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  inventoryHref: string;
  counts?: { products: number; formulas: number; rawMaterials: number; suppliers: number };
}

/** لوحة التحليلات الموحّدة: مؤشرات + رسم بياني + تقارير، من واجهات البرنامج الحقيقية.
 *  لا توجد ألوان أو ظلال أو مقاسات محلية — كل شيء من المصادر المركزية للتصميم. */
export function SectionDashboardInsights({
  sectionId,
  sectionName,
  color,
  colorLight,
  insights,
  loading,
  error,
  onRetry,
  inventoryHref,
  counts = { products: 0, formulas: 0, rawMaterials: 0, suppliers: 0 },
}: SectionDashboardInsightsProps) {
  const month = new Intl.DateTimeFormat('ar-EG', { month: 'long' }).format(new Date());
  const ready = !!insights && !loading;
  const sales = insights?.sales;
  const purchases = insights?.purchases;

  const headline = [
    { title: 'صافي المبيعات', value: sales ? <MoneyAmount plain value={sales.net} /> : '…', subtitle: sales ? <><CountText value={sales.invoices} /> فاتورة خلال {month}</> : 'البيانات غير متاحة', icon: <TrendingUp size={20} />, color, colorLight },
    { title: 'بعد التكلفة والمصروفات', value: sales ? <MoneyAmount plain value={sales.profit} /> : '…', subtitle: 'بعد المصروفات والتكلفة', icon: <Banknote size={20} />, color: 'var(--sp-violet-600)', colorLight: 'var(--sp-violet-400)' },
    { title: 'النسبة بعد التكلفة والمصروفات', value: sales ? (sales.net > 0 ? <PercentText value={sales.margin} /> : 'غير متاحة') : '…', subtitle: 'عند وجود صافي مبيعات موجب', icon: <BarChart3 size={20} />, color: 'var(--sp-cyan-600)', colorLight: 'var(--sp-cyan-400)' },
    { title: 'المشتريات المستلمة', value: purchases ? <MoneyAmount plain value={purchases.received} /> : '…', subtitle: <>المدفوع {purchases ? <MoneyAmount plain value={purchases.paid} /> : '—'}</>, icon: <Truck size={20} />, color: 'var(--sp-amber-600)', colorLight: 'var(--sp-amber-400)' },
  ];

  const operations = [
    { label: 'إجمالي المصروفات', value: <MoneyAmount plain value={insights?.expenses ?? 0} />, hint: 'مصروفات القسم', icon: <Wallet size={20} /> },
    { label: 'الديون المستحقة', value: <MoneyAmount plain value={insights?.debts.total ?? 0} />, hint: <><CountText value={insights?.debts.overdue ?? 0} /> متأخرة من <CountText value={insights?.debts.customers ?? 0} /> عميل</>, icon: <Users size={20} /> },
    { label: 'أرصدة الموردين', value: <MoneyAmount plain value={purchases?.balances ?? 0} />, hint: <><CountText value={purchases?.suppliers ?? 0} /> مورد • <CountText value={purchases?.orders ?? 0} /> أمر شراء</>, icon: <Truck size={20} /> },
    { label: 'قيمة المخزون التقديرية', value: insights?.inventory.value == null ? 'غير متاحة' : <MoneyAmount plain value={insights.inventory.value} />, hint: <><CountText value={insights?.inventory.items ?? 0} /> صنف بأسعار التكلفة المسجلة</>, icon: <Boxes size={20} /> },
  ];

  /** مستوى العمود 1..10 — بلا أنماط inline، القيم من بيانات حقيقية. */
  const levelOf = (value: number, max: number) => Math.max(1, Math.min(10, Math.round((value / Math.max(1, max)) * 10)));
  const monthly = sales?.monthly ?? [];
  const topProducts = sales?.topProducts ?? [];
  const productMax = Math.max(1, ...topProducts.map((p) => p.revenue));
  /* تصميم «جدول نظيف»: إجماليات ونسبة المصروف من نفس بيانات الأشهر */
  const sixMonthSales = monthly.reduce((total, row) => total + row.sales, 0);
  const sixMonthCost = monthly.reduce((total, row) => total + row.cost, 0);
  const topTotal = topProducts.reduce((total, product) => total + product.revenue, 0);
  const ratioLevel = (cost: number, sales: number) => (sales > 0 && cost > 0 ? levelOf((cost / sales) * 100, 100) : 0);
  const ratioValue = (cost: number, sales: number) => (sales > 0 ? Math.round(((cost / sales) * 100) * 10) / 10 : 0);

  const base = `/${sectionId}`;
  const reportLinks = [
    { label: 'تقرير المبيعات', href: `${base}/reports/sales` },
    { label: 'تقرير المشتريات', href: `${base}/purchases/report` },
    { label: 'تقرير المخزون', href: `${base}/reports/inventory` },
    { label: 'تقرير العملاء', href: `${base}/reports/customers` },
  ];

  return (
    <div className="bravo-analytics">
      <div className="dashboard-stat-grid grid grid-cols-2 md:grid-cols-4 gap-3">
        {headline.map((card, index) => (
          <StatCard key={card.title} title={card.title} value={card.value} subtitle={card.subtitle} icon={card.icon} delay={index + 1} />
        ))}
      </div>

      <div className="bravo-analytics-grid">
        <FormCard
          title="أداء المبيعات"
          subtitle={`آخر ${monthly.length || 6} أشهر — ${sectionName}`}
          icon={BarChart3}
          accent={color}
        >
          {ready && monthly.length > 0 ? (
            <div className="bravo-analytics-clean" role="table" aria-label={`أداء مبيعات آخر ${monthly.length} أشهر — ${sectionName}`}>
              <div className="bravo-analytics-clean-row is-head" role="row">
                <span role="columnheader">الشهر</span>
                <span role="columnheader">صافي المبيعات</span>
                <span role="columnheader">المصروفات</span>
                <span role="columnheader">نسبة المصروف</span>
              </div>
              {monthly.map((row) => (
                <div key={row.month} className="bravo-analytics-clean-row" role="row">
                  <span className="bravo-analytics-clean-month" role="cell">{row.month}</span>
                  <span className="bravo-analytics-clean-sales" role="cell"><MoneyAmount plain value={row.sales} /></span>
                  <span className="bravo-analytics-clean-cost" role="cell"><MoneyAmount plain value={row.cost} /></span>
                  <span className="bravo-analytics-clean-ratio" role="cell">
                    <span className="bravo-analytics-clean-ratio-track" aria-hidden="true"><span className="bravo-analytics-clean-ratio-fill" data-level={ratioLevel(row.cost, row.sales)} /></span>
                    <PercentText value={ratioValue(row.cost, row.sales)} />
                  </span>
                </div>
              ))}
              <div className="bravo-analytics-clean-row is-total" role="row">
                <span className="bravo-analytics-clean-month" role="cell">الإجمالي</span>
                <span className="bravo-analytics-clean-sales" role="cell"><MoneyAmount plain value={sixMonthSales} /></span>
                <span className="bravo-analytics-clean-cost" role="cell"><MoneyAmount plain value={sixMonthCost} /></span>
                <span className="bravo-analytics-clean-ratio" role="cell">
                  <span className="bravo-analytics-clean-ratio-track" aria-hidden="true"><span className="bravo-analytics-clean-ratio-fill" data-level={ratioLevel(sixMonthCost, sixMonthSales)} /></span>
                  <PercentText value={ratioValue(sixMonthCost, sixMonthSales)} />
                </span>
              </div>
            </div>
          ) : (
            <p className="bravo-analytics-empty">{loading ? 'جاري تحميل أداء المبيعات…' : error ? 'تعذّر تحميل أداء المبيعات.' : 'لا توجد بيانات مبيعات كافية للعرض.'}</p>
          )}
          {sales && <p className="bravo-analytics-note">خلال {month}: <b><CountText value={sales.invoices} /> فاتورة</b> • <b><CountText value={sales.units} /> وحدة مباعة</b></p>}
        </FormCard>

        <FormCard
          title="الأكثر مبيعاً"
          subtitle={month}
          icon={Award}
          accent="var(--sp-emerald-500)"
          actions={<SectionLink label="كل التقارير" color="var(--sp-emerald-500)" href={`${base}/reports`} />}
        >
          {ready && topProducts.length > 0 ? (
            <ol className="bravo-analytics-rank">
              {topProducts.map((product, index) => (
                <li key={product.name}>
                  <span className="bravo-analytics-rank-badge" aria-hidden="true">{index + 1}</span>
                  <span className="bravo-analytics-rank-main">
                    <span className="bravo-analytics-rank-title">
                      <span className="bravo-analytics-rank-name">{product.name}</span>
                      <span className="bravo-analytics-rank-qty"><span className="sr-only">الكمية: </span><CountText value={product.quantity} /></span>
                    </span>
                    <span className="bravo-analytics-rank-track" aria-hidden="true">
                      <span className="bravo-analytics-rank-fill" data-level={levelOf(product.revenue, productMax)} />
                    </span>
                  </span>
                  <span className="bravo-analytics-rank-value"><MoneyAmount plain value={product.revenue} /></span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="bravo-analytics-empty">{loading ? 'جاري تحميل المنتجات…' : error ? 'تعذّر تحميل المنتجات الأكثر مبيعًا.' : `لا توجد مبيعات مسجلة خلال ${month}.`}</p>
          )}
          {ready && topProducts.length > 0 && <p className="bravo-analytics-note">الإجمالي <b><MoneyAmount plain value={topTotal} /></b></p>}
        </FormCard>
      </div>

      <FormCard
        className="animate-slide-up"
        title="التقارير والمؤشرات الحسابية"
        subtitle={`أرقام حية من ${sectionName} — ${month}`}
        icon={FileBarChart2}
        accent="var(--sp-emerald-500)"
      >
        {error && !insights ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold text-[var(--text-secondary)] m-0">تعذّر تحميل المؤشرات. حاول مرة أخرى.</p>
            <Button variant="secondary" size="sm" onClick={onRetry} icon={<RefreshCw size={16} />}>إعادة المحاولة</Button>
          </div>
        ) : (
          <>
            <StatRow>
              {operations.map((metric, index) => (
                <StatCard
                  key={metric.label}
                  title={metric.label}
                  value={ready ? metric.value : '—'}
                  subtitle={ready ? metric.hint : 'البيانات غير متاحة'}
                  icon={metric.icon}
                  delay={index + 5}
                 
                 
                />
              ))}
            </StatRow>
            <nav aria-label="روابط التقارير" className="bravo-analytics-links">
              {reportLinks.map((link) => (
                <SectionLink key={link.label} label={link.label} color="var(--sp-emerald-500)" href={link.href} />
              ))}
            </nav>
            <p className="bravo-analytics-note">في القسم: <b><CountText value={counts.products} /></b> منتج • <b><CountText value={counts.formulas} /></b> تركيبة • <b><CountText value={counts.rawMaterials} /></b> مادة خام • <b><CountText value={counts.suppliers} /></b> مورد — <SectionLink label="إدارة المخزون" color="var(--sp-orange-600)" href={inventoryHref} /></p>
          </>
        )}
      </FormCard>
    </div>
  );
}

/* ═════════ src/components/shell/SectionTradeTab.tsx (مدمج) ═════════ */
const statusNames: Record<string, string> = { draft: 'مسودة', confirmed: 'مؤكد', paid: 'مدفوع', partially_paid: 'مدفوع جزئياً', cancelled: 'ملغى' };
const text__SectionTradeTab = (value: unknown) => typeof value === 'string' && value.trim() ? value : '—';
const name = (value: unknown) => {
  if (typeof value === 'string') return text__SectionTradeTab(value);
  if (value && typeof value === 'object' && 'ar' in value) return text__SectionTradeTab((value as { ar?: unknown }).ar);
  return '—';
};
const date = (value: unknown) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : '—';
const amount = (value: unknown) => value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value))
  ? <MoneyAmount plain value={Number(value)} /> : '—';

export function SectionTradeTab({ sectionId, sectionName, color, colorLight, tab }: {
  sectionId: SectionId; sectionName: string; color: string; colorLight: string; tab: TradeTab;
}) {
  const router = useRouter();
  const [result, setResult] = useState<Awaited<ReturnType<typeof loadSectionTrade>> | null>(null);
  const [page, setPage] = useState(1);
  const rows = result?.rows ?? null;
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setResult(null); setError(false);
    void loadSectionTrade(sectionId, tab, { signal: controller.signal, page }).then((data) => {
      if (!controller.signal.aborted) setResult(data);
    }).catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [sectionId, tab, page, attempt]);
  const isCustomers = tab === 'customers';
  const base = `/${sectionId}`;
  const heading = isCustomers ? 'العملاء' : tab === 'sales' ? 'المبيعات والفواتير' : 'الفواتير';
  return <SectionTableCard title={`${heading} - ${sectionName}`} subtitle={result ? `الصفحة ${page} من ${Math.max(1, result.totalPages)} • إجمالي ${result.total} سجلًا` : "جاري تجهيز قائمة السجلات"}
    icon={isCustomers ? Users : FileText} sectionId={sectionId} color={color}
    actions={<div className="flex flex-wrap items-center gap-3"><Link className="underline font-bold" href={isCustomers ? `${base}/customers` : `${base}/invoices`}>عرض القائمة الكاملة</Link><AddButton label={isCustomers ? 'عميل جديد' : 'فاتورة جديدة'} color={color} colorLight={colorLight}
      href={isCustomers ? `${base}/customers/new` : `${base}/invoices/new`} /></div>}>
    {error ? <ErrorState description="تعذّر تحميل البيانات. حاول مرة أخرى." onRetry={() => setAttempt((x) => x + 1)} />
      : rows === null ? <p role="status">جاري تحميل البيانات…</p>
      : rows.length === 0 ? <p>{page > 1 ? 'لا توجد سجلات في هذه الصفحة؛ ربما تغيّرت البيانات. ارجع للصفحة السابقة.' : 'لا توجد سجلات في هذا القسم حتى الآن.'}</p>
      : isCustomers ? <Table className="table"><THead><TR><TH>العميل</TH><TH>الهاتف</TH><TH>البريد</TH><TH>المشتريات المسجلة</TH><TH>الرصيد</TH><TH>الحالة</TH></TR></THead>
        <TBody>{rows.map((row) => <TableRowWithHover key={row.id} color={color} onOpen={() => router.push(`${base}/customers/${encodeURIComponent(row.id)}`)}>
          <TD>{name(row.name)}</TD><TD>{text__SectionTradeTab(row.phone)}</TD><TD>{text__SectionTradeTab(row.email)}</TD><TD>{amount(row.totalPurchases)}</TD><TD>{amount(row.balance)}</TD><TD><StatusBadge status={row.isActive === true ? 'نشط' : row.isActive === false ? 'غير نشط' : 'غير محدد'} /></TD>
        </TableRowWithHover>)}</TBody></Table>
      : <Table className="table"><THead><TR><TH>الفاتورة</TH><TH>العميل</TH><TH>الإجمالي</TH><TH>المدفوع</TH><TH>المتبقي</TH><TH>الحالة</TH><TH>التاريخ</TH></TR></THead>
        <TBody>{rows.map((row) => <TableRowWithHover key={row.id} color={color} onOpen={() => router.push(`${base}/invoices/${encodeURIComponent(row.id)}`)}>
          <TD>{text__SectionTradeTab(row.invoiceNumber)}</TD><TD>{name(row.customerName)}</TD><TD>{amount(row.total)}</TD><TD>{amount(row.paidAmount)}</TD><TD>{amount(row.remainingAmount)}</TD><TD><StatusBadge status={statusNames[row.status] || text__SectionTradeTab(row.status)} /></TD><TD>{date(row.invoiceDate)}</TD>
        </TableRowWithHover>)}</TBody></Table>}
    {result && (result.totalPages > 1 || page > 1) && <nav aria-label="صفحات السجلات" className="flex flex-wrap items-center gap-3">
      <Button type="button" onClick={() => setPage(p => Math.max(1, Math.min(p - 1, result.totalPages || 1)))} disabled={page <= 1}>السابق</Button>
      <span>صفحة {page} من {Math.max(1, result.totalPages)}</span>
      <Button type="button" onClick={() => setPage(p => Math.min(result.totalPages, p + 1))} disabled={page >= result.totalPages}>التالي</Button>
    </nav>}
  </SectionTableCard>;
}

/* ═════════ src/components/shell/SectionLearningTab.tsx (مدمج) ═════════ */
const text = (value: unknown) => {
  if (typeof value === 'string') return value.trim() || '—';
  if (value && typeof value === 'object' && 'ar' in value) return text((value as { ar?: unknown }).ar);
  return '—';
};
export function SectionLearningTab({ sectionId, color, colorLight, tab }: {
  sectionId: SectionId; color: string; colorLight: string; tab: LearningTab;
}) {
  const router = useRouter();
  const [rows, setRows] = useState<Record<string, any>[] | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setRows(null); setError(false);
    void loadSectionLearning(tab, {signal: controller.signal}).then(data => {
      if (!controller.signal.aborted) setRows(data);
    }).catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [tab, attempt]);
  const academy = tab === 'academy', path = `/${sectionId}/${tab}`;
  return <SectionTableCard title={academy ? 'دروس الأكاديمية' : 'المكتبة'}
    subtitle="المحتوى المنشور مشترك بين الأقسام حاليًا، وليس مصنّفًا حسب القسم."
    icon={academy ? GraduationCap : BookOpen} sectionId={sectionId} color={color}
    actions={<AddButton label={academy ? 'فتح الأكاديمية' : 'فتح المكتبة'} href={path} color={color} colorLight={colorLight} />}>
    {error ? <ErrorState description="تعذّر تحميل المحتوى. حاول مرة أخرى." onRetry={() => setAttempt(n => n + 1)} />
      : rows === null ? <p role="status">جاري تحميل المحتوى…</p>
      : rows.length === 0 ? <p>لا يوجد محتوى منشور حاليًا.</p>
      : <Table className="table"><THead><TR><TH>العنوان</TH><TH>التصنيف</TH><TH>{academy ? 'الوصول' : 'المؤلف'}</TH>{!academy && <TH>عدد الصفحات</TH>}</TR></THead>
        <TBody>{rows.map((row) => <TableRowWithHover key={row.id} color={color}
          {...(academy && typeof row.id === 'string' ? { onOpen: () => router.push(`${path}/${encodeURIComponent(row.id)}`) } : {})}>
          <TD>{text(row.title)}</TD><TD>{text(row.categoryName)}</TD><TD>{academy ? (row.isFree ? 'مجاني' : 'غير مجاني') : text(row.author)}</TD>
          {!academy && <TD>{Number.isFinite(Number(row.pageCount)) && row.pageCount != null ? row.pageCount : '—'}</TD>}
        </TableRowWithHover>)}</TBody></Table>}
  </SectionTableCard>;
}

/* ═════════ src/components/shell/SectionPage.tsx (مدمج) ═════════ */
export function SectionPage({ section, rawMaterials, formulas, products, suppliers, recentProduction, totals, formulaEmojis = {} }: SectionPageProps) {
  const router = useRouter();
  const toast = useToast();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const activeTab = searchParams.get('tab') || 'overview';
  const { insights, loading: insightsLoading, error: insightsError, retry: retryInsights } = useSectionInsights(section.id as SectionId);
  const [category, setCategory] = useState<string>();
  const [orderUnit, setOrderUnit] = useState('');
  const [labUnits, setLabUnits] = useState<LabUnit[]>([]);
  const orderUnitSymbol = labUnits.find(u => u.id === orderUnit)?.symbol || '';
  const [labSaving, setLabSaving] = useState(false);
  const [savedLabId, setSavedLabId] = useState('');
  const labSaveKey = useRef<{payload: string; key: string} | null>(null);
  const [rawQuery, setRawQuery] = useState('');
  const [rawLowOnly, setRawLowOnly] = useState(false);
  const [detailsRaw, setDetailsRaw] = useState<SectionPageProps['rawMaterials'][number] | null>(null);
  const [supplierQuery, setSupplierQuery] = useState('');
  const [formulaQuery, setFormulaQuery] = useState('');
  const [productQuery, setProductQuery] = useState('');
  const [productCategory, setProductCategory] = useState('الكل');
  const [productionQuery, setProductionQuery] = useState('');
  const [productionStatus, setProductionStatus] = useState('الكل');
  // معمل المنتجات: حالة محلية محسوبة من بيانات القسم المعروضة (بلا تخزين أو واجهة جديدة)
  const [labName, setLabName] = useState('');
  const [labDate, setLabDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [batchInput, setBatchInput] = useState('100');
  const batchSize = parseLabNumber(batchInput);
  type LabMaterial = SectionPageProps['rawMaterials'][number] & {unitId: string};
  const [labIngredients, setLabIngredients] = useState<LabMaterial[]>([]);
  const [ingredientPercents, setIngredientPercents] = useState<Record<string, string>>({});
  const [selectedIngredient, setSelectedIngredient] = useState('');
  const [labMaterials, setLabMaterials] = useState<LabMaterial[] | null>(null);
  const [labMaterialsError, setLabMaterialsError] = useState(false);
  const [labLoadAttempt, setLabLoadAttempt] = useState(0);
  const [labCostInputs, setLabCostInputs] = useState({ packaging: '0', labor: '0', electricity: '0', overhead: '0', lossPct: '0', marginPct: '0' });
  const labCosts = { packaging: parseLabNumber(labCostInputs.packaging), labor: parseLabNumber(labCostInputs.labor), electricity: parseLabNumber(labCostInputs.electricity), overhead: parseLabNumber(labCostInputs.overhead), lossPct: parseLabNumber(labCostInputs.lossPct), marginPct: parseLabNumber(labCostInputs.marginPct) };

  // Fetch the complete bounded section catalog when entering the lab. Never use
  // stale or partial records after a failed reload or section switch.
  useEffect(() => {
    if (activeTab !== 'formula-lab') return;
    const controller = new AbortController();
    setLabMaterials(null); setLabMaterialsError(false); setLabUnits([]); setOrderUnit(''); setSavedLabId(''); labSaveKey.current = null;
    setLabIngredients([]); setIngredientPercents({}); setSelectedIngredient('');
    void Promise.all([
      loadSectionLabMaterials(section.id as SectionId, { signal: controller.signal }),
      fetch('/api/units', {signal: controller.signal, cache:'no-store'}).then(async response => {
        const body = await response.json();
        if (!response.ok || !body?.success || !Array.isArray(body.data)) throw new Error('units unavailable');
        const units = body.data as LabUnit[];
        if (!units.length || units.some(u => !u || typeof u.id !== 'string' || typeof u.symbol !== 'string') || new Set(units.map(u => u.id)).size !== units.length) throw new Error('invalid units');
        return units;
      }),
    ]).then(([rows, units]) => {
      if (!controller.signal.aborted) { setLabUnits(units); setOrderUnit(units.find(u => u.symbol === 'كجم')?.id || units[0].id); setLabMaterials(rows.map(r => ({...mapSectionMaterial(r), unitId: typeof r.unitId === 'string' ? r.unitId : ''}))); }
    }).catch(() => { if (!controller.signal.aborted) setLabMaterialsError(true); });
    return () => controller.abort();
  }, [activeTab, section.id, labLoadAttempt]);

  const ingredientKey = (r: SectionPageProps['rawMaterials'][number]) => r.id || r.code || r.name;
  const labEstimate = calculateLabEstimate({
    batchSize, unit: orderUnit, costs: labCosts, units: labUnits,
    ingredients: labIngredients.map(r => ({ percent: parseLabNumber(ingredientPercents[ingredientKey(r)] ?? ''), unit: r.unitId, price: r.price })),
  });
  const labMessages = {
    batch: 'أدخل حجم طلبية موجبًا وصالحًا.', ingredients: 'اختر مادة خام واحدة على الأقل.',
    percent: 'يجب أن تكون نسبة كل مكون بين 0 و100%.', total: 'يجب أن يكون مجموع نسب المكونات 100%.',
    unit: 'الوحدات غير متوافقة أو معامل التحويل غير متاح؛ لا يُحوّل الوزن إلى حجم دون كثافة.',
    price: 'سعر خامة مفقود أو غير صالح.', costs: 'أدخل تكاليف ونسبًا غير سالبة وصالحة.',
    overflow: 'الأرقام كبيرة جدًا للحساب؛ راجع المدخلات.',
  };

  const saveLabFormula = async () => {
    const name = labName.trim();
    const ingredients = labIngredients.map(r => ({rawMaterialId:r.id || '', unitId:r.unitId, percentage:String(parseLabNumber(ingredientPercents[ingredientKey(r)] ?? ''))}));
    if (!name || !labEstimate.ok || !labMaterials || ingredients.some(i => !i.rawMaterialId || !i.unitId || Number(i.percentage) <= 0 || !/^\d{1,9}(?:\.\d{1,6})?$/.test(i.percentage)) || !/^\d{1,9}(?:\.\d{1,4})?$/.test(String(batchSize))) {
      toast.warning('راجع البيانات', 'أدخل اسمًا وحجمًا صالحًا ونسبًا موجبة بدقة حتى 6 منازل، وتأكد من صحة الحساب.'); return;
    }
    const payload = JSON.stringify({section:section.id,name,baseBatchSize:String(batchSize),batchUnitId:orderUnit,ingredients});
    if (!labSaveKey.current || labSaveKey.current.payload !== payload) labSaveKey.current = {payload,key:crypto.randomUUID()};
    setLabSaving(true);
    try {
      const response = await fetch('/api/lab-formulas',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':labSaveKey.current.key},body:payload});
      const body = await response.json();
      if (!response.ok || !body.success || !body.data?.id) throw new Error(body.error || 'تعذر الحفظ');
      setSavedLabId(body.data.id);
      toast.success('تم حفظ مسودة التركيبة', 'حُفظ الاسم والحجم والوحدة والمكونات والنسب فقط. التكاليف والتصنيف والتاريخ تقديرية ولم تُحفظ.');
    } catch (error) { toast.error('لم يتأكد الحفظ', error instanceof Error ? error.message : 'تحقق من الاتصال وأعد المحاولة دون تغيير البيانات'); }
    finally { setLabSaving(false); }
  };

  const addLabIngredient = () => {
    const next = labMaterials?.find((r) => ingredientKey(r) === selectedIngredient && !labIngredients.some((x) => ingredientKey(x) === ingredientKey(r)));
    if (!next) {
      toast.info('المكونات', 'اختر مادة خام متاحة أولاً');
      return;
    }
    setLabIngredients((prev) => [...prev, next]);
    setIngredientPercents((prev) => ({ ...prev, [ingredientKey(next)]: '0' }));
    setSelectedIngredient('');
  };
  const removeLabIngredient = (key: string) => {
    setLabIngredients((prev) => prev.filter((r) => ingredientKey(r) !== key));
    setIngredientPercents((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const selectedCategory = category ?? formulas[0]?.category ?? section.name;
  const c = section.color; const cl = section.colorLight;
  const base = `/${section.id}`;
  /* رابط المخازن من تعريف القائمة الجانبية نفسه — أي تغيير في المسار ينعكس هنا تلقائياً. */
  const inventoryHref = buildSectionNav(section.id as SectionId).find((item) => item.key === 'inventory')?.href ?? `${base}/inventory`;

  const booksHref = buildSectionNav(section.id as SectionId).find((item) => item.key === 'books')?.href ?? `${base}/books`;

  /** بحث/فلترة تبويب المواد الخام — تعمل على البيانات الحقيقية دون تغيير الشكل الافتراضي. */
  const rawSearch = rawQuery.trim().toLowerCase();
  const rawFilterActive = rawSearch.length > 0 || rawLowOnly;
  const filteredRawMaterials = useMemo(
    () =>
      rawMaterials
        .map((r) => ({
          ...r,
          code: r.code || '',
          scientificName: r.scientificName ?? '',
          unitPrice: r.price ?? null,
          reserved: r.reserved ?? null,
          available: r.available ?? null,
        }))
        .filter(
          (r) =>
            (!rawLowOnly || r.status === 'منخفض') &&
            (!rawSearch ||
              r.name.toLowerCase().includes(rawSearch) ||
              r.code.toLowerCase().includes(rawSearch) ||
              r.scientificName.toLowerCase().includes(rawSearch) ||
              r.unit.toLowerCase().includes(rawSearch)),
        ),
    [rawMaterials, rawSearch, rawLowOnly],
  );

  /** بحث الموردين والتركيبات — نفس نمط المواد الخام: يعمل على البيانات الحقيقية. */
  const supplierSearch = supplierQuery.trim().toLowerCase();
  const filteredSuppliers = useMemo(
    () =>
      suppliers.filter(
        (s) =>
          !supplierSearch ||
          s.name.toLowerCase().includes(supplierSearch) ||
          s.material.toLowerCase().includes(supplierSearch) ||
          s.phone.toLowerCase().includes(supplierSearch),
      ),
    [suppliers, supplierSearch],
  );
  const formulaSearch = formulaQuery.trim().toLowerCase();
  const filteredFormulas = useMemo(
    () =>
      formulas.filter(
        (f) =>
          !formulaSearch ||
          f.name.toLowerCase().includes(formulaSearch) ||
          f.category.toLowerCase().includes(formulaSearch) ||
          f.status.toLowerCase().includes(formulaSearch),
      ),
    [formulas, formulaSearch],
  );

  /** بحث/فلترة المنتجات — «الكل» تعني بلا فلترة تصنيف. */
  const productSearch = productQuery.trim().toLowerCase();
  const filteredProducts = useMemo(
    () =>
      products.filter(
        (p) =>
          (!productSearch ||
            p.name.toLowerCase().includes(productSearch) ||
            p.category.toLowerCase().includes(productSearch)) &&
          (productCategory === 'الكل' || p.category === productCategory),
      ),
    [products, productSearch, productCategory],
  );

  /** بحث/فلترة طلبات التصنيع بالطلبية أو المنتج أو الحالة. */
  const productionSearch = productionQuery.trim().toLowerCase();
  const filteredProduction = useMemo(
    () =>
      recentProduction.filter(
        (b) =>
          (!productionSearch ||
            b.batch.toLowerCase().includes(productionSearch) ||
            b.product.toLowerCase().includes(productionSearch) ||
            b.status.toLowerCase().includes(productionSearch)) &&
          (productionStatus === 'الكل' || b.status === productionStatus),
      ),
    [recentProduction, productionSearch, productionStatus],
  );

  /** تصدير حقيقي لبيانات المواد الخام المعروضة في اللوحة (لا مجرد إشعار). */
  const exportRawMaterials = () => {
    downloadJson(rawMaterials, `raw-materials-${section.id}.json`);
    toast.success('تصدير مواد خام', `تم تصدير ${rawMaterials.length} مادة`);
  };

  /** نسخ ملخص التركيبات والمنتجات المعروضة في اللوحة إلى الحافظة. */
  const copyFormulaSummary = async () => {
    const summary = [
      `ملخص ${section.name}`,
      'التركيبات:',
      ...formulas.map((f, i) => `${i + 1}. ${f.name} — ${f.category} (${f.ingredients == null ? 'عدد المكونات غير متاح' : `${f.ingredients} مكون`}) — ${f.status}`),
      'المنتجات:',
      ...products.map((p, i) => `${i + 1}. ${p.name} — ${p.category} — ${p.price == null ? 'السعر غير متاح' : formatCurrency(p.price)} — مخزون ${p.stock ?? 'غير متاح'}`),
    ].join('\n');
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(summary);
      toast.success('تم نسخ التركيبة', `تم نسخ ${formulas.length} تركيبة و${products.length} منتج`);
    } catch {
      toast.error('تعذّر نسخ التركيبة', 'تحقق من صلاحيات المتصفح وحاول مرة أخرى');
    }
  };

  // جولة ٦١: تنبيهات ومهام اللوحة + تاب نشاط القسم — من بيانات الصفحة المعروضة نفسها
  const [activityTab, setActivityTab] = useState<'formulas' | 'products' | 'production'>('formulas');
  const lowStockMaterials = rawMaterials.filter((r) => r.status === 'منخفض');
  const lowStockProducts = products.filter((p) => p.stock != null && p.stock <= 5);
  const draftFormulasCount = formulas.filter((f) => f.status === 'مسودة').length;
  const plannedBatchesCount = recentProduction.filter((b) => b.status === 'مخطط').length;
  const overdueDebtsCount = insights?.debts?.overdue ?? 0;
  const monthlySalesSeries = insights?.sales?.monthly ?? [];
  const curMonthSales = monthlySalesSeries.length ? monthlySalesSeries[monthlySalesSeries.length - 1].sales : 0;
  const prevMonthSales = monthlySalesSeries.length > 1 ? monthlySalesSeries[monthlySalesSeries.length - 2].sales : 0;
  const bestMonthSales = monthlySalesSeries.reduce((m, r) => Math.max(m, r.sales), 0);
  const momChangePct = prevMonthSales > 0 ? ((curMonthSales - prevMonthSales) / prevMonthSales) * 100 : null;
  const dashboardAlerts: React.ReactNode[] = [
    ...(lowStockMaterials.length > 0 ? [<Link key="lowmat" href={inventoryHref} className="flex flex-wrap items-center gap-2 rounded-xl border border-[color:var(--c-red-300)] px-3 py-2 text-sm font-semibold no-underline" style={{ color: 'var(--text-primary)', background: 'color-mix(in srgb, var(--sp-red-600) 7%, transparent)' }}><AlertTriangle size={18} color="var(--sp-red-600)" /><span>مخزون منخفض في <b><CountText value={lowStockMaterials.length} /></b> خامة: {lowStockMaterials.slice(0, 3).map((r) => r.name).join('، ')}{lowStockMaterials.length > 3 ? '…' : ''}</span></Link>] : []),
    ...(lowStockProducts.length > 0 ? [<Link key="lowprod" href={inventoryHref} className="flex flex-wrap items-center gap-2 rounded-xl border border-[color:var(--c-red-300)] px-3 py-2 text-sm font-semibold no-underline" style={{ color: 'var(--text-primary)', background: 'color-mix(in srgb, var(--sp-red-600) 7%, transparent)' }}><Package size={18} color="var(--sp-red-600)" /><span>منتجات على وشك النفاد: <b><CountText value={lowStockProducts.length} /></b> ({lowStockProducts.slice(0, 3).map((p) => p.name).join('، ')}{lowStockProducts.length > 3 ? '…' : ''})</span></Link>] : []),
    ...(overdueDebtsCount > 0 ? [<Link key="debts" href={`${pathname}?tab=debts`} className="flex flex-wrap items-center gap-2 rounded-xl border border-[color:var(--c-amber-300)] px-3 py-2 text-sm font-semibold no-underline" style={{ color: 'var(--text-primary)', background: 'color-mix(in srgb, var(--sp-amber-600) 8%, transparent)' }}><Wallet size={18} color="var(--sp-amber-600)" /><span>ديون متأخرة لدى <b><CountText value={overdueDebtsCount} /></b> عميل — إجمالي المستحقات <MoneyAmount plain value={insights?.debts?.total ?? 0} /></span></Link>] : []),
    ...(draftFormulasCount > 0 ? [<Link key="drafts" href={`${pathname}?tab=formulas`} className="flex flex-wrap items-center gap-2 rounded-xl border border-[color:var(--c-violet-300)] px-3 py-2 text-sm font-semibold no-underline" style={{ color: 'var(--text-primary)', background: 'color-mix(in srgb, var(--sp-violet-600) 7%, transparent)' }}><Beaker size={18} color="var(--sp-violet-600)" /><span>تركيبات مسودة بانتظار الاكتمال: <b><CountText value={draftFormulasCount} /></b></span></Link>] : []),
    ...(plannedBatchesCount > 0 ? [<Link key="planned" href={`${pathname}?tab=production`} className="flex flex-wrap items-center gap-2 rounded-xl border border-[color:var(--c-cyan-300)] px-3 py-2 text-sm font-semibold no-underline" style={{ color: 'var(--text-primary)', background: 'color-mix(in srgb, var(--sp-cyan-600) 7%, transparent)' }}><Factory size={18} color="var(--sp-cyan-600)" /><span>دفعات تصنيع مخططة لم تبدأ بعد: <b><CountText value={plannedBatchesCount} /></b></span></Link>] : []),
  ];
  const hasDashboardAlerts = dashboardAlerts.length > 0 || monthlySalesSeries.length > 1;

  const quickActions = [
    { label: 'إضافة مادة خام', href: `?tab=raw`, icon: <FlaskConical size={24} /> },
    { label: 'تركيبة جديدة', href: `?tab=formula-lab`, icon: <Beaker size={24} /> },
    { label: 'بدء تصنيع', href: `?tab=production`, icon: <Factory size={24} /> },
    { label: 'فاتورة جديدة', href: `?tab=invoices`, icon: <FileText size={24} /> },
    { label: 'بيع POS', href: `${base}/pos`, icon: <ShoppingCart size={24} /> },
    { label: 'تسجيل مصروف', href: `?tab=expenses`, icon: <Wallet size={24} /> },
    { label: 'أمر شراء', href: `${base}/purchases/new`, icon: <Truck size={24} /> },
  ];
  const tabColors: Record<string, { color: string; colorLight: string }> = {
    overview: { color: c, colorLight: cl },
    dashboard: { color: c, colorLight: cl },
    raw: { color: 'var(--sp-blue-600)', colorLight: 'var(--sp-blue-400)' },
    suppliers: { color: 'var(--sp-teal-600)', colorLight: 'var(--sp-teal-400)' },
    formulas: { color: 'var(--sp-purple-600)', colorLight: 'var(--sp-violet-400)' },
    'formula-lab': { color: 'var(--sp-amber-500)', colorLight: 'var(--sp-amber-400)' },
    products: { color: 'var(--sp-green-600)', colorLight: 'var(--sp-green-400)' },
    production: { color: 'var(--sp-cyan-600)', colorLight: 'var(--sp-cyan-400)' },
    sales: { color: 'var(--sp-lime-500)', colorLight: 'var(--sp-lime-400)' },
    invoices: { color: 'var(--sp-red-500)', colorLight: 'var(--sp-red-400)' },
    customers: { color: 'var(--sp-indigo-500)', colorLight: 'var(--sp-indigo-400)' },
    debts: { color: 'var(--sp-pink-500)', colorLight: 'var(--sp-pink-300)' },
    expenses: { color: 'var(--sp-yellow-500)', colorLight: 'var(--sp-yellow-400)' },
    reports: { color: 'var(--sp-fuchsia-500)', colorLight: 'var(--sp-fuchsia-400)' },
    academy: { color: 'var(--sp-pink-500)', colorLight: 'var(--sp-pink-400)' },
    books: { color: 'var(--sp-teal-500)', colorLight: 'var(--sp-teal-400)' },
    settings: { color: 'var(--sp-gray-500)', colorLight: 'var(--sp-gray-400)' },
  };
  const tc = tabColors[activeTab] || { color: c, colorLight: cl };
  const tColor = tc.color;
  const tLight = tc.colorLight;

  return (
    <div className="space-y-8 sp-page form-tinted" data-section={section.id}
      style={{ ['--sp-c' as string]: c, ['--sp-cl' as string]: cl, ['--sp-tc' as string]: tColor, ['--sp-tcl' as string]: tLight } as React.CSSProperties}>
      {activeTab !== 'overview' && activeTab !== 'dashboard' && (
      <SectionHeaderBar
        title={section.name}
        subtitle={section.description}
        icon={section.icon}
        color={c}
        colorLight={cl}
        hideSearch
        hideFilter
        hideSelect
        hideImportExport
        hideStats
        search={{ value: '', onChange: () => {} }}
        filtersOpen={false}
        onToggleFilters={() => {}}
      />
      )}
      {(activeTab === 'overview' || activeTab === 'dashboard') && (
        <>
          <HomeWelcomeBanner booksHref={booksHref} sectionName={section.name} sectionDescription={section.description} image={section.image} />

          <SectionDashboardInsights
            sectionId={section.id}
            sectionName={section.name}
            color={c}
            colorLight={cl}
            insights={insights}
            loading={insightsLoading}
            error={insightsError}
            onRetry={retryInsights}
            inventoryHref={inventoryHref}
            counts={totals}
          />

          {hasDashboardAlerts && (
            <FormCard className="animate-slide-up" title="تنبيهات ومهام" subtitle="ما يحتاج تدخلًا الآن" icon={AlertTriangle} accent="var(--sp-red-600)">
              <div className="space-y-2">
                {dashboardAlerts}
                {monthlySalesSeries.length > 1 && (
                  <div className="rounded-xl border border-[color:var(--ds-border)] px-3 py-2 text-sm">
                    <div className="flex flex-wrap items-center gap-2 font-semibold">
                      <TrendingUp size={18} color={c} />
                      <span>مبيعات {monthlySalesSeries[monthlySalesSeries.length - 1].month}: <MoneyAmount plain value={curMonthSales} /></span>
                      <span className="text-[var(--text-secondary)]">مقابل الشهر السابق <MoneyAmount plain value={prevMonthSales} />{momChangePct != null && <> (<b><PercentText value={momChangePct} /></b> عن الشهر السابق)</>}</span>
                    </div>
                    <div className="mt-2"><ProgressBar progress={bestMonthSales > 0 ? (curMonthSales / bestMonthSales) * 100 : 0} color={c} colorLight={cl} /></div>
                    <p className="m-0 mt-1 text-[var(--text-secondary)]">نسبة مبيعات الشهر الحالي من أفضل شهر مسجل ({monthlySalesSeries.reduce((m, r) => (r.sales >= m.sales ? r : m), monthlySalesSeries[0]).month})</p>
                  </div>
                )}
              </div>
            </FormCard>
          )}

          <FormCard
            className="animate-slide-up sp-auto-11"
            title="إجراءات سريعة"
            subtitle="أقصر طريق لأهم العمليات"
            icon={ShoppingCart}
          ><div className="qa-strip-grid">{quickActions.map((action, index) => (<QuickActionLink key={action.label} action={action} index={index} sectionColor={c} />))}</div></FormCard>
          <FormCard className="animate-slide-up" title={`نشاط القسم - ${section.name}`} subtitle="أحدث التركيبات والمنتجات ودفعات التصنيع" icon={Beaker} accent="var(--sp-violet-600)" bodyClassName="p-0"
            actions={<SectionLink label="عرض الكل" color="var(--sp-violet-600)" href={activityTab === 'formulas' ? `${pathname}?tab=formulas` : activityTab === 'products' ? `${pathname}?tab=products` : `${pathname}?tab=production`} />}>
            <div className="flex flex-wrap gap-2 px-4 pt-3 pb-1" role="tablist" aria-label="نشاط القسم">
              {([['formulas', 'التركيبات', Beaker], ['products', 'المنتجات', Package], ['production', 'التصنيع', Factory]] as const).map(([key, label, Icon]) => (
                <button key={key} type="button" role="tab" aria-selected={activityTab === key} onClick={() => setActivityTab(key)} className="dsr-chip inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-bold cursor-pointer" style={activityTab === key ? { background: 'var(--sp-violet-600)', color: '#fff' } : undefined}>
                  <Icon size={16} /> {label}
                </button>
              ))}
            </div>
            <div className="space-y-1 pb-2">
              {activityTab === 'formulas' && <>{formulas.slice(0, 4).map((f, i) => (<Link key={f.id || i} href={f.id ? `${base}/formulas/${encodeURIComponent(f.id)}` : `${base}/formulas`}><ListItem name={f.name} subtitle={<><span>{f.category}</span> • {f.ingredients == null ? 'عدد المكونات غير متاح' : <><CountText value={f.ingredients} /> مكون</>}</>} badge={f.status} emoji={formulaEmojis[f.name] || '🧪'} color="var(--sp-violet-600)" /></Link>))}{formulas.length === 0 && <p className="px-4 py-3 text-sm text-[var(--text-secondary)] m-0">لا توجد تركيبات بعد.</p>}</>}
              {activityTab === 'products' && <>{products.slice(0, 4).map((p, i) => (<ListItem key={i} name={p.name} subtitle={<><span>{p.category}</span> • مخزون: {p.stock == null ? '—' : <NumberText value={p.stock} />}</>} value={p.price == null ? '—' : <MoneyAmount plain value={p.price} />} emoji="📦" color="var(--sp-orange-500)" />))}{products.length === 0 && <p className="px-4 py-3 text-sm text-[var(--text-secondary)] m-0">لا توجد منتجات بعد.</p>}</>}
              {activityTab === 'production' && <>{recentProduction.slice(0,4).map((b,i)=>(<ListItem key={b.id || i} name={b.product} subtitle={<>{b.qty == null ? 'الكمية غير متاحة' : <NumberText value={b.qty} />}{b.progress !== null && <> • كمية منتجة: <PercentText value={b.progress} /></>}</>} badge={b.status} emoji={<CountText value={i + 1} />} color="var(--sp-cyan-600)" />))}{recentProduction.length === 0 && <p className="px-4 py-3 text-sm text-[var(--text-secondary)] m-0">لا توجد دفعات تصنيع بعد.</p>}</>}
            </div>
          </FormCard>
        </>
      )}

      {(() => {
        const previews = {
          raw: { shown: rawMaterials.length, total: totals.rawMaterials, href: `${base}/raw-materials`, name: 'الخامات' },
          formulas: { shown: formulas.length, total: totals.formulas, href: `${base}/formulas`, name: 'التركيبات' },
          products: { shown: products.length, total: totals.products, href: `${base}/products`, name: 'المنتجات' },
          suppliers: { shown: suppliers.length, total: totals.suppliers, href: `${base}/suppliers`, name: 'الموردين' },
          production: { shown: recentProduction.length, total: totals.production, href: `${base}/production`, name: 'دفعات التصنيع' },
        };
        const preview = previews[activeTab as keyof typeof previews];
        return preview && preview.total > preview.shown ? <div role="note" className="rounded-lg border border-[var(--border-color)] p-4 text-sm">
          تعرض هذه الصفحة {preview.shown} من أصل {preview.total} سجلًا. البحث والتصفية هنا ضمن المعروض فقط.{' '}
          <Link href={preview.href} className="font-bold underline">افتح قائمة {preview.name} الكاملة</Link>
        </div> : null;
      })()}
      {activeTab === 'raw' && (
        <div className="space-y-6">
          <FormCard title={`المواد الخام (${rawFilterActive ? `${filteredRawMaterials.length} من ${rawMaterials.length}` : rawMaterials.length}) - ${section.name}`}
            icon={FlaskConical} accent={c}
            actions={<div className="sp-auto-43">
                <Link href={`${base}/raw-materials`} className="lab-shine bravo-sp-lab-action secp-auto-3" style={{ ['--secp-dyn-5' as string]: `var(--px-1-5) solid ${tColor}25`, ['--sp-action-color' as string]: tColor, ['--sp-action-shadow' as string]: `0 var(--px-8) var(--px-16) -4px ${tColor}66` }}>📥 استيراد</Link>
                <Button bare type="button" onClick={exportRawMaterials} className="lab-shine bravo-sp-lab-action secp-auto-3" style={{ ['--secp-dyn-5' as string]: `var(--px-1-5) solid ${tColor}25`, ['--sp-action-color' as string]: tColor, ['--sp-action-shadow' as string]: `0 var(--px-8) var(--px-16) -4px ${tColor}66` }}>📤 تصدير</Button>
                <AddButton label="إضافة مادة" color={tColor} colorLight={tLight} href={`${base}/raw-materials/new`} />
              </div>}>
            <div className="space-y-5">
              <div className="sp-auto-44">
                <div className="sp-auto-45">
                  <Search size={18} className="sp-auto-46" />
                  <TextField plain ariaLabel="بحث في المواد الخام" value={rawQuery} placeholder="🔍 ابحث بالاسم، الكود، الاسم العلمي..." className="sp-auto-47" onChange={setRawQuery} />
                </div>
                <div
                  role="button"
                  tabIndex={0}
                  aria-pressed={rawLowOnly}
                  onKeyDown={(e)=>{ if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setRawLowOnly(v => !v); } }}
                  onClick={()=>setRawLowOnly(v => !v)}
                  className="lab-shine bravo-sp-lab-action secp-auto-4"

                 style={{ ['--secp-dyn-6' as string]: `var(--px-1-5) solid ${rawLowOnly ? tColor : `${tColor}20`}`, ['--secp-dyn-7' as string]: rawLowOnly ? tColor : undefined, ['--secp-dyn-8' as string]: rawLowOnly ? 'white' : undefined, ['--sp-action-color' as string]: tColor, ['--sp-action-shadow' as string]: `0 var(--px-8) var(--px-16) calc(-1 * var(--px-4)) ${tColor}66` }}>🔧 {rawLowOnly ? 'منخفض فقط' : 'فلترة'}</div>
              </div>
              {rawFilterActive && filteredRawMaterials.length === 0 ? (
                <p className="text-center font-bold text-[color:var(--c-slate-500)] py-8">
                  لا توجد مواد خام مطابقة {rawLowOnly ? 'للفلتر «منخفض فقط»' : 'للبحث الحالي'}
                </p>
              ) : (
              <div className="table-container overflow-x-auto">
              <Table className="table">
                <THead>
                  <TR>
                    <TH className="sp-auto-48">الكود</TH>
                    <TH className="sp-auto-48">اسم المادة</TH>
                    <TH className="sp-auto-48">التصنيف</TH>
                    <TH className="sp-auto-48">السعر</TH>
                    <TH className="sp-auto-48">الكمية</TH>
                    <TH className="sp-auto-48">الحالة</TH>
                    <TH className="sp-auto-48">الإجراءات</TH>
                  </TR>
                </THead>
                <TBody>
                  {filteredRawMaterials.map((r, index) => (
                    <TableRowWithHover key={r.id || `${r.code}-${index}`} color={c} onOpen={() => setDetailsRaw(r)}>
                      <TD className="sp-auto-49">{r.code || '—'}</TD>
                      <TD>
                        <div>
                          <p className="sp-auto-50">{r.name}</p>
                          <p className="sp-auto-51">{r.unit} • علمي</p>
                        </div>
                      </TD>
                      <TD><span className="sp-auto-52">{section.name}</span></TD>
                      <TD className="sp-auto-53">{r.unitPrice !== null ? <><MoneyAmount plain value={r.unitPrice} />/{r.unit}</> : '—'}</TD>
                      <TD>
                        <div>
                          <p className="sp-auto-54">{r.stock == null ? '—' : <NumberText value={r.stock} />} {r.unit || '—'}</p>
                          <p className="sp-auto-55">محجوز: {r.reserved !== null ? <CountText value={r.reserved} /> : '—'} | متاح: {r.available !== null ? <CountText value={r.available} /> : '—'}</p>
                        </div>
                      </TD>
                      <TD><StatusBadge status={r.status} /></TD>
                      <TD>
                        <div className="sp-auto-56">

                          {r.id && <Button variant="row" bare type="button" onClick={()=> router.push(`${base}/raw-materials/${encodeURIComponent(r.id!)}/edit`)} title="تعديل" className="secp-auto-6"  style={{ ['--secp-dyn-10' as string]: 'var(--sp-amber-600)', ['--btn-c' as string]: 'var(--sp-amber-600)' }}><Pencil size={17} /><span>تعديل</span></Button>}
                          <Button variant="row" bare type="button" onClick={()=> { toast.info('حذف المادة', `انتقل لصفحة المواد الخام لحذف «${r.name}» نهائياً`); router.push(`${base}/raw-materials`); }} title="حذف" className="secp-auto-7"  style={{ ['--secp-dyn-4' as string]: 'var(--sp-red-600)', ['--btn-c' as string]: 'var(--sp-red-600)' }}><Trash2 size={17} /><span>حذف</span></Button>
                        </div>
                      </TD>
                    </TableRowWithHover>
                  ))}
                </TBody>
              </Table>
              </div>
              )}
            </div>
          </FormCard>
        </div>
      )}
      {activeTab === 'suppliers' && (
        <div className="space-y-6">
          <StatRow>
            {[
              { label: 'الموردون المعروضون', value: suppliers.length, icon: <Truck size={20} /> },
              { label: 'أرصدة الموردين المعروضين', value: suppliers.every(s => s.balance != null) ? <MoneyAmount plain value={suppliers.reduce((n, s) => n + (s.balance ?? 0), 0)} /> : '—', icon: <CreditCard size={20} /> },
              { label: 'مواد الموردين المعروضين', value: suppliers.every(s => s.materialsCount != null) ? suppliers.reduce((n, s) => n + (s.materialsCount ?? 0), 0) : '—', icon: <FlaskConical size={20} /> },
            ].map((s, i) => (
              <StatCard key={s.label} label={s.label} value={s.value} icon={s.icon} index={i} />
            ))}
          </StatRow>
          <FormCard title={`الموردون - ${section.name}`} icon={Truck} accent={c}
            actions={<div className="sp-auto-43">
                <div className="sp-auto-58">
                  <Search size={16} className="sp-auto-59" />
                  <TextField plain ariaLabel="بحث في الموردين" value={supplierQuery} placeholder="ابحث عن مورد..." className="sp-auto-60" onChange={setSupplierQuery} />
                </div>
                <AddButton label="إضافة مورد" color={c} colorLight={cl} href={`${base}/suppliers/new`} />
              </div>}>{supplierSearch.length > 0 && filteredSuppliers.length === 0 && (<p className="text-center font-bold text-[color:var(--c-slate-500)] py-8">لا يوجد موردون مطابقون لبحثك</p>)}<div className="grid grid-cols-1 sm:grid-cols-2 gap-5">{filteredSuppliers.map((s, i) => {
                  const accent = ['var(--sp-blue-600)', 'var(--sp-violet-600)', 'var(--sp-emerald-600)', 'var(--sp-amber-600)'][i % 4];
                  return (
                    <FormCard key={s.id || `${s.name}-${i}`} title={s.name} subtitle={s.material} icon={Truck} accent={accent}
                      className="sp-auto-61 hover:shadow-xl transition-all">
                      <div className="sp-auto-64">
                        <p className="sp-auto-68"><Phone size={12} /> {s.phone} • {section.name}</p>
                        <div className="sp-auto-69">
                          <div><p className="sp-auto-70">المواد</p><p className="sp-auto-71">{s.materialsCount ?? '—'}</p></div>
                          <div><p className="sp-auto-70">الرصيد</p><p className="sp-auto-71">{s.balance != null ? <MoneyAmount plain value={s.balance} /> : '—'}</p></div>
                        </div>
                        <div className="sp-auto-72">
                          {s.id && <><Link className="sp-auto-73" href={`${base}/suppliers/${encodeURIComponent(s.id)}`}>👁️ عرض التفاصيل</Link>
                          <Link className="sp-auto-74" href={`${base}/suppliers/${encodeURIComponent(s.id)}/materials`}>📦 المواد الخام</Link></>}
                        </div>
                      </div>
                    </FormCard>
                  );
                })}</div>
          </FormCard>
        </div>
      )}
      {activeTab === 'formulas' && (
        <div className="space-y-6">
          <FormCard title={`التركيبات (${formulas.length}) - ${section.name}`} icon={Beaker} accent="var(--sp-violet-600)"
            actions={<div className="sp-auto-43">
                <div className="page-header-search">
                  <Search size={15} aria-hidden="true" />
                  <TextField bare ariaLabel="بحث في التركيبات" value={formulaQuery} placeholder="ابحث في التركيبات..." className="hdr-search-input header-search-input" onChange={setFormulaQuery} />
                </div>
                <AddButton label="تركيبة جديدة" color="var(--sp-violet-600)" colorLight="var(--sp-violet-400)" href={`${base}/formulas/new`} />
              </div>}
            footer={<div className="sp-auto-76 flex items-center justify-between w-full"><span className="sp-auto-77">المعروض {formulas.length} من {totals.formulas} تركيبة في {section.name}</span><div className="sp-auto-43"><StatusBadge label={`✓ ${formulas.filter(f=>f.status==='معتمدة').length} معتمدة`} tone="green" /><StatusBadge label={`🧪 ${formulas.filter(f=>f.status==='تحت الاختبار').length} اختبار`} tone="blue" /></div></div>}>
            <div className="space-y-5">
              {formulaSearch.length > 0 && filteredFormulas.length === 0 ? (<p className="text-center font-bold text-[color:var(--c-slate-500)] py-8">لا توجد تركيبات مطابقة لبحثك</p>) : filteredFormulas.map((f, i) => (<Link key={f.id || i} href={f.id ? `${base}/formulas/${encodeURIComponent(f.id)}` : `${base}/formulas`}><ListItem name={f.name} subtitle={`${f.category} • ${f.ingredients == null ? 'عدد المكونات غير متاح' : `${f.ingredients} مكون`} • ${section.name}`} badge={f.status} emoji={formulaEmojis[f.name] || '🧪'} color="var(--sp-violet-600)" /></Link>))}
            </div>
          </FormCard>
        </div>
      )}
      {activeTab === 'formula-lab' && (
        <div className="space-y-6">
          <FormCard title={`معمل المنتجات - ${section.name}`} subtitle={`إنشاء وحساب تكاليف المنتجات - ${section.name}`} icon={Sparkles} accent="var(--sp-amber-600)"
            actions={<div className="sp-auto-43">
                <Button bare type="button" onClick={copyFormulaSummary} className="sp-auto-80" ariaLabel="نسخ ملخص التركيبات والمنتجات المعروضة">📋 نسخ الملخص</Button>
                <Button type="button" disabled={labSaving || !labMaterials} onClick={saveLabFormula}>{labSaving ? 'جاري الحفظ...' : 'حفظ مسودة التركيبة'}</Button>
                <AddButton label="فتح المعمل الكامل" color="var(--sp-amber-600)" colorLight="var(--sp-amber-400)" href={`${base}/formula-lab`} />
              </div>}>
            <p>الحساب تقريبي ويحوّل وحدات الوزن أو الحجم داخل النوع نفسه حسب معاملات قاعدة البيانات؛ لا يحوّل بين الوزن والحجم. الحفظ ينشئ مسودة بالاسم والحجم والوحدة والمكونات والنسب فقط، ولا يحفظ الأسعار أو التكاليف أو التصنيف أو التاريخ، ولا يعتمدها للتصنيع. عند تعذر تأكيد الحفظ أعد المحاولة دون تغيير البيانات لتجنب التكرار.</p>
            {labMaterialsError ? <ErrorState description="تعذّر تحميل خامات القسم. حاول مرة أخرى." onRetry={() => setLabLoadAttempt(n => n + 1)} /> : labMaterials === null ? <p role="status">جاري تحميل خامات القسم…</p> : <p>تم تحميل {labMaterials.length} خامة من القسم للاختيار. الأسعار وقت التحميل وقد تتغير.</p>}
            {savedLabId && <p role="status">حُفظت المسودة برقم {savedLabId}. <Link href={`${base}/formulas`}>فتح قائمة التركيبات</Link></p>}
            {!labEstimate.ok && <p role="alert">{labMessages[labEstimate.reason]} النتائج محجوبة حتى تصحيح البيانات.</p>}
            <span className="sr-only">لوحة حساب التركيبات</span>
          </FormCard>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <FormCard className="sp-auto-81" title="معلومات التركيبة" icon={Beaker} accent="var(--sp-amber-600)" bodyClassName="sp-auto-84">
                <div><label className="sp-auto-85">اسم التركيبة</label><TextField plain placeholder={`مثال: ${formulas[0]?.name || 'تركيبة جديدة'}`} value={labName} onChange={setLabName} className="sp-auto-86" /></div>
                <div><label className="sp-auto-85">التصنيف - {section.name}</label><Select value={selectedCategory} onChange={setCategory} options={[{ value: selectedCategory, label: selectedCategory }, { value: `${section.name} - مبتكر`, label: `${section.name} - مبتكر` }]} placeholder="اختر التصنيف" /></div>
                <div><label className="sp-auto-85">حجم الطلبية</label><div className="sp-auto-43"><TextField plain type="text" inputMode="decimal" lang="en" dir="ltr" value={batchInput} onChange={setBatchInput} className="sp-auto-87" /><Select value={orderUnit} onChange={setOrderUnit} options={labUnits.map((unit) => ({ value: unit.id, label: unit.symbol }))} placeholder="الوحدة" /></div></div>
                <div><label className="sp-auto-85">تاريخ الإنشاء</label><TextField plain type="date" value={labDate} onChange={setLabDate} className="sp-auto-88" /></div>
            </FormCard>
            <FormCard className="sp-auto-89" title="ملخص التركيبة الحالية" icon={BarChart3} accent="var(--sp-amber-600)" bodyClassName="sp-auto-91">
                <div className="sp-auto-92"><span className="sp-auto-93">المكونات المختارة</span><span className="sp-auto-94"><CountText value={labIngredients.length} /></span></div>
                <div className="sp-auto-95"><span className="sp-auto-96">مجموع النسب</span><span className="sp-auto-97">{labIngredients.every(r => Number.isFinite(parseLabNumber(ingredientPercents[ingredientKey(r)] ?? ''))) ? <PercentText value={labIngredients.reduce((sum, r) => sum + parseLabNumber(ingredientPercents[ingredientKey(r)] ?? ''), 0)} /> : '—'}</span></div>
                <div className="sp-auto-98"><span className="sp-auto-99">حجم الطلبية</span><span className="sp-auto-100">{Number.isFinite(batchSize) ? <NumberText value={batchSize} /> : '—'} {orderUnitSymbol}</span></div>
            </FormCard>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <FormCard className="sp-auto-81" title={`المكونات - ${section.name}`} icon={Layers} accent="var(--sp-amber-600)" bodyClassName="p-0"
              actions={<AddButton label="خامة جديدة" color="var(--sp-amber-600)" colorLight="var(--sp-amber-400)" href={`${base}/raw-materials/new`} />}>
                <Table className="table">
                  <THead><TR><TH className="sp-auto-101">المادة</TH><TH className="sp-auto-101">النسبة %</TH><TH className="sp-auto-101">الكمية</TH><TH className="sp-auto-101">التكلفة</TH><TH className="sp-auto-101">إجراء</TH></TR></THead>
                  <TBody>
                    {labIngredients.map((r)=>{
                      const key = ingredientKey(r);
                      const pct = parseLabNumber(ingredientPercents[key] ?? '');
                      const quantity = estimateIngredientQuantity(batchSize, pct);
                      const pricedQuantity = convertLabQuantity(quantity, orderUnit, r.unitId, labUnits);
                      return (
                      <TR key={key} className="sp-auto-102">
                        <TD><div className="sp-auto-103"><div className="sp-auto-104">🧪</div><span className="sp-auto-53">{r.name}</span></div></TD>
                        <TD><TextField plain type="text" inputMode="decimal" lang="en" dir="ltr" value={ingredientPercents[key] ?? ''} onChange={(v) => setIngredientPercents((prev) => ({ ...prev, [key]: v }))} className="sp-auto-105" ariaLabel={`نسبة ${r.name}`} /> %</TD>
                        <TD className="sp-auto-53">{Number.isFinite(batchSize) && batchSize > 0 && Number.isFinite(pct) && pct >= 0 && pct <= 100 && Number.isFinite(quantity) ? <NumberText value={quantity} /> : '—'} {orderUnitSymbol}</TD>
                        <TD className="sp-auto-106">{r.price != null && r.price >= 0 && pricedQuantity !== null && Number.isFinite(quantity) && quantity >= 0 && Number.isFinite(pricedQuantity * r.price) && pct >= 0 && pct <= 100 ? <MoneyAmount plain value={pricedQuantity! * r.price} /> : '—'}</TD>
                        <TD><Button bare type="button" onClick={() => removeLabIngredient(key)} className="sp-auto-107" ariaLabel={`إزالة ${r.name}`}>✕</Button></TD>
                      </TR>
                    );})}
                    {labIngredients.length === 0 && <TR><TD colSpan={5} className="sp-auto-108">لا توجد مكونات إضافية - ابدأ بإضافة المواد الخام للتركيبة</TD></TR>}
                  </TBody>
                </Table>
                <div className="sp-auto-109"><Select ariaLabel="اختر مادة خام لإضافتها" value={selectedIngredient} onChange={setSelectedIngredient} options={(labMaterials ?? []).filter(r => !labIngredients.some(x => ingredientKey(x) === ingredientKey(r))).map(r => ({ value: ingredientKey(r), label: `${r.name}${r.code ? ` • ${r.code}` : ''}${r.unit ? ` (${r.unit})` : ''}` }))} disabled={!labMaterials} placeholder="اختر مادة خام" /><Button bare type="button" onClick={addLabIngredient} className="sp-auto-110"><Plus size={16} /> إضافة مكون</Button></div>
            </FormCard>

            <div className="space-y-4">
              <FormCard className="sp-auto-89" title="حساب التكلفة" icon={Calculator} accent="var(--sp-amber-600)" bodyClassName="sp-auto-111">
                  <div><label className="sp-auto-112">تكلفة المواد الخام</label><div className="sp-auto-113"><TextField plain readOnly value={labEstimate.ok ? formatDisplayNumber(labEstimate.raw, 2) : '—'} className="sp-auto-114" ariaLabel="تكلفة المواد الخام" /><span className="sp-auto-115">{currencySymbol()}</span></div></div>
                  <div><label className="sp-auto-112">تكلفة التعبئة والتغليف</label><TextField plain type="text" inputMode="decimal" lang="en" dir="ltr" value={labCostInputs.packaging} onChange={(v) => setLabCostInputs((prev) => ({ ...prev, packaging: v }))} className="sp-auto-116" /></div>
                  <div><label className="sp-auto-112">تكلفة العمالة</label><TextField plain type="text" inputMode="decimal" lang="en" dir="ltr" value={labCostInputs.labor} onChange={(v) => setLabCostInputs((prev) => ({ ...prev, labor: v }))} className="sp-auto-116" /></div>
                  <div><label className="sp-auto-112">تكلفة الكهرباء</label><TextField plain type="text" inputMode="decimal" lang="en" dir="ltr" value={labCostInputs.electricity} onChange={(v) => setLabCostInputs((prev) => ({ ...prev, electricity: v }))} className="sp-auto-116" /></div>
                  <div><label className="sp-auto-112">المصروفات العامة</label><TextField plain type="text" inputMode="decimal" lang="en" dir="ltr" value={labCostInputs.overhead} onChange={(v) => setLabCostInputs((prev) => ({ ...prev, overhead: v }))} className="sp-auto-116" /></div>
                  <div><label className="sp-auto-112">نسبة الفاقد المتوقع %</label><div className="sp-auto-117"><TextField plain type="text" inputMode="decimal" lang="en" dir="ltr" value={labCostInputs.lossPct} onChange={(v) => setLabCostInputs((prev) => ({ ...prev, lossPct: v }))} className="sp-auto-118" /><span className="sp-auto-119">{Number.isFinite(labCosts.lossPct) ? labCosts.lossPct : '—'}%</span></div></div>
                  <div className="sp-auto-120"><div className="sp-auto-121"><span className="sp-auto-99">تكلفة الفاقد</span><span className="sp-auto-100">{labEstimate.ok ? <MoneyAmount plain value={labEstimate.loss} /> : '—'}</span></div></div>
            </FormCard>

              <FormCard className="sp-auto-122" title="ملخص التكلفة" icon={Receipt} accent="var(--sp-amber-600)" bodyClassName="sp-auto-125">
                  <div className="sp-auto-126"><span className="sp-auto-127">المواد الخام</span><span className="sp-auto-54">{labEstimate.ok ? <MoneyAmount plain value={labEstimate.raw} /> : '—'}</span></div>
                  <div className="sp-auto-126"><span className="sp-auto-127">الفاقد ({Number.isFinite(labCosts.lossPct) ? labCosts.lossPct : '—'}%)</span><span className="sp-auto-54">{labEstimate.ok ? <MoneyAmount plain value={labEstimate.loss} /> : '—'}</span></div>
                  <div className="sp-auto-126"><span className="sp-auto-127">التعبئة والتغليف</span><span className="sp-auto-54">{Number.isFinite(labCosts.packaging) ? <MoneyAmount plain value={labCosts.packaging} /> : '—'}</span></div>
                  <div className="sp-auto-126"><span className="sp-auto-127">العمالة</span><span className="sp-auto-54">{Number.isFinite(labCosts.labor) ? <MoneyAmount plain value={labCosts.labor} /> : '—'}</span></div>
                  <div className="sp-auto-126"><span className="sp-auto-127">الكهرباء</span><span className="sp-auto-54">{Number.isFinite(labCosts.electricity) ? <MoneyAmount plain value={labCosts.electricity} /> : '—'}</span></div>
                  <div className="sp-auto-126"><span className="sp-auto-127">المصروفات العامة</span><span className="sp-auto-54">{Number.isFinite(labCosts.overhead) ? <MoneyAmount plain value={labCosts.overhead} /> : '—'}</span></div>
                  <div className="sp-auto-128" />
                  <div className="sp-auto-121"><span className="sp-auto-129">إجمالي التكلفة</span><span className="sp-auto-130">{labEstimate.ok ? <MoneyAmount plain value={labEstimate.total} /> : '—'}</span></div>
                  <div className="sp-auto-121"><span className="sp-auto-93">تكلفة الوحدة</span><span className="sp-auto-131">{labEstimate.ok ? <>{formatMoneyLean(labEstimate.unitCost, { bare: true })}/{orderUnitSymbol}</> : '—'}</span></div>
            </FormCard>

              <FormCard className="sp-auto-132" title="سعر البيع" icon={DollarSign} accent="var(--sp-amber-600)" bodyClassName="sp-auto-91">
                  <div><label className="sp-auto-112">نسبة الزيادة على التكلفة %</label><TextField plain type="text" inputMode="decimal" lang="en" dir="ltr" value={labCostInputs.marginPct} onChange={(v) => setLabCostInputs((prev) => ({ ...prev, marginPct: v }))} className="sp-auto-135" /></div>
                  <div className="sp-auto-136"><p className="sp-auto-137">سعر البيع المقترح</p><p className="sp-auto-138">{labEstimate.ok ? <><MoneyAmount plain value={labEstimate.price} /> / {orderUnitSymbol}</> : '—'}</p></div>
                  <div className="sp-auto-139"><p className="sp-auto-140">الربح المتوقع للطلبية</p><p className="sp-auto-141">{labEstimate.ok ? <MoneyAmount plain value={labEstimate.profit} /> : '—'}</p></div>
            </FormCard>
            </div>
          </div>
        </div>
      )}
      {activeTab === 'products' && (
        <div className="space-y-6">
          <StatRow>
            {[
              { label: 'المنتجات المعروضة', value: products.length, icon: <Package size={20} /> },
              { label: 'قيمة المعروض بسعر البيع', value: products.every(p => p.price != null && p.stock != null) ? <MoneyAmount plain value={products.reduce((s, p) => s + p.price! * p.stock!, 0)} /> : '—', icon: <DollarSign size={20} /> },
              { label: 'مخزون منخفض', value: products.filter(p => p.isLow).length, icon: <AlertTriangle size={20} /> },
              { label: 'غير منخفض', value: products.filter(p => p.isLow === false).length, icon: <CheckCircle size={20} /> },
            ].map((s, i) => (
              <StatCard key={s.label} label={s.label} value={s.value} icon={s.icon} index={i} />
            ))}
          </StatRow>
          <SectionTableCard
            title={`المنتجات (${filteredProducts.length !== products.length ? `${filteredProducts.length} من ${products.length}` : products.length}) - ${section.name}`}
            subtitle="قائمة المنتجات والأسعار والمخزون"
            icon={Package}
            actions={
              <>
                <div className="sp-auto-58"><Search size={16} className="sp-auto-59" /><TextField plain ariaLabel="بحث في المنتجات" value={productQuery} placeholder="ابحث في المنتجات..." className="sp-auto-142" onChange={setProductQuery} /></div>
                <AddButton label="منتج جديد" color={c} colorLight={cl} href={`${base}/products/new`} />
              </>
            }
            sectionId={section.id}
            color={c}
          >
            <div className="sp-auto-75">
              {['الكل', ...Array.from(new Set(products.map((p) => p.category).filter(Boolean)))].map((cat) => {
                const active = productCategory === cat;
                return (
                  <Button
                    bare
                    key={cat}
                    type="button"
                    role="button"
                    ariaPressed={active}
                    onClick={() => setProductCategory(cat)}
                    className="secp-auto-9"
                    style={{ ['--secp-dyn-12' as string]: active ? c : 'var(--sp-slate-100)', ['--secp-dyn-13' as string]: active ? 'var(--sp-white)' : 'var(--sp-slate-600)', ['--secp-dyn-14' as string]: `var(--px-1-5) solid ${active ? c : 'var(--sp-slate-200)'}` }}
                  >{cat}</Button>
                );
              })}
            </div>
            {filteredProducts.length === 0 ? (
              <p className="text-center font-bold text-[color:var(--c-slate-500)] py-8">لا توجد منتجات مطابقة للبحث أو التصنيف</p>
            ) : (
            <Table className="table">
              <THead><TR><TH className="sp-auto-101">المنتج</TH><TH className="sp-auto-101">التصنيف</TH><TH className="sp-auto-101">السعر</TH><TH className="sp-auto-101">المخزون</TH><TH className="sp-auto-101">القيمة</TH><TH className="sp-auto-101">الحالة</TH><TH className="sp-auto-101">إجراءات</TH></TR></THead>
              <TBody>{filteredProducts.map((p, i) => (<TableRowWithHover key={p.id || i} color={c} onOpen={() => router.push(p.id ? `${base}/products/${encodeURIComponent(p.id)}` : `${base}/products`)}><TD><div className="sp-auto-143"><span className="sp-auto-144">📦</span><div><p className="sp-auto-71">{p.name}</p><p className="sp-auto-145">{section.name}</p></div></div></TD><TD><StatusBadge label={p.category || 'غير مصنف'} tone="indigo" /></TD><TD className="sp-auto-106">{p.price == null ? '—' : <MoneyAmount plain value={p.price} />}</TD><TD className="secp-auto-10" style={{ ['--secp-dyn-15' as string]: p.isLow == null ? 'var(--sp-slate-600)' : p.isLow ? 'var(--sp-amber-600)' : 'var(--sp-green-700)' }}>{p.stock == null ? '—' : <NumberText value={p.stock} />}</TD><TD className="sp-auto-53">{p.price == null || p.stock == null ? '—' : <MoneyAmount plain value={p.price*p.stock} />}</TD><TD><StatusBadge status={p.isLow == null ? 'غير محدد' : p.isLow ? 'منخفض' : 'متوفر'} /></TD><TD><div className="sp-auto-146">{p.id && <ButtonLink variant="row" href={`${base}/products/${encodeURIComponent(p.id)}/edit`} title="تعديل منتج" aria-label="تعديل منتج"><Pencil size={17} /><span>تعديل</span></ButtonLink>}</div></TD></TableRowWithHover>))}</TBody>
            </Table>
            )}
          </SectionTableCard>
        </div>
      )}
      {activeTab === 'production' && (
        <div className="space-y-6">
          <StatRow>
            {[
              { label: 'الطلبيات المعروضة', value: recentProduction.length, icon: <Factory size={20} /> },
              { label: 'قيد التصنيع', value: recentProduction.filter(b => b.status === 'جاري').length, icon: <Clock size={20} /> },
              { label: 'مكتملة', value: recentProduction.filter(b => b.status === 'مكتمل').length, icon: <CheckCircle size={20} /> },
              { label: 'فحص جودة', value: recentProduction.filter(b => b.status === 'فحص جودة').length, icon: <AlertTriangle size={20} /> },
            ].map((s, i) => (
              <StatCard key={s.label} label={s.label} value={s.value} icon={s.icon} index={i} />
            ))}
          </StatRow>
          <SectionTableCard
            title={`التصنيع - ${section.name} (${filteredProduction.length !== recentProduction.length ? `${filteredProduction.length} من ${recentProduction.length}` : recentProduction.length})`}
            subtitle="طلبات الإنتاج ومراحل التنفيذ"
            icon={Factory}
            actions={
              <>
                <div className="sp-auto-58"><Search size={16} className="sp-auto-59" /><TextField plain ariaLabel="بحث في التصنيع" value={productionQuery} placeholder="ابحث برقم الطلبية أو المنتج..." className="sp-auto-142" onChange={setProductionQuery} /></div>
                <AddButton label="بدء تصنيع" color={c} colorLight={cl} href={`${base}/production/new`} />
              </>
            }
            sectionId={section.id}
            color={c}
          >
            <div className="sp-auto-75">
              {['الكل', ...Array.from(new Set(recentProduction.map((b) => b.status).filter(Boolean)))].map((st) => {
                const active = productionStatus === st;
                return (
                  <Button
                    bare
                    key={st}
                    type="button"
                    role="button"
                    ariaPressed={active}
                    onClick={() => setProductionStatus(st)}
                    className="secp-auto-11"
                    style={{ ['--secp-dyn-12' as string]: active ? c : 'var(--sp-slate-100)', ['--secp-dyn-13' as string]: active ? 'var(--sp-white)' : 'var(--sp-slate-600)', ['--secp-dyn-14' as string]: `var(--px-1-5) solid ${active ? c : 'var(--sp-slate-200)'}` }}
                  >{st}</Button>
                );
              })}
            </div>
            {filteredProduction.length === 0 ? (
              <p className="text-center font-bold text-[color:var(--c-slate-500)] py-8">لا توجد طلبات تصنيع مطابقة للبحث أو الحالة</p>
            ) : (
            <Table className="table">
              <THead><TR><TH className="sp-auto-101">رقم الطلبية</TH><TH className="sp-auto-101">المنتج</TH><TH className="sp-auto-101">الكمية</TH><TH className="sp-auto-101">الكمية المنتجة</TH><TH className="sp-auto-101">الحالة</TH><TH className="sp-auto-101">المسؤول</TH><TH className="sp-auto-101">إجراءات</TH></TR></THead>
              <TBody>{filteredProduction.map((b, i) => (<TableRowWithHover key={b.id || i} color={c} onOpen={() => router.push(b.id ? `${base}/production/${encodeURIComponent(b.id)}` : `${base}/production`)}><TD className="sp-auto-148">{b.batch}</TD><TD><div><p className="sp-auto-71">{b.product}</p><p className="sp-auto-145">{section.name}</p></div></TD><TD className="sp-auto-53">{b.qty == null ? '—' : <NumberText value={b.qty} />}</TD><TD>{b.progress !== null ? <><ProgressBar progress={Math.min(100, b.progress)} color={c} colorLight={cl} /><span>الكمية المنتجة: <PercentText value={b.progress} /></span></> : '—'}</TD><TD><StatusBadge status={b.status} /></TD><TD className="sp-auto-149">—</TD><TD><div className="sp-auto-146">{b.id && <ButtonLink variant="row" href={`${base}/production/${encodeURIComponent(b.id)}/edit`} title="تعديل الطلبية" aria-label="تعديل الطلبية"><Pencil size={17} /><span>تعديل</span></ButtonLink>}</div></TD></TableRowWithHover>))}</TBody>
            </Table>
            )}
          </SectionTableCard>
        </div>
      )}
      {(activeTab === 'sales' || activeTab === 'invoices' || activeTab === 'customers') && (
        <SectionTradeTab key={`${section.id}-${activeTab}`} sectionId={section.id as SectionId}
          sectionName={section.name} color={c} colorLight={cl} tab={activeTab} />
      )}
      {activeTab === 'reports' && (insightsLoading ? <p role="status">جاري تحميل التقارير…</p> : insightsError || !insights ?
        <ErrorState description="تعذّر تحميل بيانات التقارير. حاول مرة أخرى." onRetry={retryInsights} /> :
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FormCard className="sp-auto-160" title="صافي المبيعات الشهرية" subtitle={`آخر 6 أشهر - ${section.name}`} icon={TrendingUp} accent="var(--sp-emerald-600)">
              {insights.sales.monthly.length ? <Table className="table"><THead><TR><TH>الشهر</TH><TH>صافي المبيعات</TH><TH>المصروفات</TH></TR></THead>
                <TBody>{insights.sales.monthly.map((m) => <TR key={m.month}><TD>{m.month}</TD><TD><MoneyAmount plain value={m.sales} /></TD><TD><MoneyAmount plain value={m.cost} /></TD></TR>)}</TBody></Table>
                : <p>لا توجد بيانات شهرية متاحة.</p>}
            </FormCard>
            <FormCard className="sp-auto-163" title="المبيعات بعد التكلفة والمصروفات" subtitle={`هذا الشهر - ${section.name}`} icon={DollarSign} accent="var(--sp-green-600)">
              <p className="sp-auto-164"><MoneyAmount plain value={insights.sales.profit} /></p>
            </FormCard>
            <FormCard className="sp-auto-165" title="نسبة الدفعات المكتملة" subtitle={`${insights.production.completed} مكتمل / ${insights.production.total} إجمالي الدفعات المسجلة`} icon={PackageCheck} accent="var(--sp-amber-600)">
              {productionCompletion(insights.production) !== null ? <><ProgressBar progress={Math.round(productionCompletion(insights.production)!)} color="var(--sp-amber-600)" colorLight="var(--sp-amber-400)" /><p><PercentText value={productionCompletion(insights.production)!} /></p></> : <p>لا توجد دفعات مسجلة لحساب النسبة.</p>}
            </FormCard>
          </div>
          <div className="two-col-layout">
            <FormCard className="sp-auto-39" title={`تقرير المبيعات - ${section.name}`} icon={BarChart3} accent="var(--sp-emerald-600)">
              <div className="sp-auto-84">
                <div className="sp-auto-168"><p className="sp-auto-169">صافي المبيعات هذا الشهر</p><p className="sp-auto-170"><MoneyAmount plain value={insights?.sales.net ?? 0} /></p></div>
                <div className="sp-auto-171"><p className="sp-auto-169">المبيعات بعد التكلفة والمصروفات</p><p className="sp-auto-172"><MoneyAmount plain value={insights?.sales.profit ?? 0} /></p></div>
              </div>
            </FormCard>
            <FormCard className="sp-auto-39" title={`تقرير المخزون - ${section.name}`} icon={Warehouse} accent="var(--sp-cyan-600)">
              <div className="sp-auto-92"><span>القيمة التقديرية بالأسعار المسجلة</span><span className="sp-auto-94">{insights.inventory.value == null ? 'غير متاحة: بيانات تكلفة أو كمية ناقصة' : <MoneyAmount plain value={insights.inventory.value} />}</span></div>
            </FormCard>
          </div>
        </div>
      )}
      {(activeTab === 'academy' || activeTab === 'books') && (
        <SectionLearningTab key={`${section.id}-${activeTab}`} sectionId={section.id as SectionId}
          color={c} colorLight={cl} tab={activeTab} />
      )}
      {activeTab === 'settings' && (
        <FormCard title={`إعدادات قسم ${section.name}`} icon={Settings} accent={c}>
          <p>تخصيص اسم القسم وتنبيهات المخزون والأمان لكل قسم غير مفعّل بعد. لم نغيّر أي إعدادات محفوظة سابقًا.</p>
          <p>للإعدادات العامة المتاحة حاليًا افتح صفحة الإعدادات.</p>
          <AddButton label="الإعدادات العامة" href="/settings" color={c} colorLight={cl} />
        </FormCard>
      )}
      {/* نافذة تفاصيل المادة الخام — تعرض كل بيانات العنصر بدل صفحة جديدة */}
      <EntityDetailsModal
        open={!!detailsRaw}
        onClose={() => setDetailsRaw(null)}
        kind="raw-material"
        id={detailsRaw?.code || detailsRaw?.name || null}
        initialData={toDetailsData(detailsRaw && {
          id: detailsRaw.code || detailsRaw.name,
          code: detailsRaw.code || '',
          name: detailsRaw.name,
          scientificName: detailsRaw.scientificName,
          unitSymbol: detailsRaw.unit,
          currentQuantity: detailsRaw.stock == null ? null : String(detailsRaw.stock),
          minStock: detailsRaw.min == null ? null : String(detailsRaw.min),
          status: detailsRaw.status,
        })}
      />
    </div>
  );
}

/* ═════════ src/components/shell/SectionDashboard.tsx (مدمج) ═════════ */
type Loaded = Extract<Awaited<ReturnType<typeof loadSectionDashboard>>, { ok: true }>;

export function SectionDashboard({ sectionId }: { sectionId: SectionId }) {
  const [data, setData] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState<string[]>([]);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setFailed([]);
    void loadSectionDashboard(sectionId, { signal: controller.signal }).then((result) => {
      if (controller.signal.aborted) return;
      if (result.ok) setData(result);
      else setFailed(result.failures);
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(['بيانات القسم']);
    });
    return () => controller.abort();
  }, [sectionId, attempt]);

  /* حالة الخطأ تبقي هيكل صفحة القسم (ترحيب + غلاف القسم) ولا تترك نصًا عاريًا */
  if (failed.length) {
    const failedSection = SECTIONS[sectionId];
    const booksHref = buildSectionNav(sectionId).find((item) => item.key === 'books')?.href ?? `/${sectionId}/books`;
    return (
      <div className="space-y-8 sp-page form-tinted" data-section={sectionId}
        style={{ ['--sp-c' as string]: failedSection.color, ['--sp-cl' as string]: failedSection.colorLight } as React.CSSProperties}>
        <HomeWelcomeBanner booksHref={booksHref} sectionName={failedSection.name} sectionDescription={failedSection.description} image={failedSection.image} />
        <div className="sp-auto-5">
          <Img src={failedSection.image} alt={failedSection.name} className="sp-auto-6" width={1408} height={768} loading="eager" fetchPriority="high" />
          <div className="sp-auto-7" />
          <div className="sp-auto-8">
            <h2 className="sp-auto-9">{failedSection.name}</h2>
            <p className="sp-auto-10">{failedSection.description}</p>
          </div>
        </div>
        <ErrorState
          description={`تعذّر تحميل ${failed.join('، ')}. لم تُعرض الأرقام حتى لا تظهر البيانات الناقصة كأنها مكتملة.`}
          onRetry={() => setAttempt((n) => n + 1)}
        />
      </div>
    );
  }
  if (!data) return <RouteLoading />;

  const section = SECTIONS[sectionId];
  const Icon = section.icon;
  const rawMaterials = data.data.rawMaterials.map(mapSectionMaterial);
  const formulas = data.data.formulas.map(mapSectionFormula);
  const products = data.data.products.map(mapSectionProduct);
  const suppliers = data.data.suppliers.map(mapSectionSupplier);
  const recentProduction = data.data.production.map(mapSectionProduction);
  return <Suspense fallback={<RouteLoading />}><SectionPage section={{ ...section, icon: <Icon size={24} /> }}
    rawMaterials={rawMaterials} formulas={formulas} products={products} suppliers={suppliers}
    recentProduction={recentProduction} totals={data.totals} formulaEmojis={{}} /></Suspense>;
}

/* ═════════ src/components/shell/TabsDock.tsx (مدمج) ═════════ */
/** Tabs always follow the page header. Prefer a page's explicit table slot;
 * otherwise use the common header's fallback slot, never the source position. */
export function TabsDock({ children }: { children: React.ReactNode }) {
  const anchor = React.useRef<HTMLSpanElement>(null);
  const [slot, setSlot] = React.useState<Element | null>(null);
  React.useLayoutEffect(() => {
    queueMicrotask(() => {
      if (!anchor.current) return;
      let scope: Element | null = anchor.current.parentElement;
      while (scope && !scope.querySelector('.page-header')) scope = scope.parentElement;
      const target = scope?.querySelector('[data-tabs-slot]')
        ?? scope?.querySelector('[data-header-tabs-slot]')
        ?? null;
      setSlot(prev => prev === target ? prev : target);
    });
  });
  return <><span ref={anchor} hidden data-tabs-anchor="" />{slot?.isConnected ? createPortal(children, slot) : null}</>;
}

/* ═════════ src/components/shell/index.ts (مدمج) ═════════ */

