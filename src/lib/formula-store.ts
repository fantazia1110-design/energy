import { FST_COLORS } from '@/design/palette/screens/formulas';
import { lineAmount } from '@/domain/costing/amounts';
import { roundMoney } from '@/domain/costing/rounding';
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

import { fixText } from './encoding';

const STORAGE_KEY = 'bravo_formulas_v1';

/* استرجاع تركيبة الورد التجريبية لو اتشالت بالغلط من التخزين المحلي في تحديث سابق */
const RESTORE_SEED_KEY = 'bravo:restore-frm-002-v1';
function withRestoredSeed(list: Formula[]): Formula[] {
  if (typeof window === 'undefined') return list;
  try {
    if (window.localStorage.getItem(RESTORE_SEED_KEY)) return list;
    window.localStorage.setItem(RESTORE_SEED_KEY, '1');
    if (list.some((f) => f.id === 'frm-002')) return list;
    const seed = seedFormulas.find((f) => f.id === 'frm-002');
    if (!seed) return list;
    const restoredSeed = migrateFormula(seed);
    const at = list.findIndex((f) => f.id === 'frm-001');
    return at >= 0 ? [...list.slice(0, at + 1), restoredSeed, ...list.slice(at + 1)] : [restoredSeed, ...list];
  } catch {
    return list;
  }
}

let seq = 1000;
const uid = (prefix: string) => `${prefix}-${++seq}-${Math.floor(Math.random() * 1e6).toString(36)}`;

/** تكلفة سطر بذرة — نفس سياسة المال (منزلتان) عبر مصدر التكلفة المركزي. */
function costOf(qty: number, price: number) {
  return roundMoney(lineAmount(qty, price));
}

