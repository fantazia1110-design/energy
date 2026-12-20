# حالة الإصلاح الشامل — دفعة 2026-12-06

> الفرع `arena/2fbf034e-energy` · `215fc16` (التوجيه) · `c654bfd` (التكلفة) · HEAD بعد هذا التقرير
> المنهج: كل مجموعة إصلاح تُختبر قبل الانتقال للتي بعدها. لا تغيير في قاعدة البيانات ولا migrations ولا بيانات العملاء.

## 1) التوجيه و404 — ✅ منجز

- 90 ملف راوت كانت `dynamicParams = false` + `generateStaticParams` تجريبية ⇒ كل معرّف UUID حقيقي = 404.
- الشكل الحرفي `process.env.STATIC_EXPORT !== 'true'` **رفضه Next 16** (إعداد المقطع يُحلّل ساكنًا) ⇒ اعتُمد `dynamicParams = true` مع إبقاء `generateStaticParams` كما هي (التصدير الثابت لا يتغير).
- النتيجة: 8/8 كيانات حقيقية تفتح · 14/14 معرّف تجريبي كما هو · 326/392 مسارًا متطابق · 66 فرقًا كلها 404→200 · 167/167 صفحة متطابقة الألوان.
- التفاصيل: `docs/reports/architecture/ROUTING-DYNAMIC-PARAMS-FIX.md`.

## 2) نظام التكلفة (5-B) — ✅ منجز

- `computePricingTotals` انتقل إلى `src/domain/costing/pricing.ts`، والـhook صار `useMemo` داخل `ProductPricingSection`، و`src/lib/pricing-totals.ts` **حُذف**.
- **الجدول الذهبي كما هو**: 8 سيناريوهات × كل حقل = مطابقة تامة (`npm run pricing:golden` ⇒ 12/12).
- التعبئة بقيت داخل `opTotal`، ولم يُنشأ أي «إجمالي» جديد.
- التفاصيل: `docs/reports/architecture/PHASE-1-UNIT-COSTING-5B.md`.

## 3) بنود التشغيل: رفض السالب — ✅ منجز

- إدخال سالب في بند تشغيل ⇒ **رسالة تحقق** «المبلغ لا يمكن أن يكون سالبًا» ولا يُخزَّن.
- `nonNeg` بقيت حارسًا داخليًا للبيانات القديمة فقط، والتوثيق محدَّث.

## 4) التكرار والكود الميت — ✅ منجز في وحدة التكلفة

| قبل | بعد |
|---|---|
| 4 نسخ `round2` + نسختان `round4/round4r` | `src/lib/round.ts` واحد فوق `roundTo` الدومين |
| `marginPct` محلية في `FormulaLabView` | `marginPct` الدومين + `roundMoney` (نفس الأرقام) |
| `src/lib/pricing-totals.ts` (184 سطرًا) | محذوف — صفر مستهلك قديم |

`dupes:guard`: new=0 · grown=0 · **removed=2** · shrunk=1.

## 5) الخدمات: فحص بلا تعديل — ✅ مكتمل

| البند | النتيجة |
|---|---|
| `production-service.ts` (1079 سطرًا) | يعمل على `decimal` (bigint) — **لا يستورد `domain/costing` ولا يكرر معادلات التسعير** |
| `purchasing-service.ts` (1128 سطرًا) | نفس الطبقة — لا تداخل مع محرك التسعير |
| `materialsAndPackagingTotal` (إنتاج) | `rawMaterialsCost + packagingCost` بمقياس 4 منازل — **مفهوم مختلف** عن «إجمالي التسعير»، ولم يُلمس |
| BigInt / `toFixed(...,4|6)` | تنفيذ مستقل محمي بقرار المالك — **صفر تعديل** |

## 6) الشاشات — ✅ تعمل بالبيانات الحقيقية

| الشاشة | الصفحة | API | صفوف |
|---|---|---|---|
| التركيبات | 200 | `/api/formulas` | 30 |
| العملاء | 200 | `/api/customers` | 31 |
| المنتجات | 200 | `/api/products` | 30 |
| المواد الخام | 200 | `/api/raw-materials` | 30 |
| الموردون | 200 | `/api/suppliers` | 34 |
| الفواتير | 200 | `/api/invoices` | 30 |
| المديونيات | 200 | `/api/debts` | 18 |
| المصروفات | 200 | `/api/expenses` | 30 |
| الإنتاج | 200 | `/api/production-batches` | 30 |
| التقارير | 200 | `/api/reports/summary?type=summary` | 200 |
| معمل التركيبات | 200 | `/api/health` | 200 |

