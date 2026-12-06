'use client';

import React, { useEffect, useState } from 'react';
import { Bell, Save } from 'lucide-react';
import { HeaderActionButton } from '@/design/primitives/Button';
import { Checkbox } from '@/design/primitives/field/ChoiceFields';
import { useToast } from '@/design/primitives/feedback/Toast';
import { putSetting } from '@/lib/client-csrf';
import {
  DEFAULT_NOTIFICATION_PREFS,
  NOTIFICATION_PREFS_KEY,
  normalizeNotificationPrefs,
  type NotificationPrefs,
} from '@/lib/notification-prefs';
import { CardShell } from '@/design/primitives/Card';

import SettingsCardHead from './SettingsCardHead';
export function NotificationSettingsSection() {
  const toast = useToast();
  const [prefs, setPrefs] = useState<NotificationPrefs>(DEFAULT_NOTIFICATION_PREFS);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void fetch(`/api/settings?key=${NOTIFICATION_PREFS_KEY}`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((j: { values?: Record<string, unknown> }) => setPrefs(normalizeNotificationPrefs(j?.values?.[NOTIFICATION_PREFS_KEY])))
      .catch(() => undefined);
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      const res = await putSetting(NOTIFICATION_PREFS_KEY, prefs);
      const json = res ? ((await res.json().catch(() => null)) as { success?: boolean; error?: string } | null) : null;
      if (!res || !res.ok || !json?.success) {
        toast.error('تعذر الحفظ', json?.error || 'تحقق من تسجيل الدخول');
        return;
      }
      window.dispatchEvent(new Event('bravo-notification-prefs-changed'));
      toast.success('تم الحفظ', 'تم حفظ إعدادات الإشعارات');
    } finally {
      setSaving(false);
    }
  };

  return (
    <CardShell>
      <SettingsCardHead icon={Bell} title="الإشعارات" subtitle="تفضيلات التنبيهات والصوت" />
      <div className="card-body space-y-4">
        <Checkbox label="تشغيل صوت عند وصول إشعار جديد" checked={prefs.sound} onChange={(v) => setPrefs({ ...prefs, sound: v })} />
        <Checkbox label="تنبيه المخزون المنخفض (مواد خام، عبوات، منتجات)" checked={prefs.lowStock} onChange={(v) => setPrefs({ ...prefs, lowStock: v })} />
        <Checkbox label="تنبيه الديون المتأخرة" checked={prefs.overdueDebts} onChange={(v) => setPrefs({ ...prefs, overdueDebts: v })} />
        <HeaderActionButton
          label={saving ? 'جاري الحفظ...' : 'حفظ الإشعارات'}
          icon={<Save size={20} />}
          color="var(--sc)"
          colorLight="var(--sc)"
          index={0}
          onClick={() => void save()}
        />
      </div>
    </CardShell>
  );
}
