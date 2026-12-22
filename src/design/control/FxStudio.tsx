'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Select from '@/design/primitives/field/Select';
import { ArrowLeftRight, Coins, RefreshCw, Save, TrendingUp } from 'lucide-react';
import { formatNumber } from '@/lib/number-format';
import { formatDateTime } from '@/lib/display-format';
import {
  CURRENCY_META,
  DEFAULT_CURRENCY_CODE,
  currencyFlagCountry,
  getProgramCurrencyCode,
  refresh,
  saveCurrencies,
  syncCurrenciesToDb,
} from '@/lib/currencies';
import { useControl } from './ControlProvider';

/**
 * BRAVO — استوديو أسعار الصرف (FX Studio).
 *
 * المرجع: مواصفة «التحكم المركزي» — 14 عملة، الربط بالدولار الأمريكي كنقطة
 * مرجعية وحيدة (USD anchored)، محوّل مباشر، وسجل لأسعار الصرف (fxHistory).
 *
 * المبدأ: كل سعر مخزَّن كـ «كم وحدة من العملة مقابل 1 USD» (quotes).
 * سعر العملة مقابل عملة البرنامج = quotes[البرنامج] ÷ quotes[العملة]،
 * وهو نفس تعريف حقل rate في جدول currencies (قيمة 1 وحدة مقابل عملة البرنامج).
 *
 * لا قيم ألوان أو مقاسات هنا: كل الشكل من .cc-fx-* في control.css.
 */

/** عملات الاستوديو الأربعة عشر — مصدر واحد لترتيبها وعرضها. */
export const FX_CODES: readonly string[] = [
  'USD',
  'EGP',
  'EUR',
  'SAR',
  'AED',
  'KWD',
  'QAR',
  'BHD',
  'OMR',
  'JOD',
  'MAD',
  'GBP',
  'TRY',
  'CHF',
];

/** مفتاح سجل أسعار الصرف في المتصفح (آخر 40 لقطة). */
const FX_HISTORY_KEY = 'bravo_fx_history_v1';
const FX_HISTORY_MAX = 40;

interface FxSnapshot {
  /** ISO timestamp */
  at: string;
  /** المرجع الثابت للمواصفة */
  base: 'USD';
  /** كم وحدة من كل عملة مقابل 1 USD */
  quotes: Record<string, number>;
}

function safeParse(raw: string | null): FxSnapshot[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((s): s is FxSnapshot => !!s && typeof s === 'object' && typeof (s as FxSnapshot).at === 'string')
      .slice(0, FX_HISTORY_MAX);
  } catch {
    return [];
  }
}

function readSnapshots(): FxSnapshot[] {
  if (typeof window === 'undefined') return [];
  try {
    return safeParse(window.localStorage.getItem(FX_HISTORY_KEY));
  } catch {
    return [];
  }
}

function writeSnapshots(list: FxSnapshot[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(FX_HISTORY_KEY, JSON.stringify(list.slice(0, FX_HISTORY_MAX)));
  } catch {
    /* المتصفح ممتلئ — السجل اختياري */
  }
}

function currencyLabel(code: string): string {
  return CURRENCY_META[code]?.ar ?? code;
}

function codeOptions(): { value: string; label: string }[] {
  return FX_CODES.map((code) => ({ value: code, label: `${code} — ${currencyLabel(code)}` }));
}

/** يحوّل شفافية الشفافية/الزمن إلى مسار SVG بسيط بلا مكتبات. */
function sparkPoints(values: number[]): string {
  if (values.length < 2) return '';
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const step = 100 / (values.length - 1);
  const round = (n: number) => String(Math.round(n * 100) / 100);
  return values
    .map((v, i) => `${round(i * step)},${round(30 - ((v - min) / span) * 26)}`)
    .join(' ');
}

