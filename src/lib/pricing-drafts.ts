/* ══════════════════════════════════════════════════════════════════════
 *  سجل التسعير والمسودات — كل تركيبة ليها سجل خاص بيها
 * ══════════════════════════════════════════════════════════════════════
 *  المشكلة: كل خانة في صفحة التسعير كانت `useState` عادية، فلما المستخدم
 *  يطلع من الصفحة أو يعمل تحديث كل شغله بيضيع. هنا بنخزن الحالة كاملة:
 *
 *   • «الحفظ التلقائي» — آخر حالة لكل تركيبة على حدة ( بيرجع لوحده ).
 *   • «السجل» — لقطات متسلسلة، كل واحدة باسم تركيبتها ووقتِها.
 *
 *  السجل **منظّم حسب التركيبة**: كل تركيبة عندها قائمتها، وكل لقطة
 *  فيها كل بياناتها (الاسم، الحجم، الوزن، القطع، السعر، المواد،
 *  وبنود تكاليف التشغيل).
 *
 *  localStorage عن قصد — الداتا صغيرة (أرقام + صورة data URL واحدة لكل
 *  تركيبة، مش نسخة في كل لقطة).
 */

import { UNIT_G, UNIT_KG } from '@/lib/unit-defaults';
import { fixText } from './encoding';
import { formatDate, formatTime, formatDateTime } from './display-format';

export interface DraftIngredient {
  id: string;
  materialId: string;
  materialName: string;
  materialUnit: string;
  materialPrice: number;
  percentage: number;
  quantity: number;
  cost: number;
  available: number;
  notes: string;
}

export interface DraftOperatingRow {
  id: string;
  name: string;
  category: string;
  mode: 'amount' | 'perPiece' | 'percent';
  value: string;
}

export interface DraftCosts {
  packaging: number;
  labor: number;
  electricity: number;
  water: number;
  transport: number;
  overhead: number;
  other: number;
  wastagePercent: number;
}

export interface PricingSnapshot {
  formulaName: string;
  formulaDescription: string;
  formulaCategory: string;
  formulaStatus: string;
  formulaCode: string;
  /** درجة جودة التركيبة المختارة من مخزن الجودات */
  formulaQuality?: string;
  formulaImage: string;
  /** رمز التركيبة (emoji) — بيتعرض كمعاينة لما مفيش صورة */
  formulaEmoji: string;
  batchSize: number;
  batchUnit: string;
  productWeight: string;
  productWeightUnit: string;
  productPcs: string;
  autoPieces: boolean;
  sellPrice: string;
  targetProfitAmount: number;
  wastagePercent: number;
  costs?: DraftCosts;
  ingredients: DraftIngredient[];
  operatingRows: DraftOperatingRow[];
  /** حالة تخطي خطوة تكاليف التشغيل في معالج التركيبة */
  costsSkipped?: boolean;
  /* ── أرقام التسعير وقت ما اتحفظت اللقطة (عشان السجل يوريها) ── */
  costPiece: number;
  totalCost: number;
  netProfit: number;
  /** هامش الربح من المبيعات % */
  netPct: number;
  /** العائد على التكلفة % */
  roe: number;
  /** هل أرقام التسعير صالحة؟ `false` = عدد القطع غير متاح (وحدة مجهولة) —
   *  فتُعرض الأرقام المعتمدة على القطع «—» ولا تُقرأ كقيمة مالية حقيقية.
   *  لقطات قديمة/مستوردة بلا الحقل = `true`. */
  metricsAvailable: boolean;
}

/** لقطة قديمة من غير أرقام التسعير — بنملاها بصفر */
export type DraftMetrics = Pick<PricingSnapshot, 'costPiece' | 'totalCost' | 'netProfit' | 'netPct' | 'roe'>;

export const ZERO_METRICS: DraftMetrics = { costPiece: 0, totalCost: 0, netProfit: 0, netPct: 0, roe: 0 };

/**
 * يملا أي حقل ناقص في اللقطة، وبيصحّح ترميز أي نص تالف جوّاها.
 * لازم تنادي على كل قراءة من المخزن: لقطات قديمة اتحفظت قبل ما الحقول
 * دي تتضاف (وأهمها `ingredients` / `operatingRows` / أرقام الربح) فكانت
 * `undefined`، وبعضها اتحفظ بترميز غلط من لخبطة PowerShell.
 */
