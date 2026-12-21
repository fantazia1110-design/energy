'use client';

/**
 * ============================================================
 *  🧮 تكاليف التشغيل — مربعات كهرمانية جنب بعض
 *  كل بند مربع واحد بنفس شكل خانات «بيانات التركيبة» بالظبط:
 *  مربع كهرماني + نص أبيض، ويحمل اسم البند وفئته
 *  ومفتاح «مبلغ / نسبة %» وقيمته وأزرار تكرار وحذف.
 *  يجمع: التعبئة + العمالة + الكهرباء + مصاريف أخرى،
 *  مع إمكانية إضافة فئات مخصصة جديدة (اسم + لون + نوع ثابت/متغير).
 *  كل بند يقبل مبلغاً مباشراً أو نسبة % من الأساس، وتحته
 *  شريط إحصائيات بالإجمالي والتفصيل لكل فئة.
 * ============================================================
 */
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Factory, Package, Trash2, Building2, PlusCircle, Copy, Wallet, Tags, X, Pencil, Check, Info, Zap, PercentCircle, Coins, ClipboardList } from 'lucide-react';
import { Button } from '@/design/primitives/Button';
import { type KindTotals, emptyKindTotals, mergeKinds, clampPct } from './totals';
import { formatNumber } from '@/lib/utils';
import type {
  OperatingCategory,
  OperatingMode,
  OperatingKind,
  OperatingCostRow,
  OperCatMeta,
  OperatingTotals,
  OperatingDetail,
} from './types';
export type {
  EntryShared,
  OperatingCategory,
  OperatingMode,
  OperatingKind,
  OperatingCostRow,
  OperCatMeta,
  OperatingTotals,
  OperatingDetail,
} from './types';
import {
  toNum, KIND_LABEL, KIND_META, nid, namePlaceholder, blankRow,
  initialRows, normalizeCategory, normalizeRows, operatingShare,
} from './logic';
export { sameOperating } from './logic';
import Select from '@/design/primitives/field/Select';
import { BlockRenderer } from '@/design/blocks';
import { useToast } from '@/design/primitives/feedback/Toast';
import { CountText, MoneyAmount as MoneyAmount } from '@/design/primitives/Text';
import { CurrencyBadge as CurrencyBadge } from '@/design/primitives/Badge';
import { FormCard as FormCard } from '@/design/primitives/Card';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import { TextField } from '@/design/primitives/Field';
import { CE_COLORS, CE_PALETTE_HEXES, makeCePalette } from '@/design/palette/screens/formulas';

/* ============================================================
   الأنواع والمنطق النقي → CostEntryTables.types.ts / CostEntryTables.logic.ts
   (تُعاد تصديرها هنا لأن بقية المشروع يستوردها من هذا المسار)
   ============================================================ */

/* ---------------- الفئات الافتراضية: اللون + الأيقونة + الطبيعية ---------------- */

const DEFAULT_CATEGORIES: OperCatMeta[] = [
  { value: 'packaging', label: 'التعبئة', addLabel: 'إضافة عنصر', dot: CE_COLORS.cyan500, c: CE_COLORS.cyan500, deep: CE_COLORS.cyan700, light: CE_COLORS.cyan400, soft: CE_COLORS.cyan200, icon: <Package size={14} />, kind: 'variable', builtin: true },
  { value: 'labor', label: 'العمالة', addLabel: 'إضافة بند', dot: CE_COLORS.orange600, c: CE_COLORS.orange600, deep: CE_COLORS.orange700, light: CE_COLORS.orange400, soft: CE_COLORS.orange200, icon: <Factory size={14} />, kind: 'variable', builtin: true },
  { value: 'electricity', label: 'الكهرباء', addLabel: 'إضافة بند', dot: CE_COLORS.blue600, c: CE_COLORS.blue600, deep: CE_COLORS.blue700, light: CE_COLORS.blue400, soft: CE_COLORS.blue100, icon: <Zap size={14} />, kind: 'variable', builtin: true },
  { value: 'other', label: 'مصاريف أخرى', addLabel: 'إضافة مصروف', dot: CE_COLORS.amber600, c: CE_COLORS.amber600, deep: CE_COLORS.amber700, light: CE_COLORS.amber400, soft: CE_COLORS.amber200, icon: <Building2 size={14} />, kind: 'variable', builtin: true },
  { value: 'waste', label: 'الهالك / الهادر', addLabel: 'إضافة هالك', dot: CE_COLORS.red900, c: CE_COLORS.red700, deep: CE_COLORS.red950, light: CE_COLORS.red600, soft: CE_COLORS.red200, icon: <Trash2 size={14} />, kind: 'variable', builtin: true },
];

const CAT_PALETTES = CE_PALETTE_HEXES.map(makeCePalette);
/** القيمة الابتدائية للإجمالي: أصفار — المستخدم يكتب المبالغ بنفسه */
export function initialOperatingTotals(): OperatingTotals {
  const byCat: Record<string, number> = {};
  DEFAULT_CATEGORIES.forEach((c) => (byCat[c.value] = 0));
  return { byCat, fixed: 0, variable: 0, semi: 0, total: 0, manufacturing: 0 };
}

/* ---------------- مفتاح مبلغ/نسبة داخل المربع ---------------- */

const MODE_CONFIG: Record<OperatingMode, { label: string; icon: React.ReactNode; sub: string; hint: string }> = {
  amount: { label: 'للطلبية', icon: <Coins size={17} strokeWidth={2.4} />, sub: 'إجمالي الطلبية', hint: 'مبلغ إجمالي للطلبية كلها — يُدفع مرة واحدة للطلبية' },
  perPiece: { label: 'للقطعة', icon: <Tags size={17} strokeWidth={2.4} />, sub: 'لكل وحدة', hint: 'مبلغ لكل وحدة تُضرب بعدد القطع لإجمالي الطلبية' },
  percent: { label: 'نسبة %', icon: <PercentCircle size={17} strokeWidth={2.4} />, sub: 'من الأساس', hint: 'نسبة مئوية من الأساس (خامات + تصنيع)' },
};

