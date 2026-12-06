# QA-FINDINGS — الوكيل 4 (المراجعة والاختبار)

> تاريخ: 2026-11-19 · المساحة: `C:\Users\HOSSAM\.local\share\opencode\worktree\0f32c1\bravo-qa`
> الأساس: `70544fc` · الفحوص الساكنة كلها تعمل بلا `node_modules` (لا `build` ولا `lint`).
> الملفات المجمدة (ملك المستخدم) **لم تُلمس** — فقط أُبلّغ عنها هنا.

## ملخص غير مُرتب حسب الملف (مرتب بالخطورة)

| # | الخطأ | الملف / السطر | الخطورة | الإصلاح المقترح | وكيل آخر؟ |
|---|-------|---------------|---------|-----------------|-----------|
| 1 | استيراد وحدة غير موجودة في الـworktree: `@/config/category-filter` | `src/components/formula/SectionFilterGallery.tsx:13` | 🔴 عالي | تأكيد إدراج ملف المستخدم المجمد `src/config/category-filter.ts` في الدمج النهائي؛ وإلا يُحذف المكوّن أو يُعاد توجيهه | نعم — دمج نهائي/مستخدم |
| 2 | انحراف `design:guard` عند الدمج: عدد المسارات 248→249 وتغيّر `routeHash` بسبب صفحة المستخدم الجديدة `filter-designs/page.tsx` | `scripts/design-guard-baseline.json:2-3` (خارج ملكي) | 🔴 عالي | تحديث الحقلين `routes` و`routeHash` بعد الدمج عبر `BRAVO_DESIGN_GUARD_BASELINE` / `--update`، **لا حذف الصفحة ولا الحارس** | نعم — دمج نهائي |
| 3 | `toFixed` في العرض (3 مواضع، كلها ضمن خط أساس lint المعروف) | `BackupHistoryView.tsx:121`، `IntelligencePanel.tsx:110`، `src/lib/design-intelligence.ts:126` | 🔴 عالي | استبدال بـ`formatNumber` / `formatDisplayNumber` من `src/lib/display-format.ts` و`number-format.ts` | نعم — وكيل الإعدادات/التصميم |
| 4 | `setState` متزامن داخل `useEffect` (14 موقعًا، اثنان منهما خطأ lint معروف) | انظر الجدول أدناه | 🟠 متوسط | نقل التحديث إلى معالج/دالة محمّلة أو حمايته بـ`cancelled` + dependency صحيحة؛ أو تعطيل المقيد مع تبرير | نعم — أصحاب الوحدات |
| 5 | ٧ مجموعات دوال مكرّرة (نسخ/لصق) | انظر الجدول أدناه | 🟠 متوسط | استخراج إلى `src/lib` أو primitive مشترك | نعم — أصحاب الوحدات |
| 6 | دَين تناسق بصري على الشارات: `scale` على hover (30)، ظل بلون hardcoded (69)، مقاس ثابت px (68) | `src/app/globals.css`، `src/app/tables.css`، `src/design/motion.css`، `src/design/screens/*.css` | 🟠 متوسط | توحيد على `translateY` + `shineSweep`، واستبدال لون الظل بـ`var(--…)`، واستبدال المقاسات الثابتة بـ`min-*/clamp()` | نعم — وكيل التصميم |
| 7 | صفحة `/templates` بلا رابط داخلي ثابت (قد تكون مقصودة كمعرض قوالب) | `src/app/templates/page.tsx` | 🟡 منخفض | إما إضافة رابط من الإعدادات، أو توثيق أنها تُفتح مباشرة (موجودة في خط الأساس) | لا (قرار توثيقي) |
| 8 | ✏️ **أُصلح تلقائيًا**: خطأ تحليل في `reports-debug.mjs` (استعلامات بلا template literal + إغلاق اتصال قبلها) | `scripts/tests/reports-debug.mjs:13,16,18` | 🟡 منخفض — تم | أُضيفت backticks ونُقل `await c.end()` إلى النهاية؛ `node --check` ناجح | لا |

## تفاصيل المجموعة 4 — setState داخل useEffect

كلها مجمّدة في `render-safety-baseline.json` (السقاطة تمنع **الجديد** فقط). أرقام الأسطر من المصدر الحيّ:

| الملف | السطر |Setter| ملاحظة |
|-------|-------|------|--------|
| `src/components/formula/CostEntryTables.tsx` | 1138, 1157 | `setRows` | تحميل `localStorage` / seed — محمي جزئيًا |
| `src/components/formula/CostFinalTables.tsx` | 133 | `setSnaps` | مزامنة seed |
| `src/components/sections/views/AcademyLessonView.tsx` | 55 | `setCompleted` | تهيئة من props |
| `src/components/sections/views/FormulaVersionsView.tsx` | 72–73 | `setFormula`, `setSnapshots` | تحميل أولي |
| `src/components/settings/BackupHistoryView.tsx` | 293 | `setDeep` | تفكيك تفاصيل |
| `src/components/settings/DesignStudio.tsx` | 135 | `setComponentId` | **خطأ lint معروف #3** |
| `src/components/settings/SettingsView.tsx` | 418 | `setActiveSection` | **خطأ lint معروف #7** |
| `src/components/ui/ActionMenu.tsx` | 63 | `setVars` | ضبط متغيرات CSS |
| `src/design/primitives/field/MeasureField.tsx` | 57 | `setFromSettings` | مزامنة إعدادات |
| `src/design/primitives/field/UnitSelect.tsx` | 108, 127 | `setFromSettings`, `setVars` | مزامنة إعدادات |
| `src/design/primitives/overlay/Dialogs.tsx` | 34 | `setOpen` | فتح بعد mount |

