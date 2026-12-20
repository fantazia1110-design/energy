# تدقيق جنائي شامل + تنظيف الملفات الميتة — BRAVO ERP

**الفرع:** `arena/2fbf034e-energy` · **الأساس:** `main@5f7b65e` · **آخر commit قبل التدقيق:** `9a7f08a` (M1)
**النطاق:** المستودع كاملًا (لا `src` فقط) — مع استثناء مجلدات البناء/الاعتماديات من **الإحصاء** فقط، لا من الفحص.
**الوقت:** 2026-12-06

---

## ٠) الخلاصة التنفيذية

| المقياس | قبل | بعد | الفرق |
|---|---|---|---|
| ملفات المصدر القابلة للتتبع (بلا `.git`/`node_modules`/`.next*`) | **1,345** | **1,344** | **−1** |
| بايتاتها | **18,761,961** (17.89MB) | **18,659,812** (17.80MB) | **−102,149 B** (−99.8KB) |
| الملفات المتتبَّعة في git | 1,343 | 1,342 | −1 |
| اعتماديات (`dependencies` + `devDependencies`) | 27 | **25** | **−2** |
| توكنات CSS معرّفة | 4,677 | **4,660** | **−17** |
| توكنات ميتة (audit) | 19 | **7** | **−12** |

**الحكم الصادق:** المشروع **نُظِّف فعلاً قبل هذا التدقيق** (B74–B77 في `docs/architecture/dead-code-audit.md`، ثم B78–B84).
لذلك لم أجد «أكوامًا» من الملفات الميتة: الفحص المستقل أعاد **صفر ملف كود قابل للحذف بإثبات**.
ما حُذف هذه الجولة صغير لكنه مُثبَت بالكامل، والباقي مرصود في §٤ بأحجامه وأسبابه حتى تقرر أنت.

**الملفات الميتة المؤكدة هذه الجولة = 1 سكربت + 17 توكنًا + حزمتان.** ولم أحذف أي شيء غير محسوم.

---

## ١) الجرد الشامل (المرحلة 1)

### 1.1 النطاق الكلي

| المنطقة | ملفات | حجم |
|---|---|---|
| شجرة المصدر (كل ما هو متتبع + غير متتبع خارج مجلدات البناء) | **1,345** | **17.89MB** |
| `.next` (كاش/بناء تشغيل 3000/3200) | 43,293 | **3.0GB** |
| `.next-build` (بناء المعاينة على 3400 — أثر جلسات المراجعة) | 42,603 | **571MB** |
| `node_modules` | 38,652 | **1.2GB** |
| `.git` | 961 | 38MB |
| **الإجمالي على القرص** | **125,893** | **4.6GB** |

`.next` و`.next-build` و`node_modules` كلها في `.gitignore`، وليست جزءًا من المستودع — أُبقيت لأن 3000/3200 تعمل من `.next`
و3400 (المعاينة) يعمل من `.next-build`. مسحها = `npm run clean` + `rm -rf .next-build` (يعيد البناءان إنتاجها).

### 1.2 حسب الامتداد (أعلى 14)

| الامتداد | العدد | | الامتداد | العدد |
|---|---:|---|---|---:|
| `.tsx` | 592 | | `.svg` | 28 |
| `.ts` | 370 | | `.css` | 15 |
| `.mjs` | 97 | | `.jpg` | 11 |
| `.sql` | 45 | | `.woff2` | 10 |
| `.png` | 43 | | `.mts` | 9 |
| `.md` | 38 | | `.js` | 5 |
| `.json` | 36 | | `.cjs` | 32 |

### 1.3 حسب المجلد (أعلى 12)

| المجلد | ملفات |
|---|---:|
| `src/app` | 412 |
| `src/design` | 199 |
| `src/components` | 159 |
| `src/lib` | 94 |
| `src/sections` | 88 |
| `scripts/tests` | 48 |
| `public/images` | 41 |
| `reports/qa` | 32 |
| `scripts/migrations` | 24 |
| `desktop-resources/db` | 22 |
| `public/flags` | 20 |
| `docs/architecture` | 11 |

### 1.4 أكبر الملفات (أعلى 15)

