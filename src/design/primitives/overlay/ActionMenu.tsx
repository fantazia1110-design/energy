'use client';
import { P } from '../../system/palette';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePortalPopup } from '@/design/primitives/overlay/usePortalPopup';
import { MoreVertical } from 'lucide-react';
import { Button } from '@/design/primitives/Button';
import { useFocusTrap } from './useFocusTrap';

const MARGIN = 6;

export interface ActionMenuItem {
  key: string;
  label: React.ReactNode;
  icon?: React.ReactNode;
  /** لون الأيقونة والنص عند الوقوف */
  color?: string;
  /** لون danger — يحوّل النص/الأيقونة للأحمر */
  danger?: boolean;
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
  divider?: boolean;
}

/**
 * قائمة أزرار الصف الموحّدة — زر ثلاث نقاط يفتح قائمة منسدلة
 * بنفس ألوان وقلب قائمة Select (select-popup). تستخدم بوابة للـ body
 * وبتقلب لفوق أو تحت تلقائيًا.
 */
export default function ActionMenu({
  items,
  trigger,
  title = 'إجراءات',
  color,
}: {
  items: ActionMenuItem[];
  /** زر بديل عن الثلاث نقاط (اختياري) */
  trigger?: React.ReactNode;
  title?: string;
  /** لون القائمة — لو فاضي بياخد --sc من القسم */
  color?: string;
}) {
  const menuId = React.useId();
  /* القائمة ليست نافذة حوار: التركيز يُفتح على أول عنصر ويُستعاد عند الإغلاق،
     أما Tab فيُغلقها (لا يُدارّ التركيز داخلها) — Escape/الاستعادة من useFocusTrap. */
  const { open, setOpen, coords, wrapRef, triggerRef, popupRef } = usePortalPopup({
    estimatedHeight: 220,
    margin: MARGIN,
    align: 'right',
    edgePadding: 4,
    inset: 16,
    hasMaxWidth: true,
    maxWidthSource: 'width',
    expandToContent: true,
    centerOnFlip: false,
    globalEscape: false,
    getMinWidth: (r) => Math.max(170, r.width),
  });
  useFocusTrap(open, popupRef, () => setOpen(false), { trapTab: false });
  const [vars, setVars] = useState<Record<string, string>>({});

  /* تنقّل كيبورد داخل القائمة وفق نمط role="menu". */
  const onPopupKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const menuItems = Array.from(
      popupRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])') ?? [],
    );
    const current = document.activeElement as HTMLElement | null;
    const index = current ? menuItems.indexOf(current) : -1;
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        if (!menuItems.length) return;
        e.preventDefault();
        const step = e.key === 'ArrowDown' ? 1 : -1;
        const next = index === -1
          ? (step === 1 ? 0 : menuItems.length - 1)
          : (index + step + menuItems.length) % menuItems.length;
        menuItems[next].focus({ preventScroll: true });
        return;
      }
      case 'Home':
      case 'End': {
        if (!menuItems.length) return;
        e.preventDefault();
        menuItems[e.key === 'Home' ? 0 : menuItems.length - 1].focus({ preventScroll: true });
        return;
      }
      case 'Tab':
        e.preventDefault();
        setOpen(false);
        return;
      case ' ':
        /* الأزرار تُفعّل بالمسافة أصلاً؛ الروابط تحتاج تفعيلًا صريحًا. */
        if (current?.tagName === 'A') {
          e.preventDefault();
          current.click();
        }
        return;
      default:
        return;
    }
  };

  useEffect(() => {
    if (!open) return;
    const el = triggerRef.current;
    if (el) {
      const cs = getComputedStyle(el);
      setVars({
        '--sc': color || cs.getPropertyValue('--sc').trim() || P['4f46e5'],
        '--sc-light': cs.getPropertyValue('--sc-light').trim() || P['6366f1'],
        '--sc-soft': cs.getPropertyValue('--sc-soft').trim() || P['rgba-79-70-229-0-15'],
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const popup =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={popupRef}
            id={menuId}
            className="select-popup action-menu-popup tinted-popup"
            role="menu"
            aria-label={title}
            onKeyDown={onPopupKeyDown}
            style={{ position: 'fixed', top: coords.top, left: coords.left, right: 'auto', width: coords.width, maxWidth: coords.maxW || coords.width, ...vars }}
          >
            {items.map((item) =>
              item.divider ? (
                <div key={item.key} style={{ height: 1, background: 'var(--border, var(--amn-slate-200))', margin: 'var(--rem-0-25) 0' }} />
              ) : item.href ? (
                <a
                  key={item.key}
                  href={item.href}
                  role="menuitem"
                  className={`select-option${item.danger ? ' action-menu-danger' : ''}`}
                  style={item.danger ? { color: 'var(--amn-red-600)' } : undefined}
                  onClick={() => setOpen(false)}
                >
                  {item.icon && <span style={{ display: 'inline-flex', flexShrink: 0 }}>{item.icon}</span>}
                  <span>{item.label}</span>
                </a>
              ) : (
                <Button
                  bare
                  key={item.key}
                  type="button"
                  role="menuitem"
                  className={`select-option${item.danger ? ' action-menu-danger' : ''}`}
                  disabled={item.disabled}
                  style={item.danger ? { color: 'var(--amn-red-600)' } : undefined}
                  onClick={() => {
                    setOpen(false);
                    item.onClick?.();
                  }}
                >
                  {item.icon && <span style={{ display: 'inline-flex', flexShrink: 0 }}>{item.icon}</span>}
                  <span>{item.label}</span>
                </Button>
              )
            )}
          </div>,
          document.body,
        )
      : null;

  return (
    <div ref={wrapRef} style={{ position: 'relative', display: 'inline-flex' }}>
      <Button
        bare
        buttonRef={triggerRef}
        type="button"
        className="action-menu-trigger"
        title={title}
        ariaHasPopup="menu"
        ariaExpanded={open}
        ariaControls={open ? menuId : undefined}
        ariaLabel={title}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if ((e.key === 'ArrowDown' || e.key === 'Enter') && !open) {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        {trigger ?? <MoreVertical size={18} />}
      </Button>
      {popup}
    </div>
  );
}