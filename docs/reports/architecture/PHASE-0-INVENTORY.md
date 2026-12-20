# BRAVO ERP — المرحلة 0: الجرد المعماري وخريطة الهيكل الجديد

> **صفر تغييرات على الكود.** الملفان الوحيدان المضافان: هذا التقرير + `inventory.csv` (بيانات الجرد).
> `git status` قبل وبعد: لا ملف مصدري واحد اتغيّر، ولا قاعدة بيانات، ولا migration، ولا خادم اتوقف/اتعاد تشغيله.
> الفرع: `arena/2fbf034e-energy` · HEAD `72c6eab`.

---

## 1) ملخص تنفيذي

المشروع **مش فوضوي**، لكن فيه 4 مشاكل حقيقية متكررة:

1. **طبقات وسيطة متعددة لنفس الصفحة**: `app/**/page.tsx` → `sections/*/pages/*.tsx` → `components/sections/views/*.tsx`. الطبقتان الأولى والثانية شبه فارغتين (متوسط 6 أسطر و13 سطرًا).
2. **64 ملف ألوان متفرّق** (`src/design/*-palette.ts`) + 14 طبقة CSS مولّدة (40.7 ألف سطر) + مانيفست CSS مصادره **٧١ ملف غير موجود**.
3. **منطق أعمال مبعثر**: حساب التكلفة في 5 مواضع، خريطة وسائل الدفع في 7 ملفات، تسميات الحالات داخل الواجهات.
4. **22 ملف غير مستورد** (منها 20 ملف ميتاكار غير مستخدم)، ونسختان متطابقتان من `TablePresets`، ومجلدَي هجرات متوازيين.

الهدف المقترح **ليس** تقليل الرقم، لكن: مصدر واحد لكل وظيفة + طبقات أقل + حذف ما ثبت أنه ميت.

**النتيجة المقترحة (متوقعة بعد المراحل 1–6):** −130…−190 ملفًا صافيًا، −6 ألوان/خرائط مكرّرة، بدون أي تغيير في المسارات أو الشكل.

---

## 2) المنهج (قراءة فقط)

- جرد كامل لكل ملف متعقّب في Git: 1,398 ملف.
- تحليل استاتيكي للاستيرادات: 960 ملف كود في `src` (`from` / `import()` / `require`) مع حل `@/*` والمسارات النسبية، وحساب `imported_by` لكل ملف ⇒ جدول `docs/reports/architecture/inventory.csv` (960 صفًا×7 أعمدة).
- كشف التكرار: بصمة محتوى مطبَّعة (بدون تعليقات/فراغات) + تجميع بالأسماء المتشابهة.
- تحليل الاستجابة الحقيقية: `curl` على الخادم الشغّال على 3000 لمعرفة أي المسارات الحقيقية وأيها مُعاد توجيهه بـ`proxy.ts`.
- لم يُشغَّل `git reset/restore/checkout/clean`، ولا `git add -A`، ولا أي أمر على قاعدة البيانات.

---

## 3) خط الأساس (قبل أي تغيير)

| المقياس | القيمة |
|---|---|
| ملفات متعقّبة في Git | **1,398** |
| `src/` | 965 (منها 960 كود: 592 `.tsx` · 353 `.ts` · 15 `.css`) |
| `scripts/` | 184 (95 بالجذر · 48 `tests` · 26 `migrations` · 13 `qa` · 2 `lib`) |
| `public/` · `reports/` · `docs/` · `e2e/` | 85 · 85 · 15 · 14 |
| `desktop-resources/` · `electron/` | 23 · 5 |
| أسطر الكود في `src` | **148,860** (tsx 69,944 · ts 38,149 · css 40,767) |
| صفحات (routes) | **294** `page.tsx` + 96 `route.ts` API + 5 `layout.tsx` |
| صفحات ≤ 10 أسطر | **193** (المتوسط/الوسيط = 6) |
| مكوّنات التصميم المشتركة (`design/primitives`) | 62 ملفًا · 8,339 سطرًا |
| ملفات بـ`imported_by = 0` (غير مستوردة) | **22** |
| مجموعات محتوى متطابقة حرفيًا | 10 مجموعات |
| سكربتات npm | 103 |

