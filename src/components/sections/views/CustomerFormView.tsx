'use client';

import { ButtonLink } from '@/design/primitives/Button';
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, CreditCard, Hash, ListOrdered, Mail, MapPin, Phone, Save, StickyNote, ToggleLeft, User, X } from 'lucide-react';
import PageHeader from '@/components/shell/PageHeader';
import { FormFooter } from '@/design/primitives/Card';
import { FormPage, FormProgress } from '@/design/system/FormPage';
import { Field as Field } from '@/design/primitives/field/Field';
import { TextField, Textarea } from '@/design/primitives/Field';
import FieldIcon from '@/design/primitives/field/FieldIcon';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import Select from '@/design/primitives/field/Select';
import MeasureField from '@/design/primitives/field/MeasureField';
import { useToast } from '@/design/primitives/feedback/Toast';
import { toApiNumber } from '@/lib/display-format';
import { customerCreatePayload } from '@/lib/customer-create.mjs';
import { sectionHref } from '@/lib/section-api';
import { moduleCssVars, MODULE_COLORS } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import { CUSF_COLORS } from '@/design/palette/screens/customers';
import { CardShell } from '@/design/primitives/Card';
import { usePriceLists, PRICE_KIND_LABELS } from './PriceListsView';

const SC = MODULE_COLORS.customers.main;
const SC_LIGHT = MODULE_COLORS.customers.light;

interface CustomerForm {
  code: string;
  nameAr: string;
  phone: string;
  email: string;
  address: string;
  creditLimit: string;
  priceListId: string;
  notes: string;
  isActive: boolean;
}

const emptyForm: CustomerForm = {
  code: '',
  nameAr: '',
  phone: '',
  email: '',
  address: '',
  creditLimit: '0',
  priceListId: '',
  notes: '',
  isActive: true,
};

