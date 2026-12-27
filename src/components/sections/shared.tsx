'use client';
import React from 'react';
import Link from 'next/link';
/* ═══ shared المركزي — ملفات مدموجة في shared.tsx (بانر باسم كل ملف أصلي). ═══ */

import { ArrowLeftRight, Boxes, Calendar, ClipboardList, Download, FileCheck2, FileEdit, FileSpreadsheet, FileText, FlaskConical, Layers, Package, Printer, ShoppingCart, Tags, Warehouse } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { EtaDocumentsView, FormulaLabView, InventoryView, InvoicesView, LotsView, type PosProduct, PriceListsView, PricingDraftsView, RawMaterialPricesListView, RawMaterialsView, SalesView, SavedOperatingFormulasView, WarehousesView } from '@/components/sections/views';
import { type SectionId, moduleCssVars } from '@/config/sections';
import { Button, Checkbox, Img, Modal, PageTabs, Select } from '@/design/primitives';
import { type ReportColumn, buildReportWorkbook } from '@/lib/accounting';
import { downloadBlob } from '@/lib/core';
import type { Formula } from '@/lib/formula';
import { getLocalizedName } from '@/lib/core';

/* ═════════ src/components/sections/AccountingModeGate.tsx (مدمج) ═════════ */
/**
 * بوابة قسم الحسابات: لو الوضع «مبسط» بتظهر بطاقة توضح إن المحاسبة مش مفعّلة،
 * مع لينك للإعدادات — مش redirect صامت ومش 404.
 */



export function AccountingModeGate({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetch('/api/settings?key=accounting_mode', { cache: 'no-store' })
      .then((r) => r.json())
      .then((j: { values?: { accounting_mode?: string } }) => {
        if (alive) setMode(j?.values?.accounting_mode === 'full' ? 'full' : 'simple');
      })
      .catch(() => {
        if (alive) setMode('full');
      });
    return () => {
      alive = false;
    };
  }, []);

  if (mode === null) return <div className="p-6 text-sm text-[var(--sys-text-3)]">جاري التحميل…</div>;

  if (mode === 'simple') {
    return (
      <div className="p-4 md:p-6" dir="rtl">
        <div className="mx-auto max-w-lg rounded-[var(--r-card)] border border-[var(--sys-warning)] bg-[var(--sys-warning-soft)] p-6 text-center">
          <div className="mb-2 text-base font-bold text-[var(--sys-warning-text)]">الوضع المحاسبي غير مفعّل</div>
          <p className="mb-4 text-xs leading-relaxed text-[var(--sys-warning-text)]">
            البرنامج شغال بالوضع المبسط: حسابات العملاء والموردين وكشوف الحساب والتحصيل من غير مصطلحات محاسبية.
            لو عايز شجرة الحسابات والقيود المزدوجة والميزان والقوائم المالية، فعّل الوضع المحاسبي من الإعدادات.
          </p>
          <Link
            href="/settings?section=accounting-mode"
            className="inline-flex items-center rounded-[var(--r-control)] bg-[var(--sys-warning)] px-4 py-2 text-xs font-semibold text-[var(--sys-text-on-accent)]"
          >
            افتح إعدادات الوضع المحاسبي
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

/* ═════════ src/components/sections/DateField.tsx (مدمج) ═════════ */
/**
 * حقل تاريخ بيظهر بالعربي: «04 ديسمبر 2026».
 * القيمة اللي بتتبعت للـAPI تفضل yyyy-mm-dd، والاختيار نفسه من منتقي النظام
 * (input شفاف فوق الزر) عشان يشتغل على كل الأجهزة من غير مكتبة تقويم.
 */



const pad = (n: number) => String(n).padStart(2, '0');

export const isoToLocal = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return `${y}-${pad(m)}-${pad(d)}`;
};

export const arabicDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString('ar-EG-u-nu-latn', { day: '2-digit', month: 'long', year: 'numeric' });
};

