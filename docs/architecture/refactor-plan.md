# خطة إعادة الهيكلة — BRAVO CENTRAL DESIGN SYSTEM

مرجع التدقيق بالأرقام: [`color-audit.md`](./color-audit.md)

## حالة المراحل

| المرحلة | الحالة | الالتزام |
|---|---|---|
| ١ — توحيد نظام الأقسام (لون واحد لكل قسم) | ✅ منفّذة | B55 |
| ٢ — توحيد مصادر الألوان (مولّد واحد من `--p-*`) | ⏳ التالية | — |
| ٣ — تنظيف التدرّجات (58 متبقية) | ⏳ | — |
| ٤ — حذف التوكنات الميتة (788) + ThemeStudio المكرر | ⏳ | — |
| ٥ — معالجة تعارضات `!important` (57) | ⏳ | — |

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