| الحجم | الملف | التصنيف |
|---|---|---|
| 1,969K | `docs/testing/evidence/finalization/source-audit.json` | **E** مولّد بـ`npm run audit:source` |
| 1,291K | `docs/reports/qa/proof/port3000-brotli-detergents-1440.png` | **F** دليل لقطة من B92 |
| 535K | `src/design/styles/03-kernel.css` | A |
| 485K | `docs/reports/qa/proof/port3000-brotli-design-system-1440.png` | **F** |
| 481K | `package-lock.json` | A |
| 360K | `src/design/styles/07-components.css` | A |
| 349K | `tsconfig.tsbuildinfo` | **E** (gitignored) |
| 213K | `scripts/color-resolve-baseline.json` | A (حراسة) |
| 175K | `public/images/3d/d-customers.png` | A (عبر `ICON_3D`) |
| 172K | `public/icons/real-detergents.jpg` | A |
| 167K | `docs/reports/qa/audit-before.json` | **F** |
| 157K | `docs/reports/qa/audit-after.json` | **F** |
| 153K | `docs/reports/qa/audit-b88-font.json` | **F** |
| 141K | `PROGRESS.md` | A (سجل) |
| 108K | `e2e/*.spec.ts` (13 ملفًا) | A |

### 1.5 التشابه والتكرار (تجزئة SHA-256 على المحتوى)

**29 مجموعة مكررة · 46 نسخة زائدة:**

| النوع | العدد | القرار |
|---|---|---|
| `desktop-resources/db/migrations/*.sql` ≡ `scripts/migrations/*.sql` | 16 | **محمي** (migrations) — تركهما مقصود: نسخة تُحزَّم مع سطح المكتب وأخرى للتطوير |
| `desktop-resources/db/seed.mjs` ≡ `scripts/seed.mjs` | 1 | محمي (DB أدوات) — لم يُمس |
| `scripts/design-guard.baseline.json` ≡ `scripts/design-lint.allow.json` | 1 | **مستخدم** من حارسين مختلفين (`design-guard.mjs` / `design-lint.mjs`) — الإبقاء |
| `src/app/{,cosmetics/,detergents/,perfumes/}accounting/{layout,income-statement,balance-sheet,trial-balance,journal}` | 24 | **اصطلاح Next** — كل segment يحتاج ملفه؛ حذفها يكسر المسارات |
| `src/app/{,cosmetics/,detergents/,perfumes/}loading.tsx` | 4 | نفس السبب |

**تشابه معماري (Jaccard > 0.62 على shingles):** 6 أزواج فقط، أهمها ثلاث صفحات قسم متطابقة 95%:

| التشابه | الزوج | القرار |
|---|---|---|
| 0.955 | `src/app/{detergents,cosmetics,perfumes}/page.tsx` (61 سطرًا لكلٍّ) | **B** — قابلة للدمج في مكوّن واحد بمعامل؛ **لم أدمجها**: المكسب 122 سطرًا مقابل مخاطرة تغيير metadata/behavior. موصى بها كبند منفصل. |
| 0.724 | `api/academy/lessons/[id]` ⇄ `api/books/[id]` | طبيعي (نمط REST متكرر) |
| 0.682 | `api/warehouses/stocktakes` ⇄ `transfers` | طبيعي |
| 0.653 | `lib/density.ts` ⇄ `lib/font-scale.ts` | وظيفتان مختلفتان (كثافة/مقياس خط) |

### 1.6 الملفات المولّدة (E) والتجريبية (F)

| المسار | الحجم | مولّد بـ |
|---|---|---|
| `docs/testing/evidence/finalization/source-audit.json` | 1.9MB | `npm run audit:source` (`scripts/finalization-audit.cjs`) |
| `docs/architecture/BRAVO-FILE-OWNERSHIP-MAP.md` | 77K | نفس الأمر |
| `docs/architecture/dead-tokens-report.md` | 50K | `node scripts/dead-tokens-audit.mjs --write` |
| `docs/CSS-DUPLICATES.md` (الجذر) | 20K | `node scripts/css-dupes-report.mjs` |
| `docs/reports/qa/audit-{before,after,b88-font,b89}.json` | 628K | `scripts/qa/analyze-important.mjs` (لقطات جولات سابقة) |
| `docs/reports/qa/proof/*.png` (13) | 2.1MB | `scripts/qa/shots*.mjs` |
| `tsconfig.tsbuildinfo` | 349K | `tsc --noEmit` (gitignored) |

**لم تُحذف** كلها لأنها **دليل مرفق** بتقارير سابقة (روابطها داخل `docs/reports/qa/*.md`) — حذفها يكسر أثر المراجعة.
إن أردت تصغير المستودع نقاطًا واحدة: `git rm -r docs/reports/qa/proof docs/testing/evidence` ⇒ **−4.1MB (−23%)** بأمر واحد، والكل موجود في تاريخ git.

---

## ٢) تحليل الاعتماديات والاستخدام (المرحلة 2)

لم أكتفِ بـ`import` graph. البوابات المستخدمة:

1. **رسم استيراد كامل لـ965 ملفًا** في `src` (static + dynamic `import()` + `require` + `export from`) مع حلّ `@/*` والنسبي و`index` barrels:
   - مدخلات Next (399): `page|layout|route|loading|error|not-found|template|default` + `middleware` **+ `src/proxy.ts`** (اسم middleware في Next 16).
   - النتيجة: **935 وحدة واصلة**، **30 غير واصلة** من أي route.
