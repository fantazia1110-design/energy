'use client';

import { ButtonLink } from '@/design/primitives/Button';
import React, { useEffect, useState } from 'react';
import { currencySymbol, parseLocalizedNumber } from '@/lib/display-format';
import { MoneyAmount } from '@/design/primitives/Text';
import MeasureField from '@/design/primitives/field/MeasureField';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Save,
  Receipt,
  Zap,
  Droplet,
  Truck,
  Wrench,
  Users,
  Building,
  Megaphone,
  FileText,
  Calendar,
  CheckCircle,
  Check,
} from 'lucide-react';
import { useToast } from '@/design/primitives/feedback/Toast';
import Select from '@/design/primitives/field/Select';
import DateTimePicker from '@/design/primitives/field/DateTimePicker';
import FormTabs from '@/design/primitives/FormTabs';
import type { FormTab } from '@/design/primitives/FormTabs';
import { FormFooter } from '@/design/primitives/Card';
import PageHeader from '@/components/shell/PageHeader';
import { Field as Field } from '@/design/primitives/field/Field';
import { TextField, Textarea } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import { sectionHref } from '@/lib/section-api';
import { getCsrfToken } from '@/lib/client-csrf';
import { useIdempotencyKey } from '@/lib/use-idempotency-key';
import { moduleCssVars, SECTION_IDS, SECTIONS } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import { EXF_COLORS } from '@/design/palette/screens/expenses';
import { useExpenseCategories } from '@/lib/use-expense-categories';
import { CardShell } from '@/design/primitives/Card';
import { FormPage, FormProgress } from '@/design/system/FormPage';

const TAB_META: Record<string, { label: string; sub: string; icon: FormTab['icon'] }> = {
  category: { label: 'تصنيف المصروف', sub: 'اختر نوع المصروف من التصنيفات المتاحة', icon: Receipt },
  details: { label: 'الوصف والمبلغ', sub: 'الوصف والمبلغ مطلوبين لتسجيل المصروف', icon: FileText },
  payment: { label: 'التاريخ والدفع', sub: 'تاريخ المصروف وطريقة الدفع والمرجع', icon: Calendar },
};

interface ExpenseFormData {
  category: string;
  description: string;
  amount: number;
  date: string;
  paymentMethod: string;
  reference: string;
  notes: string;
}

const iconMap: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  Zap, Droplet, Users, Truck, Building, Wrench, Megaphone, FileText,
};

const paymentMethods = [
  { value: 'cash', label: 'نقدي' },
  { value: 'bank_transfer', label: 'تحويل بنكي' },
  { value: 'vodafone_cash', label: 'فودافون كاش' },
  { value: 'instapay', label: 'إنستا باي' },
  { value: 'other', label: 'أخرى' },
];

/* هوية قسم المصروفات — كهرماني/ذهبي كامل التفاصيل */
const SC = {
  main: EXF_COLORS.yellow500,
  deep: EXF_COLORS.yellow600,
  bright: EXF_COLORS.amber400,
  light: EXF_COLORS.amber50,
  soft: EXF_COLORS.amber200,
};

