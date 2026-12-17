# BRAVO ERP

**نظام ERP متكامل لإدارة التصنيع والتوزيع والمبيعات** — واجهة عربية (RTL) مبنية على Next.js، قاعدة بيانات PostgreSQL، وتطبيق سطح مكتب Windows عبر Electron.

> مستودع خاص (Private). لا تُرفع بيانات `app_db` أو ملفات `.env.local` أو النسخ الاحتياطية إلى Git.

---

## المحتويات

- [المزايا](#المزايا)
- [التقنيات](#التقنيات)
- [المتطلبات](#المتطلبات)
- [التشغيل السريع](#التشغيل-السريع)
- [قاعدة البيانات](#قاعدة-البيانات)
- [السكربتات](#السكربتات)
- [بنية المشروع](#بنية-المشروع)
- [تطبيق سطح المكتب](#تطبيق-سطح-المكتب)
- [الاختبارات والجودة](#الاختبارات-والجودة)
- [سياسة المستودع](#سياسة-المستودع)

---

## المزايا

- إدارة **المواد الخام** و**المنتجات** و**المخزون** و**المستودعات**.
- **المبيعات** و**المشتريات** و**الفواتير** و**المدفوعات** و**المديونيات**.
- **التصنيع** و**التركيبات (Formulas)** و**التعبئة (Packaging)**.
- **العملاء** و**الموردين** و**التسعير** و**التقارير**.
- أقسام مخصصة: **المنظفات** و**مستحضرات التجميل** و**العطور**.
- نقاط بيع (**POS**) وباركود وطباعة.
- نظام تصميم مركزي (Design Tokens + Primitives) وواجهة متجاوبة.
- تطبيق سطح مكتب مستقل يعمل بقاعدة بيانات PostgreSQL مدمجة.

## التقنيات

| الطبقة | التقنية |
|---|---|
| الواجهة | Next.js `16.2.6` (App Router) + React `19.2.6` + TypeScript `5.9` |
| التنسيق | Tailwind CSS `4.1` + نظام تصميم مركزي في `src/design` |
| قاعدة البيانات | PostgreSQL + Drizzle ORM `0.45` |
| سطح المكتب | Electron `33` + electron-builder |
| الاختبارات | Playwright |
| الأدوات | ESLint `9` + سكربتات تحقق مخصصة |

## المتطلبات

- **Node.js `>= 20.9.0`** (يُفضّل 22 LTS).
- **npm** (يوجد `package-lock.json`).
- **PostgreSQL** إما:
  - نسخة مدمجة يعملها المشروع تلقائيًا (تحتاج حزم `desktop-resources/pg`، غير محفوظة في Git)، أو
  - خادم PostgreSQL خارجي عبر `DATABASE_URL`.
- نظام Windows مطلوب فقط لبناء نسخة سطح المكتب.

للتشغيل المحلي بدون رسوم استضافة، راجع [دليل التشغيل المحلي](docs/architecture/LOCAL-FREE-SETUP-AR.md).

## التشغيل السريع

```bash
git clone <repo-url>
cd BRAVO-new-sestym--main
npm install
```

أنشئ ملف `.env.local` في جذر المشروع:

```env
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:55432/app_db
```

ثم:

```bash
npm run dev
```

سيعمل التطبيق على `http://localhost:3000`.

`npm run dev` يشغّل قاعدة البيانات المدمجة تلقائيًا (إن كانت حزم PostgreSQL متوفرة) ويعيد تشغيلها عند سقوطها. إذا كنت تستخدم قاعدة خارجية جاهزة:

```bash
npm run dev:next
```

## قاعدة البيانات

- **المنفذ الافتراضي للتطوير:** `55432`
- **اسم القاعدة:** `app_db`
- **المستخدم/كلمة المرور:** `postgres` / `postgres`
- **مجلد البيانات:** `%LOCALAPPDATA%\BravoDevDb\pgdata`

أوامر مساعدة:

```bash
npm run db:start    # تشغيل قاعدة التطوير المدمجة
npm run db:stop     # إيقافها
npm run db:status   # الحالة
npm run db:check    # فحص الاتصال
npm run db:logs     # عرض السجلات
```

تطبيق الهجرات:

```bash
node scripts/migrate.mjs
```

> ملفات `desktop-resources/pg` و`desktop-resources/node` (ثنائيات PostgreSQL وNode المدمجة) **غير محفوظة في Git** لأنها كبيرة. راجع `docs/testing/BRAVO-EMBEDDED-BINARIES-RECOVERY.md` لطريقة استعادتها قبل بناء نسخة سطح المكتب.

## السكربتات

| الأمر | الوظيفة |
|---|---|
| `npm run dev` | تشغيل التطوير (قاعدة البيانات + Next) |
| `npm run dev:next` | تشغيل Next فقط بدون إدارة قاعدة البيانات |
| `npm run build` | بناء Next (وضع `standalone`) |
| `npm run start` | تشغيل نسخة الإنتاج |
| `npm run verify` | فحوص ثوابت المشروع (الألوان، الهجرات، الأيقونات) |
| `npm run template:check` | فحص التزام الوحدات بنظام القوالب |
| `npm run lint:scope` | فحص سريع للملفات المعدّلة فقط |
| `npm run lint` | فحص ESLint كامل |
| `npm run typecheck` | فحص TypeScript |
| `npm run centralization:guard` | حارس التوحيد المركزي للتصميم |
| `npm run buttons:guard` | حارس أزرار الترويسة |
| `npm run test:e2e` | اختبارات Playwright |
| `npm run build:desktop` | تجهيز ملفات تطبيق سطح المكتب |
| `npm run dist:win` | بناء مثبّت Windows (`BRAVO-Setup-*.exe`) |

## بنية المشروع

```text
.
├── src/
│   ├── app/            # صفحات Next.js وواجهات API
│   ├── components/     # مكوّنات الواجهة (sections, ui, shell, settings...)
│   ├── config/         # إعدادات الأقسام والألوان
│   ├── db/             # مخطط Drizzle واتصال قاعدة البيانات
│   ├── design/         # توكنات وملفات التصميم المركزي
│   ├── lib/            # منطق الأعمال والمساعدات
│   ├── registry/       # سجل المكوّنات
│   └── sections/       # عقود وأكواد الأقسام
├── scripts/            # الهجرات، الفحوص، الأدوات، التشغيل
├── electron/           # غلاف سطح المكتب (main/preload/window)
├── desktop-resources/  # مخطط وبيانات seed (الثنائيات مستبعدة)
├── e2e/                # اختبارات Playwright
├── docs/               # التوثيق التقني وتقارير القبول
└── public/             # الأيقونات والصور الثابتة
```

## تطبيق سطح المكتب

```bash
npm run build
npm run build:desktop
npm run dist:win
```

الناتج يظهر في `dist-desktop/` باسم `BRAVO-Setup-<version>.exe`.

يتطلب البناء توفر:

- `desktop-resources/node/node.exe` (Node مدمج)
- `desktop-resources/pg/` (PostgreSQL مدمج)
- `desktop-resources/db/schema.sql` و`seed.sql`

## الاختبارات والجودة

```bash
npm run verify
npm run template:check
npm run lint:scope
npm run typecheck
npm run test:e2e
```

> **الخط الأساسي:** `npm run lint` ينتهي بـ **0 أخطاء** وعدد محدود من التحذيرات غير الحرجة. أي خطأ جديد يُعد انحدارًا.

## سياسة المستودع

يتم تجاهل ما يلي تلقائيًا ولا يُرفع إلى Git:

- `node_modules/` و`.next/` ومخرجات البناء.
- `.env.local` وأي ملفات بيئة أو مفاتيح.
- النسخ الاحتياطية `*.bak*` والمجلدات المؤقتة (`.freebuff/`, `logs/`, `test-results/`).
- لقطات التصميم المؤقتة (`screenshots/`, `image-search/`).
- ثنائيات سطح المكتب (`desktop-resources/node`, `desktop-resources/pg`).
- لقطات الاختبار الثقيلة تحت `docs/testing/evidence/` (يبقى JSON والسكربتات الصغيرة).

**ممنوع:** رفع `app_db` أو أي نسخة من بيانات العملاء، أو استخدام `git add -A` في هذا المستودع.

---

© BRAVO — جميع الحقوق محفوظة.
