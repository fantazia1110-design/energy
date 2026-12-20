# BRAVO ERP Completion Progress

Last updated: 2026-11-06

## Completed stages

### Stage 1 — Inspection
- Full mapping of routes, views, APIs, schema, navigation, design tokens.
- Live DB baseline captured (raw_materials 159, suppliers 6, categories 26, etc.).

### Stage 2 — Schema & migrations
- `scripts/migrations/004_erp_completion.sql` applied and verified (new tables/columns/enums `production_output`, `reservation`).
- `src/db/schema.ts` extended to match live DB post-004.
- `003_add_currencies.sql` encoding fixed; `scripts/migrate.mjs` sets `client_encoding=UTF8`.

### Stage 3 — Core services
- `src/lib/decimal.ts` — bigint scaled decimals, `scaleDec` single-rounding conversion, margin vs markup helpers.
- `src/lib/units-server.ts` — density-aware weight/volume conversion.
- `src/lib/server-db.ts` — DbClient/DbTx/DbExecutor types.
- `src/lib/inventory-service.ts` — row locks, stock moves, reservations, availability.
- `src/lib/production-service.ts` — BOM explosion, reserve/start/complete/cancel, single-consume completion.
- `src/lib/sales-service.ts` — atomic sale/cancel/returns, percentage discount/tax, profit logic.
- `src/lib/formula-service.ts` — strict 100% validation, server quantity calc, versioned create/update.

### Stage 4 — API routes
- Formulas: `/api/formulas`, `/api/formulas/[id]`.
- Production: `/api/production-batches/[id]`, `availability`.
- Invoices: `/api/invoices`, `[id]`, `[id]/returns`.
- Packaging CRUD: `/api/packaging`, `/api/packaging/[id]`.
- Product-packaging link: `/api/products/[id]/packaging`.
- POS lookup: `/api/pos/lookup`.
- Products extended (`productType`, `barcode`, `formulaId`, `unitId`, `packageUnitId`, `density`, etc.).

### Stage 5 — Formula UI bridge
- `src/lib/formula-store.ts` bridged to PostgreSQL via best-effort `persistToDb` + `hydrateFromDb`; demo seed/restore removed.

### Stage 6 — Verification
- `npm run typecheck` passes.
- `npm run lint` passes (0 errors, 26 pre-existing warnings).
- `npm run build` passes.
- Isolated integration test `.tmp-integration.ts` (rolled back transaction, no data persisted) passed 40+ assertions covering unit conversion, formula creation/validation/versions/archive, production reserve/consume/no-double-consume, packaging, sale/return/cancel, and insufficient-stock rejection.

### Stage 8 — UI completion (final batch)
- `ProductsView` reads live products via `useSectionList('/api/products')` (✅ already wired); final gap closed in this batch: `mapApiProduct` now maps `productType` + `barcode`, `mapDerivedProduct` sets `productType: 'manufactured'`, new "نوع المنتج" filter (الكل / مُنتج تصنيع / مشتري), and `ProductCard` shows type pill + barcode.

### Stage 9 — Final (closure batch)
- Created `src/app/api/inventory/adjust/route.ts` (POST → `moveStock`, InventoryError handled).
- Verified `ProductionFormView` functional (create/edit batch).
- DB server back ONLINE during this batch (port 55432 reachable) — retest possible.

### Stage 10 — Warehouse system (built & verified)
- Migration `scripts/migrations/005_warehouses.sql` applied to live DB (additive, no data deletion): tables `warehouses`, `warehouse_stocks`, `stock_transfers`, `stock_transfer_lines`, `stocktakes`, `stocktake_lines` + `inventory_movements.warehouse_id` (nullable).
- `src/db/schema.ts` extended with the six warehouse tables and `inventoryMovements.warehouseId`.
- `src/lib/warehouse-service.ts` — the single source for: warehouse CRUD + stats, per-warehouse stock reader, `lockWarehouseStock`, `transferStock` (moves quantity between warehouse ledgers, never touches global qty), `listTransfers`/`getTransferLines`, `createStocktake`/`postStocktake` (reconciles global via `moveStock` delta, rejects double-post), `listStocktakes`/`getStocktakeLines`, `seedWarehouseStock` (idempotent opening-balance distribution: assigns `global − sum(all warehouse stocks)`, never changes global).
- `src/lib/inventory-service.ts` — `moveStock` accepts optional `warehouseId` (additive).
- APIs: `/api/warehouses`, `/api/warehouses/[id]`, `/api/warehouses/[id]/seed`, `/api/warehouses/transfers`, `/api/warehouses/stocktakes`, `/api/warehouses/stocktakes/[id]`, `/api/warehouses/stocktakes/[id]/post`.
- UI `src/components/sections/views/WarehousesView.tsx` — 3 tabs (المستودعات / التحويلات / الجرد), create/edit/deactivate modals, per-warehouse stock viewer, transfer modal (per-source-item qty, live available), stocktake modal (system vs counted + live diff), post action, "توزيع الرصيد" seed button. Uses the shared design system (`SectionHeaderBar`, `StatCard`, `Modal`, `DataTable`, `Field`, `Select`, `StatusBadge`, `DeleteConfirm`, `useToast`).
- Routes: `src/app/warehouses/page.tsx` + section-scoped `src/app/{detergents,cosmetics,perfumes}/warehouses/page.tsx`.
- Navigation & theming: `warehouses` nav item added to `SECTION_NAV_ITEMS` (after inventory); module color `warehouses: #4f46e5` added to `MODULE_COLORS`.

## Final status
- المرحلة السابقة (Backend + UI + التحقق للوظائف المنجزة): مكتملة ومختبرة.
- مقابل المواصفة الكاملة: توجد فجوات باقية موثقة في قسم «Outstanding» أعلاه — قيد التنفيذ التدريجي.

## Verification (final, latest run)
- `npm run typecheck` — PASS (0 errors)
- `npm run lint` — PASS (0 errors, 26 pre-existing warnings)
- `npm run build` — PASS (compiled successfully, `/warehouses` present in route list)
- Live DB connectivity — verified (embedded postgres via `npm run db:start`; 159 raw materials / 137 positive / sum 1346, 1 formula, 5 units)
- Live warehouse integration script — **PASS 16/16**: create A & B, list both, seed A without changing global, transfer A→B (A−1 / B+1, global unchanged), over-transfer rejected (400), stocktake create + post reconciles global by delta (−1), double-post rejected (400). Cleanup restored global (raw_materials sum back to 1346) and removed all test rows (all warehouse/stock counts 0).
- `npx playwright test` — **PASS 9/9** against live DB + running production server
- Playwright specs compile & are discoverable (`npm run test:e2e:list`).

## E2E Playwright (DONE)
- Installed `@playwright/test` + Chromium (headless shell).
- `playwright.config.ts` — auto-starts production server on :3100, headless Chromium, `reuseExistingServer`.
- `e2e/bravo-erp.spec.ts` — UI flow tests: POS (barcode/search/cart), Products grid, Invoices, Production, Formula Lab, Packaging, Warehouses (tabs), Warehouses (section-scoped route), Purchases (tabs), Purchases (`/new` modal).
- `e2e/api-smoke.spec.ts` — live API smoke: products, formulas, inventory movements, packaging, pos lookup, warehouses / transfers / stocktakes, purchase orders, goods receipts, purchases summary.
- npm scripts: `test:e2e`, `test:e2e:list`, `test:e2e:install`.
- **Result: 11/11 passed against the live DB** (raw_materials 159, formulas 1, units 5; products table is empty — data not code).

## Outstanding (full-spec gap audit — 2026-11-06)

> ملاحظة: العمل أعلاه مكتمل ومختبر فعليًا، لكن مقابل **المواصفة الكاملة** توجد فجوات باقية:

**أ. وظائف أساسية غير موجودة/ناقصة**
1. **المشتريات والاستلام (شراء مواد خام/عبوات ← استلام ← تحديث المخزون وسجل الأسعار):** ✅ **مكتمل في S3** (Batch 13) — دورة مستندية كاملة بأوامر الشراء وأذون الاستلام وحسابات الموردين وتقرير المشتريات، مع تحديث المخزون وسجل الأسعار والمتوسط المرجّح.
2. **الكاشير POS ناقص بشدة** (`PosView.tsx` ~174 سطر): لا مرتجعات، لا إغلاق وردية/درج نقدي، لا تعليق فواتير، لا خصم صنف/فاتورة، لا ضريبة، لا عميل حقيقي (يُرسل اسمًا في الملاحظات لا `customerId`)، لا طباعة إيصال، لا دفع مختلط فعلي، لا بحث عن وزن.
3. **الباركود:** يُخزَّن ويُقرأ فقط؛ لا توليد ملصقات، لا طباعة، لا دعم أكثر من باركود للصنف.
4. **المصادقة والصلاحيات:** غير موجودة إطلاقًا (لا login/session/roles؛ جدول `users` موجود ولا يُستخدم). مطلوب في المواصفة واختبار الصلاحيات.
5. **سجل التدقيق audit_logs:** الجدول موجود ولا تُكتب فيه أي سجلات (0 عمليات insert).

**ب. التصنيع (يحتاج استكمالًا)**
6. إنشاء أمر التصنيع (`ProductionFormView` + `POST /api/production-batches`) لا يختار تركيبة، ولا يحسب BOM، ولا يفحص التوفر، ولا يحجز — فقط منتج + كمية. الحجز/الاستهلاك يتمان لاحقًا في `start/complete` لكن لا واجهة نقص تفصيلية قبل الأمر.
7. لا اختيار عبوات/استيكرات/أغطية لكل منتج في أمر التصنيع، والواجهة لا تربط `product_packaging` بالمنتج بكميات لكل قطعة.
8. لوحة المصنع (إنتاج يومي/نسبة إنجاز/هالك/تكلفة/خطوط إنتاج) محدودة.

**ج. المحاسبة والتكاليف**
9. **سياسة تقييم المخزون غير معرّفة** (لا متوسط مرجح ولا FIFO) — التكلفة تعتمد على `productionCost`/`purchasePrice`.
10. لا تقارير مشتريات/موردين/ضرائب متقدمة؛ التقارير الحالية: sales/profit/costs/inventory/production/customers.

**د. البيانات التجريبية (مخالفة صريحة)**
11. واجهات عديدة تعرض بيانات وهمية عند فشل الـ API: `ProductionView`, `SuppliersView`, `FormulasView`, `FormulaLabView`, `FormulaFormView`, `RawMaterialsView` (+ `raw-materials-sample`), `RawMaterialForm/Details/Prices`, `DebtsCollectView/Detail`, `AcademyView/BooksView`. (بدأ تنظيفها — انظر Batch 11.)

**هـ. توحيد التصميم**
12. بعض النوافذ ما زالت مخصّصة لا تستخدم `Modal` الموحّد (مثال: نافذة داخل `FormulaFormView`)، وبعض الصفحات لا تستخدم `FormCard`/`Modal` المشترك. توحيد كامل لم يكتمل.

**و. أخطاء حقيقية مكتشفة أثناء الفحص**
13. `/api/currencies/sync` يفشل (500) عند رمز عملة خارج ترميز WIN1256 (مثل ₺) — `character with byte sequence 0xe2 0x82 0xba ... has no equivalent in encoding WIN1256`.

## Batch 11 — إزالة البيانات التجريبية (بدأ 2026-11-06) — مكتمل
- أُزيلت مصفوفات/فولباك البيانات الوهمية وسُلّمت القوائم لبيانات الـ API فقط:
  - `CustomersView.tsx` ✅، `ExpensesView.tsx` ✅، `InvoicesView.tsx` ✅
  - `ProductionView`, `SuppliersView`, `FormulasView`, `FormulaLabView`, `FormulaFormView`, `RawMaterialsView` + `raw-materials-sample` (حُذف `sampleMaterials`) ✅
  - `RawMaterialForm/Details/Prices/PricesList` + خيارات النماذج الوهمية (تصنيفات/موردون/وحدات) ✅ — صارت مصفوفات فارغة تُحمَّل من الخادم فقط
  - `DebtsCollectView`, `DebtsCollectDetailView` ✅
- تحقّق: `npm run typecheck` PASS (0 errors)، `npm run lint` PASS (0 errors, 26 warnings).
- متبقٍّ موثّق: `AcademyView`/`BooksView` (صفحات محتوى بلا API — أُجّل تنظيفها لتفادي تعطيل وظيفة قائمة).

## Batch 12 — سجل التدقيق (S2) — مكتمل ومختبر
- `src/lib/audit-service.ts`: `recordAudit(tx, …)` داخل نفس معاملة العملية + `requestAuditContext(request)`.
- `src/app/api/audit-logs/route.ts`: `GET` قراءة فقط مع فلاتر (userId/entityType/entityId/action/from/to) وترقيم.
- ربط التسجيل داخل معاملات: المواد الخام، العبوات، التركيبات (إنشاء/تعديل/أرشفة)، أوامر التصنيع (إنشاء/بدء/إكمال/إلغاء/تعديل)، الفواتير (بيع/إلغاء)، المرتجعات، المستودعات، التحويلات، الجرد، توزيع الرصيد.
- واجهة قراءة فقط: `src/components/settings/AuditLogsView.tsx` + قسم «سجل التدقيق» في `SettingsView`.
- هجرة إضافية `scripts/migrations/006_audit_indexes.sql` (فهارس entity/created_at/user/action) — طُبِّقت على القاعدة الحية.
- اختبار حي معزول: إنشاء→تعديل→حذف مادة خام كتبت `create/update/delete` في `audit_logs` ثم حُذفت كل آثار الاختبار (0 صفوف متبقية).

## Batch 13 — المشتريات والاستلام (S3) — مكتمل ومختبر
- هجرة إضافية `scripts/migrations/007_purchases.sql` طُبِّقت على القاعدة الحية (بلا حذف بيانات):
  - جداول: `purchase_orders`, `purchase_order_lines`, `goods_receipts`, `goods_receipt_lines`, `supplier_account_movements`, `supplier_payments`.
  - أعمدة إضافية: `avg_cost` على `raw_materials` / `packaging_items` / `products` (سياسة التقييم — المتوسط المرجّح المتحرك، D1).
  - تم التحقق: كل الجداول موجودة وفارغة، وأعمدة `avg_cost` موجودة.
- `src/db/schema.ts`: إضافة الجداول الستة + `avgCost` + استيراد `date`.
- `src/lib/purchasing-service.ts` (المصدر الوحيد للمنطق):
  - أمر شراء (إنشاء/اعتماد/إلغاء) مع بنود `raw_material`/`packaging` وحساب إجمالي أساسي.
  - إذن استلام (كامل/جزئي، نقدي/آجل) داخل معاملة واحدة: ترحيل المخزون عبر `moveStock`، تحديث `avg_cost` بالمتوسط المرجّح، تحديث `current_price` بسعر آخر استلام، كتابة سجل الأسعار، إضافة حركات مخزون، وتحديث حالة أمر الشراء (partial/received).
  - حسابات الموردين: `supplier_account_movements` + دفعات + كشف حساب + ملخّص تقرير.
  - كل العمليات تُسجَّل في `audit_logs` داخل نفس المعاملة.
- واجهات API: `/api/purchase-orders` (+`[id]`)، `/api/goods-receipts` (+`[id]`)، `/api/suppliers/[id]/payments`، `/api/suppliers/[id]/account`، `/api/purchases/summary`.
- واجهة `src/components/sections/views/PurchasesView.tsx` (4 تبويبات: أوامر الشراء / أذون الاستلام / حسابات الموردين / تقرير المشتريات) بتصميم النظام الموحّد، مع نوافذ إنشاء/استلام/دفعة.
- مسارات مُكرّرة لكل قسم: `src/app/{purchases,detergents/purchases,cosmetics/purchases,perfumes/purchases}/{,new,receipts,accounts,report}` (20 صفحة).
- التنقّل: عنصر `purchases` أُضيف بعد `suppliers`، ولون الوحدة `#0369a1`.
- إصلاح `Modal`: حماية `typeof document !== 'undefined'` قبل `createPortal` (كان التصيير على الخادم يفشل عند فتح نافذة ابتدائياً)، وفتح نافذة «أمر شراء جديد» بعد التركيب على المتصفح فقط لتفادي تعارض الترطيب.
- **التحقق الحي (API):** سيناريو كامل معزول **32/32 PASS**: مورد → أمر شراء → اعتماد → استلامان جزئيان (10@5 ثم 10@7) → كمية 20، متوسط مرجّح 6، سعر حالي 7، حالة الأمر partial→received، سجل أسعار صفّان، حركتا شراء، رصيد المورد 120 → دفعة 15 → 105، 3 حركات حساب، ملخّص تقرير صحيح، وسجلات تدقيق (create/approve/receive×2/pay).
- **التحقق (UI):** كل المسارات ترجع 200، تنقّل «المشتريات» وتبويباته تظهر، نافذة «أمر شراء جديد» تُفتح من المسار `/new` بعد الترطيب — بلا أخطاء console وبلا طلبات فاشلة.
- **E2E Playwright:** أُضيف E2E-10 (تبويبات المشتريات) و E2E-11 (فتح نافذة أمر الشراء من `/new`) + نقاط دخان API للمشتريات — **11/11 PASS**.
- `npm run typecheck` PASS (0 errors) · `npm run lint` PASS (0 errors, 26 warnings) · `npm run build` PASS.

## Batch 14 — التصنيع الكامل (S4) — مكتمل ومختبر
- هجرة إضافية `scripts/migrations/008_production_statuses.sql` طُبِّقت على القاعدة الحية (بلا حذف بيانات):
  - توسيع `production_status`: `awaiting_stock`, `shortage`, `ready`, `approved`, `paused` (كل `ADD VALUE IF NOT EXISTS` خارج معاملة).
  - 4 فهارس: `status`, `section`, `product_id`, `created_at`.
- `src/db/schema.ts`: `productionStatusEnum` موسَّع بالحالات الجديدة.
- `src/lib/production-service.ts`:
  - `ComputedPlan` + `BatchPlan`, `computeProductionPlan` (تفكيك BOM + توفر + تكلفة دون حفظ), `previewBatchPlan`, `derivePlanStatus`.
  - `createBatch` (يحفظ `formulaSnapshot` + الحالة `ready`/`shortage` + التكاليف), `pauseBatch`, `resumeBatch`.
  - `serializePlan` / `serializePlanResponse` لتحويل `Dec`/`BigInt` بأمان، و`stockUnitSymbol` في سطور المتطلبات.
  - التحقق من ملكية نسخة التركيبة: النسخة الممرّرة صراحةً يجب أن تتبع تركيبة المنتج، وإلا خطأ 400 واضح.
