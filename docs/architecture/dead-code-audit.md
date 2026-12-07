# تدقيق الأكواد والملفات الميتة — المشروع كاملًا (B74–B77)

> نطاق التدقيق: `src/` · `scripts/` · `electron/` · `e2e/` · `public/` · إعدادات البناء · الاعتماديات.
> القاعدة: **لا يُحذف شيء إلا بإثبات عدم الاستهلاك** بكل البوابات. وما لم يُحسم يُترك ويُكتب هنا.

## ١) المنهج (مش بحث نصي)

1. **رسم اعتمادية كامل:** 946 ملف TS/TSX، استخراج `import` / `export from` / `import()` الديناميكي / `require()`،
   وحلّ المسارات (`@/*` + النسبية + `index` barrels).
2. **نقاط الدخول (400):** كل ملفات اصطلاح Next App Router (`page|layout|loading|error|route|template|not-found|sitemap|robots|manifest|icon`)،
   `src/proxy.ts`، إعدادات البناء، `electron/*.cjs`، `e2e/*.spec.ts`.
3. **بوابات إضافية:** `P['key']` · `PALETTE_USAGE` · القراءة بالمسار من الحُرّاس (`centralization-guard` يقرأ
   `src/design/registry.ts` و`src/sections/*/components.ts` كنص!) · القوالب الديناميكية (`/images/3d/${file}.png`،
   `/flags/${cc}.svg`) · قوائم الاستثناءات في السكربتات · baselines.
4. **التصنيف:** `محسوم الموت` (صفر مرجع بكل البوابات) · `غير محسوم` (مرجع غير مباشر/توثيقي) · `حي`.

## ٢) الأرقام

| المقياس | قبل | بعد |
|---|---|---|
| ملفات TS/TSX في `src` | 957 | **946** |
| ملفات `public` | 94 (21MB) | **64 (4.1MB)** |
| اعتماديات (deps + dev) | 33 | **29** |
| توكنات ميتة | 0 | **0** |
| ملفات غير قابلة للوصول | 37 مرشحًا | **26 متبقيًا — كلهم غير محسومين (§٤)** |

## ٣) المحذوف (4 مجموعات · 4 التزامات)

### B74 — أصول (30 ملفًا · −16.9MB)
8 أيقونات إحصاء في `public/icons` · 6 أيقونات `3d-*.png` · 8 صور `public/images/3d` غير موجودة في `ICON_3D`
ولا في المراجع المباشرة · 8 صور `public/images/categories`.
**الإثبات:** صفر ذكر للاسم أو المسار في `src`+`scripts`+`electron`+`e2e`+الإعدادات، مع فحص القوالب الديناميكية نفسها.
**تُرك:** `public/flags/*` (يُحلّ من عملة قاعدة البيانات) · `public/images/3d/*` المذكورة في `ICON_3D` + 4 مراجع مباشرة.

### B75 — اعتماديات (4)
`clsx` · `tailwind-merge` · `dotenv` · `puppeteer-core` — صفر إشارة في الكود/السكربتات/الإعدادات → `npm uninstall` (−24 حزمة).
**تُرك:** `tailwindcss`/`@tailwindcss/postcss` (postcss + `@import 'tailwindcss'`) · `drizzle-kit` (CLI + `drizzle.config.json`) ·
`electron-builder` (`dist:win`) · `@types/*` (يستهلكها tsc) · `7zip-bin`/`app-builder-bin` (اعتماديات بناء غير مباشرة).

### B76 — ملفات تصميم ميتة (4)
`design/primitives/AutoFitText.tsx` · `design/primitives/Display.tsx` (الكتالوج يشير إلى `ui/Display.tsx`، مسار مختلف) ·
`design/stats-palette.ts` (`STAT_COLORS` بلا مستهلك) · `design/system/scale.ts` (خرج مولّد بلا مستهلك).
**تُرك:** `design/primitives/Tooltip.tsx` و`design/table/{columns,cellRenderers}` — مسجّلة `implementationPath` في
`src/design/registry.ts` (كتالوج يقرأه الحارس).

### B77 — `FormulaCalculatorView` (مكوّن مهجور)
289 سطرًا + `design/fcv-palette.ts` + `.fcv-auto-1` + `--fcv-slate-800` + بلوك `formula-calculator` في
`config/component-registry.ts` (قسم غير موجود في `sections.ts`) + اسم الملف من استثناءات `template-check.cjs`.
`centralization-guard`: `findings=0` ويسجّل «file cleared» (سلوك متوقع للـbaseline).

## ٤) تُرك عمدًا — غير محسوم (26 ملف TS + مولّد + 8 سكربتات = 35 عنصرًا)

