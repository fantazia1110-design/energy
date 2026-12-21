/**
 * حسابات سلامة الأرقام (P0) — دوال نقية قابلة للاختبار الذهبي.
 * كل القيم Dec (bigint ×10^6)؛ لا تحويل لنص إلا عبر toFixed.
 */
import { add, dec, div, gt, mul, sub, toFixed, type Dec } from './decimal';

/** كمية العجز كنص جاهز لقاعدة البيانات — أبدًا shortage.toString() (×1,000,000). */
export function shortageQuantityString(requiredQty: Dec, available: Dec): string {
  const shortage = sub(requiredQty, available);
  return toFixed(gt(shortage, 0) ? shortage : dec(0), 6);
}

/** سعر وحدة العجز كنص — unitPrice Dec لا يُمرَّر بـString(). */
export function decToDbString(value: Dec | string | number | null | undefined): string {
  return toFixed(dec(value ?? '0'), 6);
}

export interface PackagingBomRow {
  packagingItemId: string;
  quantity: string;
}

/**
 * عبوة مختارة من شاشة الإنتاج تُضاف/تُبقى ضمن بوم التعبئة الكامل،
 * ولا تستبدله: الغطاء/المضخة/الملصق/الكرتونة المرتبطة بالمنتج تظل
 * تُفحص وتُحجز وتُستهلك وتُكلَّف.
 */
export function mergeSelectedPackaging<T extends PackagingBomRow>(rows: T[], selectedPackagingId?: string | null): Array<T | PackagingBomRow> {
  if (!selectedPackagingId) return [...rows];
  if (rows.some((r) => r.packagingItemId === selectedPackagingId)) return [...rows];
  return [...rows, { packagingItemId: selectedPackagingId, quantity: '1' }];
}

/** متوسط مرجّح متحرك. كمية قديمة صفر/سالبة ⇒ تكلفة الوارد وحدها. */
export function movingAverageCost(oldQty: Dec, oldAvg: Dec, inQty: Dec, inUnitCost: Dec): Dec {
  if (!gt(inQty, 0)) return oldAvg;
  if (!gt(oldQty, 0)) return inUnitCost;
  return div(add(mul(oldQty, oldAvg), mul(inQty, inUnitCost)), add(oldQty, inQty));
}

/** توزيع مبلغ (شحن/جمارك/خصم أمر) على البنود بنسبة قيمتها؛ الباقي للبند الأخير. */
export function allocateByValue(values: Dec[], amount: Dec): Dec[] {
  if (values.length === 0) return [];
  const total = values.reduce<bigint>((s, v) => s + (v > 0n ? v : 0n), 0n);
  if (!gt(total, 0) || amount === 0n) return values.map(() => dec(0));
  const shares: Dec[] = [];
  let assigned = dec(0);
  values.forEach((v, i) => {
    if (i === values.length - 1) {
      shares.push(sub(amount, assigned));
    } else {
      const share = div(mul(amount, v > 0n ? v : dec(0)), total);
      shares.push(share);
      assigned = add(assigned, share);
    }
  });
  return shares;
}

export interface ReceiptLineCostInput {
  /** الكمية بوحدة الشراء كما أُدخلت */
  purchaseQty: Dec;
  /** سعر وحدة الشراء بعملة الاستلام */
  unitPrice: Dec;
  /** الكمية بعد التحويل لوحدة التخزين */
  stockQty: Dec;
  /** سعر الصرف: وحدات العملة الأساسية لكل وحدة من عملة الاستلام */
  exchangeRate: Dec;
  /** خصم البند بعملة الاستلام */
  lineDiscount?: Dec;
  /** نصيب البند من خصم الأمر بعملة الاستلام */
  orderDiscountShare?: Dec;
  /** نصيب البند من الشحن+الجمارك بعملة الاستلام */
  landedShare?: Dec;
  /** نصيب البند من الضريبة بعملة الاستلام (لا تدخل تكلفة المخزون) */
  taxShare?: Dec;
}

export interface ReceiptLineCost {
  /** قيمة المخزون بالعملة الأساسية شاملة landed وبعد الخصم */
  inventoryValueBase: Dec;
  /** المستحق للمورد عن البضاعة بالأساسية (بعد الخصم + الضريبة، بلا شحن/جمارك) */
  payableBase: Dec;
  /** تكلفة وحدة التخزين بالأساسية — ما يدخل متوسط التكلفة */
  unitCostBase: Dec;
}

