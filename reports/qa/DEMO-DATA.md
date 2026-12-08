# بيانات تجريبية شاملة — كل الأقسام (BRAVO)

> التاريخ: 2026-12-08 · البيئة: **منفذ 3000 فقط** · الفرع `arena/2fbf034e-energy`

## 1) الخلاصة

كل شاشات النظام بقت فيها بيانات حقيقية من قاعدة بيانات حيّة (لا بيانات وهمية في الواجهة):
**46 جدولًا · 1796 صفًا** موزّعة على الأقسام الثلاثة (منظفات / تجميل / عطور)، ومربوطة ببعضها:
مورّد ← مادة خام ← تركيبة ← منتج ← أمر شراء ← إذن استلام ← دفعة إنتاج ← فاتورة ← عميل ← حركة مخزون.

حساب الدخول التجريبي: **`admin@bravo.local` / `Bravo@2026`**

## 2) كيف اشتغلت القاعدة (بلا أي تعديل على كود التطبيق)

| الخطوة | الأداة / الملف |
|---|---|
| 1. تشغيل PostgreSQL 19 محليًا على `127.0.0.1:55432` | حزم `embedded-postgres` + `@embedded-postgres/linux-x64` (مثبّتة في `/tmp/pgsetup` — **خارج المستودع**) |
| 2. إنشاء قاعدة `app_db` | `pg` client |
| 3. المخطط الأساسي | `desktop-resources/db/schema.sql` (نفس ما يشغّله `electron/pg-manager.cjs`) |
| 4. الهجرات (19 ملفًا بالترتيب) | `desktop-resources/db/migrations/*.sql` |
| 5. البذور الأساسية (وحدات/تصنيفات/عملات) | `desktop-resources/db/seed.sql` |
| 6. **البيانات التجريبية الشاملة** | `scripts/seed-demo-data.mjs` (موجود في المستودع أصلًا — idempotent ومحمي بـ`--reset`) |
| 7. تشغيل التطبيق | `DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:55432/app_db PORT=3000 node scripts/serve.mjs` |

> ملاحظة: `scripts/dev-db.cjs` الأصلي يعتمد على binaries ويندوز داخل `desktop-resources/pg`، وهي غير موجودة في هذه البيئة (Linux)،
> فاستُخدمت حزم `embedded-postgres` الرسمية بنفس الإصدار. **لم يُضف ولا ملف واحد للتطبيق** لتشغيل البيانات.

## 3) توزيع البيانات (الأكثر أهمية)

| الوحدة | الجدول | العدد |
|---|---|---|
| المخزون | `inventory_movements` | 183 |
| التركيبات | `formula_ingredients` · `formula_steps` · `formula_versions` · `formulas` | 180 · 120 · 60 · 30 |
| المخزون | `warehouse_stocks` | 100 |
| المواد الخام | `raw_material_prices` · `raw_materials` | 90 · 30 |
| التصنيع | `production_consumption` · `production_batches` | 90 · 30 |
| المنتجات | `product_barcodes` · `product_packaging` · `products` | 60 · 60 · 30 |
| المبيعات | `invoices` · `invoice_items` · `invoice_payments` · `sales_returns` | 30 · 57 · 18 · 6 |
| المشتريات | `purchase_orders` · `purchase_order_lines` · `goods_receipts` · `supplier_payments` | 30 · 57 · 30 · 24 |
| العملاء | `customers` · `customer_account_movements` | 31 · 48 |
| الموردون | `suppliers` · `supplier_account_movements` | 34 · 48 |
| المصروفات | `expenses` | 30 |
| الأصناف | `categories` | 39 |
| نقاط البيع | `pos_shifts` · `pos_held_sales` | 15 · 30 |
| المستودعات | `warehouses` · `stock_transfers` · `stocktakes` | 5 · 6 · 6 |
| التغليف | `packaging_items` | 10 |
| التحكم | `users` · `organizations` · `audit_logs` · `notifications` | 2 · 1 · 30 · 9 |
| الأكاديمية | `books` · `lessons` | 5 · 5 |
| | **الإجمالي** | **1796** |

## 4) التحقق البصري (1440px · Chromium · انتظار 5 ثوانٍ للتحميل)

| الصفحة | صفوف الجدول | شارات |
|---|---|---|
| `/cosmetics/formulas` | 15 | 15 |
| `/detergents/formulas` | 13 | 13 |
| `/perfumes/formulas` | 16 | 16 |
| `/cosmetics/raw-materials` · `/detergents/raw-materials` · `/perfumes/raw-materials` | 10 | 20 |
| `/cosmetics/suppliers` · `/detergents/suppliers` | 11 | 11 |
| `/detergents/purchases` | 10 | 10 |
| `/cosmetics/products` (16) · `/detergents/products` | 20 | 0 |
| `/detergents/inventory` | 20 | 40 |
| `/perfumes/sales` · `/detergents/sales` | 10 | 10 |
| `/detergents/customers` | 10 | 0 |
| `/detergents/expenses` | 10 | 20 |
| `/detergents/debts` | 6 | 12 |
| `/detergents/production` | 10 | 10 |
| `/detergents/packaging` | 10 | 0 |
| `/detergents/warehouses` | كروت (3 مستودعات · 80 صنفًا · 20,225.90 قيمة) | 3 |
| `/detergents/reports` · `/accounting` | شاشات لوحة/تقارير | — |

**Smoke 12 مسارًا × 3 مقاسات = 36/36 سليمة** بعد الزرع.

## 5) صور

| الملف | الصفحة |
|---|---|
| `demo-raw-materials-1440.png` | المواد الخام (أسعار · كميات · ملوّن بالحالة) |
| `demo-purchases-1440.png` | المشتريات |
| `demo-sales-1440.png` | المبيعات |
| `demo-products-1440.png` | المنتجات |
| `demo-packaging-1440.png` | العبوات والتغليف |

## 6) نقاط تحتاج انتباه

- **الوضع المحاسبي**: شاشة `/accounting` تعرض «الوضع المحاسبي غير مفعّل» لأن إعداد `accounting_mode` = الوضع المبسّط.
  بيانات القيود (`journal_entries`) لا تُزرع — تُنشأ من العمليات. لتفعيل الوضع الكامل: الإعدادات ← الوضع المحاسبي ← «تفعيل».
- **نقاط البيع**: تحتاج «فتح وردية» قبل البيع (الورديات نفسها مزروعة: 15).
- قاعدة البيانات تعمل كخدمة محلية على `127.0.0.1:55432` ومجلد بياناتها `/tmp/pgdata` (خارج المستودع).
  لو أُعيد تشغيل البيئة: أعد الخطوات 1–7 من الجدول أعلاه (كلها أوامر جاهزة، والبذور idempotent فلا تكرار).
- لم يُعدَّل أي ملف من كود التطبيق لزرع البيانات، ولم تُلمس قواعد زيارة/البناء أو التوكنات.
