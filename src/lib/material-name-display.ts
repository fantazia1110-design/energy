// ============================================================
// التحكم في أسماء المواد الخام التي تظهر في الجدول (من الإعدادات)
// ============================================================

import { pushLocalSetting } from '@/lib/settings-sync';

/** الحقول المتاحة لاسم المادة */
export type MaterialNameField = 'ar' | 'en' | 'sci' | 'inci';

export const MATERIAL_NAME_FIELDS: MaterialNameField[] = ['ar', 'en', 'sci', 'inci'];

/** التسميات العربية لكل حقل */
export const MATERIAL_NAME_LABELS: Record<MaterialNameField, string> = {
  ar: 'الاسم العربي',
  en: 'الاسم الإنجليزي',
  sci: 'الاسم العلمي',
  inci: 'اسم INCI',
};

export interface MaterialNameDisplayConfig {
  /** الحقول المفعّلة — الترتيب مهم: العربي ثم الإنجليزي ثم العلمي ثم INCI */
  fields: MaterialNameField[];
}

export const DEFAULT_MATERIAL_NAME_DISPLAY: MaterialNameDisplayConfig = {
  fields: ['ar', 'en', 'sci', 'inci'],
};

/** اختصارات جاهزة للقوائم في الإعدادات */
export const MATERIAL_NAME_PRESETS: { id: string; label: string; fields: MaterialNameField[] }[] = [
  { id: 'all', label: 'الكل', fields: ['ar', 'en', 'sci', 'inci'] },
  { id: 'ar', label: 'العربي فقط', fields: ['ar'] },
  { id: 'sci', label: 'العلمي فقط', fields: ['sci'] },
  { id: 'en', label: 'الإنجليزي فقط', fields: ['en'] },
  { id: 'inci', label: 'INCI فقط', fields: ['inci'] },
  { id: 'ar-sci', label: 'العربي + العلمي', fields: ['ar', 'sci'] },
  { id: 'ar-en', label: 'العربي + الإنجليزي', fields: ['ar', 'en'] },
];

const DISPLAY_KEY = 'bravo_raw_material_name_display_v1';

let config: MaterialNameDisplayConfig = { fields: [...DEFAULT_MATERIAL_NAME_DISPLAY.fields] };

/** يزيل التكرار ويرتّب حسب الترتيب القياسي: ar ثم en ثم sci ثم inci */
function normalize(input: unknown): MaterialNameField[] {
  const raw = Array.isArray(input) ? input : [];
  const picked = MATERIAL_NAME_FIELDS.filter((f) => raw.includes(f));
  // لو الاختيار كله مitempty نرجع للافاضي عشان مايبقاش الجدول فاضي
  return picked.length > 0 ? picked : [...DEFAULT_MATERIAL_NAME_DISPLAY.fields];
}

export function getMaterialNameDisplay(): MaterialNameDisplayConfig {
  return config;
}

export function setMaterialNameDisplay(partial: Partial<MaterialNameDisplayConfig>): MaterialNameDisplayConfig {
  config = { fields: normalize(partial.fields) };
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(DISPLAY_KEY, JSON.stringify(config));
      pushLocalSetting(DISPLAY_KEY);
    } catch {
      /* تجاهل أخطاء التخزين */
    }
  }
  return config;
}

/** يفعّل/يعطّل حقل واحد مع الحفاظ على الترتيب القياسي */
export function toggleMaterialNameField(field: MaterialNameField, enabled: boolean): MaterialNameDisplayConfig {
  const next = enabled ? [...config.fields, field] : config.fields.filter((f) => f !== field);
  return setMaterialNameDisplay({ fields: next });
}

/** هل الاختيار الحالي يطابق اختصاراً معروفاً (لتلوين القوائم) */
export function matchedPreset(fields: MaterialNameField[]): string | null {
  const hit = MATERIAL_NAME_PRESETS.find((p) => p.fields.length === fields.length && p.fields.every((f, i) => p.fields[i] === fields[i]));
  return hit ? hit.id : null;
}

export function initMaterialNameDisplay(): void {
  if (typeof window === 'undefined') return;
  try {
    const saved = localStorage.getItem(DISPLAY_KEY);
    if (saved) {
      config = { fields: normalize(JSON.parse(saved)?.fields) };
      return;
    }
  } catch {
    config = { fields: [...DEFAULT_MATERIAL_NAME_DISPLAY.fields] };
  }
}
