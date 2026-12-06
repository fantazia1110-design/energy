import type { CSSProperties, ReactNode } from 'react';
import type { BlockBaseProps } from '../types';

/** خيار واحد في مجموعة «طريقة الاسترداد». البيانات والأيقونة ملك المستضيف. */
export interface RestoreChoiceOption {
  id: string;
  icon: ReactNode;
  title: ReactNode;
  desc: ReactNode;
}

/**
 * هوية اللون للموضع — تُمرَّر كنصوص CSS من المستضيف (متغيرات قسم أو لون محسوب)،
 * بينما تُصنَّع كل الأنماط داخل `restore-choice.palette.ts` فقط.
 */
export interface RestoreChoiceAccent {
  main: string;
  selectedBg: string;
  selectedShadow: string;
  iconColor: string;
  warning: string;
}

/** مجموعة اختيار طريقة الاسترداد — شكل واحد، موضعان (المواد الخام والموردون). */
export interface RestoreChoiceProps extends BlockBaseProps {
  options: RestoreChoiceOption[];
  value: string;
  onChange: (id: string) => void;
  label?: ReactNode;
  /** يظهر فقط عندما يساوي `value` المعرّف `warningFor`. */
  warning?: ReactNode;
  warningFor?: string;
  accent: RestoreChoiceAccent;
}
