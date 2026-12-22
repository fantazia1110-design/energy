'use client';
import PageTabs from '@/design/primitives/PageTabs';

import { Field, FieldIcon } from '@/design/system';
import React, { useEffect, useRef, useState } from 'react';
import { refresh as refreshCurrencies, getProgramCurrencyCode, setBaseCurrency } from '@/lib/currencies';
import { moduleCssVars } from '@/config/sections';
import { MoneyAmount } from '@/design/primitives/Text';
import { Settings, Building, Users, Shield, Layers, Ruler, Coins, Bell, Globe, Receipt, Calculator, Hash, Save, FlaskConical, History, Palette, Building2, MapPin, Phone, Mail, Image as ImageIcon, Smartphone, MonitorSmartphone, Check } from 'lucide-react';
import { t } from '@/lib/localization';
import { useSettings } from '@/components/providers/SettingsProvider';
import { formatNumber } from '@/lib/number-format';
import { setDateFormat as setGlobalDateFormat, type DateFormatId } from '@/lib/display-format';
import {
  MATERIAL_NAME_FIELDS,
  MATERIAL_NAME_LABELS,
  MATERIAL_NAME_PRESETS,
  matchedPreset,
  type MaterialNameField,
} from '@/lib/material-name-display';
import UnitsManagerView from '@/components/settings/UnitsManagerView';
import CurrenciesManagerView from '@/components/settings/CurrenciesManagerView';
import AuditLogsView from '@/components/settings/AuditLogsView';
import CategoriesManagerView from '@/components/settings/CategoriesManagerView';
import { TaxSettingsSection, InvoiceSettingsSection } from '@/components/settings/TaxInvoiceSettingsSections';
import { NotificationSettingsSection } from '@/components/settings/NotificationSettingsSection';
import AccountingModeSection from '@/components/settings/AccountingModeSection';
import { UsersSection, RolesSection } from '@/components/settings/UsersRolesSections';
import Select from '@/design/primitives/field/Select';
import { useToast } from '@/design/primitives/feedback/Toast';
import { FileInput, TextField } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import Img from '@/design/primitives/Image';
import { putSetting } from '@/lib/client-csrf';
import { CardShell, StatCard } from '@/design/primitives/Card';
import StatRow from '@/design/primitives/StatRow';

import SettingsCardHead from './SettingsCardHead';
import PageHeader from '@/components/shell/PageHeader';
import ControlCenter from '@/design/control/ControlCenter';
import { useDisplayMode, type DisplayMode } from '@/lib/display-mode';
interface SettingsSection {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
}

const settingsSections: SettingsSection[] = [
  {
    id: 'control',
    title: 'مركز التحكم',
    description: 'الثيمات والحركة والخطوط وكل التحكم المركزي',
    icon: <Palette size={24} />,
  },
  {
    id: 'organization',
    title: 'بيانات المؤسسة',
    description: 'إعدادات المؤسسة والشعار ومعلومات التواصل',
    icon: <Building size={24} />,
  },
  {
    id: 'users',
    title: 'المستخدمون',
    description: 'إدارة المستخدمين والصلاحيات',
    icon: <Users size={24} />,
  },
  {
    id: 'roles',
    title: 'الأدوار والصلاحيات',
    description: 'تعريف الأدوار وتحديد الصلاحيات',
    icon: <Shield size={24} />,
  },
  {
    id: 'categories',
    title: 'التصنيفات',
    description: 'إدارة تصنيفات المواد والمنتجات',
    icon: <Layers size={24} />,
  },
  {
    id: 'units',
    title: 'وحدات القياس',
    description: 'إدارة وحدات القياس والتحويلات',
    icon: <Ruler size={24} />,
  },
  {
    id: 'currencies',
    title: 'العملات',
    description: 'إدارة عملات البرنامج وأسعار الصرف — العملة الأساسية تُستخدم في كل الشاشات',
    icon: <Coins size={24} />,
  },
  {
    id: 'numbers',
    title: 'شكل الأرقام',
    description: 'التحكم الكامل في ظهور الأرقام والفواصل',
    icon: <Hash size={24} />,
  },
  {
    id: 'raw-materials',
    title: 'أسماء المواد الخام',
    description: 'اختيار الأسماء التي تظهر في جدول المواد الخام',
    icon: <FlaskConical size={24} />,
  },
  {
    id: 'invoice',
    title: 'إعدادات الفواتير',
    description: 'تخصيص شكل الفواتير والأرقام',
    icon: <Receipt size={24} />,
  },
  {
    id: 'tax',
    title: 'الضرائب',
    description: 'إعدادات الضرائب ونسبها',
    icon: <Calculator size={24} />,
  },
  {
    id: 'accounting-mode',
    title: 'الوضع المحاسبي',
    description: 'مبسط أو محاسبي — يحدد الشاشات المحاسبية الظاهرة',
    icon: <Calculator size={24} />,
  },
  {
    id: 'notifications',
    title: 'الإشعارات',
    description: 'إعدادات الإشعارات والتنبيهات',
    icon: <Bell size={24} />,
  },
  {
    id: 'language',
    title: 'اللغة',
    description: 'إعدادات اللغة والمنطقة',
    icon: <Globe size={24} />,
  },
  {
    id: 'audit',
    title: 'سجل التدقيق',
    description: 'عرض كل عمليات النظام (قراءة فقط)',
    icon: <History size={24} />,
  },
];