export function receiptLineCost(input: ReceiptLineCostInput): ReceiptLineCost {
  const rate = gt(input.exchangeRate, 0) ? input.exchangeRate : dec(1);
  const gross = mul(input.purchaseQty, input.unitPrice);
  const discounts = add(input.lineDiscount ?? dec(0), input.orderDiscountShare ?? dec(0));
  const netGoods = sub(gross, discounts);
  const inventoryForeign = add(netGoods, input.landedShare ?? dec(0));
  const payableForeign = add(netGoods, input.taxShare ?? dec(0));
  const inventoryValueBase = mul(inventoryForeign, rate);
  return {
    inventoryValueBase,
    payableBase: mul(payableForeign, rate),
    unitCostBase: gt(input.stockQty, 0) ? div(inventoryValueBase, input.stockQty) : dec(0),
  };
}

/** تكلفة رصيد افتتاحي/إضافة يدوية: التكلفة المُدخلة، وإلا السعر الحالي، وإلا المتوسط القائم. */
export function openingUnitCost(input: {
  explicitCost?: Dec | string | number | null;
  currentPrice?: Dec | string | number | null;
  existingAvg?: Dec | string | number | null;
}): Dec {
  const explicit = dec(input.explicitCost ?? '0');
  if (gt(explicit, 0)) return explicit;
  const price = dec(input.currentPrice ?? '0');
  if (gt(price, 0)) return price;
  return dec(input.existingAvg ?? '0');
}

/** متوسط تكلفة المنتج بعد إخراج دفعة إنتاج. */
export function productAvgAfterOutput(oldQty: Dec, oldAvg: Dec, outputQty: Dec, costPerUnit: Dec): Dec {
  return movingAverageCost(oldQty, oldAvg, outputQty, costPerUnit);
}

/** تكلفة وحدة البيع (COGS): المتوسط أولًا، ثم آخر تكلفة إنتاج، ثم سعر الشراء. */
export function cogsUnitCost(product: {
  avgCost?: string | number | null;
  productionCost?: string | number | null;
  purchasePrice?: string | number | null;
}): Dec {
  const avg = dec(product.avgCost ?? '0');
  if (gt(avg, 0)) return avg;
  const prod = dec(product.productionCost ?? '0');
  if (gt(prod, 0)) return prod;
  return dec(product.purchasePrice ?? '0');
}

/** كمية الاستهلاك عند الإكمال: الجيد + الهالك الفعلي (الهالك يُستهلك ولا يبقى وهميًا). */
export function consumptionQuantity(actualQuantity: Dec, wastage: Dec): Dec {
  return add(actualQuantity, gt(wastage, 0) ? wastage : dec(0));
}

/** هالك المعمل المخطط ككمية قطع إضافية فوق المخطط. */
export function labWastageQuantity(plannedQuantity: Dec, wastagePercent: Dec): Dec {
  if (!gt(wastagePercent, 0)) return dec(0);
  return div(mul(plannedQuantity, wastagePercent), dec(100));
}

/** القيد الأصلي الملغي (reversed) وقيد عكسه (posted) يُجمعان معًا فيصفر الصافي. */
export function journalStatusCountsInReports(status: string | null | undefined): boolean {
  return status === 'posted' || status === 'reversed';
}

export interface IncomeRow {
  code: string;
  type: string;
  d: string;
  c: string;
  normal_balance: string;
}

/**
 * قائمة الدخل: مردودات المبيعات (4200، طبيعتها مدينة) تُخصم من المبيعات
 * ولا تُجمع ضمن الإيرادات ثم تُخصم مرة واحدة فيبقى الصافي = المبيعات كاملة.
 */
export function incomeStatementTotals(rows: IncomeRow[]) {
  const natural = (r: IncomeRow) =>
    r.normal_balance === 'credit' ? sub(dec(r.c), dec(r.d)) : sub(dec(r.d), dec(r.c));
  const salesReturns = rows.filter((r) => r.code === '4200').reduce<bigint>((s, r) => s + natural(r), 0n);
  const revenue = rows
    .filter((r) => r.type === 'revenue' && r.code !== '4200')
    .reduce<bigint>((s, r) => s + natural(r), 0n);
  const expenses = rows.filter((r) => r.type === 'expense').reduce<bigint>((s, r) => s + natural(r), 0n);
  const cogs = rows.filter((r) => r.code === '5100').reduce<bigint>((s, r) => s + natural(r), 0n);
  const operating = sub(expenses, cogs);
  const netSales = sub(revenue, salesReturns);
  return {
    salesReturns,
    revenue,
    cogs,
    operating,
    netSales,
    grossProfit: sub(netSales, cogs),
    netProfit: sub(sub(netSales, cogs), operating),
  };
}