---

## 4) خريطة الطبقات الحالية

```
BRAVO/
├─ src/app/            412 ملفًا — مسارات Next فقط (147 صفحة لكل قسم ×3 + aliases + API)
│  ├─ {detergents|cosmetics|perfumes}/  73+72+72 صفحة — أغلفة 4–8 أسطر كلٌّ منها
│  ├─ {customers,invoices,suppliers,…}/ 64 ملفًا — نسخة ثانية من نفس الصفحات (Redirect في وضع السيرفر)
│  ├─ accounting/ (+ نسخة داخل كل قسم) — 7 صفحات ×4 = 28 ملفًا **متطابقة حرفيًا**
│  └─ api/             96 route.ts
├─ src/sections/       88 ملفًا ≈ 900 سطرًا — غلاف ثانٍ: `<X>Page` تستدعي view من components
├─ src/components/     159 ملفًا / 47,839 سطرًا — الواجهة الحقيقية
│  ├─ sections/views/  65 ملفًا / 33,164 سطرًا ← واجهة + منطق شاشة (أكبر ملف 1,901 سطرًا)
│  ├─ settings/ formula/ shell/ production/ purchases/ …
│  └─ templates/       (TablePresets مكرّر)
├─ src/lib/            92 ملف `.ts` (+2) / 16,959 سطرًا — خدمات + أدوات (purchasing/production/sales/warehouse/…)
├─ src/design/         199 ملفًا — نظام التصميم
│  ├─ primitives/      62 ملفًا — البدائيات المركزية (Button/Card/Field/Badge/Table/…)
│  ├─ styles/          14 ملفًا **مولّد آليًا** / 40,186 سطرًا
│  ├─ *-palette.ts     64 ملفًا / 1,455 سطرًا — ألوان لكل شاشة
│  ├─ control/         13 ملفًا — محرك التحكم المركزي
│  └─ system/ blocks/ screens/ table/ form/ quality/
├─ src/db/             schema.ts (1,336 سطرًا) + index.ts
├─ src/config/         9 ملفات — sections · navigation · page-recipes · component-registry(مولّد) …
├─ electron/           5 ملفات CJS (main · pg-manager · preload · window-*)
├─ desktop-resources/  db/{schema.sql, migrations(20), seed.sql, seed.mjs} + packaging
├─ scripts/            184 ملفًا (حرّاس · CSS · ألوان · بذور · QA · هجرات · اختبارات)
└─ e2e/ docs/ public/ reports/
```

### دور كل طبقة وحدودها

| الطبقة | الدور | مدخل إطار؟ | منطق أعمال؟ |
|---|---|---|---|
| `src/app/**` | توجيه فقط (Next.js) | ✅ | لا (إلا 3 ملفات كبيرة) |
| `src/sections/**` | غلاف ثانٍ لصفحات الأقسام | ❌ | لا |
| `src/components/sections/views` | واجهة + منطق شاشة | ❌ | ✅ (مختلط) |
| `src/components/{shell,settings,formula,…}` | واجهة مشتركة | ❌ | جزئيًا |
| `src/lib/*-service.ts` | منطق أعمال (10 ملفات) | ❌ | ✅ |
| `src/lib/*` الباقي (82) | أدوات/تنسيق/مصادقة/… | جزئي | جزئي |
| `src/design/**` | نظام التصميم والتوكنات | ❌ | لا |
| `src/db/**` | وصول بيانات + سكيما | ❌ | لا |
| `src/config/**` | تكوين (أقسام/تنقّل/وصفات/سجل) | ❌ | لا |
| `electron/**` | تكامل سطح المكتب | ✅ | لا |

