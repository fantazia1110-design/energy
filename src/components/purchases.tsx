'use client';
/* ═══ purchases المركزي — ملفات مدموجة في purchases.tsx (بانر باسم كل ملف أصلي). ═══ */

import { Building2, Calendar, CalendarClock, ClipboardList, FileText, Hash, Package, Printer, ReceiptText, ShoppingCart, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button, TBody, TD, TH, THead, TR, Table, useBodyScrollLock } from '@/design/primitives';
import { formatMoneyLean, formatNumber } from '@/lib/core';
import { formatDateTime } from '@/lib/core';

/* ═════════ src/components/purchases/PurchaseOrderDocument.tsx (مدمج) ═════════ */
export interface PurchaseOrderDocumentLine {
  id: string;
  itemType?: string;
  itemId?: string;
  quantity?: string | number;
  unitPrice?: string | number;
  discountAmount?: string | number;
  lineTotal?: string | number;
  itemName?: string;
  unitSymbol?: string | null;
}

export interface PurchaseOrderDocumentOrg {
  id: string;
  name?: { ar?: string | null; en?: string | null } | string | null;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  taxNumber?: string | null;
}

export interface PurchaseOrderDocumentData {
  poNumber: string;
  orderDate?: Date | string | null;
  expectedDate?: Date | string | null;
  status?: string;
  subtotal?: string | number | null;
  discountAmount?: string | number | null;
  taxAmount?: string | number | null;
  total?: string | number | null;
  notes?: string | null;
  currencyCode?: string | null;
  supplierName?: string | null;
  lines?: PurchaseOrderDocumentLine[] | null;
  organization?: PurchaseOrderDocumentOrg | null;
}

/**
 * الفاتورة/أمر الشراء كمستند واحد — نفس هوية الفورم الملوّن حرفيًا:
 * نفس شريط الهيدر (form-tinted modal-header)، نفس أيقونات 3D البيضاء،
 * نفس تدرّجات form-card-head، نفس خانات الحقل، نفس شريط الإجمالي المتوقع
 * (po-sum-hero). تُستخدم في:
 *   - صفحة /print/purchase-order/[id] (نسخة صفحة كاملة)
 *   - طبقة المعاينة داخل نفس الصفحة (variant="overlay") — بدون أي أزرار.
 */
