'use client';

import React from 'react';
import { CheckSquare, Square, CheckCircle, Trash2 } from 'lucide-react';
import { HeaderActionButton } from '@/design/primitives/Button';
import HeaderImportExport from '@/design/primitives/HeaderImportExport';
import type {
  ListSelectionActionsProps,
  ListSelectionIcon,
} from './list-selection-actions.types';
import { DANGER_COLOR, DANGER_COLOR_LIGHT } from './list-selection-actions.palette';

const SELECT_ALL_ICONS: Record<ListSelectionIcon, React.ComponentType<{ size?: number }>> = {
  'check-square': CheckSquare,
  square: Square,
  'check-circle': CheckCircle,
};

/**
 * كتلة «أفعال التحديد في رأس القائمة» — المرجع الوحيد لشكل أزرار
 * تحديد / تحديد الكل / حذف جماعي / استيراد-تصدير في كل شاشات القوائم.
 *
 * تُركَّب مرتين لكل صفحة (slot=select و slot=importExport) عبر BlockRenderer،
 * فتُخرج نفس العناصر بنفس الترتيب ونفس أرقام index التي كانت مكتوبة يدويًا —
 * أي تعديل على الشكل هنا ينعكس على كل القوائم دفعة واحدة.
 */
export default function ListSelectionActions({
  slot,
  variant,
  selectionMode,
  selectedCount,
  color,
  colorLight,
  dangerColorLight = DANGER_COLOR_LIGHT,
  indexBase = 1,
  onToggleSelection,
  onBulkDelete,
  onImport,
  onExport,
  selectAll,
}: ListSelectionActionsProps) {
  const withSelectAll = variant === 'with-select-all';
  const bulkInSelect = variant === 'bulk-in-select';
  const bulkVisible = selectedCount > 0 && selectionMode;

  const bulkIndex = indexBase + (withSelectAll ? 2 : 1);
  // في صيغة bulk-in-select يكون زر الحذف في slot التحديد، فيبقى فهرس
  // الاستيراد ثابتًا (كما كان مكتوبًا يدويًا) لا يتغيّر بعدد المحدد.
  const importIndex = bulkInSelect
    ? indexBase + 2
    : (bulkVisible ? bulkIndex + 1 : bulkIndex);

  const toggle = (
    <HeaderActionButton
      label={selectionMode ? 'إلغاء التحديد' : 'تحديد'}
      icon={<CheckSquare size={16} />}
      color={color}
      colorLight={colorLight}
      index={indexBase}
      active={selectionMode}
      onClick={onToggleSelection}
    />
  );

  const bulk = (
    <HeaderActionButton
      label={`حذف (${selectedCount})`}
      icon={<Trash2 size={16} />}
      color={DANGER_COLOR}
      colorLight={dangerColorLight}
      index={bulkIndex}
      variant="danger"
      onClick={onBulkDelete}
    />
  );

  const importExport = (
    <HeaderImportExport
      onExport={onExport}
      onImport={onImport}
      color={color}
      colorLight={colorLight}
      index={importIndex}
    />
  );

  if (slot === 'select') {
    if (bulkInSelect) {
      return <>{toggle}{bulkVisible && bulk}</>;
    }
    if (withSelectAll && selectAll && selectionMode) {
      const Icon = SELECT_ALL_ICONS[selectAll.icon];
      return (
        <>
          {toggle}
          <HeaderActionButton
            label={selectAll.label}
            icon={<Icon size={16} />}
            color={color}
            colorLight={colorLight}
            index={indexBase + 1}
            iconOnly={selectAll.iconOnly}
            onClick={selectAll.onClick}
          />
        </>
      );
    }
    return toggle;
  }

  if (bulkInSelect) return importExport;
  return <>{bulkVisible && bulk}{importExport}</>;
}
