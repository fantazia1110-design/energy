'use client';
import StatRow from '@/design/primitives/StatRow';
import { Img } from '@/design/primitives/Image';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Archive,
  ArrowRight,
  Banknote,
  Boxes,
  Clock,
  Coins,
  Download,
  FileSpreadsheet,
  GitCompareArrows,
  History,
  Layers,
  ListChecks,
  Percent,
  Pencil,
  RotateCcw,
  Scale,
  Sheet,
  Sparkles,
  Tag,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { formatMoney, formatNumber, parseLocalizedNumber } from '@/lib/display-format';
import { MoneyAmount } from '@/design/primitives/Text';
import { downloadBlob, downloadText } from '@/lib/download-file';
import SectionHeaderBar from '@/components/shell/SectionHeaderBar';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import HeaderImportExport from '@/design/primitives/HeaderImportExport';
import { StatCard as StatCard } from '@/design/primitives/Card';
import Stable from '@/design/primitives/StableSpan';
import DeleteConfirm from '@/design/primitives/overlay/DeleteConfirm';
import ActionMenu from '@/design/primitives/overlay/ActionMenu';
import { StatusBadge as StatusBadge } from '@/design/primitives/Badge';
import { QualityBadge } from '@/components/formula/quality';
import Select from '@/design/primitives/field/Select';
import { TextField, FileInput } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import { useToast } from '@/design/primitives/feedback/Toast';
import { moduleCssVars } from '@/config/sections';
import { sectionHref } from '@/lib/section-api';
import type { SectionId } from '@/config/sections';
import DataTable from '@/design/primitives/table/DataTable';
import ViewModeToggle from '@/design/primitives/ViewModeToggle';
import { imageColumn, actionsColumn } from '@/design/primitives/table/viewColumns';
import {
  groupByFormula,
  clearFormula,
  clearDrafts,
  deleteDraft,
  renameDraft,
  exportDrafts,
  exportDraftsCsv,
  exportFormula,
  exportFormulaCsv,
  draftsTable,
  formulaTable,
  importDrafts,
  importTableRows,
  backupDrafts,
  restoreBackup,
  loadLiveAll,
  saveLiveMap,
  timeAgo,
  clockAt,
  diffSnapshots,
  storageUsage,
  getWriteWarning,
  type FormulaGroup,
  type PricingDraft,
  type PricingSnapshot,
  type DraftsTable,
  type DraftsBackup,
} from '@/lib/pricing-drafts';
import { CardShell } from '@/design/primitives/Card';
import { usePolicyViewMode } from '@/design/control/usePolicyViewMode';
import EmptyState from '@/design/primitives/feedback/EmptyState';

/**
 * ══════════════════════════════════════════════════════════════════════
 *  سجل التسعير — كل تركيبة ليها سجل خاص بيها
 * ══════════════════════════════════════════════════════════════════════
 *  كل حاجة بتكتبها في صفحة التسعير بتتحفظ لوحدها. الصفحة دي بتجمّع
 *  ده في مكان واحد، **منظّم حسب التركيبة**:
 *   • كل تركيبة = كارت باسمها وصورتها وكودها وقسمها.
 *   • جوّه الكارت: كل لقطاتها بالوقت + كل بياناتها (الحجم، الوزن،
 *     القطع، السعر، المواد، بنود التشغيل).
 *   • «رجّع» بيرجّع التركيبة كلها زي ما كانت (مع إمكانية التراجع).
 */

/* ألوان صفحة التسعير — كهرماني عشان تبان جوه القسم */
const ACCENT = 'var(--pdv-amber-600)';
const ACCENT_LIGHT = 'var(--pdv-amber-400)';
const AMB_TEXT = 'var(--pdv-amber-800)';
const AMB_SOFT = 'var(--pdv-yellow-700)';

/** عدد اللقطات اللي بتظهر أول ما نفتح السجل */
const PAGE = 8;

/**
 * شارة الوقت — لون ثابت بلون القسم (كهرماني) مهما كان عمر اللقطة.
 */
const TIME_TONE = { bg: 'linear-gradient(145deg,var(--pdv-amber-50),var(--pdv-amber-100))', border: 'var(--pdv-amber-300)', color: AMB_TEXT, ring: 'var(--pdv-amber-600-30)' } as const;

function TimeAgoChip({ at, now }: { at: number; now: number }) {
  const tone = TIME_TONE;
  return (
    <span
 className="pd-chip pd-chip-time pdv-auto-1"
      
 style={{ ['--pdv-dyn-1' as string]: tone.bg, ['--pdv-dyn-2' as string]: tone.border, ['--pdv-dyn-3' as string]: tone.color, ['--pdv-dyn-4' as string]: `0 var(--px-6) var(--px-14) -10px ${tone.ring}` }}>
      <span className="pd-chip-dot pdv-auto-2" style={{ ['--pdv-dyn-3' as string]: tone.color, ['--pdv-dyn-5' as string]: `0 0 var(--px-6) ${tone.ring}` }} />
      <History size={11} /> {timeAgo(at, now)} · {clockAt(at)}
    </span>
  );
}

/** تراجع الاسترجاع — بيتخزّن في sessionStorage عشان يفضل موجود بعد التنقل */
const UNDO_KEY = 'bravo:pricing-undo-v1';

type UndoState = { map: Record<string, PricingSnapshot>; name: string };

function readUndo(): UndoState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(UNDO_KEY);
    return raw ? (JSON.parse(raw) as UndoState) : null;
  } catch {
    return null;
  }
}

function writeUndo(u: UndoState | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (u) window.sessionStorage.setItem(UNDO_KEY, JSON.stringify(u));
    else window.sessionStorage.removeItem(UNDO_KEY);
  } catch {
    /* تجاهل */
  }
}

