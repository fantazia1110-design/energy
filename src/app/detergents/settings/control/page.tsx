'use client';

import ControlCenter from '@/design/control/ControlCenter';

/**
 * صفحة محرك التحكم المركزي.
 * المسار: /settings/control (يُحوَّل تلقائيًا إلى /detergents/settings/control
 * عبر نطاق الأقسام في proxy.ts — ملف واحد لكل الأقسام).
 */
export default function ControlCenterPage() {
  return <ControlCenter />;
}
