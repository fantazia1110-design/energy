/* ══════════════════════════════════════════════════════════════════════
 *  محرك حساب التسعير — المصدر الوحيد لكل الأرقام في صفحة التسعير
 *
 *  قبل كذا كان فيه 3 محركات مستقلة (c / st / SummaryTable) بتعمل
 *  نفس الحاجة بمعادلات مختلفة، فكان نفس الرقم بيطلع بـ 3 قيم
 *  مختلفة على نفس الشاشة. دلوقتي كل رقم ليه معادلة واحدة هنا.
 *
 *  المعادلات (بالترتيب):
 *    matTotal    = Σ تكلفة كل خامة في الطلبية
 *    opTotal     = Σ كل بنود تشغيل اللي مبلغها > 0
 *    grand       = matTotal + opTotal                    ← التكلفة الإجمالية
 *    costPiece   = grand / pcs                          ← تكلفة القطعة
 *    sales       = sell × pcs                           ← قيمة المبيعات
 *    net         = sales − grand                        ← صافي الربح
 *    breakEven   = costPiece
 *    netPct      = net / sales × 100                    ← هامش الربح
 *    roe         = net / grand × 100                    ← العائد على التكلفة
 *    suggested   = costPiece ÷ (1 − margin/100)         ← السعر المقترح
 *
 *  ⚠ «هامش الربح» هنا = صافي ÷ سعر البيع، مش زيادة على التكلفة.
 *  عشان كده أي سعر بيتحسب من هامش لازم: سعر = التكلفة ÷ (1 − الهامش).
 *  الضرب في (1 + الهامش) بيطلع رقم أعلى من الفعلي، والواجهة بتكذب.
 * ══════════════════════════════════════════════════════════════════════ */
import { useMemo } from 'react';

export type PricingMaterialLite = {
  id: string;
  name: string;
  grams: number;
  pct: number;
  pricePerKg: number;
  cost: number;
};

export type PricingOpLite = {
  id: string;
  name: string;
  category: string;
  amount: number;
  /** طبيعة البند: ثابت / متغير / شبه متغير — عشان نحسب التعادل بالكمية */
  kind?: 'fixed' | 'variable' | 'semi';
};

const r2 = (n: number) => Math.round(n * 100) / 100;

export type PricingTotals = ReturnType<typeof computePricingTotals>;

/** هامش مرجعي فقط لاقتراح «السعر المقترح» في المخرجات.
 *  الخانة نفسها مش بتتعبى بيه — الهامش بيتحسب من سعر البيع (netPct). */
const REFERENCE_MARGIN = 25;

export function computePricingTotals({
  materials,
  opRows,
  pieces,
  sellPrice,
  unitGrams,
}: {
  materials: PricingMaterialLite[];
  opRows: PricingOpLite[];
  pieces: string;
  sellPrice: string;
  unitGrams: number;
}) {
  {
    const pcs = Math.max(1, Math.floor(parseFloat(pieces) || 1));
    const sell = Math.max(0, parseFloat(sellPrice) || 0);
    const f = unitGrams > 0 ? unitGrams : 1;

    const matTotal = r2(materials.reduce((s, m) => s + m.cost, 0));
    const opTotal = r2(opRows.reduce((s, d) => s + d.amount, 0));
    const grand = r2(matTotal + opTotal);

    const grams = materials.reduce((s, m) => s + m.grams, 0);
    const weightInUnit = grams / f;

    const costPiece = pcs > 0 ? r2(grand / pcs) : 0;
    const matPerPiece = pcs > 0 ? r2(matTotal / pcs) : 0;
    const opPerPiece = pcs > 0 ? r2(opTotal / pcs) : 0;

    const sales = r2(sell * pcs);
    const net = r2(sales - grand);
    const netPct = sales > 0 ? r2((net / sales) * 100) : 0;
    const roe = grand > 0 ? r2((net / grand) * 100) : 0;
    const profitPiece = pcs > 0 ? r2(net / pcs) : 0;

    const breakEven = costPiece;
    const suggested = costPiece > 0 ? r2(costPiece / (1 - REFERENCE_MARGIN / 100)) : 0;
    const be20 = r2(costPiece * 1.2);
    const be30 = r2(costPiece * 1.3);

    /* ── فصل التكاليف الثابتة عن المتغيرة ──
       الخامات كلها متغيرة (بتتغيّر مع حجم الإنتاج).
       بنود التشغيل: الثابت زي الإيجار والمرتبات، والمتغير زي كهرباء الخط.
       «شبه المتغير» بنعتبره نص ثابت ونص متغير — ده أقرب تقدير معقول. */
    const semiHalf = opRows.filter((d) => d.kind === 'semi').reduce((s, d) => s + d.amount, 0) * 0.5;
    const fixedTotal = r2(opRows.filter((d) => d.kind === 'fixed').reduce((s, d) => s + d.amount, 0) + semiHalf);
    const variableTotal = r2(grand - fixedTotal);
    const fixedPiece = pcs > 0 ? r2(fixedTotal / pcs) : 0;
    const variablePiece = pcs > 0 ? r2(variableTotal / pcs) : 0;

    /* ── التعادل بالكمية ──
       المساهمة = سعر البيع − التكلفة المتغيرة للقطعة.
       أول عدد قطع تغطّي بيه المساهمة كل التكاليف الثابتة:
         عدد التعادل = التكاليف الثابتة ÷ مساهمة القطعة
       لو المساهمة ≤ 0 مفيش عدد يغطّي الخسارة. */
    const contribution = r2(sell - variablePiece);
    const bePieces = contribution > 0 ? Math.ceil(fixedTotal / contribution) : 0;
    const hasFixed = fixedTotal > 0;
    /** فارق القطع عن نقطة التعادل — موجب يعني فوق التعادل */
    const overBePieces = bePieces > 0 ? pcs - bePieces : 0;

    /* ── مؤشّر مستوى الهامش ──
       أحمر تحت 10% — كهرماني 10..20% — أخضر فوق 20%. */
    const marginLevel: 'bad' | 'warn' | 'good' = sell <= 0 ? 'warn' : netPct < 10 ? 'bad' : netPct < 20 ? 'warn' : 'good';

    /* ── تحذير موثوقية الأرقام ──
       من غير خامات ولا بنود تشغيل التكلفة بتطلع صفر والأرقام مضلّلة. */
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
      /* material side */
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
}

/** نفس الحسابات لكن داخل useMemo — الواجهة بتستخدم دي بس */
export function usePricingTotals(input: {
  materials: PricingMaterialLite[];
  opRows: PricingOpLite[];
  pieces: string;
  sellPrice: string;
  unitGrams: number;
}) {
  /* نفكّك الحقول في التبعيات — الهوية الجديدة لكائن input كل رندر ما تعملش حساب زايد */
  const { materials, opRows, pieces, sellPrice, unitGrams } = input;
  return useMemo(
    () => computePricingTotals({ materials, opRows, pieces, sellPrice, unitGrams }),
    [materials, opRows, pieces, sellPrice, unitGrams],
  );
}
