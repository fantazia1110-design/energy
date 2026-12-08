'use client';

import { ButtonLink } from '@/design/primitives/Button';
import React, { useEffect, useState } from 'react';
import { RMStatusPill } from '@/design/primitives/Badge';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowRight,
  Building2,
  Calendar,
  Check,
  FileText,
  History,
  Plus,
  Tag,
  X,
  XCircle,
} from 'lucide-react';
import { getLocalizedName } from '@/lib/localization';
import { formatCurrency, formatNumber, formatDateTime } from '@/lib/utils';
import { sectionHref } from '@/lib/section-api';
import { useToast } from '@/design/primitives/feedback/Toast';
import { moduleCssVars, MODULE_COLORS } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import Modal from '@/design/primitives/overlay/Modal';
import StandardTemplate from '@/components/templates/FormTemplates';
import { Field as Field } from '@/design/primitives/field/Field';
import { TextField, Textarea } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import FieldIcon from '@/design/primitives/field/FieldIcon';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import Stable from '@/design/primitives/StableSpan';
import { CurrencyBadge as CurrencyBadge } from '@/design/primitives/Badge';
import { MoneyAmount as MoneyAmount } from '@/design/primitives/Text';
import MeasureField from '@/design/primitives/field/MeasureField';
import DateTimePicker from '@/design/primitives/field/DateTimePicker';
import { toApiNumber } from '@/lib/display-format';
import { parseLocalizedNumber } from '@/lib/number-format';
import { RMP_COLORS } from '@/design/palette/screens/raw-materials';
import { CardShell } from '@/design/primitives/Card';

interface PriceRow {
  price: string;
  effectiveDate: string;
  supplierName: string;
  notes: string;
}

function normText(v: unknown): string {
  if (!v) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return (typeof o.ar === 'string' ? o.ar : typeof o.en === 'string' ? o.en : '') || '';
  }
  return String(v);
}

function toPriceRow(v: unknown): PriceRow {
  const m = v as Record<string, unknown>;
  return {
    price: String(m.price ?? ''),
    effectiveDate: String(m.effectiveDate ?? ''),
    supplierName: normText(m.supplierName),
    notes: normText(m.notes),
  };
}

