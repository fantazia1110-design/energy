'use client';

import React from 'react';
import { Check, type LucideIcon } from 'lucide-react';
import { FormCard, FormFooter, CardShell } from '@/design/primitives/Card';

/**
 * قالب صفحة الفورم الواحد — أي صفحة إدخال في البرنامج تبنى من هنا:
 * <form> + كارت الفورم (بانر القسم) + شبكة الحقول + صف الأزرار.
 *
 * الشكل كله من src/design/system/form-system.css، فالصفحة ما بتكتبش
 * لا مقاس ولا لون ولا كلاسات مسافات بنفسها.
 *
 * مثال:
 *   <FormPage title="بيانات العميل" subtitle="..." icon={User} onSubmit={save}
 *             progress={<FormProgress done={1} total={1} />}
 *             footer={<FormFooter align="start"><SaveButton/><CancelButton/></FormFooter>}>
 *     <Field label="كود العميل"><TextField bare .../></Field>
 *     ...
 *   </FormPage>
 */
export function FormPage({
  title,
  subtitle,
  icon,
  progress,
  actions,
  footer,
  above,
  below,
  grid = true,
  onSubmit,
  children,
  className,
  columns = 2,
}: {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: LucideIcon;
  /** شريحة تقدّم الحقول — عادةً <FormProgress done total /> */
  progress?: React.ReactNode;
  /** نفس المعنى باسم الهيدر القديم (actions) لتسهيل الاستبدال */
  actions?: React.ReactNode;
  /** صف الأزرار — <FormFooter> بالزراير */
  footer?: React.ReactNode;
  /** حاجة فوق الكارت جوه الفورم (مثلًا تبويبات <FormTabs>) */
  above?: React.ReactNode;
  /** حاجة تحت الكارت جوه الفورم (مثلًا كارت ملخص) */
  below?: React.ReactNode;
  /** true: الحقول جوه شبكة القالب. false: الصفحة عندها شبكتها بنفسها */
  grid?: boolean;
  onSubmit?: React.FormEventHandler<HTMLFormElement>;
  children: React.ReactNode;
  className?: string;
  /** عدد أعمدة الحقول على الديسكتوب */
  columns?: 1 | 2;
}) {
  return (
    <form onSubmit={onSubmit} className={className}>
      {above}
      <FormCard title={title} subtitle={subtitle} icon={icon} actions={progress ?? actions} footer={footer}>
        {grid ? (
          <div className={columns === 2 ? 'form-grid-2' : 'form-grid-1'}>
            {children}
          </div>
        ) : (
          children
        )}
      </FormCard>
      {below}
    </form>
  );
}

/**
 * شريحة تقدّم الحقول — الشكل الوحيد لشريحة التقدّم في كل الفورمات.
 * بتقرأ نسبتها من (done/total) بدل ما كل صفحة تحسبها وتحط متغير CSS بنفسها.
 */
export function FormProgress({
  done,
  total,
  label = 'اكتمال البيانات',
  title = 'نسبة الحقول المطلوبة المكتملة',
  check = false,
}: {
  done: number;
  total: number;
  label?: string;
  /** شرح الشريحة عند المرور عليها */
  title?: string;
  /** علامة صح لما الحقول المطلوبة تكتمل (بس في الصفحات اللي كانت كده) */
  check?: boolean;
}) {
  const safeTotal = total > 0 ? total : 1;
  const percent = Math.max(0, Math.min(100, Math.round((done / safeTotal) * 100)));
  return (
    <span className="form-head-progress" title={title}>
      {check && done >= safeTotal ? <Check size={15} strokeWidth={3.5} /> : null}
      {label} {done}/{total}
      <span className="fp-bar">
        <span className="fp-fill" style={{ width: `${percent}%` }} />
      </span>
    </span>
  );
}

export default FormPage;

/**
 * شريط أزرار الصفحة — للفورمات اللي فيها أكتر من كارت.
 * بيفضل تحت آخر كارت، بنفس شكل فوتر الفورم بالظبط.
 *
 * مثال:
 *   <FormActionBar>
 *     <SaveButton />
 *     <CancelButton />
 *   </FormActionBar>
 */
export function FormActionBar({
  children,
  note,
  className,
}: {
  children: React.ReactNode;
  /** سطر شرح فوق الأزرار (اختياري) */
  note?: React.ReactNode;
  className?: string;
}) {
  return (
    <CardShell className={`card-body form-action-bar${className ? ` ${className}` : ''}`}>
      {note ? <div className="form-action-note">{note}</div> : null}
      <FormFooter align="start">{children}</FormFooter>
    </CardShell>
  );
}