const ModePills = memo(function ModePills({
  mode,
  onChange,
}: {
  mode: OperatingMode;
  onChange: (m: OperatingMode) => void;
}) {
  return (
    <div
      role="group"
      aria-label="طريقة الحساب: للطلبية أو للقطعة أو نسبة مئوية"
      className="si-cost-entry-1"
    >
      {(['amount', 'perPiece', 'percent'] as const).map((m) => {
        const active = mode === m;
        const { label, icon, sub, hint } = MODE_CONFIG[m];
        return (
          <Button
            bare
            key={m}
            type="button"
            onClick={() => onChange(m)}
            ariaPressed={active}
            title={hint}
            className={`${'bravo-mode-pill' + (active ? ' bravo-mode-pill--active' : '')} ce-auto-1`}
            
           style={{ ['--ce-dyn-1' as string]: active ? 'var(--ce-amber-800)' : 'var(--ce-white-88)', ['--ce-dyn-2' as string]: active
                ? 'var(--px-1-5) solid var(--ce-white)'
                : 'var(--px-1-5) solid transparent', ['--ce-dyn-3' as string]: active
                ? '0 var(--px-6) var(--px-16) -6px var(--ce-black-50), inset 0 var(--px-1-5) 0 var(--ce-white)'
                : 'none', ['--ce-dyn-4' as string]: active ? 'none' : '0 var(--px-1) var(--px-2) var(--ce-black-45)' }}>
            <span className="mode-pill-inner">
            <span
              aria-hidden
              
             className="ce-auto-2" style={{ ['--ce-dyn-5' as string]: active ? 'var(--ce-white)' : 'var(--ce-white)', ['--ce-dyn-6' as string]: active
                  ? 'linear-gradient(150deg, var(--ce-amber-400), var(--ce-amber-600) 62%, var(--ce-amber-700))'
                  : 'linear-gradient(150deg, var(--ce-amber-400-85), var(--ce-amber-700-75))', ['--ce-dyn-7' as string]: active
                  ? '0 var(--px-4) var(--px-10) -4px var(--ce-c-78350f-75), inset 0 var(--px-1) 0 var(--ce-white-55)'
                  : 'inset 0 var(--px-1) 0 var(--ce-white-30)' }}>
              {icon}
            </span>
            <span className="si-cost-entry-2">{label}</span>
            <span  className="ce-auto-3" style={{ ['--ce-dyn-8' as string]: active ? 0.75 : 0.6 }}>
              {sub}
            </span>
            </span>
          </Button>
        );
      })}
    </div>
  );
});

/* ---------------- مربع بند واحد ---------------- */

