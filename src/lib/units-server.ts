/**
 * تحويل وحدات القياس على الخادم مع احترام فرق الوزن/الحجم عبر الكثافة.
 * لا نفترض أبداً أن الجرام = المليلتر.
 */
import { dec, scaleDec, toFixed, type Dec } from './decimal';

export type ServerUnit = {
  id: string;
  symbol: string;
  type: string;
  conversionFactor: string | null;
  isBase: boolean;
};

export class UnitConversionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UnitConversionError';
  }
}

export type UnitMap = Map<string, ServerUnit>;

export function toUnitMap(rows: ServerUnit[]): UnitMap {
  return new Map(rows.map((u) => [u.id, u]));
}

/** الكثافة المتوقعة: جم/مل (تساوي كجم/لتر رقمياً) */
function requireDensity(
  density: string | number | null | undefined,
  from: ServerUnit,
  to: ServerUnit,
  enforce = true
): Dec {
  const d = dec(density);
  if (d <= 0n) {
    /* currency_units.requireDensityForConversion = false ⇒ نكمل بكثافة الماء (1 جم/مل) بدل الرفض */
    if (!enforce) return dec(1);
    throw new UnitConversionError(
      `لا يمكن التحويل من «${from.symbol}» إلى «${to.symbol}» بدون كثافة. أدخل كثافة المادة (جم/مل) أولاً.`
    );
  }
  return d;
}

/**
 * تحويل كمية من وحدة إلى أخرى.
 * @param value الكمية بوحدة fromUnitId
 * @param density كثافة المادة جم/مل (مطلوبة فقط عند التحويل بين وزن وحجم)
 */
export function convertQuantity(
  value: string | number | Dec,
  fromUnitId: string | null | undefined,
  toUnitId: string | null | undefined,
  units: UnitMap,
  density?: string | number | null,
  options?: { requireDensity?: boolean }
): Dec {
  const amount = dec(value);
  if (!fromUnitId || !toUnitId || fromUnitId === toUnitId) return amount;

  const from = units.get(fromUnitId);
  const to = units.get(toUnitId);
  if (!from || !to) {
    throw new UnitConversionError('وحدة القياس غير موجودة في قاعدة البيانات');
  }

  const fromFactor = dec(from.conversionFactor || '1');
  const toFactor = dec(to.conversionFactor || '1');
  if (fromFactor <= 0n || toFactor <= 0n) {
    throw new UnitConversionError('معامل تحويل الوحدة غير صالح');
  }

  if (from.type === to.type) {
    return scaleDec(amount, [fromFactor], [toFactor]);
  }

  const weightToVolume = from.type === 'weight' && to.type === 'volume';
  const volumeToWeight = from.type === 'volume' && to.type === 'weight';
  if (!weightToVolume && !volumeToWeight) {
    throw new UnitConversionError(`لا يمكن التحويل بين «${from.symbol}» و«${to.symbol}» لأن نوعيهما مختلفان.`);
  }

  const densityValue = requireDensity(density, from, to, options?.requireDensity !== false);

  // الوحدات الأساسية: الوزن كجم، الحجم لتر. الكثافة جم/مل = كجم/لتر.
  if (weightToVolume) {
    return scaleDec(amount, [fromFactor], [densityValue, toFactor]);
  }
  return scaleDec(amount, [fromFactor, densityValue], [toFactor]);
}

/** نفس التحويل لكن يعيد نصاً جاهزاً لقاعدة البيانات */
export function convertQuantityToFixed(
  value: string | number | Dec,
  fromUnitId: string | null | undefined,
  toUnitId: string | null | undefined,
  units: UnitMap,
  density?: string | number | null,
  decimals = 4
): string {
  return toFixed(convertQuantity(value, fromUnitId, toUnitId, units, density), decimals);
}
