#!/usr/bin/env node
/**
 * ============================================================
 *  بذر بيانات تجريبية شاملة لكل وحدات BRAVO ERP
 *  ------------------------------------------------------------
 *  يزرع 10 سجلات تجريبية لكل وحدة في كل قسم (منظفات / تجميل / عطور)
 *  مع ربطها ببعضها (مورد ← مادة ← تركيبة ← منتج ← أمر شراء ← إذن استلام
 *  ← دفعة ← فاتورة ← عميل ← حركة مخزون ← دفعة إنتاج) ليجرّب المستخدم
 *  كل الشاشات وكل الوظائف والتنسيق.
 *
 *  ✔ آمن للتكرار: كل صف بمعرّف UUID ثابت مشتق من مفتاحه الطبيعي
 *    + ON CONFLICT DO NOTHING → إعادة التشغيل لا تُنشئ تكرارًا.
 *  ✔ آمن: لا يمسّ أي صف موجود مسبقًا (بيانات المستخدم) إطلاقًا.
 *  ✔ ذرّي: كله داخل معاملة واحدة — إما أن ينجح كله أو يُلغى كله.
 *
 *  الاستخدام:
 *     node scripts/seed-demo-data.mjs                    # زرع (لا يمسّ شيئًا موجودًا)
 *     node scripts/seed-demo-data.mjs --reset            # حذف بيانات DEMO ثم إعادة الزرع
 *     node scripts/seed-demo-data.mjs --section cosmetics # قسم واحد فقط
 *     node scripts/seed-demo-data.mjs --dry-run          # معاينة الخطة بلا كتابة
 * ============================================================
 */
import crypto from 'node:crypto';
import pg from 'pg';
import { hashPassword } from '../src/lib/password-core.mjs';

const { Pool } = pg;

const DB_URL =
  process.env.DATABASE_URL || 'postgresql://postgres:postgres@127.0.0.1:55432/app_db';