const OperatingBox = memo(function OperatingBox({
  row,
  share,
  base,
  baseUnavailable = false,
  pieces,
  total,
  meta,
  categories,
  dragging,
  dropTarget,
  onField,
  onCategory,
  onMode,
  onDuplicate,
  onRemove,
  onEditCategory,
  onDragStartRow,
  onDragOverRow,
  onDropRow,
  onDragEndRow,
}: {
  row: OperatingCostRow;
  share: number;
  base: number;
  /** الأساس (تكلفة الخامات) غير متاح — بنود النسبة تُعرض «—» لا صفرًا */
  baseUnavailable?: boolean;
  pieces: number;
  total: number;
  meta: OperCatMeta;
  categories: OperCatMeta[];
  dragging: boolean;
  dropTarget: boolean;
  onField: (id: string, field: 'name' | 'value', value: string) => void;
  onCategory: (id: string, category: OperatingCategory) => void;
  onMode: (id: string, mode: OperatingMode) => void;
  onDuplicate: (id: string) => void;
  onRemove: (id: string) => void;
  onEditCategory: (category: OperatingCategory) => void;
  onDragStartRow: (id: string) => void;
  onDragOverRow: (id: string) => void;
  onDropRow: (id: string) => void;
  onDragEndRow: () => void;
}) {
  const sharePctOfTotal = total > 0 ? (share / total) * 100 : 0;

  return (
    <div
      className="lab-box ce-auto-4"
      draggable
      onDragStart={(e) => {
        const t = e.target as HTMLElement;
        if (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.closest('button')) {
          e.preventDefault();
          return;
        }
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', row.id);
        onDragStartRow(row.id);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        onDragOverRow(row.id);
      }}
      onDrop={(e) => {
        e.preventDefault();
        onDropRow(row.id);
      }}
      onDragEnd={onDragEndRow}
      
     style={{ ['--ce-dyn-9' as string]: 'grab', ['--ce-dyn-10' as string]: dragging ? 0.45 : 1, ['--ce-dyn-11' as string]: dropTarget ? 'var(--px-3) solid var(--ce-amber-400)' : 'var(--px-3) solid transparent', ['--ce-dyn-12' as string]: 'opacity var(--ds-t-0p2) var(--ds-ease-default), outline-color var(--ds-t-0p2) var(--ds-ease-default), transform var(--ds-t-0p2) var(--ds-ease-default)' }}>
      {/* اسم البند + أزرار الإجراءات في المنتصف */}
      <div className="si-cost-entry-3">
        <div className="si-cost-entry-4">
          <div className="si-cost-entry-5">
            <label className="si-cost-entry-6 op-label" >اسم البند</label>
            <span
              className="op-cat-badge ce-auto-5"
              
             style={{ ['--ce-dyn-13' as string]: `linear-gradient(135deg, ${meta.c}, ${meta.deep})`, ['--ce-dyn-14' as string]: `0 var(--px-4) var(--px-10) -4px ${meta.deep}aa, inset 0 var(--px-1) 0 var(--ce-white-35)` }}>
              {meta.label}
            </span>
          </div>
          <div className="si-cost-entry-7">
            <div className="si-cost-entry-8">
              <Button
                bare
                type="button"
                title="تعديل الفئة"
                ariaLabel="تعديل الفئة"
                className="bravo-op-edit ce-icon-btn ce-op-edit-static"
                style={{
                  ['--op-edit-bg' as string]: `linear-gradient(135deg, ${meta.c}, ${meta.deep})`,
                  ['--op-edit-sh' as string]: `0 var(--px-4) var(--px-10) -4px ${meta.deep}aa`,
                  ['--op-edit-sh-hover' as string]: `0 var(--px-8) var(--px-16) -6px ${meta.deep}cc`,
                } as React.CSSProperties}
                onClick={() => onEditCategory(row.category)}
              >
                <Pencil size={16} strokeWidth={2.8} />
              </Button>
              <span className="si-cost-entry-9">تعديل</span>
            </div>
            <div className="si-cost-entry-8">
              <Button
                bare
                type="button"
                title="تكرار"
                ariaLabel="تكرار البند"
                className="bravo-op-dup ce-icon-btn ce-auto-6"
                
                onClick={() => onDuplicate(row.id)}
              >
                <Copy size={15} />
              </Button>
              <span className="si-cost-entry-9">تكرار</span>
            </div>
            <div className="si-cost-entry-8">
              <Button
                bare
                type="button"
                title="حذف"
                ariaLabel="حذف البند"
                className="bravo-op-del ce-icon-btn ce-auto-7"
                
                onClick={() => onRemove(row.id)}
               style={{ ['--ce-dyn-15' as string]: 'var(--op-del-bg)' }}>
                <Trash2 size={15} />
              </Button>
              <span className="si-cost-entry-9">حذف</span>
            </div>
          </div>
        </div>
        <div className="si-cost-entry-10">
          <span
            aria-hidden
            title={meta.label}
            
           className="ce-auto-8" style={{ ['--ce-dyn-16' as string]: meta.dot, ['--ce-dyn-17' as string]: `0 0 0 var(--px-2) ${meta.dot}55` }} />
          <TextField
            plain
            className="op-white-field ce-auto-9"
            value={row.name}
            onChange={(v) => onField(row.id, 'name', v)}
            placeholder={namePlaceholder(row.category)}
            ariaLabel="اسم البند"
            
           />
        </div>
      </div>

      {/* الفئة — قائمة منسدلة */}
      <div className="si-cost-entry-11">
        <label className="si-cost-entry-12 op-label" >الفئة</label>
        <div
          className="op-cat-box ce-cat-box"
          style={{ ['--cat-c' as string]: meta.c, ['--cat-deep' as string]: meta.deep } as React.CSSProperties}
        >
          <Select
            options={categories.map((c) => ({ value: c.value, label: c.label }))}
            value={row.category}
            valueLabel={meta.label}
            aria-label="الفئة"
            popupClassName="lab-amber-popup"
            onChange={(v) => onCategory(row.id, v as OperatingCategory)}
          />
        </div>
      </div>

      {/* طريقة الحساب — عرض كامل */}
      <div className="si-cost-entry-11">
        <ModePills mode={row.mode} onChange={(m) => onMode(row.id, m)} />
      </div>

      {/* القيمة — مربع أبيض مع وحدة داخلية */}
      <div>
        <div className="si-cost-entry-13">
          <label className="si-cost-entry-14 op-label" >
            {row.mode === 'percent' ? 'النسبة % من الأساس' : row.mode === 'perPiece' ? 'تكلفة القطعة' : 'القيمة المباشرة (للطلبية)'}
          </label>
          <span
            
            title={
              row.mode === 'percent'
                ? 'نسبة مئوية من الأساس (خامات + تصنيع)'
                : row.mode === 'perPiece'
                  ? 'مبلغ لكل وحدة تُضرب بعدد القطع لإجمالي الطلبية'
                  : 'مبلغ ثابت للطلبية كلها'
            }
           className="ce-auto-10">
            {MODE_CONFIG[row.mode].icon}
            <span className="si-cost-entry-15">{MODE_CONFIG[row.mode].label.toUpperCase()}</span>
          </span>
        </div>
        {row.mode === 'percent' && (
          <span className="op-label-note" suppressHydrationWarning>الأساس {baseUnavailable ? '—' : <MoneyAmount plain value={base} />}</span>
        )}
        {row.mode === 'perPiece' && (
          <span className="op-label-note" suppressHydrationWarning>عدد القطع {formatNumber(pieces, 0)}</span>
        )}
        {row.mode === 'amount' && (
          <span className="op-label-note" suppressHydrationWarning>نسبة {formatNumber(sharePctOfTotal, 1)}% من الإجمالي</span>
        )}
        <div className="op-money">
          <TextField
            plain
            className="op-white-field op-value-field ce-auto-11"
            value={row.value}
            onChange={(v) => onField(row.id, 'value', v)}
            placeholder="0"
            inputMode="decimal"
            lang="en"
            dir="ltr"
            ariaLabel={row.mode === 'percent' ? 'النسبة %' : row.mode === 'perPiece' ? 'تكلفة القطعة' : 'المبلغ للطلبية'}
            
           />
          {row.mode === 'percent' ? (
            <span className="op-suffix">%</span>
          ) : (
            /* العملة جوه مربع المبلغ بس — بقالب شارات موحّد بلون الفئة */
            <span className="si-cost-entry-16 op-suffix" >
              <CurrencyBadge variant="text" size="xs" accent={meta.c} />
            </span>
          )}
        </div>
        <p className="si-cost-entry-17 op-share" suppressHydrationWarning >
          {baseUnavailable && row.mode === 'percent'
            ? <>—</>
            : row.mode === 'percent'
            ? <>تُعادل <MoneyAmount plain value={share} /> — {formatNumber(clampPct(toNum(row.value)), 1)}% من الأساس</>
            : row.mode === 'perPiece'
              ? <>للطلبية <MoneyAmount plain value={share} /> (<MoneyAmount plain value={share / pieces} /> للقطعة × {formatNumber(pieces, 0)})</>
              : <>المساهمة من الإجمالي <MoneyAmount plain value={share} /> ({formatNumber(sharePctOfTotal, 1)}%)</>}
        </p>
      </div>
    </div>
  );
});

/* ---------------- مربع إحصائي (نفس الشكل الكهرماني) ---------------- */

/* شريحة Metrics أفقية — أيقونة + تسمية وقيمة فوق بعضها (لنسبة/للطلبية/للقطعة) */
const MetricChip = memo(function MetricChip({
  icon,
  label,
  value,
  title,
  c,
  deep,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  title?: string;
  c?: string;
  deep?: string;
}) {
  const deepC = deep ?? CE_COLORS.amber800;
  const mainC = c ?? 'var(--ce-amber-700)';
  return (
    <div
      className="si-cost-entry-18 op-metric-chip bravo-metric-chip"
      title={title}
    >
      <span
        aria-hidden
        
       className="ce-auto-12" style={{ ['--ce-dyn-18' as string]: `linear-gradient(145deg, ${mainC}, ${deepC})` }}>
        {icon}
      </span>
      <span className="si-cost-entry-19">
        <span className="si-cost-entry-20">{label}</span>
        <span
          className="si-cost-entry-21 op-mini-v"
        >
          {value}
        </span>
      </span>
    </div>
  );
});