export function PurchaseOrderDocument({ po, variant = 'page' }: { po: PurchaseOrderDocumentData; variant?: 'page' | 'overlay' }) {
  const org = po.organization ?? null;
  const nameObj = typeof org?.name === 'string' ? null : org?.name;
  const orgName = nameObj?.ar || nameObj?.en || (typeof org?.name === 'string' ? org.name : null) || 'BRAVO';
  const orgAddress = org?.address || '';
  const orgPhone = org?.phone || '';
  const orgEmail = org?.email || '';
  const orgTax = org?.taxNumber ? `السجل الضريبي: ${org.taxNumber}` : '';

  const lines = po.lines ?? [];
  const subtotal = parseFloat(String(po.subtotal)) || 0;
  const discount = parseFloat(String(po.discountAmount)) || 0;
  const net = Math.max(0, subtotal - discount);
  const tax = parseFloat(String(po.taxAmount)) || 0;
  const total = parseFloat(String(po.total)) || 0;

  return (
    <div className={`po-print${variant === 'overlay' ? ' po-overlay-doc' : ''}`}>
      <style>{`
        /* ============================================================
           هوية الفورم الملوّن (form-tinted) بألوان القسم: --sc = var(--pr-c-0369a1)
           ============================================================ */
        .po-print {
          --sc: var(--pr-c-0369a1);
          --sc-deep: var(--pr-c-075985);
          --sc-light: var(--pr-c-f0f9ff);
          --sc-soft: var(--pr-c-bae6fd);
          --sc-pale: var(--pr-c-e0f2fe);
          --sc-blueline: var(--pr-c-38bdf8);
          --ink: var(--pr-c-0f2942);
          --muted: var(--pr-slate-600);
          --line: var(--pr-slate-200);

          background: linear-gradient(160deg, var(--pr-c-e0f2fe) 0%, var(--pr-c-f0f9ff) 55%, var(--pr-white) 100%);
          min-height: 100vh;
          padding: var(--p-rem-0-85) var(--p-rem-1) var(--p-rem-2);
          font-family: var(--font-ar);
          direction: rtl;
          color: var(--ink);
        }
        /* وضع الطبقة المعروضة داخل نفس الصفحة — بدون خلفية الصفحة */
        .po-overlay-doc {
          background: transparent;
          min-height: 0;
          padding: 0;
        }

        /* ===== ورقة A4 بحدود الفورم المتدرجة (مثل .form-tinted.modal) ===== */
        .po-sheet {
          max-width: var(--p-px-780); margin: 0 auto;
          border: var(--p-px-2) solid transparent;
          border-radius: var(--p-px-16);
          background:
            linear-gradient(var(--pr-white), var(--pr-white)) padding-box,
            linear-gradient(135deg, var(--sc), color-mix(in srgb, var(--sc) 42%, var(--pr-white)) 38%, var(--sc) 68%, color-mix(in srgb, var(--sc) 76%, var(--pr-black))) border-box;
          box-shadow:
            0 var(--p-px-20) var(--p-px-46) -22px color-mix(in srgb, var(--sc) 55%, transparent),
            0 var(--p-px-2) var(--p-px-6) var(--pr-slate-900-06);
          padding: var(--p-px-13) var(--p-px-14) var(--p-px-11);
          font-size: var(--p-px-12-5);
        }

        /* ===== الترويسة — نفس هوية الفورم ===== */
        .po-company-row {
          display: flex; align-items: center; justify-content: space-between; gap: var(--p-rem-0-8);
          padding: var(--p-rem-0-15) var(--p-rem-0-25) var(--p-rem-0-5); margin-bottom: var(--p-rem-0-35);
          border-bottom: var(--p-px-1-5) solid var(--line);
        }
        .po-company { display: flex; align-items: center; gap: var(--p-rem-0-55); min-width: 0; }
        .po-brand-mark {
          flex: 0 0 auto; width: var(--p-px-42); height: var(--p-px-42); border-radius: var(--p-px-12);
          display: flex; align-items: center; justify-content: center;
          font-size: var(--p-rem-1-45); font-weight: 900; color: var(--sc);
          background: linear-gradient(145deg, var(--pr-white), color-mix(in srgb, var(--sc) 20%, var(--pr-white)));
          border: var(--p-px-1-5) solid color-mix(in srgb, var(--sc) 60%, transparent);
          box-shadow:
            inset 0 var(--p-px-2) var(--p-px-3) var(--pr-white-95),
            inset 0 -3px var(--p-px-6) color-mix(in srgb, var(--sc) 28%, transparent),
            0 var(--p-px-4) var(--p-px-10) -3px var(--pr-c-0369a1-50);
        }
        .po-company-name { font-size: var(--p-rem-1-1); font-weight: 900; color: var(--sc-deep); letter-spacing: 0.01em; line-height: 1.25; }
        .po-company-meta { font-size: var(--p-rem-0-72); color: var(--pr-slate-700); font-weight: 600; margin-top: var(--p-px-2); line-height: 1.55; }
        .po-company-meta b { font-weight: 800; color: var(--pr-slate-700); }

        /* شريط الأمر — نفس هيدر النافذة (gradient sc + أيقونة بيضاء 3D + نصوص بيضاء) */
        .po-band {
          position: relative; overflow: hidden;
          display: flex; align-items: center; justify-content: space-between; gap: var(--p-rem-0-8);
          background: linear-gradient(135deg, color-mix(in srgb, var(--sc) 72%, var(--pr-black)), var(--sc) 58%, color-mix(in srgb, var(--sc) 82%, var(--pr-white)));
          border-radius: var(--p-px-12); border: var(--p-px-1-5) solid color-mix(in srgb, var(--sc) 72%, var(--pr-white));
          border-bottom: var(--p-px-2) solid var(--pr-white-55);
          box-shadow:
            inset 0 var(--p-px-1) 0 var(--pr-white-40),
            inset 0 -3px var(--p-px-8) var(--pr-black-18),
            0 var(--p-px-2) 0 color-mix(in srgb, var(--sc) 45%, transparent);
          padding: var(--p-rem-0-5) var(--p-rem-0-7); margin-bottom: var(--p-px-8);
        }
        .po-band-title { display: flex; align-items: center; gap: var(--p-rem-0-55); }
        .po-band-icon {
          flex: 0 0 auto; width: var(--p-rem-2-5); height: var(--p-rem-2-5); border-radius: var(--p-rem-0-75);
          display: flex; align-items: center; justify-content: center;
          background: linear-gradient(145deg, var(--pr-white), color-mix(in srgb, var(--sc) 20%, var(--pr-white)));
          border: var(--p-px-1-5) solid var(--pr-white-90);
          box-shadow:
            inset 0 var(--p-px-2) var(--p-px-3) var(--pr-white-95),
            inset 0 -3px var(--p-px-6) color-mix(in srgb, var(--sc) 28%, transparent),
            0 var(--p-px-6) var(--p-px-14) -5px var(--pr-c-0369a1-60);
        }
        .po-band-icon svg { color: var(--sc); filter: drop-shadow(0 var(--p-px-1) var(--p-px-1) var(--pr-white-90)); }
        .po-band h2 { font-size: var(--p-rem-1-5); font-weight: 900; color: var(--pr-white); margin: 0; line-height: 1.05; text-shadow: 0 var(--p-px-1) var(--p-px-2) var(--pr-black-28); }
        .po-band small { display: block; font-size: var(--p-rem-0-6); font-weight: 800; color: var(--pr-white-85); letter-spacing: 0.24em; text-transform: uppercase; margin-top: var(--p-px-2); }
        .po-band-side { display: flex; flex-direction: column; align-items: flex-end; gap: var(--p-rem-0-3); }
        .po-po-number {
          display: inline-flex; align-items: center; gap: var(--p-rem-0-3);
          font-size: var(--p-rem-0-95); font-weight: 800; color: var(--sc-deep); font-variant-numeric: tabular-nums;
          background: var(--pr-white); border: var(--p-px-1-5) solid var(--pr-white-90);
          border-radius: var(--p-rem-0-75); padding: var(--p-rem-0-15) var(--p-rem-0-7);
          box-shadow: 0 var(--p-px-2) var(--p-px-8) -4px var(--pr-black-35), inset 0 -2px var(--p-px-3) color-mix(in srgb, var(--sc) 25%, transparent);
        }
        .po-po-number svg { color: var(--sc); }

        /* ===== بطاقات الأقسام — نفس form-card-head بتدرّج الفورم ===== */
        .po-card {
          border: var(--p-px-1-5) solid var(--sc-soft); border-radius: var(--p-px-14); overflow: hidden;
          margin-bottom: var(--p-px-8); background: var(--pr-white);
        }
        .po-card-head {
          display: flex; align-items: center; gap: var(--p-rem-0-45);
          background: linear-gradient(135deg, var(--sc), color-mix(in srgb, var(--sc) 76%, var(--pr-black)));
          color: var(--pr-white); padding: var(--p-rem-0-3) var(--p-rem-0-55);
          border-bottom: var(--p-px-2) solid var(--pr-white-55);
          box-shadow:
            inset 0 var(--p-px-1) 0 var(--pr-white-40),
            inset 0 -3px var(--p-px-8) var(--pr-black-18),
            0 var(--p-px-2) 0 color-mix(in srgb, var(--sc) 45%, transparent);
        }
        .po-card-head svg { filter: saturate(1.5) drop-shadow(0 var(--p-px-1) var(--p-px-1) var(--pr-white-90)); }
        .po-card-head-icon {
          display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto;
          width: var(--p-rem-1-35); height: var(--p-rem-1-35); border-radius: var(--p-rem-0-45);
          background: linear-gradient(145deg, var(--pr-white), color-mix(in srgb, var(--sc) 20%, var(--pr-white)));
          border: var(--p-px-1) solid var(--pr-white-90);
          box-shadow:
            inset 0 var(--p-px-1) 0 var(--pr-white),
            inset 0 -2px var(--p-px-3) color-mix(in srgb, var(--sc) 30%, transparent);
        }
        .po-card-head h3 { font-size: var(--p-rem-0-82); font-weight: 900; margin: 0; color: var(--pr-white); text-shadow: 0 var(--p-px-1) var(--p-px-2) var(--pr-black-25); letter-spacing: 0.01em; }
        .po-card-head small { font-size: var(--p-rem-0-63); font-weight: 700; color: var(--pr-white-90); margin-inline-start: var(--p-rem-0-1); letter-spacing: 0.02em; }
        .po-card-body { padding: var(--p-rem-0-4) var(--p-rem-0-6) var(--p-rem-0-45); background: var(--pr-white); }

        /* ===== بيانات الأمر — خانات زي .input بحدود ملوّنة ===== */
        .po-meta { display: grid; grid-template-columns: 1.25fr 1fr 1fr 1.15fr; gap: var(--p-px-6); }
        .po-meta > div {
          display: flex; flex-direction: column; gap: var(--p-px-2);
          padding: var(--p-rem-0-28) var(--p-rem-0-45); border-radius: var(--p-rem-0-8);
          background: var(--pr-white); border: var(--p-px-1-5) solid color-mix(in srgb, var(--sc) 65%, var(--line));
          box-shadow: 0 var(--p-px-2) var(--p-px-8) -5px color-mix(in srgb, var(--sc) 35%, transparent);
        }
        .po-meta span { display: inline-flex; align-items: center; gap: var(--p-rem-0-3); font-size: var(--p-rem-0-65); font-weight: 800; color: var(--pr-slate-700); letter-spacing: 0.03em; }
        .po-meta span svg {
          width: var(--p-rem-1-05); height: var(--p-rem-1-05); padding: var(--p-rem-0-18); border-radius: var(--p-rem-0-32);
          background: linear-gradient(145deg, var(--pr-white), color-mix(in srgb, var(--sc) 42%, var(--pr-white)));
          border: var(--p-px-1) solid color-mix(in srgb, var(--sc) 60%, transparent);
          color: var(--sc);
          box-shadow: inset 0 var(--p-px-1) 0 var(--pr-white), inset 0 -1px var(--p-px-2) color-mix(in srgb, var(--sc) 30%, transparent);
          flex-shrink: 0;
        }
        .po-meta b { font-size: var(--p-rem-0-82); font-weight: 800; color: var(--ink); font-variant-numeric: tabular-nums; line-height: 1.4; }

        /* ===== بنود الأمر — نفس ترويسة الجدول الأزرق في الفورم ===== */
        .po-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: var(--p-rem-0-74); }
        .po-table thead th {
          background: linear-gradient(135deg, var(--sc), color-mix(in srgb, var(--sc) 76%, var(--pr-black)));
          color: var(--pr-white); font-weight: 800; font-size: var(--p-rem-0-7); letter-spacing: 0.04em;
          padding: var(--p-rem-0-32) var(--p-rem-0-45); text-align: right; border: none;
          text-shadow: 0 var(--p-px-1) var(--p-px-1) var(--pr-black-22); border-bottom: var(--p-px-2) solid var(--pr-white-55);
        }
        .po-table thead th.center { text-align: center; }
        .po-table thead th:first-child { border-start-start-radius: var(--p-rem-0-65); }
        .po-table thead th:last-child { border-start-end-radius: var(--p-rem-0-65); }
        .po-table tbody td { padding: var(--p-rem-0-3) var(--p-rem-0-5); border-bottom: var(--p-px-1) solid var(--pr-slate-200); font-variant-numeric: tabular-nums; font-size: var(--p-rem-0-82); }
        .po-table tbody tr:nth-child(even) td { background: var(--sc-light); }
        .po-table tbody tr:last-child td { border-bottom: none; }
        .po-table .num { text-align: center; font-weight: 700; color: var(--ink); }
        .po-table td.center { text-align: center; }
        .po-table .item { font-weight: 700; color: var(--ink); }
        .po-table .muted { color: var(--muted); font-size: var(--p-rem-0-62); font-weight: 600; }
        .po-pill {
          display: inline-block; min-width: var(--p-px-78); text-align: center;
          background: var(--sc-pale); color: var(--sc-deep);
          font-weight: 800; border-radius: var(--p-px-9999); padding: var(--p-rem-0-14) var(--p-rem-0-55); font-size: var(--p-rem-0-78);
          box-shadow: inset 0 var(--p-px-1) 0 var(--pr-white-90);
        }

        /* ===== ملخص الأمر — نفس .po-sum-line ===== */
        .po-sum-line { display: flex; align-items: baseline; justify-content: space-between; gap: var(--p-rem-0-6); padding: var(--p-rem-0-16) var(--p-rem-0-15); }
        .po-sum-line + .po-sum-line { border-top: var(--p-px-1) dotted var(--sc-soft); }
        .po-sum-label { font-size: var(--p-rem-0-74); font-weight: 800; color: var(--pr-slate-700); }
        .po-sum-note {
          font-size: var(--p-rem-0-58); font-weight: 800; margin-inline-start: var(--p-rem-0-3); white-space: nowrap;
          background: linear-gradient(135deg, var(--sc), color-mix(in srgb, var(--sc) 76%, var(--pr-black)));
          color: var(--pr-white); border-radius: var(--p-px-9999); padding: var(--p-rem-0-07) var(--p-rem-0-5);
          text-shadow: 0 var(--p-px-1) var(--p-px-1) var(--pr-black-25);
          box-shadow: inset 0 var(--p-px-1) 0 var(--pr-white-35), 0 var(--p-px-1) var(--p-px-3) var(--pr-c-0369a1-45);
        }
        .po-sum-value { font-size: var(--p-rem-0-88); font-weight: 800; color: var(--sc-deep); font-variant-numeric: tabular-nums; white-space: nowrap; }
        .po-sum-discount .po-sum-value { color: var(--pr-amber-700); }
        .po-sum-net { border-block: var(--p-px-1-5) dashed var(--sc-soft); padding-block: var(--p-rem-0-2); margin: var(--p-px-2) 0; }
        .po-sum-net .po-sum-label { font-weight: 800; color: var(--ink); }
        .po-sum-net .po-sum-value { font-size: var(--p-rem-0-92); color: var(--sc); }

        /* الإجمالي المتوقع — نفس .po-sum-hero في الفورم، مكبّرة ومرتبة عموديًا */
        .po-hero {
          position: relative; overflow: hidden;
          border: var(--p-px-1-5) solid var(--sc-soft); border-radius: var(--p-rem-1);
          background: linear-gradient(135deg, var(--pr-c-e0f2fe) 0%, var(--sc-light) 45%, var(--pr-white) 100%);
          box-shadow: inset 0 var(--p-px-1-5) 0 var(--pr-white-90);
          margin-top: var(--p-px-7); padding: var(--p-rem-0-5) var(--p-rem-0-6);
          display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--p-rem-0-15);
          text-align: center;
        }
        .po-hero-title { display: inline-flex; align-items: center; gap: var(--p-rem-0-4); font-size: var(--p-rem-0-9); font-weight: 900; color: var(--sc-deep); }
        .po-hero-title svg {
          width: var(--p-rem-1-35); height: var(--p-rem-1-35); padding: var(--p-rem-0-2); border-radius: var(--p-rem-0-38);
          background: linear-gradient(145deg, var(--pr-white), color-mix(in srgb, var(--sc) 42%, var(--pr-white)));
          border: var(--p-px-1) solid color-mix(in srgb, var(--sc) 60%, transparent); color: var(--sc);
        }
        .po-hero-total { position: relative; font-size: var(--p-rem-1-85); font-weight: 900; color: var(--sc-deep); font-variant-numeric: tabular-nums; white-space: nowrap; letter-spacing: 0.01em; line-height: 1.15; }
        .po-hero-sub { position: relative; font-size: var(--p-rem-0-68); font-weight: 600; color: var(--muted); }

        /* ===== ملاحظات — خانة .input ===== */
        .po-notes { font-size: var(--p-rem-0-74); color: var(--pr-slate-800); line-height: 1.6; }

        /* ===== التوقيعات ===== */
        .po-signatures { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--p-rem-0-5); margin: var(--p-px-3) 0 var(--p-px-5); }
        .po-sig { border: var(--p-px-1-5) dashed var(--sc-soft); border-radius: var(--p-rem-0-9); padding: var(--p-rem-0-25) var(--p-rem-0-45); height: var(--p-px-44); display: flex; flex-direction: column; justify-content: space-between; background: var(--sc-light); }
        .po-sig span { font-size: var(--p-rem-0-66); font-weight: 800; color: var(--pr-slate-700); }
        .po-sig small { font-size: var(--p-rem-0-59); color: var(--muted); }

        /* (شُطب تذييل المستند — لا يظهر أي سطر آلي فيه) */

        @page { size: A4; margin: 8mm; }
        @media print {
          /* /print route — لا طبقة: نحتفظ بالتسلسل الطبيعي ونخفي كل شيء غير المستند */
          body:not([data-invoice-open]) #bravo-workspace > *:not(.main-content) { display: none !important; }
          body:not([data-invoice-open]) main.main-content > *:not(.po-print) { display: none !important; }

          /* طبقة الفاتورة عبر البوابة: أخوّة مباشرة مع body — نحتفظ بها وحدها */
          body[data-invoice-open] > *:not(.po-invoice-overlay) { display: none !important; }

          .po-print,
          .po-invoice-overlay,
          .po-invoice-scroll,
          .po-overlay-doc,
          .po-overlay-doc .po-sheet {
            position: static !important;
            display: block !important;
            overflow: visible !important;
            height: auto !important;
            min-height: 0 !important;
            background: var(--pr-white) !important;
            padding: 0 !important;
            margin: 0 !important;
            box-shadow: none !important;
          }

          /* ورقة المستند على عرض الصفحة كاملًا بلا هوامش إضافية */
          .po-sheet {
            position: static !important;
            max-width: none !important;
            width: 100% !important;
            border: none !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            margin: 0 !important;
          }
          .po-invoice-backdrop,
          .po-invoice-print,
          .po-invoice-close {
            display: none !important;
          }

          .po-table thead { display: table-header-group; }
          .po-card, .po-sig, .po-hero, .po-table tr { break-inside: avoid; }
          * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
        @media (max-width: var(--p-px-640)) {
          .po-company-row { flex-direction: column; align-items: flex-start; gap: var(--p-rem-0-4); }
          .po-company-brand { display: none; }
          .po-band { flex-direction: column; align-items: flex-start; }
          .po-band-side { align-items: flex-start; flex-direction: row; gap: var(--p-rem-0-6); }
          .po-meta { grid-template-columns: 1fr 1fr; }
          .po-signatures { grid-template-columns: 1fr; }
          .po-hero { flex-direction: column; align-items: flex-start; }
        }
      `}</style>

      <article className="po-sheet">
        {/* سطر هوية الشركة */}
        <header className="po-company-row">
          <div className="po-company">
            <div className="po-brand-mark">ب</div>
            <div>
              <div className="po-company-name">{orgName}</div>
              <div className="po-company-meta">
                <div>
                  {orgAddress && <span>{orgAddress}</span>}
                  {(orgPhone || orgEmail) && <span> · </span>}
                  {orgPhone && <span>{orgPhone}</span>}
                  {orgPhone && orgEmail && ' · '}
                  {orgEmail && <span dir="ltr">{orgEmail}</span>}
                </div>
                {orgTax && <div>{orgTax}</div>}
              </div>
            </div>
          </div>
          <div className="si-pod-1 po-company-brand" >
            <div className="si-pod-2">BRAVO</div>
          </div>
        </header>

        {/* شريط الأمر — نفس هيدر نافذة الفورم بألوانها */}
        <div className="po-band" role="heading" aria-level={1} aria-label="أمر شراء">
          <div className="po-band-title">
            <span className="po-band-icon" aria-hidden="true"><ShoppingCart size={20} strokeWidth={2.4} /></span>
            <span>
              <h2>أمر شراء</h2>
              <small>Purchase Order</small>
            </span>
          </div>
          <div className="po-band-side">
            <span className="po-po-number" dir="ltr"><Hash size={13} strokeWidth={2.4} />{po.poNumber}</span>
          </div>
        </div>

        {/* بيانات الأمر — نفس قسم الفورم */}
        <section className="po-card" aria-label="بيانات الأمر">
          <div className="po-card-head">
            <span className="po-card-head-icon"><ClipboardList size={12} strokeWidth={2.4} color="var(--sc)" /></span>
            <h3>بيانات الأمر</h3>
            <small>المورد ومواعيد التسليم</small>
          </div>
          <div className="po-card-body">
            <div className="po-meta">
              <div>
                <span><Building2 size={10} strokeWidth={2.4} />المورد</span>
                <b>{po.supplierName || '—'}</b>
              </div>
              <div>
                <span><Hash size={10} strokeWidth={2.4} />رقم الأمر</span>
                <b dir="ltr" className="si-pod-3">{po.poNumber}</b>
              </div>
              <div>
                <span><Calendar size={10} strokeWidth={2.4} />تاريخ الأمر</span>
                <b>{po.orderDate ? formatDateTime(po.orderDate) : '—'}</b>
              </div>
              <div>
                <span><CalendarClock size={10} strokeWidth={2.4} />التاريخ والوقت المتوقع</span>
                <b>{po.expectedDate ? formatDateTime(po.expectedDate) : '—'}</b>
              </div>
            </div>
          </div>
        </section>

        {/* بنود الأمر — نفس قسم الفورم */}
        <section className="po-card" aria-label="بنود الأمر">
          <div className="po-card-head">
            <span className="po-card-head-icon"><Package size={12} strokeWidth={2.4} color="var(--sc)" /></span>
            <h3>بنود الأمر</h3>
            <small>الأصناف والكميات والأسعار</small>
          </div>
          <div className="po-card-body">
            <Table className="po-table" aria-label="بنود أمر الشراء">
              <THead>
                <TR>
                  <TH className="center">الصنف</TH>
                  <TH className="center pod-auto-1" >الكمية</TH>
                  <TH className="center pod-auto-2" >سعر الوحدة</TH>
                  <TH className="center pod-auto-3" >الخصم</TH>
                  <TH className="center pod-auto-4" >إجمالي البند</TH>
                </TR>
              </THead>
              <TBody>
                {lines.map((l) => {
                  const qty = parseFloat(String(l.quantity)) || 0;
                  const price = parseFloat(String(l.unitPrice)) || 0;
                  const disc = parseFloat(String(l.discountAmount)) || 0;
                  const lineTotal = parseFloat(String(l.lineTotal)) || qty * price - disc;
                  return (
                    <TR key={l.id}>
                      <TD className="item center">
                        {l.itemName}
                        {l.unitSymbol && <span className="muted"> ({l.unitSymbol})</span>}
                      </TD>
                      <TD className="num">{formatNumber(qty)}</TD>
                      <TD className="num">{formatMoneyLean(price)}</TD>
                      <TD className="num">{disc > 0 ? `− ${formatMoneyLean(disc)}` : '—'}</TD>
                      <TD className="num"><span className="po-pill">{formatMoneyLean(lineTotal)}</span></TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          </div>
        </section>

        {/* ملخص الأمر — نفس قسم الفورم */}
        <section className="po-card" aria-label="ملخص الأمر">
          <div className="po-card-head">
            <span className="po-card-head-icon"><ReceiptText size={12} strokeWidth={2.4} color="var(--sc)" /></span>
            <h3>ملخص الأمر</h3>
            <small>تفصيل الحساب قبل الحفظ</small>
          </div>
          <div className="po-card-body">
            <div className="po-sum-line">
              <span className="po-sum-label">المجموع الفرعي<span className="po-sum-note">(بعد خصم البنود)</span></span>
              <span className="po-sum-value">{formatMoneyLean(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="po-sum-line po-sum-discount">
                <span className="po-sum-label">خصم على الأمر</span>
                <span className="po-sum-value">− {formatMoneyLean(discount)}</span>
              </div>
            )}
            <div className="po-sum-line po-sum-net">
              <span className="po-sum-label">صافي بعد الخصم</span>
              <span className="po-sum-value">{formatMoneyLean(net)}</span>
            </div>
            {tax > 0 && (
              <div className="po-sum-line">
                <span className="po-sum-label">الضريبة</span>
                <span className="po-sum-value">{formatMoneyLean(tax)}</span>
              </div>
            )}
            {discount === 0 && tax === 0 && (
              <div className="po-sum-line">
                <span className="po-sum-label">الخصم / الضريبة</span>
                <span className="po-sum-value">لا يوجد</span>
              </div>
            )}
            <div className="po-hero">
              <span className="po-hero-title"><ReceiptText size={12} strokeWidth={2.4} />الإجمالي المتوقع</span>
              <b className="po-hero-total" dir="ltr">{formatMoneyLean(total)}</b>
              <span className="po-hero-sub">صافي الأمر بعد الخصم + الضريبة</span>
            </div>
          </div>
        </section>

        {/* ملاحظات */}
        {po.notes && (
          <section className="po-card" aria-label="ملاحظات">
            <div className="po-card-head">
              <span className="po-card-head-icon"><FileText size={12} strokeWidth={2.4} color="var(--sc)" /></span>
              <h3>ملاحظات</h3>
            </div>
            <div className="po-card-body">
              <p className="po-notes">{po.notes}</p>
            </div>
          </section>
        )}

        {/* التوقيعات */}
        <div className="po-signatures">
          <div className="po-sig"><span>توقيع المورد / ختم الشركة</span><small>التاريخ: ...... / ...... / ………</small></div>
          <div className="po-sig"><span>المستلم / مسؤول المخزن</span><small>التاريخ: ...... / ...... / ………</small></div>
          <div className="po-sig"><span>اعتماد الإدارة</span><small>التاريخ: ...... / ...... / ………</small></div>
        </div>
      </article>
    </div>
  );
}

/* ═════════ src/components/purchases/PurchaseOrderInvoice.tsx (مدمج) ═════════ */
/**
 * طبقة فاتورة أمر الشراء داخل نفس الصفحة — المستند فقط، بدون أي أزرار:
 * الإغلاق عبر Escape أو النقر على الخلفية فقط.
 */
export function PurchaseOrderInvoice({ poId, onClose }: { poId: string; onClose: () => void }) {
  const [state, setState] = useState<{ status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; po: PurchaseOrderDocumentData }>({ status: 'loading' });

  /* Escape للإغلاق */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  /* منع تمرير الخلفية من المصدر المشترك + تفعيل نمط الطباعة (الطبقة فقط تظهر على الورق) */
  useBodyScrollLock(true);
  useEffect(() => {
    document.body.setAttribute('data-invoice-open', '1');
    return () => { document.body.removeAttribute('data-invoice-open'); };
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
