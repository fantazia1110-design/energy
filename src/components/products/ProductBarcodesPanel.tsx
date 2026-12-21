'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Barcode, Download, Plus, Printer, RefreshCw, Star, Trash2, X } from 'lucide-react';
import { FormCard as FormCard } from '@/design/primitives/Card';
import { Field as Field } from '@/design/primitives/field/Field';
import Select from '@/design/primitives/field/Select';
import { TextField, Checkbox } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import Modal from '@/design/primitives/overlay/Modal';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import { useToast } from '@/design/primitives/feedback/Toast';
import { MODULE_COLORS } from '@/config/sections';
import { formatMoneyLean } from '@/lib/display-format';
import { downloadBarcodeSvg, renderBarcodeSvg } from '@/lib/barcode';
import type { BarcodeType } from '@/lib/barcode-service';
import { PBP_COLORS } from '@/design/palette/screens/production';

interface BarcodeRow {
  id: string;
  productId: string;
  barcode: string;
  type: string;
  isPrimary: boolean;
  createdAt?: string | null;
}

interface ProductBarcodesPanelProps {
  productId: string;
  productName?: string;
  productCode?: string | null;
  retailPrice?: string | number | null;
  /** تُستدعى عند تغيّر الأساسي لمزامنة حقل الباركود الرئيسي في نموذج المنتج */
  onPrimaryChange?: (barcode: string) => void;
}

const PRINT_CSS = `
@media print {
  body * { visibility: hidden !important; }
  #barcode-label-print, #barcode-label-print * { visibility: visible !important; }
  #barcode-label-print {
    position: fixed; inset: 0; background: ${PBP_COLORS.white}; color: ${PBP_COLORS.black};
    padding: 12mm; direction: ltr;
  }
  .barcode-label {
    width: 90mm; max-width: 90mm; margin: 0 0 10mm 0; padding: 4mm;
    border: var(--p-px-1) solid ${PBP_COLORS.black}; page-break-after: always; text-align: center;
    font-family: var(--font-en); background: ${PBP_COLORS.white}; color: ${PBP_COLORS.black};
  }
  .barcode-label svg { width: 100%; height: auto; }
}
`;

function typeLabel(type: string): string {
  return type === 'ean13' ? 'EAN-13' : 'Code128';
}

function BarcodeLabel({
  barcode,
  type,
  productName,
  productCode,
  retailPrice,
}: {
  barcode: string;
  type: BarcodeType;
  productName: string;
  productCode?: string | null;
  retailPrice?: string | number | null;
}) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    void renderBarcodeSvg(svgRef.current, barcode, type);
  }, [barcode, type]);

  return (
    <div
      className="barcode-label bg-[color:var(--sys-surface)] text-[color:var(--sys-text)] border border-[color:var(--sys-text)] p-3 text-center pbp-auto-1"
      
     style={{ ['--pbp-dyn-1' as string]: '90mm' }}>
      <p className="font-bold text-sm leading-snug" dir="rtl">{productName || 'منتج'}</p>
      {productCode ? (
        <p className="text-xs" dir="ltr">{productCode}</p>
      ) : null}
      <svg
        ref={svgRef}
        data-testid="barcode-label-svg"
        role="img"
        aria-label={`باركود ${barcode}`}
        className="mx-auto my-2 w-full pbp-auto-2"
        
       style={{ ['--pbp-dyn-2' as string]: '80mm' }} />
      <p className="text-xs font-bold" dir="ltr">{barcode}</p>
      {retailPrice != null && String(retailPrice) !== '' ? (
        <p className="text-xs font-bold mt-1" dir="rtl">
          السعر: {formatMoneyLean(retailPrice)}
        </p>
      ) : null}
    </div>
  );
}