### مراكز الاعتماد (أعلى 15 — عدد الملفات التي تستوردها)

| الملف | المستوردون |
|---|---|
| `design/primitives/Button.tsx` | 126 |
| `config/sections.ts` | 126 |
| `db/index.ts` | 97 |
| `design/primitives/Card.tsx` | 95 |
| `lib/demo-static-params.ts` | 86 |
| `db/schema.ts` | 82 |
| `design/primitives/Field.tsx` | 60 |
| `design/primitives/feedback/Toast.tsx` | 59 |
| `design/palette-core.ts` · `design/system/palette.ts` | 59 · 59 |
| `lib/utils.ts` | 54 |
| `design/primitives/Badge.tsx` · `field/Select.tsx` | 53 · 53 |
| `design/primitives/Text.tsx` | 52 |
| `lib/section-api.ts` · `lib/display-format.ts` | 46 · 45 |

⇒ التمركز **موجود بالفعل** في التصميم والوصول للبيانات؛ النقص في الأعمال والواجهات.

---

## 5) النتائج (بالدليل)

| # | النتيجة | الدليل | الخطورة | المرحلة |
|---|---|---|---|---|
| **F1** | طبقة غلاف مزدوجة للصفحات | 88 ملفًا في `sections/*/pages` ≈ 900 سطرًا؛ كل ملف 12 سطرًا يستدعي view موجود أصلًا | متوسطة | 3 |
| **F2** | 12 ملف `view.tsx` داخل مجلدات المسارات | `app/*/[id]/…/view.tsx` — غلاف ثالث لنفس الصفحة | منخفضة | 3 |
| **F3** | نسخ صفحات متطابقة | 10 مجموعات متطابقة حرفيًا (منها 7 صفحات محاسبة ×4 نسخ) | منخفضة (أغلفة) | 3 |
| **F4** | صفحات الجذر = نسخة ثانية | 64 ملفًا في 20 مجلدًا؛ في وضع السيرفر كلها **307** إلى `/detergents/...` (بـ`proxy.ts`)، لكن **لازمة لوضع التصدير الثابت** (`STATIC_EXPORT=true` → `output: export`) | عالية لو حُذفت | 3 (تحفظ) |
| **F5** | 64 ملف ألوان لكل شاشة | `src/design/*-palette.ts` = 1,455 سطرًا، يُستورد منها 1–3 مرات | متوسطة | 1 |
| **F6** | مانيفست CSS لا يطابق الواقع | `css-system.manifest.json` فيه 71 مصدرًا **كلها غير موجودة**؛ الطبقات الـ14 المولّدة هي المصدر الفعلي | متوسطة (توثيقي) | 1 |
| **F7** | نسختان من `TablePresets` | `components/templates/TablePresets.tsx` + `design/table/TablePresets.tsx` | منخفضة | 1 |
| **F8** | 22 ملفًا غير مستورد | 20 `sections/*/components.ts` + `lib/pricing.ts` + `lib/rbac.ts` (rbac موثّق كـ"للتفعيل لاحقًا") | منخفضة | 6 |
| **F9** | حساب التكلفة في 5 مواضع | `lib/utils.ts` (2 دوال) + `lib/formula-store.ts` + `lib/pricing-totals.ts` + `lib/pricing.ts` (ميت) | **عالية** | 2 |
| **F10** | خريطة وسائل الدفع مكرّرة | `vodafone_cash/instapay/…` في 7 ملفات (واجهة + API) | **عالية** | 2 |
| **F11** | تسميات/ألوان الحالات داخل الواجهات | `JournalView` · `PurchasesView` · `RawMaterialDetailsView` تعرّف tone/label بنفسها | متوسطة | 2 |
| **F12** | مجلدا هجرات متوازيان | `scripts/migrations` (26 ملفًا، فيه `.down.sql`) مقابل `desktop-resources/db/migrations` (20)؛ `schema.sql` في الثاني فقط | متوسطة | 5 |
| **F13** | 103 سكربت npm على مسارات `scripts/*` | أي نقل لازم يحدّث `package.json` + الحرّاس معًا | متوسطة | 5 |
| **F14** | ملفات ضخمة | 6 ملفات > 1,400 سطرًا (أكبرها `FormulaLabView.tsx` 1,901 و`PosView.tsx` 1,852) | متوسطة | 2-3 |

