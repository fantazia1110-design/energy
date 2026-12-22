'use client';

/**
 * مرتجعات الشراء — شاشة مركزية واحدة داخل المشتريات:
 * قائمة المرتجعات المُرحّلة وتفاصيل بنودها، وإنشاء مرتجع من إذن
 * استلام مُرحّل بكمية لكل بند (بسقف المتاح بعد المرتجعات السابقة)
 * وتسوية خصم من رصيد المورد أو استرداد نقدي. الخادم يعكس المخزون
 * والرصيد والقيد في معاملة واحدة؛ الواجهة تعرض نتيجته كما هي.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Banknote,
  Calendar,
  CreditCard,
  Eye,
  Package,
  Plus,
  RotateCcw,
  Save,
  Search,
  StickyNote,
  Truck,
  X,
} from 'lucide-react';
import PageHeader from '@/components/shell/PageHeader';
import StatRow from '@/design/primitives/StatRow';
import { FormCard, StatCard } from '@/design/primitives/Card';
import { Field } from '@/design/primitives/field/Field';
import FieldIcon from '@/design/primitives/field/FieldIcon';
import Select from '@/design/primitives/field/Select';
import NumberField from '@/design/primitives/field/NumberField';
import DateTimePicker from '@/design/primitives/field/DateTimePicker';
import { TextField, Textarea, Checkbox } from '@/design/primitives/Field';
import { Button, HeaderActionButton } from '@/design/primitives/Button';
import { DataTable } from '@/design/primitives/Table';
import { StatusBadge } from '@/design/primitives/Badge';
import { MoneyAmount } from '@/design/primitives/Text';
import { useToast } from '@/design/primitives/feedback/Toast';
import { fetchAllListJson } from '@/lib/section-api';
import { getLocalizedName } from '@/lib/localization';
import { formatDate, formatNumber, parseLocalizedNumber } from '@/lib/utils';
import { toApiNumber } from '@/lib/display-format';
import {
  purchaseItemTypeLabel,
  purchaseReturnStatusLabel,
  purchaseReturnStatusTone,
  refundMethodLabel,
  remainingReturnable,
} from '@/lib/purchase-returns-cheques-ui';
import { moduleCssVars, MODULE_COLORS } from '@/config/sections';
import type { SectionId } from '@/config/sections';

const SC = MODULE_COLORS.purchases.main;
const SC_LIGHT = MODULE_COLORS.purchases.light;

interface PurchaseReturnRow {
  id: string;
  returnNumber: string;
  receiptId: string;
  supplierId: string;
  returnDate: string;
  status: string;
  refundMethod: string;
  landedRecovered: boolean;
  subtotal: string;
  taxAmount: string;
  landedAmount: string;
  total: string;
  balanceApplied: string;
  refundAmount: string;
  reason: string | null;
  notes: string | null;
}

interface PurchaseReturnLineRow {
  id: string;
  receiptLineId: string;
  itemType: string;
  itemId: string;
  quantity: string;
  unitPrice: string;
  lineTotal: string;
  payableAmount: string;
  taxAmount: string;
  batchNumber: string | null;
}

interface ReceiptRow {
  id: string;
  grnNumber: string;
  supplierId: string;
  supplierName: string;
  receiptDate: string;
  status: string;
  isCredit: boolean;
  total: string;
}

interface ReceiptLineRow {
  id: string;
  itemType: string;
  itemId: string;
  quantity: string;
  unitPrice: string;
  lineTotal: string;
  batchNumber: string | null;
  unitSymbol: string | null;
}

interface DraftLine extends ReceiptLineRow {
  alreadyReturned: number;
  returnQuantity: string;
}

const money = (v: string | number | null | undefined) => parseFloat(String(v ?? 0)) || 0;

export default function PurchaseReturnsView({
  sectionId,
  embedded = false,
}: {
  sectionId?: SectionId;
  /** داخل تبويبات المشتريات: بلا ترويسة صفحة مكررة */
  embedded?: boolean;
}) {
  const toast = useToast();
  const qs = sectionId ? `?section=${sectionId}` : '';
  const [returns, setReturns] = useState<PurchaseReturnRow[]>([]);
  const [receipts, setReceipts] = useState<ReceiptRow[]>([]);
  const [supplierNames, setSupplierNames] = useState<Map<string, string>>(new Map());
  const [itemNames, setItemNames] = useState<Map<string, string>>(new Map());
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [supplierFilter, setSupplierFilter] = useState('');
  const [detail, setDetail] = useState<(PurchaseReturnRow & { lines: PurchaseReturnLineRow[] }) | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [creating, setCreating] = useState(false);
  const [receiptId, setReceiptId] = useState('');
  const [draftLines, setDraftLines] = useState<DraftLine[]>([]);
  const [draftLoading, setDraftLoading] = useState(false);
  const [refundMethod, setRefundMethod] = useState<'balance' | 'cash'>('balance');
  const [landedRecovered, setLandedRecovered] = useState(false);
  const [returnDate, setReturnDate] = useState('');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const reload = useCallback(async () => {
    try {
      const [ret, rec, sup] = await Promise.all([
        fetch(`/api/purchase-returns${qs}${qs ? '&' : '?'}limit=500`, { cache: 'no-store' }).then((r) => r.json()).catch(() => null),
        fetch(`/api/goods-receipts${qs}${qs ? '&' : '?'}limit=500`, { cache: 'no-store' }).then((r) => r.json()).catch(() => null),
        fetchAllListJson(`/api/suppliers${qs}`).catch(() => null),
      ]);
      setReturns(ret?.success && Array.isArray(ret.data) ? ret.data : []);
      setReceipts(rec?.success && Array.isArray(rec.data) ? rec.data.filter((r: ReceiptRow) => r.status === 'posted') : []);
      const names = new Map<string, string>();
      for (const s of sup?.data ?? []) names.set(s.id, getLocalizedName(s.name));
      setSupplierNames(names);
    } finally {
      setLoading(false);
    }
  }, [qs]);

  useEffect(() => {
    void reload();
  }, [reload]);

  /* أسماء الأصناف لبنود التفاصيل والإنشاء — نفس قوائم شاشة المشتريات */
  useEffect(() => {
    let cancelled = false;
    void Promise.all([
      fetchAllListJson(`/api/raw-materials${qs}`).catch(() => null),
      fetchAllListJson('/api/packaging').catch(() => null),
      fetchAllListJson(`/api/products${qs}`).catch(() => null),
    ]).then((lists) => {
      if (cancelled) return;
      const names = new Map<string, string>();
      for (const list of lists) {
        for (const item of list?.data ?? []) names.set(item.id, getLocalizedName(item.name));
      }
      setItemNames(names);
    });
    return () => {
      cancelled = true;
    };
  }, [qs]);

  const supplierName = useCallback(
    (id: string) => supplierNames.get(id) || 'مورد',
    [supplierNames]
  );
  const itemName = useCallback(
    (id: string, itemType: string) => itemNames.get(id) || purchaseItemTypeLabel(itemType),
    [itemNames]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return returns.filter((r) => {
      if (supplierFilter && r.supplierId !== supplierFilter) return false;
      if (!q) return true;
      return r.returnNumber.toLowerCase().includes(q) || supplierName(r.supplierId).toLowerCase().includes(q);
    });
  }, [returns, search, supplierFilter, supplierName]);

  const totals = useMemo(
    () => ({
      count: returns.length,
      total: returns.reduce((s, r) => s + money(r.total), 0),
      balanceApplied: returns.reduce((s, r) => s + money(r.balanceApplied), 0),
      refund: returns.reduce((s, r) => s + money(r.refundAmount), 0),
    }),
    [returns]
  );

  const openDetail = async (row: PurchaseReturnRow) => {
    if (detail?.id === row.id) {
      setDetail(null);
      return;
    }
    setDetailLoading(true);
    try {
      const res = await fetch(`/api/purchase-returns/${row.id}`, { cache: 'no-store' });
      const json = await res.json();
      if (json?.success) setDetail(json.data);
      else toast.error('تعذّر جلب التفاصيل', json?.error || 'حدث خطأ');
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم');
    } finally {
      setDetailLoading(false);
    }
  };

  const startCreate = () => {
    setCreating(true);
    setDetail(null);
    setReceiptId('');
    setDraftLines([]);
    setRefundMethod('balance');
    setLandedRecovered(false);
    setReturnDate('');
    setReason('');
    setNotes('');
  };

  /* اختيار الإذن يجلب بنوده ومرتجعاته السابقة لحساب المتاح لكل بند */
  const chooseReceipt = async (id: string) => {
    setReceiptId(id);
    setDraftLines([]);
    if (!id) return;
    const receipt = receipts.find((r) => r.id === id);
    if (receipt) setRefundMethod(receipt.isCredit ? 'balance' : 'cash');
    setDraftLoading(true);
    try {
      const [recRes, priorRes] = await Promise.all([
        fetch(`/api/goods-receipts/${id}`, { cache: 'no-store' }).then((r) => r.json()),
        fetch(`/api/purchase-returns?receipt=${id}&limit=500`, { cache: 'no-store' }).then((r) => r.json()),
      ]);
      if (!recRes?.success) {
        toast.error('تعذّر جلب إذن الاستلام', recRes?.error || 'حدث خطأ');
        return;
      }
      const returnedByLine = new Map<string, number>();
      const priors: PurchaseReturnRow[] = priorRes?.success ? priorRes.data : [];
      await Promise.all(
        priors
          .filter((p) => p.status === 'posted')
          .map(async (p) => {
            const d = await fetch(`/api/purchase-returns/${p.id}`, { cache: 'no-store' })
              .then((r) => r.json())
              .catch(() => null);
            for (const line of (d?.data?.lines ?? []) as PurchaseReturnLineRow[]) {
              returnedByLine.set(line.receiptLineId, (returnedByLine.get(line.receiptLineId) ?? 0) + money(line.quantity));
            }
          })
      );
      setDraftLines(
        (recRes.data.lines as ReceiptLineRow[]).map((l) => ({
          ...l,
          alreadyReturned: returnedByLine.get(l.id) ?? 0,
          returnQuantity: '',
        }))
      );
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم');
    } finally {
      setDraftLoading(false);
    }
  };

  const save = async () => {
    if (!receiptId) {
      toast.warning('بيانات ناقصة', 'اختر إذن الاستلام المُرحّل أولًا');
      return;
    }
    const lines = draftLines
      .map((l) => ({ line: l, qty: parseLocalizedNumber(l.returnQuantity) || 0 }))
      .filter((x) => x.qty > 0);
    if (lines.length === 0) {
      toast.warning('بيانات ناقصة', 'أدخل كمية مرتجع لبند واحد على الأقل');
      return;
    }
    const over = lines.find((x) => x.qty > remainingReturnable(x.line.quantity, x.line.alreadyReturned));
    if (over) {
      toast.warning(
        'كمية أكبر من المتاح',
        `المتاح لإرجاع «${itemName(over.line.itemId, over.line.itemType)}» هو ${formatNumber(remainingReturnable(over.line.quantity, over.line.alreadyReturned))}`
      );
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/purchase-returns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          receiptId,
          lines: lines.map((x) => ({ receiptLineId: x.line.id, quantity: toApiNumber(x.line.returnQuantity, 4) })),
          refundMethod,
          landedRecovered,
          returnDate: returnDate || null,
          reason: reason.trim() || null,
          notes: notes.trim() || null,
        }),
      });
      const json = await res.json();
      if (json?.success) {
        toast.success(
          'تم تسجيل المرتجع',
          `${json.data.returnNumber} — خُصم من رصيد المورد ${formatNumber(money(json.balanceApplied))} واستُرد نقدًا ${formatNumber(money(json.refundAmount))}`
        );
        setCreating(false);
        await reload();
      } else {
        toast.error('فشل تسجيل المرتجع', json?.error || 'حدث خطأ أثناء تسجيل مرتجع المشتريات');
      }
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم');
    } finally {
      setSaving(false);
    }
  };

  const newButton = (
    <HeaderActionButton
      label="مرتجع شراء جديد"
      icon={<Plus size={20} />}
      color={SC}
      colorLight={SC_LIGHT}
      index={0}
      onClick={startCreate}
    />
  );

  return (
    <div data-section="purchases" className="form-tinted" style={moduleCssVars('purchases')}>
      {!embedded && (
        <PageHeader
          icon={<RotateCcw />}
          title="مرتجعات الشراء"
          subtitle="إرجاع بنود أذون الاستلام المُرحّلة إلى الموردين"
          actions={newButton}
        />
      )}

      <StatRow>
        <StatCard label="عدد المرتجعات" value={formatNumber(totals.count)} icon={<RotateCcw size={20} />} index={0} />
        <StatCard label="إجمالي قيمة المرتجعات" value={<MoneyAmount plain value={totals.total} />} icon={<Package size={20} />} index={1} />
        <StatCard label="خُصم من أرصدة الموردين" value={<MoneyAmount plain value={totals.balanceApplied} />} icon={<CreditCard size={20} />} index={2} />
        <StatCard label="استُرد نقدًا" value={<MoneyAmount plain value={totals.refund} />} icon={<Banknote size={20} />} index={3} />
      </StatRow>

      <FormCard
        title={embedded ? 'مرتجعات الشراء' : 'سجل المرتجعات'}
        subtitle="المرتجع يعكس المخزون بتكلفة الاستلام الأصلية ورصيد المورد أو الاسترداد النقدي"
        icon={RotateCcw}
        actions={embedded ? newButton : undefined}
      >
        <div className="form-grid-2">
          <Field label={<><FieldIcon><Search size={15} /></FieldIcon>بحث برقم المرتجع أو المورد</>} htmlFor="returnSearch">
            <TextField bare id="returnSearch" value={search} onChange={setSearch} />
          </Field>
          <Field label={<><FieldIcon><Truck size={15} /></FieldIcon>المورد</>} htmlFor="returnSupplierFilter">
            <Select
              ariaLabel="تصفية بالمورد"
              placeholder="كل الموردين"
              searchable
              searchPlaceholder="ابحث باسم المورد..."
              options={[
                { value: '', label: 'كل الموردين' },
                ...[...supplierNames.entries()].map(([id, name]) => ({ value: id, label: name })),
              ]}
              value={supplierFilter}
              onChange={setSupplierFilter}
            />
          </Field>
        </div>

        <DataTable
          autoPaginate={false}
          data={filtered}
          keyExtractor={(r) => r.id}
          emptyMessage={loading ? 'جاري تحميل مرتجعات الشراء...' : 'لا توجد مرتجعات شراء بعد — سجّل أول مرتجع من إذن استلام مُرحّل'}
          columns={[
            {
              key: 'number',
              header: 'رقم المرتجع',
              headerClassName: 'text-center',
              className: 'text-center font-extrabold whitespace-nowrap',
              render: (r) => r.returnNumber,
            },
            {
              key: 'date',
              header: 'التاريخ',
              headerClassName: 'text-center',
              className: 'text-center whitespace-nowrap',
              render: (r) => formatDate(r.returnDate),
            },
            {
              key: 'supplier',
              header: 'المورد',
              headerClassName: 'text-center',
              className: 'text-center font-bold',
              render: (r) => supplierName(r.supplierId),
            },
            {
              key: 'method',
              header: 'التسوية',
              headerClassName: 'text-center',
              className: 'text-center',
              render: (r) => (
                <StatusBadge label={refundMethodLabel(r.refundMethod)} tone={r.refundMethod === 'cash' ? 'green' : 'amber'} />
              ),
            },
            {
              key: 'total',
              header: 'إجمالي المرتجع',
              headerClassName: 'text-center',
              className: 'text-center font-extrabold whitespace-nowrap',
              render: (r) => <MoneyAmount plain value={money(r.total)} />,
            },
            {
              key: 'balanceApplied',
              header: 'خُصم من الرصيد',
              headerClassName: 'text-center',
              className: 'text-center whitespace-nowrap',
              render: (r) => <MoneyAmount plain value={money(r.balanceApplied)} />,
            },
            {
              key: 'refund',
              header: 'استرداد نقدي',
              headerClassName: 'text-center',
              className: 'text-center whitespace-nowrap',
              render: (r) => <MoneyAmount plain value={money(r.refundAmount)} />,
            },
            {
              key: 'status',
              header: 'الحالة',
              headerClassName: 'text-center',
              className: 'text-center',
              render: (r) => (
                <StatusBadge label={purchaseReturnStatusLabel(r.status)} tone={purchaseReturnStatusTone(r.status)} />
              ),
            },
            {
              key: 'actions',
              header: 'إجراءات',
              headerClassName: 'text-center',
              className: 'text-center',
              render: (r) => (
                <Button variant="secondary" size="sm" bare type="button" onClick={() => void openDetail(r)}>
                  <Eye size={15} /> {detail?.id === r.id ? 'إخفاء البنود' : 'بنود المرتجع'}
                </Button>
              ),
            },
          ]}
        />
      </FormCard>

      {detailLoading && (
        <FormCard title="بنود المرتجع" icon={Package}>
          <p className="text-center font-bold">جاري تحميل بنود المرتجع...</p>
        </FormCard>
      )}

      {detail && !detailLoading && (
        <FormCard
          title={`بنود مرتجع ${detail.returnNumber}`}
          subtitle={`المورد: ${supplierName(detail.supplierId)} — ${refundMethodLabel(detail.refundMethod)}${detail.reason ? ` — السبب: ${detail.reason}` : ''}`}
          icon={Package}
          actions={
            <HeaderActionButton
              label="إغلاق"
              icon={<X size={20} />}
              color={SC}
              colorLight={SC_LIGHT}
              index={0}
              onClick={() => setDetail(null)}
            />
          }
        >
          <DataTable
            autoPaginate={false}
            data={detail.lines}
            keyExtractor={(l) => l.id}
            emptyMessage="لا توجد بنود في هذا المرتجع"
            columns={[
              {
                key: 'item',
                header: 'الصنف',
                headerClassName: 'text-center',
                className: 'text-center font-bold',
                render: (l) => itemName(l.itemId, l.itemType),
              },
              {
                key: 'type',
                header: 'النوع',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (l) => purchaseItemTypeLabel(l.itemType),
              },
              {
                key: 'quantity',
                header: 'الكمية المرتجعة',
                headerClassName: 'text-center',
                className: 'text-center font-bold whitespace-nowrap',
                render: (l) => formatNumber(money(l.quantity)),
              },
              {
                key: 'unitPrice',
                header: 'سعر الوحدة',
                headerClassName: 'text-center',
                className: 'text-center whitespace-nowrap',
                render: (l) => <MoneyAmount plain value={money(l.unitPrice)} />,
              },
              {
                key: 'payable',
                header: 'المستحق المعكوس',
                headerClassName: 'text-center',
                className: 'text-center whitespace-nowrap',
                render: (l) => <MoneyAmount plain value={money(l.payableAmount)} />,
              },
              {
                key: 'tax',
                header: 'الضريبة',
                headerClassName: 'text-center',
                className: 'text-center whitespace-nowrap',
                render: (l) => <MoneyAmount plain value={money(l.taxAmount)} />,
              },
              {
                key: 'lineTotal',
                header: 'قيمة المخزون المُخرجة',
                headerClassName: 'text-center',
                className: 'text-center font-extrabold whitespace-nowrap',
                render: (l) => <MoneyAmount plain value={money(l.lineTotal)} />,
              },
            ]}
          />
        </FormCard>
      )}

      {creating && (
        <FormCard
          title="مرتجع شراء جديد"
          subtitle="اختر إذن استلام مُرحّلًا ثم أدخل كمية الإرجاع لكل بند — التسوية والمخزون والقيد تتم معًا عند الحفظ"
          icon={RotateCcw}
          actions={
            <span className="inline-flex flex-wrap justify-center gap-2">
              <HeaderActionButton
                label={saving ? 'جاري الحفظ...' : 'حفظ المرتجع'}
                icon={saving ? <span className="loading-spinner w-4 h-4" /> : <Save size={20} />}
                color={SC}
                colorLight={SC_LIGHT}
                index={0}
                onClick={() => void save()}
                disabled={saving}
              />
              <HeaderActionButton
                label="إلغاء"
                icon={<X size={20} />}
                color={SC}
                colorLight={SC_LIGHT}
                index={1}
                onClick={() => setCreating(false)}
              />
            </span>
          }
        >
          <div className="form-grid-2">
            <Field label={<><FieldIcon><Truck size={15} /></FieldIcon>إذن الاستلام المُرحّل</>} required htmlFor="returnReceipt">
              <Select
                ariaLabel="إذن الاستلام"
                placeholder="اختر إذن الاستلام"
                searchable
                searchPlaceholder="ابحث برقم الإذن أو المورد..."
                minPopupWidth={340}
                estimatedHeight={340}
                options={receipts.map((r) => ({
                  value: r.id,
                  label: `${r.grnNumber} — ${r.supplierName} — ${formatDate(r.receiptDate)} (${r.isCredit ? 'آجل' : 'نقدي'})`,
                }))}
                value={receiptId}
                onChange={(v) => void chooseReceipt(v)}
              />
            </Field>
            <Field label={<><FieldIcon><CreditCard size={15} /></FieldIcon>طريقة التسوية</>} htmlFor="returnRefundMethod">
              <Select
                ariaLabel="طريقة التسوية"
                options={[
                  { value: 'balance', label: 'خصم من رصيد المورد (الفائض نقدًا)' },
                  { value: 'cash', label: 'استرداد نقدي كامل' },
                ]}
                value={refundMethod}
                onChange={(v) => setRefundMethod(v as 'balance' | 'cash')}
              />
            </Field>
            <Field label={<><FieldIcon><Calendar size={15} /></FieldIcon>تاريخ المرتجع</>} htmlFor="returnDate">
              <DateTimePicker id="returnDate" value={returnDate} onChange={setReturnDate} ariaLabel="تاريخ المرتجع" />
            </Field>
            <Field label="الشحن والجمارك" htmlFor="returnLanded">
              <span className="inline-flex flex-wrap items-center justify-center gap-4">
                <Checkbox
                  label="ردّ المورد الشحن والجمارك"
                  checked={landedRecovered}
                  onChange={setLandedRecovered}
                />
              </span>
            </Field>
            <Field label="سبب الإرجاع" htmlFor="returnReason">
              <TextField bare id="returnReason" value={reason} onChange={setReason} />
            </Field>
            <Field label={<><FieldIcon><StickyNote size={15} /></FieldIcon>ملاحظات</>} htmlFor="returnNotes">
              <Textarea bare id="returnNotes" rows={2} value={notes} onChange={setNotes} />
            </Field>
          </div>

          {receiptId && (
            <DataTable
              autoPaginate={false}
              data={draftLines}
              keyExtractor={(l) => l.id}
              emptyMessage={draftLoading ? 'جاري تحميل بنود إذن الاستلام...' : 'لا توجد بنود في إذن الاستلام هذا'}
              columns={[
                {
                  key: 'item',
                  header: 'الصنف',
                  headerClassName: 'text-center',
                  className: 'text-center font-bold',
                  render: (l) => (
                    <>
                      {itemName(l.itemId, l.itemType)}
                      <span className="block text-sm font-normal">{purchaseItemTypeLabel(l.itemType)}{l.batchNumber ? ` — تشغيلة ${l.batchNumber}` : ''}</span>
                    </>
                  ),
                },
                {
                  key: 'received',
                  header: 'المستلم',
                  headerClassName: 'text-center',
                  className: 'text-center whitespace-nowrap',
                  render: (l) => `${formatNumber(money(l.quantity))}${l.unitSymbol ? ` ${l.unitSymbol}` : ''}`,
                },
                {
                  key: 'returned',
                  header: 'أُرجع سابقًا',
                  headerClassName: 'text-center',
                  className: 'text-center whitespace-nowrap',
                  render: (l) => formatNumber(l.alreadyReturned),
                },
                {
                  key: 'remaining',
                  header: 'المتاح للإرجاع',
                  headerClassName: 'text-center',
                  className: 'text-center font-extrabold whitespace-nowrap',
                  render: (l) => formatNumber(remainingReturnable(l.quantity, l.alreadyReturned)),
                },
                {
                  key: 'unitPrice',
                  header: 'سعر وحدة الشراء',
                  headerClassName: 'text-center',
                  className: 'text-center whitespace-nowrap',
                  render: (l) => <MoneyAmount plain value={money(l.unitPrice)} />,
                },
                {
                  key: 'returnQuantity',
                  header: 'كمية المرتجع',
                  headerClassName: 'text-center',
                  className: 'min-w-[var(--p-px-110)]',
                  render: (l) => (
                    <NumberField
                      value={l.returnQuantity}
                      onChange={(v) =>
                        setDraftLines((prev) => prev.map((x) => (x.id === l.id ? { ...x, returnQuantity: v } : x)))
                      }
                    />
                  ),
                },
              ]}
            />
          )}
        </FormCard>
      )}
    </div>
  );
}
