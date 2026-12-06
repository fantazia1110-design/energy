'use client';

import React from 'react';
import { ConfirmDialog } from './Dialogs';

interface DeleteConfirmProps {
  isOpen: boolean;
  /** عنوان النافذة */
  title: string;
  /** السطر الرئيسي — اسم العنصر بين «» أو عدد العناصر */
  headline: string;
  /** وصف الأثر: هيختفي منين وإيه هيحصل */
  effect: React.ReactNode;
  /** سطر التحذير الأحمر */
  warning?: string;
  /** نص زر التأكيد */
  confirmLabel?: string;
  cancelLabel?: string;
  deleting?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  /** محتوى إضافي جوّه النافذة — عادةً قائمة العناصر اللي هتتحذف */
  children?: React.ReactNode;
}

/**
 * فورم تأكيد الحذف — الشكل نفسه في كل البرنامج: كارت أحمر، نصوص بيضاء،
 *  زر إغلاق أحمر، وزرار تأكيد ورجوع بتأثير وقوف واحد.
 *
 *  التنفيذ نفسه يعيش الآن داخل ConfirmDialog (الفرع `delete`)؛ هذه مجرد
 *  غلاف رفيع يحافظ على الاسم والواجهة الافتراضية لكل المستهلكين القدامى.
 */
export default function DeleteConfirm({
  isOpen,
  title,
  headline,
  effect,
  warning = 'الإجراء ده ما بيتترجعش — العنصر هيختفي خلاص.',
  confirmLabel = 'تأكيد الحذف نهائيًا',
  cancelLabel = 'الرجوع',
  deleting = false,
  onConfirm,
  onCancel,
  children,
}: DeleteConfirmProps) {
  return (
    <ConfirmDialog
      variant="delete"
      isOpen={isOpen}
      onClose={onCancel}
      onConfirm={onConfirm}
      title={title}
      headline={headline}
      effect={effect}
      warning={warning}
      confirmLabel={confirmLabel}
      cancelLabel={cancelLabel}
      loading={deleting}
    >
      {children}
    </ConfirmDialog>
  );
}
