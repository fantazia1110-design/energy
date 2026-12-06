/**
 * خدمة باركودات المنتجات — عدة باركودات لكل منتج (Code128 / EAN-13).
 * products.barcode يبقى عموداً رئيسياً/قديماً ويُزامَن مع الصف الأساسي في product_barcodes.
 * كل العمليات داخل معاملة واحدة من المستدعي.
 */
import { and, asc, eq, ne, sql } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import { productBarcodes, products } from '@/db/schema';
import type { DbExecutor } from './server-db';

export type BarcodeType = 'code128' | 'ean13';

export class BarcodeError extends Error {
  status = 400;
  details?: unknown;
  constructor(message: string, details?: unknown) {
    super(message);
    this.name = 'BarcodeError';
    this.details = details;
    if (details && typeof details === 'object' && 'status' in details) {
      const status = Number((details as { status?: unknown }).status);
      if (Number.isInteger(status) && status >= 400 && status <= 599) this.status = status;
    }
  }
}

const MAX_BARCODE_LENGTH = 100;
const PRINTABLE_ASCII_RE = /^[\x20-\x7E]+$/;
const EAN13_RE = /^\d{13}$/;
const TWELVE_DIGITS_RE = /^\d{12}$/;

function isUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const code = (error as { code?: unknown }).code;
  if (code === '23505') return true;
  const cause = (error as { cause?: unknown }).cause;
  return Boolean(cause && typeof cause === 'object' && (cause as { code?: unknown }).code === '23505');
}

function asBarcodeError(error: unknown): BarcodeError {
  if (error instanceof BarcodeError) return error;
  if (isUniqueViolation(error)) {
    return new BarcodeError('هذا الباركود مسجّل مسبقاً', { status: 409 });
  }
  return error instanceof Error ? new BarcodeError(error.message) : new BarcodeError('حدث خطأ في الباركود');
}

export function normalizeBarcodeType(value: unknown): BarcodeType {
  if (value === undefined || value === null || value === '') return 'code128';
  if (typeof value !== 'string') throw new BarcodeError('نوع الباركود يجب أن يكون Code128 أو EAN-13');
  const normalized = value.trim().toLowerCase();
  if (normalized === 'code128' || normalized === 'code-128' || normalized === 'c128') return 'code128';
  if (normalized === 'ean13' || normalized === 'ean-13' || normalized === 'ean 13') return 'ean13';
  throw new BarcodeError('نوع الباركود غير معروف (code128 أو ean13)');
}

export function normalizeBarcode(value: unknown): string {
  if (typeof value !== 'string') throw new BarcodeError('الباركود مطلوب');
  const barcode = value.trim();
  if (!barcode) throw new BarcodeError('الباركود مطلوب');
  if (barcode.length > MAX_BARCODE_LENGTH) {
    throw new BarcodeError(`الباركود يجب ألا يتجاوز ${MAX_BARCODE_LENGTH} حرفاً`);
  }
  if (/[\u0000-\u001F\u007F]/.test(barcode)) {
    throw new BarcodeError('الباركود يحتوي على أحرف تحكم غير مقبولة');
  }
  return barcode;
}

export function ean13CheckDigit(firstTwelve: string): string {
  const digits = firstTwelve.trim();
  if (!TWELVE_DIGITS_RE.test(digits)) {
    throw new BarcodeError('EAN-13 يجب أن يبدأ بـ 12 رقماً قبل رقم التحقق');
  }
  let sum = 0;
  for (let i = 0; i < 12; i += 1) {
    const digit = Number(digits[i]);
    sum += i % 2 === 0 ? digit : digit * 3;
  }
  return String((10 - (sum % 10)) % 10);
}

export function isValidEan13(value: string): boolean {
  const barcode = value.trim();
  if (!EAN13_RE.test(barcode)) return false;
  return ean13CheckDigit(barcode.slice(0, 12)) === barcode[12];
}

export function validateBarcodeForType(barcode: string, type: BarcodeType): string {
  const value = normalizeBarcode(barcode);
  if (type === 'ean13') {
    if (!EAN13_RE.test(value)) {
      throw new BarcodeError('EAN-13 يجب أن يكون 13 رقماً بالضبط');
    }
    if (!isValidEan13(value)) {
      throw new BarcodeError('رقم EAN-13 غير صحيح (رقم التحقق لا يطابق)');
    }
    return value;
  }

  if (!PRINTABLE_ASCII_RE.test(value)) {
    throw new BarcodeError('باركود Code128 يجب أن يكون نصاً قابلاً للطباعة (ASCII) بطول 1–100 حرف');
  }
  return value;
}

/** النوع المستنتج للحقل القديم products.barcode: رقم EAN-13 صحيح → ean13، وإلا code128 */
export function inferBarcodeType(barcode: string): BarcodeType {
  const value = barcode.trim();
  if (EAN13_RE.test(value) && isValidEan13(value)) return 'ean13';
  return 'code128';
}

function randomDigits(length: number): string {
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += String(Math.floor(Math.random() * 10));
  }
  return out;
}