export default function ProductBarcodesPanel({
  productId,
  productName,
  productCode,
  retailPrice,
  onPrimaryChange,
}: ProductBarcodesPanelProps) {
  const toast = useToast();
  const [rows, setRows] = useState<BarcodeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [newBarcode, setNewBarcode] = useState('');
  const [newType, setNewType] = useState<BarcodeType>('code128');
  const [makePrimary, setMakePrimary] = useState(false);
  const [saving, setSaving] = useState(false);
  const [labelRow, setLabelRow] = useState<BarcodeRow | null>(null);
  const [labelQty, setLabelQty] = useState(1);

  const reload = () => {
    fetch(`/api/products/${productId}/barcodes`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => setRows(json?.success ? json.data || [] : []))
      .catch(() => setRows([]));
  };

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch(`/api/products/${productId}/barcodes`, { cache: 'no-store' });
        const json = await res.json();
        if (!cancelled) setRows(json?.success ? json.data || [] : []);
      } catch {
        if (!cancelled) setRows([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [productId]);

  const addManual = async () => {
    const value = newBarcode.trim();
    if (!value) {
      toast.warning('بيانات ناقصة', 'أدخل الباركود أو اضغط توليد');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/products/${productId}/barcodes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ barcode: value, type: newType, isPrimary: makePrimary }),
      });
      const json = await res.json();
      if (json?.success) {
        toast.success('تمت الإضافة', json.message || 'أُضيف الباركود للمنتج');
        if (json.data?.isPrimary) onPrimaryChange?.(String(json.data.barcode));
        setNewBarcode('');
        setMakePrimary(false);
        reload();
      } else {
        toast.error('فشل الإضافة', json?.error || 'تعذر إضافة الباركود');
      }
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم');
    } finally {
      setSaving(false);
    }
  };

  const addGenerated = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/products/${productId}/barcodes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ generate: true, type: newType, isPrimary: makePrimary }),
      });
      const json = await res.json();
      if (json?.success) {
        toast.success('تم التوليد', json.message || 'تم توليد باركود جديد');
        if (json.data?.isPrimary) onPrimaryChange?.(String(json.data.barcode));
        setMakePrimary(false);
        reload();
      } else {
        toast.error('فشل التوليد', json?.error || 'تعذر توليد الباركود');
      }
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم');
    } finally {
      setSaving(false);
    }
  };

  const setPrimary = async (row: BarcodeRow) => {
    try {
      const res = await fetch(`/api/products/${productId}/barcodes/${row.id}`, {
        method: 'PATCH',
      });
      const json = await res.json();
      if (json?.success) {
        toast.success('تم التعيين', 'أصبح هذا الباركود هو الأساسي');
        onPrimaryChange?.(String(json.data?.barcode || row.barcode));
        reload();
      } else {
        toast.error('فشل التعيين', json?.error || 'تعذر تعيين الباركود كأساسي');
      }
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم');
    }
  };

  const remove = async (row: BarcodeRow) => {
    try {
      const res = await fetch(`/api/products/${productId}/barcodes/${row.id}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (json?.success) {
        toast.success('تم الحذف', 'حُذف الباركود من المنتج');
        if (row.isPrimary) onPrimaryChange?.(json.data?.primaryBarcode || '');
        reload();
      } else {
        toast.error('فشل الحذف', json?.error || 'تعذر حذف الباركود');
      }
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم');
    }
  };

  const openLabel = (row: BarcodeRow) => {
    setLabelRow(row);
    setLabelQty(1);
  };

  const handleDownloadSvg = async () => {
    if (!labelRow) return;
    try {
      await downloadBarcodeSvg(
        labelRow.barcode,
        (labelRow.type === 'ean13' ? 'ean13' : 'code128') as BarcodeType,
        `barcode-${labelRow.barcode}`
      );
    } catch {
      toast.error('فشل التصدير', 'تعذر تنزيل ملف SVG');
    }
  };

  const labelType = (labelRow?.type === 'ean13' ? 'ean13' : 'code128') as BarcodeType;
  const copies = Math.max(1, Math.min(200, Math.floor(labelQty) || 1));

  return (
    <FormCard
      title="باركودات المنتج"
      subtitle="عدة باركودات لكل منتج (Code128 / EAN-13) — الأساسي يُزامَن مع حقل الباركود"
      icon={Barcode}
    >
      <style>{PRINT_CSS}</style>

      {loading ? (
        <p className="text-sm font-bold text-[color:var(--c-slate-500)]">جاري التحميل...</p>
      ) : rows.length > 0 ? (
        <div className="space-y-2">
          {rows.map((row) => (
            <div
              key={row.id}
              data-testid="barcode-row"
              className="flex items-center justify-between gap-3 dsr-control border px-3 py-2 pbp-auto-3"
              
            >
              <div className="flex items-center gap-2 min-w-0">
                <Barcode size={16} className="text-[var(--sc)] shrink-0" />
                <div className="min-w-0">
                  <p className="font-bold [overflow-wrap:anywhere]" dir="ltr">
                    {row.barcode}
                    <span className="ms-2 text-xs font-black text-[color:var(--c-slate-500)]">
                      {typeLabel(row.type)}
                    </span>
                    {row.isPrimary && (
                      <span className="ms-2 text-xs font-black text-[color:var(--c-green-600)]">أساسي</span>
                    )}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button variant="outline"
                  bare
                  type="button"
                  
                  onClick={() => openLabel(row)}
                  title="معاينة الملصق وطباعته"
                >
                  <Printer size={15} />
                  ملصق
                </Button>
                {!row.isPrimary && (
                  <Button variant="outline"
                    bare
                    type="button"
                    
                    onClick={() => void setPrimary(row)}
                    title="تعيين كأساسي"
                  >
                    <Star size={15} />
                  </Button>
                )}
                <Button variant="danger"
                  bare
                  type="button"
                  
                  onClick={() => void remove(row)}
                  title="حذف"
                >
                  <Trash2 size={15} />
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm font-bold text-[color:var(--c-slate-500)] mb-3">لا توجد باركودات مرتبطة بعد.</p>
      )}

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-[1fr_var(--p-px-170)_auto_auto] gap-3 items-center">
        <Field label="باركود جديد">
          <TextField
            bare
            testId="barcode-new-input"
            dir="ltr"
            value={newBarcode}
            onChange={setNewBarcode}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void addManual();
              }
            }}
            placeholder="أدخل الباركود..."
          />
        </Field>
        <Field label="النوع">
          <Select
            options={[
              { value: 'code128', label: 'Code128' },
              { value: 'ean13', label: 'EAN-13' },
            ]}
            value={newType}
            onChange={(v) => setNewType(v as BarcodeType)}
          />
        </Field>
        <label className="flex items-center gap-2 text-sm font-bold pb-2">
          <Checkbox
            bare
            checked={makePrimary}
            onChange={setMakePrimary}
          />
          أساسي
        </label>
        <div className="flex items-center gap-2">
          <Button variant="primary"
            bare
            type="button"
            dataAttrs={{ 'data-testid': 'barcode-add-button' }}
            
            onClick={() => void addManual()}
            disabled={saving}
          >
            <Plus size={17} />
            إضافة
          </Button>
          <Button variant="outline"
            bare
            type="button"
            dataAttrs={{ 'data-testid': 'barcode-generate-button' }}
            
            onClick={() => void addGenerated()}
            disabled={saving}
          >
            <RefreshCw size={16} />
            توليد
          </Button>
        </div>
      </div>

      <Modal
        isOpen={!!labelRow}
        onClose={() => setLabelRow(null)}
        title="ملصق الباركود"
        subtitle={labelRow ? `${typeLabel(labelRow.type)} — ${labelRow.barcode}` : undefined}
        icon={Printer}
        size="lg"
        className="form-tinted"
        footer={
          <>
            <HeaderActionButton
              label="طباعة / PDF"
              icon={<Printer size={20} />}
              color={MODULE_COLORS.products.main}
              colorLight={MODULE_COLORS.products.light}
              index={0}
              onClick={() => window.print()}
            />
            <HeaderActionButton
              label="تنزيل SVG"
              icon={<Download size={20} />}
              color={MODULE_COLORS.products.main}
              colorLight={MODULE_COLORS.products.light}
              index={1}
              onClick={() => void handleDownloadSvg()}
            />
            <HeaderActionButton
              label="إغلاق"
              icon={<X size={20} />}
              color={PBP_COLORS.red600}
              colorLight={PBP_COLORS.red100}
              index={2}
              onClick={() => setLabelRow(null)}
            />
          </>
        }
      >
        <div className="flex items-center gap-3 mb-4">
          <Field label="عدد النسخ">
            <TextField
              bare
              type="number"
              min={1}
              max={200}
              value={String(labelQty)}
              onChange={(v) => setLabelQty(Number(v) || 1)}
            />
          </Field>
        </div>
        {labelRow ? (
          <div id="barcode-label-print" className="space-y-4">
            {Array.from({ length: copies }, (_, index) => (
              <BarcodeLabel
                key={`${labelRow.id}-${index}`}
                barcode={labelRow.barcode}
                type={labelType}
                productName={productName || ''}
                productCode={productCode}
                retailPrice={retailPrice}
              />
            ))}
          </div>
        ) : null}
      </Modal>
    </FormCard>
  );
}