export function normalizeSnapshot(raw: unknown): PricingSnapshot {
  const s = (raw ?? {}) as Partial<PricingSnapshot>;
  const T = fixText; // النصوص المحفوظة ممكن تكون تالفة ترميز (شوف lib/encoding)
  return {
    formulaName: T(s.formulaName || ''),
    formulaDescription: T(s.formulaDescription || ''),
    formulaCategory: T(s.formulaCategory || ''),
    formulaStatus: s.formulaStatus || '',
    formulaCode: T(s.formulaCode || ''),
    formulaQuality: T(s.formulaQuality || ''),
    formulaImage: s.formulaImage || '',
    formulaEmoji: s.formulaEmoji || '🧴',
    batchSize: Number(s.batchSize) || 0,
    batchUnit: T(s.batchUnit || UNIT_KG),
    productWeight: s.productWeight ?? '',
    productWeightUnit: T(s.productWeightUnit || UNIT_G),
    productPcs: s.productPcs ?? '',
    autoPieces: s.autoPieces ?? true,
    sellPrice: s.sellPrice ?? '',
    targetProfitAmount: Number(s.targetProfitAmount) || 0,
    wastagePercent: Number(s.wastagePercent) || 0,
    costs: s.costs && typeof s.costs === 'object'
      ? {
          packaging: Number(s.costs.packaging) || 0,
          labor: Number(s.costs.labor) || 0,
          electricity: Number(s.costs.electricity) || 0,
          water: Number(s.costs.water) || 0,
          transport: Number(s.costs.transport) || 0,
          overhead: Number(s.costs.overhead) || 0,
          other: Number(s.costs.other) || 0,
          wastagePercent: Number(s.costs.wastagePercent) || 0,
        }
      : undefined,
    ingredients: (Array.isArray(s.ingredients) ? s.ingredients : []).map((i) => ({ ...i, materialName: T(i.materialName || ''), materialUnit: T(i.materialUnit || ''), notes: T(i.notes || '') })),
    operatingRows: (Array.isArray(s.operatingRows) ? s.operatingRows : []).map((r) => ({ ...r, name: T(r.name || ''), category: T(r.category || '') })),
    costsSkipped:
      s.costsSkipped ??
      ((Array.isArray(s.operatingRows) ? s.operatingRows.length : 0) === 0 &&
        (Number(s.productWeight) > 0 || !!s.sellPrice)),
    costPiece: Number(s.costPiece) || 0,
    totalCost: Number(s.totalCost) || 0,
    netProfit: Number(s.netProfit) || 0,
    netPct: Number(s.netPct) || 0,
    roe: Number(s.roe) || 0,
    /* غياب الحقل = لقطة قديمة/مستوردة قبل إضافة العلم ⇒ أرقامها كانت محسوبة فعليًا */
    metricsAvailable: s.metricsAvailable !== false,
  };
}

export interface PricingDraft {
  id: string;
  at: number;
  label: string;
  /** اسم التركيبة (للعرض) */
  formulaName: string;
  formulaCode: string;
  /** مفتاح التجميع — الكود لو موجود وإلا الاسم */
  key: string;
  data: PricingSnapshot;
}

const LIVE_KEY = 'bravo:pricing-live-v1';
const DRAFTS_KEY = 'bravo:pricing-drafts-v1';
/** الصور — نسخة واحدة لكل تركيبة (مش متكررة في كل لقطة) */
const IMAGES_KEY = 'bravo:pricing-images-v1';
/** أقصى عدد لقطات لكل تركيبة */
const MAX_PER_FORMULA = 15;
/** أقصى عدد إجمالي */
const MAX_TOTAL = 200;

/** آخر رسالة خطأ في الكتابة (الحصة اتملت) — الواجهة بتعرضها */
let lastWriteError = '';
/** آخر رسالة خطأ في الكتابة */
export function getWriteWarning(): string {
  return lastWriteError;
}

/**
 * مفتاح التركيبة: الكود لو موجود وإلا الاسم.
 * عشان تغيير اسم التركيبة مايقسّمش سجلها، ولما اتنين تركيبات بنفس
 * الاسم ما يتمدجوش في كارت واحد.
 */
export function groupKey(name: string, code?: string): string {
  const c = fixText((code || '').trim());
  if (c) return `code:${c}`;
  const n = fixText((name || '').trim());
  return `name:${n || 'تركيبة بدون اسم'}`;
}

/** مفتاح اللقطة (يرجّع للمفتاح الجديد، ويتعامل مع اللقطات القديمة) */
export function draftKey(d: PricingDraft): string {
  return d.key || groupKey(d.formulaName, d.formulaCode || d.data?.formulaCode);
}

/** مفاتيح كارت السجل (FormulaGroup) — لو واحد منها وصل كمفتاح في خريطة
 *  الحفظ التلقائي يبقى الخريطة متلوثة (كنتalhut سببه spread للكارت كله). */
const GROUP_KEYS = new Set(['key', 'name', 'code', 'category', 'image', 'emoji', 'count', 'lastAt', 'live', 'items']);

/** بتتحقق إن القيمة لقطة تسعير فعلاً (مش كارت سجل تسرّب للمخزن) */
function isSnapshot(v: unknown): boolean {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const o = v as Record<string, unknown>;
  if ('items' in o || 'lastAt' in o || 'count' in o) return false;
  return 'formulaName' in o || 'sellPrice' in o || 'batchSize' in o;
}