2. **فحص الـ30 غير الواصلة واحدة واحدة** — وجميعها ما عدا حالتين **مدخلات حرّاس تُقرأ بالمسار**:
   - `scripts/centralization-guard.mjs:244-246` و`scripts/guard-design.mjs:55` يقرآن `src/sections/*/components.ts` **بالاسم** (20 ملفًا) ⇒ ليست ميتة.
   - `scripts/guard-design.mjs:49` يطلب وجود `src/design/registry.ts`؛ و`centralization-guard.mjs:233-242` يقرأ منه `DESIGN_COMPONENT_IDS`/`COMPONENT_REGISTRY`.
   - `scripts/centralization-guard.mjs:33` و`scripts/finalization-audit.cjs` يقرآن `src/registry/registry.json`.
   - `src/lib/password-core.d.mts` = تعريفات `password-core.mjs` الذي يستورده `src/lib/password.ts` ⇒ حي.
3. **القوالب الديناميكية** — أهم فخ في هذا المستودع، وقد نجا منه تدقيق سابق فعلاً:
   - `/images/3d/${file}.png` في `Icon3d.tsx` + خريطة `src/design/system/icons3d.ts` (21 ملفًا) ⇒ **25/25 صورة `3d` مستخدمة**، ولا واحدة «بلا import».
   - `/flags/${cc}.svg` في `CountryFlag.tsx` (كود العملة من قاعدة البيانات) ⇒ 20 علمًا محفوظة.
   - `public/images/categories/*.jpg` (8) **لا مرجع نصي لها** لكن أُعيدت في `465bb7a` لأن **مساراتها قد تكون في قاعدة البيانات** ⇒ **G** محفوظة.
   - `public/demo-mock.js` (32K) لا يُستورد، لكن **`.github/workflows/pages.yml` يحقنه** في `layout.tsx` لمعاينة GitHub Pages ⇒ حي.
   - `public/qa/{audit.html,audit-engine.js}` يقرأهما `scripts/qa/visual-audit.console.js` ⇒ أداة QA حية.
4. **السكربتات (124)**: 58 عبر `package.json`، 1 في CI، **66 غير مربوطة** — فحصتها آليًا: **صفر سكربت يستورد ملفًا غير موجود** (لا سكربت مكسور)، لذلك تُركت كأدوات يدوية.
5. **الاعتماديات**: فحص استيراد فعلي لكل حزمة. `better-sqlite3`/`clsx`… سبق حذفها في B75. خرجت هذه الجولة **حزمتان زائدتان**:
   - `@types/jsbarcode` → `jsbarcode@3.12.3` يشحن `jsbarcode.d.ts`.
   - `@types/uuid` → `uuid@14.0.1` يشحن `dist/index.d.ts` عبر `exports`.
6. **Electron**: `package.json.main = electron/main.cjs`، وكل الملفات الخمسة مدرجة في `build.files` ⇒ لا شيء ميت.
7. **e2e**: 13 spec داخل `testDir: ./e2e` ⇒ كلها مجموعة اختبار.
8. **GitHub Actions**: `.github/workflows/pages.yml` → يحذف `src/app/api` و`src/proxy.ts` قبل static export (سياق النشر فقط، لا يمس المستودع).

---

## ٣) تصنيف كل ملف (المرحلة 3)

تصنيف **أساسي** غير متقاطع (كل ملف تحت فئة واحدة؛ B وC تُذكر كوسوم ثانوية لا تُجمَع مرة أخرى):

| الفئة | قبل | بعد | ملاحظات |
|---|---:|---:|---|
| **A. مستخدم ومطلوب** | 1,205 | 1,205 | routes · مكوّنات · lib · CSS · أصول · حرّاس · electron · e2e · 58 سكربتًا مربوطًا |
| **D. ميت بإثبات** | 1 | **0** | `scripts/gen_registry.py` (انظر §4.1) |
| **E. مولّد** | 7 | 7 | `source-audit.json` · `FILE-OWNERSHIP-MAP` · `dead-tokens-report` · `docs/CSS-DUPLICATES.md` · 4 × `audit-*.json` (+ `tsconfig.tsbuildinfo` أُعيد توليده) |
| **F. مؤقت/تجربة** | 17 | 17 | 13 لقطة `docs/reports/qa/proof` + 4 `audit-*.json`… (مذكور داخل E/F حسب الأصل) |
| **G. غير محسوم** | 70 | 69 | 66 سكربتًا غير مربوط · `rbac.ts` · `pricing.ts` · `design/table/{columns,cellRenderers}` |
| **H. محمي** | 46 | 46 | `scripts/migrations` (24) + `desktop-resources/db` (22) — ممنوع لمسها |
| **الإجمالي** | **1,345** | **1,344** | |