export function DateField({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  label?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);

  const open = () => {
    const el = ref.current;
    if (!el) return;
    const anyEl = el as HTMLInputElement & { showPicker?: () => void };
    if (typeof anyEl.showPicker === 'function') {
      try {
        anyEl.showPicker();
        return;
      } catch {
        /* بعض المتصفحات بترفض showPicker بدون تفاعل مباشر — بنكمل بالضغط العادي */
      }
    }
    el.focus();
  };

  return (
    <div className="relative inline-flex items-center gap-1.5 rounded-[var(--r-control)] border border-[color:var(--sys-border)] bg-[color:var(--sys-surface)] px-3 py-2 text-xs text-[color:var(--sys-text)]">
      <Calendar size={14} className="text-[color:var(--sys-text-3)]" />
      <span className="whitespace-nowrap tabular-nums">{arabicDate(value)}</span>
      <button type="button" onClick={open} className="absolute inset-0 h-full w-full cursor-pointer" aria-label={label || 'اختيار التاريخ'} />
      <input
        ref={ref}
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
        tabIndex={-1}
        aria-hidden
      />
    </div>
  );
}

/* ═════════ src/components/sections/ExportButtons.tsx (مدمج) ═════════ */
/**
 * أزرار تصدير التقارير: PDF (طباعة المتصفح بنفس تنسيق الشاشة RTL)،
 * Excel حقيقي (xlsx)، وCSV — كلها من اللي معروض على الشاشة نفسه.
 */






export interface ExportColumn {
  key: string;
  label: string;
  numeric?: boolean;
}