// بيانات أولية (تجريبية) تُدرج عند أول تشغيل
export const seedFormulas: Formula[] = [
  {
    id: 'frm-001',
    code: 'FRM-001',
    name: 'تركيبة شامبو الشعر اليومي',
    category: 'العناية بالشعر',
    categoryColor: 'category-hair-care',
    emoji: '💇',
    description: 'شامبو لطيف للاستخدام اليومي ينظف ويرطب الشعر',
    baseBatchSize: '100',
    batchUnit: 'كجم',
    targetPh: '5.8',
    targetViscosity: '3200',
    status: 'approved', quality: 'vip', qualityColor: FST_COLORS.yellow700,
    currentVersion: 3,
    ingredientsCount: 7,
    estimatedCost: '5600',
    products: ['شامبو يومي 250مل'],
    section: 'cosmetics',
    createdAt: '2025-01-12T10:00:00.000Z',
    updatedAt: '2025-02-01T10:00:00.000Z',
    ingredients: [
      { id: 'i1', materialId: '1', materialName: 'ماء منزوع الأيونات', materialUnit: 'كجم', percentage: 72, quantity: 72, cost: costOf(72, 2), isOptional: false },
      { id: 'i2', materialId: '2', materialName: 'تكسابون (SLES)', materialUnit: 'كجم', percentage: 15, quantity: 15, cost: costOf(15, 95), isOptional: false },
      { id: 'i3', materialId: '3', materialName: 'كوكاميدوبروبيل بيتين', materialUnit: 'كجم', percentage: 5, quantity: 5, cost: costOf(5, 120), isOptional: false },
      { id: 'i4', materialId: '4', materialName: 'جلسرين نباتي', materialUnit: 'كجم', percentage: 3, quantity: 3, cost: costOf(3, 45), isOptional: false },
      { id: 'i5', materialId: '5', materialName: 'مادة حافظة MIT', materialUnit: 'كجم', percentage: 0.1, quantity: 0.1, cost: costOf(0.1, 450), isOptional: false },
      { id: 'i6', materialId: '6', materialName: 'حمض الستريك', materialUnit: 'كجم', percentage: 0.2, quantity: 0.2, cost: costOf(0.2, 35), isOptional: false },
      { id: 'i7', materialId: '7', materialName: 'عطر أزهار', materialUnit: 'كجم', percentage: 0.7, quantity: 0.7, cost: costOf(0.7, 180), isOptional: false },
    ],
    steps: [
      { id: 's1', stepNumber: 1, title: 'تحضير الماء', description: 'ضع الماء منزوع الأيونات في الخزان وأضف الملح حتى يصل التركيز المطلوب.', duration: 10, temperature: 25 },
      { id: 's2', stepNumber: 2, title: 'إضافة المادة الشطافة', description: 'أضف التكسابون تدريجياً مع التقليب المستمر حتى الذوبان الكامل.', duration: 15, temperature: 40 },
      { id: 's3', stepNumber: 3, title: 'إضافة البيتين والجلسرين', description: 'أضف البيتين ثم الجلسرين مع التحريك البطيء.', duration: 10 },
      { id: 's4', stepNumber: 4, title: 'الضبط و التعبئة', description: 'اضبط الحموضة بحمض الستريك ثم أضف العطر والحافظة وعبّأ.', duration: 10 },
    ],
    warnings: ['لا تخلط مع مواد مؤكسدة قوية', 'ارتدِ قفازات عند التعامل مع المواد المركزة', 'احفظ بعيداً عن متناول الأطفال'],
    tips: ['أضف العطر في نهاية الخلط للحفاظ على ثباته', 'اختبار اللزوجة عند درجة حرارة 25م'],
  },
  {
    id: 'frm-002',
    code: 'FRM-002',
    name: 'تركيبة عطر الورد الدمشقي',
    category: 'العطور',
    categoryColor: 'category-perfumes',
    emoji: '🌹',
    description: 'عطر شرقي أنيق بخلاصة الورد الدمشقي الأصلي',
    baseBatchSize: '10',
    batchUnit: 'لتر',
    status: 'approved', quality: 'medium', qualityColor: FST_COLORS.blue600,
    currentVersion: 3,
    ingredientsCount: 5,
    estimatedCost: '25000',
    products: ['عطر الورد الدمشقي 50مل'],
    section: 'perfumes',
    createdAt: '2025-02-10T10:00:00.000Z',
    updatedAt: '2025-03-01T10:00:00.000Z',
    ingredients: [
      { id: 'i1', materialId: '90', materialName: 'كحول عطري', materialUnit: 'لتر', percentage: 80, quantity: 8, cost: costOf(8, 120), isOptional: false },
      { id: 'i2', materialId: '91', materialName: 'خلاصة الورد الدمشقي', materialUnit: 'لتر', percentage: 15, quantity: 1.5, cost: costOf(1.5, 3000), isOptional: false },
      { id: 'i3', materialId: '92', materialName: 'مسك أبيض', materialUnit: 'لتر', percentage: 3, quantity: 0.3, cost: costOf(0.3, 5000), isOptional: false },
      { id: 'i4', materialId: '93', materialName: 'مثبت عطري', materialUnit: 'لتر', percentage: 2, quantity: 0.2, cost: costOf(0.2, 1500), isOptional: true },
    ],
    steps: [
      { id: 's1', stepNumber: 1, title: 'تحضير الكحول', description: 'اترك الكحول العطري ليتعادل حرارته مع حرارة الغرفة.', duration: 30 },
      { id: 's2', stepNumber: 2, title: 'الخلط', description: 'أضف خلاصة الورد مع المسك تدريجياً مع التقليب.', duration: 20 },
      { id: 's3', stepNumber: 3, title: 'التعتيق', description: 'اترك الخليط ليتعمر لمدة أسبوعين في مكان بارد ومظلم.', duration: null },
    ],
    warnings: ['الكحول سريع الاشتعال - ابتعد عن مصادر اللهب', 'يُحفظ في زجاجة داكنة'],
    tips: ['قلّب بلطف ولا ترج الزجاجة بقوة', 'كلما زادت مدة التعتيق زاد نعومة العطر'],
  },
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
  {
    id: 'frm-006', code: 'FRM-006', name: 'عطر خشبي رجالي',
    category: 'عطور رجالي', categoryColor: 'category-perfumes', emoji: '🕺',
    description: 'عطر رجالي خشبي دافئ بالعود والعنبر للاستخدام اليومي',
    baseBatchSize: '10', batchUnit: 'لتر', status: 'approved', quality: 'vip', qualityColor: FST_COLORS.yellow700, currentVersion: 2,
    ingredientsCount: 4, estimatedCost: '18000', products: ['عطر خشبي رجالي 100مل'], section: 'perfumes',
    createdAt: '2025-03-15T10:00:00.000Z', updatedAt: '2025-04-01T10:00:00.000Z',
    ingredients: [
      { id: 'i1', materialId: 'm10', materialName: 'كحول عطري', materialUnit: 'لتر', percentage: 82, quantity: 8.2, cost: costOf(8.2, 120) },
      { id: 'i2', materialId: 'm12', materialName: 'دهن العود الكمبودي', materialUnit: 'لتر', percentage: 10, quantity: 1, cost: costOf(1, 22000) },
      { id: 'i3', materialId: 'm13', materialName: 'مسك أبيض', materialUnit: 'لتر', percentage: 5, quantity: 0.5, cost: costOf(0.5, 5000) },
      { id: 'i4', materialId: 'm14', materialName: 'مثبت عطري', materialUnit: 'لتر', percentage: 3, quantity: 0.3, cost: costOf(0.3, 1500) },
    ],
    steps: [
      { id: 's1', stepNumber: 1, title: 'الخلط', description: 'امزج العود مع المسك والكحول.', duration: 15 },
      { id: 's2', stepNumber: 2, title: 'التعتيق', description: 'اتركه يتعمر أسبوعين.', duration: null },
    ],
    warnings: ['الكحول قابل للاشتعال'],
    tips: ['أضف العنبر لنفحة دافئة أعمق'],
  },
  {
    id: 'frm-007', code: 'FRM-007', name: 'عطر زهري حريمي',
    category: 'عطور حريمي', categoryColor: 'category-perfumes', emoji: '💃',
    description: 'عطر حريمي أنثوي زهري فاخر بالفريزيا والياسمين',
    baseBatchSize: '10', batchUnit: 'لتر', status: 'approved', quality: 'medium', qualityColor: FST_COLORS.blue600, currentVersion: 3,
    ingredientsCount: 4, estimatedCost: '22000', products: ['عطر زهري حريمي 100مل'], section: 'perfumes',
    createdAt: '2025-03-20T10:00:00.000Z', updatedAt: '2025-04-05T10:00:00.000Z',
    ingredients: [
      { id: 'i1', materialId: 'm10', materialName: 'كحول عطري', materialUnit: 'لتر', percentage: 80, quantity: 8, cost: costOf(8, 120) },
      { id: 'i2', materialId: 'm11', materialName: 'خلاصة الورد الدمشقي', materialUnit: 'لتر', percentage: 12, quantity: 1.2, cost: costOf(1.2, 3000) },
      { id: 'i3', materialId: 'm13', materialName: 'مسك أبيض', materialUnit: 'لتر', percentage: 5, quantity: 0.5, cost: costOf(0.5, 5000) },
      { id: 'i4', materialId: 'm14', materialName: 'مثبت عطري', materialUnit: 'لتر', percentage: 3, quantity: 0.3, cost: costOf(0.3, 1500) },
    ],
    steps: [
      { id: 's1', stepNumber: 1, title: 'الخلط', description: 'امزج الخلاصة بالمسك والكحول بلطف.', duration: 20 },
    ],
    warnings: [], tips: ['الورد الطازج يعطي أفضل ثبات'],
  },
  {
    id: 'frm-008', code: 'FRM-008', name: 'غسول البشرة اليومي',
    category: 'العناية بالبشرة', categoryColor: 'category-skin-care', emoji: '✨',
    description: 'غسول لطيف ينظف البشرة دون جفاف',
    baseBatchSize: '30', batchUnit: 'كجم', targetPh: '5.5', status: 'approved', quality: 'popular', qualityColor: FST_COLORS.orange600, currentVersion: 1,
    ingredientsCount: 6, estimatedCost: '3100', products: ['غسول بشرة 200مل'], section: 'cosmetics',
    createdAt: '2025-04-10T10:00:00.000Z', updatedAt: '2025-04-10T10:00:00.000Z',
    ingredients: [
      { id: 'i1', materialId: 'm2', materialName: 'تكسابون (SLES)', materialUnit: 'كجم', percentage: 18, quantity: 5.4, cost: costOf(5.4, 95) },
      { id: 'i2', materialId: 'm3', materialName: 'كوكاميدوبروبيل بيتين', materialUnit: 'كجم', percentage: 8, quantity: 2.4, cost: costOf(2.4, 120) },
      { id: 'i3', materialId: 'm4', materialName: 'جلسرين نباتي', materialUnit: 'كجم', percentage: 3, quantity: 0.9, cost: costOf(0.9, 45) },
      { id: 'i4', materialId: 'm6', materialName: 'حمض الستريك', materialUnit: 'كجم', percentage: 0.2, quantity: 0.06, cost: costOf(0.06, 35) },
      { id: 'i5', materialId: 'm1', materialName: 'ماء منزوع الأيونات', materialUnit: 'كجم', percentage: 70.8, quantity: 21.24, cost: costOf(21.24, 2) },
    ],
    steps: [
      { id: 's1', stepNumber: 1, title: 'الخلط', description: 'امزج المكونات على حرارة منخفضة.', duration: 20 },
    ],
    warnings: ['تجنب ملامسة العينين'],
    tips: ['طبّق على بشرة رطبة للحصول على أفضل نتيجة'],
  },
  {
    id: 'frm-009', code: 'FRM-009', name: 'لوشن الجسم المرطب',
    category: 'العناية الشخصية', categoryColor: 'category-personal-care', emoji: '🚿',
    description: 'لوشن مرطب غني يترك البشرة ناعمة وحريرية',
    baseBatchSize: '40', batchUnit: 'كجم', status: 'testing', quality: 'vip', qualityColor: FST_COLORS.yellow700, currentVersion: 1,
    ingredientsCount: 5, estimatedCost: '2900', products: ['لوشن جسم 300مل'], section: 'cosmetics',
    createdAt: '2025-04-15T10:00:00.000Z', updatedAt: '2025-04-15T10:00:00.000Z',
    ingredients: [
      { id: 'i1', materialId: 'm4', materialName: 'جلسرين نباتي', materialUnit: 'كجم', percentage: 8, quantity: 3.2, cost: costOf(3.2, 45) },
      { id: 'i2', materialId: 'm15', materialName: 'زيت جوز الهند', materialUnit: 'كجم', percentage: 10, quantity: 4, cost: costOf(4, 60) },
      { id: 'i3', materialId: 'm16', materialName: 'شمع العسل', materialUnit: 'كجم', percentage: 3, quantity: 1.2, cost: costOf(1.2, 300) },
      { id: 'i4', materialId: 'm1', materialName: 'ماء منزوع الأيونات', materialUnit: 'كجم', percentage: 78.8, quantity: 31.52, cost: costOf(31.52, 2) },
    ],
    steps: [
      { id: 's1', stepNumber: 1, title: 'التسخين', description: 'أذب الشمع والزيت معاً.', duration: 10, temperature: 60 },
      { id: 's2', stepNumber: 2, title: 'الاستحلاب', description: 'أضف الماء والجلسرين ببطء مع الخفق.', duration: 15 },
    ],
    warnings: ['احذر من الحروق أثناء التسخين'],
    tips: ['الخفق بالخلاط اليدوي يعطي قواماً كريمياً'],
  },
  {
    id: 'frm-010', code: 'FRM-010', name: 'كريم الأساس السائل',
    category: 'مستحضرات التجميل', categoryColor: 'category-makeup', emoji: '💄',
    description: 'كريم أساس سائل بتغطية متوسطة ولمسة نهائية طبيعية',
    baseBatchSize: '10', batchUnit: 'كجم', status: 'draft', quality: 'medium', qualityColor: FST_COLORS.blue600, currentVersion: 1,
    ingredientsCount: 4, estimatedCost: '5000', products: ['كريم أساس 30مل'], section: 'cosmetics',
    createdAt: '2025-04-20T10:00:00.000Z', updatedAt: '2025-04-20T10:00:00.000Z',
    ingredients: [
      { id: 'i1', materialId: 'm15', materialName: 'زيت جوز الهند', materialUnit: 'كجم', percentage: 40, quantity: 4, cost: costOf(4, 60) },
      { id: 'i2', materialId: 'm4', materialName: 'جلسرين نباتي', materialUnit: 'كجم', percentage: 30, quantity: 3, cost: costOf(3, 45) },
      { id: 'i3', materialId: 'm9', materialName: 'لون أصفر', materialUnit: 'كجم', percentage: 20, quantity: 2, cost: costOf(2, 250) },
      { id: 'i4', materialId: 'm5', materialName: 'مادة حافظة MIT', materialUnit: 'كجم', percentage: 0.3, quantity: 0.03, cost: costOf(0.03, 450) },
    ],
    steps: [{ id: 's1', stepNumber: 1, title: 'المزج', description: 'امزج الزيت مع الجلسرين واللون جيداً.', duration: 30 }],
    warnings: [], tips: ['أضف اللون تدريجياً للوصول للدرجة المطلوبة'],
  },
  {
    id: 'frm-011', code: 'FRM-011', name: 'بلسم الشعر الفاخر',
    category: 'العناية بالشعر', categoryColor: 'category-hair-care', emoji: '💇',
    description: 'بلسم يعيد للشعر نعومته وحيويته',
    baseBatchSize: '60', batchUnit: 'كجم', status: 'approved', quality: 'popular', qualityColor: FST_COLORS.orange600, currentVersion: 2,
    ingredientsCount: 5, estimatedCost: '3400', products: ['بلسم شعر 200مل'], section: 'cosmetics',
    createdAt: '2025-05-01T10:00:00.000Z', updatedAt: '2025-05-05T10:00:00.000Z',
    ingredients: [
      { id: 'i1', materialId: 'm4', materialName: 'جلسرين نباتي', materialUnit: 'كجم', percentage: 6, quantity: 3.6, cost: costOf(3.6, 45) },
      { id: 'i2', materialId: 'm15', materialName: 'زيت جوز الهند', materialUnit: 'كجم', percentage: 4, quantity: 2.4, cost: costOf(2.4, 60) },
      { id: 'i3', materialId: 'm3', materialName: 'كوكاميدوبروبيل بيتين', materialUnit: 'كجم', percentage: 10, quantity: 6, cost: costOf(6, 120) },
      { id: 'i4', materialId: 'm1', materialName: 'ماء منزوع الأيونات', materialUnit: 'كجم', percentage: 80, quantity: 48, cost: costOf(48, 2) },
    ],
    steps: [{ id: 's1', stepNumber: 1, title: 'الخلط', description: 'امزج المكونات تدريجياً.', duration: 25 }],
    warnings: [], tips: ['أضف زيت الأرغان لمزيد من اللمعان'],
  },
  {
    id: 'frm-012', code: 'FRM-012', name: 'عطر نيش العود والورد',
    category: 'عطور نيش', categoryColor: 'category-perfumes', emoji: '💎',
    description: 'عطر نيش نادر بتركيبة معقدة من العود والورد التركي',
    baseBatchSize: '5', batchUnit: 'لتر', status: 'testing', quality: 'vip', qualityColor: FST_COLORS.yellow700, currentVersion: 1,
    ingredientsCount: 4, estimatedCost: '40000', products: ['عطر نيش العود والورد 50مل'], section: 'perfumes',
    createdAt: '2025-05-10T10:00:00.000Z', updatedAt: '2025-05-10T10:00:00.000Z',
    ingredients: [
      { id: 'i1', materialId: 'm10', materialName: 'كحول عطري', materialUnit: 'لتر', percentage: 75, quantity: 3.75, cost: costOf(3.75, 120) },
      { id: 'i2', materialId: 'm12', materialName: 'دهن العود الكمبودي', materialUnit: 'لتر', percentage: 15, quantity: 0.75, cost: costOf(0.75, 22000) },
      { id: 'i3', materialId: 'm11', materialName: 'خلاصة الورد الدمشقي', materialUnit: 'لتر', percentage: 8, quantity: 0.4, cost: costOf(0.4, 3000) },
      { id: 'i4', materialId: 'm14', materialName: 'مثبت عطري', materialUnit: 'لتر', percentage: 2, quantity: 0.1, cost: costOf(0.1, 1500) },
    ],
    steps: [{ id: 's1', stepNumber: 1, title: 'التوليف', description: 'توليف دقيق للعود مع الورد والكحول.', duration: 30 }],
    warnings: ['توليفة نادرة - التزم بالنسب بدقة'],
    tips: ['اتركه يتعمر لمدة شهر للحصول على عمق كامل'],
  },
  {
    id: 'frm-013', code: 'FRM-013', name: 'عطر المسك الأبيض',
    category: 'المسك', categoryColor: 'category-perfumes', emoji: '🦌',
    description: 'عطر مسك أبيض ناعم يصلح للجنسين',
    baseBatchSize: '10', batchUnit: 'لتر', status: 'approved', quality: 'medium', qualityColor: FST_COLORS.blue600, currentVersion: 2,
    ingredientsCount: 4, estimatedCost: '14000', products: ['عطر المسك الأبيض 50مل'], section: 'perfumes',
    createdAt: '2025-05-15T10:00:00.000Z', updatedAt: '2025-05-15T10:00:00.000Z',
    ingredients: [
      { id: 'i1', materialId: 'm10', materialName: 'كحول عطري', materialUnit: 'لتر', percentage: 85, quantity: 8.5, cost: costOf(8.5, 120) },
      { id: 'i2', materialId: 'm13', materialName: 'مسك أبيض', materialUnit: 'لتر', percentage: 12, quantity: 1.2, cost: costOf(1.2, 5000) },
      { id: 'i3', materialId: 'm14', materialName: 'مثبت عطري', materialUnit: 'لتر', percentage: 3, quantity: 0.3, cost: costOf(0.3, 1500) },
    ],
    steps: [{ id: 's1', stepNumber: 1, title: 'الخلط', description: 'ذوّب المسك في الكحول.', duration: 15 }],
    warnings: [], tips: ['المسك يعطي ثباتاً رائعاً على الملابس'],
  },
  {
    id: 'frm-014', code: 'FRM-014', name: 'دهن العود الكمبودي',
    category: 'دهن العود', categoryColor: 'category-perfumes', emoji: '🪵',
    description: 'دهن عود كمبودي فاخر بتركيز عالي',
    baseBatchSize: '1', batchUnit: 'لتر', status: 'testing', quality: 'popular', qualityColor: FST_COLORS.orange600, currentVersion: 1,
    ingredientsCount: 3, estimatedCost: '32000', products: ['دهن عود كمبودي 12مل'], section: 'perfumes',
    createdAt: '2025-05-20T10:00:00.000Z', updatedAt: '2025-05-20T10:00:00.000Z',
    ingredients: [
      { id: 'i1', materialId: 'm12', materialName: 'دهن العود الكمبودي', materialUnit: 'لتر', percentage: 90, quantity: 0.9, cost: costOf(0.9, 22000) },
      { id: 'i2', materialId: 'm13', materialName: 'مسك أبيض', materialUnit: 'لتر', percentage: 5, quantity: 0.05, cost: costOf(0.05, 5000) },
      { id: 'i3', materialId: 'm14', materialName: 'مثبت عطري', materialUnit: 'لتر', percentage: 5, quantity: 0.05, cost: costOf(0.05, 1500) },
    ],
    steps: [{ id: 's1', stepNumber: 1, title: 'التعتيق', description: 'توليفة مركزة تحتاج تعتيق طويل.', duration: null }],
    warnings: ['مركز جداً - يُستخدم بكميات ضئيلة'],
    tips: ['خففه بالكحول لصنع عطر العود'],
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
        const restored = withRestoredSeed(list);
        if (restored !== list) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(restored));
        return restored;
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
