'use client';
import { Img } from '@/design/primitives/Image';

import React from 'react';
import {FormCard} from '@/design/primitives/Card';
import {PricingOutput} from '@/components/formula/PricingOutput';
import { Package, Coins, TrendingUp, TrendingDown, Calculator, ShoppingBag, Banknote, Percent, Scale, Layers } from 'lucide-react';
import {Field} from '@/design/primitives/field/Field';
import MeasureField from '@/design/primitives/field/MeasureField';
import { Button } from '@/design/primitives/Button';
import { Table } from '@/design/primitives/Table';
import { parseLocalizedNumber } from '@/lib/number-format';
import { MoneyAmount } from '@/design/primitives/Text';

/**
 * ============================================================
 *  مكونات شاشات التصنيع المشتركة
 *  ------------------------------------------------------------
 *  تُستخدم في شاشة أمر التصنيع (عرض/إنشاء) عشان الشكل يبقى واحد:
 *  شريط ملخّص الطلبية، كتلة بيان بعنوان وعدّاد، جدول موحّد،
 *  مؤشّر تغطية، ومفتاح حالة العبوة (مستخدمة · محجوزة · مستبعدة).
 *
 *  الشكل كله في src/app/production.css — والهوية من متغيّرات
 *  القسم (--sc / --sc-light / --sc-soft) بنفس باقي البرنامج.
 * ============================================================
 */

/** سطر في خطة التصنيع — مادة خام أو عبوة */
export interface ProdLine {
  percentage?: string;
  kind: 'raw_material' | 'packaging' | string;
  id: string;
  name: string;
  code?: string | null;
  image?: string | null;
  requiredQty: string | number;
  available?: string | number;
  surplusQty?: string | number;
  unitPrice?: string | number;
  cost?: string | number;
  sufficient?: boolean;
  optional?: boolean;
  unit?: string;
  capacity?: string | number;
  capacityUnit?: string;
  material?: string | null;
  dimensions?: string | null;
  warehouseStocks?: Array<{
    warehouseId: string;
    warehouseName: string;
    quantity: string | number;
  }>;
}

export type PackState = 'used' | 'reserved' | 'excluded';

export interface ProdFact {
  label: string;
  value: React.ReactNode;
  /** وحدة تُكتب جنب الرقم بخط أصغر */
  unit?: string;
  tone?: 'default' | 'danger' | 'warn' | 'success';
}

/* ------------------------------------------------------------
   ملخّص الطلبية — هوية المنتج + أرقام الطلبية
   ------------------------------------------------------------ */