export default function CustomerFormView({
  sectionId,
  id,
}: {
  sectionId?: SectionId;
  id?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const [form, setForm] = useState<CustomerForm>(emptyForm);
  const creating = !id;
  const [selectedSection, setSelectedSection] = useState<SectionId | ''>(sectionId ?? '');
  const { lists: priceLists } = usePriceLists(sectionId ?? selectedSection ?? undefined);
  const [loading, setLoading] = useState(!creating);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch(`/api/customers/${id}`, { cache: 'no-store' });
        const json = await res.json();
        if (!cancelled && json?.success && json.data) {
          const d = json.data;
          setForm({
            code: String(d.code ?? ''),
            nameAr: String(d.name?.ar ?? ''),
            phone: String(d.phone ?? ''),
            email: String(d.email ?? ''),
            address: String(d.address ?? ''),
            creditLimit: String(d.creditLimit ?? '0'),
            priceListId: String(d.priceListId ?? ''),
            notes: String(d.notes ?? ''),
            isActive: d.isActive !== false,
          });
          if (d.section) setSelectedSection(d.section as SectionId);
          setError('');
        } else if (!cancelled) {
          setError(json?.error || 'العميل غير موجود');
        }
      } catch {
        if (!cancelled) setError('تعذر الاتصال بالخادم');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const set = <K extends keyof CustomerForm>(key: K, value: CustomerForm[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nameAr.trim()) {
      toast.warning('بيانات ناقصة', 'اسم العميل مطلوب');
      return;
    }
    let createPayload;
    if (creating) {
      try { createPayload = customerCreatePayload(form, sectionId ?? selectedSection); }
      catch (error) { toast.warning('بيانات غير صالحة', error instanceof Error ? error.message : 'راجع البيانات'); return; }
    }
    setSaving(true);
    try {
      const res = await fetch(creating ? '/api/customers' : `/api/customers/${encodeURIComponent(id!)}`, {
        method: creating ? 'POST' : 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(creating ? createPayload : {
          code: form.code || undefined,
          name: { ar: form.nameAr.trim() },
          phone: form.phone || undefined,
          email: form.email || undefined,
          address: form.address || undefined,
          creditLimit: toApiNumber(form.creditLimit),
          priceListId: form.priceListId || null,
          notes: form.notes || undefined,
          isActive: form.isActive,
        }),
      });
      const json = await res.json();
      if (res.ok && json?.success && (!creating || typeof json.data?.id === 'string')) {
        toast.success('تم الحفظ', creating ? 'تم إضافة العميل بنجاح' : 'تم تحديث بيانات العميل بنجاح');
        const savedId = creating ? json.data.id : id;
        const savedBase = creating ? sectionHref(sectionId || selectedSection || undefined, '') : base;
        router.push(`${savedBase}/customers/${encodeURIComponent(savedId)}`);
      } else {
        toast.error('فشل الحفظ', json?.error || 'حدث خطأ أثناء الحفظ');
      }
    } catch {
      toast.error('خطأ في الاتصال', creating ? 'تعذر تأكيد الحفظ؛ راجع قائمة العملاء قبل إعادة المحاولة لتجنب التكرار' : 'تعذر الاتصال بالخادم');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div data-section="customers" className="form-tinted" style={moduleCssVars('customers')}>
      <PageHeader
        icon={<User />}
        title={creating ? 'إضافة عميل جديد' : 'تعديل بيانات العميل'}
        subtitle={creating ? 'إضافة بيانات العميل للقسم' : 'تحديث بيانات التواصل وحد الائتمان'}
        actions={
          <ButtonLink variant="back" href={creating ? `${base}/customers` : `${base}/customers/${id}`} >
            <ArrowRight size={18} />
            {creating ? 'رجوع للعملاء' : 'رجوع لملف العميل'}
          </ButtonLink>
        }
      />

      {loading ? (
        <CardShell className="card-body text-center py-16 text-[color:var(--c-slate-500)] font-bold">
          جاري التحميل...
        </CardShell>
      ) : error ? (
        <CardShell className="card-body text-center py-16">
          <p className="font-extrabold mb-3">{error}</p>
          <ButtonLink variant="primary" href={`${base}/customers`} >رجوع للعملاء</ButtonLink>
        </CardShell>
      ) : (
          <FormPage onSubmit={submit}
            title="البيانات الأساسية"
            subtitle="الاسم مطلوب، والكود يُستخدم للبحث السريع"
            icon={User}
            actions={<FormProgress done={form.nameAr?.trim() ? 1 : 0} total={1} />}
            footer={
              <FormFooter align="start">
                <HeaderActionButton
                  label={saving ? 'جاري الحفظ...' : creating ? 'إضافة العميل' : 'حفظ التعديلات'}
                  icon={saving ? <span className="loading-spinner w-4 h-4" /> : <Save size={20} />}
                  color={SC}
                  colorLight={SC_LIGHT}
                  index={0}
                  type="submit"
                  disabled={saving}
                />
                <HeaderActionButton
                  label="إلغاء"
                  icon={<X size={20} />}
                  color={CUSF_COLORS.red600}
                  colorLight={CUSF_COLORS.red100}
                  index={1}
                  href={creating ? `${base}/customers` : `${base}/customers/${id}`}
                />
              </FormFooter>
            }
          >
              {creating && !sectionId && <Field label="القسم" required>
                <Select ariaLabel="القسم" placeholder="اختر القسم" value={selectedSection} onChange={(v) => setSelectedSection(v as SectionId | '')}
                  options={[{value:'detergents',label:'المنظفات'},{value:'cosmetics',label:'مستحضرات التجميل'},{value:'perfumes',label:'العطور'}]} />
              </Field>}
              <Field label={<><FieldIcon><Hash size={15} /></FieldIcon>كود العميل</>} htmlFor="code">
                <TextField bare id="code" value={form.code} onChange={(v) => set('code', v)} />
              </Field>
              <Field label={<><FieldIcon><User size={15} /></FieldIcon>اسم العميل</>} required htmlFor="nameAr">
                <TextField bare id="nameAr" value={form.nameAr} onChange={(v) => set('nameAr', v)} />
              </Field>
              <Field label={<><FieldIcon><Phone size={15} /></FieldIcon>الهاتف</>} htmlFor="phone">
                <TextField bare id="phone" dir="ltr" value={form.phone} onChange={(v) => set('phone', v)} />
              </Field>
              <Field label={<><FieldIcon><Mail size={15} /></FieldIcon>البريد الإلكتروني</>} htmlFor="email">
                <TextField bare id="email" type="email" dir="ltr" value={form.email} onChange={(v) => set('email', v)} />
              </Field>
              <Field label={<><FieldIcon><MapPin size={15} /></FieldIcon>العنوان</>} htmlFor="address" className="sm:col-span-2">
                <TextField bare id="address" value={form.address} onChange={(v) => set('address', v)} />
              </Field>
              <Field label={<><FieldIcon><CreditCard size={15} /></FieldIcon>حد الائتمان</>} htmlFor="creditLimit">
                <MeasureField
                  value={form.creditLimit}
                  onChange={(v) => set('creditLimit', v)}
                  badge="currency"
                  placeholder="0.00"
                  accent={SC}
                />
              </Field>
              <Field label={<><FieldIcon><ListOrdered size={15} /></FieldIcon>قائمة أسعار العميل</>} htmlFor="priceListId">
                <Select
                  ariaLabel="قائمة أسعار العميل"
                  options={[
                    { value: '', label: 'بدون قائمة خاصة — الافتراضية' },
                    ...priceLists
                      .filter((l) => l.isActive)
                      .map((l) => ({
                        value: l.id,
                        label: `${l.name?.ar ?? ''} — ${PRICE_KIND_LABELS[l.kind]}${l.isDefault ? ' (افتراضية)' : ''}`,
                      })),
                  ]}
                  value={form.priceListId}
                  onChange={(v) => set('priceListId', v)}
                  searchable
                  searchPlaceholder="ابحث باسم القائمة..."
                />
              </Field>
              {!creating && <Field label={<><FieldIcon><ToggleLeft size={15} /></FieldIcon>الحالة</>} htmlFor="isActive">
                <Select
                  options={[
                    { value: '1', label: 'نشط' },
                    { value: '0', label: 'غير نشط' },
                  ]}
                  value={form.isActive ? '1' : '0'}
                  onChange={(v) => set('isActive', v === '1')}
                />
              </Field>}
              <Field label={<><FieldIcon><StickyNote size={15} /></FieldIcon>ملاحظات</>} htmlFor="notes" className="sm:col-span-2">
                <Textarea bare id="notes" rows={3} value={form.notes} onChange={(v) => set('notes', v)} />
              </Field>
          </FormPage>
      )}
    </div>
  );
}
