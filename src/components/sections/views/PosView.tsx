'use client';
import StatRow from '@/design/primitives/StatRow';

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
import { StatusBadge } from '@/design/primitives/Badge';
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
import { CORE_COLORS } from '@/design/palette-core';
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

/* ============================================================
   المكوّن
   ============================================================ */

const STAT_TONES = [
  { main: CORE_COLORS.sky600, light: CORE_COLORS.sky400 },
  { main: CORE_COLORS.green600, light: CORE_COLORS.green400 },
  { main: CORE_COLORS.amber500, light: CORE_COLORS.amber400 },
  { main: CORE_COLORS.red600, light: CORE_COLORS.red400 },
  { main: CORE_COLORS.violet600, light: CORE_COLORS.violet400 },
];

export default function PosView({ sectionId }: { sectionId?: SectionId }) {
  const toast = useToast();
  const { confirm, confirmDialog } = useConfirm();
  const [section, setSection] = useState<PosSection>('detergents');
  const [showStats, setShowStats] = useState(false);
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
        const [customersRes, productsRes, cashRes, taxRes, shiftRes] = await Promise.all([
          fetch(`/api/customers?section=${activeSection}&limit=500`, { cache: 'no-store' }),
          fetch(`/api/products?section=${activeSection}&limit=500`, { cache: 'no-store' }),
          fetch(`/api/pos/system-customer?section=${activeSection}`, { cache: 'no-store' }),
          fetch('/api/settings?key=pos.tax_percentage', { cache: 'no-store' }),
          fetch(`/api/pos/shifts?section=${activeSection}`, { cache: 'no-store' }),
        ]);

        const [customersJson, productsJson, cashJson, taxJson, shiftJson] = await Promise.all([
          customersRes.json(),
          productsRes.json(),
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
            }
          : null;

        const realCustomers: CustomerRow[] = (customersJson?.success ? customersJson.data : []).map(
          (row: Record<string, unknown>) => ({
            id: String(row.id),
            code: row.code == null ? null : String(row.code),
            name: (row.name as { ar: string; en?: string }) || { ar: 'بدون اسم' },
            phone: row.phone == null ? null : String(row.phone),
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
        next[index] = { ...next[index], quantity: String(num(next[index].quantity) + 1) };
        return next;
      }
      return [
        ...prev,
        {
          key: newKey(),
          product,
          quantity: '1',
          unitPrice: String(num(product.retailPrice ?? product.wholesalePrice ?? '0')),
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
    patchCart(item.key, { quantity: String(next) });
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
      const res = await fetch(
        `/api/invoices?search=${encodeURIComponent(value)}&section=${activeSection}&limit=10`,
        { cache: 'no-store' }
      );
      const json = await res.json();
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
    <div data-section="pos" className="pos-page-root" style={moduleCssVars('pos')}>{/* PHONE-UI: pos-page-root hook لمساحة شريط الإتمام على الهاتف — لا يغيّر الديسكتوب */}
      <style>{PRINT_CSS}</style>
      {confirmDialog}

      <SectionHeaderBar
        title="نقطة البيع (POS)"
        subtitle="الكاشير — باركود / بحث / سلة / دفعات / وردية"
        icon={ScanBarcode}
        color={SC}
        colorLight={SC_LIGHT}
        search={{ value: '', onChange: () => undefined }}
        hideSearch
        hideFilter
        hideSelect
        hideImportExport
        statsActive={showStats}
        onToggleStats={() => setShowStats(!showStats)}
        extraActions={
          <>
            {shift ? (
              <>
                <HeaderActionButton label="تقرير الوردية" icon={<ReceiptText size={18} />} color={SC} colorLight={SC_LIGHT} index={4} onClick={() => openReport(shiftStats ? { shift, stats: shiftStats } : null)} />
                <HeaderActionButton label="إغلاق الوردية" icon={<LockKeyhole size={18} />} color={DANGER} colorLight={DANGER_LIGHT} index={5} onClick={() => setCloseShiftModal(true)} />
              </>
            ) : (
              <HeaderActionButton label="فتح وردية" icon={<UnlockKeyhole size={18} />} color={SC} colorLight={SC_LIGHT} index={4} onClick={() => setOpenShiftModal(true)} />
            )}
            <HeaderActionButton label="المعلّقة" icon={<ListChecks size={18} />} color={SC} colorLight={SC_LIGHT} index={6} onClick={openHeldList} />
            <HeaderActionButton label="مرتجع" icon={<RotateCcw size={18} />} color={SC} colorLight={SC_LIGHT} index={7} onClick={() => setReturnModal(true)} />
          </>
        }
        filtersOpen={false}
        onToggleFilters={() => undefined}
      />

      <div className="p-4 space-y-4">
        {/* شريط الوردية والأدوات */}
        <CardShell className="p-3 flex flex-wrap items-center gap-2">
          {!sectionId && (
            <div className="w-44">
              <Select
                options={sections}
                value={section}
                onChange={(value) => setSection(value as PosSection)}
              />
            </div>
          )}

          <StatusBadge
            label={
              <span className="inline-flex items-center gap-1.5">
                {shift ? <UnlockKeyhole size={14} /> : <LockKeyhole size={14} />}
                {shift
                  ? `وردية مفتوحة · ${formatDateTime(shift.openedAt)}`
                  : 'لا توجد وردية مفتوحة'}
              </span>
            }
            tone={shift ? 'green' : 'amber'}
          />
          {!shift && (
            <span className="inline-flex items-center gap-2 text-sm font-bold text-[var(--warning)]">
              <AlertTriangle size={16} />
              افتح وردية الكاشير لبدء البيع. لن يُسمح بإتمام أي فاتورة قبل فتح الوردية.
            </span>
          )}
          {!shift && (
            <Button size="sm" className="ms-auto" onClick={() => setOpenShiftModal(true)}>
              <UnlockKeyhole size={16} /> فتح وردية
            </Button>
          )}
        </CardShell>


        {/* مؤشرات الوردية — نفس StatCard المركزي المستخدم في باقي الصفحات */}
        {showStats && (
        <StatRow>
          {[
            { label: 'مبيعات الوردية', value: shiftStats ? <MoneyAmount plain value={shiftStats.salesTotal} /> : '—', icon: <Wallet size={20} /> },
            { label: 'عدد الفواتير', value: shiftStats ? formatNumber(shiftStats.invoicesCount, 0) : '—', icon: <ReceiptText size={20} /> },
            { label: 'نقدي متوقع', value: shiftStats ? <MoneyAmount plain value={shiftStats.expectedCash} /> : '—', icon: <Banknote size={20} /> },
            { label: 'مرتجعات', value: shiftStats ? <MoneyAmount plain value={shiftStats.returnsTotal} /> : '—', icon: <RotateCcw size={20} /> },
          ].map((c, i) => (
            <StatCard key={c.label} label={c.label} value={c.value} icon={c.icon} color={STAT_TONES[i].main} colorLight={STAT_TONES[i].light} index={i} />
          ))}
        </StatRow>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-[1fr_var(--p-px-430)] gap-4 items-start">
          {/* المنتجات */}
          <div className="space-y-4">
            <CardShell className="p-3 space-y-3">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <ScanBarcode
                    size={18}
                    className="absolute top-1/2 -translate-y-1/2 start-3 text-[var(--text-muted)] pointer-events-none"
                  />
                  <TextField
                    bare
                    className="ps-10"
                    placeholder="امسح الباركود ثم اضغط Enter..."
                    value={barcode}
                    onChange={setBarcode}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void scanBarcode();
                      }
                    }}
                  />
                </div>
                <Button variant="primary" bare onClick={() => void scanBarcode()}>
                  <ScanBarcode size={16} />
                  إضافة
                </Button>
              </div>

              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search
                    size={17}
                    className="absolute top-1/2 -translate-y-1/2 start-3 text-[var(--text-muted)] pointer-events-none"
                  />
                  <TextField
                    bare
                    className="ps-10"
                    placeholder="بحث بالاسم أو الكود..."
                    value={searchQuery}
                    onChange={(v) => {
                      setSearchQuery(v);
                      if (!v.trim()) setResults(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void runSearch();
                      }
                    }}
                  />
                </div>
                <Button variant="secondary" bare onClick={() => void runSearch()}>
                  <Search size={16} />
                  بحث
                </Button>
              </div>
            </CardShell>

            <div className="flex items-center justify-between px-1">
              <h2 className="font-extrabold text-sm flex items-center gap-2">
                <ShoppingCart size={16} className="bravo-pos-accent" />
                {results ? `نتائج البحث (${results.length})` : `المنتجات (${products.length})`}
              </h2>
              {loading && <span className="text-xs text-[var(--text-muted)]">جاري التحميل...</span>}
            </div>

            {displayedProducts.length === 0 ? (
              <CardShell className="p-8 text-center text-sm text-[var(--text-muted)]">
                {results ? 'لا توجد نتائج مطابقة' : 'لا توجد منتجات مفعّلة في هذا القسم'}
              </CardShell>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 2xl:grid-cols-4 gap-2 auto-rows-fr">
                {displayedProducts.map((product) => {
                  const available = num(product.availableQuantity);
                  return (
                    <Button
                      bare
                      key={product.id}
                      type="button"
                      onClick={() => addToCart(product)}
                      disabled={available <= 0}
                      className={`text-start dsr-control border p-3 transition-all h-full flex flex-col justify-between ${
                        available > 0
                          ? 'bg-[var(--surface)] border-[var(--border)] hover:border-[var(--success)] hover:shadow-md'
                          : 'bg-[var(--surface-hover)] border-[var(--border)] opacity-55 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <span className="pos-thumb shrink-0">
                          {Array.isArray((product as { images?: string[] }).images) && (product as { images?: string[] }).images![0] ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={(product as { images?: string[] }).images![0]} alt="" />
                          ) : (
                            <Package size={18} />
                          )}
                        </span>
                        <div className="flex-1 min-w-0">
                          <span className="font-bold text-sm line-clamp-2 min-h-[var(--p-rem-2-5)] block">
                            {getLocalizedName(product.name)}
                          </span>
                          {product.code && (
                            <span className="text-[var(--p-px-10)] text-[var(--text-muted)] whitespace-nowrap">{product.code}</span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <span className="font-extrabold text-sm bravo-pos-accent">
                          <MoneyAmount plain value={product.retailPrice ?? product.wholesalePrice ?? '0'} />
                        </span>
                        <span
                          className={`text-[var(--p-px-11)] font-bold ${
                            available > 0 ? 'text-[var(--success)]' : 'text-[var(--error)]'
                          }`}
                        >
                          متاح {formatNumber(available, 2)}
                        </span>
                      </div>
                    </Button>
                  );
                })}
              </div>
            )}
          </div>

          {/* السلة والدفع */}
          <div className="space-y-4 xl:sticky xl:top-4">
            <CardShell className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold flex items-center gap-2">
                  <ShoppingCart size={18} className="bravo-pos-accent" />
                  السلة
                  <span className="text-xs font-bold text-[var(--text-muted)]">({cart.length})</span>
                </h3>
                {cart.length > 0 && (
                  <Button bare className="text-xs font-bold text-[var(--error)]" onClick={clearCart}>
                    تفريغ
                  </Button>
                )}
              </div>

              <Field label={<><FieldIcon><User size={14} /></FieldIcon>العميل</>} htmlFor="pos-customer">
                <Select
                  placeholder="اختر العميل"
                  options={customers.map((customer) => ({
                    value: customer.id,
                    label: customer.isSystem
                      ? 'عميل نقدي (نظامي)'
                      : `${getLocalizedName(customer.name)}${customer.phone ? ` — ${customer.phone}` : ''}`,
                  }))}
                  value={customerId}
                  onChange={(value) => {
                    setCustomerId(value);
                    if (cashCustomer && value === cashCustomer.id) setAllowCredit(false);
                  }}
                  searchable
                  searchPlaceholder="ابحث باسم العميل..."
                />
              </Field>

              <details className="dsr-control border border-[var(--border)] px-3 py-2">
                <summary className="cursor-pointer text-xs font-bold text-[var(--text-secondary)]">خصم وضريبة</summary>
                <div className="space-y-3 pt-3">
              <div className="grid grid-cols-2 gap-2">
                <Field label="خصم الفاتورة" htmlFor="pos-discount">
                  <NumberField
                    value={discountAmount}
                    onChange={setDiscountAmount}
                    placeholder="0.00"
                  />
                </Field>
                <Field
                  label={
                    <>
                      <FieldIcon><Percent size={13} /></FieldIcon>
                      الضريبة %
                    </>
                  }
                  htmlFor="pos-tax"
                >
                  <NumberField value={taxPercentage} onChange={setTaxPercentage} placeholder="0" />
                </Field>
              </div>
              <Button
                bare
                type="button"
                className="text-[var(--p-px-11)] font-bold text-[var(--text-muted)] hover:text-[var(--text)] text-start"
                onClick={() => void saveTaxDefault()}
              >
                حفظ نسبة الضريبة كافتراضي
              </Button>
                </div>
              </details>

              <div className="max-h-[38vh] overflow-y-auto space-y-2 pe-1">
                {cart.length === 0 && (
                  <div className="text-center py-8 text-sm text-[var(--text-muted)]">
                    <ShoppingCart size={32} className="mx-auto mb-2 opacity-40" />
                    السلة فارغة — امسح باركود أو اختر منتجًا
                  </div>
                )}
                {cart.map((item) => {
                  const lineTotal = Math.max(
                    0,
                    num(item.quantity) * num(item.unitPrice) - num(item.discount)
                  );
                  return (
                    <div key={item.key} className="dsr-control border border-[var(--border)] p-2.5 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-bold text-sm truncate">
                            {getLocalizedName(item.product.name)}
                          </p>
                          <p className="text-[var(--p-px-11)] text-[var(--text-muted)]">
                            <MoneyAmount plain value={item.unitPrice} /> × {formatNumber(num(item.quantity), 2)}
                          </p>
                        </div>
                        <Button
                          bare
                          type="button"
                          className="text-[var(--error)] shrink-0"
                          onClick={() => removeFromCart(item.key)}
                          ariaLabel="حذف البند"
                        >
                          <Trash2 size={15} />
                        </Button>
                      </div>
                      <div className="grid grid-cols-[1fr_1fr_1fr] gap-1.5">
                        <div className="flex items-center gap-1">
                          <Button variant="outline"
                            bare
                            type="button"
                            className="btn-xs shrink-0"
                            onClick={() => changeQuantity(item, -1)}
                            ariaLabel="إنقاص"
                          >
                            <Minus size={12} />
                          </Button>
                          <NumberField
                            value={item.quantity}
                            onChange={(value) => patchCart(item.key, { quantity: value })}
                          />
                          <Button variant="outline"
                            bare
                            type="button"
                            className="btn-xs shrink-0"
                            onClick={() => changeQuantity(item, 1)}
                            ariaLabel="زيادة"
                          >
                            <Plus size={12} />
                          </Button>
                        </div>
                        <NumberField
                          value={item.unitPrice}
                          onChange={(value) => patchCart(item.key, { unitPrice: value })}
                          placeholder="السعر"
                        />
                        <NumberField
                          value={item.discount}
                          onChange={(value) => patchCart(item.key, { discount: value })}
                          placeholder="خصم"
                        />
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-[var(--text-muted)]">إجمالي البند</span>
                        <span className="font-extrabold"><MoneyAmount plain value={lineTotal} /></span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="dsr-control bg-[var(--surface-hover)] p-3 space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">المجموع الفرعي</span>
                  <span className="font-bold"><MoneyAmount plain value={totals.subtotal} /></span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">الخصم</span>
                  <span className="font-bold text-[var(--error)]">− <MoneyAmount plain value={totals.discount} /></span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">الضريبة ({formatNumber(num(taxPercentage), 2)}%)</span>
                  <span className="font-bold"><MoneyAmount plain value={totals.tax} /></span>
                </div>
                <div className="flex justify-between border-t pt-2 text-base">
                  <span className="font-extrabold">الإجمالي</span>
                  <span className="font-extrabold bravo-pos-accent">
                    <MoneyAmount plain value={totals.total} />
                  </span>
                </div>
              </div>
            </CardShell>

            {/* الدفع */}
            <CardShell className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold flex items-center gap-2">
                  <CreditCard size={18} className="bravo-pos-accent" />
                  الدفع
                </h3>
                <span className="text-xs font-bold text-[var(--text-muted)]">
                  {payments.length} طريقة
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Button variant="primary" size="sm" bare type="button" onClick={fillFullCash}>
                  <Banknote size={15} />
                  دفع الكل نقدًا
                </Button>
                <Button variant="outline" size="sm" bare type="button" onClick={addPaymentRow}>
                  <Plus size={15} />
                  دفعة أخرى
                </Button>
              </div>

              <div className="space-y-2">
                {payments.map((row) => (
                  <div key={row.key} className="grid grid-cols-[1fr_1fr_auto] gap-1.5 items-center">
                    <Select
                      options={paymentMethods}
                      value={row.method}
                      onChange={(value) => patchPayment(row.key, { method: value })}
                    />
                    <NumberField
                      value={row.amount}
                      onChange={(value) => patchPayment(row.key, { amount: value })}
                      placeholder="المبلغ"
                    />
                    <Button variant="danger" size="sm"
                      bare
                      type="button"
                      
                      onClick={() => removePaymentRow(row.key)}
                      disabled={payments.length === 1}
                      ariaLabel="حذف الدفعة"
                    >
                      <X size={14} />
                    </Button>
                  </div>
                ))}
              </div>

              <label className="flex items-center gap-2 text-xs font-bold text-[var(--text-secondary)] select-none">
                <Checkbox bare checked={allowCredit} onChange={setAllowCredit} disabled={isCashCustomer} />
                السماح بالبيع الآجل (على حساب العميل)
              </label>

              <div className="dsr-control border border-[var(--border)] p-3 space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">المدفوع</span>
                  <span className="font-bold"><MoneyAmount plain value={totals.paid} /></span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">المتبقي</span>
                  <span className={`font-bold ${totals.remaining > 0 ? 'text-[var(--error)]' : 'text-[var(--success)]'}`}>
                    <MoneyAmount plain value={totals.remaining} />
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">الفكة</span>
                  <span className="font-bold"><MoneyAmount plain value={totals.change} /></span>
                </div>
              </div>

              <div className="grid grid-cols-[1fr_auto] gap-2 pos-checkout-actions">{/* PHONE-UI: يثبت أسفل شاشة الهاتف فقط عبر phone-ui.css */}
                <Button variant="primary"
                  bare
                  type="button"
                  
                  onClick={() => void checkout()}
                  disabled={!canCheckout}
                >
                  {saving ? (
                    <span className="loading-spinner w-4 h-4" />
                  ) : (
                    <CheckCircle2 size={17} />
                  )}
                  {saving ? 'جاري الحفظ...' : 'إتمام البيع'}
                </Button>
                <Button variant="outline"
                  bare
                  type="button"
                  
                  onClick={() => void holdCurrentSale()}
                  disabled={cart.length === 0 || busy === 'hold'}
                  ariaLabel="تعليق الفاتورة"
                >
                  <PauseCircle size={17} />
                </Button>
              </div>

              <Textarea
                bare
                className="min-h-[var(--p-px-64)]"
                placeholder="ملاحظات على الفاتورة (اختياري)"
                value={notes}
                onChange={setNotes}
              />
            </CardShell>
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
                    <p className="font-bold text-sm truncate">{held.label || 'فاتورة معلّقة'}</p>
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
                    <Trash2 size={15} />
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