export default function ExpenseForm({
  sectionId,
  onSuccess,
  expenseId,
}: {
  sectionId?: SectionId;
  onSuccess?: () => void;
  /** لو موجود: وضع التعديل (يحمّل المصروف ويحفظ بـ PUT) */
  expenseId?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  /** القسم لازم يتحدد الأول — من غيره مفيش تصنيفات ولا فورم */
  const [section, setSection] = useState<SectionId | undefined>(sectionId);
  const { categories: expenseCategories } = useExpenseCategories(section);
  const base = section ? sectionHref(section, '') : '';
  const listHref = `${base}/expenses`;
  const [formData, setFormData] = useState<ExpenseFormData>({
    category: '',
    description: '',
    amount: 0,
    date: new Date().toISOString().slice(0, 16),
    paymentMethod: 'cash',
    reference: '',
    notes: '',
  });
  const [errors, setErrors] = useState<Partial<Record<keyof ExpenseFormData, string>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState('category');

  useEffect(() => {
    if (!expenseId) return;
    void fetch(`/api/expenses/${expenseId}`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((j: { success?: boolean; data?: Record<string, unknown> }) => {
        const d = j?.data;
        if (!j?.success || !d) {
          toast.error('تعذر التحميل', 'المصروف غير موجود');
          return;
        }
        const full = String(d.description ?? '');
        const [desc, ...rest] = full.split('\n\nملاحظات: ');
        const when = d.expenseDate ? new Date(String(d.expenseDate)) : new Date();
        const local = new Date(when.getTime() - when.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
        setFormData({
          category: String(d.categoryId ?? ''),
          description: desc,
          amount: Number(d.amount) || 0,
          date: local,
          paymentMethod: String(d.paymentMethod ?? 'cash'),
          reference: String(d.referenceNumber ?? ''),
          notes: rest.join('\n\nملاحظات: '),
        });
      })
      .catch(() => toast.error('خطأ في الاتصال', 'تعذر تحميل المصروف'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expenseId]);


  const validateForm = (data: ExpenseFormData): Partial<Record<keyof ExpenseFormData, string>> => {
    const newErrors: Partial<Record<keyof ExpenseFormData, string>> = {};
    if (!data.category) newErrors.category = 'يجب اختيار تصنيف المصروف';
    if (!data.description.trim()) newErrors.description = 'يجب إدخال وصف للمصروف';
    if (!data.amount || data.amount <= 0) newErrors.amount = 'يجب إدخال مبلغ أكبر من صفر';
    if (!data.date) newErrors.date = 'يجب اختيار التاريخ';
    if (!data.paymentMethod) newErrors.paymentMethod = 'يجب اختيار طريقة الدفع';
    return newErrors;
  };

  const { getKey, resetKey } = useIdempotencyKey();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors = validateForm(formData);
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toast.error('خطأ في البيانات', 'يرجى تعبئة جميع الحقول المطلوبة');
      return;
    }
    setIsSubmitting(true);
    try {
      const notes = formData.notes.trim();
      const description = formData.description.trim();
      const csrf = await getCsrfToken();
      if (!csrf) { toast.error('فشل الحفظ', 'تعذر التحقق من الجلسة'); return; }
      const res = await fetch(expenseId ? `/api/expenses/${expenseId}` : '/api/expenses', {
        method: expenseId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf, 'idempotency-key': getKey() },
        body: JSON.stringify({
          section: section || 'detergents',
          category: selectedCategoryName,
          categoryId: formData.category,
          amount: formData.amount,
          expenseDate: formData.date,
          description: notes ? `${description}\n\nملاحظات: ${notes}` : description,
          referenceNumber: formData.reference,
          paymentMethod: formData.paymentMethod,
        }),
      });
      const json = await res.json();
      if (json?.success) {
        resetKey();
        toast.success('تم بنجاح', json.message || 'تم إضافة المصروف بنجاح');
        if (onSuccess) {
          onSuccess();
        } else {
          router.push(listHref);
        }
      } else {
        toast.error('فشل الحفظ', json?.error || 'فشل في إضافة المصروف، يرجى المحاولة مرة أخرى');
      }
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم — فشل في إضافة المصروف');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (field: keyof ExpenseFormData, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const selectedCategoryName =
    expenseCategories.find((c) => c.id === formData.category)?.name || formData.category;

  /* التابات — نفس نظام RawMaterialForm */
  const tabs: FormTab[] = [
    { id: 'category', label: 'تصنيف المصروف', icon: Receipt, required: [!!formData.category] },
    { id: 'details', label: 'الوصف والمبلغ', icon: FileText, required: [!!formData.description.trim(), formData.amount > 0] },
    { id: 'payment', label: 'التاريخ والدفع', icon: Calendar, required: [!!formData.date, !!formData.paymentMethod] },
  ];
  const current = tabs.find((t) => t.id === activeTab);
  const meta = TAB_META[activeTab];

  return (
    <div data-section="expenses" className="form-tinted" style={moduleCssVars('expenses')}>
      {/* الهيدر الموحّد: أيقونة متدرّجة + عنوان + رجوع */}
      <PageHeader
        icon={<Receipt />}
        title={expenseId ? 'تعديل مصروف' : 'إضافة مصروف جديد'}
        subtitle={expenseId ? 'تعديل بيانات المصروف المسجّل' : 'تسجيل مصروف جديد في النظام بكل سهولة'}
        actions={
          <ButtonLink variant="back" href={listHref} >
            <ArrowRight size={18} />
            رجوع للقائمة
          </ButtonLink>
        }
      />

      <FormPage
        onSubmit={handleSubmit}
        grid={false}
        above={section ? <FormTabs tabs={tabs} active={activeTab} onChange={setActiveTab} /> : undefined}
        title={current?.label ?? meta.label}
        subtitle={meta.sub}
        icon={meta.icon}
        progress={
            <FormProgress
              done={[!!formData.category, !!formData.description.trim(), formData.amount > 0, !!formData.date, !!formData.paymentMethod].filter(Boolean).length}
              total={5}
            />
          }
          footer={
            section ? (<FormFooter align="start">
              <Button variant="save" bare type="submit"  disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <span className="loading-spinner w-4 h-4" />
                    جاري الحفظ...
                  </>
                ) : (
                  <>
                    <Save size={18} />
                    حفظ المصروف
                  </>
                )}
              </Button>
              <ButtonLink variant="outline" href={listHref} className="btn-cancel">
                إلغاء
              </ButtonLink>
            </FormFooter>) : undefined
          }
        >
          {!section && (
            <div className="max-w-md">
              <Field label="القسم" required hint="اختار القسم الأول عشان نحمل تصنيفات المصروف بتاعته">
                <Select
                  placeholder="اختار القسم"
                  options={SECTION_IDS.map((sid) => ({ value: sid, label: SECTIONS[sid].name }))}
                  value=""
                  onChange={(v) => setSection(v as SectionId)}
                />
              </Field>
            </div>
          )}
          {section && (<>
          {activeTab === 'category' && (
            <div className="flex flex-wrap gap-3 justify-start">
              {expenseCategories.map((cat) => {
                const catColor = cat.color || EXF_COLORS.slate500;
                const isSelected = formData.category === cat.id;
                return (
                  <Button bare
                    key={cat.id}
                    type="button"
                    onClick={() => handleChange('category', cat.id)}
                    className="relative p-4 dsr-control border-2 transition-all duration-[var(--ds-t-0p2)] text-center cursor-pointer flex flex-col items-center gap-2 hover:shadow-md exf-auto-2"
                    
                   style={{ ['--exf-dyn-2' as string]: isSelected ? catColor : 'var(--efm-slate-200)', ['--exf-dyn-3' as string]: isSelected ? `${catColor}12` : 'var(--efm-white)', ['--exf-dyn-4' as string]: isSelected ? `0 var(--px-8) var(--px-22) -10px ${catColor}` : 'none', ['--exf-dyn-5' as string]: isSelected ? 'translateY(-2px)' : undefined }}>
                    {isSelected && (
                      <span
                        className="absolute -top-2 -left-2 w-6 h-6 dsr-pill flex items-center justify-center text-[color:var(--sys-surface)] border-2 border-[color:var(--sys-surface)] exf-auto-3"
                        
                       style={{ ['--exf-dyn-6' as string]: `0 var(--px-4) var(--px-10) -3px ${catColor}` }}>
                        <Check size={13} strokeWidth={3} />
                      </span>
                    )}
                    <div
                      className="w-16 h-16 dsr-control flex items-center justify-center shadow-xl relative overflow-hidden exf-auto-4"
                      
                     style={{ ['--exf-dyn-7' as string]: `linear-gradient(135deg, ${catColor}, ${catColor}aa)`, ['--exf-dyn-8' as string]: `0 var(--px-12) var(--px-28) -8px ${catColor}90, inset -4px -4px var(--px-12) var(--efm-white-30), inset var(--px-4) var(--px-4) var(--px-12) var(--efm-black-15)` }}>
                      {(() => {
                        const IconComp = iconMap[cat.iconKey ?? ''] ?? FileText;
                        return IconComp ? <IconComp size={28} className="text-[color:var(--sys-surface)] drop-shadow-md" /> : null;
                      })()}
                    </div>
                    <span className={`font-extrabold text-sm ${isSelected ? 'text-[color:var(--c-slate-900)]' : 'text-[color:var(--c-slate-700)]'}`}>
                      {cat.name}
                    </span>
                  </Button>
                );
              })}
            </div>
          )}

          {activeTab === 'details' && (
            <div className="form-grid-2">
              <Field label="الوصف" required error={errors.description} className="sm:col-span-2">
                <Textarea
                  bare
                  value={formData.description}
                  onChange={(v) => handleChange('description', v)}
                  placeholder="وصف المصروف (مثال: فاتورة كهرباء شهر يناير، رواتب العمال...)"
                  className="font-semibold min-h-[var(--p-px-100)] resize-y"
                  rows={3}
                />
              </Field>

              <div className="sm:col-span-2 form-group-divider" />

              <Field label={`المبلغ (${currencySymbol()})`} required error={errors.amount}>
                <MeasureField
                  value={formData.amount ? String(formData.amount) : ''}
                  onChange={(v) => handleChange('amount', parseLocalizedNumber(v) || 0)}
                  badge="currency"
                  placeholder="0.00"
                />
              </Field>
            </div>
          )}

          {activeTab === 'payment' && (
            <div className="form-grid-2">
              <Field label="تاريخ ووقت المصروف" required error={errors.date}>
                <DateTimePicker
                  id="expense-datetime"
                  mode="datetime"
                  value={formData.date}
                  onChange={(v) => handleChange('date', v)}
                  max={new Date().toISOString().slice(0, 16)}
                />
              </Field>

              <Field label="طريقة الدفع" required error={errors.paymentMethod}>
                <Select
                  placeholder="اختر طريقة الدفع"
                  value={formData.paymentMethod}
                  onChange={(v) => handleChange('paymentMethod', v || 'cash')}
                  options={paymentMethods}
                />
              </Field>

              <div className="sm:col-span-2 form-group-divider" />

              <Field label="رقم المرجع / رقم الفاتورة" hint="اختياري — مثال: ELEC-2026-01">
                <TextField
                  bare
                  type="text"
                  value={formData.reference}
                  onChange={(v) => handleChange('reference', v)}
                  placeholder="ELEC-2026-01"
                  className="font-mono"
                />
              </Field>

              <Field label="ملاحظات إضافية">
                <Textarea
                  bare
                  value={formData.notes}
                  onChange={(v) => handleChange('notes', v)}
                  placeholder="ملاحظات إضافية اختيارية..."
                  className="min-h-[var(--p-px-80)] resize-y"
                  rows={2}
                />
              </Field>
            </div>
          )}
          </>)}
        </FormPage>

        {formData.amount > 0 && (
          <CardShell className="mt-6">
            <div className="card-body">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 dsr-control bg-[color:var(--c-green-100)] flex items-center justify-center">
                    <CheckCircle size={24} className="text-[color:var(--c-green-600)]" />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-[color:var(--c-green-800)]">ملخص المصروف</p>
                    <p className="text-sm font-semibold text-[color:var(--c-green-700)]">
                      {selectedCategoryName} • {formData.date}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-extrabold text-[color:var(--c-green-700)]">المبلغ الإجمالي</p>
                  <p className="text-2xl font-extrabold text-[color:var(--c-green-700)]">
                    <MoneyAmount plain value={formData.amount} />
                  </p>
                </div>
              </div>
            </div>
          </CardShell>
        )}
    </div>
  );
}