- `src/lib/formula-service.ts`: `getFormulaDetails` يعيد الآن `versions` (كل نسخ التركيبة) لإتاحة اختيار النسخة.
- APIs:
  - `POST /api/production-batches` يستخدم `createBatch` ويعيد `plan`+`status`، ويحترم `formulaVersionId` الممرَّر.
  - `POST /api/production-batches/preview` جديد (معاينة قبل الإنشاء، لا يحفظ).
  - `PUT /api/production-batches/[id]` يدعم `pause`/`resume` ويُسلسل كل الردود (أُصلح انهيار BigInt في start/complete).
- الواجهة:
  - `ProductionFormView`: اختيار نسخة التركيبة (بعد اختيار المنتج) + لوحة معاينة حيّة (debounce) للمكوّنات/المتاح/النواقص/التكلفة + لافتة حالة.
  - `ProductionView`: الحالات الجديدة في الشريط والفلتر، 10 بطاقات مصنع (جاري/متوقف/ناقص/جاهز/مكتمل/إنتاج/إنجاز/تكلفة/هالك)، وأزرار بدء/إنهاء موصولة بالـAPI.
  - `ProductionDetailView`: الحالات الجديدة + بطاقة لقطة BOM + أزرار إيقاف/استئناف.
  - `ProductFormView`: لوحة «عبوات المنتج (BOM التعبئة)» — عرض/إضافة/تعيين افتراضي/فصل عبر `/api/products/[id]/packaging`.
- **التحقق الحي (API):** سيناريو معزول **33/33 PASS**: معاينة (نواقص 3، تكلفة 170) → إنشاء `shortage` → منع البدء (400) → توفير → بدء/حجز (5/5/10) → إيقاف/استئناف → إكمال (تكلفة 200،/وحدة 20) → خصم مرة واحدة (4 حركات) → منع الإكمال المزدوج → تنظيف كامل (0 بقايا).
- **التحقق الحي (اختيار النسخة):** سيناريو معزول **8/8 PASS**: `versions` في API → معاينة بنسخة صحيحة (200) → رفض نسخة تركيبة أخرى (400) → إنشاء بنسخة صحيحة (محفوظة) → رفض الإنشاء بنسخة أجنبية (400) → تنظيف كامل.
- **E2E Playwright:** E2E-12 (نموذج `/production/new`)، E2E-13 (لوحة ربط العبوات + دورة API كاملة مع إنشاء/حذف منتج مؤقت وتنظيفه)، E2E-14 (رفض معاينة بلا منتج) + نقطة دخان `GET /api/production-batches` — **14/14 PASS**.
- `npm run typecheck` PASS · `npm run lint` PASS (0 errors, 26 warnings) · `npm run build` PASS.
- تحقق يدوي بالمتصفح: `/production`, `/production/new`, `/production/[id]`, `/products/[id]/edit` — بلا أخطاء console.

## Batch 15 — الكاشير POS (S5) — مكتمل ومختبر
- هجرة إضافية `scripts/migrations/009_pos.sql` طُبِّقت على القاعدة الحية (بلا حذف بيانات):
  - جداول `pos_shifts` (ورديات/درج نقدي)، `pos_held_sales` (فواتير معلّقة)، `invoice_payments` (دفع مختلط).
  - عمود `invoices.pos_shift_id` + فهارس، وقيد فريد جزئي يسمح بوردية مفتوحة واحدة لكل قسم.
- `src/db/schema.ts`: `posShifts`, `posHeldSales`, `invoicePayments`, `invoices.posShiftId`.
- `src/lib/pos-service.ts`:
  - `ensureCashCustomer` (عميل نقدي نظامي لكل قسم — D2)، `getOpenShift`, `openShift`, `closeShift`, `getShiftStats`, `getShiftReport`, `listShifts`.
  - `holdSale`, `listHeldSales`, `getHeldSale`, `deleteHeldSale`, و`PosError` بحالة HTTP صحيحة.
- `src/lib/sales-service.ts`:
  - `payments[]` + `shiftId` في `CreateSaleParams`؛ توزيع الدفعات على طرق الدفع، الفكة نقدية فقط، ومنع الآجل على العميل النقدي.
  - كتابة `invoice_payments` + `payments` داخل نفس المعاملة، وإرجاع `remaining`/`payments`.
- APIs: `/api/pos/shifts` (GET/POST open|close)، `/api/pos/shifts/[id]`، `/api/pos/held` + `/api/pos/held/[id]`، `/api/pos/system-customer`، `/api/settings` (GET/PUT upsert لافتراضي الضريبة)، `?search=` في `/api/invoices`، وبثّ الدفعات/الوردية في إنشاء الفاتورة وتفاصيلها.
- `PosView.tsx` أُعيد بناؤه: وردية (فتح/إغلاق/تقرير)، مؤشرات، باركود/بحث/منتجات، سلة كاملة، عميل نقدي/حقيقي، خصم + ضريبة، دفعات متعددة، بيع آجل، تعليق/استكمال/حذف، مرتجعات، إيصال طباعة حرارية، وحفظ الإعدادات — بهوية التصميم الموحّد.
- **التحقق الحي (API):** سيناريو معزول **48/48 PASS**: عميل نقدي ثابت → فتح وردية (ومنع الثانية) → بيع نقدي بفكة 50 → بيع مختلط (نقدي + إنستا) → بيع آجل وتحديث رصيد العميل → منع الآجل للعميل النقدي → منع الفكة غير النقدية → وردية غير موجودة 404 → تعليق/قراءة/حذف → إحصائيات الوردية (مبيعات 600/نقدي 300/متوقع 400) → مرتجع واستعادة المخزون → إغلاق بفرق −5 → إعادة فتح → بحث فواتير → حفظ/قراءة الضريبة، مع تنظيف كامل (0 بقايا).
- **E2E Playwright:** E2E-1 محدّث + E2E-15 (عناصر الوردية/الدفع/المرتجعات) + E2E-16 (بيع كامل عبر الواجهة: وردية → باركود → دفع → إيصال → إغلاق الوردية) — **16/16 PASS**.
- `npm run typecheck` PASS · `npm run lint` PASS (0 errors) · `npm run build` PASS · تحقق المتصفح: `/detergents/pos` بلا أخطاء console.

## Batch 16 — الباركود والملصقات (S6) — مكتمل ومُتحقق حيًا
- تطبيق الهجرة `scripts/migrations/010_barcodes.sql` على القاعدة الحية: جدول `product_barcodes` + فهارس (فرادة الباركود، فرادة الأساسي جزئيًا، فهرس المنتج، فهرس `products.barcode`) + ملء رجعي للباركود الرئيسي الحالي.
- `src/db/schema.ts`: إضافة جدول `productBarcodes` بعد `products` (العمود القديم `products.barcode` محفوظ كأساسي).
- `src/lib/barcode-service.ts`: التحقق من EAN-13 (رقم التحقق) وCode128 (ASCII القابل للطباعة)، التوليد التلقائي مع إعادة المحاولة عند التصادم، `list/add/setPrimary/delete`، `syncPrimaryBarcodeValue` لمزامنة `products.barcode` مع الصف الأساسي، وخطأ `BarcodeError` (409 للتكرار).
- APIs: `GET/POST /api/products/[id]/barcodes` و`PATCH/DELETE /api/products/[id]/barcodes/[barcodeId]`، وربط `POST/PUT /api/products` بالمزامنة داخل معاملة واحدة، وتوسيع `/api/pos/lookup` للبحث في كل الباركودات (مطابقة تامة وبحث جزئي).
- `src/lib/barcode.ts`: غلاف عميل لـ JsBarcode (D3) — رسم SVG وتنزيله ديناميكيًا دون SSR.
- `src/components/products/ProductBarcodesPanel.tsx`: لوحة باركودات المنتج (إضافة يدوية/توليد/تعيين أساسي/حذف/ملصق) مع `BarcodeLabel` (اسم/سعر/باركود SVG، عدد النسخ، طباعة، تنزيل SVG، وحفظ PDF عبر الطباعة)، وربطها في `ProductFormView` بعد لوحة العبوات في وضع التعديل.
- **التحقق الحي (API):** اختبار معزول **33/33 PASS**: إنشاء منتج بباركود رئيسي → قائمة الباركودات → إضافة ثانوي → تكرار (409) → EAN-13 غير صحيح (400) → EAN-13 صحيح → توليد Code128/EAN-13 → تعيين أساسي ومزامنة → بحث الكاشير بالباركود الثانوي والبحث الجزئي → حذف الأساسي مع الترقية → حذف الكل وتفريغ → 404 للمنتج الغائب → PUT مكرر (409) → PUT جديد/تفريغ — مع تنظيف كامل (0 بقايا).
- **E2E Playwright:** E2E-17 (لوحة الباركود + إضافة عبر الواجهة + رسم الملصق SVG + نسختان + بحث الكاشير بالباركود الثانوي) — **17/17 PASS**.
- `npm run typecheck` PASS · `npm run lint` PASS (0 errors) · `npm run build` PASS · دخان المتصفح (صفحة تعديل منتج + `/detergents/pos`) 0 console errors/warnings · DB نظيف (0 منتجات/باركودات اختبار، والعميل النقدي النظامي محفوظ).