export function ExportButtons({
  filename,
  title,
  subtitle,
  columns,
  rows,
  totalsRow,
}: {
  filename: string;
  title?: string;
  subtitle?: string;
  columns: ExportColumn[];
  rows: Record<string, string | number | null | undefined>[];
  totalsRow?: Record<string, string | number | null | undefined>;
}) {
  const [busy, setBusy] = useState(false);

  const downloadCsv = () => {
    const esc = (v: unknown) => {
      const s = v === null || v === undefined ? '' : String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [columns.map((c) => esc(c.label)).join(',')];
    for (const r of rows) lines.push(columns.map((c) => esc(r[c.key])).join(','));
    if (totalsRow) lines.push(columns.map((c) => esc(totalsRow[c.key])).join(','));
    const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadExcel = async () => {
    setBusy(true);
    try {
      const sheetColumns: ReportColumn[] = columns.map((c) => ({ key: c.key, label: c.label, numeric: c.numeric }));
      const blob = await buildReportWorkbook([
        { title: title || 'تقرير', subtitle, columns: sheetColumns, rows, totalsRow },
      ]);
      downloadBlob([blob], `${filename}.xlsx`, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="export-buttons flex flex-wrap items-center gap-2">
      <style>{`@media print { .export-buttons, .bottom-nav, .bravo-scroll-fab, .toast-container { display: none !important; } }`}</style>
      <Button
        bare
        type="button"
        className="h-9 gap-1.5 rounded-[var(--p-px-10)] border border-[color:var(--sys-border)] px-3 text-xs text-[color:var(--sys-text-2)]"
        onClick={() => void downloadExcel()}
        disabled={busy}
      >
        <FileSpreadsheet size={14} />
        {busy ? 'جاري التحضير…' : 'تصدير Excel'}
      </Button>
      <Button
        bare
        type="button"
        className="h-9 gap-1.5 rounded-[var(--p-px-10)] border border-[color:var(--sys-border)] px-3 text-xs text-[color:var(--sys-text-2)]"
        onClick={downloadCsv}
      >
        <Download size={14} />
        تصدير CSV
      </Button>
      <Button
        bare
        type="button"
        className="h-9 gap-1.5 rounded-[var(--p-px-10)] border border-[color:var(--sys-border)] px-3 text-xs text-[color:var(--sys-text-2)]"
        onClick={() => window.print()}
      >
        <Printer size={14} />
        طباعة / PDF
      </Button>
    </div>
  );
}

/* ═════════ src/components/sections/FormulaLabTabs.tsx (مدمج) ═════════ */
/**
 * تكلفة وتسعير الطلبية + مسودات التسعير في صفحة واحدة بتابين.
 * كل تاب بيرندر الشاشة الأصلية بنفس وظائفها، و/formula-lab/drafts فاضل شغال.
 */









export type FormulaLabTab = 'lab' | 'drafts' | 'saved';

export function FormulaLabTabs({
  sectionId,
  initialTab = 'lab',
}: {
  sectionId?: SectionId;
  initialTab?: FormulaLabTab;
}) {
  const [openFormula,setOpenFormula]=useState<Formula|null>(null);
  const [tab, setTab] = useState<FormulaLabTab>(initialTab);
  const [visited, setVisited] = useState<Record<FormulaLabTab, boolean>>({ lab: initialTab === 'lab', drafts: initialTab === 'drafts',saved:initialTab==='saved' });
  const selectTab = (key: string) => {
    const next = key as FormulaLabTab;
    setVisited((previous) => ({ ...previous, [next]: true }));
    setTab(next);
  };
  const tabs: Array<{ key: FormulaLabTab; label: string; icon: React.ReactNode }> = [
    { key: 'lab', label: 'تسعير الطلبية', icon: <FlaskConical size={18} /> },
    {key:'saved',label:'التركيبات بالتشغيل',icon:<FlaskConical size={18}/>},
    { key: 'drafts', label: 'مسودات التسعير', icon: <FileEdit size={18} /> },
  ];
  const navigation = (
    <div className="formula-workspace-tabs">
      <PageTabs dock={false} tabs={tabs} active={tab} onChange={selectTab} ariaLabel="تسعير الطلبية ومسوداتها" />
    </div>
  );
  return (
    <div className="formula-lab-workspace">
      {visited.lab && <div className="pricing-tab-panel" hidden={tab !== 'lab'} inert={tab !== 'lab'}>
        <FormulaLabView openFormula={openFormula} sectionId={sectionId} navigation={navigation} active={tab === 'lab'} />
      </div>}
      {visited.saved && <div className="pricing-tab-panel" hidden={tab!=='saved'} inert={tab!=='saved'}><SavedOperatingFormulasView sectionId={sectionId} navigation={navigation} onOpen={formula=>{setOpenFormula(formula);selectTab('lab');}}/></div>}
      {visited.drafts && <div className="pricing-tab-panel" hidden={tab !== 'drafts'} inert={tab !== 'drafts'}>
        <PricingDraftsView sectionId={sectionId} navigation={navigation} active={tab === 'drafts'} />
      </div>}
    </div>
  );
}

/* ═════════ src/components/sections/InventoryWarehousesTabs.tsx (مدمج) ═════════ */
/**
 * صفحة المخازن الموحّدة: المخزون + المستودعات + التحويلات + الجرد في صفحة واحدة.
 *
 * الدمج دمج مش حذف: تاب «المخزون» بيرندر شاشة المخزون الأصلية،
 * وتابات المستودعات/التحويلات/الجرد بترندر نفس شاشة المستودعات
 * بالتاب الداخلي بتاعها (نفس الأعمدة والفلاتر والإجراءات).
 * المسارات القديمة /inventory و /warehouses?tab=… فاضلة شغالة.
 */









export type InventoryTab = 'inventory' | 'lots' | 'warehouses' | 'transfers' | 'stocktakes';

export function InventoryWarehousesTabs({
  sectionId,
  initialTab = 'inventory',
}: {
  sectionId?: SectionId;
  initialTab?: InventoryTab;
}) {
  const params = useSearchParams();
  const requested = params.get('tab');
  const fromUrl: InventoryTab | null =
    requested === 'transfers' || requested === 'stocktakes' || requested === 'warehouses' || requested === 'inventory' || requested === 'lots'
      ? (requested as InventoryTab)
      : null;
  const [tab, setTab] = useState<InventoryTab>(fromUrl ?? initialTab);

  const tabs: Array<{ key: InventoryTab; label: string; icon: React.ReactNode }> = [
    { key: 'inventory', label: 'المخزون', icon: <Boxes size={18} /> },
    { key: 'lots', label: 'اللوتات والصلاحية', icon: <Layers size={18} /> },
    { key: 'warehouses', label: 'المستودعات', icon: <Warehouse size={18} /> },
    { key: 'transfers', label: 'التحويلات', icon: <ArrowLeftRight size={18} /> },
    { key: 'stocktakes', label: 'الجرد', icon: <ClipboardList size={18} /> },
  ];

  const hubOnly = tab === 'inventory' && params.get('view') !== 'balances';
  return (
    <div data-section="inventory" style={moduleCssVars('inventory')}>
      {!hubOnly && <PageTabs tabs={tabs} active={tab} onChange={(k) => setTab(k as InventoryTab)} ariaLabel="المخازن والمستودعات" />}
      {tab === 'inventory' ? (
        <InventoryView sectionId={sectionId} />
      ) : tab === 'lots' ? (
        <LotsView sectionId={sectionId} />
      ) : (
        <WarehousesView sectionId={sectionId} initialTab={tab} hideTabs />
      )}
    </div>
  );
}

/* ═════════ src/components/sections/money.ts (مدمج) ═════════ */
/**
 * صياغة المبالغ في كل شاشات المحاسبة.
 * قرار المنتج: أرقام لاتينية (0-9) بفاصل آلاف «,» ومنزلتين عشريتين، والصفر «0.00».
 * الفاصل اللاتيني بيترسم واضح في خط الجداول، عكس «٬» العربي اللي كان بيطلع شعرة باهتة.
 */
const nf = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const formatMoney = (v: string | number | null | undefined): string => {
  const n = Number(v ?? 0);
  return nf.format(Number.isFinite(n) ? n : 0);
};

/** كلاس خلية المبلغ: أرقام بعرض ثابت (tabular) عشان الأعمدة والفاصلة العشرية يتطابقوا. */
export const MONEY_CELL = 'font-mono tabular-nums whitespace-nowrap';

/* ═════════ src/components/sections/ManualEntryModal.tsx (مدمج) ═════════ */
/**
 * قيد يدوي متوازن: مستخدم بيختار حسابات مرحّلة ويوزّع مدين/دائن،
 * والخادم بيرفض أي قيد غير متوازن أو فيه حساب غير قابل للترحيل.
 */







interface AccountNode { id: string; code: string; name: string; isPostable: boolean; children: AccountNode[] }
interface Line { key: number; accountId: string; debit: string; credit: string; description: string }

const money = (v: string | number) => formatMoney(v);
const localISO = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

let seq = 1;
const emptyLine = (): Line => ({ key: seq++, accountId: '', debit: '', credit: '', description: '' });

export function ManualEntryModal({
  isOpen,
  onClose,
  onSaved,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSaved?: (entryNumber: string) => void;
}) {
  const [accounts, setAccounts] = useState<{ value: string; label: string }[]>([]);
  const [date, setDate] = useState(localISO(new Date()));
  const [description, setDescription] = useState('');
  const [lines, setLines] = useState<Line[]>([emptyLine(), emptyLine()]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    /* تصفير رسائل الجلسة السابقة + تحميل دليل الحسابات: التنفيذ في ميكروتاسك حتى
       تفضل الكتابة في الحالة خارج مسار الـeffect المتزامن. */
    queueMicrotask(() => {
      setError('');
      setSaved(null);
    });
    fetch('/api/accounting/accounts', { cache: 'no-store' })
      .then((r) => r.json())
      .then((j: { success?: boolean; data?: { roots?: AccountNode[] } | AccountNode[] }) => {
        const roots = Array.isArray(j?.data) ? j.data : j?.data?.roots ?? [];
        const flat: { value: string; label: string }[] = [];
        const walk = (list: AccountNode[]) =>
          list.forEach((a) => {
            if (a.isPostable) flat.push({ value: a.id, label: `${a.code} — ${a.name}` });
            walk(a.children || []);
          });
        walk(roots);
        setAccounts(flat);
      })
      .catch(() => setError('تعذر تحميل الحسابات'));
  }, [isOpen]);

  const totals = useMemo(() => {
    const d = lines.reduce((s, l) => s + Number(l.debit || 0), 0);
    const c = lines.reduce((s, l) => s + Number(l.credit || 0), 0);
    return { d, c, diff: d - c };
  }, [lines]);

  const balanced = Math.abs(totals.diff) < 0.005 && totals.d > 0;
  const filled = lines.filter((l) => l.accountId && (Number(l.debit || 0) > 0 || Number(l.credit || 0) > 0));

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/accounting/journal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date,
          description,
          lines: filled.map((l) => ({
            accountId: l.accountId,
            debit: l.debit || '0',
            credit: l.credit || '0',
            description: l.description || description,
          })),
        }),
      });
      const j = (await res.json()) as { success?: boolean; error?: string; data?: { entryNumber?: string } };
      if (!res.ok || !j?.success) {
        setError(j?.error || 'تعذر حفظ القيد');
      } else {
        const num = j.data?.entryNumber || '';
        setSaved(num);
        onSaved?.(num);
        setLines([emptyLine(), emptyLine()]);
        setDescription('');
      }
    } catch {
      setError('تعذر الاتصال بالخادم');
    }
    setSaving(false);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="قيد يدوي"
      subtitle="مدين = دائن، والحسابات لازم تكون مرحّلة"
      size="xl"
      footer={
        <div className="flex items-center justify-between gap-2">
          <span className={`text-xs font-semibold ${balanced ? 'text-[color:var(--sys-success-text)]' : 'text-[color:var(--sys-danger-text)]'}`}>
            مدين {money(totals.d)} / دائن {money(totals.c)} {balanced ? '— متوازن' : `— الفرق ${money(totals.diff)}`}
          </span>
          <div className="flex items-center gap-2">
            <Button bare type="button" className="rounded-[var(--r-control)] border border-[color:var(--sys-border)] px-4 py-2 text-xs text-[color:var(--sys-text-2)]" onClick={onClose}>
              إغلاق
            </Button>
            <Button type="button" className="rounded-[var(--r-control)] px-4 py-2 text-xs" disabled={!balanced || saving || filled.length < 2} onClick={() => void save()}>
              {saving ? 'جاري الحفظ…' : 'حفظ القيد'}
            </Button>
          </div>
        </div>
      }
    >
      <div className="max-h-[58vh] space-y-3 overflow-y-auto pe-1 text-xs" dir="rtl">
        {error && <div className="rounded-[var(--r-control)] bg-[color:var(--sys-danger-soft)] px-3 py-2 text-[color:var(--sys-danger-text)]">{error}</div>}
        {saved && <div className="rounded-[var(--r-control)] bg-[color:var(--sys-success-soft)] px-3 py-2 text-[color:var(--sys-success-text)]">تم حفظ القيد {saved}</div>}

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[color:var(--sys-text-3)]">التاريخ</span>
          <DateField value={date} onChange={setDate} label="تاريخ القيد" />
        </div>

        <label className="block">
          <span className="mb-1 block text-[color:var(--sys-text-3)]">البيان</span>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="مثال: تسوية مخزون"
            className="h-9 w-full rounded-[var(--r-control)] border border-[color:var(--sys-border)] bg-[color:var(--sys-surface)] px-2 text-xs text-[color:var(--sys-text)]"
          />
        </label>

        <div className="space-y-2">
          {lines.map((l, idx) => (
            <div key={l.key} className="rounded-[var(--r-card)] border border-[color:var(--sys-border)] p-2">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[var(--p-px-11)] font-semibold text-[color:var(--sys-text-3)]">سطر {idx + 1}</span>
                <Button
                  bare
                  type="button"
                  className="h-6 px-1 text-[var(--p-px-11)] text-[color:var(--sys-danger-text)]"
                  onClick={() => setLines((prev) => (prev.length > 2 ? prev.filter((x) => x.key !== l.key) : prev))}
                  aria-label="حذف السطر"
                >
                  حذف
                </Button>
              </div>
              <Select
                options={accounts}
                value={l.accountId}
                valueLabel={accounts.find((a) => a.value === l.accountId)?.label}
                onChange={(v) => setLines((prev) => prev.map((x) => (x.key === l.key ? { ...x, accountId: v } : x)))}
                placeholder="اختر حساب"
              />
              <div className="mt-2 grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="mb-1 block text-[var(--p-px-11)] text-[color:var(--sys-text-3)]">مدين</span>
                  <input
                    value={l.debit}
                    onChange={(e) => {
                      const v = e.target.value;
                      setLines((prev) => prev.map((x) => (x.key === l.key ? { ...x, debit: v, credit: v ? '' : x.credit } : x)));
                    }}
                    placeholder="0.00"
                    className="h-9 w-full rounded-[var(--r-control)] border border-[color:var(--sys-border)] bg-[color:var(--sys-surface)] px-2 text-left font-mono text-xs tabular-nums text-[color:var(--sys-text)]"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[var(--p-px-11)] text-[color:var(--sys-text-3)]">دائن</span>
                  <input
                    value={l.credit}
                    onChange={(e) => {
                      const v = e.target.value;
                      setLines((prev) => prev.map((x) => (x.key === l.key ? { ...x, credit: v, debit: v ? '' : x.debit } : x)));
                    }}
                    placeholder="0.00"
                    className="h-9 w-full rounded-[var(--r-control)] border border-[color:var(--sys-border)] bg-[color:var(--sys-surface)] px-2 text-left font-mono text-xs tabular-nums text-[color:var(--sys-text)]"
                  />
                </label>
              </div>
            </div>
          ))}
          <Button bare type="button" className="rounded-[var(--r-chip)] border border-[color:var(--sys-border)] px-3 py-1 text-[var(--p-px-11)] text-[color:var(--sys-text-2)]" onClick={() => setLines((prev) => [...prev, emptyLine()])}>
            + سطر
          </Button>
        </div>
      </div>
    </Modal>
  );
}

