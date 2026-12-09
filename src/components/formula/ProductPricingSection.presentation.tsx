'use client';
import { useToast } from '@/design/primitives/feedback/Toast';
import { Img } from '@/design/primitives/Image';
import { MoneyAmount } from '@/design/primitives/Text';

import { memo, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  ImageDown,
  Lightbulb,
  Pause,
  Play,
  Sheet,
  Sparkles,
  X,
} from 'lucide-react';
import { formatDateTime } from '@/lib/display-format';
import { type PricingTotals } from '@/domain/costing/pricing';
import { exportDeckPng, exportDeckPdf, loadIcons, type DeckData } from '@/lib/pricing-deck';
import { exportDeckExcel } from '@/lib/pricing-deck-excel';
import { downloadBlob } from '@/lib/download-file';
import { QualityBadge, qualityMeta } from '@/components/formula/quality';
import { Button } from '@/design/primitives/Button';
import { fmtW, fmtPct, cur, type FormulaPricingMeta, type PricingMaterial } from './ProductPricingSection.math';
import { roundMoney } from '@/domain/costing/rounding';
import { PPSP_COLORS } from '@/design/palette/screens/formulas';

/* ═══════════════════════════════════════════════════════════
 *  🎬 بريزنتيشن خطوات التسعير — قسم مستقل تحت كل الكروت
 *  5 خطوات مرتّبة (خامات ← تشغيل ← إجمالي ← بيع ← نتيجة)،
 *  كل رقم مرة واحدة بس — يظهر على الشاشة ويتكرر في التصدير كما هو.
 * ═══════════════════════════════════════════════════════════ */

const PRES_STEPS = [
  { key: 'mat', icon: 'mat', title: 'الخامات' },
  { key: 'op', icon: 'op', title: 'تكاليف التشغيل' },
  { key: 'total', icon: 'total', title: 'التكلفة الإجمالية' },
  { key: 'sell', icon: 'sell', title: 'سعر البيع والتعادل' },
  { key: 'net', icon: 'trend', title: 'النتيجة الصافية' },
];

const PRES_ART: Record<string, string> = {
  mat: '/icons/raw-materials-lab.png', // 1) الخامات — أدوات المعمل
  op: '/icons/pres-2-factory.png', // 2) تكاليف التشغيل — مصنع
  total: '/icons/pres-3-scale.png', // 3) التكلفة الإجمالية — ميزان
  sell: '/icons/pres-4-tag.png', // 4) سعر البيع والتعادل — وسم
  trend: '/icons/pres-5-trend.png', // 5) النتيجة الصافية — سهم
};

const PresArt = memo(function PresArt({ kind }: { kind: string }) {
  const src = PRES_ART[kind] ?? PRES_ART.mat;
  return (
    <span className="pp-pres-glyph-img">
      <Img src={src} alt="" width={512} height={512} draggable={false} />
    </span>
  );
});


/* «—» لكل رقم معتمد على عدد القطع عندما تكون وحدته غير صالحة —
   يُطبَّق على بيانات الخطوات والتصدير معًا حتى لا يُطبع رقم مخمَّن. */
const DASH = '—';
const pp = (invalid: boolean, v: number) => (invalid ? DASH : cur(v));
const ppPct = (invalid: boolean, v: number) => (invalid ? DASH : fmtPct(v));

const dlBlob = (blob: Blob, name: string) => {
  downloadBlob([blob], name, blob.type, { revokeDelayMs: 1500 });
};

