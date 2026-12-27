/* ═══ formulalib المركزي — ملفات مدموجة في formula.ts (بانر باسم كل ملف أصلي). ═══ */

import { fixText } from '@/lib/core';
import { FST_COLORS } from '@/design/palette/screens/core';
import { lineAmount } from '@/domain/costing/amounts';
import { roundMoney } from '@/domain/costing/rounding';

/* ═════════ src/lib/formula-store.ts (مدمج) ═════════ */
// مخزن تركيبات محلي يعمل في المتصفح (localStorage) حتى يعمل كل شيء بدون قاعدة بيانات.
// يحفظ التركيبات مع مكوناتها (بالكميات والنسب والوحدات) وطريقة العمل والتحذيرات والنصائح.

export interface FormulaIngredient {
  id: string;
  materialId: string;
  materialName: string;
  materialUnit: string;
  percentage: number;
  quantity: number;
  cost: number;
  /** سعر المادة لكل وحدة سعر (مثال: سعر الكيلو = 60) */
  price?: number;
  /** وحدة السعر (مثال: كجم أو لتر) */
  priceUnit?: string;
  notes?: string;
  isOptional?: boolean;
}

export interface FormulaOperatingRow {
  id: string;
  name: string;
  category: string;
  mode: 'amount' | 'perPiece' | 'percent';
  value: string;
}

export interface FormulaPricingData {
  productWeight?: string;
  productWeightUnit?: string;
  productPcs?: string;
  autoPieces?: boolean;
  sellPrice?: string;
  targetProfitAmount?: number;
  wastagePercent?: number;
  packaging?: number;
  labor?: number;
  electricity?: number;
  water?: number;
  transport?: number;
  overhead?: number;
  other?: number;
  operatingRows?: FormulaOperatingRow[];
  costsSkipped?: boolean;
}

export interface FormulaStep {
  id: string;
  stepNumber: number;
  title: string;
  description?: string;
  duration?: number | null;
  temperature?: number | null;
  notes?: string;
}

export interface Formula {
  id: string;
  code: string;
  name: string;
  category: string;
  categoryColor: string;
  emoji: string;
  image?: string;
  description: string;
  baseBatchSize: string;
  batchUnit: string;
  /** كمية الطلبية (حجم الإنتاج الكلي) */
  orderQuantity?: string;
  /** وحدة قياس كمية الطلبية */
  orderUnit?: string;
  targetPh?: string;
  targetViscosity?: string;
  status: 'draft' | 'testing' | 'approved' | 'archived';
  /** درجة جودة التركيبة (شعبية تجارية / متوسطة / عالية VIP) — من مخزن الجودات */
  quality?: string;
  /** لون درجة الجودة */
  qualityColor?: string;
  /** وضع الجودة: تلقائي (حسب التكلفة) أو يدوي */
  qualityMode?: 'auto' | 'manual';
  currentVersion: number;
  ingredientsCount: number;
  estimatedCost: string;
  /** سعر بيع المنتج الواحد المتوقع (جنيه) */
  expectedPrice?: string;
  /** وزن المنتج الواحد بالجرام (لحسابات التحويل والطلبية) */
  productWeight?: string;
  products: string[];
  ingredients: FormulaIngredient[];
  steps: FormulaStep[];
  warnings: string[];
  tips: string[];
  notes?: string;
  safetyInstructions?: string;
  storageInstructions?: string;
  section?: string;
  createdAt: string;
  updatedAt: string;
  // بيانات الحساب
  packaging?: number;
  labor?: number;
  electricity?: number;
  overhead?: number;
  wastagePercent?: number;
  /** بيانات التسعير الكاملة المحفوظة مع التركيبة */
  pricing?: FormulaPricingData;
}



const STORAGE_KEY = 'bravo_formulas_v1';

let seq = 1000;
const uid = (prefix: string) => `${prefix}-${++seq}-${Math.floor(Math.random() * 1e6).toString(36)}`;

/** تكلفة سطر بذرة — نفس سياسة المال (منزلتان) عبر مصدر التكلفة المركزي. */
function costOf(qty: number, price: number) {
  return roundMoney(lineAmount(qty, price));
}

