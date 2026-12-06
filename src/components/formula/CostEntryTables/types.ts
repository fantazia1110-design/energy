/* ============================================================
   أنواع تكاليف التشغيل — مُستخرجة كما هي من CostEntryTables.tsx
   ============================================================ */
import type React from 'react';
import type { KindTotals } from '../costEngine';

export interface EntryShared {
  /** كمية الإنتاج (للوحدة) */
  qty: number;
  /** أساس النسب (خامات + تصنيع) لطرق النسبة المئوية */
  base: number;
  /** يبلّغ الأب بالإجمالي (يُستدعى عند أي تغيير) */
  onTotal: (t: KindTotals) => void;
}

export type OperatingCategory = string;
export type OperatingMode = 'amount' | 'perPiece' | 'percent';
export type OperatingKind = 'fixed' | 'variable' | 'semi';

export interface OperatingCostRow {
  id: string;
  /** معرف الفئة (default أو مخصص) */
  category: OperatingCategory;
  /** اسم البند */
  name: string;
  /** المبلغ المباشر للبند، أو النسبة % من الأساس */
  value: string;
  /** مبلغ مباشر أم نسبة % */
  mode: OperatingMode;
}

/** فئة بعناصرها البصرية وطبيعتها (ثابتة/متغيرة/شبه متغيرة) */
export interface OperCatMeta {
  value: string;
  label: string;
  addLabel: string;
  dot: string;
  c: string;
  deep: string;
  light: string;
  soft: string;
  icon: React.ReactNode;
  kind: OperatingKind;
  /** الفئات الافتراضية لا يمكن حذفها */
  builtin?: boolean;
}

/** إجمالي المربعات: توزيع لكل فئة + صناديق ثابت/متغير/شبه متغير */
export interface OperatingTotals {
  byCat: Record<string, number>;
  fixed: number;
  variable: number;
  semi: number;
  total: number;
  manufacturing: number;
}

/** سطر تفصيلي واحد في جدول التشغيل (بند واحد بفئته) */
export interface OperatingDetail {
  id: string;
  name: string;
  category: string;
  categoryLabel: string;
  mode: OperatingMode;
  value: string;
  /** المبلغ المحسوب: قيمة مباشرة أو نسبة من الأساس */
  amount: number;
  kind: OperatingKind;
  kindLabel: string;
  color: string;
  deep: string;
}
