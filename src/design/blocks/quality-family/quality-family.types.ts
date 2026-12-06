import type { CSSProperties, ReactNode } from 'react';
import type { QualityDef } from '@/lib/quality-store';
import type { BlockBaseProps } from '../types';

/** مسودة إضافة/تعديل درجة جودة — تُرسل إلى الصفحة المستضيفة للتحقّق والحفظ. */
export interface QualityDraft {
  name: string;
  color: string;
  /** صورة مرفوعة اختيارية — تُحفظ مع تعريف الجودة وتظهر على كارتها */
  image?: string;
}

/**
 * عائلة الجودات — المرجع التنفيذي لعقد الكتل.
 *
 * الشكل: بطاقات (`cards`) أو أقراص (`pills`) + نافذة إدارة داخلية.
 * البيانات ملك الصفحة: `value` و`qualities` تأتي من المستضيف،
 * والكتلة لا تقرأ مخزن الجودات ولا تحفظ فيه.
 */
export interface QualityFamilyProps extends BlockBaseProps {
  variant?: 'cards' | 'pills';
  /** معرّف الجودة المختارة. */
  value: string;
  onChange: (id: string) => void;
  /** تعريفات الجودات المتاحة لهذا الموضع (يملكها المستضيف). */
  qualities: QualityDef[];
  /**
   * إنشاء درجة جديدة. تعيد معرّف الدرجة الجديدة إن أمكن
   * حتى تختارها الكتلة تلقائيًا.
   */
  onCreateQuality?: (draft: QualityDraft) => string | void;
  /** تعديل اسم/لون درجة قائمة. */
  onUpdateQuality?: (id: string, draft: QualityDraft) => void;
  /** حذف درجة. */
  onDeleteQuality?: (id: string) => void;
  /** عرض فقط (البريزنتيشن/التصدير): بلا إدارة وبلا تغيير اختيار. */
  readOnly?: boolean;
  label?: string;
  /** لون الكتلة عند `tone="accent"` (الشارة/الزر فقط، لا البطاقات). */
  accent?: { main: string; light?: string; dark?: string; border?: string; radius?: number };
  /** يسمح للمستضيف بفتح نافذة الإدارة خارجيًا. */
  managerOpen?: boolean;
  onManagerOpenChange?: (open: boolean) => void;

  /* ---- فتحات تنسيق محصورة (لا ألوان في التنفيذ، ولا بنية ثانية للكتلة) ---- */

  /**
   * `stack` (افتراضي): عنوان منفصل فوق الشبكة — هوية `QualityPicker` الأصلية.
   * `inline`: عنوان حقل داخل `input-label` مع زر الإدارة بالداخل.
   */
  labelLayout?: 'stack' | 'inline';
  /** أيقونة تُضاف داخل العنوان (وفي عناوين حقول نافذة الإدارة) عند الحاجة. */
  labelIcon?: ReactNode;
  /** فئات إضافية للعنوان في التخطيط `inline`. */
  labelClassName?: string;
  /** فئات زر الإدارة (مثل `sq-add-btn`). */
  manageButtonClassName?: string;
  /** هوية زر الإدارة الكاملة — تتجاوز الهوية المحسوبة من `tone`/`accent`. */
  manageButtonStyle?: CSSProperties;
  /** فئات شبكة البطاقات — تتجاوز الفئات الافتراضية عند الحاجة. */
  gridClassName?: string;
  /** معرّف الجودة البديل عند حذف الجودة المختارة (افتراضي: الأولى المتبقية). */
  deleteFallbackId?: string;
}
