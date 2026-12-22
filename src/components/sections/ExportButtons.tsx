'use client';

/**
 * أزرار تصدير التقارير: PDF (طباعة المتصفح بنفس تنسيق الشاشة RTL)،
 * Excel حقيقي (xlsx)، وCSV — كلها من اللي معروض على الشاشة نفسه.
 */
import React, { useState } from 'react';
import { Button } from '@/design/primitives/Button';
import { Download, Printer, FileSpreadsheet } from 'lucide-react';
import { buildReportWorkbook, type ReportColumn } from '@/lib/accounting-report-excel';
import { downloadBlob } from '@/lib/download-file';

export interface ExportColumn {
  key: string;
  label: string;
  numeric?: boolean;
}

export default function ExportButtons({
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