/**
 * لقطة فاضية تماماً (لا اسم ولا مواد ولا أرقام) — مش بنحفظها.
 * كانت بتتخزّن تحت اسم «تركيبة بدون اسم» وتظهر في السجل بكل الخانات
 * «—»، وما بتتنضفش غير لو المستخدم حذفها بنفسه.
 */
export function isEmptySnapshot(s: PricingSnapshot): boolean {
  const pcsNum = Number(s.productPcs);
  const hasPieces = Boolean(s.productPcs) && (!Number.isNaN(pcsNum) && pcsNum > 0);
  const hasIng = Array.isArray(s.ingredients) && s.ingredients.some((i) => i.materialId || i.materialName.trim() || Number(i.quantity) > 0 || Number(i.cost) > 0);
  const hasOp = Array.isArray(s.operatingRows) && s.operatingRows.some((r) => r.name.trim() || Number(r.value) > 0);
  const hasBatch = Boolean(s.batchSize) && s.batchSize > 0;
  const hasSell = s.sellPrice.trim() && Number(s.sellPrice) > 0;
  const hasWeight = s.productWeight.trim() && Number(s.productWeight) > 0;
  const hasProfit = Number(s.targetProfitAmount) > 0 || Number(s.wastagePercent) > 0;

  // صرفت الافتراضية فقط؟ نصفار الإضافي وندقق
  const name = (s.formulaName || '').trim();
  const code = (s.formulaCode || '').trim();
  const cat = (s.formulaCategory || '').trim();
  const desc = (s.formulaDescription || '').trim();
  const img = (s.formulaImage || '').trim();
  const quality = (s.formulaQuality || '').trim();
  const hasMeta = Boolean(name || code || cat || desc || img || quality);

  return !(hasMeta || hasIng || hasOp || hasBatch || hasSell || hasWeight || hasProfit || hasPieces);
}

function read<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/** بيشيل الصور من القيمة (أكبر جزء في الحجم) — للحصة اللي قربت تتملي */
function stripImages(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((d) => {
      const draft = d as PricingDraft;
      if (!draft || typeof draft !== 'object' || !draft.data) return draft;
      return { ...draft, data: { ...draft.data, formulaImage: '' } };
    });
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = v && typeof v === 'object' ? { ...(v as Record<string, unknown>), formulaImage: '' } : v;
    }
    return out;
  }
  return value;
}

function write(key: string, value: unknown): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    lastWriteError = '';
    return true;
  } catch {
    /* الحصة اتملت — أول حاجة: من غير صور */
    try {
      window.localStorage.setItem(key, JSON.stringify(stripImages(value)));
      lastWriteError = 'مساحة التخزين قربت تتملي — اتشالت الصور من السجل الجديد';
      return true;
    } catch {
      /* لسه مش كافي — نقصنا أقدم اللقطات واحدة واحدة */
      if (Array.isArray(value)) {
        let list = value as PricingDraft[];
        while (list.length > 1) {
          list = list.slice(0, Math.max(1, Math.floor(list.length * 0.75)));
          try {
            window.localStorage.setItem(key, JSON.stringify(stripImages(list)));
            lastWriteError = 'مساحة التخزين اتملت — اتشالت أقدم اللقطات';
            return true;
          } catch {
            /* كمّل نقص */
          }
        }
      }
      lastWriteError = 'مساحة التخزين ممتلئة — مش قادر نحفظ أي لقطة جديدة';
      return false;
    }
  }
}

/* ── الصور: نسخة واحدة لكل تركيبة ── */
function readImages(): Record<string, string> {
  const raw = read<Record<string, string>>(IMAGES_KEY, {});
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
}

function saveImage(key: string, dataUri: string): void {
  if (!dataUri) return;
  const imgs = readImages();
  if (imgs[key] === dataUri) return;
  imgs[key] = dataUri;
  write(IMAGES_KEY, imgs);
}

function dropImage(key: string): void {
  const imgs = readImages();
  if (!(key in imgs)) return;
  delete imgs[key];
  write(IMAGES_KEY, imgs);
}

/** كل الحالات المحفوظة تلقائياً — واحد لكل تركيبة */
export function loadLiveAll(): Record<string, PricingSnapshot> {
  const raw = read<Record<string, PricingSnapshot> | PricingSnapshot | null>(LIVE_KEY, null);
  if (!raw) return {};
  const out: Record<string, PricingSnapshot> = {};
  const put = (key: string, value: unknown) => {
    if (GROUP_KEYS.has(key)) return; // مفاتيح كارت السجل — مش تركيبات
    if (!isSnapshot(value)) return;
    const s = normalizeSnapshot(value);
    if (isEmptySnapshot(s)) return; // مسودة فاضية — مش بتتخزّن
    const k = groupKey(s.formulaName, s.formulaCode);
    out[k] = s;
    if (s.formulaImage) saveImage(k, s.formulaImage);
  };

  if (!Array.isArray(raw) && typeof raw === 'object' && ('formulaName' in raw || 'sellPrice' in raw)) {
    // نسخة قديمة: snapshot واحدة بلا خريطة
    const s = normalizeSnapshot(raw);
    if (!isEmptySnapshot(s)) out[groupKey(s.formulaName, s.formulaCode)] = s;
  } else if (!Array.isArray(raw) && typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw as Record<string, PricingSnapshot>)) put(k, v);
  }

  /* تنظيف + ترحيل المفاتيح (الاسم القديم → الكود الجديد) */
  if (!Array.isArray(raw) && typeof raw === 'object') {
    const before = Object.keys(raw as object);
    const after = Object.keys(out);
    const sameKeys = before.length === after.length && before.every((k) => k in out);
    if (!sameKeys) write(LIVE_KEY, out);
  }

  return out;
}

