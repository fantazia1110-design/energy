'use client';
import { ButtonLink } from '@/design/primitives/Button';
import StatRow from '@/design/primitives/StatRow';

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Calendar, CheckCircle2, CreditCard, Hash, Save, StickyNote, Wallet, X } from 'lucide-react';
import PageHeader from '@/components/shell/PageHeader';
import { useIdempotencyKey } from '@/lib/use-idempotency-key';
import { FormFooter } from '@/design/primitives/Card';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import { FinancialTable } from '@/components/templates/TablePresets';
import { Field as Field } from '@/design/primitives/field/Field';
import { TextField, Textarea } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import FieldIcon from '@/design/primitives/field/FieldIcon';
import Select from '@/design/primitives/field/Select';
import DateTimePicker from '@/design/primitives/field/DateTimePicker';
import MeasureField from '@/design/primitives/field/MeasureField';
import { StatCard as StatCard } from '@/design/primitives/Card';
import Stable from '@/design/primitives/StableSpan';
import { MoneyAmount as MoneyAmount } from '@/design/primitives/Text';
import { useToast } from '@/design/primitives/feedback/Toast';
import { getLocalizedName } from '@/lib/localization';
import { formatDate, formatNumber, parseLocalizedNumber } from '@/lib/utils';
import { sectionHref } from '@/lib/section-api';
import { moduleCssVars, MODULE_COLORS } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import { CPV_COLORS } from '@/design/cpv-palette';
import { CardShell } from '@/design/primitives/Card';
import { FormPage, FormProgress } from '@/design/system/FormPage';

const SC = MODULE_COLORS.customers.main;
const SC_LIGHT = MODULE_COLORS.customers.light;

interface CustomerInfo {
  id: string;
  name: { ar: string; en?: string };
  balance: string;
  totalPayments: string;
  invoices: {
    id: string;
    invoiceNumber: string;
    invoiceDate: string;
    total: string;
    remainingAmount: string;
    status: string;
  }[];
}

const methods = [
  { value: 'cash', label: 'نقدي' },
  { value: 'bank_transfer', label: 'تحويل بنكي' },
  { value: 'vodafone_cash', label: 'فودافون كاش' },
  { value: 'instapay', label: 'إنستا باي' },
  { value: 'other', label: 'أخرى' },
];