const StatBox = memo(function StatBox({
  icon,
  c,
  light,
  soft,
  deep,
  label,
  value,
  count,
  countLabel,
  countTitle,
  ratio,
  ratioLabel,
  ratioTitle,
  pct,
  canRemove,
  onEdit,
  onRemove,
  perPiece,
  perOrder,
  perPieceTitle,
  perOrderTitle,
  addLabel,
  onAdd,
}: {
  icon: React.ReactNode;
  c: string;
  light: string;
  soft: string;
  deep: string;
  label: string;
  value: React.ReactNode;
  count: string;
  countLabel: string;
  countTitle: string;
  ratio: string;
  ratioLabel: string;
  ratioTitle: string;
  pct: number;
  canRemove?: boolean;
  onEdit?: () => void;
  onRemove?: () => void;
  perPiece: React.ReactNode;
  perOrder: React.ReactNode;
  perPieceTitle: string;
  perOrderTitle: string;
  addLabel: string;
  onAdd: () => void;
}) {
  return (
    <div
      className="bravo-cost-stat-box ce-auto-13"
      
     style={{ ['--ce-dyn-19' as string]: `var(--px-1-5) solid ${soft}`, ['--ce-dyn-20' as string]: `linear-gradient(145deg, ${light}, ${c})` }}>
      {onEdit && (
        <Button
          bare
          type="button"
          title="تعديل الفئة"
          ariaLabel="تعديل الفئة"
          className="bravo-stat-edit ce-stat-icon-btn ce-stat-edit-static"
          onClick={onEdit}
          style={{
            ['--sb-c' as string]: c,
            ['--sb-deep' as string]: deep,
            ['--sb-sh' as string]: `0 var(--px-4) var(--px-12) -4px ${deep}cc`,
            ['--sb-sh-hover' as string]: `0 var(--px-8) var(--px-16) -6px ${deep}e6`,
          } as React.CSSProperties}
        >
          <Pencil size={15} strokeWidth={2.8} />
        </Button>
      )}
      {canRemove && (
        <Button
          bare
          type="button"
          title="حذف الفئة"
          ariaLabel="حذف الفئة"
          className="bravo-stat-remove ce-stat-icon-btn ce-auto-14"
          onClick={onRemove}
          
         style={{ ['--ce-dyn-23' as string]: 'var(--sb-rm-op)', ['--ce-dyn-24' as string]: 'var(--sb-rm-bg)' }}>
          <X size={12} />
        </Button>
      )}
      <p className="si-cost-entry-22">
        <span className="si-cost-entry-23">{icon}</span>
        {label}
      </p>
      <p className="si-cost-entry-24">{value}</p>

      {/* مربعات سفلية واضحة: عدد البنود + النسبة — بلون الفئة ونص أبيض */}
      <div className="si-cost-entry-25">
        <div className="op-mini-chip ce-auto-15" title={countTitle}  style={{ ['--chip-c' as string]: c, ['--ce-dyn-25' as string]: `linear-gradient(145deg, ${c}, ${deep})`, ['--ce-dyn-26' as string]: `0 var(--px-4) var(--px-10) -4px ${deep}88` }}>
          <span className="si-cost-entry-26 op-mini-k" >{countLabel}</span>
          <span className="si-cost-entry-27 op-mini-v" >{count}</span>
        </div>
        <MetricChip icon={<PercentCircle size={16} />} label={ratioLabel} value={ratio} title={ratioTitle} c={c} deep={deep} />
      </div>

      {/* التكلفة للطلبية والتكلفة للقطعة */}
      <div className="si-cost-entry-28">
        <MetricChip icon={<ClipboardList size={16} />} label="للطلبية" value={perOrder} title={perOrderTitle} c={c} deep={deep} />
        <MetricChip icon={<Package size={16} />} label="للقطعة" value={perPiece} title={perPieceTitle} c={c} deep={deep} />
      </div>

      <div className="op-share-bar" title={ratioTitle}>
        <span   className="ce-auto-16" style={{ ['--ce-dyn-27' as string]: `${pct}%` }} />
      </div>

      {/* إضافة بند لهذه الفئة */}
      <Button
        bare
        type="button"
        onClick={onAdd}
        title={`${addLabel} — ${label}`}
        className="bravo-stat-add ce-auto-17"
        
       style={{ ['--ce-dyn-28' as string]: `linear-gradient(135deg, ${c}, ${deep})` }}>
        <PlusCircle size={13} />
        {addLabel}
      </Button>
    </div>
  );
});
/* ---------------- فورم مركزي على نفس نمط فورمات البرنامج ---------------- */

const CenterModal = memo(function CenterModal({
  title,
  subtitle,
  icon,
  onClose,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <BlockRenderer
      id="overlay"
      variant="dialog"
      isOpen
      onClose={onClose}
      title={title}
      subtitle="تعبئة وعمالة وكهرباء ومصاريف أخرى"
      icon={Tags}
      size="full"
      className="form-tinted"
      footer={footer}
    >
      <div className="frm">
        <div className="frm-head">
          <span className="frm-head-ic">{icon}</span>
          <div className="frm-head-tx">
            <p className="frm-title">{title}</p>
            <p className="frm-sub">{subtitle}</p>
          </div>
        </div>
        {children}
      </div>
    </BlockRenderer>
  );
});

/* ---------------- نموذج إضافة/تعديل فئة ---------------- */

