/**
 * الفاتورة الإلكترونية ETA (مصلحة الضرائب المصرية) — بناء payload والتحقق منه.
 * دوال نقية بلا قاعدة بيانات وبلا أي إرسال خارجي أو بيانات اعتماد:
 * الإرسال والتوقيع الإلكتروني مرحلة لاحقة، وهذه الشريحة تنتج مستندًا
 * متسق الأرقام وتبلّغ عن كل نقص يمنع قبوله عند الإرسال مستقبلًا.
 *
 * شكل المستند يتبع مواصفة ETA (documentType I/C/D، إصدار 1.0):
 * issuer/receiver بعنوان branchID/governate/... وبنود invoiceLines
 * بضرائب taxableItems وإجماليات totalSalesAmount/netAmount/totalAmount.
 */
import { add, dec, div, gt, mul, percentOf, sub, toFixed, toNumber, type Dec } from './decimal';

export interface EtaAddress {
  branchID?: string;
  country: string;
  governate?: string;
  regionCity?: string;
  street?: string;
  buildingNumber?: string;
  postalCode?: string;
  floor?: string;
  room?: string;
  landmark?: string;
  additionalInformation?: string;
}

export interface EtaParty {
  /** B منشأة | P فرد | F أجنبي (للمستلم فقط) */
  type: 'B' | 'P' | 'F';
  /** الرقم الضريبي (9 أرقام للمنشأة) أو الرقم القومي للفرد */
  id: string;
  name: string;
  address: EtaAddress;
}

export interface EtaLineInput {
  description: string;
  itemType: 'GS1' | 'EGS';
  itemCode: string;
  /** كود وحدة UN/ECE: EA قطعة، KGM كيلو، LTR لتر... */
  unitType: string;
  quantity: string | number;
  /** سعر الوحدة بالجنيه (amountEGP) */
  unitValueEgp: string | number;
  currencySold?: string;
  /** سعر الوحدة بعملة البيع لو غير الجنيه */
  amountSold?: string | number;
  currencyExchangeRate?: string | number;
  discountAmount?: string | number;
  internalCode?: string;
  /** نسبة ضريبة القيمة المضافة % — صفر/غياب = بلا ضريبة على البند */
  taxRate?: string | number;
  taxType?: string;
  taxSubType?: string;
}

export interface EtaBuildInput {
  issuer: EtaParty;
  receiver: EtaParty;
  documentType?: 'I' | 'C' | 'D';
  documentTypeVersion?: string;
  dateTimeIssued: string;
  taxpayerActivityCode: string;
  internalID: string;
  purchaseOrderReference?: string;
  salesOrderReference?: string;
  /** خصم إضافي على مستوى المستند (extraDiscountAmount) */
  extraDiscountAmount?: string | number;
  lines: EtaLineInput[];
}

export interface EtaIssue {
  path: string;
  code: string;
  message: string;
}

export interface EtaValidation {
  errors: EtaIssue[];
  warnings: EtaIssue[];
}

/** أكواد وحدات UN/ECE الشائعة المقبولة في ETA. */
export const ETA_UNIT_TYPES = new Set([
  'EA', 'KGM', 'GRM', 'TNE', 'LTR', 'MLT', 'MTR', 'CMT', 'MMT', 'MTK', 'MTQ',
  'PK', 'BX', 'CT', 'PR', 'SET', 'DAY', 'HUR', 'MIN', 'C62', 'NAR', 'XPK',
]);

/** خريطة رمز/اسم وحدة البرنامج إلى كود ETA — الغائب يبقى خطأ تحقق صريحًا. */
const UNIT_SYMBOL_MAP: Record<string, string> = {
  'قطعة': 'EA', 'حبة': 'EA', 'عدد': 'EA', 'ea': 'EA', 'pc': 'EA', 'pcs': 'EA', 'piece': 'EA',
  'كجم': 'KGM', 'كيلو': 'KGM', 'كيلوجرام': 'KGM', 'kg': 'KGM',
  'جم': 'GRM', 'جرام': 'GRM', 'g': 'GRM', 'gm': 'GRM',
  'طن': 'TNE', 'ton': 'TNE', 't': 'TNE',
  'لتر': 'LTR', 'l': 'LTR', 'liter': 'LTR', 'litre': 'LTR',
  'مل': 'MLT', 'مللي': 'MLT', 'ml': 'MLT',
  'متر': 'MTR', 'm': 'MTR',
  'سم': 'CMT', 'cm': 'CMT',
  'عبوة': 'PK', 'علبة': 'BX', 'كرتونة': 'CT', 'زوج': 'PR', 'طقم': 'SET',
};

