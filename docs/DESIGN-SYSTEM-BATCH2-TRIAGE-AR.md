# BRAVO — فرز تدقيق القبول Batch 2 (Triage)

> تقرير فرز فقط — بدون أي تعديل على التطبيق وبدون نشر.
> المصدر: `scripts/ui-acceptance-audit.mjs` على السيرفر المحلي `:3100` (قاعدة مزروعة، دخول demo ناجح).
> المخرجات: `~/workspace/your_files/bravo-acceptance-full/` (`report.json` مدمج ومُزال التكرار،
> `route-inventory-327.txt`، `smoke/` بلقطات، `home-detergents/`).

## ⚠️ التغطية الفعلية مقابل الجرد — اقرأ أولًا

المصفوفة الكاملة (327 مسار × 4 تركيبات = 1308 تحميل + حالات تاب/قائمة/مودال) **لم تكتمل**:
سيرفر التطوير (Turbopack) + Chromium على هذه البيئة يدخلان في اختناق ذاكرة/قرص
(iowait حتى ‎~84%‎، ذاكرة next-server حتى ‎~4.4GB‎) عند أي توازٍ ≥3، وكل محاولة
(full بتوازي 4 ثم 8، ثم smart بتوازي 12 ثم 6 ثم 3، لقطات defects ثم none) تباطأت
لدرجة أن chunk واحدًا (75 تحميلًا) لم ينتهِ في 12 دقيقة. أُوقف التدقيق الطويل بقرار
المنسّق وكُتب هذا الفرز بما اكتمل فعلًا. **لا تُقرأ الأرقام التالية كتغطية شاملة.**

| البند | العدد |
|---|---|
| مسارات مجرودة (inventory) | **327** (section=231، reports=21، settings=15، global=11، legacy=49، منها dynamic-id=66) |
| مسارات مدققة فعلًا بحالات مكتملة | **3** (`/detergents`، `/detergents/suppliers`، `/detergents/suppliers/new`) |
| حالات مدققة (مسار×viewport×mode×تاب/قائمة) | **22** (initial=12، tab=8، dropdown=2، modal=0) |
| تركيبات viewport×mode المغطاة في العيّنة | 4/4 (phone390×phone، phone390×desktop-phone، desktop1280×phone، desktop1280×desktop-phone) |
| أقسام مغطاة | detergents فقط — cosmetics/perfumes/global/settings/reports/legacy **غير مدققة** |
| عيوب خام في العيّنة | 305 |
| بعد إزالة الإيجابيات الكاذبة/المعروفة/الطفيفة | **99 حقيقيًا** (32%) — وكلها تقريبًا من جذر واحد (انظر §3) |
| حالات نظيفة تمامًا | 0/22 |

ملاحظات غير مدمجة في الأعداد (من سطور تقدّم تشغيلات أُوقفت قبل كتابة تقريرها،
لا تُعدّ دليلًا مكتملًا): `/detergents/suppliers/{id}/materials` ظهر فيها
`http-status` + `display-mode-mismatch` في phone/phone؛
`/detergents/purchases` تاب «أذون الاستلام» 50 عيبًا clipped/low-contrast؛
قائمة «الأعمدة» فيها overlap. تحتاج إعادة تأكيد عند استكمال التغطية.

اكتشاف مهم للتغطية القادمة: اكتشاف `{id}` التلقائي من روابط القوائم **فشل للـ66
مسارًا الديناميكي كلها** (skipped=66) لأن الصفوف ليست روابط `<a href>` مطابقة.
الحل المُثبت: تمرير `--id kind@section=<uuid>` من الـAPI (11 نوعًا × 3 أقسام = 33
معرّفًا جُلبت بنجاح من قاعدة البيانات المزروعة؛ عندها skipped=0 و1308 تحميلًا).

## 1) جداول التغطية (العيّنة المكتملة فقط)

### حسب القسم
| القسم | مسارات مدققة | حالات | عيوب خام | عيوب حقيقية |
|---|---|---|---|---|
| detergents | 3 | 22 | 305 | 99 |

### حسب viewport×mode
| viewport×mode | مسارات | حالات | عيوب خام | حقيقية |
|---|---|---|---|---|
| desktop1280×phone | 3 | 6 | 123 | 45 |
| desktop1280×desktop-phone | 3 | 6 | 131 | 45 |
| phone390×desktop-phone | 3 | 5 | 27 | 5 |
| phone390×phone | 3 | 5 | 24 | 4 |