export default function CustomerPaymentView({
  sectionId,
  id,
}: {
  sectionId?: SectionId;
  id: string;
}) {
  const toast = useToast();
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const [customer, setCustomer] = useState<CustomerInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<{
    balanceAfter: number;
    applied: { id: string; number: string; applied: number }[];
  } | null>(null);

  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('cash');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  // D1: مفتاح ثابت لهذه المحاولة المنطقية؛ يُعاد استخدامه عند إعادة
  // المحاولة بعد فشل شبكة، ويُجدَّد فقط بعد نجاح العملية.
  const paymentKey = useIdempotencyKey();

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch(`/api/customers/${id}`, { cache: 'no-store' });
        const json = await res.json();
        if (!cancelled && json?.success) setCustomer(json.data);
      } catch {
        if (!cancelled) toast.error('خطأ في الاتصال', 'تعذر تحميل بيانات العميل');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // إعادة تحميل بيانات العميل بعد رد duplicated (الدفعة مسجلة مسبقًا)
  const refreshCustomer = async () => {
    try {
      const res = await fetch(`/api/customers/${id}`, { cache: 'no-store' });
      const json = await res.json();
      if (json?.success) setCustomer(json.data);
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر تحديث بيانات العميل');
    }
  };

  const openInvoices = useMemo(
    () => (customer?.invoices || []).filter((i) => Number(i.remainingAmount || 0) > 0),
    [customer]
  );
  const balance = Math.max(0, Number(customer?.balance || 0));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = parseLocalizedNumber(amount);
    if (!Number.isFinite(value) || value <= 0) {
      toast.warning('قيمة غير صحيحة', 'أدخل مبلغ دفعة أكبر من صفر');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/customers/${id}/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: value,
          paymentMethod: method,
          paymentDate: date ? new Date(date) : new Date(),
          referenceNumber: reference || undefined,
          notes: notes || undefined,
          // D1: نفس المفتاح عند إعادة المحاولة بعد فشل شبكة/مضاعفة الضغط
          idempotencyKey: paymentKey.getKey(),
        }),
      });
      const json = await res.json();
      if (json?.duplicated) {
        // أُرسلت من قبل بنفس المفتاح (نجحت سابقًا وفقدنا الرد): لا عملية جديدة
        paymentKey.resetKey();
        toast.info('الدفعة مسجلة بالفعل', 'تم تسجيل هذه الدفعة سابقًا — تحديث بيانات العميل');
        await refreshCustomer();
      } else if (json?.success) {
        // العملية التالية (دفعة جديدة فعلية) تحصل على مفتاح جديد
        paymentKey.resetKey();
        setResult(json.data);
        toast.success('تم تسجيل الدفعة', 'تم تحديث رصيد العميل وتوزيع الدفعة على الفواتير');
      } else {
        toast.error('فشل تسجيل الدفعة', json?.error || 'حدث خطأ غير متوقع');
      }
    } catch {
      // انقطاع اتصال: المفتاح باقٍ ⇒ إعادة الضغط ترسل نفس المفتاح بدل دفعة ثانية
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم — أعد المحاولة، لن تُسجَّل دفعة مكررة');
    } finally {
      setSaving(false);
    }
  };

  const header = (
    <PageHeader
      icon={<CreditCard />}
      title="تسجيل دفعة للعميل"
      subtitle={customer ? getLocalizedName(customer.name) : 'تحصيل دفعة وتوزيعها على الفواتير'}
      actions={
        <ButtonLink variant="back" href={`${base}/customers/${id}`} >
          <ArrowRight size={18} />
          رجوع لملف العميل
        </ButtonLink>
      }
    />
  );

  return (
    <div data-section="customers" className="form-tinted" style={moduleCssVars('customers')}>
      {loading ? (
        <>
          {header}
        <CardShell className="card-body text-center py-16 text-[color:var(--c-slate-500)] font-bold">جاري التحميل...</CardShell>
        </>
      ) : !customer ? (
        <>
          {header}
        <CardShell className="card-body text-center py-16">
          <p className="font-extrabold mb-3">العميل غير موجود</p>
          <ButtonLink variant="primary" href={`${base}/customers`} >رجوع للعملاء</ButtonLink>
        </CardShell>
        </>
      ) : result ? (
        <>
          {header}
        <CardShell>
          <div className="card-body text-center py-10">
            <CheckCircle2 size={56} className="mx-auto mb-4 text-[color:var(--c-green-600)]" />
            <h2 className="text-xl font-extrabold mb-2">تم تسجيل الدفعة بنجاح</h2>
            <p className="text-[color:var(--c-slate-500)] mb-6">
              الرصيد المتبقي على العميل: <strong><MoneyAmount plain value={Math.max(0, result.balanceAfter)} /></strong>
            </p>
            {result.applied.length > 0 && (
              <div className="max-w-xl mx-auto text-right">
                <p className="font-bold mb-2">تم توزيع الدفعة على:</p>
                <ul className="space-y-1 text-sm text-[color:var(--c-slate-600)]">
                  {result.applied.map((a) => (
                    <li key={a.id} className="flex justify-between border-b border-[var(--border)] py-1">
                      <span dir="ltr">{a.number}</span>
                      <MoneyAmount plain value={a.applied} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex justify-center gap-3 mt-8">
              <ButtonLink variant="primary" href={`${base}/customers/${id}`} >ملف العميل</ButtonLink>
              <Button variant="outline" bare onClick={() => { setResult(null); setAmount(''); setNotes(''); setReference(''); paymentKey.resetKey(); }}>
                تسجيل دفعة أخرى
              </Button>
            </div>
          </div>
        </CardShell>
        </>
      ) : (
        <>
          {header}
          <StatRow>
            <StatCard label="الرصيد المستحق" value={<Stable><MoneyAmount plain value={balance} /></Stable>} icon={<Wallet size={22} />} color={CPV_COLORS.red600} colorLight={CPV_COLORS.red400} />
            <StatCard label="إجمالي المدفوعات" value={<Stable><MoneyAmount plain value={Number(customer.totalPayments || 0)} /></Stable>} icon={<CreditCard size={22} />} color={CPV_COLORS.green600} colorLight={CPV_COLORS.green400} />
            <StatCard label="فواتير مفتوحة" value={<Stable>{formatNumber(openInvoices.length, 0)}</Stable>} icon={<Wallet size={22} />} color={CPV_COLORS.amber600} colorLight={CPV_COLORS.amber400} />
            <StatCard label="عدد الفواتير" value={<Stable>{formatNumber((customer.invoices || []).length, 0)}</Stable>} icon={<Hash size={22} />} color={CPV_COLORS.green600} colorLight={CPV_COLORS.green400} />
          </StatRow>

          <FormPage
            onSubmit={submit}
            grid={false}
            title="بيانات الدفعة"
            subtitle="تُوزع الدفعة تلقائياً على أقدم الفواتير غير المسددة"
            icon={CreditCard}
            progress={
              <FormProgress done={parseFloat(amount) > 0 ? 1 : 0} total={1} />
            }
            footer={
                <FormFooter align="start">
                  <HeaderActionButton
                    label={saving ? 'جاري الحفظ...' : 'إضافة الدفعة'}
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
                    color={CPV_COLORS.red600}
                    colorLight={CPV_COLORS.red100}
                    index={1}
                    onClick={() => { window.location.href = `${base}/customers/${id}`; }}
                  />
                </FormFooter>
              }
            >
              <div className="form-grid-2">
                <Field label={<><FieldIcon><Wallet size={15} /></FieldIcon>المبلغ</>} required htmlFor="amount">
                  <MeasureField
                    value={amount}
                    onChange={setAmount}
                    badge="currency"
                    placeholder="0.00"
                    accent={SC}
                  />
                </Field>
                <Field label={<><FieldIcon><CreditCard size={15} /></FieldIcon>طريقة الدفع</>} htmlFor="method">
                  <Select
                    options={methods}
                    value={method}
                    onChange={setMethod}
                  />
                </Field>
                <Field label={<><FieldIcon><Calendar size={15} /></FieldIcon>تاريخ الدفعة</>} htmlFor="date">
                  <DateTimePicker id="date" value={date} onChange={setDate} ariaLabel="تاريخ الدفعة" />
                </Field>
                <Field label={<><FieldIcon><Hash size={15} /></FieldIcon>رقم المرجع</>} htmlFor="reference">
                  <TextField bare id="reference" dir="ltr" value={reference} onChange={setReference} />
                </Field>
                <Field label={<><FieldIcon><StickyNote size={15} /></FieldIcon>ملاحظات</>} htmlFor="notes" className="sm:col-span-2">
                  <Textarea bare id="notes" rows={2} value={notes} onChange={setNotes} />
                </Field>
              </div>
              <div className="flex flex-wrap gap-2 mt-4">
                <Button variant="outline" size="sm" bare type="button" onClick={() => setAmount(String(balance))}>
                  كامل الرصيد
                </Button>
                <Button variant="outline" size="sm" bare type="button" onClick={() => setAmount(String(Math.round(balance / 2))) }>
                  نصف الرصيد
                </Button>
              </div>
          </FormPage>

            {openInvoices.length > 0 && (
              <CardShell className="mt-6">
                <div className="card-header"><h3 className="card-title">الفواتير المفتوحة</h3></div>
                <div className="card-body">
                  <FinancialTable
                    data={openInvoices}
                    keyExtractor={(i) => i.id}
                    emptyMessage="لا توجد فواتير مفتوحة"
                    columns={[
                      { key: 'number', header: 'الفاتورة', render: (i) => <span dir="ltr" className="font-bold">{i.invoiceNumber}</span> },
                      { key: 'date', header: 'التاريخ', render: (i) => formatDate(i.invoiceDate) },
                      { key: 'total', header: 'الإجمالي', render: (i) => <MoneyAmount plain value={Number(i.total || 0)} /> },
                      { key: 'remaining', header: 'المتبقي', render: (i) => <MoneyAmount plain value={Number(i.remainingAmount || 0)} /> },
                    ]}
                  />
                </div>
              </CardShell>
            )}
        </>
      )}
    </div>
  );
}