export function etaUnitTypeForSymbol(symbol: string | null | undefined): string | null {
  if (!symbol) return null;
  const key = String(symbol).trim().toLowerCase();
  if (ETA_UNIT_TYPES.has(key.toUpperCase())) return key.toUpperCase();
  return UNIT_SYMBOL_MAP[key] ?? null;
}

const money = (v: Dec): number => toNumber(toFixed(v, 2));
const round2 = (v: Dec): Dec => dec(toFixed(v, 2));

function cleanParty(party: EtaParty, isIssuer: boolean): Record<string, unknown> {
  const address: Record<string, unknown> = {
    ...(isIssuer ? { branchID: party.address.branchID || '0' } : {}),
    country: String(party.address.country || 'EG').toUpperCase(),
  };
  for (const key of ['governate', 'regionCity', 'street', 'buildingNumber', 'postalCode', 'floor', 'room', 'landmark', 'additionalInformation'] as const) {
    const value = party.address[key];
    if (value !== undefined && String(value).trim() !== '') address[key] = String(value).trim();
  }
  return {
    type: party.type,
    id: String(party.id || '').replace(/[\s-]/g, ''),
    name: String(party.name || '').trim(),
    address,
  };
}

/**
 * يبني مستند ETA متسق الإجماليات من مدخلات صريحة ثم يتحقق منه.
 * الضريبة تُحسب على صافي البند بعد توزيع الخصم الإضافي تناسبيًا.
 */
export function buildEtaDocument(input: EtaBuildInput): { payload: Record<string, unknown>; validation: EtaValidation } {
  const lines = Array.isArray(input.lines) ? input.lines : [];
  const extraDiscount = round2(dec(input.extraDiscountAmount ?? '0'));

  const prepared = lines.map((line) => {
    const quantity = dec(line.quantity);
    const unitEgp = dec(line.unitValueEgp);
    const salesTotal = round2(mul(quantity, unitEgp));
    const discount = round2(dec(line.discountAmount ?? '0'));
    const netTotal = sub(salesTotal, discount);
    return { line, quantity, unitEgp, salesTotal, discount, netTotal };
  });

  const totalSales = prepared.reduce<Dec>((s, l) => add(s, l.salesTotal), dec(0));
  const totalDiscount = prepared.reduce<Dec>((s, l) => add(s, l.discount), dec(0));
  const netAmount = sub(totalSales, totalDiscount);

  const taxByType = new Map<string, Dec>();
  const invoiceLines = prepared.map(({ line, quantity, unitEgp, salesTotal, discount, netTotal }) => {
    const taxRate = dec(line.taxRate ?? '0');
    const extraShare = gt(netAmount, 0) && gt(extraDiscount, 0)
      ? div(mul(extraDiscount, netTotal), netAmount)
      : dec(0);
    const taxBase = sub(netTotal, extraShare);
    const taxAmount = gt(taxRate, 0) ? round2(percentOf(taxBase, taxRate)) : dec(0);
    const taxType = line.taxType || 'T1';
    if (gt(taxRate, 0)) taxByType.set(taxType, add(taxByType.get(taxType) ?? dec(0), taxAmount));
    const currencySold = String(line.currencySold || 'EGP').toUpperCase();
    const unitValue: Record<string, unknown> = { currencySold, amountEGP: money(unitEgp) };
    if (currencySold !== 'EGP') {
      if (line.amountSold !== undefined) unitValue.amountSold = money(dec(line.amountSold));
      if (line.currencyExchangeRate !== undefined) {
        unitValue.currencyExchangeRate = toNumber(dec(line.currencyExchangeRate));
      }
    }
    return {
      description: String(line.description || '').trim(),
      itemType: line.itemType,
      itemCode: String(line.itemCode || '').trim(),
      unitType: String(line.unitType || '').trim().toUpperCase(),
      quantity: toNumber(quantity),
      ...(line.internalCode ? { internalCode: String(line.internalCode) } : {}),
      salesTotal: money(salesTotal),
      total: money(add(netTotal, taxAmount)),
      valueDifference: 0,
      totalTaxableFees: 0,
      netTotal: money(netTotal),
      itemsDiscount: 0,
      unitValue,
      discount: {
        rate: gt(salesTotal, 0) ? toNumber(div(mul(discount, dec(100)), salesTotal)) : 0,
        amount: money(discount),
      },
      taxableItems: gt(taxRate, 0)
        ? [{ taxType, subType: line.taxSubType || 'V009', rate: toNumber(taxRate), amount: money(taxAmount) }]
        : [],
    };
  });

  const taxTotals = [...taxByType.entries()].map(([taxType, amount]) => ({ taxType, amount: money(amount) }));
  const taxSum = taxTotals.reduce<Dec>((s, t) => add(s, dec(t.amount)), dec(0));
  const payload: Record<string, unknown> = {
    issuer: cleanParty(input.issuer, true),
    receiver: cleanParty(input.receiver, false),
    documentType: input.documentType || 'I',
    documentTypeVersion: input.documentTypeVersion || '1.0',
    dateTimeIssued: input.dateTimeIssued,
    taxpayerActivityCode: String(input.taxpayerActivityCode || '').trim(),
    internalID: String(input.internalID || '').trim(),
    ...(input.purchaseOrderReference ? { purchaseOrderReference: input.purchaseOrderReference } : {}),
    ...(input.salesOrderReference ? { salesOrderReference: input.salesOrderReference } : {}),
    invoiceLines,
    totalDiscountAmount: money(totalDiscount),
    totalSalesAmount: money(totalSales),
    netAmount: money(netAmount),
    taxTotals,
    totalAmount: money(add(sub(netAmount, extraDiscount), taxSum)),
    extraDiscountAmount: money(extraDiscount),
    totalItemsDiscountAmount: 0,
  };
  return { payload, validation: validateEtaDocument(payload) };
}