const DIGIT_OPTIONS: { value: 'western' | 'arabic'; label: string; sample: string }[] = [
  { value: 'western', label: 'أرقام غربية', sample: '0 1 2 3 4 5 6 7 8 9' },
  { value: 'arabic', label: 'أرقام عربية', sample: '٠ ١ ٢ ٣ ٤ ٥ ٦ ٧ ٨ ٩' },
];

const DECIMAL_OPTIONS: { value: '.' | ',' | '٫'; label: string }[] = [
  { value: '.', label: 'نقطة ( . )' },
  { value: ',', label: 'فاصلة ( , )' },
  { value: '٫', label: 'فاصلة عربية ( ٫ )' },
];

const THOUSANDS_OPTIONS: { value: '' | ',' | '.' | ' ' | '٬'; label: string }[] = [
  { value: ',', label: 'فاصلة ( , )' },
  { value: '.', label: 'نقطة ( . )' },
  { value: ' ', label: 'مسافة' },
  { value: '', label: 'بدون فاصل' },
];

const DEFAULT_ORG_DATA = {
  name: 'شركة برافو للصناعات الكيميائية',
  address: 'القاهرة - مدينة نصر',
  phone: '01012345678',
  email: 'info@bravo-factory.com',
  taxNumber: '123456789',
  currency: 'EGP',
};
type OrgProfile = typeof DEFAULT_ORG_DATA;

const UI_LANGUAGES = ['ar', 'en', 'fr'] as const;
type UiLanguage = (typeof UI_LANGUAGES)[number];

function isUiLanguage(value: unknown): value is UiLanguage {
  return typeof value === 'string' && (UI_LANGUAGES as readonly string[]).includes(value);
}

const DEFAULT_UI_SETTINGS: { uiLanguage: UiLanguage; dateFormat: string } = {
  uiLanguage: 'ar',
  dateFormat: 'dmy',
};
type UiSettings = typeof DEFAULT_UI_SETTINGS;

/**
 * قراءة إعداد واحد مع تمييز «فشل القراءة» عن «لا قيمة محفوظة»:
 * الحفظ بعد فشل قراءة كان يمسح القيم المحفوظة بالقيم الافتراضية المعروضة.
 */
async function fetchSetting<T>(key: string): Promise<{ ok: boolean; value: T | null }> {
  try {
    const res = await fetch(`/api/settings?key=${encodeURIComponent(key)}`, { cache: 'no-store' });
    const json = (await res.json().catch(() => null)) as
      | { success?: boolean; values?: Record<string, unknown> }
      | null;
    if (!res.ok || !json?.success) return { ok: false, value: null };
    return { ok: true, value: (json.values?.[key] ?? null) as T | null };
  } catch {
    return { ok: false, value: null };
  }
}

/** الكتابة المحمية الوحيدة للإعدادات — تُرجع رسالة الخطأ إن وُجدت. */
async function saveSetting(key: string, value: unknown): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await putSetting(key, value);
    if (!res) return { ok: false, error: 'تعذر استرجاع رمز التحقق — تحقق من تسجيل الدخول' };
    const json = await res.json().catch(() => null) as { success?: boolean; error?: string } | null;
    if (!res.ok || !json?.success) return { ok: false, error: json?.error || 'حدث خطأ أثناء الحفظ' };
    return { ok: true };
  } catch {
    return { ok: false, error: 'تعذر الاتصال بالخادم' };
  }
}

function applyUiLanguage(language: unknown) {
  if (typeof document === 'undefined') return;
  const lang = isUiLanguage(language) ? language : 'ar';
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
}

function OptionChips<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <Button
          bare
          key={String(opt.value)}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`px-4 py-2 dsr-chip text-sm font-bold border-2 transition-all ${
            value === opt.value
              ? 'bg-[var(--sc)] text-[color:var(--sys-surface)] border-[var(--sc)] shadow-md'
              : 'bg-[var(--bg-card,transparent)] text-[var(--text-main,var(--text-secondary))] border-[var(--border)] hover:border-[var(--sc)]'
          }`}
        >
          {opt.label}
        </Button>
      ))}
    </div>
  );
}

