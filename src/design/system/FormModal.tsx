'use client';

import React from 'react';
import type { LucideIcon } from 'lucide-react';
import Modal from '@/design/primitives/overlay/Modal';

/**
 * قالب نافذة الفورم الواحد — أي نافذة إدخال في البرنامج تبنى من هنا:
 * نافذة + بانر القسم + شبكة الحقول + صف الأزرار في الفوتر.
 *
 * نفس الشكل بالحرف لكل النوافذ: نفس الهيدر، نفس الأيقونة، نفس المسافات
 * (من form-system.css)، ونفس مكان الأزرار — فالصفحة ما بتكتبش أي كلاس شكل.
 *
 * مثال:
 *   <FormModal isOpen={open} onClose={close} title="إضافة صنف تعبئة"
 *              subtitle="الاسم والوحدة والسعة" icon={Package}
 *              footer={<><SaveButton/><CancelButton/></>}>
 *     <Field label="الاسم" required><TextField bare .../></Field>
 *   </FormModal>
 */
export function FormModal({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  size = 'lg',
  footer,
  children,
  className = 'form-tinted',
  columns = 2,
}: {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: React.ReactNode;
  icon?: LucideIcon;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  columns?: 1 | 2;
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      icon={icon}
      size={size}
      className={className}
      footer={footer}
    >
      <div className={`grid grid-cols-1 ${columns === 2 ? 'md:grid-cols-2' : ''}`}>{children}</div>
    </Modal>
  );
}

export default FormModal;