/** رقم مختصر: من غير أصفار زيادة (100 بدل 100.00 / 0 بدل 0.00) */
function smartNum(n: number): string {
  if (!Number.isFinite(n)) return '—';
  return formatNumber(n, Number.isInteger(n) ? 0 : 2);
}

/** فلوس مختصرة بنفس الفكرة */
function moneyNum(n: number): string {
  if (!Number.isFinite(n)) return '—';
  return formatMoney(n, { decimals: Number.isInteger(n) ? 0 : 2 });
}

/** في خانات التكلفة: الصفر معناه غير محدد */
function smartMoney(n: number): string {
  return n > 0 ? moneyNum(n) : '—';
}

/** قيمة نصية مع وحدة — الوحدة تختفي لو مفيش قيمة */
function withUnit(value: string, unit: string): string {
  const v = String(value ?? '').trim();
  return v ? `${v} ${unit}` : '—';
}

/** خانة صغيرة: أيقونة + عنوان + قيمة — بلون القسم بتأثيرات البرنامج */
function Bit({ icon, label, value, titleValue }: { icon: React.ReactNode; label: string; value: React.ReactNode; titleValue?: string }) {
  const empty = value === '—';
  const titleText = titleValue ?? (typeof value === 'string' ? value : '');
  return (
    <span className={'pd-bit lab-shine' + (empty ? ' is-empty' : '')} tabIndex={0} title={`${label}: ${titleText}`}>
      <span className="pdv-auto-3" style={{ ['--pdv-dyn-6' as string]: empty ? 'var(--pdv-c-7b8494)' : 'var(--pdv-white-92)' }}>
        <span className="pdv-auto-4" style={{ ['--pdv-dyn-7' as string]: empty ? AMB_SOFT : 'var(--pdv-white)' }}>{icon}</span>
        {label}
      </span>
      <b className="pdv-auto-5" style={{ ['--pdv-dyn-8' as string]: empty ? 'var(--pdv-c-98a1ae)' : 'var(--pdv-white)' }}>
        {value}
      </b>
    </span>
  );
}

/** كل بيانات اللقطة — صورة + كل الأرقام + نسبة الربح */
function SnapshotBits({ s, img }: { s: PricingSnapshot; img?: string }) {
  /* أرقام القطع غير متاحة (وحدة مجهولة) ⇒ «—» بدل صفر يُقرأ كربح حقيقي */
  const mOk = s.metricsAvailable !== false;
  const down = mOk && s.netProfit < 0;
  const thumb = s.formulaImage || img || '';
  return (
    <div className="si-pdv-1">
      <div className="si-pdv-2">
        {thumb ? (
          <Img src={thumb} alt="" className="si-pdv-3" />
        ) : (
          <span className="si-pdv-4">{s.formulaEmoji || '🧴'}</span>
        )}
        <span className={`pd-profit${down ? ' is-loss' : ''}`} title={mOk ? undefined : 'عدد القطع غير متاح — أرقام التسعير غير محسوبة'}>
          <span className="pd-profit-label">{mOk ? (down ? 'خسارة' : 'ربح') : 'غير متاح'}</span>
          <span className="pd-profit-val">{mOk ? <MoneyAmount plain value={s.netProfit} /> : '—'}</span>
          <span className="pd-profit-pct">({mOk ? `${smartNum(s.netPct)}%` : '—'})</span>
        </span>
        {s.formulaQuality ? <QualityBadge id={s.formulaQuality} /> : null}
        {s.formulaStatus && <StatusBadge status={s.formulaStatus} />}
      </div>

      <div className="pd-bits">
        <Bit icon={<Scale size={12} />} label="الحجم" value={s.batchSize > 0 ? `${smartNum(s.batchSize)} ${s.batchUnit || 'كجم'}` : '—'} />
        <Bit icon={<Layers size={12} />} label="وزن القطعة" value={withUnit(s.productWeight, s.productWeightUnit || 'جم')} />
        <Bit icon={<Boxes size={12} />} label="القطع" value={s.productPcs ? smartNum(Number(s.productPcs)) : '—'} />
        <Bit icon={<Coins size={12} />} label="سعر البيع" value={Number(s.sellPrice) > 0 ? <MoneyAmount plain value={Number(s.sellPrice)} /> : '—'} titleValue={smartMoney(Number(s.sellPrice))} />
        <Bit icon={<Tag size={12} />} label="تكلفة القطعة" value={mOk && s.costPiece > 0 ? <MoneyAmount plain value={s.costPiece} /> : '—'} titleValue={mOk ? smartMoney(s.costPiece) : undefined} />
        <Bit icon={<Banknote size={12} />} label="إجمالي التكلفة" value={s.totalCost > 0 ? <MoneyAmount plain value={s.totalCost} /> : '—'} titleValue={smartMoney(s.totalCost)} />
        <Bit icon={<Percent size={12} />} label="من المبيعات" value={mOk ? `${smartNum(s.netPct)}%` : '—'} />
        <Bit icon={<TrendingUp size={12} />} label="من التكلفة" value={mOk ? `${smartNum(s.roe)}%` : '—'} />
        <Bit icon={<Clock size={12} />} label="الهالك" value={`${smartNum(s.wastagePercent)}%`} />
        <Bit icon={<Sparkles size={12} />} label="مواد" value={smartNum(s.ingredients.length)} />
        <Bit icon={<Archive size={12} />} label="بنود تشغيل" value={smartNum(s.operatingRows.length)} />
      </div>
      <SnapshotDetails s={s} />
    </div>
  );
}

