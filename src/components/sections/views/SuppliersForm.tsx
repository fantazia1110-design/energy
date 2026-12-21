'use client';
import { ButtonLink } from '@/design/primitives/Button';
import { Img } from '@/design/primitives/Image';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/design/primitives/feedback/Toast';
import { processImageUpload } from '@/lib/image-upload';
import { ArrowRight, Building2, FileText, Hash, Image as ImageIcon, LayoutGrid, Mail, MapPin, Phone, Save, Tags, Truck, Upload, User, X } from 'lucide-react';
import Select from '@/design/primitives/field/Select';
import FormTabs from '@/design/primitives/FormTabs';
import type { FormTab } from '@/design/primitives/FormTabs';
import { FormFooter } from '@/design/primitives/Card';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import FieldIcon from '@/design/primitives/field/FieldIcon';
import PageHeader from '@/components/shell/PageHeader';
import { Field as Field, FieldLabel } from '@/design/primitives/field/Field';
import { TextField, Textarea, FileInput } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import { sectionHref } from '@/lib/section-api';
import { formatDigits } from '@/lib/utils';
import { moduleCssVars, MODULE_COLORS } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import { SUPF_COLORS } from '@/design/palette/screens/purchases';
import { FormPage, FormProgress } from '@/design/system/FormPage';

/* لون وحدة الموردين الفرعية — نفس هوية القائمة */
const SC = MODULE_COLORS['suppliers'].main;
const SC_LIGHT = MODULE_COLORS['suppliers'].light;

const sectionOptions: { value: SectionId; label: string }[] = [
  { value: 'detergents', label: 'قسم المنظفات' },
  { value: 'cosmetics', label: 'قسم التجميل' },
  { value: 'perfumes', label: 'قسم العطور' },
];

const EMOJI_PALETTE: string[] = [
  '🏭', '🏢', '🏦', '🚚', '🚛', '🛒', '🏬', '🪙', '📦', '🧾',
  '🏺', '🧪', '🧴', '🫧', '💧', '🌸', '🌿', '🍯', '🧼', '🪮',
  '👤', '🤝', '💼', '📞', '📧', '🔗', '⭐', '✅',
];

interface FormData {
  code: string;
  nameAr: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
  section: string;
  supplierType: string;
  emoji: string;
  image: string;
}

const initialFormData: FormData = {
  code: '',
  nameAr: '',
  contactPerson: '',
  phone: '',
  email: '',
  address: '',
  notes: '',
  section: '',
  supplierType: 'raw_materials',
  emoji: '',
  image: '',
};

const TAB_META: Record<string, { label: string; sub: string; icon: FormTab['icon'] }> = {
  basic: { label: 'البيانات الأساسية', sub: 'اسم المورد مطلوب — والكود بيتبنى تلقائياً لو تركته فاضي', icon: Building2 },
  contact: { label: 'التواصل والعنوان', sub: 'جهة الاتصال ورقم الهاتف مطلوبين', icon: Phone },
  media: { label: 'الصورة والرمز', sub: 'تظهر في قائمة الموردين وفي تفاصيله', icon: ImageIcon },
};

