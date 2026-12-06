'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Armchair, Save } from 'lucide-react';
import { formatNumber } from '@/lib/number-format';

/**
 * BRAVO — سقف المقاعد الصلب (Hard Seat Cap).
 *
 * القيمة تُخزَّن في جدول `settings` بالمفتاح `ui.seats.cap` ويقرأها إجراء
 * `toggle_seat` في `/api/v1/settings` قبل تفعيل أي مستخدم — فلو السقف ممتلئ
 * يرجع 409 ولا يتفعّل المقعد. هذه اللوحة تعدّل السقف فقط.
 */

const SEAT_CAP_KEY = 'ui.seats.cap';
const DEFAULT_SEAT_CAP = 25;

export default function SeatCapPanel() {
  const [cap, setCap] = useState<number>(DEFAULT_SEAT_CAP);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/settings?key=${encodeURIComponent(SEAT_CAP_KEY)}`, { cache: 'no-store' });
      const json = (await res.json()) as { success?: boolean; values?: Record<string, unknown> };
      const raw = Number(json?.values?.[SEAT_CAP_KEY]);
      setCap(Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_SEAT_CAP);
    } catch {
      setCap(DEFAULT_SEAT_CAP);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(id);
  }, [load]);

  const save = useCallback(async () => {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: SEAT_CAP_KEY, value: cap }),
      });
      const json = (await res.json()) as { success?: boolean; error?: string };
      if (!res.ok || !json.success) throw new Error(json.error || 'تعذر حفظ السقف');
      setMessage({ tone: 'ok', text: `تم حفظ سقف المقاعد: ${formatNumber(cap, 0)} مستخدمًا نشطًا كحد أقصى.` });
    } catch (error) {
      setMessage({ tone: 'error', text: error instanceof Error ? error.message : 'تعذر حفظ السقف' });
    } finally {
      setSaving(false);
    }
  }, [cap]);

  return (
    <section className="cc-card">
      <h2 className="cc-card-title">
        <Armchair size={16} aria-hidden /> سقف المقاعد الصلب (Hard Seat Cap)
      </h2>
      <p className="cc-card-sub">
        الحد الأقصى لعدد المستخدمين النشطين في المؤسسة. إجراء <code>toggle_seat</code> يرفض تفعيل أي مقعد إضافي
        بكود <strong>409</strong> عند الوصول للسقف — التخزين في <code>settings.{SEAT_CAP_KEY}</code>.
      </p>
      <div className="cc-fx-convert">
        <label className="cc-fx-field">
          <span className="cc-row-label">عدد المقاعد</span>
          <input
            className="cc-number"
            inputMode="numeric"
            value={String(cap)}
            onChange={(e) => {
              const next = Number(e.target.value.replace(/[^\d]/g, ''));
              setCap(Number.isFinite(next) && next > 0 ? next : 1);
            }}
            aria-label="سقف المقاعد"
          />
        </label>
        <button type="button" className="cc-btn" data-tone="primary" onClick={() => void save()} disabled={saving || loading}>
          <Save size={15} aria-hidden /> {saving ? 'جارٍ الحفظ…' : 'حفظ السقف'}
        </button>
      </div>
      {message ? (
        <div className={message.tone === 'ok' ? 'cc-note cc-fx-ok' : 'cc-note cc-fx-error'}>{message.text}</div>
      ) : null}
    </section>
  );
}