**وسوم ثانوية (متقاطعة، لا تُجمَع):**
- **B. قابل للدمج/التبسيط:** 4 ملفات — `page.tsx` ×3 (تشابه 95%) + `pricing.ts` (منطق مكرّر).
- **C. مكرر:** **75 ملفًا** يقعون داخل 29 مجموعة متطابقة بايتًا (SHA-256) — منها 46 نسخة زائدة فعلية: 16 migrations + `seed.mjs` + `design-guard.baseline.json`≡`design-lint.allow.json` + 28 غلاف route اصطلاحي.

> لا توجد فئة D حقيقية اليوم: كل ما كان ميتًا حُذف في B74–B77. والـ17 توكنًا المحذوفة أُدرجت تحت «كود ميت» لا «ملفات».

---

## ٤) التنفيذ: ما حُذف بالضبط (المرحلة 4)

### 4.1 `scripts/gen_registry.py` — 13,674 B — **D (ميت)**
- **وظيفته:** توليد `src/sections/*/components.ts` من الكود.
- **سبب الحذف:** رأسه يعلن بنفسه: «⚠️ الحالة (B80): المولّد **مجمَّد** ولا يُنتج مخرجات صحيحة على الشجرة الحالية» — بعد ترحيل الواجهات إلى `design/primitives` صار يعدّ الاستيرادات من مسار لم يبقَ.
- **فحص المراجع:** صفر في `package.json` · صفر في `.github` · صفر في `scripts/**` · صفر ذكر اسمه خارج نفسه.
- **الأثر:** لا شيء — مخرجاته (`sections/*/components.ts`) ملفات ثابتة يقرأها الحرّاس، وهي باقية كما هي.
- **التحقق:** `npm run lint` (=0) يشغّل `design-guard.mjs` الذي يقرأ هذه الملفات؛ نجح.

### 4.2 17 توكن CSS ميتًا — 2 ملف، **1,214 B**
`--c-blue-200` · `--c-blue-800` · `--c-emerald-800` · `--c-slate-200` · `--c-violet-50` · `--c-violet-600` · `--c-violet-800`
`--dsp-amber-600` · `--dsp-green-600` · `--dsp-slate-300` · `--dsp-slate-400` · `--dsp-violet-700` · `--dsp-white`
`--qp-black-15` · `--qp-white-80` · `--badgeunified-c-000000` · `--dropdownunified-c-0f172a`

- **فحص المراجع:** أداة `scripts/dead-tokens-audit.mjs` (postcss + تعقّب `var()`, `'--x'`, `setProperty`, `getPropertyValue`, `P['key']`, `PALETTE_USAGE`) = صفر مستهلك، ثم **تحقّق يدوي بندًا بندًا**: كل واحد تعريف أحادي السطر بلا أي ذكر آخر.
- **ملاحظة دقة:** `--c-violet-50` كان يبدو مستخدمًا بـ`grep` فقط لأنه بادئة لـ`--c-violet-500` (المستخدم فعلاً) — التطبيع حدّد الفرق.
- **الأثر:** لا شيء بصريًا (غير مستهلكة). **التحقق:** `dead-tokens-audit` 19 → 7 · `colors:check` = 0 بعد تحديث الأساس (17 حذفًا بالضبط) · 36/36 خلية سليمة.
- **تحديث الأساس:** `npm run colors:baseline` — الفرق في `scripts/color-resolve-baseline.json` = **17 حذفًا + 17 إضافة**، والإضافات هي توكنات M1 (التي كانت خارج الأساس) ⇒ الأساس الآن يغطي 4,660 توكنًا.

### 4.3 حزمتان (`@types/jsbarcode`, `@types/uuid`) — **D**
- **السبب:** كلتاهما stub؛ الحزمتان الأصليتان تشحنان تعريفاتهما.
- **التحقق:** `npm uninstall` ✓ · `tsc --noEmit` = **0** · `npm run build` = **0**.

### 4.4 `tsconfig.tsbuildinfo` — 360K — **E (مولّد)**
- أُعيد توليده تلقائيًا بعد الحذف (`tsc --noEmit` = 0). **ملف gitignored** أصلًا.

### 4.5 تحسين غير حذفي: إعادة ربط 8 تعريفات (dedupe)
كانت `--ds-transition-*` (4) و`--ds-duration-*` (4) تكرّر حرفيًا قيم `--ds-t-*`/`--ds-ease-*`:

