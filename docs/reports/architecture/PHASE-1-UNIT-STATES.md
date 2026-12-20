# المرحلة 1 · وحدة الحالات العامة (Empty / Loading / Error)

> الفرع `arena/2fbf034e-energy` · commits: `cc1d045` · `6a6670d` · `4949b74` · `13cbb5b`
> الشرط الذي وضعه المالك: **لا مكوّن مركزي جديد يبقى بلا استخدام** — كل ما أنشئ أو عدّل هنا له مستهلك منتج الآن، وما لم يثبت له مستهلك حُذف.

## 1) الحصيلة

| الحالة | قبل | بعد | commit |
|---|---|---|---|
| **فارغ (Empty)** | 15 كتلة تكتب `.empty-state*` يدويًا في 12 ملفًا + نسخة داخل `DataTable` | **`EmptyState` وحده** — صفر كتابة يدوية | `cc1d045` · `13cbb5b` |
| **تحميل (Loading)** | سطر `جاري التحميل…` مكرّر في 6 شاشات تقارير | `LoadingState variant="inline"` (6 استخدامات) | `6a6670d` |
| **خطأ (Error)** | لوحة إطار+سطح مكرّرة 6 مرات | `ErrorState variant="panel"` (4 استخدامات) | `6a6670d` |
| **لوحة رسالة عامة** | نفس اللوحة بنصوص مختلفة (خطأ/لا أرصدة) | `PanelMessage` (3 استخدامات) | `6a6670d` |
| **ميت** | `Progress` (0 مستورد) · `PermissionState` · `ConnectionState` (0 مستورد) | **حُذفت** + CSS خاص بها | `4949b74` |

**البوابات:** `tsc` 0 · `eslint` 0 · `npm run lint` 0 · `design:guard` ✓ (907) · `centralization:guard` findings=0 · `dupes:guard` ✓ · `css:guard` ✓ (0 كسر) · `next build` 0 · **392/392** · **167/167 · 0 مختلف** — بعد كل commit.

## 2) الجرد والتصنيف (البندان 1 و2 من التكليف)

الجرد لم يكن بالاسم فقط، بل بالشكل والسلوك. وُجدت 8 عائلات:

| # | العائلة | الشكل | العدد | القرار |
|---|---|---|---|---|
| 1 | `.empty-state` يدوي | `empty-state` + `empty-state-icon` + title + `empty-state-description` (+ زر أحيانًا) | 15 كتلة / 12 ملفًا | **نُقلت** إلى `EmptyState` |
| 2 | حالة فراغ داخل الجدول | نفس القالب مكتوب داخل `DataTable` | 1 (تخدم 45 جدولًا) | **نُقلت** إلى `EmptyState` |
| 3 | سطر تحميل تقارير | `<div className="text-sm text-[color:var(--sys-text-3)]">جاري التحميل…</div>` | 6 | **نُقل** إلى `LoadingState variant="inline"` |
| 4 | لوحة خطأ/فراغ تقارير | `rounded-[var(--r-card)] border … p-8 text-center …` | 7 كتل | **نُقلت** إلى `ErrorState variant="panel"` / `PanelMessage` |
| 5 | تحميل كارت | `<CardShell><div className="card-body">جارٍ التحميل...</div></CardShell>` | 2 | **لم يُنقل** — الجذر `CardShell` في طبقة البطاقات؛ نقلها يحتاج توحيد البطاقة أولًا |
| 6 | تحميل داخل صف جدول | `<TR><TD colSpan={6}>جارٍ التحميل...</TD></TR>` | 1 | **لم يُنقل** — تحميل داخل جسم الجدول لا يناسبه قالب خارجي |
| 7 | نصوص داخل عناصر | placeholder القائمة «جاري التحميل...» · نص زر «تحديث» · ternary داخل درس | 4 | **لم تُنقل** — ليست حالة مستقلة بل نص عنصر |
| 8 | Suspense fallback | `<div className="hcos-auto-1">جاري التحميل...</div>` ×3 + جذر القسم | 4 | **لم يُنقل** — قيد Suspense (تحذير قديم: تغيير هذه العناصر يفقلب حدود Suspense) |

**باقي نصوص «تعذر/تعذّر»**: 61 ملفًا، أغلبها `toast.error(...)` ورسائل API — إشعارات لا حالات واجهة، خارج نطاق الوحدة.