// بيانات أولية (تجريبية) تُدرج عند أول تشغيل
export const seedFormulas: Formula[] = [
  {
    id: 'frm-003', code: 'FRM-003', name: 'سائل تنظيف الأطباق',
    category: 'المنظفات', categoryColor: 'category-detergents', emoji: '🍽️',
    description: 'سائل أطباق فعال يزيل الدهون بسرعة ورغوة غنية',
    baseBatchSize: '100', batchUnit: 'كجم', targetPh: '8.5', status: 'approved', quality: 'vip', qualityColor: FST_COLORS.yellow700, currentVersion: 2,
    ingredientsCount: 5, estimatedCost: '4200', products: ['سائل أطباق 500مل'], section: 'detergents',
    createdAt: '2025-03-05T10:00:00.000Z', updatedAt: '2025-03-20T10:00:00.000Z',
    ingredients: [
      { id: 'i1', materialId: 'm2', materialName: 'تكسابون (SLES)', materialUnit: 'كجم', percentage: 30, quantity: 30, cost: costOf(30, 95) },
      { id: 'i2', materialId: 'm3', materialName: 'كوكاميدوبروبيل بيتين', materialUnit: 'كجم', percentage: 10, quantity: 10, cost: costOf(10, 120) },
      { id: 'i3', materialId: 'm7', materialName: 'ملح الطعام', materialUnit: 'كجم', percentage: 3, quantity: 3, cost: costOf(3, 8) },
      { id: 'i4', materialId: 'm6', materialName: 'حمض الستريك', materialUnit: 'كجم', percentage: 0.3, quantity: 0.3, cost: costOf(0.3, 35) },
      { id: 'i5', materialId: 'm1', materialName: 'ماء منزوع الأيونات', materialUnit: 'كجم', percentage: 56.7, quantity: 56.7, cost: costOf(56.7, 2) },
    ],
    steps: [
      { id: 's1', stepNumber: 1, title: 'التقليب', description: 'اذب التكسابون في الماء مع التقليب.', duration: 15, temperature: 35 },
      { id: 's2', stepNumber: 2, title: 'الضبط', description: 'أضف البيتين والملح واضبط الحموضة.', duration: 10 },
    ],
    warnings: ['تجنب ملامسة العينين'],
    tips: ['أضف الملح لتكثيف القوام تدريجياً'],
  },
  {
    id: 'frm-004', code: 'FRM-004', name: 'خصائص الصابون السائل لليدين',
    category: 'الصابون', categoryColor: 'category-soap', emoji: '🧼',
    description: 'صابون سائل ناعم للاستخدام اليومي يرطب اليدين',
    baseBatchSize: '50', batchUnit: 'كجم', targetPh: '6.0', status: 'approved', quality: 'medium', qualityColor: FST_COLORS.blue600, currentVersion: 1,
    ingredientsCount: 5, estimatedCost: '2300', products: ['صابون سائل 250مل'], section: 'detergents',
    createdAt: '2025-03-10T10:00:00.000Z', updatedAt: '2025-03-10T10:00:00.000Z',
    ingredients: [
      { id: 'i1', materialId: 'm2', materialName: 'تكسابون (SLES)', materialUnit: 'كجم', percentage: 22, quantity: 11, cost: costOf(11, 95) },
      { id: 'i2', materialId: 'm3', materialName: 'كوكاميدوبروبيل بيتين', materialUnit: 'كجم', percentage: 8, quantity: 4, cost: costOf(4, 120) },
      { id: 'i3', materialId: 'm4', materialName: 'جلسرين نباتي', materialUnit: 'كجم', percentage: 2, quantity: 1, cost: costOf(1, 45) },
      { id: 'i4', materialId: 'm1', materialName: 'ماء منزوع الأيونات', materialUnit: 'كجم', percentage: 67.8, quantity: 33.9, cost: costOf(33.9, 2) },
    ],
    steps: [
      { id: 's1', stepNumber: 1, title: 'الخلط', description: 'امزج المكونات على حرارة متوسطة.', duration: 20 },
    ],
    warnings: [], tips: ['حافظ على نسبة الجلسرين لترطيب اليدين'],
  },
  {
    id: 'frm-005', code: 'FRM-005', name: 'معطر جو برائحة اللافندر',
    category: 'معطرات الجو', categoryColor: 'category-air-freshener', emoji: '🌬️',
    description: 'رذاذ معطر جو منعش يدوم طويلاً برائحة اللافندر',
    baseBatchSize: '20', batchUnit: 'لتر', status: 'testing', quality: 'popular', qualityColor: FST_COLORS.orange600, currentVersion: 1,
    ingredientsCount: 4, estimatedCost: '1500', products: ['معطر جو 300مل'], section: 'detergents',
    createdAt: '2025-04-01T10:00:00.000Z', updatedAt: '2025-04-01T10:00:00.000Z',
    ingredients: [
      { id: 'i1', materialId: 'm1', materialName: 'ماء منزوع الأيونات', materialUnit: 'لتر', percentage: 92, quantity: 18.4, cost: costOf(18.4, 2) },
      { id: 'i2', materialId: 'm8', materialName: 'عطر ليمون', materialUnit: 'لتر', percentage: 5, quantity: 1, cost: costOf(1, 180) },
      { id: 'i3', materialId: 'm5', materialName: 'مادة حافظة MIT', materialUnit: 'لتر', percentage: 0.2, quantity: 0.04, cost: costOf(0.04, 450) },
      { id: 'i4', materialId: 'm1', materialName: 'كحول عطري', materialUnit: 'لتر', percentage: 2.8, quantity: 0.56, cost: costOf(0.56, 120) },
    ],
    steps: [
      { id: 's1', stepNumber: 1, title: 'التحضير', description: 'اخلط الكحول مع العطر ثم أضف الماء.', duration: 10 },
    ],
    warnings: ['يُحفظ بعيداً عن الحرارة العالية'],
    tips: ['استخدم زجاجة رش ناعمة للتوزيع المتساوي'],
  },
];

