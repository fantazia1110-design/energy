# B90 — إصلاح 5 تصريحات CSS مكسورة كانت تُسقط البناء الإنتاجي

## لماذا هذا التقرير

أثناء تشغيل بوابات B89 (`npx next build`) ظهر أن **البناء الإنتاجي على `HEAD` يفشل**:

```
Error: Turbopack build failed with 5 errors:
Unexpected token CloseParenthesis   (views.css:471 · 09-parts.css:28 · 09-parts.css:85 · 09-parts.css:3429 · 13-control-system.css:756)
```

**ليست علاقة لها بـB89** — لا بالشارة ولا بالخطوط ولا بالقياس. عيب قديم من B62 («تسطيح التدرّجات»):
السكربت حذف `linear-gradient(` وترك قائمة الوسائط، فصار التصريح:

```css
background: var(--sc)
  180deg,
  color-mix(...) 74%,
  var(--sc-deep)
);
```

أقواس زائدة بلا دالة ⇒ خطأ تحليل ⇒ **البناء كله يسقط**.

> ملاحظة صدق: بوابات البناء في المراحل السابقة كانت تُقرأ عبر `| tail`، فكان رقم الخروج 0 من
> `tail` لا من `next build`. هذا الإصلاح يضمن أن البوابة صادقة من الآن.

## التصريحات الخمسة وإصلاحها

| # | الملف | القاعدة | قبل (معطوب) | بعد (مسطّح) |
|---|---|---|---|---|
| 1 | `src/design/screens/views.css` | `.fcd-d3 .fcd-cat` | تدرّج 135° بأربع نقاط | `background: var(--fcd-cat)` |
| 2 | `src/design/styles/09-parts.css` | `.select-popup, .dtp-popup` | تدرّج 180° | `background: var(--popup-accent) !important` |
| 3 | `src/design/styles/09-parts.css` | `.unit-select-trigger` | تدرّج 180° | `background: var(--unit-trigger-accent) !important` |
| 4 | `src/design/styles/09-parts.css` | قاعدة الشارات الموحّدة | تدرّج 140° بأربع نقاط | `background: color-mix(in srgb, var(--bu-c) 52%, …ffffff) !important` |
| 5 | `src/design/styles/13-control-system.css` | `.cc-card` | تدرّج 160° | `background: var(--ct-bg-elevated)` |

كل «بعد» = **أول نقطة توقّف** في التدرّج الأصلي، أي اللون الذي كان التدرّج يبدأ منه.
هذا هو بالضبط ما قصده B62: تدرّج ⇒ لون مسطّح، لا حذف الخلفية.

## ما لم يتغيّر (التزامًا بالقواعد الثابتة)

- **صفر لون جديد** · **صفر توكن جديد** · **صفر `!important` جديد** (الثلاثة الموجودة بقيت كما هي).
- لا تغيير في الـ`padding` أو الحدود أو الظلال أو نصف القطر.
- لا حذف أي ملف · لا لمس `main`.

## النتيجة

```
npx next build  →  EXIT=0
✓ Compiled successfully in 44s
✓ Generating static pages (1320/1320)
```

### تحقّق من أن الإصلاح وصل للـCSS المُجمَّع

| البحث في `.next/static/chunks/*.css` | النتيجة |
|---|---|
| `background:var(--popup-accent)!important` | ✓ موجود |
| `background:var(--unit-trigger-accent)!important` | ✓ موجود |
| `background:var(--ct-bg-elevated)` | ✓ موجود |
| `background:var(--fcd-cat)` | ✓ موجود |
| بقايا `135deg,` معلّقة | **صفر** |

### تحقّق بصري على بناء نظيف (منفذ 3200)

- `/design-system` · `/formulas` · `/detergents` · `/products` — كلها `200` وتُعرض بشكل سليم.
- `.select-popup` المحسوب: `rgb(37, 99, 235)` = `--popup-accent` كما يجب.
- فحص 36 خلية: `rules=6296/6297` · `fontLoaded: true` · **نص مقطوع 0**.

## أثر جانبي مكتشَف ويستحق الانتباه

`src/design/styles/09-parts.css` و`13-control-system.css` يحملان بانر «مُولَّد آليًا»، لكن
**مصادرهما في المانيفست غير موجودة في المستودع** (`src/design/dropdown-unified.css` وغيرها).
لذلك `css:system:check` يمرّ ولا يتحقق من التطابق الحرفي، وأي تعديل مستقبلي على هذه الطبقات
يلزم أن يكون مباشرًا. **لم أُغيّر المانيفست** في هذه المرحلة — مسجّل كملاحظة للتنظيف المؤجَّل.