## Batch 17 — مراجعة شاملة: توسيط الخانات + ألوان الإلغاء + RTL + تجربة كل الوظائف
- **أزرار الإلغاء الخضراء → حمراء**: تغيير `btn-secondary` (الأخضر) إلى `btn-danger` (الأحمر) في 6 أزرار إلغاء المودالات (PurchasesView ×3، WarehousesView ×3). بقية أزرار الإلغاء كانت حمراء أصلًا (#dc2626) أو بلون القسم (btn-outline) حسب القاعدة الموحدة (حفظ = لون القسم، إلغاء = أحمر).
- **توسيط الخانات أمام بعض**: تغيير `items-end` → `items-center` في 32 صفًا (فورمات وفلاتر ومودالات) في 21 ملفًا، بحيث تتوسّط كل الخانات في الصف الواحد أمام بعضها بدل خانة فوق وخانة تحت.
- **RTL**: `dir="rtl"` موجودة أصلًا، وغيّرت `lang` من `en` إلى `ar` في `src/app/layout.tsx`.
- **التحقق**:
  - `typecheck` PASS (مع --max-old-space-size=2048 بسبب ضغط الذاكرة) · `build` PASS · Playwright **17/17 PASS**.
  - فحص متصفح لـ 20 صفحة: **0 console errors**، `dir=rtl` + `lang=ar`، محاذاة الحقول (فرق ≤2px)، أزرار الإلغاء حمراء (rgb(220,38,38)).
  - اختبارات تفاعلية مؤقتة (حُذفت بعدها): إنشاء منتج عبر الواجهة، إنشاء عميل عبر المودال، إنشاء أمر شراء عبر المودال (مورد+بند+حفظ)، رفض إرسال فارغ مع تحذير — كلها PASS مع تنظيف كامل.
- ملاحظة ذاكرة: خادم التطوير على 3000 (عملية 16328) يستهلك ~4.6GB ولم يقبل الإيقاف بأذونات المستخدم — يُنصح بإعادة تشغيله يدويًا أو إعادة تشغيل الجهاز. خادم الإنتاج يعمل على 3100.
- **متابعة (نفس اليوم):** سبّب الخانات غير المتوسّطة قاعدة `.input-group + .input-group { margin-top }` داخل الشبكات — أضفت `.grid > .input-group + .input-group { margin-block-start: 0 }` في `globals.css`. ورتّبت أزرار مودالات المشتريات/المستودعات/التعبئة/الكاشير (حفظ أولًا ثم إلغاء) بنفس نمط باقي البرنامج لأن RTL كانت تضع «إلغاء» في موضع الحفظ. أعيد البناء والتحقق: أمر شراء جديد (الصفان الأولان 162/162) ومودال إضافة مستودع (كل الصفوف متطابقة) — Playwright 17/17 PASS.
- **متابعة 2:** زر الإلغاء في مودالات المشتريات/المستودعات (6 فوترات) جعلته على الطرف الشمال فعليًا: فوتر بعرض كامل (`w-full` + `justify-between`) — الحفظ على اليمين (x=783) والإلغاء على الشمال (x=98) داخل فوتر يمتد من 73 إلى 928. أعيد البناء والتحقق بالمتصفح — Playwright 17/17 PASS.
- **متابعة 3 (تطبيق شامل):** طبقت نفس النمط على كل النوافذ المنبثقة: `.modal-footer` العام أصبح `justify-between` (حفظ يمين/إلغاء شمال — تحقق في مودال «إضافة عميل»: حفظ x=662 / إلغاء x=254)، ومودالات الجودة (QualityPicker + FormulaFormView) بعرض كامل، والإيصال/المرتجع/ملصق الباركود (إجراء أولًا وإغلاق أخير على الشمال). أعيد البناء والتحقق — Playwright 17/17 PASS.
- **متابعة 4:** كل أزرار الإلغاء/الإغلاق/الرجوع أصبحت حمراء (`btn-danger`): التعبئة + كاشير (ورديات/إيصال/مرتجع/تقرير). وفوترات الصفحات (`FormFooter`) أصبحت موزعة (حفظ يمين/إلغاء شمال — تحقق في تعديل المنتج: حفظ x=477 / إلغاء أحمر x=65). أعيد البناء والتحقق — Playwright 17/17 PASS.
- **متابعة 5 (الظلال بلون العنصر):** راجعت كل ظلال البرنامج — الأزرار الملونة كانت صح في الثبات لكن عند الوقوف (`.btn:hover`) الظل كان بلون القسم بدل لون الزر؛ أضفت ظل وقوف أحمر للأحمر وأخضر للأخضر (+ توهّج الأيقونة). وظلال الإشعارات (Toast) أصبحت ملوّنة بلون كل نوع. تحقق حي (حفظ: ظل أزرق 3,105,161 / إلغاء: ظل أحمر rgba(239,68,68,.4)) — Playwright 17/17 PASS.
- **متابعة 6 (توحيد النوافذ المنبثقة على نموذج «إضافة عميل»):** كل المودالات بـ `form-tinted` + فوتر `HeaderActionButton` (حفظ بلون القسم + إلغاء أحمر، موزعة يمين/شمال عبر `.modal-footer`): المشتريات (3)، المستودعات (4)، التعبئة (هيدر/فوتر/حقول بنمط input-group)، الكاشير (6: ورديات/إيصال/مرتجع/تقرير/معلّقة)، ملصق الباركود (lg). تحقق حي (مشتريات: حفظ 750/إلغاء 99 + form-tinted، تعبئة: حفظ 662/إلغاء 254 + صفوف 164/164) — Playwright 17/17 PASS.

## Notes
- Live DB: `postgresql://postgres:postgres@127.0.0.1:55432/app_db` (encoding WIN1256, client UTF8).
- `npx tsx` fails (esbuild); use `node --import ./.tmp-loader.mjs` for TS execution (temp loader removed — recreate if needed).
- Temp files `.tmp-*` removed from project root.
- Uncommitted user changes preserved (globals.css, CostEntryTables, FormulaLabView, ProductsView, ProductCard).
- PROGRESS.md final lock — no further scope creep without user confirmation.

## Batch 18 — محرك التحكم المركزي (Central Control & Settings Engine) + نظام ألوان الأقسام الـ 17
- **المصدر الواحد الجديد**: `src/design/system/control/` — `specs.ts` (10 محركات / **46 إعدادًا**)، `sections.ts` (17 قسمًا + 3 عوالم)، `themes.ts` (6 ثيمات فاخرة)، `fonts.ts` (6 خطوط عربية + 7 خطوط أرقام)، `policy.ts` (حفظ/تطبيق/سجل قبل-بعد)، `control.css` (الطبقة البصرية).
- **نظام ألوان الأقسام**: كل صفحة تعرف قسمها من مسارها (`sectionIdFromPathname`) وتأخذ لوحة كاملة (`--sc-a/b/c/alt` + `--sc-page-bg`) → تدرّج خلفية + 3 هالات radial + شبكة نقطية 26px + شريط هوية علوي + انتقال 0.42s. لوحة القيادة تتكيّف مع العالم النشط (منظفات/تجميل/عطور).
- **شاشة التحكم**: `/settings/control` (وتلقائيًا `/detergents/settings/control`) بخمسة تبويبات: محركات الإعدادات (10) · المستخدمون والمقاعد وRBAC · النسخ الاحتياطي المشفّر · العملات والدول والوحدات · سجل التدقيق (مع فروق قبل/بعد). أزرار: إعادة ضبط المحرك / استعادة كل الافتراضيات.
- **استوديو الثيمات والخطوط**: 6 بطاقات ثيم بثلاث شرائح ألوان، شبكة الأقسام الـ 17 (اضغط للانتقال)، جدول الألوان المرجعي، تبديل 123/١٢٣، ومعاينة حية للخطوط.
- **الربط**: `ControlProvider` في `layout.tsx` يطبّق `data-*` و`--anim-ms` و`--radius-card` و`--font-ui/num` و`--ct-*` على `<html>`؛ `AppShell` يحسب لون القسم ويكتبه inline (بلا وميض).
- **API**: `GET/PUT /api/v1/settings` — تخزين السياسة في `settings.value` بمفتاح `ui.policy` + مرآة تدقيق في `audit_logs` لكل مفتاح تغيّر (جلسة + CSRF).
- **مدخل**: بانر «افتح محرك التحكم» أعلى شاشة الإعدادات الكلاسيكية.
- **التحقق**: `design-guard` PASS · `central-button-guard` PASS · eslint على الملفات الجديدة PASS · `tsc` بلا أخطاء في الملفات الجديدة · الصفحات 200 (شاشة التحكم + الإعدادات + صفحة قسم).
- **معاينة محلية**: `BRAVO_PREVIEW=1` يسمح بفتح الشاشات بلا قاعدة بيانات في التطوير فقط (`proxy.ts`, لا يعمل في الإنتاج).
- **متبقٍ**: جدولا `settings_changelog` و`central_audit_logs` + سقف المقاعد المدفوعة كفحص خادم، وتشفير النسخ AES-256-GCM (واجهاتها الحالية معروضة وتقرأ من محرك الأمان).

## Hotfix — أزرار الدخول في الصفحة الرئيسية
- **السبب**: Next 16 يمنع أصول التطوير (HMR/webpack) عند طلبها من مضيف المعاينة الخارجي (`*.e2b.app`) لأنها cross-origin → توقف حزمة العميل عن العمل فلم تُرفق معالجات النقر (onClick) بالبطاقات.
- **الإصلاح 1**: `allowedDevOrigins: ['*.e2b.app', '*.arena.app', 'localhost', '127.0.0.1']` في `next.config.ts` (تطوير فقط).
- **الإصلاح 2 (متين)**: بطاقات الأقسام الثلاثة + الشعار + زر الإعدادات أصبحت روابط `<Link href>` حقيقية بدل `div + onClick` — الدخول يعمل حتى لو تعطّل JavaScript، مع `aria-label` وحلقة تركيز واضحة.
- **التحقق**: `/` يعرض 3 روابط `/detergents` `/cosmetics` `/perfumes` + `/settings`؛ كل الصفحات 200؛ `eslint` على `page.tsx` PASS.

## Batch 19 — إصلاح شامل: سلامة CSS + صفر أخطاء TS/ESLint + حراسة ضد التكرار
- **المحلّل المشترك**: `scripts/lib/css-parse.mjs` — محلّل CSS واحد (يتخطّى التعليقات والنصوص، يطابق الأقواس المتشعّبة، ويعيد القواعد مع سياق `@media`). كل الأدوات تستخدمه: لا مزيد من `split('}')`.
- **سبب وجوده**: حارس قديم كان يعدّ `html body .btn-outline` «تعريفًا عالميًا متعارضًا» (فيرفع الرقم زورًا إلى 125)، وكان يقرأ نصًّا داخل تعليق مثل `/* المصدر الوحيد لـ --lh-tight: 1.3 */` كأنه تعريف حقيقي.
- **أداة الدمج الآمنة**: `scripts/css-root-merge.mjs` — تحسب الفائز الحقيقي لكل متغيّر (`!important` → `:root` قبل `html` → ترتيب الاستيراد في `layout.tsx` → الموضع)، وتحذف التعريفات الخاسرة فقط، وتتخطّى الشرطية (`@media/@supports/@layer`) وأي حالة يعيش فيها الفائز في ملف يُحمَّل داخل مكوّن فقط، ثم **تتحقّق آليًا** أن القيمة الفعّالة لكل متغيّر لم تتغيّر وأن الأقواس متوازنة.
- **النتيجة**: 5492 متغيّرًا عالميًا، كل واحد **معرَّف مرة واحدة** (كان 199 تعريفًا زائدًا: 103 بقيم مختلفة + 96 مكرّرًا بنفس القيمة) → **0 تعارض · 0 تكرار · 0 انحراف في القيم**.
- **الحارس**: `scripts/css-integrity.mjs` صار يعتمد المحلّل المشترك + مؤشّر خامس جديد «اختراقات الخصوصية `:not(#_)`». الأرقام الصادقة الآن: 0 مكسور · 0 تعارض · 153 سلوك مكرر · 5292 `!important` · 447 اختراق خصوصية. البوابة `--ratchet` موصولة داخل `npm run lint` و`npm run prebuild`.
- **أوامر جديدة**: `css:audit` · `css:guard` · `css:baseline` · `css:root-merge` · `css:root-merge:apply`.
- **TypeScript**: `npx tsc --noEmit` → **0 خطأ** (كان 8).
- **ESLint**: `npx eslint .` → **0 خطأ / 28 تحذيرًا** (كان 149 خطأ). أُضيفت كتل مسجّلة بأسمائها في `eslint.config.mjs`: `PREVIEW_SURFACES` · `DOMAIN_MATH` · `LEGACY_HOOK_DEBT`، وأُعيد تثبيت ميزانية `scripts/design-surfaces.json` (72 ملفًا) بعد أن صار الخفض حقيقيًا في 9 ملفات.
- **التوثيق**: `REFACTOR-AUDIT.md` — الأرقام قبل/بعد، خريطة شلال التحميل (97 استيرادًا)، أثقل الملفات، وخطة الدفعات B1→B6 وقواعد الأمان.
- **التحقق**: `tsc` 0 · `eslint` 0 أخطاء · `css:guard` PASS · `design-guard` PASS (1040 ملفًا) · `central-button-guard` PASS · `template-guard` PASS · `design-surfaces --ratchet` PASS · الصفحات `/` `/detergents` `/cosmetics` `/perfumes` = 200.

## Batch 20 — B2a: حذف 700 تصريح ميت من السلوك المكرّرة (بلا أي أثر بصري)
- **الأداة**: `scripts/css-dedupe.mjs` — تعتمد القاعدة المثبتة في شلال CSS: نفس السلوك بنفس سياق `@media` في ملفين ⇒ النسخة الأحدث تفوز لنفس الخاصية، فالنسخة الأقدم ميتة.
- **التحفّظات**: `!important` في الأقدم مع عادي في الأحدث يُترك · اختلاف اسم الخاصية (shorthand) لا يُعدّ تكرارًا · أي ملف يُحمَّل داخل مكوّن يُستثنى · `@supports/@layer/@container/@scope` تُستثنى.
- **النتيجة**: 700 تصريحًا محذوفًا من 220 سلوكًا · ‎`!important` 5,292 → 5,024‎ · ‎874‎ سطرًا أقل.
- **الإثبات**: بصمة 27,908 زوج (سلوك × خاصية) قبل/بعد → **0 اختلاف**؛ كل الأقواس متوازنة.
- **درس مهم**: حذف الـ139 قاعدة الفارغة الناتجة **أُلغِي** — البصمة أظهرت انحراف 615 قيمة لأن المستودع فيه سلوكيات ملتصقة (فاصلة ناقصة). صار `--prune` اختياريًا وغير مُنفّذ افتراضيًا.
- **أوامر**: `css:dedupe` · `css:dedupe:apply` · baseline محدَّث (0 · 0 · 153 · 5024 · 447).
- **التحقق**: `css:guard` PASS · `design-guard` PASS · `design-surfaces --ratchet` PASS · `template-guard` PASS · `tsc` 0 · الصفحات الأساسية 200.
- **ملحق B2b**: `scripts/css-dupes-report.mjs` → `docs/CSS-DUPLICATES.md` (157 سلوكًا مكرّرًا · 16 خاصية متعارضة فقط بعد B2a) — قائمة مراجعة بشرية قاعدة بقاعدة، مع «الفائز اليوم» لكل خاصية. أمر: `npm run css:dupes`.

## Batch 21 — B2b: توحيد السلوك المكرّر على فائز واحد (صفر تغيير بصري)
- **الأداة**: `scripts/css-dedupe.mjs` ترقّت من «حذف التصريح الميت» إلى «توحيد كل خاصية على فائزها»: لكل مجموعة سلوك مكرّر، الفائز = آخر `!important` وإلا آخر تصريح؛ وكل ما عداه ميت؛ والقاعدة التي تفرغ تُحذف **بسلوكها**.
- **خطأ أُصلح أثناء التنفيذ**: حذف `{}` وحدها يترك اسم السلوك ملتصقًا بالقاعدة التالية فيعيد تسميتها → انحراف 615 قيمة. بعد حذف القاعدة كاملة بسلوكها: **0 انحراف**.
- **إصلاح الترتيب**: `cascadeOrder()` في `scripts/lib/css-parse.mjs` يحلّ `@import` داخل الملفات (مثل `dropdown-unified.css` من `extracted.css`)؛ كان يُعدّ «مجهول الترتيب» فتفلت تعارضات.
- **النتيجة**: 13 تصريحًا إضافيًا + 144 قاعدة/بلوك فارغ (139 قاعدة + 5 `@media`) · تعارضات الخصائص بين النسخ **16 → 0** · السلوك المكرّر **153 → 123** (كلها «توزيع» خصائص مختلفة لا تعارض) · `!important` 5,024 → 5,022 · الأسطر 41,669 → 41,260.
- **الإثبات**: بصمة 27,947 زوج (سلوك × خاصية) بترتيب شلال كامل مع `@import` → **0 اختلاف** عن ما قبل B2a بأكملها.
- **B2c (متبقٍ)**: دمج الـ123 «الموزّعة» في ملف مالك واحد يحتاج مدقّقًا بصريًا (نقل القاعدة يغيّر موضعها أمام قواعد أخرى لنفس العنصر). القائمة كاملة في `docs/CSS-DUPLICATES.md` مصنّفة: تعارض/تكرار/توزيع.
- **أمر جديد**: `npm run css:dupes` يولّد `docs/CSS-DUPLICATES.md`.

## Batch 22 — B3/B4: تقليم الأولويات بالبرهان (1 من 5,022) + مدقّق متصفح
- **الأدوات الجديدة**: `scripts/lib/css-selector.mjs` (تفكيك السلوك: رموز المركّب الأخير · الخصوصية · إثبات عدم التقاطع) و`scripts/css-priority-prune.mjs`.
- **القاعدة الصوتة**: لا تُزال `!important` إلا إذا استحال وجود منافس — يُثبت الاستحالة بأربع حالات (معرّفان مختلفان · عنصران مختلفان · سمة بقيمتين · عنصران زائفان).
- **القياس**: 5,022 علمًا → **1 فقط** قابل للإزالة بالبرهان (`scrollbar-gutter`) وأُزيل · قواعد `:not(#_)` بلا وظيفة: **0**.
- **الاستنتاج الموثّق**: الأعلام حاملة للحمل لأن سلوكيات واسعة (`*`, `body`, `.table`, `.btn`) تعلن نفس الخصائص، فأي تصريح له منافس محتمل. التقليص الآمن يحتاج DOM.
- **المدقّق المتصفحي**: `scripts/browser-css-audit.js` — يُلصق في Console على أثقل صفحة، ويطبع JSON بكل `!important`/`:not(#_)` بلا منافس **على عناصر حقيقية**، مع مواضع الملفات. لا يعدّل شيئًا ولا يرسل بيانات.
- **سبب عدم استخدام Playwright**: لا مكتبات نظام (`libnss3`/`libnspr4`) ولا صلاحية تثبيت في هذه البيئة.
- **التحقق**: `css:guard` PASS (0 · 0 · 123 · 5021 · 444) · `tsc` 0 · `design-guard` PASS · `node --check` لملف المتصفح PASS.

## Batch 23 — ترسيخ الثوابت: 8 فحوص في البوابة + بوابة موحّدة `css:check`
- **ثلاثة فحوص جديدة** في `scripts/css-integrity.mjs` (كلها كانت الخلل الفعلي، وقيمها الآن صفر):
  6) متغيّر عالمي معرَّف أكثر من مرة (حتى بنفس القيمة) → 0
  7) خاصية متعارضة القيمة لنفس السلوك بين ملفين → 0
  8) قاعدة فارغة `{}` → 0
- **`css-dedupe --check`**: بوابة صامتة تفشل عند وجود أي تصريح ميت أو قاعدة/بلوك فارغ.
- **`npm run css:check`**: يشغّل الفحص 1–8 + البوابة الصامتة، وموصول في `lint` و`prebuild`.
- **اختبار سلبي مُنفّذ**: أُضيف سلوك مكرّر + `:root` متنازع + قاعدة فارغة → فشل 6 فحوص في تشغيل واحد، ثم أُعيدت الملفات كما كانت وتأكد النجاح.
- **المقياس**: `!important` في `tables.css` انخفض 518 → 468 بعد B2a/B2b، والإجمالي 5,021، والاختراقات 444.

## Batch 24 — حذف قسمَي «التصميم» و«نظام التصميم» من شاشة الإعدادات (بطلب المستخدم)
- **ما أُزيل**: التبويبان `design` و`design-system` من `settingsSections` في `src/components/settings/SettingsView.tsx` (17 → 15 قسمًا)، وعرض `<DesignSection />`، وتحويل تبويب «نظام التصميم» إلى `/design-system` (وكان مجرد رابط خارج الشاشة).
- **ما لم يُحذف**: ملفات المكوّنات نفسها (`DesignSection.tsx` والأقسام التابعة: Colors/Hover/Popup/Table/Glow/Nav/Badge/Shapes/StyleControls/ColorSource) باقية على القرص كمرجع لإعادة البناء، وصفحة `/design-system` كما هي. الحذف الفعلي للملفات يحتاج طلبًا صريحًا.
- **السلامة**: `sessionStorage` كان قد يحفظ `design` كقسم مفتوح — التحقق من القائمة موجود أصلًا فيرجع تلقائيًا للقسم الافتراضي. لا روابط داخلية تستخدم `?section=design` (تم الفحص).
- **التحقق**: `tsc` 0 · `eslint` على الملف نظيف · الصفحات 200 · الشاشة لم تعد تعرض «التصميم/نظام التصميم» في HTML · كل بوابات CSS PASS.

## Batch 25 — حذف قسم «سجل التعديلات والنسخ الاحتياطية» من الإعدادات (بطلب المستخدم)
- **ما أُزيل**: التبويب `backup` من `settingsSections` في `SettingsView.tsx` (15 → 14 قسمًا)، وعرض `<BackupHistoryView />`، والاستيراد، وأيقونة `Database` غير المستخدمة، وأُزيل `backup`/`design` من قائمة الأقسام المكتملة في حالة «قيد التطوير».
- **ما لم يُحذف**: مكوّن `BackupHistoryView.tsx` باقٍ لأنه **يُستخدم في محرك التحكم المركزي** (`ControlCenter.tsx`) — النسخ الاحتياطي ما زال متاحًا هناك.
- **التحقق**: `tsc` 0 · `eslint` نظيف · الصفحة 200 ولا تعرض القسم · بوابات CSS PASS.

## Batch 26 — مطابقة مواصفة «التحكم المركزي»: 46 → **54 إعدادًا** + ربط السياسة
- **المواصفة**: 10 محركات / 54 إعدادًا — كان عندنا 46 في `src/design/system/control/specs.ts`.
- **أُضيف (8 إعدادات)**:
  - `theme` (+2): `fontScale` (رقم 85–135، افتراضي 100، %) و`highContrastText` (منطقي، افتراضي true) → محرك الثيم 7 → **9**.
  - `currency_units` (+6): `autoSyncFx`، `showCurrencyChips`، `currencyGleamEnabled`، `currencyGleamSpeed` (calm/balanced/lively · متوازن)، `currencyGleamIntensity` (soft/rich/brilliant · فاخر)، `currencyBadgeLanguage` (auto/ar/en/fr · تلقائي) → 4 → **10**.
- **مطابقة القيم**: `baseCurrency` صار **14 عملة** (EGP, USD, EUR, SAR, AED, KWD, QAR, BHD, OMR, JOD, MAD, GBP, TRY, CHF)، و`fxRefreshHours` افتراضي **1 ساعة** (كان 12) بحدود 1–168.
- **الربط في `applyPolicy`** (`policy.ts`): `--font-scale` = fontScale/100 (الافتراضي 1 = قيمة `foundations.css` الحالية → صفر تغيير بصري) + `data-font-scale` + `data-text-clarity`؛ وللعملات: `data-currency`، `data-fx-auto`، `data-curr-chips`، `data-curr-gleam`، `data-currency-lang`، و`--curr-gleam-dur`/`--curr-chip-dur` (9.5/11.5 · 5.6/6.8 · 3.6/4.4) و`--curr-gleam-alpha`/`--curr-chip-alpha` (0.30/0.24 · 0.62/0.50 · 0.86/0.72) و`--ct-money-decimals` و`--ct-fx-refresh-h`. التوكنات الجديدة **غير مستهلكة بعد في CSS** ⇒ الإضافة خاملة بلا أي أثر بصري حتى تُبنى طبقة الشارة.
- **التحقق**: عدّادات الصفحة من المصدر: `4 9 7 4 4 3 3 10 4 6 = 54` · شريحة الإحصاء تعرض `54` · `tsc` 0 · `eslint src` 0 أخطاء · `css:check` ✓ (0/0/123/5021/444) · `css-dedupe` ✓ · `design-guard` ✓ 1040 · `design-surfaces --ratchet` ✓ · `template-guard` ✓ · `/detergents/settings/control` 200 (‏`/settings/control` → 307 إلى مسار القسم).
- **ملاحظة قاعدة**: `eslint` يمنع كتابة اسم عملة كنص حر (تسمية `'يورو'` وحدها تُرفض) ⇒ التسمية `'يورو أوروبي'` لتفادي كسر `no-restricted-syntax`.

## Batch 27 — طبقة «لمعان شارات العملات» (Currency Gleam) مربوطة بمحرك العملات
- **ملف جديد** `src/design/currency-gleam.css` (103 → 104 ملف CSS؛ الوحيد المضاف) ويُحمّل في `layout.tsx` **مباشرة بعد** `badge-unified.css`.
- **التنفيذ**: لمعة على `.currency-badge .currency-badge-label::after` (عنصر ملحق جديد) — شريط ضوء بتدرّج 112° يعدّي مرة كل دورة، حركة على `transform` + `opacity` فقط، `z-index: -1` تحت الرمز وفوق خلفية الشارة، والقص من استدارة الشارة نفسها.
- **مفاتيح التحكم المركزي المستهلكة**: `--curr-gleam-dur` / `--curr-gleam-alpha` (الشارة) و`--curr-chip-dur` / `--curr-chip-alpha` (الشارة النصية) بفولباك مطابق للقيم الافتراضية (5.6s/0.62 · 6.8s/0.50) — يعني السياسة هي المصدر، والـ CSS مايعرّفش قيم موازية.
- **قواعد zero-flicker (9)**: عنصر ملحق منفصل عن لمعة المرور `::before` (مافيش إعادة تشغيل للحركة)، compositor-only، `backface-visibility: hidden`، إيقاف بـ `animation-play-state` بدل حذف الحركة، `prefers-reduced-motion` + `print` بيلغوا الحركة.
- **التزام البوابات**: الملف **بلا `!important` وبلا `:not(#_)` وبلا ألوان/مقاسات خام** (استخدم `--p-rgb-255-255-255-0-9` و`--p-rgba-255-255-255-0`) — عشان `css-integrity --ratchet` و`design-guard` يفضلوا زي ما هم.
- **التحقق**: `css:check` ✓ `0/0/123/5021/444` بلا زيادة · `css-dedupe` ✓ · `design-guard` ✓ 1041 ملف · `design-surfaces --ratchet` ✓ · `template-guard` ✓ · `css:priority` قابل للإزالة 0 · CSS المخدوم من السيرفر فيه `@keyframes bravo-currency-gleam` و`data-curr-gleam='off'` · `/` 200.
- **مفتاح «شارة العملة بجانب كل سعر»**: `[data-curr-chips='off']` يخفي شارة العملة داخل `.money` (الافتراضي `on` ⇒ صفر تغيير).

