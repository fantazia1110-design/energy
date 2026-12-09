/**
 * محرك حساب التسعير — المصدر الوحيد لكل أرقام شاشة التسعير.
 *
 * كان قبل كده ثلاثة محركات مستقلة في الواجهة بمعادلات مختلفة، ثم صار محركًا
 * واحدًا في `src/lib/pricing-totals`؛ وهذا الملف هو مكانه الصحيح: الحساب المالي
 * دلالة دومين، لا تفصيل عرض. الواجهة تستدعيه عبر `useMemo` واحد.
 *
 * المعادلات (بنفس ترتيب التقريب التاريخي — لا يُعاد ترتيبه):
 *   matTotal  = roundMoney(Σ cost)              ← كل سطر خامة مقرّب قبل الجمع في الشاشة
 *   opTotal   = roundMoney(Σ amount)            ← بنود التشغيل بعد استبعاد الصفري
 *   grand     = roundMoney(matTotal + opTotal)  ← التكلفة الإجمالية (خامات + تشغيل)
 *   costPiece = roundMoney(grand / pcs)
 *   sales     = roundMoney(sell × pcs)
 *   net       = roundMoney(sales − grand)
 *   netPct    = roundMoney(net / sales × 100)   ← هامش على المبيعات
 *   roe       = roundMoney(net / grand × 100)   ← عائد على التكلفة
 *   suggested = roundMoney(costPiece ÷ (1 − 25/100))  ← هامش مرجعي ثابت للاقتراح
 *
 * ⚠ «هامش الربح» هنا = صافي ÷ سعر البيع، لا زيادة على التكلفة.
 *
 * ⚠ التعبئة ليست إجماليًا مستقلًا: تُدخل كبند تشغيل (`category='packaging'`)
 *   وتُجمع داخل `opTotal`. و`materialsAndPackagingTotal` بمعنى الإنتاج
 *   (production-service) ليست هذه الدالة ولا تُشتق منها.
 */
import { roundMoney } from '@/domain/costing/rounding';

export type PricingMaterialLite = {
  id: string;
  name: string;
  grams: number;
  pct: number;
  pricePerKg: number;
  cost: number;
  /** `false` = سطر مادة غير صالح (وحدة مجهولة/سعر أو كمية تالفة).
   *  وجود سطر واحد غير صالح ⇒ تكلفة الخامات والإجماليات **غير متاحة**،
   *  ولا يُبنى إجمالي جزئي يبدو كاملًا. */
  valid?: boolean;
};

export type PricingOpLite = {
  id: string;
  name: string;
  category: string;
  amount: number;
  /** طبيعة البند: ثابت / متغير / شبه متغير — عشان نحسب التعادل بالكمية */
  kind?: 'fixed' | 'variable' | 'semi';
};

export type PricingInput = {
  materials: PricingMaterialLite[];
  opRows: PricingOpLite[];
  pieces: string;
  sellPrice: string;
  unitGrams: number;
};

/** هامش مرجعي فقط لاقتراح «السعر المقترح» في المخرجات. */
export const REFERENCE_MARGIN = 25;

export type PricingTotals = ReturnType<typeof computePricingTotals>;

