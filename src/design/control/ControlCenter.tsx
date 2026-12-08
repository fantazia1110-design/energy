'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeftRight,
  History,
  Layers,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import { useControl } from '@/design/control/ControlProvider';
import { SectionIcon } from '@/design/control/icons';
import { SettingRow } from '@/design/control/controls';
import SectionsDirectory from '@/design/control/SectionsDirectory';
import { ColorSourceSection } from '@/components/settings/ColorSourceSection';
import DesignAppearancePanel from '@/design/control/DesignAppearancePanel';
import FontStudio from '@/design/control/FontStudio';
import { UsersSection, RolesSection } from '@/components/settings/UsersRolesSections';
import FxStudio from './FxStudio';
import BackupVerifyPanel from './BackupVerifyPanel';
import CentralAuditPanel from './CentralAuditPanel';
import RoleComposer from './RoleComposer';
import SeatCapPanel from './SeatCapPanel';
import CurrenciesManagerView from '@/components/settings/CurrenciesManagerView';
import UnitsManagerView from '@/components/settings/UnitsManagerView';
import BackupHistoryView from '@/components/settings/BackupHistoryView';
import AuditLogsView from '@/components/settings/AuditLogsView';
import {
  DEFAULT_SETTINGS_SPECS,
  ENGINES,
  ENGINE_ACCENT_VARS,
  countEngineSettings,
  settingsOfEngine,
} from '@/design/system/control/specs';
import { SECTION_THEMES } from '@/design/system/control/sections';
import { THEME_BY_ID } from '@/design/system/control/themes';
import { readChangeLog } from '@/design/system/control/policy';
import {
  clearOfflineThresholdConflicts,
  listOfflineThresholdConflicts,
  offlineConflictsEnabled,
  type ThresholdConflict,
} from '@/lib/offline-thresholds';
import { formatDateTime } from '@/lib/display-format';
import type { EngineId } from '@/design/system/control/types';

type TabKey = 'engines' | 'users' | 'backup' | 'currency' | 'audit';

const TABS: { key: TabKey; label: string; icon: React.ReactNode }[] = [
  { key: 'engines', label: 'محركات الإعدادات (10)', icon: <SlidersHorizontal size={15} aria-hidden /> },
  { key: 'users', label: 'المستخدمون والمقاعد وRBAC', icon: <Users size={15} aria-hidden /> },
  { key: 'backup', label: 'النسخ الاحتياطي المشفّر', icon: <Layers size={15} aria-hidden /> },
  { key: 'currency', label: 'العملات والدول والوحدات', icon: <Wallet size={15} aria-hidden /> },
  { key: 'audit', label: 'سجل التدقيق', icon: <History size={15} aria-hidden /> },
];

/**
 * ألوان مؤشرات الترويسة: درجة عميقة من نفس عائلة اللون (بدل الدرجة الفاتحة)
 * حتى يبقى النص الأبيض مقروءًا — التباين ≥ 4.5:1 بدل 2.15 على الكهرماني.
 */
const TONES: Record<string, [string, string]> = {
  engines: ['var(--p-6d28d9)', 'var(--p-a78bfa)'],
  settings: ['var(--p-4f46e5)', 'var(--p-818cf8)'],
  sections: ['var(--p-047857)', 'var(--p-34d399)'],
  active: ['var(--p-b45309)', 'var(--p-fbbf24)'],
};

