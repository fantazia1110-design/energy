# هيكل المشروع — النظام المركزي الموحّد

> الهدف: ملفات قليلة منظمة، كل شيء له بيت مركزي واحد. العدد الكلي: **457 ملفاً** (src‏ 367 + public‏ 79 + الجذر 11)، بعد أن بدأنا من 1,598.
> داخل كل ملف مدموج توجد بانرات `═══ اسم الملف الأصلي ═══` تحفظ الأصل والترتيب، وكل الاستيرادات الخارجية أُعيد توجيهها للملفات المركزية.

## الملفات المركزية الكبرى (كل نظام في ملف واحد)

| النظام | الملف المركزي | كان |
|---|---|---|
| كل CSS البرنامج | `src/design/styles/main.css` | 11 ملفاً |
| باليت الشاشات والألوان (لوحة P الخام الآن في `shared.ts`) | `src/design/palette/screens/core.ts` + `src/design/palette/shared.ts` | 14 ملفاً |
| المكونات البدائية والنماذج والجداول والجودة | `src/design/primitives.tsx` (+ `primitives-utils.ts`) | 67+ ملفاً |
| كتل الواجهة | `src/design/blocks.tsx` | 20 ملفاً |
| عناصر التحكم ومركز التحكم | `src/design/control.tsx` | 14 ملفاً |
| نظام التصميم (أيقونات، سجل، ثيمات) | `src/design/system.tsx` | 15 ملفاً |
| هيكل التطبيق (الشريط الجانبي/الترويسة) | `src/components/shell.tsx` | 32 ملفاً |
| شاشات الإعدادات | `src/components/settings.tsx` | 24 ملفاً |
| شاشات التركيبات والتسعير | `src/components/formula.tsx` | 20 ملفاً |
| الإنتاج / المشتريات / المزودون / القوالب | `src/components/production.tsx` · `purchases.tsx` · `providers.tsx` · `templates.tsx` | 7+ ملفات لكلٍّ |
| كل عروض الأقسام (Views) | `src/components/sections/views.tsx` (+ `shared.tsx`) | 71 ملفاً |
| كل صفحات الوحدات (Page Wrappers) | `src/sections/pages.tsx` (+ `formulas/pages/formula-store-gate.tsx` للـHooks) | 49 ملفاً + 18 بارلز |
| لودرز + تقديرات الأقسام | `src/lib/section-loaders.mjs` (+ `.d.mts`) | 16 ملفاً |
| كل الخطافات (Hooks) | `src/lib/hooks.ts` | 10 ملفات |
| المحاسبة / النسخ الاحتياطي / العملات / التسعير / الإنتاج / المشتريات / التركيبات | `src/lib/accounting.ts` · `backup.ts` · `currency.ts` · `pricing.ts` · `production.ts` · `purchases.ts` · `formula.ts` | ~120 ملفاً |
| مكتبة الخادم (جلسات، API، قاعدة، أكاديمية) | `src/lib/server.ts` | 33 ملفاً |
| المكتبة العامة للعميل (مخازن، تنسيق، سياسة التحكم، خطوط، وحدات) | `src/lib/core.ts` | 52 ملفاً |
| الوحدات | `src/lib/units.ts` — إعادة تصدير من `core.ts` فقط | 3 ملفات |
| تشفير كلمات المرور | `src/lib/password-core.mjs` (+ `.d.mts`) | — |
| تعريف القسم | `src/config/sections.ts` (المنظفات فقط) | — |

## حدود العميل/الخادم والدورات (قرارات هيكلية مقصودة بعد الدمج)

- **`core.ts` لا يستورد قيماً من `design/system`** (فقط أنواع): أقسام السياسة والخطوط ومواصفات الإعدادات والثيمات نُقلت من `system` إلى `core`، و`system` يستوردها منه ويعيد تصديرها — بقية المستهلكين لم يتغيروا.
- **لوحة الألوان الخام `P`** معرّفة في `src/design/palette/shared.ts` (بلا أي استيرادات)، و`system` يعيد تصديرها — هذا يكسر دورة `sections ← palette ← system ← primitives ← sections`.
- **`DEFAULT_CURRENCY_CODE = 'EGP'`** معرّف في `core.ts`، و`currency.ts` يستورده ويعيد تصديره (كُسرت دورة core↔currency).
- **قسم المصادقة والجلسات والأكاديمية و`demo-static-params`** في `server.ts` (خادم)، بينما العملات (`currencies` + `currency-style`) في `core.ts` (عميل) — فصل حدود Client/Server الحقيقي الذي أظهرته أخطاء البناء.
- `units.ts` لا ينفّذ أي كود عند الاستيراد (re-export فقط) لتفادي TDZ من دورة `core → … → hooks → units → core`.

## باقي src (367)

- **`src/app/` ‏291** — ملفات مسارات Next.js: كل رابط (URL) يحتاج ملفه الخاص `page.tsx` / `route.ts` بفرض الإطار نفسه؛ لا يمكن دمجها.
- **`src/lib/` ‏21** — الملفات المركزية أعلاه + `section-loaders` + `password-core` + منشئا `customer-create` / `inventory-list` (`.mjs` + `.d.mts`).
- **`src/saas/` ‏17 + `src/db/` ‏2** — طبقة خادم مركزية لكل مسارات الـAPI (الوضع التجريبي بالمتصفح لا يستخدم قاعدة بيانات).
- **`src/components/` ‏11** — الملفات المركزية أعلاه + `sections/` (views/shared) + مجلدا `design-system` و`products` المتبقيان.
- **`src/design/` ‏8** — `primitives.tsx` · `blocks.tsx` · `control.tsx` · `system.tsx` · `primitives-utils.ts` · `palette/` (ملفان) · `styles/main.css`.
- **`src/sections/` ‏3** — `pages.tsx` المركزي + `formulas/pages/formula-store-gate.tsx` + `raw-materials/data/fields.tsx`.
- **`src/config/` ‏8 + `src/domain/` ‏5 + `src/proxy.ts`** — إعدادات ودومين وحارس مسارات.

## التشغيل

- التطوير: `npm run dev` — الإنتاج: `npm run build` ثم `npm run start` (الوضع التجريبي: `BRAVO_DEMO_MODE=1`).
- البيانات التجريبية: `public/demo-mock.js` (لا قاعدة بيانات).
- العملات في كل البرنامج: رقم + رمز نصي صغير افتراضياً (`MoneyAmount` بنمط plain)، والشارة اللامعة اختيارية.
- القسم الوحيد المتبقي: **المنظفات** (`detergents`) — حُذفت العطور ومستحضرات التجميل والأقسام التجريبية نهائياً.
