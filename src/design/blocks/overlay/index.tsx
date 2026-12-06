'use client';

import React from 'react';
import { Modal } from '@/design/primitives/Overlay';
import type { OverlayBlockProps, OverlayVariant } from './overlay.types';

/**
 * كتلة النافذة — المرجع الوحيد لأي نافذة داخل التطبيق.
 *
 * - الشكل: `dialog` (اعتيادي) / `danger` (تحذير) / `dark` (تنبيه غامق).
 * - الفتحات: `header` (اختياري) + `children` (الجسم) + `footer`.
 * - الحالة (`isOpen`/`onClose`) والبيانات ملك الصفحة المستضيفة.
 * - اللون: يُمرَّر `accent` من موضع التركيب؛ الكتلة نفسها بلا hex ولا inline styles.
 *
 * لا نسخة ثانية من بنية النافذة: كل المواضع تركّب هذه الكتلة عبر `BlockRenderer`.
 */

const MODAL_TONE = {
  dialog: 'default',
  danger: 'danger',
  dark: 'dark',
} as const satisfies Record<OverlayVariant, 'default' | 'danger' | 'dark'>;

export default function Overlay({
  variant = 'dialog',
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  size = 'md',
  showClose = true,
  header,
  children,
  footer,
  accent,
  className,
}: OverlayBlockProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      icon={icon}
      size={size}
      showClose={showClose}
      tone={MODAL_TONE[variant] ?? 'default'}
      className={className}
      accent={accent}
      footer={footer}
    >
      {header}
      {children}
    </Modal>
  );
}