export default function RawMaterialPricesView({ sectionId }: { sectionId?: SectionId }) {
  const params = useParams();
  const id = Array.isArray(params.id) ? params.id[0] : ((params.id as string) ?? '');
  const router = useRouter();
  const toast = useToast();
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const listHref = `${base}/raw-materials`;

  const [material, setMaterial] = useState<{ name: { ar?: string; en?: string } | string; code: string } | null>(null);
  const [prices, setPrices] = useState<PriceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [addModal, setAddModal] = useState(false);
  const [form, setForm] = useState({ price: '', effectiveDate: '', supplierName: '', notes: '' });

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) setLoading(true);
    });
    const load = async () => {
      try {
        const res = await fetch(`/api/raw-materials/${id}`);
        const json = await res.json();
        if (!cancelled && json?.success && json.data) {
          const d = json.data;
          setMaterial({
            name: d.name,
            code: String(d.code ?? ''),
          });
          setPrices(Array.isArray(d.priceHistory) ? (d.priceHistory as unknown[]).map(toPriceRow) : []);
          setLoading(false);
          return;
        }
      } catch {
        /* تجاهل */
      }
      if (!cancelled) {
        setMaterial(null);
        setPrices([]);
        setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const openAdd = () => {
    setForm({
      price: '',
      effectiveDate: new Date().toISOString().slice(0, 10),
      supplierName: '',
      notes: '',
    });
    setAddModal(true);
  };

  const savePrice = async () => {
    if (!form.price || parseLocalizedNumber(form.price) <= 0) {
      toast.warning('سعر غير صحيح', 'الرجاء إدخال سعر صحيح أكبر من صفر.');
      return;
    }
    const row: PriceRow = {
      price: toApiNumber(form.price, 4),
      effectiveDate: form.effectiveDate,
      supplierName: form.supplierName,
      notes: form.notes,
    };
    setPrices((prev) => [row, ...prev]);
    setAddModal(false);
    toast.success('تم حفظ السعر', `السعر الجديد: $<MoneyAmount plain value={form.price} /> — أُضيف لسجل الأسعار.`);
    try {
      await fetch(`/api/raw-materials/${id}/prices`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          price: toApiNumber(form.price, 4),
          effectiveDate: form.effectiveDate ? new Date(form.effectiveDate) : new Date(),
          supplierId: null,
          notes: form.notes,
        }),
      });
    } catch {
      /* تجاهل */
    }
  };

  if (loading) {
    return (
      <div data-section="raw-materials" style={moduleCssVars('raw-materials')} className="flex items-center justify-center py-20 text-[var(--text-muted)] font-bold">
        جاري التحميل...
      </div>
    );
  }

  if (!material) {
    return (
      <div data-section="raw-materials" style={moduleCssVars('raw-materials')}>
        <CardShell>
          <div className="card-body text-center py-16">
            <XCircle size={48} className="mx-auto mb-4 rmp-auto-1"   />
            <h2 className="text-xl font-extrabold mb-2">المادة الخام غير موجودة</h2>
            <ButtonLink variant="back" href={listHref} className="mt-4">
              <ArrowRight size={18} />
              العودة للقائمة
            </ButtonLink>
          </div>
        </CardShell>
      </div>
    );
  }

  return (
    <div data-section="raw-materials" style={moduleCssVars('raw-materials')}>
      <StandardTemplate
        title={`سجل أسعار: ${getLocalizedName(material.name as { ar: string; en?: string })}`}
        subtitle={`كود: ${material.code}`}
        actions={
          <>
            <ButtonLink variant="back" href={listHref} >
              <ArrowRight size={18} />
              رجوع للقائمة
            </ButtonLink>
            <Button variant="primary" bare onClick={openAdd}>
              <Plus size={18} />
              إضافة سعر
            </Button>
            <ButtonLink variant="outline" href={`${listHref}/${id}`} >
              <History size={18} />
              تفاصيل المادة
            </ButtonLink>
          </>
        }
      />

      {/* جدول سجل الأسعار */}
      <CardShell>
        <div className="card-header">
          <h3 className="card-title">
            <History size={18} />
            سجل الأسعار
          </h3>
        </div>
        <div className="card-body">
          {prices.length ? (
            <div className="flex flex-col gap-3">
              {prices.map((p, i) => {
                const priceNum = parseFloat(p.price) || 0;
                const isNewest = i === 0;
                return (
                  <div
                    key={i}
                    className="price-entry rmp-auto-2"
                    
                   style={{ ['--rmp-dyn-1' as string]: `var(--px-2) solid ${isNewest ? 'var(--sc, var(--rmp-blue-500))' : 'var(--rmp-slate-300)'}`, ['--rmp-dyn-2' as string]: isNewest ? 'color-mix(in srgb, var(--sc-light, var(--rmp-blue-50)) 55%, var(--rmp-white))' : 'var(--rmp-white)', ['--rmp-dyn-3' as string]: isNewest ? '0 var(--px-8) var(--px-22) -8px var(--sc, var(--rmp-blue-500))' : '0 var(--px-4) var(--px-12) -6px var(--rmp-slate-900-12)' }}>
                    {isNewest && (
                      <span
                        
                       className="rmp-auto-3" style={{ ['--rmp-dyn-4' as string]: 'max-content' }}>
                        <RMStatusPill bg={`var(--sc, ${RMP_COLORS.blue500})`} border={`color-mix(in srgb, var(--sc, ${RMP_COLORS.blue500}) 72%, ${RMP_COLORS.black})`}>
                          أحدث سعر
                        </RMStatusPill>
                      </span>
                    )}
                    <div
                      className="price-entry-icon rmp-auto-4"
                      
                     style={{ ['--rmp-dyn-5' as string]: 'var(--sc, var(--rmp-blue-500))', ['--rmp-dyn-6' as string]: 'var(--px-2) solid var(--sc, var(--rmp-blue-500))' }}>
                      <Tag size={24} />
                    </div>
                    <div  className="rmp-auto-5">
                      <div  className="rmp-auto-6">
                        <span  lang="en" dir="ltr" className="rmp-auto-7">
                          <Stable>{formatNumber(parseFloat(p.price))}</Stable>
                          <CurrencyBadge variant="text" size="sm" />
                        </span>
                        <span
                          
                     className="rmp-auto-8" style={{ ['--rmp-dyn-4' as string]: 'max-content' }}>
                      <RMStatusPill bg={RMP_COLORS.blue600} border={RMP_COLORS.blue700}>
                        سعر الوحدة
                      </RMStatusPill>
                    </span>
                      </div>
                      <div  className="rmp-auto-9">
                        <span  className="rmp-auto-10">
                          <Calendar size={15}   className="rmp-auto-11" style={{ ['--rmp-dyn-5' as string]: 'var(--sc, var(--rmp-blue-500))' }} />
                          {p.effectiveDate ? formatDateTime(p.effectiveDate) : '—'}
                        </span>
                        <span  className="rmp-auto-10">
                          <Building2 size={15}   className="rmp-auto-11" style={{ ['--rmp-dyn-5' as string]: 'var(--sc, var(--rmp-blue-500))' }} />
                          {p.supplierName || 'غير محدد'}
                        </span>
                      </div>
                      {p.notes && (
                        <p  className="rmp-auto-12">
                          <FileText size={14}   className="rmp-auto-13" style={{ ['--rmp-dyn-5' as string]: 'var(--sc, var(--rmp-blue-500))' }} />
                          {p.notes}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-[var(--text-muted)] font-bold">
              لا يوجد سجل أسعار لهذه المادة. استخدم «إضافة سعر» لبدء السجل.
            </p>
          )}
        </div>
      </CardShell>

      {/* مودال إضافة سعر */}
      <Modal
        isOpen={addModal}
        onClose={() => setAddModal(false)}
        title="إضافة سعر جديد"
  subtitle="السعر والمورد وتاريخ السريان"
        icon={Tag}
        className="form-tinted"
        footer={
          <>
            <HeaderActionButton
              label="حفظ السعر"
              icon={<Check size={20} />}
              color={MODULE_COLORS['raw-materials'].main}
              colorLight={MODULE_COLORS['raw-materials'].light}
              index={0}
              onClick={savePrice}
            />
            <HeaderActionButton
              label="إلغاء"
              icon={<X size={20} />}
              color={RMP_COLORS.red600}
              colorLight={RMP_COLORS.red100}
              index={1}
              onClick={() => setAddModal(false)}
            />
          </>
        }
      >
        <div className="space-y-4">
          <Field label={<><FieldIcon><Tag size={15} /></FieldIcon>السعر</>}>
            <MeasureField
              value={form.price}
              onChange={(v) => setForm({ ...form, price: v })}
              badge="currency"
              placeholder="0.00"
            />
          </Field>
          <Field label={<><FieldIcon><Calendar size={15} /></FieldIcon>تاريخ السريان</>}>
            <DateTimePicker
              id="effectiveDate"
              value={form.effectiveDate}
              onChange={(v) => setForm({ ...form, effectiveDate: v })}
              ariaLabel="تاريخ السريان"
            />
          </Field>
          <Field label={<><FieldIcon><Building2 size={15} /></FieldIcon>المورد</>}>
            <TextField
              bare
              placeholder="اسم المورد (اختياري)"
              value={form.supplierName}
              onChange={(v) => setForm({ ...form, supplierName: v })}
            />
          </Field>
          <Field label={<><FieldIcon><FileText size={15} /></FieldIcon>ملاحظات</>}>
            <Textarea
              bare
              rows={3}
              placeholder="ملاحظات (اختياري)"
              value={form.notes}
              onChange={(v) => setForm({ ...form, notes: v })}
            />
          </Field>
        </div>
      </Modal>
    </div>
  );
}
