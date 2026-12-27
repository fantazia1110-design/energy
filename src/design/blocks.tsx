'use client';
/* ═══ blocks المركزي — ملفات مدموجة في blocks.tsx (بانر باسم كل ملف أصلي). ═══ */

import { ArrowLeftRight, Award, BarChart3, Boxes, Check, CheckCircle, CheckSquare, FileText, Filter, LayoutGrid, type LucideIcon, Plus, Save, Search, Square, Trash2, X } from 'lucide-react';
import { Field, FieldAddon, Modal as Modal__index, QualityGoldStarDefs, TextField, type FormTab, Button, FieldLabel, HeaderActionButton, QualityGoldStar, qualitiesToMeta, type QualityMeta, AutoGrowTextarea, ColorPickerField, DataTable, DeleteConfirm, EmptyState, FilterBar, FormTabs, HeaderImportExport, ImageUploadButton, MeasureField, Modal, Select, TextField as TextField__index, UnitSelect } from '@/design/primitives';
import { ActionMenu } from '@/design/primitives';
import { P, SECTION_COMPONENT_INVENTORY } from '@/design/system';
import React, { type CSSProperties, type ReactNode, useEffect, useMemo, useState } from 'react';
import { LinesNoteCard } from '@/components/formula';
import { MaterialCreatorModal, MaterialPickerModal } from '@/components/formula';
import { MethodStepsCard } from '@/components/formula';
import { FormulaFormView, RawMaterialForm } from '@/components/sections/views';
import { SectionHeaderBar } from '@/components/shell';
import { DEFAULT_TABLE, DEMO_TABLES, type DemoRow } from '@/config/demoTables';
import { SECTION_STATS, StatIcon } from '@/config/section-stats';
import { MODULE_COLORS, SECTIONS, SECTION_IDS, type SectionId, sectionColor, sectionStyleVars } from '@/config/sections';
import type { SectionTemplate, TemplateBlock } from '@/config/templates';
import { formatPercent } from '@/lib/core';
import { formatNumber } from '@/lib/core';
import type { QualityDef } from '@/lib/core';
import { useAllUnits } from '@/lib/units';
import { ActionButton, CardShell, Chips, FormCard, FormFooter, MoneyAmount, PREVIEW_SUPPLIERS, RMCode, RMMoney, RMStatusPill, RMTableCard, SUPPLIER_GRID, StatCard, StatusBadge, SupplierCard, TBody, TD, TH, THead, TR, Table } from '@/design/primitives';

/* ═════════ src/design/blocks/types.ts (مدمج) ═════════ */
/**
 * أنواع عقد الكتل — المرجع: docs/architecture/BRAVO-BLOCK-CONTRACT.md
 *
 * الكتلة لا تعرف أي صفحة، ولا تجلب بيانات، ولا تمرّر ألوانًا.
 */

/** مصدر لون الكتلة: هوية القسم المستضيف أو لونها الخاص. */
export type BlockTone = 'section' | 'accent';

/** دورة حياة الكتلة في السجل. */
export type BlockStatus = 'planned' | 'active' | 'deprecated';

/** الخصائص التي ترثها كل كتلة. */
export interface BlockBaseProps {
  /** الافتراضي `section`. يُختار وقت التركيب لا داخل الكتلة. */
  tone?: BlockTone;
  /** حجم/كثافة معرّفة في السجل فقط. */
  size?: 'sm' | 'md' | 'lg';
  /**
   * فتحة تنسيق محصورة للحالات الاستثنائية.
   * لا تُستخدم لتمرير ألوان أو لتغيير بنية الكتلة.
   */
  className?: string;
}

/** مدخل واحد لكل كتلة في السجل. */
export interface BlockRegistryEntry {
  readonly id: string;
  readonly implementationPath: `src/${string}`;
  /** variants منفّذة فعليًا، لا مخطط لها. */
  readonly variants: readonly string[];
  readonly states: readonly string[];
  readonly tones: readonly BlockTone[];
  /** هل تقبل accent فرعيًا (شارة/أيقونة)؟ */
  readonly accentable: boolean;
  /** مواضع التركيب المعتمدة (توثيقية فقط). */
  readonly placements: readonly string[];
  readonly status: BlockStatus;
  /** ملاحظة قصيرة عن الحالة أو سبب الـdeprecation. */
  readonly note?: string;
}

/* ═════════ src/design/blocks/quality-family/quality-family.types.ts (مدمج) ═════════ */
/** مسودة إضافة/تعديل درجة جودة — تُرسل إلى الصفحة المستضيفة للتحقّق والحفظ. */
export interface QualityDraft {
  name: string;
  color: string;
  /** صورة مرفوعة اختيارية — تُحفظ مع تعريف الجودة وتظهر على كارتها */
  image?: string;
}

/**
 * عائلة الجودات — المرجع التنفيذي لعقد الكتل.
 *
 * الشكل: بطاقات (`cards`) أو أقراص (`pills`) + نافذة إدارة داخلية.
 * البيانات ملك الصفحة: `value` و`qualities` تأتي من المستضيف،
 * والكتلة لا تقرأ مخزن الجودات ولا تحفظ فيه.
 */
export interface QualityFamilyProps extends BlockBaseProps {
  variant?: 'cards' | 'pills';
  /** معرّف الجودة المختارة. */
  value: string;
  onChange: (id: string) => void;
  /** تعريفات الجودات المتاحة لهذا الموضع (يملكها المستضيف). */
  qualities: QualityDef[];
  /**
   * إنشاء درجة جديدة. تعيد معرّف الدرجة الجديدة إن أمكن
   * حتى تختارها الكتلة تلقائيًا.
   */
  onCreateQuality?: (draft: QualityDraft) => string | void;
  /** تعديل اسم/لون درجة قائمة. */
  onUpdateQuality?: (id: string, draft: QualityDraft) => void;
  /** حذف درجة. */
  onDeleteQuality?: (id: string) => void;
  /** عرض فقط (البريزنتيشن/التصدير): بلا إدارة وبلا تغيير اختيار. */
  readOnly?: boolean;
  label?: string;
  /** لون الكتلة عند `tone="accent"` (الشارة/الزر فقط، لا البطاقات). */
  accent?: { main: string; light?: string; dark?: string; border?: string; radius?: number };
  /** يسمح للمستضيف بفتح نافذة الإدارة خارجيًا. */
  managerOpen?: boolean;
  onManagerOpenChange?: (open: boolean) => void;

  /* ---- فتحات تنسيق محصورة (لا ألوان في التنفيذ، ولا بنية ثانية للكتلة) ---- */

  /**
   * `stack` (افتراضي): عنوان منفصل فوق الشبكة — هوية `QualityPicker` الأصلية.
   * `inline`: عنوان حقل داخل `input-label` مع زر الإدارة بالداخل.
   */
  labelLayout?: 'stack' | 'inline';
  /** أيقونة تُضاف داخل العنوان (وفي عناوين حقول نافذة الإدارة) عند الحاجة. */
  labelIcon?: ReactNode;
  /** فئات إضافية للعنوان في التخطيط `inline`. */
  labelClassName?: string;
  /** فئات زر الإدارة (مثل `sq-add-btn`). */
  manageButtonClassName?: string;
  /** هوية زر الإدارة الكاملة — تتجاوز الهوية المحسوبة من `tone`/`accent`. */
  manageButtonStyle?: CSSProperties;
  /** فئات شبكة البطاقات — تتجاوز الفئات الافتراضية عند الحاجة. */
  gridClassName?: string;
  /** معرّف الجودة البديل عند حذف الجودة المختارة (افتراضي: الأولى المتبقية). */
  deleteFallbackId?: string;
}

/* ═════════ src/design/blocks/overlay/overlay.types.ts (مدمج) ═════════ */
/**
 * عقد كتلة النافذة (overlay).
 *
 * الكتلة غلاف رفيع فوق `Modal` primitive: لا تحمل أنماطًا ولا ألوانًا،
 * كل ما تفعله تمرير الفتحات والأحداث إلى النافذة الموحّدة. موضع التركيب
 * يختار `variant` و`size` و`accent` — لا الكتلة نفسها.
 */

/** الأشكال المنفّذة فعليًا — تقابل `tone` في primitive Modal. */
export type OverlayVariant = 'dialog' | 'danger' | 'dark';

/** أحجام النافذة المدعومة في primitive Modal. */
export type OverlaySize = 'sm' | 'md' | 'lg' | 'xl' | 'full';

export interface OverlayBlockProps extends Omit<BlockBaseProps, 'size'> {
  /** شكل النافذة؛ الافتراضي `dialog`. */
  variant?: OverlayVariant;
  /** حالة العرض — يملكها المستضيف. */
  isOpen: boolean;
  /** إغلاق النافذة (الخلفية وEscape وزر الإغلاق). */
  onClose: () => void;
  title: string;
  subtitle?: ReactNode;
  icon?: LucideIcon;
  size?: OverlaySize;
  showClose?: boolean;
  /**
   * فتحة أعلى الجسم — تُركَّب قبل `children` داخل `modal-body`.
   * تُستخدم حين يحتاج الموضع رأسًا إضافيًا (مثل رأس كرت الفورم).
   */
  header?: ReactNode;
  /** الجسم. */
  children?: ReactNode;
  /** الذيل — أزرار الحفظ/الإلغاء. */
  footer?: ReactNode;
  /** هوية لونية يمرّرها موضع التركيب (الكتلة `accentable`). */
  accent?: { main: string; light?: string; soft?: string };
}