export default function ControlCenter() {
  const { policy, updateSetting, resetEngine, resetAll, changelog } = useControl();
  const [tab, setTab] = useState<TabKey>('engines');
  const [engine, setEngine] = useState<EngineId>('layout');
  const [logVersion, setLogVersion] = useState(0);

  const activeCount = useMemo(
    () => DEFAULT_SETTINGS_SPECS.filter((s) => policy[s.engine]?.[s.key]?.enabled !== false).length,
    [policy],
  );

  const localLog = useMemo(() => (logVersion >= 0 ? readChangeLog() : changelog), [changelog, logVersion]);

  const kpiValue: Record<string, string> = {
    engines: String(ENGINES.length),
    settings: String(DEFAULT_SETTINGS_SPECS.length),
    sections: String(SECTION_THEMES.length),
    active: String(activeCount),
  };

  const engineSpec = ENGINES.find((e) => e.id === engine) ?? ENGINES[0];
  const specs = settingsOfEngine(engine);
  const preset = THEME_BY_ID[String(policy.theme?.preset?.value ?? 'light_professional')] ?? THEME_BY_ID.light_professional;

  return (
    <div className="cc-root">
      <div className="cc-shell">
        {/* ── الترويسة ── */}
        <header className="cc-header">
          <div>
            <span className="cc-eyebrow">
              <Sparkles size={13} aria-hidden /> محرك التحكم المركزي
            </span>
            <h1 className="cc-title">محرك الإعدادات المركزي (10 محركات) والأمان والمستخدمين</h1>
            <p className="cc-subtitle">
              مكان واحد يضبط كل شيء: التخطيط، الثيمات، الحركة، المؤثرات، الجداول، الوسائط، اللغة، العملات،
              سير العمل، والأمان والنسخ الاحتياطي — مع هوية لونية كاملة لكل قسم من أقسام النظام الـ 17.
              كل مفتاح هنا مربوط بالنظام الفعلي: الثيم يعيد تلوين الواجهة كاملة وقت اختيار غير الثيم الافتراضي،
              وحجم الخط والزوايا واللمعان والتحويم والأرقام وحجم صفحة الجداول بتتطبق فورًا على كل الشاشات.
            </p>
          </div>
          <div className="cc-header-actions">
            <span className="cc-chip">
              الثيم: {preset.nameAr} · {preset.mode === 'dark' ? 'داكن' : 'فاتح'}
            </span>
            <button type="button" className="cc-btn" onClick={() => resetEngine(engine)}>
              <RotateCcw size={15} aria-hidden /> إعادة ضبط المحرك
            </button>
            <button type="button" className="cc-btn" data-tone="danger" onClick={() => resetAll()}>
              <RotateCcw size={15} aria-hidden /> استعادة كل الافتراضيات
            </button>
            <Link className="cc-btn" data-tone="ghost" href="/settings">
              <ArrowLeftRight size={15} aria-hidden /> الإعدادات الكلاسيكية
            </Link>
          </div>
        </header>

        {/* ── مؤشرات سريعة ── */}
        <div className="cc-kpis">
          {[
            { key: 'engines', label: 'محركات الإعدادات', hint: 'عشرة محركات مستقلة' },
            { key: 'settings', label: 'إعداد قياسي', hint: 'قابل للتفعيل والتعطيل' },
            { key: 'sections', label: 'قسمًا بهوية كاملة', hint: 'لون + خلفية + هالة' },
            { key: 'active', label: 'إعدادًا مفعّلًا', hint: 'مطبّق الآن على الواجهة' },
          ].map((k) => (
            <div
              key={k.key}
              className="cc-kpi"
              style={{ '--kpi-a': TONES[k.key][0], '--kpi-b': TONES[k.key][1] } as React.CSSProperties}
            >
              <div className="cc-kpi-label">{k.label}</div>
              <div className="cc-kpi-value">{kpiValue[k.key]}</div>
              <div className="cc-kpi-hint">{k.hint}</div>
            </div>
          ))}
        </div>

        {/* ── التبويبات ── */}
        <div className="cc-tabs" role="tablist" aria-label="أقسام محرك التحكم">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              className="cc-tab"
              onClick={() => setTab(t.key)}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {/* ── 1) المحركات ── */}
        {tab === 'engines' ? (
          <div className="cc-layout">
            <aside className="cc-card">
              <h2 className="cc-card-title">
                <SlidersHorizontal size={16} aria-hidden /> المحركات
              </h2>
              <p className="cc-card-sub">اختر محركًا لعرض إعداداته وتعديلها فورًا.</p>
              <div className="cc-engines">
                {ENGINES.map((e) => (
                  <button
                    key={e.id}
                    type="button"
                    className="cc-engine"
                    aria-current={engine === e.id}
                    style={{ '--engine-color': ENGINE_ACCENT_VARS[e.id] } as React.CSSProperties}
                    onClick={() => setEngine(e.id)}
                  >
                    <span className="cc-engine-icon">
                      <SectionIcon name={e.icon} size={15} />
                    </span>
                    <span className="cc-engine-name">{e.labelAr}</span>
                    <span className="cc-engine-count">{countEngineSettings(e.id)}</span>
                  </button>
                ))}
              </div>
            </aside>

            <section className="cc-card">
              <h2 className="cc-card-title">
                <SectionIcon name={engineSpec.icon} size={16} /> {engineSpec.labelAr}
                <span className="cc-chip">{countEngineSettings(engineSpec.id)} إعدادًا</span>
              </h2>
              <p className="cc-card-sub">{engineSpec.descriptionAr}</p>

              <div className="cc-settings">
                {specs.map((spec) => (
                  <SettingRow
                    key={`${spec.engine}.${spec.key}`}
                    spec={spec}
                    state={policy[spec.engine]?.[spec.key] ?? { value: spec.defaultValue, enabled: spec.defaultEnabled }}
                    onChange={(patch) => updateSetting(spec.engine, spec.key, patch)}
                  />
                ))}
              </div>

              {engine === 'theme' ? (
                <>
                  <SectionsDirectory />
                  <FontStudio />
                  <div className="cc-section-head">
                    <h3>اللوحة الكاملة — مصدر اللون الواحد</h3>
                    <span className="cc-chip">كل لون في البرنامج من هنا</span>
                  </div>
                  <ColorSourceSection />
                  <div className="cc-section-head">
                    <h3>لوحة التصميم الكاملة</h3>
                    <span className="cc-chip">ثيم · لون أساسي · خط · تباعد · استدارة · حركة · أدوات متقدمة</span>
                  </div>
                  <DesignAppearancePanel />
                </>
              ) : null}
            </section>
          </div>
        ) : null}

        {/* ── 2) المستخدمون والمقاعد وRBAC ── */}
        {tab === 'users' ? (
          <div className="cc-grid">
            <div className="cc-note">
              سقف المقاعد المدفوعة وتقييد الأجهزة النشطة يُقرآن من محرك الأمان: الحد الأقصى للأجهزة لكل مستخدم ={' '}
              <strong>{String(policy.security_backup?.maxDevicesPerUser?.value ?? 2)}</strong>، ومنع مشاركة الحساب ={' '}
              <strong>{policy.security_backup?.preventAccountSharing?.value === true ? 'مفعّل' : 'متوقف'}</strong>.
            </div>
            <SeatCapPanel />
            <UsersSection />
            <RolesSection />
            <RoleComposer />
          </div>
        ) : null}

        {/* ── 3) النسخ الاحتياطي ── */}
        {tab === 'backup' ? (
          <div className="cc-grid">
            <div className="cc-note">
              تكرار النسخ التلقائي الحالي ={' '}
              <strong>{String(policy.security_backup?.autoBackupFrequency?.value ?? 'daily')}</strong> · تشفير AES-256-GCM ={' '}
              <strong>{policy.security_backup?.encryptBackupsAes256?.value === true ? 'مفعّل' : 'متوقف'}</strong>.
            </div>
            <BackupVerifyPanel />
            <BackupHistoryView />
          </div>
        ) : null}

        {/* ── 4) العملات والدول والوحدات ── */}
        {tab === 'currency' ? (
          <div className="cc-grid">
            <div className="cc-note">
              العملة الأساسية = <strong>{String(policy.currency_units?.baseCurrency?.value ?? 'EGP')}</strong> · الخانات
              العشرية = <strong>{String(policy.currency_units?.moneyDecimals?.value ?? 2)}</strong> · تحديث الأسعار كل{' '}
              <strong>{String(policy.currency_units?.fxRefreshHours?.value ?? 1)}</strong> ساعة.
            </div>
            <FxStudio />
            <CurrenciesManagerView />
            <UnitsManagerView />
          </div>
        ) : null}

        {/* ── 5) سجل التدقيق ── */}
        {tab === 'audit' ? (
          <div className="cc-grid">
            <CentralAuditPanel />
            <OfflineConflictsPanel />
            <section className="cc-card">
              <h2 className="cc-card-title">
                <History size={16} aria-hidden /> تغييرات الإعدادات (قبل / بعد)
              </h2>
              <p className="cc-card-sub">
                كل تعديل يُسجَّل فورًا بالقيمة القديمة والجديدة والمنفّذ والتوقيت، ويُعرض هنا كفروق مقروءة.
              </p>
              <div className="cc-log">
                {localLog.length === 0 ? (
                  <div className="cc-empty">لا توجد تغييرات مسجّلة بعد — عدّل أي إعداد وسيظهر هنا.</div>
                ) : (
                  localLog.slice(0, 60).map((entry) => (
                    <div className="cc-log-row" key={entry.id}>
                      <div>
                        <div className="cc-row-name">{entry.labelAr}</div>
                        <div className="cc-row-code">
                          {entry.engine}.{entry.key} · {entry.actor}
                        </div>
                      </div>
                      <div className="cc-diff" dir="ltr">
                        <span className="cc-diff-old">{formatValue(entry.oldValue)}</span>
                        <span aria-hidden>→</span>
                        <span className="cc-diff-new">{formatValue(entry.newValue)}</span>
                      </div>
                      <div className="cc-log-time">{formatDateTime(entry.at)}</div>
                      <div />
                    </div>
                  ))
                )}
              </div>
              <div className="cc-section-head">
                <h3>تحديث السجل</h3>
                <button type="button" className="cc-btn" data-tone="ghost" onClick={() => setLogVersion((v) => v + 1)}>
                  <RotateCcw size={14} aria-hidden /> إعادة القراءة
                </button>
              </div>
            </section>

            <AuditLogsView />
          </div>
        ) : null}

        <p className="cc-note cc-mt">
          كل القيم محفوظة فورًا في localStorage (بدون وميض) ثم تُزامَن مع الخادم عند توفره. مصدر الحقيقة للأنواع
          والافتراضيات: <span className="cc-color-code">src/design/system/control/specs.ts</span>.
        </p>
      </div>
    </div>
  );
}

