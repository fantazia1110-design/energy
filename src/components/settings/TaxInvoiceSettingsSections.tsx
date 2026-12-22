'use client';
import { Field } from '@/design/system';

import React, { useEffect, useRef, useState } from 'react';
import { Calculator, Receipt, Save } from 'lucide-react';
import { HeaderActionButton } from '@/design/primitives/Button';
import NumberField from '@/design/primitives/field/NumberField';
import { TextField } from '@/design/primitives/Field';
import { Checkbox } from '@/design/primitives/field/ChoiceFields';
import { useToast } from '@/design/primitives/feedback/Toast';
import { putSetting } from '@/lib/client-csrf';
import {
  DEFAULT_INVOICE_PRINT_SETTINGS,
  INVOICE_PRINT_SETTING_KEY,
  normalizeInvoicePrintSettings,
  type InvoicePrintSettings,
} from '@/lib/invoice-print-settings';
import { CardShell } from '@/design/primitives/Card';

import SettingsCardHead from './SettingsCardHead';
/* قراءة تميّز «فشل القراءة» عن «لا قيمة محفوظة»: الحفظ بعد فشل قراءة
   كان يمسح القيمة المحفوظة بالافتراضية المعروضة (ضريبة 0 / ملاحظة فارغة). */
async function readSetting(key: string): Promise<{ ok: boolean; value: unknown }> {
  try {
    const res = await fetch(`/api/settings?key=${encodeURIComponent(key)}`, { cache: 'no-store' });
    const json = (await res.json().catch(() => null)) as
      | { success?: boolean; values?: Record<string, unknown> }
      | null;
    if (!res.ok || !json?.success) return { ok: false, value: null };
    return { ok: true, value: json.values?.[key] ?? null };
  } catch {
    return { ok: false, value: null };
  }
}

function useLoadedGuard(toast: ReturnType<typeof useToast>) {
  const [loaded, setLoaded] = useState(false);
  const loadedRef = useRef(false);
  const markLoaded = () => { loadedRef.current = true; setLoaded(true); };
  const guard = (): boolean => {
    if (loadedRef.current) return true;
    toast.warning('جارٍ التحميل', 'انتظر تحميل القيمة المحفوظة قبل الحفظ حتى لا تُمسح.');
    return false;
  };
  return { loaded, markLoaded, guard };
}

async function writeSetting(key: string, value: unknown): Promise<string | null> {
  try {
    const res = await putSetting(key, value);
    if (!res) return 'تعذر استرجاع رمز التحقق — تحقق من تسجيل الدخول';
    const json = (await res.json().catch(() => null)) as { success?: boolean; error?: string } | null;
    return res.ok && json?.success ? null : json?.error || 'حدث خطأ أثناء الحفظ';
  } catch {
    return 'تعذر الاتصال بالخادم';
  }
}

/** الضريبة الافتراضية — نفس مفتاح `pos.tax_percentage` الذي يقرؤه الكاشير. */
export function TaxSettingsSection() {
  const toast = useToast();
  const [value, setValue] = useState('0');
  const [saving, setSaving] = useState(false);
  const { loaded, markLoaded, guard } = useLoadedGuard(toast);
  const dirtyRef = useRef(false);

  useEffect(() => {
    void readSetting('pos.tax_percentage').then(({ ok, value: v }) => {
      if (!ok) return; // الحفظ يفضل مقفولًا بدل مسح المحفوظ بالصفر الافتراضي
      if (!dirtyRef.current && (typeof v === 'number' || typeof v === 'string')) setValue(String(v));
      markLoaded();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = async () => {
    if (!guard()) return;
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0 || n > 100) {
      toast.warning('نسبة غير صحيحة', 'أدخل نسبة بين 0 و 100.');
      return;
    }
    setSaving(true);
    const error = await writeSetting('pos.tax_percentage', n);
    setSaving(false);
    if (error) toast.error('تعذر الحفظ', error);
    else toast.success('تم حفظ الضريبة', `${n}%`);
  };

  return (
    <CardShell>
      <SettingsCardHead icon={Calculator} title="الضرائب" subtitle="نسبة الضريبة الافتراضية" />
      <div className="card-body space-y-5">
        <Field label="نسبة الضريبة الافتراضية (%)" className="max-w-xs mb-2 block">
          <NumberField value={value} onChange={(v) => { dirtyRef.current = true; setValue(v); }} ariaLabel="نسبة الضريبة الافتراضية" />
        </Field>
        <p className="text-xs">تُستخدم كنسبة ابتدائية في شاشة الكاشير، ويمكن تغييرها في كل عملية بيع.</p>
        <HeaderActionButton
          label={saving ? 'جاري الحفظ...' : 'حفظ'}
          icon={<Save size={20} />}
          color="var(--sc)" colorLight="var(--sc)" index={0}
          disabled={!loaded || saving}
          onClick={() => void save()}
        />
      </div>
    </CardShell>
  );
}

/** إعدادات طباعة الفاتورة — تقرأها صفحة /print/invoice/[id]. */
export function InvoiceSettingsSection() {
  const toast = useToast();
  const [form, setForm] = useState<InvoicePrintSettings>(DEFAULT_INVOICE_PRINT_SETTINGS);
  const [saving, setSaving] = useState(false);
  const { loaded, markLoaded, guard } = useLoadedGuard(toast);
  const dirtyKeysRef = useRef<Set<keyof InvoicePrintSettings>>(new Set());
  const setField = <K extends keyof InvoicePrintSettings>(key: K, v: InvoicePrintSettings[K]) => {
    dirtyKeysRef.current.add(key);
    setForm((prev) => ({ ...prev, [key]: v }));
  };

  useEffect(() => {
    void readSetting(INVOICE_PRINT_SETTING_KEY).then(({ ok, value: v }) => {
      if (!ok) return; // لا حفظ فوق المحفوظ بقيم افتراضية بعد فشل قراءة
      const stored = normalizeInvoicePrintSettings(v);
      setForm((prev) => {
        const next = { ...stored };
        for (const k of dirtyKeysRef.current) (next as Record<string, unknown>)[k] = prev[k];
        return next;
      });
      markLoaded();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = async () => {
    if (!guard()) return;
    setSaving(true);
    const error = await writeSetting(INVOICE_PRINT_SETTING_KEY, form);
    setSaving(false);
    if (error) toast.error('تعذر الحفظ', error);
    else toast.success('تم حفظ إعدادات الفاتورة');
  };

  return (
    <CardShell>
      <SettingsCardHead icon={Receipt} title="إعدادات الفواتير" subtitle="الملاحظات والشروط الافتراضية للفواتير" />
      <div className="card-body space-y-5">
        <TextField
          label="الملاحظة الافتراضية على الفاتورة"
          value={form.defaultNote}
          onChange={(v) => setField('defaultNote', v)}
          maxLength={300}
          hint="تظهر عند عدم وجود ملاحظة على الفاتورة نفسها."
        />
        <div className="space-y-3">
          <Checkbox label="إظهار الشروط والأحكام في الطباعة" checked={form.showTerms} onChange={(v) => setField('showTerms', v)} />
          <Checkbox label="إظهار خانات التوقيع في الطباعة" checked={form.showSignatures} onChange={(v) => setField('showSignatures', v)} />
        </div>
        <HeaderActionButton
          label={saving ? 'جاري الحفظ...' : 'حفظ'}
          icon={<Save size={20} />}
          color="var(--sc)" colorLight="var(--sc)" index={0}
          disabled={!loaded || saving}
          onClick={() => void save()}
        />
      </div>
    </CardShell>
  );
}
