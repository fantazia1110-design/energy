/**
 * اللوتات والصلاحية وFEFO (المرحلة 1 من التدقيق) — دوال نقية قابلة للاختبار.
 *
 * القواعد:
 * - FEFO: الأقرب انتهاءً يُصرف أولاً؛ اللوت بلا تاريخ صلاحية آخراً؛
 *   عند تساوي الصلاحية الأقدم استلاماً أولاً (FIFO داخل نفس الصلاحية).
 * - تاريخ الصلاحية DATE شامل: اللوت صالح في يوم انتهائه، ومنتهٍ من اليوم
 *   التالي (نفس اتفاق goods_receipt_lines.expiry_date).
 * - المنتهي لا يُخصَّص افتراضياً (allowExpired=false) لكن كميته تُبلَّغ
 *   في expiredAvailable حتى لا تختفي من الصورة؛ حركات الإتلاف/الانتهاء
 *   تمرّر allowExpired=true لتصريفه.
 * - المتاح = الكمية − المحجوز، إلا عند استهلاك الحجز نفسه
 *   (ignoreReserved=true) فالمتاح = الكمية.
 * - اللوتات غير النشطة (quarantined/disposed/depleted) لا تُخصَّص أبداً.
 * كل الكميات Dec (bigint ×10^6) مثل بقية النظام — بلا فاصلة عائمة.
 */
import { dec, sub, add, gt, minDec, type Dec } from './decimal';

export type LotItemType = 'raw_material' | 'product' | 'packaging';
export type LotStatus = 'active' | 'depleted' | 'quarantined' | 'disposed';

export interface LotLike {
  id: string;
  quantity: Dec | string | number;
  reservedQuantity?: Dec | string | number | null;
  expiryDate?: Date | string | null;
  manufactureDate?: Date | string | null;
  receivedAt?: Date | string | null;
  createdAt?: Date | string | null;
  status?: string | null;
  warehouseId?: string | null;
  lotNumber?: string | null;
}

/** يوم UTC بصيغة YYYY-MM-DD — مقارنة التواريخ على مستوى اليوم لا اللحظة. */
export function toDateOnly(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  if (typeof value === 'string') {
    const m = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return `${m[1]}-${m[2]}-${m[3]}`;
    const t = Date.parse(value);
    if (!Number.isFinite(t)) return null;
    return new Date(t).toISOString().slice(0, 10);
  }
  if (Number.isNaN(value.getTime())) return null;
  return value.toISOString().slice(0, 10);
}

function dayMs(dateOnly: string): number {
  return Date.parse(`${dateOnly}T00:00:00Z`);
}

/** أيام حتى الانتهاء (سالب = منتهٍ منذ كذا يوم)، null = بلا تاريخ صلاحية. */
export function daysUntilExpiry(lot: LotLike, at: Date): number | null {
  const expiry = toDateOnly(lot.expiryDate);
  if (!expiry) return null;
  const today = toDateOnly(at);
  if (!today) return null;
  return Math.round((dayMs(expiry) - dayMs(today)) / 86_400_000);
}

/** منتهٍ = تاريخ الصلاحية قبل اليوم (يوم الانتهاء نفسه ما زال صالحاً). */
export function isLotExpired(lot: LotLike, at: Date): boolean {
  const days = daysUntilExpiry(lot, at);
  return days !== null && days < 0;
}

export function isLotAllocatable(lot: LotLike): boolean {
  return !lot.status || lot.status === 'active';
}

/** الكمية القابلة للتخصيص من لوت واحد (لا تقل عن صفر أبداً). */
export function lotAvailable(
  lot: LotLike,
  options: { ignoreReserved?: boolean } = {},
): Dec {
  if (!isLotAllocatable(lot)) return 0n;
  const qty = dec(lot.quantity);
  const reserved = options.ignoreReserved ? 0n : dec(lot.reservedQuantity ?? '0');
  const available = sub(qty, reserved);
  return gt(available, 0) ? available : 0n;
}

function timeOf(value: Date | string | null | undefined): number {
  if (!value) return Number.POSITIVE_INFINITY;
  const t = value instanceof Date ? value.getTime() : Date.parse(value);
  return Number.isFinite(t) ? t : Number.POSITIVE_INFINITY;
}