export function computePricingTotals({ materials, opRows, pieces, sellPrice, unitGrams }: PricingInput) {
  const pcs = Math.max(1, Math.floor(parseFloat(pieces) || 1));
  const sell = Math.max(0, parseFloat(sellPrice) || 0);
  /* وحدة الوزن: لا تخمين. أي قيمة غير صالحة (≤0 أو NaN/Infinity) تُعلن
     `unitWeightValid=false` ويُصفَّر الوزن المعروض — بدل استبدالها بـ1
     الذي كان يجعل الوزن يظهر بالجرام تحت اسم وحدة أخرى بلا تحذير.
     ملاحظة: unitGrams = 1 قيمة صالحة تمامًا (وحدة الجرام). */
  const unitWeightValid = Number.isFinite(unitGrams) && unitGrams > 0;
  const f = unitWeightValid ? unitGrams : 0;

  /* ── صلاحية سطور الخامات ──
     سطر واحد غير صالح (أو تكلفته غير منتهية) يكفي لاعتبار تكلفة الخامات غير متاحة.
     لا تصفير صامت: `materialsValid=false` هي الحقيقة، والأرقام أدناه لا تُعرض. */
  const invalidMaterials = materials
    .filter((m) => m.valid === false || !Number.isFinite(m.cost) || m.cost < 0)
    .map((m) => m.name);
  const materialsValid = invalidMaterials.length === 0;

  const matTotal = materialsValid ? roundMoney(materials.reduce((s, m) => s + m.cost, 0)) : 0;
  const opTotal = roundMoney(opRows.reduce((s, d) => s + d.amount, 0));
  const grand = roundMoney(matTotal + opTotal);

  const grams = materialsValid ? materials.reduce((s, m) => s + m.grams, 0) : 0;
  const weightInUnit = unitWeightValid ? grams / f : 0;

  const costPiece = pcs > 0 ? roundMoney(grand / pcs) : 0;
  const matPerPiece = pcs > 0 ? roundMoney(matTotal / pcs) : 0;
  const opPerPiece = pcs > 0 ? roundMoney(opTotal / pcs) : 0;

  const sales = roundMoney(sell * pcs);
  const net = roundMoney(sales - grand);
  const netPct = sales > 0 ? roundMoney((net / sales) * 100) : 0;
  const roe = grand > 0 ? roundMoney((net / grand) * 100) : 0;
  const profitPiece = pcs > 0 ? roundMoney(net / pcs) : 0;

  const breakEven = costPiece;
  const suggested = costPiece > 0 ? roundMoney(costPiece / (1 - REFERENCE_MARGIN / 100)) : 0;
  const be20 = roundMoney(costPiece * 1.2);
  const be30 = roundMoney(costPiece * 1.3);

  /* ── فصل التكاليف الثابتة عن المتغيرة ──
     الخامات كلها متغيرة. و«شبه المتغير» نصه ثابت ونصه متغير. */
  const semiHalf = opRows.filter((d) => d.kind === 'semi').reduce((s, d) => s + d.amount, 0) * 0.5;
  const fixedTotal = roundMoney(opRows.filter((d) => d.kind === 'fixed').reduce((s, d) => s + d.amount, 0) + semiHalf);
  const variableTotal = roundMoney(grand - fixedTotal);
  const fixedPiece = pcs > 0 ? roundMoney(fixedTotal / pcs) : 0;
  const variablePiece = pcs > 0 ? roundMoney(variableTotal / pcs) : 0;

  /* ── التعادل بالكمية: الثابت ÷ مساهمة القطعة (سعر البيع − المتغير للقطعة) ── */
  const contribution = roundMoney(sell - variablePiece);
  const bePieces = contribution > 0 ? Math.ceil(fixedTotal / contribution) : 0;
  const hasFixed = fixedTotal > 0;
  const overBePieces = bePieces > 0 ? pcs - bePieces : 0;

  /* أحمر تحت 10% — كهرماني 10..20% — أخضر فوق 20%. */
  const marginLevel: 'bad' | 'warn' | 'good' = sell <= 0 ? 'warn' : netPct < 10 ? 'bad' : netPct < 20 ? 'warn' : 'good';

  const noCostData = grand <= 0;

  const isDown = net < 0;
  const hasSell = sell > 0;
  const margin = REFERENCE_MARGIN;

  return {
    /* counts + inputs */
    pcs,
    sell,
    margin,
    unitFactor: f,
    /** هل وحدة الوزن معروفة وصالحة؟ (false ⇒ الوزن المعروض 0 لا رقم مضلل) */
    unitWeightValid,
    /* material side */
    /** هل كل سطور الخامات صالحة؟ (false ⇒ تكلفة الخامات والإجماليات غير متاحة) */
    materialsValid,
    /** أسماء السطور غير الصالحة — تُعرض للمستخدم لتحديد السبب */
    invalidMaterials,
    matTotal,
    matPerPiece,
    grams,
    weightInUnit,
    /* operating side */
    opTotal,
    opPerPiece,
    /* THE total — one number, one meaning */
    grand,
    costPiece,
    /* revenue + profit */
    sales,
    net,
    netPct,
    roe,
    profitPiece,
    /* pricing decisions */
    breakEven,
    suggested,
    be20,
    be30,
    /* fixed vs variable — للتعادل بالكمية وحساسية الإنتاج */
    fixedTotal,
    variableTotal,
    fixedPiece,
    variablePiece,
    contribution,
    bePieces,
    hasFixed,
    overBePieces,
    marginLevel,
    noCostData,
    /* state */
    isDown,
    hasSell,
    /** no sale price entered yet → the UI asks for it instead of showing 0 */
    awaitingPrice: !hasSell,
  };
}
