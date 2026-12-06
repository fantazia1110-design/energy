'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, ShieldCheck, XCircle } from 'lucide-react';
import { formatNumber } from '@/lib/number-format';
import { formatDateTime } from '@/lib/display-format';

/**
 * BRAVO — لوحة تحقق سلامة النسخ الاحتياطية (verify).
 *
 * تقرأ قائمة اللقطات من `/api/backups/snapshots`، وتتيح التحقق من أي لقطة عبر
 * `POST /api/backups/verify` (قراءة فقط: manifest + SHA-256 لكل blob، بلا أي
 * كتابة على القرص). أسماء الحقول كما ترجعها الـ API — بلا تحويل ولا تخمين.
 */

interface SnapshotRow {
  id: string;
  createdAt?: string | null;
  files?: number;
  branch?: string | null;
}

interface VerifyResult {
  ok: boolean;
  snapshotId: string;
  files: number;
  verified: number;
  missing: string[];
  mismatched: string[];
  totalBytes: number;
}

export default function BackupVerifyPanel() {
  const [rows, setRows] = useState<SnapshotRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState<string | null>(null);
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch('/api/backups/snapshots?kind=snapshots&limit=12', { cache: 'no-store' });
      const json = (await res.json()) as { success?: boolean; entries?: SnapshotRow[]; error?: string };
      if (!res.ok || !json.success) throw new Error(json.error || 'تعذر قراءة اللقطات');
      setRows(Array.isArray(json.entries) ? json.entries.slice(0, 12) : []);
    } catch (error) {
      setRows([]);
      setMessage(error instanceof Error ? error.message : 'تعذر قراءة اللقطات');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(id);
  }, [load]);

  const verify = useCallback(async (snapshotId: string) => {
    setVerifying(snapshotId);
    setMessage(null);
    setResult(null);
    try {
      const res = await fetch('/api/backups/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ snapshotId }),
      });
      const json = (await res.json()) as VerifyResult & { success?: boolean; error?: string };
      if (!res.ok || !json.success) throw new Error(json.error || 'فشل التحقق');
      setResult(json);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'فشل التحقق');
    } finally {
      setVerifying(null);
    }
  }, []);

  return (
    <section className="cc-card">
      <h2 className="cc-card-title">
        <ShieldCheck size={16} aria-hidden /> تحقق سلامة النسخ (Verify)
      </h2>
      <p className="cc-card-sub">
        يقرأ الـ manifest ويتحقق من SHA-256 لكل ملف داخل اللقطة — قراءة فقط، ولا يكتب أي بايت على القرص.
      </p>

      <div className="cc-fx-actions">
        <button type="button" className="cc-btn" onClick={() => void load()} disabled={loading}>
          <RefreshCw size={15} aria-hidden /> {loading ? 'جارٍ التحميل…' : 'تحديث قائمة اللقطات'}
        </button>
      </div>

      {message ? <div className="cc-note cc-fx-error">{message}</div> : null}

      {rows.length === 0 && !loading && !message ? (
        <div className="cc-empty">لا توجد لقطات متاحة على هذا الخادم.</div>
      ) : null}

      <div className="cc-log">
        {rows.map((row) => (
          <div className="cc-log-row" key={row.id}>
            <div>
              <div className="cc-row-name">{(row.id || '').slice(0, 22) || '—'}</div>
              <div className="cc-row-code">
                {row.createdAt ? formatDateTime(row.createdAt) : '—'} · {formatNumber(row.files ?? 0, 0)} ملف
                {row.branch ? ` · ${row.branch}` : ''}
              </div>
            </div>
            <button
              type="button"
              className="cc-btn"
              onClick={() => void verify(row.id)}
              disabled={verifying === row.id}
            >
              {verifying === row.id ? 'جارٍ التحقق…' : 'تحقق'}
            </button>
          </div>
        ))}
      </div>

      {result ? (
        <div className={result.ok ? 'cc-note cc-fx-ok' : 'cc-note cc-fx-error'}>
          <strong className="cc-fx-verify-head">
            {result.ok ? <CheckCircle2 size={15} aria-hidden /> : <XCircle size={15} aria-hidden />}
            {result.ok ? 'اللقطة سليمة' : 'اللقطة بها مشاكل'}
          </strong>
          <div className="cc-row-code">
            {formatNumber(result.verified, 0)} من {formatNumber(result.files, 0)} ملفًا مطابق ·{' '}
            {formatNumber(result.totalBytes / 1024 / 1024, 2)} ميجابايت
          </div>
          {result.missing.length > 0 ? (
            <div className="cc-row-code">ملفات ناقصة: {result.missing.slice(0, 5).join(' · ')}</div>
          ) : null}
          {result.mismatched.length > 0 ? (
            <div className="cc-row-code">ملفات مختلفة: {result.mismatched.slice(0, 5).join(' · ')}</div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
