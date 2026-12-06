'use client';

/**
 * مبدّل شكل العرض (شبكة / جدول) — مصدر واحد لكل الصفحات اللي فيها صور.
 *
 * بيستخدمه:
 *   - PackagingView (المرجع)
 *   - SuppliersView / FormulasView / ProductsView / PricingDraftsView
 *
 * أي تعديل هنا أو في قاعدة .view-mode-toggle في packaging.css بينعكس في كل الصفحات.
 */
import React from 'react';
import { LayoutGrid, List } from 'lucide-react';
import { Button } from '@/design/primitives/Button';

export type ViewMode = 'grid' | 'table';

export default function ViewModeToggle({
  mode,
  onChange,
}: {
  mode: ViewMode;
  onChange: (mode: ViewMode) => void;
}) {
  return (
    <div className="view-mode-toggle" role="group" aria-label="شكل العرض">
      <Button
        bare
        type="button"
        className={mode === 'grid' ? 'active' : ''}
        ariaPressed={mode === 'grid'}
        onClick={() => onChange('grid')}
      >
        <LayoutGrid />
        شبكة
      </Button>
      <Button
        bare
        type="button"
        className={mode === 'table' ? 'active' : ''}
        ariaPressed={mode === 'table'}
        onClick={() => onChange('table')}
      >
        <List />
        جدول
      </Button>
    </div>
  );
}