const CategoryForm = memo(function CategoryForm({
  title,
  submitLabel,
  initial,
  onSubmit,
  onClose,
}: {
  title: string;
  submitLabel: string;
  initial?: OperCatMeta | null;
  onSubmit: (patch: { label: string; kind: OperatingKind; base: string }) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(initial?.label ?? '');
  const [palette, setPalette] = useState(() => {
    if (!initial) return 0;
    const i = CAT_PALETTES.findIndex((p) => p.c === initial.c);
    return i >= 0 ? i : 0;
  });
  const [kind, setKind] = useState<OperatingKind>(initial?.kind ?? 'variable');

  const submit = () => {
    if (!name.trim()) return;
    onSubmit({ label: name.trim(), kind, base: CAT_PALETTES[palette].c });
  };

  return (
    <CenterModal
      title={title}
      subtitle="الاسم واللون والطبيعة — الإضافة والتعديل بنفس الفورم"
      icon={<Tags size={20} />}
      onClose={onClose}
      footer={
        <>
          <HeaderActionButton
            label={submitLabel}
            icon={initial ? <Check size={20} /> : <PlusCircle size={20} />}
            color={CE_COLORS.amber600}
            colorLight={CE_COLORS.amber400}
            index={0}
            onClick={submit}
            disabled={!name.trim()}
          />
          <HeaderActionButton
            label="إلغاء"
            icon={<X size={20} />}
            color={CE_COLORS.red600}
            colorLight={CE_COLORS.red200}
            index={1}
            onClick={onClose}
          />
        </>
      }
    >
      <div className="si-cost-entry-29">
        <div className="si-cost-entry-30">
          <label className="si-tbv-1 op-label" >
            اسم الفئة
            <span className="op-label-note">مثال: النقل، الصيانة، المرتبات</span>
          </label>
          <TextField
            plain
            className="op-white-field ce-auto-18"
            value={name}
            onChange={setName}
            placeholder="اكتب اسم الفئة"
            ariaLabel="اسم الفئة"
            
            onKeyDown={(e) => {
              if (e.key === 'Enter') submit();
            }}
           />
        </div>

        <div className="si-cost-entry-30">
          <label className="si-tbv-1 op-label" >
            طبيعة التكلفة
            <span className="op-label-note">تظهر في شرائح الإجمالي: ثابت / متغير / شبه متغير</span>
          </label>
          <div className="si-cost-entry-32">
            {KIND_META.map((k) => {
              const kindColors: Record<string, { c: string; deep: string; light: string }> = {
                fixed: { c: CE_COLORS.blue600, deep: CE_COLORS.blue700, light: CE_COLORS.blue400 },
                variable: { c: CE_COLORS.orange600, deep: CE_COLORS.orange700, light: CE_COLORS.orange400 },
                semi: { c: CE_COLORS.cyan500, deep: CE_COLORS.cyan700, light: CE_COLORS.cyan400 },
              };
              const kc = kindColors[k.key];
              const active = kind === k.key;
              return (
                <Button
                  bare
                  key={k.key}
                  type="button"
                  onClick={() => setKind(k.key)}
                  ariaPressed={active}
                  className={'bravo-kind-btn ce-kind-btn-static' + (active ? ' bravo-kind-btn--active' : '')}
                  style={{
                    ['--kb-border' as string]: active ? `var(--px-2) solid ${kc.deep}` : 'var(--px-1-5) solid var(--ce-white-25)',
                    ['--kb-bg' as string]: active
                      ? `linear-gradient(145deg, ${kc.light}, ${kc.c})`
                      : 'linear-gradient(145deg, var(--ce-white-08), var(--ce-white-04))',
                    ['--kb-fg' as string]: active ? 'var(--ce-white)' : 'var(--ce-white-90)',
                    ['--kb-sh-active' as string]: `0 var(--px-4) var(--px-12) -4px ${kc.deep}88, inset 0 var(--px-1) 0 var(--ce-white-50)`,
                  } as React.CSSProperties}
                >
                  <span  className="ce-auto-19" style={{ ['--ce-dyn-33' as string]: active ? '0 var(--px-1) var(--px-2) var(--ce-black-30)' : 'none' }}>{k.label}</span>
                  <span  className="ce-auto-20" style={{ ['--ce-dyn-34' as string]: active ? 'var(--ce-white-90)' : 'var(--ce-white-70)' }}>{k.desc}</span>
                </Button>
              );
            })}
          </div>
        </div>

        <div className="frm-colors">
          <label className="si-tbv-1 op-label" >
            لون الفئة
            <span className="op-label-note"><CountText value={CAT_PALETTES.length} /> لون للاختيار</span>
          </label>
          <div className="frm-swatches">
            {CAT_PALETTES.map((p, i) => (
              <Button
                bare
                key={p.c}
                type="button"
                className="frm-swatch ce-auto-21"
                ariaLabel={`لون ${i + 1}`}
                ariaPressed={palette === i}
                onClick={() => setPalette(i)}
                
                onMouseDown={(e) => { e.currentTarget.style.transform = 'scale(0.92)'; }}
                onMouseUp={(e) => { e.currentTarget.style.transform = palette === i ? 'scale(1.05)' : 'scale(1)'; }}
               style={{ ['--ce-dyn-35' as string]: `linear-gradient(145deg, ${p.light}, ${p.c})`, ['--ce-dyn-36' as string]: palette === i ? `0 0 0 var(--px-3) ${p.c}, 0 0 0 var(--px-6) ${p.soft}` : 'inset 0 var(--px-1) 0 var(--ce-white-45)' }} />
            ))}
          </div>
          <div className="si-cost-entry-33">
            لون الفئة سيظهر في مربعات الإحصائيات وتحت اسم البند
          </div>
        </div>
      </div>
    </CenterModal>
  );
});

/* ============================================================
 *  القسم
 * ============================================================ */

export const OperatingCostsTable = memo(function OperatingCostsTable({
  base,
  baseUnavailable = false,
  pieces,
  onTotals,
  onDetails,
  initialRows: seedRows,
  headerActions,
  guide,
}: {
  base: number;
  /** تكلفة الخامات غير متاحة ⇒ الأساس مجهول: بنود النسبة تُعرض «—» */
  baseUnavailable?: boolean;
  pieces: number;
  onTotals: (t: OperatingTotals) => void;
  onDetails?: (d: OperatingDetail[]) => void;
  /** بنود محفوظة من مسودة سابقة — بتترجّع بالظبط زي ما كانت */
  initialRows?: OperatingCostRow[] | null;
  /** أزرار هيدر الخطوة (الحالة + شرح الخطوة) لما الكارت يكون مدمج مع الخطوة */
  headerActions?: React.ReactNode;
  /** شرح الخطوة — يتعرض أول الكارت */
  guide?: React.ReactNode;
}) {
  const STORAGE_KEY = 'bravo-operating-costs';

  const loadSavedRows = useCallback((): OperatingCostRow[] | null => {
    try {
      if (typeof window === 'undefined') return null;
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed.rows) ? parsed.rows : null;
    } catch {
      return null;
    }
  }, []);

  const saveRows = useCallback((nextRows: OperatingCostRow[]) => {
    try {
      if (typeof window === 'undefined') return;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ rows: nextRows, savedAt: Date.now() }));
    } catch {}
  }, []);

  const [rows, setRows] = useState<OperatingCostRow[]>(() => {
    // البيانات المحفوظة في المتصفح أولوية على seedRows
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed.rows) && parsed.rows.length) {
            return normalizeRows(parsed.rows);
          }
        }
      } catch {}
    }
    const source = seedRows && seedRows.length ? seedRows : initialRows();
    return normalizeRows(source);
  });

  // تحميل البيانات المحفوظة من المتصفح بعد أول render (localStorage غير متاح على السيرفر)
  useEffect(() => {
    const saved = loadSavedRows();
    if (saved && saved.length) {
      setRows(normalizeRows(saved));
    }
  }, [loadSavedRows]);

  const lastSeed = useRef<OperatingCostRow[] | null | undefined>(undefined);
  useEffect(() => {
    if (seedRows == null) return;
    // لا نُOverride البيانات إذا كان هناك بيانات محفوظة في المتصفح
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed.rows) && parsed.rows.length) return;
        }
      } catch {}
    }
    if (lastSeed.current === seedRows) return;
    lastSeed.current = seedRows;
    setRows(normalizeRows(seedRows.length ? seedRows : initialRows()));
  }, [seedRows]);
  useEffect(() => {
    saveRows(rows);
  }, [rows, saveRows]);
  const [categories, setCategories] = useState<OperCatMeta[]>(DEFAULT_CATEGORIES);
  const { success, error, warning } = useToast();

  const metaMap = useMemo(() => Object.fromEntries(categories.map((c) => [c.value, c])), [categories]);

  const onField = useCallback((id: string, field: 'name' | 'value', value: string) => {
    /* قرار المالك: القيمة السالبة تُرفض برسالة تحقق صريحة — لا تُصفَّر بصمت.
       الصفر وما فوقه يمرّان كما هما (البند الصفري لا يدخل الإجمالي). */
    if (field === 'value' && toNum(value) < 0) {
      error('قيمة مرفوضة', 'المبلغ لا يمكن أن يكون سالبًا — اكتب صفرًا أو قيمة موجبة.');
      return;
    }
    setRows((prev) => {
      const current = prev.find((r) => r.id === id);
      if (!current || current[field] === value) return prev;
      return prev.map((r) => (r.id === id ? { ...r, [field]: value } : r));
    });
  }, [error]);

  /* تغيير الفئة — التغيير ظاهر في الصف نفسه، مفيش داعي إشعار */
  const onCategory = useCallback((id: string, category: OperatingCategory) => {
    setRows((prev) => {
      const current = prev.find((r) => r.id === id);
      if (!current || current.category === category) return prev;
      return prev.map((r) => (r.id === id ? { ...r, ...blankRow(category), id, name: r.name } : r));
    });
  }, []);

  /* تغيير طريقة الحساب — نفس الكلام */
  const onMode = useCallback((id: string, mode: OperatingMode) => {
    setRows((prev) => {
      const current = prev.find((r) => r.id === id);
      if (!current || current.mode === mode) return prev;
      return prev.map((r) => (r.id === id ? { ...r, mode } : r));
    });
  }, []);

  /* تكرار البند — الصف الجديد بيظهر قدامك */
  const duplicateRow = useCallback((id: string) => {
    setRows((prev) => {
      const i = prev.findIndex((r) => r.id === id);
      if (i < 0) return prev;
      const next = [...prev];
      next.splice(i + 1, 0, { ...prev[i], id: nid() });
      return next;
    });
  }, []);

  const removeRow = useCallback(
    (id: string) => {
      const target = rows.find((r) => r.id === id);
      setRows((prev) => (prev.some((r) => r.id === id) ? prev.filter((r) => r.id !== id) : prev));
      warning('تم حذف البند', target?.name ? `اتشال «${target.name}» من التكاليف` : undefined);
    },
    [rows, warning],
  );

  /* ---- ترتيب البنود بالسحب والإفلات ---- */
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropId, setDropId] = useState<string | null>(null);
  const dragIdRef = useRef<string | null>(null);

  const startDrag = useCallback((id: string) => {
    dragIdRef.current = id;
    setDragId(id);
  }, []);

  const endDrag = useCallback(() => {
    dragIdRef.current = null;
    setDragId(null);
    setDropId(null);
  }, []);

  const dropRow = useCallback(
    (targetId: string) => {
      const sourceId = dragIdRef.current;
      setRows((prev) => {
        const from = prev.findIndex((r) => r.id === sourceId);
        const to = prev.findIndex((r) => r.id === targetId);
        if (from < 0 || to < 0 || from === to) return prev;
        const next = [...prev];
        const [item] = next.splice(from, 1);
        next.splice(to, 0, item);
        return next;
      });
      endDrag();
    },
    [endDrag],
  );

  /* ---- إضافة بند مباشرة (بياناته بتتكتب جواه المربع) ---- */
  const addRow = useCallback((category: OperatingCategory) => {
    setRows((prev) => [...prev, { ...blankRow(category), id: nid() }]);
  }, []);

  /* ---- إضافة/تعديل/حذف فئة ---- */
  const [catForm, setCatForm] = useState<{ mode: 'add' } | { mode: 'edit'; value: string } | null>(null);
  const [catPickOpen, setCatPickOpen] = useState(false);

  const closeCatForm = useCallback(() => setCatForm(null), []);

  const addCategory = useCallback(
    (label: string, kind: OperatingKind, base: string) => {
      const pal = makeCePalette(base);
      const value = `cat-${nid()}`;
      setCategories((prev) => [
        ...prev,
        { value, label, addLabel: `إضافة ${label}`, dot: pal.dot, c: pal.c, deep: pal.deep, light: pal.light, soft: pal.soft, icon: <Tags size={14} />, kind },
      ]);
      closeCatForm();
      addRow(value);
      success('تمت إضافة الفئة', `«${label}» اتضافت كفئة ${KIND_META.find((k) => k.key === kind)?.label ?? ''}`);
    },
    [addRow, closeCatForm, success],
  );

  const updateCategory = useCallback(
    (value: string, label: string, kind: OperatingKind, base: string) => {
      const pal = makeCePalette(base);
      setCategories((prev) =>
        prev.map((c) => (c.value === value ? { ...c, label, addLabel: `إضافة ${label}`, kind, dot: pal.dot, c: pal.c, deep: pal.deep, light: pal.light, soft: pal.soft } : c)),
      );
      closeCatForm();
      success('تم حفظ تعديل الفئة', `«${label}» — ${KIND_META.find((k) => k.key === kind)?.label ?? ''}`);
    },
    [closeCatForm, success],
  );

  const removeCategory = useCallback(
    (value: string) => {
      const target = categories.find((c) => c.value === value);
      if (!target || target.builtin) return;
      setCategories((prev) => prev.filter((c) => c.value !== value));
      setRows((prev) => prev.filter((r) => r.category !== value));
      warning('تم حذف الفئة', `«${target.label}» وكل بنودها اتشالت من الحساب`);
    },
    [categories, warning],
  );

  const calculated = useMemo(() => rows.map((row) => ({ row, share: operatingShare(row, base, pieces) })), [rows, base, pieces]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    rows.forEach((r) => {
      c[r.category] = (c[r.category] ?? 0) + 1;
    });
    return c;
  }, [rows]);

  const totals = useMemo<OperatingTotals>(() => {
    const byCat: Record<string, number> = {};
    let fixed = 0;
    let variable = 0;
    let semi = 0;

    calculated.forEach(({ row, share }) => {
      byCat[row.category] = (byCat[row.category] ?? 0) + share;
      const kind = metaMap[row.category]?.kind ?? 'variable';
      if (kind === 'fixed') fixed += share;
      else if (kind === 'semi') semi += share;
      else variable += share;
    });

    const total = fixed + variable + semi;
    return { byCat, fixed, variable, semi, total, manufacturing: byCat.manufacturing ?? 0 };
  }, [calculated, metaMap]);

  const lastTotalsKey = useRef('');
  useEffect(() => {
    const key = [
      totals.fixed,
      totals.variable,
      totals.semi,
      totals.total,
      totals.manufacturing,
      ...Object.keys(totals.byCat)
        .sort()
        .map((k) => `${k}:${totals.byCat[k]}`),
    ].join('|');
    if (lastTotalsKey.current === key) return;
    lastTotalsKey.current = key;
    onTotals(totals);
  }, [totals, onTotals]);

  /* ═══ جدول التشغيل: تفاصيل كل بند بالفئة — يتبعت للأعلى عشان يتعمل بيه جدول كامل ═══ */
  const details = useMemo<OperatingDetail[]>(
    () =>
      calculated.map(({ row, share }) => {
        const meta = metaMap[row.category] ?? DEFAULT_CATEGORIES[0];
        return {
          id: row.id,
          name: row.name.trim() || 'بند بدون اسم',
          category: row.category,
          categoryLabel: meta.label,
          mode: row.mode,
          value: row.value,
          amount: share,
          kind: meta.kind,
          kindLabel: KIND_LABEL[meta.kind],
          color: meta.c,
          deep: meta.deep,
        };
      }),
    [calculated, metaMap],
  );

  const lastDetailsKey = useRef('');
  useEffect(() => {
    const key = details.map((d) => `${d.id}|${d.name}|${d.category}|${d.mode}|${d.value}|${d.amount}|${d.kindLabel}`).join('~');
    if (lastDetailsKey.current === key) return;
    lastDetailsKey.current = key;
    onDetails?.(details);
  }, [details, onDetails]);

  const sharePct = (v: number) => (totals.total > 0 ? (v / totals.total) * 100 : 0);
  const wasteBasePct = base > 0 ? (totals.byCat.waste ?? 0) / base * 100 : 0;
  const groupTotal = (c: OperatingCategory): number => totals.byCat[c] ?? 0;
  /** تكلفة القطعة = تكلفة الطلبية ÷ عدد القطع */
  const perPiece = useCallback((orderValue: number) => (pieces > 0 ? orderValue / pieces : 0), [pieces]);

  return (
    <FormCard
      className="op-main"
      bodyClassName="op-main-body"
      title="تكاليف التشغيل"
      subtitle="تعبئة وعمالة وكهرباء ومصاريف أخرى — للطلبية وللقطعة"
      icon={Factory}
      actions={headerActions}
    >
      {guide || (
        <div className="si-cost-entry-34">
          <p className="si-cost-entry-35">شرح الخطوة</p>
          <p className="si-tbv-1">
            أضف بُنود الفئات <strong className="si-cost-entry-36">(التعبئة، العمالة، الكهرباء، مصاريف أخرى، الهالك/الهادر)</strong> بأي من الثلاث طرق:
          </p>
          <ul className="si-cost-entry-37">
            <li><strong>للطلبية:</strong> مبلغ إجمالي للطلبية كلها (يُقَسّم على عدد القطع).</li>
            <li><strong>لكل قطعة:</strong> مبلغ لكل وحدة — يُضرب تلقائيًا × عدد القطع.</li>
            <li><strong>نسبة %:</strong> نسبة من الأساس (تكلفة الخامات + المكونات + مواد التعبئة).</li>
          </ul>
          <p className="si-cost-entry-38">
            رتب البنود بالسحب والإفلات • الإجمالي يُحسب تلقائيًا من كل الفئات • لكل فئة مربع إحصائيات برقمها وحصتها من الإجمالي وقيمتها للقطعة.
          </p>
        </div>
      )}

      {/* شبكة البنود — ترتيب بسحب المربع */}
      <div
        className="si-cost-entry-39 op-items-grid"
      >
        {calculated.length === 0 && (
          <div
            role="status"
            className="si-cost-entry-40"
          >
            <Factory size={36}   className="ce-auto-22" />
            <p className="si-cost-entry-41">لا توجد بنود تشغيل بعد</p>
            <p className="si-cost-entry-42">
              أضف بندًا لأي فئة من مربعات الإحصائيات (إضافة عنصر / إضافة بند / إضافة مصروف / إضافة هالك)،
              أو اضغط «تعديل فئة» لإدارة الفئات نفسها.
            </p>
          </div>
        )}
        {calculated.map(({ row, share }) => (
          <OperatingBox
            key={row.id}
            row={row}
            share={share}
            base={base}
            baseUnavailable={baseUnavailable}
            pieces={pieces}
            total={totals.total}
            meta={metaMap[row.category] ?? DEFAULT_CATEGORIES[0]}
            categories={categories}
            dragging={dragId === row.id}
            dropTarget={dropId === row.id && dragId !== row.id}
            onField={onField}
            onCategory={onCategory}
            onMode={onMode}
            onDuplicate={duplicateRow}
            onRemove={removeRow}
            onEditCategory={(category) => setCatForm({ mode: 'edit', value: category })}
            onDragStartRow={startDrag}
            onDragOverRow={setDropId}
            onDropRow={dropRow}
            onDragEndRow={endDrag}
          />
        ))}
      </div>

      {/* الإجمالي */}
      <div className="si-cost-entry-43">
        <div
            className="si-cost-entry-44 lab-box op-total-card"
          >
          <div className="si-cost-entry-45">
            <span
              className="si-cost-entry-46"
            >
              <Wallet size={20} />
            </span>
            <div>
              <p className="si-cost-entry-47">
                إجمالي التكاليف التشغيلية
              </p>
              <p className="si-cost-entry-48">
                مجموع كل الفئات (ثابت + متغير + شبه متغير) — للطلبية كلها
              </p>
            </div>
          </div>
          {/* الإجمالي — داخل مربع مثل مربعات الإحصائيات */}
          <div
            className="op-total-box bravo-op-total-box ce-total-box-static"
            title="إجمالي تكاليف التشغيل = مجموع كل الفئات (ثابت + متغير + شبه متغير) — للطلبية كلها"
          >
            <span className="si-cost-entry-49">الإجمالي</span>
            <span className="si-cost-entry-50">
              <MoneyAmount plain value={totals.total} />
            </span>
            <span
              title="تكلفة القطعة = إجمالي تكاليف التشغيل ÷ عدد القطع"
              className="si-cost-entry-51"
            >
              للقطعة: {pieces > 0 ? <MoneyAmount plain value={perPiece(totals.total)} /> : <span className="si-cost-entry-52">0 قطعة</span>}
            </span>
          </div>
        </div>
      </div>

      {/* الإحصائيات — مربعات كهرمانية، كل فئة بنقطة لونها */}
      <div
        className="si-cost-entry-53 op-stats-grid"
      >
          {['packaging', 'labor', 'electricity', 'other', 'waste'].map((catValue) => {
            const c = categories.find((cat) => cat.value === catValue);
            if (!c) return null;
            const n = counts[c.value] ?? 0;
            if (n === 0) return null;
            const total = groupTotal(c.value);
            const isWaste = c.value === 'waste';
            const isOther = c.value === 'other';
            return (
              <StatBox
                key={c.value}
                icon={c.icon}
                c={c.c}
                light={c.light}
                soft={c.soft}
                deep={c.deep}
                label={c.label}
                value={<MoneyAmount plain value={total} accent={c.deep} />}
                count={n === 0 ? '0' : formatNumber(n, 0)}
                countLabel="عدد البنود"
                countTitle={`عدد البنود في فئة ${c.label}`}
                ratio={formatNumber(isWaste ? wasteBasePct : sharePct(total), 1) + '%'}
                ratioLabel={isWaste ? 'نسبة الهالك' : 'من إجمالي التكاليف'}
                ratioTitle={isWaste ? 'نسبة الهالك من الأساس' : isOther ? 'نسبة مصاريف أخرى من إجمالي التكاليف' : 'نسبة الفئة من إجمالي التكاليف'}
                pct={isWaste ? Math.min(100, wasteBasePct) : sharePct(total)}
                perPiece={<MoneyAmount plain value={perPiece(total)} />}
                perOrder={<MoneyAmount plain value={total} />}
                perPieceTitle={`${c.label} — تكلفة القطعة = تكلفة الطلية ÷ عدد القطع`}
                perOrderTitle={`${c.label} — إجمالي تكلفة الفئة في الطلية`}
                addLabel={c.addLabel}
                onAdd={() => addRow(c.value)}
                onEdit={() => setCatForm({ mode: 'edit', value: c.value })}
                canRemove={!c.builtin}
                onRemove={() => removeCategory(c.value)}
              />
            );
          })}
      </div>

      {/* إضافة بنود + إضافة فئة */}
      {/* إضافة فئة جديدة فقط — أزرار بنود كل فئة موجودة جوه مربعات الإحصائيات */}
      <div className="si-cost-entry-54">
        <Button
          bare
          type="button"
          onClick={() => setCatForm({ mode: 'add' })}
          className="form-card-action bravo-op-header-action ce-auto-23"
          
        >
          <Tags size={15} />
          إضافة فئة
        </Button>
        <Button
          bare
          type="button"
          onClick={() => setCatPickOpen(true)}
          className="form-card-action bravo-op-header-action ce-auto-23"
          
        >
          <Pencil size={15} />
          تعديل فئة
        </Button>
      </div>

      {/* اختيار فئة للتعديل */}
      {catPickOpen && (
        <CenterModal
          title="تعديل فئة"
          subtitle="اختر الفئة لتعديل اسمها أو لونها أو طبيعتها"
          icon={<Pencil size={20} />}
          onClose={() => setCatPickOpen(false)}
        >
          <div className="si-cost-entry-55">
            {categories.map((c) => (
              <Button
                bare
                key={c.value}
                type="button"
                className="frm-card"
                onClick={() => {
                  setCatPickOpen(false);
                  setCatForm({ mode: 'edit', value: c.value });
                }}
              >
                <span className="si-cost-entry-56 frm-card-t" >
                  <span
                    aria-hidden
                    
                   className="ce-auto-24" style={{ ['--ce-dyn-37' as string]: c.c, ['--ce-dyn-38' as string]: `0 0 0 var(--px-2) ${c.c}55` }} />
                  {c.label}
                </span>
                <span className="frm-card-d">{KIND_LABEL[c.kind]}</span>
              </Button>
            ))}
          </div>
        </CenterModal>
      )}

      {/* نموذج إضافة/تعديل فئة */}
      {catForm && (
        <CategoryForm
          key={catForm.mode === 'edit' ? catForm.value : 'add'}
          title={catForm.mode === 'edit' ? 'تعديل بيانات الفئة' : 'اسم الفئة الجديدة'}
          submitLabel={catForm.mode === 'edit' ? 'حفظ التعديل' : 'إضافة الفئة'}
          initial={catForm.mode === 'edit' ? categories.find((c) => c.value === catForm.value) ?? null : null}
          onSubmit={(patch) =>
            catForm.mode === 'edit'
              ? updateCategory(catForm.value, patch.label, patch.kind, patch.base)
              : addCategory(patch.label, patch.kind, patch.base)
          }
          onClose={closeCatForm}
        />
      )}

      {/* مسافة بعد النموذج */}
      <div className="si-cost-entry-57" />
    </FormCard>
  );
});