> ملاحظة منهجية: الفاحص يتجاهل `setState` داخل callbacks (`then`، `setTimeout`، `load = async () =>`) لأنها ليست متزامنة في جسم الـeffect؛ لذلك انخفض العدد من 240 موضعًا إلى 14 موقعًا حقيقيًا.

## تفاصيل المجموعة 5 — الدوال المكرّرة

| الملفات | الدوال |
|---------|--------|
| `src/components/settings/CurrenciesManagerView.tsx:188,217` ↔ `UnitsManagerView.tsx:223,254` | `startDrag`, `up` |
| `src/components/sections/views/RawMaterialsView.tsx:185` ↔ `SuppliersView.tsx:83` | `downloadFile` |
| `src/components/formula/IngredientTemplate.tsx:11` ↔ `sections/views/FormulaFormView.tsx:45` | `hexToRgb` |
| `src/components/sections/views/DebtsCollectDetailView.tsx:64,77,103` ↔ `DebtsCollectView.tsx:80,93,172` | `getStatusBadge`, `getInvoiceStatusBadge`, `handleRecordPayment` |

## أمثلة محددة من المجموعة 6 (لوكيل التصميم)

- `src/app/globals.css:1429` — `.currency-badge:hover` → `transform: scale(1.05)` (المعتمد: `translateY(-2px)` فقط).
- `src/app/globals.css:6126` — `.rm-qty-chip:hover` → `scale(1.08)`.
- `src/design/motion.css:1115` — `.bravo-fl-import-badge:hover` → `scale(1.09) rotate(-4deg)`.
- `src/design/motion.css:1520,1524` — `.bravo-fm-count-badge` ظل `rgba(124,58,237,…)` ثابت بدل متغير لون القسم.
- `src/app/globals.css:17986` — `.sidebar-section-badge svg` مقاسات `20px` ثابتة.

> هذه ليست أخطاءً جديدة؛ أُدرجت في خط أساس `design-consistency-baseline.json` حتى يمنع الحارس أي انحراف **إضافي** أثناء الدمج.

## ما أُصلح تلقائيًا داخل نطاقي (`scripts/tests/**` فقط)

1. `reports-debug.mjs` — إصلاح خطأ التحليل وإغلاق الاتصال (يُزيل أحد الأخطاء الثمانية في خط أساس lint).
2. إضافة ٥ حراس جديدين + لوحة تشغيل موحّدة + ٥ ملفات خط أساس (قابلة للتقلّص فقط).
3. لم يُلمس أي ملف خارج `scripts/tests/**` — لا `src/**` ولا `scripts/design-guard-baseline.json`.

## الفحوص التي أُضيفت / حُسّنت

| السكربط | يغطي |
|---------|-------|
| `module-integrity.cjs` | استيرادات/تصديرات مكسورة (مسارات `@/` والنسبية)، أسماء default/named، re-export |
| `render-safety.cjs` | `toFixed` في العرض، `setState` داخل effect، أزرار بلا handlers |
| `design-consistency.cjs` | blur/scale على الشارات، ألوان ظل hardcoded، مقاسات px ثابتة |
| `route-coverage.cjs` | صفحات ميتة، روابط مكسورة، تعارض مسارات (مع احترام `(group)` و`[id]`) |
| `duplicate-functions.cjs` | نسخ دوال متطابقة عبر ملفات (بصمة جسم الدالة) |
| `qa-audit.cjs` | لوحة تشغّل ١٢ فحصًا ساكنًا + `node --check` لـ`reports-debug.mjs` |

الحراس القديمة (`page-coverage`, `blocks-*`, `template-inventory`, `duplicates-guard`, `guard-design`) لم تُعدَّل؛ أُضيفت إلى اللوحة فقط.

## نتيجة التحقق (آخر تشغيل)

```
[qa-audit] total=12 failed=0
[qa-audit] نجاح: كل الفحوص الساكنة المُلزمة مرّت.
[design-guard] findings=0   (في هذا الـworktree؛ قبل دمج صفحة المستخدم)
[module-integrity] files=713 findings=0
[render-safety] findings=16 accepted=15 fresh=0 stale=0
[design-consistency] findings=167 accepted=143 fresh=0 stale=0
[route-coverage] pages=248 routes=248 links=184 findings=1 accepted=1
[duplicate-functions] findings=7 accepted=7
```

## توصيات المرحلة النهائية بعد الدمج

1. **أولًا** تأكيد وجود `src/config/category-filter.ts` و`src/design/screens/category-filter-gallery.css` وصور `public/images/category-filters/**` في الدمج؛ ثم تشغيل `node scripts/tests/module-integrity.cjs` — يجب أن يبقى `findings=0` (الاستثناء المؤجَّل في السكربط يختفي تلقائيًا).
2. تحديث `scripts/design-guard-baseline.json` للحقلي `routes` و`routeHash` بعد إضافة صفحة `filter-designs`، ثم `npm run design:guard:strict`. **لا تحذف الحارس ولا الصفحة.**
3. تشغيل `node scripts/tests/qa-audit.cjs` كبوابة قبل الإكمال — أي `✖` يعني انحرافًا جديدًا.
4. معالجة أخطاء lint الثمانية/السبعة المتبقية من أصحابها ( Settings ×2، `toFixed` ×3، `setState` ×2 بعد إصلاحي) ثم `npm run lint:scope` فقط للوحدات المعدّلة.
5. تشغيل `npm run design:visual:css` و`design:visual:control` بعد أي تعديل على الشارات — المقارنة البصرية تحتاج سيرفرًا، ولم تُشغّل هنا (لا `node_modules`).
