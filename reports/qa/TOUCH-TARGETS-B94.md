# B94 — أهداف اللمس على الموبايل (≥40px)

**التاريخ:** 2026-12-06 · **الفرع:** `arena/2fbf034e-energy` · **commit الكود:** `4c1f8b4`
**النطاق:** `@media (max-width: 767px)` فقط — صفر أثر على 834 و1440 (مُثبَت بالقياس).

---

## 1) العناصر الثمانية — قبل/بعد (قياس حقيقي على 390px)

| # | العنصر | المسار | قبل | بعد | الوسيلة | النتيجة |
|---|---|---|---|---|---|---|
| 1 | `a.bravo-section-link` (رأس البطاقة) | `/detergents` `/cosmetics` `/perfumes` | 130×**32** | 130×**40** | `padding-block: 11.2px` بخصوصية `:not(#id)` | ✅ |
| 2 | `nav.bravo-analytics-links a.bravo-section-link` | نفس المسارات الثلاثة | 145–169×**32** | 145–169×**40** | نفس القاعدة أعلاه | ✅ |
| 3 | `button.btn.btn-primary.btn-sm` (+`btn-outline`/`btn-danger`) | `/detergents/pos` · `/design-system` | 132×**36** · 293×36 · 283×36 · 66×36 | كما هو | — | ⛔ **استثناء** (انظر §4) |
| 4 | `.view-mode-toggle button` | `/detergents/raw-materials` | 75×**36** | صندوق 36 · **لمس 44** | `::after` بشفافية `inset:-4px` | ✅ |
| 5 | `button.cc-switch` | `/detergents/settings/control` | 46×**25** | صندوق 25 · **لمس 62×41** | `::before` بشفافية `inset:-8px` (المقبض `::after` لم يُمسّ) | ✅ |
| 6 | `select.cc-select` | `/detergents/settings/control` | 272×**30** | 272×**40** | `min-height: 40px` (عنصر أصلي لا يقبل pseudo) | ✅ |
| 7 | `.si-formula-lab-33 button:not(.quality-btn)` | `/detergents/formula-lab` | 26×**26** | صندوق 26 · **لمس 40×40** | `::after` بشفافية `inset:-7px` | ✅ |
| 8 | `input` checkbox داخل `label.flex.gap-2` | `/detergents/pos` | الحقل 13×13 · **الـlabel 293×16** | الـlabel **293×40** | `label:has(>input[type=checkbox]) { min-height:40px }` | ✅ |

**الحصيلة:** 6 من 8 أنواع تحسّنت، ونوعان مسجَّلان كاستثناء موثّق.

### أثر الارتفاع الفعلي (باللقطة الكاملة على 390)
| الصفحة | ارتفاع قبل | بعد | الفرق | السبب |
|---|---|---|---|---|
| `/detergents` | 5552 | 5616 | **+64** | 8 روابط أقسام × 8px |
| `/detergents/settings/control` | 2545 | 2564 | **+19** | قائمتا اختيار × 10px −1 |
| `/detergents/pos` | 2013 | 2037 | **+24** | صف checkbox 16⇒40 |
| `/detergents/raw-materials` | 1024 | 1024 | **0** | الطبقة شفافة |
| `/detergents/formula-lab` | 6132 | 6132 | **0** | الطبقة شفافة |

---

## 2) الملفات المعدّلة

| الملف | التغيير |
|---|---|
| `src/design/styles/12-phone.css` | +68 سطرًا، كلها داخل `@media (max-width: 767px)` — إضافة فقط، بلا حذف وبلا `!important` |
| `next.config.ts` | `distDir: process.env.NEXT_DIST_DIR \|\| '.next'` — يتيح بناءً معزولًا على منفذ تجريبي. **الافتراضي لم يتغيّر** |
| `public/qa/audit-engine.js` | قياس **مساحة اللمس الفعلية** (طبقات `::before/::after` الشفافة) + اعتبار `<label>` هدفًا للحقل بدلًا من الـinput نفسه |

**ملاحظة بنيوية مهمة:** طبقة `12-phone.css` مُولَّدة من `src/design/mobile/phone-ui.css`، لكن **مصادر المانيفست الـ71 غير موجودة في المستودع** (حُذفت في `aab6307`)، فـ`css:system:build` لا يمكن تشغيله أصلًا (يفشل بـ«مصدر مفقود») — وهذا **قبل B94** ولا علاقة له بها. لذلك ملف الطبقة نفسه هو المصدر العملي اليوم، والتعديل كُتب فيه بنفس نمط بقية الطبقات. الحمايات (`css:check` · `css:system:check` · `colors:check`) تمرّ كما هي.

---

## 3) الدليل

### أ) إعادة فحص الخلايا الـ36 (`run-audit.cjs`، محرّك مُحدَّث)
| المؤشر | قبل (3000) | بعد (3400) |
|---|---|---|
| خلايا فيها «أهداف لمس صغيرة» | **8** | **2** |
| عناصر مُعلَّمة | **32** | **6** |
| مجموع التحذيرات | 74 | **68** |
| الحرج | 19 | 19 (بلا تغيير) |
| `scrollWidth > viewport` | 0 خلية | **0 خلية** |
| أنواع ملاحظات جديدة | — | **لا شيء** (نفس التصنيفات الخمسة) |

الخلايا الستة الباقية = 5 × `.btn-sm` + 1 × زر صف الصيغة (الاستثناءات).