ملاحظة: desktop1280 (بالوضعين) يولّد ‎~90%‎ من العيوب الحقيقية في العيّنة،
وphone390 شبه نظيف (9 حقيقية) — مشكلة الجذر الأول خاصة بعرض الجدول على الكمبيوتر.

### حسب نوع الحالة
| نوع الحالة | مسارات | حالات | عيوب خام | حقيقية |
|---|---|---|---|---|
| initial | 3 | 12 | 148 | 46 |
| tab | 1 | 8 | 71 | 7 |
| dropdown | 1 | 2 | 86 | 46 |

### حسب المجموعة والوحدة
| المجموعة | مسارات | حالات | عيوب خام | حقيقية |
|---|---|---|---|---|
| section | 3 | 22 | 305 | 99 |

| الوحدة | مسارات | حالات | عيوب خام | حقيقية |
|---|---|---|---|---|
| suppliers | 2 | 18 | 285 | 99 |
| (section-home) | 1 | 4 | 20 | 0 |

| القسم/الوحدة | مسارات | حالات | عيوب خام | حقيقية |
|---|---|---|---|---|
| detergents/suppliers | 2 | 18 | 285 | 99 |
| detergents/(section-home) | 1 | 4 | 20 | 0 |

## 2) العيوب الخام حسب النوع والتصنيف

| النوع | العدد |
|---|---|
| low-contrast | 131 |
| interactive-overlap | 85 |
| clipped-text | 64 |
| text-overlap | 11 |
| console-error | 8 |
| element-outside-viewport | 6 |

| التصنيف | العدد |
|---|---|
| REAL | 99 |
| FP: nav caret inside nav link (by design) | 62 |
| KNOWN: WCAG white-on-amber (original design) | 44 |
| minor: contrast 4.0-4.5 (near-threshold) | 36 |
| FP: bottom-nav over scroll content | 29 |
| FP?: scroll=2x client (scaled desktop-phone rendering artifact) | 16 |
| FP: external resource tunnel failure (sandbox network) | 8 |
| FP?: dark-on-white ratio=3.00 (ancestor opacity / mid-animation capture) | 7 |
| FP: scrollWidth/Height clipping artifact (<=6px, border/line-height) | 4 |

| النوع || التصنيف | العدد |
|---|---|
| interactive-overlap || FP: nav caret inside nav link (by design) | 62 |
| clipped-text || REAL | 44 |
| low-contrast || REAL | 44 |
| low-contrast || KNOWN: WCAG white-on-amber (original design) | 44 |
| low-contrast || minor: contrast 4.0-4.5 (near-threshold) | 36 |
| interactive-overlap || FP: bottom-nav over scroll content | 18 |
| clipped-text || FP?: scroll=2x client (scaled desktop-phone rendering artifact) | 16 |
| text-overlap || FP: bottom-nav over scroll content | 11 |
| console-error || FP: external resource tunnel failure (sandbox network) | 8 |
| low-contrast || FP?: dark-on-white ratio=3.00 (ancestor opacity / mid-animation capture) | 7 |
| element-outside-viewport || REAL | 6 |
| interactive-overlap || REAL | 5 |
| clipped-text || FP: scrollWidth/Height clipping artifact (<=6px, border/line-height) | 4 |

لا تحذيرات (warnings) في العيّنة. لا `white-on-white` صريح (ratio<1.15) ولا
`horizontal-overflow` ولا `dropdown-arrow-overlap` ولا صور مكسورة ولا
`redirected-to-login` ولا `blank-page` في الحالات الـ22.

## 3) الجذور الحقيقية (مُزالة التكرار حسب النوع/المحدد/البصمة)

