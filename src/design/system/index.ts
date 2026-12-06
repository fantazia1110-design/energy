/**
 * BRAVO — مكتبة المكوّنات الواحدة.
 *
 * أي شاشة أو نافذة أو مكوّن جديد ياخد من هنا فقط:
 *   import { Button, Card, Input, Select, DataTable, Modal, Badge, Alert, Toast, Tabs, Sidebar, PageHeader } from '@/design/system';
 *
 * الشكل نفسه مش هنا — هو في system.css وبيقرأ tokens.css.
 * فمفيش شاشة بتكتب لون أو مقاس بنفسها، وأي تعديل في النظام
 * بيسري على كل الصفحات القديمة والجديدة في نفس اللحظة.
 */

/* ——— الأزرار: أساسي / ثانوي / حدود / شفاف / خطر / نجاح + أحجام + كل الحالات ——— */
export { Button, ButtonLink, ActionButton, HeaderActionButton } from '@/design/primitives/Button';
export type { ActionTone } from '@/design/primitives/Button';

/* ——— البطاقات: كارت، هيدر/بودي/فوتر، كارت إحصائية ——— */
export { Card, CardShell, FormCard, FormFooter, StatCard, RMTableCard } from '@/design/primitives/Card';

/* ——— الشارات والحالات ——— */
export { Badge, StatusBadge, RMStatusPill, CurrencyBadge, UnitBadge, TONES } from '@/design/primitives/Badge';

/* ——— الحقول ——— */
export { default as Input, default as TextField } from '@/design/primitives/field/TextField';
export { default as Select } from '@/design/primitives/field/Select';
export { default as NumberField } from '@/design/primitives/field/NumberField';
export { default as AutoGrowTextarea } from '@/design/primitives/field/AutoGrowTextarea';

/* ——— الجداول ——— */
export { default as DataTable } from '@/design/primitives/table/DataTable';

/* ——— النوافذ والطبقات ——— */
export { default as Modal } from '@/design/primitives/overlay/Modal';

/* ——— قوالب الفورم: الحقل، صفحة الفورم، نافذة الفورم، نافذة التأكيد ——— */
export { FormPage, FormProgress, FormActionBar } from './FormPage';
export { FormModal } from './FormModal';
export { Field } from '@/design/primitives/field/Field';
export { default as FieldIcon } from '@/design/primitives/field/FieldIcon';
export { ConfirmDialog } from '@/design/primitives/overlay/Dialogs';
export { default as DeleteConfirm } from '@/design/primitives/overlay/DeleteConfirm';

/* ——— التنبيهات والتوستات ——— */
export { default as ToastProvider, useToast } from '@/design/primitives/feedback/Toast';
export { Alert } from './Alert';

/* ——— التبويبات ——— */
export { default as Tabs } from '@/design/primitives/FormTabs';

/* ——— الهيكل: السايدبار وترويسة الصفحة ——— */
export { default as Sidebar } from '@/components/shell/Sidebar';
export { default as PageHeader } from '@/components/shell/PageHeader';