### ب) 834 و1440 — إثبات صفر أثر (قياس حتمي، لا لقطات)
مقارنة **القيم المحسوبة** لكل المحدّدات المتأثرة (9 مجموعات × 7 خصائص: height · min-height · padding · padding-block · position · font-size · line-height · border-radius · margin) بين 3000 و3400:

- **1440px: 9/9 متطابقة تمامًا**
- **834px: 9/9 متطابقة تمامًا**

(مقارنة اللقطات الكاملة على المقاسين أظهرت فروقًا 0.003%–14.7%، لكن **اختبار التحكّم على نفس البناء مرتين** أعاد نفس الفروق حرفيًا ⇒ تذبذب لقطات، ولذلك اعتُمد قياس القيم المحسوبة.)

### ج) اللقطات
| المجلد | المحتوى |
|---|---|
| `/tmp/b94crops_before` · `/tmp/b94crops_after` | قصّات العناصر (section-link · analytics · checkbox · cc-select) |
| `/tmp/b94fp_before` · `/tmp/b94fp_after` | لقطات كاملة 390 للصفحات الخمس المتأثرة |
| `/tmp/b94before` · `/tmp/b94after` | 36 خلية (1440/834/390) |
| `/tmp/b94dt_before` · `/tmp/b94dt_after` · `/tmp/b94dt_ctl` · `/tmp/b94dt_re` | 24 لقطة 1440/834 + تحكّم + إعادة |
| `/tmp/shots/b94base2` · `/tmp/shots/b94new2` | لقطات محرّك الفحص للخلايا الـ36 |
| `/tmp/qa/audit-b94base2.json` · `/tmp/qa/audit-b94new2.json` | نتائج الفحص |

### د) تداخل المساحات التفاعلية
فحص `elementFromPoint` + تقاطع مستطيلات الهدف المُوسَّع مع كل العناصر التفاعلية المجاورة:

- `.view-mode-toggle button` (44px، فجوة 8px): لا تصادم — النقاط أعلى/أسفل العنصر تُصيب العنصر نفسه.
- `.cc-switch` (41px، فجوة 12/97): لا تصادم.
- `.si-formula-lab-33` (40px): تصادم 5px مع زر `.quality-btn` المجاور، لكن **الجار هو الذي يستقبل النقر في منطقة التداخل** (فحص `elementFromPoint` أكّد ذلك) ⇒ صفر سرقة نقرات.
- `.btn-sm` و`cc-select` و`.bravo-section-link`: لا تصادم على الإطلاق.

---

## 4) الاستثناءات وأسبابها

| العنصر | الحجم | لماذا لم يُكبَّر |
|---|---|---|
| `.btn-sm` (زر أساسي صغير) | 36×≥66 | (1) ارتفاعه مفروض بـ`height: var(--btn-h-sm) !important` **و**`min-height: … !important` في `11-final-unification.css` ⇒ أي `min-height` خارجي لا يفوز. (2) `::before` محجوز للمعة الشارة و`::after` مُلغى بـ`content:none !important` ⇒ لا طبقة لمس. (3) تكبيره يعني **تغيير توكن محروس** (`color-resolve` رفض `--btn-h-sm: 36px → 40px`) **أو إضافة `!important`** — كلاهما ممنوع في هذه الدفعة. مسجَّل بدل فرض تعديل. |
| زر صف «الصيغة» داخل `details.dsr-control` | 206×27 | القياس يُظهر أن النقر على **مركزه** لا يصله أصلًا (`elementFromPoint` يُرجع عنصر الحاوية) — عنصر أعلى في ترتيب الرسم يغطّيه. توسيع مساحة لا يمنحه هدفًا حقيقيًا. |

**لم يُحذف أي CSS · لم يُضف أي `!important`** (العدد 5076 قبل وبعد) · **لم تُكبَّر أي أيقونة** · **لم تتغيّر أحجام بطاقات أو كثافة جداول**.

---

## 5) الحمايات — كلها خضراء

| البوابة | النتيجة |
|---|---|
| `tsc --noEmit` | EXIT 0 |
| `npm run lint` | EXIT 0 — كل الحُرّاس (design · palette · colors:source · template · css-system · css-integrity · css-dedupe · ds-conflicts) |
| `npm run colors:check` | ✓ الألوان الخام 1060 = الأساس · `!important` 5076 = الأساس |
| `npm run css:check` | ✓ لا زيادة (مكسور 0 · تعارض 0 · مكرر 90) |
| `npm run css:system:check` | ✓ 14 طبقة · 1646KB · الترتيب مطابق للمانيفست |
| `npm run verify` | ✓ 29/29 |
| `npm run test:domain` | ✓ 34/34 |
| `next build` (`NEXT_DIST_DIR=.next-build`) | EXIT 0 — 1320/1320 صفحة |

---

## 6) حالة البيئة

- **المنفذ 3000 لم يُلمس** (سيرفر brotli الحالي كما هو، يخدم بناء `.next` ما قبل B94).
- **المنفذ 3200 لم يُلمس.**
- البناء والاختبار على **3400** فقط، من مجلد `.next-build` عبر `NEXT_DIST_DIR` (عملية مؤقتة، تُوقف عند الحاجة).
- `npm start` الافتراضي و`pages.yml` كما هما: بدون `NEXT_DIST_DIR` يكون `distDir = .next`.