/* ---------- معرّفات ثابتة مشتقّة من مفتاح طبيعي (idempotent + قابلة للحذف بدقة) ---------- */
function stableId(key) {
  const h = crypto.createHash('sha256').update(`bravo-demo:${key}`).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

/* معرّفات صفحات DEMO التي زرعناها — تُستخدم في --reset */
const demoIds = new Set();

/* مقياس الأعداد: money بالقرش (100) و quantity بأربع خانات (10000) */
const M = 100;
const Q = 10000;
const m = (v) => Math.round(v * M);
const mstr = (v) => (v / M).toFixed(2);
const q = (v) => Math.round(v * Q);
const qstr = (v) => (v / Q).toFixed(4);
/** نسبة من مبلغ قرشي — بالضبط بلا خطأ فاصلة عائمة */
const pctOf = (cents, percent) => Math.round((cents * percent) / 100);

const args = process.argv.slice(2);
const RESET = args.includes('--reset');
const DRY_RUN = args.includes('--dry-run');
const sectionArg = args.includes('--section') ? args[args.indexOf('--section') + 1] : null;

/* ============================================================
   المحتوى التجريبي لكل قسم
   ============================================================ */

const SECTIONS = {
  detergents: {
    label: 'المنظفات',
    code: 'DET',
    cats: [
      ['raw_material', 'مساحيق ومنظفات صناعية', '#3b82f6', 'chemical'],
      ['raw_material', 'أحماض وقلويات', '#06b6d4', 'chemical'],
      ['raw_material', 'إنزيمات حيوية', '#10b981', 'oil'],
      ['raw_material', 'زيوت ومذيبات', '#f59e0b', 'oil'],
      ['product', 'منظفات سائلة', '#2563eb', 'package'],
      ['product', 'مساحيق تنظيف', '#1d4ed8', 'package'],
      ['product', 'منظفات متخصصة', '#7c3aed', 'package'],
      ['formula', 'تركيبات سائلة', '#8b5cf6', 'flask'],
      ['formula', 'تركيبات جافة', '#6366f1', 'flask'],
      ['formula', 'تركيبات متخصصة', '#a855f7', 'flask'],
    ],
    // [الاسم, الإنجليزي, الوحدة, السعر, الكمية الابتدائية, الحد الأدنى, فهرس التصنيف]
    materials: [
      ['سلفات الصوديوم', 'Sodium Sulfate', 'kg', 42.5, 1200, 200, 0],
      ['حمض السلفوريك', 'Sulfuric Acid', 'L', 88, 180, 50, 1],
      ['هيدروكسيد الصوديوم', 'Sodium Hydroxide', 'kg', 35, 640, 120, 1],
      ['سلفات المنغنيز', 'Manganese Sulfate', 'kg', 96, 260, 60, 0],
      ['سلفات الكلور', 'Sodium Hypochlorite', 'L', 54, 320, 80, 0],
      ['منظف إنزيمي', 'Enzymatic Cleaner', 'L', 310, 45, 15, 2],
      ['سلفات الكالسيوم', 'Calcium Sulfate', 'kg', 18, 900, 250, 0],
      ['حمض الستريك', 'Citric Acid', 'kg', 76, 210, 50, 1],
      ['كربونات الصوديوم', 'Sodium Carbonate', 'kg', 22, 760, 200, 0],
      ['بربورات الصوديوم', 'Sodium Borate', 'kg', 64, 150, 40, 0],
    ],
    // [الاسم, الإنجليزي, الوحدة, سعر البيع, التكلفة, المخزون, الحد الأدنى, نوع المنتج, فهرس التصنيف]
    products: [
      ['سائل غسيل أطباق بالليمون', 'Lemon Dish Soap', 'piece', 68, 41, 480, 60, 'manufactured', 4],
      ['مسحوق غسيل أوتوماتيك', 'Auto Detergent Powder', 'piece', 185, 112, 160, 25, 'manufactured', 5],
      ['منظف أرضيات معطر', 'Perfumed Floor Cleaner', 'piece', 92, 55, 240, 40, 'manufactured', 4],
      ['مزيل عرق رغوي', 'Foam Deodorant', 'piece', 145, 88, 120, 20, 'manufactured', 6],
      ['سائل غسل زجاج', 'Glass Cleaner', 'piece', 55, 31, 360, 70, 'manufactured', 4],
      ['منظف أطباق صناعي', 'Industrial Degreaser', 'piece', 130, 79, 140, 30, 'manufactured', 6],
      ['مسحوق تنظيف بارد', 'Cold Cleaning Powder', 'piece', 210, 128, 95, 20, 'manufactured', 5],
      ['سائل جلي مركّز', 'Concentrated Gel', 'piece', 78, 44, 300, 50, 'manufactured', 4],
      ['مطهر أسطح', 'Surface Disinfectant', 'piece', 118, 70, 175, 30, 'manufactured', 6],
      ['منظف سجاد', 'Carpet Cleaner', 'piece', 165, 99, 110, 20, 'manufactured', 6],
    ],
    // [الاسم, الإنجليزي, الوحدة, حجم الدفعة, pH, اللزوجة]
    formulas: [
      ['تركيبة سائل غسيل أطباق', 'Dish Soap Base', 'L', 500, 7.2, 'منخفضة'],
      ['تركيبة مسحوق غسيل', 'Detergent Powder Base', 'kg', 400, 9.5, 'منخفضة'],
      ['تركيبة منظف أرضيات', 'Floor Cleaner Base', 'L', 600, 8.1, 'منخفضة'],
      ['تركيبة مزيل عرق', 'Deodorant Base', 'L', 300, 5.6, 'متوسطة'],
      ['تركيبة سائل غسل زجاج', 'Glass Cleaner Base', 'L', 500, 7.8, 'منخفضة'],
      ['تركيبة منظف صناعي', 'Industrial Cleaner Base', 'L', 450, 11.2, 'متوسطة'],
      ['تركيبة مطهر أسطح', 'Disinfectant Base', 'L', 400, 6.4, 'منخفضة'],
      ['تركيبة مسحوق تنظيف', 'Cleaning Powder Base', 'kg', 350, 10.1, 'منخفضة'],
      ['تركيبة سائل جلي', 'Concentrated Gel Base', 'L', 500, 7.0, 'عالية'],
      ['تركيبة منظف سجاد', 'Carpet Cleaner Base', 'L', 450, 7.9, 'متوسطة'],
    ],
    suppliers: [
      'شركة النور للمواد الكيميائية',
      'المصنع الحديث للمنظفات',
      'شركة الأمل للمواد الأولية',
      'شركة الفجر الكيماوية',
      'مجموعة الريف للصناعات الكيماوية',
      'مصنع السلام للمنظفات',
      'شركة الازدهار للمواد الأولية',
      'شركة الصفوة للكيماويات',
      'شركة التقوى للمواد الأولية',
      'مصنع ابن سينا للصناعات النظيفة',
    ],
    customers: [
      'سوبرماركت النور',
      'صيدلية العزبي',
      'مول الصفا الحديث',
      'أسواق الوفاء',
      'سوبرماركت الريحان',
      'صيدلية الشفاء',
      'متجر الازدهار',
      'أسواق المدينة',
      'مول السلام',
      'تجارة الأمانة',
    ],
  },

  cosmetics: {
    label: 'مستحضرات التجميل',
    code: 'COS',
    cats: [
      ['raw_material', 'زيوت طبيعية', '#f59e0b', 'oil'],
      ['raw_material', 'مواد فعالة نشطة', '#8b5cf6', 'vitamin'],
      ['raw_material', 'مواد حافظة ومثبتات', '#06b6d4', 'chemical'],
      ['raw_material', 'عطور ومواد عطرية', '#ec4899', 'fragrance'],
      ['product', 'عناية بالبشرة', '#7c3aed', 'package'],
      ['product', 'عناية بالشعر', '#a855f7', 'package'],
      ['product', 'عناية بالجسم', '#6366f1', 'package'],
      ['formula', 'تركيبات خفيفة', '#10b981', 'flask'],
      ['formula', 'تركيبات ترطيب عميق', '#0ea5e9', 'flask'],
      ['formula', 'تركيبات علاجية', '#ef4444', 'flask'],
    ],
    materials: [
      ['جلسرين', 'Glycerin', 'L', 64, 340, 80, 0],
      ['سيراميد', 'Ceramide NP', 'kg', 1450, 22, 8, 1],
      ['حمض الهيالورونيك', 'Hyaluronic Acid', 'kg', 3200, 14, 5, 1],
      ['فيتامين سي', 'Vitamin C (Ascorbic)', 'kg', 780, 35, 12, 1],
      ['نياسيناميد', 'Niacinamide', 'kg', 420, 48, 15, 1],
      ['زبدة الشيا', 'Shea Butter', 'kg', 260, 120, 40, 0],
      ['زيت الأرغان', 'Argan Oil', 'L', 520, 95, 30, 0],
      ['سكوالان', 'Squalane', 'L', 980, 30, 10, 0],
      ['ألانتوين', 'Allantoin', 'kg', 610, 26, 10, 2],
      ['سيرين', 'Serine', 'kg', 540, 40, 12, 2],
    ],
    products: [
      ['كريم مرطب بالهيالورونيك', 'Hyaluronic Moisturizer', 'piece', 320, 178, 220, 40, 'manufactured', 4],
      ['سيروم فيتامين سي 10%', 'Vitamin C Serum 10%', 'piece', 285, 152, 260, 50, 'manufactured', 4],
      ['غسول وجه لطيف', 'Gentle Face Wash', 'piece', 145, 74, 340, 60, 'manufactured', 4],
      ['ماسك طين مغربي', 'Moroccan Clay Mask', 'piece', 210, 118, 190, 35, 'manufactured', 4],
      ['مرطب شفاه بزبدة الشيا', 'Shea Lip Balm', 'piece', 95, 46, 400, 70, 'manufactured', 6],
      ['سيروم نياسيناميد 5%', 'Niacinamide Serum 5%', 'piece', 265, 141, 235, 45, 'manufactured', 4],
      ['كريم العين المرطب', 'Eye Cream', 'piece', 340, 189, 150, 30, 'manufactured', 4],
      ['زيت الأرغان النقي', 'Pure Argan Oil', 'piece', 255, 132, 175, 30, 'manufactured', 6],
      ['حليب منظف للبشرة', 'Cleansing Milk', 'piece', 175, 88, 280, 50, 'manufactured', 4],
      ['واقي شمس SPF 50', 'Sunscreen SPF 50', 'piece', 395, 225, 160, 30, 'manufactured', 6],
    ],
    formulas: [
      ['تركيبة كريم مرطب', 'Moisturizer Cream Base', 'kg', 200, 5.8, 'عالية'],
      ['تركيبة سيروم فيتامين سي', 'Vitamin C Serum Base', 'L', 150, 4.2, 'منخفضة'],
      ['تركيبة غسول وجه', 'Face Wash Base', 'kg', 300, 5.5, 'متوسطة'],
      ['تركيبة ماسك طين', 'Clay Mask Base', 'kg', 250, 6.1, 'عالية'],
      ['تركيبة مرطب شفاه', 'Lip Balm Base', 'kg', 100, 4.8, 'عالية'],
      ['تركيبة سيروم نياسيناميد', 'Niacinamide Serum Base', 'L', 150, 5.1, 'منخفضة'],
      ['تركيبة كريم العين', 'Eye Cream Base', 'kg', 80, 5.9, 'عالية'],
      ['تركيبة زيت الأرغان', 'Argan Oil Base', 'L', 200, 4.5, 'منخفضة'],
      ['تركيبة حليب منظف', 'Cleansing Milk Base', 'kg', 350, 5.6, 'متوسطة'],
      ['تركيبة واقي شمس', 'Sunscreen Base', 'L', 250, 5.2, 'متوسطة'],
    ],
    suppliers: [
      'شركة الجمال للمواد الخام',
      'مصنع آفاق للتركيبات',
      'شركة رواق للتجميل',
      'مصنع لاند مارك للتركيبات',
      'شركة سكينة للمواد الخام',
      'مجموعة Skinner للمواد التجميلية',
      'شركة الندى للمواد التجميلية',
      'مصنع أروى للصناعات التجميلية',
      'شركة الياقوت للتوريدات',
      'مؤسسة بابل لمواد التجميل',
    ],
    customers: [
      'صيدلية ميسل',
      'عيادة منير الجلدية',
      'صالون لمسة',
      'سوبرماركت الأحمد',
      'متجر العناية',
      'صيدلية الأمل',
      'عيادة كوزمتك',
      'محل الأناقة',
      'مركز أضواء',
      'عيادة نور الجمالية',
    ],
  },

  perfumes: {
    label: 'العطور',
    code: 'PER',
    cats: [
      ['raw_material', 'زيوت عطرية طبيعية', '#d97706', 'oil'],
      ['raw_material', 'مواد عطرية ثابتة', '#f59e0b', 'fragrance'],
      ['raw_material', 'ألواح ومواد خشبية', '#a16207', 'oil'],
      ['raw_material', 'كحول ومذيبات', '#78716c', 'chemical'],
      ['product', 'عطور شرقية', '#b45309', 'package'],
      ['product', 'عطور مائية', '#fbbf24', 'package'],
      ['product', 'بخور وعطور منزلية', '#d97706', 'package'],
      ['formula', 'تركيبات أو دو', '#f59e0b', 'flask'],
      ['formula', 'تركيبات شرقية', '#ea580c', 'flask'],
      ['formula', 'تركيبات خفيفة', '#ca8a04', 'flask'],
    ],
    materials: [
      ['مسك أبيض', 'White Musk', 'kg', 1850, 18, 6, 1],
      ['عنبر', 'Amber', 'kg', 2200, 14, 5, 1],
      ['زيت الورد الدمشقي', 'Damask Rose Oil', 'L', 3400, 22, 8, 0],
      ['خشب الصندل', 'Sandalwood', 'kg', 1600, 26, 10, 2],
      ['فانيليا', 'Vanilla Extract', 'L', 1250, 32, 12, 0],
      ['جيرانيول', 'Geraniol', 'L', 780, 45, 18, 1],
      ['زيت الليمون', 'Lemon Oil', 'L', 620, 54, 20, 0],
      ['برغموت', 'Bergamot', 'L', 940, 30, 12, 0],
      ['كومارين', 'Coumarin', 'kg', 420, 38, 15, 1],
      ['ألدهايدات', 'Aldehydes', 'kg', 1980, 16, 6, 1],
    ],
    products: [
      ['عطر شرقي فاخر', 'Luxury Oriental Perfume', 'piece', 890, 512, 90, 15, 'manufactured', 4],
      ['عطر مائي منعش', 'Fresh Aqua Perfume', 'piece', 640, 358, 140, 25, 'manufactured', 5],
      ['عطر خشبي رجالي', 'Woody Men Perfume', 'piece', 780, 441, 110, 20, 'manufactured', 4],
      ['بخور فاخر', 'Premium Bakhoor', 'piece', 520, 296, 160, 25, 'manufactured', 6],
      ['دهان عطر مكثف', 'Perfume Concentrate', 'piece', 1150, 664, 75, 12, 'manufactured', 4],
      ['عطر نسائي زهري', 'Floral Women Perfume', 'piece', 820, 469, 105, 18, 'manufactured', 4],
      ['عطر أو دو بارفان', 'Eau de Parfum Unisex', 'piece', 960, 553, 95, 15, 'manufactured', 5],
      ['معطر جسم مسكي', 'Musk Body Mist', 'piece', 340, 189, 200, 35, 'manufactured', 6],
      ['زيت عطر مركّز', 'Concentrated Perfume Oil', 'piece', 720, 412, 85, 15, 'manufactured', 4],
      ['عطر أطفال منعش', 'Kids Fresh Perfume', 'piece', 290, 158, 180, 30, 'manufactured', 5],
    ],
    formulas: [
      ['تركيبة عطر شرقي', 'Oriental Perfume Base', 'L', 50, 5.4, 'منخفضة'],
      ['تركيبة عطر مائي', 'Aqua Perfume Base', 'L', 60, 5.8, 'منخفضة'],
      ['تركيبة عطر خشبي', 'Woody Perfume Base', 'L', 50, 5.2, 'منخفضة'],
      ['تركيبة بخور', 'Bakhoor Base', 'kg', 40, 5.0, 'منخفضة'],
      ['تركيبة دهان عطر', 'Perfume Concentrate Base', 'L', 30, 5.6, 'منخفضة'],
      ['تركيبة عطر نسائي', 'Floral Perfume Base', 'L', 50, 5.9, 'منخفضة'],
      ['تركيبة أو دو بارفان', 'EDP Base', 'L', 55, 5.5, 'منخفضة'],
      ['تركيبة معطر جسم', 'Body Mist Base', 'L', 80, 5.7, 'منخفضة'],
      ['تركيبة زيت عطر', 'Perfume Oil Base', 'L', 40, 5.3, 'منخفضة'],
      ['تركيبة عطر أطفال', 'Kids Perfume Base', 'L', 70, 6.0, 'منخفضة'],
    ],
    suppliers: [
      'شركة العود الأصيل',
      'مصنع الورد الدمشقي',
      'شركة المسك الأصيل',
      'مصنع العطور الملكية',
      'شركة الهسبسة للتوريد',
      'مصنع أطياب للعطور',
      'شركة العنبر الذهبي',
      'مصنع عطور السلطان',
      'شركة الريحان للعطور',
      'مؤسسة زهرة الليل',
    ],
    customers: [
      'محل العطور الفاخر',
      'بوتيك الورد',
      'محل عطور إلياس',
      'صالون أناقة',
      'متجر الفخامة',
      'معرض الأطياف',
      'محل نجوم العطور',
      'بوتيك الفجر',
      'متجر الروائح',
      'محل عطور النخبة',
    ],
  },
};

/* أسماء المصروفات (10 لكل قسم) */
const EXPENSE_KINDS = [
  ['إيجار المصنع', 'EXP-RENT', 45000, 'bank_transfer'],
  ['فاتورة الكهرباء', 'EXP-POWER', 12800, 'bank_transfer'],
  ['فاتورة المياه', 'EXP-WATER', 3200, 'instapay'],
  ['صيانة المعدات', 'EXP-MAINT', 8600, 'cash'],
  ['الرواتب الشهرية', 'EXP-SALARY', 96000, 'bank_transfer'],
  ['التسويق والإعلان', 'EXP-MARKET', 15400, 'vodafone_cash'],
  ['النقل والشحن', 'EXP-TRANSPORT', 7300, 'cash'],
  ['مستلزمات نظافة', 'EXP-CLEAN', 2100, 'cash'],
  ['مصروفات تأمين', 'EXP-INSURE', 6400, 'bank_transfer'],
  ['أدوات مكتبية', 'EXP-OFFICE', 1850, 'vodafone_cash'],
];

/* ============================================================
   أدوات مساعدة
   ============================================================ */

const counts = {};
function bump(table, n = 1) {
  counts[table] = (counts[table] || 0) + n;
}

/** صورة SVG صغيرة (data URL base64) — ASCII-safe تعمل مع ترميز WIN1256 */
function svgImage(label, color) {
  const c = color || '#0d9488';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="#0f172a"/></linearGradient></defs><rect width="240" height="240" rx="30" fill="url(#g)"/><circle cx="186" cy="52" r="58" fill="#ffffff" opacity="0.10"/><text x="120" y="140" font-family="Tajawal, Segoe UI, sans-serif" font-size="76" font-weight="800" fill="#ffffff" text-anchor="middle" direction="rtl">${label}</text></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`;
}

/** أول حرفين من الاسم العربي — تسمية قصيرة للصورة */
function shortLabel(name) {
  const words = String(name || '').trim().split(/\s+/);
  const txt = words.length > 1 ? `${words[0][0] ?? ''}${words[1][0] ?? ''}` : (name || '').slice(0, 2);
  return txt || '—';
}

/**
 * منفّذ الكتابة: في وضع «المعاينة» (execute=false) لا يُكتب شيء فعليًا —
 * نكتفي بجمع المعرّفات للحذف لاحقًا، ثم نعيد نفس الزرع فعليًا.
 */
function makeExec(execute, client) {
  return {
    execute,
    async q(sql, params) {
      if (this.execute) await client.query(sql, params);
    },
  };
}

/** يحوّل اسم حقل camelCase إلى اسم العمود snake_case في قاعدة البيانات */
function toColumn(key) {
  return key.replace(/[A-Z]/g, (ch) => `_${ch.toLowerCase()}`);
}

/**
 * أعمدة jsonb التي تُخزَّن كمصفوفة.
 * node-postgres يحوّل مصفوفات JS إلى Postgres array literal ({...}) لا JSON،
 * فنمرّرها كنص JSON صراحةً — وإلا رفضها Postgres (invalid input syntax for type json).
 */
const JSONB_ARRAY_COLUMNS = new Set(['images', 'documents', 'substitutes', 'attachments']);

async function ins(exec, table, row) {
  const keys = Object.keys(row).filter((c) => row[c] !== undefined);
  const cols = keys.map(toColumn);
  const vals = keys.map((c) =>
    JSONB_ARRAY_COLUMNS.has(c) && Array.isArray(row[c]) ? JSON.stringify(row[c]) : row[c]
  );
  const ph = keys.map((_, i) => `$${i + 1}`);
  await exec.q(
    `INSERT INTO ${table} (${cols.map((c) => `"${c}"`).join(', ')}) VALUES (${ph.join(', ')}) ON CONFLICT DO NOTHING`,
    vals
  );
  if (exec.execute) bump(table);
}

/** يضمن وجود صف بمفتاح طبيعي ويعيد id — لا ينشئ تكرارًا ولا يحذف شيئًا */
async function ensure(exec, client, table, keyCol, keyValue, id, row) {
  const found = await client.query(`SELECT id FROM ${table} WHERE ${keyCol} = $1 LIMIT 1`, [keyValue]);
  if (found.rows.length) {
    /* إن كان الصف هو صفنا (معرّفه الثابت) فسجّله ليُحذف مع --reset */
    if (found.rows[0].id === id) demoIds.add(id);
    return found.rows[0].id;
  }
  demoIds.add(id);
  await ins(exec, table, { id, ...row });
  return id;
}

/** صف تجريبي بمعرّف ثابت مشتق من مفتاحه */
async function demo(exec, table, key, row) {
  const id = stableId(key);
  demoIds.add(id);
  await ins(exec, table, { id, ...row });
  return id;
}

/* دفتر المخزون: بند ← الكمية الحالية (بأربع خانات) */
const stock = new Map();
function stockOf(type, id) {
  const k = `${type}:${id}`;
  if (!stock.has(k)) stock.set(k, 0);
  return stock.get(k);
}
function addStock(type, id, delta) {
  const k = `${type}:${id}`;
  const next = stockOf(type, id) + delta;
  stock.set(k, next);
  return next;
}

/* ============================================================
   الحذف (--reset) — من الأبناء إلى الآباء
   ============================================================ */

const RESET_ORDER = [
  'invoice_payments', 'invoice_items', 'payments', 'customer_account_movements', 'invoices',
  'sales_return_items', 'sales_returns',
  'pos_held_sales', 'pos_shifts',
  'goods_receipt_lines', 'goods_receipts',
  'purchase_order_lines', 'purchase_orders',
  'supplier_account_movements', 'supplier_payments',
  'production_packaging_consumption', 'production_consumption', 'production_batches',
  'product_barcodes', 'product_packaging', 'products',
  'formula_steps', 'formula_ingredients', 'formula_versions', 'formulas',
  'packaging_items',
  'raw_material_prices', 'raw_materials',
  'inventory_movements', 'warehouse_stocks',
  'stocktake_lines', 'stocktakes', 'stock_transfer_lines', 'stock_transfers', 'warehouses',
  'customers', 'suppliers', 'expenses', 'categories',
  'audit_logs', 'notifications', 'lessons', 'books',
  'users', 'organizations',
];

/**
 * العلاقات ابن ← أب: يُحذف الابن أولًا لو ينتمي لأب تجريبي.
 * هذا يحمي من الصفوف يتيمة من نسخ سابقة (معرّفات مختلفة) — لا يترك مراجع مكسورة.
 */
const CHILD_FIRST = [
  ['invoice_payments', 'invoice_id', 'invoices'],
  ['invoice_items', 'invoice_id', 'invoices'],
  ['payments', 'invoice_id', 'invoices'],
  ['customer_account_movements', 'customer_id', 'customers'],
  ['sales_return_items', 'return_id', 'sales_returns'],
  ['goods_receipt_lines', 'receipt_id', 'goods_receipts'],
  ['purchase_order_lines', 'po_id', 'purchase_orders'],
  ['supplier_account_movements', 'supplier_id', 'suppliers'],
  ['supplier_payments', 'supplier_id', 'suppliers'],
  ['production_packaging_consumption', 'batch_id', 'production_batches'],
  ['production_consumption', 'batch_id', 'production_batches'],
  ['product_barcodes', 'product_id', 'products'],
  ['product_packaging', 'product_id', 'products'],
  ['formula_steps', 'formula_version_id', 'formula_versions'],
  ['formula_ingredients', 'formula_version_id', 'formula_versions'],
  ['raw_material_prices', 'raw_material_id', 'raw_materials'],
  ['stocktake_lines', 'stocktake_id', 'stocktakes'],
  ['stock_transfer_lines', 'transfer_id', 'stock_transfers'],
  ['pos_held_sales', 'shift_id', 'pos_shifts'],
];

async function resetDemo(client, ids) {
  let total = 0;
  const arr = [...ids];
  if (!arr.length) return 0;

  /* 1) حذف الأبناء الذين ينتمون لآباء تجريبيين (يشمل الصفوف يتيمة من نسخ أقدم) */
  for (const [child, fk, parent] of CHILD_FIRST) {
    const r = await client.query(
      `DELETE FROM ${child} WHERE ${fk} IN (SELECT id FROM ${parent} WHERE id = ANY($1::uuid[]))`,
      [arr]
    );
    total += r.rowCount || 0;
  }
  /* تحويلات المستودعات تشير إلى مستودعين */
  for (const fk of ['from_warehouse_id', 'to_warehouse_id']) {
    const r = await client.query(
      `DELETE FROM stock_transfers WHERE ${fk} IN (SELECT id FROM warehouses WHERE id = ANY($1::uuid[]))`,
      [arr]
    );
    total += r.rowCount || 0;
  }

  /* 2) حذف الباقي بالمعرّف الثابت */
  for (const table of RESET_ORDER) {
    const r = await client.query(`DELETE FROM ${table} WHERE id = ANY($1::uuid[])`, [arr]);
    total += r.rowCount || 0;
  }
  return total;
}

/* ============================================================
   الزرع
   ============================================================ */

const PAY_METHODS = ['cash', 'bank_transfer', 'vodafone_cash', 'instapay', 'other'];
const PO_STATUSES = ['draft', 'approved', 'partial', 'received', 'cancelled'];
const BATCH_STATUSES = ['draft', 'planned', 'awaiting_stock', 'ready', 'in_progress', 'quality_check', 'completed'];

function daysAgo(n, hour = 9, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hour, minute, 0, 0);
  return d;
}

/**
 * جسم الزرع — يعمل مرتين:
 *   1) تمريرة «جمع» (execute=false): لا كتابة — لجمع كل المعرّفات الثابتة.
 *   2) تمريرة «زرع» (execute=true): الكتابة الفعلية.
 * المروران متطابقان في النتائج لأن كل المعرّفات مشتقّة من مفاتيح ثابتة.
 */
async function runSeed(client, exec, sectionIds) {
  stock.clear();

  /* ---------- المؤسسة والمستخدمون ---------- */
  const orgRow = await client.query('SELECT id FROM organizations ORDER BY created_at LIMIT 1');
  const orgId = orgRow.rows.length
    ? orgRow.rows[0].id
    : await demo(exec, 'organizations', 'org:bravo', {
        name: { ar: 'برافو للصناعات الكيميائية', en: 'BRAVO Chemical Industries' },
        address: 'المنطقة الصناعية — مدينة نصر، القاهرة',
        phone: '01000000000',
        email: 'info@bravo.local',
        currency: 'EGP',
        taxNumber: 'EG-847-293-011',
        settings: {},
      });

    const adminId = await ensure(exec, client, 'users', 'email', 'admin@bravo.local', stableId('user:admin'), {
      organizationId: orgId,
      email: 'admin@bravo.local',
      passwordHash: await hashPassword('Bravo@2026'),
      name: { ar: 'مدير النظام', en: 'System Admin' },
      phone: '01000000001',
      role: 'admin',
      permissions: [],
      isActive: true,
    });
    const accountantId = await ensure(exec, client, 'users', 'email', 'accountant@bravo.local', stableId('user:accountant'), {
      organizationId: orgId,
      email: 'accountant@bravo.local',
      passwordHash: await hashPassword('Bravo@2026'),
      name: { ar: 'محاسب النظام', en: 'System Accountant' },
      phone: '01000000002',
      role: 'accountant',
      permissions: [],
      isActive: true,
    });

    /* ---------- وحدات القياس (10) ---------- */
    const UNIT_DEFS = [
      ['كيلوجرام', 'Kilogram', 'كجم', 'weight', true],
      ['جرام', 'Gram', 'جم', 'weight', false],
      ['ملليجرام', 'Milligram', 'مجم', 'weight', false],
      ['لتر', 'Liter', 'لتر', 'volume', true],
      ['ملليلتر', 'Milliliter', 'مل', 'volume', false],
      ['قطعة', 'Piece', 'قطعة', 'piece', true],
      ['علبة', 'Box', 'علبة', 'piece', false],
      ['كيس', 'Bag', 'كيس', 'piece', false],
      ['رول', 'Roll', 'رول', 'piece', false],
      ['طن', 'Ton', 'طن', 'weight', false],
    ];
    const units = {};
    for (const [ar, en, symbol, type, isBase] of UNIT_DEFS) {
      units[symbol] = await ensure(exec, client, 'units', 'symbol', symbol, stableId(`unit:${symbol}`), {
        organizationId: orgId,
        name: { ar, en },
        symbol,
        type,
        conversionFactor: '1',
        isBase,
      });
    }
    const unitByName = { kg: units['كجم'], g: units['جم'], L: units['لتر'], piece: units['قطعة'] };

    /* ---------- العملات (5) ---------- */
    const CUR_DEFS = [
      ['EGP', 'جنيه مصري', 'ج.م', '1', true, 0],
      ['USD', 'دولار أمريكي', '$', '48.75', false, 1],
      ['EUR', 'يورو', '€', '53.10', false, 2],
      ['SAR', 'ريال سعودي', 'ر.س', '13.02', false, 3],
      ['AED', 'درهم إماراتي', 'د.إ', '13.27', false, 4],
    ];
    for (const [code, ar, symbol, rate, isDefault, sortOrder] of CUR_DEFS) {
      await ensure(exec, client, 'currencies', 'code', code, stableId(`currency:${code}`), {
        organizationId: orgId,
        code,
        name: { ar, en: code },
        symbol,
        rate,
        isDefault,
        isActive: true,
        sortOrder,
      });
    }

    /* ---------- أصناف التعبئة (10 — عامة لكل الأقسام) ---------- */
    const PACKAGING_DEFS = [
      // [الاسم, النوع, المادة, السعر, الكمية, السعة, وحدة السعة symbol, الأبعاد]
      ['زجاجة بلاستيك شفافة 500 مل', 'bottle', 'PET', 3.5, 850, 500, 'مل', 'الطول: 18 · العرض: 6 · الارتفاع: 22'],
      ['زجاجة بلاستيك معتمة 250 مل', 'bottle', 'HDPE', 2.8, 960, 250, 'مل', 'الطول: 15 · العرض: 5 · الارتفاع: 18'],
      ['برطمان زجاجي 100 جم', 'jar', 'Glass', 9.4, 240, 100, 'جم', 'القطر: 8 · الارتفاع: 9'],
      ['غطاء بلاستيك أبيض', 'cap', 'PP', 1.2, 1800, 0, '', 'القطر: 3.2 · الارتفاع: 1.8'],
      ['غطاء معدني لامع', 'cap', 'Aluminium', 4.6, 420, 0, '', 'القطر: 3 · الارتفاع: 2'],
      ['ملصق ورقي لاصق', 'label', 'Paper', 1.8, 2200, 0, '', 'الطول: 9 · العرض: 6'],
      ['علبة كرتونية مطبوعة', 'box', 'Cardboard', 6.9, 640, 0, '', 'الطول: 20 · العرض: 10 · الارتفاع: 24'],
      ['كيس STAND-UP', 'bag', 'Aluminium Foil', 8.2, 380, 250, 'جم', 'الطول: 14 · العرض: 8 · الارتفاع: 22'],
      ['كوب قياس', 'cap', 'PP', 2.2, 700, 50, 'مل', 'القطر: 8 · الارتفاع: 5'],
      ['بخاخ عطر', 'bottle', 'Aluminium', 14.5, 190, 50, 'مل', 'القطر: 4 · الارتفاع: 12'],
    ];
    const packagingItems = [];
    for (const [i, [ar, type, material, price, stockQty, capacity, capSymbol, dims]] of PACKAGING_DEFS.entries()) {
      const id = await demo(exec, 'packaging_items', `pkg:${i}`, {
        organizationId: orgId,
        code: `PKG-${String(i + 1).padStart(3, '0')}`,
        name: { ar },
        type,
        material,
        dimensions: dims ? { text: dims } : null,
        capacity: capacity ? String(capacity) : '0',
        capacityUnitId: capSymbol ? units[capSymbol] || null : null,
        currentPrice: mstr(m(price)),
        avgCost: mstr(m(price * 0.8)),
        currentQuantity: '0.0000',
        reservedQuantity: '0.0000',
        minStock: '200.0000',
        maxStock: '3000.0000',
        supplierId: null,
        isSterile: false,
        isPrintable: type === 'label' || type === 'box',
        printStatus: 'pending',
        notes: 'صنف تعبئة تجريبي',
        images: [svgImage(shortLabel(ar), '#a21caf')],
        isActive: true,
      });
      packagingItems.push({
        id,
        ar,
        price: m(price),
        type,
        stock: q(stockQty),
        /* السعة كرقم عادي (500 = 500 مل) — لا مقياس 10⁴ */
        capacity: capacity || 0,
        capSymbol,
        dims,
      });
      addStock('packaging', id, q(stockQty));
    }

    /* ---------- المستودعات ---------- */
    const whMain = await demo(exec, 'warehouses', 'wh:main', {
      organizationId: orgId,
      code: 'WH-MAIN',
      name: { ar: 'المستودع الرئيسي', en: 'Main Warehouse' },
      type: 'main',
      section: null,
      address: 'المنطقة الصناعية — قطعة 12',
      manager: 'مدير المخزن الرئيسي',
      phone: '01000000010',
      notes: 'المستودع الافتراضي (main) — لا يوجد غيره من نوع main حتى تعمل مزامنة المخزون',
      isDefault: true,
      isActive: true,
    });
    const whRaw = await demo(exec, 'warehouses', 'wh:raw', {
      organizationId: orgId,
      code: 'WH-RAW',
      name: { ar: 'مستودع الخامات', en: 'Raw Materials Warehouse' },
      type: 'raw',
      section: null,
      address: 'المنطقة الصناعية — قطعة 14',
      manager: 'أمين مخزن الخامات',
      phone: '01000000011',
      notes: 'خامات وتعبئة',
      isDefault: false,
      isActive: true,
    });
    /* أصناف التعبئة أُنشئت قبل المستودعات — نُسندها لمستودع الخامات الآن */
    for (const pk of packagingItems) {
      await exec.q('UPDATE packaging_items SET warehouse_id = $2 WHERE id = $1', [pk.id, whRaw]);
    }

    /* ============================================================
       المرور على الأقسام
       ============================================================ */
    for (const sectionId of sectionIds) {
      const S = SECTIONS[sectionId];
      if (!S) {
        console.warn(`⚠ قسم غير معروف: ${sectionId} — تخطٍ`);
        continue;
      }
      const { code } = S;
      console.log(`\n── قسم ${S.label} (${sectionId}) ──`);

      /* ---------- التصنيفات (10) ---------- */
      const categories = [];
      for (const [i, [type, name, color, icon]] of S.cats.entries()) {
        const id = await demo(exec, 'categories', `cat:${sectionId}:${i}`, {
          organizationId: orgId,
          name: { ar: name, en: name },
          description: { ar: `تصنيف تجريبي — ${name}` },
          type,
          section: sectionId,
          icon,
          color,
          sortOrder: i,
          isActive: true,
        });
        categories.push({ id, type, name });
      }
      const catOf = (type) => categories.filter((c) => c.type === type);

      const expenseCatId = await demo(exec, 'categories', `cat:${sectionId}:expense`, {
        organizationId: orgId,
        name: { ar: `مصروفات ${S.label}`, en: `${S.label} Expenses` },
        description: { ar: 'تصنيف مصروفات تجريبي' },
        type: 'expense',
        section: sectionId,
        icon: 'expense',
        color: '#ea580c',
        sortOrder: 90,
        isActive: true,
      });

      /* ---------- الموردون (10) ---------- */
      const suppliers = [];
      for (const [i, name] of S.suppliers.entries()) {
        const id = await demo(exec, 'suppliers', `sup:${sectionId}:${i}`, {
          organizationId: orgId,
          section: sectionId,
          code: `SUP-${code}-${String(i + 1).padStart(3, '0')}`,
          name: { ar: name, en: name },
          contactPerson: `مندوب ${name.split(' ')[0]}`,
          phone: `010${String(10000000 + sectionIds.indexOf(sectionId) * 100 + i).slice(0, 8)}`,
          email: `supplier${i + 1}.${code.toLowerCase()}@bravo.local`,
          address: `المنطقة الصناعية — ${sectionId}`,
          notes: 'مورد تجريبي',
          emoji: null,
          images: [],
          supplierType: i % 3 === 0 ? 'packaging' : 'raw_materials',
          balance: '0.00',
          isActive: true,
        });
        suppliers.push({ id, name, code: `SUP-${code}-${String(i + 1).padStart(3, '0')}` });
      }

      /* ---------- المواد الخام (10) + سجل الأسعار ---------- */
      const materials = [];
      for (const [i, [ar, en, unitKey, price, initQty, minStock, catIdx]] of S.materials.entries()) {
        const id = await demo(exec, 'raw_materials', `rm:${sectionId}:${i}`, {
          organizationId: orgId,
          section: sectionId,
          code: `RM-${code}-${String(i + 1).padStart(3, '0')}`,
          name: { ar, en },
          scientificName: en,
          inciName: en.toUpperCase(),
          categoryId: categories[catIdx].id,
          supplierId: suppliers[i % suppliers.length].id,
          unitId: unitByName[unitKey] || units['قطعة'],
          function: { ar: 'مادة فعالة في التركيبة' },
          description: { ar: `مادة خام تجريبية — ${ar}` },
          usages: { ar: 'تُستخدم في تركيبات القسم' },
          currentPrice: mstr(m(price)),
          avgCost: mstr(m(price * 0.92)),
          currentQuantity: '0.0000',
          reservedQuantity: '0.0000',
          minStock: qstr(q(minStock)),
          maxStock: qstr(q(initQty * 2)),
          warehouseId: whRaw,
          density: unitKey === 'L' ? '1.02' : null,
          barcode: `622${code}${String(100000 + i).padStart(6, '0')}`,
          storageConditions: 'يُحفظ في مكان جاف بعيدًا عن الشمس',
          safetyInstructions: 'استخدم القفازات والنظارة الواقية',
          warnings: 'مادة كيميائية — تُحفظ بعيدًا عن متناول الأطفال',
          emoji: null,
          images: [],
          documents: [],
          substitutes: [],
          isActive: true,
          sortOrder: i,
        });
        const mat = {
          id,
          ar,
          en,
          price: m(price),
          unitId: unitByName[unitKey] || units['قطعة'],
          initQty: q(initQty),
          minStock: q(minStock),
          supplier: suppliers[i % suppliers.length],
        };
        materials.push(mat);
        addStock('raw_material', id, q(initQty));

        /* رصيد افتتاحي */
        await demo(exec, 'inventory_movements', `mv:open:rm:${sectionId}:${i}`, {
          organizationId: orgId,
          itemType: 'raw_material',
          itemId: id,
          movementType: 'manual_add',
          quantity: qstr(q(initQty)),
          unitId: mat.unitId,
          quantityBefore: '0.0000',
          quantityAfter: qstr(q(initQty)),
          referenceType: 'opening_balance',
          referenceId: null,
          warehouseId: whRaw,
          notes: 'رصيد افتتاحي تجريبي',
          createdBy: adminId,
          createdAt: daysAgo(150),
        });

        /* سجل أسعار: 3 نقاط تاريخية لكل مادة */
        for (let h = 0; h < 3; h += 1) {
          const factor = [0.88, 0.95, 1][h];
          await demo(exec, 'raw_material_prices', `rmp:${sectionId}:${i}:${h}`, {
            rawMaterialId: id,
            price: mstr(m(price * factor)),
            effectiveDate: daysAgo(120 - h * 40),
            supplierId: mat.supplier.id,
            notes: `سعر تجريبي — ${['سابق', 'متوسط', 'حالي'][h]}`,
            createdBy: adminId,
          });
        }
      }

      /* ---------- التركيبات (10) + الإصدارات + المكونات + الخطوات ---------- */
      const formulas = [];
      for (const [i, [ar, en, unitKey, batchSize, ph, viscosity]] of S.formulas.entries()) {
        const id = await demo(exec, 'formulas', `frm:${sectionId}:${i}`, {
          organizationId: orgId,
          section: sectionId,
          code: `FRM-${code}-${String(i + 1).padStart(3, '0')}`,
          name: { ar, en },
          categoryId: catOf('formula')[i % catOf('formula').length].id,
          description: { ar: `تركيبة تجريبية — ${ar}` },
          baseBatchSize: qstr(q(batchSize)),
          batchUnitId: unitByName[unitKey] || units['كجم'],
          targetPh: ph.toFixed(2),
          targetViscosity: viscosity,
          notes: 'تركيبة تجريبية لاختبار الربط والتنسيق',
          safetyInstructions: 'ارتداء معدات الحماية أثناء التحضير',
          storageInstructions: 'يُحفظ في درجة حرارة الغرفة',
          packagingInstructions: 'يُعبأ في عبوات مخصصة',
          status: ['approved', 'approved', 'testing', 'draft'][i % 4],
          currentVersion: 2,
          emoji: null,
          images: [],
          createdBy: adminId,
          isActive: true,
        });

        const versions = [];
        for (let v = 1; v <= 2; v += 1) {
          const vid = await demo(exec, 'formula_versions', `frmv:${sectionId}:${i}:${v}`, {
            formulaId: id,
            version: v,
            baseBatchSize: qstr(q(batchSize * (v === 1 ? 1 : 1.1))),
            batchUnitId: unitByName[unitKey] || units['كجم'],
            changeReason: v === 1 ? 'الإصدار الأول من التركيبة' : 'تعديل نسبة الرطوبة وتحسين الثبات',
            totalCost: mstr(m(S.products[i % S.products.length][4] * 0.8)),
            createdBy: adminId,
            createdAt: daysAgo(90 - v * 20),
          });
          versions.push(vid);
        }

        const picked = [materials[i % 10], materials[(i + 3) % 10], materials[(i + 6) % 10]];
        const pcts = [60, 25, 15];
        for (const [vi, vid] of versions.entries()) {
          for (let k = 0; k < picked.length; k += 1) {
            const mt = picked[k];
            await demo(exec, 'formula_ingredients', `frmi:${sectionId}:${i}:${vi}:${k}`, {
              formulaVersionId: vid,
              rawMaterialId: mt.id,
              percentage: pcts[k].toFixed(6),
              quantity: qstr(q((batchSize * pcts[k]) / 100)),
              unitId: mt.unitId,
              sortOrder: k,
              notes: `مكوّن تجريبي ${k + 1}`,
              isOptional: k === 2,
            });
          }
          for (let s = 1; s <= 2; s += 1) {
            await demo(exec, 'formula_steps', `frms:${sectionId}:${i}:${vi}:${s}`, {
              formulaVersionId: vid,
              stepNumber: s,
              title: { ar: s === 1 ? 'التحضير والخلط' : 'ضبط الاتزان والتعبئة' },
              description: {
                ar:
                  s === 1
                    ? 'تُضاف المكونات بالتدريج مع التحريك المستمر حتى التجانس التام'
                    : 'يُضبط الاتزان الحامضي ثم تُعبأ العبوات ويُختم التشغيل',
              },
              duration: s === 1 ? 45 : 30,
              temperature: s === 1 ? '25' : '22',
              mixingSpeed: s === 1 ? 'متوسطة' : 'بطيئة',
              notes: 'خطوة تجريبية',
              images: [],
            });
          }
        }

        formulas.push({
          id,
          ar,
          en,
          versionId: versions[1],
          versions,
          unitId: unitByName[unitKey] || units['كجم'],
          ingredients: picked,
        });
      }

      /* ---------- المنتجات (10) + الباركود + التعبئة ---------- */
      const products = [];
      const SECTION_COLOR = { detergents: '#2563eb', cosmetics: '#7c3aed', perfumes: '#d97706' };
      for (const [i, [ar, en, unitKey, retail, cost, initQty, minStock, productType, catIdx]] of S.products.entries()) {
        const id = await demo(exec, 'products', `prd:${sectionId}:${i}`, {
          organizationId: orgId,
          section: sectionId,
          code: `PRD-${code}-${String(i + 1).padStart(3, '0')}`,
          sku: `BRAVO-${code}-${String(i + 1).padStart(4, '0')}`,
          name: { ar, en },
          categoryId: categories[catIdx].id,
          formulaId: productType === 'manufactured' ? formulas[i % formulas.length].id : null,
          formulaVersionId: productType === 'manufactured' ? formulas[i % formulas.length].versionId : null,
          description: { ar: `منتج تجريبي — ${ar}` },
          packageSize: String(packagingItems[i % packagingItems.length].capacity || '1'),
          packageUnitId: packagingItems[i % packagingItems.length].capSymbol
            ? units[packagingItems[i % packagingItems.length].capSymbol] || null
            : null,
          packagingId: null,
          productType,
          warehouseId: whMain,
          barcode: `622${code}9${String(200000 + i).padStart(6, '0')}`,
          unitId: unitByName[unitKey] || units['قطعة'],
          sourceBatchId: null,
          expiryDate: daysAgo(-365),
          density: '1.01',
          purchasePrice: mstr(m(cost)),
          productionCost: mstr(m(cost)),
          avgCost: mstr(m(cost * 0.97)),
          wholesalePrice: mstr(m(retail * 0.82)),
          retailPrice: mstr(m(retail)),
          currentQuantity: '0.0000',
          reservedQuantity: '0.0000',
          minStock: qstr(q(minStock)),
          emoji: null,
          images: [svgImage(shortLabel(ar), SECTION_COLOR[sectionId] || '#0d9488')],
          isActive: true,
        });
        const p = {
          id,
          ar,
          en,
          retail: m(retail),
          cost: m(cost),
          wholesale: m(retail * 0.82),
          initQty: q(initQty),
          minStock: q(minStock),
          formula: formulas[i % formulas.length],
          pkg: packagingItems[i % packagingItems.length],
          code: `PRD-${code}-${String(i + 1).padStart(3, '0')}`,
        };
        products.push(p);
        addStock('product', id, q(initQty));

        await demo(exec, 'inventory_movements', `mv:open:prd:${sectionId}:${i}`, {
          organizationId: orgId,
          itemType: 'product',
          itemId: id,
          movementType: 'manual_add',
          quantity: qstr(q(initQty)),
          unitId: unitByName[unitKey] || units['قطعة'],
          quantityBefore: '0.0000',
          quantityAfter: qstr(q(initQty)),
          referenceType: 'opening_balance',
          referenceId: null,
          warehouseId: whMain,
          notes: 'رصيد افتتاحي تجريبي',
          createdBy: adminId,
          createdAt: daysAgo(150),
        });

        await demo(exec, 'product_barcodes', `pb:${sectionId}:${i}:0`, {
          organizationId: orgId,
          productId: id,
          barcode: `622${code}9${String(200000 + i).padStart(6, '0')}`,
          type: 'ean13',
          isPrimary: true,
        });
        await demo(exec, 'product_barcodes', `pb:${sectionId}:${i}:1`, {
          organizationId: orgId,
          productId: id,
          barcode: `200${code}${String(300000 + i).padStart(6, '0')}`,
          type: 'code128',
          isPrimary: false,
        });

        await demo(exec, 'product_packaging', `pp:${sectionId}:${i}:0`, {
          productId: id,
          packagingItemId: p.pkg.id,
          quantity: '1',
          isDefault: true,
        });
        await demo(exec, 'product_packaging', `pp:${sectionId}:${i}:1`, {
          productId: id,
          packagingItemId: packagingItems[(i + 3) % packagingItems.length].id,
          quantity: '1',
          isDefault: false,
        });
      }

      /* ---------- مستودع القسم الفرعي ---------- */
      const whSection = await demo(exec, 'warehouses', `wh:${sectionId}`, {
        organizationId: orgId,
        code: `WH-${code}`,
        name: { ar: `مستودع ${S.label}`, en: `${S.label} Warehouse` },
        type: 'branch',
        section: sectionId,
        address: `فرع ${S.label}`,
        manager: `أمين مستودع ${S.label}`,
        phone: '01000000012',
        notes: 'مستودع فرعي تجريبي',
        isDefault: false,
        isActive: true,
      });

      /* ---------- العملاء (10) ---------- */
      const customers = [];
      for (const [i, name] of S.customers.entries()) {
        const id = await demo(exec, 'customers', `cus:${sectionId}:${i}`, {
          organizationId: orgId,
          section: sectionId,
          code: `CUS-${code}-${String(i + 1).padStart(3, '0')}`,
          name: { ar: name, en: name },
          phone: `011${String(1000000 + sectionIds.indexOf(sectionId) * 100 + i).slice(0, 7)}`,
          email: `customer${i + 1}.${code.toLowerCase()}@bravo.local`,
          address: `مدينة ${S.label} — شارع 10`,
          creditLimit: mstr(m(50000)),
          balance: '0.00',
          totalPurchases: '0.00',
          totalPayments: '0.00',
          notes: 'عميل تجريبي',
          emoji: null,
          images: [],
          isActive: true,
        });
        customers.push({ id, name, code: `CUS-${code}-${String(i + 1).padStart(3, '0')}` });
      }

      /* ---------- الفواتير (10) + البنود + المدفوعات + حركات الحساب ---------- */
      const INVOICE_STATUS = [
        'paid', 'paid', 'paid', 'partially_paid', 'partially_paid',
        'confirmed', 'confirmed', 'confirmed', 'draft', 'paid',
      ];
      const customerState = new Map(customers.map((c) => [c.id, { balance: 0, purchases: 0, payments: 0 }]));
      const invoiceRows = [];

      for (const [i, status] of INVOICE_STATUS.entries()) {
        const customer = customers[i % customers.length];
        const invoiceId = await demo(exec, 'invoices', `inv:${sectionId}:${i}`, {
          organizationId: orgId,
          section: sectionId,
          invoiceNumber: `INV-2026-${code}-${String(i + 1).padStart(4, '0')}`,
          customerId: customer.id,
          invoiceDate: daysAgo(120 - i * 11, 10 + (i % 8), (i * 7) % 60),
          dueDate: daysAgo(90 - i * 11, 10 + (i % 8), 0),
          subtotal: '0.00',
          discountAmount: '0.00',
          discountPercentage: '0.00',
          taxAmount: '0.00',
          taxPercentage: '14.00',
          total: '0.00',
          paidAmount: '0.00',
          remainingAmount: '0.00',
          status,
          costTotal: '0.00',
          profit: '0.00',
          paymentMethod: PAY_METHODS[i % PAY_METHODS.length],
          returnAmount: '0.00',
          currencyCode: 'EGP',
          baseCurrencyCode: 'EGP',
          exchangeRate: '1',
          notes: `فاتورة تجريبية رقم ${i + 1} — ${customer.name}`,
          emoji: null,
          images: [],
          createdBy: accountantId,
        });

        const invoiceDate = daysAgo(120 - i * 11, 10 + (i % 8), (i * 7) % 60);
        const itemCount = 1 + (i % 3);
        let subtotal = 0;
        let costTotal = 0;
        for (let k = 0; k < itemCount; k += 1) {
          const p = products[(i + k) % products.length];
          const quantity = q(1 + ((i + k) % 6));
          const unitPrice = p.retail;
          const discount = k === 0 && i % 4 === 0 ? Math.round(p.retail * 0.05) : 0;
          const lineTotal = Math.round((quantity * unitPrice) / Q) - discount;
          subtotal += lineTotal;
          costTotal += Math.round((quantity * p.cost) / Q);

          await demo(exec, 'invoice_items', `invi:${sectionId}:${i}:${k}`, {
            invoiceId,
            productId: p.id,
            quantity: qstr(quantity),
            unitPrice: mstr(unitPrice),
            discountAmount: mstr(discount),
            total: mstr(lineTotal),
            costAtTime: mstr(p.cost),
            notes: 'بند تجريبي',
          });

          const before = stockOf('product', p.id);
          const after = addStock('product', p.id, -quantity);
          await demo(exec, 'inventory_movements', `mv:sale:${sectionId}:${i}:${k}`, {
            organizationId: orgId,
            itemType: 'product',
            itemId: p.id,
            movementType: 'sale',
            quantity: qstr(-quantity),
            unitId: units['قطعة'],
            quantityBefore: qstr(before),
            quantityAfter: qstr(after),
            referenceType: 'invoice',
            referenceId: invoiceId,
            warehouseId: whMain,
            notes: `بيع — ${invoiceNumber(invoiceId, code, i)}`,
            createdBy: accountantId,
            createdAt: invoiceDate,
          });
        }

        const discountAmount = i % 5 === 0 ? m(50 + i * 5) : 0;
        const taxable = Math.max(0, subtotal - discountAmount);
        const taxAmount = pctOf(taxable, 14);
        const total = taxable + taxAmount;
        const paidAmount = status === 'paid' ? total : status === 'partially_paid' ? Math.round(total / 2) : 0;
        const remainingAmount = total - paidAmount;

        await exec.q(
          `UPDATE invoices SET subtotal = $2, discount_amount = $3, tax_amount = $4, total = $5,
             paid_amount = $6, remaining_amount = $7, cost_total = $8, profit = $9
           WHERE id = $1`,
          [invoiceId, mstr(subtotal), mstr(discountAmount), mstr(taxAmount), mstr(total),
           mstr(paidAmount), mstr(remainingAmount), mstr(costTotal), mstr(total - costTotal)]
        );

        const st = customerState.get(customer.id);
        const balBefore = st.balance;
        st.balance = balBefore + total;
        st.purchases += total;
        await demo(exec, 'customer_account_movements', `cam:${sectionId}:${i}:invoice`, {
          customerId: customer.id,
          movementType: 'debit',
          amount: mstr(total),
          balanceBefore: mstr(balBefore),
          balanceAfter: mstr(st.balance),
          referenceType: 'invoice',
          referenceId: invoiceId,
          description: `فاتورة ${invoiceNumber(invoiceId, code, i)}`,
          createdAt: invoiceDate,
        });

        if (paidAmount > 0) {
          const payDate = new Date(invoiceDate.getTime() + 2 * 86400000);
          const method = PAY_METHODS[i % PAY_METHODS.length];
          const ref = `RCP-${code}-${String(i + 1).padStart(4, '0')}`;
          await demo(exec, 'payments', `pay:${sectionId}:${i}`, {
            organizationId: orgId,
            customerId: customer.id,
            invoiceId,
            amount: mstr(paidAmount),
            paymentMethod: method,
            paymentDate: payDate,
            referenceNumber: ref,
            notes: 'دفعة تجريبية',
            createdBy: accountantId,
            createdAt: payDate,
          });
          await demo(exec, 'invoice_payments', `invp:${sectionId}:${i}`, {
            organizationId: orgId,
            invoiceId,
            method,
            amount: mstr(paidAmount),
            referenceNumber: ref,
            notes: status === 'partially_paid' ? 'دفعة أولى' : 'تسديد كامل',
            createdAt: payDate,
          });

          const pBefore = st.balance;
          st.balance = pBefore - paidAmount;
          st.payments += paidAmount;
          await demo(exec, 'customer_account_movements', `cam:${sectionId}:${i}:payment`, {
            customerId: customer.id,
            movementType: 'credit',
            amount: mstr(paidAmount),
            balanceBefore: mstr(pBefore),
            balanceAfter: mstr(st.balance),
            referenceType: 'payment',
            referenceId: invoiceId,
            description: `سداد — ${invoiceNumber(invoiceId, code, i)}`,
            createdAt: payDate,
          });
        }

        invoiceRows.push({ id: invoiceId, number: invoiceNumber(invoiceId, code, i), total, status, customer });
      }

      for (const c of customers) {
        const st = customerState.get(c.id);
        await exec.q(
          'UPDATE customers SET balance = $2, total_purchases = $3, total_payments = $4, updated_at = now() WHERE id = $1',
          [c.id, mstr(st.balance), mstr(st.purchases), mstr(st.payments)]
        );
      }

      /* ---------- مرتجعات المبيعات (2) ---------- */
      for (let r = 0; r < 2; r += 1) {
        const inv = invoiceRows.find((x) => x.status === 'paid') || invoiceRows[0];
        const item = products[(r * 3) % products.length];
        const quantity = q(1);
        const lineTotal = Math.round((quantity * item.retail) / Q);
        const returnId = await demo(exec, 'sales_returns', `ret:${sectionId}:${r}`, {
          organizationId: orgId,
          section: sectionId,
          returnNumber: `RET-2026-${code}-${String(r + 1).padStart(4, '0')}`,
          invoiceId: inv.id,
          customerId: inv.customer.id,
          returnDate: daysAgo(15 - r * 5),
          subtotal: mstr(lineTotal),
          total: mstr(lineTotal),
          refundAmount: mstr(lineTotal),
          reason: r === 0 ? 'ارتجاع — عبوة تالفة' : 'ارتجاع — عدم مناسبة المنتج',
          status: 'confirmed',
          createdBy: accountantId,
        });
        await demo(exec, 'sales_return_items', `reti:${sectionId}:${r}`, {
          returnId,
          invoiceItemId: null,
          productId: item.id,
          quantity: qstr(quantity),
          unitPrice: mstr(item.retail),
          total: mstr(lineTotal),
          costAtTime: mstr(item.cost),
        });
        const before = stockOf('product', item.id);
        const after = addStock('product', item.id, quantity);
        await demo(exec, 'inventory_movements', `mv:ret:${sectionId}:${r}`, {
          organizationId: orgId,
          itemType: 'product',
          itemId: item.id,
          movementType: 'return',
          quantity: qstr(quantity),
          unitId: units['قطعة'],
          quantityBefore: qstr(before),
          quantityAfter: qstr(after),
          referenceType: 'sales_return',
          referenceId: returnId,
          warehouseId: whMain,
          notes: 'مرتجع مبيعات تجريبي',
          createdBy: accountantId,
        });
      }

      /* ---------- ورديات الكاشير (5) + مبيعات معلّقة (10) ---------- */
      for (let s = 0; s < 5; s += 1) {
        const isOpen = s === 0;
        /* الوردية المفتوحة اليوم (منذ ساعتين) — ليجدها الكاشير مفتوحة فورًا */
        const opened = isOpen ? new Date(Date.now() - 2 * 3600000) : daysAgo(4 + s * 6, 9, 0);
        const openingCash = m(2000 + s * 100);
        const expectedCash = openingCash + m(1500 + s * 220);
        const countedCash = isOpen ? null : expectedCash - m(s % 2 === 0 ? 0 : 25);
        const shiftId = await demo(exec, 'pos_shifts', `shift:${sectionId}:${s}`, {
          organizationId: orgId,
          userId: adminId,
          section: sectionId,
          openedAt: opened,
          closedAt: isOpen ? null : new Date(opened.getTime() + 8 * 3600000),
          openingCash: mstr(openingCash),
          expectedCash: mstr(expectedCash),
          countedCash: countedCash === null ? null : mstr(countedCash),
          difference: countedCash === null ? null : mstr(countedCash - expectedCash),
          status: isOpen ? 'open' : 'closed',
          notes: isOpen ? 'وردية مفتوحة تجريبية' : 'وردية مغلقة تجريبية',
          createdAt: opened,
        });

        for (let h = 0; h < 2; h += 1) {
          const p = products[(s * 2 + h) % products.length];
          const c = customers[(s + h) % customers.length];
          await demo(exec, 'pos_held_sales', `held:${sectionId}:${s}:${h}`, {
            organizationId: orgId,
            shiftId,
            section: sectionId,
            label: `عميل: ${c.name}`,
            payload: {
              items: [
                {
                  key: `demo-${s}-${h}`,
                  product: {
                    id: p.id,
                    code: p.code,
                    name: { ar: p.ar, en: p.en },
                    barcode: null,
                    section: sectionId,
                    retailPrice: mstr(p.retail),
                    wholesalePrice: mstr(p.wholesale),
                    currentQuantity: '0',
                    reservedQuantity: '0',
                    availableQuantity: '0',
                  },
                  quantity: qstr(q(2 + h)),
                  unitPrice: mstr(p.retail),
                  discount: '0',
                },
              ],
              customerId: c.id,
              discountAmount: '0',
              taxPercentage: '14',
              payments: [{ key: 'p1', method: 'cash', amount: mstr(p.retail * 2) }],
              notes: 'بيع معلّق تجريبي',
              allowCredit: true,
            },
            createdAt: daysAgo(20 - s * 3),
          });
        }
      }

      /* ---------- دفعات الإنتاج (10) + الاستهلاك ---------- */
      for (let b = 0; b < 10; b += 1) {
        const p = products[b % products.length];
        const status = BATCH_STATUSES[b % BATCH_STATUSES.length];
        const planned = q(40 + b * 5);
        const actual = status === 'completed' ? planned : status === 'quality_check' ? Math.round(planned * 0.95) : null;
        const rawCost = m(p.cost * 0.55);
        const pkgCost = m(p.cost * 0.12);
        const labor = m(p.cost * 0.18);
        const totalCost = rawCost + pkgCost + labor;
        const batchId = await demo(exec, 'production_batches', `batch:${sectionId}:${b}`, {
          organizationId: orgId,
          section: sectionId,
          batchNumber: `BATCH-2026-${code}-${String(b + 1).padStart(4, '0')}`,
          productId: p.id,
          formulaVersionId: p.formula?.versionId || null,
          plannedQuantity: qstr(planned),
          actualQuantity: actual === null ? null : qstr(actual),
          unitId: units['قطعة'],
          wastage: status === 'completed' ? qstr(q(2)) : '0.0000',
          wastageReason: status === 'completed' ? 'فاق تجريبي أثناء التعبئة' : null,
          status,
          formulaSnapshot: null,
          reservationStatus: status === 'completed' ? 'consumed' : 'none',
          emoji: null,
          images: [],
          plannedStartDate: daysAgo(40 - b * 3),
          plannedEndDate: daysAgo(39 - b * 3),
          actualStartDate: status === 'completed' ? daysAgo(39 - b * 3) : null,
          actualEndDate: status === 'completed' ? daysAgo(38 - b * 3) : null,
          rawMaterialsCost: mstr(rawCost),
          packagingCost: mstr(pkgCost),
          laborCost: mstr(labor),
          electricityCost: mstr(Math.round(rawCost * 0.08)),
          waterCost: mstr(Math.round(rawCost * 0.04)),
          transportCost: mstr(Math.round(rawCost * 0.05)),
          overheadCost: mstr(Math.round(rawCost * 0.06)),
          otherCosts: mstr(Math.round(rawCost * 0.02)),
          totalCost: mstr(totalCost),
          costPerUnit: mstr(Math.round(totalCost / (planned / Q))),
          notes: `دفعة إنتاج تجريبية ${b + 1}`,
          qualityNotes: status === 'quality_check' ? 'بانتظار نتيجة فحص العينة' : null,
          createdBy: adminId,
          createdAt: daysAgo(40 - b * 3),
        });

        const ing = p.formula?.ingredients || [];
        for (let k = 0; k < ing.length; k += 1) {
          const mt = ing[k];
          const plannedQ = q(4 + k * 2);
          const actualQ = status === 'completed' ? plannedQ : null;
          await demo(exec, 'production_consumption', `pc:${sectionId}:${b}:${k}`, {
            batchId,
            rawMaterialId: mt.id,
            plannedQuantity: qstr(plannedQ),
            actualQuantity: actualQ === null ? null : qstr(actualQ),
            unitId: mt.unitId,
            priceAtTime: mstr(mt.price),
            totalCost: mstr(Math.round((plannedQ * mt.price) / Q)),
            notes: 'استهلاك تجريبي',
          });
          if (actualQ) {
            const before = stockOf('raw_material', mt.id);
            const after = addStock('raw_material', mt.id, -actualQ);
            await demo(exec, 'inventory_movements', `mv:prodc:${sectionId}:${b}:${k}`, {
              organizationId: orgId,
              itemType: 'raw_material',
              itemId: mt.id,
              movementType: 'production_consumption',
              quantity: qstr(-actualQ),
              unitId: mt.unitId,
              quantityBefore: qstr(before),
              quantityAfter: qstr(after),
              referenceType: 'production_batch',
              referenceId: batchId,
              warehouseId: whRaw,
              notes: 'استهلاك إنتاج تجريبي',
              createdBy: adminId,
            });
          }
        }

        const pk = p.pkg;
        if (pk && status === 'completed') {
          const used = q(10 + b);
          await demo(exec, 'production_packaging_consumption', `ppc:${sectionId}:${b}`, {
            batchId,
            packagingItemId: pk.id,
            quantity: qstr(used),
            priceAtTime: mstr(pk.price),
            totalCost: mstr(Math.round((used * pk.price) / Q)),
          });
          const before = stockOf('packaging', pk.id);
          const after = addStock('packaging', pk.id, -used);
          await demo(exec, 'inventory_movements', `mv:prodpkg:${sectionId}:${b}`, {
            organizationId: orgId,
            itemType: 'packaging',
            itemId: pk.id,
            movementType: 'production_consumption',
            quantity: qstr(-used),
            unitId: units['قطعة'],
            quantityBefore: qstr(before),
            quantityAfter: qstr(after),
            referenceType: 'production_batch',
            referenceId: batchId,
            warehouseId: whRaw,
            notes: 'استهلاك تعبئة تجريبي',
            createdBy: adminId,
          });
        }

        if (status === 'completed' && actual) {
          const before = stockOf('product', p.id);
          const after = addStock('product', p.id, actual);
          await demo(exec, 'inventory_movements', `mv:prodout:${sectionId}:${b}`, {
            organizationId: orgId,
            itemType: 'product',
            itemId: p.id,
            movementType: 'production_output',
            quantity: qstr(actual),
            unitId: units['قطعة'],
            quantityBefore: qstr(before),
            quantityAfter: qstr(after),
            referenceType: 'production_batch',
            referenceId: batchId,
            warehouseId: whMain,
            notes: 'مخرجات إنتاج تجريبية',
            createdBy: adminId,
          });
        }
      }

      /* ---------- أوامر الشراء (10) + بنودها ---------- */
      const poRows = [];
      for (let p = 0; p < 10; p += 1) {
        const supplier = suppliers[p % suppliers.length];
        const status = PO_STATUSES[p % PO_STATUSES.length];
        const poNumber = `PO-2026-${code}-${String(p + 1).padStart(4, '0')}`;
        const poId = await demo(exec, 'purchase_orders', `po:${sectionId}:${p}`, {
          organizationId: orgId,
          section: sectionId,
          poNumber,
          supplierId: supplier.id,
          orderDate: daysAgo(45 - p * 3, 11, 0),
          expectedDate: daysAgo(30 - p * 3, 11, 0),
          status,
          subtotal: '0.00',
          discountAmount: '0.00',
          taxAmount: '0.00',
          total: '0.00',
          paidAmount: '0.00',
          currencyCode: 'EGP',
          baseCurrencyCode: 'EGP',
          exchangeRate: '1',
          notes: `أمر شراء تجريبي ${p + 1} — ${supplier.name}`,
          createdBy: adminId,
        });

        const itemCount = 1 + (p % 3);
        let subtotal = 0;
        const lines = [];
        for (let k = 0; k < itemCount; k += 1) {
          const usePackaging = k === 2;
          const src = usePackaging
            ? packagingItems[(p + k) % packagingItems.length]
            : materials[(p * 2 + k) % materials.length];
          const unitPrice = src.price;
          const quantity = usePackaging ? q(50 + k * 10) : q(20 + k * 15);
          const discount = k === 1 && p % 3 === 0 ? m(25) : 0;
          const lineTotal = Math.round((quantity * unitPrice) / Q) - discount;
          subtotal += lineTotal;
          const lineId = await demo(exec, 'purchase_order_lines', `pol:${sectionId}:${p}:${k}`, {
            poId,
            itemType: usePackaging ? 'packaging' : 'raw_material',
            itemId: src.id,
            unitId: usePackaging ? units['قطعة'] : src.unitId,
            quantity: qstr(quantity),
            unitPrice: mstr(unitPrice),
            discountAmount: mstr(discount),
            lineTotal: mstr(lineTotal),
            receivedQuantity: '0.0000',
            notes: 'بند أمر شراء تجريبي',
            createdAt: daysAgo(45 - p * 3, 11, 0),
          });
          lines.push({
            id: lineId,
            itemType: usePackaging ? 'packaging' : 'raw_material',
            itemId: src.id,
            unitId: usePackaging ? units['قطعة'] : src.unitId,
            quantity,
            unitPrice,
            lineTotal,
          });
        }

        const orderDiscount = p % 4 === 0 ? m(40) : 0;
        const net = Math.max(0, subtotal - orderDiscount);
        const tax = pctOf(net, 14);
        const total = net + tax;
        await exec.q(
          `UPDATE purchase_orders SET subtotal = $2, discount_amount = $3, tax_amount = $4, total = $5 WHERE id = $1`,
          [poId, mstr(subtotal), mstr(orderDiscount), mstr(tax), mstr(total)]
        );
        poRows.push({ poId, poNumber, status, supplier, lines, total });
      }

      /* ---------- أذون الاستلام (10) + بنودها ---------- */
      const supplierState = new Map(suppliers.map((s) => [s.id, { balance: 0 }]));
      for (let r = 0; r < 10; r += 1) {
        const isCredit = r % 4 !== 3;
        const supplier = suppliers[r % suppliers.length];
        const grnNumber = `GRN-2026-${code}-${String(r + 1).padStart(4, '0')}`;
        const receiptDate = daysAgo(40 - r * 3, 13, 0);

        /* نصف الأذون مرتبطة بأوامر شراء والباقي استلام مباشر */
        const linkedPo =
          r < 5 ? poRows.find((x) => x.status === 'approved' || x.status === 'partial' || x.status === 'received') : null;
        const lines = [];
        let total = 0;

        if (linkedPo) {
          for (const ln of linkedPo.lines) {
            const received = Math.round(ln.quantity / 2);
            const lineTotal = Math.round((received * ln.unitPrice) / Q);
            total += lineTotal;
            lines.push({ ...ln, poLineId: ln.id, quantity: received, lineTotal });
          }
        } else {
          const src = materials[(r * 3) % materials.length];
          const quantity = q(15 + r * 4);
          const lineTotal = Math.round((quantity * src.price) / Q);
          total += lineTotal;
          lines.push({
            poLineId: null,
            itemType: 'raw_material',
            itemId: src.id,
            unitId: src.unitId,
            quantity,
            unitPrice: src.price,
            lineTotal,
          });
        }

        const receiptId = await demo(exec, 'goods_receipts', `grn:${sectionId}:${r}`, {
          organizationId: orgId,
          section: sectionId,
          grnNumber,
          poId: linkedPo ? linkedPo.poId : null,
          supplierId: supplier.id,
          receiptDate,
          status: 'posted',
          isCredit,
          total: mstr(total),
          currencyCode: 'EGP',
          baseCurrencyCode: 'EGP',
          exchangeRate: '1',
          notes: `إذن استلام تجريبي ${r + 1}${isCredit ? ' — آجل' : ' — نقدي'}`,
          createdBy: adminId,
          createdAt: receiptDate,
        });

        for (const [k, ln] of lines.entries()) {
          await demo(exec, 'goods_receipt_lines', `grnl:${sectionId}:${r}:${k}`, {
            receiptId,
            poLineId: ln.poLineId,
            itemType: ln.itemType,
            itemId: ln.itemId,
            unitId: ln.unitId,
            quantity: qstr(ln.quantity),
            unitPrice: mstr(ln.unitPrice),
            lineTotal: mstr(ln.lineTotal),
            batchNumber: `BATCH-${String(1000 + r * 7 + k)}`,
            expiryDate: new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10),
            notes: 'بند استلام تجريبي',
            createdAt: receiptDate,
          });

          const before = stockOf(ln.itemType, ln.itemId);
          const after = addStock(ln.itemType, ln.itemId, ln.quantity);
          await demo(exec, 'inventory_movements', `mv:grn:${sectionId}:${r}:${k}`, {
            organizationId: orgId,
            itemType: ln.itemType,
            itemId: ln.itemId,
            movementType: 'purchase',
            quantity: qstr(ln.quantity),
            unitId: ln.unitId,
            quantityBefore: qstr(before),
            quantityAfter: qstr(after),
            referenceType: 'goods_receipt',
            referenceId: receiptId,
            warehouseId: whRaw,
            notes: `استلام مشتريات ${grnNumber}`,
            createdBy: adminId,
            createdAt: receiptDate,
          });
        }

        if (linkedPo) {
          for (const ln of linkedPo.lines) {
            await exec.q(
              'UPDATE purchase_order_lines SET received_quantity = received_quantity + $2 WHERE id = $1',
              [ln.id, qstr(Math.round(ln.quantity / 2))]
            );
          }
        }

        if (isCredit) {
          const st = supplierState.get(supplier.id);
          const before = st.balance;
          st.balance = before + total;
          await demo(exec, 'supplier_account_movements', `sam:${sectionId}:${r}:credit`, {
            supplierId: supplier.id,
            movementType: 'credit',
            amount: mstr(total),
            balanceBefore: mstr(before),
            balanceAfter: mstr(st.balance),
            referenceType: 'receipt',
            referenceId: receiptId,
            description: `استلام مشتريات ${grnNumber} (آجل)`,
            createdAt: receiptDate,
          });
        }
      }

      /* تحديث حالات أوامر الشراء حسب الكميات المستلمة */
      await exec.q(
        `UPDATE purchase_orders po SET status = 'partial' WHERE po.section = $1 AND po.status = 'approved'
           AND EXISTS (SELECT 1 FROM purchase_order_lines l WHERE l.po_id = po.id
                       AND l.received_quantity > 0 AND l.received_quantity < l.quantity)`,
        [sectionId]
      );
      await exec.q(
        `UPDATE purchase_orders po SET status = 'received' WHERE po.section = $1 AND po.status IN ('approved','partial')
           AND NOT EXISTS (SELECT 1 FROM purchase_order_lines l WHERE l.po_id = po.id
                           AND l.received_quantity < l.quantity)`,
        [sectionId]
      );

      /* ---------- مدفوعات الموردين + حركاتها ---------- */
      for (const [i, supplier] of suppliers.entries()) {
        const st = supplierState.get(supplier.id);
        if (st.balance <= 0) continue;
        /* سداد جزئي (نصف الرصيد) — يبقى على المورد رصيد مستحق لعرضه في تبويب الحسابات */
        const amount = Math.round(st.balance / 2);
        if (amount <= 0) continue;
        const payDate = daysAgo(25 - i * 2, 15, 0);
        const ref = `PAY-${code}-${String(i + 1).padStart(3, '0')}-1`;
        const paymentId = await demo(exec, 'supplier_payments', `sp:${sectionId}:${i}`, {
          organizationId: orgId,
          supplierId: supplier.id,
          amount: mstr(amount),
          paymentMethod: ['cash', 'bank', 'check', 'card'][i % 4],
          paymentDate: payDate,
          referenceNumber: ref,
          notes: 'سداد جزئي تجريبي لمورد',
          createdBy: accountantId,
          createdAt: payDate,
        });
        const before = st.balance;
        st.balance = before - amount;
        await demo(exec, 'supplier_account_movements', `sam:${sectionId}:${i}:debit`, {
          supplierId: supplier.id,
          movementType: 'debit',
          amount: mstr(amount),
          balanceBefore: mstr(before),
          balanceAfter: mstr(st.balance),
          referenceType: 'payment',
          referenceId: paymentId,
          description: `سداد للمورد — ${ref}`,
          createdAt: payDate,
        });
      }
      for (const supplier of suppliers) {
        const st = supplierState.get(supplier.id);
        await exec.q('UPDATE suppliers SET balance = $2, updated_at = now() WHERE id = $1', [
          supplier.id,
          mstr(st.balance),
        ]);
      }

      /* ---------- المصروفات (10) ---------- */
      for (const [i, [desc, ref, amount, method]] of EXPENSE_KINDS.entries()) {
        await demo(exec, 'expenses', `exp:${sectionId}:${i}`, {
          organizationId: orgId,
          section: sectionId,
          categoryId: expenseCatId,
          amount: mstr(m(amount + i * 120)),
          expenseDate: daysAgo(60 - i * 5, 12, 0),
          description: `${desc} — ${S.label}`,
          referenceNumber: `${ref}-${code}-${String(i + 1).padStart(3, '0')}`,
          paymentMethod: method,
          attachments: [],
          emoji: null,
          images: [],
          createdBy: accountantId,
        });
      }

      /* ---------- تحويلات بين المستودعات (2) ---------- */
      for (let t = 0; t < 2; t += 1) {
        const mt = materials[(t * 5) % materials.length];
        const transferId = await demo(exec, 'stock_transfers', `tr:${sectionId}:${t}`, {
          organizationId: orgId,
          transferNumber: `TR-2026-${code}-${String(t + 1).padStart(4, '0')}`,
          section: sectionId,
          fromWarehouseId: whRaw,
          toWarehouseId: whSection,
          status: 'completed',
          notes: 'تحويل تجريبي من الخامات إلى مستودع القسم',
          transferredAt: daysAgo(18 - t * 5, 14, 0),
          createdBy: adminId,
        });
        await demo(exec, 'stock_transfer_lines', `trl:${sectionId}:${t}`, {
          transferId,
          itemType: 'raw_material',
          itemId: mt.id,
          quantity: qstr(q(30 + t * 10)),
          unitId: mt.unitId,
          notes: 'سطر تحويل تجريبي',
        });
      }

      /* ---------- الجرد (2) ---------- */
      for (let s = 0; s < 2; s += 1) {
        const status = s === 0 ? 'draft' : 'posted';
        const stocktakeId = await demo(exec, 'stocktakes', `st:${sectionId}:${s}`, {
          organizationId: orgId,
          stocktakeNumber: `ST-2026-${code}-${String(s + 1).padStart(4, '0')}`,
          section: sectionId,
          warehouseId: whSection,
          status,
          countDate: daysAgo(10 - s * 4, 10, 0),
          notes: 'جرد تجريبي',
          createdBy: adminId,
        });
        for (let k = 0; k < 3; k += 1) {
          const mt = materials[(s * 3 + k) % materials.length];
          const systemQty = q(120 + k * 30);
          const countedQty = q(systemQty / Q + (k === 1 ? -3 : 0));
          await demo(exec, 'stocktake_lines', `stl:${sectionId}:${s}:${k}`, {
            stocktakeId,
            itemType: 'raw_material',
            itemId: mt.id,
            systemQuantity: qstr(systemQty),
            countedQuantity: qstr(countedQty),
            difference: qstr(countedQty - systemQty),
            unitId: mt.unitId,
            notes: 'سطر جرد تجريبي',
          });
        }
      }

      /* ---------- سجل التدقيق (10) ---------- */
      for (let a = 0; a < 10; a += 1) {
        await demo(exec, 'audit_logs', `audit:${sectionId}:${a}`, {
          organizationId: orgId,
          userId: a % 2 === 0 ? adminId : accountantId,
          action: ['create', 'update', 'approve', 'receive', 'pay'][a % 5],
          entityType: ['purchase_order', 'goods_receipt', 'invoice', 'expense', 'production_batch'][a % 5],
          entityId: null,
          newData: { demo: true, note: `عملية تجريبية رقم ${a + 1}` },
          ipAddress: '127.0.0.1',
          userAgent: 'seed-demo-data',
          createdAt: daysAgo(a, 14, 0),
        });
      }

      /* ---------- إشعارات (3) ---------- */
      for (let n = 0; n < 3; n += 1) {
        await demo(exec, 'notifications', `notif:${sectionId}:${n}`, {
          organizationId: orgId,
          userId: adminId,
          title: { ar: ['تنبيه مشتريات', 'تنبيه مخزون', 'تنبيه مبيعات'][n] },
          body: { ar: `إشعار تجريبي لقسم ${S.label}` },
          type: 'info',
          referenceType: null,
          referenceId: null,
          isRead: n > 0,
          createdAt: daysAgo(n * 2, 9, 0),
        });
      }

      /* ---------- تحديث الكميات النهائية ---------- */
      for (const mt of materials) {
        const cur = Math.max(0, stockOf('raw_material', mt.id));
        await exec.q(
          'UPDATE raw_materials SET current_quantity = $2, avg_cost = $3, current_price = $4, updated_at = now() WHERE id = $1',
          [mt.id, qstr(cur), mstr(Math.round(mt.price * 0.92)), mstr(mt.price)]
        );
      }
      for (const p of products) {
        const cur = Math.max(0, stockOf('product', p.id));
        await exec.q('UPDATE products SET current_quantity = $2, updated_at = now() WHERE id = $1', [
          p.id,
          qstr(cur),
        ]);
      }
      for (const pk of packagingItems) {
        const cur = Math.max(0, stockOf('packaging', pk.id));
        await exec.q('UPDATE packaging_items SET current_quantity = $2, updated_at = now() WHERE id = $1', [
          pk.id,
          qstr(cur),
        ]);
      }

      /* ---------- أرصدة المستودعات ---------- */
      /* الخامات تتوزع: 40% لمستودع القسم (كتلة wst:raw_material:wh بالأسفل) والباقي
         لمستودع الخامات — حتى يساوي مجموع المستودعات الرصيد الإجمالي بالضبط. */
      for (const [type, list, wh] of [
        ['raw_material', materials, whRaw],
        ['product', products, whMain],
      ]) {
        for (const [i, it] of list.entries()) {
          const cur = Math.max(0, stockOf(type, it.id));
          const qty = type === 'raw_material' ? cur - Math.round(cur * 0.4) : cur;
          await demo(exec, 'warehouse_stocks', `wst:${type}:${sectionId}:${i}`, {
            warehouseId: wh,
            itemType: type,
            itemId: it.id,
            quantity: qstr(qty),
            reservedQuantity: '0.0000',
            minStock: type === 'raw_material' ? qstr(it.minStock) : qstr(q(20)),
            location: type === 'raw_material' ? 'A-01' : 'B-02',
          });
        }
      }
      /* مستودع القسم: 40% من مواد القسم داخله — حتى تظهر أرقام المستودعات غير صفرية */
      for (const [i, it] of materials.entries()) {
        const cur = Math.max(0, stockOf('raw_material', it.id));
        await demo(exec, 'warehouse_stocks', `wst:raw_material:wh:${sectionId}:${i}`, {
          warehouseId: whSection,
          itemType: 'raw_material',
          itemId: it.id,
          quantity: qstr(Math.round(cur * 0.4)),
          reservedQuantity: '0.0000',
          minStock: qstr(it.minStock),
          location: `S-${String(i + 1).padStart(2, '0')}`,
        });
      }
    }

    /* أرصدة التعبئة في مستودع الخامات — بعد انتهاء كل الأقسام حتى يأخذ stockOf
       القيمة النهائية (استهلاك التعبئة يحدث داخل حلقة الأقسام، والكتابة الأولى
       كانت تكسب بقيمة قديمة أكبر من الرصيد النهائي). */
    for (const [i, pk] of packagingItems.entries()) {
      const cur = Math.max(0, stockOf('packaging', pk.id));
      await demo(exec, 'warehouse_stocks', `wst:packaging:${i}`, {
        warehouseId: whRaw,
        itemType: 'packaging',
        itemId: pk.id,
        quantity: qstr(cur),
        reservedQuantity: '0.0000',
        minStock: '200.0000',
        location: 'C-01',
      });
    }

    /* ---------- دروس وكتب ---------- */
    const LESSONS = [
      'أساسيات التصنيع الكيميائي',
      'انتقاء الخامات المناسبة',
      'حساب التكلفة الحقيقية للمنتج',
      'رقابة الجودة في التركيبات',
      'إدارة المخزون في المصانع',
    ];
    for (const [i, title] of LESSONS.entries()) {
      await demo(exec, 'lessons', `lesson:${i}`, {
        organizationId: orgId,
        title: { ar: title, en: title },
        introduction: { ar: 'مقدمة تجريبية للدرس' },
        materialsDescription: { ar: 'الخامات المستخدمة في الدرس' },
        manufacturingSteps: { ar: 'خطوات التصنيع خطوة بخطوة' },
        temperature: '25°C',
        mixingTime: '30 دقيقة',
        targetPh: '7.0',
        commonMistakes: { ar: 'أخطاء شائعة في التطبيق' },
        tips: { ar: 'نصائح سريعة' },
        safetyInstructions: { ar: 'استخدم معدات الحماية' },
        images: [],
        videoUrl: null,
        attachments: [],
        sortOrder: i,
        isPublished: true,
        isFree: i % 2 === 0,
      });
    }
    const BOOKS = [
      ['دليل صناعة المنظفات', 'محمد الفيوم', 320],
      ['مركبات التجميل', 'سارة عبد الله', 280],
      ['فن العطور الشرقية', 'كريم منصور', 410],
      ['إدارة المشتريات العملية', 'هبة راشد', 250],
      ['حسابات المخزون والتكلفة', 'عمرو حسن', 300],
    ];
    for (const [i, [title, author, pages]] of BOOKS.entries()) {
      await demo(exec, 'books', `book:${i}`, {
        organizationId: orgId,
        title: { ar: title, en: title },
        description: { ar: 'كتاب تجريبي للاختبار' },
        author,
        coverImage: null,
        pdfUrl: null,
        pageCount: pages,
        isFree: i % 2 === 0,
        price: mstr(m(150 + i * 50)),
        downloadCount: 10 + i * 3,
        isPublished: true,
        publishedAt: daysAgo(200 - i * 20),
      });
    }
}

async function main() {
  const pool = new Pool({
    connectionString: DB_URL,
    /* ترميز UTF8 صريح — وإلا رُفضت الإيموجي على أنظمة ويندوز العربية (WIN1256) */
    options: '-c client_encoding=UTF8',
  });
  const client = await pool.connect();
  const sectionIds = sectionArg ? [sectionArg] : Object.keys(SECTIONS);

  try {
    await client.query("SET client_encoding TO 'UTF8'");
    console.log(`\n▸ قاعدة البيانات: ${DB_URL.replace(/:[^:@/]*@/, ':***@')}`);
    console.log(`▸ الأقسام: ${sectionIds.join(', ')}`);
    if (DRY_RUN) console.log('▸ وضع المعاينة (--dry-run) — لن يُكتب شيء');

    await client.query('BEGIN');

    /* 1) تمريرة جمع المعرّفات (بلا كتابة) */
    await runSeed(client, makeExec(false, client), sectionIds);

    /* 2) حذف بيانات DEMO السابقة إن طُلب */
    if (RESET) {
      const removed = await resetDemo(client, demoIds);
      console.log(`▸ حذف بيانات DEMO السابقة: ${removed} صف`);
    }

    /* 3) الزرع الفعلي */
    await runSeed(client, makeExec(true, client), sectionIds);

    if (DRY_RUN) {
      await client.query('ROLLBACK');
      console.log('\n▸ وضع المعاينة — تم التراجع. لم يُكتب شيء.');
    } else {
      await client.query('COMMIT');
      console.log('\n✅ تم زرع البيانات التجريبية بنجاح.');
    }

    console.log('\n── ملخص الجداول ──');
    for (const [table, n] of Object.entries(counts).sort((a, b) => b[1] - a[1])) {
      console.log(`  ${table.padEnd(36)} ${String(n).padStart(5)}`);
    }
    console.log(`  ${'الإجمالي'.padEnd(36)} ${String(Object.values(counts).reduce((a, b) => a + b, 0)).padStart(5)}`);
    console.log('\nℹ  حساب الدخول التجريبي: admin@bravo.local / Bravo@2026');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('\n❌ فشل الزرع — تم التراجع عن كل شيء:\n', err.message);
    if (process.env.DEBUG_SEED) console.error(err);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

/** رقم الفاتورة التجريبي */
function invoiceNumber(_id, code, i) {
  return `INV-2026-${code}-${String(i + 1).padStart(4, '0')}`;
}

main();