## 3) تعديل المكوّنات المركزية (البند 3)

لم تُنشأ مكتبة جديدة، بل عُدّلت الموجود بما يطابق الشكل القائم حرفيًا:

- **`EmptyState`**: أُضيف `descriptionVariant: 'compact' | 'spaced'` (`empty-state-subtitle` الحالي مقابل `empty-state-description` الأوسع)، و`icon={null}` لإخفاء كتلة الأيقونة (حالتا «تعذّر التحميل» النصيتان في الكتب/الدروس)، و`action` يُعرض كما هو بهوامشه بدل غلاف `mt-2`.
- **`LoadingState`**: `variant: 'block' | 'inline'` — `inline` يُخرج نفس سطر التقارير ونفس أصنافه + `role="status"`.
- **`ErrorState`**: `variant: 'alert' | 'panel'` + `PanelMessage` لشكل الإطار/السطح.
- **`DataTable`**: يستدعي `EmptyState` بدل نسخة داخلية.

## 4) ما حُذف بالدليل (البندان 5 و6)

| المحذوف | الدليل |
|---|---|
| `src/design/primitives/feedback/Progress.tsx` | صفر مستورد في `src` (Views تكتب `.progress-bar/.progress-fill` مباشرة، و`SectionPage` يستخدم `.bravo-progress/track/fill/label`) |
| قواعد CSS: `.bravo-progress-head` · `.bravo-progress-value` · `.bravo-progress-bar` (+`is-sm`/`is-lg`) | كانت تُنتجها `Progress` وحدها؛ أُبقيت `.bravo-progress` الأساسية و`track/fill/label` لأن `SectionPage.parts.tsx` يستخدمها |
| `PermissionState` · `ConnectionState` | صفر مستهلك، ولا شاشة في المنتج تعرض «غير مصرح» أو «انقطع الاتصال» (الأخطاء إشعارات Toast) — أُبقي القرار قابلة للاسترجاع من تاريخ git عند بناء صفحة 403/offline |
| نسخة الحالة الفارغة داخل `DataTable` | استُبدلت بـ`EmptyState` (نفس الأيقونة والعنوان) |

`registry.json` مُحدَّث: أُزيل `Progress`/`PermissionState`/`ConnectionState`، وأُضيف `PanelMessage`، ووُصف Feedback بـ`Error/Loading/Panel`.

## 5) الحالة النهائية للمكوّنات المركزية

| المكوّن | مستهلكون منتج | ملاحظة |
|---|---|---|
| `EmptyState` | **22 ملفًا** + `DataTable` + `ListPageTemplate` + `TablePresets` | يغطي كل حالات «لا توجد بيانات» في المنتج |
| `LoadingState` | 6 | الوضع `block` جاهز ومستخدم عبر `Spinner` عند الحاجة |
| `ErrorState` | 4 (`panel`) | الوضع `alert` النسخة الأصلية، جزء من نفس المكوّن |
| `PanelMessage` | 3 | إطار التقارير الموحّد |
| `Spinner` | داخلي عبر `LoadingState` | — |
| `Skeleton`/`SkeletonText` | 3 (RouteLoading) | حيّ |

## 6) ما بقي مسجّلًا (لا يُحذف قبل حلّه)

1. **تحميل الكارت** (`CardShell`) في شاشتين — يحتاج توحيد طبقة البطاقة أولًا.
2. **نصوص العناصر** (placeholder/أزرار) — ليست حالات.
3. **Suspense fallbacks** — لا تُلمس (خطر انقلاب حدود Suspense).
4. **`ErrorState` بوضع `alert`** بلا مستهلك منتج حاليًا — جزء من مكوّن مستخدم، لا تصدير منفصل، ومُسجّل هنا صراحةً.

## 7) الخطوة التالية

الوحدة الخامسة من الطلب: **الحركة** أُنجزت سابقًا، و**الحسابات والتنسيق** مؤجّلة للمرحلة 1-ب. التالي المنطقي داخل المرحلة 1: **إعدادات الصفحات + PageRenderer للـ8 شاشات/33 مسارًا**، أو الانتقال للمرحلة 2 (مكتبة المكونات) بحسب ترتيبك.
