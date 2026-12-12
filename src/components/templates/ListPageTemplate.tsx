'use client';
import StatRow from '@/design/primitives/StatRow';
import React from 'react';
import type { TablePaginationProps } from '@/design/primitives/Pagination';
import SectionHeaderBar from '@/components/shell/SectionHeaderBar';
import DataTable from '@/design/primitives/table/DataTable';
import EmptyState from '@/design/primitives/feedback/EmptyState';
import { StatCard as StatCard } from '@/design/primitives/Card';
/** ListPageTemplate: عناوين + بحث/فلتر + إحصاءات + جدول/شبكة + empty — قابل للتكوين دون نسخ. */
export default function ListPageTemplate<T>({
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
export { StatCard };