### قيود ديناميكية يجب احترامها عند أي نقل

| القيد | الملف | الأثر |
|---|---|---|
| مسارات ملفات داخل خطوط أساس | `scripts/{centralization,template-guard,central-button,design-lint,color-source-budget}*.json` | النقل بدون تحديثها = فشل بوابات |
| توليد طبقات CSS | `scripts/css-system.manifest.json` → `src/design/styles/*` | لا تُحرَّر الطبقات يدويًا |
| اكتشاف المسارات من الملفات | `scripts/qa/route-audit.cjs` (readdir) | أي حذف صفحة يغيّر 204 مسارًا |
| إعادة توجيه الجذر | `src/proxy.ts` (`SECTION_SCOPED_SEGMENTS`) | يحكم مصير نسخ صفحات الجذر |
| مسارات Electron | `electron/pg-manager.cjs` → `desktop-resources/db` | لا تُنقل |
| معرّفات ثابتة للتصدير | `src/lib/demo-static-params.ts` (86 مستوردًا) | لا تُنقل بلا سبب |
| سجل مكوّنات مولّد | `src/config/component-registry.ts` (من `scripts/gen_registry.py`) | يُعاد توليده لا يُحرّر |

---

## 6) الهيكل المقترح

مبدأ: **`src/app` يبقى كما هو** (Next.js)، وكل ما تحته ينتقل إلى وحدات وظيفية، مع **واجهات توافق (facades)** مؤقتة حتى تنتهي الهجرة — نفس النمط الموجود أصلًا في المشروع (`Legacy @/components/ui paths are compatibility facades`).

```
src/
├─ app/                  ← توجيه Next فقط (بدون منطق) — كما هو
├─ core/                 ← مشترك بين كل الوحدات
│  ├─ auth/              auth · session · permissions · rbac
│  ├─ http/              idempotency · rate-limit · api-helpers · section-api
│  ├─ format/            display-format · number-format · decimal · encoding · measurement-units
│  └─ config/            sections · navigation · page-recipes
├─ modules/              ← وحدة لكل نطاق أعمال (واجهة + خدمة + API + أنواع)
│  ├─ accounting/  customers/  suppliers/  inventory/  purchases/  sales/  pos/
│  ├─ production/  formulas/   packaging/  products/   expenses/  debts/  reports/
│  ├─ academy/     books/      settings/   users/      backups/
│  │   ├─ service.ts     منطق الأعمال (المصدر الوحيد)
│  │   ├─ ui/            الشاشات (من components/sections/views)
│  │   ├─ api/           معالجات (route.ts تبقى في app/api كأغلفة رقيقة)
│  │   ├─ types.ts
│  │   └─ index.ts       الواجهة العامة للوحدة
├─ design/               ← كما هو، مع تنظيم داخلي (palette/ · styles/ · primitives/ · system/ · control/)
├─ shared/               ← shell · hooks · generic UI · templates (TablePresets واحدة)
├─ data/                 ← db/index.ts · schema.ts · migrations · seeds
├─ desktop/              ← جسر Electron (يبقى electron/*.cjs مكانه للتوافق مع الحزم)
└─ tools/                ← scripts/{guards,seeds,qa,migrations,dev,build}
```

### جدول التحويل (من → إلى)