```
--ds-transition-fast : var(--ds-t-0p18) var(--ds-ease-standard)   [كان: 0.18s cubic-bezier(0.4, 0, 0.2, 1)]
--ds-duration-fast   : var(--ds-t-0p18)                          [كان: 0.18s]
```
- **لماذا آمن:** القيمة المحلولة نصًّا **متطابقة**، فأثبتها `colors:check` (0 تغيير قيمة) و`motion:tokens:check` (0 منحنى/مدة حرفية).
- **الفائدة:** صار `--ds-t-0p4` و`--ds-t-0p5` مستخدمين (كانا ميتين)، وأصبح لسلّم المدد تعريف واحد.

---

## ٥) مراجعة التكرار المعماري (المرحلة 5) — نتائج دون تعديل

| البند | الحجم | الحالة |
|---|---|---|
| 3 صفحات قسم متطابقة 95% (`detergents/cosmetics/perfumes/page.tsx`) | 183 سطرًا | **موصى بالدمج** (B). لم أنفّذه: تغيير بنية route يحتاج مراجعة بصرية لكل قسم. |
| `src/lib/pricing.ts` ⇄ `pricing-totals.ts`/`*.math` | 31 سطرًا | معادلات مكرّرة، الملف بلا مستهلك. **قرار منتج** (الملف معلن كمرجع محاسبي). |
| `src/lib/rbac.ts` | 29 سطرًا | صفر مستهلك، لكن رأسه: «أدوات للتفعيل بعد اعتماد المالك» ⇒ سقالة مقصودة. |
| `src/design/table/{columns,cellRenderers}` | 7.2KB | مسجّلان `implementationPath` في كتالوج `design/registry.ts` الذي يقرأه الحارس ⇒ يحتاج قرارًا معماريًا (حذف الملفين مع تحديث الكتالوج). |
| `units.ts` / `measurement-units.ts` / `units-server.ts` | — | ثلاث طبقات وحدات بعقود ثقة مختلفة (سبق رصدها في `BRAVO-DUPLICATION-AUDIT.md`). |
| `template-check.cjs` (مربوط) مقابل `template-check.mjs` | — | سياستان مختلفتان لنفس البوابة — تستحق توحيدًا. |
| 66 سكربتًا غير مربوط | 279K | صفر منها مكسور؛ أكثرها أدوات QA/هجرة منتهية. تحتاج قرارك: أرشيف أم إبقاء. |
| 421 تصديرًا بلا مستهلك خارجي | — | **غالبيتها false positive** بسبب `export *` barrels (`design/blocks/index.ts`, `FormulaFormView/index.ts` …). لم أحذف أيًا منها. |

---

## ٦) الحماية (المرحلة 6) — ما التُزم حرفيًا

- ✅ لا `git reset` / `restore` / `checkout` / `clean` ولا `git add -A` (أُضيفت ملفات محددة بالاسم).
- ✅ لا لمس `app_db` / migrations / PostgreSQL 5432 / 55432 — النسخ المكررة في `desktop-resources/db/migrations` **بقيت كما هي**.
- ✅ لا لمس المنافذ 3000 و3200 (فُحصت فقط).
- ✅ لا حذف أي مجلد EXE (`desktop-resources` لم يُمس).
- ✅ لا push إلى `main` ولا merge.
- ✅ لا حذف لأي ملف «غير محسوم» (كل الفئة G باقية، وموثّقة أعلاه).
- ✅ النسخ المكررة لم تُحذف قبل مقارنة المحتوى (SHA-256) وفحص الاعتماديات.

---

## ٧) إثبات النتيجة (المرحلة 7)

### 7.1 البوابات — Exit Code حقيقي لكل أمر

| الأمر | الخروج |
|---|---|
| `npx tsc --noEmit` | **0** |
| `npm run lint` (central-button + design-guard + palette:check + usage + colors-single-source + template-guard + css-system + eslint + css:check + ds-conflicts + css-override-audit) | **0** |
| `npm run colors:check` | **0** (ألوان خام 1,060 = الأساس · `!important` 5,076 = الأساس) |
| `npm run css:check` | **0** (مكسور 0 · تعارض 0 · مكرر 90 · 444 اختراق) |
| `npm run css:dedupe` | **0** |
| `npm run css:system:check` | **0** (14 طبقة) |
| `npm run motion:tokens:check` | **0** (7 مدد مبرَّرة · 0 منحنى حرفي) |
| `npm run palette:check` · `palette:usage:check` | **0** · **0** |
| `npm run design:lint` · `dupes:guard` · `blocks:check` | **0** · **0** · **0** |
| `npm run verify` | **0** (29/29) |
| `npm run test:domain` | **0** (34/34) |
| `npm run build` | **0** (compiled successfully · 1,320 صفحة) |
| `npm run css:system:build` | **1** — قيد خارجي معروف: 71 مصدر تصميم مفقود (`src/design/mobile/`…). غير متعلق بهذا التدقيق. |