/** إكمال بيانات السعر للمكونات القديمة (البيانات الأولية) حتى يعمل الحساب بالوحدات */
function migrateFormula(f: Formula): Formula {
  return {
    ...f,
    ingredients: (f.ingredients || []).map((ing) => {
      if (ing.price == null) {
        const price = ing.quantity > 0 ? Math.round((ing.cost / ing.quantity) * 100) / 100 : 0;
        return { ...ing, price, priceUnit: ing.materialUnit };
      }
      return ing;
    }),
  };
}

export function loadFormulas(): Formula[] {
  if (typeof window === 'undefined') return seedFormulas.map(migrateFormula);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Formula[];
      // نصوص محفوظة ممكن تكون تالفة ترميز من لخبطة قديمة — بنصلّحها عند القراءة
      if (Array.isArray(parsed)) {
        const list = parsed.map((f) => migrateFormula(fixText(f)));
        return list;
      }
    }
  } catch {
    /* ignore */
  }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seedFormulas));
  return seedFormulas.map(migrateFormula);
}

export function saveFormulas(formulas: Formula[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(formulas));
  } catch {
    /* ignore */
  }
}

export function getFormula(id: string): Formula | undefined {
  return loadFormulas().find((f) => f.id === id);
}

export function createFormula(input: Omit<Formula, 'id' | 'createdAt' | 'updatedAt' | 'currentVersion' | 'status'> & { status?: Formula['status'] }): Formula {
  const formulas = loadFormulas();
  const now = new Date().toISOString();
  const formula: Formula = {
    ...input,
    id: uid('frm'),
    currentVersion: 1,
    status: input.status || 'draft',
    createdAt: now,
    updatedAt: now,
    ingredients: (input.ingredients || []).map((i) => ({ ...i, id: i.id || uid('ing') })),
    steps: (input.steps || []).map((s) => ({ ...s, id: s.id || uid('step') })),
  };
  formulas.unshift(formula);
  saveFormulas(formulas);
  return formula;
}

export function updateFormula(id: string, patch: Partial<Formula>): Formula | undefined {
  const formulas = loadFormulas();
  const idx = formulas.findIndex((f) => f.id === id);
  if (idx < 0) return undefined;
  const updated: Formula = {
    ...formulas[idx],
    ...patch,
    id,
    updatedAt: new Date().toISOString(),
  };
  formulas[idx] = updated;
  saveFormulas(formulas);
  return updated;
}

export function removeFormula(id: string) {
  saveFormulas(loadFormulas().filter((f) => f.id !== id));
}

export function importFormulas(list: Formula[]): number {
  const formulas = loadFormulas();
  const existing = new Set(formulas.map((f) => f.id));
  const fresh = list.filter((f) => !existing.has(f.id));
  fresh.forEach((f) => {
    if (!f.createdAt) f.createdAt = new Date().toISOString();
    if (!f.updatedAt) f.updatedAt = new Date().toISOString();
  });
  saveFormulas([...fresh, ...formulas]);
  return fresh.length;
}

/**
 * hydrateFromDb(sectionId) — يطابق الاستدعاء الحالي في FormulasView:
 *   hydrateFromDb(sectionId).catch(() => undefined)
 *
 * الجلب لهذا inc الوحيد: GET /api/formulas?section=&limit=500
 * شكل الصف: { id, code, section, name: {ar,en}|string, status, currentVersion,
 *              description, baseBatchSize, categoryName, unitSymbol, createdAt }
 * لا يمس localStorage إلا بعد نجاح الجلب وإنتاج قائمة صالحة.
 * الغرض: سدّ فجوة Build فقط دون فقد أي بيانات محلية.
 * عند الفشل يُرمى (يراقب ) أو يُقابله .catch() في المستدعي.
 */
