// ============================================================
// ترتيب وحدات القياس — مصدر واحد للتطابق مع شاشة الإعدادات
// ============================================================
// شاشة «وحدات القياس» بتحفظ الترتيب كترتيب مصفوفة في localStorage
// (بدون عمود sort_order في قاعدة البيانات). الدوال هنا بتنقل نفس
// الترتيب لأي قائمة وحدات جاية من API أو من أي مصدر تاني، مع الحفاظ
// على المعرّف الأصلي (UUID في قاعدة البيانات) عشان الحفظ ما ينكسرش.

import { DEFAULT_UNITS } from './measurement-units';

/** وحدة مرجعية: رمز اللي بيظهر في القوائم + الاسم الكامل */
export interface UnitRef {
  symbol: string;
  name: string;
}

/** صف وحدة قادم من قاعدة البيانات أو من واجهة الإعدادات */
export interface UnitRowLike {
  id?: string;
  symbol?: unknown;
  name?: unknown;
}

const norm = (value: unknown): string => String(value ?? '').trim().toLowerCase();

/** الرمز والاسم (العربي) لنفس الصف — بيتقبل name كنص أو كائن {ar} */
function rowKeys(row: UnitRowLike): string[] {
  const raw = row.name;
  const ar = raw && typeof raw === 'object' ? (raw as { ar?: unknown }).ar : undefined;
  const name = typeof raw === 'string' ? raw : ar;
  return [norm(row.symbol), norm(name)].filter(Boolean);
}

function refKeys(ref: UnitRef): string[] {
  return [norm(ref.symbol), norm(ref.name)].filter(Boolean);
}

function matches(row: UnitRowLike, ref: UnitRef): boolean {
  const keys = rowKeys(row);
  const wanted = refKeys(ref);
  return keys.some((key) => wanted.includes(key));
}

/**
 * ترتيب صفوف قاعدة البيانات بنفس ترتيب الإعدادات.
 * الوحدات اللي مش موجودة في الإعدادات تفضل في الآخر بترتيبها الأصلي
 * (عشان بيانات قديمة ما تضيعش من الشاشات اللي بتقرأها).
 */
export function orderUnitsBySettings<T extends UnitRowLike>(rows: T[], refs: readonly UnitRef[] = DEFAULT_UNITS): T[] {
  const ranked = rows.map((row, index) => {
    const found = refs.findIndex((ref) => matches(row, ref));
    return { row, index, rank: found < 0 ? refs.length : found };
  });
  ranked.sort((a, b) => a.rank - b.rank || a.index - b.index);
  return ranked.map((item) => item.row);
}

/**
 * قائمة الوحدات اللي بتظهر في القوائم: بالترتيب وبالاسم من الإعدادات،
 * ومعاها معرّف قاعدة البيانات لو الوحدة متزامنة.
 * `extraIds` بتخلّي الوحدة الحالية ظاهرة لو كانت من وحدة قديمة مش في الإعدادات،
 * عشان تعديل سجل قديم ما يحوّلش القيمة المختارة فجأة.
 */
export function unitsInSettingsOrder<T extends UnitRowLike>(
  rows: T[],
  refs: readonly UnitRef[],
  extraIds: Array<string | null | undefined> = [],
): T[] {
  const list: T[] = [];
  for (const ref of refs) {
    const row = rows.find((candidate) => matches(candidate, ref));
    if (row && !list.some((added) => added.id === row.id)) list.push(row);
  }
  for (const id of extraIds) {
    if (!id) continue;
    const row = rows.find((candidate) => candidate.id === id);
    if (row && !list.some((added) => added.id === row.id)) list.push(row);
  }
  return list;
}

/**
 * تحويل وحدات الإعدادات لخيارات قائمة باستخدام معرّف قاعدة البيانات
 * لما يكون موجود، ومعرّف الإعدادات كحل احتياطي لحد ما تتم المزامنة.
 */
export function settingsUnitOptions<T extends UnitRowLike>(
  refs: readonly UnitRef[],
  rows: T[] = [],
  label: (ref: UnitRef) => string = (ref) => ref.symbol,
): Array<{ value: string; label: string; name: string; symbol: string }> {
  return refs.map((ref) => {
    const row = rows.find((candidate) => matches(candidate, ref));
    return {
      value: row?.id || ref.symbol || ref.name,
      label: label(ref),
      name: ref.name,
      symbol: ref.symbol,
    };
  });
}