export default function SuppliersForm({
  sectionId,
  id,
}: {
  sectionId?: SectionId;
  id?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const isEdit = !!id;
  const [formData, setFormData] = useState<FormData>({
    ...initialFormData,
    section: sectionId ?? 'perfumes',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});
  const [activeTab, setActiveTab] = useState('basic');

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch(`/api/suppliers/${id}`);
        const json = await res.json();
        if (!cancelled && json?.success && json.data) {
          const d = json.data;
          const nameObj = d.name as { ar?: string; en?: string } | null;
          setFormData({
            code: String(d.code ?? ''),
            nameAr: nameObj?.ar || '',
            contactPerson: String(d.contactPerson ?? ''),
            phone: String(d.phone ?? ''),
            email: String(d.email ?? ''),
            address: String(d.address ?? ''),
            notes: String(d.notes ?? ''),
            section: String(d.section ?? sectionId ?? ''),
            supplierType: String(d.supplierType ?? 'raw_materials'),
            emoji: String((d.emoji as string) ?? ''),
            image: Array.isArray(d.images) && typeof d.images[0] === 'string' ? d.images[0] : '',
          });
        }
      } catch { /* ignore */ }
    };
    load();
    return () => { cancelled = true; };
  }, [id, sectionId]);

  /** محوّل موحّد: قيمة نصية → نفس سلوك handleChange القديم (تحديث + مسح الخطأ). */
  const setField = (key: keyof FormData) => (value: string) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: '' }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof FormData, string>> = {};
    if (!formData.nameAr.trim()) newErrors.nameAr = 'اسم المورد مطلوب';
    if (!sectionId && !formData.section) newErrors.section = 'القسم مطلوب';
    if (!formData.contactPerson.trim()) newErrors.contactPerson = 'جهة الاتصال مطلوبة';
    const phoneDigits = formData.phone.replace(/\D/g, '');
    if (!phoneDigits) newErrors.phone = 'رقم الهاتف مطلوب';
    else if (phoneDigits.length < 8) newErrors.phone = 'رقم الهاتف غير مكتمل';
    setErrors(newErrors);

    // عند وجود أخطاء: انتقل تلقائياً إلى تبويب أول خطأ
    const errorKeys = Object.keys(newErrors) as (keyof FormData)[];
    if (errorKeys.length > 0) {
      const fieldTab: Record<string, string> = {
        nameAr: 'basic',
        section: 'basic',
        contactPerson: 'contact',
        phone: 'contact',
      };
      for (const key of errorKeys) {
        const tab = fieldTab[key];
        if (tab) {
          setActiveTab(tab);
          break;
        }
      }
      toast.warning('لا يمكن الحفظ', 'يرجى إكمال الحقول المطلوبة المحددة بالأحمر أولاً.');
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);

    const body = {
      section: sectionId || formData.section,
      code: formData.code || undefined,
      name: { ar: formData.nameAr },
      contactPerson: formData.contactPerson || undefined,
      phone: formData.phone || undefined,
      email: formData.email || undefined,
      address: formData.address || undefined,
      notes: formData.notes || undefined,
      emoji: formData.emoji || undefined,
      image: formData.image || undefined,
      supplierType: formData.supplierType,
    };

    try {
      const url = isEdit ? `/api/suppliers/${id}` : '/api/suppliers';
      const method = isEdit ? 'PUT' : 'POST';
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const result = await response.json();

      if (result.success) {
        toast.success(
          isEdit ? 'تم حفظ التعديلات' : 'تمت إضافة المورد',
          isEdit ? 'تم تحديث بيانات المورد بنجاح' : 'أُضيف المورد إلى قاعدة البيانات بنجاح'
        );
        router.push(`${base}/suppliers`);
      } else {
        toast.error('فشل الحفظ', result.error || 'حدث خطأ أثناء حفظ البيانات');
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالسيرفر. تأكد من تشغيل قاعدة البيانات.');
    } finally {
      setIsSubmitting(false);
    }
  };

  /* التابات — نفس نظام RawMaterialForm */
  const sectionOk = sectionId ? true : !!formData.section;
  const nameOk = !!formData.nameAr.trim();
  const tabs: FormTab[] = [
    { id: 'basic', label: 'البيانات الأساسية', icon: Building2, required: [sectionOk, nameOk] },
    { id: 'contact', label: 'التواصل والعنوان', icon: Phone, required: [!!formData.contactPerson.trim(), formData.phone.replace(/\D/g, '').length >= 8] },
    { id: 'media', label: 'الصورة والرمز', icon: ImageIcon, required: [] },
  ];
  const current = tabs.find((t) => t.id === activeTab);
  const meta = TAB_META[activeTab];

  /* عدّاد إكمال الحقول المطلوبة — بيظهر في هيدر الكارت */
  const totalRequired = tabs.reduce((n, t) => n + (t.required?.length ?? 0), 0);
  const doneRequired = tabs.reduce(
    (n, t) => n + (t.required?.filter(Boolean).length ?? 0),
    0
  );

  return (
    <div data-section="suppliers" className="form-tinted" style={moduleCssVars('suppliers')}>
      {/* الهيدر الموحّد: أيقونة متدرّجة بلمعة وقوف + عنوان + رجوع */}
      <PageHeader
        icon={<Truck />}
        title={isEdit ? 'تعديل المورد' : 'إضافة مورد جديد'}
        subtitle={isEdit ? 'تحديث بيانات المورد' : 'إضافة مورد جديد إلى قاعدة البيانات'}
        actions={
          <ButtonLink variant="back" href={`${base}/suppliers`} >
            <ArrowRight size={18} />
            رجوع للقائمة
          </ButtonLink>
        }
      />

      <FormPage
        onSubmit={handleSubmit}
        grid={false}
        above={<FormTabs tabs={tabs} active={activeTab} onChange={setActiveTab} />}
        title={current?.label ?? meta.label}
        subtitle={meta.sub}
        icon={meta.icon}
        progress={
          <FormProgress done={doneRequired} total={totalRequired} />
        }
        footer={
            <FormFooter align="start">
              <HeaderActionButton
                label={isSubmitting ? 'جاري الحفظ...' : isEdit ? 'حفظ التعديلات' : 'إضافة المورد'}
                icon={isSubmitting ? <span className="loading-spinner w-4 h-4" /> : <Save size={20} />}
                color={SC}
                colorLight={SC_LIGHT}
                index={0}
                type="submit"
                disabled={isSubmitting}
              />
              <HeaderActionButton
                label="إلغاء"
                icon={<X size={20} />}
                color={SUPF_COLORS.red600}
                colorLight={SUPF_COLORS.red100}
                index={1}
                href={`${base}/suppliers`}
              />
            </FormFooter>
          }
        >
          {activeTab === 'basic' && (
            <div className="form-grid-2">
              {!sectionId && (
                <Field label={<><FieldIcon><LayoutGrid size={15} /></FieldIcon>القسم</>} required error={errors.section}>
                  <Select
                    placeholder="اختر القسم"
                    popupClassName="tinted-popup"
                    options={sectionOptions}
                    value={formData.section}
                    onChange={(v) => { setFormData(p => ({ ...p, section: v })); if (errors.section) setErrors(p => ({ ...p, section: '' })); }}
                  />
                </Field>
              )}

              <Field label={<><FieldIcon><Tags size={15} /></FieldIcon>نوع المورد</>} required className={sectionId ? 'sm:col-span-2' : undefined}>
                <Select
                  placeholder="اختر نوع المورد"
                  popupClassName="tinted-popup"
                  options={[
                    { value: 'raw_materials', label: 'موردين مواد خام' },
                    { value: 'products', label: 'موردين منتجات' },
                  ]}
                  value={formData.supplierType}
                  onChange={(v) => setFormData(p => ({ ...p, supplierType: v }))}
                />
              </Field>

              <div className="sm:col-span-2 form-group-divider" />

              <Field label={<><FieldIcon><Hash size={15} /></FieldIcon>الكود (اختياري)</>} hint="سيتم إنشاؤه تلقائياً">
                <TextField bare id="fld-suppliersform-1" type="text" name="code"
                  placeholder="سيتم إنشاؤه تلقائياً" value={formData.code} onChange={setField('code')} dir="ltr" />
              </Field>

              <Field label={<><FieldIcon><Building2 size={15} /></FieldIcon>اسم المورد</>} required error={errors.nameAr}>
                <TextField bare id="fld-suppliersform-2" type="text" name="nameAr"
                  className={errors.nameAr ? 'input-error' : ''}
                  placeholder="اسم المورد" value={formData.nameAr} onChange={setField('nameAr')} />
              </Field>
            </div>
          )}

          {activeTab === 'contact' && (
            <div className="form-grid-2">
              <Field label={<><FieldIcon><User size={15} /></FieldIcon>جهة الاتصال</>} required error={errors.contactPerson}>
                <TextField bare id="fld-suppliersform-3" type="text" name="contactPerson" className={errors.contactPerson ? 'input-error' : ''}
                  placeholder="اسم شخص الاتصال" value={formData.contactPerson} onChange={setField('contactPerson')} />
              </Field>

              <Field label={<><FieldIcon><Phone size={15} /></FieldIcon>رقم الهاتف</>} required error={errors.phone}>
                <TextField bare id="fld-suppliersform-4" type="text" name="phone" className={errors.phone ? 'input-error' : ''}
                  placeholder="01xxxxxxxxx" value={formData.phone} onChange={setField('phone')} dir="ltr" />
              </Field>

              <div className="sm:col-span-2 form-group-divider" />

              <Field label={<><FieldIcon><Mail size={15} /></FieldIcon>البريد الإلكتروني</>}>
                <TextField bare id="fld-suppliersform-5" type="email" name="email"
                  placeholder="email@example.com" value={formData.email} onChange={setField('email')} dir="ltr" />
              </Field>

              <Field label={<><FieldIcon><MapPin size={15} /></FieldIcon>العنوان</>}>
                <TextField bare id="fld-suppliersform-6" type="text" name="address"
                  placeholder="المدينة - المنطقة" value={formData.address} onChange={setField('address')} />
              </Field>

              <div className="col-span-2">
                <Field label={<><FieldIcon><FileText size={15} /></FieldIcon>ملاحظات</>}>
                  <Textarea bare id="fld-suppliersform-7" name="notes" rows={3}
                    placeholder="أي ملاحظات إضافية..." value={formData.notes} onChange={setField('notes')} />
                </Field>
              </div>
            </div>
          )}

          {activeTab === 'media' && (
            <div className="flex flex-col gap-5">
              <div className="flex items-center gap-5 bravo-upload-media-row supf-auto-2"  style={{ ['--supf-dyn-2' as string]: 'var(--card-bg)' }}>
                {formData.image ? (
                  <Img src={formData.image} alt="صورة المورد" className="w-32 h-32 dsr-control object-contain border supf-auto-3"   />
                ) : (
                  <div className="w-32 h-32 dsr-control flex items-center justify-center text-7xl supf-auto-4" >
                    {formData.emoji || '🏭'}
                  </div>
                )}
                <div className="flex flex-col gap-3 bravo-upload-media-actions">
                  <label className="btn-back cursor-pointer supf-auto-5" >
                    <Upload size={18} />
                    رفع صورة المورد من الجهاز
                    <FileInput ariaLabel="اختيار صورة المورد" accept="image/*"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const dataUrl = await processImageUpload(file, undefined, (msg) => toast.warning('صورة كبيرة', msg));
                        if (dataUrl) setFormData((prev) => ({ ...prev, image: dataUrl, emoji: '' }));
                      }} />
                  </label>
                  {formData.image && (
                    <Button bare type="button" onClick={() => setFormData((prev) => ({ ...prev, image: '' }))}
                      className="btn btn-cancel">
                      إزالة صورة المورد
                    </Button>
                  )}
                  <span className="text-xs supf-auto-6"  style={{ ['--supf-dyn-3' as string]: 'var(--text-muted)' }}>الصورة تظهر في قائمة وتفاصيل المورد (حتى 5 ميجابايت)</span>
                </div>
              </div>
              <div>
                <FieldLabel plain className="supf-auto-7" label={<><FieldIcon><ImageIcon size={15} /></FieldIcon>أو اختر رمزاً تعبيرياً</>} />
                <div className="flex flex-wrap gap-2">
                  {EMOJI_PALETTE.map((e) => (
                    <Button bare key={e} type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, emoji: e, image: '' }))}
                      className="w-10 h-10 dsr-control text-2xl flex items-center justify-center transition supf-auto-8"
                       style={{ ['--supf-dyn-4' as string]: `var(--px-2) solid ${formData.emoji === e ? 'var(--sc, var(--supf-slate-600))' : 'var(--border)'}`, ['--supf-dyn-5' as string]: formData.emoji === e ? 'var(--supf-slate-600-08)' : 'var(--supf-white)' }}>
                      {e}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          )}
      </FormPage>
    </div>
  );
}