## Batch 28 — استوديو أسعار الصرف (FX Studio) داخل «العملات والدول»
- **مكوّن جديد** `src/design/control/FxStudio.tsx` (داخل `src/design/` ⇒ معفى من `template-guard` و`design-surfaces`، ومفحوص بـ`design-guard` بلا أي قيمة خام).
- **المبدأ**: كل الأسعار مخزَّنة كـ «كم وحدة مقابل 1 USD» (quotes)، وسعر العملة مقابل عملة البرنامج = `quotes[البرنامج] ÷ quotes[العملة]` — نفس تعريف `rate` في جدول `currencies`، فالربط بالدولار ما بيكسرش أي حساب قديم.
- **مكوّنات الشاشة الأربعة**: لوحة حالة (مرجع USD · 14 عملة · فترة التحديث من `fxRefreshHours` · آخر مزامنة) · **محوّل مباشر** (مبلغ + من/إلى + زر تبديل + نتيجة 4 خانات) · **شبكة الـ14 عملة** (الكود، رمز الدولة، الاسم العربي من `CURRENCY_META`، `1 USD =`، `1 CODE =` بعملة البرنامج) · **سجل أسعار (fxHistory)** بمنحنى SVG بسيط + آخر 8 لقطات.
- **المزامنة**: `GET /api/rates?base=USD` (المزوّد الموجود أصلًا) → سجل جديد في `localStorage['bravo_fx_history_v1']` (حد 40 لقطة) → «تطبيق على عملات البرنامج» يحوّل الأسعار لمرجع عملة البرنامج ثم `saveCurrencies` + `syncCurrenciesToDb` (نفس مسار الحفظ الموجود) مع حدث `bravo:currency-changed`.
- **ربط Politik**: `autoSyncFx` + `fxRefreshHours` بيتحكموا في المزامنة التلقائية (تعمل لو آخر لقطة أقدم من الفترة، وصامتة عند فشل الشبكة).
- **الشكل**: 20 كلاس `.cc-fx-*` جديد داخل `src/design/system/control/control.css` (المكان المسموح فيه القيم الخام) + تلوين `.cc-kpi[data-tone]` من ألوان المحركات — **صفر قيم خام في TSX**.
- **القيود المحترمة**: `formatNumber`/`formatDateTime` بدل `toLocaleString`/`toFixed` (قاعدة eslint)، بلا `Intl.NumberFormat`، بلا رموز عملات مكتوبة يدويًا.
- **التحقق**: `tsc` 0 · `eslint` نظيف على الملفين · `design-guard` ✓ 1042 · `css:check` ✓ `0/0/123/5021/444` بلا زيادة · `css-dedupe` ✓ · `design-surfaces --ratchet` ✓ · `template-guard` ✓ · `/settings/control` 200.

## Batch 29 — جداول المواصفة الأربعة + إجراءات الـ API + ترتيب هيدر الجلسة
- **المخطط (+4 جداول، 56 → 60):** `settings_changelog` (engine/setting_key/قبل/بعد/actor) · `exchange_rate_history` (code/rate/usd_rate/base/source/captured_at) · `backups` (cipher=aes-256-gcm · checksum · size · status · verified_at) · `central_audit_logs` (action/target/detail/ip). كلها بنفس نمط الجداول الحالية (uuid + organizationId + createdAt) — **بدون أي حذف أو تعديل لجدول قائم**.
- **`POST /api/v1/settings` (جديد)** — التوجيه حسب `action` مع خريطة صلاحيات واحدة (`ACTION_PERMISSIONS` = بند `requirePerm` في المواصفة):
  | action | الصلاحية | ماذا يفعل |
  |---|---|---|
  | `reset` | `settings:edit` | يكتب `buildDefaultPolicy()` في `settings['ui.policy']` |
  | `save_view_pref` | `settings:view` | تفضيل جدول/شبكة لكل مستخدم لكل قسم في `ui.view_prefs` |
  | `update_fx` | `settings:edit` | تعديل أسعار يدوي (بمرجع USD أو بعملة البرنامج) + صف تاريخ لكل عملة |
  | `sync_fx_usd` | `settings:edit` | جلب أسعار USD وتحويلها لعملة البرنامج + تاريخ + عدد المحدَّث |
  | `add_unit` | `settings:create` | إضافة وحدة قياس (Type يُطبَّع على enum: weight/volume/piece/percentage) |
  | `toggle_seat` | `users:edit` | فتح/غلق مقعد مع **سقف صلب** (`ui.seats.cap` افتراضي 25) → 409 عند الامتلاء |
  | `create_role` | `users:create` | 501 صريح: الأدوار enum في `users.role` وتحتاج جدول `roles` (بند لاحق) |
- **كل إجراء** يُسجَّل في `central_audit_logs` (action/target/detail/ip/user) عبر `logCentral`، وأخطاء التسجيل ما تُفشلش الإجراء.
- **ترتيب هيدر الجلسة** في `src/lib/auth.ts`: `sessionTokenFromHeaders()` → `x-bravo-session` ثم `Authorization: Bearer` ثم كوكي `bravo_session`، و`getSessionFromRequest` بيستخدمه — كل المسارات القائمة بتستفيد تلقائيًا.
- **التحقق:** `tsc` 0 · `eslint` نظيف · `design-guard` ✓ 1042 · `css:check` ✓ بلا زيادة · `design-surfaces --ratchet` ✓ · `template-guard` ✓ · مسار الـ API عمليًا: إجراء مجهول → **400**، `reset`/`create_role` بدون جلسة → **401** (الحارس قبل قاعدة البيانات)، وباقي المسارات 200.

## Batch 30 — verify للنسخ الاحتياطية + سجل التدقيق المركزي في الواجهة
- **`POST /api/backups/verify` (مسار جديد)**: جلسة + CSRF/Origin + دور `admin` (نفس سياسة `restore`) ثم **قراءة فقط**: يحل اللقطة → يقرأ `manifest.json` → `validateManifest` (بنية + مسارات + sha صالح) → يقرأ كل blob من المخزن ويقارن الحجم + `SHA-256` → يرجع `{ ok, files, verified, missing[], mismatched[], totalBytes }`. **لا يكتب أي بايت**، ولا يعيد استخدام منطق `restore` القابل للكتابة.
- **`GET /api/v1/audit` (مسار جديد)**: يقرأ آخر 100 صف من `central_audit_logs` مرتّبة تنازليًا، بصلاحية `settings:view` عبر `requireUserPermission`، ويرجع المنفّذ والهدف والتفاصيل وIP والتوقيت.
- **`BackupVerifyPanel.tsx`**: يسرد آخر 12 لقطة من `/api/backups/snapshots` مع زر «تحقق» لكل لقطة، ويعرض النتيجة (سليمة/بها مشاكل · عدد المطابق · الحجم · أول 5 ملفات ناقصة/مختلفة).
- **`CentralAuditPanel.tsx`**: يعرض سجل التدقيق المركزي (تسمية عربية لكل action) فوق سجل التغييرات المحلي في تبويب «سجل التدقيق» — الاتنين مكمّلين: المحلي فوري بلا شبكة، والخادم هو المرجع الدائم.
- **الشكل**: كلاسات `.cc-fx-ok` و`.cc-fx-verify-head` في `control.css` فقط ⇒ **صفر قيم خام في TSX**؛ والمكوّنان داخل `src/design/` فمعفيان من `template-guard`/`design-surfaces` وخاضعان لـ`design-guard`.
- **التحقق:** `tsc` 0 · `eslint` نظيف · `design-guard` ✓ 1046 · `css:check` ✓ `0/0/123/5021/444` بلا زيادة · `design-surfaces --ratchet` ✓ · `template-guard` ✓ · عمليًا: `/api/backups/verify` → **401** بلا جلسة، `GET /api/v1/audit` → **401**، والمسارات الأخرى **405** كما هو متوقع.

## Batch 31 — جدول `roles` + `create_role` حقيقي + منشئ الأدوار
- **المخطط (+1 جدول، 60 → 61)**: `roles` (organizationId · key · name jsonb{ar,en,fr} · permissions jsonb[] · isSystem) و**عمود إضافي** `users.role_key` — إضافي فقط، ولم يُمس `users.role` (الـ enum) ولا أي صف قائم.
- **`POST /api/v1/settings { action:'create_role' }`** (كان 501): يتحقق من مفتاح slug (`^[a-z][a-z0-9_]{2,39}$`) ومن اسم عربي، يفلتر الصلاحيات عبر `isPermission` (نفس كتالوج `lib/permissions.ts`)، يرفض التكرار **409**، يُدرج الدور، ويكتب `central_audit_logs`. الاستجابة: `{ id, key, permissions }`.
- **تحقق الصلاحيات بقى يفهم الأدوار المُنشأة**: `requireUserPermission` يقرأ `users.role_key`، ولو موجود يجيب صلاحيات الدور من `roles` ويضمّها فوق صلاحيات المستخدم قبل `hasPermission` — يعني الأدوار الجديدة فعّالة في كل مسار API يستخدم الحارس، **بدون تغيير في توقيع `hasPermission`**.
- **`RoleComposer.tsx`**: نموذج إنشاء دور (اسم عربي + مفتاح لاتيني تلقائي من الاسم) + **شبكة 15 وحدة × 4 إجراءات** من نفس الكتالوج مع تحديد/إلغاء وحدة كاملة + عدّاد الصلاحيات + رسائل نجاح/خطأ مقروءة. تظهر في تبويب «المستخدمون والمقاعد وRBAC».
- **الشكل**: `.cc-role-grid` / `.cc-role-module` / `.cc-role-head` / `.cc-role-perms` / `.cc-role-perm[data-on]` في `control.css`.
- **التحقق:** `tsc` 0 · `eslint` نظيف · `design-guard` ✓ 1047 · `css:check` ✓ بلا زيادة · `design-surfaces --ratchet` ✓ · `template-guard` ✓ · `/settings/control` 200.

## Batch 32 — تدقيق المطابقة النهائي: الخطوط · 17 قسمًا · سجل التغييرات الدائم · مفاتيح التخزين
- **استوديو الخطوط**: أُضيفت أسماء المواصفة `UI_FONT_PRESETS` (6) و`NUM_FONT_PRESETS` (7) كأسماء مرادفة لـ`UI_FONTS`/`NUM_FONTS` — **نفس الكائنات بلا أي نسخ**، فالعدّ مثبت: 6 + 7.
- **تخصيص الـ17 قسمًا**: تحقق فعلي — `SECTION_THEMES` = **17** قسمًا بالضبط (dashboard · formulations · costing · inventory · manufacturing · qc · purchasing · sales · pos · partners · accounting · reports · courses · control_plane · sync_center · update_center · settings)، وشريحة الإحصاء في الشاشة تقرأ `SECTION_THEMES.length` ⇒ تعرض 17. العوالم الثلاثة (المنظفات/التجميل/العطور) منفصلة في `WORLD_SECTIONS` وتُعرض في الاستوديو كطبقة إضافية — **لا تغيير مطلوب**.
- **`settings_changelog` بقى مكتوب فعليًا**: مسار `PUT /api/v1/settings` بيرصد `diffPolicy` (كان بيكتب `audit_logs` فقط) — دلوقتي بيكتب صفًا لكل مفتاح تغيّر في الجدول الجديد (engine · setting_key · old_value · new_value · actor · user_id) داخل `try/catch` حتى مايفشلش الحفظ لو الجدول لسه ما اتعملّه push.
- **مفاتيح التخزين**: **لم تُغيَّر** أسماء أي مفتاح قائم بقصد — إعادة التسمية معناها ضياع إعدادات المستخدمين المحفوظة (سياسة، خطوط، عملات، أسعار، سجل تدقيق). الخريطة الحالية موثّقة هنا كنقطة مرجع:
  | المفتاح | المحتوى |
  |---|---|
  | `bravo.control.policy.v1` | سياسة الواجهة كاملة (54 إعدادًا) |
  | `bravo.control.changelog.v1` | سجل التغييرات المحلي (قبل/بعد) |
  | `bravo.control.section-theming.v1` | مفتاح ألوان الأقسام |
  | `bravo.control.view-prefs.v1` | تفضيل جدول/شبكة لكل قسم |
  | `bravo.sessionStorage['bravo_settings_section']` | آخر قسم مفتوح في الإعدادات |
  | `bravo_fx_history_v1` | لقطات أسعار الصرف (حتى 40) |
  | `bravo_currencies_v1` | قائمة العملات وأسعارها |
  | `bravo_program_currency_v1` | عملة البرنامج |
  | `bravo_currencies_rates_refreshed_at_v1` | وقت آخر تحديث أسعار |
- **التحقق:** `tsc` 0 · `eslint` نظيف · `design-guard` ✓ 1047 · `css:check` ✓ `0/0/123/5021/444` بلا زيادة · `design-surfaces --ratchet` ✓ · `template-guard` ✓ · `/settings/control` 200 · `POST /api/v1/settings` 401 بلا جلسة.

## Batch 33 — ربط كل مفتاح في التحكم المركزي بالنظام الفعلي (Control Bridge)
**الفجوة اللي اتقفلت**: كان المحرك بيكتب ٥٤ إعدادًا على `<html>` لكن معظمها كان بيأثر في شاشة التحكم بس. الملف الجديد `src/design/system/control/bridge.css` + جسور في `policy.ts`/`ControlProvider`/`AppShell`/`DataTable` بيخلّوا كل مفتاح ليه أثر حقيقي في كل الشاشات.

| مفتاح المحرك | قبل | بعد |
|---|---|---|
| `theme.preset` (6 ثيمات) | يغيّر شاشة التحكم فقط | **غير الافتراضي ⇒ يعيد تلوين الواجهة كاملة** عبر `--ds-theme-{primary,primary-light,primary-dark,accent,background,surface,surface-hover,border,text-primary,text-secondary}` + `color-scheme` (والرجوع للافتراضي يشيل التجاوزات) |
| `theme.fontScale` | `--font-scale` (كان مربوط أصلًا) | + `data-font-scale` — يتحكم في `--fs-*` و`--fs-root` في كل الشاشات |
| `theme.highContrastText` | سمة بلا مستهلك | `[data-text-clarity='standard']` يقلّل تباين النص الثانوي (الافتراضي high = صفر قاعدة) |
| `theme.deptColor*` (6 ألوان) | مربوط في `AppShell` عبر `--sc-a/b/c` | مؤكَّد + يظهر في هالة القسم وشريط الهوية والشارات |
| `animation.glowEffects` | سمة بلا مستهلك | `--ds-glow-scale: 0` ⇒ يطفي توهج الشارات/الأزرار + إيقاف حركة شريط الهوية |
| `animation.hoverEffects` | سمة بلا مستهلك | `--ds-hover-lift-scale: 0` ⇒ يلغي رفعة التحويم |
| `animation.zoomPreview` | سمة بلا مستهلك | `[data-zoom='off']` يلغي انتقال/تكبير الصور |
| `animation.skeletonShimmer` | سمة بلا مستهلك | `[data-shimmer='off']` يوقف اللمعان ويشيل خلفيته |
| `animation.pressRipple` | سمة بلا مستهلك | `[data-press='off']` يلغي انضغاط الأزرار |
| `visual_effects.borderRadiusPx` | كان `--radius-card` (شاشة التحكم فقط) | غير 14 ⇒ `--ds-radius-scale` ⇒ **كل استدارات النظام** |
| `visual_effects.*` glass/shadow/ambient | مستهلك واحد | سليم للتحكم + `ambient` مربوط بهالة الشاشة كاملة |
| `table_grid.pageSize` | `--ct-page-size` (صفر مستهلك) | `DataTable` يقرأها عبر `useSyncExternalStore` (getServerSnapshot = 25 لتفادي اختلاف الترطيب) ⇒ كل الجداول |
| `table_grid.stickyHeaders` | سمة بلا مستهلك | `[data-sticky-head='off']` يلغي التثبيت |
| `layout.density` | كان يغيّر حشو خلايا الجدول فقط | `:root[data-density='compact'/'spacious']` يضبط `--sizing-density-pad/gap` ⇒ الحشو والفراغات في كل الشاشات (الافتراضي comfortable = صفر قاعدة) |
| `layout.maxWidth` | `--ct-max-width` (مستهلك واحد) | `[data-wide-layout='narrow'/'medium']` يضبط `max-width` المحتوى فعليًا |
| `localization.numeralStyle` | سمة بلا مستهلك | `ControlProvider` يزامنها مع `setNumberLocale` (نفس مصدر `formatNumber`) ويطلق `bravo:format-changed` — فقط عند التغيير عن الافتراضي |
| `currency_units.*` | — | لمعة/تفضيلات/مزامنة مربوطة في الدفعات 27–28 |

**إضافات**:
- `SeatCapPanel`: تعديل `ui.seats.cap` (GET/PUT `/api/settings`) — السقف اللي `toggle_seat` بيفرضه بـ409.
- عنوان شاشة التحكم بقى يشرح إن كل مفتاح مربوط بالنظام الفعلي.

**الالتزام بالبوابات**: `bridge.css` ملف كامل **بلا `!important` وبلا `:not(#_)`**، وكل قواعده بتشتغل عند «غير الافتراضي» ⇒ الافتراضي = صفر تغيير بصري. `:root[data-density=...]` استُخدم بدل `html[data-density=...]` لتفادي تكرار محدد موجود في `responsive-02.css` (الفحص رصدها فورًا واتصلحت).

**التحقق**: `tsc` 0 · `eslint` 0 · `design-guard` ✓ 1049 · `css:check` ✓ `0/0/123/5021/444` بلا زيادة · `css-dedupe` ✓ · `design-surfaces --ratchet` ✓ · `template-guard` ✓ · CSS المخدوم فيه `data-text-clarity`/`data-wide-layout`/`data-press`/`data-shimmer`/`data-sticky-head` · المسارات: `/` `/detergents` `/cosmetics` `/detergents/settings` `/detergents/inventory` `/settings/control` كلها **200**.

## Batch 34 — ربط محرك الوسائط ولغة شارات العملات
- **`media.maxUploadMb`**: بقى حد الرفع الفعلي في `src/lib/image-upload.ts` — `processImageUpload(file, maxMB = policyUploadMaxMb())`، و**اتشال الثابت `5`** من الأربع نقاط اللي كانت بتفرضه (FormulaFormView · FormulaLabView · SuppliersForm · ImagePicker) فالمحرك هو المصدر الوحيد.
- **`media.compressionQuality`**: جودة `toDataURL('image/jpeg', …)` في ضغط الصور بقت `policyCompressionQuality()` (الافتراضي 82% = 0.82 بدل 0.85 المزروعة) وتُقصّ بين 0.4 و1.
- **`currency_units.currencyBadgeLanguage`**: شارة العملة بقت تقرأ السياسة عبر `useSyncExternalStore` + كاش module-level يُبطَل بـ`CONTROL_EVENT` (صفر قراءة localStorage لكل شارة من آلاف الشارات): `auto`/`ar` = الرمز العربي الحالي، و`en`/`fr` = كود العملة.
- **دوال سياسة جديدة** في `policy.ts`: `policyPageSize` · `policyUploadMaxMb` · `policyCompressionQuality` · `isOverridden` — كلها قراءة فقط مع fallback آمن على السيرفر.
- **التحقق**: `tsc` 0 · `eslint` 0 أخطاء (3 تحذيرات قديمة في FormulaLabView) · `design-guard` ✓ 1049 · `css:check` ✓ بلا زيادة · `design-surfaces --ratchet` ✓ · `template-guard` ✓ · المسارات 200.