/** ترتيب FEFO حتمي: صلاحية ↑ (بلا صلاحية آخراً)، ثم استلام ↑، ثم id. */
export function compareFefo(a: LotLike, b: LotLike): number {
  const ea = toDateOnly(a.expiryDate);
  const eb = toDateOnly(b.expiryDate);
  if (ea !== eb) {
    if (ea === null) return 1;
    if (eb === null) return -1;
    return ea < eb ? -1 : 1;
  }
  const ra = timeOf(a.receivedAt ?? a.createdAt);
  const rb = timeOf(b.receivedAt ?? b.createdAt);
  if (ra !== rb) return ra < rb ? -1 : 1;
  return a.id.localeCompare(b.id);
}

export function sortFefo<T extends LotLike>(lots: T[]): T[] {
  return [...lots].sort(compareFefo);
}

export interface FefoAllocation {
  lotId: string;
  lotNumber: string | null;
  warehouseId: string | null;
  expiryDate: string | null;
  expired: boolean;
  take: Dec;
}

export interface FefoResult {
  allocations: FefoAllocation[];
  /** مجموع ما خُصّص فعلاً */
  allocated: Dec;
  /** المطلوب − المخصّص (صفر عند التغطية الكاملة) */
  shortage: Dec;
  /** متاح غير منتهٍ في اللوتات المرشّحة قبل التخصيص */
  totalAvailable: Dec;
  /** متاح منتهٍ لم يُخصَّص (يُبلَّغ ولا يُخفى) */
  expiredAvailable: Dec;
}

export interface FefoOptions {
  at?: Date;
  allowExpired?: boolean;
  ignoreReserved?: boolean;
  /** قصر التخصيص على مستودع (اللوت بلا مستودع يُحتسب لأي مستودع) */
  warehouseId?: string | null;
}

/**
 * يخصّص كمية من اللوتات بترتيب FEFO. لا يرمي عند النقص — يرجع shortage
 * ويقرر المستدعي: صارم (يرفض الحركة) أو متساهل (الباقي رصيد قديم غير
 * متتبَّع بلوتات). كمية مطلوبة ≤ صفر = لا تخصيص ولا نقص.
 */
export function allocateFefo(
  lots: LotLike[],
  quantity: Dec | string | number,
  options: FefoOptions = {},
): FefoResult {
  const at = options.at ?? new Date();
  const wanted = dec(quantity);
  const candidates = sortFefo(
    lots.filter(
      (lot) =>
        !options.warehouseId || !lot.warehouseId || lot.warehouseId === options.warehouseId,
    ),
  );

  let totalAvailable = 0n;
  let expiredAvailable = 0n;
  for (const lot of candidates) {
    const available = lotAvailable(lot, options);
    if (!gt(available, 0)) continue;
    if (isLotExpired(lot, at)) expiredAvailable = add(expiredAvailable, available);
    else totalAvailable = add(totalAvailable, available);
  }

  const allocations: FefoAllocation[] = [];
  let remaining = wanted;
  if (gt(remaining, 0)) {
    for (const lot of candidates) {
      if (!gt(remaining, 0)) break;
      const expired = isLotExpired(lot, at);
      if (expired && !options.allowExpired) continue;
      const available = lotAvailable(lot, options);
      if (!gt(available, 0)) continue;
      const take = minDec(available, remaining);
      allocations.push({
        lotId: lot.id,
        lotNumber: lot.lotNumber ?? null,
        warehouseId: lot.warehouseId ?? null,
        expiryDate: toDateOnly(lot.expiryDate),
        expired,
        take,
      });
      remaining = sub(remaining, take);
    }
  }

  const allocated = gt(wanted, 0) ? sub(wanted, remaining) : 0n;
  return {
    allocations,
    allocated,
    shortage: gt(remaining, 0) ? remaining : 0n,
    totalAvailable,
    expiredAvailable: options.allowExpired ? 0n : expiredAvailable,
  };
}

export type ExpiryAlertLevel = 'expired' | 'critical' | 'warning' | 'ok' | 'none';

/**
 * مستوى تنبيه الصلاحية للوت ما زال فيه رصيد:
 * expired منتهٍ، critical خلال 7 أيام، warning خلال warnDays (افتراضي 30)،
 * ok أبعد من ذلك، none بلا تاريخ صلاحية أو بلا رصيد.
 */