| حقيقي | إجمالي | النوع | المحدد | بصمة | مسارات | وحدات | أقسام | مثال |
|---|---|---|---|---|---|---|---|---|
| 44 | 44 | clipped-text | `span.bravo-badge.rm-status-pill` |  | 1 | suppliers | detergents | /detergents/suppliers [desktop1280×phone/initial] span.bravo-badge.rm-status-pill "نشط" :: scrollW 92>clientW 51 scrollH 32>clientH 24 |
| 44 | 44 | low-contrast | `span.bravo-badge.rm-status-pill` | ratio~3.30 color=rgb(255, 255, 255) bg=rgb(22,163,74) | 1 | suppliers | detergents | /detergents/suppliers [desktop1280×phone/initial] span.bravo-badge.rm-status-pill "نشط" :: ratio 3.30 < 4.5 color=rgb(255, 255, 255) bg=rgb(22,163,74) |
| 2 | 2 | interactive-overlap | `tr.bravo-dt-row.transition-all.duration-[var(--ds-t-0p2)]` | overlaps button.group.grid.h-14 | 1 | suppliers | detergents | /detergents/suppliers [desktop1280×phone/dropdown:▦ الأعمدة] tr.bravo-dt-row.transition-all.duration-[var(--ds-t-0p2)] "🏭 SUP-DET-004 شركة الفجر الكيم |
| 2 | 2 | interactive-overlap | `input#fld-*.input` | overlaps button | 1 | suppliers | detergents | /detergents/suppliers/new [phone390×phone/initial] input#fld-suppliersform-2.input :: overlaps button "القائمة" by 40×46px (45% of smaller) |
| 1 | 1 | interactive-overlap | `button.group.grid.h-14` | overlaps input#fld-*.input | 1 | suppliers | detergents | /detergents/suppliers/new [phone390×desktop-phone/tab:التواصل والعنوان] button.group.grid.h-14 :: overlaps input#fld-suppliersform-6.input by 18×41px  |
| 1 | 1 | element-outside-viewport | `div.flex.flex-col.gap-3` | left=-34 right=223 vw=390 | 1 | suppliers | detergents | /detergents/suppliers/new [phone390×phone/tab:الصورة والرمز] div.flex.flex-col.gap-3 "رفع صورة المورد من الجهاز الصورة تظهر في قائمة وتفاصيل المورد (ح |
| 1 | 1 | element-outside-viewport | `label.btn-back.cursor-pointer` | left=-34 right=223 vw=390 | 1 | suppliers | detergents | /detergents/suppliers/new [phone390×phone/tab:الصورة والرمز] label.btn-back.cursor-pointer.supf-auto-5 "رفع صورة المورد من الجهاز" :: left=-34 right=2 |
| 1 | 1 | element-outside-viewport | `span.text-xs` | left=-34 right=223 vw=390 | 1 | suppliers | detergents | /detergents/suppliers/new [phone390×phone/tab:الصورة والرمز] span.text-xs.supf-auto-6 "الصورة تظهر في قائمة وتفاصيل المورد (حتى 5 ميجابايت)" :: left=- |
| 1 | 1 | element-outside-viewport | `div.flex.flex-col.gap-3` | left=-28 right=229 vw=390 | 1 | suppliers | detergents | /detergents/suppliers/new [phone390×desktop-phone/tab:الصورة والرمز] div.flex.flex-col.gap-3 "رفع صورة المورد من الجهاز الصورة تظهر في قائمة وتفاصيل ا |
| 1 | 1 | element-outside-viewport | `label.btn-back.cursor-pointer` | left=-28 right=229 vw=390 | 1 | suppliers | detergents | /detergents/suppliers/new [phone390×desktop-phone/tab:الصورة والرمز] label.btn-back.cursor-pointer.supf-auto-5 "رفع صورة المورد من الجهاز" :: left=-28 |
| 1 | 1 | element-outside-viewport | `span.text-xs` | left=-28 right=229 vw=390 | 1 | suppliers | detergents | /detergents/suppliers/new [phone390×desktop-phone/tab:الصورة والرمز] span.text-xs.supf-auto-6 "الصورة تظهر في قائمة وتفاصيل المورد (حتى 5 ميجابايت)" : |

قراءة الجذور:

1. **`span.bravo-badge.rm-status-pill` «نشط» — 88 من 99 (89%)**: نفس العنصر
   يولّد عيبين معًا في كل صف جدول على desktop: قصّ نص
   (`scrollW 92>clientW 51`، `scrollH 32>clientH 24`) وتباين
   (أبيض على أخضر `rgb(22,163,74)` بنسبة 3.30 < 4.5). 44 = 11 صفًا ×
   تركيبتا desktop × حالتا initial/dropdown. جذر مركزي واحد في مكوّن
   badge/pill (عرض/حشو ثابت لا يناسب النص + لون خلفية الحالة) — إصلاحه
   المركزي يمسح ‎~89%‎ من العيوب الحقيقية في العيّنة، ويُتوقع تكراره في كل
   جداول الحالات بكل الأقسام (غير مُثبت بعد لغياب التغطية).
2. **خروج عن الشاشة في تاب «الصورة والرمز»** (`/detergents/suppliers/new`،
   phone390 بالوضعين): حاوية رفع الصورة وزرّها ونصّها عند `left=-34/-28`
   — 6 عيوب لكنها جذر تخطيط واحد (3 عناصر متداخلة × وضعان). حقيقي ويُرى.
