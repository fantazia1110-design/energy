# خطة إعادة الهيكلة — BRAVO CENTRAL DESIGN SYSTEM

مرجع التدقيق بالأرقام: [`color-audit.md`](./color-audit.md)

## حالة المراحل

| المرحلة | الحالة | الالتزام |
|---|---|---|
| ١ — توحيد نظام الأقسام (لون واحد لكل قسم) | ✅ منفّذة | B55 |
| ٢ — توحيد مصادر الألوان (مولّد واحد من `--p-*`) | ✅ منفّذة | B56 |
| ٣ — تنظيف التدرّجات (58 متبقية) | ⏳ التالية | — |
| ٤ — حذف التوكنات الميتة (788) + ThemeStudio المكرر | ⏳ | — |
| ٥ — معالجة تعارضات `!important` (57) | ⏳ | — |

---

## المرحلة ٢ — توحيد مصادر الألوان (B56)

**الهدف:** `--p-*` مصدر وحيد؛ `palette.ts` مخرَج مولَّد لا نسخة مستقلة؛ صفر قيم HEX يدوية
خارج المصدر؛ فحص آلي يمنع رجوع النسخ.

### ما اتغيّر

| الملف | الحالة | التغيير |
|---|---|---|
| `scripts/palette-gen.mjs` | **جديد** | مولّد يقرأ كل توكنات `--p-*` من `01-tokens.css` ويكتب `palette.ts` (gen / check) |
| `scripts/colors-single-source.mjs` | **جديد** | حارس: يرفض أي لون يدوي في TS/TSX/CSS خارج المصدر + أي انحراف في `palette.ts` |
| `src/design/system/palette.ts` | مُولَّد | 1280 توكن مولّد من `--p-*`؛ كان 411 قيمة يدوية (نسخة مستقلة) |
| `src/design/styles/01-tokens.css` | معدّل | ٦ توكنات جديدة: `--p-080a10` `--p-10141f` `--p-171c2b` `--p-232a3a` `--p-a8b3c7` `--p-b47806` + ١٣ تعريف ظل بقى يقرأ من اللوحة |
| `src/design/styles/13-control-system.css` | معدّل | ٤٣ قيمة يدوية → `var(--p-*)` (١٦ لون مركز التحكم + color-mix)؛ حُذفت `--sc-a/-b/-c` الميتة |
| `src/design/system/control/sections.ts` | معدّل | لون الكورسات بقى `P['b47806']` بدل `#b47806` |
| `src/design/system/control/themes.ts` | معدّل | ١٠ قيم ثيمات → `P[…]` |
| `src/design/system/control/policy.ts` · `specs.ts` | معدّل | ١٢ قيمة افتراضية → `P[…]` |
| `package.json` | معدّل | `palette:gen` · `palette:check` · `colors:source` (مندرجة في `lint`) |
| `scripts/control-wiring-test.mjs` | معدّل | صار يترجم `palette.ts` مع `specs.ts` (الاختبار كان مكسورًا باستيراد `@/…` من `/tmp`) |

### ربط `SECTION_PALETTE.modules`

الوحدات الـ٢١ كانت بالفعل تقرأ `P[…]` (صفر قيم خام) — اتأكّد آليًا، فمفيش نسخة موازية فيها.

### الأرقام

| المقياس | قبل | بعد |
|---|---|---|
| قيم HEX في TS/TSX خارج `palette.ts` | 23 | **0** |
| قيم لون يدوية في CSS خارج تعريفات `--p-*` | 41 | **0** |
| الألوان الخام حسب `colors:check` | 1333 | **1283** |
| توكنات اللوحة | 1274 | 1280 (+6) |
| عدد نسخ اللوحة | 2 (CSS + TS يدوي) | **1** (CSS مولّد منه TS) |

### المقارنة البصرية (بعد التطبيع)

سكربت مقارنة يترجم كل `var(--p-*)` لقيمته ويوحّد صيغ `rgb()`/`hex`؛ الفرق بين HEAD والحالي:
- **+٦ توكنات** جديدة فقط.
- **−٣** متغيّرات ميتة (`--sc-a/-b/-c`، صفر مستهلك).
- تحويلات `hex → P[…]` بنفس القيمة حرفيًا.
⇒ **صفر تغيير بصري**.

### الاختبارات

`tsc` 0 · `eslint` ✓ · `design:guard:strict` 0 · `design:lint` ✓ · `css:check` ✓ ·
`css:system:check` ✓ · `colors:check` ✓ · `colors:source` ✓ · `palette:check` ✓ ·
`control:check` ✓ · `dupes:guard` ✓ · `pages:guard` ✓ · `verify` 29/29 ·
`test:domain` 34/34 · `next build --webpack` ✓ · الصفحات الأساسية 200.

### وظائف لم تُرحّل