export function expiryAlertLevel(
  lot: LotLike,
  at: Date,
  warnDays = 30,
): ExpiryAlertLevel {
  if (!gt(dec(lot.quantity), 0)) return 'none';
  const days = daysUntilExpiry(lot, at);
  if (days === null) return 'none';
  if (days < 0) return 'expired';
  if (days <= 7) return 'critical';
  if (days <= warnDays) return 'warning';
  return 'ok';
}

export interface ExpiryAlertSummary {
  expired: { lots: number; quantity: Dec };
  critical: { lots: number; quantity: Dec };
  warning: { lots: number; quantity: Dec };
  /** لوتات برصيد وبلا تاريخ صلاحية — فجوة تتبّع تُبلَّغ ولا تُخفى */
  noExpiry: { lots: number; quantity: Dec };
}

export function summarizeExpiryAlerts(
  lots: LotLike[],
  at: Date,
  warnDays = 30,
): ExpiryAlertSummary {
  const summary: ExpiryAlertSummary = {
    expired: { lots: 0, quantity: 0n },
    critical: { lots: 0, quantity: 0n },
    warning: { lots: 0, quantity: 0n },
    noExpiry: { lots: 0, quantity: 0n },
  };
  for (const lot of lots) {
    const qty = dec(lot.quantity);
    if (!gt(qty, 0)) continue;
    const level = expiryAlertLevel(lot, at, warnDays);
    const bucket =
      level === 'expired'
        ? summary.expired
        : level === 'critical'
          ? summary.critical
          : level === 'warning'
            ? summary.warning
            : level === 'none'
              ? summary.noExpiry
              : null;
    if (!bucket) continue;
    bucket.lots += 1;
    bucket.quantity = add(bucket.quantity, qty);
  }
  return summary;
}

/**
 * تاريخ صلاحية مشتق: تاريخ التصنيع/الاستلام + عمر افتراضي بالأيام
 * (shelf_life_days على الصنف). يرجع YYYY-MM-DD أو null عند غياب أيٍّ منهما.
 */
export function computeExpiryDate(
  baseDate: Date | string | null | undefined,
  shelfLifeDays: number | null | undefined,
): string | null {
  const base = toDateOnly(baseDate);
  if (!base || !shelfLifeDays || !Number.isFinite(shelfLifeDays) || shelfLifeDays <= 0) {
    return null;
  }
  const ms = dayMs(base) + Math.round(shelfLifeDays) * 86_400_000;
  return new Date(ms).toISOString().slice(0, 10);
}

/** تطبيع رقم اللوت: قصّ المسافات، فارغ = null، حد أقصى 100 محرف. */
export function normalizeLotNumber(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().slice(0, 100);
  return trimmed || null;
}

export interface LotInput {
  lotNumber?: string | null;
  expiryDate?: Date | string | null;
  manufactureDate?: Date | string | null;
  supplierId?: string | null;
  unitCost?: Dec | string | number | null;
  sourceType?: string | null;
  sourceId?: string | null;
  section?: string | null;
  notes?: string | null;
}

/** هل تحمل الحركة الواردة بيانات لوت تستحق إنشاء صف لوت؟ */
export function hasLotData(lot: LotInput | null | undefined): boolean {
  if (!lot) return false;
  return Boolean(
    normalizeLotNumber(lot.lotNumber) ||
      toDateOnly(lot.expiryDate) ||
      toDateOnly(lot.manufactureDate),
  );
}

/** خطأ صريح عند تواريخ لوت غير منطقية — لا حفظ صامت لبيانات فاسدة. */
export function validateLotInput(lot: LotInput): string | null {
  if (lot.expiryDate && !toDateOnly(lot.expiryDate)) return 'تاريخ الصلاحية غير صالح';
  if (lot.manufactureDate && !toDateOnly(lot.manufactureDate)) return 'تاريخ التصنيع غير صالح';
  const manufacture = toDateOnly(lot.manufactureDate);
  const expiry = toDateOnly(lot.expiryDate);
  if (manufacture && expiry && manufacture > expiry) {
    return 'تاريخ التصنيع بعد تاريخ الصلاحية';
  }
  return null;
}
