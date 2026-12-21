'use client';
import { Field } from '@/design/system';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { formatNumber } from '@/lib/display-format';
import {
  History,
  Search,
  Archive,
  HardDrive,
  ListTree,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  RotateCcw,
  ShieldCheck,
  Database,
  Eye,
  X,
  Plus,
  FilePen,
  FileMinus2,
  FileSymlink,
  GitCommitHorizontal,
  FlaskConical,
  ChevronDown,
} from 'lucide-react';
import { formatDateTime } from '@/lib/display-format';
import { moduleCssVars } from '@/config/sections';
import Select from '@/design/primitives/field/Select';
import { TextField } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import { useFocusTrap } from '@/design/primitives/overlay/useFocusTrap';
import { Table, THead, TBody, TR, TH, TD } from '@/design/primitives/Table';
import { getCsrfToken } from '@/lib/client-csrf';
import { CardShell } from '@/design/primitives/Card';

type LogEntry = {
  ts: string;
  op?: string;
  path?: string;
  shaBefore?: string | null;
  shaAfter?: string | null;
  task?: string | null;
  commit?: string | null;
  testStatus?: string;
  bytesBefore?: number | null;
  bytesAfter?: number | null;
  sizeDelta?: number | null;
  id?: string;
};

type SnapshotEntry = { id: string; createdAt: string; branch: string | null; commit: string | null; files: number; dir: string };
type Stats = { blobs: number; blobBytes: number; logBytes: number; logLines: number; root: string };

type DeltaFile = {
  path: string;
  label: string | null;
  area: string;
  bytes: number;
  bytesBefore: number | null;
  mtime: string | null;
  mtimeNote?: 'changed-after-snapshot' | 'missing' | null;
  gitStatus: 'matches' | 'differs' | 'untracked' | 'in-tree-deleted' | 'unknown';
  otherPath?: string;
};

type Analysis = {
  id: string;
  createdAt: string | null;
  branch: string | null;
  commit: string | null;
  task: string | null;
  filesCount: number;
  totalBytes: number;
  previous: { id: string; createdAt: string | null; files: number } | null;
  isFirst: boolean;
  delta: {
    added: DeltaFile[];
    modified: DeltaFile[];
    deleted: DeltaFile[];
    renamed: DeltaFile[];
    counts: { added: number; modified: number; deleted: number; renamed: number; changed: number };
    bytesAdded: number;
    bytesRemoved: number;
    lastKnownModified: string | null;
  } | null;
  lastKnownModified: string | null;
  git: {
    commit: string | null;
    commitInfo: { sha: string; short: string; subject: string; author: string; date: string } | null;
    shallow: boolean;
    comparable: boolean;
    matches: number | null;
    differs: string[];
    differsTotal: number | null;
    untracked: string[];
    untrackedTotal: number | null;
  };
  test: { status: 'passed' | 'failed' | 'unknown'; detail: string };
  summary: string[];
  reason: string;
};

const OP_LABELS: Record<string, string> = {
  create: 'إنشاء',
  modify: 'تعديل',
  delete: 'حذف',
  rename: 'إعادة تسمية',
  test: 'اختبار',
  skip: 'تخطي',
};

const TEST_STATUS: Record<string, string> = {
  unverified: 'غير مفحوص',
  passed: 'ناجح',
  failed: 'فشل',
};

function formatBytes(n: number) {
  if (!Number.isFinite(n)) return '—';
  if (n < 1024) return n + ' B';
  const units = ['KB', 'MB', 'GB', 'TB'];
  let v = n / 1024, i = 0;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return formatNumber(v, v >= 100 ? 0 : 1) + ' ' + units[i];
}