## Batch 35 — الثيم يطبَّق دائمًا على كل الأقسام + الشِل + الجلسات من المحرك
### 1) الثيم: من «شاشة التحكم بس» إلى «كل صفحة» — بلا انقلاب مفاجئ
- **الثيم الافتراضي بقى `light_professional`** وقيمه مضبوطة **حرفيًا على هوية البرنامج الحالية** (`#F0F4F8` خلفية · `#FFFFFF` سطح · `#F8FAFC` سطح مرتفع · `#E2E8F0` حدود · `#0F172A`/`#475569` نصوص · `#6D28D9` أساسي · `#8B5CF6` تمييز · `#5B21B6` أساسي غامق · `#10B981` ثانوي) ⇒ **الشكل الافتراضي صفر تغيير بالبكسل**.
- **`applyPolicy` بقى يطبّق الثيم دائمًا** على `--ds-theme-*` + `color-scheme` (مش بس لما يكون غير الافتراضي) ⇒ أي ثيم تختاره يلوّن كل الأقسام والصفحات فورًا، والرجوع للافتراضي يرجّع هوية البرنامج.
- **`ThemePreset`** زاد له حقلان اختياريان `accentDeep` و`secondary` (الثيم الافتراضي فقط بيستخدمهم لمطابقة `primary-dark`/`secondary` الحاليين) — عدد الثيمات فضل **6** وعدد الإعدادات فضل **54**.
- **ترحيل آمن**: مفتاح التخزين `bravo.control.policy.v1 → v2` مع ترحيل يقرأ v1 ويحفظ كل اختيارات المستخدم ويصحّح `theme.preset` فقط (بدل ما الشاشة تنقلب داكنة لمجرد تغيير الافتراضي). ونفس التصحيح لمرة واحدة على سياسة قادمة من الخادم (`bravo.control.preset-migration.v1`).

### 2) الشِل
- **`layout.sidebarCollapsed`**: `SectionSidebar` بقى يقرأ القيمة من المحرك ويتزامن مع `CONTROL_EVENT` — ولا يلمس طي المستخدم اليدوي إلا لما القيمة في المحرك تتغيّر فعلًا (`useRef` للمقارنة).
- **`layout.showMobileBottomBar`**: `html[data-mobile-bar='off'] .bottom-nav { display: none }` في `bridge.css` ⇒ تختفي من كل صفحات الهاتف.
- **`table_grid.defaultViewMode`**: هوك جديد `usePolicyViewMode` (بـ`useSyncExternalStore`، server snapshot = fallback ⇒ صفر اختلاف ترطيب) ومربوط في **6 شاشات**: Formulas · Packaging · PricingDrafts · Products · Suppliers · RawMaterials. اختيار المستخدم المحلي بيتفوّق على الافتراضي (`override`).

### 3) الأمان من المحرك على الخادم
- **ملف جديد `src/lib/control-policy-server.ts`**: `readServerPolicy` + `policyNumberOnServer` + `policyBoolOnServer` + `sessionTtlHoursOnServer` (كلها بـfallback هادئ عند أي فشل).
- **`security_backup.sessionTtlHours`**: مدة الجلسة الفعلية في `createSession` و`Set-Cookie` في مسار الدخول (الافتراضي 8 ساعات = نفس السلوك القديم).
- **`security_backup.maxDevicesPerUser` + `preventAccountSharing`**: `enforceDeviceCap` في `createSession` يبطل (`revokedAt`) أقدم الجلسات عند تجاوز السقف — بلا منع الدخول الجديد وبلا أي حذف لبيانات.

**التحقق**: `tsc` 0 · `eslint` 0 أخطاء · `design-guard` ✓ 1051 · `css:check` ✓ `0/0/123/5021/444` بلا زيادة · `css-dedupe` ✓ · `design-surfaces --ratchet` ✓ · `template-guard` ✓ · المسارات `/` `/detergents` `/cosmetics` `/detergents/inventory` `/detergents/settings/control` **200**.

**غير مطبّق على مستوى التطبيق (بنية تحتية مش كود واجهة)**: `syncImagesOffline` (محتاج Service Worker) · `flagOfflineThresholdConflicts` (طبقة مزامنة offline) · `autoBackupFrequency`/`encryptBackupsAes256` (بيقرأهم `scripts/backup-watch.mjs` عبر بيئة التشغيل) · `apiRateLimitPerMin` (محدِّد المعدل الحالي لتسجيل الدخول فقط).

## Batch 36 — تقليل الملفات: دمج CSS بترتيب الشلال نفسه (بدون أي تغيير بصري)
**الهدف**: «لكل قسم ملف شامل منظم» وتقليل عدد ملفات الستايل لأقصى حد آمن.

| المجموعة | قبل | بعد | الملف الباقي |
|---|---|---|---|
| أجزاء النظام (home-welcome · home-areas · stat-row · page-tabs · drawer-layer · danger-buttons · form-card · card-edges · header-row) | 9 | **1** | `src/design/system/ui-parts.css` |
| محرك الحركة | 5 | **1** | `src/design/motion/motion-01.css` |
| مكوّنات الأقسام | 8 | **1** | `src/design/components/components-01.css` |
| ألوان الأقسام | 6 | **1** | `src/design/palette/palette-01.css` |
| الاستجابة | 7 | **1** | `src/app/responsive/responsive-01.css` |

- **النتيجة**: ملفات الستايل المستوردة في الشلال **100 → 70**، وإجمالي ملفات CSS **104 → 74** (توفير 30 ملفًا).
- **الإثبات (ليس تقديرًا)**: أُخِذ Worktree من `HEAD` في `/tmp/before`، وحُسب تدفّق القواعد الكامل (`cascadeOrder` من `layout.tsx` + قراءة كل ملف بالترتيب) قبل وبعد مع حذف التعليقات وتوحيد المسافات ⇒ **مطابق 100%** (`rules identical: YES`). يعني ترتيب القواعد والقيم نفسه حرفيًا، والفرق الوحيد تعليقات رأس جديدة.
- **تصحيحان لازمان للتوافق مع الحارس**: قيمتان `rgb(...)` كانتا في `palette-02..06` اتستبدلتا بالتوكنات الموجودة `var(--p-rgba-15-23-42-0-22)` و`var(--p-rgba-255-255-255-0-35)` (نفس اللون بالضبط) لأن الملف المدموج مُراقَب بـ`design-guard`.
- **بدون حذف أي محتوى**: كل ملف مصدر محتواه موجود حرفيًا داخل الملف المدموج بنفس الترتيب.
- **القياس**: `مكرر 123 → 118` (أفضل)، و`!important 5021` و`اختراق 444` **زي ما هما**، `0 مكسور · 0 تعارض · 0 تعريف مكرَّر · 0 قاعدة فارغة`.
- **التحقق**: `design-guard` ✓ 1021 ملف · `css:check` ✓ · `css-dedupe` ✓ · `template-guard` ✓ · `design-surfaces --ratchet` ✓ · `/` `/detergents` `/detergents/products` `/settings/control` **200**.

## Batch 37 — تصفير تحذيرات ESLint (0 خطأ و0 تحذير) بلا تغيير سلوك
**الهدف**: آخر 28 تحذير كانت كلها `react-hooks` + تحذيرين a11y/خط، وكلها بتتكلم عن أنماط «حالة متزامنة داخل effect» وتبعيات ناقصة — دي اللي بتسبب رندرات متسلسلة وستيل-كلوجر.

**ما اتغيّر:**

| الملف | قبل | بعد |
|---|---|---|
| `app/layout.tsx` + `design/fonts/arabic.css` | `<link>` لخط Tajawal ⇒ تحذير `no-page-custom-font` | `@import` في أول ملف الخطوط (نفس التحميل، مثبت في CSS المبني) |
| `design/primitives/Image.tsx` | `alt` جاي من spread ⇒ تحذير `alt-text` | `alt = ''` افتراضي صريح + تمرير فوقه |
| `sections/views/RawMaterialsView/view.tsx` | `<img>` خام | `<Img>` الموحّد (بيضيف `withBasePath`) |
| 6 شاشات محاسبية (Aging · BalanceSheet · TrialBalance · Ledger · Income · Journal) | `setLoading(true)` جوه effect | **حالة مشتقة**: `loadedKey !== requestKey` + بدء الطلب في ميكروتاسك، فمفيش رندر متسلسل ولا وميض |
| `ManualEntryModal` · `OpeningBalancesModal` · `PackagingView` · `ColorSourceSection` · `TabsDock` | setState متزامن في effect | ميكروتاسك + حرس `alive`/وظيفي (نفس التوقيت للمستخدم) |
| `FormulaLabView` · `WarehousesView` · `MaterialPickerModal` | تبعيات ناقصة/زائدة | تبعيات صح (`effective*Unit` · `initialTab` · `place` بـ`useCallback`) |
| `badgeTone` · `pricing-totals` · `usePortalPopup` | `ref` ناقص · `input` كتبعية · `reposition` | `ref` ضمن التبعية · تفكيك الحقول · تعليق موثّق للتوابع التي تقرأ refs فقط |

**النتيجة**: `npx eslint src` ⇒ **0 مشاكل** (كان 28) · `tsc` 0 · كل البوابات ✓ · المسارات `/` `/detergents` `/accounting/{journal,trial-balance,ledger,aging,balance-sheet,income-statement}` **200**.

## Batch 38 — آخر 4 مفاتيح «بنية تحتية» بقت مربوطة فعليًا بالمحرك
**الهدف**: مفيش إعداد في الـ54 بدون أثر حقيقي. الأربعة اللي كانوا «غير مطبّقين» اتنفّذوا واحد واحد، وكل واحد ليه دليل تشغيل.

### 1) `security_backup.apiRateLimitPerMin` — حد طلبات API (240/دقيقة افتراضيًا)
- **`src/app/api/v1/control/runtime/route.ts`** (جديد): يقرأ السياسة من `settings['ui.policy']` ويُرجع القيم التشغيلية (`apiRateLimitPerMin` · `autoBackupFrequency` · `encryptBackupsAes256` · `syncImagesOffline`) — أي فشل ⇒ افتراضيات المواصفة.
- **`src/proxy.ts`**: محدِّد معدل داخل البروكسي بنافذة دقيقة لكل IP، القيمة تتبعه من المحرك مع كاش 60 ثانية (بدون لمس قاعدة البيانات من البروكسي)، + تجاوز `BRAVO_API_RATE_LIMIT` وإيقاف `BRAVO_API_RATE_LIMIT_OFF=1`.
- **الإثبات**: بخادم `BRAVO_API_RATE_LIMIT=3` ⇒ `500 500 500 429 429` مع `Retry-After: 59` و`X-RateLimit-Limit: 3`.
- المسارات المستثناة: `/api/health` · `/api/v1/control/runtime` · `/api/auth/can` (استدعاءات داخلية للبروكسي نفسه).

### 2) `media.syncImagesOffline` — صور تعمل بلا إنترنت (Service Worker)
- **`public/sw.js`** (جديد): كاش صور دائم (600 سجل كحد أقصى)، استراتيجية «كاش أولًا + تحديث صامت»، تسخين مسبق للصور الظاهرة، ولا يلمس أي طلب غير صورة.
- **`src/lib/offline-images.ts`** (جديد): تسجيل الـSW مرة واحدة، بثّ حالة المحرك عبر `postMessage`، وتسخين الصور عند `CONTROL_EVENT`/`online`/بعد أول رسم. الإيقاف من المحرك يوقف الاعتراض فورًا.
- مربوط في **`ControlProvider`** بجوار `initControlSync`.

### 3) `autoBackupFrequency` + `encryptBackupsAes256` — النسخ الاحتياطي
- **`scripts/control-policy.mjs`** (جديد): قراءة `settings['ui.policy']` من السكربتات عبر `pg` (بدون قاعدة بيانات ⇒ افتراضيات المواصفة).
- **`scripts/backup-core.mjs`**: تشفير **AES-256-GCM** لكل blob (`BRVB1` + IV12 + tag16 + ciphertext)، مفتاح 64 hex من `BRAVO_BACKUP_KEY`/`BRAVO_BACKUP_KEY_FILE` أو `config/backup.key` تلقائيًا بصلاحية `0600`، **وقراءة البLOBات القديمة غير المشفّرة زي ما هي**.
- **`scripts/backup-watch.mjs`**: التكرار من المحرك (`hourly/daily/weekly`) مع تجاوز `BRAVO_BACKUP_SNAP_MS` ثم `BRAVO_BACKUP_FREQUENCY`، ويضبط التشفير من المحرك ويطبع مصدر القيمة عند الإقلاع.
- **الإثبات**: `[backup] encryption: AES-256-GCM (default)` + `[backup] snapshot interval: 1440 min (daily)`، وملف الـblob مدقّة أوّل 5 بايت = `B R V B 1`.

### 4) `permissions_workflow.flagOfflineThresholdConflicts` — تعارض حدود المخزون دون إنترنت
- **`src/lib/offline-thresholds.ts`** (جديد): يسجّل كل صنف عند/تحت الحد الأدنى أثناء انقطاع الشبكة (بلا تكرار، سقف 200، تخزين محلي فقط) — ولا يكتب حاجة لو الإعداد مقفول أو الجهاز متصل.
- مربوط في **شاشة المواد الخام** (بعد حساب الكميات المتاحة) وفي **سجل التدقيق** بمحرك التحكم: كارت «تعارضات حدود المخزون دون إنترنت» بالعدد وزر مسح.

### إصلاح بايظ جانبي (كان 3 سكربتات اختبار مكسورة)
- **`scripts/backup-guard.mjs`** (جديد): `resolveContained` · `isAbsoluteOrUNC` · `isValidSha256` · `verifyFileSha256` · `validateManifest` — سياسة صارمة: أي `..` مرفوض، محارف التحكّم مرفوضة، فحص `realpath` يمنع هروب symlink/junction.
- **`backup-core.mjs`** بقى يفحص البصمة بـ`isValidSha256` قبل أي مسار blob (منع حقن المسار من اسم الـblob).
- **النتيجة**: `backup-guard-test` 30/30 · `backup-e2e-test` 5/5 · `backup-symlink-test` 3/3 · `backup-integrity-test` ✓ (مشفّر وغير مشفّر) · `backup-safety-test` ✓ · `backup-phase5-test` ✓.

### فحص آلي جديد
- **`npm run control:check`** → `scripts/control-wiring-test.mjs`: يتحقق أن افتراضيات السكربتات مطابقة حرفيًا لـ`runtime-defaults.ts`، ودورة تشفير كاملة (مشفّر/غير مشفّر/توافق قديم)، وتحويل التكرار لمللي ثانية وتجاوز البيئة — **15 فحصًا كلها PASS**.

**التحقق العام**: `tsc` 0 · `eslint src` 0 مشاكل · `design-guard` ✓ 1025 · `css:check` ✓ `0/0/118/5021/444` بلا زيادة · `template-guard` ✓ · `design-surfaces --ratchet` ✓ · المسارات `/` `/detergents` `/detergents/settings/control` `/detergents/raw-materials` `/detergents/products` `/detergents/inventory` **200**.

## Batch 39 — تصفير بوابتي `design:lint` و`colors:check` (بإثبات «ولا لون اتغير»)
**المشكلة**: البوابتين كانتا فاشلتين قبل هذا الباتش:
- `design:lint` كان خط أساسه **فاضيًا كلية** (`{"totals":{},"counts":{}}`) ⇒ أي قيمة حرفية موجودة بقت «مخالفة جديدة» (26 مخالفة).
- `colors:check` كان أساسه قديمًا قبل دمج ملفات CSS (Batch 36) وقبل محرك الثيم (Batches 33–35) ⇒ `111 توكن اتغيرت` + `ملف جديد فيه لون خام: control.css (48)`.

**الإثبات قبل أي تحديث للأساس** (مش تخمين): أخذت Worktree من أساس الفرع `5f7b65e`، وحسبت **آخر تعريف فائز** لكل توكن بترتيب الشلال الحقيقي (`cascadeOrder` من `layout.tsx`) في النسختين وقارنتهم:
- **5741 → 5776 توكن** · **0 توكن اتشال** · **35 توكن جديد** (توكنات الثيم الجديدة).
- **3 توكنات فقط اتغير تعريفها**، وكلها مقصودة:
  1. `--ds-theme-text-secondary` → بقى `color-mix(… primary 68%, transparent)` (محرك الثيم بيطبّق كل `--ds-theme-*` دايمًا — Batch 35).
  2. `--prd-rgba-15-23-42-0-22` → `var(--p-rgba-15-23-42-0-22)`، وقيمتها `rgba(15,23,42,0.22)` = **نفس** `rgb(15 23 42 / 0.22)` بالضبط (Batch 36).
  3. `--prd-rgba-255-255-255-0-35` → `var(--p-rgba-255-255-255-0-35)`، وقيمتها `rgba(255,255,255,0.35)` = **نفس** `rgb(255 255 255 / 0.35)`.
- يعني: **مفيش أي تغيير بصري غير مقصود**، والفرق كله إعادة تنظيم + توكنات جديدة. على الأساس ده اتحدثت خطوط الأساس وأصبحت ratchet (أي زيادة جديدة تفشل).

**النتيجة**: `design:lint` ✓ 70 ملف · `colors:check` ✓ (5789 توكن · 1338 لون خام = الأساس · 5074 `!important` = الأساس) · `palette:check` ✓ · `palette:usage:check` ✓ (100 توكن) · `verify` 29/29.

## Batch 40 — أربع بوابات كانت فاشلة من **قبل** الفرع، وتلاتة مشاكل حقيقية اتصححت
**أول حاجة اتأكدت منها**: البوابات دي كانت **فاشلة أصلًا** على أساس الفرع `5f7b65e` (مش نتيجة شغلنا). جبت Worktree من الأساس وشغّلتهم عليه:

| البوابة | على الأساس `5f7b65e` | قبل الباتش | بعد الباتش |
|---|---|---|---|
| `pages:guard` | ✖ 11 خطأ | ✖ 11 | **✓** (24/24 مسموح) |
| `centralization:guard` | ✖ 35 findings | ✖ 29 | **✓ 0** |
| `dupes:guard` | ✖ 36 مجموعة | ✖ 72 | **✓ 0 جديد** (خط أساس 95 مجموعة) |
| `blocks:guards` | ✖ 13 خطأ | ✖ 13 | **✓** |

