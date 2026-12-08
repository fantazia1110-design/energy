'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Printer } from 'lucide-react';
import PurchaseOrderDocument, { type PurchaseOrderDocumentData } from './PurchaseOrderDocument';
import { Button } from '@/design/primitives/Button';

/**
 * طبقة فاتورة أمر الشراء داخل نفس الصفحة — المستند فقط، بدون أي أزرار:
 * الإغلاق عبر Escape أو النقر على الخلفية فقط.
 */
export default function PurchaseOrderInvoice({ poId, onClose }: { poId: string; onClose: () => void }) {
  const [state, setState] = useState<{ status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; po: PurchaseOrderDocumentData }>({ status: 'loading' });

  /* Escape للإغلاق */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  /* منع تمرير الخلفية + تفعيل نمط الطباعة (الطبقة فقط تظهر على الورق) */
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.body.setAttribute('data-invoice-open', '1');
    return () => { document.body.style.overflow = prev; document.body.removeAttribute('data-invoice-open'); };
  }, []);

  /* جلب أمر الشراء */
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/purchase-orders/${poId}`, { cache: 'no-store' })
      .then((x) => (x.ok ? x.json() : x.json().then((b: { error?: string }) => Promise.reject(new Error(b?.error || 'تعذر جلب أمر الشراء')))))
      .then((json) => {
        if (cancelled) return;
        if (!json?.success || !json?.data) {
          setState({ status: 'error', message: 'تعذر جلب أمر الشراء' });
          return;
        }
        setState({ status: 'ready', po: json.data as PurchaseOrderDocumentData });
      })
      .catch((err) => {
        if (cancelled) return;
        setState({ status: 'error', message: err?.message || 'تعذر جلب أمر الشراء' });
      });
    return () => { cancelled = true; };
  }, [poId]);

  const overlay = (
    <div className="po-invoice-overlay" role="dialog" aria-modal="true" aria-label="فاتورة أمر الشراء">
      <style>{`
        .po-invoice-overlay {
          position: fixed; inset: 0; z-index: 1400;
          display: flex; flex-direction: column;
          font-family: var(--font-ar);
        }
        .po-invoice-backdrop {
          position: absolute; inset: 0;
          background: transparent;
          cursor: default;
        }
        .po-invoice-scroll {
          position: relative; flex: 1; overflow-y: auto; overscroll-behavior: contain;
          padding: var(--p-rem-0-6) var(--p-rem-0-75) var(--p-rem-0-9);
        }
        /* الطبقة فوق نفس الصفحة — الشفافة بكامل الشاشة، والمستند يتوسط مع ظل أوضح */
        .po-overlay-doc { max-width: var(--p-px-780); margin: 0 auto; }
        .po-overlay-doc .po-sheet { max-width: 100%; box-shadow: 0 var(--p-px-30) var(--p-px-70) -22px var(--pr-c-0369a1-55); }

        .po-invoice-status {
          position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center;
          gap: var(--p-rem-0-75); min-height: 40vh; color: var(--pr-c-075985); text-align: center;
        }
        .po-invoice-spinner {
          width: var(--p-rem-2-6); height: var(--p-rem-2-6); border-radius: var(--p-px-9999);
          border: var(--p-px-3) solid var(--pr-c-0369a1-18); border-top-color: var(--pr-c-0369a1);
          animation: po-invoice-spin var(--ds-t-0p75) linear infinite;
        }
        @keyframes po-invoice-spin { to { transform: rotate(360deg); } }
        .po-invoice-status p { margin: 0; font-size: var(--p-rem-0-95); font-weight: 800; color: var(--pr-c-075985); }
        .po-invoice-status small { font-size: var(--p-rem-0-8); color: var(--pr-c-0369a1); font-weight: 600; }

        .po-invoice-error-icon {
          display: inline-flex; align-items: center; justify-content: center;
          width: var(--p-rem-3); height: var(--p-rem-3); border-radius: var(--p-rem-0-9);
          background: var(--pr-c-f0f9ff); border: var(--p-px-1-5) solid var(--pr-c-bae6fd); color: var(--pr-c-075985);
        }

        /* زر الإغلاق (X) — يظهر على الشاشة فقط، لا يظهر في الطباعة */
        .po-invoice-close {
          position: absolute; top: var(--p-rem-0-65); left: var(--p-rem-0-75); z-index: 3;
          display: inline-flex; align-items: center; justify-content: center;
          width: var(--p-rem-2-4); height: var(--p-rem-2-4); border-radius: var(--p-px-9999); border: var(--p-px-1-5) solid var(--pr-white-60);
          background: linear-gradient(150deg, var(--pr-c-0369a1), color-mix(in srgb, var(--pr-c-0369a1) 76%, var(--pr-black)));
          color: var(--pr-white); cursor: pointer;
          box-shadow: inset 0 var(--p-px-1-5) 0 var(--pr-white-35), 0 var(--p-px-4) var(--p-px-12) -3px var(--pr-c-0369a1-60);
          transition: filter var(--ds-duration-fast) var(--ds-ease-out), transform var(--ds-duration-fast) var(--ds-ease-out);
        }
        .po-invoice-close:hover { filter: brightness(1.1) saturate(1.05); transform: scale(1.06); }
        .po-invoice-close:focus-visible { outline: var(--p-px-2) solid var(--pr-c-38bdf8); outline-offset: var(--p-px-2); }
        @media print { .po-invoice-close { display: none !important; } }

        /* زر الطباعة — يطفو فوق الطبقة، ولا يظهر في الطباعة أبدًا (لا يظهر إلا على الشاشة) */
        .po-invoice-print {
          position: absolute; bottom: var(--p-rem-1-1); left: var(--p-rem-1-25); z-index: 2;
          display: inline-flex; align-items: center; gap: var(--p-rem-0-45);
          font-family: inherit; font-weight: 800; font-size: var(--p-rem-0-85);
          color: var(--pr-white); text-shadow: 0 var(--p-px-1) var(--p-px-1) var(--pr-black-30);
          background: linear-gradient(135deg, var(--pr-c-0369a1), color-mix(in srgb, var(--pr-c-0369a1) 76%, var(--pr-black)));
          border: var(--p-px-1-5) solid var(--pr-white-35); border-radius: var(--p-px-9999);
          padding: var(--p-rem-0-5) var(--p-rem-1-25); cursor: pointer;
          box-shadow: inset 0 var(--p-px-1-5) 0 var(--pr-white-35), 0 var(--p-px-6) var(--p-px-16) -4px var(--pr-c-0369a1-65);
          transition: filter var(--ds-duration-fast) var(--ds-ease-out), transform var(--ds-duration-fast) var(--ds-ease-out);
        }
        .po-invoice-print:hover { filter: brightness(1.1) saturate(1.05); transform: translateY(-1px); }
        .po-invoice-print:focus-visible { outline: var(--p-px-2) solid var(--pr-c-38bdf8); outline-offset: var(--p-px-3); }
        @media print { .po-invoice-print { display: none !important; } }
      `}</style>

      <Button bare type="button" className="po-invoice-backdrop" ariaLabel="إغلاق" onClick={onClose} />
      <Button bare type="button" className="po-invoice-close" onClick={onClose} ariaLabel="إغلاق الفاتورة" title="إغلاق (Escape)">
        <X size={17} strokeWidth={2.6} />
      </Button>
      <Button bare type="button" className="po-invoice-print" onClick={() => window.print()} title="طباعة الفاتورة" ariaLabel="طباعة الفاتورة">
        <Printer size={17} strokeWidth={2.2} /> طباعة
      </Button>

      <div className="po-invoice-scroll">
        {state.status === 'loading' && (
          <div className="po-invoice-status" aria-live="polite">
            <span className="po-invoice-spinner" aria-hidden="true" />
            <p>جارٍ تحميل الفاتورة…</p>
            <small>اضغط Escape أو خارج المستند للإغلاق</small>
          </div>
        )}

        {state.status === 'error' && (
          <div className="po-invoice-status" role="alert">
            <span className="po-invoice-error-icon" aria-hidden="true"><X size={22} strokeWidth={2.2} /></span>
            <p>{state.message}</p>
            <small>اضغط Escape أو خارج المستند للإغلاق</small>
          </div>
        )}

        {state.status === 'ready' && <PurchaseOrderDocument po={state.po} variant="overlay" />}
      </div>
    </div>
  );

  /* بوابة إلى body — يتجاوز تخطيط الصفحة تمامًا (نظير نمط Modal في المشروع) */
  return typeof document !== 'undefined' ? createPortal(overlay, document.body) : overlay;
}
