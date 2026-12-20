# المرحلة 1 · وحدة إعدادات الصفحات + `PageRenderer`

> الفرع `arena/2fbf034e-energy` · الوحدة تالية لوحدة الحالات المقبولة.
> الشرط الذي وضعه المالك: **Renderer صغير بلا عشرات الشروط والاستثناءات · الإعدادات واضحة ومصدرها واحد · الشاشات الخاصة تظل خاصة · لا صفحة مطلوبة للنشر تُحذف**.

## 1) الحصيلة

| البند | قبل | بعد |
|---|---|---|
| **هُوية الشاشة** (عنوان · وصف · أيقونة · مسار) | مكتوبة داخل كل شاشة في `<PageHeader>` | **`src/config/page-settings.ts` وحده** — `PAGE_SETTINGS` |
| **إطار الصفحة** | `<div className="p-4 md:p-6" dir="rtl">` مكرّر في كل شاشة | **`PageRenderer`** (سطر واحد من كل شاشة) |
| **شاشة مكرّرة الهُوية** | 7/7 تتشارك نفس القالب حرفيًا | 7 شاشات على Renderer، **32 مسارًا** من مصدر واحد |
| **`<PageHeader>` مباشرة** | 34 ملفًا · 35 موضعًا | **27 ملفًا · 28 موضعًا** (الشاشات المخصّصة + 17 شاشة خاصة) |
| **حارس يمنع الانحراف** | لا يوجد | **`npm run settings:guard`** (7 شاشة · 32 مسارًا · صفر انحراف) |
| **أغلفة Next.js** | 294 `page.tsx` | **294 كما هي** — لم تُمسّ |

**صافي الفرق:** 47 سطرًا مضافًا · 64 محذوفًا على الشاشات السبع (ترحيل بلا إعادة كتابة جسم أي شاشة).

## 2) الجرد وتصحيح أرقام المرحلة 0

الجرد الفعلي (بالملف والمسار، لا بالاسم):

- **294** `page.tsx` في `src/app` · **50** ملفًا في `src/sections/*/pages` — الأخيرة طبقة أغلفة أقسام خارج نطاق هذه الوحدة.
- الشاشات السبع (`AccountsTreeView` · `AgingView` · `LedgerView` · `TrialBalanceView` · `BalanceSheetView` · `IncomeStatementView` · `JournalView`) تبدأ كلها بالنمط ذاته حرفيًا:
  `<div className="p-4 md:p-6" dir="rtl">` + `<PageHeader icon title subtitle actions>` — **7/7 متطابقة** ⇒ إطار واحد قابل للاستخراج.
- **المسارات = 32 لا 33:** 4 أقسام (`''`, `/cosmetics`, `/detergents`, `/perfumes`) × 8 مسارات (`''`, `/accounts`, `/aging`, `/ledger`, `/trial-balance`, `/balance-sheet`, `/income-statement`, `/journal`)، وكلها متحقَّق من وجود غلافها.
- `AccountsTreeView` يخدم **مسارين** (الجذر + `/accounts`) ⇒ **7 شاشات / 32 مسارًا**.
- **تصحيحان على تقرير المرحلة 0:** (أ) «EmptyState كشاشة بمسار واحد» — لا وجود لمسار EmptyState؛ (ب) «33 مسارًا» — الواقع 32.

## 3) المصدر المركزي — `src/config/page-settings.ts` (93 سطرًا)

```ts
type PageId = 'accounts-tree' | 'aging' | 'ledger' | 'trial-balance' | 'balance-sheet' | 'income-statement' | 'journal';

interface PageSetting {
  readonly id: PageId;
  readonly title: string;
  readonly subtitle?: string;          // غيابه = الشاشة تبني وصفها من البيانات
  readonly icon: LucideIcon;
  readonly section: 'accounting';
  readonly paths: readonly string[];   // مشتقة من SECTION_ROOTS — لا تكرار يدوي
}
```

