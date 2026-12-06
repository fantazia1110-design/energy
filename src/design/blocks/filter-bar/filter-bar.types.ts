import type { ReactNode } from 'react';
import type { BlockBaseProps } from '../types';

/**
 * عقد كتلة شريط الفلاتر (filter-bar).
 *
 * الكتلة لا تعرف الصفحة ولا تجلب بيانات: البحث والشرائح والقيمة المختارة
 * كلها تُمرَّر من موضع التركيب. اللون يُختار هناك أيضًا عبر `tone`/`accent`.
 */

/** الأشكال المنفّذة فعليًا — ليست مخططًا. */
export type FilterBarVariant = 'search-chips' | 'search' | 'chips';

/** شريحة فلترة واحدة — البيانات والعدّاد ملك المستضيف. */
export interface FilterChipOption {
  value: string;
  label: ReactNode;
  /** يُلحق بالتسمية بين قوسين، مثل: «الكل (3)». */
  count?: number;
  disabled?: boolean;
}

/**
 * هوية لونية يمرّرها موضع التركيب. القيم المتغيرة (`var(--...)`) تُبقي
 * اللون تحت تحكّم القسم/الثيم، والقيم الصريحة مسموحة عند الحاجة.
 */
export interface FilterAccent {
  main: string;
  light: string;
  text: string;
  white: string;
  red: string;
  strongShadow: string;
  softShadow: string;
  inkShadow: string;
}

export interface FilterBarBlockProps extends BlockBaseProps {
  variant?: FilterBarVariant;
  /** تسمية مجموعة الشرائح (مثل «القسم:»). */
  label?: string;
  chips?: readonly FilterChipOption[];
  /** القيمة المختارة — يملكها المستضيف. */
  value?: string;
  onChange?: (value: string) => void;
  search?: string;
  onSearch?: (value: string) => void;
  searchPlaceholder?: string;
  accent?: FilterAccent;
}