function localizedName(n: unknown): string {
  if (typeof n === 'string') return n;
  if (n && typeof n === 'object') {
    const o = n as { ar?: unknown; en?: unknown; fr?: unknown };
    if (typeof o.ar === 'string' && o.ar.trim()) return o.ar;
    if (typeof o.en === 'string' && o.en.trim()) return o.en;
    if (typeof o.fr === 'string' && o.fr.trim()) return o.fr;
  }
  return String(n ?? '');
}

function num(v: unknown): number {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
}

function detailsToFormula(detail: Record<string, unknown>, sectionId?: string): Formula | null {
  const id = String(detail.id ?? '');
  if (!id) return null;
  const now = new Date().toISOString();
  const ingredientsRaw = Array.isArray(detail.ingredients) ? (detail.ingredients as Record<string, unknown>[]) : [];
  const stepsRaw = Array.isArray(detail.steps) ? (detail.steps as Record<string, unknown>[]) : [];
  const productsRaw = Array.isArray(detail.products) ? (detail.products as unknown[]) : [];
  const ingredients: FormulaIngredient[] = ingredientsRaw.map((ing, index) => {
    const qty = num(ing.quantity);
    const price = num(ing.materialPrice ?? (num(ing.cost) / (qty || 1)));
    const matName = localizedName(ing.materialName);
    return {
      id: String(ing.id ?? `ing-${index}`),
      materialId: String(ing.rawMaterialId ?? ''),
      materialName: matName,
      materialUnit: String(ing.unitSymbol ?? ing.unitId ?? ''),
      percentage: num(ing.percentage),
      quantity: qty,
      cost: Math.round(qty * price * 100) / 100,
      price: price || undefined,
      priceUnit: String(ing.unitSymbol ?? ing.unitId ?? '') || undefined,
      notes: typeof ing.notes === 'string' ? ing.notes : undefined,
      isOptional: Boolean(ing.isOptional),
    };
  }).filter((i) => i.materialId);
  const steps: FormulaStep[] = stepsRaw.map((s, index) => ({
    id: String(s.id ?? `step-${index + 1}`),
    stepNumber: num(s.stepNumber) || index + 1,
    title: localizedName(s.title),
    description: localizedName(s.description) || undefined,
    duration: s.duration == null ? null : num(s.duration),
    temperature: s.temperature == null ? null : Number(num(s.temperature)),
    notes: typeof s.notes === 'string' ? s.notes : undefined,
  }));
  const products: string[] = productsRaw.map((p) => localizedName(p)).filter(Boolean);
  return migrateFormula({
    id,
    code: String(detail.code ?? 'FRM-'),
    name: localizedName(detail.name) || String(detail.code ?? 'FRM-'),
    category: localizedName((detail.categoryName as unknown) ?? detail.categoryId) || '',
    categoryColor: '',
    emoji: String(detail.emoji ?? '🧪'),
    image: typeof detail.image === 'string' ? detail.image : Array.isArray(detail.images) && typeof detail.images[0] === 'string' ? detail.images[0] : undefined,
    description: localizedName(detail.description) || '',
    baseBatchSize: String(detail.baseBatchSize ?? '1'),
    batchUnit: String(detail.batchUnitSymbol ?? detail.unitSymbol ?? ''),
    targetPh: detail.targetPh == null ? undefined : String(detail.targetPh),
    targetViscosity: typeof detail.targetViscosity === 'string' ? detail.targetViscosity : undefined,
    status: (['draft', 'testing', 'approved', 'archived'].includes(String(detail.status ?? '')) ? String(detail.status) : 'draft') as Formula['status'],
    currentVersion: num(detail.currentVersion) || 1,
    ingredientsCount: ingredients.length,
    estimatedCost: String(ingredients.reduce((s, i) => s + (i.cost || 0), 0)),
    products,
    // Pricing/Quality لا تعود من DB في هذا المسار (لا أعمدة مخصصة) — لا تُخترع هنا.
    ingredients,
    steps,
    warnings: detail.notes ? [String(detail.notes)] : [],
    tips: [],
    notes: typeof detail.notes === 'string' ? detail.notes : undefined,
    safetyInstructions: typeof detail.safetyInstructions === 'string' ? detail.safetyInstructions : undefined,
    storageInstructions: typeof detail.storageInstructions === 'string' ? detail.storageInstructions : undefined,
    section: typeof detail.section === 'string' ? String(detail.section) : sectionId,
    createdAt: String(detail.createdAt ?? now),
    updatedAt: String(detail.updatedAt ?? now),
  });
}

