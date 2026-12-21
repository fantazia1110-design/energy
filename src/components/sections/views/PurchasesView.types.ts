/* ============================================================
   أنواع شاشة المشتريات — مُستخرجة كما هي من PurchasesView.tsx
   ============================================================ */

export type PurchasesTab = 'orders' | 'receipts' | 'returns' | 'accounts' | 'report';

export interface SupplierRow {
  id: string;
  name: unknown;
  code: string | null;
  phone: string | null;
  balance: string;
}

export interface ItemRow {
  id: string;
  name: unknown;
  code: string | null;
  unitId?: string | null;
  unitSymbol?: string | null;
  unitName?: unknown;
  unitType?: string | null;
  type?: string | null;
  category?: string | null;
  categoryName?: unknown;
  capacity?: string | number | null;
  capacityUnitSymbol?: string | null;
  packageSize?: string | number | null;
  productType?: string | null;
  section?: string | null;
  sku?: string | null;
}

export interface PoRow {
  id: string;
  poNumber: string;
  section: string | null;
  supplierId: string;
  supplierName: string;
  orderDate: string;
  expectedDate: string | null;
  status: string;
  subtotal: string;
  discountAmount: string;
  taxAmount: string;
  total: string;
  paidAmount: string;
  notes: string | null;
  createdAt: string;
}

export interface PoLine {
  id: string;
  itemType: string;
  itemId: string;
  itemName: string;
  unitId: string | null;
  unitSymbol: string | null;
  quantity: string;
  unitPrice: string;
  discountAmount: string;
  lineTotal: string;
  receivedQuantity: string;
  notes: string | null;
}

export interface PoDetail extends PoRow {
  lines: PoLine[];
}

export interface GrnRow {
  id: string;
  grnNumber: string;
  section: string | null;
  poId: string | null;
  supplierId: string;
  supplierName: string;
  receiptDate: string;
  status: string;
  isCredit: boolean;
  total: string;
  notes: string | null;
  createdAt: string;
}

export interface AccountMovement {
  id: string;
  movementType: string;
  amount: string;
  balanceBefore: string;
  balanceAfter: string;
  referenceType: string;
  referenceId: string;
  description: string | null;
  createdAt: string;
}

export interface AccountData {
  supplier: { id: string; name: unknown; balance: string; code?: string | null; phone?: string | null };
  movements: AccountMovement[];
  receipts: Array<{ id: string; grnNumber: string; receiptDate: string; total: string; isCredit: boolean }>;
  payments: Array<{ id: string; amount: string; paymentMethod: string; paymentDate: string; referenceNumber: string | null; notes: string | null }>;
}

export interface SummaryRow {
  supplierId: string;
  supplierName: string;
  balance: string;
  totalReceived: string;
  totalPaid: string;
  ordersCount: number;
}

export interface OrderLineDraft {
  key: string;
  itemRef: string;
  quantity: string;
  unitPrice: string;
  /** DB unit id (UUID) إن وُجد للتوافق مع الخادم */
  unitId: string;
  /** رمز/اسم الوحدة (موحّد من إعدادات وحدات القياس) */
  unitLabel: string;
}

export interface ReceiveLineDraft {
  key: string;
  poLineId: string | null;
  itemType: string;
  itemId: string;
  name: string;
  orderedRemaining: string;
  quantity: string;
  unitPrice: string;
  batchNumber: string;
  expiryDate: string;
}