export function ProdSummary({
  image,
  title,
  subtitle,
  facts,
  ariaLabel,
  columns,
}: {
  image?: string | null;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  facts: ProdFact[];
  ariaLabel?: string;
  /** عدد ثابت لأعمدة الأرقام — يوزّع الصفوف بالتساوي (٤ لعشرية ٨ حقائق) */
  columns?: number;
}) {
  return (
    <section className="prod-summary" aria-label={ariaLabel || 'ملخّص أمر التصنيع'}>
      <div className="prod-summary-id">
        {image ? (
          <Img src={image} alt="" className="prod-summary-avatar" />
        ) : (
          <span className="prod-summary-avatar" aria-hidden="true">
            <Package size={26} />
          </span>
        )}
        <div className="prod-summary-body">
          <div className="prod-summary-title">{title}</div>
          {subtitle ? <div className="prod-summary-sub">{subtitle}</div> : null}
        </div>
      </div>
      <dl className="prod-summary-facts" data-cols={columns || undefined}>
        {facts.map((fact, index) => (
          <div
            className="prod-fact"
            data-tone={fact.tone || 'default'}
            key={`${fact.label}-${index}`}
          >
            <dt className="prod-fact-label">{fact.label}</dt>
            <dd className="prod-fact-value">
              {fact.value}
              {fact.unit ? <span className="prod-fact-unit"> {fact.unit}</span> : null}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/* ------------------------------------------------------------
   كتلة بيان بعنوان وعدّاد (الخامات / العبوات / اللقطة)
   ------------------------------------------------------------ */
export function ProdBlock({
  title,
  count,
  note,
  icon,
  children,
}: {
  title: React.ReactNode;
  count?: number;
  note?: React.ReactNode;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="prod-block">
      <div className="prod-block-head">
        {icon ? <span className="prod-block-icon">{icon}</span> : null}
        <h3 className="prod-block-title">{title}</h3>
        {typeof count === 'number' ? <span className="prod-block-count">{count}</span> : null}
        {note ? <span className="prod-block-note">{note}</span> : null}
      </div>
      {children}
    </section>
  );
}

/* ------------------------------------------------------------
   غلاف الجدول الموحّد
   ------------------------------------------------------------ */
export function ProdTable({
  children,
  minWidth = 900,
  label,
}: {
  children: React.ReactNode;
  minWidth?: number;
  label?: string;
}) {
  return (
    <div className="prod-table-wrap">
      <Table className="table prod-table" style={{ minWidth }} aria-label={label}>
        {children}
      </Table>
    </div>
  );
}

/* ------------------------------------------------------------
   خلية الصنف: صورة + اسم + كود + وصف
   ------------------------------------------------------------ */
export function ProdItem({
  name,
  code,
  image,
  meta,
}: {
  name: React.ReactNode;
  code?: string | null;
  image?: string | null;
  meta?: React.ReactNode;
}) {
  return (
    <div className="prod-item">
      {image ? (
        <Img src={image} alt="" className="prod-item-media" />
      ) : (
        <span className="prod-item-media" aria-hidden="true">
          <Package size={16} />
        </span>
      )}
      <div className="prod-item-body">
        <div className="prod-item-name">{name}</div>
        {code ? <div className="prod-item-code">{code}</div> : null}
        {meta ? <div className="prod-item-meta">{meta}</div> : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------
   أرصدة المستودعات — شرائح صغيرة
   ------------------------------------------------------------ */
export function ProdWarehouseChips({
  stocks,
  format,
}: {
  stocks?: ProdLine['warehouseStocks'];
  format: (value: string | number) => string;
}) {
  if (!stocks || stocks.length === 0) return null;
  return (
    <div className="prod-wh">
      <small className="prod-wh-label">توزيع المتاح على المستودعات</small>
      {stocks.map((stock) => (
        <span key={stock.warehouseId}>
          <span className="prod-wh-name">{stock.warehouseName}</span><b dir="auto">{format(stock.quantity)}</b>
        </span>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------
   مؤشّر التغطية: المتاح ÷ المطلوب
   ------------------------------------------------------------ */
export function ProdCoverage({
  required,
  available,
}: {
  required: number;
  available: number;
}) {
  const req = Number.isFinite(required) && required > 0 ? required : 0;
  const avail = Number.isFinite(available) && available > 0 ? available : 0;
  const ratio = req > 0 ? avail / req : 1;
  const pct = Math.min(100, Math.round(ratio * 100));
  const tone = ratio >= 1 ? 'ok' : ratio >= 0.6 ? 'warn' : 'danger';

  return (
    <div className="prod-cov" data-tone={tone}>
      <span
        className="prod-cov-track"
        role="img"
        aria-label={`نسبة التغطية ${pct}%`}
        title={`المتاح ${Math.round(ratio * 100)}% من المطلوب`}
      >
        <span className="prod-cov-fill pui-auto-1"   style={{ ['--pui-dyn-1' as string]: `${pct}%` }} />
      </span>
      <span className="prod-cov-pct">{pct}%</span>
    </div>
  );
}

/* ------------------------------------------------------------
   مفتاح حالة العبوة في الدفعة
   ------------------------------------------------------------ */
const PACK_STATES: Array<{ state: PackState; label: string; title: string }> = [
  {
    state: 'used',
    label: 'مستخدمة',
    title: 'جزء من التركيبة — تُستهلك عند إتمام التصنيع',
  },
  {
    state: 'reserved',
    label: 'محجوزة',
    title: 'تُحجز لهذه الدفعة فقط — لا يأخذها أمر آخر ولا تُستهلك',
  },
  {
    state: 'excluded',
    label: 'مستبعدة',
    title: 'خارج الدفعة — لا تُحجز ولا تُستهلك',
  },
];

export function PackStateControl({
  value,
  onChange,
  disabled,
}: {
  value: PackState;
  onChange: (next: PackState) => void;
  disabled?: boolean;
}) {
  return (
    <div className="prod-seg" role="group" aria-label="حالة العبوة في الدفعة">
      {PACK_STATES.map((option) => (
        <Button
          bare
          key={option.state}
          type="button"
          dataAttrs={{ 'data-state': option.state }}
          ariaPressed={value === option.state}
          onClick={() => onChange(option.state)}
          disabled={disabled}
          title={option.title}
        >
          {option.label}
        </Button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------
   تنبيه ملوّن + حالة الفراغ
   ------------------------------------------------------------ */
export function ProdAlert({
  tone = 'warn',
  icon,
  children,
  actions,
}: {
  tone?: 'danger' | 'warn' | 'success';
  icon?: React.ReactNode;
  children: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="prod-alert" data-tone={tone}>
      {icon}
      <div className="min-w-0">
        {children}
        {actions ? <div className="prod-alert-actions">{actions}</div> : null}
      </div>
    </div>
  );
}

export function ProdEmpty({
  icon,
  title,
  hint,
}: {
  icon?: React.ReactNode;
  title: React.ReactNode;
  hint?: React.ReactNode;
}) {
  return (
    <div className="prod-empty">
      {icon ? <span className="prod-empty-icon">{icon}</span> : null}
      <p className="prod-empty-title">{title}</p>
      {hint ? <p className="prod-empty-hint">{hint}</p> : null}
    </div>
  );
}

/* ------------------------------------------------------------
   لوحة تسعير الطلبية — التكلفة + البيع والربح
   ------------------------------------------------------------
   نفس منطق قسم تسعير الطلبية:
     التكلفة الإجمالية = خامات + تعبئة
     تكلفة القطعة      = الإجمالي ÷ عدد القطع
     قيمة المبيعات     = سعر البيع × عدد القطع
     صافي الربح        = قيمة المبيعات − الإجمالي
     نسبة الربح        = الربح ÷ قيمة المبيعات      (هامش على البيع، مش زيادة على التكلفة)
   ------------------------------------------------------------ */
export interface ProdPricingProps {
  showCostDetails?: boolean;
  /** حجم الطلبية (الكمية المخططة) */
  batchSize: number;
  batchUnit: string;
  /** عدد القطع المنتَجة (من العبوات) */
  pieceCount: number;
  /** حجم/وزن القطعة الواحدة — من بيانات المنتج */
  pieceWeight: number;
  pieceWeightUnit: string;
  materialCost: number;
  packagingCost: number;
  /** الإجمالي = خامات + تعبئة + تشغيل */
  totalCost: number;
  sellPrice: string;
  onSellPriceChange: (value: string) => void;
  /** دالة تنسيق الأرقام (formatNumber) */
  format: (value: number | string, decimals?: number) => string;
  currency: string;
}

export function ProdPricing({
  showCostDetails=true,
  batchSize,
  batchUnit,
  pieceCount,
  pieceWeight,
  pieceWeightUnit,
  materialCost,
  packagingCost,
  totalCost,
  sellPrice,
  onSellPriceChange,
  format,
  currency,
}: ProdPricingProps) {
  const sellPriceId=React.useId();
  const count = Math.max(0, Math.floor(pieceCount) || 0);
  const hasPieces = count > 0;
  const sell = Math.max(0, parseLocalizedNumber(sellPrice) || 0);
  const hasSell = sell > 0;
  const sales = sell * count;
  const net = sales - totalCost;
  const netPct = sales > 0 ? (net / sales) * 100 : 0;
  const costPiece = hasPieces ? totalCost / count : 0;
  const profitPiece = hasPieces ? net / count : 0;
  const isDown = hasSell && net < 0;
  /** أرقام الكميات: بدون كسور لو صحيحة */
  const qty = (n: number) => format(n, Number.isInteger(n) ? 0 : 2);
  const weightText =
    pieceWeight > 0 ? `${qty(pieceWeight)}${pieceWeightUnit ? ` ${pieceWeightUnit}` : ''}` : '—';

  const tone=!hasSell?'key':isDown?'deepRed':'deep';
  return <section className="production-pricing-unified" aria-label="تسعير الطلبية">
    <FormCard accent="var(--c-amber-600)" title="البيع والتسعير" subtitle="سعر بيع القطعة لمحاكاة الإيراد والربح" icon={Banknote}>
      <Field label="سعر بيع القطعة" htmlFor={sellPriceId}>
        <div className="lab-box pps-lab-box production-pricing-input"><MeasureField id={sellPriceId} badge="currency" value={sellPrice} onChange={onSellPriceChange}/></div>
      </Field>
    </FormCard>
    <FormCard accent={isDown?'var(--c-red-600)':hasSell?'var(--c-emerald-700)':'var(--c-amber-600)'} title="الربح والنتائج" subtitle="بعد خصم الخامات والعبوات وجميع مصاريف التشغيل" icon={isDown?TrendingDown:TrendingUp}>
      <div className="production-pricing-output-grid">
        <PricingOutput label={isDown?'صافي الخسارة على الطلبية':'صافي الربح على الطلبية'} value={hasSell?<MoneyAmount plain value={Math.abs(net)}/>:'—'} icon={isDown?<TrendingDown size={20}/>:<TrendingUp size={20}/>} tone={tone} big/>
        <PricingOutput label={isDown?'نسبة الخسارة من المبيعات':'نسبة الربح من المبيعات'} value={hasSell?`${format(Math.abs(netPct),1)}٪`:'—'} icon={<Percent size={20}/>} tone={tone} big/>
        <PricingOutput label={isDown?'خسارة القطعة':'ربح القطعة'} value={hasSell&&hasPieces?<MoneyAmount plain value={Math.abs(profitPiece)}/>:'—'} icon={<Coins size={20}/>} tone={tone}/>
        <PricingOutput label="قيمة المبيعات للطلبية" value={hasSell?<MoneyAmount plain value={sales}/>:'—'} icon={<ShoppingBag size={20}/>} tone={tone}/>
      </div>
    </FormCard>
    <FormCard accent="var(--c-amber-600)" title="بيانات الإنتاج" subtitle="عدد القطع ووزنها وحجم الخلطة" icon={Package}>
      <div className="production-pricing-output-grid">
        <PricingOutput label="عدد القطع" value={format(count,0)} icon={<Package size={20}/>} tone="key"/>
        <PricingOutput label="وزن / حجم القطعة" value={weightText} icon={<Scale size={20}/>} tone="key"/>
        <PricingOutput label="حجم الخلطة" value={`${qty(batchSize)} ${batchUnit}`} icon={<Layers size={20}/>} tone="key"/>
      </div>
    </FormCard>
    {showCostDetails&&<FormCard title="تكلفة الإنتاج" subtitle="تكلفة القطعة ومكونات تكلفة الطلبية" icon={Calculator}><div className="production-pricing-output-grid">
      <PricingOutput label="تكلفة القطعة" value={hasPieces?<MoneyAmount plain value={costPiece}/>:'—'} tone="key"/>
      <PricingOutput label="الخامات" value={<MoneyAmount plain value={materialCost}/>} tone="key"/>
      <PricingOutput label="التعبئة" value={<MoneyAmount plain value={packagingCost}/>} tone="key"/>
      <PricingOutput label="إجمالي التكلفة" value={<MoneyAmount plain value={totalCost}/>} tone="deepAmber"/>
    </div></FormCard>}
  </section>;
}

/* ------------------------------------------------------------
   حسابات مشتركة: عدد العبوات وإجمالي القطع
   ------------------------------------------------------------ */
export function packagingTotals(lines: ProdLine[]) {
  const packaging = lines.filter((line) => line.kind === 'packaging');
  const pieces = packaging.reduce((sum, line) => sum + (Number(line.requiredQty) || 0), 0);
  return { varieties: packaging.length, pieces };
}