/* ═════════ src/components/sections/OpeningBalancesModal.tsx (مدمج) ═════════ */
/**
 * نافذة الأرصدة الافتتاحية: بتعرض اللي هيترحّل من القاعدة نفسها قبل أي كتابة،
 * وتاخد النقدية/البنك/المحافظ من المستخدم، وبعدين ترحّل قيد واحد.
 */






interface PartyRow { id: string; name: string; balance: string; inGl: string; opening: string }
interface Preview {
  ar: { total: string; rows: PartyRow[] };
  ap: { total: string; rows: PartyRow[] };
  inventory: { products: string; raw: string; packaging: string; total: string };
  alreadyPosted: { id: string; entryNumber: string; entryDate: string } | null;
}

const money__OpeningBalancesModal = (v: string | number) => formatMoney(v);

export function OpeningBalancesModal({
  isOpen,
  onClose,
  onPosted,
}: {
  isOpen: boolean;
  onClose: () => void;
  onPosted?: () => void;
}) {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [cash, setCash] = useState('');
  const [bank, setBank] = useState('');
  const [wallet, setWallet] = useState('');
  const [includeInventory, setIncludeInventory] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    let alive = true;
    /* حالة التحميل والتصفير في ميكروتاسك — لا setState متزامن داخل effect */
    queueMicrotask(() => {
      if (!alive) return;
      setLoading(true);
      setError('');
    });
    fetch('/api/accounting/opening', { cache: 'no-store' })
      .then((r) => r.json())
      .then((j: { success?: boolean; data?: Preview; error?: string }) => {
        if (!alive) return;
        if (j?.success && j.data) setPreview(j.data);
        else setError(j?.error || 'تعذر حساب الأرصدة الافتتاحية');
      })
      .catch(() => alive && setError('تعذر الاتصال بالخادم'))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [isOpen]);

  const post = async () => {
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/accounting/opening', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cash, bank, wallet, includeInventory }),
      });
      const j = (await res.json()) as { success?: boolean; error?: string; data?: { entryNumber?: string } };
      if (!res.ok || !j?.success) {
        setError(j?.error || 'تعذر ترحيل الأرصدة الافتتاحية');
      } else {
        onPosted?.();
        onClose();
      }
    } catch {
      setError('تعذر الاتصال بالخادم');
    }
    setSaving(false);
  };

  const disabled = !!preview?.alreadyPosted;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="الأرصدة الافتتاحية"
      subtitle="قيد واحد يفتح الدفاتر على أرصدة العملاء والموردين الحالية"
      size="xl"
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button bare type="button" className="rounded-[var(--r-control)] border border-[color:var(--sys-border)] px-4 py-2 text-xs text-[color:var(--sys-text-2)]" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="button" className="rounded-[var(--r-control)] px-4 py-2 text-xs" disabled={disabled || saving || loading} onClick={() => void post()}>
            {saving ? 'جاري الترحيل…' : 'ترحيل القيد الافتتاحي'}
          </Button>
        </div>
      }
    >
      <div className="max-h-[58vh] space-y-3 overflow-y-auto pe-1 text-xs" dir="rtl">
        {loading && <div className="text-[color:var(--sys-text-3)]">جاري حساب الأرصدة…</div>}
        {error && <div className="rounded-[var(--r-control)] bg-[color:var(--sys-danger-soft)] px-3 py-2 text-[color:var(--sys-danger-text)]">{error}</div>}

        {preview && (
          <>
            {preview.alreadyPosted && (
              <div className="rounded-[var(--r-control)] bg-[color:var(--sys-warning-soft)] px-3 py-2 text-[color:var(--sys-warning-text)]">
                الأرصدة الافتتاحية اترحّلت قبل كده في القيد {preview.alreadyPosted.entryNumber}. لو محتاج تعديلها، اعكس القيد الأول.
              </div>
            )}

            <div className="rounded-[var(--r-card)] border border-[color:var(--sys-border)]">
              <div className="flex items-center justify-between border-b border-[color:var(--sys-surface-3)] px-3 py-2">
                <span className="text-[color:var(--sys-text-2)]">حساب العملاء (1200) — {preview.ar.rows.length} عميل</span>
                <span className="font-mono tabular-nums text-[color:var(--sys-text)]">{money__OpeningBalancesModal(preview.ar.total)}</span>
              </div>
              <div className="flex items-center justify-between px-3 py-2">
                <span className="text-[color:var(--sys-text-2)]">حساب الموردون (2100) — {preview.ap.rows.length} مورد</span>
                <span className="font-mono tabular-nums text-[color:var(--sys-text)]">{money__OpeningBalancesModal(preview.ap.total)}</span>
              </div>
            </div>

            <label className="flex items-center gap-2 text-[color:var(--sys-text-2)]">
              <Checkbox bare checked={includeInventory} onChange={setIncludeInventory} />
              ترحيل تقدير المخزون: منتجات {money__OpeningBalancesModal(preview.inventory.products)} — خامات {money__OpeningBalancesModal(preview.inventory.raw)} — عبوات {money__OpeningBalancesModal(preview.inventory.packaging)} (إجمالي {money__OpeningBalancesModal(preview.inventory.total)})
            </label>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 [&>*]:min-w-0">
              <label className="block">
                <span className="mb-1 block text-[color:var(--sys-text-3)]">النقدية بالصندوق</span>
                <input
                  value={cash}
                  onChange={(e) => setCash(e.target.value)}
                  placeholder="0.00"
                  className="h-9 w-full rounded-[var(--r-control)] border border-[color:var(--sys-border)] bg-[color:var(--sys-surface)] px-2 text-left font-mono text-xs tabular-nums text-[color:var(--sys-text)]"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[color:var(--sys-text-3)]">البنك</span>
                <input
                  value={bank}
                  onChange={(e) => setBank(e.target.value)}
                  placeholder="0.00"
                  className="h-9 w-full rounded-[var(--r-control)] border border-[color:var(--sys-border)] bg-[color:var(--sys-surface)] px-2 text-left font-mono text-xs tabular-nums text-[color:var(--sys-text)]"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[color:var(--sys-text-3)]">المحافظ الإلكترونية</span>
                <input
                  value={wallet}
                  onChange={(e) => setWallet(e.target.value)}
                  placeholder="0.00"
                  className="h-9 w-full rounded-[var(--r-control)] border border-[color:var(--sys-border)] bg-[color:var(--sys-surface)] px-2 text-left font-mono text-xs tabular-nums text-[color:var(--sys-text)]"
                />
              </label>
            </div>

            <p className="text-[var(--p-px-11)] leading-5 text-[color:var(--sys-text-3)]">
              الفرق بيقفل على حساب 3900 «أرصدة افتتاحية». اللي اترحّل بالفعل في الدفتر لنفس الطرف مش بيتكرر،
              فحساب 1200 و2100 بيطلعوا مطابقين لكشوف الحساب بعد الترحيل.
            </p>
          </>
        )}
      </div>
    </Modal>
  );
}

