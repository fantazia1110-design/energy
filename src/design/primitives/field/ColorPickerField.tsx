'use client';

/**
 * الاسم الحديث لمنتقي الألوان — واجهة رفيعة فقط.
 * التنفيذ الوحيد (منتقي النظام + كود اللون) يعيش في ColorField.tsx،
 * ويُصدَّر بالاسمين من Field.tsx دون تغيير أي مستهلك.
 */
export { ColorPickerField as default, ColorPickerField } from './ColorField';
export type { ColorPickerFieldProps } from './ColorField';