/* ═════════ src/design/blocks/filter-bar/filter-bar.types.ts (مدمج) ═════════ */
/**
 * عقد كتلة شريط الفلاتر (filter-bar).
 *
 * الكتلة لا تعرف الصفحة ولا تجلب بيانات: البحث والشرائح والقيمة المختارة
 * كلها تُمرَّر من موضع التركيب. اللون يُختار هناك أيضًا عبر `tone`/`accent`.
 */

/** الأشكال المنفّذة فعليًا — ليست مخططًا. */
export type FilterBarVariant = 'search-chips' | 'search' | 'chips';

/** شريحة فلترة واحدة — البيانات والعدّاد ملك المستضيف. */
export interface FilterChipOption {
  value: string;
  label: ReactNode;
  /** يُلحق بالتسمية بين قوسين، مثل: «الكل (3)». */
  count?: number;
  disabled?: boolean;
}

/**
 * هوية لونية يمرّرها موضع التركيب. القيم المتغيرة (`var(--...)`) تُبقي
 * اللون تحت تحكّم القسم/الثيم، والقيم الصريحة مسموحة عند الحاجة.
 */
export interface FilterAccent {
  main: string;
  light: string;
  text: string;
  white: string;
  red: string;
  strongShadow: string;
  softShadow: string;
  inkShadow: string;
}

export interface FilterBarBlockProps extends BlockBaseProps {
  variant?: FilterBarVariant;
  /** تسمية مجموعة الشرائح (مثل «القسم:»). */
  label?: string;
  chips?: readonly FilterChipOption[];
  /** القيمة المختارة — يملكها المستضيف. */
  value?: string;
  onChange?: (value: string) => void;
  search?: string;
  onSearch?: (value: string) => void;
  searchPlaceholder?: string;
  accent?: FilterAccent;
}

/* ═════════ src/design/blocks/restore-choice/restore-choice.types.ts (مدمج) ═════════ */
/** خيار واحد في مجموعة «طريقة الاسترداد». البيانات والأيقونة ملك المستضيف. */
export interface RestoreChoiceOption {
  id: string;
  icon: ReactNode;
  title: ReactNode;
  desc: ReactNode;
}

/**
 * هوية اللون للموضع — تُمرَّر كنصوص CSS من المستضيف (متغيرات قسم أو لون محسوب)،
 * بينما تُصنَّع كل الأنماط داخل `restore-choice.palette.ts` فقط.
 */
export interface RestoreChoiceAccent {
  main: string;
  selectedBg: string;
  selectedShadow: string;
  iconColor: string;
  warning: string;
}

/** مجموعة اختيار طريقة الاسترداد — شكل واحد، موضعان (المواد الخام والموردون). */
export interface RestoreChoiceProps extends BlockBaseProps {
  options: RestoreChoiceOption[];
  value: string;
  onChange: (id: string) => void;
  label?: ReactNode;
  /** يظهر فقط عندما يساوي `value` المعرّف `warningFor`. */
  warning?: ReactNode;
  warningFor?: string;
  accent: RestoreChoiceAccent;
}

/* ═════════ src/design/blocks/list-selection-actions/list-selection-actions.types.ts (مدمج) ═════════ */
/** أي slot من slots رأس القائمة تملؤه الكتلة. */
export type ListSelectionSlot = 'select' | 'importExport';

/** الصيغ البنيوية الثلاث الموجودة فعليًا في شاشات القوائم. */
export type ListSelectionVariant =
  | 'standard'
  | 'with-select-all'
  | 'bulk-in-select';

/** أيقونة زر «تحديد الكل» — مملوكة للكتلة لا للمستضيف. */
export type ListSelectionIcon = 'check-square' | 'square' | 'check-circle';

export interface ListSelectionSelectAll {
  label: string;
  icon: ListSelectionIcon;
  iconOnly?: boolean;
  onClick: () => void;
}

/**
 * كتلة أفعال التحديد في رأس أي قائمة.
 *
 * الشكل (الأزرار + ترتيبها + أرقام index + لون الحذف) مملوك للكتلة.
 * البيانات والأحداث وهوية لون القسم من المستضيف — تمرّر كـprops فقط.
 */
export interface ListSelectionActionsProps extends BlockBaseProps {
  slot: ListSelectionSlot;
  variant: ListSelectionVariant;
  selectionMode: boolean;
  selectedCount: number;
  color: string;
  colorLight: string;
  /** لون زر الحذف الفاتح — بعض القوائم تستخدم P['f87171'] بدل P['fee2e2']. */
  dangerColorLight?: string;
  /** رقم أول زر في التدرّج: 1 في أغلب القوائم، 0 في الخامات والعملاء. */
  indexBase?: 0 | 1;
  onToggleSelection: () => void;
  onBulkDelete: () => void;
  onImport: () => void;
  onExport: () => void;
  selectAll?: ListSelectionSelectAll;
  style?: CSSProperties;
}

/* ═════════ src/design/blocks/registry.ts (مدمج) ═════════ */
/**
 * سجل الكتل — المصدر الوحيد لمعرّفات الكتل.
 *
 * - `planned`: المعرّف محجوز، ولا يُركّب حتى يصبح `active`.
 * - `active`: منفّذ ويمرّ الحراس، وهو الوحيد المسموح في `BlockRenderer`.
 * - `deprecated`: يبقى للتوافق فقط.
 *
 * إضافة كتلة = إضافة مدخل هنا + ملف canonical + تشغيل `npm run blocks:check`.
 */
export const BLOCK_REGISTRY = {
  'quality-family': {
    id: 'quality-family',
    implementationPath: 'src/design/blocks/quality-family/index.tsx',
    variants: ['cards', 'pills'],
    states: ['default', 'selected', 'manager-open', 'empty'],
    tones: ['section', 'accent'],
    accentable: true,
    placements: ['formula-lab.step-1', 'formula-lab.step-4-pricing', 'pricing-presentation', 'pricing-export', 'formula-form'],
    status: 'active',
    note: 'م4: نُقلت من components/formula/QualityPicker إلى الكتلة المرجعية. المرحلة B: فورم التركيبات يركّبها بالمرجع عبر فتحات الهوية المحصورة.',
  },
  'overlay': {
    id: 'overlay',
    implementationPath: 'src/design/blocks/overlay/index.tsx',
    variants: ['dialog', 'danger', 'dark'],
    states: ['open', 'closed'],
    tones: ['section', 'accent'],
    accentable: true,
    placements: [
      'formula-lab.step-2-material-picker',
      'formula-lab.step-2-material-creator',
      'formula-lab.step-3-cost-entry',
      'formula-lab.step-3-category-picker',
    ],
    status: 'active',
    note: 'م5: غلاف مسجّل فوق Modal primitive — فتحات header/body/footer؛ لا بنية نافذة ثانية.',
  },
  'filter-bar': {
    id: 'filter-bar',
    implementationPath: 'src/design/blocks/filter-bar/index.tsx',
    variants: ['search-chips', 'search', 'chips'],
    states: ['default', 'selected', 'search-filled', 'disabled'],
    tones: ['section', 'accent'],
    accentable: true,
    placements: ['formula-lab.step-1-formula-picker'],
    status: 'active',
    note: 'م6: بحث + شرائح الفلاتر كتلة واحدة؛ الهوية البرتقالية في filter-bar.palette.ts (ملحق §9.3).',
  },
  'restore-choice': {
    id: 'restore-choice',
    implementationPath: 'src/design/blocks/restore-choice/index.tsx',
    variants: ['merge-replace'],
    states: ['default', 'selected', 'warning'],
    tones: ['section', 'accent'],
    accentable: true,
    placements: ['raw-materials.import', 'suppliers.import'],
    status: 'active',
    note: 'المرحلة D: خيارا طريقة الاسترداد في نافذتي الاستيراد — نسخة واحدة بدل نسختين، الهوية في restore-choice.palette.ts.',
  },
  'list-selection-actions': {
    id: 'list-selection-actions',
    implementationPath: 'src/design/blocks/list-selection-actions/index.tsx',
    variants: ['standard', 'with-select-all', 'bulk-in-select'],
    states: ['idle', 'selection-mode', 'bulk-visible'],
    tones: ['section', 'accent'],
    accentable: true,
    placements: [
      'debts.list', 'expenses.list', 'invoices.list', 'sales.list',
      'inventory.list', 'production.list', 'raw-materials.list',
      'products.list', 'suppliers.list', 'formulas.list', 'customers.list',
    ],
    status: 'active',
    note: 'المرحلة 3: أزرار التحديد/الحذف الجماعي/الاستيراد-التصدير — 11 نسخة مكتوبة يدويًا تحوّلت إلى كتلة واحدة تُركَّب في slotين لكل قائمة.',
  },
} as const satisfies Record<string, BlockRegistryEntry>;

export type BlockId = keyof typeof BLOCK_REGISTRY;

/** خريطة props لكل معرّف — تُوسَّع مع كل كتلة جديدة. */
export interface BlockPropsMap {
  'quality-family': QualityFamilyProps;
  overlay: OverlayBlockProps;
  'filter-bar': FilterBarBlockProps;
  'restore-choice': RestoreChoiceProps;
  'list-selection-actions': ListSelectionActionsProps;
}

/* ═════════ src/design/blocks/quality-family/quality-family.palette.ts (مدمج) ═════════ */
/**
 * ملف هوية معلن (ملحق §9.3 من العقد) — يُسمح هنا بالألوان كأصل وحيد.
 * الأنماط منقولة حرفيًا من التنفيذ الأصلي للحفاظ على تطابق 0 بكسل؛
 * لا يحتوي التنفيذ أي hex أو `style={{…}}` بعد الآن.
 */

type Accent = NonNullable<QualityFamilyProps['accent']>;
type Tone = NonNullable<QualityFamilyProps['tone']>;