/** نصيب المرتجع من ضريبة الفاتورة بنسبة صافي المرتجع إلى الخاضع للضريبة. */
export function returnTaxShare(netReturn: Dec, invoiceTax: Dec, invoiceTaxable: Dec): Dec {
  if (!gt(invoiceTax, 0) || !gt(invoiceTaxable, 0) || !gt(netReturn, 0)) return dec(0);
  return div(mul(netReturn, invoiceTax), invoiceTaxable);
}

/** تحويل مبلغ بعملة العملية إلى العملة الأساسية بسعر الصرف المثبّت. */
export function toBaseCurrency(amount: Dec, exchangeRate: Dec): Dec {
  return mul(amount, gt(exchangeRate, 0) ? exchangeRate : dec(1));
}

export interface SaleBaseAmounts {
  subtotal: Dec;
  discount: Dec;
  taxable: Dec;
  tax: Dec;
  total: Dec;
  paid: Dec;
  remaining: Dec;
  profit: Dec;
}

/**
 * مبيعات بعملة أجنبية (مرآة الاستلام في المشتريات): المبالغ المُدخلة بعملة
 * الفاتورة، والمخزَّن/المرحَّل/رصيد العميل بالعملة الأساسية. التكلفة أصلًا
 * بالأساسية (متوسط التكلفة)، فالربح = الخاضع بالأساسية − التكلفة.
 */
export function saleAmountsBase(input: {
  subtotal: Dec;
  discount: Dec;
  tax: Dec;
  paid: Dec;
  costTotal: Dec;
  exchangeRate: Dec;
}): SaleBaseAmounts {
  const rate = gt(input.exchangeRate, 0) ? input.exchangeRate : dec(1);
  const subtotal = mul(input.subtotal, rate);
  const discount = mul(input.discount, rate);
  const taxable = sub(subtotal, discount);
  const tax = mul(input.tax, rate);
  const total = add(taxable, tax);
  const paid = mul(input.paid, rate);
  return {
    subtotal,
    discount,
    taxable,
    tax,
    total,
    paid,
    remaining: sub(total, paid),
    profit: sub(taxable, input.costTotal),
  };
}

export interface WarehouseStockRow {
  warehouseId: string;
  quantity: Dec;
  reservedQuantity: Dec;
}

/**
 * توزيع صرف على أرصدة المستودعات (الأكبر أولًا) دون رصيد سالب ودون قصّ صامت:
 * يرجع null لو مجموع المتاح لا يغطي الكمية — والمستدعي يفشل المعاملة كلها.
 * ignoreReserved لاستهلاك المحجوز نفسه (الحجز يُستهلك مع الصرف).
 */
export function allocateWarehouseOutbound(
  rows: WarehouseStockRow[],
  quantity: Dec,
  options: { ignoreReserved?: boolean } = {},
): Array<{ warehouseId: string; take: Dec }> | null {
  if (!gt(quantity, 0)) return [];
  const capacity = (r: WarehouseStockRow) =>
    options.ignoreReserved ? r.quantity : sub(r.quantity, r.reservedQuantity);
  const sorted = [...rows]
    .filter((r) => gt(capacity(r), 0))
    .sort((a, b) => (capacity(b) > capacity(a) ? 1 : capacity(b) < capacity(a) ? -1 : 0));
  const totalAvailable = sorted.reduce<bigint>((s, r) => s + capacity(r), 0n);
  if (totalAvailable < quantity) return null;
  const allocations: Array<{ warehouseId: string; take: Dec }> = [];
  let left = quantity;
  for (const row of sorted) {
    if (!gt(left, 0)) break;
    const take = capacity(row) < left ? capacity(row) : left;
    allocations.push({ warehouseId: row.warehouseId, take });
    left = sub(left, take);
  }
  return allocations;
}