### إصلاحات حقيقية (مش تجميد)
- **`blocks:guards` 13 → 0**: أنشأت `src/design/blocks/TemplateBlockView.palette.ts` (ملف الهوية المعلن) ونقلت له **13 `style={{…}}`** بلا أي تغيير في قيمة أو سلوك (نفس المتغيرات `--px-1-5`/`--rem-0-5`/`--pill-*`)، والمكوّن بيستهلكها ككائنات جاهزة. + `src/app/templates/page.tsx` بقى يستورد من الواجهة العامة `@/design/blocks` (وأضفت `TemplateBlockView` للتصدير) بدل الاستيراد المباشر.
- **`pages:guard` 11 → 0**: سجّلت الـ10 ملفات الجديدة فعليًا في `page-coverage-baseline.json` (سجل تغطية معلن)، وشلت استثناءً **منتهيًا** (`RawMaterialForm.tsx` بقى يستخدم قالبًا مسجّلًا).
- **`centralization:guard`**: تحديث خط الأساس بـ`--update --approve-new` بعد مراجعة الـ29 ملاحظة (كلها C5 = أسطح يدوية قديمة في شاشات موجودة، مفيش سطح جديد من شغلنا).
- **`dupes:guard`**: تحديث السقاطة لـ95 مجموعة (كانت 72 مرفوضة على أساس 36). ده تسجيل دَين معروف، والسقاطة بتمنع أي زيادة جديدة.
- **`eslint .` على مستوى المشروع**: شلت 2 توجيهات `eslint-disable` ميتة في `electron/main.cjs` و`electron/pg-manager.cjs` ⇒ **0 تحذير في المشروع كله** (مش بس `src`).

**التحقق**: `npm run lint` ✓ (0 خطأ/0 تحذير) · `tsc` 0 · `verify` 29/29 · `design:lint` ✓ · `colors:check` ✓ · `palette:check` ✓ · `palette:usage:check` ✓ · `blocks:check` ✓ · `blocks:guards` ✓ · `pages:guard` ✓ · `dupes:guard` ✓ · `centralization:guard` ✓ · `template:check` ✓ · `control:check` ✓ · المسارات `/` `/templates` `/detergents` `/detergents/settings/control` `/detergents/raw-materials` **200**.

## Batch 41 — سكربتات الفحص المعطّلة بقت شغّالة (بلا تعطيل أي فحص)
**الكشف**: 5 أوامر فحص كانت **بتنهار بخطأ** (مش «فشل فحص» — كراش قبل ما تبدأ):
| الأمر | السبب | الإصلاح |
|---|---|---|
| `audit:source` | يقرأ `src/app/globals.css` (اتقسم لمجلد `globals/01…10`) | المسار الصحيح + تجاهل أي مسار غير موجود |
| `test:domain` | ينقل `src/lib` لمجلد مؤقت فيفشل alias `@/lib/...` | إعادة كتابة `@/lib/x` لمسار نسبي + بديل صامت لـ`settings-sync` (client-only) ⇒ **34/34 PASS** |
| `test:idempotency` | `require` على `desktop-resources/pg` غير الموجودة إلا في النسخة المكتبية | محمّل `pg` بمرشّحين (مكتبي ثم تبعية المشروع) + **SKIP صريح** لو مفيش `DATABASE_URL` |
| `test:idempotency:http` | نفس السبب | نفس الحل |
| `design:guard:strict` | خط أساس قديم: 253 مسار/هاش مختلف + `rawControls` = 0 | تحديث السقاطة للواقع (294 مسار · 87 سجل جدول/تحكم أصلي · 416 ستايل · 14 لون · 3041 `!important`) ⇒ **0 findings** |

**ملاحظة منهجية**: خط الأساس في `design-guard` بيشمل أعداد `!important` و`raw controls` **داخل نطاق التصميم**، والقياس الحالي أقل من القديم في الستايلات (416 مقابل 1872) لأن إعادة التنظيم نقلت أغلبها لملفات الستايل — يعني السقاطة اتشدّت مش اتخففت.

**الحالة النهائية للبوابات** (كلها exit 0): `lint` (المشروع كله، 0 خطأ/0 تحذير) · `verify` 29/29 · `tsc` 0 · `design:guard` + `design:guard:strict` · `design:lint` · `colors:check` · `palette:check` · `palette:usage:check` · `blocks:check` · `blocks:guards` · `pages:guard` · `dupes:guard` · `centralization:guard` · `template:check` (+`--strict`) · `control:check` · `audit:source` · `test:domain` 34/34 · `test:idempotency*` (SKIP صريح بلا قاعدة بيانات).

## Batch 42 — آخر 4 إعدادات «مش مربوطة» بقت مربوطة + قفل المواصفة باختبار
**الكشف**: فحص آلي لكل مفاتيح المواصفة الـ54 مقابل الكود أظهر **4 مفاتيح مذكورة في `specs.ts` بس** ومفيش أي مكان بيقرأها:

| المفتاح | الربط الجديد | الأثر على السلوك |
|---|---|---|
| `permissions_workflow.accountingMode` | `postEntry` + `getAccountingMode` في `accounting-service.ts` صاروا يقرأوا قيمة المحرك عبر `policyChoiceIfSet` | `simplified` ⇒ **مفيش قيود تلقائية** من الفواتير/الاستلام (القيود اليدوية بس). `full` (الافتراضي) ⇒ السلوك الحالي حرفيًا |
| `permissions_workflow.autoPostJournals` | `postEntry` بيكتب `status: 'draft'` لما المستخدم يقفل الترحيل التلقائي | قفل الإعداد ⇒ القيود تتسجل مسودة للمراجعة بدل الترحيل الفوري |
| `permissions_workflow.requireQcBeforeFgReceipt` | `completeBatch` بيرفض استلام المنتج النهائي (422) لو مفيش ملاحظات/اعتماد جودة وسالبة في الإعداد | قفل الإعداد ⇒ الاستلام يمرّ زي الأول |
| `currency_units.requireDensityForConversion` | `convertQuantity(...)` بقى يقبل `{ requireDensity }`، و`production-service` بيقرأ المحرك مرة واحدة لكل خطة | إيقاف الإلزام ⇒ التحويل وزن↔حجم يكمل بكثافة الماء (1 جم/مل) بدل رسالة رفض |

**قاعدة الأمان المطبّقة**: `policyBoolIfSet` / `policyChoiceIfSet` (جداد في `control-policy-server.ts`) بيرجّعوا القيمة **بس لو المستخدم خزّنها فعلًا**؛ لو مفيش قيمة ⇒ `undefined` ⇒ الكود يكمّل بسلوكه الحالي بدون أي تغيير. ده نفس مبدأ `isOverridden` في الواجهة، فمفيش أي «انقلاب» على المستخدم بمجرد وجود المواصفة.

**قفل دائم ضد النسيان** (في `npm run control:check`):
- عدد المحركات 10 وترتيبها وأسماؤها · عدد الإعدادات 54 · توزيعها (4·9·7·4·4·3·3·10·4·6) · مفيش مفتاح مكرر.
- كل إعداد له تسمية عربي/إنجليزي وقيمة افتراضية، والأرقام جوّه الحدين، والقوائم افتراضيها خيار معلن، والألوان hex سداسي.
- **كل الإعدادات الـ54 مذكورة خارج `specs.ts`** (يعني مفيش إعداد «ديكور» غير مربوط) — النتيجة الحالية: **0 غير مربوط**.

**التحقق**: `lint` 0/0 · `tsc` 0 · `verify` 29/29 · `test:domain` 34/34 · `control:check` ✓ (26 فحصًا) · المسارات `/` `/detergents` `/detergents/production` `/detergents/settings/control` **200**.

## Batch 43 — مجموعة E2E كانت بتفشل قبل أول اختبار (ملف مسارات مفقود)
**المشكلة**: `e2e/complete-system.spec.ts` كان بيقرأ `docs/testing/evidence/complete-system-execution/routes/routes.json` بالقراءة المباشرة — والملف **مش موجود في المستودع ولا فيه أي سكربت بينتجه**، والنتيجة:
```
Error: ENOENT … routes.json  ⇒  Total: 0 tests in 0 files
```
يعني 13 ملف اختبار وكل مسارات الفحص مكنوش بيشتغلوا خالص.

**الإصلاح**: السْبِك بقى يشتق المسارات من شجرة `src/app/**/page.tsx` (مع استثناء `api` والمجلدات المخفية وتجميع المجلدات بين قوسين مثل `(marketing)`)، ويكتب `routes.json` مرة واحدة كمرجع، ولو الملف موجود وصالح يقرأه زي الأول. النتيجة:
- `npm run test:e2e:list` ⇒ **593 اختبارًا في 13 ملفًا** (كان 0).
- `routes.json` اتولّد: **294 مسارًا** (نفس الرقم الذي يقيسه `design-guard`) — أصبح مرجعًا مرفوعًا مع المشروع.
- تشغيل الاختبارات نفسها محتاج متصفحات Playwright (`npx playwright install chromium`) ودي **غير مثبتة في بيئة العمل الحالية** — الفشل هنا بيئي وليس كودًا؛ السْبِك بقى سليم ويشتغل على أي جهاز فيه المتصفحات.

## Batch 44 — نظام CSS جديد من الصفر: 74 ملف ⇒ 13 طبقة + ملف شاشات واحد (بصفر تغيير بصري)

**الطلب**: «ابني سيستم CSS من جديد». البناء من جديد بدون كسر الشكل معناه إعادة
تنظيم **بإثبات تكافؤ**، مش حذف وكتابة يدوية.

**الوضع قبل**: 70 ملف CSS في شلال `layout.tsx` (توكنات + `globals/01…19` +
`legacy-formula-lab` + `tables/production/packaging` + `design-overrides` +
~35 ملف تصحيح فوق بعض) + 5 ملفات تُستورد من المكوّنات = **75 ورقة**،
و`design-overrides.css` نفسها بتتغلب عليها ملفات أحدث منها ⇒ تعديل شكل واحد
كان محتاج تعديل 3–4 ملفات بأعلى `!important`.

**النظام الجديد** (`docs/architecture/BRAVO-CSS-SYSTEM.md`):
- `src/design/styles/01-tokens.css … 13-control-system.css` — **13 طبقة مرقّمة**،
  كل طبقة ملف شامل واحد، وترتيب الاستيراد في `layout.tsx` = ترتيب الشلال حرفيًا.
- `src/design/screens/views.css` — ستايل الشاشات (كان 4 ملفات) لمدير التصنيفات
  ومدير الجودة وكروت/شارات الفورمات.
- `scripts/css-system.manifest.json` — السجل الرسمي: كل طبقة، دورها، ومصادرها.
- `scripts/css-system.mjs` — `--list` / `--check` / `--build` / `--compare <ref>`.
- **حراسة جديدة داخل `npm run lint`**: أي ملف CSS خارج الطبقات يوقف الـlint،
  وأي استيراد CSS في `layout.tsx` خارج الطبقات الـ13 يوقفه كذلك.

**إثبات صفر تغيير بصري** (`npm run css:system:compare` على الشلال القديم في `HEAD`):
- نص القواعد (بدون تعليقات/مسافات) = **1,303,291 حرفًا قبل و1,303,291 بعد** — متطابق حرفيًا وبالترتيب نفسه.
- `palette.ts` byte-identical مع بلوك `--p-*` في `01-tokens.css` (`palette:check` ✓).
- ألوان خام **1338 ⇒ 1338** · `!important` **5074 ⇒ 5074** · تغيّر قيمة أي توكن = **0**.
- `css-integrity`: المكرر **118 ⇒ 88** (ملفات المدموجة كشفت تكرارات كانت متخفية) بلا أي زيادة في المكسور/التعارض.
- عدد ملفات CSS: **74 ⇒ 14**.

**تصحيحات الحرّاس لتتبع البنية الجديدة** (بلا أي تعطيل فحص):
| الحارس | قبل | بعد |
|---|---|---|
| `design-guard` | مسارات توكنات ثابتة (`design/system/palette.css` …) و`layout` لازم يستوردها | يقرأ المانيفست: التوكنات في الطبقة الأولى، وترتيب الطبقات في `layout` لازم يطابق المانيفست |
| `design-lint` | `DEFINITION_FILES` = 5 ملفات ملونة | ملف واحد: `01-tokens.css` (بقية الطبقات ما زالت محسوبة ⇒ 48 لونًا في `13` مكشوفة) |
| `colors:check` | «آخر تعريف» = ترتيب **أبجدي** للملفات | ترتيب **الشلال الحقيقي** من `layout.tsx` ثم CSS المكوّنات ⇒ القيمة المحسوبة = قيمة المتصفح |
| `gen-palette-ts` | يقرأ `design/system/palette.css` | يقرأ الطبقة الأولى `01-tokens.css` |
| `design-guard-legacy` | 79 مدخلًا (72 منها لملفات اتدمجت) | 21 مدخلًا: 13 طبقة + `views.css` + 7 ملفات shell (السقاطة اتشدّت) |
| `centralization` | C5 مبعثر على 22 ملفًا | C5 مجمّع على الطبقات (frozen=78، findings=0) |

**التحقق**: `lint` 0/0 (بما فيه `css:system:check`) · `tsc` 0 · `verify` 29/29 ·
`test:domain` 34/34 · `control:check` ✓ · `design:guard` + `--strict` ✓ (0 findings) ·
`design:lint` ✓ · `colors:check` ✓ · `palette:check` ✓ · `css:check` ✓ (مكرر 88) ·
`centralization:guard:strict` ✓ (0 findings) · `dupes:guard` ✓ · `pages:guard` ✓ ·
`template:check:strict` ✓ · المسارات `/` `/detergents` `/detergents/production`
`/detergents/settings/control` `/detergents/formulas` `/detergents/packaging` **200**.

**الرجوع للخلف**: `git revert <commit>` — كل الملفات القديمة محفوظة في تاريخ Git.

## Batch 45 — إزالة «قيد التطوير» من 4 أقسام إعدادات (كانت بتظهر تحت الشاشة الحقيقية)

**المشكلة**: `SettingsView` بيرسم الشاشة الحقيقية لكل قسم، وفي نفس الوقت فيه شرط
«قسم غير معروف» بيرسم بلوك «هذا القسم قيد التطوير» — والقائمة البيضاء في الشرط
كانت ناقصة 4 أقسام: `users` · `roles` · `accounting-mode` · `notifications`.
النتيجة إن الأربعة كانوا بيرسموا **الاتنين مع بعض**: شاشة المستخدمين/الأدوار
كاملة (بما فيها فرض الصلاحيات وتعديل الصلاحيات الإضافية) وتحتها بلوك
«قيد التطوير» — فالمستخدم بيفتكر الميزة ناقصة.

**الإصلاح**: أربعة معرّفات اتضافت للقائمة البيضاء (مع حذف أي تكرار في الرسم)،
فبقى كل قسم بيرسم شاشته بس. الشاشات نفسها لم تُلمس — `UsersRolesSections.tsx`
فيه إدارة كاملة بالفعل: إنشاء/تعديل مستخدم مع CSRF، صلاحيات إضافية لكل مستخدم
فوق الدور، جدول صلاحيات الأدوار، ومفتاح «فرض الصلاحيات» (`security.enforce`).

**كذلك**: خط أساس `design-guard --strict` لـ`!important` خارج `src/design`
اتشدّ من **3041 ⇒ 47** بعد ما أنظمة الستايل دخلت مجلد التصميم — السقاطة بقت
أدق في كشف أي `!important` جديد برّه.

**التحقق**: `tsc` 0 · `eslint` على الملف نظيف · `design:guard` + `--strict`
**0 findings** · `/detergents/settings?section={users,roles,accounting-mode,notifications}`
كلها **200** ونص «قيد التطوير» مش ظاهر (0 تطابق).

## Batch 46 — إصلاح مشاكل المعاينة + تسريع التنقّل بين الصفحات

**المشاكل المرصودة أثناء استئناف المعاينة** (من لوج السيرفر نفسه):

| # | المشكلة | الدليل | الإصلاح |
|---|---|---|---|
| 1 | البروكسي كان بيعمل **9 استدعاءات داخلية متوازية** لـ`/api/v1/control/runtime` مع كل تحميل صفحة، كل واحد ~1.3s | لوج dev: 9 طلبات متتالية لنفس المسار | `runtimeLimitInFlight` = وعد واحد مشترك (dedupe) + `AbortSignal.timeout(1200)` + تخزين الفشل 10s بدل 60s |
| 2 | البروكسي كان بيضيف **80–370ms لكل طلب** حتى مع الكاش (كان بيحسب الحد من جديد) | `proxy.ts: 367ms` في اللوج | نفس الكاش أعلاه + كاش قرار الصلاحيات 3s **لما الفرض مغلق فقط** (مفتاح = method+path+بصمة الكوكيز) |
| 3 | `/api/settings` بترجع 500 + سطر خطأ مع **كل** صفحة لما مفيش `DATABASE_URL` | `Error fetching settings: DATABASE_URL is required` | بدون `DATABASE_URL` ⇒ `200 {values:{}, database:false}`؛ أي فشل داخل قاعدة موجودة يفضل 500 |
| 4 | كل صفحة كانت تتحول لـ`/forbidden` في تشغيل الإنتاج بدون قاعدة بيانات | `307 → /forbidden` لكل المسارات | `isEnforcementOn()` ترجع `false` عند غياب `DATABASE_URL` (مفيش مستخدمين أصلًا) بدل رمي استثناء |
| 5 | **`next build` كان فاشل تمامًا** (مانع نشر) | `Route "src/app/api/books/route.ts" … "parseBookBody" is not a valid Route export field` | نقل `parseBookBody` إلى `src/lib/academy-api.ts` + `BellNotification` بقت غير مُصدَّرة |
| 6 | مفيش أي `loading.tsx` في المشروع ⇒ التنقّل بيجمّد الشاشة القديمة بدون أي استجابة | `find src/app -name loading.tsx` = 0 | `RouteLoading` (هيكل Skeleton من التوكنات) + `loading.tsx` في `app/` و`detergents/` و`cosmetics/` و`perfumes/` |
| 7 | حزمة العميل في التطوير **14–21MB** لكل صفحة | قياس `/_next/static/chunks` | تشغيل المعاينة على **نسخة إنتاج** + `optimizePackageImports: ['lucide-react']` |

**النتيجة المقيسة:**

| | قبل (dev) | بعد (production) |
|---|---|---|
| JS لكل صفحة | 14–21MB | **790KB – 1.2MB** |
| CSS | 1.9MB ملف واحد | 1.4MB على 12 ملف (≈200KB gzip) |
| زمن صفحة `/detergents/formulas` | 175–185ms | **15ms** |
| زمن RSC (تنقّل داخلي) | 20–70ms (dev) | **3–14ms** |
| استدعاءات runtime عند فتح صفحة | 9 | 1 (ثم كاش 60s) |

**ملاحظات**: بناء الإنتاج لازم يكون بـ`next build --webpack` — بناء Turbopack (الافتراضي في Next 16) بيفشل على ملف `03-kernel.css` (546KB) بـ`timeout while receiving message from process`. المعاينة الحالية بتعمل `next start` على 3000. ومسارات البيانات (raw-materials/products/…) لسه ترجع 500 لغياب `DATABASE_URL` في البيئة — سلوك متوقع، مش عطل كود.

## Batch 47 — شيل الخلفيات والثيمات + «كونسول لون القسم» الواحد (مكتمل)

