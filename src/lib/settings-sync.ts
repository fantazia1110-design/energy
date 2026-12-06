'use client';

/**
 * مزامنة إعدادات العرض (الأرقام، العملة، الوحدات، التاريخ، أسماء المواد) مع قاعدة البيانات.
 * - المصدر المركزي: جدول settings (مفاتيح display.*). localStorage بقى نسخة سريعة فقط.
 * - الكتابة: كل setter محلي يستدعي pushLocalSetting فيُرفع نفس النص المحفوظ.
 * - القراءة: hydrateSettingsFromServer مرة واحدة عند التشغيل؛ لو القيمة موجودة بالخادم تحل محل المحلي،
 *   ولو غير موجودة وفي الجهاز قيمة، تُرفع (ترحيل أول من قيم الجهاز الحالية).
 */
import { putSetting } from '@/lib/client-csrf';

export const DISPLAY_SETTING_KEYS: Record<string, string> = {
  bravo_number_format_v1: 'display.number_format',
  bravo_program_currency_v1: 'display.program_currency',
  bravo_currencies_v1: 'display.currencies',
  bravo_measurement_units_v1: 'display.measurement_units',
  bravo_date_format_v1: 'display.date_format',
  bravo_currency_style_v1: 'display.currency_style',
  bravo_notification_color_v1: 'display.notification_color',
  bravo_raw_material_name_display_v1: 'display.material_name',
};

let applying = false;
/** الدفع مؤجل لحد ما نقرأ قيم الخادم، حتى لا تمسح قيمة الجهاز القديمة قيمة الخادم */
let hydrated = false;
/** آخر قيمة معروفة بالخادم لكل مفتاح، لتجنب رفع نفس القيمة مرة تانية */
const known = new Map<string, string>();

/** يرفع القيمة المحلية الحالية لمفتاح localStorage إلى القاعدة (تجاهل صامت لو لا توجد جلسة) */
export function pushLocalSetting(localKey: string): void {
  if (applying || !hydrated || typeof window === 'undefined') return;
  const dbKey = DISPLAY_SETTING_KEYS[localKey];
  if (!dbKey) return;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(localKey);
  } catch {
    return;
  }
  if (raw === null || known.get(dbKey) === raw) return;
  void putSetting(dbKey, raw)
    .then((res) => {
      if (!res || !res.ok) console.warn('تعذر حفظ إعداد العرض على الخادم (سجّل الدخول):', dbKey);
      else known.set(dbKey, raw as string);
    })
    .catch(() => undefined);
}

/** يعيد مفاتيح localStorage التي تغيّرت بقيمة الخادم (ليعيد المستدعي تحميل الوحدات المقابلة) */
export async function hydrateSettingsFromServer(): Promise<string[]> {
  if (typeof window === 'undefined') return [];
  const changed: string[] = [];
  try {
    const res = await fetch('/api/settings', { cache: 'no-store' });
    const json = (await res.json()) as { values?: Record<string, unknown> };
    const values = json?.values ?? {};
    for (const [localKey, dbKey] of Object.entries(DISPLAY_SETTING_KEYS)) {
      // jsonb يرجّع النص اللي شكله JSON ككائن؛ نعيده نصًا حتى يطابق قيمة localStorage
      const remoteVal = values[dbKey];
      const remote = typeof remoteVal === 'string' ? remoteVal : remoteVal != null ? JSON.stringify(remoteVal) : undefined;
      const local = window.localStorage.getItem(localKey);
      if (typeof remote === 'string' && remote.length > 0) {
        known.set(dbKey, remote);
        if (remote !== local) {
          applying = true;
          try {
            window.localStorage.setItem(localKey, remote);
          } finally {
            applying = false;
          }
          changed.push(localKey);
        }
      } else if (local !== null) {
        hydrated = true;
        pushLocalSetting(localKey);
      }
    }
  } catch {
    /* بلا خادم/جلسة: نكمل بقيم الجهاز */
  }
  hydrated = true;
  return changed;
}