/** تاريخ ووقت بالعربية الكاملة (اسم اليوم والشهر بالعربي). */
const arFullFmt = new Intl.DateTimeFormat('ar', {
  weekday: 'long',
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});
const arShortFmt = new Intl.DateTimeFormat('ar', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

function formatDateTimeAr(value: string | null | undefined, full = false): string {
  if (!value) return 'غير معروف';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return 'غير معروف';
  try {
    return (full ? arFullFmt : arShortFmt).format(d);
  } catch {
    return formatDateTime(d);
  }
}

type GitChipKind = 'matches' | 'differs' | 'untracked' | 'in-tree-deleted' | 'unknown';

const GIT_CHIP: Record<GitChipKind, { text: string; bg: string; fg: string }> = {
  matches: { text: 'يطابق الالتزام', bg: 'var(--bhv-green-100)', fg: 'var(--bhv-c-166534)' },
  differs: { text: 'يختلف عن الالتزام', bg: 'var(--bhv-amber-100)', fg: 'var(--bhv-amber-800)' },
  untracked: { text: 'غير متعقب في Git', bg: 'var(--bhv-slate-100)', fg: 'var(--bhv-slate-600)' },
  'in-tree-deleted': { text: 'محذوفة — كانت موجودة في الالتزام', bg: 'var(--bhv-red-100)', fg: 'var(--bhv-red-800)' },
  unknown: { text: 'غير متاح', bg: 'var(--bhv-slate-100)', fg: 'var(--bhv-slate-600)' },
};

function GitChip({ kind }: { kind: GitChipKind }) {
  const c = GIT_CHIP[kind] || GIT_CHIP.unknown;
  return (
    <span className="badge whitespace-nowrap bh-auto-1" style={{ ['--bh-dyn-1' as string]: c.bg, ['--bh-dyn-2' as string]: c.fg }}>{c.text}</span>
  );
}

function TestChip({ status, detail }: { status: Analysis['test']['status']; detail?: string }) {
  const map = {
    passed: { text: 'الاختبار: ناجح', bg: 'var(--bhv-green-100)', fg: 'var(--bhv-c-166534)', Icon: CheckCircle2 },
    failed: { text: 'الاختبار: فشل', bg: 'var(--bhv-red-100)', fg: 'var(--bhv-red-800)', Icon: XCircle },
    unknown: { text: 'غير مختبر', bg: 'var(--bhv-amber-100)', fg: 'var(--bhv-amber-800)', Icon: FlaskConical },
  } as const;
  const c = map[status] || map.unknown;
  return (
    <span className="badge inline-flex items-center gap-1 whitespace-nowrap bh-auto-1" title={detail || ''} style={{ ['--bh-dyn-1' as string]: c.bg, ['--bh-dyn-2' as string]: c.fg }}>
      <c.Icon size={12} />
      {c.text}
    </span>
  );
}

function CommitChip({ analysis }: { analysis: Analysis }) {
  const { commitInfo, commit } = analysis.git;
  if (!commit) {
    return <span className="badge whitespace-nowrap bh-auto-2" style={{ ['--bh-dyn-3' as string]: 'var(--bhv-slate-100)', ['--bh-dyn-4' as string]: 'var(--bhv-slate-600)' }}>تعديل غير موصوف</span>;
  }
  if (commitInfo) {
    return (
      <span className="badge inline-flex items-center gap-1 whitespace-nowrap bh-auto-3"  title={commitInfo.subject} style={{ ['--bh-dyn-5' as string]: 'var(--bhv-green-100)', ['--bh-dyn-6' as string]: 'var(--bhv-c-166534)' }}>
        <GitCommitHorizontal size={12} />
        مرتبط بالالتزام {commitInfo.short}
      </span>
    );
  }
  return (
    <span className="badge whitespace-nowrap bh-auto-4"  title="الالتزام المرتبط غير موجود في المستودع المحلي — تعذر التحقق" style={{ ['--bh-dyn-7' as string]: 'var(--bhv-amber-100)', ['--bh-dyn-8' as string]: 'var(--bhv-amber-800)' }}>
      الالتزام {commit.slice(0, 8)} غير موجود محليًا
    </span>
  );
}

export default function BackupHistoryView() {
  const [rows, setRows] = useState<LogEntry[]>([]);
  const [snapshots, setSnapshots] = useState<SnapshotEntry[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [op, setOp] = useState('');
  const [pathQ, setPathQ] = useState('');
  const [restoreResult, setRestoreResult] = useState<{ written: string[]; failed: { path: string; error: string }[]; safety: string } | null>(null);
  const [confirm, setConfirm] = useState<SnapshotEntry | null>(null);

  // تحليلات ضحلة (سريعة) للبطاقات — تُجلب مرة واحدة وتُخزّن محليًا لأن اللقطات غير متغيرة
  const analysisCache = useRef(new Map<string, Analysis>());
  const [analyses, setAnalyses] = useState<Record<string, { status: 'loading' | 'ok' | 'error'; data?: Analysis; error?: string }>>({});

  // نافذة التفاصيل (عميقة — تشمل مقارنة شجرة Git)
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const detailsDialogRef = useRef<HTMLDivElement>(null);
  /* التركيز/Escape/الاستعادة من المصدر المشترك — لا مستمع يدوي هنا. */
  useFocusTrap(Boolean(detailsId), detailsDialogRef, () => setDetailsId(null));
  const [deep, setDeep] = useState<Record<string, Analysis | 'loading' | 'error'>>({});
  const [deltaTab, setDeltaTab] = useState<'all' | 'added' | 'modified' | 'deleted' | 'renamed'>('all');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (pathQ.trim()) params.set('path', pathQ.trim());
      params.set('limit', '200');
      const [logRes, snapRes, statsRes] = await Promise.all([
        fetch(`/api/backups/log?${params.toString()}`, { cache: 'no-store' }),
        fetch('/api/backups/snapshots?kind=snapshots&limit=30', { cache: 'no-store' }),
        fetch('/api/backups/stats', { cache: 'no-store' }),
      ]);
      const logJson = await logRes.json();
      const snapJson = await snapRes.json();
      const statsJson = await statsRes.json();
      if (!logRes.ok || !logJson?.success) throw new Error(logJson?.error || 'تعذر قراءة السجل');
      setRows(Array.isArray(logJson.entries) ? logJson.entries : []);
      const snaps: SnapshotEntry[] = snapJson?.success && Array.isArray(snapJson.entries) ? snapJson.entries : [];
      setSnapshots(snaps);
      if (statsJson?.success) setStats(statsJson.stats);
      // أجلب التحليلات الضحلة (سريعة ~100ms) للبطاقات — بحد أقصى طلبين بالتوازي
      const queue = snaps.map((s) => s.id).filter((id) => !analysisCache.current.has(id) && analyses[id]?.status !== 'loading');
      if (queue.length) {
        const next: Record<string, { status: 'loading' | 'ok' | 'error'; data?: Analysis; error?: string }> = {};
        for (const id of queue) next[id] = { status: 'loading' };
        setAnalyses((prev) => ({ ...prev, ...next }));
        const run = async (id: string) => {
          try {
            const res = await fetch(`/api/backups/analysis?id=${encodeURIComponent(id)}`, { cache: 'no-store' });
            const json = await res.json().catch(() => null);
            if (!res.ok || !json?.success || !json?.analysis) throw new Error(json?.error || 'تعذر تحليل النسخة');
            analysisCache.current.set(id, json.analysis as Analysis);
            setAnalyses((prev) => ({ ...prev, [id]: { status: 'ok', data: json.analysis as Analysis } }));
          } catch (e) {
            setAnalyses((prev) => ({ ...prev, [id]: { status: 'error', error: e instanceof Error ? e.message : 'تعذر التحليل' } }));
          }
        };
        const POOL = 2;
        const pool = Array.from({ length: POOL }, async () => {
          while (queue.length) {
            const id = queue.shift();
            if (id) await run(id);
          }
        });
        await Promise.all(pool);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'تعذر قراءة السجلات');
      setRows([]);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathQ]);

  useEffect(() => { void load(); }, [load]);

  // أغلق النافذة بمفتاح Escape
  useEffect(() => {
    if (!detailsId) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setDetailsId(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [detailsId]);

  // اجلب التحليل العميق عند فتح التفاصيل
  useEffect(() => {
    if (!detailsId) return;
    if (deep[detailsId]) return;
    setDeep((prev) => ({ ...prev, [detailsId]: 'loading' }));
    (async () => {
      try {
        const res = await fetch(`/api/backups/analysis?id=${encodeURIComponent(detailsId)}&deep=1`, { cache: 'no-store' });
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.success || !json?.analysis) throw new Error(json?.error || 'تعذر تحليل النسخة');
        setDeep((prev) => ({ ...prev, [detailsId]: json.analysis as Analysis }));
      } catch {
        setDeep((prev) => ({ ...prev, [detailsId]: 'error' }));
      }
    })();
  }, [detailsId, deep]);

  const filtered = useMemo(() => {
    if (!op) return rows;
    return rows.filter((r) => String(r.op || '').toLowerCase() === op);
  }, [rows, op]);

  const onRestore = useCallback(async (snap: SnapshotEntry) => {
    setBusy(true);
    setRestoreResult(null);
    try {
      const csrf = await getCsrfToken();
      if (!csrf) {
        setRestoreResult({ written: [], failed: [{ path: '(csrf)', error: 'تعذر استرجاع رمز التحقق — تحقق من تسجيل الدخول بصلاحية admin' }], safety: '' });
        return;
      }
      const res = await fetch('/api/backups/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': String(csrf) },
        body: JSON.stringify({ snapshotId: snap.id, tag: 'ui-restore' }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setRestoreResult({ written: [], failed: [{ path: '(request)', error: json?.error || 'restore failed' }], safety: json?.safety || '' });
      } else {
        setRestoreResult({ written: json.written || [], failed: json.failed || [], safety: json.safety || '' });
      }
    } catch (e) {
      setRestoreResult({ written: [], failed: [{ path: '(request)', error: e instanceof Error ? e.message : 'restore failed' }], safety: '' });
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  }, []);

  const opOptions = Object.entries(OP_LABELS).map(([value, label]) => ({ value, label }));

  const deepData: Analysis | null = detailsId && deep[detailsId] && typeof deep[detailsId] === 'object' ? (deep[detailsId] as Analysis) : null;
  const shallowData: Analysis | null = detailsId ? analyses[detailsId]?.data ?? null : null;
  const viewData: Analysis | null = deepData ?? shallowData; // العرض العميق إن وُجد، وإلا الضحل

  const deltaLists = viewData?.delta
    ? ([
        ['all', 'الكل', [...viewData.delta.renamed, ...viewData.delta.modified, ...viewData.delta.added, ...viewData.delta.deleted]],
        ['added', `أُضيفت (${viewData.delta.counts.added})`, viewData.delta.added],
        ['modified', `عُدّلت (${viewData.delta.counts.modified})`, viewData.delta.modified],
        ['deleted', `حُذفت (${viewData.delta.counts.deleted})`, viewData.delta.deleted],
        ['renamed', `أُعيدت تسميتها (${viewData.delta.counts.renamed})`, viewData.delta.renamed],
      ] as const)
    : [];
  const activeList: DeltaFile[] = deltaLists.length
    ? (deltaLists.find(([k]) => k === deltaTab)?.[2] as DeltaFile[]) || []
    : [];

  return (
    <div data-section="settings" className="form-tinted" style={moduleCssVars('settings')}>
      <CardShell className="bh-auto-5">
      <div className="card-header form-card-head flex items-center justify-between gap-4">
        <div className="form-card-head-text flex items-center gap-3 min-w-0">
          <div className="form-card-head-icon"><Archive size={20} strokeWidth={2.3} className="text-[color:var(--sys-surface)]" /></div>
          <div className="min-w-0">
            <h2 className="form-card-head-title break-words leading-snug">سجل التعديلات والنسخ الاحتياطية</h2>
            <p className="form-card-head-sub break-words leading-relaxed">مساحة التخزين والسجل ونقاط الاستعادة</p>
          </div>
        </div>
      </div>

      <div className="card-body space-y-5">
        {/* ── Storage health ─────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="dsr-control border border-[var(--border)] p-4 bh-auto-6" style={{ ['--bh-dyn-9' as string]: 'var(--surface)' }}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--text-primary)]">المحتوى المخزن</span>
              <HardDrive size={18} className="text-[var(--text-secondary)]" />
            </div>
            <p className="text-2xl font-black mt-2">{stats ? formatBytes(stats.blobBytes) : '—'}</p>
            <p className="text-xs text-[var(--text-primary)] mt-1">{stats ? `${stats.blobs} ملف blob` : '—'}</p>
          </div>
          <div className="dsr-control border border-[var(--border)] p-4 bh-auto-6" style={{ ['--bh-dyn-9' as string]: 'var(--surface)' }}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--text-primary)]">أسطر السجل</span>
              <ListTree size={18} className="text-[var(--text-secondary)]" />
            </div>
            <p className="text-2xl font-black mt-2">{stats ? formatBytes(stats.logBytes) : '—'}</p>
            <p className="text-xs text-[var(--text-primary)] mt-1">{stats ? `${stats.logLines} تعديل مسجل` : '—'}</p>
          </div>
          <div className="dsr-control border border-[var(--border)] p-4 bh-auto-6" style={{ ['--bh-dyn-9' as string]: 'var(--surface)' }}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--text-primary)]">الميزانية المستهدفة</span>
              <Database size={18} className="text-[var(--text-secondary)]" />
            </div>
            <p className="text-2xl font-black mt-2">500 MB</p>
            <p className="text-xs text-[var(--text-primary)] mt-1">سقف قابل للتعديل</p>
          </div>
          <div className="dsr-control border border-[var(--border)] p-4 bh-auto-6" style={{ ['--bh-dyn-9' as string]: 'var(--surface)' }}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--text-primary)]">سلامة الاسترجاع</span>
              <ShieldCheck size={18} className="text-[var(--text-secondary)]" />
            </div>
            <p className="text-2xl font-black mt-2">محفوظة</p>
            <p className="text-xs text-[var(--text-primary)] mt-1">نسخة حماية قبل كل استرجاع</p>
          </div>
        </div>

        <div className="form-grid-2">
          <Field label="نوع العملية">
            <Select value={op} onChange={setOp} options={[{ value: '', label: 'الكل' }, ...opOptions]} placeholder="الكل" />
          </Field>
          <Field label="ابحث بمسار الملف" className="sm:col-span-2">
            <div className="flex items-center gap-2 input bh-auto-7" >
              <Search size={16} className="ms-2 text-[var(--text-secondary)]" />
              <TextField plain type="text" value={pathQ} onChange={setPathQ} placeholder="مثال: src/app/globals.css" className="flex-1 border-none bg-transparent outline-none p-2 text-sm" />
            </div>
          </Field>
        </div>

        {loading && (
          <p className="text-sm text-[var(--text-primary)] py-6 text-center">جاري تحميل السجل…</p>
        )}
        {!loading && error && (
          <div className="text-center py-8">
            <AlertTriangle size={32} className="mx-auto text-[var(--bhv-red-600)] mb-3" />
            <p className="text-sm font-bold bh-auto-8" style={{ ['--bh-dyn-10' as string]: 'var(--danger, var(--bhv-red-600))' }}>{error}</p>
          </div>
        )}
        {!loading && !error && filtered.length === 0 && (
          <div className="text-center py-8">
            <History size={32} className="mx-auto text-[var(--text-secondary)] mb-3" />
            <p className="text-sm text-[var(--text-primary)]">لا توجد تعديلات مطابقة.</p>
          </div>
        )}

        {!loading && !error && filtered.length > 0 && (
          <div className="overflow-x-auto">
            <Table className="data-table w-full text-sm">
              <THead>
                <TR>
                  <TH>التاريخ</TH>
                  <TH>العملية</TH>
                  <TH>المسار</TH>
                  <TH>حجم الفارق</TH>
                  <TH>الالتزام</TH>
                  <TH>الاختبار</TH>
                </TR>
              </THead>
              <TBody>
                {filtered.map((r) => {
                  const ts = r.ts ? formatDateTime(r.ts) : '—';
                  const delta = typeof r.sizeDelta === 'number' ? r.sizeDelta : null;
                  const opLabel = OP_LABELS[String(r.op || '')] || String(r.op || '');
                  const status = TEST_STATUS[String(r.testStatus || '')] || String(r.testStatus || '');
                  return (
                    <TR key={r.id || r.ts + (r.path ?? '')} className="hover:bg-[var(--surface)]">
                      <TD className="whitespace-nowrap">{ts}</TD>
                      <TD><span className="badge">{opLabel}</span></TD>
                      <TD className="max-w-[var(--p-px-360)] break-all" title={r.path}><code dir="ltr">{r.path}</code></TD>
                      <TD dir="ltr">{typeof delta === 'number' ? (delta >= 0 ? '+' : '') + formatBytes(Math.abs(delta)) : '—'}</TD>
                      <TD className="text-xs" dir="ltr">{r.commit ? String(r.commit).slice(0, 8) : '—'}</TD>
                      <TD>
                        <span className="badge bh-auto-9" style={{ ['--bh-dyn-11' as string]: r.testStatus === 'passed' ? 'var(--bhv-green-100)' : r.testStatus === 'failed' ? 'var(--bhv-red-100)' : 'var(--bhv-amber-100)', ['--bh-dyn-12' as string]: r.testStatus === 'passed' ? 'var(--bhv-c-166534)' : r.testStatus === 'failed' ? 'var(--bhv-red-800)' : 'var(--bhv-amber-800)' }}>{status}</span>
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          </div>
        )}

        {/* ── Snapshots / Restore ───────────────────────────── */}
        <div className="dsr-control border border-[var(--border)] p-4 bh-auto-6" style={{ ['--bh-dyn-9' as string]: 'var(--surface)' }}>
          <h3 className="text-sm font-black flex items-center justify-center gap-2 mb-1 text-center">
            <RotateCcw size={16} />
            نقاط الاستعادة والاسترجاع
          </h3>
          <p className="text-xs font-bold text-[var(--text-primary)] mb-3">
            وقت حفظ النسخة ليس بالضرورة وقت آخر تعديل — التحليل يقارن محتوى كل نسخة بما قبلها ويعرض ما تغيّر تحديدًا.
          </p>

          {restoreResult && (
            <div className="mb-3 rounded border p-3 text-xs bh-auto-10" style={{ ['--bh-dyn-13' as string]: restoreResult.failed.length === 0 ? 'var(--bhv-c-ecfdf5)' : 'var(--bhv-red-50)', ['--bh-dyn-14' as string]: restoreResult.failed.length === 0 ? 'var(--bhv-green-200)' : 'var(--bhv-red-200)' }}>
              <p className="font-bold flex items-center gap-2">
                {restoreResult.failed.length === 0 ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                {restoreResult.failed.length === 0 ? 'اكتمل الاسترجاع' : 'فشل الاسترجاع جزئياً'}
              </p>
              <p className="mt-1">عدد الملفات: {restoreResult.written.length}</p>
              {restoreResult.safety && <p dir="ltr" className="break-all mt-1">نسخة حماية: {restoreResult.safety}</p>}
              {restoreResult.failed.length > 0 && (
                <ul className="mt-1 list-disc pr-5">
                  {restoreResult.failed.map((f) => (
                    <li key={f.path}><code dir="ltr">{f.path}</code>: {f.error}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {snapshots.length === 0 ? (
            <p className="text-sm text-[var(--text-primary)]">لا توجد نقاط استعادة بعد. شغّل <code>npm run backup:watch</code> أولًا أو نفذ <code>node scripts/backup-link-commit.mjs</code> بعد أول commit.</p>
          ) : (
            <ul className="space-y-2">
              {snapshots.map((s) => {
                const a = analyses[s.id];
                const data = a?.status === 'ok' ? a.data ?? null : null;
                const counts = data?.delta?.counts ?? null;
                const lastKnown = data?.lastKnownModified ?? null;
                return (
                  <li key={s.id} className="border border-[var(--border)] dsr-chip p-4 bg-[var(--surface)]">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-bold break-all" dir="ltr" title={s.id}>{s.id}</p>
                          {data?.git ? <CommitChip analysis={data} /> : <span className="badge bh-auto-2" style={{ ['--bh-dyn-3' as string]: 'var(--bhv-slate-100)', ['--bh-dyn-4' as string]: 'var(--bhv-slate-600)' }}>جاري التحليل…</span>}
                          {data?.test && <TestChip status={data.test.status} detail={data.test.detail} />}
                        </div>
                        <p className="text-xs text-[var(--text-primary)]">
                          <span className="font-bold text-[var(--text-primary)]">حُفظت في:</span> {formatDateTimeAr(s.createdAt)}
                          {' · '}الفرع: {s.branch || 'غير معروف'}
                          {' · '}{s.files} ملف
                          {data ? ` · الحجم: ${formatBytes(data.totalBytes)}` : ''}
                        </p>
                        <p className="text-xs text-[var(--text-primary)]">
                          <span className="font-bold text-[var(--text-primary)]">آخر تعديل معروف:</span>{' '}
                          {a?.status === 'loading'
                            ? 'جاري التحليل…'
                            : lastKnown
                              ? formatDateTimeAr(lastKnown)
                              : 'غير معروف'}
                          {data && !data.isFirst && <span className="text-[var(--text-secondary)]"> (للمقارنة مع النسخة السابقة)</span>}
                        </p>
                        {data && !data.isFirst && counts && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            <span className="text-xs font-bold text-[var(--text-primary)]">التغييرات منذ السابقة:</span>
                            <span className="badge bh-auto-11" style={{ ['--bh-dyn-15' as string]: 'var(--bhv-c-ecfdf5)', ['--bh-dyn-6' as string]: 'var(--bhv-c-166534)' }}><Plus size={11} className="inline" /> {counts.added} أُضيفت</span>
                            <span className="badge bh-auto-12" style={{ ['--bh-dyn-16' as string]: 'var(--bhv-blue-50)', ['--bh-dyn-17' as string]: 'var(--bhv-blue-700)' }}><FilePen size={11} className="inline" /> {counts.modified} عُدّلت</span>
                            <span className="badge bh-auto-13" style={{ ['--bh-dyn-18' as string]: 'var(--bhv-red-50)', ['--bh-dyn-19' as string]: 'var(--bhv-red-700)' }}><FileMinus2 size={11} className="inline" /> {counts.deleted} حُذفت</span>
                            <span className="badge bh-auto-14" style={{ ['--bh-dyn-20' as string]: 'var(--bhv-violet-50)', ['--bh-dyn-21' as string]: 'var(--bhv-violet-700)' }}><FileSymlink size={11} className="inline" /> {counts.renamed} أُعيدت تسميتها</span>
                            <span className="text-xs text-[var(--text-secondary)]">({counts.changed} ملفًا إجمالًا)</span>
                          </div>
                        )}
                        {data?.isFirst && (
                          <p className="text-xs text-[var(--text-secondary)]">هذه أول نقطة استعادة — لا توجد نسخة سابقة للمقارنة.</p>
                        )}
                        <p className="text-xs text-[var(--text-secondary)]">{data ? data.reason : '—'}</p>
                        {a?.status === 'error' && (
                          <p className="text-xs bh-auto-15" style={{ ['--bh-dyn-22' as string]: 'var(--danger,var(--bhv-red-600))' }}>تعذر التحليل: {a.error}</p>
                        )}
                      </div>
                      <div className="flex flex-col gap-1.5 shrink-0">
                        <Button variant="secondary" bare type="button" onClick={() => setDetailsId(s.id)} title="تفاصيل النسخة ومقارنتها بالسابقة">
                          <Eye size={14} />
                          تفاصيل
                        </Button>
                        <Button variant="secondary" bare type="button" onClick={() => setConfirm(s)} disabled={busy}>
                          <RotateCcw size={14} />
                          استرجاع
                        </Button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Inline confirmation */}
          {confirm && (
            <div className="mt-3 rounded border border-[var(--bhv-amber-200)] bg-[var(--bhv-amber-50)] p-3 text-xs">
              <p className="font-bold flex items-center gap-2"><AlertTriangle size={16} />تأكيد الاسترجاع</p>
              <p className="mt-1">سيتم إنشاء نسخة حماية (safety snapshot) قبل الكتابة فوق أي ملف. ستستبدل هذه العملية محتوى الملفات بمحتوى اللقطة المحددة.</p>
              <p className="mt-1"><strong>اللقطة:</strong> <code dir="ltr">{confirm.id}</code></p>
              <div className="mt-2 flex gap-2">
                <Button variant="primary" bare type="button" disabled={busy} onClick={() => void onRestore(confirm)}>
                  {busy ? 'جاري الاسترجاع…' : 'تأكيد الاسترجاع'}
                </Button>
                <Button variant="ghost" bare type="button" disabled={busy} onClick={() => setConfirm(null)}>إلغاء</Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── نافذة تفاصيل النسخة ─────────────────────────────── */}
      {detailsId && (
        <div
 className="fixed inset-0 z-50 flex items-start justify-center p-4 sm:p-6 overflow-y-auto bh-auto-16"
          
          ref={detailsDialogRef}
          role="dialog"
          aria-modal="true"
          aria-label="تفاصيل النسخة الاحتياطية"
          onClick={() => setDetailsId(null)}
 style={{ ['--bh-dyn-23' as string]: 'var(--bhv-slate-900-45)' }}>
          <CardShell className="w-full max-w-4xl my-4" onClick={(e) => e.stopPropagation()}
          >
            <div className="card-header grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <span aria-hidden="true" />
              <h3 className="text-base font-black flex items-center justify-center gap-2 min-w-0 text-center">
                <Archive size={18} className="shrink-0" />
                <span className="break-all" dir="ltr">{detailsId}</span>
              </h3>
              <Button variant="ghost" bare type="button" className="justify-self-end" onClick={() => setDetailsId(null)} ariaLabel="إغلاق">
                <X size={18} />
              </Button>
            </div>
            <div className="card-body space-y-4 text-sm">
              {!viewData && (
                <p className="text-sm text-[var(--text-primary)] py-6 text-center">جاري تحليل النسخة…</p>
              )}

              {viewData && (
                <>
                  {/* البيانات الأساسية */}
                  <section className="dsr-control border border-[var(--border)] p-3">
                    <h4 className="text-xs font-black text-[var(--text-primary)] mb-2 flex items-center gap-1"><ChevronDown size={12} />البيانات الأساسية</h4>
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs">
                      <div className="flex justify-between gap-3 border-b border-[var(--border)] pb-1"><dt className="text-[var(--text-primary)]">حُفظت في</dt><dd className="font-bold">{formatDateTimeAr(viewData.createdAt, true)}</dd></div>
                      <div className="flex justify-between gap-3 border-b border-[var(--border)] pb-1"><dt className="text-[var(--text-primary)]">الفرع</dt><dd className="font-bold" dir="ltr">{viewData.branch || 'غير معروف'}</dd></div>
                      <div className="flex justify-between gap-3 border-b border-[var(--border)] pb-1"><dt className="text-[var(--text-primary)]">عدد الملفات</dt><dd className="font-bold">{viewData.filesCount}</dd></div>
                      <div className="flex justify-between gap-3 border-b border-[var(--border)] pb-1"><dt className="text-[var(--text-primary)]">الحجم الإجمالي</dt><dd className="font-bold">{formatBytes(viewData.totalBytes)}</dd></div>
                      <div className="flex justify-between gap-3 border-b border-[var(--border)] pb-1"><dt className="text-[var(--text-primary)]">نوع العملية</dt><dd className="font-bold">{viewData.task || 'غير معروف'}</dd></div>
                      <div className="flex justify-between gap-3 border-b border-[var(--border)] pb-1">
                        <dt className="text-[var(--text-primary)]">آخر تعديل معروف</dt>
                        <dd className="font-bold">{viewData.lastKnownModified ? formatDateTimeAr(viewData.lastKnownModified, true) : 'غير معروف'}</dd>
                      </div>
                    </dl>
                    {viewData.isFirst && (
                      <p className="mt-2 text-xs text-[var(--text-secondary)]">هذه أول نقطة استعادة مسجلة — لا توجد نسخة سابقة للمقارنة أو حساب «آخر تعديل».</p>
                    )}
                    {!viewData.isFirst && (
                      <p className="mt-2 text-xs text-[var(--text-secondary)]">أوقات تعديل الملفات تُقرأ من نظام الملفات الآن وتقتصر على الملفات التي يطابق محتواها الحالي محتوى اللقطة — أما ما تغيّر بعد الحفظ فيظهر «غير معروف».</p>
                    )}
                  </section>

                  {/* الالتزام المرتبط (Git) */}
                  <section className="dsr-control border border-[var(--border)] p-3">
                    <h4 className="text-xs font-black text-[var(--text-primary)] mb-2 flex items-center gap-1"><GitCommitHorizontal size={12} />الارتباط بـ Git</h4>
                    {viewData.git.commit ? (
                      <div className="space-y-1.5 text-xs">
                        <p className="flex flex-wrap items-center gap-2">
                          <CommitChip analysis={viewData} />
                          {viewData.git.commitInfo && (
                            <span className="text-[var(--text-primary)]">بواسطة {viewData.git.commitInfo.author} — {formatDateTimeAr(viewData.git.commitInfo.date)}</span>
                          )}
                        </p>
                        {viewData.git.commitInfo && (
                          <p className="dsr-chip border border-[var(--border)] bg-[var(--surface)] p-2 font-mono text-xs" dir="ltr">{viewData.git.commitInfo.subject}</p>
                        )}
                        {detailsId && deep[detailsId] === 'loading' && (
                          <p className="text-xs text-[var(--text-secondary)]">جاري مقارنة محتوى اللقطة بشجرة الالتزام (SHA-256)…</p>
                        )}
                        {viewData.git.shallow ? (
                          <p className="text-xs text-[var(--text-secondary)]">المقارنة التفصيلية مع شجرة الالتزام تُحسب عند فتح هذه النافذة.</p>
                        ) : viewData.git.comparable ? (
                          <p className="text-xs text-[var(--text-primary)]">
                            مطابقة شجرة الالتزام <code dir="ltr">{viewData.git.commit?.slice(0, 8)}</code>:{' '}
                            <strong>تطابق {viewData.git.matches} ملفًا</strong> · تختلف <strong>{viewData.git.differsTotal}</strong> · غير متعقب <strong>{viewData.git.untrackedTotal}</strong>.
                            المقارنة ببصمة SHA-256 بعد توحيد نهايات الأسطر (Git يخزّن النصوص بأسطر LF).
                          </p>
                        ) : (
                          <p className="text-xs text-[var(--text-secondary)]">تعذرت مقارنة اللقطة بشجرة الالتزام (Git غير متاح أو تعذر قراءته).</p>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs"><span className="badge bh-auto-2" style={{ ['--bh-dyn-3' as string]: 'var(--bhv-slate-100)', ['--bh-dyn-4' as string]: 'var(--bhv-slate-600)' }}>تعديل غير موصوف</span> <span className="text-[var(--text-primary)]">— لا توجد رسالة التزام تربط هذه اللقطة بتعديل بعينه.</span></p>
                    )}
                  </section>

                  {/* حالة الاختبار */}
                  <section className="dsr-control border border-[var(--border)] p-3">
                    <h4 className="text-xs font-black text-[var(--text-primary)] mb-2 flex items-center gap-1"><FlaskConical size={12} />حالة الاختبار</h4>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <TestChip status={viewData.test.status} detail={viewData.test.detail} />
                      <span className="text-[var(--text-primary)]">{viewData.test.detail}</span>
                    </div>
                    {viewData.test.status === 'unknown' && (
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">لا نفترض نجاح اختبار لم يُسجّل. لتسجيل نتيجة، اربط الاختبار بالالتزام المحدد في السجل (op=test).</p>
                    )}
                  </section>

                  {/* الملخص */}
                  <section className="dsr-control border border-[var(--border)] p-3">
                    <h4 className="text-xs font-black text-[var(--text-primary)] mb-2 flex items-center gap-1"><ListTree size={12} />ملخص التعديلات</h4>
                    <ul className="list-disc pr-5 space-y-1 text-xs leading-6">
                      {viewData.summary.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                    <p className="mt-2 text-xs text-[var(--text-secondary)]">رسالة الالتزام إن وُجدت هي وصف التعديل كما كُتبت — أما عند غيابها فالتعديل «غير موصوف» ولم يُستنتج من أسماء الملفات.</p>
                  </section>

                  {/* المقارنة بالسابقة */}
                  <section className="dsr-control border border-[var(--border)] p-3">
                    <h4 className="text-xs font-black text-[var(--text-primary)] mb-2 flex items-center gap-1"><History size={12} />مقارنة بالنسخة السابقة{viewData.previous ? ` — ${viewData.previous.id}` : ''}</h4>
                    {!viewData.delta ? (
                      <p className="text-xs text-[var(--text-primary)]">هذه أول نقطة استعادة — لا توجد نسخة سابقة للمقارنة.</p>
                    ) : (
                      <>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs mb-2">
                          <div className="dsr-chip border border-[var(--border)] p-2"><p className="text-lg font-black num-text text-[var(--bhv-c-166534)]">{viewData.delta.counts.added}</p><p className="text-xs">أُضيفت</p></div>
                          <div className="dsr-chip border border-[var(--border)] p-2"><p className="text-lg font-black num-text text-[var(--bhv-blue-700)]">{viewData.delta.counts.modified}</p><p className="text-xs">عُدّلت</p></div>
                          <div className="dsr-chip border border-[var(--border)] p-2"><p className="text-lg font-black num-text text-[var(--bhv-red-700)]">{viewData.delta.counts.deleted}</p><p className="text-xs">حُذفت</p></div>
                          <div className="dsr-chip border border-[var(--border)] p-2"><p className="text-lg font-black num-text text-[var(--bhv-violet-700)]">{viewData.delta.counts.renamed}</p><p className="text-xs">أُعيدت تسميتها</p></div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 mb-2">
                          {(deltaLists as ReadonlyArray<readonly [string, string, readonly DeltaFile[]]>).map(([key, label]) => (
                            <Button
                              bare
                              key={key}
                              type="button"
 className={`btn btn-ghost ${deltaTab === key ? 'ring-2 ring-[var(--sc)]' : ''} bh-auto-17`}
                              
                              onClick={() => setDeltaTab(key as typeof deltaTab)}
                            >
                              {label}
                            </Button>
                          ))}
                        </div>

                        {activeList.length === 0 ? (
                          <p className="text-xs text-[var(--text-secondary)] py-3 text-center">لا توجد ملفات في هذه الفئة.</p>
                        ) : (
                          <ul className="max-h-72 overflow-y-auto divide-y divide-[var(--border)] border border-[var(--border)] dsr-chip">
                            {activeList.map((f) => (
                              <li key={(f.otherPath || '') + f.path} className="p-2 hover:bg-[var(--surface)] text-xs">
                                <div className="flex items-center justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="font-bold leading-5">
                                      {f.label ? <>{f.label} <span className="font-bold text-[var(--text-secondary)]">({f.area})</span></> : <span className="text-[var(--text-primary)]">{f.area}</span>}
                                    </p>
                                    {f.otherPath && (
                                      <p className="text-xs text-[var(--text-secondary)]" dir="ltr">من: {f.otherPath}</p>
                                    )}
                                    <p className="font-mono text-xs text-[var(--text-primary)] break-all" dir="ltr" title={f.path}>{f.path}</p>
                                  </div>
                                  <div className="text-left shrink-0 space-y-0.5">
                                    <p dir="ltr" className="font-mono text-xs">{formatBytes(f.bytes)}</p>
                                    <p className="text-xs text-[var(--text-primary)] whitespace-nowrap">
                                      {f.mtime
                                        ? formatDateTimeAr(f.mtime)
                                        : f.mtimeNote === 'changed-after-snapshot'
                                          ? 'تغيّر بعد الحفظ'
                                          : '—'}
                                    </p>
                                    <GitChip kind={f.gitStatus} />
                                  </div>
                                </div>
                              </li>
                            ))}
                          </ul>
                        )}
                      </>
                    )}
                  </section>
                </>
              )}
            </div>
            <div className="card-footer flex items-center justify-between gap-2 flex-wrap">
              <p className="text-xs text-[var(--text-secondary)]">لا تُعدّل هذه النافذة محتويات النسخ القديمة — التحليل قراءة فقط وSHA-256 لكل ملف.</p>
              <Button variant="secondary" bare type="button" onClick={() => setDetailsId(null)}>إغلاق</Button>
            </div>
          </CardShell>
        </div>
      )}
      </CardShell>
    </div>
  );
}