export const DEFAULT_QUALITY_ACCENT: Accent = { main: P['7c3aed'], dark: P['6d28d9'] };
export const DEFAULT_QUALITY_COLOR = P['7c3aed'];
export const CANCEL_ACTION = { color: P['dc2626'], colorLight: P['fee2e2'] } as const;

export function sectionAccent(): Accent {
  return { main: 'var(--sc, var(--p-d97706))', dark: 'var(--sc, var(--p-d97706))' };
}
/** شريحة جودة داخل نافذة الإدارة. */
export function qualityChipStyle(color: string, editing: boolean): CSSProperties {
  return {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 'var(--p-rem-0-4)',
    padding: 'var(--p-rem-0-4) var(--p-rem-0-85)',
    borderRadius: 9999,
    fontWeight: 800,
    fontSize: 'var(--p-rem-0-82)',
    background: color,
    color: 'var(--qp-white)',
    border: 'var(--p-px-1-5) solid var(--qp-white-55)',
    boxShadow: '0 var(--p-px-4) var(--p-px-10) -3px var(--qp-black-30)',
    cursor: 'pointer',
    outline: editing ? 'var(--p-px-3) solid var(--qp-slate-900)' : 'none',
  };
}

/** زر «إدارة درجات الجودة» بجانب العنوان. */
export function manageButtonStyle(
  palette: Accent,
  tone: Tone,
  accent: Accent,
): CSSProperties {
  const bordered = tone === 'accent' && Boolean(accent.border);
  return {
    width: 26,
    height: 26,
    borderRadius: accent.radius ?? 8,
    background: `linear-gradient(145deg, ${palette.main}, ${palette.dark})`,
    border: bordered ? `var(--p-px-1-5) solid ${accent.border}` : 'none',
    color: 'var(--qp-white)',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    boxShadow: bordered
      ? `inset 0 var(--p-px-1) 0 var(--qp-white-45), 0 var(--p-px-2) var(--p-px-8) -2px ${palette.dark}80`
      : `0 var(--p-px-2) var(--p-px-8) ${palette.main}4D`,
  };
}

/** لون البطاقة/القرص يُمرَّر كمتغير CSS؛ الكتلة نفسها لا تحمل hex. */
export function pillStyle(color: string): CSSProperties {
  return { ['--qc' as string]: color } as CSSProperties;
}

export function cardStyle(quality: QualityMeta): CSSProperties {
  return {
    ['--qc' as string]: quality.c,
    ['--qcl' as string]: quality.cl,
  } as CSSProperties;
}

export function progressStyle(percent: number): CSSProperties {
  return { width: `${percent}%` };
}

const baseManageButtonStyle = manageButtonStyle;
/* ═════════ src/design/blocks/quality-family/index.tsx (مدمج) ═════════ */
/**
 * عائلة الجودات — الكتلة المرجعية لنظام القوالب.
 *
 * - الشكل: `cards` (بطاقات المستوى) أو `pills` (أقراص مختصرة).
 * - الإدارة: نافذة إضافة/تعديل/حذف فوق Modal primitive.
 * - البيانات: `value` و`qualities` من المستضيف، والحفظ عبر callbacks.
 * - اللون: `tone="section"` من `--sc`، أو `tone="accent"` بلون الكتلة.
 */

function Stars({ count }: { count: number }) {
  return (
    <span className="quality-btn-stars" aria-label={`المستوى ${count} من 3`}>
      {[1, 2, 3].map((n) => (
        <QualityGoldStar key={n} on={n <= count} size={17} />
      ))}
    </span>
  );
}