معرّفات عشوائية/غير صحيحة ⇒ 200 بصفحة «غير موجود» من العميل (لا 500 ولا دوران).

## 7) التعارضات والحراس — ✅ كلها على خط الأساس أو أفضل

| الحارس | النتيجة |
|---|---|
| `design:guard` | 912 ملف ✓ |
| `colors:check` | 1060 لونًا خامًا = الأساس · 5076 `!important` = الأساس |
| `palette:check` | 1057 توكنًا مولّدًا بلا انحراف |
| `centralization:guard` | findings=0 |
| `dupes:guard` | new=0 · grown=0 |
| `css:guard` | 0 مكسور · 0 تعارض · 0 خاصية متعارضة |
| `css:dupes` | 90 سلوكًا مكرّرًا (خط الأساس) |
| `ds:check` | 0 تعارض حقيقي |
| `blocks:check` / `blocks:guards` | 5 كتل · 0 مخالفة |
| `templates:guard` | لا نسخ يدوية جديدة |
| `buttons:guard` | 509 ملف · 0 مخالفة |
| `settings:guard` | 7 شاشات · 32 مسارًا ✓ |
| `template:check` | ناجح |
| `pages:guard` | 10 ملاحظات = **نفس خط الأساس** (دين مستقل لم يُوسَّع) |

## 8) التحقق النهائي — ✅

`tsc` 0 · `eslint src` 0 · `next build` ناجح (×3 مجلدات) · `test:domain` 24/24 + pricing-golden 12/12 · 392 مسارًا (0 فرق غير متوقع) · 167 صفحة HTML متطابقة · 8/8 كيانات تفتح.

## 8.5) وحدة `unitGrams = 0` — ✅ مغلقة (A + B)

- المحرك يعلن `unitWeightValid` ولا يستبدل الوحدة بـ1 صامتًا؛ الواجهة تعرض «—» + تحذير؛ الوحدة المجهولة تُكتشف عند المصدر وتُطبَّع إلى الجرام مع تحذير، دون مساس بالبيانات المحفوظة.
- الحراس المكررة (3) أُزيلت · الاختبارات: **136/136** (`npm run pricing:unit-weight`) · المرجع الذهبي **12/12** · صفر تغيير في الحقول المالية الستة عشر.
- التفاصيل: `docs/reports/architecture/UNIT-UNITGRAMS-ZERO-RESULT.md` · التدقيق: `UNIT-UNITGRAMS-ZERO-AUDIT.md`.
- التالي بقرار المالك: **`autoPiecesCount`** كوحدة مستقلة عاجلة (تقرير قبل كود).

## 9) المنفذ 3000 والتصدير الثابت — مُغلقان

1. **المنفذ 3000:** أُعيد تشغيله بعد موافقة المالك وبالشروط (فحص PID/cwd/المنفذ أولًا): `224190 → 456441`، نفس `scripts/serve.mjs` ونفس البيئة. النتيجة: 9/9 صفحات 200 (بما فيها معرّفات UUID حقيقية) · 150/150 ملف ثابت 200 · صفر 500.
2. **`STATIC_EXPORT`:** الخطأ في `/api/accounting/aging` لا يظهر في CI (الـworkflow يحذف `src/app/api`)، وElectron لا يستخدم التصدير أصلًا (standalone). لكن التدقيق كشف أن `dynamicParams: true` غير مسموح مع `output: export` ⇒ أُضيف `scripts/static-export-prepare.mjs` + خطوة في `pages.yml`. الإثبات: تصدير كامل 1,316 صفحة · 184 صفحة تركيبات · 0 معرّف حقيقي. التفاصيل: `docs/reports/architecture/STATIC-EXPORT-AND-ELECTRON-AUDIT.md`.
3. سلوكيات مؤجلة بقرار صريح: `unitGrams=0 ⇒ unitFactor=1` · `pieces` غير الصالحة ⇒ 1 · `be20/be30` تسمية زيادة على التكلفة · `suggested` بهامش 25%.
4. `pages:guard` — دين قائم (10 ملاحظات) خارج نطاق هذه الدفعة.
5. بقايا `Math.round(n*100)/100` داخل تعبيرات سطرية (PosView · RawMaterialsView/utils · UnitsManagerView) — لم تُنقل لأنها ليست دوالًا مكررة، وتُفتح كبند مستقل عند الحاجة.
