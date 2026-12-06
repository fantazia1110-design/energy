'use client';

import React from 'react';
import FilterBar from '@/design/primitives/FilterBar';
import { filterStyles, resolveFilterAccent } from './filter-bar.palette';
import type { FilterBarBlockProps } from './filter-bar.types';

/**
 * شريط الفلاتر — الكتلة المرجعية لكل بحث/شرائح فلترة.
 *
 * - الأشكال: `search-chips` (البحث + الشرائح)، `search`، `chips`.
 * - الحالات: `default` / `selected` / `search-filled` / `disabled` — يملكها المستضيف.
 * - البيانات (النص، القيمة، العدّادات) من المستضيف؛ لا مخزن ولا صفحة داخل الكتلة.
 * - اللون: `tone="section"` من `--sc`، أو `tone="accent"` بهوية موضع التركيب.
 *
 * التنفيذ والـJSX انتقلا إلى `primitives/FilterBar` (مع `primitives/Chips`)؛
 * الكتلة الآن غلاف رفيع لا يملك إلا اختيار الهوية من palette وتمرير البيانات.
 */
export default function FilterBarBlock({
  variant = 'search-chips',
  label = 'القسم:',
  chips = [],
  value = '',
  onChange,
  search = '',
  onSearch,
  searchPlaceholder = 'ابحث...',
  tone = 'accent',
  accent,
}: FilterBarBlockProps) {
  const styles = filterStyles(resolveFilterAccent(tone, accent));
  const showSearch = variant !== 'chips' && Boolean(onSearch);
  const showChips = variant !== 'search' && chips.length > 0;

  return (
    <FilterBar
      search={search}
      onSearch={showSearch ? onSearch : undefined}
      searchPlaceholder={searchPlaceholder}
      palette={{
        searchIcon: styles.searchIcon,
        searchInput: styles.searchInput,
        clearButton: styles.clearButton,
        chipStyle: styles.chip,
        label: showChips ? (
          <span className="si-formula-lab-42 text-xs font-extrabold">{label}</span>
        ) : undefined,
        chips: showChips ? chips : undefined,
        value,
        onValueChange: onChange,
      }}
    />
  );
}
