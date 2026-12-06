'use client';
import StatRow from '@/design/primitives/StatRow';

import PageTabs from '@/design/primitives/PageTabs';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ClipboardList,
  Building2,
  Calendar,
  CalendarClock,
  CalendarPlus,
  CalendarRange,
  CalendarDays,
  Banknote,
  ReceiptText,
  Hash,
  Calculator,
  ShoppingCart,
  Truck,
  CreditCard,
  BarChart3,
  List,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  Package,
  FlaskConical,
  Wallet,
  Send,
  FileText,
  Save,
  X,
  Info,
} from 'lucide-react';
import SectionHeaderBar from '@/components/shell/SectionHeaderBar';
import { StatCard as StatCard } from '@/design/primitives/Card';
import Modal from '@/design/primitives/overlay/Modal';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import Select from '@/design/primitives/field/Select';
import { Field as Field } from '@/design/primitives/field/Field';
import FieldIcon from '@/design/primitives/field/FieldIcon';
import { FormCard as FormCard } from '@/design/primitives/Card';
import { TransactionTable, FinancialTable } from '@/components/templates/TablePresets';
import { StatusBadge as StatusBadge } from '@/design/primitives/Badge';
import MeasureField from '@/design/primitives/field/MeasureField';
import NumberField from '@/design/primitives/field/NumberField';
import UnitSelect from '@/design/primitives/field/UnitSelect';
import { DataTable, TR, TD } from '@/design/primitives/Table';
import { TextField, Textarea, Checkbox } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import DateTimePicker from '@/design/primitives/field/DateTimePicker';
import { CountText, MoneyAmount } from '@/design/primitives/Text';
import PurchaseOrderInvoice from '@/components/purchases/PurchaseOrderInvoice';
import { useToast } from '@/design/primitives/feedback/Toast';
import { useIdempotencyKey } from '@/lib/use-idempotency-key';
import { moduleCssVars } from '@/config/sections';
import { PURCHASES_COLORS } from '@/design/purchases-palette';
import type { SectionId } from '@/config/sections';
import { formatNumber, formatDate, formatDateTime } from '@/lib/utils';
import { add, dec, gt, mul, percentOf, sub, toFixed, toNumber } from '@/lib/decimal';
import { useAllUnits } from '@/lib/units';
import {
  type AccountData,
  type AccountMovement,
  type GrnRow,
  type ItemRow,
  type OrderLineDraft,
  type PoDetail,
  type PoLine,
  type PoRow,
  type PurchasesTab,
  type ReceiveLineDraft,
  type SummaryRow,
  type SupplierRow,
} from './PurchasesView.types';
import { PAYMENT_METHODS, PO_STATUSES } from './PurchasesView.constants';
import { WarehouseSelect, useWarehouseOptions } from './warehouse-select';
import { CardShell } from '@/design/primitives/Card';
import { FormProgress } from '@/design/system/FormPage';

/* ============================================================
   الأنواع والثوابت → PurchasesView.types.ts / PurchasesView.constants.ts
   (تبقى الأنواع مُعادة تصديرها هنا لأن بقية المشروع يستوردها من هذا المسار)
   الألوان تبقى هنا لأن الملف ضمن ميزانية الأنماط القديمة في eslint.
   ============================================================ */

const MAIN_COLOR = PURCHASES_COLORS.sky600;
const LIGHT_COLOR = PURCHASES_COLORS.sky50;

export type { PurchasesTab } from './PurchasesView.types';

function displayName(name: unknown): string {
  if (!name) return 'بدون اسم';
  if (typeof name === 'string') return name;
  if (typeof name === 'object') {
    const n = name as { ar?: string; en?: string };
    return n.ar || n.en || 'بدون اسم';
  }
  return 'بدون اسم';
}

function poStatusLabel(s: string): string {
  return (
    { draft: 'مسودة', approved: 'معتمد', partial: 'مستلم جزئياً', received: 'مستلم بالكامل', cancelled: 'ملغي' } as Record<string, string>
  )[s] ?? s;
}

function poStatusTone(s: string): 'neutral' | 'green' | 'amber' | 'red' {
  if (s === 'approved') return 'green';
  if (s === 'partial') return 'amber';
  if (s === 'received') return 'green';
  if (s === 'cancelled') return 'red';
  return 'neutral';
}

function itemTypeLabel(t: string): string {
  if (t === 'raw_material') return 'مادة خام';
  if (t === 'packaging') return 'تعبئة / ملصق';
  if (t === 'product') return 'منتج جاهز';
  return t;
}

function itemTypeTone(t: string): 'blue' | 'indigo' {
  if (t === 'raw_material') return 'blue';
  if (t === 'packaging') return 'indigo';
  return 'blue';
}

function paymentMethodLabel(m: string): string {
  return PAYMENT_METHODS.find((p) => p.value === m)?.label ?? m;
}

/**
 * حساب مجاميع أمر الشراء — التسوية إما ضريبة (زيادة) أو خصم على صافي الأمر،
 * كمبلغ ثابت أو نسبة. يستخدم `@/lib/decimal` نفسه الذي يستخدمه الخادم.
 */
function computeOrderTotals(
  lines: OrderLineDraft[],
  adjustRaw: string,
  adjustMode: 'amount' | 'rate',
  adjustType: 'tax' | 'discount',
) {
  let subtotal = 0n;
  for (const l of lines) {
    if (!l.itemRef) continue;
    const qty = dec(l.quantity);
    if (!gt(qty, 0)) continue;
    const price = dec(l.unitPrice);
    subtotal = add(subtotal, mul(qty, price));
  }
  const discount = 0n; // خصم مستوى الأمر أُلغي
  const net = sub(subtotal, discount);
  const adj = dec(adjustRaw);
  const effectiveAdj = adjustMode === 'rate' ? percentOf(net, adj) : adj;
  const signedAdj = adjustType === 'discount' ? sub(0n, effectiveAdj) : effectiveAdj;
  return { subtotal, net, discount, effectiveTax: signedAdj, total: add(net, signedAdj) };
}

function remaining(quantity: string, received: string): number {
  return Math.max(0, (parseFloat(quantity) || 0) - (parseFloat(received) || 0));
}

const newOrderLine = (): OrderLineDraft => ({
  key: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  itemRef: '',
  quantity: '',
  unitPrice: '',
  unitId: '',
  unitLabel: '',
});

/* ============================================================
   المكوّن
   ============================================================ */

/** dd/mm/yyyy ↔ ISO لواجهة العربية المحايدة للمتصفح */
function toIsoDate(v: string): string | null {
  const s = String(v || '').trim();
  if (!s) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s; // ISO بالفعل
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s)) return s.slice(0, 16); // ISO مع وقت — يُرسل كما هو
  const m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
  if (!m) return null;
  const day = Number(m[1]), month = Number(m[2]), year = Number(m[3]);
  if (month < 1 || month> 12 || day < 1 || day> 31 || year < 1900 || year> 2100) return null;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** «الآن» كـISO محلي (yyyy-mm-ddTHH:MM) مع إزاحة اختيارية — لملء الوقت تلقائيًا وأزرار الاستلام السريع */
function isoLocal({ days = 0, months = 0, years = 0 }: { days?: number; months?: number; years?: number } = {}): string {
  const n = new Date();
  if (years) n.setFullYear(n.getFullYear() + years);
  if (months) n.setMonth(n.getMonth() + months);
  if (days) n.setDate(n.getDate() + days);
  const p = (v: number) => String(v).padStart(2, '0');
  return `${n.getFullYear()}-${p(n.getMonth() + 1)}-${p(n.getDate())}T${p(n.getHours())}:${p(n.getMinutes())}`;
}