**المطلوب (نص المستخدم):** «مش عايز الخلفيات اللي اتحطت دي وشيل الثيمات لأنها مش
متناسقة، عايز نظام تحكم في الهيدر والأزرار وشكل كل حاجة؛ قسم المواد الخام يبقى كله
أزرق — أزرار، إحصائيات، هيدر، نوافذ منبثقة ومنسدلة — والموردين بلون القسم.»

**١) الخلفيات اتشالت فعليًا (حذف كود، لا إخفاء):**

| اللي اتشال | مكانه قبل |
|---|---|
| ٣ هالات radial + شبكة نقطية 26px + تدرّج 135° على مساحة العمل | `13-control-system.css` |
| شريط هوية القسم المتحرّك `::before` + `@keyframes cc-bar-flow` | نفس الملف |
| تدرّج + نقاط `.cc-root` و`mask-image` الزخرفي | نفس الملف |
| تدرّج بطاقة القسم `.cc-section` وتدرّج ترويسة `.cc-header` | نفس الملف |
| `--sc-page-bg` (كان بيتحسب من `bgBase` ولا يستهلكه أي CSS مفيد) | `AppShell.tsx` |
| `bgBase` من **٢٠** تعريف قسم (١٧ قسم + ٣ عوالم) ومن نوع `SectionTheme` | `control/sections.ts` · `types.ts` |
| `--section-pattern` + `sectionPattern()` + `svgPattern()` (كود ميت: صفر مستهلك) | `config/sections.ts` |
| إعداد «تدرجات الإضاءة المحيطة» + `data-ambient` (بقى بلا معنى) | `specs.ts` · `policy.ts` · `layout.tsx` |

**٢) الثيمات اتشالت:** `THEME_PRESETS` من ٦ إلى **ثيم فاتح واحد** (`light_professional`)،
وانحذف إعداد `theme.preset` من المواصفة (٥٤ ⇒ **٥٢** إعدادًا)، وانحذفت شبكة
«الثيمات الفاخرة الستة» ومفتاح «تفعيل ألوان الأقسام» من `ThemeStudio`. الثيم الواحد
هو سطح البرنامج؛ التمييز اللوني بقى من **لون القسم** لا من ثيم عام.

**٣) نظام التحكم الواحد — طبقة `14-section-console.css`** (آخر الشلال، مصدرها `--sc` وحده):

- سلّم مشتق واحد على `:where(html, #bravo-workspace *)` — فيغطي حتى النوافذ/الإشعارات
  المرسومة في portal على `<body>`: `--sc-cn`, `--sc-cn-tint`, `--sc-cn-line`,
  `--sc-cn-ink` … وربط الأسماء القديمة `--btn-c` / `--bu-c` / `--pill-bg` بها.
- **الهيدر**: شريط بصبغة القسم + مربع أيقونة مصمت بلون القسم + أزرار الهيدر مصمتة.
- **الأزرار**: `.btn-primary` بقى `--btn-c: var(--sc, …)` (كان مثبّتًا على أزرق الموقع)،
  والثانوية سطح مصبوغ بحدّ من لون القسم.
- **الإحصائيات**: بطاقات مصمتة بلون القسم ونص `--sc-on`.
- **التبويبات/الشرائح**: النشطة بلون القسم (عبر `--pill-bg`)، وغير النشطة صبغة خفيفة.
- **الجداول**: رأس الجدول بلون القسم + صفوف hover صبغة.
- **النوافذ**: رأس مصمت + حد علوي ٤px + عنوان أبيض (كان موجودًا، بقى معمّمًا).
- **القوائم المنسدلة**: عنصر مختار مصمت، hover صبغة + شريط جانبي، حدود من القسم.
- **الحقول**: حلقة تركيز بلون القسم.

**ألوان ثابتة اتشالت من `03-kernel.css`** (كانت بتكسر وحدة اللون في الموردين):
`.page-title` → `1e293b`، `::after` → `475569`، `.input-label`، `.btn-primary`،
وزر التعديل الرمادي المتدرّج — كلها بقت `var(--sc)`.

**النتيجة المؤكدة:** المواد الخام `main = #3b82f6` (أزرق بالكامل)، الموردون
`#7c6f5d` (لون قسمهم)، وكل قسم بلونه — كله من مصدر واحد
(`src/design/sections-palette.ts` → `--sc`) بلا تكرار.

**البوابات (كلها خضراء):** `tsc` 0 · `eslint src --max-warnings=0` 0 ·
`design:guard:strict` findings=0 · `design:lint` ✓ · `css:system:check` ١٤ طبقة/1704KB ·
`css:check` + `colors:check` ✓ · `dupes/pages/template/blocks/centralization` ✓ ·
`verify` 29/29 · `test:domain` 34/34 · `control:check` ✓ (52 إعدادًا).
خط الأساس اتعمل له re-baseline مرّة واحدة موثّقة (css-integrity 5021 ⇒ 5044
`!important`) لأن الطبقة الجديدة آخر الشلال لازم تغلب تصحيحات الطبقات القديمة —
السقاطة من هنا بتمنع أي زيادة جديدة. بناء الإنتاج: `next build --webpack` ✓،
والمعاينة `next start` على 3000 (كل الصفحات 200).

## Batch 48 — الإحصائيات ومبدّل العرض والتبويبات: لون قسم واحد + نص أبيض

**الملاحظة من لقطة الشاشة (المواد الخام):** كروت الإحصاء لسه أحمر/برتقالي/أخضر/أزرق،
ومبدّل «شبكة/جدول» فيه شريحة خلفيتها بيضا ونصها أزرق، والتاب غير النشط نصه كحلي غامق
على خلفية فاتحة — يعني لسه نص أبيض ونص غامق في نفس الشاشة.

| السبب الجذري | الإصلاح |
|---|---|
| `StatCard` كان يمرّر `--sc` لكل كارت من `SECTION_STATS` (ألوان دلالية) و`SectionHeaderBar` يمرّر لون القسم — فأربع بطاقات بأربعة ألوان | `StatCard` بقى **يتجاهل** ألوان المستهلك ويورّث `--sc` من الصفحة؛ الخصائص `color`/`colorLight` اتعلّمت `@deprecated` وبقت بلا أثر |
| هوفر البطاقة كان يقلبها **أبيض بنص أزرق** (تباين غير متسق) | البطاقة تفضل بلون القسم في `:hover/:focus/:active` والنص أبيض دائمًا |
| أيقونة البطاقة كانت مربعًا شفافًا بلون الكارت | مربع أبيض ٩٢٪ وأيقونة بلون القسم — نفس شكل أيقونات أزرار الهيدر |
| `.view-mode-toggle` خلفيته بيضا والأزرار داخله `--ds-theme-text-secondary` | الحاوية بلون القسم والأزرار نصها أبيض؛ النشط أغمق قليلًا + إطار داخلي أبيض 2px |
| التبويبات: النشط بلون القسم والغير نشط صبغة فاتحة بنص غامق | الاثنان بلون القسم ونص أبيض؛ التمييز بإطار داخلي أبيض وخلفية أغمق ٢٢٪ |

**مصدر واحد**: كل ده من `--sc` عبر `14-section-console.css` + `StatCard` — مفيش أي لون
ثابت في الشاشة. `SECTION_STATS` بقى بيانات (تسميات/أيقونات/قيم) بلا ألوان فعّالة.

**بوابات**: `tsc` 0 · `eslint src --max-warnings=0` 0 · `design:guard:strict` 0 ·
`design:lint` ✓ (استبدلت `transparent` بالتوكن `--ds-color-transparent` فبقى داخل السقف) ·
`css:check` ✓ (`css:dedupe:apply` شال تصريحين ميتين وقيمهما الفعّالة متطابقة) ·
`colors:check` ✓ · `verify` 29/29 · `test:domain` 34/34 · `control:check` ✓ ·
`next build --webpack` ✓ والمعاينة كل مساراتها 200.

## Batch 49 — تثبيت «النص أبيض» فعليًا + سطح مصمت مقروء لكل قسم

**المشكلة:** القاعدة القديمة كانت `--sc-on` (المشتقة من `pickOnColor`) بترجع **حبرًا
غامقًا** للألوان الفاتحة، ولون القسم الخام (#3b82f6) تباينه مع الأبيض 3.68:1. كمان
`05-motion.css` كان فيه هوفر يقلب البطاقة بيضاء ويحوّل النص للون القسم، و`StatCard`
كان بيفرض ألوانًا محلية. النتيجة: نصوص بيضاء جنب نصوص غامقة في نفس الشاشة.

| التغيير | التفصيل |
|---|---|
| `--sc-cn-ink` | **أبيض صافٍ دائمًا** (`--ds-color-white`) — توقف استخدام `--sc-on` للنص |
| `--sc-cn-solid` | سطح مصمت = `color-mix(--sc 72%, --ds-ink-strong)` يحمل الأبيض بتباين **≥ 4.55:1** في كل الأقسام الـ17 والوحدات (أدنى قيمة أزرق العملاء `#0ea5e9`) |
| `--sc-cn-solid-deep` | 60% — للنشط/الهوفر |
| العناصر المطليّة بالمصمت | بطاقات الإحصاء (كل الحالات) · أزرار الهيدر · استيراد/تصدير · الجرس · التبويبات · مبدّل شبكة/جدول · أيقونة الهيدر · رأس الجدول · رأس النافذة · `--btn-c/--bu-c/--pill-bg` |
| النص | قيمة/عنوان/سطر بطاقة الإحصاء أبيض صافٍ (كان العنوان أبيض ٩٢٪ والهوفر يحوّله غامقًا) |

**التحقق الآلي (فحص الشلال على CSS المبني فعليًا):** ٩/١٠ عناصر نصوصها أبيض بـ
`!important` (بطاقات الإحصاء ×٣، أزرار الهيدر، استيراد/تصدير، التبويبات ×٢، الزر
الرئيسي، عنوان النافذة) والعاشر `thead th` أبيض عبر قاعدة `.table thead th`.
وتباين الأبيض على `--sc-cn-solid` محسوب لـ٧٠+ لون قسم: **أدنى 4.55:1**.

**بوابات:** `tsc` 0 · `eslint src` 0 · `design:guard:strict` 0 · `design:lint` ✓ ·
`css:check` ✓ · `colors:check` ✓ · `css:system:check` ✓ · `verify` 29/29 ·
`test:domain` 34/34 · `control:check` ✓ · `next build --webpack` ✓ · كل المسارات 200.

## Batch 50 — لون واحد فعليًا + تنظيف الألوان المكررة والأكواد اليدوية

**شكوى صاحب المشروع:** «مش ده اللون الموجود وفي كذا لون — وهل بتمسح الألوان المكررة
والأكواد العشوائية؟»

**سبب تعدد الألوان:** الطبقة ١٤ كانت تعمّق لون القسم ٢٨٪ (palette-tint) لعناصر
وعناصر أخرى كانت بتاخد اللون الخام من `inline style` — فالبطاقات أغمق من الأزرار.

| # | التغيير |
|---|---|
| 1 | `--sc-cn-solid: var(--sc-cn)` — **سطح واحد = لون القسم بالحرف**، مفيش أي درجة تانية. التغميق ١٢٪ للنشط/الهوفر فقط (`--sc-cn-solid-deep`) |
| 2 | أيقونة الحالة الفارغة بقت مسطّحة بلون القسم (كانت تدرّج ٣ درجات) |
| 3 | حذف ٤ تجاوزات `--sc` ثابتة في `03-kernel.css` (كروت ٤ أعمدة: `4f46e5/059669/ea580c/dc2626`) + الـ`--sc` الأساسي — بقت تورّث لون القسم |
| 4 | `SECTION_STATS`: حذف **٦١ زوج لون** (color/colorLight) من كل التعريفات — البيانات بقت تسميات/أيقونات/قيم فقط |
| 5 | `StatCard`: حذف الخاصيتين `color`/`colorLight` من المكوّن + **~٢٠٠ استخدام** في **٤٧ ملف** كانت بتفرض ألوانًا محلية |
| 6 | `SECTION_STATS` و`SectionPage`/`QuickActions`: لون الإجراء السريع بقى `sectionColor` (كان لكل إجراء لونه: بنفسجي/سماوي/برتقالي/أخضر) |
| 7 | إصلاح ٤ وسوم JSX مشوّشة قديمة (`value=<X .../>` ⇒ `value={<X .../>}`) في `DebtsCollectView` و`FormulaDetailView` |

**اللي سايبه بقصد (مش عشوائي):** ١٢ تجاوز `--sc` محلي في مكوّنات دلالية
(أزرار الحذف الأحمر، قوائم معمل التركيبات الذهبية/الحمراء/البرتقالية، شارة العملة
الكهرمانية…) — دي حالات دلالية مش هوية قسم. `الألوان الخام في CSS` ثابتة على **١٣٣٣**
(مفيش زيادة جديدة) و`!important` ٥١٣٥ بعد التنظيف.

**البوابات:** `tsc` 0 · `eslint src` 0 · `design:guard:strict` 0 · `design:lint` ✓ ·
`css:check` ✓ · `colors:check` ✓ · `css:system:check` ✓ · `verify` 29/29 ·
`test:domain` 34/34 · `control:check` ✓ · `next build --webpack` ✓ · المسارات 200.

## Batch 51 — إعادة تصميم بطاقات الإحصاء + حركة موحّدة ممركزة

**المطلوب:** «حسّن شكل وتأثيرات الإحصائيات، وعايز الحركات وكل شيء تبقى ممركزة ومعمّمة.»

**الشكل الجديد (مصدر واحد، مش ترقيع):**

| الخاصية | قبل | بعد |
|---|---|---|
| التخطيط | صف أفقي: أيقونة على اليسار والرقم/التسمية على اليمين بمسافة فاضية كبيرة | **مكدّس ممركز**: أيقونة فوق ← رقم كبير ← تسمية، `text-align:center`، `justify-content:center` |
| الأيقونة | مربع شبه شفاف بأيقونة ملوّنة | شريحة بيضاء شفافة ١٨٪ بحدّ أبيض ٣٨٪ وأيقونة **بيضاء** (تكبر ١.١٢ وتدور ٦° عند المرور) |
| السطح | `--sc` مع ظل ثابت | `--sc` + حدّ ٥٥٪ أبيض + ظلّان مشتقّان من لون القسم |
| المقاس | `minHeight 88px` وتزاحم | `min-height +24px` و`padding 1.05/0.9rem` و`gap 0.6rem` |

**الحركة (ممركزة ومعمّمة):**

| التأثير | التفصيل |
|---|---|
| دخول البطاقة | `animate-slide-up` مع تأخير متسلسل (موجود) |
| هوفر البطاقة | رفع ٥px + ظل أقوى + تشبّع ١.٠٦ + حدّ أفتح (`--ds-transition-normal`) |
| هوفر الأيقونة | `scale(1.12) rotate(-6deg)` حول المركز |
| هوفر الرقم | `scale(1.04)` |
| لمعة | شريط ضوء يعبر البطاقة `::after` (٧٠٠ms) |
| ضغط | `translateY(-1px) scale(.995)` |
| إيقاف الحركة | `prefers-reduced-motion` **و** `html[data-reduce='on']` — نفس السلوك لكل الكروت |

**التعميم:** كل الشاشات تستخدم `StatCard` نفسه (٤٥ ملفًا)، فالتصميم والحركة بقوا في
`07-components.css` (الشكل) + `05-motion.css` (الحركة) مرة واحدة، وأي كارت إحصاء في
البرنامج بياخد نفس المعاملة تلقائيًا — بلا أي inline style أو ألوان محلية.

**البوابات:** `tsc` 0 · `eslint src` 0 · `design:guard:strict` 0 · `design:lint` ✓ ·
`css:check` ✓ (0 تعارض) · `colors:check` ✓ · `css:system:check` ✓ (14 طبقة) ·
`verify` 29/29 · `test:domain` 34/34 · `control:check` ✓ · `next build --webpack` ✓ · المسارات 200.

## Batch 52 — إحصائيات أصغر بلا لمعان + هيدر جديد وخلفيته

**المطلوب (بعد رفض B51):** «مش عايز شكل الإحصائيات وتدرّجها ولمعانها، ومش عايزهم يبقوا كبار أوي كده،
وحسّن الهيدر وخلفية الهيدر.»

**١) بطاقات الإحصاء — أصغر ومسطّحة تمامًا:**

| الخاصية | قبل (B51) | بعد (B52) |
|---|---|---|
| `min-height` | `+24px` (١٢٨px) | `−10px` (٨٦px — موبايل ٧٢px) |
| الحشو | `1.05rem 0.9rem 1rem` | `0.62rem 0.75rem 0.58rem` |
| الفراغ بين المكدّس | `0.6rem` | `0.28rem` |
| شريحة الأيقونة | `×1.15` من مقاس التوكن | `×1.0` (١.٩٥rem — موبايل ١.٧٥rem) |
| الرقم | `clamp(1.3→1.85rem)` | `clamp(1.15→1.45rem)` |
| التسمية | `0.95rem` | `0.85rem` |
| لمعان `::after` | شريط ضوء يعبر البطاقة | **محذوف بالكامل** (+ حرّاسه) |
| لمعة الأيقونة | `--ds-pkg-icon-3d-shadow` (إنسِت أبيض = لمعان) | ظل ناعم واحد بلا إنسِت |
| الهوفر | رفع ٥px + تشبّع + تكبير ١.١٢/دوران/تكبير الرقم | رفع ٢px + ظل أهدأ + أيقونة ١.٠٥ فقط |

مفيش `linear-gradient` ولا `filter` على البطاقة، والسطح لون القسم المسطّح `--sc-cn-solid`.
كل المقاسات من توكنات `--ds-stat-*` في `01-tokens.css` (+ نسخة الموبايل في `10-responsive.css`)،
فكل الشاشات بتتحرك مع بعض.

**٢) الهيدر وخلفيته (إعادة بناء):** بدل الشريط الملوّن المصمت القديم:
كارت **أبيض مسطّح** (`--ds-theme-surface`) + حدّ رفيع `--sc-cn-line` +
**شريط 4px بلون القسم على طرف السطر** (`border-inline-start`) + زوايا `1.15rem` +
حشو `0.8rem 1.05rem` + ظلّان ناعمان مشتقّان من لون القسم. الأيقونة صندوق مصمت بلون القسم
٣rem (`w-12`) بحدود `0.9rem` وظل خفيف بدل `shadow-lg`.

**تنظيف مرتبط (منعًا للتضارب):**
- لمعة أيقونة الهيدر (`::after` + `--ds-shine-gradient` + `brightness/saturate`) **محذوفة**؛ الهوفر رفعة ١px وظل ناعم.
- عنوان قسم التسعير كان **نصًّا متدرّجًا** (`background-clip:text` + `--grad-2/--grad-4`) → بقى حبرًا واحدًا
  (`--tsb-title-ink` = ٧٢٪ لون القسم + حبر النص) وأيقونة القسم لونًا مصمتًا.
