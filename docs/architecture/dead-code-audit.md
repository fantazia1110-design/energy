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
