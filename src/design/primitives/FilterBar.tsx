'use client';

import React from 'react';
import { RotateCcw, Search, X } from 'lucide-react';
import SearchField from './field/SearchField';
import TextField from './field/TextField';
import { Button } from './Button';
import { Chip, type ChipOption } from './Chips';

export interface FilterBarProps {
  /** حقول/قوائم/شرائح الفلترة */
  children?: React.ReactNode;
  search?: string;
  onSearch?: (value: string) => void;
  searchPlaceholder?: string;
  searchDebounceMs?: number;
  /** أزرار إضافية على الطرف الآخر (مثل «تطبيق» أو «تصدير») */
  actions?: React.ReactNode;
  onReset?: () => void;
  resetLabel?: string;
  /** عدد الفلاتر النشطة — يظهر بجانب زر الإفراغ */
  activeCount?: number;
  className?: string;
  /**
   * شكل شريط الفلاتر ذي الهوية الخاصة (كتلة filter-bar). البنية الوحيدة
   * تعيش هنا؛ الكتلة تمرّر الألوان والشرائح فقط ولا تُكرّر JSX.
   */
  palette?: FilterPaletteConfig;
}

/** هوية شريط الفلاتر — تُحقن من palette الكتلة، بلا قيم لونية داخل التنفيذ. */
export interface FilterPaletteConfig {
  searchIcon?: React.CSSProperties;
  searchInput?: React.CSSProperties;
  clearButton?: React.CSSProperties;
  chipStyle?: (active: boolean) => React.CSSProperties;
  label?: React.ReactNode;
  chips?: ReadonlyArray<ChipOption>;
  value?: string;
  onValueChange?: (value: string) => void;
}

/** الشكل القياسي: بحث + حقول + إفراغ، بنفس الشكل في كل الشاشات. */
function StandardFilterBar({
  children,
  search,
  onSearch,
  searchPlaceholder = 'ابحث...',
  searchDebounceMs = 0,
  actions,
  onReset,
  resetLabel = 'إفراغ الفلاتر',
  activeCount = 0,
  className,
}: FilterBarProps) {
  return (
    <div className={`bravo-filter-bar${className ? ` ${className}` : ''}`} role="search" aria-label="فلاتر">
      {onSearch && (
        <SearchField
          value={search ?? ''}
          onChange={onSearch}
          placeholder={searchPlaceholder}
          debounceMs={searchDebounceMs}
          className="bravo-filter-bar-search"
        />
      )}
      {children && <div className="bravo-filter-bar-fields">{children}</div>}
      <div className="bravo-filter-bar-actions">
        {onReset && (
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={onReset}
            disabled={activeCount === 0}
          >
            <RotateCcw size={15} />
            {resetLabel}
            {activeCount > 0 ? ` (${activeCount})` : ''}
          </button>
        )}
        {actions}
      </div>
    </div>
  );
}

/** شكل معمل التركيبات — نفس البنية السابقة للكتلة، حرفيًا، من مكان واحد. */
function PaletteFilterBar({
  search,
  onSearch,
  searchPlaceholder = 'ابحث...',
  palette,
}: Pick<FilterBarProps, 'search' | 'onSearch' | 'searchPlaceholder'> & { palette: FilterPaletteConfig }) {
  const showSearch = Boolean(onSearch);
  const chips = palette.chips ?? [];
  if (!showSearch && chips.length === 0) return null;

  const choose = (next: string) => {
    palette.onValueChange?.(next === palette.value && next !== '' ? '' : next);
  };

  return (
    <>
      {showSearch && (
        <div className="si-formula-lab-41 lab-search-wrap bravo-fl-search">
          <Search size={18} style={palette.searchIcon} />
          <TextField
            plain
            type="text"
            className="lab-search-input"
            placeholder={searchPlaceholder}
            style={palette.searchInput}
            value={search ?? ''}
            onChange={onSearch ?? (() => {})}
          />
          {search && (
            <Button
              bare
              type="button"
              onClick={() => onSearch?.('')}
              ariaLabel="مسح البحث"
              style={palette.clearButton}
            >
              <X size={15} strokeWidth={3} />
            </Button>
          )}
        </div>
      )}

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {palette.label != null && (
            <span className="si-formula-lab-42 text-xs font-extrabold">{palette.label}</span>
          )}
          {chips.map((chip) => {
            const active = palette.value === chip.value;
            return (
              <Chip
                key={chip.value}
                bare
                onClick={() => choose(chip.value)}
                className="lab-pick-add"
                disabled={chip.disabled}
                style={palette.chipStyle?.(active)}
              >
                {chip.label}
                {chip.count !== undefined ? ` (${chip.count})` : null}
              </Chip>
            );
          })}
        </div>
      )}
    </>
  );
}

/**
 * صف حقول الفلترة — التعريف الوحيد لبنية صف الفلاتر الذي تكتبه الشاشات
 * داخل `filters={…}` في `ListPageTemplate` (نفس الصف في كل الشاشات).
 * لا يملك أي شكل خاص: الأصناف هي نفسها التي كانت تُكتب يدويًا في كل شاشة،
 * فتمرير `center` يعطي `justify-center` للشاشات التي كانت توسّط الحقول.
 */
export function FilterRow({
  children,
  center = false,
  className,
}: {
  children: React.ReactNode;
  center?: boolean;
  className?: string;
}) {
  return (
    <div className={`flex flex-wrap items-center${center ? ' justify-center' : ''} gap-4${className ? ` ${className}` : ''}`}>
      {children}
    </div>
  );
}

/** شريط الفلترة المركزي — بحث + حقول + إفراغ، بنفس الشكل في كل الشاشات. */
export default function FilterBar(props: FilterBarProps) {
  if (props.palette) {
    return (
      <PaletteFilterBar
        search={props.search}
        onSearch={props.onSearch}
        searchPlaceholder={props.searchPlaceholder}
        palette={props.palette}
      />
    );
  }
  return <StandardFilterBar {...props} />;
}

export { default as FilterChips } from './Chips';
export type { ChipOption } from './Chips';
export type { ChipsProps } from './Chips';