3. **overlap صف الجدول مع زر عائم** (`tr.bravo-dt-row` × `button.group.grid.h-14`،
   حالتا dropdown «الأعمدة» على desktop): يحتاج تحققًا بصريًا — قد يكون زرًا
   عائمًا فوق الجدول بتصميم مقصود لكنه يحجب صفًا عند فتح القائمة.
4. **input × زر «القائمة»** (3 عيوب phone): غالبًا bottom-nav فوق محتوى
   التمرير (نفس فئة الإيجابيات الكاذبة) لكنه لم يُصنّف آليًا لاختلاف المحدد —
   يُتحقق بصريًا قبل أي إصلاح؛ لا يُبنى عليه تعديل.

## 4) الإيجابيات الكاذبة والمعروفة (206 من 305)

| العدد | النوع | المحدد | بصمة | التصنيف | مسارات |
|---|---|---|---|---|---|
| 52 | interactive-overlap | `a.nav-item` | overlaps button.nav-caret | FP: nav caret inside nav link (by design) | 3 |
| 33 | low-contrast | `span` | ratio~3.19 color=rgb(255, 255, 255) bg=rgb(251,191 | KNOWN: WCAG white-on-amber (original design) | 1 |
| 12 | low-contrast | `p.sidebar-brand-subtitle` | ratio~4.37 color=rgba(255, 255, 255, 0.88) bg=rgb( | minor: contrast 4.0-4.5 (near-threshold) | 3 |
| 12 | low-contrast | `span` | ratio~4.04 color=rgb(255, 255, 255) bg=rgb(68,121, | minor: contrast 4.0-4.5 (near-threshold) | 3 |
| 12 | low-contrast | `p.form-card-head-sub.truncate` | ratio~4.22 color=rgba(255, 255, 255, 0.88) bg=rgb( | minor: contrast 4.0-4.5 (near-threshold) | 1 |
| 11 | low-contrast | `span` | ratio~2.54 color=rgb(255, 255, 255) bg=rgb(251,191 | KNOWN: WCAG white-on-amber (original design) | 1 |
| 11 | interactive-overlap | `a` | overlaps button.w-10.h-10.dsr-control | FP: bottom-nav over scroll content | 1 |
| 11 | text-overlap | `button.w-10.h-10.dsr-control` | overlaps span.bottom-nav-label | FP: bottom-nav over scroll content | 1 |
| 10 | interactive-overlap | `a.nav-item.active` | overlaps button.nav-caret.is-open.on-active | FP: nav caret inside nav link (by design) | 2 |
| 8 | console-error | `(none)` | Failed to load resource: net::ERR_TUNNEL_CONNECTIO | FP: external resource tunnel failure (sandbox network) | 3 |
| 7 | interactive-overlap | `input#fld-*.input` | overlaps a | FP: bottom-nav over scroll content | 1 |
| 6 | clipped-text | `button.active` |  | FP: scrollWidth/Height clipping artifact (<=6px, border/line-height); FP?: scroll=2x client (scaled desktop-phone rendering artifact) | 1 |
| 6 | clipped-text | `button` |  | FP: scrollWidth/Height clipping artifact (<=6px, border/line-height); FP?: scroll=2x client (scaled desktop-phone rendering artifact) | 1 |
| 6 | low-contrast | `div.dt-cell-value` | ratio~3.00 color=rgb(15, 23, 42) bg=rgb(251,250,25 | FP?: dark-on-white ratio=3.00 (ancestor opacity / mid-animation capture) | 1 |
| 6 | clipped-text | `a.btn-back` |  | FP?: scroll=2x client (scaled desktop-phone rendering artifact) | 1 |
| 2 | clipped-text | `label.btn-back.cursor-pointer` |  | FP?: scroll=2x client (scaled desktop-phone rendering artifact) | 1 |
| 1 | low-contrast | `span.money-number` | ratio~3.00 color=rgb(15, 23, 42) bg=rgb(251,250,25 | FP?: dark-on-white ratio=3.00 (ancestor opacity / mid-animation capture) | 1 |

- **nav caret داخل رابط التنقل (62)**: `a.nav-item` × `button.nav-caret`
  بتطابق 32×32 (100%) — زر الطيّ داخل الرابط بتصميم مقصود. يُستثنى في
  السكربت مستقبلًا (أو `data-audit-ignore`) بدل إصلاح الواجهة.
- **bottom-nav فوق محتوى التمرير (29)**: عناصر `dsr-control`/`bottom-nav-label`
  وروابط الشريط السفلي فوق حقول/محتوى عند موضع التمرير الحالي — سلوك شريط
  مثبّت طبيعي، لا تداخل تخطيط.
- **أبيض على كهرماني WCAG (44)**: أبيض على `rgb(251,191,36)` بنسب 3.19/2.54
  (زر «تعديل») — لون أصلي معروف؛ لا يُعاد تلوينه ضمن Batch 2 إلا بقرار تصميم.
- **تباين قريب من الحد 4.0–4.5 (36)**: `sidebar-brand-subtitle` ‏(4.37)،
  شارة القسم (4.04)، `form-card-head-sub` ‏(4.22) — طفيفة، تُجمع في دفعة
  توكنات واحدة إن قُرر رفعها، لا إصلاحات متفرقة.
- **أثر قصّ scrollWidth (20)**: فرق ≤6px (حدود/ارتفاع سطر، 4) أو
  `scroll=2×client` بالضبط (16، مثل `300>150`) — أثر قياس مع تحجيم
  desktop-phone، لا قصّ مرئي. يُرشّح في السكربت (تجاهل ≤6px وحالة الضعف).
- **داكن على أبيض بنسبة 3.00 بالضبط (7)**: `dt-cell-value` بلون
  `rgb(15,23,42)` على شبه أبيض — النسبة الحقيقية ‎~15‎؛ الرقم 3.00 يعني
  شفافية سلف (opacity) أثناء حركة دخول الصفوف لحظة الالتقاط. أثر توقيت.
- **console-error ‏ERR_TUNNEL (8)**: مورد خارجي فشل عبر شبكة البيئة
  المعزولة — ليس عيب تطبيق. لا أخطاء console حقيقية أخرى في العيّنة.

## 5) دفعات إصلاح مرتبة مقترحة (Batch 2 وما بعدها)

1. **دفعة A — مكوّن badge/pill المركزي**: عرض/حشو/ارتفاع يناسب النص دون
   قصّ + تباين ألوان الحالات (أخضر/أحمر/كهرماني...) من التوكنات المركزية
   مع الحفاظ على الهوية. معيار القبول: إعادة تدقيق `/detergents/suppliers`
   desktop بالوضعين = صفر clipped/low-contrast من هذا المحدد، ثم عيّنة
   جدول حالة من كل قسم.
2. **دفعة B — تخطيط تاب الصورة/الرفع على الهاتف**: منع الخروج يسارًا
   (`left<0`) في حاوية الرفع ونظائرها بنماذج الإضافة. قبول: phone390
   بالوضعين صفر element-outside-viewport في التاب.
3. **دفعة C — تنقية أداة التدقيق نفسها** (قبل أي تشغيل شامل): استثناء
   nav-caret وbottom-nav، ترشيح قصّ ≤6px وحالة scroll=2×client، انتظار
   انتهاء حركات الدخول قبل قياس التباين، وتجاهل ERR_TUNNEL. بدونها
   ‎~68%‎ من أي تقرير شامل ضجيج.
4. **دفعة D — تحقق بصري** لعنصرَي overlap المتبقيين (زر عائم فوق صف،
   input×«القائمة») بلقطة واحدة لكلٍّ قبل تصنيفهما نهائيًا.
5. **دفعة E — تباين قريب من الحد** (اختيارية، قرار تصميم): رفع توكنات
   النص الثانوي على الخلفيات الملونة من ‎~4.0–4.4‎ إلى ≥4.5 دفعة واحدة.

## 6) المتبقي للتغطية الكاملة (لم يُدقق بعد)

- 324/327 مسارًا: كل cosmetics وperfumes، وباقي detergents (71 مسارًا)،
  وglobal ‏(11) وsettings ‏(15) وreports ‏(21) وlegacy ‏(49).
- حالات modal: صفر في العيّنة المكتملة؛ dropdown حالتان فقط.
- شروط تشغيل واقعية: بيئة بذاكرة أكبر أو سيرفر إنتاج (`next start`) بدل
  dev/Turbopack، توازٍ 2–3 كحد أقصى هنا، `--shots none`،
  `--matrix smart` (981 تحميلًا) أو full (1308) مع `--id` للـ33 معرّفًا،
  وتقسيم chunks لكل قسم مع كتابة تقرير لكل chunk (حتى لا يضيع التقدم).
  بالسرعة المرصودة هنا (‎~10‎ حالات/دقيقة في أفضل ظروف) التغطية الكاملة
  ‎~3–4‎ ساعات — لا تُشغَّل على هذه البيئة كما هي.
- قائمة الجرد الكاملة مع تعليم المدقق: `route-inventory-327.txt`
  في مجلد المخرجات (3 مسارات معلّمة `[x]` من 327).