/* ═════════ src/components/sections/RawMaterialsTabs.tsx (مدمج) ═════════ */
/**
 * المواد الخام + أسعار الخامات في صفحة واحدة بتابين.
 * الدمج دمج مش حذف: كل تاب بيرندر الشاشة الأصلية بكل أعمدةها وإجراءاتها،
 * والمسار القديم /raw-materials/prices فاضل شغال ويفتح تاب الأسعار.
 */







export type RawMaterialsTab = 'materials' | 'prices';

export function RawMaterialsTabs({
  sectionId,
  initialTab = 'materials',
}: {
  sectionId?: SectionId;
  initialTab?: RawMaterialsTab;
}) {
  const [tab, setTab] = useState<RawMaterialsTab>(initialTab);
  const tabs: Array<{ key: RawMaterialsTab; label: string; icon: React.ReactNode }> = [
    { key: 'materials', label: 'المواد الخام', icon: <FlaskConical size={18} /> },
    { key: 'prices', label: 'أسعار الخامات', icon: <Layers size={18} /> },
  ];
  return (
    <div data-section="raw-materials" style={moduleCssVars('raw-materials')}>
      <PageTabs tabs={tabs} active={tab} onChange={(k) => setTab(k as RawMaterialsTab)} ariaLabel="المواد الخام وأسعارها" />
      {tab === 'materials' ? <RawMaterialsView sectionId={sectionId} /> : <RawMaterialPricesListView sectionId={sectionId} />}
    </div>
  );
}

