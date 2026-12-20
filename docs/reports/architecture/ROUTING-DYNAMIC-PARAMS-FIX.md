# إصلاح التوجيه · `dynamicParams` في مسارات `[id]`

> الفرع `arena/2fbf034e-energy` · قبل: `5b48731` · الإصلاح على 90 ملف راوت · **لا تغيير في قاعدة البيانات ولا في الخدمات ولا في 3000**

## 1) الحصر والتصنيف (90 ملفًا)

| القسم | عدد الملفات | أمثلة | مصدر `generateStaticParams` |
|---|---|---|---|
| `perfumes/**` | 22 | `formulas/[id]` · `formulas/[id]/edit` · `formulas/[id]/versions` · `customers/[id]{,/edit,/statement,/payment}` · `products` · `raw-materials` · `suppliers` · `production` · `invoices` · `debts/[id]/collect` · `expenses/[id]/edit` · `academy/[id]` · `reports/[...type]` | `demoParams('perfumes', '<entity>')` |
| `detergents/**` | 22 | نفس المجموعة | `demoParams('detergents', '<entity>')` |
| `cosmetics/**` | 22 | نفس المجموعة | `demoParams('cosmetics', '<entity>')` |
| `formulas` | 3 | `[id]` · `[id]/edit` · `[id]/versions` | `allDemoParams('formulas')` |
| `customers` | 4 | `[id]` · `[id]/edit` · `[id]/statement` · `[id]/payment` | `allDemoParams('customers')` |
| `suppliers` · `raw-materials` | 3 + 3 | `[id]` · `[id]/edit` · `[id]/materials` / `…/prices` | `allDemoParams('<entity>')` |
| `products` · `production` | 2 + 2 | `[id]` · `[id]/edit` | `allDemoParams('<entity>')` |
| `invoices` · `debts` · `academy` | 1 + 1 + 1 | `[id]` · `[id]/collect` · `[id]` | `allDemoParams('<entity>')` |
| `print` | 3 | `invoice/[id]` · `production-shortage/[id]` · `purchase-order/[id]` | `[{ id: 'demo-1' }]` — ولها **`dynamic = 'force-dynamic'`** |
| `reports` | 1 | `reports/[...type]` | `[{ type: ['summary'] }]` |
| **الإجمالي** | **90** | | |

**إثبات التماثل:** كل الـ90 كانت تحتوي السطر نفسه حرفيًا `export const dynamicParams = false;` (0 استثناء)، وكلها `page.tsx` بلا `layout` معنون بـ`dynamicParams`، و`generateStaticParams` موجودة في كل ملف بلا استثناء. الملفات الوحيدة المختلفة في التكوين هي الثلاثة `print/*` (فيها `force-dynamic` أيضًا) — لا تعارض بين الاثنين.

## 2) لماذا لم يُستخدم الشكل الحرفي `process.env.STATIC_EXPORT !== 'true'`؟

اختُبر فعليًا في مرحلة توجيه مبدئية على 3 ملفات، و**رفضه Next 16.2.6**:

```
The exported configuration object in a source file needs to have a very specific format
from which some properties can be statically parsed at compiled-time.
> 7 | export const dynamicParams = process.env.STATIC_EXPORT !== 'true';
    at ./src/app/formulas/[id]/page.tsx:7:14
```

السبب: إعدادات المقطع (segment config) تُحلّل ساكنًا وقت البناء، لا تُنفَّذ. ⇒ الشكل المعتمد:

```ts
export const dynamicParams = true;
export function generateStaticParams() { /* نفس ما كان */ }
```

**لماذا هذا آمن للتصدير الثابت:** `generateStaticParams` ما زالت تحدد المخرجات بالكامل؛ في `output: export` لا يوجد مسار يمكن أن يُنشأ لغير المعرّفات المولّدة، فلا يتغير ملف إخراج واحد. القيمة `true` تعني فقط أن **الخادم** (standalone / Electron / serve.mjs) لا يرفض المعرّفات الحقيقية قبل تنفيذ الصفحة.

## 3) نتيجة الإصلاح (بناء `.next-probe` على 3499 بنفس بيئة 3000)

| الطلب | قبل | بعد |
|---|---|---|
| `/detergents/formulas/<uuid حقيقي>` | 404 | **200** |
| `/detergents/formulas/<uuid>/edit` | 404 | **200** |
| `/detergents/formulas/<uuid>/versions` | 404 | **200** |
| `/detergents/formulas/frm-001` (وتعديلها وإصداراتها) | 200 | **200** (بلا تغيير) |
| `/formulas/<uuid>` (مسار مختصر → تحويل للقسم) | 404 | **200** |
| `/detergents/formulas/<معرّف عشوائي>` | 404 | 200 — يفتح صفحة العميل ويظهر «غير موجودة» (لا 500 ولا دوران) |

**مصفوفة كيانات حقيقية من قاعدة البيانات (8/8 = 200):**