const isObj = (v: unknown): v is Record<string, unknown> =>
  Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const num = (v: unknown): Dec | null => {
  if (typeof v === 'number' && Number.isFinite(v)) return dec(v);
  if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v))) return dec(v);
  return null;
};
const near = (a: Dec, b: Dec, tolerance = '0.05'): boolean => {
  const diff = sub(a, b);
  return (diff < 0n ? dec(0) - diff : diff) <= dec(tolerance);
};

function validateParty(
  party: unknown,
  path: 'issuer' | 'receiver',
  errors: EtaIssue[]
): void {
  if (!isObj(party)) {
    errors.push({ path, code: 'party_missing', message: path === 'issuer' ? 'بيانات المُصدِر مطلوبة' : 'بيانات المستلم مطلوبة' });
    return;
  }
  const type = String(party.type || '');
  const allowed = path === 'issuer' ? ['B', 'P'] : ['B', 'P', 'F'];
  if (!allowed.includes(type)) {
    errors.push({ path: `${path}.type`, code: 'party_type', message: `نوع ${path === 'issuer' ? 'المُصدِر' : 'المستلم'} غير صالح` });
  }
  const id = String(party.id || '').replace(/[\s-]/g, '');
  if (type === 'B' && !/^\d{9}$/.test(id)) {
    errors.push({ path: `${path}.id`, code: 'tax_id', message: 'الرقم الضريبي للمنشأة يجب أن يكون 9 أرقام' });
  } else if (type === 'P' && !/^\d{14}$/.test(id)) {
    errors.push({ path: `${path}.id`, code: 'national_id', message: 'الرقم القومي للفرد يجب أن يكون 14 رقمًا' });
  } else if (type === 'F' && !id) {
    errors.push({ path: `${path}.id`, code: 'party_id', message: 'معرّف المستلم الأجنبي مطلوب' });
  }
  if (!String(party.name || '').trim()) {
    errors.push({ path: `${path}.name`, code: 'party_name', message: 'الاسم مطلوب' });
  }
  const address = party.address;
  if (!isObj(address)) {
    errors.push({ path: `${path}.address`, code: 'address_missing', message: 'العنوان مطلوب' });
    return;
  }
  if (path === 'issuer' && !String(address.branchID ?? '').trim()) {
    errors.push({ path: 'issuer.address.branchID', code: 'branch_id', message: 'كود الفرع (branchID) مطلوب للمُصدِر' });
  }
  if (!/^[A-Z]{2}$/.test(String(address.country || ''))) {
    errors.push({ path: `${path}.address.country`, code: 'country', message: 'كود الدولة يجب أن يكون حرفين (EG)' });
  }
  if (type !== 'F') {
    for (const key of ['governate', 'regionCity', 'street', 'buildingNumber'] as const) {
      if (!String(address[key] || '').trim()) {
        errors.push({ path: `${path}.address.${key}`, code: 'address_field', message: `حقل العنوان ${key} مطلوب` });
      }
    }
  }
}