/** توليد مرشح Code128 فريد — تُتحقق الفرادة في قاعدة البيانات عند الإضافة */
export function generateCode128(prefix?: string | null): string {
  const cleanPrefix = (prefix || 'BC').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '') || 'BC';
  const suffix = `${Date.now().toString(36).toUpperCase()}${randomDigits(4)}`;
  return `${cleanPrefix}-${suffix}`.slice(0, MAX_BARCODE_LENGTH);
}

/** توليد مرشح EAN-13 برقم تحقق صحيح (بادئة 622 + 9 أرقام عشوائية) */
export function generateEan13(): string {
  const firstTwelve = `622${randomDigits(9)}`;
  return `${firstTwelve}${ean13CheckDigit(firstTwelve)}`;
}

async function loadProduct(tx: DbExecutor, productId: string) {
  const [product] = await (tx as DbExecutor)
    .select()
    .from(products)
    .where(eq(products.id, productId))
    .limit(1);
  if (!product) throw new BarcodeError('المنتج غير موجود', { status: 404 });
  return product;
}

async function assertBarcodeAvailable(
  tx: DbExecutor,
  barcode: string,
  productId: string,
  options?: { allowSameProduct?: boolean }
): Promise<void> {
  const [existingRow] = await (tx as DbExecutor)
    .select({ productId: productBarcodes.productId, id: productBarcodes.id })
    .from(productBarcodes)
    .where(eq(productBarcodes.barcode, barcode))
    .limit(1);
  if (existingRow && !(options?.allowSameProduct && existingRow.productId === productId)) {
    throw new BarcodeError('هذا الباركود مسجّل مسبقاً', {
      status: 409,
      existingProductId: existingRow.productId,
      existingBarcodeId: existingRow.id,
    });
  }

  const [legacy] = await (tx as DbExecutor)
    .select({ id: products.id })
    .from(products)
    .where(and(eq(products.barcode, barcode), ne(products.id, productId)))
    .limit(1);
  if (legacy) {
    throw new BarcodeError('هذا الباركود مسجّل كباركود رئيسي لمنتج آخر', {
      status: 409,
      existingProductId: legacy.id,
    });
  }
}

async function demoteProductBarcodes(tx: DbExecutor, productId: string): Promise<void> {
  await (tx as DbExecutor)
    .update(productBarcodes)
    .set({ isPrimary: false })
    .where(eq(productBarcodes.productId, productId));
}

export async function listProductBarcodes(tx: DbExecutor, productId: string) {
  await loadProduct(tx, productId);
  return (tx as DbExecutor)
    .select()
    .from(productBarcodes)
    .where(eq(productBarcodes.productId, productId))
    .orderBy(sql`${productBarcodes.isPrimary} DESC`, asc(productBarcodes.createdAt), asc(productBarcodes.id));
}

export interface AddProductBarcodeParams {
  barcode?: string | null;
  type?: BarcodeType | string | null;
  isPrimary?: boolean | null;
  generate?: boolean | null;
  prefix?: string | null;
  organizationId?: string | null;
}

export async function addProductBarcode(
  tx: DbExecutor,
  productId: string,
  params: AddProductBarcodeParams
) {
  try {
    const product = await loadProduct(tx, productId);
    const type = normalizeBarcodeType(params.type);

    let barcode: string;
    if (params.generate || !params.barcode?.toString().trim()) {
      if (!params.generate) throw new BarcodeError('الباركود مطلوب');
      // توليد مع إعادة محاولة عند التصادم
      let candidate = type === 'ean13' ? generateEan13() : generateCode128(params.prefix);
      let attempts = 0;
      while (attempts < 20) {
        try {
          await assertBarcodeAvailable(tx, candidate, productId);
          break;
        } catch (error) {
          if (error instanceof BarcodeError && error.status === 409 && attempts < 19) {
            candidate = type === 'ean13' ? generateEan13() : generateCode128(params.prefix);
            attempts += 1;
            continue;
          }
          throw error;
        }
      }
      barcode = candidate;
    } else {
      barcode = validateBarcodeForType(params.barcode, type);
      await assertBarcodeAvailable(tx, barcode, productId);
    }

    const existingRows = await (tx as DbExecutor)
      .select({ id: productBarcodes.id, isPrimary: productBarcodes.isPrimary })
      .from(productBarcodes)
      .where(eq(productBarcodes.productId, productId));
    const hasLegacy = Boolean(product.barcode && product.barcode.trim());
    const isPrimary = params.isPrimary === true || (existingRows.length === 0 && !hasLegacy);

    if (isPrimary) await demoteProductBarcodes(tx, productId);

    const [created] = await (tx as DbExecutor)
      .insert(productBarcodes)
      .values({
        id: uuidv4(),
        organizationId: params.organizationId ?? product.organizationId ?? null,
        productId,
        barcode,
        type,
        isPrimary,
      })
      .returning();

    if (isPrimary) {
      await (tx as DbExecutor)
        .update(products)
        .set({ barcode, updatedAt: new Date() })
        .where(eq(products.id, productId));
    }

    return created;
  } catch (error) {
    throw asBarcodeError(error);
  }
}