/** يحفظ آخر حالة لكل تركيبة على حدة — واللقطة الفاضية بتتشال بدل ما تتحفظ */
export function saveLive(data: PricingSnapshot): void {
  const snap = normalizeSnapshot(data);
  const key = groupKey(snap.formulaName, snap.formulaCode);
  const all = loadLiveAll();
  if (isEmptySnapshot(snap)) {
    if (key in all) {
      delete all[key];
      write(LIVE_KEY, all);
    }
    return;
  }
  all[key] = snap;
  write(LIVE_KEY, all);
  if (snap.formulaImage) saveImage(key, snap.formulaImage);
}

/** يكتب خريطة الحفظ التلقائي كما هي (من غير أي دمج تلقائي) — وبيشيل الفاضي */
export function saveLiveMap(map: Record<string, PricingSnapshot>): void {
  const clean: Record<string, PricingSnapshot> = {};
  for (const [k, v] of Object.entries(map)) {
    if (GROUP_KEYS.has(k)) continue;
    if (!isSnapshot(v)) continue;
    const s = normalizeSnapshot(v);
    if (isEmptySnapshot(s)) continue;
    clean[k] = s;
  }
  write(LIVE_KEY, clean);
}

/** كل المسودات — الأحدث أولاً (ولقطات فاضية بتتشال) */
export function loadDrafts(): PricingDraft[] {
  const list = read<PricingDraft[]>(DRAFTS_KEY, []);
  if (!Array.isArray(list)) return [];
  // لقطات قديمة ممكن تفتقد حقول — نملاها قبل ما الواجهة تقراها
  const imgs = readImages();
  let changed = false;
  const out = list
    .filter((d) => d && typeof d === 'object')
    .map((d) => {
      const data = normalizeSnapshot(d.data);
      const key = d.key || groupKey(d.formulaName, d.formulaCode || data.formulaCode);
      /* صورة قديمة جوّه اللقطة — ننقلها لمكان واحد ونمسحها من اللقطة */
      if (data.formulaImage) {
        imgs[key] = data.formulaImage;
        changed = true;
      }
      const stripped = { ...data, formulaImage: '' };
      if (!d.key || d.data?.formulaImage) changed = true;
      return {
        ...d,
        data: stripped,
        key,
        formulaName: d.formulaName ?? data.formulaName,
        formulaCode: d.formulaCode ?? data.formulaCode,
      };
    })
    .filter((d) => !isEmptySnapshot(d.data));
  if (changed) {
    write(DRAFTS_KEY, out);
    write(IMAGES_KEY, imgs);
  }
  return out;
}

/**
 * يحفظ لقطة جديدة في سجل التركيبة بتاعتها.
 * لو اللقطة مطابقة لآخر واحدة فيها مش بنكرّرها، وبنقفل العدد عند
 * MAX_PER_FORMULA لكل تركيبة (والقديم في السجل بيتشال) — من غير ما نمسح
 * لقطات تركيبات تانية.
 */