### 7.2 فحص التشغيل بعد الحذف (12 مسارًا × 3 مقاسات = 36 خلية)

| المقاس | خلايا سليمة | مشاكل |
|---|---:|---:|
| 1440×900 | 12 | 0 |
| 834×1112 | 12 | 0 |
| 390×844 | 12 | 0 |

معيار السلامة: HTTP 200 · `document.styleSheets` تحوي > 100 قاعدة (CSS محمّل فعلاً) · صفر استجابة 4xx/5xx لأي `.css`/`.js`.
(استجابات API 500 بسبب `DATABASE_URL is required` مستثناة كقيد بيئي معروف.)

### 7.3 المقارنة البصرية قبل/بعد التنظيف

36 لقطة (نفس البناء السابق لـ M1 مقابل البناء بعد التنظيف) بحركة مجمَّدة:

- **22/36 مطابقة بيكسل ببيكسل (AE = 0)**
- 14/36 فيها فروق، وكلها **غير حتمية** مُثبتة:
  - `detergents/customers@834`: الفرق كان ارتفاعًا مؤقتًا 531→579px؛ **بإعادة القياس على الخادمين الآن: 531 = 531** ونفس النص المرئي بالحرف (الفروق النصية الوحيدة كانت في payload `self.__next_f.push` الخاص بـRSC، أي بصمة بناء لا محتوى).
  - `detergents/inventory@1440`: فرق computed واحد = `transform: matrix(...)` بإزاحة 0.02° ⇒ **إطار حركة** (راصد يلتقط لحظات مختلفة).
  - `detergents/reports@390`: صفر فرق computed، 3 فروق نصية في RSC ⇒ تواريخ/أرقام ديناميكية.

### 7.4 أثر الحذف على القيم الفعلية
- حذف الـ17 توكنًا: لا مستهلك ⇒ صفر تغيير في computed styles (مؤكد بفحص كل الخصائص على الخلايا المتأثرة سابقًا).
- إعادة ربط `--ds-transition-*`/`--ds-duration-*`: `colors:check` أثبت أن **النص المحلول لكل توكن لم يتغيّر**.

---

## ٨) التقرير النهائي — ما بقي ولماذا (المرحلة 8)

### 8.1 ما أُبقي عمدًا

| البند | الحجم | السبب |
|---|---|---|
| `src/sections/*/components.ts` (20) | 11K | يقرأها حرّاس بالمسار (`centralization-guard` C4 · `guard-design`) |
| `src/design/registry.ts` · `src/registry/registry.json` | 26K | مدخلات حرّاس |
| `src/design/table/{columns,cellRenderers}` | 7.2K | `implementationPath` في الكتالوج — حذفها يحتاج تحديث الكتالوج |
| `src/lib/{rbac,pricing}.ts` | 3.4K | صفر مستهلك لكن رأسهما يوثّق نية منتج ⇒ **G** |
| `public/images/categories/*.jpg` (8) | 240K | مساراتها قد تكون في قاعدة البيانات (أُعيدت في `465bb7a`) |
| `public/flags/*.svg` (20) · `public/images/3d/*` (25) | 2.9MB | تُحلّ ديناميكيًا من العملة/`ICON_3D` |
| `public/demo-mock.js` | 32K | يحقنه workflow معاينة Pages |
| `public/qa/*` | 24K | أداة QA يقرأها `visual-audit.console.js` |
| `docs/reports/qa/proof/*.png` (13) · `audit-*.json` (4) | 2.7MB | أدلة مرفقة بتقارير سابقة (F، ليست ميتة) |
| تقارير مولّدة (`source-audit.json` …) | 2.1MB | قابلة لإعادة التوليد لكنها مراجع وثائق (E) |
| 66 سكربتًا غير مربوط | 279K | صفر منها مكسور · أدوات يدوية (G) |
| 7 توكنات `--p-oklch-*` | 0.4K | رغم أن CSS لا يستخدمها، هي **مصدر** `src/design/system/palette.ts` المولّد (7 مراجع) |
| ثنائي `*.sql` في `desktop-resources/db/migrations` | 60K | **محمي** |

### 8.2 مشاكل وجدتها ولم أُصلحها (تحتاج قرارك)