| الحالي | المقترح | الملفات | ملاحظة |
|---|---|---|---|
| `src/sections/*/pages/*` | `src/modules/<domain>/ui/index.ts` | 88 → 20 | codemod على 203 ملف توجيه، ثم حذف الطبقة |
| `src/components/sections/views/*` | `src/modules/<domain>/ui/*` | 65 | تُقسم الملفات الضخمة إلى `*.parts` عند النقل |
| `src/components/{settings,formula,production,…}/*` | `modules/<domain>/ui` أو `shared/` | 60 | حسب النطاق |
| `src/lib/*-service.ts` (10) | `modules/<domain>/service.ts` | 10 → 10 | نفس الأسماء المصدَّرة |
| `src/lib/*` الباقي (82) | `core/{auth,http,format}` + `modules/<domain>` | 82 | تصنيف حسب الجدول أعلاه |
| `src/app/api/**` (96) | يبقى المسار، والمنطق ينتقل للوحدة | 96 | `route.ts` ≤ 20 سطرًا |
| `src/config/*` (9) | `core/config/*` | 9 | `component-registry` يبقى مولّدًا |
| `src/design/*-palette.ts` (64) | `src/design/palette/screens/*` (مُدمجة) | 64 → 12–16 | مع facades مؤقتة |
| `src/db/*` (2) + هجرات | `src/data/` + `data/migrations` | 2 | **لا تُنقل الهجرات ولا schema.sql** في هذه المرحلة |
| `scripts/*` (184) | `tools/*` (5 مجلدات) | 184 | أسماء npm scripts تبقى كما هي |
| `src/sections/*/components.ts` (20) | — | 20 → 0 | غير مستوردة |

**ما لا يُلمس:** `src/app/**/page.tsx` (أغلفة Next)، `electron/*.cjs`، `desktop-resources/db/**`، `public/**`، `e2e/**`، `next.config.ts`، `src/proxy.ts` (إلا عند تعديل قائمة الأقسام).

---

## 7) خطة المراحل (كل مرحلة = commit + بوابات)

### المرحلة 1 — توحيد التصميم والألوان (المخاطرة: منخفضة)
| الملفات | الإجراء | السبب |
|---|---|---|
| `src/design/*-palette.ts` (64) | تجميع في `design/palette/screens/` حسب العائلة (12–16 ملفًا) + facades للأسماء القديمة | مصدر واحد للألوان |
| `components/templates/TablePresets.tsx` (457 سطر) + `design/table/TablePresets.tsx` | نسخة واحدة + facade | تكرار فعلي |
| `scripts/css-system.manifest.json` | تحديث المصادر لتعكس الواقع (أو تحويل الطبقات الـ14 إلى مصدر رسمي وإلغاء خطوة البناء) | F6 |
| `.ts` في جذر `design/` (66 → 3) | نقل إلى `palette/` | 64 منها palettes |

**البوابات:** `colors:check` · `palette:check` · `palette:usage:check` · `design:lint` · `css:check` · `verify` · `build` + لقطات قبل/بعد.

### المرحلة 2 — تجميع منطق الأعمال (المخاطرة: متوسطة)
| الملفات | الإجراء |
|---|---|
| `lib/pricing.ts` (31، ميت) → `pricing-totals.ts` | دمج |
| حساب التكلفة في `utils.ts` + `formula-store.ts` + `pricing-totals.ts` | خدمة واحدة `modules/pricing/cost.ts` (F9) |
| خريطة وسائل الدفع في 7 ملفات | `modules/payments/methods.ts` (F10) |
| tone/label للحالات في 3+ views | `modules/shared/statuses.ts` (F11) |
| 10 خدمات `lib/*-service.ts` | `modules/<domain>/service.ts` + facades |

**البوابات:** `test:domain` · `verify` · `tsc` · `build` + فحص سريع للمسارات المحاسبية.