| الملف/المجموعة | العدد | لماذا لم يُحذف | يحتاج |
|---|---|---|---|
| `src/sections/*/components.ts` | 20 | `centralization-guard` **يقرأها بالمسار** (قاعدة C4) — حذفها يعطّل بوابة المعرّفات | لا |
| `src/design/registry.ts` | 1 | نفس الحارس يقرأ منه `DESIGN_COMPONENT_IDS`/`COMPONENT_REGISTRY` نصيًا | لا |
| `src/registry/registry.json` | 1 | يقرأه الحارس + `finalization-audit.cjs` | لا |
| `design/primitives/Tooltip.tsx` · `design/table/{columns,cellRenderers}` | 3 | `implementationPath` في الكتالوج؛ حذفها يترك كتالوجًا يشير لملفات غير موجودة | **قرار معماري** (تحديث الكتالوج مع الحذف) |
| `src/lib/rbac.ts` | 1 | تعليقه: «أدوات للتفعيل بعد اعتماد المالك» — سقالة مقصودة، صفر مستهلك | **قرار منتج** |
| `src/lib/pricing.ts` | 1 | «مرجع محاسبي مركزي للهامش» — صفر مستهلك (المعادلات مكرّرة في `pricing-totals`/`*.math`) | **قرار** (توحيد أم حذف) |
| `scripts/gen_registry.py` | 1 | مولّد `component-registry.ts` — **خرجُه تالف** (يكسر تعليقات عربية ويصفّر `uses` في `templates.ts`) | **قرار** (إصلاح أو حذف المولّد) |
| `scripts/acct-*.mts` | 8 | سكربتات فحص محاسبي يدوية بلا أي مرجع آلي (لا `package.json` ولا docs) | **قرار** (أداة QA يدوية؟) |

## ٥) نتيجة مهمة: `dupes:guard` فاشل **قبل** هذا العمل

```
[dupes-guard] files=863 groups=95 new=8 ... ✖ 8 مجموعات جديدة مع SectionsDirectory.tsx
```
`scripts/tests/duplicates-baseline.json` لا يحتوي أي إشارة إلى `SectionsDirectory.tsx`، والملف أُضيف في **B61** —
يعني الفشل قائم منذ B61 ولم يُلاحظ لأن الفحص **ليس داخل `lint`**. لا علاقة له بحذف B74–B77 (كلها ملفات بلا مجموعات
ازدواج في الـbaseline). الحل: إما استخراج الهيكل المشترك بين لوحات مركز التحكم أو تسجيل المجموعات في الـbaseline —
**قرار معماري، لم يُنفَّذ**.

## ٦) مقاييس للمراجعة (لا حذف آلي)

- **545 رمزًا مُصدَّرًا** في 213 ملفًا بلا استيراد خارجي (حد أعلى تقديري: كثير منها يُستخدم داخل ملفه أو كنوع API).
  الحذف الآلي هنا خطر — يحتاج مراجعة ملف-بملف.
- **`!important`: 5,021** · تصريحات ميتة: **0** · تعارض `--ds-*` حقيقي: **0** · تكرار صافٍ: **0**.

## ٧) البوابات بعد كل مجموعة

`tsc` 0 · `lint` ✓ (11 بوابة) · `css:check` ✓ · `css:system:check` ✓ · `ds:check` ✓ · `colors:check` ✓ ·
`palette:check` ✓ · `palette:usage:check` ✓ · `control:check` ✓ · `verify` 29/29 · `test:domain` 34/34 ·
`next build --webpack` ✓ · المسارات الأساسية 200/307 متوقعة (صفحة الرئيسية · الأقسام الثلاثة · POS · التحكم · المخازن · المعمل · نظام التصميم · الدخول).

## ٨) الحماية

صفر لمس على `app_db`/PostgreSQL 5432/55432 · صفر تعديل على `prisma`/`drizzle` schema أو migrations ·
المنفذ 3000 لم يُوقف ولم يُعاد تشغيله · `main` عند `5f7b65e` بلا دفع ولا دمج.

---

# الجولة النهائية (B79–B82) — إغلاق النقاط المتبقية

## B79 — `dupes:guard`: السبب الجذري والحل

**الاكتشاف:** الـ8 مجموعات الجديدة ليست استنساخًا. البصمات المشتركة كلها `cc-card` · `cc-row` · `cc-chip` ·
`cc-note` … وهي **مكوّنات مركز التحكم القانونية** المعرَّفة في `src/design/styles/13-control-system.css`
(162 صنفًا). البصمة في `duplicates-baseline.json` كانت تحتوي **36 مجموعة من نفس النوع** أصلًا — يعني الفحص
كان يقبل هذه العائلة يدويًا عبر الـbaseline، ولما اتضاف `SectionsDirectory.tsx` في B61 ظهرت أزواج جديدة.