/**
 * تعارض حدود المخزون أثناء العمل دون إنترنت
 * (`permissions_workflow.flagOfflineThresholdConflicts`).
 * يُسجَّل من شاشة المواد الخام لما تكون الشبكة فاصلة، ويُعرض هنا للمراجعة والمسح.
 */
function OfflineConflictsPanel() {
  const [rows, setRows] = React.useState<ThresholdConflict[]>([]);
  const [enabled, setEnabled] = React.useState(true);

  React.useEffect(() => {
    const load = () => {
      setRows(listOfflineThresholdConflicts());
      setEnabled(offlineConflictsEnabled());
    };
    /* القراءة من localStorage بعد الرسم — ميكروتاسك، بلا setState متزامن داخل effect */
    queueMicrotask(load);
    window.addEventListener('bravo:offline-conflicts-changed', load);
    return () => window.removeEventListener('bravo:offline-conflicts-changed', load);
  }, []);

  return (
    <section className="cc-card">
      <h2 className="cc-card-title">
        <History size={16} aria-hidden /> تعارضات حدود المخزون دون إنترنت
      </h2>
      <p className="cc-card-sub">
        {enabled
          ? 'كل صنف وصل للحد الأدنى أو أقل أثناء انقطاع الشبكة يُسجَّل هنا لمراجعته عند عودة الاتصال.'
          : 'الإعداد «تسجيل تعارض حدود العمل دون إنترنت» مغلق — لن تُسجَّل تعارضات جديدة.'}
      </p>
      <div className="cc-log">
        {rows.length === 0 ? (
          <div className="cc-empty">لا توجد تعارضات مسجّلة — لا شيء يحتاج مراجعة.</div>
        ) : (
          rows.slice(0, 60).map((row) => (
            <div className="cc-log-row" key={row.id}>
              <div>
                <div className="cc-row-name">{row.name}</div>
                <div className="cc-row-code">
                  {row.kind === 'raw' ? 'مادة خام' : 'منتج'} · الحد الأدنى {row.min}
                </div>
              </div>
              <div className="cc-diff" dir="ltr">
                <span className="cc-diff-old">{row.min}</span>
                <span aria-hidden>←</span>
                <span className="cc-diff-new">{row.stock}</span>
              </div>
              <div className="cc-log-time">{formatDateTime(row.at)}</div>
              <div />
            </div>
          ))
        )}
      </div>
      <div className="cc-section-head">
        <h3>{rows.length > 0 ? `عدد التعارضات: ${rows.length}` : 'السجل فاضي'}</h3>
        <button
          type="button"
          className="cc-btn"
          data-tone="ghost"
          onClick={() => {
            clearOfflineThresholdConflicts();
            setRows([]);
          }}
        >
          <RotateCcw size={14} aria-hidden /> مسح السجل
        </button>
      </div>
    </section>
  );
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  return String(value);
}