export function saveDraft(data: PricingSnapshot, label?: string): PricingDraft | null {
  const snap = normalizeSnapshot(data);
  if (isEmptySnapshot(snap)) return null; // لقطة فاضية — مش بنسجّلها
  const key = groupKey(snap.formulaName, snap.formulaCode);
  const list = loadDrafts();
  const fingerprint = (d: PricingSnapshot) => JSON.stringify({ ...d, formulaImage: '' });
  const mine = list.filter((d) => draftKey(d) === key);
  const last = mine[0];
  if (last && fingerprint(last.data) === fingerprint(snap)) return last;

  const draft: PricingDraft = {
    id: `d${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    at: Date.now(),
    label: (label ?? snap.formulaName ?? '').trim() || 'تركيبة بدون اسم',
    formulaName: snap.formulaName || 'تركيبة بدون اسم',
    formulaCode: snap.formulaCode || '',
    key,
    data: { ...snap, formulaImage: '' },
  };
  /* الأحدث في الأول، وبعدين نقص اللي زاد عن الحد لكل تركيبة */
  const all = [draft, ...list];
  const seen: Record<string, number> = {};
  const kept: PricingDraft[] = [];
  for (const d of all) {
    const k = draftKey(d);
    const c = (seen[k] || 0) + 1;
    if (c > MAX_PER_FORMULA) continue;
    seen[k] = c;
    kept.push(d);
  }
  write(DRAFTS_KEY, kept.slice(0, MAX_TOTAL));
  if (snap.formulaImage) saveImage(key, snap.formulaImage);
  return draft;
}

export function deleteDraft(id: string): void {
  write(DRAFTS_KEY, loadDrafts().filter((d) => d.id !== id));
}

/** إعادة تسمية لقطة */
export function renameDraft(id: string, label: string): void {
  const list = loadDrafts();
  const next = list.map((d) => (d.id === id ? { ...d, label: (label || '').trim() || d.formulaName || 'تركيبة بدون اسم' } : d));
  write(DRAFTS_KEY, next);
}

/** يمسح الحفظ التلقائي لتركيبة واحدة — من غير ما يمسح سجلها */
export function clearLive(key: string): void {
  const all = loadLiveAll();
  if (!(key in all)) return;
  delete all[key];
  write(LIVE_KEY, all);
}

/** بيلاقي مفتاح التركيبة من اسمها أو من مفتاحها */
function resolveKey(input: string): string {
  const all = loadLiveAll();
  if (input in all) return input;
  const byName = Object.entries(all).find(([, s]) => s.formulaName === input);
  if (byName) return byName[0];
  const draft = loadDrafts().find((d) => d.key === input || d.formulaName === input);
  return draft ? draftKey(draft) : input;
}

/** يمسح سجل تركيبة واحدة بس (كامل — بما فيها الحفظ التلقائي والصورة) */
export function clearFormula(nameOrKey: string): void {
  const key = resolveKey(nameOrKey);
  write(DRAFTS_KEY, loadDrafts().filter((d) => draftKey(d) !== key));
  const all = loadLiveAll();
  delete all[key];
  write(LIVE_KEY, all);
  dropImage(key);
}

export function clearDrafts(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(DRAFTS_KEY);
  } catch {
    /* تجاهل */
  }
}

/* ── التصدير والاستيراد ── */
/** تصدير السجل كله أو مفاتيح محددة بس (نتيجة البحث/الفلتر) */
export function exportDrafts(keys?: string[]): string {
  const only = keys ? new Set(keys) : null;
  const keep = (k: string) => !only || only.has(k);
  const live = Object.fromEntries(Object.entries(loadLiveAll()).filter(([k]) => keep(k)));
  const drafts = loadDrafts().filter((d) => keep(draftKey(d)));
  const images = Object.fromEntries(Object.entries(readImages()).filter(([k]) => keep(k)));
  return JSON.stringify({ live, drafts, images }, null, 2);
}

/** تصدير تركيبة واحدة بس (الحفظ التلقائي + لقطاتها + صورتها) */
export function exportFormula(key: string): string {
  const k = resolveKey(key);
  const live = loadLiveAll();
  const drafts = loadDrafts().filter((d) => draftKey(d) === k);
  const imgs = readImages();
  return JSON.stringify({ formula: k, live: live[k] || null, drafts, image: imgs[k] || '' }, null, 2);
}

function csvCell(v: string | number): string {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** جدول السجل (رأس + صفوف) — بيتستخدم في CSV و Excel */
export interface DraftsTable {
  head: string[];
  rows: (string | number)[][];
}

const TABLE_HEAD = [
  'التركيبة', 'الكود', 'القسم', 'الحالة', 'الوقت', 'الحجم', 'وحدة الحجم', 'وزن القطعة', 'وحدة الوزن',
  'القطع', 'سعر البيع', 'تكلفة القطعة', 'إجمالي التكلفة', 'صافي الربح', 'من المبيعات %', 'من التكلفة %',
  'الهالك %', 'عدد المواد', 'بنود تشغيل', 'اسم النسخة',
];

/** خلية رقمية: قيمتها إن كانت أرقام التسعير صالحة، وإلا «—» بدل صفر مضلل */
const metricCell = (s: PricingSnapshot, v: number): string | number => (s.metricsAvailable ? v : '—');

function rowOf(s: PricingSnapshot, label: string, at: string): (string | number)[] {
  return [
    s.formulaName, s.formulaCode, s.formulaCategory, s.formulaStatus, at,
    s.batchSize, s.batchUnit, s.productWeight, s.productWeightUnit, s.productPcs, s.sellPrice,
    metricCell(s, s.costPiece), s.totalCost, metricCell(s, s.netProfit),
    metricCell(s, s.netPct), metricCell(s, s.roe), s.wastagePercent,
    (s.ingredients || []).length, (s.operatingRows || []).length, label,
  ];
}

function atText(t: number): string {
  return formatDateTime(t);
}

/** جدول كل السجل — (أو مفاتيح محددة بس) */
export function draftsTable(keys?: string[]): DraftsTable {
  const only = keys ? new Set(keys) : null;
  const keep = (k: string) => !only || only.has(k);
  const rows: (string | number)[][] = [];
  for (const [k, s] of Object.entries(loadLiveAll())) if (keep(k)) rows.push(rowOf(s, 'حفظ تلقائي', atText(Date.now())));
  for (const d of loadDrafts()) if (keep(draftKey(d))) rows.push(rowOf(d.data, d.label, atText(d.at)));
  return { head: TABLE_HEAD, rows };
}

/** جدول تركيبة واحدة بس */
export function formulaTable(key: string): DraftsTable {
  const k = resolveKey(key);
  const rows: (string | number)[][] = [];
  const live = loadLiveAll();
  if (live[k]) rows.push(rowOf(live[k], 'حفظ تلقائي', atText(Date.now())));
  for (const d of loadDrafts().filter((x) => draftKey(x) === k)) rows.push(rowOf(d.data, d.label, atText(d.at)));
  return { head: TABLE_HEAD, rows };
}

/** تصدير السجل كله CSV (للإكسل) — صف لكل لقطة (أو مفاتيح محددة بس) */
export function exportDraftsCsv(keys?: string[]): string {
  const t = draftsTable(keys);
  /* BOM عشان الإكسل يفتح العربي صح */
  return `\uFEFF${[t.head, ...t.rows].map((r) => r.map(csvCell).join(',')).join('\r\n')}`;
}

/** تصدير تركيبة واحدة CSV */
export function exportFormulaCsv(key: string): string {
  const t = formulaTable(key);
  return `\uFEFF${[t.head, ...t.rows].map((r) => r.map(csvCell).join(',')).join('\r\n')}`;
}

export function importDrafts(json: string): number {
  const parsed = JSON.parse(json) as {
    live?: Record<string, PricingSnapshot> | PricingSnapshot | null;
    drafts?: PricingDraft[];
    images?: Record<string, string>;
  };
  if (parsed.live) {
    const incoming = Array.isArray(parsed.live)
      ? loadLiveAll()
      : 'formulaName' in (parsed.live as PricingSnapshot)
        ? loadLiveAll()
        : (parsed.live as Record<string, PricingSnapshot>);
    write(LIVE_KEY, { ...incoming, ...loadLiveAll() });
  }
  if (parsed.images && typeof parsed.images === 'object') {
    write(IMAGES_KEY, { ...readImages(), ...parsed.images });
  }
  const incoming = Array.isArray(parsed.drafts) ? parsed.drafts : [];
  if (incoming.length) {
    const normalized = incoming.map((d) => {
      const data = normalizeSnapshot(d.data);
      return { ...d, data: { ...data, formulaImage: '' }, key: d.key || groupKey(d.formulaName, d.formulaCode || data.formulaCode) };
    });
    write(DRAFTS_KEY, [...normalized, ...loadDrafts()].slice(0, MAX_TOTAL));
  }
  return incoming.length;
}

const numFromCell = (v: unknown): number => {
  const n = Number(String(v ?? '').replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
};

/**
 * استيراد نسخ من صفوف جدول (CSV/Excel) بنفس أعمدة التصدير.
 * التفاصيل الكاملة للمواد مش موجودة في الجدول — بتستورد أرقام التسعير
 * والاسم والوقت، والمواد بتفضل فاضية.
 */
export function importTableRows(rows: (string | number)[][], head: (string | number)[] = TABLE_HEAD): number {
  const H = head.map((h) => String(h ?? '').trim());
  const col = (name: string) => {
    const i = H.indexOf(name);
    return i >= 0 ? i : TABLE_HEAD.indexOf(name);
  };
  const idx = {
    name: col('التركيبة'), code: col('الكود'), category: col('القسم'), status: col('الحالة'), at: col('الوقت'),
    size: col('الحجم'), sizeUnit: col('وحدة الحجم'), weight: col('وزن القطعة'), weightUnit: col('وحدة الوزن'),
    pcs: col('القطع'), price: col('سعر البيع'), costPiece: col('تكلفة القطعة'), totalCost: col('إجمالي التكلفة'),
    profit: col('صافي الربح'), netPct: col('من المبيعات %'), roe: col('من التكلفة %'), waste: col('الهالك %'),
    label: col('اسم النسخة'),
  };
  const cell = (r: (string | number)[], i: number) => (i >= 0 ? r[i] : '');
  const created: PricingDraft[] = [];
  rows.forEach((r, n) => {
    if (!r || !r.length) return;
    const name = String(cell(r, idx.name) ?? '').trim();
    if (!name) return;
    if (String(cell(r, idx.label) ?? '').trim() === 'حفظ تلقائي') return;
    const snap = normalizeSnapshot({
      formulaName: name,
      formulaCode: String(cell(r, idx.code) ?? '').trim(),
      formulaCategory: String(cell(r, idx.category) ?? '').trim(),
      formulaStatus: String(cell(r, idx.status) ?? '').trim(),
      batchSize: numFromCell(cell(r, idx.size)),
      batchUnit: String(cell(r, idx.sizeUnit) ?? '').trim() || UNIT_KG,
      productWeight: String(cell(r, idx.weight) ?? '').replace(/[^\d.-]/g, ''),
      productWeightUnit: String(cell(r, idx.weightUnit) ?? '').trim() || UNIT_G,
      productPcs: String(cell(r, idx.pcs) ?? '').replace(/[^\d.-]/g, ''),
      sellPrice: String(cell(r, idx.price) ?? '').replace(/[^\d.-]/g, ''),
      costPiece: numFromCell(cell(r, idx.costPiece)),
      totalCost: numFromCell(cell(r, idx.totalCost)),
      netProfit: numFromCell(cell(r, idx.profit)),
      netPct: numFromCell(cell(r, idx.netPct)),
      roe: numFromCell(cell(r, idx.roe)),
      /* عمود التكلفة/القطعة «—» في الملف = أرقام قطع غير متاحة وقت التصدير */
      metricsAvailable: String(cell(r, idx.costPiece) ?? '').trim() !== '—',
      wastagePercent: numFromCell(cell(r, idx.waste)),
      ingredients: [],
      operatingRows: [],
    });
    if (isEmptySnapshot(snap)) return;
    const atRaw = String(cell(r, idx.at) ?? '').trim();
    const parsedAt = Date.parse(atRaw);
    created.push({
      id: `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}${n}`,
      at: Number.isFinite(parsedAt) ? parsedAt : Date.now(),
      label: String(cell(r, idx.label) ?? '').trim() || name,
      formulaName: snap.formulaName,
      formulaCode: snap.formulaCode,
      key: groupKey(snap.formulaName, snap.formulaCode),
      data: snap,
    });
  });
  if (created.length) write(DRAFTS_KEY, [...created, ...loadDrafts()].slice(0, MAX_TOTAL));
  return created.length;
}

/* ── نسخة احتياطية سريعة (للتراجع عن الحذف) ── */
export interface DraftsBackup {
  live: Record<string, PricingSnapshot>;
  drafts: PricingDraft[];
  images: Record<string, string>;
}

export function backupDrafts(): DraftsBackup {
  return { live: loadLiveAll(), drafts: loadDrafts(), images: readImages() };
}

export function restoreBackup(b: DraftsBackup): void {
  write(DRAFTS_KEY, b.drafts);
  write(LIVE_KEY, b.live);
  write(IMAGES_KEY, b.images);
}

/* ── المقارنة بين لقطتين ── */
export interface DiffRow {
  label: string;
  a: string;
  b: string;
  changed: boolean;
}

export interface MaterialDiff {
  name: string;
  status: 'added' | 'removed' | 'changed' | 'same';
  a: string;
  b: string;
}

export interface SnapshotDiff {
  rows: DiffRow[];
  materials: MaterialDiff[];
  changedCount: number;
}

function numText(n: number): string {
  if (!Number.isFinite(n)) return '—';
  return String(Math.round(n * 100) / 100);
}

/** الفرق بين لقطتين: الأرقام + المواد (مضافة/متشالة/متغيّرة) */
export function diffSnapshots(a: PricingSnapshot, b: PricingSnapshot): SnapshotDiff {
  const rows: DiffRow[] = [];
  const push = (label: string, av: string, bv: string) => {
    rows.push({ label, a: av, b: bv, changed: av !== bv });
  };
  push('الحجم', `${numText(a.batchSize)} ${a.batchUnit}`, `${numText(b.batchSize)} ${b.batchUnit}`);
  push('وزن القطعة', `${a.productWeight} ${a.productWeightUnit}`, `${b.productWeight} ${b.productWeightUnit}`);
  push('القطع', String(a.productPcs || '—'), String(b.productPcs || '—'));
  push('سعر البيع', String(a.sellPrice || '—'), String(b.sellPrice || '—'));
  const m = (s: PricingSnapshot, v: number) => (s.metricsAvailable ? numText(v) : '—');
  push('تكلفة القطعة', m(a, a.costPiece), m(b, b.costPiece));
  push('إجمالي التكلفة', numText(a.totalCost), numText(b.totalCost));
  push('صافي الربح', m(a, a.netProfit), m(b, b.netProfit));
  push('من المبيعات', a.metricsAvailable ? `${numText(a.netPct)}%` : '—', b.metricsAvailable ? `${numText(b.netPct)}%` : '—');
  push('من التكلفة', a.metricsAvailable ? `${numText(a.roe)}%` : '—', b.metricsAvailable ? `${numText(b.roe)}%` : '—');
  push('الهالك', `${numText(a.wastagePercent)}%`, `${numText(b.wastagePercent)}%`);
  push('عدد المواد', String((a.ingredients || []).length), String((b.ingredients || []).length));
  push('بنود تشغيل', String((a.operatingRows || []).length), String((b.operatingRows || []).length));

  const keyOf = (i: DraftIngredient) => (i.materialName || i.materialId || '').trim().toLowerCase();
  const mapA = new Map((a.ingredients || []).map((i) => [keyOf(i), i]));
  const mapB = new Map((b.ingredients || []).map((i) => [keyOf(i), i]));
  const materials: MaterialDiff[] = [];
  for (const [k, ib] of mapB) {
    const ia = mapA.get(k);
    const line = (i?: DraftIngredient) => (i ? `${numText(i.quantity)} ${i.materialUnit} · ${numText(i.cost)}` : '—');
    if (!ia) materials.push({ name: ib.materialName || ib.materialId, status: 'added', a: '—', b: line(ib) });
    else {
      const changed = line(ia) !== line(ib);
      materials.push({ name: ib.materialName || ib.materialId, status: changed ? 'changed' : 'same', a: line(ia), b: line(ib) });
    }
  }
  for (const [k, ia] of mapA) {
    if (mapB.has(k)) continue;
    materials.push({ name: ia.materialName || ia.materialId, status: 'removed', a: `${numText(ia.quantity)} ${ia.materialUnit} · ${numText(ia.cost)}`, b: '—' });
  }
  const changedCount = rows.filter((r) => r.changed).length + materials.filter((m) => m.status !== 'same').length;
  return { rows, materials, changedCount };
}

/* ── مساحة التخزين ── */
export function storageUsage(): { used: number; quota: number; pct: number } {
  if (typeof window === 'undefined') return { used: 0, quota: 0, pct: 0 };
  let used = 0;
  for (const k of [LIVE_KEY, DRAFTS_KEY, IMAGES_KEY]) {
    const v = window.localStorage.getItem(k);
    if (v) used += v.length * 2; // UTF-16
  }
  const quota = 5 * 1024 * 1024;
  return { used, quota, pct: Math.min(100, Math.round((used / quota) * 100)) };
}

/* ── تجميع السجل حسب التركيبة ── */
export interface FormulaGroup {
  key: string;
  name: string;
  code: string;
  category: string;
  image: string;
  /** رمز التركيبة — يظهر في الكارت لما مفيش صورة */
  emoji: string;
  count: number;
  lastAt: number;
  /** آخر حالة محفوظة تلقائياً (لو موجودة) */
  live?: PricingSnapshot;
  items: PricingDraft[];
}

export function groupByFormula(): FormulaGroup[] {
  const live = loadLiveAll();
  const imgs = readImages();
  const map = new Map<string, FormulaGroup>();

  const touch = (key: string, name: string): FormulaGroup => {
    let g = map.get(key);
    if (!g) {
      g = {
        key,
        name: name || key,
        code: '',
        category: '',
        image: imgs[key] || live[key]?.formulaImage || '',
        emoji: live[key]?.formulaEmoji || '🧴',
        count: 0,
        lastAt: 0,
        live: live[key],
        items: [],
      };
      map.set(key, g);
    }
    return g;
  };

  for (const d of loadDrafts()) {
    const key = draftKey(d);
    const g = touch(key, d.formulaName || d.data.formulaName);
    g.items.push(d);
    g.count += 1;
    g.lastAt = Math.max(g.lastAt, d.at);
    if (!g.code) g.code = d.data.formulaCode || '';
    if (!g.category) g.category = d.data.formulaCategory || '';
    if (!g.image) g.image = imgs[key] || d.data.formulaImage || '';
    if (g.emoji === '🧴') g.emoji = d.data.formulaEmoji || g.emoji;
    if (g.name === g.key) g.name = d.formulaName || g.name;
  }
  // التركيبات اللي ليها حفظ تلقائي بس من غير لقطات لسه
  for (const [key, snap] of Object.entries(live)) {
    const g = touch(key, snap.formulaName || key);
    g.live = snap;
    g.lastAt = Math.max(g.lastAt, Date.now());
    if (!g.code) g.code = snap.formulaCode || '';
    if (!g.category) g.category = snap.formulaCategory || '';
    if (!g.image) g.image = imgs[key] || snap.formulaImage || '';
    g.emoji = snap.formulaEmoji || g.emoji;
  }

  return [...map.values()].sort((a, b) => b.lastAt - a.lastAt);
}

/** «منذ كذا» بالعربي — مختصر */
export function timeAgo(at: number, now: number = Date.now()): string {
  const s = Math.max(0, Math.floor((now - at) / 1000));
  if (s < 45) return 'الآن';
  const m = Math.floor(s / 60);
  if (m < 60) return `منذ ${m} دقيقة`;
  const h = Math.floor(m / 60);
  if (h < 24) return `منذ ${h} ساعة`;
  const d = Math.floor(h / 24);
  if (d < 30) return `منذ ${d} يوم`;
  return formatDate(at);
}

export function clockAt(at: number): string {
  return formatTime(at);
}
