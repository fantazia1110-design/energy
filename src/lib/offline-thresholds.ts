'use client';

import { policyBool } from '@/design/system/control/policy';

/**
 * BRAVO — «تسجيل تعارض حدود العمل دون إنترنت» (`permissions_workflow.flagOfflineThresholdConflicts`).
 *
 * الفكرة: لما الجهاز يبقى بلا إنترنت، حدود المخزون (الحد الأدنى) بتتقارن بنسخة محلية
 * ممكن تكون قديمة. أي صنف عند/تحت الحد في الحالة دي بيتسجل «تعارض محتاج مراجعة»
 * بدل ما يعدّي بصمت — ويظهر في «سجل التدقيق» بمحرك التحكم مع زر مسح.
 *
 * • التخزين محلي فقط (`localStorage`) ومسقوف بـ200 سجل، بلا أي إرسال للخادم.
 * • التفعيل من المحرك: لو الإعداد اتقفل، لا يُسجَّل شيء (والقائمة القديمة تفضل للعرض).
 * • لو الجهاز متصل، الدالة ترجع 0 ولا تكتب حاجة (المقارنة على الخادم هي الحقيقة).
 */

export interface ThresholdConflict {
  /** مفتاح فريد: النوع + الصنف + مستوى المخزون لحظة التسجيل */
  id: string;
  kind: 'raw' | 'product';
  refId: string;
  name: string;
  stock: number;
  min: number;
  at: string;
}

export interface ThresholdCandidate {
  id: string;
  name: string;
  stock: number;
  min: number;
  kind?: 'raw' | 'product';
}

export const OFFLINE_CONFLICTS_KEY = 'bravo.offline.thresholds.v1';
const MAX_RECORDS = 200;

export function offlineConflictsEnabled(): boolean {
  return policyBool('permissions_workflow', 'flagOfflineThresholdConflicts', true);
}

export function isOffline(): boolean {
  if (typeof navigator === 'undefined') return false;
  return navigator.onLine === false;
}

export function listOfflineThresholdConflicts(): ThresholdConflict[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(OFFLINE_CONFLICTS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((row): row is ThresholdConflict => {
      const r = row as Partial<ThresholdConflict>;
      return typeof r?.id === 'string' && typeof r?.name === 'string' && typeof r?.at === 'string';
    });
  } catch {
    return [];
  }
}

function persist(rows: ThresholdConflict[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(OFFLINE_CONFLICTS_KEY, JSON.stringify(rows.slice(0, MAX_RECORDS)));
  } catch {
    /* التخزين ممتلئ/ممنوع — لا نكسر الشاشة */
  }
}

/**
 * يسجّل الأصناف اللي عند/تحت الحد الأدنى أثناء انقطاع الشبكة.
 * @returns عدد التعارضات الجديدة المسجّلة
 */
export function recordOfflineThresholdConflicts(candidates: ThresholdCandidate[]): number {
  if (typeof window === 'undefined') return 0;
  if (!offlineConflictsEnabled() || !isOffline() || candidates.length === 0) return 0;

  const existing = listOfflineThresholdConflicts();
  const seen = new Set(existing.map((row) => row.id));
  const fresh: ThresholdConflict[] = [];
  const at = new Date().toISOString();

  for (const item of candidates) {
    if (!Number.isFinite(item.stock) || !Number.isFinite(item.min)) continue;
    /* الحد الأدنى صفر = غير مفروض على الصنف */
    if (item.min <= 0 || item.stock > item.min) continue;
    const kind = item.kind ?? 'raw';
    const id = `${kind}:${item.id}:${item.stock}`;
    if (seen.has(id)) continue;
    seen.add(id);
    fresh.push({ id, kind, refId: item.id, name: item.name, stock: item.stock, min: item.min, at });
  }

  if (fresh.length === 0) return 0;
  persist([...fresh, ...existing]);
  try {
    window.dispatchEvent(new CustomEvent('bravo:offline-conflicts-changed', { detail: fresh.length }));
  } catch {
    /* بيئة بلا CustomEvent */
  }
  return fresh.length;
}

export function clearOfflineThresholdConflicts(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(OFFLINE_CONFLICTS_KEY);
  } catch {
    /* تجاهل */
  }
  try {
    window.dispatchEvent(new CustomEvent('bravo:offline-conflicts-changed', { detail: 0 }));
  } catch {
    /* تجاهل */
  }
}

export function offlineConflictCount(): number {
  return listOfflineThresholdConflicts().length;
}