function DisplayModeSection() {
  const [mode, setMode] = useDisplayMode();
  const options: { value: DisplayMode; title: string; desc: string; icon: React.ReactNode }[] = [
    { value: 'phone', title: 'شكل الهاتف', desc: 'التصميم المعتاد للهاتف: أعمدة أساسية وتفاصيل عند الضغط على الصف', icon: <Smartphone size={26} /> },
    { value: 'desktop-phone', title: 'شكل الكمبيوتر بمقاسات الهاتف', desc: 'نفس ترتيب وشكل الكمبيوتر وكل الأعمدة، بمقاسات مريحة للهاتف', icon: <MonitorSmartphone size={26} /> },
  ];
  return (
    <CardShell>
      <SettingsCardHead icon={Smartphone} title="وضع العرض على الهاتف" subtitle="اختر الشكل، ويتطبق فورًا على كل البرنامج ويتحفظ" />
      <div className="card-body">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="وضع العرض على الهاتف">
          {options.map((opt) => {
            const active = mode === opt.value;
            return (
              <button key={opt.value} type="button" role="radio" aria-checked={active}
                onClick={() => setMode(opt.value)}
                className={`relative flex w-full flex-col items-center gap-2 rounded-2xl p-4 text-center border-2 transition-all ${active ? 'border-[var(--sc)] shadow-md' : 'border-[var(--border)] hover:border-[var(--sc)]'}`}
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', ...(active ? { background: 'color-mix(in srgb, var(--sc) 12%, transparent)' } : {}) }}>
                {active && <span className="dm-check absolute top-2 left-2 flex h-6 w-6 items-center justify-center rounded-full text-[color:var(--sys-surface)]" style={{ background: 'var(--sc)' }}><Check size={14} /></span>}
                <span className="flex w-full flex-col items-center gap-2">
                  <span style={{ color: 'var(--sc)' }}>{opt.icon}</span>
                  <span className="block w-full text-sm font-extrabold leading-snug">{opt.title}</span>
                  <span className="block w-full text-xs leading-relaxed text-[var(--text-muted)]">{opt.desc}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </CardShell>
  );
}

function NumbersFormatSection() {
  const { numberFormatConfig, updateNumberFormat } = useSettings();
  const cfg = numberFormatConfig;
  const previewNum = formatNumber(1234567.891);
  const previewPrice = formatNumber(9500);
  const previewInt = formatNumber(42, 0);

  return (
    <CardShell>
      <SettingsCardHead icon={Hash} title="شكل الأرقام" subtitle="طريقة عرض الأرقام والكسور في كل البرنامج" />
      <div className="card-body space-y-7">
        {/* معاينة حية */}
        <div
          className="dsr-control p-5 border-2 stv-auto-1"
          
          dir="ltr"
         style={{ ['--stv-dyn-1' as string]: 'var(--sc)', ['--stv-dyn-2' as string]: 'color-mix(in srgb, var(--sc) 6%, transparent)' }}>
          <p className="text-xs font-bold mb-1 stv-auto-2"  dir="rtl" style={{ ['--stv-dyn-3' as string]: 'var(--text-muted)' }}>
            معاينة مباشرة — تُطبق على كل أرقام البرنامج:
          </p>
          <p className="font-black stv-auto-3"  style={{ ['--stv-dyn-1' as string]: 'var(--sc)' }}>
            {previewNum}
          </p>
          <div className="flex flex-wrap gap-x-8 gap-y-1 mt-2 text-sm font-bold stv-auto-4"  style={{ ['--stv-dyn-4' as string]: 'var(--text-secondary)' }}>
            <span dir="ltr"><MoneyAmount plain value={previewPrice} /></span>
            <span dir="ltr">{previewInt} قطعة</span>
          </div>
        </div>

        {/* شكل الأرقام */}
        <Field label="شكل الأرقام" className="mb-3 block">
          <OptionChips
            options={DIGIT_OPTIONS.map((o) => ({ value: o.value, label: `${o.label} — ${o.sample}` }))}
            value={cfg.digits}
            onChange={(v) => updateNumberFormat({ digits: v })}
          />
        </Field>

        {/* الخانات العشرية */}
          <Field
            className="mb-3 block"
            label={<>
              عدد الخانات العشرية — مثال: {cfg.digits === 'arabic' ? '١٠٠٠' : '1000'} بدون كسور،{' '}
              {cfg.digits === 'arabic' ? '١٫٠' : '1.0'} خانة واحدة، وهكذا
            </>}
          >
          <OptionChips
            options={[0, 1, 2, 3, 4].map((n) => ({
              value: n,
              label:
                n === 0
                  ? 'بدون كسور — 1000'
                  : n === 1
                    ? 'خانة واحدة — 1000.0'
                    : n === 2
                      ? 'خانتان — 1000.00'
                      : `${n} خانات — 1000.${'0'.repeat(n)}`,
            }))}
            value={cfg.decimals}
            onChange={(v) => updateNumberFormat({ decimals: Number(v) })}
          />
        </Field>

        {/* فاصل الكسور */}
        <Field label="فاصل الجزء العشري" className="mb-3 block">
          <OptionChips options={DECIMAL_OPTIONS} value={cfg.decimalSeparator as '.' | ',' | '٫'} onChange={(v) => updateNumberFormat({ decimalSeparator: v })} />
        </Field>

        {/* فاصل الآلاف */}
        <Field label="فاصل آلاف (يوضع بين كل ثلاثة أرقام)" className="mb-3 block">
          <OptionChips options={THOUSANDS_OPTIONS} value={cfg.thousandsSeparator as '' | ',' | '.' | ' ' | '٬'} onChange={(v) => updateNumberFormat({ thousandsSeparator: v })} />
        </Field>

        {/* أمثلة سريعة */}
        <div className="dsr-chip p-4 bg-[var(--surface-hover,var(--border))]">
          <p className="text-sm font-bold mb-2">أمثلة على اختيارك الحالي:</p>
          <ul className="space-y-1 text-sm stv-auto-4"  style={{ ['--stv-dyn-4' as string]: 'var(--text-secondary)' }}>
            <li>• السعر: <span className="font-black" dir="ltr"><MoneyAmount plain value={1250000} /></span></li>
            <li>• الكمية: <span className="font-black num-text" dir="ltr">{formatNumber(750.5)}</span></li>
            <li>• رصيد عميل سالب: <span className="font-black" dir="ltr"><MoneyAmount plain value={-3200.75} /></span></li>
          </ul>
        </div>

        <p className="text-xs stv-auto-2"  style={{ ['--stv-dyn-3' as string]: 'var(--text-muted)' }}>
          يُحفظ الاختيار ويُطبق فوراً في كل الشاشات: الفواتير، المخزون، الأسعار، الديون والإحصائيات.
        </p>
      </div>
    </CardShell>
  );
}
/** عيّنة لمعاينة شكل الخلية حسب الاختيار الحالي */
const NAME_PREVIEW: Record<MaterialNameField, string> = {
  ar: 'تكسابون',
  en: 'Sodium Laureth Sulfate',
  sci: 'Sodium Laureth Sulfate',
  inci: 'Sodium Laureth Sulfate',
};

function MaterialNamesSection() {
  const { materialNameFields, setMaterialNameFields, toggleMaterialNameField } = useSettings();
  const active = matchedPreset(materialNameFields);
  /* الجدول بيعرض اسم واحد فقط = أول اسم مفعّل متوفّر بالترتيب (عربي ← إنجليزي ← علمي ← INCI) */
  const shownField: MaterialNameField | null = materialNameFields[0] ?? null;
  /* نفس شكل الجدول: اسم واحد ← بدون شارة نوع + توسيط */
  const centerStyle = { alignItems: 'center', textAlign: 'center' as const };

  return (
    <CardShell>
      <SettingsCardHead icon={FlaskConical} title="أسماء المواد الخام" subtitle="الأسماء المختصرة للمواد في الجداول" />
      <div className="card-body space-y-7">
        {/* معاينة حية — نفس تنسيق خلية الجدول */}
        <div
          className="dsr-control p-4 border-2 stv-auto-1"
          
         style={{ ['--stv-dyn-1' as string]: 'var(--sc)', ['--stv-dyn-2' as string]: 'color-mix(in srgb, var(--sc) 6%, transparent)' }}>
          <p className="text-xs font-bold mb-2 stv-auto-2"  style={{ ['--stv-dyn-3' as string]: 'var(--text-muted)' }}>
            معاينة مباشرة — كما سيظهر اسم المادة في الجدول:
          </p>
          <div className="rm-name-cell stv-auto-5"  style={{ ...centerStyle }}>
            {shownField ? (
              <div className="rm-name-row stv-auto-6" >
                <span className="rm-name-main" dir={shownField === 'ar' ? 'rtl' : 'ltr'}>
                  {NAME_PREVIEW[shownField]}
                </span>
              </div>
            ) : (
              <span className="text-sm font-bold stv-auto-2"  style={{ ['--stv-dyn-3' as string]: 'var(--text-muted)' }}>
                لا يوجد
              </span>
            )}
          </div>
        </div>

        {/* اختصارات جاهزة */}
        <Field label="اختصارات سريعة" className="mb-3 block">
          <OptionChips
            options={MATERIAL_NAME_PRESETS.map((p) => ({ value: p.id, label: p.label }))}
            value={active ?? '__custom__'}
            onChange={(id) => {
              const preset = MATERIAL_NAME_PRESETS.find((p) => p.id === id);
              if (preset) setMaterialNameFields([...preset.fields]);
            }}
          />
          {active === null && (
            <p className="text-xs font-bold mt-2 stv-auto-4"  style={{ ['--stv-dyn-4' as string]: 'var(--text-secondary)' }}>
              اختيارك مخصص — اختر كل اسم تريده يدوياً بالأسفل.
            </p>
          )}
        </Field>

        {/* اختيار كل اسم على حدة */}
        <Field label="الأسماء المسموح بها" className="mb-2 block">
          <p className="text-xs font-bold mb-3 stv-auto-4"  style={{ ['--stv-dyn-4' as string]: 'var(--text-secondary)' }}>
            الجدول بيعرض <strong>اسم واحد فقط</strong> لكل مادة، والافتراضي بيتبع لغة البرنامج:
            العربي أولاً في الواجهة العربية، والإنجليزي أولاً في الإنجليزية (ثم العلمي ← INCI).
            والاسم يظهر في الجدول <strong>بدون شارة نوع ومتوسّط</strong> في الخلية.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {MATERIAL_NAME_FIELDS.map((f) => {
              const on = materialNameFields.includes(f);
              return (
                <Button
                  bare
                  key={f}
                  type="button"
                  onClick={() => toggleMaterialNameField(f, !on)}
                  ariaPressed={on}
                  className={`flex items-center gap-3 p-3 dsr-chip border-2 text-right transition-all ${
                    on
                      ? 'bg-[var(--sc)] text-[color:var(--sys-surface)] border-[var(--sc)] shadow-md'
                      : 'bg-[var(--bg-card,transparent)] text-[var(--text-main,var(--text-secondary))] border-[var(--border)] hover:border-[var(--sc)]'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded flex items-center justify-center text-xs font-black shrink-0 ${
                      on ? 'bg-[color:var(--sys-surface)] text-[var(--sc)]' : 'border-2 border-[var(--border)]'
                    }`}
                  >
                    {on ? '✓' : ''}
                  </span>
                  <span className="flex-1">
                    <span className="block text-sm font-bold">{MATERIAL_NAME_LABELS[f]}</span>
                    <span className="block text-xs font-medium opacity-80" dir={f === 'ar' ? 'rtl' : 'ltr'}>
                      {f === 'ar' ? 'تكسابون' : 'Sodium Laureth Sulfate'}
                    </span>
                  </span>
                </Button>
              );
            })}
          </div>
        </Field>

        <p className="text-xs stv-auto-2"  style={{ ['--stv-dyn-3' as string]: 'var(--text-muted)' }}>
          يُحفظ الاختيار ويُطبق فوراً على جدول المواد الخام في كل الأقسام (منظفات، عطور، تجميل).
        </p>
      </div>
    </CardShell>
  );
}

export default function SettingsView() {
  const toast = useToast();
  const { numberLocale, setNumberLocale } = useSettings();
  // تغيير إعدادات الأرقام يعيد بناء الصفحة (لتحديث كل الأرقام فوراً) —
  // لذلك نحفظ القسم المفتوح حتى لا يرجع المستخدم لأول قسم
  // تهيئة آمنة للسيرفر: نبدأ بالقيمة الافتراضية دائمًا (منع Hydration mismatch)،
  // ثم نقرأ الاستعلام/الجلسة بعد التحميل في useEffect.
  const [activeSection, setActiveSection] = useState('organization');
  useEffect(() => {
    const fromQuery = new URLSearchParams(window.location.search).get('section');
    let target: string | null = null;
    if (fromQuery && settingsSections.some((s) => s.id === fromQuery)) target = fromQuery;
    else {
      const saved = sessionStorage.getItem('bravo_settings_section');
      if (saved && settingsSections.some((s) => s.id === saved)) target = saved;
    }
    // تأخير دقيق للميكروتاسك: يفضّ الـ cascading render ويحافظ على Hydration
    if (target) queueMicrotask(() => setActiveSection(target as string));
  }, []);

  useEffect(() => {
    sessionStorage.setItem('bravo_settings_section', activeSection);
  }, [activeSection]);

  const [uiLanguage, setUiLanguage] = useState<UiLanguage>(DEFAULT_UI_SETTINGS.uiLanguage);
  const [dateFormat, setDateFormat] = useState(DEFAULT_UI_SETTINGS.dateFormat);
  const [orgData, setOrgData] = useState<OrgProfile>(DEFAULT_ORG_DATA);
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);
  const [savingOrg, setSavingOrg] = useState(false);
  const [savingLanguage, setSavingLanguage] = useState(false);
  const [savingLogo, setSavingLogo] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);
  /* الحفظ مقفول حتى تنتهي قراءة القيم المحفوظة بنجاح — الشاشة تبدأ
     بالقيم الافتراضية، وحفظها قبل التحميل يمسح بيانات المؤسسة/اللغة. */
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [settingsLoadFailed, setSettingsLoadFailed] = useState(false);
  const settingsLoadedRef = useRef(false);
  /* حقول عدّلها المستخدم أثناء التحميل لا تدهسها قيم الخادم عند وصولها */
  const dirtyOrgKeysRef = useRef<Set<keyof OrgProfile>>(new Set());
  const dirtyLanguageRef = useRef(false);
  const setOrgField = (key: keyof OrgProfile, value: string) => {
    dirtyOrgKeysRef.current.add(key);
    setOrgData((prev) => ({ ...prev, [key]: value }));
  };
  const guardSettingsLoaded = (): boolean => {
    if (settingsLoadedRef.current) return true;
    toast.warning(
      settingsLoadFailed ? 'تعذّر تحميل الإعدادات' : 'جارٍ التحميل',
      settingsLoadFailed
        ? 'فشلت قراءة الإعدادات المحفوظة — أعد تحميل الصفحة قبل الحفظ حتى لا تُمسح القيم الحالية.'
        : 'انتظر تحميل الإعدادات المحفوظة قبل الحفظ.',
    );
    return false;
  };

  // تحميل صامت للإعدادات المحفوظة — أي فشل يُبقي القيم الافتراضية
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [orgRes, logoRes, uiRes] = await Promise.all([
        fetchSetting<Partial<OrgProfile>>('organization.profile'),
        fetchSetting<string>('organization.logo'),
        fetchSetting<Partial<UiSettings>>('ui.language'),
      ]);
      if (cancelled) return;
      if (!orgRes.ok || !logoRes.ok || !uiRes.ok) {
        /* قراءة فاشلة: لا نعتمد الافتراضية ولا نسمح بالحفظ فوق المحفوظ */
        setSettingsLoadFailed(true);
        return;
      }
      const storedOrg = orgRes.value;
      const storedLogo = logoRes.value;
      const storedUi = uiRes.value;

      if (storedOrg && typeof storedOrg === 'object' && !Array.isArray(storedOrg)) {
        setOrgData((prev) => {
          const next = { ...prev };
          for (const key of Object.keys(next) as (keyof OrgProfile)[]) {
            if (dirtyOrgKeysRef.current.has(key)) continue;
            const value = storedOrg[key];
            if (typeof value === 'string') next[key] = value;
          }
          return next;
        });
      }
      if (typeof storedLogo === 'string' && storedLogo.startsWith('data:image/')) {
        setLogoDataUrl(storedLogo);
      }

      const storedLanguage = storedUi?.uiLanguage;
      const savedLanguage = isUiLanguage(storedLanguage)
        ? storedLanguage
        : DEFAULT_UI_SETTINGS.uiLanguage;
      const legacyDates: Record<string, string> = { 'dd/mm/yyyy': 'dmy', 'yyyy-mm-dd': 'ymd', 'mm/dd/yyyy': 'dmy' };
      const rawDate = typeof storedUi?.dateFormat === 'string' ? storedUi.dateFormat : '';
      const savedDateFormat = ['dmy', 'ymd', 'long'].includes(rawDate)
        ? rawDate
        : legacyDates[rawDate] ?? DEFAULT_UI_SETTINGS.dateFormat;
      if (!dirtyLanguageRef.current) {
        setUiLanguage(savedLanguage);
        setDateFormat(savedDateFormat);
        applyUiLanguage(savedLanguage);
      }
      settingsLoadedRef.current = true;
      setSettingsLoaded(true);
    })();
    return () => { cancelled = true; };
  }, []);

  const saveOrganization = async () => {
    if (savingOrg || !guardSettingsLoaded()) return;
    setSavingOrg(true);
    try {
      const result = await saveSetting('organization.profile', orgData);
      if (!result.ok) {
        toast.error('تعذر الحفظ', result.error || 'تعذر حفظ بيانات المؤسسة');
        return;
      }
      /* عملة المؤسسة هي عملة البرنامج: تطبيقها فعليًا (إعادة معايرة + عرض
         في كل الشاشات) لا مجرد حفظ نص في ملف المؤسسة. */
      if (orgData.currency && orgData.currency.toUpperCase() !== getProgramCurrencyCode().toUpperCase()) {
        const applied = setBaseCurrency(orgData.currency, (ok) => {
          if (!ok) {
            toast.warning(
              'حُفظ محليًا فقط',
              'تعذّرت مزامنة العملات مع الخادم — تحقق من الاتصال وتسجيل الدخول، وستبقى القيم على هذا الجهاز.',
            );
          }
        });
        if (!applied) {
          toast.warning('تعذر تعيين العملة', 'سعر صرف العملة المختارة غير صالح — حدّث أسعار العملات أولاً.');
          return;
        }
      }
      toast.success('تم الحفظ', 'تم حفظ بيانات المؤسسة بنجاح');
    } finally {
      setSavingOrg(false);
    }
  };

  const saveLanguage = async () => {
    if (savingLanguage || !guardSettingsLoaded()) return;
    setSavingLanguage(true);
    try {
      const value: UiSettings = { uiLanguage, dateFormat };
      const result = await saveSetting('ui.language', value);
      if (!result.ok) {
        toast.error('تعذر الحفظ', result.error || 'تعذر حفظ إعدادات اللغة');
        return;
      }
      applyUiLanguage(uiLanguage);
      setGlobalDateFormat(dateFormat as DateFormatId);
      toast.success('تم الحفظ', 'تم حفظ إعدادات اللغة وتنسيق التاريخ');
    } finally {
      setSavingLanguage(false);
    }
  };

  const persistLogo = async (file: File) => {
    if (!guardSettingsLoaded()) return;
    if (!['image/png', 'image/jpeg'].includes(file.type)) {
      toast.error('صورة غير صالحة', 'يرجى اختيار ملف PNG أو JPG');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('حجم الصورة كبير', 'الحد الأقصى لشعار المؤسسة هو 2MB');
      return;
    }
    if (savingLogo) return;
    setSavingLogo(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('read failed'));
        reader.readAsDataURL(file);
      });
      const result = await saveSetting('organization.logo', dataUrl);
      if (!result.ok) {
        toast.error('تعذر حفظ الشعار', result.error || 'تعذر حفظ الشعار');
        return;
      }
      setLogoDataUrl(dataUrl);
      toast.success('تم حفظ الشعار', 'تم تحديث شعار المؤسسة بنجاح');
    } catch {
      toast.error('تعذر قراءة الصورة', 'حاول اختيار صورة أخرى');
    } finally {
      setSavingLogo(false);
    }
  };

  const removeLogo = async () => {
    if (savingLogo || !guardSettingsLoaded()) return;
    setSavingLogo(true);
    try {
      const result = await saveSetting('organization.logo', null);
      if (!result.ok) {
        toast.error('تعذر إزالة الشعار', result.error || 'تعذر إزالة الشعار');
        return;
      }
      setLogoDataUrl(null);
      toast.success('تمت الإزالة', 'تمت إزالة شعار المؤسسة');
    } finally {
      setSavingLogo(false);
    }
  };

  // قائمة العملة تُبنى من قسم العملات — نفس المصدر المستخدم في العرض
  const [currencyChoices, setCurrencyChoices] = useState<{ code: string; name: string }[]>([]);
  useEffect(() => {
    const load = () =>
      setCurrencyChoices(
        refreshCurrencies().map((c) => ({
          code: c.code,
          name: (c.name && (typeof c.name === 'string' ? c.name : c.name.ar)) || c.code,
        }))
      );
    const t = window.setTimeout(load, 0);
    /* مزامنة الخادم/تعديل قسم العملات يحدّث القائمة والعدّاد فورًا */
    window.addEventListener('bravo:currency-changed', load);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('bravo:currency-changed', load);
    };
  }, []);

  const orgFields = [orgData.name, orgData.address, orgData.phone, orgData.email, orgData.taxNumber, orgData.currency];
  const orgFieldsCount = orgFields.length;
  const filledOrgFields = orgFields.filter((v) => String(v || '').trim().length > 0).length;

  return (
    <div data-section="settings" className="form-tinted" style={moduleCssVars('settings')}>
      <PageHeader icon={<Settings />} title={t('settings.title')} subtitle="إدارة إعدادات النظام" />
      <div className="space-y-6">
      <StatRow>
        <StatCard label="أقسام الإعدادات" value={settingsSections.length} icon={<Layers size={20} />} index={0} />
        <StatCard label="العملات المتاحة" value={currencyChoices.length} icon={<Coins size={20} />} index={1} />
        <StatCard label="الملف التعريفي" subtitle="حقول مكتملة" value={`${filledOrgFields} / ${orgFieldsCount}`} icon={<Building size={20} />} index={2} />
        <StatCard label="لغة الواجهة" value={uiLanguage === 'ar' ? 'العربية' : uiLanguage === 'en' ? 'English' : 'Français'} icon={<Globe size={20} />} index={3} />
      </StatRow>

        <DisplayModeSection />

        {/* أقسام الإعدادات — صف أفقي كامل العرض فوق المحتوى */}
        <CardShell>
          <div className="card-body p-3">
            <PageTabs
              dock={false}
              wrap
              ariaLabel="أقسام الإعدادات"
              active={activeSection}
              tabs={settingsSections.map((section) => ({ key: section.id, label: section.title, icon: section.icon }))}
              onChange={(id) => setActiveSection(id as typeof activeSection)}
            />
          </div>
        </CardShell>

        {/* محتوى الإعدادات */}
        <div className="min-w-0">
          {activeSection === 'control' && <ControlCenter />}

          {activeSection === 'organization' && (
            <CardShell>
              <SettingsCardHead icon={Building} title="بيانات المؤسسة" subtitle="اسم المؤسسة وبياناتها وشعارها" />
              <div className="card-body">
                <div className="form-grid-2">
                  <Field label={<><FieldIcon><Building2 size={15} /></FieldIcon>اسم المؤسسة</>} htmlFor="fld-settingsview-1" className="sm:col-span-2">
                    <TextField bare id="fld-settingsview-1"
                      type="text"
                      value={orgData.name}
                      onChange={(v) => setOrgField('name', v)}
                    />
                  </Field>
                  <Field label={<><FieldIcon><MapPin size={15} /></FieldIcon>العنوان</>} htmlFor="fld-settingsview-2" className="sm:col-span-2">
                    <TextField bare id="fld-settingsview-2"
                      type="text"
                      value={orgData.address}
                      onChange={(v) => setOrgField('address', v)}
                    />
                  </Field>
                  <Field label={<><FieldIcon><Phone size={15} /></FieldIcon>رقم الهاتف</>} htmlFor="fld-settingsview-3">
                    <TextField bare id="fld-settingsview-3"
                      type="tel"
                      value={orgData.phone}
                      onChange={(v) => setOrgField('phone', v)}
                    />
                  </Field>
                  <Field label={<><FieldIcon><Mail size={15} /></FieldIcon>البريد الإلكتروني</>} htmlFor="fld-settingsview-4">
                    <TextField bare id="fld-settingsview-4"
                      type="email"
                      value={orgData.email}
                      onChange={(v) => setOrgField('email', v)}
                    />
                  </Field>
                  <Field label={<><FieldIcon><Hash size={15} /></FieldIcon>الرقم الضريبي</>} htmlFor="fld-settingsview-5">
                    <TextField bare id="fld-settingsview-5"
                      type="text"
                      value={orgData.taxNumber}
                      onChange={(v) => setOrgField('taxNumber', v)}
                    />
                  </Field>
                  <Field label={<><FieldIcon><Coins size={15} /></FieldIcon>العملة</>} htmlFor="fld-settingsview-6">
                    <Select
                      value={orgData.currency}
                      onChange={(value) => setOrgField('currency', value)}
                      options={currencyChoices.map((c) => ({ value: c.code, label: `${c.name} (${c.code})` }))}
                      placeholder="اختر العملة"
                    />
                  </Field>
                  <Field label="شعار المؤسسة" icon={ImageIcon} className="sm:col-span-2">
                    <FileInput
                      inputRef={logoInputRef}
                      accept="image/png,image/jpeg"
                      ariaLabel="اختيار شعار المؤسسة"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.target.value = '';
                        if (file) void persistLogo(file);
                      }}
                    />
                    <div
                      className="border-2 border-dashed border-[var(--border)] dsr-chip p-8 text-center"
                      role="button"
                      tabIndex={0}
                      aria-label="اسحب شعار المؤسسة هنا أو انقر للاختيار"
                      onClick={() => logoInputRef.current?.click()}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          logoInputRef.current?.click();
                        }
                      }}
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={(event) => {
                        event.preventDefault();
                        const file = event.dataTransfer.files?.[0];
                        if (file) void persistLogo(file);
                      }}
                    >
                      <p className="text-[var(--text-muted)]">
                        اسحب الملف هنا أو انقر للاختيار
                      </p>
                      <p className="text-xs text-[var(--text-muted)] mt-2">
                        PNG, JPG بحد أقصى 2MB
                      </p>
                    </div>
                    {logoDataUrl && (
                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        <Img src={logoDataUrl} alt="شعار المؤسسة" className="h-16 w-16 dsr-chip object-contain" />
                        <Button variant="danger" size="sm" bare type="button" onClick={removeLogo} disabled={savingLogo || !settingsLoaded}>
                          إزالة الشعار
                        </Button>
                      </div>
                    )}
                  </Field>
                </div>
              </div>
              <div className="card-footer">
                <Button variant="save" bare type="button"  onClick={saveOrganization} disabled={savingOrg || !settingsLoaded}>
                  <Save size={18} />
                  حفظ التغييرات
                </Button>
              </div>
            </CardShell>
          )}

          {activeSection === 'categories' && <CategoriesManagerView />}

          {activeSection === 'accounting-mode' && <AccountingModeSection />}
          {activeSection === 'notifications' && <NotificationSettingsSection />}


          {activeSection === 'users' && <UsersSection />}

          {activeSection === 'roles' && <RolesSection />}

          {activeSection === 'tax' && <TaxSettingsSection />}

          {activeSection === 'invoice' && <InvoiceSettingsSection />}

          {activeSection === 'units' && <UnitsManagerView />}

          {activeSection === 'currencies' && <CurrenciesManagerView />}

          {activeSection === 'language' && (
            <CardShell>
              <SettingsCardHead icon={Globe} title="اللغة" subtitle="لغة الواجهة وتنسيق التاريخ" />
              <div className="card-body space-y-6">
                <Field label="لغة الواجهة">
                  <Select
                    value={uiLanguage}
                    onChange={(v) => { dirtyLanguageRef.current = true; setUiLanguage(isUiLanguage(v) ? v : 'ar'); }}
                    options={[
                      { value: 'ar', label: 'العربية' },
                      { value: 'en', label: 'English' },
                      { value: 'fr', label: 'Français' },
                    ]}
                    placeholder="لغة الواجهة"
                  />
                </Field>

                <Field label="تنسيق التاريخ">
                  <Select
                    value={dateFormat}
                    onChange={(v) => { dirtyLanguageRef.current = true; setDateFormat(v || 'dmy'); }}
                    options={[
                      { value: 'dmy', label: 'يوم/شهر/سنة (DD/MM/YYYY)' },
                      { value: 'ymd', label: 'سنة-شهر-يوم (YYYY-MM-DD)' },
                      { value: 'long', label: 'شهر عربي طويل (5 ديسمبر 2026)' },
                    ]}
                    placeholder="تنسيق التاريخ"
                  />
                </Field>

                <Field label="تنسيق الأرقام">
                  <Select
                    value={numberLocale === 'ar-EG' ? 'ar' : 'en'}
                    onChange={(value) =>
                      setNumberLocale(value === 'ar' ? 'ar-EG' : 'en-US')
                    }
                    options={[
                      { value: 'en', label: 'أرقام إنجليزية / غربية (0123456789)' },
                      { value: 'ar', label: 'أرقام عربية (٠١٢٣٤٥٦٧٨٩)' },
                    ]}
                    placeholder="تنسيق الأرقام"
                  />
                </Field>
              </div>
              <div className="card-footer">
                <Button variant="save" bare type="button"  onClick={saveLanguage} disabled={savingLanguage || !settingsLoaded}>
                  <Save size={18} />
                  حفظ التغييرات
                </Button>
              </div>
            </CardShell>
          )}

          {activeSection === 'numbers' && <NumbersFormatSection />}

          {activeSection === 'raw-materials' && <MaterialNamesSection />}

          {activeSection === 'audit' && <AuditLogsView />}

          {!['organization', 'units', 'currencies', 'language', 'numbers', 'raw-materials', 'audit', 'categories', 'tax', 'invoice', 'users', 'roles', 'accounting-mode', 'notifications', 'control'].includes(activeSection) && (
            <CardShell>
              <div className="card-body text-center py-12">
                <Settings size={48} className="mx-auto text-[var(--text-muted)] mb-4" />
                <h3 className="text-lg font-semibold mb-2">
                  {settingsSections.find((s) => s.id === activeSection)?.title}
                </h3>
                <p className="text-[var(--text-secondary)]">
                  هذا القسم قيد التطوير وسيكون متاحاً قريباً
                </p>
              </div>
            </CardShell>
          )}
        </div>
      </div>
    </div>
  );
}
