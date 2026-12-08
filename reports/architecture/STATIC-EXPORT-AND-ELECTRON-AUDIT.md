# تدقيق التصدير الثابت و Electron — نتيجة القرار الثاني

> قراءة فقط + بناء في نسخة معزولة خارج المستودع (`/tmp/export-probe2`). **لم يُعدَّل `/api/accounting/aging` ولا أي مسار API.**
> الفرع `arena/2fbf034e-energy` · قبل هذا التدقيق: `f9f7302`

## 1) من يستخدم ماذا؟ (الجواب الحاسم)

| المسار | كيف يعمل | هل يستخدم `output: export`؟ |
|---|---|---|
| **Electron / سطح المكتب** | `electron/main.cjs` يُشغّل `node .next/standalone/server.js` ثم يفتح المتصفح على السيرفر المحلي | **لا** — standalone server |
| `scripts/desktop-build.mjs` | ينفّذ `npx next build` عاديًا ثم ينسخ `.next/static` و`public` داخل `.next/standalone` | **لا** |
| **GitHub Pages** | `.github/workflows/pages.yml` فقط — وفيه خطوة **«Drop server-only parts»** تحذف `src/app/api` كاملًا وتقلّم `src/app/print/**/[id]` | نعم (`STATIC_EXPORT=true` + `BASE_PATH=/energy`) |
| `npm run build` / `next start` / `serve.mjs` | standalone | لا |

**نتيجة مباشرة:** خطأ `/api/accounting/aging` **لا يظهر في CI إطلاقًا** لأن الـworkflow يحذف `src/app/api` قبل البناء. وهو لذلك **لا علاقة له بـElectron**. تأجيل تعديله = القرار الصحيح، وقد نُفِّذ (صفر تعديل).

**وأهم من ذلك:** Electron يعمل على standalone — أي أنه كان يعاني **نفس عطل 404** على كل سجل حقيقي. إصلاح `dynamicParams = true` **يصلح نسخة سطح المكتب أيضًا**، ولا يصلحها أي شكل آخر.

## 2) المشكلة التي كشفها التدقيق في إصلاحنا (تصحيح لإفادة سابقة)

إفادة سابقة في تقرير التوجيه قالت إن الإصلاح «لا يضيف قيدًا على التصدير» — **هذه كانت خاطئة**، والتدقيق أثبت:

```
Error: "dynamicParams: true" cannot be used with "output: export".
    at Failed to collect page data for /academy/[id]
```

Next 16 يرفض `dynamicParams: true` مع `output: export` رفضًا قاطعًا، وإعداد المقطع لا يمكن أن يكون تعبيرًا على `process.env` (يُحلَّل ساكنًا — أُثبت في `ROUTING-DYNAMIC-PARAMS-FIX.md §2`). أي أن **بناء Pages كان سيتوقف** بعد إصلاحنا.

## 3) الحل المنفَّذ: تجهيز بناء فقط، بلا مساس بالكود الملتزم

| العنصر | التفاصيل |
|---|---|
| الملف | `scripts/static-export-prepare.mjs` (جديد) |
| ما يفعله | يمرّ على `src/app/**/page.tsx` ويحوّل `export const dynamicParams = true;` ⇒ `false` **في نسخة البناء** فقط، ثم يفشل بصوت عالٍ لو بقي أي ملف بـ`true` أو ظهر شكل غير متوقع |
| آمن للتكرار | تشغيله مرتين: الأولى 87 تحويلًا، الثانية 0 (مثبت) |
| الربط | `npm run export:prepare` + خطوة في `pages.yml` قبل `next build` مباشرة |
| الأثر على التشغيل العادي/Electron | **صفر** — الملف الملتزم يبقى `true` |

## 4) الإثبات: تصدير ثابت كامل في نسخة معزولة

نُسخت الشجرة إلى `/tmp/export-probe2` ونُفِّذت خطوات الـworkflow حرفيًا (حذف `src/app/api` · تقليم `print/[id]` · `STATIC_EXPORT=true` · `BASE_PATH=/energy` · `next build --webpack`):

| الفحص | النتيجة |
|---|---|
| البناء | ✅ `Compiled successfully` |
| صفحات HTML مُصدَّرة | **1,316** |
| صفحات التركيبات المصدَّرة | **184** (تفاصيل + تعديل + إصدارات، في الأقسام الثلاثة) |
| `frm-001…` موجودة | ✅ |
| معرّفات قاعدة بيانات حقيقية (`6eae599c…` · `a2c95e4e…` · `7b92b1c6…`) | **0 مجلد** — لا تتسرّب للتصدير |
| `404.html` | ✅ موجود |

⇒ **مسارات التركيبات التجريبية تظل قابلة للتصدير الثابت** بعد الإصلاح، والـUUIDs لا تُصدَّر أبدًا.

## 5) القرارات الناتجة

1. **`/api/accounting/aging`: لا تعديل.** لا Electron ولا CI يعتمد عليه؛ تحويره خطر بلا مقابل.
2. **`dynamicParams`: يبقى `true` في المستودع** (شرط Electron/standalone)، ويُقلَب إلى `false` وقت التصدير عبر سكربت واحد موثّق.
3. **Electron: لا يحتاج أي إجراء إضافي** — يعمل على standalone وقد استفاد من إصلاح 404 مباشرة.
4. **إضافة حماية مستقبلية (مقترحة، لم تُنفَّذ):** خطوة `export:prepare` تعمل في CI فقط الآن؛ لو أردت، نضيف حارسًا محليًا يمنع `STATIC_EXPORT=true` بلا تشغيلها.