export async function setPrimaryBarcode(tx: DbExecutor, productId: string, barcodeId: string) {
  try {
    await loadProduct(tx, productId);
    const [row] = await (tx as DbExecutor)
      .select()
      .from(productBarcodes)
      .where(and(eq(productBarcodes.id, barcodeId), eq(productBarcodes.productId, productId)))
      .limit(1);
    if (!row) throw new BarcodeError('الباركود غير موجود لهذا المنتج', { status: 404 });

    await demoteProductBarcodes(tx, productId);
    const [updated] = await (tx as DbExecutor)
      .update(productBarcodes)
      .set({ isPrimary: true })
      .where(eq(productBarcodes.id, barcodeId))
      .returning();

    await (tx as DbExecutor)
      .update(products)
      .set({ barcode: updated.barcode, updatedAt: new Date() })
      .where(eq(products.id, productId));

    return updated;
  } catch (error) {
    throw asBarcodeError(error);
  }
}

export async function deleteProductBarcode(tx: DbExecutor, productId: string, barcodeId: string) {
  try {
    await loadProduct(tx, productId);
    const [row] = await (tx as DbExecutor)
      .select()
      .from(productBarcodes)
      .where(and(eq(productBarcodes.id, barcodeId), eq(productBarcodes.productId, productId)))
      .limit(1);
    if (!row) throw new BarcodeError('الباركود غير موجود لهذا المنتج', { status: 404 });

    await (tx as DbExecutor)
      .delete(productBarcodes)
      .where(eq(productBarcodes.id, barcodeId));

    let primaryBarcode: string | null = null;
    if (row.isPrimary) {
      const [next] = await (tx as DbExecutor)
        .select()
        .from(productBarcodes)
        .where(eq(productBarcodes.productId, productId))
        .orderBy(asc(productBarcodes.createdAt), asc(productBarcodes.id))
        .limit(1);
      if (next) {
        await (tx as DbExecutor)
          .update(productBarcodes)
          .set({ isPrimary: true })
          .where(eq(productBarcodes.id, next.id));
        primaryBarcode = next.barcode;
      }
      await (tx as DbExecutor)
        .update(products)
        .set({ barcode: primaryBarcode, updatedAt: new Date() })
        .where(eq(products.id, productId));
    }

    return { deleted: true, id: barcodeId, primaryBarcode };
  } catch (error) {
    throw asBarcodeError(error);
  }
}

export interface SyncPrimaryBarcodeOptions {
  /** عند تمرير قيمة فارغة: إزالة الأساسي (إلغاء التحديد) وتفريغ products.barcode */
  clearWhenEmpty?: boolean;
  type?: BarcodeType | string | null;
  organizationId?: string | null;
}

/**
 * مزامنة products.barcode مع الصف الأساسي — تُستخدم عند إنشاء/تعديل المنتج.
 * - قيمة غير فارغة: تُجعل أساسية (تُنشأ إن غابت)، مع فحص التكرار (409).
 * - قيمة فارغة مع clearWhenEmpty: تُفرَّغ products.barcode ويُلغى تحديد الأساسي.
 * - undefined: لا تغيير.
 */
export async function syncPrimaryBarcodeValue(
  tx: DbExecutor,
  productId: string,
  value: string | null | undefined,
  options: SyncPrimaryBarcodeOptions = {}
) {
  if (value === undefined) return null;
  try {
    const product = await loadProduct(tx, productId);
    const trimmed = typeof value === 'string' ? value.trim() : '';

    if (!trimmed) {
      if (!options.clearWhenEmpty) return null;
      await (tx as DbExecutor)
        .update(productBarcodes)
        .set({ isPrimary: false })
        .where(eq(productBarcodes.productId, productId));
      await (tx as DbExecutor)
        .update(products)
        .set({ barcode: null, updatedAt: new Date() })
        .where(eq(products.id, productId));
      return null;
    }

    const type = options.type ? normalizeBarcodeType(options.type) : inferBarcodeType(trimmed);
    const barcode = validateBarcodeForType(trimmed, type);
    await assertBarcodeAvailable(tx, barcode, productId, { allowSameProduct: true });

    const [existing] = await (tx as DbExecutor)
      .select()
      .from(productBarcodes)
      .where(and(eq(productBarcodes.productId, productId), eq(productBarcodes.barcode, barcode)))
      .limit(1);
    if (existing) {
      await demoteProductBarcodes(tx, productId);
      await (tx as DbExecutor)
        .update(productBarcodes)
        .set({ isPrimary: true, type })
        .where(eq(productBarcodes.id, existing.id));
    } else {
      await demoteProductBarcodes(tx, productId);
      await (tx as DbExecutor)
        .insert(productBarcodes)
        .values({
          id: uuidv4(),
          organizationId: options.organizationId ?? product.organizationId ?? null,
          productId,
          barcode,
          type,
          isPrimary: true,
        });
    }

    await (tx as DbExecutor)
      .update(products)
      .set({ barcode, updatedAt: new Date() })
      .where(eq(products.id, productId));
    return barcode;
  } catch (error) {
    throw asBarcodeError(error);
  }
}