const Presentation = memo(function Presentation({
  T,
  image,
  opRows,
  categoryOrder,
  materials,
  unitLabel,
  formulaMeta,
  exportToken = 0,
  pcsInvalid = false,
  materialsInvalid = false,
  onClose,
}: {
  T: PricingTotals;
  image?: string;
  opRows: { name: string; category: string; categoryLabel: string; amount: number; kindLabel: string }[];
  categoryOrder: { value: string; label: string }[];
  materials: PricingMaterial[];
  unitLabel: string;
  formulaMeta?: FormulaPricingMeta;
  exportToken?: number;
  /** عدد القطع غير متاح (وحدة مجهولة) ⇒ كل رقم معتمد عليه «—» في العرض وفي التصدير */
  pcsInvalid?: boolean;
  /** خامة غير صالحة ⇒ كل رقم مالي يعتمد عليها «—» */
  materialsInvalid?: boolean;
  onClose: () => void;
}) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  /** قطع غير صالح أو خامة غير صالحة ⇒ لا رقم مالي جزئي يبدو كاملًا */
  const invalid = pcsInvalid || materialsInvalid;


  const opByCat = useMemo(() => {
    const out: { label: string; amount: number; count: number; kind: string }[] = [];
    for (const cat of categoryOrder) {
      const items = opRows.filter((d) => d.category === cat.value);
      if (items.length === 0) continue;
      out.push({
        label: cat.label,
        amount: items.reduce((s, d) => s + d.amount, 0),
        count: items.length,
        kind: items[0].kindLabel || 'متغير',
      });
    }
    return out;
  }, [opRows, categoryOrder]);

  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => setStep((s) => (s + 1) % PRES_STEPS.length), 4500);
    return () => clearTimeout(t);
  }, [playing, step]);

  /* المصدر الوحيد: مخرجات المحرك — لا حارس مكرر هنا */
  const weight = T.unitWeightValid ? T.weightInUnit : 0;
  const weightText = T.unitWeightValid ? `${fmtW(weight)} ${unitLabel}` : '—';

  // مختبر التكلفة: متغير محلي عشان نجرّب الأرقام من غير ما نغيّر البيانات
  const [opBoost, setOpBoost] = useState(0);
  const opV = roundMoney(T.opTotal * (1 + opBoost / 100));
  const totalV = roundMoney(T.matTotal + opV);
  const pieceV = roundMoney(totalV / (T.pcs > 0 ? T.pcs : 1));
  const netV = roundMoney(T.sales - totalV);
  const netPctV = T.sales > 0 ? roundMoney((netV / T.sales) * 100) : 0;
  const roeV = totalV > 0 ? roundMoney((netV / totalV) * 100) : 0;
  const hasSell = T.hasSell;
  const down = hasSell && netV < 0;
  const pending = !hasSell;

  // تنبيه: أي بند تشغيل عدّى 25% من التكلفة
  const hotCats = opByCat.filter((x) => totalV > 0 && (x.amount * (1 + opBoost / 100)) / totalV > 0.25);

  /* النسب من إجمالي التكلفة — بتتكرر في الخطوات وفي التصدير، بتتحسب مرة واحدة */
  const matShare = totalV > 0 ? (T.matTotal / totalV) * 100 : 0;
  const opShare = totalV > 0 ? (opV / totalV) * 100 : 0;
  const pieceWeight = T.pcs > 0 ? weight / T.pcs : 0;
  const beDiff = hasSell ? roundMoney(T.sell - pieceV) : 0;

  /* ---------- صفوف التصدير — 5 صفوف مرآة للخطوات الخمسة، كل رقم مرة واحدة ---------- */
  const xrows = useMemo(() => {
    const r: { label: string; detail: string; piece: string; order: string; pct: string }[] = [];
    r.push({
      label: 'الخامات',
      detail: `${fmtW(materials.length)} مادة · ${weightText}`,
      piece: pp(invalid, T.pcs > 0 ? T.matTotal / T.pcs : 0),
      order: cur(T.matTotal),
      pct: fmtPct(matShare),
    });
    r.push({
      label: 'تكاليف التشغيل',
      detail: `${fmtW(opRows.length)} بنود · ${fmtW(opByCat.length)} فئات`,
      piece: pp(invalid, T.pcs > 0 ? opV / T.pcs : 0),
      order: cur(opV),
      pct: fmtPct(opShare),
    });
    r.push({ label: 'التكلفة الإجمالية', detail: 'الخامات + التشغيل', piece: pp(invalid, pieceV), order: pp(invalid, totalV), pct: '100%' });
    r.push({ label: 'سعر البيع', detail: hasSell ? 'السعر الحالي للقطعة' : 'لم يُحدد بعد', piece: hasSell ? cur(T.sell) : '—', order: hasSell ? pp(invalid, T.sales) : '—', pct: '—' });
    r.push({
      label: pending ? 'النتيجة' : down ? 'صافي الخسارة' : 'صافي الربح',
      detail: pending
        ? 'حدّد سعر البيع الأول'
        : pcsInvalid
          ? 'أرقام القطع غير متاحة — إدخال يدوي مطلوب'
          : `${fmtPct(Math.abs(netPctV))} من المبيعات · ${fmtPct(Math.abs(roeV))} من التكلفة`,
      piece: pending ? '—' : pp(invalid, T.pcs > 0 ? netV / T.pcs : 0),
      order: pending ? '—' : pp(invalid, Math.abs(netV)),
      pct: pending ? '—' : ppPct(invalid, Math.abs(netPctV)),
    });
    return r;
  }, [materials.length, weightText, T.pcs, T.matTotal, T.sales, T.sell, opV, pieceV, totalV, netV, netPctV, roeV, down, pending, hasSell, opRows.length, opByCat.length, matShare, opShare, invalid, pcsInvalid]);


  /* الخطوات الخمس — نفس الترتيب على الشاشة وفي PNG/PDF/Excel.
     كل رقم بيظهر في مكان واحد بس، والخطوة التالية بتبني على اللي قبلها. */
  const pages = [
    {
      big: cur(T.matTotal),
      label: 'تكلفة الخامات في الطلبية كلها',
      icon: 'mat',
      cards: [
        { l: 'عدد المواد', v: fmtW(materials.length) + ' مادة' },
        { l: 'وزن الطلبية', v: weightText },
        { l: 'للقطعة', v: pp(invalid, T.pcs > 0 ? T.matTotal / T.pcs : 0) },
        { l: 'من التكلفة', v: fmtPct(matShare) },
      ],
      notes: ['تكلفة الخامة = وزنها بالكيلوجرام × سعر الكيلو.'],
    },
    {
      big: cur(opV),
      label: 'إجمالي تكاليف التشغيل',
      icon: 'op',
      cards: [
        { l: 'عدد البنود', v: fmtW(opRows.length) + ' بند' },
        { l: 'عدد الفئات', v: fmtW(opByCat.length) + ' فئة' },
        { l: 'للقطعة', v: pp(invalid, T.pcs > 0 ? opV / T.pcs : 0) },
        { l: 'من التكلفة', v: fmtPct(opShare) },
      ],
      notes: opByCat.length ? opByCat.map((x) => `${x.label}: ${cur(x.amount)}`) : ['مفيش بنود تشغيل عليها مبالغ دلوقتي.'],
    },
    {
      big: cur(totalV),
      label: 'إجمالي التكلفة — الخامات + التشغيل',
      icon: 'total',
      cards: [
        { l: 'الخامات', v: cur(T.matTotal) },
        { l: 'التشغيل', v: cur(opV) },
        { l: 'تكلفة القطعة', v: pp(invalid, pieceV) },
        { l: 'وزن القطعة', v: invalid ? DASH : fmtW(pieceWeight) + ' ' + unitLabel },
      ],
      notes: ['إجمالي التكلفة = الخامات + التشغيل — الرقم ده هو أساس التعادل والربح.'],
    },
    {
      big: hasSell ? cur(T.sell) : '—',
      label: hasSell ? 'سعر البيع الحالي للقطعة' : 'سعر البيع لسه ما اتحددش',
      icon: 'sell',
      cards: [
        { l: 'سعر التعادل', v: pp(invalid, pieceV) },
        { l: 'السعر المقترح', v: pp(invalid, T.suggested) },
        { l: 'الفرق عن التعادل', v: hasSell && !invalid ? cur(beDiff) : '—' },
        { l: 'قيمة المبيعات', v: pp(invalid, T.sales) },
      ],
      notes: ['سعر التعادل = إجمالي التكلفة ÷ عدد القطع — السعر تحته = خسارة.', 'السعر المقترح بهامش 25% على سعر البيع.'],
    },
    {
      big: pending || invalid ? '—' : cur(Math.abs(netV)),
      label: pcsInvalid ? 'أرقام القطع غير متاحة' : pending ? 'بانتظار سعر البيع' : down ? 'صافي الخسارة على الطلبية' : 'صافي الربح على الطلبية',
      icon: 'trend',
      cards: [
        { l: down ? 'خسارة القطعة' : 'ربح القطعة', v: pending ? '—' : pp(invalid, Math.abs(T.pcs > 0 ? netV / T.pcs : 0)) },
        { l: down ? 'نسبة الخسارة من المبيعات' : 'نسبة الربح من المبيعات', v: pending ? '—' : ppPct(invalid, Math.abs(netPctV)) },
        { l: 'العائد على التكلفة', v: pending ? '—' : ppPct(invalid, Math.abs(roeV)) },
        { l: 'الحالة', v: pending ? 'بانتظار السعر' : invalid ? 'غير متاح' : down ? 'خسارة' : 'ربح' },
      ],
      notes: [
        'صافي الربح = قيمة المبيعات − إجمالي التكلفة.',
        pending
          ? 'اكتب سعر البيع عشان تتحسب النتيجة — التكلفة لوحدها مش خسارة.'
          : down
            ? 'للخروج من الخسارة: زوّد السعر أو قلّل التكلفة.'
            : 'هامش مريح — تقدر تثبّت السعر وتركز على رفع المبيعات.',
      ],
    },
  ];

  /* ---------- التصدير: صورة PNG + PDF + Excel للبريزنتيشن كله ---------- */
  const qualityInfo = qualityMeta(formulaMeta?.quality);
  const deckData: DeckData = {
      down,
      headline: pending
        ? `${pcsInvalid ? DASH : fmtW(T.pcs) + ' قطعة'} · تكلفة ${pp(invalid, totalV)} · بانتظار سعر البيع`
        : `${pcsInvalid ? DASH : fmtW(T.pcs) + ' قطعة'} · تكلفة ${pp(invalid, totalV)} · ${down ? 'خسارة' : 'ربح'} ${pp(invalid, Math.abs(netV))}`,
      productImage: image,
      quality: qualityInfo ? { label: qualityInfo.label, color: qualityInfo.c } : undefined,
      stamp: `تقرير تسعير المنتجات — ${formatDateTime(new Date())}`,
      summary: [
        { l: 'عدد القطع', v: pcsInvalid ? DASH : fmtW(T.pcs) + ' قطعة' },
        { l: 'وزن الطلبية', v: weightText },
        { l: 'التكلفة الإجمالية', v: cur(totalV) },
        { l: 'تكلفة القطعة', v: pp(invalid, pieceV) },
        { l: 'سعر البيع', v: hasSell ? cur(T.sell) : '—' },
        { l: 'قيمة المبيعات', v: pp(invalid, T.sales) },
        { l: pending ? 'النتيجة' : down ? 'صافي الخسارة' : 'صافي الربح', v: pending ? '—' : pp(invalid, Math.abs(netV)) },
        { l: down ? 'نسبة الخسارة من المبيعات' : 'نسبة الربح من المبيعات', v: pending ? '—' : ppPct(invalid, Math.abs(netPctV)) },
      ],
      pages: pages.map((p, i) => ({
        ...p,
        title: PRES_STEPS[i]?.title ?? p.label,
        key: PRES_STEPS[i]?.key ?? String(i),
        icon: PRES_STEPS[i]?.icon ?? p.icon,
      })),
      table: xrows,
      materials: materials.map((m) => ({
        name: m.name,
        grams: T.unitWeightValid ? `${fmtW(m.grams / T.unitFactor)} ${unitLabel}` : '—',
        pct: fmtPct(m.pct),
        price: `${cur(m.pricePerKg)} / كجم`,
        cost: cur(m.cost),
      })),
      opRows: opRows.map((o) => ({
        name: o.name,
        categoryLabel: o.categoryLabel,
        kindLabel: o.kindLabel,
        amount: cur(o.amount),
        share: fmtPct(totalV > 0 ? (o.amount / totalV) * 100 : 0),
      })),
      warnings: invalid
        ? ['عدد القطع غير متاح (وحدة مجهولة) — إدخال يدوي مطلوب قبل الاعتماد على أي رقم للقطعة.']
        : hotCats.length
          ? hotCats.map((h) => `فئة «${h.label}» بتمثل ${fmtPct((h.amount / totalV) * 100)} من التكلفة — عالية جدًا.`)
          : down
            ? ['الطلبية خاسرة — زوّد سعر البيع أو قلّل التكلفة عشان تتخلص من الخسارة.']
            : [],
  };

  const toast = useToast();
  const [busy, setBusy] = useState<'png' | 'pdf' | 'xls' | null>(null);

  const guard = async (kind: 'png' | 'pdf' | 'xls', fn: () => Promise<void> | void) => {
    if (busy) return;
    setBusy(kind);
    try {
      await fn();
    } catch {
      toast.error('تعذر التصدير', 'حصلت مشكلة أثناء التصدير. جرّب تاني.');
    } finally {
      setBusy(null);
    }
  };

  const savePng = () =>
    guard('png', async () => {
      const icons = await loadIcons();
      const blob = await exportDeckPng(deckData, icons, 2);
      dlBlob(blob, 'بريزنتيشن-التسعير.png');
    });

  const savePdf = () =>
    guard('pdf', async () => {
      const icons = await loadIcons();
      exportDeckPdf(deckData, icons);
    });

  useEffect(() => {
    if (!exportToken) return;
    const t = setTimeout(() => { void savePdf(); }, 150);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exportToken]);

  const saveExcel = () =>
    guard('xls', async () => {
      const icons = await loadIcons();
      const blob = await exportDeckExcel(deckData, icons);
      dlBlob(blob, 'بريزنتيشن-التسعير.xlsx');
    });

  const a = PRES_STEPS[step];
  const p = pages[step];

  /* بيانات الخطوات تفضل نصوص زي ما هي للتصدير (PDF/PNG/Excel)؛
   * تحويل المبالغ لشارة العملة الموحّدة بيحصل هنا عند الرسم على الشاشة بس. */
  const bigIsMoney = step === 0 || step === 1 || step === 2 || (step === 3 && hasSell) || (step === 4 && !pending);
  const cardIsMoney = (i: number, v: string) =>
    v !== '—' && (
      (step === 0 && i === 2) ||
      (step === 1 && i === 2) ||
      (step === 2 && i <= 2) ||
      (step === 3 && i <= 3) ||
      (step === 4 && i === 0)
    );

  const grad = pending
    ? `linear-gradient(145deg,${PPSP_COLORS.amber400},${PPSP_COLORS.amber600})`
    : down
      ? `linear-gradient(145deg,${PPSP_COLORS.red400},${PPSP_COLORS.red700})`
      : `linear-gradient(145deg,${PPSP_COLORS.green400},${PPSP_COLORS.green700})`;

  return (
    <section className={`pp-pres ${pending ? 'pp-pres-pending' : down ? 'pp-pres-loss' : 'pp-pres-profit'}`}>

      {/* الشريط الموحّد: الخطوات + التقدّم + النسبة */}
      <div className="pp-pres-bar">
        <div className="pp-pres-bar-top">
          <span className="pp-pres-bar-title">
            <Sparkles size={17} />
            بريزنتيشن خطوات التسعير
          </span>
          <span className="pp-pres-bar-sub">5 خطوات مرتّبة: خامات ← تشغيل ← إجمالي ← بيع ← نتيجة</span>
          <span className="pp-pres-bar-pct" dir="ltr">{Math.round(((step + 1) / PRES_STEPS.length) * 100)}%</span>
          <span className="pp-pres-bar-btns">
            <Button variant="bar" bare type="button"  onClick={savePng} disabled={!!busy} title="حفظ صورة PNG">
              <ImageDown size={14} />
              {busy === 'png' ? 'جاري التصدير…' : 'صورة'}
            </Button>
            <Button variant="bar" bare type="button"  onClick={savePdf} disabled={!!busy} title="طباعة أو حفظ PDF">
              <FileText size={14} />
              {busy === 'pdf' ? 'جاري التصدير…' : 'PDF'}
            </Button>
            <Button variant="bar" bare type="button"  onClick={saveExcel} disabled={!!busy} title="تنزيل Excel">
              <Sheet size={14} />
              {busy === 'xls' ? 'جاري التصدير…' : 'Excel'}
            </Button>
            <Button variant="bar" bare type="button"  onClick={() => setPlaying((v) => !v)}>
              {playing ? <Pause size={14} /> : <Play size={14} />}
              {playing ? 'إيقاف' : 'تشغيل'}
            </Button>
            <Button variant="bar" bare type="button"  onClick={onClose}>
              <X size={14} />
              إخفاء
            </Button>
          </span>
        </div>

        <div className="pp-pres-bar-track">
          <span className="pp-pres-bar-fill ppsp-auto-1"   style={{ ['--ppsp-dyn-1' as string]: `${((step + 1) / PRES_STEPS.length) * 100}%`, ['--ppsp-dyn-2' as string]: grad }} />
          <span className="pp-pres-bar-head ppsp-auto-2"   style={{ ['--ppsp-dyn-1' as string]: `${((step + 1) / PRES_STEPS.length) * 100}%` }} />
          {[20, 40, 60, 80].map((t) => (
            <i key={t} className="pp-pres-bar-tick ppsp-auto-3"   style={{ ['--ppsp-dyn-3' as string]: `${t}%` }} />
          ))}
        </div>

        <div className="pp-pres-bar-steps">
          {PRES_STEPS.map((x, i) => (
            <Button
              bare
              type="button"
              key={x.key}
              onClick={() => setStep(i)}
              className={`pp-pres-bar-step${i <= step ? ' is-on' : ''}`}
              title={`خطوة ${i + 1} — ${x.title} (${Math.round(((i + 1) / PRES_STEPS.length) * 100)}%)`}
            >
              <i>{i < step ? <CheckCircle2 size={11} /> : i + 1}</i>
              {x.title}
            </Button>
          ))}
        </div>
      </div>

      <div className="pp-pres-hero ppsp-auto-4" key={step}  style={{ ['--ppsp-dyn-2' as string]: grad }}>
        {image && (
          <div className="pp-pres-prod" title="صورة المنتج">
            <Img src={image} alt="صورة المنتج" />
          </div>
        )}
        <div className="pp-pres-art">
          <span className={`pp-pres-art-in ${down ? 'is-loss' : 'is-profit'}`}>
            <PresArt kind={p.icon} />
          </span>
        </div>

        <div className="pp-pres-hero-tx">
          <span className="pp-pres-hero-step">خطوة {step + 1} من {PRES_STEPS.length} — وصلنا {Math.round(((step + 1) / PRES_STEPS.length) * 100)}%</span>
          <h3 className="pp-pres-hero-title">{a.title}</h3>
          <span className="pp-pres-hero-lb">{p.label}</span>
          {formulaMeta?.name ? (
            <span className="pp-pres-hero-prod">
              {formulaMeta.name}
              {formulaMeta.quality ? <QualityBadge id={formulaMeta.quality} /> : null}
            </span>
          ) : null}
        </div>

        <div className="pp-pres-hero-num" dir="ltr">
          {bigIsMoney ? <MoneyAmount plain value={p.big} /> : p.big}
        </div>

      </div>

      <div className="pp-pres-cards">
        {p.cards.map((c2, i) => (
          <div className="pp-pres-card ppsp-auto-5" key={c2.l}  style={{ ['--ppsp-dyn-4' as string]: `${i * 50}ms` }}>
            <span className="pp-pres-card-l">{c2.l}</span>
            <span className="pp-pres-card-v" dir="ltr">
              {cardIsMoney(i, c2.v) ? <MoneyAmount plain value={c2.v} /> : c2.v}
            </span>
          </div>
        ))}
      </div>

      <ul className="pp-pres-notes">
        {p.notes.map((n, i) => (
          <li key={i}  className="ppsp-auto-5" style={{ ['--ppsp-dyn-4' as string]: `${i * 50}ms` }}>
            <Lightbulb size={14} />
            {step === 1 && i < opByCat.length
              ? <>{opByCat[i].label}: <MoneyAmount plain value={opByCat[i].amount} /></>
              : n}
          </li>
        ))}
      </ul>

      <div className="pp-pres-nav">
        <Button bare type="button" className="pp-pres-navb" onClick={() => setStep((s) => (s + PRES_STEPS.length - 1) % PRES_STEPS.length)}>
          <ChevronRight size={16} />
          السابق
        </Button>
        <Button bare type="button" className="pp-pres-navb is-main" onClick={() => setStep((s) => (s + 1) % PRES_STEPS.length)}>
          التالي
          <ChevronLeft size={16} />
        </Button>
      </div>

      {/* لوحة: رفع/تخفيض التكلفة + تنبيه */}
      <div className="pp-pres-lab">
        <div className="pp-pres-lab-row">
          <span className="pp-pres-lab-t">تكلفة التشغيل</span>
          <span className="pp-pres-sq">
            <Button bare type="button" onClick={() => setOpBoost((v) => Math.max(-80, v - 5))} title="تخفيض 5%">
              <ArrowDown size={18} />
            </Button>
            <b dir="ltr">{opBoost > 0 ? '+' + opBoost + '%' : opBoost + '%'}</b>
            <Button bare type="button" onClick={() => setOpBoost((v) => Math.min(200, v + 5))} title="رفع 5%">
              <ArrowUp size={18} />
            </Button>
          </span>
          <span className="pp-pres-lab-v" dir="ltr"><MoneyAmount plain value={opV} /></span>
          {opBoost !== 0 && (
            <Button bare type="button" className="pp-pres-lab-reset" onClick={() => setOpBoost(0)}>
              رجوع للأصل
            </Button>
          )}
        </div>

        {hotCats.length > 0 && (
          <div className="pp-pres-warn">
            <AlertTriangle size={15} />
            انتبه: {hotCats.map((x) => x.label).join('، ')} — عدّى 25% من إجمالي التكلفة
          </div>
        )}
      </div>

    </section>
  );
});

export default Presentation;