- `themes.ts` لسه فيه `accentSecondary/accentDeep/secondary` كـ**أسماء** ثيمات (قيمها من اللوحة الآن)
  — إزالة أسماء الدرجات نفسها مع ThemeStudio في المرحلة ٤.
- `--mot-*` / `--pwz-*` / `--ftq-*` / `--lsc-*`: أسماء مستعارة على `--p-*` بالفعل (صفر قيم خام)،
  دمجها/إزالتها في المرحلة ٤ بعد ترحيل المستهلكين.
- التدرّجات (58) وتعارضات `!important` (57): المرحلتان ٣ و٥.

---

## المرحلة ١ — توحيد نظام الأقسام (B55)

**الهدف:** لون أساسي واحد لكل قسم، وإلغاء درجات accent/bright/deep/alt المتكرّرة،
مع الحفاظ على محرّر الألوان ومركز التحكم كما هما.

### ما اتغيّر

| الملف | التغيير |
|---|---|
| `src/design/system/control/types.ts` | `SectionTheme` بقى `accent` واحد — اتشال `accentBright` / `accentDeep` / `accentAlt` |
| `src/design/system/control/sections.ts` | ٢٠ إدخالًا (١٧ قسم + ٣ عوالم) من ٤ ألوان → لون واحد؛ **٦٠ قيمة يدوية اتشالت**؛ ٧٨ من ٨٠ قيمة hex بقت مراجع `P['…']` من اللوحة |
| `src/design/control/ThemeStudio.tsx` | النقطة الواحدة بدل ٤ نقاط (بطاقات + جدول مرجعي)؛ اتشالت المتغيّرات `--sec-bright/-deep/-alt/-bg` |
| `src/design/styles/13-control-system.css` | ٤ استخدامات لـ`--sec-bright` بقت `--sec-accent` (نفس لون القسم) |
| `src/design/sections-palette.ts` | كل قسم = `color` + `colorLight` بس — اتشالوا `colorBgFrom/colorShade/colorSolid/colorOn/colorOnHead` و`fallback.solid/on/onHead` (**١٨ قيمة**) |
| `src/config/sections.ts` | `SectionDef` بقى بلا الخمس حقول الميتة؛ **١٥ سطر ربط** اتشالوا؛ `FALLBACK_SECTION_SOLID` المحذوف بلا مستهلك اتشال |

### ربط بالمصدر المركزي

`WORLD_SECTIONS.detergents` كان `#0284c7` و`perfumes` كان `#c2831a` — **مختلفين عن لون
القسم الحقيقي** (`#2563eb` و`#d97706`). اتوحّدوا على لون القسم المركزي من اللوحة،
فبقى لنفس القسم لون واحد في كل مكان (لوحة القيادة + الشريط + الهيدر).

### الأرقام بعد المرحلة

| المقياس | قبل | بعد |
|---|---|---|
| قيم hex داخل `control/sections.ts` | 80 | **1** (`#b47806` كورسات — لسه مش في اللوحة، هيتحوّل في المرحلة ٢) |
| حقول ألوان مكرّرة في `SectionDef` | 7 | **2** (`color` + `colorLight`) |
| قيم hex في TS/TSX خارج `palette.ts` | ~82 | **23** (10 `themes.ts` + 6 `policy.ts` + 6 `specs.ts` + 1 `sections.ts`) |
| نِقاط ألوان في بطاقة القسم (ThemeStudio) | 4 | **1** |

### الاختبارات (كلها ناجحة)

`tsc --noEmit` 0 · `eslint` ✓ · `design:guard:strict` 0 · `design:lint` ✓ ·
`css:check` ✓ (0 تعارض · 5,036 `!important`) · `css:system:check` ✓ (14 طبقة) ·
`colors:check` ✓ · `control:check` ✓ · `dupes:guard` ✓ · `pages:guard` ✓ ·
`verify` 29/29 · `test:domain` 34/34 · `next build --webpack` ✓ ·
المسارات: `/` · `/detergents` · `/cosmetics` · `/perfumes` · ٨ شاشات داخل القسم · `/settings` · `/design-system` = 200.

### وظائف لم تُرحّل (بوعي، ومسجّلة للمراحل القادمة)

- `src/design/system/control/themes.ts` (قوالب ثيم فيها `accentSecondary/accentDeep/secondary`) و`policy.ts`:
  دي «ثيمات» مركز التحكم العامة، مش ألوان أقسام. إزالتها في المرحلة ٤ مع ThemeStudio بعد نقل أي وظيفة ضرورية.
- `SECTION_PALETTE.modules` (٢١ وحدة × main/light/soft): تترابط مع `--p-*` في المرحلة ٢.
- الألوان المارّة كـprops للمكوّنات (`color`/`colorLight` في `PageHeader`) تفضل زي ما هي — مصدرها المركزي اتوحّد بالفعل.
