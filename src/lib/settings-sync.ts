'use client';

/**
 * مزامنة إعدادات العرض (الأرقام، العملة، الوحدات، التاريخ، أسماء المواد) مع قاعدة البيانات.
 * - المصدر المركزي: جدول settings (مفاتيح display.*). localStorage بقى نسخة سريعة فقط.
 * - الكتابة: كل setter محلي يستدعي pushLocalSetting فيُرفع نفس النص المحفوظ.
 * - القراءة: hydrateSettingsFromServer مرة واحدة عند التشغيل؛ لو القيمة موجودة بالخادم تحل محل المحلي،
 *   ولو غير موجودة وفي الجهاز قيمة، تُرفع (ترحيل أول من قيم الجهاز الحالية).
 *
 * ضمانات المزامنة:
 * - أي تغيير قبل انتهاء القراءة الأولى لا يضيع ولا يُدهس بقيمة الخادم: يُعلَّم «متسخًا»
 *   ويُرفع بعد القراءة (القيمة الأحدث من المستخدم تغلب).
 * - الرفع لكل مفتاح متسلسل (طلب واحد في الطريق): التعديلات المتتابعة لا تصل الخادم
 *   بترتيب معكوس فترجع القيمة القديمة بعد إعادة التحميل.
 * - الترحيل من الجهاز لا يحدث إلا لو قراءة الخادم نجحت فعلًا؛ فشل القراءة
 *   (انقطاع/جلسة/قاعدة غير مهيأة) لا يحوّل قيم الجهاز القديمة إلى «حقيقة» تدهس الخادم.
 */
import { putSetting } from '@/lib/client-csrf';

export const DISPLAY_SETTING_KEYS: Record<string, string> = {
  bravo_number_format_v1: 'display.number_format',
  bravo_program_currency_v1: 'display.program_currency',
  bravo_currencies_v1: 'display.currencies',
  bravo_currencies_rates_refreshed_at_v1: 'display.currencies_rates_refreshed_at',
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
/** مفاتيح غيّرها المستخدم قبل انتهاء القراءة الأولى — تُرفع بعدها ولا تُدهس */
const dirtyBeforeHydrate = new Set<string>();
/** أحدث قيمة بانتظار الرفع لكل مفتاح (تُستبدل بالأحدث دائمًا) */
const pending = new Map<string, string>();
/** مفاتيح لها طلب رفع جارٍ حاليًا */
const inFlight = new Set<string>();
let onlineListenerReady = false;

function ensureOnlineRetry(): void {
  if (onlineListenerReady || typeof window === 'undefined') return;
  onlineListenerReady = true;
  window.addEventListener('online', () => {
    for (const localKey of [...pending.keys()]) flush(localKey);
  });
}

/** يرفع أحدث قيمة معلّقة لمفتاح واحد، متسلسلًا مع أي رفع جارٍ لنفس المفتاح. */
function flush(localKey: string): void {
  const dbKey = DISPLAY_SETTING_KEYS[localKey];
  if (!dbKey || inFlight.has(localKey)) return;
  const raw = pending.get(localKey);
  if (raw === undefined) return;
  if (known.get(dbKey) === raw) {
    pending.delete(localKey);
    return;
  }
  inFlight.add(localKey);
  void putSetting(dbKey, raw)
    .then((res) => {
      if (!res || !res.ok) {
        /* تبقى معلّقة: تُعاد عند عودة الاتصال أو عند التعديل التالي،
           ولا تُعلَّم كأنها وصلت الخادم. */
        console.warn('تعذر حفظ إعداد العرض على الخادم (سجّل الدخول):', dbKey);
        return;
      }
      known.set(dbKey, raw);
      if (pending.get(localKey) === raw) pending.delete(localKey);
    })
    .catch(() => undefined)
    .finally(() => {
      inFlight.delete(localKey);
      /* لو وصل تعديل أحدث أثناء الرفع، ارفعه الآن — بالترتيب دائمًا */
      if (pending.has(localKey) && pending.get(localKey) !== known.get(dbKey)) flush(localKey);
    });
}

/** يرفع القيمة المحلية الحالية لمفتاح localStorage إلى القاعدة (تجاهل صامت لو لا توجد جلسة) */
export function pushLocalSetting(localKey: string): void {
  if (applying || typeof window === 'undefined') return;
  const dbKey = DISPLAY_SETTING_KEYS[localKey];
  if (!dbKey) return;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(localKey);
  } catch {
    return;
  }
  if (raw === null) return;
  ensureOnlineRetry();
  pending.set(localKey, raw);
  if (!hydrated) {
    dirtyBeforeHydrate.add(localKey);
    return;
  }
  flush(localKey);
}

/** يعيد مفاتيح localStorage التي تغيّرت بقيمة الخادم (ليعيد المستدعي تحميل الوحدات المقابلة) */
export async function hydrateSettingsFromServer(): Promise<string[]> {
  if (typeof window === 'undefined') return [];
  const changed: string[] = [];
  let readOk = false;
  try {
    const res = await fetch('/api/settings', { cache: 'no-store' });
    const json = (await res.json().catch(() => null)) as
      | { success?: boolean; database?: boolean; values?: Record<string, unknown> }
      | null;
    /* قراءة ناجحة فقط تصلح أساسًا للترحيل/الدهس. `database:false` يعني
       لا قاعدة أصلًا، و`success:false` خطأ خادم — في الحالتين نكمل محليًا. */
    readOk = res.ok && json?.success !== false && json?.database !== false;
    const values = readOk ? json?.values ?? {} : {};
    if (readOk) {
      for (const [localKey, dbKey] of Object.entries(DISPLAY_SETTING_KEYS)) {
        // jsonb يرجّع النص اللي شكله JSON ككائن؛ نعيده نصًا حتى يطابق قيمة localStorage
        const remoteVal = values[dbKey];
        const remote = typeof remoteVal === 'string' ? remoteVal : remoteVal != null ? JSON.stringify(remoteVal) : undefined;
        const local = window.localStorage.getItem(localKey);
        if (typeof remote === 'string' && remote.length > 0) {
          known.set(dbKey, remote);
          /* المستخدم غيّر القيمة أثناء القراءة: قيمته الأحدث تغلب وتُرفع،
             ولا ندهسها بقيمة الخادم الأقدم. */
          if (dirtyBeforeHydrate.has(localKey)) continue;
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
          /* ترحيل أول: الخادم فاضي والجهاز فيه قيمة — ارفعها */
          pending.set(localKey, local);
        }
      }
    }
  } catch {
    /* بلا خادم/جلسة: نكمل بقيم الجهاز، والتعديلات المعلّقة تُرفع عند عودة الاتصال */
  }
  hydrated = true;
  dirtyBeforeHydrate.clear();
  /* ارفع كل ما تراكم: تعديلات قبل القراءة + ترحيل أول */
  for (const localKey of [...pending.keys()]) flush(localKey);
  return changed;
}
