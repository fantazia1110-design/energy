'use client';
import React from 'react';
/* ═══ templates المركزي — ملفات مدموجة في templates.tsx (بانر باسم كل ملف أصلي). ═══ */

import { PageHeader, SectionHeaderBar } from '@/components/shell';
import { DataTable, EmptyState, StatCard, StatRow, type TablePaginationProps } from '@/design/primitives';

/* ═════════ src/components/templates/DashboardTemplate.tsx (مدمج) ═════════ */
/** Dashboard/Settings/Workflow/Wizard — هيكل قابل للتكوين فوق نفس المكونات. */
export function DashboardTemplate({ title, subtitle, icon, color, colorLight, stats, children, actions }: {
  title: string; subtitle?: string; icon?: React.ReactNode; color?: string; colorLight?: string;
  stats?: React.ReactNode; children?: React.ReactNode; actions?: React.ReactNode;
}) {
  return (
    <div>
      <PageHeader icon={icon} title={title} subtitle={subtitle} color={color} colorLight={colorLight} actions={actions} />
      {stats ? <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">{stats}</div> : null}
      {children}
    </div>
  );
}
export function SettingsTemplate({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <PageHeader title={title} />
      <div className="grid gap-4">{children}</div>
    </div>
  );
}

/* ═════════ src/components/templates/ListPageTemplate.tsx (مدمج) ═════════ */
/** ListPageTemplate: عناوين + بحث/فلتر + إحصاءات + جدول/شبكة + empty — قابل للتكوين دون نسخ. */
export function ListPageTemplate<T>({
  title,
  subtitle,
  icon,
  color,
  colorLight,
  search,
  searchPlaceholder,
  filters,
  filtersOpen,
  onToggleFilters,
  stats,
  showStats,
  primary,
  primaryHref,
  primaryOnClick,
  extraActions,
  titleActions,
  tabs,
  selectAction,
  importExport,
  onToggleSelect,
  selectionActive,
  hideSearch,
  hideFilter,
  hideSelect,
  hideImportExport,
  onToggleStats,
  cardClassName,
  filtersCardClassName,
  emptyIcon,
  columns,
  data,
  keyExtractor,
  onRowClick,
  isLoading,
  emptyMessage = 'لا توجد بيانات',
  pagination,
  rowWrapper,
  tableClassName,
  children,
  beforeTable,
}: {
  title: string; subtitle?: string; icon: React.ComponentType<{ size?: number }>;
  color: string; colorLight: string;
  search: { value: string; onChange: (v: string) => void };
  searchPlaceholder?: string;
  filters?: React.ReactNode; filtersOpen?: boolean; onToggleFilters?: () => void;
  stats?: React.ReactNode; showStats?: boolean;  primary?: string; primaryHref?: string; primaryOnClick?: () => void; extraActions?: React.ReactNode; titleActions?: React.ReactNode; tabs?: React.ReactNode;
  columns: { key: string; header: React.ReactNode; render?: (item: T, index: number) => React.ReactNode; className?: string; align?: 'start' | 'center' | 'end' | (string & {}) }[];
  data: T[]; keyExtractor: (item: T) => string;
  onRowClick?: (item: T) => void; isLoading?: boolean; emptyMessage?: string; emptyIcon?: React.ReactNode;
  pagination?: TablePaginationProps;
  rowWrapper?: ({ children, item }: { children: React.ReactNode; item: T }) => React.ReactNode;
  tableClassName?: string;
  cardClassName?: string;
  filtersCardClassName?: string;
  selectAction?: React.ReactNode;
  importExport?: React.ReactNode;
  onToggleStats?: () => void;
  hideSearch?: boolean;
  hideFilter?: boolean;
  hideSelect?: boolean;
  hideImportExport?: boolean;
  selectionActive?: boolean;
  onToggleSelect?: () => void;
  beforeTable?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div>
      <SectionHeaderBar
        title={title}
        subtitle={subtitle}
        icon={icon as never}
        color={color}
        colorLight={colorLight}
        search={search}
        searchPlaceholder={searchPlaceholder}
        primary={primary}
        primaryHref={primaryHref}
        primaryOnClick={primaryOnClick}
        extraActions={extraActions}
        titleActions={titleActions}
        filtersOpen={filtersOpen ?? false}
        onToggleFilters={onToggleFilters ?? (() => undefined)}
        selectAction={selectAction}
        importExport={importExport}
        onToggleSelect={onToggleSelect}
        selectionActive={selectionActive}
        hideSearch={hideSearch}
        hideFilter={hideFilter}
        hideSelect={hideSelect}
        hideImportExport={hideImportExport}
        statsAction={onToggleStats !== undefined || showStats !== undefined}
        statsActive={showStats ?? false}
        onToggleStats={onToggleStats}
      />
      {tabs}
      {stats ? <StatRow>{stats}</StatRow> : null}
      {filtersOpen && filters ? <div className={filtersCardClassName ?? 'card mb-4'}><div className="card-body">{filters}</div></div> : null}
      <div data-tabs-slot className="tabs-slot" />
      {beforeTable}
      {children ?? (data.length === 0 && !isLoading ? <EmptyState title={emptyMessage} icon={emptyIcon} /> : (
        <div className={cardClassName}>
          <DataTable columns={columns} data={data} keyExtractor={keyExtractor} onRowClick={onRowClick} isLoading={isLoading} emptyMessage={emptyMessage} emptyIcon={emptyIcon} pagination={pagination} rowWrapper={rowWrapper} tableClassName={tableClassName} />
        </div>
      ))}
    </div>
  );
}

/* ═════════ src/components/templates/DomainTemplates.tsx (مدمج) ═════════ */
/** FinancialPage preset: ListPage + Money columns (caller supplies MoneyAmount renderers). */
export function FinancialPageTemplate<T>(props: React.ComponentProps<typeof ListPageTemplate<T>>) {
  return <ListPageTemplate {...props} tableClassName={`financial-table ${props.tableClassName ?? ''}`} />;
}
/** InventoryPage preset: ListPage + Unit columns. */
export function InventoryPageTemplate<T>(props: React.ComponentProps<typeof ListPageTemplate<T>>) {
  return <ListPageTemplate {...props} tableClassName={`inventory-table ${props.tableClassName ?? ''}`} />;
}

/* ═════════ src/components/templates/FormTemplates.tsx (مدمج) ═════════ */
/**
 * ============================================================================
 * القالب الرئيسي الموحّد لكل شاشات البرنامج (StandardTemplate)
 * ----------------------------------------------------------------------------
 * نفس نظام صفحة «إضافة مورد جديد» / «إضافة مادة خام»:
 * PageHeader بأيقونة متدرّجة بلون القسم (--sc) + عنوان + وصف + أزرار
 * (back link قبل أي أزرار أخرى) — لا يوجد زر رجوع في نهاية الصفحة.
 *
 * «الفرق في اللون فقط»: كل قسم يأخذ --sc تلقائيًا من [data-section] أو
 * بتمرير color/colorLight صراحةً. لا تضف هيدرز زخرفية مكررة في الصفحات.
 * ============================================================================
 */
export function StandardTemplate({
  title,
  subtitle,
  icon,
  color,
  colorLight,
  actions,
  children,
  className,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  /** لون صريح — وبدونه يأخذ --sc من القسم تلقائيًا */
  color?: string;
  colorLight?: string;
  /** أزرار الهيدر: ضع «رجوع للقائمة» أولًا (نفس زر المورد/المادة الخام) */
  actions?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <PageHeader icon={icon} title={title} subtitle={subtitle} color={color} colorLight={colorLight} actions={actions} />
      {children}
    </div>
  );
}

/* ═════════ src/components/templates/PageArchetypes.tsx (مدمج) ═════════ */
/**
 * أسماء قوالب الصفحات الرسمية (L2) — المرحلة 4.
 *
 * كل archetype هو **واجهة مسماة** فوق قالب موجود ومُختبر بصريًا، لا بنية جديدة:
 *   - Form / Detail   → StandardTemplate (PageHeader + actions + children)
 *   - Settings        → SettingsTemplate (PageHeader + شبكة بطاقات)
 *
 * الفائدة: صفحة جديدة تختار «نوعها» بالاسم بدل ما تبني هيدرها بنفسها،
 * وحارس التغطية (المرحلة 6) يتحقق إنها استخدمت أحد هذه القوالب.
 * أي تعديل في القالب الأساسي ينعكس على كل الأنواع — لا نسخ هنا.
 */

export type StandardPageProps = React.ComponentProps<typeof StandardTemplate>;

/** قالب صفحة الفورم — نفس إخراج StandardTemplate تمامًا. */
export function FormPageTemplate(props: StandardPageProps) {
  return <StandardTemplate {...props} />;
}

/** قالب صفحة العرض/التفاصيل — نفس إخراج StandardTemplate تمامًا. */
export function DetailPageTemplate(props: StandardPageProps) {
  return <StandardTemplate {...props} />;
}

/** قالب صفحة الإعدادات — يعيد تصدير قالب الإعدادات الموجود. */
export const SettingsPageTemplate = SettingsTemplate;

