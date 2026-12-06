import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import type { BlockBaseProps } from '../types';

/**
 * عقد كتلة النافذة (overlay).
 *
 * الكتلة غلاف رفيع فوق `Modal` primitive: لا تحمل أنماطًا ولا ألوانًا،
 * كل ما تفعله تمرير الفتحات والأحداث إلى النافذة الموحّدة. موضع التركيب
 * يختار `variant` و`size` و`accent` — لا الكتلة نفسها.
 */

/** الأشكال المنفّذة فعليًا — تقابل `tone` في primitive Modal. */
export type OverlayVariant = 'dialog' | 'danger' | 'dark';

/** أحجام النافذة المدعومة في primitive Modal. */
export type OverlaySize = 'sm' | 'md' | 'lg' | 'xl' | 'full';

export interface OverlayBlockProps extends Omit<BlockBaseProps, 'size'> {
  /** شكل النافذة؛ الافتراضي `dialog`. */
  variant?: OverlayVariant;
  /** حالة العرض — يملكها المستضيف. */
  isOpen: boolean;
  /** إغلاق النافذة (الخلفية وEscape وزر الإغلاق). */
  onClose: () => void;
  title: string;
  subtitle?: ReactNode;
  icon?: LucideIcon;
  size?: OverlaySize;
  showClose?: boolean;
  /**
   * فتحة أعلى الجسم — تُركَّب قبل `children` داخل `modal-body`.
   * تُستخدم حين يحتاج الموضع رأسًا إضافيًا (مثل رأس كرت الفورم).
   */
  header?: ReactNode;
  /** الجسم. */
  children?: ReactNode;
  /** الذيل — أزرار الحفظ/الإلغاء. */
  footer?: ReactNode;
  /** هوية لونية يمرّرها موضع التركيب (الكتلة `accentable`). */
  accent?: { main: string; light?: string; soft?: string };
}
