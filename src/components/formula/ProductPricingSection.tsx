'use client';
import {PricingOutput as Out} from './PricingOutput';
import { UNIT_G } from '@/lib/unit-defaults';
import { Img } from '@/design/primitives/Image';
import { PPS_COLORS } from '@/design/palette/screens/formulas';

/**
 * ============================================================
 *  🧮 تسعير المنتج — تكلفة القطعة وتكلفة الطلبية واقتراحات البيع
 *  الشريط النتيجة (صافي الربح/الخسارة) ← المخرجات الناتجة عن التشغيل،
 *  ملخص الطلبية + شريط توزيع التكلفة، وتحته زر البريزنتيشن (5 خطوات مرتّبة).
 *  كل الأرقام مربوطة مباشرة بالخامات وتكاليف التشغيل،
 *  والوزن بالجرام.
 * ============================================================
 */
import React, { memo, useEffect, useMemo, useState } from 'react';
import {
  Save,
  Eraser,
  Scale,
  Package,
  Coins,
  Wallet,
  TrendingUp,
  TrendingDown,
  Target,
  Percent,
  Calculator,
  Layers,
  Boxes,
  AlertTriangle,
  CheckCircle2,
  Lightbulb,
  Info,
  Factory,
  Building2,
  PlusCircle,
  Zap,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Tag,
  Sprout,
  Copy,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { formatNumber } from '@/lib/number-format';
import { MoneyAmount } from '@/design/primitives/Text';
import { computePricingTotals, type PricingTotals } from '@/domain/costing/pricing';
import UnitSelect from '@/design/primitives/field/UnitSelect';
import { TextField } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import { Table, THead, TBody, TR, TH, TD } from '@/design/primitives/Table';
import { FormCard } from '@/design/primitives/Card';
import { useToast } from '@/design/primitives/feedback/Toast';

import { round1, decimalsFor, fmtW, fmtPct, cur, type FormulaPricingMeta, type PricingMaterial } from './ProductPricingSection.math';
import { priceFromMargin } from '@/domain/costing/margins';
import { roundMoney } from '@/domain/costing/rounding';
export type { FormulaPricingMeta, PricingMaterial } from './ProductPricingSection.math';


/**
 * كارت موحّد الشكل مع باقي البرنامج (نفس FormCard بتاع «معلومات التركيبة»).
 * المكوّن ده بيحوّل التشكيلة القديمة (tone) للون accent في FormCard.
 */
const PricingSectionAccent=React.createContext<string|undefined>(undefined);
const Card = memo(function Card({
  title,
  subtitle,
  icon: Icon,
  action,
  children,
  tone = 'gold',
}: {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  /** عنصر اختياري يترصّ في الناحية المقابلة لشارة العنوان */
  action?: React.ReactNode;
  children: React.ReactNode;
  tone?: 'gold' | 'violet' | 'green' | 'red';
}) {
  const sectionAccent=React.useContext(PricingSectionAccent);
  const accent =
    tone === 'gold' ? PPS_COLORS.amber600 : tone === 'green' ? PPS_COLORS.green700 : tone === 'red' ? PPS_COLORS.red600 : PPS_COLORS.violet600;

  return (
    <FormCard
      title={title}
      subtitle={subtitle}
      icon={Icon}
      accent={sectionAccent && (tone==='gold'||tone==='violet') ? sectionAccent : accent}
      actions={action}
    >
      <div className="pps-auto-1" >{children}</div>
    </FormCard>
  );
});

const Field = memo(function Field({
  label,
  icon,
  hint,
  tip,
  children,
}: {
  label: string;
  icon?: React.ReactNode;
  hint?: string;
  tip?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="pps-auto-2" >
      <label title={tip} className="pps-auto-3" >
        <span className="pps-auto-4" >{icon}</span>
        {label}
        {tip && (
          <span title={tip} className="pps-auto-5" >
            <Info size={12} />
          </span>
        )}
        {hint && <span className="pp-hint">{hint}</span>}
      </label>
      {children}
    </div>
  );
});

/** مربع نتيجة — نفس شكل خانات البرنامج (كهرماني) مع شريط لوني يبيّن النوع */
/** خانة على نفس نمط خانات «اسم التركيبة» — مربع كهرماني ونص أبيض */
const LabField = memo(function LabField({
  label,
  icon,
  hint,
  tip,
  sideCtrl,
  children,
}: {
  label: string;
  icon?: React.ReactNode;
  hint?: string;
  tip?: string;
  /** فيه صندوق صغير جنب الخانة — بيتزح العنوان فوق الخانة الكبيرة بس */
  sideCtrl?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="pps-auto-7" >
      <FieldLabel
        plain
        className="pp-label pp-field-label block mb-1 pps-auto-8"
        title={tip}
        label={
          <>
            <span className="pps-auto-9" >
              {icon}
              {label}
              {hint && <span className="pp-hint">{hint}</span>}
            </span>
            {sideCtrl && <span aria-hidden className="pps-auto-10"  />}
          </>
        }
      />
      {children}
    </div>
  );
});

/** مربع بعرض كامل بنفس ارتفاع خانات البرنامج (var(--p-rem-5-6)) */
const LabBox = memo(function LabBox({ children, style, className }: { children: React.ReactNode; style?: React.CSSProperties; className?: string }) {
  return (
    <div className={`lab-box pps-lab-box${className ? ` ${className}` : ''}`} style={style}>
      {children}
    </div>
  );
});

/* بلوك هوية التركيبة (الاسم/القسم/الوصف/الجودة/الحالة) اتشال من هذا الفورم
 * بالطلب — مفيش عرض للاسم أو القسم أو الوصف أو الجودة أو الحالة هنا. */

/* ══════════════════════════════════════════════════════════════════════
 *  شريط النتيجة — أول حاجة على الصفحة ويلزق مع الـ scroll
 *
 *  الرقم الكبير (صافي الربح/الخسارة على الطلبية) مكانه هنا بس —
 *  ده المصدر الوحيد ليه في الصفحة. كل رقم تاني في مكان واحد.
 * ══════════════════════════════════════════════════════════════════════ */
/* ============================================================
 *  مربع رقم واحد — معرّف بره ResBar عشان مايت remountش مع كل رندر
 * ============================================================ */
type TileData = { label: string; sub: string; value: React.ReactNode; icon: React.ReactNode; tip: string };

const Tile = memo(function Tile({ t }: { t: TileData }) {
  return (
    <div className="pp-res-tile" title={t.tip}>
      <div className="pp-res-tile-head">
        <span className="pp-res-tile-ic">{t.icon}</span>
        <span className="pp-res-tile-lb">{t.label}</span>
      </div>
      <div className="pp-res-tile-foot">
        <b className="pp-res-tile-v" dir="ltr">{t.value}</b>
        <span className="pp-res-tile-sub">{t.sub}</span>
      </div>
    </div>
  );
});

/** سبب عدم توفّر عدد القطع — الرسالة تختلف، والتقنيع واحد */
export type PcsIssue = 'units' | 'auto' | 'value' | null;

/** قيمة بديلة للحقول المعتمدة على عدد القطع عندما تكون وحدة الوزن/الطلبية غير صالحة */
const PCS_DASH = <span title="عدد القطع غير متاح — وحدة الطلبية أو وزن المنتج غير معروفة. أدخل عدد القطع يدويًا.">—</span>;

const ResBar = memo(function ResBar({
  T,
  unitLabel,
  pcsInvalid,
  materialsInvalid,
}: {
  T: PricingTotals;
  unitLabel: string;
  pcsInvalid: boolean;
  materialsInvalid: boolean;
}) {
  const pv = (node: React.ReactNode) => (pcsInvalid ? PCS_DASH : node);
  /* مادة خامة غير صالحة ⇒ كل رقم يعتمد على تكلفة الخامات «—» */
  const mv = (node: React.ReactNode) => (pcsInvalid || materialsInvalid ? PCS_DASH : node);
  /* الأرقام مقسومة مجموعتين واضحتين: التكلفة / البيع والربح.
   *  كل مجموعة 2×2 بدل 4 أعمدة مضغوطة — الأرقام بتتنفس والشرح بيبان. */
  const costTiles = [
    { label: 'تكلفة القطعة', sub: 'للقطعة', value: mv(<MoneyAmount plain value={T.costPiece} />), icon: <Scale size={16} />, tip: 'إجمالي التكلفة ÷ عدد القطع' },
    { label: 'تكلفة الخامات', sub: 'للطلبية', value: mv(<MoneyAmount plain value={T.matTotal} />), icon: <Layers size={16} />, tip: 'مجموع تكلفة كل الخامات في الطلبية' },
    { label: 'تكاليف التشغيل', sub: 'للطلبية', value: mv(<MoneyAmount plain value={T.opTotal} />), icon: <Factory size={16} />, tip: 'مجموع كل فئات تكاليف التشغيل' },
    { label: 'إجمالي التكلفة', sub: 'للطلبية', value: mv(<MoneyAmount plain value={T.grand} />), icon: <Wallet size={16} />, tip: 'تكلفة الخامات + كل تكاليف التشغيل' },
  ];
  const sellTiles = [
    { label: 'سعر البيع', sub: 'للقطعة', value: <MoneyAmount plain value={T.sell} />, icon: <Coins size={16} />, tip: 'السعر اللي بتبيع بيه القطعة الواحدة' },
    { label: T.isDown ? 'خسارة القطعة' : 'ربح القطعة', sub: 'للقطعة', value: mv(<MoneyAmount plain value={T.isDown ? Math.abs(T.profitPiece) : T.profitPiece} />), icon: <Sparkles size={16} />, tip: 'سعر البيع − تكلفة القطعة' },
    { label: 'قيمة المبيعات', sub: 'للطلبية', value: pv(<MoneyAmount plain value={T.sales} />), icon: <TrendingUp size={16} />, tip: 'سعر البيع × عدد القطع' },
    { label: T.isDown ? 'خسارة الطلبية' : 'ربح الطلبية كلها', sub: 'للطلبية', value: mv(<MoneyAmount plain value={T.isDown ? Math.abs(T.net) : T.net} />), icon: <Wallet size={16} />, tip: 'قيمة المبيعات − إجمالي التكلفة' },
  ];

  /** الكارد الكبير: الرقم الصافي + النسبة + وصف قصير، والوزن والقطع في شارات. */
  const heroLabel = T.isDown ? 'صافي الخسارة على الطلبية' : 'صافي الربح على الطلبية';
  const pctLabel = T.isDown ? 'نسبة الخسارة' : 'نسبة الربح';
  const heroPct = fmtPct(T.isDown ? Math.abs(T.netPct) : T.netPct);
  const heroNote = T.isDown
    ? 'السعر الحالي أقل من التعادل — راجع التكلفة أو ارفع سعر البيع'
    : 'بعد خصم الخامات وتكاليف التشغيل من قيمة المبيعات';

  return (
    <div className={`pp-res-bar ${T.isDown ? 'is-loss' : 'is-profit'}`} role="status" aria-label="نتيجة التسعير">
      <div className="pp-res-hero">
        <span className="pp-res-hero-ic">{T.isDown ? <TrendingDown size={30} /> : <TrendingUp size={30} />}</span>

        <div className="pp-res-hero-main">
          <span className="pp-res-hero-lb">{heroLabel}</span>
          <span className="pp-res-hero-num" dir="ltr">
            {mv(<MoneyAmount plain value={T.isDown ? Math.abs(T.net) : T.net} />)}
          </span>
          <span className="pp-res-hero-note">{heroNote}</span>
        </div>

        <div className="pp-res-hero-pct">
          <span className="pp-res-hero-pct-lb">{pctLabel}</span>
          <b className="pp-res-hero-pct-v" dir="ltr">{pcsInvalid || materialsInvalid ? '—' : heroPct}</b>
          <span className="pp-res-hero-pct-sub">من قيمة المبيعات</span>
        </div>

        <div className="pp-res-meta">
          <span className="pp-res-chip"><Boxes size={14} />{pcsInvalid ? '—' : `${fmtW(T.pcs)} قطعة`}</span>
          {T.unitWeightValid ? (
            (materialsInvalid || T.weightInUnit > 0) && (
              <span className="pp-res-chip"><Scale size={14} />{materialsInvalid ? '—' : `${fmtW(T.weightInUnit)} ${unitLabel}`}</span>
            )
          ) : (
            <span className="pp-res-chip" title="وحدة الوزن غير معروفة أو غير صالحة — لم يُحسب الوزن">
              <Scale size={14} />— وحدة الوزن غير محددة
            </span>
          )}
        </div>
      </div>

      <div className="pp-res-groups">
        <section className="pp-res-grp is-cost" aria-label="التكلفة">
          <div className="pp-res-grp-head">
            <span className="pp-res-grp-ic"><Wallet size={17} /></span>
            <span className="pp-res-grp-tx">
              <b className="pp-res-grp-h">التكلفة</b>
              <span className="pp-res-grp-sub">إجمالي المصروف على الطلبية</span>
            </span>
          </div>
          <div className="pp-res-grp-tiles is-cost">{costTiles.map((t) => <Tile key={t.label} t={t} />)}</div>
        </section>

        <section className="pp-res-grp is-sell" aria-label="البيع والربح">
          <div className="pp-res-grp-head">
            <span className="pp-res-grp-ic"><Coins size={17} /></span>
            <span className="pp-res-grp-tx">
              <b className="pp-res-grp-h">البيع والربح</b>
              <span className="pp-res-grp-sub">الإيراد والعائد الصافي</span>
            </span>
          </div>
          <div className="pp-res-grp-tiles is-sell">{sellTiles.map((t) => <Tile key={t.label} t={t} />)}</div>
        </section>
      </div>
    </div>
  );
});
/** ترتيب الفئات: الافتراضية ترتيب منطقي + أي فئات مخصصة زعل */
const RUN_CATEGORIES: { value: string; label: string; c: string; light: string; deep: string; icon: React.ReactNode }[] = [
  { value: 'packaging', label: 'التعبئة', c: PPS_COLORS.cyan500, light: PPS_COLORS.cyan400, deep: PPS_COLORS.cyan700, icon: <Package size={13} /> },
  { value: 'labor', label: 'العمالة', c: PPS_COLORS.orange600, light: PPS_COLORS.orange400, deep: PPS_COLORS.orange700, icon: <Factory size={13} /> },
  { value: 'electricity', label: 'الكهرباء', c: PPS_COLORS.blue600, light: PPS_COLORS.blue400, deep: PPS_COLORS.blue700, icon: <Zap size={13} /> },
  { value: 'other', label: 'مصاريف أخرى', c: PPS_COLORS.amber600, light: PPS_COLORS.amber400, deep: PPS_COLORS.amber700, icon: <Building2 size={13} /> },
];

/** تدرّج بنفسجي للخامات في شريط التوزيع — الأغمق = الحصة الأكبر */
const MAT_RAMP = [PPS_COLORS.violet800, PPS_COLORS.violet700, PPS_COLORS.violet600, PPS_COLORS.violet500, PPS_COLORS.violet400, PPS_COLORS.violet300, PPS_COLORS.violet200, PPS_COLORS.violet900, PPS_COLORS.purple600, PPS_COLORS.fuchsia700, PPS_COLORS.fuchsia600, PPS_COLORS.fuchsia400];

type DistSlice = { key: string; name: string; kind: 'mat' | 'op'; amount: number; share: number; color: string };


/**
 * سطر في جدول التوزيع — 4 أعمدة محاذية: نقطة | الاسم | القيمة | النسبة
 * عليه لمعة بتمشي عند الوقوف + رفع خفيف + تظليل طرفه بلون العنصر.
 */
const DistRow2 = memo(function DistRow2({
  id,
  name,
  color,
  amount,
  share,
  perPiece,
  on,
  onHover,
}: {
  id: string;
  name: string;
  color: string;
  amount: number;
  share: number;
  perPiece: string;
  on: boolean;
  onHover: (k: string | null) => void;
}) {
  return (
    <div
      className={'pp-dist-row' + (on ? ' is-on' : '')}
      title={`${name} — ${cur(amount)} للطلبية · ${perPiece} للقطعة`}
      style={{ '--d-c': color } as React.CSSProperties}
    >
      <span className="pp-dist-row-in bravo-pp-dist-row-in" onMouseEnter={() => onHover(id)} onMouseLeave={() => onHover(null)}>
        <i className="pp-dist-dot" />
        <span className="pp-dist-name">{name}</span>
        <span className="pp-dist-amt" dir="ltr">
          <MoneyAmount plain value={amount} />
        </span>
        <span className="pp-dist-pct" dir="ltr">
          {fmtPct(share)}
        </span>
      </span>
    </div>
  );
});

/** زر اقتراح بيع — والمختار منهم بيبقى واضح (لون كهرماني + وسم «مُختار») */
const SuggBtn = memo(function SuggBtn({
  onClick,
  title,
  children,
  best,
  disabled,
}: {
  onClick: () => void;
  title: string;
  children: React.ReactNode;
  best?: boolean;
  disabled?: boolean;
}) {
  return (
    <Button
      bare
      type="button"
      onClick={onClick}
      title={title}
      disabled={disabled}
      className={'pp-sugg-btn bravo-pp-sugg-btn' + (best ? ' pp-sugg-best bravo-pp-sugg-btn--best' : '')}
      ariaPressed={best ? true : undefined}
    >
      <span className="pp-sugg-txt">{children}</span>
    </Button>
  );
});

/** مجموعة نتائج بعنوان — تدرّج كامل زي مربعات الإحصائيات */
const Group = memo(function Group({
  title,
  icon,
  tone = 'green',
  scope,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  tone?: 'green' | 'amber' | 'red';
  scope?: 'piece' | 'order' | 'mixed';
  children: React.ReactNode;
}) {
  return (
    <div className={`bravo-pp-group pps-group pps-group-${tone}`}>
      <p
        className="pps-auto-11" 
      >
        {icon}
        {title}
        {scope && (
          <span
            className={`pp-scope pp-scope-${scope} pp-scope-${tone} pps-auto-12`}
            
            title={
              scope === 'piece'
                ? 'كل الأرقام في هذا المربع للقطعة الواحدة'
                : scope === 'order'
                  ? 'كل الأرقام في هذا المربع للطلبية كلها'
                  : 'المربع فيه أرقام للقطعة وأرقام للطلبية — كل سطر مكتوب عليه نوعه'
            }
          >
            {scope === 'piece' ? <Package size={13} /> : scope === 'order' ? <Boxes size={13} /> : <Layers size={13} />}
            {scope === 'piece' ? 'للقطعة الواحدة' : scope === 'order' ? 'للطلبية كلها' : 'مختلط — كل سطر عليه'}
          </span>
        )}
      </p>
      {children}
    </div>
  );
});
/* ---------------- جدول المواد ---------------- */

/* ---------------- الجدول الموحّد: خامات + بنود تشغيل + إجمالي واحد ---------------- */

const SummaryTable = memo(function SummaryTable({
  T,
  materials,
  unitLabel,
  pieces,
  pcsInvalid,
  materialsInvalid,
  opRows,
  categoryOrder,
  tone,
  emptyHint,
}: {
  T: PricingTotals;
  materials: PricingMaterial[];
  unitLabel: string;
  pieces: number;
  pcsInvalid: boolean;
  materialsInvalid: boolean;
  opRows: { id: string; name: string; category: string; categoryLabel: string; mode: 'amount' | 'perPiece' | 'percent'; value: string; amount: number; kindLabel: string; color: string; deep: string }[];
  categoryOrder: { value: string; label: string; c: string; light: string; deep: string; icon: React.ReactNode }[];
  tone: 'gold' | 'violet' | 'green' | 'red';
  emptyHint: string;
}) {
  /* لا حارس هنا: المحرك يعلن صلاحية الوحدة (`unitWeightValid`) ويرجع الوزن 0 عند عدمها */
  const pcs = Math.max(1, Math.floor(pieces) || 1);
  const pv = (node: React.ReactNode) => (pcsInvalid ? PCS_DASH : node);
  const mv = (node: React.ReactNode) => (pcsInvalid || materialsInvalid ? PCS_DASH : node);
  const matTotal = T.matTotal;
  const opTotal = T.opTotal;
  const grand = T.grand;
  const weightTotal = T.weightInUnit;

  const isEmpty = materials.length === 0 && opRows.length === 0;

  /* ── accordion: كل فئة تشغيل رأس قابل للضغط يفتح/يغلق بنودها ── */
  const liveCats = categoryOrder.filter((cat) => opRows.some((d) => d.category === cat.value));
  const [openCats, setOpenCats] = React.useState<Record<string, boolean>>({});
  const toggleCat = (k: string) => setOpenCats((v) => ({ ...v, [k]: !v[k] }));
  const allOpen = liveCats.length > 0 && liveCats.every((c) => openCats[c.value]);
  const toggleAll = () => {
    const next = !allOpen;
    const acc: Record<string, boolean> = {};
    liveCats.forEach((c) => {
      acc[c.value] = next;
    });
    setOpenCats(acc);
  };

  return (
    <div className={`bravo-pp-summary pps-summary pps-tone-${tone}`}>
      {liveCats.length > 0 && (
        <div className="pp-acc-bar">
          <span className="pp-acc-hint">
            <ChevronDown size={14} className={`pps-chevron${allOpen ? ' is-open' : ''}`} />
            {liveCats.length} فئات تشغيل — اضغط على أي فئة لفتح أو تطوي بنودها
          </span>
          <Button bare type="button" className="pp-acc-all" onClick={toggleAll} title={allOpen ? 'طي كل الفئات' : 'توسيع كل الفئات'}>
            {allOpen ? 'طي الكل' : 'توسيع الكل'}
          </Button>
        </div>
      )}

      <Table className="pps-auto-13" >
        <THead>
          <TR className="pps-chip-bg">
            <TH className="pps-th is-start">البند</TH>
            <TH className="pps-th">الوزن / القيمة</TH>
            <TH className="pps-th" title="نسبة البند من إجمالي تكلفة الطلبية">نسبة التكلفة %</TH>
            <TH className="pps-th">سعر الكيلوجرام</TH>
            <TH className="pps-th" title={`تكلفة البند في القطعة الواحدة = التكلفة ÷ ${fmtW(pcs)} قطعة`}>
              للقطعة
            </TH>
            <TH className="pps-th is-last" title="تكلفة البند في الطلبية كلها">
              التكلفة
            </TH>
          </TR>
        </THead>
        <TBody>
          {isEmpty && (
            <TR>
              <TD colSpan={6} className="pps-empty-cell">
                <span className="pps-empty-badge">
                  <AlertTriangle size={17} strokeWidth={2.6} />
                  {emptyHint}
                </span>
              </TD>
            </TR>
          )}

          {materials.map((m) => (
            <TR key={m.id} className="bravo-pp-row">
              <TD className="pps-name-cell">
                <span className="pps-auto-14">
                  <span className="pps-row-dot" />
                  <span className="pps-auto-15">{m.name}</span>
                </span>
              </TD>
              <TD className="pps-cell">{T.unitWeightValid ? fmtW(m.grams / T.unitFactor) + ' ' + unitLabel : '—'}</TD>
              <TD className="pps-cell" title={`${fmtPct(m.pct)} من وزن التركيبة`}>
                {grand > 0 ? fmtPct((m.cost / grand) * 100) : '0%'}
              </TD>
              <TD className="pps-cell"><MoneyAmount plain value={m.pricePerKg} /></TD>
              <TD className="pps-cell">
                {mv(<MoneyAmount plain value={m.cost > 0 ? m.cost / pcs : 0} />)}
              </TD>
              <TD className="pps-cell"><MoneyAmount plain value={m.cost} /></TD>
            </TR>
          ))}

          {materials.length > 0 && (
            <TR className="pps-subtotal-row">
              <TD colSpan={2} className="pps-name-cell is-compact">
                إجمالي الخامات
                <span className="pps-auto-16">
                  {fmtW(materials.length)} مادة
                </span>
              </TD>
              <TD className="pps-cell">{grand > 0 ? fmtPct((matTotal / grand) * 100) : '0%'}</TD>
              <TD className="pps-cell is-muted">—</TD>
              <TD className="pps-cell">{mv(<MoneyAmount plain value={matTotal / pcs} />)}</TD>
              <TD className="pps-cell"><MoneyAmount plain value={matTotal} /></TD>
            </TR>
          )}

          {categoryOrder.map((cat) => {
            const items = opRows.filter((d) => d.category === cat.value);
            if (items.length === 0) return null;
            const sub = items.reduce((s, d) => s + d.amount, 0);
            const isOpen = openCats[cat.value] === true;
            return (
              <React.Fragment key={cat.value}>
                <TR
                  className="pp-sum-cat pps-cat-row"
                  onClick={() => toggleCat(cat.value)}
                  title={isOpen ? `إخفاء بنود «${cat.label}»` : `عرض بنود «${cat.label}» (${items.length} بند)`}
                  aria-expanded={isOpen}
                  style={
                    {
                      ['--cat-c' as string]: cat.c,
                      ['--cat-soft' as string]: `${cat.light}26`,
                      ['--cat-soft2' as string]: `${cat.light}45`,
                      ['--cat-bg' as string]: `linear-gradient(145deg, ${cat.light}, ${cat.c})`,
                    } as React.CSSProperties
                  }
                >
                  <TD colSpan={2} className="pps-auto-17">
                    <span className="pps-auto-18">
                      {cat.icon}
                      <ChevronDown size={15} strokeWidth={3} className={`pps-chevron${isOpen ? ' is-cat-open' : ''}`} />
                      {cat.label}
                      <span className="pps-auto-19">· {items.length} بند</span>
                    </span>
                  </TD>
                  {/* بنود التشغيل ما ليهاش وزن ولا نسبة وزن — فبنحط «—» بدل 100% الوهمية */}
                  <TD className="pps-tot-cell is-compact is-dim">—</TD>
                  <TD className="pps-tot-cell is-compact is-dim">—</TD>
                  <TD className="pps-tot-cell is-compact">
                    {mv(<MoneyAmount plain value={sub > 0 && pcs > 0 ? sub / pcs : 0} />)}
                  </TD>
                  <TD className="pps-tot-cell is-compact"><MoneyAmount plain value={sub} /></TD>
                </TR>
                {isOpen &&
                  items.map((d) => (
                  <TR
                    key={d.id}
                    className="bravo-pp-row"
                    style={
                      {
                        ['--pp-row-accent' as string]: d.color,
                        ['--pp-row-dot' as string]: d.color,
                        ['--pp-cell-ink' as string]: d.deep,
                      } as React.CSSProperties
                    }
                  >
                    <TD className="pps-name-cell">
                      <span className="pps-auto-14">
                        <span className="pps-row-dot" />
                        <span className="pps-auto-15">{d.name}</span>
                      </span>
                    </TD>
                    <TD className="pps-cell">
                      {d.mode === 'percent'
                        ? `${fmtW(Number(d.value) || 0)} %`
                        : d.mode === 'perPiece'
                          ? <><MoneyAmount plain value={Number(d.value) || 0} /> / قطعة</>
                          : <MoneyAmount plain value={Number(d.value) || 0} />}
                    </TD>
                    <TD className="pps-cell">{grand > 0 ? fmtPct((d.amount / grand) * 100) : '0%'}</TD>
                    <TD className="pps-cell is-soft">—</TD>
                    <TD className="pps-cell">{mv(<MoneyAmount plain value={d.amount / pcs} />)}</TD>
                    <TD className="pps-cell"><MoneyAmount plain value={d.amount} /></TD>
                    </TR>
                  ))}
              </React.Fragment>
            );
          })}

          {opTotal > 0 && (
            <TR className="pps-subtotal-row">
              <TD colSpan={2} className="pps-name-cell is-compact">
                إجمالي تكاليف التشغيل
                <span className="pps-auto-16">
                  {fmtW(opRows.length)} بند
                </span>
              </TD>
              <TD className="pps-cell">{grand > 0 ? fmtPct((opTotal / grand) * 100) : '0%'}</TD>
              <TD className="pps-cell is-muted">—</TD>
              <TD className="pps-cell">{mv(<MoneyAmount plain value={opTotal / pcs} />)}</TD>
              <TD className="pps-cell"><MoneyAmount plain value={opTotal} /></TD>
            </TR>
          )}
        </TBody>
        {!isEmpty && (
          <tfoot>
            {/* آخر صف: التكلفة الإجمالية */}
            <TR className="pps-total-row">
              <TD className="pps-total-cell">
                التكلفة الإجمالية
                <span className="pps-total-note">
                  مجموع كل الخامات وكل بنود التشغيل
                </span>
              </TD>
              <TD className="pps-tot-cell">
                {T.unitWeightValid ? (
                  <>
                    {fmtW(weightTotal)} <span className="pps-tot-unit">{unitLabel}</span>
                  </>
                ) : (
                  <span className="pps-tot-unit" title="وحدة الوزن غير معروفة أو غير صالحة">— وحدة الوزن غير محددة</span>
                )}
              </TD>
              <TD className="pps-tot-cell">{fmtPct(100)}</TD>
              <TD className="pps-tot-cell is-soft">—</TD>
              <TD className="pps-tot-cell is-big">{mv(<MoneyAmount plain value={grand / pcs} />)}</TD>
              <TD className="pps-tot-cell is-big">{materialsInvalid ? PCS_DASH : <MoneyAmount plain value={grand} />}</TD>
            </TR>
          </tfoot>
        )}
      </Table>
      <div className="pp-sum-legend">
        <Info size={14} />
        <span><b>نسبة التكلفة</b> = تكلفة البند ÷ إجمالي التكلفة</span>
        <span><b>للقطعة</b> = تكلفة البند ÷ عدد القطع</span>
        <span><b>الوزن</b> محوّل لوحدة القطعة</span>
      </div>
    </div>
  );
});
/* ============================================================
 *  القسم
 * ============================================================ */

export const ProductPricingSection = memo(function ProductPricingSection({
  name,
  onName,
  weight,
  onWeight,
  weightUnit,
  onWeightUnit,
  unitOptions,
  unitGrams,
  pieces,
  pcsIssue = null,
  materialsIssue = null,
  onPieces,
  batchSize,
  onBatchSize,
  batchUnit,
  onBatchUnit,
  image,
  formulaMeta,
  onMetrics,
  autoPieces,
  onToggleAuto,
  sellPrice,
  onSellPrice,
  targetProfit,
  onTargetProfit,
  materials,
  operatingDetails,
  exportToken = 0,
  view = 'all',
  hideIdentityFields = false,
  headerActions,
  guide,
  className,
  qualitySlot,
  sectionAccent,
  readOnlyIdentity=false,
  consolidatedSummary=false,
  streamlinedSummary=false,
  showPresentation=true,
}: {
  sectionAccent?: string;
  readOnlyIdentity?:boolean;
  /** Manufacturing: one results summary instead of repeating hero, tiles and distribution. */
  consolidatedSummary?:boolean;
  streamlinedSummary?:boolean;
  showPresentation?:boolean;
  name: string;
  onName: (v: string) => void;
  weight: string;
  onWeight: (v: string) => void;
  weightUnit: string;
  onWeightUnit: (v: string) => void;
  unitOptions: { value: string; label: string }[];
  /** عدد الجرامات في الوحدة المختارة (جم=1، كجم=1000) */
  unitGrams: number;
  pieces: string;
  /** عدد القطع غير متاح: وحدة مجهولة · غير قابل للحساب تلقائيًا · إدخال يدوي غير صالح
   *  ⇒ الحقول المعتمدة عليه تُعرض «—» ولا تُصدَّر كأرقام مالية */
  pcsIssue?: PcsIssue;
  /** أسماء سطور الخامات غير الصالحة — وجودها يحجب تكلفة الخامات والإجماليات */
  materialsIssue?: string[] | null;
  onPieces: (v: string) => void;
  batchSize: string;
  onBatchSize: (v: string) => void;
  batchUnit: string;
  onBatchUnit: (v: string) => void;
  /** صورة المنتج (data URL) — بتظهر فوق كارت التسعير وفي البريزنتيشن */
  image?: string;
  /** بيانات التركيبة الكاملة — الاسم/الوصف/الكود/القسم/الحالة/الجودة */
  formulaMeta?: FormulaPricingMeta;
  /** أرقام التسعير — بتتبعت للأعلى عشان تتحفظ مع كل لقطة في سجل التسعير */
  /** أرقام التسعير للأعلى. `available=false` ⇒ القطع غير متاح (وحدة مجهولة):
   *  المستهلك يجب أن يعرض «—» لا أصفارًا تُقرأ كقيمة مالية حقيقية. */
  onMetrics?: (m: { costPiece: number; totalCost: number; netProfit: number; netPct: number; roe: number; available: boolean }) => void;
  autoPieces: boolean;
  onToggleAuto: () => void;
  sellPrice: string;
  onSellPrice: (v: string) => void;
  /** ربح مستهدف بالمبلغ من الطلبية كلها */
  targetProfit: number;
  onTargetProfit: (v: number) => void;
  materials: PricingMaterial[];
  operatingDetails: {
    id: string;
    name: string;
    category: string;
    categoryLabel: string;
    mode: 'amount' | 'perPiece' | 'percent';
    value: string;
    amount: number;
    kind: 'fixed' | 'variable' | 'semi';
    kindLabel: string;
    color: string;
    deep: string;
  }[];
  exportToken?: number;
  view?: 'all' | 'pricing' | 'outputs';
  hideIdentityFields?: boolean;
  headerActions?: React.ReactNode;
  guide?: React.ReactNode;
  /** كتلة الجودة — يركّبها المستضيف فوق كارت التسعير (البيانات ملك الصفحة). */
  qualitySlot?: React.ReactNode;
  className?: string;
}) {
  const [suggOpen, setSuggOpen] = React.useState(false);
  const { error } = useToast();
  /** هل بريزنتيشن خطوات التسعير مفتوح؟ */
  const [presOpen, setPresOpen] = useState(false);
  const showPricing = view !== 'outputs';
  const showOutputs = view !== 'pricing';
  const compactIdentity = hideIdentityFields || view === 'pricing';
  useEffect(() => {
    if (!showPresentation || !exportToken || view === 'pricing') return;
    queueMicrotask(() => setPresOpen(true));
  }, [exportToken, view, showPresentation]);
  /** ترتيب عرض الفئات: الترتيب المنطقي الثابت، وأي فئات مخصّصة بتتحط في الآخر */
  const categoryOrder = useMemo(() => {
    const used = new Set(operatingDetails.map((d) => d.category));
    const out: typeof RUN_CATEGORIES = RUN_CATEGORIES.filter((x) => used.has(x.value)).map((x) => ({ ...x }));
    for (const d of operatingDetails) {
      if (RUN_CATEGORIES.some((x) => x.value === d.category)) continue;
      out.push({ value: d.category, label: d.categoryLabel, c: d.color, light: d.color, deep: d.deep, icon: <PlusCircle size={13} /> });
    }
    return out;
  }, [operatingDetails]);
  /** بنود تشغيل لها مبلغ فعلي — بتتعرض مع المواد في جدول الملخص */
  const opDistRows = useMemo(() => operatingDetails.filter((d) => d.amount > 0), [operatingDetails]);
  /** إجمالي تكاليف التشغيل المعروضة في الجدول */
  /** إجمالي تكلفة الخامات في الطلبية — أساس حساب بنود التشغيل النسبية */
  const unitLabel = weightUnit || UNIT_G;
  /* ══ المحرك الوحيد لكل الأرقام — see src/domain/costing/pricing.ts ══ */
  const T = useMemo(
    () => computePricingTotals({ materials, opRows: opDistRows, pieces, sellPrice, unitGrams }),
    [materials, opDistRows, pieces, sellPrice, unitGrams],
  );
  /* حقل مالي معتمد على عدد القطع: يُستبدل بـ«—» عندما لا يكون العدد متاحًا */
  const pcsInvalid = pcsIssue !== null;
  const materialsInvalid = (materialsIssue?.length ?? 0) > 0;
  /** أي رقم يعتمد على تكلفة الخامات أو على عدد القطع لا يُعرض كرقم مالي */
  const financialInvalid = pcsInvalid || materialsInvalid;
  const pv = (node: React.ReactNode) => (pcsInvalid ? PCS_DASH : node);
  const mv = (node: React.ReactNode) => (financialInvalid ? PCS_DASH : node);
  /** الهامش بيتحسب من المحرك الواحد (T.netPct) — مصدر واحد للحقيقة.
   *  فاضي (ما فيش سعر بيع) = T.sales صفر. */
  const marginNum = T.netPct;

  /* ④ مؤشّر لون الحالة موحّد — كل مربعات النتيجة بتاخد نفس لون الربح/الخسارة */

  /* ── نسخ ملخص التسعير (⑤) ── نص واحد مختصر يتنسخ للحافظة */
  const [copied, setCopied] = React.useState(false);
  const copySummary = React.useCallback(() => {
    const lines = [
      `ملخص تسعير: ${name || 'تركيبة بدون اسم'}`,
      `حجم الطلبية: ${batchSize || 0} ${batchUnit} — ينتج ${T.pcs} قطعة`,
      `تكلفة القطعة: ${cur(T.costPiece)}`,
      `سعر البيع: ${cur(T.sell)}${T.sell > 0 ? ' للقطعة' : ''}`,
      T.hasSell ? `هامش الربح: ${fmtPct(T.netPct)}` : 'هامش الربح: —',
      `سعر التعادل: ${cur(T.breakEven)} للقطعة`,
      T.hasFixed ? `أقل كمية تغطي التكاليف الثابتة: ${T.bePieces || '—'} قطعة` : '',
      T.hasSell ? `صافي ربح الطلبية: ${cur(T.net)}` : '',
      '—',
      'من برنامج برافو',
    ].filter(Boolean);
    const text = lines.join('\n');
    const done = () => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(done, () => {
        error('فشل النسخ', 'تعذّر نسخ الملخص إلى الحافظة.');
      });
      return;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      done();
    } catch {
      /* المتصفح رفض النسخ — نتجاهل بهدوء */
    }
    document.body.removeChild(ta);
  }, [name, batchSize, batchUnit, T, error]);

  /* أرقام التسعير بتتبعت للأعلى — عشان كل لقطة في سجل التسعير تحفظها
   *  وتعرضها (تكلفة القطعة، إجمالي التكلفة، صافي الربح، الهامش، العائد). */
  useEffect(() => {
    /* عند وحدة غير صالحة: `available=false` هو ما يحمل الحقيقة — لا يُقرأ الصفر كرقم مالي */
    onMetrics?.(
      financialInvalid
        ? { costPiece: 0, totalCost: T.grand, netProfit: 0, netPct: 0, roe: 0, available: false }
        : { costPiece: T.costPiece, totalCost: T.grand, netProfit: T.net, netPct: T.netPct, roe: T.roe, available: true },
    );
  }, [T.costPiece, T.grand, T.net, T.netPct, T.roe, onMetrics, financialInvalid]);

  /* اقتراحات البيع: هوامش شائعة محسوبة على سعر البيع.
   *
   *  المعادلة: سعر = التكلفة ÷ (1 − الهامش÷100).
   *  الرقم اللي مكتوب على الزر هو الهامش نفسه، واللي بتضغط عليه
   *  بيدخل في خانة «هدف الربح» هو نفس الرقم بالظبط (مفيش سطر «الفعلي»).
   *  كان زمان بيتقرّب السعر لأرقام حلوة بـ Math.ceil — فكان «10%» بيطلع 9.3%
   *  لأن المعادلة كانت زيادة على التكلفةمش هامش على البيع. اتشال التقريب. */
  const suggestions = useMemo(
    () => (financialInvalid ? [] : [10, 20, 25, 30, 40, 50, 60].map((m) => ({ margin: m, price: priceFromMargin(T.costPiece, m) }))),
    [T.costPiece, financialInvalid]
  );
  /** رقم الهامش اللي شايفه المستخدم في خانة «هدف الربح» — الزرار المختار بيقفل عليه */
  const pickedMargin = Math.round(marginNum);

  /**
   * شرائح شريط توزيع التكلفة: كل خامة لوحدها + كل فئة تشغيل مجمّعة.
   * المقام = T.grand (نفس رقم التكلفة الإجمالية في آخر الجدول) عشان النسب تتجمع 100%.
   * الألوان: الخامات بتاخد تدرّج بنفسجي مرتّب بالحجم (الأغمق = الأكبر)،
   *          وفئات التشغيل بألوانها الدلالية من RUN_CATEGORIES.
   */
  const distSlices = useMemo(() => {
    if (T.grand <= 0) return { mats: [], cats: [], all: [] as DistSlice[] };

    const mats = materials
      .filter((m) => m.cost > 0)
      .sort((a, b) => b.cost - a.cost)
      .map((m, i) => ({
        key: 'm:' + m.id,
        name: m.name,
        kind: 'mat' as const,
        amount: m.cost,
        share: (m.cost / T.grand) * 100,
        color: MAT_RAMP[i % MAT_RAMP.length],
      }));

    const byCat = new Map<string, { name: string; amount: number; color: string }>();
    opDistRows.forEach((d) => {
      const prev = byCat.get(d.category);
      byCat.set(d.category, {
        name: d.categoryLabel,
        amount: (prev?.amount ?? 0) + d.amount,
        color: prev?.color ?? d.color,
      });
    });
    const cats = [...byCat.entries()]
      .filter(([, v]) => v.amount > 0)
      .sort((a, b) => b[1].amount - a[1].amount)
      .map(([k, v]) => ({
        key: 'c:' + k,
        name: v.name,
        kind: 'op' as const,
        amount: v.amount,
        share: (v.amount / T.grand) * 100,
        color: v.color,
      }));

    return { mats, cats, all: [...mats, ...cats] };
  }, [materials, opDistRows, T.grand]);

  /** سعر البيع لسه ما اتحددش = مفيش خسارة وهمية، النتيجة بانتظار السعر */
  const pending = !T.hasSell;
  /** مفيش ربح = كل الكروت والأرقام بتتحول للأحمر */
  const isDown = T.hasSell && T.isDown;
  const resultTone: 'gold' | 'green' | 'red' = pending ? 'gold' : isDown ? 'red' : 'green';
  /** لون مربعات النتيجة — كل مربع بياخد لون الحالة: أحمر خسارة · أخضر ربح (كهرماني بانتظار السعر) */
  const resultBoxTone: 'deepAmber' | 'deepRed' | 'deep' = pending ? 'deepAmber' : isDown ? 'deepRed' : 'deep';

  /** العنصر اللي الماوس واقف عليه في شريط التوزيع — يربط السطر بالقطعة */
  const [distHover, setDistHover] = useState<string | null>(null);

  /** نفس بنود التشغيل — للبريزنتيشن */
  const opRowsForPres = useMemo(
    () => operatingDetails.map((d) => ({ name: d.name, category: d.category, categoryLabel: d.categoryLabel, amount: d.amount, kindLabel: d.kindLabel })),
    [operatingDetails]
  );

  // هدف الربح: نسبة % (بيتحسب من السعر) أو مبلغ من الطلبية (بيحسب السعر)
  const [marginMode, setMarginMode] = useState<'pct' | 'amount'>('pct');
  /* خانة الهامش محسوبة من سعر البيع، بس لازم تفضل قابلة للتعديل.
   *  فلو كانت controlled بالقيمة المحسوبة، المتصفح كان بيرجّع الرقم
   *  فور كل ضغطة — فمش كنت تقدر تمسح ولا تعدّل («مش بيتحرك»).
   *  الحل: أثناء التركيز الخانة ملك المستخدم (مسودة)، وبعد ما يسيبها
   *  ترجع للقيمة المحسوبة. */
  const [editingMargin, setEditingMargin] = useState(false);
  const [marginDraft, setMarginDraft] = useState('');
  const [amountDraft,setAmountDraft]=useState('');
  const marginText = editingMargin
    ? marginDraft
    : T.sales > 0
      ? String(round1(T.netPct))
      : '';
  // في وضع النسبة مش بنعمل sync هنا — الهامش بيتقري من السعر (T.netPct)
  // وأي رقم يُكتب في الخانة بيتحول لسعر في onChange. لو عملنا sync هنا
  // كان هيبقى سعر ← هامش ← سعر ← … حلقة لا نهائية.
  useEffect(() => {
    if (marginMode !== 'amount') return;
    if (T.pcs > 0) onSellPrice(String(roundMoney((T.grand + targetProfit) / T.pcs)));
  }, [targetProfit, marginMode, T.grand, T.pcs, onSellPrice]);

  /* مفيش أي كتابة تلقائية لسعر البيع هنا.
   *  كان فيه effect بيعيد كتابة الخانة بـ T.suggested (هامش مرجعي 25%)
   *  طول ما المستخدم مايمسكهاش — فكان الرقم 45.38 بيظهر لوحده من غير
   *  ما حد يكون كتبه. دلوقتي الخانة فاضية لحد ما المستخدم يكتب سعرو
   *  أو يضغط على واحد من أزرار «اقتراحات البيع». */

  return (
    <PricingSectionAccent.Provider value={sectionAccent}><div className={`${className ?? 'mt-8'} pps-auto-22`} >
      {qualitySlot}
      {/* الترتيب: مدخل ← نتيجة ← تفاصيل
          ① نموذج التسعير (الإدخال)
          ② شريط النتيجة (صافي الربح/الخسارة — الرقم الوحيد في الصفحة) ويلزق مع الـ scroll
          ③ المخرجات الناتجة عن التشغيل (النسب والتعادل وجدول التكلفة)
          ④ ملخص الطلبية (الجدول الموحّد + شريط التوزيع)
          وفي الآخر زر بريزنتيشن خطوات التسعير */}
      <div className="pp-stack">
        {/* ① تسعير المنتج الجديد */}
        {showPricing && (
        <Card
          title="تسعير المنتج الجديد"
          subtitle="اسم المنتج · حجم الطلبية · وزن القطعة · عدد القطع · سعر البيع · هامش الربح"
          icon={Calculator}
          action={
            <>
              {headerActions}
              <Button
                bare
                type="button"
                onClick={copySummary}
                className="form-card-action"
                title="نسخ ملخص التسعير كامل للحافظة"
              >
                <span className="pps-auto-23" >{copied ? <CheckCircle2 size={16} /> : <Copy size={16} />}</span>
                {copied ? 'تم النسخ' : 'نسخ الملخص'}
              </Button>
            </>
          }
        >
          {guide}
          {/* 🖼️ صورة المنتج فوق نموذج التسعير */}
          {image && (
            <div className="pps-auto-24" >
              <div className="pp-prod-shot">
                <Img src={image} alt={name || 'صورة المنتج'} />
              </div>
              <span className="pps-auto-25" >
                صورة المنتج
              </span>
            </div>
          )}

          {/* تنبيه واحد بس (لما مفيش بيانات تكلفة) — زر النسخ بقى جنب عنوان الكارت */}
          {T.noCostData && (
            <div className="pp-facts-bar">
              <span className="pp-fact-warn">
                <AlertTriangle size={16} strokeWidth={2.6} />
                الأرقام دي مش مؤثوقة لسه — أضف خامات أو بنود تشغيل عشان التكلفة تتحسب
              </span>
            </div>
          )}

          <div className="pp-fields-grid">
            {!compactIdentity && (
            <>
            <div className="pp-span3">
            <LabField label="اسم المنتج" icon={<Package size={14} />} tip="الاسم اللي هيتسجل مع المنتج في قائمة التركيبات">
              <LabBox>
                <TextField
                  plain
                  type="text"
                  className="pps-num-input is-name"
                  placeholder="اسم المنتج"
                  value={name}
                  onChange={onName}
                  ariaLabel="اسم المنتج"
                />
              </LabBox>
            </LabField>
            </div>
            <div className="pp-span3">
            <LabField label="حجم الطلبية" icon={<Scale size={14} />} tip="الكمية اللي بتعملها مرة واحدة — منها بيحسب العدد المطلوب في الوضع التلقائي">
              {/* الرقم + الوحدة جوّه نفس المربع — الوحدة نص عادي قابل للضغط */}
              <LabBox className="is-center">
                <TextField
                  plain
                  type="text"
                  inputMode="decimal"
                  lang="en"
                  dir="ltr"
                  className="pps-num-input is-min"
                  value={batchSize}
                  onChange={onBatchSize}
                  placeholder="0"
                  ariaLabel="حجم الطلبية"
                />
                <UnitSelect options={unitOptions} value={batchUnit} placeholder={unitOptions[0]?.label} popupClassName="lab-amber-popup" onChange={(v) => onBatchUnit(v)} title="وحدة قياس حجم الطلبية" />
              </LabBox>
            </LabField>
            </div>
            </>
            )}

            <div className="pp-span3">
            <LabField label="وزن القطعة" icon={<Scale size={14} />} tip="وزن القطعة الواحدة بالوحدة المختارة — منه بيحسب العدد في الوضع التلقائي">
              {/* الرقم + الوحدة جوّه نفس المربع — الوحدة نص عادي قابل للضغط */}
              <LabBox className="is-center">
                <TextField
                  plain
                  type="text"
                  inputMode="decimal"
                  lang="en"
                  dir="ltr"
                  className="pps-num-input is-min"
                  value={weight}
                  readOnly={readOnlyIdentity}
                  onChange={onWeight}
                  placeholder="0"
                  ariaLabel="وزن القطعة"
                />
                {readOnlyIdentity?<span className="box-suffix">{weightUnit}</span>:<UnitSelect options={unitOptions} value={weightUnit} placeholder={unitOptions[0]?.label} popupClassName="lab-amber-popup" onChange={(v) => onWeightUnit(v)} title="وحدة قياس وزن القطعة" />}
              </LabBox>
            </LabField>
            </div>

            <div className="pp-span3">
            <LabField label="العدد المطلوب" icon={<Boxes size={14} />} tip="بيتحسب تلقائياً = حجم الطلبية ÷ وزن القطعة — والزر بيحوّله ليدوي">
              {/* الرقم + حالته + زر التبديل — كلهم جوّه نفس المربع */}
              <LabBox className="is-center">
                <TextField
                  plain
                  type="text"
                  inputMode="numeric"
                  lang="en"
                  dir="ltr"
                  className="pps-num-input is-min"
                  value={pieces}
                  readOnly={readOnlyIdentity}
                  onChange={onPieces}
                  placeholder="0"
                  ariaLabel="العدد المطلوب"
                />
                {!readOnlyIdentity&&<div className="box-switch" role="group" aria-label="طريقة تحديد العدد المطلوب">
                  <Button
                    bare
                    type="button"
                    className={autoPieces ? 'is-on' : ''}
                    onClick={() => { if (!autoPieces) onToggleAuto(); }}
                    ariaPressed={autoPieces}
                    title="العدد بيتحسب تلقائياً من حجم الطلبية ÷ وزن القطعة"
                  >
                    تلقائي
                  </Button>
                  <Button
                    bare
                    type="button"
                    className={!autoPieces ? 'is-on' : ''}
                    onClick={() => { if (autoPieces) onToggleAuto(); }}
                    ariaPressed={!autoPieces}
                    title="اكتب العدد المطلوب يدوي"
                  >
                    يدوي
                  </Button>
                </div>}
              </LabBox>
              {pcsInvalid && (
                <div className="pp-facts-bar" role="status">
                  <span className="pp-fact-warn">
                    <AlertTriangle size={16} strokeWidth={2.6} />
                    {pcsIssue === 'value'
                      ? 'عدد القطع غير صالح — اكتب عددًا أكبر من صفر. النتائج المعتمدة عليه تفضل «—» لحد ما يصح.'
                      : pcsIssue === 'auto'
                        ? 'عدد القطع غير متاح — حدّد وزن القطعة وحجم الطلبية، أو اكتب العدد يدويًا.'
                        : 'إدخال يدوي مطلوب — وحدة الطلبية أو وزن المنتج غير معروفة، فمش ممكن حساب عدد القطع تلقائيًا.'}
                  </span>
                </div>
              )}
              {materialsInvalid && (
                <div className="pp-facts-bar" role="status">
                  <span className="pp-fact-warn" title={materialsIssue?.join(' · ')}>
                    <AlertTriangle size={16} strokeWidth={2.6} />
                    تكلفة الخامات غير متاحة — سطر خامة بوحدة غير معروفة: {materialsIssue?.join(' · ') || 'سطر غير معروف'}. صحّح وحدة السطر (الكمية والسعر محفوظين) والإجماليات تتحسب تاني.
                  </span>
                </div>
              )}
            </LabField>
            </div>

            <div className="pp-span3">
            <LabField label="سعر البيع" icon={<Coins size={14} />} tip="سعر بيع القطعة الواحد — بيتحسب من هدف الربح لما تختاره من الاقتراحات">
              {/* الرقم + «للقطعة» جوّه نفس المربع — زي باقي الحقول بالظبط */}
              <LabBox className="is-center">
                <TextField
                  plain
                  type="text"
                  inputMode="decimal"
                  lang="en"
                  dir="ltr"
                  className="pps-num-input is-min is-profit"
                  value={sellPrice}
                  onChange={onSellPrice}
                  placeholder="0"
                  ariaLabel="سعر البيع"
                />
                <span className="box-suffix" aria-hidden>للقطعة</span>
              </LabBox>
            </LabField>
            </div>

            <div className="pp-span3">
            <LabField label="هدف الربح" icon={marginMode === 'pct' ? <Percent size={14} /> : <Wallet size={14} />} tip="بيتحسب من سعر البيع — غيّر السعر أو اكتب النسبة والاتنين بيتحدثوا">
              <LabBox className="is-center pp-target-profit-control">
                {/* الرقم وعلامته مجموعة واحدة في نص المربع.
                    flex:1 عشان يتمدد وياخد عرض المربع، وبعدين يتوسّط جواه. */}
                <div className="pp-center-value pps-auto-26" >
                    <TextField
                      plain
                      type="text"
                      inputMode="decimal"
                      lang="en"
                      dir="ltr"
                      className="pps-num-input is-margin"
                      value={marginMode === 'pct' ? marginText : editingMargin?amountDraft:targetProfit ? String(targetProfit) : ''}
                      onFocus={() => {
                        // أثناء الكتابة: الخانة ملك المستخدم — يعدّل ويمسح بحرية
                        setEditingMargin(true);
                        setMarginDraft(T.sales > 0 ? String(round1(T.netPct)) : '');
                        setAmountDraft(targetProfit?String(targetProfit):'');
                      }}
                      onBlur={() => {
                        // أول ما يسيب الخانة: يرجع للقيمة المحسوبة بالظبط
                        setEditingMargin(false);
                      }}
                      onChange={(next) => {
                        if (marginMode === 'pct') {
                          setMarginDraft(next);
                          const v = parseFloat(next);
                          // اكتب هامش → نحوّله سعر بيع.  سعر = تكلفة ÷ (1 − الهامش÷100)
                          if (!Number.isFinite(v) || v >= 100 || v <= -100) return;
                          onSellPrice(String(roundMoney(priceFromMargin(T.costPiece, v))));
                        } else {
                          setAmountDraft(next);
                          const v = parseFloat(next);
                          onTargetProfit(Number.isFinite(v) ? v : 0);
                        }
                      }}
                      placeholder="0"
                      ariaLabel={marginMode === 'pct' ? 'هامش الربح نسبة مئوية' : 'هدف الربح بالمبلغ'}
                    />
                    <span aria-hidden className="pps-percent-mark">
                      {marginMode === 'pct' ? '%' : ''}
                    </span>
                  </div>
                <div className="box-switch" role="group" aria-label="طريقة تحديد هدف الربح">
                  <Button
                    bare
                    type="button"
                    className={marginMode === 'pct' ? 'is-on' : ''}
                    onClick={() => setMarginMode('pct')}
                    ariaPressed={marginMode === 'pct'}
                    title="النسبة من سعر البيع"
                  >
                    نسبة %
                  </Button>
                  <Button
                    bare
                    type="button"
                    className={marginMode === 'amount' ? 'is-on' : ''}
                    onClick={() => setMarginMode('amount')}
                    ariaPressed={marginMode === 'amount'}
                    title="مبلغ من الطلبية كلها"
                  >
                    مبلغ
                  </Button>
                </div>
              </LabBox>
            </LabField>
            </div>
          </div>

          {/* ═══ اقتراحات البيع — لوحة داخلية تحت نتيجة البيع ═══ */}
          <div className="pp-sugg-panel">
            <div className="pp-sugg-head">
              <div className="pp-sugg-top">
                <span className="pp-sugg-chip">
                  <Lightbulb size={16} />
                  اقتراحات البيع
                </span>
                <Button
                  bare
                  type="button"
                  onClick={() => setSuggOpen((v) => !v)}
                  className="pp-sugg-toggle"
                  title={suggOpen ? 'إخفاء اقتراحات الأسعار' : 'إظهار اقتراحات الأسعار'}
                  ariaExpanded={suggOpen}
                >
                  <span className="pps-auto-23" >{suggOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}</span>
                  {suggOpen ? 'إخفاء' : 'إظهار'}
                </Button>
              </div>
              <span className="pp-sub">
                اضغط على أي سعر عشان يستخدمه في خانة «سعر البيع» — كل سعر محسوب بالظبط من هامشه
              </span>
            </div>

            {suggOpen && (
            <div className="pp-sugg">
              {suggestions.map((s) => {
                const picked = s.margin === pickedMargin;
                return (
                  <SuggBtn
                    key={s.margin}
                    onClick={() => onSellPrice(String(roundMoney(s.price)))}
                    title={`سعر بيع بهامش ربح ${s.margin}% على سعر البيع — اضغط لاستخدامه`}
                    best={picked}
                    disabled={s.price <= 0}
                  >
                    هامش ربح {s.margin}%
                    <b><MoneyAmount plain value={s.price} /></b>
                    {picked && <i className="pp-sugg-picked">مُختار</i>}
                  </SuggBtn>
                );
              })}
            </div>
            )}
          </div>

          {/* النتيجة المبسطة: زر الحفظ والمسح اختفوا — البيانات بتتحفظ لحظياً */}
        </Card>
        )}

        {showOutputs && (
        <>
        {/* ② شريط النتيجة — الرقم الكبير لصافي الربح مكانه هنا بس، تحت نموذج التسعير.
            ما بيظهرش غير لما يكون فيه سعر بيع — قبل كده الأرقام كلها صفر ومستقبله. */}
        {!consolidatedSummary&&<>
        {T.hasSell && <ResBar T={T} unitLabel={unitLabel} pcsInvalid={pcsInvalid} materialsInvalid={materialsInvalid} />}

        {/* ③ المخرجات — ربح القطعة + النسب + التعادل + جدول التكلفة */}
        {!streamlinedSummary&&(<Card
          title="المخرجات الناتجة عن التشغيل"
          subtitle={
            pending
              ? 'حدّد سعر البيع عشان الربح/الخسارة تتحسب — التكلفة والتعادل ظاهرين تحت'
              : isDown
                ? 'فيها خسارة — كل الأرقام والمربعات بالأحمر'
                : 'التكلفة والربح والتعادل — كل مجموعة لوحدها'
          }
          icon={Wallet}
          tone={resultTone}
          action={headerActions}
        >
          {guide}
          {/* الربح — أخضر لو ربح، أحمر لو خسارة.
              ملاحظة: صافي الربح على الطلبية مش هنا — رقمه الكبير في شريط النتيجة فوق.
              هنا التفاصيل بس: ربح القطعة والنسب. */}
          <Group
            title={pending ? 'النتيجة بانتظار سعر البيع' : isDown ? 'الخسارة' : 'الربح'}
            icon={pending ? <Info size={15} /> : isDown ? <TrendingDown size={15} /> : <TrendingUp size={15} />}
            tone={pending ? 'amber' : isDown ? 'red' : 'green'}
            scope="mixed"
          >
            <Out label={isDown ? 'خسارة القطعة' : 'ربح القطعة'} value={pending || financialInvalid ? '—' : <MoneyAmount plain value={isDown ? Math.abs(T.profitPiece) : T.profitPiece} />} icon={isDown ? <TrendingDown size={16} /> : <TrendingUp size={16} />} tone={resultBoxTone} big tip={pending ? 'حدّد سعر البيع الأول — مفيش ربح من غير سعر' : 'سعر البيع ناقص تكلفة القطعة — السالب يعني خسارة'} />
            <Out label="نسبة الربح من المبيعات" value={pending || financialInvalid ? '—' : fmtPct(T.netPct)} icon={<Percent size={16} />} tone={resultBoxTone} big tip="صافي الربح ÷ قيمة المبيعات × 100" />
            <Out label="نسبة العائد على التكلفة" value={pending || financialInvalid ? '—' : fmtPct(T.roe)} icon={<Percent size={16} />} tone={resultBoxTone} tip="صافي الربح ÷ التكلفة × 100" />
          </Group>

          {/* التعادل والبيع — كله للقطعة.
              «تعادل +20%» و«+30%» اتشالوا من هنا لأنهم نفس أزرار «هامش ربح 20%» و«30%» في اقتراحات البيع. */}
          <Group
            title="التعادل والبيع"
            icon={<Target size={15} />}
            tone={pending ? 'amber' : isDown ? 'red' : 'green'}
            scope="piece"
          >
            <Out label="سعر التعادل" value={mv(<MoneyAmount plain value={T.breakEven} />)} icon={<Target size={16} />} tone={resultBoxTone} big tip="أقل سعر تقدر تبيع بيه من غير خسارة" />
            <Out label="السعر المقترح للبيع" value={mv(<MoneyAmount plain value={T.suggested} />)} icon={<TrendingUp size={16} />} tone={resultBoxTone} big tip="اقتراح مرجعي بهامش 25% على سعر البيع — مش مرتبط بهامشك الحالي" />
            {/* ① أقل كمية تغطّي التكاليف الثابتة — مش بس أقل سعر */}
            <Out
              label="أقل كمية تغطي التكاليف الثابتة"
              value={financialInvalid ? '—' : !T.hasFixed ? 'مفيش تكاليف ثابتة' : !T.hasSell ? '—' : T.bePieces > 0 ? `${fmtW(T.bePieces)} قطعة` : 'مش هتغطي أبداً'}
              icon={<Boxes size={16} />}
              tone={
                T.hasFixed && T.hasSell && T.bePieces > 0 && T.overBePieces < 0
                  ? 'deepRed'
                  : resultBoxTone
              }
              tip={
                !T.hasFixed
                  ? 'ما فيش بنود تشغيل ثابتة مسجّلة — فمفيش حد أدنى للكمية'
                  : 'التكاليف الثابتة ÷ (سعر البيع − التكلفة المتغيرة للقطعة) — أقل عدد قطع يغطّي مصاريفك الثابتة'
              }
            />
            {T.hasFixed && T.hasSell && T.bePieces > 0 && (
              <Out
                label="فارق الكمية عن التعادل"
                value={T.overBePieces >= 0 ? `${fmtW(T.overBePieces)} قطعة فوق التعادل` : `${fmtW(Math.abs(T.overBePieces))} قطعة ناقصة التعادل`}
                icon={T.overBePieces >= 0 ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
                tone={T.overBePieces >= 0 ? 'deep' : 'deepRed'}
                tip="كمية الطلبية الحالية ناقصة أو زائدة عن حد التغطية بالكمية"
              />
            )}
</Group>

          {/* ═══ جدول التكلفة — جدول واحد مدمج: للقطعة فوق وللطلبية تحته ═══ */}
          <Group title="جدول التكلفة" icon={<Wallet size={15} />} tone={isDown ? 'red' : 'green'} scope="mixed">
            {/* جدول القطعة */}
            <p className="pps-auto-27" >
              <Package size={14} />
              القِطعة الواحدة
            </p>
            <Out label="تكلفة الخامات" value={mv(<MoneyAmount plain value={T.matPerPiece} />)} tone={isDown ? 'deepRed' : 'deep'} tip="تكلفة الخامات ÷ عدد القطع" />
            <Out label="تكاليف التشغيل" value={mv(<MoneyAmount plain value={T.opPerPiece} />)} tone={isDown ? 'deepRed' : 'deep'} tip="كل الفئات: التعبئة والعمالة والكهرباء ومصاريف أخرى — ÷ عدد القطع" />
            <Out label="إجمالي تكلفة القطعة" value={mv(<MoneyAmount plain value={T.costPiece} />)} tone={isDown ? 'deepRed' : 'deep'} big tip="الخامات + كل تكاليف التشغيل — كله للقطعة الواحدة" />

            {/* جدول الطلبية — ورا جدول القطعة */}
            <p className="pps-auto-28" >
              <Boxes size={14} />
              الطلبية كلها ({pcsInvalid ? '—' : `${fmtW(T.pcs)} قطعة`})
            </p>
            <Out label="تكلفة الخامات — للطلبية" value={<MoneyAmount plain value={T.matTotal} />} tone={isDown ? 'deepRed' : 'deep'} tip="مجموع تكلفة كل الخامات في الطلبية" />
            <Out label="تكاليف التشغيل — للطلبية" value={<MoneyAmount plain value={T.opTotal} />} tone={isDown ? 'deepRed' : 'deep'} tip="مجموع كل فئات تكاليف التشغيل من قسم تكاليف التشغيل" />
            {/* الإجمالي الكلي مش هنا — رقم «التكلفة الإجمالية» في آخر جدول الملخص تحت */}
          </Group>
        </Card>)}


        </>}

        {/* 4) ملخص الطلبية — الجدول الموحّد الوحيد + شريط التوزيع */}
        <Card
          title="ملخص الطلبية"
          subtitle={
            consolidatedSummary || streamlinedSummary ? 'تفاصيل الخامات والعبوات والتشغيل — للقطعة وللطلبية' : pending
              ? 'التكلفة والوزن جاهزين — حدّد سعر البيع عشان يظهر الربح أو الخسارة'
              : isDown
                ? 'فيها خسارة — كل الألوان بقت أحمر للتحذير'
                : 'الوزن وعدد القطع وقيمة البيع والربح — المواد وتكاليف التشغيل في جدول واحد والإجمالي بيتحسب مرة واحدة'
          }
          icon={Boxes}
          tone={resultTone}
        >
          {consolidatedSummary&&<Group title="نتيجة البيع والربح" icon={isDown?<TrendingDown size={18}/>:<TrendingUp size={18}/>} tone={pending?'amber':isDown?'red':'green'} scope="mixed">
            <Out label={isDown?'صافي خسارة الطلبية':'صافي ربح الطلبية'} value={pending||financialInvalid?'—':<MoneyAmount plain value={Math.abs(T.net)}/>} icon={isDown?<TrendingDown size={18}/>:<TrendingUp size={18}/>} tone={resultBoxTone} big/>
            <Out label="قيمة المبيعات" value={pending||financialInvalid?'—':<MoneyAmount plain value={T.sales}/>} icon={<Coins size={18}/>} tone={resultBoxTone}/>
            <Out label={isDown?'خسارة القطعة':'ربح القطعة'} value={pending||financialInvalid?'—':<MoneyAmount plain value={Math.abs(T.profitPiece)}/>} icon={<Package size={18}/>} tone={resultBoxTone}/>
            <Out label={isDown?'نسبة الخسارة من المبيعات':'نسبة الربح من المبيعات'} value={pending||financialInvalid?'—':fmtPct(Math.abs(T.netPct))} icon={<Percent size={18}/>} tone={resultBoxTone}/>
            <Out label="العائد على التكلفة" value={pending||financialInvalid?'—':fmtPct(T.roe)} icon={<Percent size={18}/>} tone={resultBoxTone}/>
          </Group>}
          <div className={isDown ? 'pp-sum pp-sum-red' : 'pp-sum pp-sum-green'}>
          {isDown && (
            <div
              className="pps-auto-29" 
            >
              <AlertTriangle size={19} strokeWidth={2.6} />
              {consolidatedSummary||streamlinedSummary?'سعر البيع أقل من تكلفة القطعة الموضحة في جدول التكلفة.':<>تحذير: سعر البيع <MoneyAmount plain value={T.sell} /> أقل من سعر التعادل <MoneyAmount plain value={T.breakEven} /> — خسارة <MoneyAmount plain value={Math.max(0, T.breakEven - T.sell)} /> للقطعة</>}
            </div>
          )}


          {consolidatedSummary&&<p className="production-unified-summary-note">جدول واحد لتكلفة الخامات والعبوات والتشغيل، للقطعة وللطلبية. سعر التعادل هو إجمالي تكلفة القطعة في آخر الجدول.</p>}
          {/* ① المواد وتكاليف التشغيل في جدول واحد */}
          <div className="pp-run-sum pps-auto-30" >
            <div className="pps-auto-31" >
              <SummaryTable
                T={T}
                materials={materials}
                unitLabel={unitLabel}
                pieces={T.pcs}
                pcsInvalid={pcsInvalid}
                materialsInvalid={materialsInvalid}
                opRows={opDistRows}
                categoryOrder={categoryOrder}
                tone={resultTone}
                emptyHint="لا توجد مواد ولا تكاليف — أضف خامات من جدول التركيبة"
              />
            </div>
          </div>



          {/* ═══ شريط توزيع التكلفة ═══
              الشريط فوق للحصة البصرية، وتحته جدول بالأعمدة المحاذية
              (الخامة | التكلفة | النسبة) مقسوم لمجموعتين: خامات + تشغيل.
              وقوف الماوس على أي سطر بيبّيقط القطعة المطابقة في الشريط. */}
          {!consolidatedSummary&&!streamlinedSummary&&(<div className={`pp-dist-bar ${T.isDown ? 'is-loss' : 'is-profit'}`}>
            <div className="pp-dist-head">
              <span className="pp-dist-title">
                <Layers size={15} />
                توزيع التكلفة على الطلبية
              </span>
              <span className="pp-dist-total" dir="ltr">
                <MoneyAmount plain value={T.grand} /> · {pcsInvalid ? '—' : `${fmtW(T.pcs)} قطعة`}
              </span>
            </div>

            {distSlices.all.length === 0 ? (
              <span className="pp-dist-empty">
                <AlertTriangle size={16} strokeWidth={2.6} />
                لا توجد مواد ولا تكاليف لتوزيعها
              </span>
            ) : (
              <>
                <div className="pp-dist-track" title="كل جزء = حصته من إجمالي تكلفة الطلبية">
                  {distSlices.all.map((s) => (
                    <span
                      key={s.key}
                      className={'pp-dist-seg' + (distHover ? (distHover === s.key ? ' is-on' : ' is-dim') : '')}
                      style={{ ['--pp-seg-w' as string]: `${s.share}%`, ['--d-c' as string]: s.color } as React.CSSProperties}
                      title={`${s.name} — ${cur(s.amount)} · ${fmtPct(s.share)}`}
                      onMouseEnter={() => setDistHover(s.key)}
                      onMouseLeave={() => setDistHover(null)}
                    />
                  ))}
                </div>

                <div className="pp-dist-groups">
                  {distSlices.mats.length > 0 && (
                    <section className="pp-dist-grp">
                      <header className="pp-dist-grp-h">
                        <span className="pp-dist-grp-t">
                          المواد المستخدمة
                          <span className="pp-dist-grp-s" dir="ltr">
                            <MoneyAmount plain value={distSlices.mats.reduce((s, x) => s + x.amount, 0)} /> ·{' '}
                            {fmtPct(distSlices.mats.reduce((s, x) => s + x.share, 0))}
                          </span>
                        </span>
                        <span className="pp-dist-col">القيمة</span>
                        <span className="pp-dist-col">النسبة</span>
                      </header>
                      {distSlices.mats.map((s) => (
                        <DistRow2
                          key={s.key}
                          id={s.key}
                          name={s.name}
                          color={s.color}
                          amount={s.amount}
                          share={s.share}
                          perPiece={financialInvalid ? '—' : cur(s.amount / T.pcs)}
                          on={distHover === s.key}
                          onHover={setDistHover}
                        />
                      ))}
                    </section>
                  )}

                  {distSlices.cats.length > 0 && (
                    <section className="pp-dist-grp">
                      <header className="pp-dist-grp-h">
                        <span className="pp-dist-grp-t">
                          تكاليف التشغيل
                          <span className="pp-dist-grp-s" dir="ltr">
                            <MoneyAmount plain value={distSlices.cats.reduce((s, x) => s + x.amount, 0)} /> ·{' '}
                            {fmtPct(distSlices.cats.reduce((s, x) => s + x.share, 0))}
                          </span>
                        </span>
                        <span className="pp-dist-col">القيمة</span>
                        <span className="pp-dist-col">النسبة</span>
                      </header>
                      {distSlices.cats.map((s) => (
                        <DistRow2
                          key={s.key}
                          id={s.key}
                          name={s.name}
                          color={s.color}
                          amount={s.amount}
                          share={s.share}
                          perPiece={financialInvalid ? '—' : cur(s.amount / T.pcs)}
                          on={distHover === s.key}
                          onHover={setDistHover}
                        />
                      ))}
                    </section>
                  )}
                </div>
              </>
            )}
          </div>)}

          </div>
        </Card>
        </>
        )}
      </div>


      {showOutputs && showPresentation && (
      <>
      {/* ═══ زر + بريزنتيشن خطوات التسعير (قسم مستقل) ═══ */}
      <Button
        bare
        type="button"
        className={`pp-pres-open ${isDown ? 'is-loss' : 'is-profit'}`}
        onClick={() => setPresOpen((v) => !v)}
      >
        {presOpen ? <ChevronUp size={19} /> : <Sparkles size={19} />}
        {presOpen ? 'إخفاء بريزنتيشن خطوات التسعير' : 'اعرض بريزنتيشن خطوات التسعير'}
      </Button>

      {presOpen && (
        <Presentation
          T={T}
          image={image}
          opRows={opRowsForPres}
          categoryOrder={categoryOrder}
          materials={materials}
          unitLabel={unitLabel}
          formulaMeta={formulaMeta}
          exportToken={exportToken}
          pcsInvalid={pcsInvalid}
          materialsInvalid={materialsInvalid}
          onClose={() => setPresOpen(false)}
        />
      )}
      </>
      )}
    </div></PricingSectionAccent.Provider>
  );
});

import Presentation from './ProductPricingSection.presentation';
import { FieldLabel } from '@/design/primitives/field/Field';

export default ProductPricingSection;