/** تفاصيل المواد وبنود التشغيل — بتتفتح عند الطلب */
function SnapshotDetails({ s }: { s: PricingSnapshot }) {
  const [open, setOpen] = useState(false);
  const ings = s.ingredients || [];
  const ops = s.operatingRows || [];
  if (!ings.length && !ops.length) return null;
  const line: React.CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '.var(--p-rem-6)', fontSize: '.var(--p-rem-78)', fontWeight: 800, color: AMB_TEXT, borderBottom: 'var(--p-px-1) dashed var(--pdv-amber-600-25)', padding: '.var(--p-rem-18) 0' };
  return (
    <div className="si-pdv-5">
      <Button bare type="button" className={`pd-btn pd-btn-compare${open ? ' is-on' : ''} pdv-auto-6`}  onClick={() => setOpen((v) => !v)}>
        <ListChecks size={14} /> {open ? 'إخفاء التفاصيل' : `تفاصيل المواد والبنود (${formatNumber(ings.length + ops.length, 0)})`}
      </Button>
      {open && (
        <div className="si-pdv-6">
          {ings.map((i) => (
            <span key={i.id} style={line}>
              <span>{i.materialName || 'مادة'} · {smartNum(i.quantity)} {i.materialUnit}</span>
              <b><MoneyAmount plain value={i.cost} /></b>
            </span>
          ))}
          {ops.map((r) => (
            <span key={r.id} style={line}>
              <span>{r.name || 'بند تشغيل'}{r.category ? ` · ${r.category}` : ''}</span>
              <b>
                {r.mode === 'percent' ? `${r.value}%` : <MoneyAmount plain value={r.value} />}
                {r.mode === 'perPiece' ? ' / قطعة' : ''}
              </b>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/** قيم المقارنة المالية تظهر كشارة عملة موحّدة */
const MONEY_DIFF_LABELS = new Set(['سعر البيع', 'تكلفة القطعة', 'إجمالي التكلفة', 'صافي الربح']);

function DiffAmount({ label, text }: { label: string; text: string }) {
  if (!MONEY_DIFF_LABELS.has(label) || !text.trim() || text === '—') return <>{text}</>;
  const n = parseLocalizedNumber(text);
  return Number.isFinite(n) ? <MoneyAmount plain value={n} /> : <>{text}</>;
}

function MaterialDiffAmount({ text }: { text: string }) {
  const [qty, cost] = text.split(' · ');
  if (!cost || !cost.trim() || cost === '—') return <>{text}</>;
  const n = parseLocalizedNumber(cost);
  return Number.isFinite(n) ? <>{qty} · <MoneyAmount plain value={n} /></> : <>{text}</>;
}

/** لوحة المقارنة بين لقطتين */
function DiffPanel({ older, newer, name }: { older: PricingSnapshot; newer: PricingSnapshot; name: string }) {
  const d = diffSnapshots(older, newer);
  const changedRows = d.rows.filter((r) => r.changed);
  const mats = d.materials.filter((m) => m.status !== 'same');
  return (
    <div className="si-pdv-7">
      <p className="pdv-auto-7" style={{ ['--pdv-dyn-9' as string]: AMB_TEXT }}>
        <GitCompareArrows size={15} /> مقارنة نسخ «{name}» — {d.changedCount} تغيير
      </p>
      {changedRows.length === 0 && mats.length === 0 && (
        <p className="pdv-auto-8" style={{ ['--pdv-dyn-10' as string]: AMB_SOFT }}>النسختين متطابقتين.</p>
      )}
      {changedRows.map((r) => (
        <div key={r.label} className="si-pdv-8">
          <span>{r.label}</span>
          <span className="si-pdv-9">
            <span className="pdv-auto-9" style={{ ['--pdv-dyn-11' as string]: 'line-through' }}><DiffAmount label={r.label} text={r.a} /></span>
            <span>←</span>
            <b className="si-pdv-10"><DiffAmount label={r.label} text={r.b} /></b>
          </span>
        </div>
      ))}
      {mats.length > 0 && (
        <>
          <p className="si-pdv-11">المواد</p>
          {mats.map((m) => (
            <div key={m.name} className="si-pdv-12">
              <span>
                {m.status === 'added' ? '➕ ' : m.status === 'removed' ? '➖ ' : '✏️ '}
                {m.name}
              </span>
              <span className="pdv-auto-10"><MaterialDiffAmount text={m.a} /> ← <MaterialDiffAmount text={m.b} /></span>
            </div>
          ))}
        </>
      )}
    </div>
  );
}


type ConfirmKind = 'formula' | 'all' | 'draft';
type RangeKey = 'all' | 'today' | '7d' | '30d';

const RANGES: { key: RangeKey; label: string }[] = [
  { key: 'all', label: 'الكل' },
  { key: 'today', label: 'اليوم' },
  { key: '7d', label: 'آخر 7 أيام' },
  { key: '30d', label: 'آخر 30 يوم' },
];

/** قارئ CSV بسيط بيدعم علامات التنصيص والفواصل جوه الخلايا */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
      } else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell.length || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim() !== ''));
}

export default function PricingDraftsView({ sectionId }: { sectionId?: SectionId }) {
  const router = useRouter();
  const toast = useToast();
  const labHref = sectionId ? sectionHref(sectionId, '/formula-lab') : '/formula-lab';
  const [groups, setGroups] = useState<FormulaGroup[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [range, setRange] = useState<RangeKey>('all');
  const [backup, setBackup] = useState<{ data: DraftsBackup; name: string } | null>(null);
  const [openKeys, setOpenKeys] = useState<Record<string, boolean>>({});
  const [query, setQuery] = useState('');
  /* الافتراضي من التحكم المركزي (table_grid.defaultViewMode)، واختيار المستخدم يتفوّق عليه. */
  const policyViewMode = usePolicyViewMode('grid');
  const [viewOverride, setViewOverride] = useState<'grid' | 'table' | null>(null);
  const viewMode = viewOverride ?? policyViewMode;
  const setViewMode = setViewOverride;
  const [marks, setMarks] = useState<Record<string, string[]>>({});
  const [compareOn, setCompareOn] = useState<Record<string, boolean>>({});
  const [shown, setShown] = useState<Record<string, number>>({});
  const [editing, setEditing] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [confirm, setConfirm] = useState<{ kind: ConfirmKind; key?: string; id?: string; name?: string; count?: number } | null>(null);
  const [undo, setUndo] = useState<UndoState | null>(() => readUndo());
  const [now, setNow] = useState(() => Date.now());
  const fileRef = React.useRef<HTMLInputElement>(null);

  const refresh = useCallback(() => setGroups(groupByFormula()), []);

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => {
      /* الحفظ التلقائي اتشال — ننضّف أي نسخة «تلقائي» قديمة متبقية */
      try {
        if (Object.keys(loadLiveAll()).length) saveLiveMap({});
      } catch {}
      refresh();
    });
  }, [refresh]);

  const usage = storageUsage();
  const writeWarning = getWriteWarning();

  /* ── تنزيل ملف ── */
  const download = (content: string, name: string, type = 'application/json') => {
    downloadText(content, name, type, { revokeDelayMs: 2000 });
  };

  const restore = (g: FormulaGroup, d?: PricingDraft) => {
    const snap = d?.data ?? g.live;
    if (!snap) return;
    try {
      /* نحتفظ بالوضع القديم عشان نقدر نتراجع */
      const prev = loadLiveAll();
      const live = { ...prev };
      live[g.key] = snap;
      saveLiveMap(live);
      const u: UndoState = { map: prev, name: g.name };
      writeUndo(u);
      setUndo(u);
      try {
        /* مفتاح الاسترجاع الصريح — صفحة التسعير بتفتح فاضية، فبتسترجع المفتاح المحدد بس */
        sessionStorage.setItem('bravo:pricing-restore-key', g.key);
        sessionStorage.setItem('bravo:pricing-restore-v1', '1');
      } catch {}
      toast.success('تم الاسترجاع', `رجّعنا «${g.name}» — بنفتح صفحة التسعير…`);
      window.setTimeout(() => router.push(labHref), 900);
    } catch {
      toast.error('مقدرناش نرجّع النسخة', 'حاول تاني أو اختار نسخة تانية.');
    }
  };

  const undoRestore = () => {
    if (!undo) return;
    saveLiveMap(undo.map);
    writeUndo(null);
    setUndo(null);
    refresh();
    toast.success('تم التراجع', 'رجّعنا السجل زي ما كان قبل الاسترجاع');
  };

  const onImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      const ext = (f.name.toLowerCase().split('.').pop() || '').trim();
      let n = 0;
      if (ext === 'json') {
        n = importDrafts(await f.text());
      } else if (ext === 'csv') {
        const rows = parseCsv((await f.text()).replace(/^\uFEFF/, ''));
        const [head, ...body] = rows;
        n = importTableRows(body, head ?? []);
      } else if (ext === 'xlsx' || ext === 'xls') {
        const { Workbook } = await import('exceljs');
        const wb = new Workbook();
        await wb.xlsx.load(await f.arrayBuffer());
        const ws = wb.worksheets[0];
        if (ws) {
          const rows: (string | number)[][] = [];
          ws.eachRow((row) => {
            const vals = (row.values as (string | number | undefined)[]).slice(1);
            rows.push(vals.map((v) => (v ?? '') as string | number));
          });
          const [head, ...body] = rows;
          n = importTableRows(body, head ?? []);
        }
      } else {
        toast.warning('صيغة غير مدعومة', 'استخدم ملف JSON أو CSV أو Excel');
        return;
      }
      refresh();
      if (n) toast.success('تم الاستيراد', `اترجّعنا ${formatNumber(n, 0)} نسخة من الملف`);
      else toast.warning('مفيش نسخ صالحة', 'الملف مافيهوش نسخ قابلة للاستيراد.');
    } catch {
      toast.error('فشل الاستيراد', 'الملف مش صالح — تأكد من الصيغة والأعمدة.');
    }
  };

  const onExportFormula = (g: FormulaGroup) => download(exportFormula(g.key), `سجل-${g.name}.json`);

  const onExportFormulaCsv = (g: FormulaGroup) => download(exportFormulaCsv(g.key), `سجل-${g.name}.csv`, 'text/csv;charset=utf-8');

  /** تصدير Excel (xlsx) — نفس طريقة قسم الخامات */
  const onExportXlsx = async (table: DraftsTable, name: string) => {
    try {
      const { Workbook } = await import('exceljs');
      const wb = new Workbook();
      const ws = wb.addWorksheet('سجل التسعير');
      ws.addRow(table.head);
      table.rows.forEach((r) => ws.addRow(r));
      const head = ws.getRow(1);
      head.font = { bold: true, size: 11, color: { argb: 'FF92400E' } };
      head.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFDE68A' } };
      head.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      head.height = 22;
      ws.views = [{ rightToLeft: true }];
      ws.columns.forEach((c, i) => { c.width = i === 0 ? 26 : 14; });
      const buffer = await wb.xlsx.writeBuffer();
      downloadBlob([buffer], name, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', { revokeDelayMs: 2000 });
      toast.success('تم التصدير', 'ملف Excel جاهز');
    } catch {
      toast.error('فشل التصدير', 'مقدرناش نعمل ملف Excel — حاول تاني.');
    }
  };

  const onExportFormulaXlsx = (g: FormulaGroup) => onExportXlsx(formulaTable(g.key), `سجل-${g.name}.xlsx`);

  const toggleMark = (gKey: string, id: string) => {
    setMarks((v) => {
      const cur = v[gKey] || [];
      if (cur.includes(id)) return { ...v, [gKey]: cur.filter((x) => x !== id) };
      const next = [...cur, id];
      return { ...v, [gKey]: next.slice(-2) };
    });
  };

  const startRename = (d: PricingDraft) => {
    setEditing(d.id);
    setEditText(d.label);
  };

  const commitRename = (id: string) => {
    renameDraft(id, editText);
    setEditing(null);
    setEditText('');
    refresh();
  };

  const runConfirm = () => {
    if (!confirm) return;
    const snapshot = backupDrafts();
    if (confirm.kind === 'formula') clearFormula(confirm.key || '');
    else if (confirm.kind === 'draft') deleteDraft(confirm.id || '');
    else if (confirm.kind === 'all') {
      clearDrafts();
      saveLiveMap({});
    }
    const kind = confirm.kind;
    const nm = confirm.name || '';
    setConfirm(null);
    setBackup({ data: snapshot, name: kind === 'all' ? 'كل السجل' : nm });
    refresh();
    if (kind === 'all') toast.warning('تم مسح السجل', 'كل السجل اتمسح — تقدر ترجّعه بالتراجع.');
    else if (kind === 'formula') toast.warning('تم مسح السجل', `اتمسح سجل «${nm}» بالكامل — تقدر ترجّعه بالتراجع.`);
    else toast.warning('تم حذف النسخة', `اتحذفت «${nm}» — تقدر ترجّعها بالتراجع.`);
  };

  const undoDelete = () => {
    if (!backup) return;
    restoreBackup(backup.data);
    setBackup(null);
    refresh();
    toast.success('تم التراجع', 'رجّعنا اللي اتمسح تاني');
  };

  const totalShots = groups.reduce((s, g) => s + g.items.length, 0);
  const realGroups = groups.filter((g) => g.items.length > 0);

  const q = query.trim().toLowerCase();
  const cutoff = range === 'all' ? 0
    : range === 'today' ? new Date(now).setHours(0, 0, 0, 0)
      : now - (range === '7d' ? 7 : 30) * 24 * 60 * 60 * 1000;
  const rangedGroups = realGroups
    .map((g) => {
      const items = g.items.filter((d) => d.at >= cutoff);
      return { ...g, items, lastAt: items[0]?.at ?? g.lastAt };
    })
    .filter((g) => g.items.length > 0);
  const shownGroups = q
    ? rangedGroups.filter((g) => [g.name, g.code, g.category].some((v) => (v || '').toLowerCase().includes(q)) || g.items.some((d) => d.label.toLowerCase().includes(q)))
    : rangedGroups;
  const exportKeys = q || range !== 'all' ? shownGroups.map((g) => g.key) : undefined;
  const exportSuffix = exportKeys ? '-نتائج' : '';

  const onExport = () => download(exportDrafts(exportKeys), `سجل-التسعير${exportSuffix}.json`);
  const onExportCsv = () => download(exportDraftsCsv(exportKeys), `سجل-التسعير${exportSuffix}.csv`, 'text/csv;charset=utf-8');
  const onExportAllXlsx = () => onExportXlsx(draftsTable(exportKeys), `سجل-التسعير${exportSuffix}.xlsx`);

  const rootStyle = { ...moduleCssVars('formula-lab'), '--pd-grad-light': ACCENT_LIGHT } as React.CSSProperties;

  /* أعمدة وضع الجدول — نفس هيكل جدول العبوات والتغليف */
  const draftColumns = [
    imageColumn<FormulaGroup>({
      src: (g) => g.image || undefined,
      alt: (g) => g.name,
      emoji: (g) => g.emoji || '🧴',
      fallback: <History size={18} />,
    }),
    { key: 'name', header: 'التركيبة', align: 'start', render: (g: FormulaGroup) => g.name },
    { key: 'code', header: 'الكود', align: 'start', render: (g: FormulaGroup) => g.code || '—' },
    { key: 'category', header: 'القسم', align: 'start', render: (g: FormulaGroup) => g.category || '—' },
    { key: 'count', header: 'النسخ', render: (g: FormulaGroup) => formatNumber(g.count, 0) },
    { key: 'last', header: 'آخر نشاط', render: (g: FormulaGroup) => timeAgo(g.lastAt, now) },
    actionsColumn<FormulaGroup>(() => [
      { href: labHref, label: 'فتح', icon: <History size={14} />, kind: 'open' },
    ]),
  ];

  return (
    <div data-section="formula-lab" className="form-tinted pd-page pdv-auto-11" style={{ ...rootStyle }}>
      <SectionHeaderBar
        title="سجل التسعير"
        subtitle="كل تركيبة ليها سجل خاص بيها — ارجع لأي نسخة في أي وقت"
        icon={History}
        color={ACCENT}
        colorLight={ACCENT_LIGHT}
        gradientButtons
        search={{ value: query, onChange: setQuery }}
        searchPlaceholder="دوّر في السجل…"
        filtersOpen={showFilters}
        onToggleFilters={() => setShowFilters((v) => !v)}
        hideSelect
        hideStats
        hideImportExport
        beforeSearch={
          <HeaderActionButton label="رجوع" icon={<ArrowRight size={18} />} color={ACCENT} colorLight={ACCENT_LIGHT} gradient gradientIcon index={5} href={labHref} />
        }
        titleActions={<ViewModeToggle mode={viewMode} onChange={setViewMode} />}
        extraActions={
          <>
            <HeaderActionButton label="مسح الكل" icon={<Trash2 size={18} />} color="var(--pdv-red-600)" colorLight="var(--pdv-red-400)" index={6} onClick={() => setConfirm({ kind: 'all', count: totalShots })} disabled={!groups.length} />
            <HeaderImportExport
              color={ACCENT}
              colorLight={ACCENT_LIGHT}
              index={0}
              gradient
              onImport={() => fileRef.current?.click()}
              exportItems={[
                { key: 'json', label: 'تصدير JSON', icon: <Download size={16} />, onClick: onExport, disabled: !shownGroups.length },
                { key: 'csv', label: 'تصدير CSV', icon: <FileSpreadsheet size={16} />, onClick: onExportCsv, disabled: !shownGroups.length },
                { key: 'xlsx', label: 'تصدير Excel', icon: <Sheet size={16} />, onClick: onExportAllXlsx, disabled: !shownGroups.length },
              ]}
            />
          </>
        }
      />
      <FileInput inputRef={fileRef} accept="application/json,.json,text/csv,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,.xlsx,.xls" onChange={onImport} />

      {/* لوحة الفلترة (تظهر عند الضغط) */}
      {showFilters && (
        <CardShell>
          <div className="card-body">
            <div className="flex flex-wrap items-center gap-4">
              <Select
                label="المدة"
                placeholder="الكل"
 className="flex-1 min-w-[var(--p-px-180)]"
                value={range}
                onChange={(v) => setRange((v || 'all') as RangeKey)}
                options={RANGES.map((r) => ({ value: r.key, label: r.label }))}
              />
              <Button variant="secondary"
                bare
                type="button"
 className="pdv-auto-12"
                
                onClick={() => setRange('all')}
 style={{ ['--pdv-dyn-12' as string]: `linear-gradient(145deg, ${ACCENT_LIGHT}, ${ACCENT})`, ['--pdv-dyn-13' as string]: `0 var(--px-6) var(--px-16) -6px ${ACCENT}` }}>
                إعادة تعيين
              </Button>
            </div>
          </div>
        </CardShell>
      )}

      {backup && (
        <div className="alert alert-warning" role="status">
          <Trash2 size={18} />
          <span>اتمسح «{backup.name}» — تقدر ترجّعه بالتراجع.</span>
          <Button bare type="button" className="btn btn-sm pdv-auto-13"  onClick={undoDelete}>
            <RotateCcw size={14} /> تراجع عن الحذف
          </Button>
        </div>
      )}

      {undo && (
        <div className="alert alert-warning" role="status">
          <RotateCcw size={18} />
          <span>رجّعنا «{undo.name}» — تقدر ترجع تاني لو غلطت.</span>
          <Button bare type="button" className="btn btn-sm pdv-auto-13"  onClick={undoRestore}>
            <RotateCcw size={14} /> تراجع
          </Button>
        </div>
      )}

      {(usage.pct >= 80 || writeWarning) && (
        <div className="alert alert-warning" role="status">
          <Archive size={18} />
          <span>
            {writeWarning || `مساحة التخزين قربت تتملي (${usage.pct}%) — احذف لقطات قديمة أو صدّر السجل`}
          </span>
        </div>
      )}

      {/* الأرقام */}
      <StatRow>
        <StatCard label="التركيبات في السجل" value={<Stable>{formatNumber(realGroups.length, 0)}</Stable>} icon={<Layers size={20} />} gradientIcon index={0} />
        <StatCard label="نسخ محفوظة" value={<Stable>{formatNumber(totalShots, 0)}</Stable>} icon={<History size={20} />} gradientIcon index={1} />
        <StatCard label="مساحة التخزين" value={<Stable>{formatNumber(usage.pct, 0)}%</Stable>} icon={<Archive size={20} />} gradientIcon index={2} />
        <StatCard label="متوسط النسخ لكل تركيبة" value={<Stable>{formatNumber(realGroups.length ? totalShots / realGroups.length : 0, 1)}</Stable>} icon={<TrendingUp size={20} />} gradientIcon index={3} />
      </StatRow>

      {/* سجل كل تركيبة — شبكة أو جدول بنفس هيكل العبوات والتغليف */}
      {viewMode === 'table' ? (
        <CardShell>
          <DataTable
            columns={draftColumns}
            data={shownGroups}
            keyExtractor={(g) => g.key}
            isLoading={false}
            emptyMessage="السجل فاضي"
            emptyIcon={<History size={34} />}
            tableClassName="p-4"
            autoPaginate={false}
          />
        </CardShell>
      ) : realGroups.length === 0 ? (
        <CardShell>
          <div className="card-body">
            <EmptyState
              icon={<History size={40} />}
              title="السجل فاضي"
              description="افتح صفحة «تكلفة وتسعير الطلبية» وابدأ إدخال — كل تركيبة بتتحفظ لوحدها هنا"
              descriptionVariant="spaced"
              action={
                <Button bare type="button" className="btn btn-sm pdv-auto-14"  onClick={() => router.push(labHref)} style={{ ['--pdv-dyn-12' as string]: `linear-gradient(145deg, ${ACCENT_LIGHT}, ${ACCENT})`, ['--pdv-dyn-13' as string]: `0 var(--px-6) var(--px-16) -6px ${ACCENT}` }}>
                  <ArrowRight size={15} /> افتح صفحة التسعير
                </Button>
              }
            />
          </div>
        </CardShell>
      ) : shownGroups.length === 0 ? (
        <CardShell>
          <div className="card-body">
            <EmptyState
              icon={<History size={40} />}
              title="مفيش نتيجة"
              description={q ? 'مفيش تركيبة بالاسم أو الكود ده — جرّب كلمة تانية' : 'مفيش نسخ محفوظة في المدة المختارة — جرّب «الكل»'}
              descriptionVariant="spaced"
            />
          </div>
        </CardShell>
      ) : (
        <div className="si-pdv-13">
          {shownGroups.map((g) => {
            /* مقفول افتراضياً — ما تبانش كل اللقطات مرة واحدة */
            const open = openKeys[g.key] === true;
            const total = g.items.length;
            const page = shown[g.key] ?? PAGE;
            const visible = g.items.slice(0, page);
            const markedIds = marks[g.key] || [];
            const marked = g.items.filter((d) => markedIds.includes(d.id));
            const compareMode = compareOn[g.key] === true;
            const older = marked.length === 2 ? marked[1] : null;
            const newer = marked.length === 2 ? marked[0] : null;
            return (
              <div key={g.key} className="card">
                {/* رأس التركيبة */}
                <div className="si-pdv-14 card-header form-card-head flex items-center justify-between gap-4" >
                  <div className="form-card-head-text flex items-center gap-3 min-w-0">
                    <div className="form-card-head-icon">
                      {g.image ? (
                        <Img src={g.image} alt="" className="si-pdv-15" />
                      ) : (
                        <span className="si-pdv-16">{g.emoji || '🧴'}</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <h2 className="form-card-head-title truncate">
                        {g.name}
                        {g.code && <span className="pdv-auto-15">({g.code})</span>}
                      </h2>
                      <p className="form-card-head-sub truncate">
                        {g.category || 'بدون قسم'} · {formatNumber(total, 0)} نسخة ·{' '}
                        <span className="pd-chip pd-chip-time pdv-auto-16" style={{ ['--pdv-dyn-14' as string]: TIME_TONE.bg, ['--pdv-dyn-15' as string]: TIME_TONE.border, ['--pdv-dyn-16' as string]: TIME_TONE.color, ['--pdv-dyn-17' as string]: `0 var(--px-6) var(--px-14) -10px ${TIME_TONE.ring}` }}>
                          آخر نشاط {timeAgo(g.lastAt, now)}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="si-pdv-17 form-card-head-actions" >
                    <LogToggle open={open} count={total} onClick={() => setOpenKeys((v) => ({ ...v, [g.key]: !open }))} />
                    <ActionMenu
                      title="تصدير التركيبة"
                      color={ACCENT}
                      items={[
                        { key: 'json', label: 'ملف JSON', icon: <Download size={15} />, onClick: () => onExportFormula(g) },
                        { key: 'csv', label: 'ملف CSV', icon: <FileSpreadsheet size={15} />, onClick: () => onExportFormulaCsv(g) },
                        { key: 'xlsx', label: 'ملف Excel', icon: <Sheet size={15} />, onClick: () => onExportFormulaXlsx(g) },
                      ]}
                    />
                    <HeaderActionButton label="مسح السجل" icon={<Trash2 size={18} />} color="var(--pdv-red-600)" colorLight="var(--pdv-red-400)" index={2} onClick={() => setConfirm({ kind: 'formula', key: g.key, name: g.name, count: total })} />
                  </div>
                </div>

                {/* اللقطات */}
                {open && (
                  <div className="si-pdv-18 card-body" >
                    {/* أدوات السجل */}
                    <div className="si-pdv-19">
                      <Button
                        bare
                        type="button"
 className={`pd-btn pd-btn-compare${compareMode ? ' is-on' : ''}`}
                        onClick={() => setCompareOn((v) => ({ ...v, [g.key]: !compareMode }))}
                      >
                        <GitCompareArrows size={14} /> {compareMode ? 'إنهاء المقارنة' : 'قارن نسختين'}
                      </Button>
                      {compareMode && (
                        <span className="pdv-auto-17" style={{ ['--pdv-dyn-10' as string]: AMB_SOFT }}>
                          {marked.length === 2 ? 'النسختين مختارين — شوف المقارنة فوق' : `اختاري نسخة تانية (${marked.length}/2)`}
                        </span>
                      )}
                    </div>

                    {/* لوحة المقارنة — فوق اللقطات عشان تشوفها على طول */}
                    {older && newer && (
                      <DiffPanel older={older.data} newer={newer.data} name={g.name} />
                    )}

                    {visible.map((d) => {
                      const isMarked = markedIds.includes(d.id);
                      return (
                        <div
                          key={d.id}
 className="price-entry pd-row pdv-auto-18"
                          
 style={{ ['--pdv-dyn-18' as string]: `var(--px-2) solid ${isMarked ? 'var(--pdv-amber-700)' : 'var(--pdv-amber-200)'}`, ['--pdv-dyn-19' as string]: isMarked ? 'linear-gradient(145deg,var(--pdv-amber-50),var(--pdv-amber-100))' : 'var(--pdv-white)' }}>
                          <div className="si-pdv-20">
                            <span className="si-pdv-21 price-entry-icon" >
                              <History size={20} />
                            </span>
                            {editing === d.id ? (
                              <span className="si-pdv-22">
                                <TextField
                                  bare
 className="pd-rename-input"
                                  value={editText}
                                  autoFocus
                                  onChange={setEditText}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') commitRename(d.id);
                                    if (e.key === 'Escape') setEditing(null);
                                  }}
                                  placeholder="اسم النسخة…"
                                />
                                <Button bare type="button" className="btn btn-sm" onClick={() => commitRename(d.id)}>حفظ</Button>
                              </span>
                            ) : (
                              <div className="si-pdv-23">
                                <span className="pdv-auto-19" style={{ ['--pdv-dyn-9' as string]: AMB_TEXT }}>{d.label}</span>
                                <TimeAgoChip at={d.at} now={now} />
                              </div>
                            )}
                            {compareMode && (
                              <Button
                                bare
                                type="button"
 className={`pd-btn pd-btn-compare${isMarked ? ' is-on' : ''}`}
                                onClick={() => toggleMark(g.key, d.id)}
                              >
                                <GitCompareArrows size={14} /> {isMarked ? 'مُختارة' : 'قارن'}
                              </Button>
                            )}
                            {editing !== d.id && (
                              <HeaderActionButton label="تسمية" icon={<Pencil size={18} />} color={ACCENT} colorLight={ACCENT_LIGHT} gradient gradientIcon index={1} onClick={() => startRename(d)} />
                            )}
                            <HeaderActionButton label="حذف" icon={<Trash2 size={18} />} color="var(--pdv-red-600)" colorLight="var(--pdv-red-400)" index={2} onClick={() => setConfirm({ kind: 'draft', id: d.id, name: d.label })} />
                            <span className="si-pdv-24">
                              <HeaderActionButton label="ارجع النسخة" icon={<RotateCcw size={18} />} color={ACCENT} colorLight={ACCENT_LIGHT} gradient gradientIcon index={3} onClick={() => restore(g, d)} />
                            </span>
                          </div>
                          <SnapshotBits s={d.data} img={g.image} />
                        </div>
                      );
                    })}

                    {/* عرض المزيد */}
                    {g.items.length > page && (
                      <Button bare type="button" className="btn btn-sm pdv-auto-6"  onClick={() => setShown((v) => ({ ...v, [g.key]: page + PAGE }))}>
                        عرض المزيد ({formatNumber(g.items.length - page, 0)} نسخة متبقية)
                      </Button>
                    )}

                    {!total && <p className="pdv-auto-20" style={{ ['--pdv-dyn-10' as string]: AMB_SOFT }}>مفيش لقطات لسه.</p>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* تأكيد الحذف */}
      <DeleteConfirm
        isOpen={confirm !== null}
        title="تأكيد الحذف"
        headline={
          confirm?.kind === 'all'
            ? `كل السجل (${formatNumber(confirm?.count ?? 0, 0)} نسخة)`
            : `«${confirm?.name}»`
        }
        effect={
          confirm?.kind === 'all'
            ? 'كل اللقطات المحفوظة هتتمسح من المتصفح — الصور هتتشال كمان.'
            : confirm?.kind === 'formula'
              ? 'كل لقطات التركيبة دي هتتمسح — وصورتها هتتشال.'
              : 'النسخة دي من السجل هتتحذف.'
        }
        warning="تقدر ترجّع الحذف من زرار «تراجع» اللي هيظهر بعدين — بس الأفضل تصدّر السجل لو محتاجه على المدى الطويل."
        confirmLabel="تأكيد الحذف نهائيًا"
        onConfirm={runConfirm}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}

/** زر فتح/قفل السجل — شكله بيتقلب بالكامل حسب الحالة */
function LogToggle({ open, count, onClick }: { open: boolean; count: number; onClick: () => void }) {
  return (
    <Button
      bare
      type="button"
 className="bravo-pd-log-toggle pdft-auto-1"
      onClick={onClick}
      ariaExpanded={open}
      title={open ? 'اقفل سجل التركيبة' : `افتح سجل التركيبة — ${formatNumber(count, 0)} نسخة`}
 
     style={{ ['--pdft-dyn-1' as string]: open ? AMB_TEXT : 'var(--pdv-white)', ['--pdft-dyn-2' as string]: `var(--px-1-5) solid ${open ? 'var(--pdv-amber-300)' : 'var(--pdv-white-60)'}`, ['--bravo-pd-lt-bg-idle' as string]: open ? 'linear-gradient(145deg,var(--pdv-amber-50),var(--pdv-amber-100))' : `linear-gradient(145deg, ${ACCENT_LIGHT}, ${ACCENT})`, ['--bravo-pd-lt-bg-hover' as string]: open ? 'linear-gradient(145deg,var(--pdv-amber-100),var(--pdv-amber-200))' : `linear-gradient(145deg, ${ACCENT_LIGHT}, ${ACCENT})`, ['--bravo-pd-lt-shadow-idle' as string]: open ? '0 var(--px-4) var(--px-12) -8px var(--pdv-amber-600-45)' : '0 var(--px-4) var(--px-12) -2px var(--pdv-amber-600-35)', ['--bravo-pd-lt-shadow-hover' as string]: open ? '0 var(--px-8) var(--px-18) -10px var(--pdv-amber-600-55)' : '0 var(--px-10) var(--px-20) -8px var(--pdv-amber-600-60)', ['--bravo-pd-lt-filter-hover' as string]: !open ? 'brightness(1.06)' : 'none' }}>
      <span className="pdv-auto-21" style={{ ['--pdv-dyn-22' as string]: open ? 'rotate(180deg)' : 'rotate(0deg)' }}>
        <Chevron open={open} />
      </span>
      <span>{open ? 'طي السجل' : 'افتح السجل'}</span>
      <span className="pdv-auto-22" style={{ ['--pdv-dyn-23' as string]: open ? 'var(--pdv-amber-200)' : 'var(--pdv-white)', ['--pdv-dyn-24' as string]: open ? AMB_TEXT : ACCENT }}>
        {formatNumber(count, 0)}
      </span>
    </Button>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <span className="pdv-auto-23" style={{ ['--pdv-dyn-25' as string]: open ? 'rotate(180deg)' : 'none' }}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="m6 9 6 6 6-6" />
      </svg>
    </span>
  );
}
