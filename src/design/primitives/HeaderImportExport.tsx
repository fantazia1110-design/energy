'use client';

import React from 'react';
import { createPortal } from 'react-dom';
import { headerGradient } from '@/components/shell';
import { usePortalPopup } from '@/design/primitives/overlay/usePortalPopup';
import { ArrowUpDown, ChevronDown, Download, Upload } from 'lucide-react';
import { Button } from '@/design/primitives/Button';

const MARGIN = 6;

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? { r: parseInt(result[1], 16), g: parseInt(result[2], 16), b: parseInt(result[3], 16) }
    : { r: 0, g: 0, b: 0 };
}

export interface HeaderExportItem {
  key: string;
  label: string;
  icon?: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
}

/**
 * زر واحد يجمع استيراد + تصدير، وعند الضغط تظهر قائمة بنفس شكل
 * باقي قوائم البرنامج المنسدلة (select-popup tinted-popup).
 */
export default function HeaderImportExport({
  color,
  colorLight,
  index = 1,
  onImport,
  onExport,
  exportItems,
  gradient = false,
  label = 'استيراد / تصدير',
  importLabel = 'استيراد',
  exportLabel = 'تصدير',
}: {
  color: string;
  colorLight: string;
  index?: number;
  onImport: () => void;
  /** تصدير بفعل واحد — بيتجاهله لو فيه exportItems */
  onExport?: () => void;
  /** خيارات تصدير متعددة (JSON / CSV / Excel …) */
  exportItems?: HeaderExportItem[];
  /** نفس تدرّج أزرار الهيدر */
  gradient?: boolean;
  label?: string;
  importLabel?: string;
  exportLabel?: string;
}) {
  const { open, setOpen, coords, wrapRef: ref, triggerRef: btnRef, popupRef: menuRef } = usePortalPopup({
    estimatedHeight: 220,
    margin: MARGIN,
    align: 'right',
    edgePadding: 8,
    hasMaxWidth: false,
    expandToContent: false,
    centerOnFlip: false,
    globalEscape: true,
    getMinWidth: (r) => Math.max(200, Math.round(r.width)),
  });
  const rgb = hexToRgb(color);
  const vars = {
    '--sc': color,
    '--sc-light': colorLight,
    '--io-rgb': `${rgb.r}, ${rgb.g}, ${rgb.b}`,
  } as React.CSSProperties;


  const exportList: HeaderExportItem[] = exportItems?.length
    ? exportItems
    : [{ key: 'export', label: exportLabel, icon: <Download size={16} />, onClick: () => onExport?.(), disabled: !onExport }];

  const popup =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={menuRef}
            role="menu"
            className="select-popup action-menu-popup tinted-popup hdr-ie-popup"
            style={{ position: 'fixed', top: coords.top, left: coords.left, right: 'auto', width: coords.width, ...vars }}
          >
            <Button
              bare
              type="button"
              role="menuitem"
              className="select-option"
              onClick={() => {
                setOpen(false);
                onImport();
              }}
            >
              <span className="select-option-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--rem-0-55)' }}>
                <Upload size={16} />
                <span>{importLabel}</span>
              </span>
            </Button>
            {exportList.map((it) => (
              <Button
                bare
                key={it.key}
                type="button"
                role="menuitem"
                className="select-option"
                disabled={it.disabled}
                onClick={() => {
                  setOpen(false);
                  it.onClick();
                }}
              >
                <span className="select-option-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--rem-0-55)' }}>
                  {it.icon ?? <Download size={16} />}
                  <span>{it.label}</span>
                </span>
              </Button>
            ))}
          </div>,
          document.body,
        )
      : null;

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <Button
        bare
        buttonRef={btnRef}
        type="button"
        className="bravo-hdr-io-btn hdr-io-btn group relative flex items-center gap-2 p-2 dsr-control overflow-hidden animate-slide-up shrink-0"
        ariaHasPopup="menu"
        ariaExpanded={open}
        onClick={() => setOpen((o) => !o)}
        style={{
          animationDelay: `${0.1 + index * 0.1}s`,
          animationFillMode: 'backwards',
          background: gradient ? headerGradient(colorLight, color) : color,
          border: 'var(--px-1-5) solid var(--hie-white-45)',
          cursor: 'pointer',
          color: 'var(--hie-white)',
          ...vars,
        }}
      >
        <div
          className="bravo-hdr-io-icon w-9 h-9 dsr-chip flex items-center justify-center shadow-lg transition-all duration-[var(--ds-t-0p3)]"
          style={{
            background: gradient ? headerGradient(colorLight, color) : 'var(--hie-white)',
            position: 'relative',
            zIndex: 2,
            flexShrink: 0,
            color: gradient ? 'var(--hie-white)' : color,
          }}
        >
          <ArrowUpDown size={20} />
        </div>
        <div style={{ position: 'relative', zIndex: 2, display: 'flex', alignItems: 'center', gap: 'var(--rem-0-35)' }}>
          <span style={{ fontWeight: 700, fontSize: 'var(--rem-0-95)', transition: 'color var(--ds-t-0p3) var(--ds-ease-default)', whiteSpace: 'nowrap' }}>{label}</span>
          <ChevronDown
            size={16}
            style={{ transition: 'transform var(--ds-t-0p2) var(--ds-ease-default)', transform: open ? 'rotate(180deg)' : 'rotate(0deg)' }}
          />
        </div>
      </Button>

      {popup}
    </div>
  );
}