### المرحلة 3 — تقليل تكرار الصفحات (المخاطرة: متوسطة/عالية)
1. حذف الطبقة الوسيطة: codemod يستبدل `@/sections/<d>/pages` بـ`@/modules/<d>` في 203 ملفًا → حذف 88 ملفًا.
2. دمج 12 `app/**/view.tsx` في `page.tsx`.
3. **نسخ الجذر (64 ملفًا): تبقى** (لازمة لـ`STATIC_EXPORT`) — تُولَّد آليًا من `page-recipes` لاحقًا إن رغبت.
4. تقسيم الملفات > 1,400 سطر إلى `*.parts.tsx` (F14).

**البوابات:** `qa:routes` (204 مسارًا كما هي) · `build` في الوضعين (عادي + `STATIC_EXPORT=true`) · لقطات 3 مقاسات.

### المرحلة 4 — الخدمات وواجهات API
- 96 `route.ts` → أغلفة ≤20 سطرًا تنادي `modules/<domain>/service`.
- توحيد فحص الجلسة/الصلاحيات في `core/http/guard.ts` (بدون تغيير سلوك `proxy.ts`).
- توحيد التحقق من المدخلات (Zod-like الموجود) في `core/http/validation.ts`.

### المرحلة 5 — الأدوات والاختبارات والوثائق
- `scripts/` → `tools/{guards,seeds,qa,migrations,dev,build}` + تحديث 103 سكربت npm و5 خطوط أساس.
- دمج مجلدي الهجرات (F12) مع إبقاء `schema.sql` في `desktop-resources/db`.
- `docs/` و`reports/` بفهرس واحد لكل نوع.

### المرحلة 6 — الحذف بعد الإثبات
- 20 `sections/*/components.ts` + `lib/pricing.ts` (بعد المرحلة 2) + facades المنتهية.
- شرط الحذف: `grep` صفر مستوردين + `build` ناجح + `qa:routes` نظيف.

---

## 8) قياس النجاح (قبل / بعد)

| المقياس | قبل | متوقع بعد 1–6 |
|---|---|---|
| ملفات متعقّبة | 1,398 | 1,220 – 1,270 |
| ملفات كود في `src` | 960 | 830 – 880 |
| صفحات/مسارات | 294 صفحة · 96 API | **بدون تغيير** |
| أغلفة ورقية ≤12 سطرًا | 314 | ~200 |
| مكوّنات مشتركة | 62 | 62 (+ دمج الجداول/الشارات) |
| ألوان متفرّقة | 64 ملفًا | 12–16 |
| حسابات تكلفة | 5 مواضع | 1 |
| خرائط وسائل دفع | 7 | 1 |
| ملفات ميتة | 22 | 0 |
| أسطر الكود | 148,860 | −2,500…−4,000 (بدون فقدان وظائف) |
| الاختبارات | `verify` 29/29 · `test:domain` 34/34 · 204 مسارًا | نفس النتائج في كل مرحلة |

---

## 9) قرارات محتاج قرارك فيها قبل البدء

1. **نسخ صفحات الجذر الـ64**: نُبقيها كما هي (مطلوبة للتصدير الثابت) — موافق؟
2. **طبقة `src/sections`**: تُحذف بالكامل بعد codemod (الأغلفة تروح لـ`modules`) — ولا تفضل للتوافق؟
3. **الألوان**: 12–16 ملفًا موحّدًا بعائلات (محاسبة/مخزون/مبيعات/…) مقبول؟ ولا تفضّل ملفًا واحدًا كبيرًا؟
4. **CSS**: نعتبر الطبقات الـ14 المصدر الرسمي ونلغي خطوة التوليد، ولا نعيد بناء 71 ملف مصدر؟
5. **`scripts/` → `tools/`**: ننقل مع إبقاء أسماء npm scripts كما هي (مستحسن)، ولا نلمسها الآن؟
6. **`lib/rbac.ts`** (غير مستورد، 29 سطرًا): يتحذف، ولا يتربط فعليًا بـ`requireRole` في مسارات API؟

**بانتظار موافقتك على (1)–(6) + ترتيب الأولويات، ولن أنفّذ أي نقل قبلها.**
