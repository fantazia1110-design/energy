import { DEFAULT_UNITS } from './measurement-units';

/**
 * رموز وحدات القياس الأساسية في مكان واحد (من إعدادات وحدات القياس الافتراضية).
 * تُستخدم كقيمة احتياطية في الحسابات والنماذج بدل كتابة 'كجم' / 'جم' في كل ملف.
 */
const symbolOf = (id: string, fallback: string): string =>
  DEFAULT_UNITS.find((u) => u.id === id)?.symbol || fallback;

export const UNIT_KG = symbolOf('kg', 'كجم');
export const UNIT_G = symbolOf('g', 'جم');
export const UNIT_L = symbolOf('l', 'لتر');
export const UNIT_ML = symbolOf('ml', 'مل');
