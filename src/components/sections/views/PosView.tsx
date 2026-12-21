'use client';
import PosProductMedia from '@/components/sections/pos/PosProductMedia';
import { P } from '@/design/system/palette';
import StatRow from '@/design/primitives/StatRow';

import { fetchAllListJson } from '@/lib/section-api';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ScanBarcode,
  Search,
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  Wallet,
  LockKeyhole,
  UnlockKeyhole,
  PauseCircle,
  PlayCircle,
  ReceiptText,
  RotateCcw,
  CheckCircle2,
  CreditCard,
  Banknote,
  Clock,
  Printer,
  ListChecks,
  User,
  Percent,
  AlertTriangle,
  ArrowLeftRight,
  X,
  Package,
} from 'lucide-react';
import SectionHeaderBar from '@/components/shell/SectionHeaderBar';
import { RMStatusPill, StatusBadge } from '@/design/primitives/Badge';
import { MoneyAmount } from '@/design/primitives/Text';
import Modal from '@/design/primitives/overlay/Modal';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import Select from '@/design/primitives/field/Select';
import { Field as Field } from '@/design/primitives/field/Field';
import FieldIcon from '@/design/primitives/field/FieldIcon';
import NumberField from '@/design/primitives/field/NumberField';
import { TextField, Textarea, Checkbox } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import { StatCard } from '@/design/primitives/Card';
import { useToast } from '@/design/primitives/feedback/Toast';
import { DataTable, Table, THead, TBody, TR, TH, TD } from '@/design/primitives/Table';
import { useConfirm } from '@/design/primitives/Overlay';
import { useIdempotencyKey } from '@/lib/use-idempotency-key';
import { moduleCssVars, MODULE_COLORS } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import { formatDateTime, toApiNumber } from '@/lib/display-format';
import { formatNumber } from '@/lib/utils';
import { getLocalizedName } from '@/lib/localization';
import { putSetting } from '@/lib/client-csrf';

import { type PosSection, type PosProduct, type CartItem, type PaymentRow, type CustomerRow, type ShiftRow, type ShiftStats, type HeldSale, type HeldPayload, type InvoiceSummary, type InvoiceDetail, type ReceiptLine, type ReceiptState } from './PosView.parts';
import { SC, SC_LIGHT, DANGER, DANGER_LIGHT, paymentMethods, methodLabel, sections, PRINT_CSS, newKey, emptyPayment, num, money, toPosProduct, isHeldPayload } from './PosView.parts';
import { CardShell } from '@/design/primitives/Card';
import {
  PriceSelectionFields,
  previewUnitPrice,
  usePriceLists,
  EMPTY_PRICE_SELECTION,
  type PriceSelection,
} from './PriceListsView';

/* ============================================================
   المكوّن
   ============================================================ */

const STAT_TONES = [
  { main: P['0284c7'], light: P['38bdf8'] },
  { main: P['16a34a'], light: P['4ade80'] },
  { main: P['f59e0b'], light: P['fbbf24'] },
  { main: P['dc2626'], light: P['f87171'] },
  { main: P['7c3aed'], light: P['a78bfa'] },
];