export async function hydrateFromDb(sectionId?: string): Promise<Formula[]> {
  if (typeof window === 'undefined') return loadFormulas();
  const qs = new URLSearchParams({ limit: '500' });
  if (sectionId) qs.set('section', sectionId);
  const res = await fetch(`/api/formulas?${qs.toString()}`, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`hydrateFromDb ${res.status}`);
  const json = (await res.json()) as { success?: boolean; data?: unknown[] };
  const rows = Array.isArray(json.data) ? json.data : [];
  // 1) تجميع المعرفات (منع التكرار)
  const ids = [...new Set(rows.map((r) => String((r as Record<string, unknown>).id ?? '')).filter(Boolean))];
  // 2) تفاصيل كاملة لكل ID دون كسر البقية عند فشل واحد
  const settled = await Promise.allSettled(
    ids.map(async (id) => {
      const detailRes = await fetch(`/api/formulas/${encodeURIComponent(id)}`, { headers: { Accept: 'application/json' } });
      if (!detailRes.ok) throw new Error(detailRes.statusText);
      const dj = (await detailRes.json()) as { success?: boolean; data?: Record<string, unknown> };
      const formula = dj.data ? detailsToFormula(dj.data, sectionId) : null;
      // منع اعتبار تركيبة ناقصة كاملة: تفاصيل بلا مكونات = غير صالحة للإدراج
      if (!formula || formula.ingredients.length === 0) return null;
      return formula;
    })
  );
  const dbFormulas = settled
    .filter((s): s is PromiseFulfilledResult<Formula | null> => s.status === 'fulfilled' && s.value != null)
    .map((s) => s.value as Formula);
  // 3) الدمج الآمن: المحلي أولوية — لا يستبدل ولا يمس مكونات/خطوات قائمة
  const local = loadFormulas();
  const existing = new Set(local.map((f) => f.id));
  const fresh = dbFormulas.filter((f) => !existing.has(f.id));
  if (fresh.length > 0) {
    saveFormulas([...fresh, ...local]);
    try { window.dispatchEvent(new Event('bravo:formulas-changed')); } catch { /* ignore */ }
  }
  return fresh.length ? [...fresh, ...local] : local;
}

/**
 * جلب تركيبة واحدة من DB وإدراجها في المخزن المحلي عند غيابها.
 * لصفحات التفاصيل/التعديل/الإصدارات عند فتحها برابط مباشر دون المرور بصفحة القائمة.
 */
export async function hydrateOneFromDb(id: string, sectionId?: string): Promise<Formula | null> {
  if (typeof window === 'undefined') return null;
  const existing = getFormula(id);
  if (existing) return existing;
  const res = await fetch(`/api/formulas/${encodeURIComponent(id)}`, { headers: { Accept: 'application/json' } });
  if (!res.ok) return null;
  const dj = (await res.json()) as { success?: boolean; data?: Record<string, unknown> };
  const formula = dj.data ? detailsToFormula(dj.data, sectionId) : null;
  // نفس شرط hydrateFromDb: تفاصيل بلا مكونات = غير صالحة للإدراج
  if (!formula || formula.ingredients.length === 0) return null;
  const local = loadFormulas();
  if (!local.some((f) => f.id === formula.id)) {
    saveFormulas([formula, ...local]);
    try { window.dispatchEvent(new Event('bravo:formulas-changed')); } catch { /* ignore */ }
  }
  return formula;
}

/* ═════════ src/lib/formula-revisions.ts (مدمج) ═════════ */
export interface LocalFormulaRevision {id:string;version:number;savedAt:string;note:string;formula:Formula}
const key=(id:string)=>`bravo_formula_versions_v1:${id}`;
export function readLocalFormulaRevisions(id:string):LocalFormulaRevision[]{
 if(typeof window==='undefined')return [];
 try{const rows=JSON.parse(window.localStorage.getItem(key(id))||'[]');return Array.isArray(rows)?rows:[];}catch{return [];}
}
/** Archive before replacing a formula. A failed storage write aborts the save. */
export function archiveLocalFormulaRevision(formula:Formula){
 const rows=readLocalFormulaRevisions(formula.id);
 const snapshot={id:`${formula.id}-${formula.currentVersion}-${Date.now()}`,version:formula.currentVersion,savedAt:new Date().toISOString(),note:'محفوظة قبل تعديل التركيبة',baseBatchSize:formula.baseBatchSize,ingredientsCount:formula.ingredients.length,formula};
 window.localStorage.setItem(key(formula.id),JSON.stringify([snapshot,...rows.filter(row=>row.version!==formula.currentVersion)]));
}