**الحل (في المصدر، لا في الـbaseline):** الحارس بيستبعد الآن أي صنف معرَّف في طبقة `13-control-system.css`،
بنفس منطق استبعاده الموجود أصلًا لمجلدي `design/blocks` و`design/primitives` — استبعاد **طبقة تصميم**،
مش استثناء ملف بعينه. لم يُعدَّل `duplicates-baseline.json` نهائيًا.

| قبل | بعد |
|---|---|
| new=8 · grown=0 | **new=0 · grown=0** · shrunk=6 · removed=40 |
| 59 مجموعة تكرار حقيقي غير `cc-*` | **59 كما هي** (لم يُخفَ شيء) |

## B80 — `gen_registry.py`

- **سبب «التعليق العربي المشوّه»:** بايتان `U+FFFD` كانا داخل النص الحرفي في السكربت نفسه
  (`ومعولاه` بدل `ومعمول له`) — يُطبعان في الكتالوج. أُصلحا بايتيًا.
- **سبب «تصفير `uses`»:** `imports_of()` بيتتبّع `src/components/ui` فقط؛ بعد ترحيل الواجهات لـ
  `src/design/primitives` صار عدد المكوّنات المكتشَفة **صفر**، فالمرحلة 7 كانت تكتب `uses: []`.
- **التحصين:** الافتراضي dry-run · `--write` مطلوب · خروج بكود 2 لو صفر مكوّنات · رفض تصفير أي قائمة
  `uses` غير فارغة. المولّد **مجمَّد** ومبرَّر في رأسه، ولم يُشغَّل على ملفات المشروع.

## B81 — حسم الملفات غير المحسومة

| الملف | القرار | الدليل |
|---|---|---|
| `design/primitives/Tooltip.tsx` | **حُذف** | صفر مستهلك + معرّف `tooltip` غير مذكور في أي manifest → اتشال من `DESIGN_COMPONENT_IDS` و`COMPONENT_REGISTRY` |
| `lib/pricing.ts` | **باقٍ (حيّ)** | `scripts/tests/domain-golden.mjs` يقرأه بالمسار ويحوّله ويختبره — الحذف كان هيكسر `test:domain` (اتأكد تجريبيًا وأُعيد) |
| `design/table/{columns,cellRenderers}` | باقٍ | معرّف `text-cell` مذكور في manifests `academy` و`books`؛ هما تطبيقه المرجعي |
| `lib/rbac.ts` | باقٍ | سقالة موثّقة («للتفعيل بعد اعتماد المالك»)، صفر مستهلك اليوم |
| 20 × `sections/*/components.ts` + `design/registry.ts` + `registry/registry.json` | باقٍ | `centralization-guard` يقرأها **بالمسار** (قواعد C3/C4) |
| 8 × `scripts/acct-*.mts` | باقٍ | أدوات تشخيص يدوية ضد dev DB — غير مرتبطة بمسار آلي، لكنها تعمل |

## B82 — الرموز المُصدَّرة

**المنهج:** برنامج TypeScript كامل (945 ملفًا) + عدّ كل ورود للاسم في `src` + `scripts` + `e2e` + `electron` +
`src/registry` + `docs`. الرمز مرشّح فقط لو اسمه ورد **مرة واحدة** في المشروع كله (تعريفه).

| المقياس | العدد |
|---|---|
| رموز بلا أي ورود آخر | 47 |
| **حُذفت** | **18** (policy 4 · costEngine/CostTable… مُستبعدة · Badge 1 · schema 1 · blocks 2 · quality 2 · table 1 · lib 5 · config 2) |
| بقيت بدليل | **29** |

**سبب استبعاد 26 رمزًا في `components/formula`:** حذفها يترك `--bravo-cost-*` و`--bravo-vbox-*`
(59 إشارة في `05-motion` · `07-components` · `09-parts`) **بلا تعريف** — أنذر بها `css-integrity` فورًا.
حذفها الصحيح = حذف كتلة CSS كاملة، وهي مسألة طبقة تصميم تحتاج قرارًا منفصلًا (وليس حذف كود ميت آمن).

## الميزانية النهائية

| المقياس | قبل الجولة | بعد |
|---|---|---|
| ملفات TS/TSX | 946 | **945** |
| رموز مُصدَّرة ميتة | 47 مرشحًا | **29 موثّقة** |
| مجموعات `dupes:guard` الجديدة | 8 | **0** |
| توكنات ميتة | 0 | **0** |
| تصريحات CSS ميتة | 0 | **0** |
| تعارضات `--ds-*` حقيقية | 0 | **0** |
| ملفات متطابقة المحتوى | 9 مجموعات | **9 (مسارات Next — تكرار هيكلي لازم)** |