- `PAGE_SETTINGS` + `MANAGED_PAGE_PATHS` (32 مسارًا مشتقًا).
- **`subtitle` اختياري بقصد:** `BalanceSheetView` (`حتى ${day(asOf)}`) و`IncomeStatementView` (`من … إلى …`) وصفهما **بياناتي**، فمرّروه صريحًا. لم يُخترع وصف ثابت لهما (كان سيكسر المقارنة البصرية).
- `AgingView` حالة خاصة محفوظة بالنص: عرض العملاء = وصف الإعدادات، وعرض الموردين = وصف «تقديري» يُمرَّر صريحًا في نفس التعبير الشرطي السابق.

## 4) `PageRenderer` — 37 سطرًا، بلا شروط

```tsx
export default function PageRenderer({ page, actions, subtitle, children }) {
  const setting = PAGE_SETTINGS[page];
  const Icon = setting.icon;
  return (
    <div className="p-4 md:p-6" dir="rtl">
      <PageHeader icon={<Icon />} title={setting.title} subtitle={subtitle ?? setting.subtitle} actions={actions} />
      {children}
    </div>
  );
}
```

**يفعل:** الإطار + الهيدر + تمرير `children` و`actions`.
**لا يفعل:** لا حالات تحميل/خطأ/فراغ (تبقى `LoadingState` / `ErrorState` / `PanelMessage` كما أقرّت وحدة الحالات) · لا صلاحيات · لا `if` واحد · لا استثناء شاشة.

## 5) ما نُقل وكيف ثبت التكافؤ

| الشاشة | العنوان/الأيقونة | الوصف |
|---|---|---|
| `accounts-tree` | `شجرة الحسابات` · `ListTree` | `${count} حساب — ` + وصف الإعدادات = **نفس النص السابق** |
| `aging` | `أعمار الديون` · `Hourglass` | عميل ⇒ `undefined` فيرجع لوصف الإعدادات (نفس نص العميل) · مورد ⇒ نفس النص السابق حرفيًا |
| `ledger` | `دفتر الأستاذ` · `BookText` | من الإعدادات حرفيًا |
| `trial-balance` | `ميزان المراجعة` · `Scale` | من الإعدادات حرفيًا |
| `balance-sheet` | `الميزانية العمومية` · `Landmark` | `` `حتى ${day(asOf)}` `` يُمرَّر صريحًا |
| `income-statement` | `قائمة الدخل` · `TrendingUp` | `` `من ${day(from)} إلى ${day(to)}` `` صريحًا |
| `journal` | `القيود اليومية` · `BookOpen` | `${rows.length} قيد — ` + وصف الإعدادات = نفس النص السابق |

**مراجعة فروق الـdiff سطرًا بسطر:** المحذوف كله = 7 استيرادات `PageHeader` + 7 إطارات `div` + 7 وسوم `<PageHeader …>`. لا سطر منطق واحد حُذف.

**زاوية كلّفت إصلاحًا (مسجّلة):** `AccountsTreeView` فيه **حاويتان** بنفس الصنف `p-4 md:p-6` (شاشة «الوضع المحاسبي غير مفعّل» + الصفحة الحقيقية)، فوقع الترحيل الآلي أولًا على الحاوية الخطأ واقتطع فرع الوضع المبسط. اكتشفه `tsc`، فأُعيد الملف من محتوى HEAD ثم رُحّل الوسم الصحيح (الملاصق لـ`<PageHeader>`) و`tsc` نظيف. الدرس: الترحيل الآلي في هذه الشاشات يجب أن يُثبِّت المرساة على `<PageHeader>` لا على صنف الحاوية.

**حماية سلوك:** تنبيه `savedMsg` في `JournalView` بقي **أول children** داخل `PageRenderer` بنفس الترتيب والنص والصنف.

## 6) البوابات (بعد الترحيل)