/* ═════════ src/components/sections/SalesInvoicesTabs.tsx (مدمج) ═════════ */
/**
 * صفحة واحدة للفواتير والمبيعات بتابين.
 *
 * الدمج دمج مش حذف: كل تاب بيرندر الشاشة الأصلية زي ما هي
 * (نفس الأعمدة ونفس الفلاتر ونفس الإجراءات)، فمفيش وظيفة بتضيع.
 * المسارين /sales و /invoices فاضلين شغالين وكل واحد بيفتح تابّه.
 */









export type SalesInvoicesTab = 'invoices' | 'sales' | 'price-lists' | 'eta';

export function SalesInvoicesTabs({
  sectionId,
  initialTab = 'invoices',
}: {
  sectionId?: SectionId;
  initialTab?: SalesInvoicesTab;
}) {
  const [tab, setTab] = useState<SalesInvoicesTab>(initialTab);
  const tabs: Array<{ key: SalesInvoicesTab; label: string; icon: React.ReactNode }> = [
    { key: 'invoices', label: 'الفواتير', icon: <FileText size={18} /> },
    { key: 'sales', label: 'المبيعات', icon: <ShoppingCart size={18} /> },
    { key: 'price-lists', label: 'قوائم الأسعار', icon: <Tags size={18} /> },
    { key: 'eta', label: 'الفاتورة الإلكترونية', icon: <FileCheck2 size={18} /> },
  ];

  return (
    <div>
      <PageTabs tabs={tabs} active={tab} onChange={(k) => setTab(k as SalesInvoicesTab)} ariaLabel="الفواتير والمبيعات" />
      {tab === 'invoices' ? (
        <InvoicesView sectionId={sectionId} />
      ) : tab === 'sales' ? (
        <SalesView sectionId={sectionId} />
      ) : tab === 'price-lists' ? (
        <PriceListsView sectionId={sectionId} />
      ) : (
        <EtaDocumentsView sectionId={sectionId} />
      )}
    </div>
  );
}

/* ═════════ src/components/sections/pos/PosProductMedia.tsx (مدمج) ═════════ */
/** Real product image, shared by the catalog and cart. No invented photos. */
export function PosProductMedia({ product, compact = false }: { product: PosProduct; compact?: boolean }) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const image = product.images?.find((source) => source.trim().length > 0);
  const hasImage = image && image !== failedSource;
  return (
    <span className={`posv-product-media${compact ? ' is-compact' : ''}`}>
      {hasImage ? <Img src={image} alt={getLocalizedName(product.name)} loading="lazy" onError={() => setFailedSource(image)} /> : <>
        <span className="posv-product-fallback" aria-hidden="true">{product.emoji || <Package size={compact ? 24 : 46} strokeWidth={1.5} />}</span>
        {!compact && <span className="posv-missing-photo">لا توجد صورة للمنتج</span>}
      </>}
    </span>
  );
}
