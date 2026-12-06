/**
 * مصدر اللون الواحد — القراءة والكتابة والحفظ.
 * ------------------------------------------------------------
 * اللوحة (src/design/system/palette.css) هي المصدر الوحيد لكل لون،
 * وكل الطبقات التانية (--ds-* / --sys-* / --ui-* / --pc-*) أسماء مستعارة عليها.
 * لما المستخدم يغيّر توكن --p-* من واجهة التحكم، بنكتب القيمة على :root
 * فبتسري على كل قسم بيستهلك أي اسم مستعار بيشاور على التوكن ده.
 */
export const COLOR_SOURCE_KEY = 'bravo-color-source-v1';

export type ColorSourceOverrides = Record<string, string>;

const KEY_RE = /^[a-z0-9-]+$/;
const VALUE_RE = /^#[0-9a-fA-F]{3,8}$|^rgba?\([\d.,\s%]+\)$/;

/** التوكنات اللي الواجهة كتبتها على :root في الجلسة الحالية. */
const applied = new Set<string>();

export function loadColorSource(): ColorSourceOverrides {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(COLOR_SOURCE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const out: ColorSourceOverrides = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof value === 'string' && KEY_RE.test(key) && VALUE_RE.test(value.trim())) out[key] = value.trim();
    }
    return out;
  } catch {
    return {};
  }
}

export function saveColorSource(overrides: ColorSourceOverrides): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (Object.keys(overrides).length === 0) window.localStorage.removeItem(COLOR_SOURCE_KEY);
    else window.localStorage.setItem(COLOR_SOURCE_KEY, JSON.stringify(overrides));
    return true;
  } catch {
    return false;
  }
}

/** بيكتب القيم على :root. أي توكن مش في القايمة بيترجع لقيمته من اللوحة. */
export function applyColorSource(overrides: ColorSourceOverrides): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  for (const key of applied) {
    if (!(key in overrides)) root.style.removeProperty(`--p-${key}`);
  }
  applied.clear();
  for (const [key, value] of Object.entries(overrides)) {
    if (!KEY_RE.test(key) || !VALUE_RE.test(value.trim())) continue;
    root.style.setProperty(`--p-${key}`, value.trim());
    applied.add(key);
  }
}

/** بيرجّع كل توكن لقيمته الأصلية من اللوحة. */
export function clearColorSource(): void {
  if (typeof document === 'undefined') return;
  for (const key of applied) document.documentElement.style.removeProperty(`--p-${key}`);
  applied.clear();
  saveColorSource({});
}
