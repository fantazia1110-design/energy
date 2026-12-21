'use client';

import { ButtonLink } from '@/design/primitives/Button';
import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Banknote, Calendar, CreditCard, FileText, LayoutGrid, Plus, Save, StickyNote, Trash2, User, X } from 'lucide-react';
import PageHeader from '@/components/shell/PageHeader';
import { FormCard } from '@/design/primitives/Card';
import { Field as Field } from '@/design/primitives/field/Field';
import { Textarea } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import FieldIcon from '@/design/primitives/field/FieldIcon';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import Select from '@/design/primitives/field/Select';
import DateTimePicker from '@/design/primitives/field/DateTimePicker';
import MeasureField from '@/design/primitives/field/MeasureField';
import NumberField from '@/design/primitives/field/NumberField';
import { DataTable } from '@/design/primitives/Table';
import { useToast } from '@/design/primitives/feedback/Toast';
import { useIdempotencyKey } from '@/lib/use-idempotency-key';
import { getLocalizedName } from '@/lib/localization';
import { toApiNumber } from '@/lib/display-format';
import { formatNumber, parseLocalizedNumber } from '@/lib/utils';
import { MoneyAmount } from '@/design/primitives/Text';
import { sectionHref, fetchAllListJson } from '@/lib/section-api';
import { moduleCssVars, MODULE_COLORS } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import { INFV_COLORS } from '@/design/palette/screens/sales';
import { FormPage, FormProgress, FormActionBar } from '@/design/system/FormPage';
import {
  PriceSelectionFields,
  previewUnitPrice,
  usePriceLists,
  EMPTY_PRICE_SELECTION,
  type PriceSelection,
} from './PriceListsView';

const SC = MODULE_COLORS.invoices.main;
const SC_LIGHT = MODULE_COLORS.invoices.light;

interface CustomerOption {
  id: string;
  name: { ar: string; en?: string };
  phone?: string | null;
  priceListId?: string | null;
}

interface ProductOption {
  id: string;
  name: { ar: string; en?: string };
  code?: string | null;
  retailPrice?: string | null;
  wholesalePrice?: string | null;
  currentQuantity?: string | null;
}

interface LineItem {
  key: string;
  productId: string;
  quantity: string;
  unitPrice: string;
  discountAmount: string;
}

const newLine = (): LineItem => ({
  key: Math.random().toString(36).slice(2),
  productId: '',
  quantity: '1',
  unitPrice: '0',
  discountAmount: '0',
});

const paymentMethods = [
  { value: 'cash', label: 'نقدي' },
  { value: 'bank_transfer', label: 'تحويل بنكي' },
  { value: 'vodafone_cash', label: 'فودافون كاش' },
  { value: 'instapay', label: 'إنستا باي' },
  { value: 'other', label: 'أخرى' },
];

