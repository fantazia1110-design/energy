'use client';

import React from 'react';
import { createPortal } from 'react-dom';

/**
 * يحط شريط التبويبات في مكانه الصح: فوق الجدول مباشرة (بعد الهيدر والإحصائيات والفلاتر)،
 * مش فوق الهيدر. لو الصفحة ما فيهاش مكان مخصص بيفضل الشريط في مكانه القديم.
 */
export default function TabsDock({ children }: { children: React.ReactNode }) {
  const [slot, setSlot] = React.useState<Element | null>(null);
  React.useLayoutEffect(() => {
    const el = document.querySelector('.main-content [data-tabs-slot]');
    if (el !== slot) setSlot(el);
  });
  return slot ? createPortal(children, slot) : <>{children}</>;
}