export default function PurchasesView({
  sectionId,
  defaultTab = 'orders',
  initialCreate = false,
}: {
  sectionId?: SectionId;
  defaultTab?: PurchasesTab;
  initialCreate?: boolean;
}) {
  const toast = useToast();
  const { units: settingsUnits } = useAllUnits();
  const [tab, setTab] = useState<PurchasesTab>(defaultTab);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [supplierFilter, setSupplierFilter] = useState('');
  const [showStats, setShowStats] = useState(false);

  const [orders, setOrders] = useState<PoRow[]>([]);
  const [receipts, setReceipts] = useState<GrnRow[]>([]);
  const [summary, setSummary] = useState<SummaryRow[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierRow[]>([]);
  const [materials, setMaterials] = useState<ItemRow[]>([]);
  const [packagings, setPackagings] = useState<ItemRow[]>([]);
  const [products, setProducts] = useState<ItemRow[]>([]);

  const qs = sectionId ? `?section=${sectionId}` : '';

  /* ---------- جلب القوائم ---------- */
  const loadAll = useCallback(() => {
    return Promise.all([
      fetch(`/api/purchase-orders${qs}`, { cache: 'no-store' }).then((x) => (x.ok ? x.json() : null)).catch(() => null),
      fetch(`/api/goods-receipts${qs}`, { cache: 'no-store' }).then((x) => (x.ok ? x.json() : null)).catch(() => null),
      fetch(`/api/purchases/summary${qs}`, { cache: 'no-store' }).then((x) => (x.ok ? x.json() : null)).catch(() => null),
      fetch(`/api/suppliers${qs}`, { cache: 'no-store' }).then((x) => (x.ok ? x.json() : null)).catch(() => null),
      fetch(`/api/raw-materials${qs}`, { cache: 'no-store' }).then((x) => (x.ok ? x.json() : null)).catch(() => null),
      fetch('/api/packaging', { cache: 'no-store' }).then((x) => (x.ok ? x.json() : null)).catch(() => null),
      fetch(`/api/products${qs}`, { cache: 'no-store' }).then((x) => (x.ok ? x.json() : null)).catch(() => null),
    ]).then(([o, r, s, sup, mat, pkg, prod]) => {
      setOrders((o?.data as PoRow[]) || []);
      setReceipts((r?.data as GrnRow[]) || []);
      setSummary((s?.data as SummaryRow[]) || []);
      setSuppliers((sup?.data as SupplierRow[]) || []);
      setMaterials((mat?.data as ItemRow[]) || []);
      setPackagings((pkg?.data as ItemRow[]) || []);
      setProducts((prod?.data as ItemRow[]) || []);
      setLoading(false);
    });
  }, [qs]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const supplierNameById = useMemo(() => {
    const m = new Map<string, string>();
    for (const s of suppliers) m.set(s.id, displayName(s.name));
    return m;
  }, [suppliers]);

  const unitLabelFor = useCallback((item?: ItemRow | null) => {
    if (!item) return '';
    const sym = typeof item.unitSymbol === 'string' ? item.unitSymbol : '';
    if (sym) return sym;
    const un = item.unitName as { ar?: string; en?: string } | string | undefined;
    if (typeof un === 'string') return un;
    if (un && typeof un === 'object') return un.ar || un.en || '';
    return '';
  }, []);

  const itemMeta = useMemo(() => {
    const byRef = new Map<string, { item: ItemRow; type: 'raw_material' | 'packaging' | 'product'; label: string }>();
    const add = (item: ItemRow, type: 'raw_material' | 'packaging' | 'product') => {
      const ref = `${type}:${item.id}`;
      const unit = unitLabelFor(item);
      const size = type === 'packaging'
        ? [item.capacity != null && item.capacity !== '' ? String(item.capacity) : '', item.capacityUnitSymbol || ''].filter(Boolean).join(' ')
        : (type === 'product' && item.packageSize != null && item.packageSize !== '' ? String(item.packageSize) : '');
      const kind = type === 'packaging' ? (item.type || item.category || '') : (type === 'product' ? (item.productType || '') : '');
      const extras = [unit ? `وحدة: ${unit}` : '', size ? `حجم: ${size}` : '', kind ? `نوع: ${String(kind)}` : ''].filter(Boolean).join(' • ');
      const base = `${displayName(item.name)} — ${itemTypeLabel(type)}`;
      byRef.set(ref, { item, type, label: extras ? `${base} (${extras})` : base });
    };
    materials.forEach((m) => add(m, 'raw_material'));
    packagings.forEach((p) => add(p, 'packaging'));
    products.forEach((p) => add(p, 'product'));
    return byRef;
  }, [materials, packagings, products, unitLabelFor]);

  const supplierOptions = useMemo(
    () => suppliers.map((s) => ({ value: s.id, label: displayName(s.name) })),
    [suppliers]
  );

  /* ---------- الإحصائيات ---------- */
  const totals = useMemo(() => {
    let received = 0;
    let paid = 0;
    let outstanding = 0;
    for (const s of summary) {
      received += parseFloat(s.totalReceived) || 0;
      paid += parseFloat(s.totalPaid) || 0;
      outstanding += parseFloat(s.balance) || 0;
    }
    return { received, paid, outstanding, suppliers: summary.length };
  }, [summary]);

  /* ============================================================
     إنشاء أمر شراء
     ============================================================ */

  const [orderOpen, setOrderOpen] = useState(false);
  const [orderSaving, setOrderSaving] = useState(false);
  const [orderSupplier, setOrderSupplier] = useState('');
  const [orderDate, setOrderDate] = useState('');
  const [orderExpected, setOrderExpected] = useState('');
  const [orderTax, setOrderTax] = useState('');
  const [orderTaxMode, setOrderTaxMode] = useState<'amount' | 'rate'>('amount');
  const [orderTaxType, setOrderTaxType] = useState<'tax' | 'discount'>('tax');
  const [orderNotes, setOrderNotes] = useState('');
  const [orderLines, setOrderLines] = useState<OrderLineDraft[]>([newOrderLine()]);
  /** أخطاء التحقق المرئي — تُمسح بمجرد تعديل الحقل المقابل */
  const [orderErrors, setOrderErrors] = useState<{ supplier?: string; date?: string; expected?: string; line?: string }>({});
  const clearOrderError = (key: 'supplier' | 'date' | 'expected' | 'line') =>
    setOrderErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  /** رقم الأمر بعد نجاح الحفظ — تبقى النافذة مفتوحة للعرض بدل الإغلاق الفوري */
  const [orderPoNumber, setOrderPoNumber] = useState<string | null>(null);
  const [orderPoId, setOrderPoId] = useState<string | null>(null);
  /** الرقم المكتوب يدويًا — فارغ = ترقيم تلقائي */
  const [orderPoInput, setOrderPoInput] = useState('');
  const [orderItemTypeFilter, setOrderItemTypeFilter] = useState<'all' | 'raw_material' | 'packaging' | 'product'>('all');

  const itemOptions = useMemo(() => {
    const selected = new Set(orderLines.map((l) => l.itemRef).filter(Boolean));
    return Array.from(itemMeta.entries())
      .filter(([value, meta]) => (orderItemTypeFilter === 'all' || meta.type === orderItemTypeFilter) || selected.has(value))
      .map(([value, meta]) => ({ value, label: meta.label }));
  }, [itemMeta, orderItemTypeFilter, orderLines]);

  const resetOrderForm = () => {
    setOrderSupplier('');
    setOrderDate(isoLocal());
    setOrderExpected('');
    setOrderTax('');
    setOrderTaxMode('amount');
    setOrderTaxType('tax');
    setOrderNotes('');
    setOrderLines([newOrderLine()]);
    setOrderErrors({});
    setOrderPoNumber(null);
    setOrderPoId(null);
    setOrderPoInput('');
    setOrderItemTypeFilter('all');
  };

  // فتح نافذة الإنشاء تلقائياً لمسار «أمر شراء جديد» بعد التركيب على المتصفح
  // فقط — تفادياً لتعارض الترطيب (hydration) مع التصيير على الخادم.
  useEffect(() => {
    if (!initialCreate) return;
    const t = window.setTimeout(() => {
      resetOrderForm();
      setOrderOpen(true);
    }, 0);
    return () => window.clearTimeout(t);
  }, [initialCreate]);

  const openNewOrder = () => {
    resetOrderForm();
    setOrderOpen(true);
  };

  /** إغلاق نافذة الأمر — لو اتحفظ الأمر بنصفّر الفورم عشان المرة الجاية تبدأ نضيفة */
  const closeOrderModal = () => {
    setOrderOpen(false);
    if (orderPoNumber) resetOrderForm();
  };

  const printOrder = () => {
    if (orderPoId) setInvoicePoId(orderPoId);
  };

  const updateOrderLine = (key: string, patch: Partial<OrderLineDraft>) => {
    setOrderLines((lines) => lines.map((l) => {
      if (l.key !== key) return l;
      const next = { ...l, ...patch };
      if (patch.itemRef !== undefined && patch.itemRef !== l.itemRef) {
        const meta = itemMeta.get(patch.itemRef);
        if (meta) {
          next.unitId = meta.item.unitId || '';
          next.unitLabel = unitLabelFor(meta.item);
        } else {
          next.unitId = '';
          next.unitLabel = '';
        }
      }
      return next;
    }));
    clearOrderError('line');
  };

  const addOrderLine = () => { setOrderLines((lines) => [...lines, newOrderLine()]); clearOrderError('line'); };
  const removeOrderLine = (key: string) => { setOrderLines((lines) => (lines.length <= 1 ? lines : lines.filter((l) => l.key !== key))); clearOrderError('line'); };

  const orderPreview = useMemo(
    () => computeOrderTotals(orderLines, orderTax, orderTaxMode, orderTaxType),
    [orderLines, orderTax, orderTaxMode, orderTaxType],
  );
  /* تفصيل الإجمالي الصافي: مجموع البنود ± التسوية = الصافي */
  const orderAdjustmentSign = orderPreview.effectiveTax < 0n ? '−' : '+';
  const orderAdjustmentAbs = toNumber(
    orderPreview.effectiveTax < 0n ? sub(0n, orderPreview.effectiveTax) : orderPreview.effectiveTax,
  );
  const orderAdjustmentLabel = orderTaxType === 'discount' ? 'خصم' : 'ضريبة';

  /* نسبة اكتمال أمر الشراء: المورد + تاريخ الأمر + بند واحد صالح */
  const orderProgress = useMemo(() => {
    const hasSupplier = !!orderSupplier;
    const hasDate = !!toIsoDate(orderDate);
    const hasLine = orderLines.some((l) => l.itemRef && (parseFloat(l.quantity) || 0)> 0);
    return [hasSupplier, hasDate, hasLine].filter(Boolean).length;
  }, [orderSupplier, orderDate, orderLines]);

  const saveOrder = async () => {
    const _orderDate = toIsoDate(orderDate);
    const _orderExpected = toIsoDate(orderExpected);
    const validLines = orderLines
      .filter((l) => l.itemRef && (parseFloat(l.quantity) || 0)> 0)
      .map((l) => {
        const [itemType, itemId] = l.itemRef.split(':');
        return {
          itemType,
          itemId,
          unitId: l.unitId || undefined,
          quantity: l.quantity,
          unitPrice: l.unitPrice || '0',
          discountAmount: '0',
        };
      });

    /* تحقق مرئي أولاً — أخطاء تظهر داخل النافذة بدل ما تمر على toast بس */
    const problems: { supplier?: string; date?: string; expected?: string; line?: string } = {};
    if (!orderSupplier) problems.supplier = 'اختر المورد';
    if (validLines.length === 0) problems.line = 'أضف بنداً واحداً على الأقل بكمية أكبر من صفر';
    if (!orderDate.trim()) problems.date = 'تاريخ الأمر مطلوب';
    else if (!_orderDate) problems.date = 'اكتبه بصيغة dd/mm/yyyy مثل 11/11/2026';
    if (orderExpected.trim() && !_orderExpected) problems.expected = 'اكتبه بصيغة dd/mm/yyyy مثل 11/11/2026';

    if (Object.keys(problems).length> 0) {
      setOrderErrors(problems);
      if (problems.supplier) toast.error('خطأ', problems.supplier);
      else if (problems.line) toast.error('خطأ', problems.line);
      else if (problems.date) toast.warning('تاريخ الأمر غير واضح', problems.date);
      else if (problems.expected) toast.warning('التاريخ المتوقع غير واضح', problems.expected);
      return;
    }
    setOrderErrors({});
    const previewTotals = computeOrderTotals(orderLines, orderTax, orderTaxMode, orderTaxType);

    setOrderSaving(true);
    try {
      const { effectiveTax } = previewTotals;
      const res = await fetch('/api/purchase-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          supplierId: orderSupplier,
          section: sectionId ?? null,
          orderDate: _orderDate,
          expectedDate: _orderExpected,
          discountAmount: toFixed(previewTotals.discount, 2),
          taxAmount: toFixed(effectiveTax, 2),
          notes: orderNotes.trim() || null,
          poNumber: orderPoInput.trim() || null,
          lines: validLines,
        }),
      }).then((r) => r.json().catch(() => null));
      if (res?.success) {
        toast.success('تم', `تم إنشاء أمر الشراء ${res.data?.poNumber ?? ''}`);
        setOrderPoId(res.data?.id ?? null);
        setOrderPoNumber(res.data?.poNumber ?? 'محفوظ');
        loadAll();
      } else {
        toast.error('فشل', res?.error || 'تعذر إنشاء أمر الشراء');
      }
    } finally {
      setOrderSaving(false);
    }
  };

  const approveOrder = async (po: PoRow) => {
    const res = await fetch(`/api/purchase-orders/${po.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'approve' }),
    }).then((r) => r.json().catch(() => null));
    if (res?.success) {
      toast.success('تم', 'تم اعتماد أمر الشراء');
      loadAll();
    } else {
      toast.error('فشل', res?.error || 'تعذر اعتماد أمر الشراء');
    }
  };

  const cancelOrder = async (po: PoRow) => {
    if (!confirm(`إلغاء أمر الشراء ${po.poNumber}؟`)) return;
    const res = await fetch(`/api/purchase-orders/${po.id}`, { method: 'DELETE' }).then((r) => r.json().catch(() => null));
    if (res?.success) {
      toast.success('تم', 'تم إلغاء أمر الشراء');
      loadAll();
    } else {
      toast.error('فشل', res?.error || 'تعذر إلغاء أمر الشراء');
    }
  };

  /* ============================================================
     الاستلام
     ============================================================ */

  const warehouseOptions = useWarehouseOptions(sectionId ?? undefined);
  const [receiveOpen, setReceiveOpen] = useState(false);
  const [receiveSaving, setReceiveSaving] = useState(false);
  const [receivePoId, setReceivePoId] = useState('');
  const [receiveSupplier, setReceiveSupplier] = useState('');
  const [receiveDate, setReceiveDate] = useState('');
  const [receiveCredit, setReceiveCredit] = useState(true);
  const [receiveNotes, setReceiveNotes] = useState('');
  const [receiveWarehouse, setReceiveWarehouse] = useState('');
  const [receiveLines, setReceiveLines] = useState<ReceiveLineDraft[]>([]);

  const receivableOrderOptions = useMemo(
    () =>
      orders
        .filter((o) => o.status === 'approved' || o.status === 'partial')
        .map((o) => ({ value: o.id, label: `${o.poNumber} — ${o.supplierName}` })),
    [orders]
  );

  const openReceive = (po?: PoRow) => {
    setReceivePoId(po?.id ?? '');
    setReceiveSupplier(po?.supplierId ?? '');
    setReceiveDate('');
    setReceiveCredit(true);
    setReceiveNotes('');
    setReceiveLines([]);
    setReceiveOpen(true);
    if (po) void loadReceiveFromPo(po.id);
  };

  const loadReceiveFromPo = async (poId: string) => {
    if (!poId) {
      setReceiveLines([]);
      return;
    }
    const res = await fetch(`/api/purchase-orders/${poId}`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null));
    const detail = res?.data as PoDetail | undefined;
    if (!detail) {
      setReceiveLines([]);
      return;
    }
    setReceiveSupplier(detail.supplierId);
    setReceiveLines(
      detail.lines
        .filter((l) => remaining(l.quantity, l.receivedQuantity)> 0)
        .map((l) => {
          const rem = remaining(l.quantity, l.receivedQuantity);
          return {
            key: `${l.id}-${Math.random().toString(36).slice(2, 6)}`,
            poLineId: l.id,
            itemType: l.itemType,
            itemId: l.itemId,
            name: l.itemName,
            orderedRemaining: String(rem),
            quantity: String(rem),
            unitPrice: l.unitPrice,
            batchNumber: '',
            expiryDate: '',
          };
        })
    );
  };

  const onReceivePoChange = (poId: string) => {
    setReceivePoId(poId);
    if (poId) {
      void loadReceiveFromPo(poId);
    } else {
      setReceiveSupplier('');
      setReceiveLines([]);
    }
  };

  const addManualReceiveLine = () => {
    setReceiveLines((lines) => [
      ...lines,
      {
        key: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        poLineId: null,
        itemType: 'raw_material',
        itemId: '',
        name: '',
        orderedRemaining: '',
        quantity: '',
        unitPrice: '',
        batchNumber: '',
        expiryDate: '',
      },
    ]);
  };

  const updateReceiveLine = (key: string, patch: Partial<ReceiveLineDraft>) => {
    setReceiveLines((lines) => lines.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  };

  const removeReceiveLine = (key: string) => setReceiveLines((lines) => lines.filter((l) => l.key !== key));

  /* نسبة اكتمال الاستلام: المورد/أمر الشراء + تاريخ الاستلام + بند واحد صالح */
  const receiveProgress = useMemo(() => {
    const hasTarget = !!receivePoId || !!receiveSupplier;
    const hasDate = !!toIsoDate(receiveDate);
    const hasLine = receiveLines.some((l) => l.itemId && (parseFloat(l.quantity) || 0)> 0);
    return [hasTarget, hasDate, hasLine].filter(Boolean).length;
  }, [receivePoId, receiveSupplier, receiveDate, receiveLines]);

  const saveReceive = async () => {
    if (!receivePoId && !receiveSupplier) {
      toast.error('خطأ', 'اختر أمر الشراء أو المورد');
      return;
    }
    const lines = receiveLines
      .filter((l) => l.itemId && (parseFloat(l.quantity) || 0)> 0)
      .map((l) => ({
        poLineId: l.poLineId,
        itemType: l.itemType,
        itemId: l.itemId,
        quantity: l.quantity,
        unitPrice: l.unitPrice || '0',
        batchNumber: l.batchNumber.trim() || null,
        expiryDate: l.expiryDate.trim() ? toIsoDate(l.expiryDate) : null,
      }));
    if (lines.length === 0) {
      toast.error('خطأ', 'أضف بند استلام واحداً على الأقل بكمية أكبر من صفر');
      return;
    }
    if (receiveLines.some((l) => l.expiryDate.trim() && !toIsoDate(l.expiryDate))) {
      toast.warning('تاريخ انتهاء التشغيلة غير واضح', 'اكتبه بصيغة dd/mm/yyyy');
      return;
    }
    const _receiveDate = toIsoDate(receiveDate);
    if (receiveDate.trim() && !_receiveDate) {
      toast.warning('تاريخ الاستلام غير واضح', 'اكتبه بصيغة dd/mm/yyyy مثل 11/11/2026');
      return;
    }
    setReceiveSaving(true);
    try {
      const res = await fetch('/api/goods-receipts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          poId: receivePoId || null,
          supplierId: receivePoId ? undefined : receiveSupplier,
          section: sectionId ?? null,
          receiptDate: _receiveDate,
          isCredit: receiveCredit,
          warehouseId: receiveWarehouse || null,
          notes: receiveNotes.trim() || null,
          lines,
        }),
      }).then((r) => r.json().catch(() => null));
      if (res?.success) {
        toast.success('تم', `تم تسجيل الاستلام ${res.data?.grnNumber ?? ''} وتحديث المخزون`);
        setReceiveOpen(false);
        loadAll();
      } else {
        toast.error('فشل', res?.error || 'تعذر تسجيل الاستلام');
      }
    } finally {
      setReceiveSaving(false);
    }
  };

  /* ============================================================
     حسابات الموردين
     ============================================================ */

  const [accountSupplierId, setAccountSupplierId] = useState('');
  const [account, setAccount] = useState<AccountData | null>(null);
  const [accountLoading, setAccountLoading] = useState(false);

  const loadAccount = useCallback(async (id: string) => {
    if (!id) {
      setAccount(null);
      return;
    }
    setAccountLoading(true);
    const res = await fetch(`/api/suppliers/${id}/account`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null));
    setAccount((res?.data as AccountData) || null);
    setAccountLoading(false);
  }, []);

  /** تغيير المورد المحدد — نجلب الحساب من المعالج (لا داخل effect) تفادياً للـ setState المتزامن. */
  const onAccountSupplierChange = (id: string) => {
    setAccountSupplierId(id);
    void loadAccount(id);
  };

  const [payOpen, setPayOpen] = useState(false);
  const [paySaving, setPaySaving] = useState(false);
  /** فاتورة أمر الشراء داخل نفس الصفحة */
  const [invoicePoId, setInvoicePoId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('cash');
  const [payDate, setPayDate] = useState('');
  const [payRef, setPayRef] = useState('');
  const [payNotes, setPayNotes] = useState('');
  // D1: مفتاح ثابت لدفعة المورد الحالية؛ مفتاح جديد عند فتح نافذة دفع جديدة
  const payKey = useIdempotencyKey();

  const openPay = () => {
    setPayAmount('');
    setPayMethod('cash');
    setPayDate('');
    setPayRef('');
    setPayNotes('');
    payKey.resetKey();
    setPayOpen(true);
  };

  const savePayment = async () => {
    if (!accountSupplierId) {
      toast.error('خطأ', 'اختر المورد أولاً');
      return;
    }
    if ((parseFloat(payAmount) || 0) <= 0) {
      toast.error('خطأ', 'أدخل مبلغ دفعة أكبر من صفر');
      return;
    }
    const _payDate = toIsoDate(payDate);
    if (payDate.trim() && !_payDate) {
      toast.warning('تاريخ الدفعة غير واضح', 'اكتبه بصيغة dd/mm/yyyy مثل 11/11/2026');
      return;
    }
    setPaySaving(true);
    try {
      const res = await fetch(`/api/suppliers/${accountSupplierId}/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: payAmount,
          paymentMethod: payMethod,
          paymentDate: _payDate,
          referenceNumber: payRef.trim() || null,
          notes: payNotes.trim() || null,
          idempotencyKey: payKey.getKey(),
        }),
      }).then((r) => r.json().catch(() => null));
      if (res?.duplicated) {
        payKey.resetKey();
        toast.info('الدفعة مسجلة بالفعل', 'تم تسجيل هذه الدفعة سابقًا — لا حاجة لإعادة الإرسال');
        setPayOpen(false);
        loadAccount(accountSupplierId);
        loadAll();
      } else if (res?.success) {
        payKey.resetKey();
        toast.success('تم', 'تم تسجيل الدفعة');
        setPayOpen(false);
        loadAccount(accountSupplierId);
        loadAll();
      } else {
        toast.error('فشل', res?.error || 'تعذر تسجيل الدفعة');
      }
    } finally {
      setPaySaving(false);
    }
  };

  /* ============================================================
     الفلترة والأعمدة
     ============================================================ */

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (statusFilter && o.status !== statusFilter) return false;
      if (supplierFilter && o.supplierId !== supplierFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return o.poNumber.toLowerCase().includes(q) || o.supplierName.toLowerCase().includes(q);
    });
  }, [orders, statusFilter, supplierFilter, search]);

  const filteredReceipts = useMemo(() => {
    return receipts.filter((r) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return r.grnNumber.toLowerCase().includes(q) || r.supplierName.toLowerCase().includes(q);
    });
  }, [receipts, search]);

  const orderColumns = [
    { key: 'number', header: 'رقم الأمر', align: 'start', render: (o: PoRow) => <span className="font-mono font-bold rm-code">{o.poNumber}</span> },
    { key: 'supplier', header: 'المورد', align: 'start', render: (o: PoRow) => <span className="font-medium">{o.supplierName}</span> },
    { key: 'date', header: 'التاريخ والوقت', render: (o: PoRow) => <span className="text-sm whitespace-nowrap">{formatDateTime(o.orderDate)}</span> },
    { key: 'total', header: 'الإجمالي', render: (o: PoRow) => <span className="font-bold whitespace-nowrap"><MoneyAmount plain value={parseFloat(o.total) || 0} /></span> },
    { key: 'status', header: 'الحالة', render: (o: PoRow) => <StatusBadge label={poStatusLabel(o.status)} tone={poStatusTone(o.status)} /> },
    {
      key: 'actions',
      header: 'إجراءات',
      className: 'rm-col-actions',
      render: (o: PoRow) => (
        <div className="flex flex-wrap justify-center gap-1.5">
          <Button variant="row"
            bare
            type="button"
            className="pc-action-invoice"
            onClick={() => setInvoicePoId(o.id)}
            title="عرض فاتورة أمر الشراء"
>
            <FileText size={17} />
            <span>الفاتورة</span>
          </Button>
          {o.status === 'draft' && (
            <Button variant="row"
              bare
              type="button"
              className="pc-action-approve"
              onClick={() => approveOrder(o)}
              title="اعتماد"
>
              <CheckCircle2 size={17} />
              <span>اعتماد</span>
            </Button>
          )}
          {(o.status === 'approved' || o.status === 'partial') && (
            <Button variant="row"
              bare
              type="button"
              className="pc-action-receive"
              onClick={() => openReceive(o)}
              title="استلام"
>
              <Truck size={17} />
              <span>استلام</span>
            </Button>
          )}
          {(o.status === 'draft' || o.status === 'approved') && (
            <Button variant="row"
              bare
              type="button"
              className="pc-action-cancel"
              onClick={() => cancelOrder(o)}
              title="إلغاء"
>
              <XCircle size={17} />
              <span>إلغاء</span>
            </Button>
          )}
        </div>
      ),
    },
  ];

  const receiptColumns = [
    { key: 'number', header: 'رقم الإذن', align: 'start', render: (r: GrnRow) => <span className="font-mono font-bold rm-code">{r.grnNumber}</span> },
    { key: 'supplier', header: 'المورد', align: 'start', render: (r: GrnRow) => <span className="font-medium">{r.supplierName}</span> },
    { key: 'date', header: 'التاريخ والوقت', render: (r: GrnRow) => <span className="text-sm whitespace-nowrap">{formatDateTime(r.receiptDate)}</span> },
    { key: 'total', header: 'الإجمالي', render: (r: GrnRow) => <span className="font-bold whitespace-nowrap"><MoneyAmount plain value={parseFloat(r.total) || 0} /></span> },
    { key: 'credit', header: 'الدفع', render: (r: GrnRow) => <StatusBadge label={r.isCredit ? 'آجل' : 'نقدي'} tone={r.isCredit ? 'amber' : 'green'} /> },
    { key: 'status', header: 'الحالة', render: (r: GrnRow) => <StatusBadge label={r.status === 'posted' ? 'مُرحّل' : r.status} tone={r.status === 'posted' ? 'green' : 'red'} /> },
  ];

  const movementColumns = [
    { key: 'date', header: 'التاريخ', render: (m: AccountMovement) => <span className="text-sm whitespace-nowrap">{formatDate(m.createdAt)}</span> },
    {
      key: 'type',
      header: 'النوع',
      render: (m: AccountMovement) => (
        <StatusBadge label={m.movementType === 'credit' ? 'استحقاق' : 'سداد'} tone={m.movementType === 'credit' ? 'amber' : 'green'} />
      ),
    },
    { key: 'amount', header: 'المبلغ', render: (m: AccountMovement) => <span className="font-bold whitespace-nowrap"><MoneyAmount plain value={parseFloat(m.amount) || 0} /></span> },
    { key: 'balance', header: 'الرصيد بعد', render: (m: AccountMovement) => <span className="whitespace-nowrap"><MoneyAmount plain value={parseFloat(m.balanceAfter) || 0} /></span> },
    { key: 'desc', header: 'البيان', align: 'start', render: (m: AccountMovement) => <span className="text-sm text-[var(--text-secondary)]">{m.description || '—'}</span> },
  ];

  const summaryColumns = [
    { key: 'supplier', header: 'المورد', align: 'start', render: (s: SummaryRow) => <span className="font-medium">{s.supplierName}</span> },
    { key: 'received', header: 'إجمالي المشتريات', render: (s: SummaryRow) => <span className="whitespace-nowrap"><MoneyAmount plain value={parseFloat(s.totalReceived) || 0} /></span> },
    { key: 'paid', header: 'إجمالي المدفوع', render: (s: SummaryRow) => <span className="whitespace-nowrap"><MoneyAmount plain value={parseFloat(s.totalPaid) || 0} /></span> },
    { key: 'balance', header: 'الرصيد المستحق', render: (s: SummaryRow) => <span className="font-bold whitespace-nowrap"><MoneyAmount plain value={parseFloat(s.balance) || 0} /></span> },
    { key: 'orders', header: 'عدد الأوامر', render: (s: SummaryRow) => <span className="num-text">{formatNumber(s.ordersCount, 0)}</span> },
  ];

  /* ============================================================
     الترويسة
     ============================================================ */

  const primaryLabel =
    tab === 'orders' ? 'أمر شراء جديد' : tab === 'receipts' ? 'استلام جديد' : undefined;
  const onPrimary = tab === 'orders' ? openNewOrder : tab === 'receipts' ? () => openReceive() : undefined;

  const tabs: Array<{ key: PurchasesTab; label: string; icon: React.ReactNode }> = [
    { key: 'orders', label: 'أوامر الشراء', icon: <List size={18} /> },
    { key: 'receipts', label: 'أذون الاستلام', icon: <Truck size={18} /> },
    { key: 'accounts', label: 'حسابات الموردين', icon: <CreditCard size={18} /> },
    { key: 'report', label: 'تقرير المشتريات', icon: <BarChart3 size={18} /> },
  ];

  return (
    <div data-section="purchases" style={moduleCssVars('purchases')}>
      <SectionHeaderBar
        title="المشتريات"
        subtitle="أوامر الشراء والاستلام وحسابات الموردين"
        icon={ShoppingCart}
        color={MAIN_COLOR}
        colorLight={LIGHT_COLOR}
        search={{ value: search, onChange: setSearch }}
        searchPlaceholder="البحث بالرقم أو المورد..."
        hideSearch={tab === 'accounts' || tab === 'report'}
        filtersOpen={filterOpen}
        onToggleFilters={() => setFilterOpen((v) => !v)}
        hideFilter={tab !== 'orders'}
        hideSelect
        hideImportExport
        statsActive={showStats}
        onToggleStats={() => setShowStats((v) => !v)}
        primary={primaryLabel}
        primaryOnClick={onPrimary}
      />

      {/* التبويبات — نفس شكل تبويبات الفورم (البيانات الأساسية/التفاصيل/...) */}
            <PageTabs tabs={tabs} active={tab} onChange={(k) => setTab(k as PurchasesTab)} />

      {/* الإحصائيات */}
      {showStats && (
        <StatRow>
          <StatCard label="إجمالي المشتريات" value={<MoneyAmount plain value={totals.received} />} icon={<Package size={20} />} color={PURCHASES_COLORS.sky600} colorLight={PURCHASES_COLORS.sky400} index={0} />
          <StatCard label="إجمالي المدفوع" value={<MoneyAmount plain value={totals.paid} />} icon={<Wallet size={20} />} color={PURCHASES_COLORS.green600} colorLight={PURCHASES_COLORS.green400} index={1} />
          <StatCard label="الرصيد المستحق" value={<MoneyAmount plain value={totals.outstanding} />} icon={<CreditCard size={20} />} color={PURCHASES_COLORS.red600} colorLight={PURCHASES_COLORS.red400} index={2} />
          <StatCard label="عدد الموردين" value={formatNumber(totals.suppliers)} icon={<Truck size={20} />} color={PURCHASES_COLORS.violet600} colorLight={PURCHASES_COLORS.violet400} index={3} />
        </StatRow>
      )}

      {/* فلترة أوامر الشراء */}
      {filterOpen && tab === 'orders' && (
        <CardShell className="mb-6">
          <div className="card-body">
            <div className="flex flex-wrap items-center gap-4">
              <Select
                label="الحالة"
                className="flex-1 min-w-[var(--p-px-180)]"
                value={statusFilter}
                onChange={(v) => setStatusFilter(v)}
                options={PO_STATUSES}
              />
              <Select
                label="المورد"
                className="flex-1 min-w-[var(--p-px-200)]"
                placeholder="الكل"
                searchable
                value={supplierFilter}
                onChange={(v) => setSupplierFilter(v)}
                options={[{ value: '', label: 'الكل' }, ...supplierOptions]}
              />
              <Button variant="secondary"
                bare
                
                onClick={() => {
                  setStatusFilter('');
                  setSupplierFilter('');
                  setSearch('');
                }}
>
                إعادة تعيين
              </Button>
            </div>
          </div>
        </CardShell>
      )}

      {/* ===== أوامر الشراء ===== */}
      {tab === 'orders' && (
        <CardShell className="rm-table-card">
          <TransactionTable
            columns={orderColumns}
            data={filteredOrders}
            keyExtractor={(o) => o.id}
            isLoading={loading}
            emptyMessage="لا توجد أوامر شراء بعد"
            emptyIcon={<ShoppingCart />}
          />
        </CardShell>
      )}

      {/* ===== أذون الاستلام ===== */}
      {tab === 'receipts' && (
        <CardShell className="rm-table-card">
          <TransactionTable
            columns={receiptColumns}
            data={filteredReceipts}
            keyExtractor={(r) => r.id}
            isLoading={loading}
            emptyMessage="لا توجد أذون استلام بعد"
            emptyIcon={<Truck />}
          />
        </CardShell>
      )}

      {/* ===== حسابات الموردين ===== */}
      {tab === 'accounts' && (
        <div className="space-y-4">
          <CardShell>
            <div className="card-body">
              <div className="flex flex-wrap items-center gap-4">
                <Select
                  label="المورد"
                  className="flex-1 min-w-[var(--p-px-220)]"
                  placeholder="اختر المورد"
                  searchable
                  value={accountSupplierId}
                  onChange={onAccountSupplierChange}
                  options={supplierOptions}
                />
                {account && (
                  <Button variant="primary" bare onClick={openPay}>
                    <CreditCard size={16} /> تسجيل دفعة
                  </Button>
                )}
              </div>
            </div>
          </CardShell>

          {!accountSupplierId ? (
            <div className="empty-state">
              <div className="empty-state-icon"><CreditCard /></div>
              <p className="empty-state-title">اختر مورداً لعرض كشف حسابه</p>
            </div>
          ) : accountLoading ? (
            <CardShell><div className="card-body">جارٍ التحميل...</div></CardShell>
          ) : account ? (
            <>
              <StatRow>
                <StatCard label="المورد" value={displayName(account.supplier.name)} icon={<Truck size={20} />} color={PURCHASES_COLORS.warmGray600} colorLight={PURCHASES_COLORS.warmGray400} index={0} />
                <StatCard label="الرصيد المستحق للمورد" value={<MoneyAmount plain value={parseFloat(account.supplier.balance) || 0} />} icon={<CreditCard size={20} />} color={PURCHASES_COLORS.red600} colorLight={PURCHASES_COLORS.red400} index={1} />
                <StatCard label="عدد الحركات" value={formatNumber(account.movements.length)} icon={<FileText size={20} />} color={PURCHASES_COLORS.sky600} colorLight={PURCHASES_COLORS.sky400} index={2} />
                <StatCard label="آخر حركة" value={account.movements.length ? formatDate(account.movements.reduce((a, m) => (m.createdAt > a ? m.createdAt : a), account.movements[0].createdAt)) : '—'} icon={<CalendarClock size={20} />} color={PURCHASES_COLORS.violet600} colorLight={PURCHASES_COLORS.violet400} index={3} />
              </StatRow>

              <CardShell className="rm-table-card">
                <FinancialTable
                  columns={movementColumns}
                  data={account.movements}
                  keyExtractor={(m) => m.id}
                  emptyMessage="لا توجد حركات على حساب هذا المورد"
                  emptyIcon={<FileText />}
                />
              </CardShell>
            </>
          ) : (
            <CardShell><div className="card-body">تعذّر جلب كشف الحساب</div></CardShell>
          )}
        </div>
      )}

      {/* ===== تقرير المشتريات ===== */}
      {tab === 'report' && (
        <CardShell className="rm-table-card">
          <FinancialTable
            columns={summaryColumns}
            data={summary}
            keyExtractor={(s) => s.supplierId}
            isLoading={loading}
            emptyMessage="لا توجد بيانات مشتريات بعد"
            emptyIcon={<BarChart3 />}
          />
        </CardShell>
      )}

      {/* ===== نافذة إنشاء أمر شراء ===== */}
      <Modal
        isOpen={orderOpen}
        onClose={closeOrderModal}
        title="أمر شراء جديد"
        subtitle="المورد والبنود والمواعيد"
        icon={ShoppingCart}
        size="full"
        className="form-tinted purchase-flush-table"
        accent={{ main: MAIN_COLOR, light: PURCHASES_COLORS.sky400, soft: PURCHASES_COLORS.sky200 }}
        footer={
          <>
            <HeaderActionButton
              label={orderPoNumber ? 'تم الحفظ' : orderSaving ? 'جارٍ الحفظ...' : 'حفظ أمر الشراء'}
              icon={orderPoNumber ? <CheckCircle2 size={20} /> : orderSaving ? <span className="loading-spinner w-4 h-4" /> : <Save size={20} />}
              color={MAIN_COLOR}
              colorLight={PURCHASES_COLORS.sky400}
              index={0}
              onClick={saveOrder}
              disabled={orderSaving || !!orderPoNumber}
            />
            <HeaderActionButton
              label={orderPoNumber ? 'إغلاق' : 'إلغاء'}
              icon={<X size={20} />}
              color={PURCHASES_COLORS.red600}
              colorLight={PURCHASES_COLORS.red100}
              index={1}
              onClick={closeOrderModal}
            />
          </>
        }
>
        {/* بانر النجاح — يظهر بعد إنشاء الأمر ويعرض الرقم المحفوظ + طباعة */}
        {orderPoNumber && (
          <div className="po-saved-banner" role="status">
            <span className="po-saved-banner-icon"><CheckCircle2 size={22} strokeWidth={2.4} /></span>
            <span className="po-saved-banner-text">
              تم إنشاء أمر الشراء — رقم:{' '}
              <span className="po-saved-banner-num" dir="ltr">{orderPoNumber}</span>
              <span className="po-saved-banner-note">الفورم للعرض فقط — أي تعديل لن يُحفظ</span>
            </span>
            <Button bare type="button" className="po-saved-print" onClick={printOrder}>
              <FileText size={16} strokeWidth={2.2} /> عرض الفاتورة
            </Button>
          </div>
        )}
        <div className={orderPoNumber ? 'po-form-locked' : undefined}>
        <div className="po-order-grid">
        {/* بيانات الأمر — بطاقة بترويسة بلون الفورم (نظام الفورم الموحّد) */}
        <FormCard
          className="po-area-data"
          title="بيانات الأمر"
          subtitle="المورد ومواعيد التسليم"
          icon={ClipboardList}
          actions={
            <span className="form-head-progress" title="نسبة اكتمال بيانات أمر الشراء">
              اكتمال البيانات {orderProgress}/3
              <span className="fp-bar">
                <span className="fp-fill puv-auto-1" style={{ ['--puv-dyn-1' as string]: `${Math.round((orderProgress / 3) * 100)}%` }} />
              </span>
            </span>
          }
>
          <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
            <Field label={<><FieldIcon><Building2 size={15} /></FieldIcon>المورد</>} required className="md:col-span-3" htmlFor="po-supplier" error={orderErrors.supplier}>
              <Select value={orderSupplier} onChange={(v: string) => { setOrderSupplier(v); clearOrderError('supplier'); }} placeholder="اختر المورد" options={supplierOptions} searchable />
            </Field>
            <Field label={<><FieldIcon><Hash size={15} /></FieldIcon>رقم الأمر</>} htmlFor="po-number" className="md:col-span-3">
              <TextField
                bare
                id="po-number"
                type="text"
                readOnly={!!orderPoNumber}
                tabIndex={orderPoNumber ? -1 : undefined}
                ariaReadOnly={!!orderPoNumber || undefined}
                maxLength={50}
                autoComplete="off"
                spellCheck={false}
                placeholder="اختياري — اكتب رقم الأمر أو اتركه فارغًا"
                value={orderPoNumber ?? orderPoInput}
                onChange={setOrderPoInput}
              />
              {orderPoNumber ? <p className="text-sm mt-1 font-extrabold pc-saved-note">رقم أمر الشراء بعد الحفظ</p> : null}
            </Field>
            <Field label={<><FieldIcon><Calendar size={15} /></FieldIcon>تاريخ الأمر</>} required htmlFor="po-date" error={orderErrors.date} className="md:col-span-3">
              <DateTimePicker id="po-date" mode="datetime" value={orderDate} onChange={(v) => { setOrderDate(v); clearOrderError('date'); }} ariaLabel="تاريخ ووقت أمر الشراء" />
              <span className="po-quick-label">تحديد سريع:</span>
              <div className="po-quick-row po-quick-dates-row" role="group" aria-label="تحديد سريع لتاريخ الأمر">
                <Button bare type="button" className="po-quick-chip" onClick={() => { setOrderDate(isoLocal()); clearOrderError('date'); }}>
                  <CalendarPlus size={13} strokeWidth={2.2} /> اليوم
                </Button>
                <Button bare type="button" className="po-quick-chip" onClick={() => { setOrderDate(isoLocal({ days: 7 })); clearOrderError('date'); }}>
                  <CalendarRange size={13} strokeWidth={2.2} /> بعد أسبوع
                </Button>
                <Button bare type="button" className="po-quick-chip" onClick={() => { setOrderDate(isoLocal({ months: 1 })); clearOrderError('date'); }}>
                  <CalendarDays size={13} strokeWidth={2.2} /> بعد شهر
                </Button>
                <Button bare type="button" className="po-quick-chip" onClick={() => { setOrderDate(isoLocal({ years: 1 })); clearOrderError('date'); }}>
                  <CalendarClock size={13} strokeWidth={2.2} /> بعد سنة
                </Button>
              </div>
            </Field>
            <Field label={<><FieldIcon><CalendarClock size={15} /></FieldIcon>التاريخ والوقت المتوقع</>} htmlFor="po-expected" error={orderErrors.expected} className="md:col-span-3">
              <DateTimePicker id="po-expected" mode="datetime" value={orderExpected} onChange={(v) => { setOrderExpected(v); clearOrderError('expected'); }} ariaLabel="التاريخ والوقت المتوقع للاستلام" />
              <span className="po-quick-label">تحديد سريع:</span>
              <div className="po-quick-row po-quick-dates-row" role="group" aria-label="تحديد سريع لموعد الاستلام المتوقع">
                <Button bare type="button" className="po-quick-chip" onClick={() => { setOrderExpected(isoLocal()); clearOrderError('expected'); }}>
                  <CalendarPlus size={13} strokeWidth={2.2} /> اليوم
                </Button>
                <Button bare type="button" className="po-quick-chip" onClick={() => { setOrderExpected(isoLocal({ days: 7 })); clearOrderError('expected'); }}>
                  <CalendarRange size={13} strokeWidth={2.2} /> بعد أسبوع
                </Button>
                <Button bare type="button" className="po-quick-chip" onClick={() => { setOrderExpected(isoLocal({ months: 1 })); clearOrderError('expected'); }}>
                  <CalendarDays size={13} strokeWidth={2.2} /> بعد شهر
                </Button>
                <Button bare type="button" className="po-quick-chip" onClick={() => { setOrderExpected(isoLocal({ years: 1 })); clearOrderError('expected'); }}>
                  <CalendarClock size={13} strokeWidth={2.2} /> بعد سنة
                </Button>
              </div>
            </Field>
          </div>
        </FormCard>

        {/* بنود الأمر — بطاقة بترويسة + عدّاد + زر إضافة زجاجي */}
        <FormCard
          className="po-area-items"
          title="بنود الأمر"
          subtitle="الأصناف والكميات والأسعار"
          icon={Package}
          actions={
            <div className="flex items-center gap-2">
              <span className="form-head-progress" title="عدد البنود في أمر الشراء"><CountText value={orderLines.length} /> بند</span>
              <Button
                bare
                type="button"
                onClick={addOrderLine}
                className="inline-flex items-center gap-1.5 dsr-control px-3 py-2 text-sm font-extrabold transition-colors pc-add-line"
>
                <Plus size={15} strokeWidth={2.5} /> إضافة بند
              </Button>
            </div>
          }
>
          <div className="po-quick-row mb-3 pc-quick-center" role="group" aria-label="تحديد سريع: هتشتري إيه؟">
            <span className="po-quick-label">تحديد سريع: هتشتري إيه؟</span>
            {([
              { value: 'all' as const, label: 'الكل' },
              { value: 'raw_material' as const, label: 'خامات' },
              { value: 'packaging' as const, label: 'عبوات واستيكرات' },
              { value: 'product' as const, label: 'منتجات' },
            ]).map((opt) => {
              const active = orderItemTypeFilter === opt.value;
              return (
                <Button
                  key={opt.value}
                  bare
                  type="button"
                  className="po-quick-chip puv-auto-2"
                  onClick={() => setOrderItemTypeFilter(opt.value)}
                  aria-pressed={active}

 style={{ ['--puv-dyn-2' as string]: active ? 1 : 0.5, ['--puv-dyn-3' as string]: active ? undefined : 'saturate(0.7)' }}>
                  {opt.label}
                </Button>
              );
            })}
          </div>
          <DataTable
            variant="plain"
            wrapperClassName="purch-table-wrap"
            tableClassName="table-fixed"
            data={orderLines}
            keyExtractor={(l) => l.key}
            emptyRow={
              <TR>
                <TD colSpan={6} className="py-6">
                  <div className="flex flex-col items-center gap-2 text-center text-[var(--text-secondary)]">
                    <Package size={26} strokeWidth={1.5} className="pc-dim" />
                    <p className="text-sm font-bold m-0">لم تُضف أي بنود بعد</p>
                    <p className="text-xs m-0">اختر نوع الشراء ثم اضغط «إضافة بند» لاختيار الأصناف (خامات، عبوات/استيكرات، منتجات)</p>
                  </div>
                </TD>
              </TR>
            }
            columns={[
              {
                key: 'item',
                header: 'الصنف / النوع',
                headerClassName: 'w-[30%] dsr-top-end text-center',
                render: (l) => {
                  const meta = itemMeta.get(l.itemRef);
                  const unit = l.unitLabel || (meta ? unitLabelFor(meta.item) : '');
                  const size = meta?.type === 'packaging'
                    ? [meta.item.capacity != null && meta.item.capacity !== '' ? String(meta.item.capacity) : '', meta.item.capacityUnitSymbol || ''].filter(Boolean).join(' ')
                    : (meta?.type === 'product' && meta.item.packageSize != null && meta.item.packageSize !== '' ? String(meta.item.packageSize) : '');
                  const kind = meta ? (meta.type === 'packaging' ? (meta.item.type || meta.item.category || '') : (meta.type === 'product' ? (meta.item.productType || '') : '')) : '';
                  const filterLabel = orderItemTypeFilter === 'raw_material' ? 'اختر خامة' : orderItemTypeFilter === 'packaging' ? 'اختر عبوة/استيكر' : orderItemTypeFilter === 'product' ? 'اختر منتجاً' : 'اختر صنفاً (خامة / عبوة / منتج)';
                  return (
                    <div className="flex flex-col items-center gap-1.5 text-center">
                      <div className="w-full">
                        <Select
                          value={l.itemRef}
                          onChange={(v) => updateOrderLine(l.key, { itemRef: v })}
                          placeholder={filterLabel}
                          options={itemOptions}
                          searchable
                        />
                      </div>
                      {meta && (
                        <div className="flex flex-wrap items-center justify-center gap-1.5 text-[var(--p-px-11)] font-semibold text-[color:var(--c-slate-500)] pc-meta-line">
                          <span className="inline-flex items-center dsr-pill px-2 py-0.5 pc-line-chip">{itemTypeLabel(meta.type)}</span>
                          {kind ? <span className="inline-flex items-center dsr-pill px-2 py-0.5 bg-[color:var(--c-slate-100)] text-[color:var(--c-slate-600)]">النوع: {String(kind)}</span> : null}
                          {size ? <span className="inline-flex items-center dsr-pill px-2 py-0.5 bg-[color:var(--c-slate-100)] text-[color:var(--c-slate-600)]">الحجم: {size}</span> : null}
                          {unit ? <span className="inline-flex items-center dsr-pill px-2 py-0.5 bg-[color:var(--c-slate-100)] text-[color:var(--c-slate-600)]">الوحدة: {unit}</span> : null}
                        </div>
                      )}
                    </div>
                  );
                },
              },
              {
                key: 'unit',
                header: 'وحدة القياس',
                headerClassName: 'w-[14%] text-center',
                render: (l) => {
                  const selectedSettingsId = settingsUnits.find((u) => u.symbol === l.unitLabel || u.name === l.unitLabel || u.id === l.unitId)?.id || '';
                  return (
                    <div className="flex justify-center">
                      <UnitSelect
                        value={selectedSettingsId}
                        onChange={(id) => {
                          const u = settingsUnits.find((x) => x.id === id);
                          updateOrderLine(l.key, { unitLabel: u?.symbol || u?.name || '', unitId: '' });
                        }}
                        placeholder={itemMeta.get(l.itemRef) ? (unitLabelFor(itemMeta.get(l.itemRef)?.item) || 'وحدة') : 'وحدة'}
                        title="اختر وحدة القياس (من إعدادات وحدات القياس)"
                      />
                    </div>
                  );
                },
              },
              {
                key: 'quantity',
                header: 'الكمية',
                headerClassName: 'w-[13%] text-center',
                render: (l) => <div className="flex justify-center"><NumberField value={l.quantity} ariaLabel={`كمية البند ${l.key}`} onChange={(v) => updateOrderLine(l.key, { quantity: v })} /></div>,
              },
              {
                key: 'unitPrice',
                header: 'سعر الوحدة',
                headerClassName: 'w-[14%] text-center',
                render: (l) => <div className="flex justify-center"><NumberField value={l.unitPrice} ariaLabel={`سعر وحدة البند ${l.key}`} onChange={(v) => updateOrderLine(l.key, { unitPrice: v })} /></div>,
              },
              {
                key: 'lineTotal',
                header: 'إجمالي البند',
                headerClassName: 'w-[18%] text-center',
                render: (l) => {
                  const lineTotal = toNumber(mul(dec(l.quantity), dec(l.unitPrice)));
                  return (
                    <span className="flex items-center justify-center dsr-pill px-3 py-1.5 font-black w-full text-center pc-line-total"><MoneyAmount plain value={lineTotal} /></span>
                  );
                },
              },
              {
                key: 'actions',
                /* عنوان مخفي بصريًا يبقى مقروءًا لقارئ الشاشة (empty-table-header) */
                header: <span className="sr-only">الإجراءات</span>,
                headerClassName: 'w-[11%] text-center dsr-top-start min-w-[var(--p-px-72)]',
                render: (l) => (
                  <div className="flex justify-center">
                    <Button bare type="button" className="rm-line-del" onClick={() => removeOrderLine(l.key)} ariaLabel="حذف البند" title="حذف البند">
                      <Trash2 size={18} strokeWidth={2.25} />
                    </Button>
                  </div>
                ),
              },
            ]}
          />
          {orderErrors.line && (
            <p className="po-line-error" role="alert"><XCircle size={15} strokeWidth={2.2} aria-hidden="true" />{orderErrors.line}</p>
          )}
        </FormCard>

        {/* ملخص الأمر — بطاقة أسفل البنود مباشرة: تفصيل الحساب كامل لحظة بلحظة */}
        <div className="po-area-summary">
          <FormCard
            className="po-summary-card"
            bodyClassName="po-summary-body"
            title="ملخص الأمر"
            subtitle="تفصيل الحساب قبل الحفظ"
            icon={ReceiptText}
>
            <div className="po-sum-merged">
              <div className="po-sum-grid po-sum-grid-adjusted">
                <div className="po-sum-cell po-sum-field po-sum-field-wide">
                  <Field
                    className="po-sum-block"
                    label={<><FieldIcon><ReceiptText size={15} strokeWidth={2.3} /></FieldIcon>تسوية (ضريبة / خصم)</>}
>
                    <div className="po-sum-tax-stack">
                      <div className="po-sum-adjust-controls">
                        <div role="group" aria-label="نوع التسوية" className="po-sum-tax-toggle">
                          {([
                            { key: 'tax' as const, label: 'ضريبة (زيادة)' },
                            { key: 'discount' as const, label: 'خصم' },
                          ]).map((opt) => {
                            const active = orderTaxType === opt.key;
                            return (
                              <Button
                                bare
                                key={opt.key}
                                type="button"
                                ariaPressed={active}
                                onClick={() => setOrderTaxType(opt.key)}
                                className={`po-sum-tax-btn${active ? ' is-active' : ''}`}
>
                                {opt.label}
                              </Button>
                            );
                          })}
                        </div>
                        <div role="group" aria-label="طريقة الحساب" className="po-sum-tax-toggle">
                          {([
                            { key: 'amount' as const, label: 'مبلغ' },
                            { key: 'rate' as const, label: 'نسبة %' },
                          ]).map((opt) => {
                            const active = orderTaxMode === opt.key;
                            return (
                              <Button
                                bare
                                key={opt.key}
                                type="button"
                                ariaPressed={active}
                                onClick={() => setOrderTaxMode(opt.key)}
                                className={`po-sum-tax-btn${active ? ' is-active' : ''}`}
>
                                {opt.label}
                              </Button>
                            );
                          })}
                        </div>
                      </div>
                      {orderTaxMode === 'amount' ? (
                        <MeasureField badge="currency" accent={MAIN_COLOR} value={orderTax} onChange={setOrderTax} placeholder="0.00" />
                      ) : (
                        <MeasureField badge="unit" unitSymbol="%" unitType="percentage" accent={MAIN_COLOR} value={orderTax} onChange={setOrderTax} placeholder="مثال: 14" />
                      )}
                      <p className="po-sum-help"><Info size={13} strokeWidth={2.2} aria-hidden="true" />{orderTaxType === 'discount'
                        ? (orderTaxMode === 'rate'
                          ? ((parseFloat(orderTax) || 0)> 0
                            ? <>{'= '}<MoneyAmount plain value={toNumber(sub(0n, orderPreview.effectiveTax))} /> يُخصم من صافي الأمر</>
                            : 'نسبة مئوية تُخصم من صافي الأمر')
                          : 'مبلغ ثابت يُخصم من صافي الأمر')
                        : (orderTaxMode === 'rate'
                          ? ((parseFloat(orderTax) || 0)> 0
                            ? <>{'= '}<MoneyAmount plain value={toNumber(orderPreview.effectiveTax)} /> تُضاف على صافي الأمر</>
                            : 'نسبة مئوية تُضاف على صافي الأمر')
                          : 'مبلغ ثابت تُضاف على صافي الأمر')}</p>
                    </div>
                  </Field>
                </div>
              </div>

              <div className="po-sum-total-row">
                <div className="po-sum-total-row-main">
                  <div className="po-sum-total-titles">
                    <span className="po-sum-total-label"><Calculator size={15} strokeWidth={2.3} /> الإجمالي الصافي</span>
                    <span className="po-sum-total-sub">
                      {'مجموع البنود '}
                      <MoneyAmount plain value={toNumber(orderPreview.net)} />
                      {' '}
                      {orderAdjustmentSign}
                      {' '}
                      {orderAdjustmentLabel}
                      {' '}
                      <MoneyAmount plain value={orderAdjustmentAbs} />
                      {' = الإجمالي الصافي'}
                    </span>
                  </div>
                  <div className="po-sum-total-value">
                    <MoneyAmount plain value={toNumber(orderPreview.total)} />
                  </div>
                </div>
              </div>
            </div>
          </FormCard>
        </div>

        {/* ملاحظات */}
        <div className="po-area-notes">
          <FormCard
            className="po-notes-card"
            bodyClassName="po-notes-body"
            title="ملاحظات"
            subtitle="أي ملاحظات على الأمر (اختياري)"
            icon={FileText}
>
            <Field htmlFor="po-notes">
              <Textarea bare id="po-notes" rows={5} placeholder="اكتب ملاحظات أو تعليمات خاصة بهذا الأمر..." value={orderNotes} onChange={setOrderNotes} />
            </Field>
          </FormCard>
        </div>
        </div>
        </div>
      </Modal>

      {/* ===== نافذة الاستلام ===== */}
      <Modal
        isOpen={receiveOpen}
        onClose={() => setReceiveOpen(false)}
        title="تسجيل استلام (إذن استلام)"
        subtitle="بنود الاستلام ومطابقتها وتاريخ الانتهاء"
        icon={Truck}
        size="full"
        className="form-tinted purchase-flush-table"
        accent={{ main: MAIN_COLOR, light: PURCHASES_COLORS.sky400, soft: PURCHASES_COLORS.sky200 }}
        footer={
          <>
            <HeaderActionButton
              label={receiveSaving ? 'جارٍ التسجيل...' : 'تسجيل الاستلام'}
              icon={receiveSaving ? <span className="loading-spinner w-4 h-4" /> : <Save size={20} />}
              color={MAIN_COLOR}
              colorLight={PURCHASES_COLORS.sky400}
              index={0}
              onClick={saveReceive}
              disabled={receiveSaving}
            />
            <HeaderActionButton
              label="إلغاء"
              icon={<X size={20} />}
              color={PURCHASES_COLORS.red600}
              colorLight={PURCHASES_COLORS.red100}
              index={1}
              onClick={() => setReceiveOpen(false)}
            />
          </>
        }
>
        {/* بيانات الاستلام — بطاقة بترويسة بلون الفورم (نظام الفورم الموحّد) */}
        <FormCard
          className="mb-4"
          title="بيانات الاستلام"
          subtitle="أمر الشراء والمورد وتاريخ الاستلام"
          icon={Truck}
          actions={
            <FormProgress done={receiveProgress} total={3} title="نسبة اكتمال بيانات الاستلام" />
          }
>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Field label={<><FieldIcon><ClipboardList size={15} /></FieldIcon>أمر الشراء</>} className="lg:col-span-2" htmlFor="gr-po">
              <Select
                value={receivePoId}
                onChange={onReceivePoChange}
                placeholder="بدون أمر شراء (استلام مباشر)"
                options={receivableOrderOptions}
                searchable
              />
            </Field>
            {!receivePoId && (
              <Field label={<><FieldIcon><Building2 size={15} /></FieldIcon>المورد</>} required htmlFor="gr-supplier">
                <Select value={receiveSupplier} onChange={setReceiveSupplier} placeholder="اختر المورد" options={supplierOptions} searchable />
              </Field>
            )}
            <Field label={<><FieldIcon><Calendar size={15} /></FieldIcon>تاريخ ووقت الاستلام</>} htmlFor="gr-date">
              <DateTimePicker id="gr-date" mode="datetime" value={receiveDate} onChange={setReceiveDate} ariaLabel="تاريخ ووقت الاستلام" />
            </Field>
            <WarehouseSelect
              value={receiveWarehouse}
              onChange={setReceiveWarehouse}
              options={warehouseOptions}
              hint="يُستلم فيه المخزون — الافتراضي: مستودع الصنف أو الرئيسي."
            />
            <div className="flex items-center pt-7 lg:col-span-1">
              <label className="flex items-center gap-2 cursor-pointer select-none px-3 py-2 dsr-control border transition-colors puv-auto-4" style={{ ['--puv-dyn-5' as string]: receiveCredit ? MAIN_COLOR : 'var(--puv-slate-200)', ['--puv-dyn-6' as string]: receiveCredit ? 'var(--puv-c-e0f2fe)' : 'var(--puv-white)' }}>
                <Checkbox bare checked={receiveCredit} onChange={setReceiveCredit} />
                <span className="text-sm font-bold puv-auto-5" style={{ ['--puv-dyn-7' as string]: receiveCredit ? MAIN_COLOR : 'var(--puv-slate-600)' }}>آجل — يُضاف لرصيد المورد</span>
              </label>
            </div>
          </div>
        </FormCard>

        {/* بنود الاستلام — بطاقة بترويسة + عدّاد + زر إضافة */}
        <FormCard
          className="mb-4"
          title="بنود الاستلام"
          subtitle="الأصناف والكميات وتاريخ الانتهاء"
          icon={Package}
          actions={
            <div className="flex items-center gap-2">
              <span className="form-head-progress" title="عدد بنود الاستلام"><CountText value={receiveLines.length} /> بند</span>
              {!receivePoId && (
                <Button
                  bare
                  type="button"
                  onClick={addManualReceiveLine}
                  className="inline-flex items-center gap-1.5 dsr-control px-3 py-2 text-sm font-extrabold transition-colors pc-add-line"
>
                  <Plus size={15} strokeWidth={2.5} /> إضافة بند
                </Button>
              )}
            </div>
          }
>
          <DataTable
            variant="plain"
            wrapperClassName="purch-table-wrap"
            tableClassName="table-fixed"
            data={receiveLines}
            keyExtractor={(l) => l.key}
            emptyRow={
              <TR>
                <TD colSpan={receivePoId ? 7 : 6} className="py-6">
                  <div className="flex flex-col items-center gap-2 text-[var(--text-secondary)]">
                    <Package size={26} strokeWidth={1.5} className="pc-dim" />
                    <p className="text-sm font-bold m-0">{receivePoId ? 'لا توجد بنود متبقية في أمر الشراء' : 'لم تُضف أي بنود بعد'}</p>
                    <p className="text-xs m-0">{receivePoId ? 'كل البنود في أمر الشراء مُستلمة بالكامل' : 'اضغط «إضافة بند» لاختيار الأصناف'}</p>
                  </div>
                </TD>
              </TR>
            }
            columns={[
              {
                key: 'name',
                header: 'الصنف',
                headerClassName: `dsr-top-end ${receivePoId ? 'w-[22%]' : 'w-[31%]'}`,
                render: (l) => (
                  l.poLineId ? (
                    <span className="font-medium">{l.name}</span>
                  ) : (
                    <Select
                      value={l.itemId ? `${l.itemType}:${l.itemId}` : ''}
                      onChange={(v) => {
                        const [itemType, itemId] = v.split(':');
                        updateReceiveLine(l.key, { itemType, itemId });
                      }}
                      placeholder="اختر صنفاً"
                      options={itemOptions}
                      searchable
                    />
                  )
                ),
              },
              ...(receivePoId
                ? [{
                    key: 'remaining',
                    header: 'المتبقي',
                    headerClassName: 'w-[11%] text-center',
                    render: (l: typeof receiveLines[number]) => <span className="font-bold">{formatNumber(parseFloat(l.orderedRemaining) || 0)}</span>,
                  }]
                : []),
              {
                key: 'quantity',
                header: 'الكمية',
                headerClassName: `${receivePoId ? 'w-[13%]' : 'w-[14%]'} text-center`,
                render: (l) => <NumberField value={l.quantity} onChange={(v) => updateReceiveLine(l.key, { quantity: v })} />,
              },
              {
                key: 'unitPrice',
                header: 'سعر الوحدة',
                headerClassName: 'w-[13%] text-center',
                render: (l) => <NumberField value={l.unitPrice} onChange={(v) => updateReceiveLine(l.key, { unitPrice: v })} />,
              },
              {
                key: 'batchNumber',
                header: 'رقم التشغيلة',
                headerClassName: 'w-[13%] text-center',
                render: (l) => (
                  <TextField bare dir="ltr" value={l.batchNumber} onChange={(v) => updateReceiveLine(l.key, { batchNumber: v })} placeholder="رقم التشغيلة" />
                ),
              },
              {
                key: 'expiryDate',
                header: 'تاريخ الانتهاء',
                headerClassName: 'w-[17%] text-center',
                render: (l) => (
                  <DateTimePicker size="sm" value={l.expiryDate} onChange={(v) => updateReceiveLine(l.key, { expiryDate: v })} ariaLabel="تاريخ انتهاء الصلاحية" />
                ),
              },
              {
                key: 'actions',
                header: '',
                headerClassName: 'w-[11%] text-center dsr-top-start min-w-[var(--p-px-72)]',
                render: (l) => (
                  <Button bare type="button" className="rm-line-del" onClick={() => removeReceiveLine(l.key)} ariaLabel="حذف البند" title="حذف البند">
                    <Trash2 size={18} strokeWidth={2.25} />
                  </Button>
                ),
              },
            ]}
          />
        </FormCard>

        {/* ملاحظات */}
        <Field label={<><FieldIcon><FileText size={15} /></FieldIcon>ملاحظات</>} htmlFor="gr-notes">
          <Textarea bare id="gr-notes" rows={2} placeholder="أي ملاحظات على الاستلام (اختياري)" value={receiveNotes} onChange={setReceiveNotes} />
        </Field>
      </Modal>

      {/* ===== نافذة الدفعة ===== */}
      <Modal
        isOpen={payOpen}
        onClose={() => setPayOpen(false)}
        title="تسجيل دفعة لمورد"
        subtitle="المبلغ وطريقة الدفع والمرجع"
        icon={CreditCard}
        size="lg"
        className="form-tinted"
        accent={{ main: MAIN_COLOR, light: PURCHASES_COLORS.sky400, soft: PURCHASES_COLORS.sky200 }}
        footer={
          <>
            <HeaderActionButton
              label={paySaving ? 'جارٍ الحفظ...' : 'تسجيل الدفعة'}
              icon={paySaving ? <span className="loading-spinner w-4 h-4" /> : <Save size={20} />}
              color={MAIN_COLOR}
              colorLight={PURCHASES_COLORS.sky400}
              index={0}
              onClick={savePayment}
              disabled={paySaving}
            />
            <HeaderActionButton
              label="إلغاء"
              icon={<X size={20} />}
              color={PURCHASES_COLORS.red600}
              colorLight={PURCHASES_COLORS.red100}
              index={1}
              onClick={() => setPayOpen(false)}
            />
          </>
        }
>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label={<><FieldIcon><Wallet size={15} /></FieldIcon>المبلغ</>} required htmlFor="pay-amount">
            <NumberField value={payAmount} onChange={setPayAmount} />
          </Field>
          <Field label={<><FieldIcon><CreditCard size={15} /></FieldIcon>طريقة الدفع</>} htmlFor="pay-method">
            <Select value={payMethod} onChange={setPayMethod} options={PAYMENT_METHODS} />
          </Field>
          <Field label={<><FieldIcon><Calendar size={15} /></FieldIcon>تاريخ ووقت الدفع</>} htmlFor="pay-date">
            <DateTimePicker id="pay-date" mode="datetime" value={payDate} onChange={setPayDate} ariaLabel="تاريخ ووقت الدفع" />
          </Field>
          <Field label={<><FieldIcon><Hash size={15} /></FieldIcon>رقم المرجع</>} htmlFor="pay-ref">
            <TextField bare id="pay-ref" value={payRef} onChange={setPayRef} placeholder="اختياري — مثال ELEC-2026-01" />
          </Field>
          <Field label={<><FieldIcon><FileText size={15} /></FieldIcon>ملاحظات</>} className="md:col-span-2" htmlFor="pay-notes">
            <Textarea bare id="pay-notes" rows={2} value={payNotes} onChange={setPayNotes} />
          </Field>
        </div>
      </Modal>

      {/* فاتورة أمر الشراء داخل نفس الصفحة — المستند فقط */}
      {invoicePoId && <PurchaseOrderInvoice poId={invoicePoId} onClose={() => setInvoicePoId(null)} />}
    </div>
  );
}