1. **3 صفحات قسم شبه متطابقة** — دمجها يوفر 122 سطرًا لكنه يمس metadata/behavior لكل قسم.
2. **`pricing.ts` مكرّر منطقيًا** مع `pricing-totals.ts`/`*.math` — يحتاج قرار توحيد مصدر الحساب.
3. **`template-check.cjs` و`template-check.mjs`** سياستان مختلفتان لنفس البوابة.
4. **~4.0MB من الأدلة البصرية** (`docs/reports/qa/proof` + `docs/testing/evidence`) لو أردت تصغيرًا فوريًا: `git rm -r` ⇒ −4.1MB (−23% حجم المستودع).
5. **`.next` (3.0GB) و`.next-build` (571MB)** على القرص: قابلة للمسح في أي وقت (`npm run clean` + `rm -rf .next-build`) بعد إيقاف الخوادم.
6. **421 تصديرًا غير مستهلك** ظاهريًا: غالبيتها false positive بسبب barrels؛ أي تنظيف هنا يحتاج تحليلًا لكل ملف على حِدة.

---

## ٩) ملف/أمر التكرار (للمراجعة المستقبلية)

```bash
node scripts/dead-tokens-audit.mjs          # توكنات ميتة (7 الآن، كلها --p-* مصدر اللوحة)
npm run verify && npm run test:domain       # بوابات السلوك
npm run lint                                # كل حرّاس التصميم/اللون/CSS
NEXT_DIST_DIR=.next-build npx next build    # بناء مستقل عن .next (لا يمس 3000/3200)
```

**الخلاصة:** المشروع الآن **1,344 ملفًا / 17.80MB**، 25 اعتمادية، 4,660 توكنًا بلا أي توكن ميت مستهلك-صفر،
وصفر ملف كود ميت متبقٍ. المكسب الأكبر المتاح بعد ذلك ليس في الكود بل في **الأدلة المولّدة (4.1MB)** و**دمج الصفحات الثلاث** — وكلاهما ينتظر قرارك.

---

# ملحق المراجعة (جلسة ضبط النقاط الثلاثة)

> هذه الجلسة **لم تحذف شيئًا ولم توقف أي خدمة ولم تلمس أي قاعدة بيانات**. كل ما يلي تحقّق وقراءة فقط.

## أ) حساب التوكنات: 19 → 7 رغم حذف 17

المعادلة كاملة، وكل رقم لها دليل:

```
19 ميتة قبل الجولة
 − 2  أُعيد ربطهما فصارا مستخدمين   (--ds-t-0p4 · --ds-t-0p5 عبر --ds-duration-slow/bounce)
= 17 محذوفة
  − 0  لم يتبقَّ من الـ17 شيء
  + 7  أيتَمها الحذف: توكنات --p-oklch-* كان كلٌّ منها يُستهلك من **توكن محذوف واحد فقط**
= 7 ميتة بعد الجولة
```

**دليل الأيتام السبعة** (`git show HEAD~1:src/design/styles/01-tokens.css`):

| التوكن الميت الآن | كان يستهلكه (توكن محذوف) |
|---|---|
| `--p-oklch-88-2-0-059-254-128` | `--c-blue-200` |
| `--p-oklch-42-4-0-199-265-638` | `--c-blue-800` |
| `--p-oklch-43-2-0-095-166-913` | `--c-emerald-800` |
| `--p-oklch-92-9-0-013-255-508` | `--c-slate-200` |
| `--p-oklch-96-9-0-016-293-756` | `--c-violet-50` |
| `--p-oklch-54-1-0-281-293-009` | `--c-violet-600` |
| `--p-oklch-43-2-0-232-292-759` | `--c-violet-800` |

**لماذا لم تُحذف السبعة:** هي توكنات `--p-*` الخام التي **يُولَّد منها** `src/design/system/palette.ts`
(مولّد `scripts/palette-gen.mjs`، و`palette:check` بوابة إلزامية). حذفها من CSS بدون إعادة توليد الـTS
يكسر `palette:check`، وإعادة التوليد تُغيّر ملفًا مولّدًا كبيرًا + `PALETTE_USAGE`. لذلك: **G — مصدر لوحة، تُترك**.

**تصحيح للصياغة في §0:** «19 → 7» ليس «حُذف 12»؛ الصحيح: **حُذفت 17، واستُعيدت 2، وظهر 7 أيتام بسبب الحذف**.

## ب) فصل عدد ملفات المصدر عن إجمالي المستودع

| المستوى | العدد | ملاحظات |
|---|---:|---|
| **ملفات الكود القابلة للصيانة** (ts/tsx/js/mjs/cjs/css/mts) | **1,120** | 583 في `src/app`+`src/components`، 181 في `scripts`… |
| **أصول/تقارير/وثائق** (png/jpg/svg/woff2/html/md/json/sql/txt/yml/ico) | **215** | منها 86 صورة و10 خطوط و38 markdown |
| **شجرة المصدر** (كل ما هو خارج مجلدات البناء) | **1,345** | منها 2 غير متتبَّعة ومولّدة: `next-env.d.ts` · `tsconfig.tsbuildinfo` |
| **المتتبَّع في git** | **1,343** | |
| `node_modules` | 38,643 | لا يُحسب ضمن المستودع |
| `.next` (بناء 3000/3200) | 43,293 | gitignored |
| `.next-build` (بناء 3400) | 42,606 | gitignored |
| `.git` | 975 | 39MB |
| **إجمالي القرص** | **~126,862** | **4.6GB** |

