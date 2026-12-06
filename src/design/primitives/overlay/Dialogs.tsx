'use client';
import React from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, ArrowRight, Trash2 } from 'lucide-react';
import Modal from './Modal';
import { useFocusTrap } from './useFocusTrap';
import { usePortalPopup } from '@/design/primitives/overlay/usePortalPopup';

/** Dialog presets مركزية فوق Modal — كل النوافذ تمرّر من هنا. */
function DialogShell({
  isOpen,
  onClose,
  title,
  tone,
  size,
  footer,
  children,
}: {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  tone?: 'default' | 'danger' | 'dark';
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} tone={tone} size={size} footer={footer}>
      {children}
    </Modal>
  );
}

/** نص الرسالة الموحّد بين Confirm و Result — نفسClassName ونفس الدور. */
function DialogMessage({
  bold,
  role,
  children,
}: {
  bold?: boolean;
  role?: 'alert' | 'status';
  children: React.ReactNode;
}) {
  return <p role={role} className={bold ? 'py-2 font-bold' : 'py-2'}>{children}</p>;
}

export function ConfirmDialog({
  isOpen, onClose, onConfirm, title, headline, confirmLabel = 'تأكيد', cancelLabel = 'إلغاء', tone = 'danger', loading = false,
  variant = 'confirm', effect, warning, children,
}: {
  isOpen: boolean; onClose: () => void; onConfirm: () => void; title: string; headline: React.ReactNode;
  confirmLabel?: string; cancelLabel?: string; tone?: 'default' | 'danger' | 'warning'; loading?: boolean;
  /** `delete` هو شكل تأكيد الحذف الذي كان مكررًا في DeleteConfirm.tsx */
  variant?: 'confirm' | 'delete';
  effect?: React.ReactNode;
  warning?: string;
  children?: React.ReactNode;
}) {
  if (variant === 'delete') {
    return (
      <DialogShell
        isOpen={isOpen}
        onClose={() => !loading && onClose()}
        title={title}
        tone="dark"
        size="md"
        footer={
          <>
            <button type="button" className="btn btn-cancel" disabled={loading} onClick={onConfirm}>
              {loading ? <span className="loading-spinner w-4 h-4" /> : <Trash2 size={18} />}
              {confirmLabel}
            </button>
            <button
              type="button"
              className="btn btn-dark-ghost"
              disabled={loading}
              onClick={onClose}
            >
              <ArrowRight size={18} strokeWidth={2.6} />
              {cancelLabel}
            </button>
          </>
        }
      >
        <div className="del-warn-card">
          <span className="del-warn-icon">
            <Trash2 size={22} strokeWidth={2.4} />
          </span>
          <div className="del-warn-text">
            <p className="del-warn-name">{headline}</p>
            <p className="del-warn-desc">{effect}</p>
          </div>
        </div>

        {children}

        <p className="del-warn-alert">
          <AlertTriangle size={18} strokeWidth={2.4} />
          <span>
            <b>{warning}</b>
          </span>
        </p>
      </DialogShell>
    );
  }

  return (
    <DialogShell isOpen={isOpen} onClose={onClose} title={title} tone={tone === 'danger' ? 'dark' : 'default'} footer={
      <div className="flex gap-2 justify-end">
        <button type="button" className="btn btn-cancel" onClick={onClose} disabled={loading}>{cancelLabel}</button>
        <button type="button" className={tone === 'danger' ? 'btn btn-del-confirm' : 'btn btn-primary'} onClick={onConfirm} disabled={loading}>{loading ? 'جاري...' : confirmLabel}</button>
      </div>
    }>
      <DialogMessage bold>{headline}</DialogMessage>
    </DialogShell>
  );
}

export function ResultDialog({ isOpen, onClose, variant, title, message }: { isOpen: boolean; onClose: () => void; variant: 'success' | 'error' | 'info'; title: string; message: string }) {
  return (
    <DialogShell isOpen={isOpen} onClose={onClose} title={title} footer={<button type="button" className="btn btn-primary" onClick={onClose}>حسنًا</button>}>
      <DialogMessage role={variant === 'error' ? 'alert' : 'status'}>{message}</DialogMessage>
    </DialogShell>
  );
}

/** Drawer مركزي: يمين/يسار عبر usePortalPopup-like portal. */
export function Drawer({ isOpen, onClose, title, children, side = 'end' }: { isOpen: boolean; onClose: () => void; title: string; children: React.ReactNode; side?: 'start' | 'end' }) {
  const titleId = React.useId();
  /* Escape/التركيز موحّدون في useFocusTrap — لا نحتاج مستمع Escape ثانٍ هنا. */
  const { open, setOpen, coords, wrapRef, triggerRef, popupRef } = usePortalPopup({ estimatedHeight: 400, margin: 6, align: side === 'start' ? 'left' : 'right', edgePadding: 4, inset: 24, hasMaxWidth: true, maxWidthSource: 'width', expandToContent: false, globalEscape: false, getMinWidth: (r) => Math.max(340, r.width) });
  useFocusTrap(open, popupRef, () => { setOpen(false); onClose(); });
  React.useEffect(() => { setOpen(isOpen); }, [isOpen, setOpen]);
  React.useEffect(() => { if (open && !isOpen) onClose(); }, [open, isOpen, onClose]);
  if (!open) return null;
  return (
    <div ref={wrapRef}>
      <span ref={triggerRef} />
      {createPortal(
        <div ref={popupRef} className="select-popup tinted-popup" role="dialog" aria-modal="true" aria-labelledby={titleId} style={{ position: 'fixed', top: coords.top, left: coords.left, width: coords.width, maxWidth: coords.maxW || coords.width, padding: 16 }}>
          <div className="flex items-center justify-between mb-3">
            <strong id={titleId}>{title}</strong>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => { setOpen(false); onClose(); }} aria-label="إغلاق">×</button>
          </div>
          {children}
        </div>,
        document.body,
      )}
    </div>
  );
}
