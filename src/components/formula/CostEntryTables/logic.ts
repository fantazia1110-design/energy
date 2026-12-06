/* ============================================================
   منطق تكاليف التشغيل (دوال نقية) — مُستخرج كما هو من CostEntryTables.tsx
   ============================================================ */
import { nonNeg, clampPct } from '../costEngine';
import { parseLocalizedNumber } from '@/lib/utils';
import type {
  OperatingCategory,
  OperatingKind,
  OperatingCostRow,
  OperatingTotals,
} from './types';

export const KIND_LABEL: Record<OperatingKind, string> = {
  fixed: 'ثابت',
  variable: 'متغير',
  semi: 'شبه متغير',
};

export const nid = () => `${Date.now().toString(36)}-${Math.floor(Math.random() * 1e9).toString(36)}`;

export function toNum(v: string | number): number {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  const p = parseLocalizedNumber(v);
  return Number.isFinite(p) ? p : 0;
}

export const KIND_META: { key: OperatingKind; label: string; desc: string }[] = [
  { key: 'variable', label: 'متغير', desc: 'يتبدل مع حجم الإنتاج — مثل: خامات، كهرباء خط الإنتاج، تغليف، عمولة بيع.' },
  { key: 'fixed', label: 'ثابت', desc: 'لا يتغير مع كمية الإنتاج في الفترة — مثل: إيجار، مرتبات إدارية ثابتة، تأمين.' },
  { key: 'semi', label: 'شبه متغير', desc: 'له جزء ثابت وجزء متغير — مثل: صيانة دورية + صيانة إضافية، رواتب أساسية + حوافز.' },
];

export function sameOperating(a: OperatingTotals, b: OperatingTotals): boolean {
  if (a.fixed !== b.fixed || a.variable !== b.variable || a.semi !== b.semi || a.total !== b.total || a.manufacturing !== b.manufacturing) return false;
  const keys = new Set([...Object.keys(a.byCat), ...Object.keys(b.byCat)]);
  for (const k of keys) {
    if ((a.byCat[k] ?? 0) !== (b.byCat[k] ?? 0)) return false;
  }
  return true;
}

export const namePlaceholder = (category: OperatingCategory): string => {
  switch (category) {
    case 'packaging':
      return 'اسم عنصر التعبئة';
    case 'labor':
      return 'اسم بند العمالة';
    case 'electricity':
      return 'اسم بند الكهرباء';
    case 'waste':
      return 'اسم الهالك / الهادر';
    case 'other':
      return 'اسم المصروف';
    default:
      return 'اسم البند';
  }
};

export function blankRow(category: OperatingCategory): Omit<OperatingCostRow, 'id'> {
  return { category, name: '', value: '', mode: 'amount' };
}

/** البنود الافتراضية بدون أي مبلغ جاهز — المستخدم يكتب بنفسه */
export const initialRows = (): OperatingCostRow[] => [
  { ...blankRow('packaging'), id: 'operating-1', name: 'عبوات وتغليف' },
  { ...blankRow('labor'), id: 'operating-2', name: 'عمالة' },
  { ...blankRow('electricity'), id: 'operating-3', name: 'كهرباء' },
  { ...blankRow('other'), id: 'operating-4', name: 'مصاريف أخرى' },
  { ...blankRow('waste'), id: 'operating-5', name: 'هالك / هادر' },
];

/** ترحيل الفئات القديمة للفئات الخمس المدموجة */
export function normalizeCategory(category: string, name: string): OperatingCategory {
  if (category === 'manufacturing') {
    if (/كهرب/.test(name)) return 'electricity';
    if (/عمال/.test(name)) return 'labor';
    return 'other';
  }
  if (category === 'overhead' || category === 'extra') return 'other';
  return category;
}

export function normalizeRows(rows: OperatingCostRow[]): OperatingCostRow[] {
  return rows.map((row) => {
    const category = normalizeCategory(row.category, row.name);
    return category === row.category ? row : { ...row, category };
  });
}

export function operatingShare(row: OperatingCostRow, base: number, pieces: number): number {
  if (row.mode === 'percent') {
    return base > 0 ? (clampPct(toNum(row.value)) / 100) * base : 0;
  }
  const amount = nonNeg(toNum(row.value));
  if (row.mode === 'perPiece') return pieces > 0 ? amount * pieces : 0;
  return amount;
}