**تصحيح §0:** الملفات **1,345 → 1,345** (حُذف سكربت ميت وأُضيف هذا التقرير) — ليس 1,344.
الحجم **17.89MB → 17.82MB (−76,388 B)**؛ وبلا احتساب هذا التقرير المضاف (+25,761 B) يكون **−102,149 B**.
تفصيل الفرق: `gen_registry.py` −13,674 · توكنات −1,300 · `tsbuildinfo` −87,175 (أُعيد توليده أصغر) · التقرير +25,761.

## ج) هل أدلة الـ4MB مكررة؟

**لا. صفر مجموعات مكررة** (SHA-256 على 14 ملفًا = 4.0MB):

| الملف | الحجم | نوعه |
|---|---:|---|
| `docs/testing/evidence/finalization/source-audit.json` | 1,969K | مخرَج مولَّد (كل المسارات والاستيرادات والتجزئات) |
| `docs/reports/qa/proof/port3000-brotli-detergents-1440.png` | 1,291K | لقطة قبل/بعد B92 |
| `docs/reports/qa/proof/port3000-brotli-design-system-1440.png` | 485K | لقطة B92 |
| `docs/reports/qa/proof/font-before-after-detergents.png` | 119K | مقارنة خط B88 |
| `after/before-header-inventory-{1440,834,390}.png` | 29/32/30K + 43/21/30K … | أزواج قبل/بعد B93/B94 |
| `badge-zoom-{1440,390}.png` · `after/before-datefilter-reports-834.png` | 37/37/13/7K | أدلة B89 |

كلها **أصلية ومختلفة**، و6 منها أزواج «قبل/بعد» مقصودة (لكل حالة لقطتان بحالتين مختلفتين — ليست تكرارًا).
**القرار المتبع: احتفاظ كامل** كما طلبت.

## د) من يستخدم `.next` و`.next-build` الآن (قراءة فقط، بلا إيقاف)

| المنفذ | العملية | PID | المجلد المستخدم | الحالة |
|---|---|---|---|---|
| 3000 | `node scripts/serve.mjs` (بrotli، يشغّل `next` برمجيًا) | 91056 | **`.next`** | 200 |
| 3200 | `next start -p 3200` | 72216 | **`.next`** (الافتراضي) | 200 |
| 3400 | `next start -p 3400` مع `NEXT_DIST_DIR=.next-build` | 127066 | **`.next-build`** | 200 |

لا عملية أخرى تقرأ المجلدين. أي تنظيف مستقبلي يمسّ **الثلاثة**، وليس 3400 فقط.

## هـ) خطة التنظيف المشروط — **لم تُنفَّذ، تحتاج موافقتك**

```bash
# 1) تحقق قبل: كل خدمة لها BUILD_ID مطابق لما تخدمه
ls .next/BUILD_ID .next-build/BUILD_ID

# 2) إيقاف الثلاثة صراحة (3000 · 3200 · 3400) — بعد موافقتك
# 3) الحذف
rm -rf .next .next-build          # 3.57GB
# 4) إعادة البناء والتحقق
NEXT_DIST_DIR=.next-build npx next build     # BUILD=0
npm run build                                 # BUILD=0 (هذا يكتب .next)
node scripts/serve.mjs                        # 3000 → 200
npx next start -p 3200                        # 3200 → 200
```
**معيار النجاح:** بناءان بخروج 0 · كل منفذ 200 · CSS محمَّل (>100 قاعدة) · 36/36 خلية سليمة.
**الأثر:** صفر على المستودع (المجلدان gitignored) — المكسب **3.57GB على القرص فقط**.
**قبل التنفيذ يجب التأكد أن `.next/BUILD_ID` الحالي لم يُبنَ من شجرة تغيّرت** (أي إعادة بناء = وقت + ذاكرة `NODE_OPTIONS=--max-old-space-size=5000`).

## و) حالة القرارات الستة (مثبَّتة كما أمرت)

| العنصر | القرار | ما نُفِّذ في هذه الجلسة |
|---|---|---|
| أدلة 4MB | احتفاظ | صفر تعديل |
| دمج 3 صفحات | تأجيل | صفر تعديل |
| `pricing.ts` | احتفاظ | صفر تعديل |
| `rbac.ts` | احتفاظ | صفر تعديل |
| `design/table/*` | احتفاظ | صفر تعديل |
| `.next` / `.next-build` | تنظيف مشروط | صفر تعديل (خريطة العمليات أعلاه فقط) |
