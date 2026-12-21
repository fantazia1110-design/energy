import { MODULE_COLORS } from '@/config/sections';
import { formatCurrency } from '@/lib/display-format';
import { parseLocalizedNumber } from '@/lib/utils';
import { POSP_COLORS } from '@/design/palette/screens/pos';

/* ============================================================
   الأنواع
   ============================================================ */

export type PosSection = 'detergents' | 'cosmetics' | 'perfumes';

export interface PosProduct {
  id: string;
  code: string | null;
  name: { ar: string; en?: string };
  barcode: string | null;
  section: string | null;
  retailPrice: string | null;
  wholesalePrice: string | null;
  currentQuantity: string | null;
  reservedQuantity: string | null;
  availableQuantity: string;
  images?: string[];
  emoji?: string | null;
  packageSize?: string | null;
}

export interface CartItem {
  key: string;
  product: PosProduct;
  quantity: string;
  unitPrice: string;
  discount: string;
}

export interface PaymentRow {
  key: string;
  method: string;
  amount: string;
}

export interface CustomerRow {
  id: string;
  code: string | null;
  name: { ar: string; en?: string };
  phone: string | null;
  isSystem?: boolean;
  priceListId?: string | null;
}

export interface ShiftRow {
  id: string;
  section: string | null;
  openedAt: string;
  closedAt: string | null;
  openingCash: string;
  expectedCash: string;
  countedCash: string | null;
  difference: string | null;
  status: string;
  notes: string | null;
}

export interface ShiftStats {
  shiftId: string;
  invoicesCount: number;
  salesTotal: string;
  paidTotal: string;
  creditTotal: string;
  returnsTotal: string;
  refundTotal: string;
  cashSales: string;
  nonCashSales: string;
  expectedCash: string;
  openingCash: string;
  paymentBreakdown: Record<string, string>;
}

export interface HeldSale {
  id: string;
  label: string | null;
  section: string | null;
  shiftId: string | null;
  payload: unknown;
  createdAt: string;
}

export interface HeldPayload {
  items: CartItem[];
  customerId: string;
  discountAmount: string;
  taxPercentage: string;
  payments: PaymentRow[];
  notes: string;
  allowCredit: boolean;
  priceType?: '' | 'retail' | 'wholesale';
  priceListId?: string;
  manualPrice?: boolean;
}

export interface InvoiceSummary {
  id: string;
  invoiceNumber: string;
  customerName?: unknown;
  invoiceDate?: string;
  createdAt?: string;
  total: string;
  paidAmount?: string;
  remainingAmount?: string;
  discountAmount?: string;
  status: string;
}

export interface InvoiceItemRow {
  id: string;
  productId: string;
  productName?: unknown;
  productCode?: string | null;
  quantity: string;
  unitPrice: string;
  total: string;
}

export interface InvoiceDetail extends InvoiceSummary {
  items: InvoiceItemRow[];
  payments?: Array<{ method: string; amount: string }>;
  customerName?: unknown;
}

export interface ReceiptLine {
  name: string;
  quantity: string;
  unitPrice: string;
  discount: string;
  total: string;
}

export interface ReceiptState {
  invoiceNumber: string;
  date: string;
  customerName: string;
  items: ReceiptLine[];
  subtotal: string;
  discount: string;
  tax: string;
  total: string;
  paid: string;
  change: string;
  remaining: string;
  payments: Array<{ method: string; amount: string }>;
}

export const SC = MODULE_COLORS.pos.main;
export const SC_LIGHT = MODULE_COLORS.pos.light;
/* ألوان دلالية مركزية — تُقرأ من توكنز التصميم لا من قيم hex محلية. */
export const DANGER = 'var(--ds-tone-out)';
export const DANGER_LIGHT = 'var(--ds-notice-danger-bg)';

export const paymentMethods = [
  { value: 'cash', label: 'نقدي' },
  { value: 'bank_transfer', label: 'تحويل / شبكة' },
  { value: 'vodafone_cash', label: 'فودافون كاش' },
  { value: 'instapay', label: 'إنستا باي' },
  { value: 'other', label: 'أخرى' },
];

export const methodLabel = (method: string) =>
  paymentMethods.find((m) => m.value === method)?.label || method;

export const sections: Array<{ value: PosSection; label: string }> = [
  { value: 'detergents', label: 'قسم المنظفات' },
  { value: 'cosmetics', label: 'قسم التجميل' },
  { value: 'perfumes', label: 'قسم العطور' },
];

export const PRINT_CSS = `
@media print {
  body * { visibility: hidden !important; }
  #pos-receipt-print, #pos-receipt-print * { visibility: visible !important; }
  #pos-receipt-print {
    position: fixed; inset: 0; width: 80mm; min-height: 100mm;
    padding: var(--p-px-8); background: ${POSP_COLORS.white}; color: ${POSP_COLORS.black};
    font-family: var(--font-en); direction: rtl;
  }
  #pos-receipt-print table { width: 100%; border-collapse: collapse; }
  #pos-receipt-print th, #pos-receipt-print td { padding: var(--p-px-2) 0; font-size: var(--p-px-11); }
  #pos-receipt-print .receipt-line { border-top: var(--p-px-1) dashed ${POSP_COLORS.black}; margin: var(--p-px-4) 0; }
}
`;

let rowCounter = 0;
export const newKey = () => `row-${Date.now()}-${rowCounter++}`;
export const emptyPayment = (): PaymentRow => ({ key: newKey(), method: 'cash', amount: '' });
export const num = (value: string | number | null | undefined) => {
  const parsed = parseLocalizedNumber(value ?? '');
  return Number.isFinite(parsed) ? parsed : 0;
};
export const money = (value: string | number | null | undefined) => formatCurrency(num(value));

export function toPosProduct(row: Record<string, unknown>): PosProduct {
  const current = String(row.currentQuantity ?? '0');
  const reserved = String(row.reservedQuantity ?? '0');
  const available =
    row.availableQuantity != null
      ? String(row.availableQuantity)
      : String(Math.max(0, Number(current) - Number(reserved)));
  return {
    id: String(row.id),
    code: row.code == null ? null : String(row.code),
    name: (row.name as { ar: string; en?: string }) || { ar: 'بدون اسم' },
    barcode: row.barcode == null ? null : String(row.barcode),
    section: row.section == null ? null : String(row.section),
    retailPrice: row.retailPrice == null ? null : String(row.retailPrice),
    wholesalePrice: row.wholesalePrice == null ? null : String(row.wholesalePrice),
    currentQuantity: current,
    reservedQuantity: reserved,
    availableQuantity: available,
    images: Array.isArray(row.images) ? row.images.filter((image): image is string => typeof image === 'string' && image.trim().length > 0) : [],
    emoji: typeof row.emoji === 'string' ? row.emoji : null,
    packageSize: row.packageSize == null ? null : String(row.packageSize),
  };
}

export function isHeldPayload(value: unknown): value is HeldPayload {
  if (!value || typeof value !== 'object') return false;
  const payload = value as HeldPayload;
  return Array.isArray(payload.items) && payload.items.every((item) => item && item.product && item.product.id);
}