export default function InvoiceFormView({
  sectionId,
  title = 'فاتورة جديدة',
}: {
  sectionId?: SectionId;
  title?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const [section, setSection] = useState<SectionId>(sectionId || 'perfumes');
  const activeSection = sectionId || section;
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [saving, setSaving] = useState(false);
  // D1: مفتاح ثابت لهذه الفاتورة؛ يُعاد عند إعادة المحاولة، جديد بعد النجاح
  const invoiceKey = useIdempotencyKey();
  const [customerId, setCustomerId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [lines, setLines] = useState<LineItem[]>([newLine()]);
  const [discountAmount, setDiscountAmount] = useState('0');
  const [taxAmount, setTaxAmount] = useState('0');
  // الضريبة تُحسب تلقائياً من الإعداد (pos.tax_percentage) حتى يعدّلها المستخدم يدوياً
  const [taxRate, setTaxRate] = useState(0);
  const [taxTouched, setTaxTouched] = useState(false);
  useEffect(() => {
    void fetch('/api/settings?key=pos.tax_percentage', { cache: 'no-store' })
      .then((r) => r.json())
      .then((j: { values?: Record<string, unknown> }) => {
        const n = Number(j?.values?.['pos.tax_percentage']);
        if (Number.isFinite(n) && n > 0) setTaxRate(n);
      })
      .catch(() => undefined);
  }, []);
  const [paidAmount, setPaidAmount] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  // نوع السعر/قائمة الأسعار: المعاينة بنفس حلّ الخادم، والسعر اليدوي يُحترم.
  const { lists: priceLists } = usePriceLists(activeSection);
  const [priceSelection, setPriceSelection] = useState<PriceSelection>(EMPTY_PRICE_SELECTION);
  const [manualPrice, setManualPrice] = useState(false);
  const customerListId = customers.find((c) => c.id === customerId)?.priceListId ?? null;
  const [notes, setNotes] = useState('');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoadingOptions(true);
      try {
        const [customersJson, productsJson] = await Promise.all([
          fetchAllListJson(`/api/customers?section=${activeSection}`),
          fetchAllListJson(`/api/products?section=${activeSection}`),
        ]);
        if (cancelled) return;
        setCustomers(customersJson?.success ? customersJson.data || [] : []);
        setProducts(productsJson?.success ? productsJson.data || [] : []);
      } catch {
        if (!cancelled) {
          setCustomers([]);
          setProducts([]);
          toast.error('خطأ في الاتصال', 'تعذر تحميل العملاء والمنتجات');
        }
      } finally {
        if (!cancelled) setLoadingOptions(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSection]);

  const setLine = (key: string, patch: Partial<LineItem>) =>
    setLines((prev) => prev.map((line) => (line.key === key ? { ...line, ...patch } : line)));

  const resolvedPrice = (
    product: ProductOption | undefined,
    quantity: string,
    selection: PriceSelection,
    custListId: string | null
  ) =>
    product
      ? previewUnitPrice({
          lists: priceLists,
          selection,
          customerListId: custListId,
          section: activeSection,
          product,
          quantity: parseLocalizedNumber(quantity) || 1,
        })
      : '0';

  const repriceLines = (selection: PriceSelection, custListId: string | null) =>
    setLines((prev) =>
      prev.map((line) =>
        line.productId
          ? {
              ...line,
              unitPrice: resolvedPrice(
                products.find((p) => p.id === line.productId),
                line.quantity,
                selection,
                custListId
              ),
            }
          : line
      )
    );

  // وصول القوائم بعد اختيار منتج يعيد التسعير ما لم يعدّل المستخدم سعرًا يدويًا.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!manualPrice && priceLists.length) repriceLines(priceSelection, customerListId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [priceLists]);

  const chooseCustomer = (id: string) => {
    setCustomerId(id);
    if (!manualPrice) {
      repriceLines(priceSelection, customers.find((c) => c.id === id)?.priceListId ?? null);
    }
  };

  const choosePriceSelection = (selection: PriceSelection) => {
    setPriceSelection(selection);
    setManualPrice(false);
    repriceLines(selection, customerListId);
  };

  const chooseProduct = (key: string, productId: string) => {
    const product = products.find((p) => p.id === productId);
    const line = lines.find((l) => l.key === key);
    setLine(key, {
      productId,
      unitPrice: resolvedPrice(product, line?.quantity ?? '1', priceSelection, customerListId),
    });
  };

  const totals = useMemo(() => {
    const subtotal = lines.reduce((sum, line) => {
      const qty = parseLocalizedNumber(line.quantity) || 0;
      const price = parseLocalizedNumber(line.unitPrice) || 0;
      const discount = parseLocalizedNumber(line.discountAmount) || 0;
      return sum + Math.max(0, qty * price - discount);
    }, 0);
    const discount = parseLocalizedNumber(discountAmount) || 0;
    const tax = taxTouched
      ? parseLocalizedNumber(taxAmount) || 0
      : Math.round(Math.max(0, subtotal - discount) * taxRate) / 100;
    const total = Math.max(0, subtotal - discount + tax);
    const paid = parseLocalizedNumber(paidAmount) || 0;
    return { subtotal, discount, tax, total, paid, remaining: Math.max(0, total - paid) };
  }, [lines, discountAmount, taxAmount, taxTouched, taxRate, paidAmount]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerId) {
      toast.warning('بيانات ناقصة', 'اختر العميل أولاً');
      return;
    }
    const validLines = lines.filter((line) => line.productId && parseLocalizedNumber(line.quantity) > 0);
    if (validLines.length === 0) {
      toast.warning('بيانات ناقصة', 'أضف منتجاً واحداً على الأقل بكمية أكبر من صفر');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          section: activeSection,
          customerId,
          dueDate: dueDate || undefined,
          items: validLines.map((line) => ({
            productId: line.productId,
            quantity: toApiNumber(line.quantity, 4),
            unitPrice: toApiNumber(line.unitPrice, 4),
            discountAmount: toApiNumber(line.discountAmount, 4),
          })),
          // الخادم يحلّ السعر من النوع/القائمة؛ السعر اليدوي المعدّل يُرسل صراحة.
          priceType: priceSelection.priceType || undefined,
          priceListId: priceSelection.priceListId || undefined,
          priceOverride: manualPrice || undefined,
          discountAmount: toApiNumber(discountAmount, 4),
          taxAmount: toApiNumber(String(totals.tax), 4),
          paidAmount: toApiNumber(paidAmount, 4),
          paymentMethod,
          notes: notes || undefined,
          idempotencyKey: invoiceKey.getKey(),
        }),
      });
      const json = await res.json();
      if (json?.duplicated) {
        invoiceKey.resetKey();
        toast.info('الفاتورة موجودة بالفعل', 'أُرسلت من قبل بنفس المفتاح — لا فاتورة جديدة');
        const dupId = (json.data as { invoiceId?: string } | undefined)?.invoiceId;
        router.push(dupId ? `${base}/invoices/${dupId}` : `${base}/invoices`);
      } else if (json?.success) {
        invoiceKey.resetKey();
        toast.success('تم إنشاء الفاتورة', json.message || 'تم حفظ الفاتورة بنجاح');
        const id = json.data?.id;
        router.push(id ? `${base}/invoices/${id}` : `${base}/invoices`);
      } else {
        toast.error('فشل الحفظ', json?.error || 'حدث خطأ أثناء إنشاء الفاتورة');
      }
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div data-section="invoices" className="form-tinted" style={moduleCssVars('invoices')}>
      <PageHeader
        icon={<FileText />}
        title={title}
        subtitle="اختر العميل والمنتجات، وسيتم خصم الكميات من المخزون تلقائياً"
        actions={
          <ButtonLink variant="back" href={`${base}/invoices`} >
            <ArrowRight size={18} />
            رجوع للفواتير
          </ButtonLink>
        }
      />

      <>
        <FormPage
          onSubmit={submit}
          grid={false}
          title="بيانات الفاتورة"
          subtitle="العميل والتواريخ"
          icon={User}
          progress={
            <FormProgress
              done={[!sectionId || !!section, !!customerId].filter(Boolean).length}
              total={sectionId ? 1 : 2}
            />
          }
        >
          <div className="form-grid-2">
            {!sectionId && (
              <Field label={<><FieldIcon><LayoutGrid size={15} /></FieldIcon>القسم</>} required htmlFor="section">
                <Select
                  options={[
                    { value: 'perfumes', label: 'قسم العطور' },
                    { value: 'cosmetics', label: 'قسم التجميل' },
                    { value: 'detergents', label: 'قسم المنظفات' },
                  ]}
                  value={section}
                  onChange={(v) => setSection(v as SectionId)}
                />
              </Field>
            )}
            <Field label={<><FieldIcon><User size={15} /></FieldIcon>العميل</>} required htmlFor="customerId">
              <Select
                ariaLabel="العميل"
                placeholder={loadingOptions ? 'جاري التحميل...' : 'اختر العميل'}
                options={customers.map((customer) => ({
                  value: customer.id,
                  label: `${getLocalizedName(customer.name)}${customer.phone ? ` — ${customer.phone}` : ''}`,
                }))}
                value={customerId}
                onChange={chooseCustomer}
                disabled={loadingOptions}
                searchable
                searchPlaceholder="ابحث باسم العميل..."
              />
            </Field>
            <Field label={<><FieldIcon><Calendar size={15} /></FieldIcon>تاريخ الاستحقاق</>} htmlFor="dueDate">
              <DateTimePicker
                id="dueDate"
                value={dueDate}
                onChange={setDueDate}
                ariaLabel="تاريخ الاستحقاق"
              />
            </Field>
            <Field label={<><FieldIcon><CreditCard size={15} /></FieldIcon>طريقة الدفع</>} htmlFor="paymentMethod" className={sectionId ? 'sm:col-span-2' : undefined}>
              <Select
                ariaLabel="طريقة الدفع"
                options={paymentMethods.map((method) => ({ value: method.value, label: method.label }))}
                value={paymentMethod}
                onChange={setPaymentMethod}
              />
            </Field>
            <PriceSelectionFields
              lists={priceLists}
              value={priceSelection}
              onChange={choosePriceSelection}
              customerListId={customerListId}
              section={activeSection}
            />
          </div>
          {!loadingOptions && customers.length === 0 && (
            <p className="mt-3 text-sm font-bold text-[color:var(--c-amber-700)]">
              لا يوجد عملاء في هذا القسم — أضف عميلاً أولاً من صفحة العملاء.
            </p>
          )}
        </FormPage>

        <FormCard
          title="بنود الفاتورة"
          subtitle="الكمية × السعر − خصم البند"
          icon={FileText}
          actions={
            <Button variant="secondary" bare type="button" onClick={() => setLines((prev) => [...prev, newLine()])}>
              <Plus size={16} />
              إضافة بند
            </Button>
          }
        >
          <DataTable
            autoPaginate={false}
            tableClassName="invoice-lines-table w-full min-w-[var(--p-px-680)]"
            data={lines}
            keyExtractor={(line) => line.key}
            columns={[
              {
                key: 'product',
                className: 'rm-col-name',
                header: 'المنتج',
                headerClassName: 'text-right',
                render: (line) => {
                  const product = products.find((p) => p.id === line.productId);
                  return (
                    <>
                      <Select
                        ariaLabel="منتج البند"
                        placeholder="اختر المنتج"
                        options={products.map((p) => ({
                          value: p.id,
                          label: `${getLocalizedName(p.name)}${p.code ? ` — ${p.code}` : ''}`,
                        }))}
                        value={line.productId}
                        onChange={(v) => chooseProduct(line.key, v)}
                        searchable
                        searchPlaceholder="ابحث باسم المنتج..."
                        minPopupWidth={320}
                        estimatedHeight={340}
                      />
                      {product?.currentQuantity != null && (
                        <div className="text-xs mt-1 text-[color:var(--c-slate-500)]">
                          المتاح: {formatNumber(Number(product.currentQuantity) || 0)}
                        </div>
                      )}
                    </>
                  );
                },
              },
              {
                key: 'quantity',
                header: 'الكمية',
                headerClassName: 'text-right',
                className: 'min-w-[var(--p-px-110)]',
                render: (line) => (
                  <NumberField
                    value={line.quantity}
                    onChange={(v) =>
                      setLine(line.key, {
                        quantity: v,
                        // شريحة الكمية قد تغيّر سعر القائمة عند بلوغ حدّها.
                        ...(manualPrice || !line.productId
                          ? {}
                          : {
                              unitPrice: resolvedPrice(
                                products.find((p) => p.id === line.productId),
                                v,
                                priceSelection,
                                customerListId
                              ),
                            }),
                      })
                    }
                  />
                ),
              },
              {
                key: 'unitPrice',
                header: 'سعر الوحدة',
                headerClassName: 'text-right',
                className: 'min-w-[var(--p-px-150)]',
                render: (line) => (
                  <MeasureField
                    value={line.unitPrice}
                    onChange={(v) => {
                      setManualPrice(true);
                      setLine(line.key, { unitPrice: v });
                    }}
                    badge="currency"
                    placeholder="0.00"
                    accent={SC}
                  />
                ),
              },
              {
                key: 'discount',
                header: 'خصم البند',
                headerClassName: 'text-right',
                className: 'min-w-[var(--p-px-150)]',
                render: (line) => (
                  <MeasureField
                    value={line.discountAmount}
                    onChange={(v) => setLine(line.key, { discountAmount: v })}
                    badge="currency"
                    placeholder="0.00"
                    accent={SC}
                  />
                ),
              },
              {
                key: 'total',
                header: 'الإجمالي',
                headerClassName: 'text-right',
                className: 'font-extrabold whitespace-nowrap',
                render: (line) => (
                  <MoneyAmount plain
                    value={Math.max(
                      0,
                      (parseLocalizedNumber(line.quantity) || 0) * (parseLocalizedNumber(line.unitPrice) || 0) -
                        (parseLocalizedNumber(line.discountAmount) || 0)
                    )}
                  />
                ),
              },
              {
                key: 'delete',
                header: 'حذف',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (line) => (
                  <Button variant="danger" size="sm"
                    bare
                    type="button"
                    
                    onClick={() => setLines((prev) => (prev.length > 1 ? prev.filter((l) => l.key !== line.key) : prev))}
                    disabled={lines.length === 1}
                    ariaLabel="حذف البند"
                  >
                    <Trash2 size={15} /> حذف
                  </Button>
                ),
              },
            ]}
          />
        </FormCard>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <FormCard title="ملاحظات" icon={StickyNote} className="lg:col-span-2">
            <Field label={<><FieldIcon><StickyNote size={15} /></FieldIcon>ملاحظات الفاتورة</>} htmlFor="notes">
              <Textarea
                bare
                id="notes"
                className="min-h-[var(--p-px-280)]"
                value={notes}
                onChange={setNotes}
              />
            </Field>
          </FormCard>

          <FormCard title="الملخص" icon={CreditCard}>
            <div className="space-y-3">
              <div className="flex items-center justify-between font-bold">
                <span>المجموع الفرعي</span>
                <span><MoneyAmount plain value={totals.subtotal} /></span>
              </div>
              <Field label={<><FieldIcon><CreditCard size={15} /></FieldIcon>الخصم الكلي</>} htmlFor="discountAmount">
                <MeasureField
                  value={discountAmount}
                  onChange={setDiscountAmount}
                  badge="currency"
                  placeholder="0.00"
                  accent={SC}
                />
              </Field>
              <Field label={<><FieldIcon><Banknote size={15} /></FieldIcon>الضريبة</>} htmlFor="taxAmount">
                <MeasureField
                  value={taxTouched ? taxAmount : String(totals.tax)}
                  onChange={(v) => { setTaxTouched(true); setTaxAmount(v); }}
                  badge="currency"
                  placeholder="0.00"
                  accent={SC}
                />
              </Field>
              <div className="flex items-center justify-between text-lg font-extrabold border-t pt-3">
                <span>الإجمالي</span>
                <span><MoneyAmount plain value={totals.total} /></span>
              </div>
              <Field label={<><FieldIcon><Banknote size={15} /></FieldIcon>المدفوع الآن</>} htmlFor="paidAmount">
                <MeasureField
                  value={paidAmount}
                  onChange={setPaidAmount}
                  badge="currency"
                  placeholder="0.00"
                  accent={SC}
                />
              </Field>
              <div className="flex items-center justify-between font-extrabold text-[color:var(--c-red-700)]">
                <span>المتبقي</span>
                <span><MoneyAmount plain value={totals.remaining} /></span>
              </div>
            </div>
          </FormCard>
        </div>

        <FormActionBar>
            <HeaderActionButton
              label={saving ? 'جاري الحفظ...' : 'حفظ الفاتورة'}
              icon={saving ? <span className="loading-spinner w-4 h-4" /> : <Save size={20} />}
              color={SC}
              colorLight={SC_LIGHT}
              index={0}
              type="submit"
              disabled={saving || loadingOptions}
            />
            <HeaderActionButton
              label="إلغاء"
              icon={<X size={20} />}
              color={INFV_COLORS.red600}
              colorLight={INFV_COLORS.red100}
              index={1}
              href={`${base}/invoices`}
            />
        </FormActionBar>
      </>
    </div>
  );
}