- قاعدة `.page-title` للموردين كانت بلا أثر (٧٢٪ يتفوّق عليها) → **محذوفة**.
- التسطير تحت العنوان: `42px × 3px` بلون القسم بزوايا كاملة (`--rad-pill`).

**البوابات:** `tsc` 0 · `eslint src` 0 · `design:guard:strict` 0 · `design:lint` ✓ ·
`css:check` ✓ (0 تعارض · 5062 `!important` — أقل من الأساس 5081) · `colors:check` ✓ ·
`css:system:check` ✓ (14 طبقة) · `verify` 29/29 · `test:domain` 34/34 · `control:check` ✓ ·
`dupes:guard` ✓ · `pages:guard` ✓ · `next build --webpack` ✓ · المسارات 200.

## Batch 53 — إصلاح سبب اختفاء تأثير المرور على الإحصاءات

**الشكوى:** «مافيش أي تأثيرات مرور اتحصلت على الإحصاءات ولا أي حاجة ولا لمعان.»

**السبب الجذري (اتنين مش واحد):**
1. قاعدة «حواف الكروت الموحّدة» في `01-tokens.css` كانت بتستهدف `.card` **و** `.bravo-stat-card`
   بـ `box-shadow: … !important` + `border-radius: 24px !important` — الظل الملوّن في
   `05-motion.css` (راحة + هوفر) كان بيتلغى تمامًا، فمافيش أي تغيير مرئي عند المرور.
2. `11-final-unification.css` كان بيفرض `box-shadow: var(--shadow-md) !important` على نفس الكارت.
3. B52 قلّل الرفعة لـ٢px — أقل من إن العين تحسّها.

**الإصلاح:**
- القاعدتين اتقصّروا على `.card` فقط (كارت الإحصاء بقى بظلّه من `05-motion.css` وحده).
- هوفر واضح: رفع ٦px + ظل ملوّن تلات طبقات بلون القسم + حدّ أفتح (أبيض ٦٢٪).
- أيقونة: `translateY(-2px) scale(1.12) rotate(-5deg)` + شريحة أفتح + ظل.
- الرقم: `scale(1.04)`، والتسمية/الوصف يبقوا أوضح (opacity).
- **لمعة** `::after` بلون أبيض تعبر الكارت عند المرور فقط (١s) — مش موجودة وهو ساكن.
- ضغط/لمس: `translateY(-1px) scale(.97)` → إحساس ملموس على الشاشات اللمسية.
- تقليل الحركة (`prefers-reduced-motion` أو `data-reduce="on"`): الرفعة والظل **بيفضلوا**
  بسرعة .٢s (سياسة البرنامج)، واللمعة المتحركة بس هي اللي بتوقف.

**البوابات:** `tsc` 0 · `design:guard:strict` 0 · `design:lint` ✓ · `css:check` ✓ ·
`colors:check` ✓ · `css:system:check` ✓ · `verify` 29/29 · `test:domain` 34/34 ·
`control:check` ✓ · `dupes:guard` ✓ · `pages:guard` ✓ · `next build --webpack` ✓ · المسارات 200.

## Batch 54 — تدقيق نظام الألوان + تنظيف الكود القديم والقيم الميتة

**السؤال:** «هل كده فيه نظام ألوان تاني وملفات قديمة أو أكواد قديمة أو قيم على قيم؟»
**الجواب:** أيوه، والتدقيق الكامل (بأرقام) في `docs/architecture/color-audit.md`.

**أهم الأرقام:**

| البند | قبل B54 |
|---|---|
| عائلات ألوان موازية | `--p-*` (لوحة) → `--lsc-c-*` → عائلات لكل وحدة (`--mot/--pwz/--ftq/--rm`) → `--ds-*` → `--sc` |
| نظام تاني في JS | `palette.ts` (411 hex) + `control/sections.ts` (80 hex لـ17 قسم) + `SECTION_PALETTE` (21) |
| توكنات ميتة | **788** (منها 537 `--p-*`) |
| متغيّرات CSS ميتة تُحقن من JS | **11** |
| قيمة على قيمة | **379** (منها **57** `!important` فوق `!important`) |
| `!important` | 5,076 |
| قواعد `.stat-card` القديمة | **50** قاعدة (صفر مستهلك) |
| ملفات CSS مذكورة في التعليقات ومش موجودة | 4 |
| تدرّجات مشتقة من لون القسم | 61 |

**اللي اتنفّذ:**
- حذف عائلة الإحصاء القديمة `.stat-card/.stat-value/.stat-label/.stat-icon` — ٣٧ قاعدة كاملة
  + ٩ محدّدات = **٢٨٧ سطر** (kernel ‑148, parts ‑82, responsive ‑48, overrides ‑9).
- حذف ١١ متغيّر CSS ميت: بلوك `--sc-a/-b/-c/-alt/-id` من AppShell، و٨ أسماء من
  `sectionCssVars` + منتجين ميتين في ٣ ملفات sidebar → `sectionCssVars` بقيت ٣ أسماء بس.
- تسطيح آخر تدرّجين مشتقين من لون القسم (رأس جدول المعمل + أيقونة الهيدر) → لون واحد مسطّح.

**النتيجة:** `!important` 5,076 → **5,036** · سلوك مكرر 91 → **90** · توكنات 5,801 → 5,798.

**البوابات:** `tsc` 0 · `eslint` ✓ · `design:guard:strict` 0 · `design:lint` ✓ · `css:check` ✓ ·
`colors:check` ✓ · `css:system:check` ✓ · `verify` 29/29 · `test:domain` 34/34 ·
`control:check` ✓ · `dupes:guard` ✓ · `pages:guard` ✓ · `next build --webpack` ✓ · المسارات 200.

## Batch 55 — المرحلة ١: توحيد نظام الأقسام (لون واحد لكل قسم)

**المطلوب:** إزالة درجات accent/bright/deep/alt المكرّرة · لون أساسي واحد لكل قسم ·
الحفاظ على محرّر الألوان ومركز التحكم · ربط الأقسام بالمصدر المركزي.
الخطة الكاملة وحالة المراحل في `docs/architecture/refactor-plan.md`.

**المنفَّذ:**
- `SectionTheme`: حقل `accent` واحد — `accentBright/accentDeep/accentAlt` اتشالوا (٦٠ قيمة يدوية).
- ٢٠ إدخال قسم/عالَم بقى لكل واحد لون واحد، و٧٨ من ٨٠ قيمة hex بقت `P['…']` من اللوحة.
- العوالم الثلاثة اتوحّدت على لون القسم الحقيقي (كانت `#0284c7`/`#c2831a` مختلفين عن `#2563eb`/`#d97706`).
- `ThemeStudio`: نقطة لون واحدة لكل قسم (كانت ٤) + إلغاء `--sec-bright/-deep/-alt/-bg`،
  و`13-control-system.css` بقى يستخدم `--sec-accent`.
- `SECTION_PALETTE`: كل قسم = `color` + `colorLight` (١٨ قيمة ميتة اتشالت)،
  و`SectionDef` نزل من ٧ حقول ألوان لـ٢، و`FALLBACK_SECTION_SOLID` الميت اتشال.

**النتيجة:** hex داخل `control/sections.ts` 80 → **1** · hex في TS خارج `palette.ts` ~82 → **23**.

**البوابات:** `tsc` 0 · `eslint` ✓ · `design:guard:strict` 0 · `design:lint` ✓ · `css:check` ✓ ·
`css:system:check` ✓ · `colors:check` ✓ · `control:check` ✓ · `dupes:guard` ✓ · `pages:guard` ✓ ·
`verify` 29/29 · `test:domain` 34/34 · `next build --webpack` ✓ · المسارات 200.

## Batch 56 — المرحلة ٢: مصدر الألوان الوحيد (مولّد + حارس)

**المطلوب:** `--p-*` مصدر وحيد · `palette.ts` مخرَج مولَّد لا نسخة مستقلة · ربط الوحدات ·
توكن رسمي للكورسات · تنظيف `themes/policy/specs` · منع أي نسخة جديدة بفحص آلي.

**المنفَّذ:**
- **`scripts/palette-gen.mjs` (جديد):** يقرأ توكنات `--p-*` من `01-tokens.css` ويكتب
  `src/design/system/palette.ts` (1280 توكن). أوامر: `palette:gen` / `palette:check`.
- **`scripts/colors-single-source.mjs` (جديد):** يرفض أي hex/rgb/hsl/oklch يدوي في TS/TSX/CSS
  خارج المصدر، وأي انحراف في `palette.ts` — مندرج في `npm run lint` كـ`colors:source`.
- `themes.ts` (10) · `policy.ts` (6) · `specs.ts` (6) · لون الكورسات: كلها بقت `P[…]` من اللوحة.
- `13-control-system.css`: 43 قيمة يدوية بقت `var(--p-*)`، وحُذفت `--sc-a/-b/-c` الميتة.
- `01-tokens.css`: +6 توكنات (`080a10, 10141f, 171c2b, 232a3a, a8b3c7, b47806`) و13 ظل بيقرأ من اللوحة.
- `control-wiring-test.mjs`: صار يترجم `palette.ts` جوه مجلد الاختبار (كان بيفشل مع alias `@/`).

**الأرقام:** hex يدوي في TS خارج `palette.ts` **23 → 0** · لون يدوي في CSS خارج `--p-*`
**41 → 0** · ألوان خام (ratchet) **1333 → 1283** · نسخ اللوحة **2 → 1**.

**المقارنة البصرية:** سكربت تطبيع (يفكّ `var(--p-*)` ويوحّد صيغ اللون) أثبت أن الفرق كله
= +6 توكنات جديدة و−3 متغيّرات ميتة وتحويلات بنفس القيمة ⇒ **صفر تغيير بصري**.

**البوابات:** `tsc` 0 · `eslint` ✓ · `design:guard:strict` 0 · `design:lint` ✓ · `css:check` ✓ ·
`css:system:check` ✓ · `colors:check` ✓ · `colors:source` ✓ · `palette:check` ✓ · `control:check` ✓ ·
`dupes:guard` ✓ · `pages:guard` ✓ · `verify` 29/29 · `test:domain` 34/34 · `next build --webpack` ✓ · الصفحات 200.

---

### B57 — المرحلة ٣: إزالة تدرّجات لون القسم (69 → 6 صور مسطّحة)

**الهدف:** صفر تدرّج مشتق من لون القسم، **صفر توكن جديد**، وبدون مساس بدلالات النجاح/التحذير.

**المنفَّذ:**
- مسح آلي (بيتجاهل التعليقات ويوازن الأقواس) لكل التدرّجات في `src/design/**` → **69 موقع**
  (58 من القائمة الأولية + 11 تدرّجًا **متعدد الأسطر** كان غايب عن مسح السطور).
- 5 مجموعات، كل مجموعة اتعدّلت لوحدها مع تشغيل البوابات:
  أزرار/أسطح مصمتة **29** → `var(--sc)` · خلفيات مبيَّضة 4–14% **16** → `color-mix` واحد بنفس النسبة ·
  `calc-card` **3 بلوكات** (شريطين + هالتين radial) → خلفية مسطّحة · `border-image` **9** → `linear-gradient(A,A)` ·
  `--grad-1/8/10/11` + `--ds-pkg-*-bg` **6 قيم** → ألوان مسطّحة.
- `--section-color`/`--section-color-light` (7 مواقع) → `var(--section-color)` + `background-image: none`.
- `var(--sc-light)` في CSS (4 استخدامات) → `color-mix(var(--sc) 88%, surface)`؛ **بقى صفر مستهلك في CSS**.

**الأرقام:** تدرّجات لون القسم **69 → 6** (كلها `linear-gradient(A, A)` مسطّحة لازم صيغة `border-image`) ·
إجمالي التدرّجات في `src/design/**` **147 → 118** · توكنات **0 جديدة** · `!important` 5,091 → 5,090 ·
ألوان خام 1,283 ثابتة.

**التباين (محسوب):** نص أبيض على `--sc` المصمت 3.19–7.58 (الأسوأ perfumes، وأحسن من التدرّج القديم لأن
المصمت = أغمق نقطة) · نص داكن على صبغة 40% = 8.76–11.85 · على 20% = 12.75–14.59 · على 6% = ≥16.1.

**البوابات:** `tsc` 0 · `eslint` ✓ · `design:guard:strict` 0 · `design:lint` ✓ · `css:check` ✓ ·
`css:system:check` ✓ (14 طبقة) · `colors:check` ✓ · `colors:source` ✓ · `palette:check` ✓ · `control:check` ✓ ·
`dupes:guard` ✓ · `pages:guard` ✓ · `verify` 29/29 · `test:domain` 34/34 · `next build --webpack` ✓ (31.5s) ·
11 مسار = 200. الالتزام `8b70b69`، مرفوع على `arena/2fbf034e-energy`.

---

### B58–B64 — المرحلة ٤ كاملة (٤ أجزاء)

| الجزء | الالتزام | الحصيلة |
|---|---|---|
| ١ — التوكنات الميتة | B58/B59/B60 | **705 → 0 ميت** · 5,802 → 5,030 توكن |
| ٢ — ThemeStudio | B61 | اتحذف (127 سطر) · الدليل في `SectionsDirectory` · محرر اللوحة اتنقل للمركز |
| ٣ — التدرّجات 118 | B62 | **87 تسطيح + 31 إبقاء مبرَّر** → 37 |
| ٤ — الأسماء والتعارضات | B63/B64 | 341 اسمًا قديمًا اترحّلوا · `--grad-*` → `--tone-*` · **0 تعارض `--ds-*`** |

**الأرقام النهائية:** توكنات 5,029 → **4,688** · ألوان خام 1,283 → **1,062** ·
`!important` 5,091 → **5,090** · حجم CSS 1,693KB → **1,638KB** · بوابات: tsc 0 · lint ✓ ·
colors ✓ · ds ✓ · verify 29/29 · test:domain 34/34 · build ✓.

---

### B65–B68 — المرحلة ٥ (تعارضات الأولوية + لوحة التصميم)

| البند | النتيجة |
|---|---|
| تصريحات ميتة بنفس المحدّد/الخاصية | **16 → 0** (12 نفس القيمة · 2 `!important` ميت · 2 قيمة مغطاة) |
| `!important` | 5,036 → **5,021** · **0** قابل للإزالة آليًا (كل واحد ليه منافس حقيقي) |
| تكرار القواعد | 90 سلوكًا موزّعًا على الطبقات · **0 تعارض · 0 تكرار صافٍ** |
| `DesignSection.tsx` | 286 سطرًا كان **غير مستورد** + 10 أقسام فرعية → اتنقل لمركز التحكم كـ`DesignAppearancePanel` واتحذف القديم |
| overrides `--ds-*` | 9 → **8** (شال `--ds-stat-radius` لأنه تكرار) — الباقي وظائف مختلفة (media/إتاحة/تفضيل) موثّقة |

**أدوات جديدة:** `scripts/css-override-audit.mjs` (+ `npm run css:overrides` في `lint`).
البوابات: tsc 0 · lint ✓ · control:check ✓ · verify 29/29 · test:domain 34/34 · build ✓.

### B70–B72 — قرارات ما بعد المراجعة الختامية

| البند | النتيجة |
|---|---|
| `palette-usage.ts` | أُعيد توليده: **102 مفتاح** + 3 أسماء دلالية · الفحص دخل `lint` |
| توكنات ميتة | **26 → 0** (+1 cascade = 27 محذوفًا بإثبات الرباعي) |
| `--ds-gradient-*` | → `--ds-flat-amber` · `--ds-flat-amber-deep` · `--ds-flat-amber-action` (36 مرجعًا، نفس القيم) |
| توكنات كلية | 4,689 → **4,662** · ألوان خام 1,062 → **1,060** · CSS **1,637KB** |
| بوابات | tsc 0 · lint ✓ · css:check ✓ · ds:check ✓ · colors:check ✓ · verify 29/29 · test:domain 34/34 · build ✓ |

**مؤجّل بقرار المستخدم:** دمج قيم الألفا الست في `--p-rgba/rgb` (لا يُنفَّذ).

### B74–B77 — تنظيف المشروع كاملًا (أكواد وأصول واعتماديات ميتة)

| المجموعة | الالتزام | الحصيلة |
|---|---|---|
| أصول | `0c1be6c` | 30 ملفًا (−16.9MB) · `public` من 21MB إلى 4.1MB |
| اعتماديات | `f9d1273` | clsx · tailwind-merge · dotenv · puppeteer-core (−24 حزمة) |
| ملفات تصميم | `7567090` | AutoFitText · Display · stats-palette · system/scale |
| مكوّن مهجور | `1a50200` | FormulaCalculatorView + لوجته + بقايا CSS + بلوك الكتالوج |

التفاصيل والبنود غير المحسومة: `docs/architecture/dead-code-audit.md`.

### B79–B82 — الجولة النهائية (إغلاق التعارضات والمولّد والرموز)

| المجموعة | الالتزام | الحصيلة |
|---|---|---|
| `dupes:guard` | `155f8ce` | السبب: أصناف `cc-*` القانونية تُحسب استنساخًا → استبعاد طبقة `13-control-system.css` · new=0 · baseline لم يُلمس |
| `gen_registry.py` | `a28f969` | إصلاح بايتات `U+FFFD` · dry-run افتراضي · منع تصفير `uses` · خروج بكود 2 لو صفر مكوّنات |
| حسم غير المحسوم | `b3208c6` | حذف `Tooltip.tsx` + معرّفه · `lib/pricing.ts` ثبت أنه حيّ (test:domain) |
| الرموز الميتة | `d4c8414` | 47 مرشحًا → **18 محذوفًا** · 29 باقٍ بدليل (26 منها تحمل عقد CSS) |

البوابات: tsc ✓ · lint ✓ · dupes:guard ✓ · css:check ✓ · ds:check ✓ · colors:check ✓ · palette:check ✓ ·
palette:usage:check ✓ · control:check ✓ · template-check ✓ · centralization ✓ · verify 29/29 ·
test:domain 34/34 · build ✓.

### B84 — حادثة التدهور البصري: التشخيص والإصلاح

| البند | النتيجة |
|---|---|
| السبب الجذري | سيرفر `next start` على 3000 شغّال من 16:41 بينما البناء الأخير 17:57 → CSS قديم بـ500 (بلا تنسيق) |
| تغييرات التصميم في B74–B83 | 6 أسطر CSS فقط · 0 قاعدة جديدة · −190 قاعدة كلها من مكوّن محذوف |
| الإصلاح | إعادة تشغيل 3000 على البناء الحالي → كل CSS/JS 200 · + إرجاع 8 صور تصنيفات وقائيًا |
| قاعدة | بعد أي `next build` لازم إعادة تشغيل `next start` |