| البوابة | النتيجة |
|---|---|
| `npx tsc --noEmit` | **0** |
| `npx eslint` (views + shell + config) | **0** |
| `npm run lint` | **0** |
| `npm run design:guard` | ✓ 909 ملفًا |
| `npm run centralization:guard` | findings = **0** |
| `npm run dupes:guard` | ✓ جديد 0 · متضخم 0 |
| `npm run css:guard` | ✓ 0 كسر · 0 تعارض |
| **`npm run settings:guard`** (جديد) | ✓ 7 شاشة · 32 مسارًا · صفر انحراف |
| `next build` (`NEXT_DIST_DIR=.next-verify`) | **0** · Compiled successfully |
| **مقارنة المسارات** | **392/392 متطابق · 0 مختلف** |
| **مقارنة الألوان/الأنماط (HTML)** | **167/167 متطابق · 0 مختلف** |
| **مقارنة markup** (3000 قبل × 3311 بعد، 7 مسارات) | **0 فرق** (الفروق الوحيدة بصمات أصول `_next`) |

`settings:guard` يفحص: اتساق `id`/الحقول · لا مسار مكرّر بين شاشتين · `MANAGED_PAGE_PATHS` = مجموع المسارات · وجود غلاف لكل مسار · شاشة واحدة لكل `PageId` · لا تمرير `title`/`icon` من الشاشة · لا استيراد `PageHeader` مع `PageRenderer` · لا `PageRenderer` خارج النطاق · كل غلاف يخدم شاشته الصحيحة. **اختبار سلبي مُنفَّذ:** حقن `title=` في `IncomeStatementView` ⇒ فشل الحارس، ثم أُزيل.

## 7) ما لم يُنقل، والدَّين المسجّل

| البند | القرار | السبب |
|---|---|---|
| **294 غلاف `page.tsx`** | **لم تُمسّ** | أغلفة توجيه لـNext.js مطلوبة لـ`STATIC_EXPORT`/Electron؛ لا تحتوي هُوية، ولا مصلحة من لمسها |
| **17 شاشة خاصة** | **لم تُمسّ** | سلوك/هيدر مخصّص (PosView · SettingsView · Customers… · ControlCenter) — لا إجبار على Renderer |
| **50 ملفًا في `src/sections/*/pages`** | **لم تُمسّ** | طبقة أغلفة أقسام، تُقيَّم مع توحيد منطق الأعمال (المرحلة 4) |
| **`PageHeader`** | **يبقى** | 27 ملفًا/28 موضعًا ما زالت تستخدمه شرعًا؛ حذفه يُبطل حارس التكافؤ |
| **`npm run pages:guard`** | **فاشل قبل الوحدة وبعدها** (10 نتائج) | 9 شاشات بلا قالب/وصفة مسجّلة + استثناء منتهٍ لـ`FormulaCalculatorView`. لا علاقة لها بهذه الوحدة؛ **لم يُوسَّع خط الأساس** كي لا يُعطَّل السقاطة. دين مسجّل يحتاج خطوة مستقلة |
| **Modal القيد اليدوي · `HeaderActionButton` في شجرة الحسابات** | **بقيت داخل الشاشة** | سلوك خاص بالشاشة، لا مكان له في «إعدادات الصفحة» |

**محدثات السجلات:** `src/registry/registry.json` — إدخال `PageRenderer` + تصحيح `usedIn` لـ`PageHeader` (18 → 27 ملفًا) · `package.json` — `settings:guard` · أدلة الوحدة في `docs/reports/architecture/phase-1/pages-evidence.json`.

## 8) الحالة النهائية والتالية

- **مصدر واحد مُثبت:** كل عنوان/وصف/أيقونة/مسار لأي شاشة من السبع يُعدَّل من `src/config/page-settings.ts` فقط، وأي انحراف يُفشل `settings:guard`.
- **Renderer صغير:** 37 سطرًا، صفر شروط، صفر استثناءات، ولا يعرف شيئًا عن الحالات أو الصلاحيات.
- **لا كسر نشر:** البناء ناجح، 392/392 مسارًا و167/167 صفحة متطابقة، وأغلفة Next.js الـ294 كما هي.

**التالية (بانتظار مراجعتك قبل المتابعة):** توحيد منطق الأعمال والحسابات (المرحلة 4) — مع بدء مستقل لإعادة بناء خط أساس `page-coverage` لإنهاء دين `pages:guard`.