export function QualityFamily({
  value,
  onChange,
  qualities,
  onCreateQuality,
  onUpdateQuality,
  onDeleteQuality,
  variant = 'cards',
  readOnly = false,
  label = 'درجة الجودة',
  className,
  tone = 'section',
  accent = DEFAULT_QUALITY_ACCENT,
  managerOpen,
  onManagerOpenChange,
  labelLayout = 'stack',
  labelIcon,
  labelClassName,
  manageButtonClassName,
  manageButtonStyle,
  gridClassName,
  deleteFallbackId,
}: QualityFamilyProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [color, setColor] = useState<string>(DEFAULT_QUALITY_COLOR);
  const [image, setImage] = useState('');

  const managerControlled = managerOpen !== undefined;
  const showManager = managerControlled ? managerOpen : internalOpen;
  const setShowManager = (open: boolean) => {
    if (!managerControlled) setInternalOpen(open);
    onManagerOpenChange?.(open);
  };

  const list = useMemo(() => qualitiesToMeta(qualities), [qualities]);

  const canManage = !readOnly && Boolean(onCreateQuality || onUpdateQuality || onDeleteQuality);

  /* اللون: قسم (--sc) أو لون الكتلة الخاص. البطاقات تحمل لون الجودة نفسها دائمًا. */
  const palette = tone === 'accent' ? accent : sectionAccent();

  const openCreate = () => {
    setEditingId(null);
    setName('');
    setColor(DEFAULT_QUALITY_COLOR);
    setImage('');
    setShowManager(true);
  };

  const openEdit = (id: string, currentName: string, currentColor: string, currentImage?: string) => {
    setEditingId(id);
    setName(currentName);
    setColor(currentColor);
    setImage(currentImage || '');
  };

  const saveQuality = () => {
    if (!name.trim()) return;
    const draft: QualityDraft = { name: name.trim(), color, image: image || undefined };
    if (editingId) {
      onUpdateQuality?.(editingId, draft);
    } else {
      const newId = onCreateQuality?.(draft);
      if (newId) onChange(newId);
    }
    setShowManager(false);
  };

  const removeQuality = () => {
    if (!editingId) return;
    const removedId = editingId;
    onDeleteQuality?.(removedId);
    if (value === removedId) {
      const remaining = qualities.filter((q) => q.id !== removedId);
      onChange(deleteFallbackId ?? remaining[0]?.id ?? '');
    }
    setShowManager(false);
  };

  const manager = canManage ? (
    <Modal
      isOpen={showManager}
      onClose={() => setShowManager(false)}
      title={editingId ? 'تعديل درجة الجودة' : 'إضافة درجة جودة'}
      subtitle="درجات الجودة تظهر على كل تركيبة في كل الصفحات"
      icon={Award}
      size="md"
      className="form-tinted"
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <HeaderActionButton
            label={editingId ? 'حفظ التعديلات' : 'إضافة الجودة'}
            icon={<Check size={20} />}
            color={MODULE_COLORS.formulas.main}
            colorLight={MODULE_COLORS.formulas.light}
            index={0}
            disabled={!name.trim()}
            onClick={saveQuality}
          />
          <HeaderActionButton
            label="إلغاء"
            icon={<X size={20} />}
            {...CANCEL_ACTION}
            index={1}
            onClick={() => setShowManager(false)}
          />
          {editingId ? (
            <HeaderActionButton
              label="حذف الجودة"
              icon={<Trash2 size={20} />}
              {...CANCEL_ACTION}
              index={2}
              onClick={removeQuality}
            />
          ) : null}
        </div>
      }
    >
      <div className="space-y-4">
        <div className="input-group">
          <FieldLabel plain label={<>{labelIcon}اسم درجة الجودة</>} />
          <TextField__index bare placeholder="مثال: جودة فاخرة" value={name} onChange={setName} />
        </div>
        <div className="input-group">
          <FieldLabel plain label={<>{labelIcon}لون الجودة</>} />
          <ColorPickerField key={editingId || 'new'} value={color} onChange={setColor} ariaLabel="لون الجودة" id="qf-color-code" />
        </div>
        <div className="input-group">
          <FieldLabel plain label={<>{labelIcon}صورة الجودة</>} />
          <ImageUploadButton
            value={image}
            onChange={setImage}
            label="رفع صورة من الجهاز"
            ariaLabel="رفع صورة الجودة"
            previewAlt="معاينة صورة الجودة"
          />
        </div>
        <div className="input-group">
          <FieldLabel plain label={<>{labelIcon}الجودات الحالية — اضغط للتعديل</>} />
          <div className="flex flex-wrap gap-2">
            {qualities.map((q) => (
              <Button
                bare
                key={q.id}
                type="button"
                onClick={() => openEdit(q.id, q.name, q.c, q.image)}
                className="transition-all duration-[var(--ds-t-0p3)] hover:-translate-y-0.5"
                style={qualityChipStyle(q.c, editingId === q.id)}
              >
                {q.name}
              </Button>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  ) : null;

  const manageButton = canManage ? (
    <Button
      bare
      type="button"
      onClick={openCreate}
      title="إدارة درجات الجودة"
      className={manageButtonClassName}
      style={manageButtonStyle ?? baseManageButtonStyle(palette, tone, accent)}
    >
      <Plus size={15} />
    </Button>
  ) : null;

  if (variant === 'pills') {
    const pills = readOnly ? list.filter((q) => q.id === value) : list;
    return (
      <div className={className}>
        <FieldLabel plain label={label} className="block mb-2 text-[.var(--p-rem-9)] font-black text-[var(--qp-orange-800)]" />
        <div className="flex flex-wrap items-center gap-[.var(--p-rem-45)]">
          {pills.map((q) => {
            const active = value === q.id;
            return (
              <Button
                bare
                key={q.id}
                type="button"
                onClick={readOnly ? undefined : () => onChange(q.id)}
                title={q.desc || q.label}
                ariaPressed={active}
                style={pillStyle(q.c)}
                className={`quality-pill${active ? ' is-on' : ''}`}
              >
                <span>{q.emoji}</span>
                {q.label}
                {active && <Check size={14} strokeWidth={3} />}
              </Button>
            );
          })}
          {canManage && (
            <Button
              bare
              type="button"
              onClick={openCreate}
              className="quality-pill is-manage"
              title="إدارة درجات الجودة"
            >
              <Plus size={15} />
              إدارة
            </Button>
          )}
        </div>
        {manager}
      </div>
    );
  }

  const cards = readOnly ? list.filter((q) => q.id === value) : list;
  const labelBlock =
    labelLayout === 'inline' ? (
      <FieldLabel plain label={<>{labelIcon}{label}{manageButton}</>} className={labelClassName} />
    ) : (
      <div className="mb-[.var(--p-rem-55)] flex items-center gap-[.var(--p-rem-4)]">
        <FieldLabel plain label={<>{labelIcon}{label}</>} className="m-0" />
        {manageButton}
      </div>
    );
  return (
    <div className={className}>
      {labelBlock}
      <div data-quality-readonly={readOnly ? 'true' : undefined} className={`quality-family-grid ${gridClassName ?? `quality-grid grid gap-3 ${readOnly ? 'grid-cols-1' : 'grid-cols-3'}`}`}>
        <QualityGoldStarDefs />
        {cards.map((q) => {
          const active = value === q.id;
          const Icon = q.Icon;
          return (
            <Button
              bare
              key={q.id}
              type="button"
              onClick={readOnly ? undefined : () => onChange(q.id)}
              title={q.desc ? `${q.label} — ${q.desc}` : q.label}
              ariaPressed={active}
              style={cardStyle(q)}
              className={`quality-btn ${active ? 'quality-on' : ''}`}
            >
              {active && <span className="quality-btn-selected">مختارة</span>}
              {q.tier && <span className="quality-btn-head">{q.tier}</span>}
              <span className="quality-btn-medal">
                <Icon size={30} strokeWidth={2.3} />
              </span>
              <span className="quality-btn-name">{q.label}</span>
              {q.tagline ? <span className="quality-btn-tagline">{q.tagline}</span> : null}
              {q.stars ? <Stars count={q.stars} /> : null}
              {q.percent ? (
                <span className="quality-btn-progress">
                  <i style={progressStyle(q.percent)} />
                  <b className="quality-btn-pct num-text">{formatPercent(q.percent, 0)}</b>
                </span>
              ) : null}
            </Button>
          );
        })}
      </div>
      {manager}
    </div>
  );
}

/* ═════════ src/design/blocks/overlay/index.tsx (مدمج) ═════════ */
/**
 * كتلة النافذة — المرجع الوحيد لأي نافذة داخل التطبيق.
 *
 * - الشكل: `dialog` (اعتيادي) / `danger` (تحذير) / `dark` (تنبيه غامق).
 * - الفتحات: `header` (اختياري) + `children` (الجسم) + `footer`.
 * - الحالة (`isOpen`/`onClose`) والبيانات ملك الصفحة المستضيفة.
 * - اللون: يُمرَّر `accent` من موضع التركيب؛ الكتلة نفسها بلا hex ولا inline styles.
 *
 * لا نسخة ثانية من بنية النافذة: كل المواضع تركّب هذه الكتلة عبر `BlockRenderer`.
 */

const MODAL_TONE = {
  dialog: 'default',
  danger: 'danger',
  dark: 'dark',
} as const satisfies Record<OverlayVariant, 'default' | 'danger' | 'dark'>;

export function Overlay({
  variant = 'dialog',
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  size = 'md',
  showClose = true,
  header,
  children,
  footer,
  accent,
  className,
}: OverlayBlockProps) {
  return (
    <Modal__index
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      icon={icon}
      size={size}
      showClose={showClose}
      tone={MODAL_TONE[variant] ?? 'default'}
      className={className}
      accent={accent}
      footer={footer}
    >
      {header}
      {children}
    </Modal__index>
  );
}

/* ═════════ src/design/blocks/filter-bar/filter-bar.palette.ts (مدمج) ═════════ */
/**
 * ملف هوية معلن (ملحق §9.3 من العقد) — يُسمح هنا بالألوان كأصل وحيد.
 * كل كود اللون والتنسيق السطري لشريط الفلاتر يعيش هنا، لا في التنفيذ.
 * الاستثناء مؤقت للحفاظ على تطابق 0 بكسل؛ يُوحَّد لاحقًا مع `--fb-*`.
 */

/** الهوية البرتقالية الأصلية لمعمل التركيبات — مُختارة في موضع التركيب. */
export const AMBER_FILTER_ACCENT: FilterAccent = {
  main: 'var(--fl-amber-600)',
  light: 'var(--fl-amber-400)',
  text: 'var(--fl-amber-700)',
  white: 'var(--fl-white)',
  red: 'var(--fl-red-600)',
  strongShadow: 'var(--fl-amber-600-60)',
  softShadow: 'var(--fl-amber-600-35)',
  inkShadow: 'var(--fl-black-25)',
};

/** هوية القسم — كل الألوان من `--sc`. */
const SECTION_FILTER_ACCENT: FilterAccent = {
  main: 'var(--sc, var(--p-d97706))',
  light: 'var(--sc, var(--p-d97706))',
  text: 'var(--sc, var(--p-d97706))',
  white: P['ffffff'],
  red: P['dc2626'],
  strongShadow: 'var(--sc, var(--p-d97706))',
  softShadow: 'var(--sc, var(--p-d97706))',
  inkShadow: P['rgba-15-23-42-0-25'],
};

export function resolveFilterAccent(tone: 'section' | 'accent', accent?: FilterAccent): FilterAccent {
  return tone === 'section' ? SECTION_FILTER_ACCENT : accent ?? AMBER_FILTER_ACCENT;
}

/** أنماط الكتلة — تُبنى من الهوية فقط، بلا قيم لونية داخل التنفيذ. */
export function filterStyles(a: FilterAccent) {
  return {
    searchIcon: { color: a.white, flexShrink: 0 } as CSSProperties,
    searchInput: {
      flex: 1,
      height: 'var(--p-rem-3)',
      background: 'transparent',
      border: 'none',
      outline: 'none',
      boxShadow: 'none',
      color: a.white,
      fontWeight: 700,
      fontSize: 'var(--p-rem-1)',
      minWidth: 0,
    } as CSSProperties,
    clearButton: {
      display: 'grid',
      placeItems: 'center',
      width: 26,
      height: 26,
      borderRadius: '50%',
      background: a.white,
      color: a.red,
      border: 'none',
      cursor: 'pointer',
      flexShrink: 0,
      boxShadow: `0 var(--p-px-2) var(--p-px-6) ${a.inkShadow}`,
    } as CSSProperties,
    chip: (active: boolean) =>
      ({
        display: 'inline-flex',
        alignItems: 'center',
        gap: 'var(--p-rem-0-35)',
        padding: 'var(--p-rem-0-35) var(--p-rem-0-85)',
        borderRadius: 9999,
        border: `var(--p-px-2) solid ${a.main}`,
        fontWeight: 900,
        fontSize: 'var(--p-rem-0-78)',
        cursor: 'pointer',
        background: active ? `linear-gradient(135deg, ${a.light}, ${a.main})` : a.white,
        color: active ? a.white : a.text,
        boxShadow: active ? `0 var(--p-px-6) var(--p-px-14) -5px ${a.strongShadow}` : `0 var(--p-px-3) var(--p-px-8) -4px ${a.softShadow}`,
      }) as CSSProperties,
  };
}

/* ═════════ src/design/blocks/filter-bar/index.tsx (مدمج) ═════════ */
/**
 * شريط الفلاتر — الكتلة المرجعية لكل بحث/شرائح فلترة.
 *
 * - الأشكال: `search-chips` (البحث + الشرائح)، `search`، `chips`.
 * - الحالات: `default` / `selected` / `search-filled` / `disabled` — يملكها المستضيف.
 * - البيانات (النص، القيمة، العدّادات) من المستضيف؛ لا مخزن ولا صفحة داخل الكتلة.
 * - اللون: `tone="section"` من `--sc`، أو `tone="accent"` بهوية موضع التركيب.
 *
 * التنفيذ والـJSX انتقلا إلى `primitives/FilterBar` (مع `primitives/Chips`)؛
 * الكتلة الآن غلاف رفيع لا يملك إلا اختيار الهوية من palette وتمرير البيانات.
 */
export function FilterBarBlock({
  variant = 'search-chips',
  label = 'القسم:',
  chips = [],
  value = '',
  onChange,
  search = '',
  onSearch,
  searchPlaceholder = 'ابحث...',
  tone = 'accent',
  accent,
}: FilterBarBlockProps) {
  const styles = filterStyles(resolveFilterAccent(tone, accent));
  const showSearch = variant !== 'chips' && Boolean(onSearch);
  const showChips = variant !== 'search' && chips.length > 0;

  return (
    <FilterBar
      search={search}
      onSearch={showSearch ? onSearch : undefined}
      searchPlaceholder={searchPlaceholder}
      palette={{
        searchIcon: styles.searchIcon,
        searchInput: styles.searchInput,
        clearButton: styles.clearButton,
        chipStyle: styles.chip,
        label: showChips ? (
          <span className="si-formula-lab-42 text-xs font-extrabold">{label}</span>
        ) : undefined,
        chips: showChips ? chips : undefined,
        value,
        onValueChange: onChange,
      }}
    />
  );
}

/* ═════════ src/design/blocks/restore-choice/restore-choice.palette.ts (مدمج) ═════════ */
/**
 * ملف هوية معلن (ملحق §9.3 من العقد) — الألوان كأصل وحيد هنا.
 * القيم منقولة حرفيًا من التنفيذين الأصليين لضمان تطابق 0 بكسل.
 */

export function labelStyle(): CSSProperties {
  return { color: 'var(--text-main)' };
}

export function choiceStyle(selected: boolean, accent: RestoreChoiceAccent): CSSProperties {
  return {
    borderColor: selected ? accent.main : 'var(--border)',
    background: selected ? accent.selectedBg : 'var(--bg-card)',
    boxShadow: selected ? accent.selectedShadow : 'none',
  };
}

export function iconStyle(selected: boolean, accent: RestoreChoiceAccent): CSSProperties {
  return {
    background: selected ? accent.main : 'var(--bg-muted)',
    color: selected ? accent.iconColor : 'var(--text-muted)',
  };
}

export function titleStyle(selected: boolean, accent: RestoreChoiceAccent): CSSProperties {
  return { color: selected ? accent.main : 'var(--text-main)' };
}

export function warningStyle(accent: RestoreChoiceAccent): CSSProperties {
  return { color: accent.warning };
}

/* ═════════ src/design/blocks/restore-choice/index.tsx (مدمج) ═════════ */
/**
 * كتلة «طريقة الاسترداد» — المرجع الوحيد لشكل الخيارين (merge / replace)
 * في نافذتي استيراد المواد الخام والموردين.
 *
 * الشكل مملوك للكتلة؛ البيانات والأيقونات والنصوص وهوية اللون من المستضيف.
 */
export function RestoreChoice({
  options,
  value,
  onChange,
  label = 'طريقة الاسترداد:',
  warning,
  warningFor = 'replace',
  accent,
  className,
}: RestoreChoiceProps) {
  return (
    <div className={className || undefined}>
      <p className="text-sm font-black mb-2" style={labelStyle()}>{label}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {options.map((opt) => {
          const selected = value === opt.id;
          return (
            <Button
              bare
              key={opt.id}
              type="button"
              onClick={() => onChange(opt.id)}
              className="rm-restore-choice"
              style={choiceStyle(selected, accent)}
            >
              <span className="rm-restore-icon" style={iconStyle(selected, accent)}>{opt.icon}</span>
              <span className="rm-restore-texts">
                <span className="rm-restore-title" style={titleStyle(selected, accent)}>{opt.title}</span>
                <span className="rm-restore-desc">{opt.desc}</span>
              </span>
            </Button>
          );
        })}
      </div>
      {warning && value === warningFor && (
        <p className="mt-2 text-xs font-bold" style={warningStyle(accent)}>{warning}</p>
      )}
    </div>
  );
}

/* ═════════ src/design/blocks/list-selection-actions/list-selection-actions.palette.ts (مدمج) ═════════ */
/**
 * هوية كتلة أفعال القائمة — مصدر الألوان الوحيد لهذه الكتلة.
 * لون القسم نفسه يأتي من المستضيف (var(--sc) أو SECTIONS) ولا يُعرَّف هنا.
 */
export const DANGER_COLOR = P['dc2626'];
export const DANGER_COLOR_LIGHT = P['fee2e2'];

/* ═════════ src/design/blocks/list-selection-actions/index.tsx (مدمج) ═════════ */
const SELECT_ALL_ICONS: Record<ListSelectionIcon, React.ComponentType<{ size?: number }>> = {
  'check-square': CheckSquare,
  square: Square,
  'check-circle': CheckCircle,
};

/**
 * كتلة «أفعال التحديد في رأس القائمة» — المرجع الوحيد لشكل أزرار
 * تحديد / تحديد الكل / حذف جماعي / استيراد-تصدير في كل شاشات القوائم.
 *
 * تُركَّب مرتين لكل صفحة (slot=select و slot=importExport) عبر BlockRenderer،
 * فتُخرج نفس العناصر بنفس الترتيب ونفس أرقام index التي كانت مكتوبة يدويًا —
 * أي تعديل على الشكل هنا ينعكس على كل القوائم دفعة واحدة.
 */
export function ListSelectionActions({
  slot,
  variant,
  selectionMode,
  selectedCount,
  color,
  colorLight,
  dangerColorLight = DANGER_COLOR_LIGHT,
  indexBase = 1,
  onToggleSelection,
  onBulkDelete,
  onImport,
  onExport,
  selectAll,
}: ListSelectionActionsProps) {
  const withSelectAll = variant === 'with-select-all';
  const bulkInSelect = variant === 'bulk-in-select';
  const bulkVisible = selectedCount > 0 && selectionMode;

  const bulkIndex = indexBase + (withSelectAll ? 2 : 1);
  // في صيغة bulk-in-select يكون زر الحذف في slot التحديد، فيبقى فهرس
  // الاستيراد ثابتًا (كما كان مكتوبًا يدويًا) لا يتغيّر بعدد المحدد.
  const importIndex = bulkInSelect
    ? indexBase + 2
    : (bulkVisible ? bulkIndex + 1 : bulkIndex);

  const toggle = (
    <HeaderActionButton
      label={selectionMode ? 'إلغاء التحديد' : 'تحديد'}
      icon={<CheckSquare size={16} />}
      color={color}
      colorLight={colorLight}
      index={indexBase}
      active={selectionMode}
      onClick={onToggleSelection}
    />
  );

  const bulk = (
    <HeaderActionButton
      label={`حذف (${selectedCount})`}
      icon={<Trash2 size={16} />}
      color={DANGER_COLOR}
      colorLight={dangerColorLight}
      index={bulkIndex}
      variant="danger"
      onClick={onBulkDelete}
    />
  );

  const importExport = (
    <HeaderImportExport
      onExport={onExport}
      onImport={onImport}
      color={color}
      colorLight={colorLight}
      index={importIndex}
    />
  );

  if (slot === 'select') {
    if (bulkInSelect) {
      return <>{toggle}{bulkVisible && bulk}</>;
    }
    if (withSelectAll && selectAll && selectionMode) {
      const Icon = SELECT_ALL_ICONS[selectAll.icon];
      return (
        <>
          {toggle}
          <HeaderActionButton
            label={selectAll.label}
            icon={<Icon size={16} />}
            color={color}
            colorLight={colorLight}
            index={indexBase + 1}
            iconOnly={selectAll.iconOnly}
            onClick={selectAll.onClick}
          />
        </>
      );
    }
    return toggle;
  }

  if (bulkInSelect) return importExport;
  return <>{bulkVisible && bulk}{importExport}</>;
}

/* ═════════ src/design/blocks/BlockRenderer.tsx (مدمج) ═════════ */
type BlockComponent = React.ComponentType<Record<string, unknown>>;

/**
 * خريطة التنفيذ — كل كتلة نشطة تُسجّل هنا فقط.
 *
 * الصفحات لا تستورد الكتل مباشرة؛ تمرّ من هنا.
 */
const BLOCK_COMPONENTS: Partial<Record<BlockId, BlockComponent>> = {
  'quality-family': QualityFamily as unknown as BlockComponent,
  overlay: Overlay as unknown as BlockComponent,
  'filter-bar': FilterBarBlock as unknown as BlockComponent,
  'restore-choice': RestoreChoice as unknown as BlockComponent,
  'list-selection-actions': ListSelectionActions as unknown as BlockComponent,
};

export type BlockRendererProps<K extends BlockId> = { id: K } & BlockPropsMap[K];

/**
 * نقطة التركيب الوحيدة لكتل التصميم.
 *
 * - يرفض الكتل غير النشطة.
 * - يمرّر البيانات والأحداث فقط؛ اللون عبر `tone`.
 */
export function BlockRenderer<K extends BlockId>({ id, ...props }: BlockRendererProps<K>) {
  const entry: BlockRegistryEntry = BLOCK_REGISTRY[id];
  const Component = BLOCK_COMPONENTS[id];

  if (entry.status !== 'active' || !Component) {
    if (process.env.NODE_ENV !== 'production') {
      throw new Error(
        `[blocks] "${id}" status=${entry.status}. لا يمكن تركيب كتلة غير نشطة — راجع src/design/blocks/registry.ts`,
      );
    }
    return null;
  }

  return React.createElement(Component, props as unknown as Record<string, unknown>);
}

/* ═════════ src/design/blocks/TemplateBlockView.palette.ts (مدمج) ═════════ */
/**
 * هوية «عارض قوالب الكتل» — ملف الألوان/المقاسات المعلن لـ`TemplateBlockView`.
 * الحراس (blocks-guards) بيسمحوا بـ`style={{…}}` داخل ملفات `*.palette.ts` فقط،
 * فأي لون أو مقاس بيخص العارض بيتعرّف هنا مرة واحدة وبيتستهلك من المكوّن.
 */

/** خلفية وحدود كارت إحصاء بلون دلالي (شفافية 20% للحدود و5% للخلفية) */
export const statCardStyle = (tone: string): CSSProperties => ({
  border: `var(--px-1-5) solid ${tone}33`,
  background: `${tone}0d`,
});

/** لون رقم الإحصاء نفسه */
export const statValueStyle = (tone: string): CSSProperties => ({ color: tone });

export const TABLE_STYLE: CSSProperties = { fontSize: 'var(--rem-0-85)', borderCollapse: 'collapse' };
export const HEAD_ROW_STYLE: CSSProperties = { background: 'var(--sc, var(--tbv-blue-600))', color: 'var(--tbv-white)' };
export const CELL_STYLE: CSSProperties = { padding: 'var(--rem-0-5) var(--rem-0-75)' };
export const FILE_CELL_STYLE: CSSProperties = { ...CELL_STYLE, direction: 'ltr', textAlign: 'left' };
export const BODY_ROW_STYLE: CSSProperties = { borderBottom: 'var(--px-1) solid var(--border)' };

/** شارة «مشترك / له قالب» — ألوان الحالة تُمرَّر كمتغيرات الشارة */
export const statusPillStyle = (ok: boolean): CSSProperties => ({
  ['--pill-bg' as string]: ok ? 'var(--tbv-green-600)' : 'var(--tbv-red-600)',
  ['--pill-border' as string]: ok ? 'var(--tbv-green-900)' : 'var(--tbv-red-900)',
});

/* ═════════ src/design/blocks/TemplateBlockView.tsx (مدمج) ═════════ */
/** بيانات عرض للجداول — بتتولّد من القسم عشان كل واحد يبان مختلف */
const STATUSES = ['available', 'low_stock', 'out_of_stock', 'draft', 'paid', 'planned'];

/** تسمية الشارة الصغيرة جنب الاسم الرئيسي في كل قسم */
const SUB_LABELS: Record<string, string> = {
  en: 'EN',
  inci: 'INCI',
  phone: 'تليفون',
  contact: 'جهة اتصال',
  sku: 'SKU',
  unit: 'الوحدة',
  desc: 'الوصف',
  note: 'ملاحظة',
  cat: 'التصنيف',
  formula: 'التركيبة',
  author: 'المؤلف',
  teacher: 'المحاضر',
};

/** بلوك واحد */
export function TemplateBlockView({
  section,
  block,
}: {
  section: SectionTemplate;
  block: TemplateBlock;
}) {
  /* نفس دالة الألوان المستخدمة في القائمة الجانبية */
  const { sc, scLight } = sectionColor(section.key);

  if (block.kind === 'header') return <HeaderBlock section={section} sc={sc} scLight={scLight} />;
  if (block.kind === 'material-form') return <MaterialFormBlock section={section} />;
  if (block.kind === 'formula-form') return <FormulaFormBlock section={section} />;
  if (block.kind === 'form-parts') return <FormPartsBlock section={section} />;
  if (block.kind === 'form-card') return <FormCardBlock section={section} />;
  if (block.kind === 'table-kit') return <TableKitBlock section={section} />;
  if (block.kind === 'select-kit') return <SelectKitBlock section={section} />;
  if (block.kind === 'form-kit') return <FormKitBlock section={section} />;
  if (block.kind === 'material-picker') return <MaterialModalsBlock section={section} mode="picker" />;
  if (block.kind === 'material-creator') return <MaterialModalsBlock section={section} mode="creator" />;
  if (block.kind === 'method-card') return <MethodCardBlock section={section} />;
  if (block.kind === 'warning-card') return <NoteCardBlock section={section} variant="warning" />;
  if (block.kind === 'tip-card') return <NoteCardBlock section={section} variant="tip" />;
  if (block.kind === 'inventory') return <InventoryBlock section={section} />;
  if (block.kind === 'supplier-cards') return <SupplierCardsBlock section={section} sc={sc} />;
  if (block.kind === 'badges') return <BadgesBlock section={section} sc={sc} />;
  if (block.kind === 'stats') return <StatsBlock section={section} sc={sc} scLight={scLight} />;
  if (block.kind === 'modal') return <ModalBlock section={section} />;
  return null;
}

/* ------------------------------- الترويسة ------------------------------- */
function HeaderBlock({
  section,
  sc,
  scLight,
}: {
  section: SectionTemplate;
  sc: string;
  scLight: string;
}) {
const Icon = section.icon;
  const isFormulaLab = section.key === 'formula-lab';
  const color = isFormulaLab ? P['d97706'] : sc;
  const colorLight = isFormulaLab ? P['fbbf24'] : scLight;
  /* الترويسة controlled بالكامل — الحالة عند المستخدم */
  const [q, setQ] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [showStats, setShowStats] = useState(false);
  return (
    <div data-section={section.key} style={sectionStyleVars(section.key) as React.CSSProperties}>
      {/* نفس ترويسة القسم الحقيقية — مش نسخة تانية */}
      <SectionHeaderBar
        title={section.label}
        subtitle={section.sub}
        icon={Icon}
        primary={section.primary || undefined}
        searchPlaceholder={section.search}
        search={{ value: q, onChange: setQ }}
        filtersOpen={filtersOpen}
        onToggleFilters={() => setFiltersOpen((v) => !v)}
        selectionActive={selecting}
        onToggleSelect={() => setSelecting((v) => !v)}
        statsActive={showStats}
        onToggleStats={() => setShowStats((v) => !v)}
        hideImportExport
        color={color}
        colorLight={colorLight}
      />
    </div>
  );
}

/* --------------------- تبويبات وعنوان الفورم --------------------- */
/** نفس المكوّنات الحقيقية المستخدمة في كل فورمات البرنامج */
function FormPartsBlock({ section }: { section: SectionTemplate }) {
  const [active, setActive] = useState('basic');
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [qty, setQty] = useState('');

  const tabs: FormTab[] = [
    { id: 'basic', label: 'البيانات الأساسية', icon: FileText, required: [!!name.trim()] },
    { id: 'details', label: 'التفاصيل', icon: FileText, required: [] },
    { id: 'stock', label: 'المخزون والسعر', icon: Boxes, required: [!!price.trim(), !!qty.trim()] },
    { id: 'safety', label: 'السلامة والتخزين', icon: FileText, required: [] },
  ];


  return (
    <div data-section={section.key} style={sectionStyleVars(section.key) as React.CSSProperties}>
<FormTabs tabs={tabs} active={active} onChange={setActive} />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-10 gap-y-8 items-start">
        <Field label="اسم العنصر" hint="اكتب حاجة عشان تشوف علامة الصح تتفعّل">
          <TextField bare value={name} onChange={setName} placeholder="مثال: تكسابون" />
        </Field>
        <Field label="السعر" hint="حقل بعلامة عملة">
          <FieldAddon addon={<span className="currency-badge currency-badge-xs">ج.م</span>}>
            <TextField plain className="fa-input" value={price} onChange={setPrice} placeholder="0.00" />
          </FieldAddon>
        </Field>
        <Field label="الكمية" hint="حقل بعلامة وحدة">
          <FieldAddon addon={<span className="unit-badge unit-badge-xs">جم</span>}>
            <TextField plain className="fa-input" value={qty} onChange={setQty} placeholder="0" />
          </FieldAddon>
        </Field>
      </div>
    </div>
  );
}

/* ---------------------------- فورم إضافة مادة ---------------------------- */
/* الفورم الحقيقي نفسه — مش نسخة مكتوبة بإيد، عشان يفضل مطابق للصفحة في أي تعديل */
function MaterialFormBlock({ section }: { section: SectionTemplate }) {
  const [sectionId, setSectionId] = useState<SectionId>('detergents');

  return (
    <div data-section={section.key}>
      <div className="flex items-center gap-2 mb-5 flex-wrap">
        <FieldLabel plain className="si-tbv-1" label="قسم المواد الخامة" />
        {SECTION_IDS.map((sid) => (
          <Button
            bare
            key={sid}
            type="button"
            className={`tab ${sectionId === sid ? 'active' : ''}`}
            onClick={() => setSectionId(sid)}
          >
            {SECTIONS[sid].name}
          </Button>
        ))}
      </div>

      <RawMaterialForm key={sectionId} sectionId={sectionId} />
    </div>
  );
}

/* ---------------------- كروت الموردين (نفس كارت الصفحة) ---------------------- */
/** نفس كارت المورد اللي في صفحة الموردين الحقيقية بالحرف */
function SupplierCardsBlock({ section, sc }: { section: SectionTemplate; sc: string }) {
  return (
    <div data-section={section.key} style={sectionStyleVars(section.key) as React.CSSProperties}>
      <div className={SUPPLIER_GRID}>
        {PREVIEW_SUPPLIERS.map((supplier, index) => (
          <SupplierCard
            key={supplier.id}
            supplier={supplier}
            index={index}
            sectionColor={sc}
            preview
          />
        ))}
      </div>
    </div>
  );
}

/* ------------------------------- الشارات ------------------------------- */
function BadgesBlock({ section, sc }: { section: SectionTemplate; sc: string }) {
  const groups: { t: string; items: React.ReactNode }[] = [
    {
      t: 'الحالة',
      items: (
        <>
          <StatusBadge label="متوفر" tone="green" />
          <StatusBadge label="مخزون منخفض" tone="amber" />
          <StatusBadge label="نفذ المخزون" tone="red" />
          <StatusBadge label="مسودة" tone="neutral" />
          <StatusBadge label="مؤكدة" tone="blue" />
          <StatusBadge label="مدفوعة" tone="green" />
        </>
      ),
    },
    {
      t: 'التصنيف',
      items: (
        <>
          <RMStatusPill bg={sc} border={`color-mix(in srgb, ${sc} 72%, var(--p-000))`}>التصنيف الأول</RMStatusPill>
          <RMStatusPill bg={P['0d9488']} border={`color-mix(in srgb, var(--p-0d9488) 72%, var(--p-000))`}>التصنيف التاني</RMStatusPill>
          <RMStatusPill bg={P['b91c1c']} border={`color-mix(in srgb, var(--p-b91c1c) 72%, var(--p-000))`}>التصنيف التالت</RMStatusPill>
        </>
      ),
    },
    {
      t: 'العملة والوحدة',
      items: (
        <span className="flex items-center gap-3">
          <span className="currency-badge currency-badge-xs">ج.م</span>
          <span className="currency-badge currency-badge-xs">$</span>
          <span className="unit-badge unit-badge-xs">جم</span>
          <span className="unit-badge unit-badge-xs">لتر</span>
          <span className="unit-badge unit-badge-xs">%</span>
        </span>
      ),
    },
  ];
  return (
    <div data-section={section.key} style={sectionStyleVars(section.key) as React.CSSProperties}>
      <div className="flex flex-col gap-6">
        {groups.map((g) => (
          <div key={g.t}>
            <p className="si-tbv-2 mb-3" >
              {g.t}
            </p>
            <div className="flex items-center flex-wrap gap-3">{g.items}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------ الإحصائيات ------------------------------ */
/** كرة الإحصائيات الحقيقي: التعريفات والألوان والتنيسيق من SECTION_STATS */
function StatsBlock({
  section,
  sc,
  scLight,
}: {
  section: SectionTemplate;
  sc: string;
  scLight: string;
}) {
  const defs = SECTION_STATS[section.key];
  if (!defs?.length) return null;

  const cols = defs.length >= 5 ? 'grid-cols-5 gap-4' : 'grid-cols-4 gap-3';

  return (
    <div data-section={section.key} style={sectionStyleVars(section.key) as React.CSSProperties}>
      <div className={`grid ${cols} mb-5`}>
        {defs.map((d, i) => (
          <StatCard
            key={d.label}
            label={d.label}
            value={d.value ?? '0'}
            icon={<StatIcon def={d} />}
           
           
            index={i}
          />
        ))}
      </div>
    </div>
  );
}

/* ---------------------------- فورم إضافة تركيبة ---------------------------- */
/** نفس فورم التركيبات الحقيقي — زي فورم المواد الخام */
function FormulaFormBlock({ section }: { section: SectionTemplate }) {
  const [sectionId, setSectionId] = useState<SectionId>('detergents');

  return (
    <div data-section={section.key}>
      <div className="flex items-center gap-2 mb-5 flex-wrap">
        <FieldLabel plain className="si-tbv-1" label="قسم التركيبات" />
        {SECTION_IDS.map((sid) => (
          <Button
            bare
            key={sid}
            type="button"
            className={`tab ${sectionId === sid ? 'active' : ''}`}
            onClick={() => setSectionId(sid)}
          >
            {SECTIONS[sid].name}
          </Button>
        ))}
      </div>

      <FormulaFormView key={sectionId} sectionId={sectionId} />
    </div>
  );
}

/* -------------------------------- النوافذ -------------------------------- */
/** نفس النافذة اللي في كل البرنامج — نفس المكوّنات ونوافذ الحذف بالصورة والجماعي */
function ModalBlock({ section }: { section: SectionTemplate }) {
  const [open, setOpen] = useState(false);
  const [single, setSingle] = useState(false);
  const [bulk, setBulk] = useState(false);
  const noun = section.label;
  const count = 3;

  return (
    <div data-section={section.key}>
      <div className="flex items-center gap-2 flex-wrap">
        <ActionButton tone="primary" onClick={() => setOpen(true)}>
          <Plus size={16} /> افتح نافذة
        </ActionButton>
        <ActionButton tone="danger" onClick={() => setSingle(true)}>
          <Trash2 size={16} /> حذف عنصر واحد
        </ActionButton>
        <ActionButton tone="danger" onClick={() => setBulk(true)}>
          <Trash2 size={16} /> حذف جماعي
        </ActionButton>
      </div>

      <Modal isOpen={open} onClose={() => setOpen(false)} title={`نافذة — ${section.label}`} subtitle="نافذة موحّذة لكل البرنامج" icon={LayoutGrid}>
        <p className="si-tbv-3 mb-0" >
          نفس قالب النافذة في كل البرنامج: خلفية معتمة، عنوان، محتوى، وأزرار في الأسفل.
        </p>
      </Modal>

      <DeleteConfirm
        isOpen={single}
        title={`تأكيد حذف العنصر`}
        headline={`«${noun}»`}
        effect={
          <>
            هيختفي نهائيًا من <b>قائمة {section.label}</b> مع كل بياناته.
          </>
        }
        warning="الإجراء نهائي ولا يمكن التراجع عنه!"
        onCancel={() => setSingle(false)}
        onConfirm={() => setSingle(false)}
      />

      <DeleteConfirm
        isOpen={bulk}
        title={`حذف ${count} ${noun}`}
        headline={`${count} ${noun}`}
        effect={
          <>
            هؤلاء العناصر المحددة سيتم حذفها نهائيًا.
          </>
        }
        warning="الإجراء ده ما بيتترجعش."
        confirmLabel={`حذف نهائي (${count})`}
        onCancel={() => setBulk(false)}
        onConfirm={() => setBulk(false)}
      />

    </div>
  );
}

/* --------------------- كارت الفورم الموحّد (نفس المكوّن نفسه) --------------------- */
function FormCardBlock({ section }: { section: SectionTemplate }) {
  const [code, setCode] = useState('');
  const [unit, setUnit] = useState('');

  return (
    <div data-section={section.key} style={sectionStyleVars(section.key) as React.CSSProperties}>
      <FormCard
        title="بيانات الحفظ"
        subtitle={`كارت موحّد لكل فورم في ${section.label} — هيدر ملوّن بالكامل ولمعة وأيقونة`}
        icon={Boxes}
        footer={
          <FormFooter>
            <Button bare type="button" className="btn btn-primary btn-save">حفظ</Button>
            <Button bare type="button" className="btn btn-outline btn-cancel">إلغاء</Button>
          </FormFooter>
        }
      >
        <div className="form-grid-2">
          <Field label="الكود" hint="اكتب الكود عشان تخلص الشارة">
            <TextField bare value={code} onChange={setCode} placeholder="مثال: RM-1001" />
          </Field>
          <Field label="وحدة القياس" hint="دوّر على الحقل ده الأول">
            <TextField bare value={unit} onChange={setUnit} placeholder="مثال: كجم" />
          </Field>
        </div>
      </FormCard>
    </div>
  );
}


/* ---------------- سجل مكونات القسم (متولّد من الكود) ---------------- */
function InventoryBlock({ section }: { section: SectionTemplate }) {
  const inv = SECTION_COMPONENT_INVENTORY[section.key];

  if (!inv) {
    return (
      <p className="si-tbv-4 text-sm" >
        القسم ده لسه مالهوش ملف عرض مسجّل — سيبته فاضي لحد ما يتعمل.
      </p>
    );
  }

  const has = (name: string) => inv.components.some((c) => c.name === name);

  return (
    <div data-section={section.key} style={sectionStyleVars(section.key) as React.CSSProperties}>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        {[
          { label: 'ملفات العرض', value: inv.views.length, tone: 'var(--sc, var(--p-2563eb))' },
          { label: 'مكوّنات مستخدمة', value: inv.components.length, tone: 'var(--sc, var(--p-2563eb))' },
          { label: 'مشتركة', value: inv.components.filter((c) => c.shared).length, tone: P['16a34a'] },
          { label: 'مالهاش قالب', value: inv.noTemplate.length, tone: inv.noTemplate.length ? P['dc2626'] : P['16a34a'] },
        ].map((s) => (
          <div key={s.label} className="dsr-control p-3 text-center" style={statCardStyle(s.tone)}>
            <p className="text-2xl font-black m-0 num-text" style={statValueStyle(s.tone)}>{s.value}</p>
            <p className="si-tbv-4 text-xs font-bold m-0" >{s.label}</p>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="جدول المكوّنات القابل للتمرير">
        <Table className="w-full" style={TABLE_STYLE}>
          <THead>
            <TR style={HEAD_ROW_STYLE}>
              {['المكوّن', 'الملف', 'مشترك؟', 'له قالب؟'].map((h) => (
                <TH key={h} className="text-start p-2 font-black" style={CELL_STYLE}>{h}</TH>
              ))}
            </TR>
          </THead>
          <TBody>
            {inv.components.map((c) => {
              const templated = !inv.noTemplate.includes(c.name);
              return (
                <TR key={c.name} style={BODY_ROW_STYLE}>
                  <TD className="font-black" style={CELL_STYLE}>{`<${c.name} />`}</TD>
                  <TD className="si-tbv-4" style={FILE_CELL_STYLE}>{c.file}</TD>
                  <TD style={CELL_STYLE}>
                    <span className="rm-status-pill" style={statusPillStyle(c.shared)}>
                      {c.shared ? 'مشترك' : 'مش مشترك'}
                    </span>
                  </TD>
                  <TD style={CELL_STYLE}>
                    <span className="rm-status-pill" style={statusPillStyle(templated)}>
                      {templated ? 'أيوه' : 'لأ'}
                    </span>
                  </TD>
                </TR>
              );
            })}
          </TBody>
        </Table>
      </div>

      {inv.noTemplate.length > 0 && (
        <p className="si-tbv-5 text-sm mt-4 mb-0" >
          ⚠ مش معروض في التمبليت: <b>{inv.noTemplate.join(' · ')}</b>
        </p>
      )}
      {inv.orphanTemplate.length > 0 && (
        <p className="si-tbv-6 text-sm mt-2 mb-0" >
          ⚠ مكتوب في التمبليت بس مش مستخدم في القسم: <b>{inv.orphanTemplate.join(' · ')}</b>
        </p>
      )}
      <p className="si-tbv-4 text-xs mt-3 mb-0" >
        السجل متولّد آليًا من الكود نفسه بمخرجات <code>scripts/gen_registry.py</code> — مش مكتوب بإيد.
      </p>
    </div>
  );
}
/** المكوّنات المستخدمة فعلاً في القسم — من السجل المتولّد */
function usesIn(sectionKey: string, name: string): boolean {
  return !!SECTION_COMPONENT_INVENTORY[sectionKey]?.components.some((c) => c.name === name);
}

/* ---------------- هيكل الجدول ---------------- */
type KitRow = { id: string; code: string; name: string; qty: number; price: number };

const KIT_ROWS: KitRow[] = [
  { id: '1', code: 'RM-1001', name: 'سلفات', qty: 250, price: 42.5 },
  { id: '2', code: 'RM-1002', name: 'كوكاميد', qty: 120, price: 58 },
  { id: '3', code: 'RM-1003', name: 'حمض السيتريك', qty: 80, price: 30.75 },
];

function TableKitBlock({ section }: { section: SectionTemplate }) {
  const k = section.key;
  const { sc } = sectionColor(k);
  const useCode = usesIn(k, 'RMCode');
  const useMoney = usesIn(k, 'RMMoney');
  const useAmount = usesIn(k, 'MoneyAmount');
  const useTable = usesIn(k, 'DataTable');
  const useCard = usesIn(k, 'RMTableCard');

  /* لو القسم بيستخدم DataTable فهو بطبيعة الحالة بيستخدم كارت الجدول */
  const cols = [
    ...(useCode ? [{ key: 'code', header: 'الكود', render: (r: KitRow) => <RMCode>{r.code}</RMCode> }] : []),
    { key: 'name', header: 'الاسم', render: (r: KitRow) => <span className="font-bold">{r.name}</span> },
    ...(useAmount
      ? [{ key: 'price', header: 'السعر', render: (r: KitRow) => <MoneyAmount value={r.price} accent={sc} /> }]
      : []),
  ];

  const body = useTable ? (
    <DataTable columns={cols} data={KIT_ROWS} keyExtractor={(r) => r.id} emptyMessage="لا توجد بيانات" emptyIcon={<LayoutGrid />} />
  ) : (
    <div className="card-body flex flex-wrap items-center gap-3">
      {useCode && <RMCode>RM-1001</RMCode>}
      {useMoney && <RMMoney value={1250.5} />}
      {useAmount && <MoneyAmount value={42.5} accent={sc} />}
    </div>
  );

  const inner = (
    <>
      <div className="card-header flex items-center justify-between gap-3">
        <h3 className="font-black text-lg">جدول القسم</h3>
        <div className="flex items-center gap-2">
          {useCode && <RMCode>RM-1001</RMCode>}
          {useMoney && <RMMoney value={1250.5} />}
          {useAmount && <MoneyAmount value={42.5} accent={sc} />}
        </div>
      </div>
      {body}
    </>
  );

  return (
    <div data-section={k} style={sectionStyleVars(k) as React.CSSProperties}>
      {useCard ? <RMTableCard>{inner}</RMTableCard> : <CardShell>{inner}</CardShell>}
    </div>
  );
}

/* ---------------- هيكل القوائم المنسدلة ---------------- */
function SelectKitBlock({ section }: { section: SectionTemplate }) {
  const k = section.key;
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const { sc } = sectionColor(k);
  const useSelect = usesIn(k, 'Select');
  const useUnit = usesIn(k, 'UnitSelect');
  const { units: settingsUnits } = useAllUnits();
  const units = settingsUnits.map((u) => ({ value: u.id, label: u.symbol }));

  if (!useSelect && !useUnit) return null;
  return (
    <div data-section={k} style={sectionStyleVars(k) as React.CSSProperties}>
      <div className="form-grid-2">
        {useSelect && (
          <Field label="قائمة عامة">
            <Select placeholder="اختر عنصرًا" options={units} value={a} onChange={setA} />
          </Field>
        )}
        {useUnit && (
          <Field label="قائمة الوحدات">
            <UnitSelect value={b} onChange={setB} options={units} placeholder="اختر الوحدة" />
          </Field>
        )}
      </div>
      <p className="si-tbv-4 text-xs mt-4 mb-0" >
        القوائم بتاخد لون القسم من <code>--sc</code> — دلوقتي <code>{sc}</code>.
      </p>
    </div>
  );
}

/* ---------------- هيكل الحقول وكارت الفورم ---------------- */
function FormKitBlock({ section }: { section: SectionTemplate }) {
  const k = section.key;
  const [tab, setTab] = useState('a');
  const [v, setV] = useState('');
  const [grow, setGrow] = useState('');
  const useTabs = usesIn(k, 'FormTabs');
  const useCard = usesIn(k, 'FormCard');
  const useField = usesIn(k, 'Field');
  const useGrow = usesIn(k, 'AutoGrowTextarea');
  const tabs: FormTab[] = [
    { id: 'a', label: 'أساسي', icon: FileText, required: [!!v.trim()] },
    { id: 'b', label: 'تفاصيل', icon: FileText, required: [] },
  ];

  const fields = (
    <div className="form-grid-2">
      {useField && (
        <Field label="حقل نصّي" hint="اكتب حاجة">
          <TextField bare value={v} onChange={setV} placeholder="مثال: تكسابون" />
        </Field>
      )}
      {useGrow && (
        <Field label="حقل بياخد التلقائي">
          <AutoGrowTextarea
            rows={1}
            className="input w-full resize-none overflow-hidden"
            value={grow}
            onChange={(e) => setGrow(e.target.value)}
            placeholder="يكبر مع المحتوى"
          />
        </Field>
      )}
    </div>
  );

  return (
    <div data-section={k} style={sectionStyleVars(k) as React.CSSProperties}>
      {useTabs && <FormTabs tabs={tabs} active={tab} onChange={setTab} />}
      {useCard ? (
        <FormCard
          title="كارت موحّد"
          subtitle="نفس الكارت المستخدم في كل فورم في البرنامج"
          icon={FileText}
          footer={<FormFooter><Button bare type="button" className="btn btn-primary btn-save">حفظ</Button></FormFooter>}
        >
          {fields}
        </FormCard>
      ) : (
        fields
      )}
    </div>
  );
}

/* ---------------- نوافذ الخامات — نفس المكوّنات الحقيقية ---------------- */
function MaterialModalsBlock({ section, mode }: { section: SectionTemplate; mode: 'picker' | 'creator' }) {
  const [open, setOpen] = useState(false);
  const { sc } = sectionColor(section.key);
  const { units: settingsUnits } = useAllUnits();
  const units = settingsUnits.map((u) => ({ value: u.id, label: u.symbol }));

  return (
    <div data-section={section.key} style={sectionStyleVars(section.key) as React.CSSProperties}>
      {!open ? (
        <Button bare type="button" className="btn btn-primary" onClick={() => setOpen(true)}>
          <Plus size={16} /> {mode === 'picker' ? 'افتح نافذة اختيار خامة' : 'افتح نافذة خامة جديدة'}
        </Button>
      ) : (
        <>
          {mode === 'picker' ? (
            <MaterialPickerModal
              accent={{ main: sc }}
              unitOptions={units}
              materials={[
                { id: 'm1', name: 'سلفات', unit: 'kg', price: 42, category: 'مواد فعالة سطحياً' },
                { id: 'm2', name: 'كوكاميد', unit: 'kg', price: 58, category: 'مرطبات' },
                { id: 'm3', name: 'حمض الس citric', unit: 'kg', price: 30, category: 'منظمات pH' },
                { id: 'm4', name: 'زيوت عطرية', unit: 'l', price: 210, category: 'مكثفات' },
              ]}
              onClose={() => setOpen(false)}
              onConfirm={() => setOpen(false)}
            />
          ) : (
            <MaterialCreatorModal
              accent={{ main: sc }}
              unitOptions={units}
              onClose={() => setOpen(false)}
              onSave={() => setOpen(false)}
            />
          )}
        </>
      )}
    </div>
  );
}

/* ---------------- كارت التحذيرات/النصائح — نفس المكوّن الحقيقي ---------------- */
function NoteCardBlock({ section, variant }: { section: SectionTemplate; variant: 'warning' | 'tip' }) {
  const [lines, setLines] = useState<string[]>(
    variant === 'warning'
      ? ['يُحفظ في مكان بارد', 'الابتعاد عن الحرارة والأشعة المباشرة']
      : ['ابدأ بكمية صغيرة وجرّب على عينة', 'سجّل كل تعديل بتعمله'],
  );
  return (
    <div data-section={section.key} style={sectionStyleVars(section.key) as React.CSSProperties}>
      <LinesNoteCard
        variant={variant}
        lines={lines}
        onChangeLine={(i, v) => setLines((prev) => prev.map((x, k) => (k === i ? v : x)))}
        placeholder={variant === 'warning' ? 'اكتب التحذيرات هنا... (كل سطر = تحذير)' : 'اكتب النصائح هنا... (كل سطر = نصيحة)'}
      />
    </div>
  );
}

/* ---------------- كارت طريقة العمل — نفس المكوّن الحقيقي ---------------- */
function MethodCardBlock({ section }: { section: SectionTemplate }) {
  const [methodText, setMethodText] = useState(
    'تحضير الكحول — اترك الكحول العطري ليتعادل حرارته مع حرارة الغرفة\n' +
    'الخلط — أضف المكونات بالتدريج مع التحريك المستمر\n' +
    'ضبط الحموضة — راجع آخر قراءة من PH أثناء التطبيق\n' +
    'التحقق — خد عينة وراجع الثبات واللون والرائحة',
  );
  const { sc, scLight } = sectionColor(section.key);
  return (
    <div data-section={section.key} style={sectionStyleVars(section.key) as React.CSSProperties}>
      <MethodStepsCard value={methodText} onChange={setMethodText} accent={sc} accentLight={scLight} />
    </div>
  );
}

/* ---------------- سجل مكونات القسم (متولّد من الكود) ---------------- */

/* ═════════ src/design/blocks/index.ts (مدمج) ═════════ */
/** الواجهة العامة لكتل التصميم — لا تستورد كتلة مباشرة من خارج هذا المجلد. */