export default function PosView({ sectionId }: { sectionId?: SectionId }) {
  const toast = useToast();
  const { confirm, confirmDialog } = useConfirm();
  const [section, setSection] = useState<PosSection>('detergents');
  const [showStats, setShowStats] = useState(false);
  const [posStep, setPosStep] = useState<'products' | 'cart' | 'payment'>('products');
  const previousPosStep = useRef(posStep);
  useEffect(() => {
    if (previousPosStep.current === posStep) return;
    previousPosStep.current = posStep;
    if (!window.matchMedia('(max-width: 767px)').matches) return;
    const frame = requestAnimationFrame(() => document.querySelector('.posv-layout')?.scrollIntoView({ block: 'start', behavior: 'instant' }));
    return () => cancelAnimationFrame(frame);
  }, [posStep]);
  const activeSection = (sectionId as PosSection | undefined) || section;

  const [products, setProducts] = useState<PosProduct[]>([]);
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [cashCustomer, setCashCustomer] = useState<CustomerRow | null>(null);
  const [loading, setLoading] = useState(true);

  const [shift, setShift] = useState<ShiftRow | null>(null);
  const [shiftStats, setShiftStats] = useState<ShiftStats | null>(null);
  const [history, setHistory] = useState<ShiftRow[]>([]);

  const [barcode, setBarcode] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [results, setResults] = useState<PosProduct[] | null>(null);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerId, setCustomerId] = useState('');
  const [discountAmount, setDiscountAmount] = useState('0');
  const [taxPercentage, setTaxPercentage] = useState('0');
  const [notes, setNotes] = useState('');
  const [payments, setPayments] = useState<PaymentRow[]>([emptyPayment()]);
  const [allowCredit, setAllowCredit] = useState(false);
  // نوع السعر/قائمة الأسعار: معاينة بنفس حلّ الخادم، والسعر اليدوي يُحترم.
  const { lists: priceLists } = usePriceLists(activeSection);
  const [priceSelection, setPriceSelection] = useState<PriceSelection>(EMPTY_PRICE_SELECTION);
  const [manualPrice, setManualPrice] = useState(false);
  const customerListId = customers.find((c) => c.id === customerId)?.priceListId ?? null;
  const [saving, setSaving] = useState(false);
  // D1: مفتاح ثابت لهذا البيع؛ يُعاد عند إعادة المحاولة، ويُجدَّد بعد النجاح
  const checkoutKey = useIdempotencyKey();
  // D1: مفتاح مستقل للمرتجع لا يُشارك مع الدفع — دورة حياة مستقلة
  const returnKey = useIdempotencyKey();

  const [busy, setBusy] = useState<string | null>(null);

  const [openShiftModal, setOpenShiftModal] = useState(false);
  const [openingCash, setOpeningCash] = useState('0');
  const [openShiftNotes, setOpenShiftNotes] = useState('');

  const [closeShiftModal, setCloseShiftModal] = useState(false);
  const [countedCash, setCountedCash] = useState('');
  const [closeNotes, setCloseNotes] = useState('');

  const [reportModal, setReportModal] = useState(false);
  const [report, setReport] = useState<{ shift: ShiftRow; stats: ShiftStats } | null>(null);

  const [receipt, setReceipt] = useState<ReceiptState | null>(null);
  const [receiptModal, setReceiptModal] = useState(false);

  const [heldModal, setHeldModal] = useState(false);
  const [heldRows, setHeldRows] = useState<HeldSale[]>([]);
  const [heldLoading, setHeldLoading] = useState(false);

  const [returnModal, setReturnModal] = useState(false);
  const [returnSearch, setReturnSearch] = useState('');
  const [returnInvoice, setReturnInvoice] = useState<InvoiceDetail | null>(null);
  const [returnQtys, setReturnQtys] = useState<Record<string, string>>({});
  const [returnReason, setReturnReason] = useState('');
  const [returnLoading, setReturnLoading] = useState(false);
  // طريقة استرداد ما يزيد عن مديونية العميل: نقدًا (حتى المدفوع فعلاً) أو رصيد دائن
  const [returnRefundMethod, setReturnRefundMethod] = useState<'cash' | 'credit'>('cash');

  const lastSectionRef = useRef<string>('');

  /* ------------------------------------------------------------
     تحميل بيانات القسم (عملاء + منتجات + وردية + ضريبة)
     ------------------------------------------------------------ */
  const refreshShift = useCallback(async () => {
    try {
      const res = await fetch(`/api/pos/shifts?section=${activeSection}`, { cache: 'no-store' });
      const json = await res.json();
      if (json?.success) {
        setShift(json.data?.shift ?? null);
        setShiftStats(json.data?.stats ?? null);
        setHistory(json.data?.history ?? []);
      }
    } catch {
      // تحديث صامت — الأخطاء تظهر عند العمليات الأساسية
    }
  }, [activeSection]);

  const loadSectionData = useCallback(
    async (reset: boolean) => {
      setLoading(true);
      try {
        const [customersJson, productsJson, cashRes, taxRes, shiftRes] = await Promise.all([
          fetchAllListJson(`/api/customers?section=${activeSection}`),
          fetchAllListJson(`/api/products?section=${activeSection}`),
          fetch(`/api/pos/system-customer?section=${activeSection}`, { cache: 'no-store' }),
          fetch('/api/settings?key=pos.tax_percentage', { cache: 'no-store' }),
          fetch(`/api/pos/shifts?section=${activeSection}`, { cache: 'no-store' }),
        ]);

        const [cashJson, taxJson, shiftJson] = await Promise.all([
          cashRes.json(),
          taxRes.json(),
          shiftRes.json(),
        ]);

        const cash: CustomerRow | null = cashJson?.success
          ? {
              id: String(cashJson.data.id),
              code: cashJson.data.code ?? null,
              name: cashJson.data.name ?? { ar: 'عميل نقدي' },
              phone: cashJson.data.phone ?? null,
              isSystem: true,
              priceListId: cashJson.data.priceListId ?? null,
            }
          : null;

        const realCustomers: CustomerRow[] = (customersJson?.success ? customersJson.data : []).map(
          (row: Record<string, unknown>) => ({
            id: String(row.id),
            code: row.code == null ? null : String(row.code),
            name: (row.name as { ar: string; en?: string }) || { ar: 'بدون اسم' },
            phone: row.phone == null ? null : String(row.phone),
            priceListId: row.priceListId == null ? null : String(row.priceListId),
          })
        );

        setCashCustomer(cash);
        setCustomers(cash ? [cash, ...realCustomers.filter((c) => c.id !== cash.id)] : realCustomers);
        setProducts(
          (productsJson?.success ? productsJson.data : []).map((row: Record<string, unknown>) =>
            toPosProduct(row)
          )
        );
        setTaxPercentage(String(taxJson?.values?.['pos.tax_percentage'] ?? '0'));
        setShift(shiftJson?.data?.shift ?? null);
        setShiftStats(shiftJson?.data?.stats ?? null);
        setHistory(shiftJson?.data?.history ?? []);

        if (reset) {
          setBarcode('');
          setSearchQuery('');
          setResults(null);
          setCart([]);
          setDiscountAmount('0');
          setNotes('');
          setPayments([emptyPayment()]);
          setAllowCredit(false);
          setPriceSelection(EMPTY_PRICE_SELECTION);
          setManualPrice(false);
          setCustomerId(cash?.id || '');
        } else {
          setCustomerId((prev) => prev || cash?.id || '');
        }
      } catch {
        toast.error('خطأ في الاتصال', 'تعذر تحميل بيانات الكاشير');
      } finally {
        setLoading(false);
      }
    },
    [activeSection, toast]
  );

  useEffect(() => {
    const reset = lastSectionRef.current !== activeSection;
    lastSectionRef.current = activeSection;
    void loadSectionData(reset);
  }, [activeSection, loadSectionData]);

  /* ------------------------------------------------------------
     الحسابات (للعرض فقط — الخادم يعيد الحساب)
     ------------------------------------------------------------ */
  const totals = useMemo(() => {
    const subtotal = cart.reduce((sum, item) => {
      const line = num(item.quantity) * num(item.unitPrice) - num(item.discount);
      return sum + Math.max(0, line);
    }, 0);
    const discount = Math.max(0, num(discountAmount));
    const taxable = Math.max(0, subtotal - discount);
    const tax = Math.max(0, (taxable * Math.max(0, num(taxPercentage))) / 100);
    const total = Math.round((taxable + tax) * 100) / 100;
    const tendered = payments.reduce((sum, row) => sum + Math.max(0, num(row.amount)), 0);
    const paid = Math.min(tendered, total);
    const change = Math.max(0, Math.round((tendered - paid) * 100) / 100);
    const remaining = Math.max(0, Math.round((total - paid) * 100) / 100);
    return { subtotal, discount, taxable, tax, total, tendered, paid, change, remaining };
  }, [cart, discountAmount, taxPercentage, payments]);

  const isCashCustomer = Boolean(cashCustomer && customerId === cashCustomer.id);
  const canCheckout =
    !saving &&
    cart.length > 0 &&
    Boolean(shift) &&
    (totals.remaining <= 0 || (allowCredit && !isCashCustomer));

  /* ------------------------------------------------------------
     السلة
     ------------------------------------------------------------ */
  const resolvedPrice = (
    product: PosProduct,
    quantity: string,
    selection: PriceSelection,
    custListId: string | null
  ) =>
    previewUnitPrice({
      lists: priceLists,
      selection,
      customerListId: custListId,
      section: activeSection,
      product,
      quantity: num(quantity) || 1,
    });

  const repriceCart = (selection: PriceSelection, custListId: string | null) =>
    setCart((prev) =>
      prev.map((item) => ({ ...item, unitPrice: resolvedPrice(item.product, item.quantity, selection, custListId) }))
    );

  const choosePriceSelection = (selection: PriceSelection) => {
    setPriceSelection(selection);
    setManualPrice(false);
    repriceCart(selection, customerListId);
  };

  const chooseCustomer = (value: string) => {
    setCustomerId(value);
    if (cashCustomer && value === cashCustomer.id) setAllowCredit(false);
    if (!manualPrice) {
      repriceCart(priceSelection, customers.find((c) => c.id === value)?.priceListId ?? null);
    }
  };

  const addToCart = (product: PosProduct) => {
    const available = num(product.availableQuantity);
    const existing = cart.find((item) => item.product.id === product.id);
    const nextQty = num(existing?.quantity ?? '0') + 1;
    if (available > 0 && nextQty > available) {
      toast.warning('الرصيد غير كافٍ', `المتاح من «${getLocalizedName(product.name)}» هو ${formatNumber(available)} فقط`);
      return;
    }
    setCart((prev) => {
      const index = prev.findIndex((item) => item.product.id === product.id);
      if (index >= 0) {
        const next = [...prev];
        const quantity = String(num(next[index].quantity) + 1);
        next[index] = {
          ...next[index],
          quantity,
          ...(manualPrice
            ? {}
            : { unitPrice: resolvedPrice(product, quantity, priceSelection, customerListId) }),
        };
        return next;
      }
      return [
        ...prev,
        {
          key: newKey(),
          product,
          quantity: '1',
          unitPrice: resolvedPrice(product, '1', priceSelection, customerListId),
          discount: '0',
        },
      ];
    });
  };

  const patchCart = (key: string, patch: Partial<CartItem>) => {
    setCart((prev) => prev.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  };

  const changeQuantity = (item: CartItem, delta: number) => {
    const available = num(item.product.availableQuantity);
    const next = Math.max(0.0001, num(item.quantity) + delta);
    if (available > 0 && next > available) {
      toast.warning('الرصيد غير كافٍ', `المتاح ${formatNumber(available)} فقط`);
      return;
    }
    patchCart(item.key, {
      quantity: String(next),
      ...(manualPrice
        ? {}
        : { unitPrice: resolvedPrice(item.product, String(next), priceSelection, customerListId) }),
    });
  };

  const removeFromCart = (key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  };

  const clearCart = () => {
    setCart([]);
    setDiscountAmount('0');
    setNotes('');
    setPayments([emptyPayment()]);
    setAllowCredit(false);
    setPriceSelection(EMPTY_PRICE_SELECTION);
    setManualPrice(false);
  };

  /* ------------------------------------------------------------
     البحث والباركود
     ------------------------------------------------------------ */
  const scanBarcode = async (raw?: string) => {
    const value = (raw ?? barcode).trim();
    if (!value) return;
    try {
      const res = await fetch(
        `/api/pos/lookup?barcode=${encodeURIComponent(value)}&section=${activeSection}`,
        { cache: 'no-store' }
      );
      const json = await res.json();
      if (!json?.success) {
        toast.error('فشل البحث', json?.error || 'تعذر البحث بالباركود');
        return;
      }
      const rows: PosProduct[] = (json.data || []).map((row: Record<string, unknown>) => toPosProduct(row));
      if (rows.length === 0) {
        toast.warning('غير موجود', `لا يوجد منتج بالباركود ${value}`);
        return;
      }
      addToCart(rows[0]);
      setBarcode('');
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر البحث بالباركود');
    }
  };

  const runSearch = async () => {
    const value = searchQuery.trim();
    if (!value) {
      setResults(null);
      return;
    }
    try {
      const res = await fetch(
        `/api/pos/lookup?search=${encodeURIComponent(value)}&section=${activeSection}`,
        { cache: 'no-store' }
      );
      const json = await res.json();
      if (!json?.success) {
        toast.error('فشل البحث', json?.error || 'تعذر البحث');
        return;
      }
      setResults((json.data || []).map((row: Record<string, unknown>) => toPosProduct(row)));
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر البحث');
    }
  };

  const displayedProducts = results ?? products;

  /* ------------------------------------------------------------
     الوردية
     ------------------------------------------------------------ */
  const submitOpenShift = async () => {
    setBusy('open-shift');
    try {
      const res = await fetch('/api/pos/shifts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'open',
          section: activeSection,
          openingCash: toApiNumber(openingCash, 2),
          notes: openShiftNotes || undefined,
        }),
      });
      const json = await res.json();
      if (!json?.success) {
        toast.error('فشل فتح الوردية', json?.error || 'حدث خطأ');
        return;
      }
      setShift(json.data.shift);
      setShiftStats(json.data.stats);
      setOpenShiftModal(false);
      setOpeningCash('0');
      setOpenShiftNotes('');
      toast.success('تم فتح الوردية', `النقدية الافتتاحية: ${money(json.data.shift.openingCash)}`);
      void refreshShift();
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر فتح الوردية');
    } finally {
      setBusy(null);
    }
  };

  const submitCloseShift = async () => {
    if (!shift) return;
    if (countedCash.trim() === '') {
      toast.warning('بيانات ناقصة', 'أدخل النقدية المعدودة في الدرج');
      return;
    }
    setBusy('close-shift');
    try {
      const res = await fetch('/api/pos/shifts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'close',
          shiftId: shift.id,
          countedCash: toApiNumber(countedCash, 2),
          notes: closeNotes || undefined,
        }),
      });
      const json = await res.json();
      if (!json?.success) {
        toast.error('فشل إغلاق الوردية', json?.error || 'حدث خطأ');
        return;
      }
      setShift(null);
      setShiftStats(null);
      setReport({ shift: json.data.shift, stats: json.data.stats });
      setCloseShiftModal(false);
      setReportModal(true);
      setCountedCash('');
      setCloseNotes('');
      toast.success('تم إغلاق الوردية', `الفرق: ${money(json.data.shift.difference)}`);
      void refreshShift();
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر إغلاق الوردية');
    } finally {
      setBusy(null);
    }
  };

  const openReport = (payload: { shift: ShiftRow; stats: ShiftStats } | null) => {
    if (!payload) return;
    setReport(payload);
    setReportModal(true);
  };

  /* ------------------------------------------------------------
     تعليق واستكمال الفواتير
     ------------------------------------------------------------ */
  const customerLabel = (id: string) => {
    const row = customers.find((c) => c.id === id);
    if (!row) return 'عميل';
    const name = getLocalizedName(row.name);
    return row.isSystem ? 'عميل نقدي' : name;
  };

  const holdCurrentSale = async () => {
    if (cart.length === 0) {
      toast.warning('السلة فارغة', 'أضف منتجات قبل التعليق');
      return;
    }
    setBusy('hold');
    try {
      const payload: HeldPayload = {
        items: cart,
        customerId,
        discountAmount,
        taxPercentage,
        payments,
        notes,
        allowCredit,
        priceType: priceSelection.priceType,
        priceListId: priceSelection.priceListId,
        manualPrice,
      };
      const res = await fetch('/api/pos/held', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          section: activeSection,
          shiftId: shift?.id,
          label: `عميل: ${customerLabel(customerId)}`,
          payload,
        }),
      });
      const json = await res.json();
      if (!json?.success) {
        toast.error('تعذر التعليق', json?.error || 'حدث خطأ');
        return;
      }
      clearCart();
      toast.success('تم تعليق الفاتورة', 'يمكنك استكمالها من قائمة المعلّقة');
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر تعليق الفاتورة');
    } finally {
      setBusy(null);
    }
  };

  const openHeldList = async () => {
    setHeldModal(true);
    setHeldLoading(true);
    try {
      const res = await fetch(`/api/pos/held?section=${activeSection}`, { cache: 'no-store' });
      const json = await res.json();
      setHeldRows(json?.success ? json.data : []);
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر تحميل الفواتير المعلّقة');
    } finally {
      setHeldLoading(false);
    }
  };

  const resumeHeldSale = async (held: HeldSale) => {
    if (!isHeldPayload(held.payload)) {
      toast.error('بيانات غير صالحة', 'تعذر قراءة بيانات الفاتورة المعلّقة');
      return;
    }
    const payload = held.payload;
    setCart(payload.items);
    setCustomerId(payload.customerId || cashCustomer?.id || '');
    setDiscountAmount(payload.discountAmount || '0');
    setTaxPercentage(payload.taxPercentage || '0');
    setPayments(payload.payments.length > 0 ? payload.payments : [emptyPayment()]);
    setNotes(payload.notes || '');
    setAllowCredit(Boolean(payload.allowCredit));
    setPriceSelection({
      priceType: payload.priceType ?? '',
      priceListId: payload.priceListId ?? '',
    });
    setManualPrice(Boolean(payload.manualPrice));

    try {
      await fetch(`/api/pos/held/${held.id}`, { method: 'DELETE' });
      setHeldRows((prev) => prev.filter((row) => row.id !== held.id));
      setHeldModal(false);
      toast.success('تم استكمال الفاتورة', held.label || undefined);
    } catch {
      toast.error('خطأ في الاتصال', 'تم الاستكمال محليًا لكن تعذر حذف التعليق');
    }
  };

  const deleteHeldSale = async (held: HeldSale) => {
    if (!(await confirm({ title: 'حذف الفاتورة المعلّقة', message: 'حذف الفاتورة المعلّقة نهائيًا؟', confirmLabel: 'تأكيد الحذف', tone: 'danger' }))) return;
    try {
      const res = await fetch(`/api/pos/held/${held.id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!json?.success) {
        toast.error('تعذر الحذف', json?.error || 'حدث خطأ');
        return;
      }
      setHeldRows((prev) => prev.filter((row) => row.id !== held.id));
      toast.success('تم حذف الفاتورة المعلّقة');
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر حذف الفاتورة المعلّقة');
    }
  };

  /* ------------------------------------------------------------
     الدفع والبيع
     ------------------------------------------------------------ */
  const patchPayment = (key: string, patch: Partial<PaymentRow>) => {
    setPayments((prev) => prev.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  };

  const addPaymentRow = () => {
    setPayments((prev) => [
      ...prev,
      { key: newKey(), method: 'bank_transfer', amount: String(Math.max(0, totals.remaining)) },
    ]);
  };

  const fillFullCash = () => {
    setPayments([{ key: newKey(), method: 'cash', amount: String(totals.total) }]);
  };

  const removePaymentRow = (key: string) => {
    setPayments((prev) => (prev.length > 1 ? prev.filter((row) => row.key !== key) : prev));
  };

  const saveTaxDefault = async () => {
    try {
      const res = await putSetting('pos.tax_percentage', toApiNumber(taxPercentage, 2));
      if (!res) {
        toast.error('تعذر الحفظ', 'تعذر استرجاع رمز التحقق — تحقق من تسجيل الدخول');
        return;
      }
      const json = await res.json();
      if (!json?.success) {
        toast.error('تعذر الحفظ', json?.error || 'حدث خطأ');
        return;
      }
      toast.success('تم حفظ الضريبة الافتراضية', `${formatNumber(num(taxPercentage), 2)}%`);
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر حفظ الإعداد');
    }
  };

  const checkout = async () => {
    if (!shift) {
      toast.warning('لا توجد وردية', 'افتح وردية الكاشير أولاً');
      return;
    }
    if (cart.length === 0) {
      toast.warning('السلة فارغة', 'أضف منتجًا واحدًا على الأقل');
      return;
    }
    if (totals.remaining > 0 && !allowCredit) {
      toast.warning('المبلغ غير مكتمل', 'حصّل كامل المبلغ أو فعّل البيع الآجل');
      return;
    }
    if (totals.remaining > 0 && isCashCustomer) {
      toast.warning('غير مسموح', 'العميل النقدي لا يمكنه الشراء الآجل');
      return;
    }

    setSaving(true);
    try {
      const body = {
        section: activeSection,
        customerId,
        shiftId: shift.id,
        items: cart.map((item) => ({
          productId: item.product.id,
          quantity: toApiNumber(item.quantity, 4),
          unitPrice: toApiNumber(item.unitPrice, 4),
          discountAmount: toApiNumber(item.discount, 4),
        })),
        priceType: priceSelection.priceType || undefined,
        priceListId: priceSelection.priceListId || undefined,
        priceOverride: manualPrice || undefined,
        discountAmount: toApiNumber(discountAmount, 2),
        taxPercentage: toApiNumber(taxPercentage, 2),
        payments: payments
          .filter((row) => num(row.amount) > 0)
          .map((row) => ({ method: row.method, amount: toApiNumber(row.amount, 2) })),
        notes: notes || undefined,
        // D1: نفس المفتاح داخل نفس العملية المنطقية، جديد بعد نجاحها
        idempotencyKey: checkoutKey.getKey(),
      };

      const res = await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (json?.duplicated) {
        // البيع أُتم بنفس المفتاح مسبقًا (فقدنا الرد الأول): لا فاتورة ثانية
        checkoutKey.resetKey();
        clearCart();
        setCustomerId(cashCustomer?.id || '');
        toast.info('تم إتمام هذا البيع مسبقًا', 'لا فاتورة جديدة — البيع مسجّل بنفس العملية');
        void refreshShift();
        return;
      }
      if (!json?.success) {
        toast.error('فشل إتمام البيع', json?.error || 'حدث خطأ');
        return;
      }
      checkoutKey.resetKey();

      const invoice = json.data;
      const receiptItems: ReceiptLine[] = cart.map((item) => ({
        name: getLocalizedName(item.product.name),
        quantity: toApiNumber(item.quantity, 4),
        unitPrice: toApiNumber(item.unitPrice, 4),
        discount: toApiNumber(item.discount, 2),
        total: toApiNumber(
          Math.max(0, num(item.quantity) * num(item.unitPrice) - num(item.discount)),
          2
        ),
      }));

      setReceipt({
        invoiceNumber: String(invoice.invoiceNumber),
        date: formatDateTime(invoice.createdAt || invoice.invoiceDate || new Date().toISOString()),
        customerName: customerLabel(customerId),
        items: receiptItems,
        subtotal: String(invoice.subtotal ?? toApiNumber(totals.subtotal, 2)),
        discount: String(invoice.discountAmount ?? toApiNumber(totals.discount, 2)),
        tax: String(invoice.taxAmount ?? toApiNumber(totals.tax, 2)),
        total: String(invoice.total ?? toApiNumber(totals.total, 2)),
        paid: String(invoice.paidAmount ?? toApiNumber(totals.paid, 2)),
        change: String(json.change ?? toApiNumber(totals.change, 2)),
        remaining: String(invoice.remainingAmount ?? toApiNumber(totals.remaining, 2)),
        payments: Array.isArray(json.payments) && json.payments.length > 0
          ? json.payments
          : payments
              .filter((row) => num(row.amount) > 0)
              .map((row) => ({ method: row.method, amount: toApiNumber(row.amount, 2) })),
      });
      setReceiptModal(true);
      clearCart();
      setCustomerId(cashCustomer?.id || '');
      toast.success('تم إتمام البيع', `فاتورة ${invoice.invoiceNumber}`);
      void refreshShift();
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر إتمام البيع');
    } finally {
      setSaving(false);
    }
  };

  /* ------------------------------------------------------------
     المرتجعات
     ------------------------------------------------------------ */
  const findInvoiceForReturn = async () => {
    const value = returnSearch.trim();
    if (!value) {
      toast.warning('بيانات ناقصة', 'أدخل رقم الفاتورة');
      return;
    }
    setReturnLoading(true);
    try {
      const json = await fetchAllListJson(`/api/invoices?search=${encodeURIComponent(value)}&section=${activeSection}`);
      if (!json?.success) {
        toast.error('فشل البحث', json?.error || 'تعذر البحث');
        return;
      }
      const rows: InvoiceSummary[] = json.data || [];
      const match = rows.find((row) => row.invoiceNumber === value) || rows[0];
      if (!match) {
        setReturnInvoice(null);
        toast.warning('غير موجودة', 'لم يتم العثور على فاتورة بهذا الرقم');
        return;
      }

      const detailRes = await fetch(`/api/invoices/${match.id}`, { cache: 'no-store' });
      const detailJson = await detailRes.json();
      if (!detailJson?.success) {
        toast.error('تعذر التحميل', detailJson?.error || 'حدث خطأ');
        return;
      }
      const detail: InvoiceDetail = detailJson.data;
      setReturnInvoice(detail);
      setReturnQtys(Object.fromEntries(detail.items.map((item) => [item.id, '0'])));
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر جلب الفاتورة');
    } finally {
      setReturnLoading(false);
    }
  };

  const submitReturn = async () => {
    if (!returnInvoice) return;
    const items = returnInvoice.items
      .filter((item) => num(returnQtys[item.id]) > 0)
      .map((item) => ({
        invoiceItemId: item.id,
        productId: item.productId,
        quantity: toApiNumber(returnQtys[item.id], 4),
      }));
    if (items.length === 0) {
      toast.warning('بيانات ناقصة', 'حدد كمية مرتجع واحدة على الأقل');
      return;
    }
    setBusy('return');
    try {
      const res = await fetch(`/api/invoices/${returnInvoice.id}/returns`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items, reason: returnReason || undefined, refundMethod: returnRefundMethod, idempotencyKey: returnKey.getKey() }),
      });
      const json = await res.json();
      if (json?.duplicated) {
        // نفس المفتاح أُتم مسبقًا (فقدنا الرد الأول): لا مرتجع ثانٍ
        returnKey.resetKey();
        toast.info('تمّت معالجة هذا المرتجع بالفعل', 'لا مرتجع جديد — المرتجع مسجّل بنفس العملية');
        setReturnInvoice(null);
        setReturnQtys({});
        setReturnSearch('');
        setReturnReason('');
        setReturnModal(false);
        void refreshShift();
        return;
      }
      if (!json?.success) {
        toast.error('فشل تسجيل المرتجع', json?.error || 'حدث خطأ');
        return;
      }
      returnKey.resetKey();
      toast.success(
        'تم تسجيل المرتجع',
        `المسترد نقدًا: ${money(json.refund)} · خصم من المديونية: ${money(json.creditApplied)} · رصيد دائن: ${money(json.customerCredit)}`
      );
      setReturnInvoice(null);
      setReturnQtys({});
      setReturnSearch('');
      setReturnReason('');
      setReturnModal(false);
      void refreshShift();
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر تسجيل المرتجع');
    } finally {
      setBusy(null);
    }
  };

  /* ------------------------------------------------------------
     العرض
     ------------------------------------------------------------ */
  return (
    <div data-section="pos" className="pos-page-root posv-redesigned" style={moduleCssVars('pos')}>{/* PHONE-UI: pos-page-root hook لمساحة شريط الإتمام على الهاتف — لا يغيّر الديسكتوب */}
      <style>{PRINT_CSS}</style>
      {confirmDialog}

      <SectionHeaderBar
        title="نقطة البيع"
        subtitle="اختر المنتجات، راجع طلبك، ثم أتمّ الدفع"
        icon={ScanBarcode}
        color={SC}
        colorLight={SC_LIGHT}
        search={{ value: '', onChange: () => undefined }}
        hideSearch hideFilter hideSelect hideImportExport hideStats
        filtersOpen={false} onToggleFilters={() => undefined}
      />

      <div className="posv-workspace">
        <section className="posv-shift-bar" aria-label="الوردية وأدوات الكاشير">
          <div className="posv-shift-info">
            <span className="posv-section-icon"><Wallet size={22} /></span>
            <div>
              <strong>{shift ? 'الكاشير جاهز للبيع' : 'ابدأ وردية جديدة'}</strong>
              <p>{shift ? `وردية مفتوحة · ${formatDateTime(shift.openedAt)}` : 'افتح الوردية لتتمكّن من إتمام الفواتير'}</p>
            </div>
          </div>
          {!sectionId && <div className="posv-section-select"><Select options={sections} value={section} onChange={(value) => setSection(value as PosSection)} /></div>}
          <div className="posv-shift-actions">
            <Button bare variant="primary" className="posv-tool" onClick={() => shift ? openReport(shiftStats ? { shift, stats: shiftStats } : null) : setOpenShiftModal(true)}>{shift ? <ReceiptText size={17} /> : <UnlockKeyhole size={17} />}{shift ? 'تقرير الوردية' : 'فتح وردية'}</Button>
            <Button bare variant="primary" className="posv-tool" onClick={openHeldList}><PauseCircle size={17} />المعلّقات</Button>
            <Button bare variant="primary" className="posv-tool" onClick={() => setReturnModal(true)}><RotateCcw size={17} />مرتجع</Button>
            <Button bare variant="primary" className="posv-tool" onClick={() => setShowStats((value) => !value)} ariaPressed={showStats}><Wallet size={17} />الإحصائيات</Button>
            {shift && <Button bare variant="danger" className="posv-tool posv-tool-danger" onClick={() => setCloseShiftModal(true)}><LockKeyhole size={17} />إغلاق الوردية</Button>}
          </div>
        </section>

        {showStats && <StatRow>{[
          { label: 'مبيعات الوردية', value: shiftStats ? <MoneyAmount plain value={shiftStats.salesTotal} /> : '—', icon: <Wallet size={20} /> },
          { label: 'عدد الفواتير', value: shiftStats ? formatNumber(shiftStats.invoicesCount, 0) : '—', icon: <ReceiptText size={20} /> },
          { label: 'النقدي المتوقع', value: shiftStats ? <MoneyAmount plain value={shiftStats.expectedCash} /> : '—', icon: <Banknote size={20} /> },
          { label: 'المرتجعات', value: shiftStats ? <MoneyAmount plain value={shiftStats.returnsTotal} /> : '—', icon: <RotateCcw size={20} /> },
        ].map((item, index) => <StatCard key={item.label} {...item} index={index} />)}</StatRow>}

        <nav className="posv-mobile-steps" aria-label="خطوات البيع">
          {([{ id: 'products', label: 'منتجات', icon: <Package size={18} /> }, { id: 'cart', label: `السلة ${cart.length}`, icon: <ShoppingCart size={18} /> }, { id: 'payment', label: 'الدفع', icon: <CreditCard size={18} /> }] as const).map((step, index) => <Button bare variant="primary" key={step.id} className={`posv-step ${posStep === step.id ? 'is-active' : ''}`} ariaPressed={posStep === step.id} onClick={() => setPosStep(step.id)}><span className="posv-step-number">{index + 1}</span>{step.icon}<span className="whitespace-nowrap">{step.label}</span></Button>)}
        </nav>

        <div className="posv-layout" data-pos-step={posStep}>
          <section className="posv-panel posv-catalog" aria-label="اختيار المنتجات">
            <header className="posv-panel-head"><div><span className="posv-eyebrow">01 · اختيار المنتجات</span><h2>كتالوج المنتجات</h2><p>ابحث عن منتج أو امسح الباركود لإضافته للسلة</p></div><span className="posv-count">{displayedProducts.length} منتج</span></header>
            <div className="posv-search-area">
              <div className="posv-search-row"><div className="posv-search-field"><Search size={18} /><TextField bare ariaLabel="البحث عن منتج" placeholder="اسم المنتج أو الكود" value={searchQuery} onChange={(value) => { setSearchQuery(value); if (!value.trim()) setResults(null); }} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); void runSearch(); } }} /></div><Button bare variant="primary" className="posv-primary" onClick={() => void runSearch()}>بحث</Button></div>
              <div className="posv-search-row"><div className="posv-search-field"><ScanBarcode size={18} /><TextField bare ariaLabel="باركود المنتج" placeholder="امسح أو اكتب الباركود" value={barcode} onChange={setBarcode} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); void scanBarcode(); } }} /></div><Button bare variant="secondary" className="posv-secondary" onClick={() => void scanBarcode()}><Plus size={16} />إضافة</Button></div>
              {results && <Button bare className="posv-text-button" onClick={() => { setResults(null); setSearchQuery(''); }}>مسح البحث وعرض كل المنتجات <X size={14} /></Button>}
            </div>
            {loading ? <div className="posv-empty" role="status"><span className="loading-spinner" />جاري تحميل المنتجات…</div> : displayedProducts.length === 0 ? <div className="posv-empty"><Package size={38} /><strong>لا توجد منتجات مطابقة</strong><span>جرّب اسمًا أو كودًا آخر</span></div> : <div className="posv-product-grid">{displayedProducts.map((product) => {
              const available = num(product.availableQuantity);
              const inCart = cart.find((item) => item.product.id === product.id);
              return <Button bare key={product.id} type="button" className={`posv-product bravo-pc-card ${inCart ? 'is-in-cart' : ''}`} disabled={available <= 0} onClick={() => addToCart(product)} ariaLabel={`إضافة ${getLocalizedName(product.name)} للسلة`}>
                <div className="posv-product-top"><PosProductMedia product={product} />{inCart && <span className="posv-product-quantity"><CheckCircle2 size={13} />{formatNumber(num(inCart.quantity), 2)} في السلة</span>}</div>
                <strong className="posv-product-name">{getLocalizedName(product.name)}</strong>
                <span className="posv-product-code"><RMStatusPill bg={SC} border={SC_LIGHT}><span dir="ltr">{product.code || '—'}</span></RMStatusPill></span>
                <div className="posv-product-price"><MoneyAmount plain value={resolvedPrice(product, '1', priceSelection, customerListId)} /><span className="posv-add-mark"><Plus size={18} /></span></div>
                <span className={`posv-stock ${available <= 0 ? 'is-out' : ''}`}><span>{available > 0 ? `المخزون: ${formatNumber(available, 2)}` : 'غير متوفر حاليًا'}</span><span className="posv-product-action">{available > 0 ? 'إضافة للسلة' : 'نفد المخزون'}</span></span>
              </Button>;
            })}</div>}
            <div className="posv-mobile-next"><Button bare variant="primary" className="posv-primary" onClick={() => setPosStep('cart')}><ShoppingCart size={18} />مراجعة السلة · {cart.length} صنف<MoneyAmount plain value={totals.total} /></Button></div>
          </section>

          <div className="posv-order-column">
            <section className="posv-panel posv-cart" aria-label="سلة البيع">
              <header className="posv-panel-head"><div><span className="posv-eyebrow">02 · مراجعة الطلب</span><h2>سلة المشتريات <span className="posv-inline-count">{cart.length}</span></h2></div>{cart.length > 0 && <Button bare className="posv-text-button posv-danger-text" onClick={clearCart}><Trash2 size={15} />تفريغ</Button>}</header>
              <div className="posv-panel-body">
                <Field label="العميل" htmlFor="pos-customer"><Select placeholder="اختر العميل" options={customers.map((customer) => ({ value: customer.id, label: customer.isSystem ? 'عميل نقدي' : getLocalizedName(customer.name) }))} value={customerId} onChange={chooseCustomer} searchable searchPlaceholder="ابحث عن عميل…" /></Field>
                <div className="posv-two-fields"><PriceSelectionFields lists={priceLists} value={priceSelection} onChange={choosePriceSelection} customerListId={customerListId} section={activeSection} /></div>
                <div className="posv-cart-lines">{cart.length === 0 ? <div className="posv-empty"><ShoppingCart size={36} /><strong>سلتك لسه فاضية</strong><span>اختر المنتجات لإعداد فاتورة جديدة</span><Button bare variant="secondary" className="posv-secondary posv-mobile-only" onClick={() => setPosStep('products')}>اختيار المنتجات</Button></div> : cart.map((item) => <article key={item.key} className="posv-cart-line">
                  <div className="posv-cart-line-head"><PosProductMedia product={item.product} compact /><strong>{getLocalizedName(item.product.name)}</strong><Button bare variant="danger" className="posv-remove" ariaLabel="حذف البند" onClick={() => removeFromCart(item.key)}><Trash2 size={16} /></Button></div>
                  <div className="posv-line-quantity"><span>الكمية</span><div className="posv-quantity-control"><Button bare variant="outline" ariaLabel="إنقاص" onClick={() => changeQuantity(item, -1)}><Minus size={16} /></Button><NumberField ariaLabel={`كمية ${getLocalizedName(item.product.name)}`} value={item.quantity} onChange={(value) => patchCart(item.key, { quantity: value, ...(manualPrice ? {} : { unitPrice: resolvedPrice(item.product, value, priceSelection, customerListId) }) })} /><Button bare variant="outline" ariaLabel="زيادة" onClick={() => changeQuantity(item, 1)}><Plus size={16} /></Button></div></div>
                  <div className="posv-two-fields"><Field label="سعر الوحدة"><NumberField ariaLabel="سعر الوحدة" value={item.unitPrice} onChange={(value) => { setManualPrice(true); patchCart(item.key, { unitPrice: value }); }} /></Field><Field label="خصم البند"><NumberField ariaLabel="خصم البند" value={item.discount} onChange={(value) => patchCart(item.key, { discount: value })} /></Field></div>
                  <div className="posv-line-total"><span>إجمالي البند</span><MoneyAmount plain value={Math.max(0, num(item.quantity) * num(item.unitPrice) - num(item.discount))} /></div>
                </article>)}</div>
                <details className="posv-adjustments"><summary><Percent size={16} />خصم وضريبة الفاتورة</summary><div className="posv-two-fields"><Field label="خصم الفاتورة"><NumberField ariaLabel="خصم الفاتورة" value={discountAmount} onChange={setDiscountAmount} /></Field><Field label="الضريبة %"><NumberField ariaLabel="نسبة الضريبة" value={taxPercentage} onChange={setTaxPercentage} /></Field></div><Button bare className="posv-text-button" onClick={() => void saveTaxDefault()}>حفظ نسبة الضريبة كافتراضي</Button></details>
                <div className="posv-totals"><div><span>المجموع الفرعي</span><MoneyAmount plain value={totals.subtotal} /></div><div><span>الخصم</span><MoneyAmount plain value={totals.discount} /></div><div><span>الضريبة</span><MoneyAmount plain value={totals.tax} /></div><div className="posv-grand-total"><strong>الإجمالي المطلوب</strong><MoneyAmount plain value={totals.total} /></div></div>
                <div className="posv-mobile-next"><Button bare variant="primary" className="posv-primary" onClick={() => setPosStep('payment')} disabled={cart.length === 0}>متابعة الدفع<CreditCard size={18} /></Button></div>
              </div>
            </section>

            <section className="posv-panel posv-payment" aria-label="الدفع وإتمام البيع">
              <header className="posv-panel-head"><div><span className="posv-eyebrow">03 · إتمام البيع</span><h2>الدفع والتحصيل</h2><p>راجع المبلغ وطريقة الدفع قبل تأكيد الفاتورة</p></div><CreditCard size={24} /></header>
              <div className="posv-panel-body">
                <div className="posv-amount-due"><span>إجمالي الفاتورة</span><strong><MoneyAmount plain value={totals.total} /></strong></div>
                <div className="posv-two-fields"><Button bare variant="secondary" className="posv-secondary" onClick={fillFullCash}><Banknote size={17} />الكل نقدًا</Button><Button bare variant="secondary" className="posv-secondary" onClick={addPaymentRow}><Plus size={17} />دفعة أخرى</Button></div>
                <div className="posv-payments">{payments.map((row, index) => <div className="posv-payment-row" key={row.key}><span className="posv-payment-caption">الدفعة {index + 1}</span><Field label="طريقة الدفع"><Select options={paymentMethods} value={row.method} onChange={(value) => patchPayment(row.key, { method: value })} /></Field><Field label="المبلغ"><NumberField ariaLabel={`مبلغ الدفعة ${index + 1}`} value={row.amount} onChange={(value) => patchPayment(row.key, { amount: value })} placeholder="0.00" /></Field><Button bare variant="danger" className="posv-remove" onClick={() => removePaymentRow(row.key)} disabled={payments.length === 1} ariaLabel="حذف الدفعة"><X size={16} /></Button></div>)}</div>
                <label className="posv-credit-option"><Checkbox bare checked={allowCredit} onChange={setAllowCredit} disabled={isCashCustomer} /><span>السماح بالبيع الآجل على حساب العميل</span></label>
                <div className="posv-payment-summary"><div><span>المدفوع</span><MoneyAmount plain value={totals.paid} /></div><div><span>المتبقي</span><MoneyAmount plain value={totals.remaining} /></div><div><span>الفكة</span><MoneyAmount plain value={totals.change} /></div></div>
                <Field label="ملاحظات الفاتورة (اختياري)"><Textarea bare placeholder="أضف ملاحظة…" value={notes} onChange={setNotes} /></Field>
                {!shift && <div className="posv-notice"><AlertTriangle size={18} /><span>افتح وردية الكاشير أولًا لإتمام البيع.</span><Button bare className="posv-text-button" onClick={() => setOpenShiftModal(true)}>فتح وردية</Button></div>}
                <div className="posv-checkout"><Button bare variant="primary" className="posv-primary" onClick={() => void checkout()} disabled={!canCheckout}>{saving ? <span className="loading-spinner" /> : <CheckCircle2 size={20} />}{saving ? 'جاري حفظ الفاتورة…' : 'تأكيد وإتمام البيع'}</Button><Button bare variant="secondary" className="posv-secondary" onClick={() => void holdCurrentSale()} disabled={cart.length === 0 || busy === 'hold'}><PauseCircle size={18} />تعليق الفاتورة</Button></div>
                <Button bare className="posv-text-button posv-mobile-only" onClick={() => setPosStep('cart')}>الرجوع لمراجعة السلة</Button>
              </div>
            </section>
          </div>
        </div>
      </div>

      {/* ============ فتح وردية ============ */}
      <Modal
        isOpen={openShiftModal}
        onClose={() => setOpenShiftModal(false)}
        title="فتح وردية الكاشير"
        subtitle="النقدية الافتتاحية في الدرج"
        icon={UnlockKeyhole}
        accent={{ main: SC, light: SC_LIGHT, soft: MODULE_COLORS.pos.soft }}
        size="md"
        className="form-tinted"
        footer={
          <>
            <HeaderActionButton
              label={busy === 'open-shift' ? 'جاري الفتح...' : 'فتح الوردية'}
              icon={busy === 'open-shift' ? <span className="loading-spinner w-4 h-4" /> : <UnlockKeyhole size={20} />}
              color={SC}
              colorLight={SC_LIGHT}
              index={0}
              onClick={() => void submitOpenShift()}
              disabled={busy === 'open-shift'}
            />
            <HeaderActionButton
              label="إلغاء"
              icon={<X size={20} />}
              color={DANGER}
              colorLight={DANGER_LIGHT}
              index={1}
              onClick={() => setOpenShiftModal(false)}
            />
          </>
        }
      >
        <div className="space-y-4">
          <Field label="النقدية الافتتاحية" htmlFor="opening-cash">
            <NumberField value={openingCash} onChange={setOpeningCash} placeholder="0.00" />
          </Field>
          <Field label="ملاحظات" htmlFor="opening-notes">
            <Textarea
              bare
              id="opening-notes"
              className="min-h-[var(--p-px-80)]"
              value={openShiftNotes}
              onChange={setOpenShiftNotes}
            />
          </Field>
        </div>
      </Modal>

      {/* ============ إغلاق وردية ============ */}
      <Modal
        isOpen={closeShiftModal}
        onClose={() => setCloseShiftModal(false)}
        title="إغلاق الوردية"
        subtitle="عدّ النقدية في الدرج قبل الإغلاق"
        icon={LockKeyhole}
        accent={{ main: SC, light: SC_LIGHT, soft: MODULE_COLORS.pos.soft }}
        size="lg"
        className="form-tinted"
        footer={
          <>
            <HeaderActionButton
              label={busy === 'close-shift' ? 'جاري الإغلاق...' : 'إغلاق الوردية'}
              icon={busy === 'close-shift' ? <span className="loading-spinner w-4 h-4" /> : <LockKeyhole size={20} />}
              color={SC}
              colorLight={SC_LIGHT}
              index={0}
              onClick={() => void submitCloseShift()}
              disabled={busy === 'close-shift'}
            />
            <HeaderActionButton
              label="إلغاء"
              icon={<X size={20} />}
              color={DANGER}
              colorLight={DANGER_LIGHT}
              index={1}
              onClick={() => setCloseShiftModal(false)}
            />
          </>
        }
      >
        <div className="space-y-4">
          <div className="dsr-control bg-[var(--surface-hover)] p-3 grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-[var(--text-muted)] text-xs font-bold">النقدية الافتتاحية</p>
              <p className="font-extrabold"><MoneyAmount plain value={shiftStats?.openingCash ?? shift?.openingCash ?? '0'} /></p>
            </div>
            <div>
              <p className="text-[var(--text-muted)] text-xs font-bold">المبيعات النقدية</p>
              <p className="font-extrabold"><MoneyAmount plain value={shiftStats?.cashSales ?? '0'} /></p>
            </div>
            <div>
              <p className="text-[var(--text-muted)] text-xs font-bold">المرتجعات النقدية</p>
              <p className="font-extrabold"><MoneyAmount plain value={shiftStats?.refundTotal ?? '0'} /></p>
            </div>
            <div>
              <p className="text-[var(--text-muted)] text-xs font-bold">النقدية المتوقعة</p>
              <p className="font-extrabold bravo-pos-accent">
                <MoneyAmount plain value={shiftStats?.expectedCash ?? shift?.expectedCash ?? '0'} />
              </p>
            </div>
          </div>

          <Field label="النقدية المعدودة فعليًا" htmlFor="counted-cash" required>
            <NumberField value={countedCash} onChange={setCountedCash} placeholder="0.00" />
          </Field>

          <div
            className={`dsr-control px-3 py-2 text-sm font-extrabold flex items-center justify-between ${
              num(countedCash) - num(shiftStats?.expectedCash ?? shift?.expectedCash ?? '0') >= 0
                ? 'bg-[var(--surface-hover)] text-[var(--success)]'
                : 'bg-[var(--surface-hover)] text-[var(--error)]'
            }`}
          >
            <span>الفرق</span>
            <span><MoneyAmount plain value={num(countedCash) - num(shiftStats?.expectedCash ?? shift?.expectedCash ?? '0')} /></span>
          </div>

          <Field label="ملاحظات الإغلاق" htmlFor="close-notes">
            <Textarea
              bare
              id="close-notes"
              className="min-h-[var(--p-px-70)]"
              value={closeNotes}
              onChange={setCloseNotes}
            />
          </Field>
        </div>
      </Modal>

      {/* ============ تقرير الوردية ============ */}
      <Modal
        isOpen={reportModal}
        onClose={() => setReportModal(false)}
        title="تقرير الوردية"
        subtitle={report ? formatDateTime(report.shift.openedAt) : undefined}
        icon={ReceiptText}
        accent={{ main: SC, light: SC_LIGHT, soft: MODULE_COLORS.pos.soft }}
        size="lg"
        className="form-tinted"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="danger" bare onClick={() => setReportModal(false)}>
              إغلاق
            </Button>
          </div>
        }
      >
        {report ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-sm">
              {[
                { label: 'الفواتير', value: formatNumber(report.stats.invoicesCount, 0) },
                { label: 'المبيعات', value: <MoneyAmount plain value={report.stats.salesTotal} /> },
                { label: 'المحصّل', value: <MoneyAmount plain value={report.stats.paidTotal} /> },
                { label: 'الآجل', value: <MoneyAmount plain value={report.stats.creditTotal} /> },
                { label: 'نقدي', value: <MoneyAmount plain value={report.stats.cashSales} /> },
                { label: 'غير نقدي', value: <MoneyAmount plain value={report.stats.nonCashSales} /> },
                { label: 'مرتجعات', value: <MoneyAmount plain value={report.stats.returnsTotal} /> },
                { label: 'مسترد', value: <MoneyAmount plain value={report.stats.refundTotal} /> },
              ].map((item) => (
                <div key={item.label} className="dsr-control bg-[var(--surface-hover)] p-2.5">
                  <p className="text-[var(--p-px-11)] font-bold text-[var(--text-muted)]">{item.label}</p>
                  <p className="font-extrabold">{item.value}</p>
                </div>
              ))}
            </div>

            <div className="dsr-control border border-[var(--border)] p-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">النقدية الافتتاحية</span>
                <span className="font-bold"><MoneyAmount plain value={report.stats.openingCash} /></span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">النقدية المتوقعة</span>
                <span className="font-extrabold"><MoneyAmount plain value={report.stats.expectedCash} /></span>
              </div>
              {report.shift.countedCash != null && (
                <>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-secondary)]">المعدودة</span>
                    <span className="font-bold"><MoneyAmount plain value={report.shift.countedCash} /></span>
                  </div>
                  <div className="flex justify-between border-t pt-2">
                    <span className="font-extrabold">الفرق</span>
                    <span
                      className={`font-extrabold ${
                        num(report.shift.difference) >= 0 ? 'text-[var(--success)]' : 'text-[var(--error)]'
                      }`}
                    >
                      <MoneyAmount plain value={report.shift.difference} />
                    </span>
                  </div>
                </>
              )}
            </div>

            {Object.keys(report.stats.paymentBreakdown).length > 0 && (
              <div className="dsr-control border border-[var(--border)] p-3">
                <p className="text-xs font-bold text-[var(--text-muted)] mb-2">تفصيل طرق الدفع</p>
                <div className="space-y-1.5 text-sm">
                  {Object.entries(report.stats.paymentBreakdown).map(([method, amount]) => (
                    <div key={method} className="flex justify-between">
                      <span>{methodLabel(method)}</span>
                      <span className="font-bold"><MoneyAmount plain value={amount} /></span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {history.length > 0 && (
              <div className="dsr-control border border-[var(--border)] p-3">
                <p className="text-xs font-bold text-[var(--text-muted)] mb-2">آخر الورديات</p>
                <div className="space-y-1.5 text-xs">
                  {history.slice(0, 5).map((row) => (
                    <div key={row.id} className="flex items-center justify-between gap-2">
                      <span className="text-[var(--text-secondary)] flex items-center gap-1">
                        <Clock size={12} />
                        {formatDateTime(row.openedAt)}
                      </span>
                      <span
                        className={`font-bold ${
                          row.status === 'open' ? 'text-[var(--success)]' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {row.status === 'open' ? 'مفتوحة' : 'مغلقة'}
                      </span>
                      <span className="font-bold"><MoneyAmount plain value={row.expectedCash} /></span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-[var(--text-muted)]">لا توجد بيانات وردية.</p>
        )}
      </Modal>

      {/* ============ الفواتير المعلّقة ============ */}
      <Modal
        isOpen={heldModal}
        onClose={() => setHeldModal(false)}
        title="الفواتير المعلّقة"
        subtitle="استكمل أو احذف فاتورة معلّقة"
        icon={ListChecks}
        accent={{ main: SC, light: SC_LIGHT, soft: MODULE_COLORS.pos.soft }}
        size="lg"
        className="form-tinted"
      >
        {heldLoading ? (
          <p className="text-sm text-[var(--text-muted)]">جاري التحميل...</p>
        ) : heldRows.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">لا توجد فواتير معلّقة في هذا القسم.</p>
        ) : (
          <div className="space-y-2">
            {heldRows.map((held) => {
              const payload = isHeldPayload(held.payload) ? held.payload : null;
              const count = payload?.items.length ?? 0;
              return (
                <div
                  key={held.id}
                  className="dsr-control border border-[var(--border)] p-3 flex flex-wrap items-center gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-sm break-words">{held.label || 'فاتورة معلّقة'}</p>
                    <p className="text-[var(--p-px-11)] text-[var(--text-muted)]">
                      {formatDateTime(held.createdAt)} · {count} بند
                    </p>
                  </div>
                  <Button variant="primary" size="sm"
                    bare
                    
                    onClick={() => void resumeHeldSale(held)}
                  >
                    <PlayCircle size={15} />
                    استكمال
                  </Button>
                  <Button variant="danger" size="sm"
                    bare
                    
                    onClick={() => void deleteHeldSale(held)}
                    ariaLabel="حذف"
                  >
                    <Trash2 size={15} /> حذف
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </Modal>

      {/* ============ إيصال البيع ============ */}
      <Modal
        isOpen={receiptModal}
        onClose={() => setReceiptModal(false)}
        title="إيصال البيع"
        subtitle={receipt?.invoiceNumber}
        icon={ReceiptText}
        accent={{ main: SC, light: SC_LIGHT, soft: MODULE_COLORS.pos.soft }}
        size="lg"
        className="form-tinted"
        footer={
          <>
            <HeaderActionButton
              label="طباعة"
              icon={<Printer size={20} />}
              color={SC}
              colorLight={SC_LIGHT}
              index={0}
              onClick={() => window.print()}
            />
            <HeaderActionButton
              label="إغلاق"
              icon={<X size={20} />}
              color={DANGER}
              colorLight={DANGER_LIGHT}
              index={1}
              onClick={() => setReceiptModal(false)}
            />
          </>
        }
      >
        {receipt && (
          <div id="pos-receipt-print" className="bg-[var(--surface)] text-[color:var(--sys-text)] p-3" dir="rtl">
            <div className="text-center">
              <p className="font-extrabold text-lg">BRAVO</p>
              <p className="text-xs">Formula &amp; Factory</p>
              <div className="receipt-line" />
              <p className="text-xs">إيصال بيع — {receipt.invoiceNumber}</p>
              <p className="text-[var(--p-px-11)]">{receipt.date}</p>
              <p className="text-[var(--p-px-11)]">العميل: {receipt.customerName}</p>
            </div>
            <div className="receipt-line" />
            <Table>
              <THead>
                <TR>
                  <TH className="text-right">الصنف</TH>
                  <TH className="text-center">كمية</TH>
                  <TH className="text-center">سعر</TH>
                  <TH className="text-left">إجمالي</TH>
                </TR>
              </THead>
              <TBody>
                {receipt.items.map((line, index) => (
                  <TR key={`${line.name}-${index}`}>
                    <TD className="text-right">{line.name}</TD>
                    <TD className="text-center">{formatNumber(num(line.quantity), 2)}</TD>
                    <TD className="text-center"><MoneyAmount plain value={line.unitPrice} /></TD>
                    <TD className="text-left"><MoneyAmount plain value={line.total} /></TD>
                  </TR>
                ))}
              </TBody>
            </Table>
            <div className="receipt-line" />
            <div className="space-y-1 text-xs">
              <div className="flex justify-between">
                <span>المجموع</span>
                <span><MoneyAmount plain value={receipt.subtotal} /></span>
              </div>
              <div className="flex justify-between">
                <span>الخصم</span>
                <span><MoneyAmount plain value={receipt.discount} /></span>
              </div>
              <div className="flex justify-between">
                <span>الضريبة</span>
                <span><MoneyAmount plain value={receipt.tax} /></span>
              </div>
              <div className="flex justify-between font-extrabold text-sm border-t border-[color:var(--sys-text)] pt-1">
                <span>الإجمالي</span>
                <span><MoneyAmount plain value={receipt.total} /></span>
              </div>
              <div className="flex justify-between">
                <span>المدفوع</span>
                <span><MoneyAmount plain value={receipt.paid} /></span>
              </div>
              <div className="flex justify-between">
                <span>الفكة</span>
                <span><MoneyAmount plain value={receipt.change} /></span>
              </div>
              {num(receipt.remaining) > 0 && (
                <div className="flex justify-between">
                  <span>المتبقي</span>
                  <span><MoneyAmount plain value={receipt.remaining} /></span>
                </div>
              )}
            </div>
            <div className="receipt-line" />
            <div className="text-[var(--p-px-11)] space-y-0.5">
              {receipt.payments.map((payment, index) => (
                <div key={`${payment.method}-${index}`} className="flex justify-between">
                  <span>{methodLabel(payment.method)}</span>
                  <span><MoneyAmount plain value={payment.amount} /></span>
                </div>
              ))}
            </div>
            <div className="receipt-line" />
            <p className="text-center text-[var(--p-px-11)] font-bold">شكرًا لتعاملكم معنا</p>
          </div>
        )}
      </Modal>

      {/* ============ المرتجعات ============ */}
      <Modal
        isOpen={returnModal}
        onClose={() => {
          setReturnModal(false);
          setReturnInvoice(null);
          setReturnQtys({});
        }}
        title="مرتجع مبيعات"
        subtitle="ابحث برقم الفاتورة ثم حدد الكميات المرتجعة"
        icon={RotateCcw}
        accent={{ main: SC, light: SC_LIGHT, soft: MODULE_COLORS.pos.soft }}
        size="lg"
        className="form-tinted"
        footer={
          returnInvoice ? (
            <>
              <HeaderActionButton
                label={busy === 'return' ? 'جاري التسجيل...' : 'تسجيل المرتجع'}
                icon={busy === 'return' ? <span className="loading-spinner w-4 h-4" /> : <RotateCcw size={20} />}
                color={DANGER}
                colorLight={DANGER_LIGHT}
                index={0}
                onClick={() => void submitReturn()}
                disabled={busy === 'return'}
              />
              <HeaderActionButton
                label="رجوع"
                icon={<ArrowLeftRight size={20} />}
                color={SC}
                colorLight={SC_LIGHT}
                index={1}
                onClick={() => setReturnInvoice(null)}
              />
            </>
          ) : undefined
        }
      >
        <div className="space-y-4">
          <div className="flex gap-2">
            <TextField
              bare
              className="flex-1"
              placeholder="رقم الفاتورة (مثال: INV-2026-0001)"
              value={returnSearch}
              onChange={setReturnSearch}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void findInvoiceForReturn();
                }
              }}
            />
            <Button variant="secondary"
              bare
              
              onClick={() => void findInvoiceForReturn()}
              disabled={returnLoading}
            >
              {returnLoading ? <span className="loading-spinner w-4 h-4" /> : <Search size={16} />}
              بحث
            </Button>
          </div>

          {returnInvoice && (
            <>
              <div className="dsr-control bg-[var(--surface-hover)] p-3 text-sm space-y-1">
                <div className="flex justify-between">
                  <span className="font-extrabold">{returnInvoice.invoiceNumber}</span>
                  <span className="font-bold"><MoneyAmount plain value={returnInvoice.total} /></span>
                </div>
                <div className="flex justify-between text-xs text-[var(--text-muted)]">
                  <span>{getLocalizedName(returnInvoice.customerName as { ar: string } | undefined)}</span>
                  <span>{formatDateTime(returnInvoice.createdAt || returnInvoice.invoiceDate || '')}</span>
                </div>
              </div>

              <DataTable
                variant="plain"
                tableClassName="w-full min-w-[var(--p-px-560)]"
                data={returnInvoice.items}
                keyExtractor={(item) => item.id}
                columns={[
                  {
                    key: 'name',
                    header: 'الصنف',
                    headerClassName: 'text-right',
                    render: (item) => (
                      <>
                        <p className="font-bold text-sm">
                          {getLocalizedName(item.productName as { ar: string } | undefined)}
                        </p>
                        {item.productCode && <p className="text-[var(--p-px-11)] text-[var(--text-muted)]">{item.productCode}</p>}
                      </>
                    ),
                  },
                  { key: 'quantity', header: 'الكمية المباعة', headerClassName: 'text-right', render: (item) => formatNumber(num(item.quantity), 2) },
                  { key: 'price', header: 'السعر', headerClassName: 'text-right', render: (item) => <MoneyAmount plain value={item.unitPrice} /> },
                  {
                    key: 'returnQty',
                    header: 'كمية المرتجع',
                    headerClassName: 'text-right',
                    className: 'min-w-[var(--p-px-110)]',
                    render: (item) => (
                      <NumberField
                        value={returnQtys[item.id] ?? '0'}
                        onChange={(value) => setReturnQtys((prev) => ({ ...prev, [item.id]: value }))}
                      />
                    ),
                  },
                  {
                    key: 'total',
                    header: 'الإجمالي',
                    headerClassName: 'text-right',
                    className: 'font-bold',
                    render: (item) => <MoneyAmount plain value={num(returnQtys[item.id]) * num(item.unitPrice)} />,
                  },
                ]}
              />

              <Field label="طريقة الاسترداد" htmlFor="return-refund-method">
                <Select
                  options={[
                    { value: 'cash', label: 'استرداد نقدي — حتى المبلغ المدفوع فعلاً' },
                    { value: 'credit', label: 'رصيد دائن للعميل' },
                  ]}
                  value={returnRefundMethod}
                  onChange={(v) => setReturnRefundMethod(v as 'cash' | 'credit')}
                  searchable={false}
                />
              </Field>

              {num(returnInvoice.discountAmount as string | number) > 0 && (
                <p className="text-xs font-bold text-[var(--text-muted)]">
                  قيمة المرتجع تُحسب بعد خصم الفاتورة، لا بسعر البند قبله.
                </p>
              )}

              <Field label="سبب المرتجع" htmlFor="return-reason">
                <Textarea
                  bare
                  id="return-reason"
                  className="min-h-[var(--p-px-70)]"
                  value={returnReason}
                  onChange={setReturnReason}
                />
              </Field>
            </>
          )}

          {!returnInvoice && (
            <div className="text-sm text-[var(--text-muted)] flex items-center gap-2">
              <ArrowLeftRight size={16} />
              ابحث عن الفاتورة برقمها. سيتم إرجاع الكميات للمخزون وتحديث رصيد العميل تلقائيًا.
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}