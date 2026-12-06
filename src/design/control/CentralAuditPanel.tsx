'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { History, RefreshCw } from 'lucide-react';
import { formatNumber } from '@/lib/number-format';
import { formatDateTime } from '@/lib/display-format';

/**
 * BRAVO — سجل التدقيق المركزي (central_audit_logs).
 *
 * كل إجراء من إجراءات التحكم المركزي (reset / update_fx / sync_fx_usd /
 * add_unit / toggle_seat / save_view_pref) يُكتب في الجدول على الخادم.
 * هذه اللوحة تقرأه من `GET /api/v1/audit` — عرض فقط.
 */

interface AuditRow {
  id: string;
  action: string;
  target: string | null;
  detail: unknown;
  ipAddress: string | null;
  createdAt: string;
}

const ACTION_LABELS: Record<string, string> = {
  reset: 'إعادة ضبط كل الإعدادات',
  policy: 'حفظ سياسة الواجهة',
  save_view_pref: 'حفظ تفضيل عرض',
  update_fx: 'تعديل أسعار صرف',
  sync_fx_usd: 'مزامنة أسعار من الدولار',
  add_unit: 'إضافة وحدة قياس',
  toggle_seat: 'فتح/غلق مقعد',
  create_role: 'إنشاء دور',
};

export default function CentralAuditPanel() {
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch('/api/v1/audit', { cache: 'no-store' });
      const json = (await res.json()) as { success?: boolean; entries?: AuditRow[]; error?: string };
      if (!res.ok || !json.success) throw new Error(json.error || 'تعذر قراءة سجل التدقيق المركزي');
      setRows(Array.isArray(json.entries) ? json.entries : []);
    } catch (error) {
      setRows([]);
      setMessage(error instanceof Error ? error.message : 'تعذر قراءة سجل التدقيق المركزي');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(id);
  }, [load]);

  return (
    <section className="cc-card">
      <h2 className="cc-card-title">
        <History size={16} aria-hidden /> سجل التدقيق المركزي (central_audit_logs)
      </h2>
      <p className="cc-card-sub">
        كل إجراء إداري يُسجَّل على الخادم بالمنفّذ والهدف والتوقيت وعنوان IP — مستقل عن سجل التغييرات المحلي.
      </p>

      <div className="cc-fx-actions">
        <button type="button" className="cc-btn" onClick={() => void load()} disabled={loading}>
          <RefreshCw size={15} aria-hidden /> {loading ? 'جارٍ التحميل…' : 'تحديث السجل'}
        </button>
        <span className="cc-chip">{formatNumber(rows.length, 0)} إجراء</span>
      </div>

      {message ? <div className="cc-note cc-fx-error">{message}</div> : null}

      <div className="cc-log">
        {rows.length === 0 && !message ? (
          <div className="cc-empty">لا توجد إجراءات مسجّلة على الخادم بعد.</div>
        ) : (
          rows.map((row) => (
            <div className="cc-log-row" key={row.id}>
              <div>
                <div className="cc-row-name">{ACTION_LABELS[row.action] ?? row.action}</div>
                <div className="cc-row-code">
                  {formatDateTime(row.createdAt)}
                  {row.target ? ` · ${row.target}` : ''}
                  {row.ipAddress ? ` · ${row.ipAddress}` : ''}
                </div>
              </div>
              <div className="cc-row-hint">{row.action}</div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