/**
 * تحقق بنيوي وحسابي من مستند ETA جاهز (مبني هنا أو قادم من الخارج).
 * لا يتصل بالمصلحة ولا يوقّع؛ غياب التوقيع تحذير لأنه مطلوب قبل الإرسال فقط.
 */
export function validateEtaDocument(payload: unknown): EtaValidation {
  const errors: EtaIssue[] = [];
  const warnings: EtaIssue[] = [];
  if (!isObj(payload)) {
    return { errors: [{ path: '$', code: 'not_object', message: 'المستند يجب أن يكون كائن JSON' }], warnings };
  }

  validateParty(payload.issuer, 'issuer', errors);
  validateParty(payload.receiver, 'receiver', errors);

  if (!['I', 'C', 'D'].includes(String(payload.documentType || ''))) {
    errors.push({ path: 'documentType', code: 'document_type', message: 'نوع المستند يجب أن يكون I أو C أو D' });
  }
  const version = String(payload.documentTypeVersion || '');
  if (!['1.0', '0.9'].includes(version)) {
    errors.push({ path: 'documentTypeVersion', code: 'version', message: 'إصدار المستند يجب أن يكون 1.0' });
  } else if (version === '0.9') {
    warnings.push({ path: 'documentTypeVersion', code: 'version_old', message: 'الإصدار 0.9 قديم — يُفضّل 1.0' });
  }
  const issuedAt = Date.parse(String(payload.dateTimeIssued || ''));
  if (Number.isNaN(issuedAt)) {
    errors.push({ path: 'dateTimeIssued', code: 'issued_at', message: 'تاريخ/وقت الإصدار غير صالح (ISO 8601)' });
  } else if (issuedAt > Date.now() + 5 * 60 * 1000) {
    warnings.push({ path: 'dateTimeIssued', code: 'issued_future', message: 'تاريخ الإصدار في المستقبل' });
  }
  if (!/^\d{4}$/.test(String(payload.taxpayerActivityCode || ''))) {
    errors.push({ path: 'taxpayerActivityCode', code: 'activity_code', message: 'كود نشاط الممول يجب أن يكون 4 أرقام' });
  }
  if (!String(payload.internalID || '').trim()) {
    errors.push({ path: 'internalID', code: 'internal_id', message: 'الرقم الداخلي للمستند مطلوب' });
  }

  const lines = Array.isArray(payload.invoiceLines) ? payload.invoiceLines : null;
  if (!lines || lines.length === 0) {
    errors.push({ path: 'invoiceLines', code: 'lines_missing', message: 'يجب بند واحد على الأقل' });
    return { errors, warnings };
  }

  const extraDiscount = num(payload.extraDiscountAmount) ?? dec(0);
  let salesSum = dec(0);
  let discountSum = dec(0);
  let itemsDiscountSum = dec(0);
  const lineNets: Dec[] = [];
  const taxByType = new Map<string, Dec>();

  lines.forEach((raw, i) => {
    const at = `invoiceLines[${i}]`;
    if (!isObj(raw)) {
      errors.push({ path: at, code: 'line_not_object', message: 'البند غير صالح' });
      lineNets.push(dec(0));
      return;
    }
    if (!String(raw.description || '').trim()) {
      errors.push({ path: `${at}.description`, code: 'description', message: 'وصف البند مطلوب' });
    }
    const itemType = String(raw.itemType || '');
    const itemCode = String(raw.itemCode || '').trim();
    if (itemType === 'GS1') {
      if (!/^\d{8,14}$/.test(itemCode)) {
        errors.push({ path: `${at}.itemCode`, code: 'gs1_code', message: 'كود GS1 يجب أن يكون أرقامًا (8–14 رقمًا)' });
      }
    } else if (itemType === 'EGS') {
      if (!/^EGS-/i.test(itemCode)) {
        errors.push({ path: `${at}.itemCode`, code: 'egs_code', message: 'كود EGS يجب أن يبدأ بـ EGS-' });
      }
    } else {
      errors.push({ path: `${at}.itemType`, code: 'item_type', message: 'نوع كود الصنف يجب أن يكون GS1 أو EGS' });
    }
    if (!ETA_UNIT_TYPES.has(String(raw.unitType || '').toUpperCase())) {
      errors.push({ path: `${at}.unitType`, code: 'unit_type', message: 'كود وحدة القياس غير معروف في ETA' });
    }
    const quantity = num(raw.quantity);
    if (!quantity || !gt(quantity, 0)) {
      errors.push({ path: `${at}.quantity`, code: 'quantity', message: 'كمية البند يجب أن تكون أكبر من صفر' });
    }
    const unitValue = isObj(raw.unitValue) ? raw.unitValue : null;
    const amountEgp = unitValue ? num(unitValue.amountEGP) : null;
    if (!unitValue || !amountEgp || amountEgp < 0n) {
      errors.push({ path: `${at}.unitValue.amountEGP`, code: 'unit_value', message: 'سعر الوحدة بالجنيه مطلوب وغير سالب' });
    }
    const currencySold = String(unitValue?.currencySold || '');
    if (!/^[A-Z]{3}$/.test(currencySold)) {
      errors.push({ path: `${at}.unitValue.currencySold`, code: 'currency', message: 'عملة البيع يجب أن تكون كودًا من 3 حروف' });
    } else if (currencySold !== 'EGP') {
      const amountSold = num(unitValue?.amountSold);
      const rate = num(unitValue?.currencyExchangeRate);
      if (!amountSold || !gt(amountSold, 0) || !rate || !gt(rate, 0)) {
        errors.push({ path: `${at}.unitValue`, code: 'foreign_value', message: 'البيع بعملة أجنبية يتطلب amountSold وسعر الصرف' });
      }
    }
    const salesTotal = num(raw.salesTotal);
    const discountObj = isObj(raw.discount) ? raw.discount : null;
    const discount = discountObj ? num(discountObj.amount) : null;
    const netTotal = num(raw.netTotal);
    const itemsDiscount = num(raw.itemsDiscount) ?? dec(0);
    const total = num(raw.total);
    if (salesTotal === null || discount === null || netTotal === null || total === null) {
      errors.push({ path: at, code: 'line_amounts', message: 'مبالغ البند (salesTotal/discount/netTotal/total) مطلوبة' });
      lineNets.push(dec(0));
      return;
    }
    if (quantity && amountEgp && !near(salesTotal, mul(quantity, amountEgp))) {
      errors.push({ path: `${at}.salesTotal`, code: 'sales_total', message: 'إجمالي البند لا يساوي الكمية × سعر الوحدة' });
    }
    if (discount < 0n || gt(discount, salesTotal)) {
      errors.push({ path: `${at}.discount.amount`, code: 'discount', message: 'خصم البند غير صالح' });
    }
    if (!near(netTotal, sub(salesTotal, discount))) {
      errors.push({ path: `${at}.netTotal`, code: 'net_total', message: 'صافي البند لا يساوي الإجمالي ناقص الخصم' });
    }
    salesSum = add(salesSum, salesTotal);
    discountSum = add(discountSum, discount);
    itemsDiscountSum = add(itemsDiscountSum, itemsDiscount);
    lineNets.push(netTotal);

    const taxable = Array.isArray(raw.taxableItems) ? raw.taxableItems : [];
    let taxableSum = dec(0);
    taxable.forEach((taxRaw, j) => {
      const tat = `${at}.taxableItems[${j}]`;
      if (!isObj(taxRaw)) {
        errors.push({ path: tat, code: 'tax_not_object', message: 'بند الضريبة غير صالح' });
        return;
      }
      const taxType = String(taxRaw.taxType || '');
      if (!/^T\d+$/.test(taxType)) {
        errors.push({ path: `${tat}.taxType`, code: 'tax_type', message: 'نوع الضريبة يجب أن يكون مثل T1' });
      }
      if (!/^[A-Z]\d{3}$/.test(String(taxRaw.subType || ''))) {
        errors.push({ path: `${tat}.subType`, code: 'tax_subtype', message: 'النوع الفرعي للضريبة يجب أن يكون مثل V009' });
      }
      const rate = num(taxRaw.rate);
      const amount = num(taxRaw.amount);
      if (!rate || rate < 0n || gt(rate, dec(100)) || !amount || amount < 0n) {
        errors.push({ path: tat, code: 'tax_amount', message: 'نسبة/قيمة الضريبة غير صالحة' });
        return;
      }
      taxableSum = add(taxableSum, amount);
      taxByType.set(taxType, add(taxByType.get(taxType) ?? dec(0), amount));
    });
    if (!near(total, sub(add(netTotal, taxableSum), itemsDiscount))) {
      errors.push({ path: `${at}.total`, code: 'line_total', message: 'إجمالي البند لا يساوي الصافي + الضريبة' });
    }
  });

  // ضريبة كل بند على صافيّه بعد نصيبه من الخصم الإضافي
  const netAmountExpected = sub(salesSum, discountSum);
  lines.forEach((raw, i) => {
    if (!isObj(raw) || !Array.isArray(raw.taxableItems)) return;
    const extraShare = gt(netAmountExpected, 0) && gt(extraDiscount, 0)
      ? div(mul(extraDiscount, lineNets[i]), netAmountExpected)
      : dec(0);
    const taxBase = sub(lineNets[i], extraShare);
    raw.taxableItems.forEach((taxRaw, j) => {
      if (!isObj(taxRaw)) return;
      const rate = num(taxRaw.rate);
      const amount = num(taxRaw.amount);
      if (rate && amount && !near(amount, percentOf(taxBase, rate))) {
        errors.push({
          path: `invoiceLines[${i}].taxableItems[${j}].amount`,
          code: 'tax_calc',
          message: 'قيمة الضريبة لا تساوي النسبة × صافي البند بعد الخصم الإضافي',
        });
      }
    });
  });

  const header = (key: string): Dec | null => num(payload[key]);
  const totalSales = header('totalSalesAmount');
  const totalDiscount = header('totalDiscountAmount');
  const netAmount = header('netAmount');
  const totalAmount = header('totalAmount');
  const totalItemsDiscount = header('totalItemsDiscountAmount') ?? dec(0);
  if (totalSales === null || !near(totalSales, salesSum)) {
    errors.push({ path: 'totalSalesAmount', code: 'total_sales', message: 'إجمالي المبيعات لا يساوي مجموع البنود' });
  }
  if (totalDiscount === null || !near(totalDiscount, discountSum)) {
    errors.push({ path: 'totalDiscountAmount', code: 'total_discount', message: 'إجمالي الخصم لا يساوي مجموع خصومات البنود' });
  }
  if (netAmount === null || !near(netAmount, netAmountExpected)) {
    errors.push({ path: 'netAmount', code: 'net_amount', message: 'الصافي لا يساوي المبيعات ناقص الخصم' });
  }
  if (!near(totalItemsDiscount, itemsDiscountSum)) {
    errors.push({ path: 'totalItemsDiscountAmount', code: 'items_discount', message: 'إجمالي خصم الأصناف لا يساوي مجموع البنود' });
  }
  if (extraDiscount < 0n || gt(extraDiscount, netAmountExpected)) {
    errors.push({ path: 'extraDiscountAmount', code: 'extra_discount', message: 'الخصم الإضافي أكبر من الصافي' });
  }
  const taxTotals = Array.isArray(payload.taxTotals) ? payload.taxTotals : [];
  let taxSum = dec(0);
  const seenTaxTypes = new Set<string>();
  taxTotals.forEach((taxRaw, i) => {
    if (!isObj(taxRaw)) {
      errors.push({ path: `taxTotals[${i}]`, code: 'tax_total', message: 'إجمالي ضريبة غير صالح' });
      return;
    }
    const taxType = String(taxRaw.taxType || '');
    const amount = num(taxRaw.amount);
    seenTaxTypes.add(taxType);
    if (!amount || !near(amount, taxByType.get(taxType) ?? dec(0))) {
      errors.push({ path: `taxTotals[${i}].amount`, code: 'tax_total', message: 'إجمالي الضريبة لا يساوي مجموع بنودها' });
    }
    if (amount) taxSum = add(taxSum, amount);
  });
  for (const taxType of taxByType.keys()) {
    if (!seenTaxTypes.has(taxType)) {
      errors.push({ path: 'taxTotals', code: 'tax_total_missing', message: `إجمالي ضريبة ${taxType} مفقود` });
    }
  }
  if (totalAmount === null || !near(totalAmount, add(sub(netAmountExpected, extraDiscount), taxSum))) {
    errors.push({ path: 'totalAmount', code: 'total_amount', message: 'إجمالي المستند لا يساوي الصافي ناقص الخصم الإضافي زائد الضريبة' });
  }

  const signatures = payload.signatures;
  if (!Array.isArray(signatures) || signatures.length === 0) {
    warnings.push({ path: 'signatures', code: 'signature_missing', message: 'التوقيع الإلكتروني مطلوب قبل الإرسال للمصلحة (غير مُنفّذ في هذه المرحلة)' });
  }
  return { errors, warnings };
}
