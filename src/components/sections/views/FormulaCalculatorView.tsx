'use client';

import { UNIT_KG } from '@/lib/unit-defaults';
import React, { useState } from 'react';
import { Calculator, ChevronDown, ChevronUp, Info, Package, Coins, Factory, Tag } from 'lucide-react';
import { formatCurrency, formatNumber, parseLocalizedNumber } from '@/lib/utils';
import type { FormulaIngredient } from '@/lib/formula-store';
import Select from '@/design/primitives/field/Select';
import NumberField from '@/design/primitives/field/NumberField';
import { useAllUnits } from '@/lib/units';
import Stable from '@/design/primitives/StableSpan';
import { MoneyAmount as MoneyAmount } from '@/design/primitives/Text';
import { Button } from '@/design/primitives/Button';
import { FCV_COLORS } from '@/design/fcv-palette';
import { CardShell } from '@/design/primitives/Card';
import { Field } from '@/design/primitives/field/Field';

interface Props {
  ingredients: FormulaIngredient[];
  batchSize: number;
  batchUnit: string;
  initialCosts?: { packaging: number; labor: number; electricity: number; overhead: number; wastagePercent: number };
}

/** حاسبة التكاليف - نموذج موحّد: من الطلبية إلى عدد القطع/العبوات */
export default function FormulaCalculatorView({ ingredients, batchSize, batchUnit, initialCosts }: Props) {
  const unitsState = useAllUnits();
  const [open, setOpen] = useState(true);
  const [batch, setBatch] = useState<number>(batchSize || 100);
  const [unit, setUnit] = useState<string>(batchUnit || unitsState.symbols[0] || UNIT_KG);
  const [packages, setPackages] = useState<number>(100);
  const [costs, setCosts] = useState({
    packaging: initialCosts?.packaging ?? 0,
    labor: initialCosts?.labor ?? 0,
    electricity: initialCosts?.electricity ?? 0,
    overhead: initialCosts?.overhead ?? 0,
    wastagePercent: initialCosts?.wastagePercent ?? 3,
  });
  const [profitMargin, setProfitMargin] = useState(25);
  const [salePrice, setSalePrice] = useState<number>(0);

  // تكاليف خامات الطلبية (الكميات المخزنة هي كميات الطلبية × السعر)
  const rawBatchCost = ingredients.reduce((s, i) => s + (i.cost || 0), 0);
  const N = Math.max(0, packages) || 0;

  // تكاليف الطلبية
  const wastageCost = rawBatchCost * (costs.wastagePercent / 100);
  const batchLabor = costs.labor;
  const batchElectricity = costs.electricity;
  const batchOverhead = costs.overhead;
  // تكاليف القطعة
  const packagingTotal = costs.packaging * N;

  // إجمالي تكلفة الطلبية ثم تكلفة المنتج الواحد
  const batchTotal =
    rawBatchCost +
    wastageCost +
    batchLabor +
    batchElectricity +
    batchOverhead +
    packagingTotal;
  const unitCost = N > 0 ? batchTotal / N : 0;
  const suggestedPrice = unitCost * (1 + profitMargin / 100);
  const effectiveSalePrice = salePrice > 0 ? salePrice : suggestedPrice;

  // حساب الطلبية
  const totalSales = effectiveSalePrice * N;
  const netProfit = totalSales - batchTotal;
  const profitPerPiece = N > 0 ? netProfit / N : 0;
  const marginOnSales = totalSales > 0 ? (netProfit / totalSales) * 100 : 0;
  const profitOnCost = batchTotal > 0 ? (netProfit / batchTotal) * 100 : 0;

  const detailRows: { label: string; value: number; note?: string; accent?: string; sub?: boolean }[] = [
    { label: 'المواد الخام', value: rawBatchCost, accent: FCV_COLORS.slate800 },
    { label: `الفاقد (${formatNumber(costs.wastagePercent)}%)`, value: wastageCost },
    { label: 'العمالة', value: batchLabor, sub: true },
    { label: 'الكهرباء والمياه', value: batchElectricity, sub: true },
    { label: 'المصروفات العامة', value: batchOverhead, sub: true },
    { label: `التغليف (${formatNumber(N)} قطعة)`, value: packagingTotal, sub: true },
  ];

  return (
    <CardShell>
      <div
        className="card-header flex items-center justify-between cursor-pointer"
        onClick={() => setOpen(!open)}
      >
        <h3 className="font-bold flex items-center gap-2">
          <Calculator size={18} />
          الحاسبة
        </h3>
        {open ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
      </div>

      {open && (
        <div className="card-body space-y-4">
          {/* ---------- الطلبية والإنتاج ---------- */}
          <div className="bg-[color:var(--c-blue-50)] border border-[color:var(--c-blue-200)] dsr-control p-3">
            <p className="text-xs font-bold text-[color:var(--c-blue-700)] mb-2 flex items-center gap-1">
              <Factory size={13} /> الطلبية والإنتاج
            </p>
            <div className="grid grid-cols-3 gap-3">
              <Field
          label={"حجم الطلبية"}
          htmlFor="fld-formulacalculatorview-1"
          labelClassName="text-sm font-bold text-[color:var(--c-blue-800)]"
        >
          <NumberField id="fld-formulacalculatorview-1" className="font-extrabold text-lg text-[color:var(--c-blue-800)]" value={batch} onChange={(v) => setBatch(parseLocalizedNumber(v) || 0)} />
        </Field>
              <Field
          label={"الوحدة"}
          labelClassName="text-sm font-bold text-[color:var(--c-blue-800)]"
        >
          <Select
                            placeholder="الوحدة"
                            options={unitsState.options}
                            value={unit}
                            onChange={setUnit}
                          />
        </Field>
              <Field
          label={"عدد القطع/العبوات"}
          htmlFor="fld-formulacalculatorview-2"
          labelClassName="text-sm font-bold text-[color:var(--c-blue-800)]"
        >
          <NumberField id="fld-formulacalculatorview-2" className="font-extrabold text-lg text-[color:var(--c-blue-800)]" value={packages} onChange={(v) => setPackages(parseLocalizedNumber(v) || 0)} />
        </Field>
            </div>
            <p className="text-[var(--p-px-11)] text-[color:color-mix(in_srgb,var(--sys-info)_70%,transparent)] mt-2">
              عدد القطع هو عدد العبوات المنتجة من هذه الطلبية ويُستخدم لحساب تكلفة المنتج الواحد.
            </p>
          </div>

          {/* ---------- تكاليف الطلبية ---------- */}
          <div className="bg-[color:var(--c-slate-50)] border border-[color:var(--c-slate-200)] dsr-control p-3">
            <p className="text-xs font-bold text-[color:var(--c-slate-500)] mb-2 flex items-center gap-1">
              <Coins size={13} /> تكاليف الطلبية
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Field
          label={"نسبة الفاقد %"}
          htmlFor="fld-formulacalculatorview-3"
          labelClassName="text-sm font-bold"
        >
          <NumberField id="fld-formulacalculatorview-3" className="font-bold" value={costs.wastagePercent} onChange={(v) => setCosts({ ...costs, wastagePercent: parseLocalizedNumber(v) || 0 })} />
        </Field>
              <Field
          label={"العمالة"}
          htmlFor="fld-formulacalculatorview-4"
          labelClassName="text-sm font-bold"
        >
          <NumberField id="fld-formulacalculatorview-4" className="font-bold" value={costs.labor} onChange={(v) => setCosts({ ...costs, labor: parseLocalizedNumber(v) || 0 })} />
        </Field>
              <Field
          label={"الكهرباء والمياه"}
          htmlFor="fld-formulacalculatorview-5"
          labelClassName="text-sm font-bold"
        >
          <NumberField id="fld-formulacalculatorview-5" className="font-bold" value={costs.electricity} onChange={(v) => setCosts({ ...costs, electricity: parseLocalizedNumber(v) || 0 })} />
        </Field>
              <Field
          label={"المصروفات العامة"}
          htmlFor="fld-formulacalculatorview-6"
          labelClassName="text-sm font-bold"
        >
          <NumberField id="fld-formulacalculatorview-6" className="font-bold" value={costs.overhead} onChange={(v) => setCosts({ ...costs, overhead: parseLocalizedNumber(v) || 0 })} />
        </Field>
            </div>
          </div>

          {/* ---------- تكاليف القطعة ---------- */}
          <div className="bg-[color:var(--c-emerald-50)] border border-[color:var(--c-emerald-200)] dsr-control p-3">
            <p className="text-xs font-bold text-[color:var(--c-emerald-700)] mb-2 flex items-center gap-1">
              <Tag size={13} /> تكاليف القطعة (لكل منتج)
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Field
          label={"التغليف للقطعة"}
          htmlFor="fld-formulacalculatorview-7"
          labelClassName="text-sm font-bold text-[color:var(--c-emerald-800)]"
        >
          <NumberField id="fld-formulacalculatorview-7" className="font-bold" value={costs.packaging} onChange={(v) => setCosts({ ...costs, packaging: parseLocalizedNumber(v) || 0 })} />
        </Field>
              <Field
          label={"هامش الربح %"}
          htmlFor="fld-formulacalculatorview-8"
          labelClassName="text-sm font-bold text-[color:var(--c-emerald-800)]"
        >
          <NumberField id="fld-formulacalculatorview-8" className="font-bold" value={profitMargin} onChange={(v) => setProfitMargin(parseLocalizedNumber(v) || 0)} />
        </Field>
            </div>
          </div>

          {/* ---------- النتيجة الرئيسية ---------- */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-[color:var(--c-slate-800)] dsr-control p-4 text-center col-span-1">
              <p className="text-xs font-bold text-[color:var(--c-slate-300)] flex items-center justify-center gap-1"><Package size={12} /> تكلفة المنتج الواحد</p>
              <p className="text-2xl font-extrabold text-[color:var(--sys-surface)] mt-1"><Stable><MoneyAmount plain value={unitCost} /></Stable><span className="text-sm font-bold text-[color:var(--c-slate-300)]">/قطعة</span></p>
            </div>
            <div className="bg-[color:var(--c-blue-600)] dsr-control p-4 text-center">
              <p className="text-xs font-bold text-[color:var(--c-blue-100)]">سعر البيع المقترح</p>
              <p className="text-2xl font-extrabold text-[color:var(--sys-surface)] mt-1"><Stable><MoneyAmount plain value={suggestedPrice} /></Stable><span className="text-sm font-bold text-[color:var(--c-blue-100)]">/قطعة</span></p>
            </div>
            <div className={`dsr-control p-4 text-center ${netProfit >= 0 ? 'bg-[color:var(--c-green-600)]' : 'bg-[color:var(--c-red-600)]'}`}>
              <p className="text-xs font-bold text-[color:color-mix(in_srgb,var(--sys-surface)_80%,transparent)]">الربح للقطعة</p>
              <p className="text-2xl font-extrabold text-[color:var(--sys-surface)] mt-1"><Stable><MoneyAmount plain value={profitPerPiece} /></Stable></p>
            </div>
          </div>

          {/* ---------- تفصيل إجمالي الطلبية ---------- */}
          <div className="bg-[color:var(--c-slate-50)] dsr-control p-3 border border-[color:var(--c-slate-200)]">
            <p className="text-xs font-bold text-[color:var(--c-slate-500)] mb-1">تفصيل إجمالي تكلفة الطلبية</p>
            <div>
              {detailRows.map((row) => (
                <div
                  key={row.label}
                  className={`flex justify-between py-1.5 border-b border-[var(--border)] text-sm ${row.sub ? 'ps-3' : ''}`}
                >
                  <span className={`${row.sub ? 'text-[color:var(--c-slate-500)]' : 'font-bold text-[var(--text-secondary)]'}`}>{row.label}</span>
                  <span className="font-extrabold fcv-auto-1"  style={{ ['--fcv-dyn-1' as string]: row.accent || 'var(--fcv-slate-800)' }}><Stable><MoneyAmount plain value={row.value} /></Stable></span>
                </div>
              ))}
              <div className="flex justify-between py-2 border-t-2 border-[color:var(--c-slate-300)]">
                <span className="font-extrabold text-base">إجمالي تكلفة الطلبية (<Stable>{formatNumber(N)}</Stable> قطعة)</span>
                <span className="font-extrabold text-lg text-[color:var(--c-blue-700)]"><Stable><MoneyAmount plain value={batchTotal} /></Stable></span>
              </div>
            </div>
          </div>

          {/* ---------- حساب الطلبية ---------- */}
          <div className="bg-[color:var(--c-violet-50)] border border-[color:var(--c-violet-200)] dsr-control p-3">
            <p className="text-xs font-bold text-[color:var(--c-violet-700)] mb-2 flex items-center gap-1">
              <Info size={13} /> حساب الطلبية
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Field
          label={"سعر البيع للقطعة"}
          htmlFor="fld-formulacalculatorview-9"
          labelClassName="text-sm font-bold text-[color:var(--c-violet-800)]"
        >
          <div className="relative">
                            <NumberField id="fld-formulacalculatorview-9" className="font-extrabold text-[color:var(--c-violet-800)]" value={effectiveSalePrice} onChange={(v) => setSalePrice(parseLocalizedNumber(v) || 0)} />
                            <Button
                              bare
                              type="button"
                              onClick={() => setSalePrice(suggestedPrice)}
                              className="absolute left-1 top-1/2 -translate-y-1/2 text-[var(--p-px-10)] font-bold text-[color:var(--c-violet-600)] underline whitespace-nowrap"
                            >المقترح</Button>
                          </div>
        </Field>
              <Field
          label={"إجمالي أوامر الإنتاج"}
          labelClassName="text-sm font-bold text-[color:var(--c-violet-800)]"
        >
          <p className="text-xl font-extrabold text-[color:var(--c-violet-800)] text-center"><Stable>{formatNumber(N)}</Stable> قطعة</p>
        </Field>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-3">
              <div className="bg-[color:var(--c-slate-800)] dsr-control p-3 text-center">
                <p className="text-xs font-bold text-[color:var(--c-slate-300)]">إجمالي المبيعات</p>
                <p className="text-lg font-extrabold text-[color:var(--sys-surface)]"><Stable><MoneyAmount plain value={totalSales} /></Stable></p>
              </div>
              <div className={`dsr-control p-3 text-center ${netProfit >= 0 ? 'bg-[color:var(--c-green-600)]' : 'bg-[color:var(--c-red-600)]'}`}>
                <p className="text-xs font-bold text-[color:color-mix(in_srgb,var(--sys-surface)_80%,transparent)]">صافي الربح</p>
                <p className="text-lg font-extrabold text-[color:var(--sys-surface)]"><Stable><MoneyAmount plain value={netProfit} /></Stable></p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-3">
              <Field
          label={"هامش الربح (من المبيعات %)"}
          labelClassName="text-sm font-bold text-[color:var(--c-slate-600)]"
        >
          <p className="text-xl font-extrabold text-[color:var(--c-slate-800)] text-center"><span className="num-text"><Stable>{formatNumber(marginOnSales)}</Stable>%</span></p>
        </Field>
              <Field
          label={"نسبة الربح من التكلفة %"}
          labelClassName="text-sm font-bold text-[color:var(--c-slate-600)]"
        >
          <p className="text-xl font-extrabold text-[color:var(--c-slate-800)] text-center"><span className="num-text"><Stable>{formatNumber(profitOnCost)}</Stable>%</span></p>
        </Field>
            </div>
          </div>
        </div>
      )}
    </CardShell>
  );
}
