import { P } from '../../system/palette';
import type { CSSProperties } from 'react';
import type { BlockBaseProps } from '../types';

/** أي slot من slots رأس القائمة تملؤه الكتلة. */
export type ListSelectionSlot = 'select' | 'importExport';

/** الصيغ البنيوية الثلاث الموجودة فعليًا في شاشات القوائم. */
export type ListSelectionVariant =
  | 'standard'
  | 'with-select-all'
  | 'bulk-in-select';

/** أيقونة زر «تحديد الكل» — مملوكة للكتلة لا للمستضيف. */
export type ListSelectionIcon = 'check-square' | 'square' | 'check-circle';

export interface ListSelectionSelectAll {
  label: string;
  icon: ListSelectionIcon;
  iconOnly?: boolean;
  onClick: () => void;
}

/**
 * كتلة أفعال التحديد في رأس أي قائمة.
 *
 * الشكل (الأزرار + ترتيبها + أرقام index + لون الحذف) مملوك للكتلة.
 * البيانات والأحداث وهوية لون القسم من المستضيف — تمرّر كـprops فقط.
 */
export interface ListSelectionActionsProps extends BlockBaseProps {
  slot: ListSelectionSlot;
  variant: ListSelectionVariant;
  selectionMode: boolean;
  selectedCount: number;
  color: string;
  colorLight: string;
  /** لون زر الحذف الفاتح — بعض القوائم تستخدم P['f87171'] بدل P['fee2e2']. */
  dangerColorLight?: string;
  /** رقم أول زر في التدرّج: 1 في أغلب القوائم، 0 في الخامات والعملاء. */
  indexBase?: 0 | 1;
  onToggleSelection: () => void;
  onBulkDelete: () => void;
  onImport: () => void;
  onExport: () => void;
  selectAll?: ListSelectionSelectAll;
  style?: CSSProperties;
}