export default function FxStudio() {
  const { policy } = useControl();
  const autoSync = policy.currency_units?.autoSyncFx?.value !== false;
  const refreshHours = Number(policy.currency_units?.fxRefreshHours?.value ?? 1) || 1;

  const [quotes, setQuotes] = useState<Record<string, number>>({});
  const [snapshots, setSnapshots] = useState<FxSnapshot[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [applying, setApplying] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [amount, setAmount] = useState('1');
  const [from, setFrom] = useState('USD');
  const [to, setTo] = useState(DEFAULT_CURRENCY_CODE);

  /* استعادة آخر لقطة من المتصفح — في مهمة لاحقة لتجنّب setState داخل الـ effect */
  useEffect(() => {
    const id = window.setTimeout(() => {
      const history = readSnapshots();
      setSnapshots(history);
      if (history[0]?.quotes) setQuotes(history[0].quotes);
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const sync = useCallback(
    async (silent: boolean) => {
      setSyncing(true);
      if (!silent) setError(null);
      try {
        const res = await fetch('/api/rates?base=USD', { cache: 'no-store' });
        const data = (await res.json()) as { ok?: boolean; rates?: Record<string, number> };
        if (!res.ok || !data?.ok || !data.rates) throw new Error('تعذر جلب أسعار الصرف من المزوّد.');
        const next: FxSnapshot = { at: new Date().toISOString(), base: 'USD', quotes: data.rates };
        const merged = [next, ...readSnapshots()].slice(0, FX_HISTORY_MAX);
        writeSnapshots(merged);
        setSnapshots(merged);
        setQuotes(data.rates);
        setNotice(`تمت مزامنة ${Object.keys(data.rates).length} سعرًا من مرجع الدولار الأمريكي.`);
      } catch (err) {
        if (!silent) setError(err instanceof Error ? err.message : 'فشلت المزامنة.');
      } finally {
        setSyncing(false);
      }
    },
    [],
  );

  /* التحديث التلقائي حسب مفتاح autoSyncFx وفترة fxRefreshHours */
  useEffect(() => {
    if (!autoSync) return;
    const last = snapshots[0]?.at ? Date.parse(snapshots[0].at) : 0;
    if (Number.isFinite(last) && Date.now() - last < refreshHours * 3600 * 1000) return;
    const id = window.setTimeout(() => void sync(true), 1500);
    return () => window.clearTimeout(id);
  }, [autoSync, refreshHours, snapshots, sync]);

  /* عملة البرنامج الحالية لحظة الاستخدام — لا قيمة مجمّدة من أول رندر،
     وإلا تُطبَّق الأسعار على أساس قديم بعد تغيير الأساسية من شاشة أخرى */
  const [programCode, setProgramCode] = useState(() => getProgramCurrencyCode() || DEFAULT_CURRENCY_CODE);
  useEffect(() => {
    const syncCode = () => setProgramCode(getProgramCurrencyCode() || DEFAULT_CURRENCY_CODE);
    syncCode();
    window.addEventListener('bravo:currency-changed', syncCode);
    return () => window.removeEventListener('bravo:currency-changed', syncCode);
  }, []);

  const rateInProgram = useCallback(
    (code: string, baseCode: string = programCode): number | null => {
      const q = quotes[code];
      const base = quotes[baseCode];
      if (!q || !base) return null;
      const value = base / q;
      return Number.isFinite(value) && value > 0 ? value : null;
    },
    [quotes, programCode],
  );

  const converted = useMemo(() => {
    const qFrom = quotes[from];
    const qTo = quotes[to];
    const value = Number(String(amount).replace(/,/g, ''));
    if (!qFrom || !qTo || !Number.isFinite(value)) return null;
    return (value * qTo) / qFrom;
  }, [amount, from, to, quotes]);

  const applyToProgram = useCallback(async () => {
    if (Object.keys(quotes).length === 0) {
      setError('زامن الأسعار أولًا قبل التطبيق على البرنامج.');
      return;
    }
    setApplying(true);
    setError(null);
    try {
      const baseCode = getProgramCurrencyCode() || DEFAULT_CURRENCY_CODE;
      const list = refresh().map((c) => {
        if (c.code.toUpperCase() === baseCode.toUpperCase()) return { ...c, rate: '1', isDefault: true };
        const rate = rateInProgram(c.code, baseCode);
        return rate === null ? { ...c, isDefault: false } : { ...c, rate: String(rate), isDefault: false };
      });
      saveCurrencies(list);
      const synced = await syncCurrenciesToDb(list);
      window.dispatchEvent(new Event('bravo:currency-changed'));
      if (synced) {
        setNotice('تم تطبيق الأسعار على عملات البرنامج وحفظها محليًا وعلى الخادم.');
      } else {
        /* فشل المزامنة لا يُقدَّم كنجاح كامل */
        setError('طُبّقت الأسعار وحُفظت على هذا الجهاز فقط — تعذّرت مزامنتها مع الخادم، تحقق من الاتصال وتسجيل الدخول.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تطبيق الأسعار.');
    } finally {
      setApplying(false);
    }
  }, [quotes, rateInProgram]);

  const series = useMemo(() => {
    const values = snapshots
      .slice(0, 12)
      .map((s) => s.quotes?.[to])
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
    return values.reverse();
  }, [snapshots, to]);

  const lastSyncLabel = snapshots[0]?.at ? formatDateTime(snapshots[0].at) : null;

  return (
    <div className="cc-grid cc-fx">
      {/* ── 1) لوحة الحالة ── */}
      <div className="cc-kpis">
        <div className="cc-kpi" data-tone="a">
          <div className="cc-kpi-label">مرجع الصرف</div>
          <div className="cc-kpi-value">USD</div>
          <div className="cc-kpi-hint">كل الأسعار مشتقّة من 1 دولار أمريكي</div>
        </div>
        <div className="cc-kpi" data-tone="b">
          <div className="cc-kpi-label">عملات الاستوديو</div>
          <div className="cc-kpi-value">{formatNumber(FX_CODES.length, 0)}</div>
          <div className="cc-kpi-hint">من أصل {formatNumber(14, 0)} عملة في المواصفة</div>
        </div>
        <div className="cc-kpi" data-tone="c">
          <div className="cc-kpi-label">فترة التحديث</div>
          <div className="cc-kpi-value">{formatNumber(refreshHours, 0)}</div>
          <div className="cc-kpi-hint">{autoSync ? 'تحديث تلقائي مفعّل (ساعات)' : 'تحديث يدوي فقط'}</div>
        </div>
        <div className="cc-kpi" data-tone="d">
          <div className="cc-kpi-label">آخر مزامنة</div>
          <div className="cc-kpi-value cc-fx-ts">{lastSyncLabel ?? '—'}</div>
          <div className="cc-kpi-hint">{snapshots.length ? `${formatNumber(snapshots.length, 0)} لقطة محفوظة` : 'لا سجل بعد'}</div>
        </div>
      </div>

      {error ? <div className="cc-note cc-fx-error">{error}</div> : null}
      {notice && !error ? <div className="cc-note">{notice}</div> : null}

      {/* ── 2) المحوّل ── */}
      <section className="cc-card">
        <h2 className="cc-card-title">
          <ArrowLeftRight size={16} aria-hidden /> محوّل العملات المباشر
        </h2>
        <p className="cc-card-sub">
          التحويل عبر مرجع الدولار: النتيجة = المبلغ × سعر العملة الهدف ÷ سعر العملة المصدر.
        </p>
        <div className="cc-fx-convert">
          <label className="cc-fx-field">
            <span className="cc-row-label">المبلغ</span>
            <input
              className="cc-number"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              aria-label="المبلغ المراد تحويله"
            />
          </label>
          <label className="cc-fx-field">
            <span className="cc-row-label">من عملة</span>
            <Select value={from} onChange={setFrom} ariaLabel="من عملة" options={codeOptions()} />
          </label>
          <button
            type="button"
            className="cc-btn cc-fx-swap"
            onClick={() => {
              setFrom(to);
              setTo(from);
            }}
            aria-label="تبديل العملتين"
          >
            <ArrowLeftRight size={15} aria-hidden />
          </button>
          <label className="cc-fx-field">
            <span className="cc-row-label">إلى عملة</span>
            <Select value={to} onChange={setTo} ariaLabel="إلى عملة" options={codeOptions()} />
          </label>
          <div className="cc-fx-result">
            <span className="cc-row-label">النتيجة</span>
            <strong className="cc-fx-amount">
              {converted === null ? '—' : formatNumber(converted, 4)} <span className="cc-fx-code">{to}</span>
            </strong>
          </div>
        </div>
      </section>

      {/* ── 3) جدول الـ 14 عملة ── */}
      <section className="cc-card">
        <h2 className="cc-card-title">
          <Coins size={16} aria-hidden /> عملات ودول الاستوديو
        </h2>
        <p className="cc-card-sub">
          سعر كل عملة مقابل الدولار، وما يقابلها بعملة البرنامج ({programCode}). الأسعار تأتي من المزامنة أو من آخر لقطة محفوظة.
        </p>
        <div className="cc-fx-grid">
          {FX_CODES.map((code) => {
            const perUsd = quotes[code];
            const inProgram = rateInProgram(code);
            const country = currencyFlagCountry(code);
            return (
              <button
                type="button"
                key={code}
                className="cc-fx-card"
                data-active={code === to ? 'true' : 'false'}
                onClick={() => setTo(code)}
                title={`عرض سجل ${currencyLabel(code)}`}
              >
                <span className="cc-fx-card-top">
                  <span className="cc-fx-code">{code}</span>
                  <span className="cc-fx-country">{country}</span>
                </span>
                <span className="cc-fx-name">{currencyLabel(code)}</span>
                <span className="cc-fx-rate">
                  <span className="cc-fx-rate-label">1 USD =</span>
                  {typeof perUsd === 'number' ? `${formatNumber(perUsd, 4)} ${code}` : '—'}
                </span>
                <span className="cc-fx-rate">
                  <span className="cc-fx-rate-label">1 {code} =</span>
                  {inProgram === null ? '—' : `${formatNumber(inProgram, 4)} ${programCode}`}
                </span>
              </button>
            );
          })}
        </div>
        <div className="cc-fx-actions">
          <button type="button" className="cc-btn" data-tone="primary" onClick={() => void sync(false)} disabled={syncing}>
            <RefreshCw size={15} aria-hidden /> {syncing ? 'جارٍ المزامنة…' : 'مزامنة من الدولار'}
          </button>
          <button type="button" className="cc-btn" onClick={() => void applyToProgram()} disabled={applying}>
            <Save size={15} aria-hidden /> {applying ? 'جارٍ التطبيق…' : 'تطبيق على عملات البرنامج'}
          </button>
        </div>
      </section>

      {/* ── 4) سجل الأسعار ── */}
      <section className="cc-card">
        <h2 className="cc-card-title">
          <TrendingUp size={16} aria-hidden /> سجل أسعار الصرف ({to})
        </h2>
        <p className="cc-card-sub">
          آخر {formatNumber(Math.min(snapshots.length, 12), 0)} لقطة — الأعلى خطًّا هو الأحدث. السجل محفوظ في المتصفح بمفتاح{' '}
          <code>{FX_HISTORY_KEY}</code>.
        </p>
        {series.length >= 2 ? (
          <svg className="cc-spark" viewBox="0 0 100 32" preserveAspectRatio="none" role="img" aria-label={`منحنى سعر ${to}`}>
            <polyline className="cc-spark-line" points={sparkPoints(series)} />
          </svg>
        ) : (
          <div className="cc-empty">محتاج لقطتين على الأقل لرسم المنحنى.</div>
        )}
        <div className="cc-log">
          {snapshots.length === 0 ? (
            <div className="cc-empty">لا يوجد سجل بعد — اضغط «مزامنة من الدولار».</div>
          ) : (
            snapshots.slice(0, 8).map((s) => (
              <div className="cc-log-row" key={s.at}>
                <div>
                  <div className="cc-row-name">{formatDateTime(s.at)}</div>
                  <div className="cc-row-code">
                    1 USD = {typeof s.quotes?.[to] === 'number' ? formatNumber(s.quotes[to], 4) : '—'} {to}
                  </div>
                </div>
                <div className="cc-row-hint">{formatNumber(Object.keys(s.quotes ?? {}).length, 0)} سعر</div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