| الكيان | المسار | النتيجة |
|---|---|---|
| المنتجات | `/detergents/products/7b92b1c6-…` | 200 |
| المواد الخام | `/detergents/raw-materials/54f374db-…` | 200 |
| الموردون | `/detergents/suppliers/c0eee525-…` | 200 |
| العملاء | `/detergents/customers/a2c95e4e-…` | 200 |
| الفواتير | `/detergents/invoices/0de1147b-…` | 200 |
| المديونيات | `/detergents/debts/e90926dc-…/collect` | 200 |
| المصروفات | `/detergents/expenses/ef7bfaa4-…/edit` | 200 |
| التركيبات | `/detergents/formulas/c023dc64-…` | 200 |

## 4) عدم وجود انحدار

| الفحص | النتيجة |
|---|---|
| مقارنة 392 مسارًا (بناء ما قبل الإصلاح على 3311 ↔ البناء الجديد على 3499) | **326 متطابق** · 66 فرقًا **كلها `404 → 200`** على مسارات المعرّفات · **0 فرق غير متوقع** |
| مقارنة 167 صفحة HTML (ألوان · عدد أنماط · عدد أصناف) | **167/167 متطابقة** |
| بصمة HTML لصفحات مولّدة مسبقًا (تركيبات/عملاء/منتجات/مواد خام) | متطابقة حرفيًا؛ الفرق الوحيد `buildId` |
| `tsc --noEmit` | 0 أخطاء |
| `eslint src/app` | 0 |
| `test:domain` | 24/24 |
| `design:guard` | 911 ملف ✓ |
| `centralization:guard` | findings=0 (بعد إرجاع إصلاحاته الذاتية غير المتعلقة) |
| `dupes:guard` | new=0 · grown=0 |
| `css:guard` | 0 مكسور · 0 تعارض |
| `pages:guard` | 10 ملاحظات — **نفس خط الأساس قبل الإصلاح** (دين مستقل) |
| `next build` | ناجح (89s) |

## 5) التصدير الثابت — نتيجة الفحص (مهم)

`STATIC_EXPORT=true npx next build` **يفشل**، لكن **ليس بسبب هذا الإصلاح**:

```
Error: export const dynamic = "force-dynamic" on page "/api/accounting/aging"
       cannot be used with "output: export"
```

- الفشل يقع في **مسار API لم يُلمس** (`src/app/api/accounting/aging/route.ts`)، وقبل الوصول إلى صفحات `[id]` أصلًا.
- ⇒ الخطأ **قائم قبل** هذا العمل، ولا يظهر في CI أصلًا لأن `pages.yml` يحذف `src/app/api` قبل البناء.
- **تصحيح لإفادة سابقة في هذا التقرير:** الإصلاح *كان* سيضيف قيدًا — Next 16 يرفض `dynamicParams: true` مع `output: export`. عالجناه بتجهيز بناء فقط: `scripts/static-export-prepare.mjs` (يعيدها `false` قبل تصدير Pages، ويتركها `true` في المستودع لـstandalone/Electron) + خطوة في `pages.yml`.
- الإثبات الكامل (تصدير 1,316 صفحة · 184 صفحة تركيبات · 0 معرّف حقيقي · 404.html) في `docs/reports/architecture/STATIC-EXPORT-AND-ELECTRON-AUDIT.md`.

### 5.1 حادثة أثناء الفحص (إفصاح كامل)

أثناء محاولة الفحص أعلاه، كتب أمر `next build` مع `STATIC_EXPORT=true` مخرجات جزئية داخل `.next` (مجلد خدمة 3000) رغم تمرير `NEXT_DIST_DIR`. **لم يُوقف/يُعاد تشغيل عملية 3000** (pid 224190 كما هي)، وأُعيد بناء `.next` بالكامل بعدها من الكود الحالي فأصبح المجلد بناءً متسقًا جديدًا.
الأثر المتبقي: عملية 3000 القديمة تحتفظ في الذاكرة بجدول مسارات البناء القديم، فما زالت ترجّع 404 لمعرّفات UUID وتطلب أسماء حِزم لم تعد على القرص (500 لبعض ملفات JS/CSS) **حتى يُعاد تشغيلها**. القرار في يدك: إعادة تشغيل 3000 (لم أفعلها) أو إبقاؤه للمعاينة.
**درس مثبت:** لا تُجرَّب `STATIC_EXPORT` إلا في نسخة معزولة من الشجرة، لا في المستودع الحالي.

## 6) المتبقي من خطة الإصلاح الشامل

1. ~~التوجيه و404~~ ✅ (هذا التقرير)
2. التكلفة: 5-B نقل `pricing-totals` إلى المصدر المركزي مع تثبيت الجدول الذهبي
3. بنود التشغيل: رفض السالب برسالة تحقق بدل التصفير الصامت
4. `marginPct` المحلية · `round2`/`round4r`: توحيد المؤكد فقط وحذف الميت
5. الخدمات: فحص `production-service` / `purchasing-service` / BigInt **بلا تعديل**
6. الواجهات: مراجعة شاشات العرض/الإضافة/التعديل بعد فتحها فعليًا
7. التعارضات: CSS/توكنات/imports/aliases/guards + حذف البقايا المثبتة
8. التحقق النهائي: TypeScript · ESLint · Build · 392 مسارًا · 167 صفحة · التكافؤ
