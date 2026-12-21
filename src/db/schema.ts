import {
  pgTable,
  text,
  varchar,
  integer,
  decimal,
  boolean,
  timestamp,
  uuid,
  jsonb,
  pgEnum,
  date,
  uniqueIndex,
  index,
  check,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

// ============================================================
// ENUMS - التعدادات
// ============================================================

export const userRoleEnum = pgEnum('user_role', [
  'admin',
  'manager',
  'production_manager',
  'accountant',
  'warehouse_manager',
  'sales_manager',
  'user',
]);

export const unitTypeEnum = pgEnum('unit_type', [
  'weight',
  'volume',
  'piece',
  'percentage',
]);

export const movementTypeEnum = pgEnum('movement_type', [
  'purchase',
  'manual_add',
  'production_consumption',
  'production_output',
  'sale',
  'return',
  'damaged',
  'expired',
  'adjustment',
  'transfer',
  'reservation',
]);

export const productionStatusEnum = pgEnum('production_status', [
  'draft',
  'awaiting_stock',
  'planned',
  'shortage',
  'ready',
  'approved',
  'in_progress',
  'paused',
  'quality_check',
  'completed',
  'cancelled',
]);

export const invoiceStatusEnum = pgEnum('invoice_status', [
  'draft',
  'confirmed',
  'paid',
  'partially_paid',
  'cancelled',
]);

export const paymentMethodEnum = pgEnum('payment_method', [
  'cash',
  'bank_transfer',
  'vodafone_cash',
  'instapay',
  'other',
]);

export const formulaStatusEnum = pgEnum('formula_status', [
  'draft',
  'testing',
  'approved',
  'archived',
]);

// ============================================================
// المستخدمون والمؤسسات
// ============================================================

export const organizations = pgTable('organizations', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: jsonb('name').$type<{ ar: string; en?: string; fr?: string }>().notNull(),
  logo: text('logo'),
  address: text('address'),
  phone: varchar('phone', { length: 50 }),
  email: varchar('email', { length: 255 }),
  currency: varchar('currency', { length: 10 }).default('EGP'),
  taxNumber: varchar('tax_number', { length: 50 }),
  settings: jsonb('settings').$type<Record<string, unknown>>().default({}),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

/** الأدوار — الأدوار الجاهزة presets في الكود، وهذا الجدول للأدوار المُنشأة من التحكم المركزي. */
export const roles = pgTable('roles', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  /** مفتاح الدور (slug) — يُربط بـ users.role_key */
  key: varchar('key', { length: 40 }).notNull(),
  name: jsonb('name').$type<{ ar: string; en?: string; fr?: string }>().notNull(),
  permissions: jsonb('permissions').$type<string[]>().default([]).notNull(),
  isSystem: boolean('is_system').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: text('password_hash'),
  name: jsonb('name').$type<{ ar: string; en?: string; fr?: string }>().notNull(),
  phone: varchar('phone', { length: 50 }),
  role: userRoleEnum('role').default('user').notNull(),
  /** دور مُنشأ من جدول roles (اختياري) — يتقدّم على الدور الجاهز عند وجوده */
  roleKey: varchar('role_key', { length: 40 }),
  permissions: jsonb('permissions').$type<string[]>().default([]),
  isActive: boolean('is_active').default(true).notNull(),
  lastLogin: timestamp('last_login'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ============================================================
// وحدات القياس
// ============================================================

export const units = pgTable('units', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  name: jsonb('name').$type<{ ar: string; en?: string; fr?: string }>().notNull(),
  symbol: varchar('symbol', { length: 20 }).notNull(),
  type: unitTypeEnum('type').notNull(),
  baseUnit: uuid('base_unit'),
  conversionFactor: decimal('conversion_factor', { precision: 15, scale: 6 }).default('1'),
  isBase: boolean('is_base').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================================
// العملات
// ============================================================

export const currencies = pgTable('currencies', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  code: varchar('code', { length: 10 }).notNull().unique(),
  name: jsonb('name').$type<{ ar: string; en?: string; fr?: string }>().notNull(),
  symbol: varchar('symbol', { length: 20 }).notNull(),
  /** سعر الصرف مقابل عملة البرنامج (الإفتراضية) */
  rate: decimal('rate', { precision: 20, scale: 6 }).default('1').notNull(),
  /** عملة البرنامج — واحدة فقط عبر جدول كامل */
  isDefault: boolean('is_default').default(false).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  sortOrder: integer('sort_order').default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ============================================================
// التصنيفات
// ============================================================

export const categories = pgTable('categories', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  parentId: uuid('parent_id'),
  name: jsonb('name').$type<{ ar: string; en?: string; fr?: string }>().notNull(),
  description: jsonb('description').$type<{ ar?: string; en?: string; fr?: string }>(),
  type: varchar('type', { length: 50 }).notNull(), // raw_material, product, formula, lesson
  section: varchar('section', { length: 20 }),
  icon: varchar('icon', { length: 50 }),
  color: varchar('color', { length: 20 }),
  sortOrder: integer('sort_order').default(0),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================================
// الموردون
// ============================================================

export const suppliers = pgTable('suppliers', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  section: varchar('section', { length: 20 }),
  code: varchar('code', { length: 50 }),
  name: jsonb('name').$type<{ ar: string; en?: string; fr?: string }>().notNull(),
  contactPerson: varchar('contact_person', { length: 255 }),
  phone: varchar('phone', { length: 50 }),
  email: varchar('email', { length: 255 }),
  address: text('address'),
  /** الرقم الضريبي للمورد (ETA) — اختياري، NULL = غير مُدخل بعد */
  taxNumber: varchar('tax_number', { length: 20 }),
  notes: text('notes'),
  emoji: varchar('emoji', { length: 16 }),
  images: jsonb('images').$type<string[]>().default([]),
  supplierType: varchar('supplier_type', { length: 20 }).default('raw_materials'),
  balance: decimal('balance', { precision: 15, scale: 2 }).default('0'),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ============================================================
// المواد الخام
// ============================================================

export const rawMaterials = pgTable('raw_materials', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  section: varchar('section', { length: 20 }),
  code: varchar('code', { length: 50 }),
  name: jsonb('name').$type<{ ar: string; en?: string; fr?: string }>().notNull(),
  scientificName: varchar('scientific_name', { length: 255 }),
  inciName: varchar('inci_name', { length: 255 }),
  categoryId: uuid('category_id').references(() => categories.id),
  supplierId: uuid('supplier_id').references(() => suppliers.id),
  unitId: uuid('unit_id').references(() => units.id),
  function: jsonb('function').$type<{ ar?: string; en?: string; fr?: string }>(),
  description: jsonb('description').$type<{ ar?: string; en?: string; fr?: string }>(),
  usages: jsonb('usages').$type<{ ar?: string; en?: string; fr?: string }>(),
  currentPrice: decimal('current_price', { precision: 15, scale: 4 }).default('0'),
  /** متوسط التكلفة المرجّح المتحرك (D1) */
  avgCost: decimal('avg_cost', { precision: 15, scale: 6 }).notNull().default('0'),
  currentQuantity: decimal('current_quantity', { precision: 15, scale: 4 }).default('0'),
  reservedQuantity: decimal('reserved_quantity', { precision: 15, scale: 4 }).default('0'),
  minStock: decimal('min_stock', { precision: 15, scale: 4 }).default('0'),
  maxStock: decimal('max_stock', { precision: 15, scale: 4 }),
  /** المستودع الافتراضي للمادة — يظهر في «محتويات المستودع» ويُقترح عند الاستلام */
  warehouseId: uuid('warehouse_id').references(() => warehouses.id),
  /** الكثافة جم/مل — لازمة للتحويل بين الوزن والحجم */
  density: decimal('density', { precision: 15, scale: 6 }),
  barcode: varchar('barcode', { length: 100 }),
  storageConditions: text('storage_conditions'),
  /** العمر الافتراضي بالأيام — لاشتقاق صلاحية اللوت عند غياب تاريخ صريح */
  shelfLifeDays: integer('shelf_life_days'),
  safetyInstructions: text('safety_instructions'),
  warnings: text('warnings'),
  emoji: varchar('emoji', { length: 16 }),
  images: jsonb('images').$type<string[]>().default([]),
  documents: jsonb('documents').$type<{ name: string; url: string }[]>().default([]),
  substitutes: jsonb('substitutes').$type<string[]>().default([]),
  isActive: boolean('is_active').default(true).notNull(),
  sortOrder: integer('sort_order'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ============================================================
// تاريخ أسعار المواد الخام
// ============================================================

export const rawMaterialPrices = pgTable('raw_material_prices', {
  id: uuid('id').primaryKey().defaultRandom(),
  rawMaterialId: uuid('raw_material_id').references(() => rawMaterials.id).notNull(),
  price: decimal('price', { precision: 15, scale: 4 }).notNull(),
  effectiveDate: timestamp('effective_date').notNull(),
  supplierId: uuid('supplier_id').references(() => suppliers.id),
  notes: text('notes'),
  createdBy: uuid('created_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================================
// التركيبات
// ============================================================

export const formulas = pgTable('formulas', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  section: varchar('section', { length: 20 }),
  code: varchar('code', { length: 50 }),
  name: jsonb('name').$type<{ ar: string; en?: string; fr?: string }>().notNull(),
  categoryId: uuid('category_id').references(() => categories.id),
  description: jsonb('description').$type<{ ar?: string; en?: string; fr?: string }>(),
  baseBatchSize: decimal('base_batch_size', { precision: 15, scale: 4 }).notNull(),
  batchUnitId: uuid('batch_unit_id').references(() => units.id),
  targetPh: decimal('target_ph', { precision: 5, scale: 2 }),
  targetViscosity: varchar('target_viscosity', { length: 50 }),
  notes: text('notes'),
  safetyInstructions: text('safety_instructions'),
  storageInstructions: text('storage_instructions'),
  packagingInstructions: text('packaging_instructions'),
  status: formulaStatusEnum('status').default('draft').notNull(),
  currentVersion: integer('current_version').default(1).notNull(),
  emoji: varchar('emoji', { length: 16 }),
  images: jsonb('images').$type<string[]>().default([]),
  createdBy: uuid('created_by').references(() => users.id),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ============================================================
// إصدارات التركيبات
// ============================================================

export const formulaVersions = pgTable('formula_versions', {
  id: uuid('id').primaryKey().defaultRandom(),
  formulaId: uuid('formula_id').references(() => formulas.id).notNull(),
  version: integer('version').notNull(),
  baseBatchSize: decimal('base_batch_size', { precision: 15, scale: 4 }).notNull(),
  batchUnitId: uuid('batch_unit_id').references(() => units.id),
  changeReason: text('change_reason'),
  totalCost: decimal('total_cost', { precision: 15, scale: 4 }),
  createdBy: uuid('created_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================================
// مكونات التركيبة
// ============================================================

export const formulaIngredients = pgTable('formula_ingredients', {
  id: uuid('id').primaryKey().defaultRandom(),
  formulaVersionId: uuid('formula_version_id').references(() => formulaVersions.id).notNull(),
  rawMaterialId: uuid('raw_material_id').references(() => rawMaterials.id).notNull(),
  percentage: decimal('percentage', { precision: 10, scale: 6 }).notNull(),
  quantity: decimal('quantity', { precision: 15, scale: 6 }).notNull(),
  unitId: uuid('unit_id').references(() => units.id),
  sortOrder: integer('sort_order').default(0),
  notes: text('notes'),
  isOptional: boolean('is_optional').default(false).notNull(),
});

// ============================================================
// خطوات التصنيع
// ============================================================

export const formulaSteps = pgTable('formula_steps', {
  id: uuid('id').primaryKey().defaultRandom(),
  formulaVersionId: uuid('formula_version_id').references(() => formulaVersions.id).notNull(),
  stepNumber: integer('step_number').notNull(),
  title: jsonb('title').$type<{ ar: string; en?: string; fr?: string }>().notNull(),
  description: jsonb('description').$type<{ ar?: string; en?: string; fr?: string }>(),
  duration: integer('duration'), // بالدقائق
  temperature: decimal('temperature', { precision: 5, scale: 2 }),
  mixingSpeed: varchar('mixing_speed', { length: 50 }),
  notes: text('notes'),
  images: jsonb('images').$type<string[]>().default([]),
});

// ============================================================
// مواد التعبئة والتغليف
// ============================================================

export const packaging = pgTable('packaging', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  code: varchar('code', { length: 50 }),
  name: jsonb('name').$type<{ ar: string; en?: string; fr?: string }>().notNull(),
  type: varchar('type', { length: 50 }), // bottle, jar, cap, label, box
  capacity: decimal('capacity', { precision: 15, scale: 4 }),
  capacityUnitId: uuid('capacity_unit_id').references(() => units.id),
  currentPrice: decimal('current_price', { precision: 15, scale: 4 }).default('0'),
  currentQuantity: decimal('current_quantity', { precision: 15, scale: 4 }).default('0'),
  minStock: decimal('min_stock', { precision: 15, scale: 4 }).default('0'),
  supplierId: uuid('supplier_id').references(() => suppliers.id),
  images: jsonb('images').$type<string[]>().default([]),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

/**
 * أصناف التعبئة والتغليف (الجدول التشغيلي المعتمد).
 * يوجد جدول packaging قديم للتوافق فقط — كل العمليات الجديدة تستخدم packaging_items.
 */
export const packagingItems = pgTable('packaging_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  code: varchar('code', { length: 50 }),
  name: jsonb('name').$type<{ ar: string; en?: string; fr?: string }>().notNull(),
  type: varchar('type', { length: 50 }), // bottle, jar, cap, label, box
  category: varchar('category', { length: 50 }),
  material: varchar('material', { length: 50 }),
  dimensions: jsonb('dimensions').$type<Record<string, unknown>>(),
  capacity: decimal('capacity', { precision: 15, scale: 4 }),
  capacityUnitId: uuid('capacity_unit_id').references(() => units.id),
  currentPrice: decimal('current_price', { precision: 15, scale: 4 }).default('0'),
  /** متوسط التكلفة المرجّح المتحرك (D1) */
  avgCost: decimal('avg_cost', { precision: 15, scale: 6 }).notNull().default('0'),
  currentQuantity: decimal('current_quantity', { precision: 15, scale: 4 }).default('0'),
  reservedQuantity: decimal('reserved_quantity', { precision: 15, scale: 4 }).default('0'),
  minStock: decimal('min_stock', { precision: 15, scale: 4 }).default('0'),
  maxStock: decimal('max_stock', { precision: 15, scale: 4 }),
  /** المستودع الافتراضي للصنف */
  warehouseId: uuid('warehouse_id').references(() => warehouses.id),
  supplierId: uuid('supplier_id').references(() => suppliers.id),
  isSterile: boolean('is_sterile').default(false).notNull(),
  shelfLifeDays: integer('shelf_life_days'),
  isPrintable: boolean('is_printable').default(false).notNull(),
  artworkFile: text('artwork_file'),
  printStatus: varchar('print_status', { length: 20 }).default('pending'),
  notes: text('notes'),
  barcode: varchar('barcode', { length: 100 }),
  images: jsonb('images').$type<string[]>().default([]),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ============================================================
// المنتجات
// ============================================================

export const products = pgTable('products', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  section: varchar('section', { length: 20 }),
  code: varchar('code', { length: 50 }),
  sku: varchar('sku', { length: 100 }),
  name: jsonb('name').$type<{ ar: string; en?: string; fr?: string }>().notNull(),
  categoryId: uuid('category_id').references(() => categories.id),
  formulaId: uuid('formula_id').references(() => formulas.id),
  formulaVersionId: uuid('formula_version_id').references(() => formulaVersions.id),
  description: jsonb('description').$type<{ ar?: string; en?: string; fr?: string }>(),
  packageSize: decimal('package_size', { precision: 15, scale: 4 }),
  packageUnitId: uuid('package_unit_id').references(() => units.id),
  packagingId: uuid('packaging_id').references(() => packaging.id),
  /** manufactured = يُصنّع بتركيبة، purchased = يُشترى جاهزاً */
  productType: varchar('product_type', { length: 20 }).default('manufactured'),
  barcode: varchar('barcode', { length: 100 }),
  unitId: uuid('unit_id').references(() => units.id),
  sourceBatchId: uuid('source_batch_id'),
  expiryDate: timestamp('expiry_date'),
  /** العمر الافتراضي بالأيام — صلاحية لوت الإنتاج = تاريخ الإنتاج + هذه المدة */
  shelfLifeDays: integer('shelf_life_days'),
  density: decimal('density', { precision: 15, scale: 6 }),
  purchasePrice: decimal('purchase_price', { precision: 15, scale: 4 }).default('0'),
  productionCost: decimal('production_cost', { precision: 15, scale: 4 }).default('0'),
  /** متوسط التكلفة المرجّح المتحرك (D1) */
  avgCost: decimal('avg_cost', { precision: 15, scale: 6 }).notNull().default('0'),
  wholesalePrice: decimal('wholesale_price', { precision: 15, scale: 4 }).default('0'),
  retailPrice: decimal('retail_price', { precision: 15, scale: 4 }).default('0'),
  currentQuantity: decimal('current_quantity', { precision: 15, scale: 4 }).default('0'),
  reservedQuantity: decimal('reserved_quantity', { precision: 15, scale: 4 }).default('0'),
  minStock: decimal('min_stock', { precision: 15, scale: 4 }).default('0'),
  /** المستودع الافتراضي للمنتج */
  warehouseId: uuid('warehouse_id').references(() => warehouses.id),
  /** أكواد الفاتورة الإلكترونية ETA (اختيارية — البديل الباركود/الكود عند البناء) */
  etaItemCode: varchar('eta_item_code', { length: 50 }),
  etaItemType: varchar('eta_item_type', { length: 10 }),
  etaUnitType: varchar('eta_unit_type', { length: 10 }),
  emoji: varchar('emoji', { length: 16 }),
  images: jsonb('images').$type<string[]>().default([]),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ============================================================
// باركودات المنتجات (أكثر من باركود لكل منتج)
// ============================================================

export const productBarcodes = pgTable('product_barcodes', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  productId: uuid('product_id').references(() => products.id).notNull(),
  barcode: varchar('barcode', { length: 100 }).notNull(),
  /** code128 | ean13 */
  type: varchar('type', { length: 20 }).notNull().default('code128'),
  isPrimary: boolean('is_primary').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================================
// دفعات التصنيع
// ============================================================

export const productionBatches = pgTable('production_batches', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  section: varchar('section', { length: 20 }),
  batchNumber: varchar('batch_number', { length: 50 }).notNull(),
  productId: uuid('product_id').references(() => products.id).notNull(),
  formulaVersionId: uuid('formula_version_id').references(() => formulaVersions.id),
  plannedQuantity: decimal('planned_quantity', { precision: 15, scale: 4 }).notNull(),
  actualQuantity: decimal('actual_quantity', { precision: 15, scale: 4 }),
  unitId: uuid('unit_id').references(() => units.id),
  wastage: decimal('wastage', { precision: 15, scale: 4 }).default('0'),
  wastageReason: text('wastage_reason'),
  status: productionStatusEnum('status').default('draft').notNull(),
  /** لقطة المكونات وقت بدء التصنيع — تضمن ثبات الاستهلاك حتى لو تغيّرت التركيبة */
  formulaSnapshot: jsonb('formula_snapshot').$type<Record<string, unknown>>(),
  reservationStatus: varchar('reservation_status', { length: 20 }).default('none'),
  emoji: varchar('emoji', { length: 16 }),
  images: jsonb('images').$type<string[]>().default([]),
  plannedStartDate: timestamp('planned_start_date'),
  plannedEndDate: timestamp('planned_end_date'),
  actualStartDate: timestamp('actual_start_date'),
  actualEndDate: timestamp('actual_end_date'),
  rawMaterialsCost: decimal('raw_materials_cost', { precision: 15, scale: 4 }).default('0'),
  packagingCost: decimal('packaging_cost', { precision: 15, scale: 4 }).default('0'),
  laborCost: decimal('labor_cost', { precision: 15, scale: 4 }).default('0'),
  electricityCost: decimal('electricity_cost', { precision: 15, scale: 4 }).default('0'),
  waterCost: decimal('water_cost', { precision: 15, scale: 4 }).default('0'),
  transportCost: decimal('transport_cost', { precision: 15, scale: 4 }).default('0'),
  overheadCost: decimal('overhead_cost', { precision: 15, scale: 4 }).default('0'),
  otherCosts: decimal('other_costs', { precision: 15, scale: 4 }).default('0'),
  totalCost: decimal('total_cost', { precision: 15, scale: 4 }).default('0'),
  costPerUnit: decimal('cost_per_unit', { precision: 15, scale: 4 }).default('0'),
  /** مستودع استهلاك الخامات (NULL = الافتراضي) */
  consumptionWarehouseId: uuid('consumption_warehouse_id').references(() => warehouses.id),
  /** مستودع استلام المنتج النهائي (NULL = الافتراضي) */
  outputWarehouseId: uuid('output_warehouse_id').references(() => warehouses.id),
  notes: text('notes'),
  qualityNotes: text('quality_notes'),
  /** مرحلة المنتج تحت التشغيل: bulk | filling | quality_check | finished */
  wipStage: varchar('wip_stage', { length: 20 }).default('bulk').notNull(),
  /** كمية الخلطة (Bulk) قبل التعبئة بوحدات المنتج */
  bulkQuantity: decimal('bulk_quantity', { precision: 15, scale: 4 }),
  /** نتيجة فحص الجودة: passed | conditional | failed */
  qualityResult: varchar('quality_result', { length: 20 }),
  /** رقم شهادة التحليل COA */
  coaNumber: varchar('coa_number', { length: 80 }),
  qualityCheckedBy: varchar('quality_checked_by', { length: 120 }),
  qualityCheckedAt: timestamp('quality_checked_at'),
  /** تكلفة انحراف الاستهلاك الفعلي عن المخطط (خامات + تعبئة) */
  consumptionVarianceCost: decimal('consumption_variance_cost', { precision: 15, scale: 4 }),
  createdBy: uuid('created_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ============================================================
// استهلاك المواد في التصنيع
// ============================================================

export const productionConsumption = pgTable('production_consumption', {
  id: uuid('id').primaryKey().defaultRandom(),
  batchId: uuid('batch_id').references(() => productionBatches.id).notNull(),
  rawMaterialId: uuid('raw_material_id').references(() => rawMaterials.id).notNull(),
  plannedQuantity: decimal('planned_quantity', { precision: 15, scale: 6 }).notNull(),
  actualQuantity: decimal('actual_quantity', { precision: 15, scale: 6 }),
  unitId: uuid('unit_id').references(() => units.id),
  priceAtTime: decimal('price_at_time', { precision: 15, scale: 4 }).notNull(),
  totalCost: decimal('total_cost', { precision: 15, scale: 4 }),
  /** انحراف الكمية = الفعلي − المخطط (بوحدة المخزون) */
  varianceQuantity: decimal('variance_quantity', { precision: 15, scale: 6 }),
  varianceCost: decimal('variance_cost', { precision: 15, scale: 4 }),
  notes: text('notes'),
});

// ============================================================
// حركات المخزون
// ============================================================

export const inventoryMovements = pgTable('inventory_movements', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  itemType: varchar('item_type', { length: 20 }).notNull(), // raw_material, product, packaging
  itemId: uuid('item_id').notNull(),
  movementType: movementTypeEnum('movement_type').notNull(),
  quantity: decimal('quantity', { precision: 15, scale: 4 }).notNull(),
  unitId: uuid('unit_id').references(() => units.id),
  quantityBefore: decimal('quantity_before', { precision: 15, scale: 4 }).notNull(),
  quantityAfter: decimal('quantity_after', { precision: 15, scale: 4 }).notNull(),
  referenceType: varchar('reference_type', { length: 50 }), // production_batch, sale, purchase
  referenceId: uuid('reference_id'),
  /** المستودع الذي حدثت فيه الحركة (اختياري — للتوافق مع الحركات القديمة) */
  warehouseId: uuid('warehouse_id'),
  /** اللوت الواحد للحركة إن وجد — التفصيل متعدد اللوتات في stock_lot_allocations */
  lotId: uuid('lot_id'),
  notes: text('notes'),
  createdBy: uuid('created_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================================
// المستودعات وأرصدتها
// ============================================================

export const warehouses = pgTable('warehouses', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  code: varchar('code', { length: 50 }),
  name: jsonb('name').$type<{ ar: string; en?: string; fr?: string }>().notNull(),
  /** main, branch, raw, finished, transit */
  type: varchar('type', { length: 30 }).default('main').notNull(),
  section: varchar('section', { length: 20 }),
  address: text('address'),
  manager: varchar('manager', { length: 255 }),
  phone: varchar('phone', { length: 50 }),
  notes: text('notes'),
  isDefault: boolean('is_default').default(false).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const warehouseStocks = pgTable('warehouse_stocks', {
  id: uuid('id').primaryKey().defaultRandom(),
  warehouseId: uuid('warehouse_id').references(() => warehouses.id, { onDelete: 'cascade' }).notNull(),
  itemType: varchar('item_type', { length: 20 }).notNull(),
  itemId: uuid('item_id').notNull(),
  quantity: decimal('quantity', { precision: 15, scale: 4 }).default('0').notNull(),
  reservedQuantity: decimal('reserved_quantity', { precision: 15, scale: 4 }).default('0').notNull(),
  minStock: decimal('min_stock', { precision: 15, scale: 4 }).default('0').notNull(),
  location: varchar('location', { length: 100 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => [
  uniqueIndex('warehouse_stocks_wh_item_uq').on(t.warehouseId, t.itemType, t.itemId),
]);

// ============================================================
// اللوتات والصلاحية وFEFO (هجرة 023) — طبقة تفصيل فوق الأرصدة المجمعة:
// الرصيد الحالي يبقى مصدر الحقيقة الإجمالي، واللوت يوزّعه على دفعات
// بتواريخ صلاحية. رصيد قديم بلا لوتات يظل يعمل كما هو.
// ============================================================

export const stockLots = pgTable('stock_lots', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  section: varchar('section', { length: 20 }),
  /** raw_material | product | packaging */
  itemType: varchar('item_type', { length: 20 }).notNull(),
  itemId: uuid('item_id').notNull(),
  lotNumber: varchar('lot_number', { length: 100 }),
  warehouseId: uuid('warehouse_id').references(() => warehouses.id),
  /** الكمية المتبقية فعلياً بوحدة المخزون */
  quantity: decimal('quantity', { precision: 15, scale: 4 }).notNull().default('0'),
  reservedQuantity: decimal('reserved_quantity', { precision: 15, scale: 4 }).notNull().default('0'),
  initialQuantity: decimal('initial_quantity', { precision: 15, scale: 4 }).notNull().default('0'),
  unitId: uuid('unit_id').references(() => units.id),
  /** تكلفة وحدة اللوت بالعملة الأساسية وقت الدخول */
  unitCost: decimal('unit_cost', { precision: 15, scale: 6 }).notNull().default('0'),
  manufactureDate: date('manufacture_date'),
  /** شامل: اللوت صالح في يوم انتهائه ومنتهٍ من اليوم التالي */
  expiryDate: date('expiry_date'),
  receivedAt: timestamp('received_at').defaultNow().notNull(),
  supplierId: uuid('supplier_id').references(() => suppliers.id),
  /** goods_receipt | production_batch | manual | return | opening */
  sourceType: varchar('source_type', { length: 50 }),
  sourceId: uuid('source_id'),
  /** active | depleted | quarantined | disposed — الانتهاء مشتق من التاريخ */
  status: varchar('status', { length: 20 }).notNull().default('active'),
  notes: text('notes'),
  createdBy: uuid('created_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => [
  index('stock_lots_item_fefo_idx').on(t.itemType, t.itemId, t.expiryDate, t.receivedAt),
  index('stock_lots_warehouse_item_idx').on(t.warehouseId, t.itemType, t.itemId),
  index('stock_lots_org_expiry_idx').on(t.organizationId, t.expiryDate),
  check('stock_lots_item_type_chk', sql`${t.itemType} IN ('raw_material','product','packaging')`),
  check('stock_lots_status_chk', sql`${t.status} IN ('active','depleted','quarantined','disposed')`),
  check('stock_lots_qty_chk', sql`${t.quantity} >= 0 AND ${t.initialQuantity} >= 0`),
  check('stock_lots_reserved_chk', sql`${t.reservedQuantity} >= 0 AND ${t.reservedQuantity} <= ${t.quantity}`),
]);

/** دفتر تخصيصات اللوتات — كل دخول/صرف/حجز/تحرير بسطر، مرجعه مستند العمل */
export const stockLotAllocations = pgTable('stock_lot_allocations', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  lotId: uuid('lot_id').references(() => stockLots.id).notNull(),
  itemType: varchar('item_type', { length: 20 }).notNull(),
  itemId: uuid('item_id').notNull(),
  warehouseId: uuid('warehouse_id').references(() => warehouses.id),
  quantity: decimal('quantity', { precision: 15, scale: 4 }).notNull(),
  /** in | out | reserve | release */
  direction: varchar('direction', { length: 10 }).notNull(),
  movementId: uuid('movement_id').references(() => inventoryMovements.id),
  referenceType: varchar('reference_type', { length: 50 }),
  referenceId: uuid('reference_id'),
  unitCost: decimal('unit_cost', { precision: 15, scale: 6 }),
  notes: text('notes'),
  createdBy: uuid('created_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [
  index('stock_lot_allocations_lot_idx').on(t.lotId, t.createdAt),
  index('stock_lot_allocations_reference_idx').on(t.referenceType, t.referenceId),
  index('stock_lot_allocations_movement_idx').on(t.movementId),
  check('stock_lot_allocations_direction_chk', sql`${t.direction} IN ('in','out','reserve','release')`),
  check('stock_lot_allocations_qty_chk', sql`${t.quantity} > 0`),
]);

// ============================================================
// التحويلات بين المستودعات
// ============================================================

export const stockTransfers = pgTable('stock_transfers', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  transferNumber: varchar('transfer_number', { length: 50 }).notNull(),
  section: varchar('section', { length: 20 }),
  fromWarehouseId: uuid('from_warehouse_id').references(() => warehouses.id).notNull(),
  toWarehouseId: uuid('to_warehouse_id').references(() => warehouses.id).notNull(),
  status: varchar('status', { length: 20 }).default('completed').notNull(),
  notes: text('notes'),
  transferredAt: timestamp('transferred_at').defaultNow().notNull(),
  createdBy: uuid('created_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const stockTransferLines = pgTable('stock_transfer_lines', {
  id: uuid('id').primaryKey().defaultRandom(),
  transferId: uuid('transfer_id').references(() => stockTransfers.id, { onDelete: 'cascade' }).notNull(),
  itemType: varchar('item_type', { length: 20 }).notNull(),
  itemId: uuid('item_id').notNull(),
  quantity: decimal('quantity', { precision: 15, scale: 4 }).notNull(),
  unitId: uuid('unit_id').references(() => units.id),
  notes: text('notes'),
});

// ============================================================
// الجرد
// ============================================================

export const stocktakes = pgTable('stocktakes', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  stocktakeNumber: varchar('stocktake_number', { length: 50 }).notNull(),
  section: varchar('section', { length: 20 }),
  warehouseId: uuid('warehouse_id').references(() => warehouses.id, { onDelete: 'cascade' }).notNull(),
  /** draft, counting, posted, cancelled */
  status: varchar('status', { length: 20 }).default('draft').notNull(),
  countDate: timestamp('count_date').defaultNow().notNull(),
  notes: text('notes'),
  createdBy: uuid('created_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const stocktakeLines = pgTable('stocktake_lines', {
  id: uuid('id').primaryKey().defaultRandom(),
  stocktakeId: uuid('stocktake_id').references(() => stocktakes.id, { onDelete: 'cascade' }).notNull(),
  itemType: varchar('item_type', { length: 20 }).notNull(),
  itemId: uuid('item_id').notNull(),
  systemQuantity: decimal('system_quantity', { precision: 15, scale: 4 }).default('0').notNull(),
  countedQuantity: decimal('counted_quantity', { precision: 15, scale: 4 }).default('0').notNull(),
  difference: decimal('difference', { precision: 15, scale: 4 }).default('0').notNull(),
  unitId: uuid('unit_id').references(() => units.id),
  notes: text('notes'),
});

// ============================================================
// العملاء
// ============================================================

export const customers = pgTable('customers', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  section: varchar('section', { length: 20 }),
  code: varchar('code', { length: 50 }),
  name: jsonb('name').$type<{ ar: string; en?: string; fr?: string }>().notNull(),
  phone: varchar('phone', { length: 50 }),
  email: varchar('email', { length: 255 }),
  address: text('address'),
  /** الرقم الضريبي للعميل (ETA receiver id) — اختياري، NULL = غير مُدخل بعد */
  taxNumber: varchar('tax_number', { length: 20 }),
  creditLimit: decimal('credit_limit', { precision: 15, scale: 2 }).default('0'),
  /** قائمة أسعار العميل (المرحلة 2) — NULL = الافتراضية لنوع السعر/سعر المنتج. */
  priceListId: uuid('price_list_id').references(() => priceLists.id),
  balance: decimal('balance', { precision: 15, scale: 2 }).default('0'),
  totalPurchases: decimal('total_purchases', { precision: 15, scale: 2 }).default('0'),
  totalPayments: decimal('total_payments', { precision: 15, scale: 2 }).default('0'),
  notes: text('notes'),
  emoji: varchar('emoji', { length: 16 }),
  images: jsonb('images').$type<string[]>().default([]),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ============================================================
// ورديات الكاشير POS
// ============================================================

export const posShifts = pgTable('pos_shifts', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  userId: uuid('user_id').references(() => users.id),
  section: varchar('section', { length: 20 }),
  openedAt: timestamp('opened_at').defaultNow().notNull(),
  closedAt: timestamp('closed_at'),
  openingCash: decimal('opening_cash', { precision: 15, scale: 2 }).notNull().default('0'),
  /** النقدية المتوقعة في الدرج عند الإغلاق */
  expectedCash: decimal('expected_cash', { precision: 15, scale: 2 }).notNull().default('0'),
  countedCash: decimal('counted_cash', { precision: 15, scale: 2 }),
  difference: decimal('difference', { precision: 15, scale: 2 }),
  status: varchar('status', { length: 20 }).notNull().default('open'), // open, closed
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const posHeldSales = pgTable('pos_held_sales', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  shiftId: uuid('shift_id').references(() => posShifts.id),
  section: varchar('section', { length: 20 }),
  label: varchar('label', { length: 255 }),
  payload: jsonb('payload').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================================
// الفواتير
// ============================================================

export const invoices = pgTable('invoices', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  section: varchar('section', { length: 20 }),
  invoiceNumber: varchar('invoice_number', { length: 50 }).notNull(),
  customerId: uuid('customer_id').references(() => customers.id).notNull(),
  /** الوردية التي أُنشئت فيها الفاتورة من الكاشير (اختياري) */
  posShiftId: uuid('pos_shift_id').references(() => posShifts.id),
  invoiceDate: timestamp('invoice_date').defaultNow().notNull(),
  dueDate: timestamp('due_date'),
  subtotal: decimal('subtotal', { precision: 15, scale: 2 }).default('0'),
  discountAmount: decimal('discount_amount', { precision: 15, scale: 2 }).default('0'),
  discountPercentage: decimal('discount_percentage', { precision: 5, scale: 2 }).default('0'),
  taxAmount: decimal('tax_amount', { precision: 15, scale: 2 }).default('0'),
  taxPercentage: decimal('tax_percentage', { precision: 5, scale: 2 }).default('0'),
  total: decimal('total', { precision: 15, scale: 2 }).default('0'),
  paidAmount: decimal('paid_amount', { precision: 15, scale: 2 }).default('0'),
  remainingAmount: decimal('remaining_amount', { precision: 15, scale: 2 }).default('0'),
  status: invoiceStatusEnum('status').default('draft').notNull(),
  /** إجمالي تكلفة البضاعة المباعة (COGS) */
  costTotal: decimal('cost_total', { precision: 15, scale: 2 }).default('0'),
  /** الربح = الإجمالي - التكلفة - المرتجعات */
  profit: decimal('profit', { precision: 15, scale: 2 }).default('0'),
  paymentMethod: paymentMethodEnum('payment_method'),
  returnAmount: decimal('return_amount', { precision: 15, scale: 2 }).default('0'),
  // Phase 1d: تثبيت عملة العملية (اختياري — NULL = غير محددة تاريخيًا).
  currencyCode: varchar('currency_code', { length: 3 }),
  baseCurrencyCode: varchar('base_currency_code', { length: 10 }),
  exchangeRate: decimal('exchange_rate', { precision: 20, scale: 6 }),
  // المرحلة 2: نوع السعر وقائمة الأسعار اللذان سعّرا الفاتورة (لقطة وقت البيع).
  priceType: varchar('price_type', { length: 20 }),
  priceListId: uuid('price_list_id').references(() => priceLists.id),
  notes: text('notes'),
  emoji: varchar('emoji', { length: 16 }),
  images: jsonb('images').$type<string[]>().default([]),
  createdBy: uuid('created_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ============================================================
// بنود الفاتورة
// ============================================================

export const invoiceItems = pgTable('invoice_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  invoiceId: uuid('invoice_id').references(() => invoices.id).notNull(),
  productId: uuid('product_id').references(() => products.id).notNull(),
  quantity: decimal('quantity', { precision: 15, scale: 4 }).notNull(),
  unitPrice: decimal('unit_price', { precision: 15, scale: 4 }).notNull(),
  discountAmount: decimal('discount_amount', { precision: 15, scale: 2 }).default('0'),
  total: decimal('total', { precision: 15, scale: 2 }).notNull(),
  costAtTime: decimal('cost_at_time', { precision: 15, scale: 4 }),
  /** مصدر سعر البند: explicit | price_list | product_wholesale | product_retail */
  priceSource: varchar('price_source', { length: 30 }),
  notes: text('notes'),
});

// ============================================================
// قوائم أسعار البيع (المرحلة 2) — جملة/تجزئة/خاصة، بسريان وشرائح كمية
// ============================================================

export const priceLists = pgTable('price_lists', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  section: varchar('section', { length: 20 }),
  name: jsonb('name').$type<{ ar: string; en?: string; fr?: string }>().notNull(),
  /** retail | wholesale | custom */
  kind: varchar('kind', { length: 20 }).notNull().default('custom'),
  /** الافتراضية لنوعها وقسمها عند غياب قائمة عميل/طلب صريح. */
  isDefault: boolean('is_default').notNull().default(false),
  isActive: boolean('is_active').notNull().default(true),
  effectiveFrom: timestamp('effective_from'),
  /** شامل: القائمة سارية حتى هذه اللحظة. */
  effectiveTo: timestamp('effective_to'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => [
  check('price_lists_kind_chk', sql`${t.kind} IN ('retail','wholesale','custom')`),
  check('price_lists_window_chk', sql`${t.effectiveFrom} IS NULL OR ${t.effectiveTo} IS NULL OR ${t.effectiveFrom} <= ${t.effectiveTo}`),
  index('price_lists_kind_section_idx').on(t.kind, t.section, t.isActive),
]);

export const priceListItems = pgTable('price_list_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  priceListId: uuid('price_list_id').references(() => priceLists.id, { onDelete: 'cascade' }).notNull(),
  productId: uuid('product_id').references(() => products.id).notNull(),
  /** شريحة كمية: يسري السعر من هذه الكمية فأعلى. */
  minQuantity: decimal('min_quantity', { precision: 15, scale: 4 }).notNull().default('1'),
  /** سعر الوحدة بالعملة الأساسية. */
  unitPrice: decimal('unit_price', { precision: 15, scale: 4 }).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => [
  uniqueIndex('price_list_items_list_product_min_uq').on(t.priceListId, t.productId, t.minQuantity),
  check('price_list_items_price_chk', sql`${t.unitPrice} > 0`),
  check('price_list_items_min_qty_chk', sql`${t.minQuantity} >= 0`),
]);

// ============================================================
// المدفوعات
// ============================================================

export const payments = pgTable('payments', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  customerId: uuid('customer_id').references(() => customers.id).notNull(),
  invoiceId: uuid('invoice_id').references(() => invoices.id),
  amount: decimal('amount', { precision: 15, scale: 2 }).notNull(),
  paymentMethod: paymentMethodEnum('payment_method').notNull(),
  paymentDate: timestamp('payment_date').defaultNow().notNull(),
  referenceNumber: varchar('reference_number', { length: 100 }),
  notes: text('notes'),
  createdBy: uuid('created_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================================
// دفعات الفاتورة (تدعم الدفع المختلط)
// ============================================================

export const invoicePayments = pgTable('invoice_payments', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  invoiceId: uuid('invoice_id').references(() => invoices.id).notNull(),
  method: paymentMethodEnum('method').notNull(),
  amount: decimal('amount', { precision: 15, scale: 2 }).notNull().default('0'),
  referenceNumber: varchar('reference_number', { length: 100 }),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================================
// حركات حساب العميل
// ============================================================

export const customerAccountMovements = pgTable('customer_account_movements', {
  id: uuid('id').primaryKey().defaultRandom(),
  customerId: uuid('customer_id').references(() => customers.id).notNull(),
  movementType: varchar('movement_type', { length: 20 }).notNull(), // debit, credit
  amount: decimal('amount', { precision: 15, scale: 2 }).notNull(),
  balanceBefore: decimal('balance_before', { precision: 15, scale: 2 }).notNull(),
  balanceAfter: decimal('balance_after', { precision: 15, scale: 2 }).notNull(),
  referenceType: varchar('reference_type', { length: 50 }).notNull(), // invoice, payment
  referenceId: uuid('reference_id').notNull(),
  description: text('description'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================================
// المصروفات
// ============================================================

export const expenses = pgTable('expenses', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  section: varchar('section', { length: 20 }),
  categoryId: uuid('category_id').references(() => categories.id),
  amount: decimal('amount', { precision: 15, scale: 2 }).notNull(),
  expenseDate: timestamp('expense_date').defaultNow().notNull(),
  description: text('description'),
  referenceNumber: varchar('reference_number', { length: 100 }),
  paymentMethod: paymentMethodEnum('payment_method'),
  attachments: jsonb('attachments').$type<string[]>().default([]),
  emoji: varchar('emoji', { length: 16 }),
  images: jsonb('images').$type<string[]>().default([]),
  createdBy: uuid('created_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================================
// الدروس التعليمية
// ============================================================

export const lessons = pgTable('lessons', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  categoryId: uuid('category_id').references(() => categories.id),
  title: jsonb('title').$type<{ ar: string; en?: string; fr?: string }>().notNull(),
  introduction: jsonb('introduction').$type<{ ar?: string; en?: string; fr?: string }>(),
  materialsDescription: jsonb('materials_description').$type<{ ar?: string; en?: string; fr?: string }>(),
  formulaId: uuid('formula_id').references(() => formulas.id),
  manufacturingSteps: jsonb('manufacturing_steps').$type<{ ar?: string; en?: string; fr?: string }>(),
  temperature: varchar('temperature', { length: 50 }),
  mixingTime: varchar('mixing_time', { length: 50 }),
  targetPh: varchar('target_ph', { length: 20 }),
  commonMistakes: jsonb('common_mistakes').$type<{ ar?: string; en?: string; fr?: string }>(),
  tips: jsonb('tips').$type<{ ar?: string; en?: string; fr?: string }>(),
  safetyInstructions: jsonb('safety_instructions').$type<{ ar?: string; en?: string; fr?: string }>(),
  images: jsonb('images').$type<string[]>().default([]),
  videoUrl: text('video_url'),
  attachments: jsonb('attachments').$type<{ name: string; url: string }[]>().default([]),
  sortOrder: integer('sort_order').default(0),
  isPublished: boolean('is_published').default(false).notNull(),
  isFree: boolean('is_free').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ============================================================
// الكتب الرقمية
// ============================================================

export const books = pgTable('books', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  categoryId: uuid('category_id').references(() => categories.id),
  title: jsonb('title').$type<{ ar: string; en?: string; fr?: string }>().notNull(),
  description: jsonb('description').$type<{ ar?: string; en?: string; fr?: string }>(),
  author: varchar('author', { length: 255 }),
  coverImage: text('cover_image'),
  pdfUrl: text('pdf_url'),
  pageCount: integer('page_count'),
  isFree: boolean('is_free').default(true).notNull(),
  price: decimal('price', { precision: 15, scale: 2 }).default('0'),
  downloadCount: integer('download_count').default(0),
  isPublished: boolean('is_published').default(false).notNull(),
  publishedAt: timestamp('published_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ============================================================
// الإشعارات
// ============================================================

export const notifications = pgTable('notifications', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  userId: uuid('user_id').references(() => users.id),
  title: jsonb('title').$type<{ ar: string; en?: string; fr?: string }>().notNull(),
  body: jsonb('body').$type<{ ar?: string; en?: string; fr?: string }>(),
  type: varchar('type', { length: 50 }).notNull(),
  referenceType: varchar('reference_type', { length: 50 }),
  referenceId: uuid('reference_id'),
  isRead: boolean('is_read').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================================
// سجل العمليات
// ============================================================

export const auditLogs = pgTable('audit_logs', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  userId: uuid('user_id').references(() => users.id),
  action: varchar('action', { length: 50 }).notNull(),
  entityType: varchar('entity_type', { length: 50 }).notNull(),
  entityId: uuid('entity_id'),
  oldData: jsonb('old_data'),
  newData: jsonb('new_data'),
  ipAddress: varchar('ip_address', { length: 50 }),
  userAgent: text('user_agent'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================================
// الإعدادات
// ============================================================

export const settings = pgTable('settings', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  key: varchar('key', { length: 100 }).notNull(),
  value: jsonb('value'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ============================================================
// التحكم المركزي — سجل التغييرات وأسعار الصرف والنسخ والتدقيق المركزي
// (مواصفة «التحكم المركزي»: settings_changelog / exchange_rate_history / backups / central_audit_logs)
// ============================================================

/** سجل تغييرات الإعدادات — «قبل / بعد» لكل مفتاح داخل كل محرك. */
export const settingsChangelog = pgTable('settings_changelog', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  userId: uuid('user_id').references(() => users.id),
  engine: varchar('engine', { length: 40 }).notNull(),
  settingKey: varchar('setting_key', { length: 80 }).notNull(),
  labelAr: varchar('label_ar', { length: 160 }),
  oldValue: jsonb('old_value'),
  newValue: jsonb('new_value'),
  actor: varchar('actor', { length: 160 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

/** تاريخ أسعار الصرف — كل مزامنة/تعديل سعر يُسجَّل صفًا للرجوع والرسم البياني. */
export const exchangeRateHistory = pgTable('exchange_rate_history', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  code: varchar('code', { length: 10 }).notNull(),
  /** قيمة 1 وحدة من العملة مقابل عملة البرنامج */
  rate: decimal('rate', { precision: 20, scale: 6 }).notNull(),
  /** قيمة 1 وحدة من العملة مقابل الدولار الأمريكي (مرجع المواصفة) */
  usdRate: decimal('usd_rate', { precision: 20, scale: 6 }),
  base: varchar('base', { length: 10 }).default('USD').notNull(),
  source: varchar('source', { length: 40 }).default('manual').notNull(),
  capturedAt: timestamp('captured_at').defaultNow().notNull(),
});

/** النسخ الاحتياطية المشفّرة — البيانات الوصفية فقط، والمحتوى مشفّر AES-256-GCM. */
export const backups = pgTable('backups', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  createdBy: uuid('created_by').references(() => users.id),
  label: varchar('label', { length: 160 }),
  kind: varchar('kind', { length: 30 }).default('manual').notNull(),
  cipher: varchar('cipher', { length: 40 }).default('aes-256-gcm').notNull(),
  checksum: varchar('checksum', { length: 128 }),
  sizeBytes: integer('size_bytes').default(0).notNull(),
  status: varchar('status', { length: 20 }).default('pending').notNull(),
  payload: text('payload'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  verifiedAt: timestamp('verified_at'),
});

/** سجل التدقيق المركزي — كل إجراء في التحكم المركزي (API actions) يُسجَّل هنا. */
export const centralAuditLogs = pgTable('central_audit_logs', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  userId: uuid('user_id').references(() => users.id),
  action: varchar('action', { length: 60 }).notNull(),
  target: varchar('target', { length: 160 }),
  detail: jsonb('detail'),
  ipAddress: varchar('ip_address', { length: 60 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================================
// جلسات المستخدم (Phase 0.1)
// الرمز الخام لا يُخزَّن — القاعدة تحفظ SHA-256 hex فقط
// ============================================================

export const userSessions = pgTable('user_sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .references(() => users.id)
    .notNull(),
  organizationId: uuid('organization_id')
    .references(() => organizations.id)
    .notNull(),
  sessionToken: text('session_token').notNull().unique(),
  csrfToken: text('csrf_token').notNull(),
  ip: text('ip'),
  userAgent: text('user_agent'),
  expiresAt: timestamp('expires_at').notNull(),
  revokedAt: timestamp('revoked_at'),
  lastSeenAt: timestamp('last_seen_at').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================================
// سجل Bootstrap (Phase 0.2)
// مطابق تمامًا لـ scripts/migrations/012_bootstrap.sql
// ============================================================

export const systemBootstrap = pgTable(
  'system_bootstrap',
  {
    key: text('key').primaryKey(),
    completedAt: timestamp('completed_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id)
      .notNull(),
  },
  (table) => [
    uniqueIndex('system_bootstrap_one_per_org').on(table.organizationId),
    check('system_bootstrap_single_key', sql`${table.key} = 'bootstrapped'`),
  ]
);

// ============================================================
// ربط المنتج بأصناف التعبئة
// ============================================================

export const productPackaging = pgTable('product_packaging', {
  id: uuid('id').primaryKey().defaultRandom(),
  productId: uuid('product_id').references(() => products.id).notNull(),
  packagingItemId: uuid('packaging_item_id').references(() => packagingItems.id).notNull(),
  quantity: decimal('quantity', { precision: 15, scale: 4 }).notNull().default('1'),
  isDefault: boolean('is_default').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================================
// حجوزات المخزون (خامات / منتجات / تعبئة)
// ============================================================

export const stockReservations = pgTable('stock_reservations', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  itemType: varchar('item_type', { length: 20 }).notNull(),
  itemId: uuid('item_id').notNull(),
  quantity: decimal('quantity', { precision: 15, scale: 4 }).notNull(),
  referenceType: varchar('reference_type', { length: 50 }).notNull(),
  referenceId: uuid('reference_id').notNull(),
  status: varchar('status', { length: 20 }).notNull().default('active'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  releasedAt: timestamp('released_at'),
  consumedAt: timestamp('consumed_at'),
});

// ============================================================
// استهلاك التعبئة في التصنيع
// ============================================================

export const productionPackagingConsumption = pgTable('production_packaging_consumption', {
  id: uuid('id').primaryKey().defaultRandom(),
  batchId: uuid('batch_id').references(() => productionBatches.id).notNull(),
  packagingItemId: uuid('packaging_item_id').references(() => packagingItems.id).notNull(),
  quantity: decimal('quantity', { precision: 15, scale: 4 }).notNull(),
  plannedQuantity: decimal('planned_quantity', { precision: 15, scale: 4 }),
  actualQuantity: decimal('actual_quantity', { precision: 15, scale: 4 }),
  varianceQuantity: decimal('variance_quantity', { precision: 15, scale: 4 }),
  varianceCost: decimal('variance_cost', { precision: 15, scale: 4 }),
  priceAtTime: decimal('price_at_time', { precision: 15, scale: 4 }).notNull().default('0'),
  totalCost: decimal('total_cost', { precision: 15, scale: 4 }).default('0'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================================
// مرتجعات المبيعات
// ============================================================

export const salesReturns = pgTable('sales_returns', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  section: varchar('section', { length: 20 }),
  returnNumber: varchar('return_number', { length: 50 }).notNull(),
  invoiceId: uuid('invoice_id').references(() => invoices.id).notNull(),
  customerId: uuid('customer_id').references(() => customers.id).notNull(),
  returnDate: timestamp('return_date').defaultNow().notNull(),
  subtotal: decimal('subtotal', { precision: 15, scale: 2 }).notNull().default('0'),
  /** ضريبة المرتجع المعكوسة — total شاملها، subtotal بدونها */
  taxAmount: decimal('tax_amount', { precision: 15, scale: 2 }).notNull().default('0'),
  total: decimal('total', { precision: 15, scale: 2 }).notNull().default('0'),
  refundAmount: decimal('refund_amount', { precision: 15, scale: 2 }).notNull().default('0'),
  reason: text('reason'),
  status: varchar('status', { length: 20 }).notNull().default('confirmed'),
  createdBy: uuid('created_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const salesReturnItems = pgTable('sales_return_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  returnId: uuid('return_id').references(() => salesReturns.id).notNull(),
  invoiceItemId: uuid('invoice_item_id'),
  productId: uuid('product_id').references(() => products.id).notNull(),
  quantity: decimal('quantity', { precision: 15, scale: 4 }).notNull(),
  unitPrice: decimal('unit_price', { precision: 15, scale: 4 }).notNull(),
  total: decimal('total', { precision: 15, scale: 2 }).notNull(),
  costAtTime: decimal('cost_at_time', { precision: 15, scale: 4 }).default('0'),
});

// ============================================================
// المشتريات والاستلام
// ============================================================

export const purchaseOrders = pgTable('purchase_orders', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  section: varchar('section', { length: 20 }),
  poNumber: varchar('po_number', { length: 50 }).notNull(),
  supplierId: uuid('supplier_id').references(() => suppliers.id).notNull(),
  orderDate: timestamp('order_date').defaultNow().notNull(),
  expectedDate: timestamp('expected_date'),
  /** draft, approved, partial, received, cancelled */
  status: varchar('status', { length: 20 }).notNull().default('draft'),
  subtotal: decimal('subtotal', { precision: 15, scale: 2 }).notNull().default('0'),
  discountAmount: decimal('discount_amount', { precision: 15, scale: 2 }).notNull().default('0'),
  taxAmount: decimal('tax_amount', { precision: 15, scale: 2 }).notNull().default('0'),
  /** شحن/جمارك (landed cost) بعملة الأمر — تدخل متوسط التكلفة عند الاستلام */
  shippingAmount: decimal('shipping_amount', { precision: 15, scale: 2 }).notNull().default('0'),
  customsAmount: decimal('customs_amount', { precision: 15, scale: 2 }).notNull().default('0'),
  total: decimal('total', { precision: 15, scale: 2 }).notNull().default('0'),
  paidAmount: decimal('paid_amount', { precision: 15, scale: 2 }).notNull().default('0'),
  // Phase 1d: تثبيت عملة العملية (اختياري — NULL = غير محددة تاريخيًا).
  currencyCode: varchar('currency_code', { length: 3 }),
  baseCurrencyCode: varchar('base_currency_code', { length: 10 }),
  exchangeRate: decimal('exchange_rate', { precision: 20, scale: 6 }),
  notes: text('notes'),
  createdBy: uuid('created_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const purchaseOrderLines = pgTable('purchase_order_lines', {
  id: uuid('id').primaryKey().defaultRandom(),
  poId: uuid('po_id').references(() => purchaseOrders.id, { onDelete: 'cascade' }).notNull(),
  /** raw_material, packaging */
  itemType: varchar('item_type', { length: 20 }).notNull(),
  itemId: uuid('item_id').notNull(),
  unitId: uuid('unit_id'),
  quantity: decimal('quantity', { precision: 15, scale: 4 }).notNull().default('0'),
  unitPrice: decimal('unit_price', { precision: 15, scale: 4 }).notNull().default('0'),
  discountAmount: decimal('discount_amount', { precision: 15, scale: 2 }).notNull().default('0'),
  lineTotal: decimal('line_total', { precision: 15, scale: 2 }).notNull().default('0'),
  receivedQuantity: decimal('received_quantity', { precision: 15, scale: 4 }).notNull().default('0'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const goodsReceipts = pgTable('goods_receipts', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  section: varchar('section', { length: 20 }),
  grnNumber: varchar('grn_number', { length: 50 }).notNull(),
  poId: uuid('po_id').references(() => purchaseOrders.id),
  supplierId: uuid('supplier_id').references(() => suppliers.id).notNull(),
  receiptDate: timestamp('receipt_date').defaultNow().notNull(),
  /** posted, cancelled */
  status: varchar('status', { length: 20 }).notNull().default('posted'),
  isCredit: boolean('is_credit').notNull().default(false),
  /** الإجمالي بالعملة الأساسية: مستحق البضاعة + الشحن/الجمارك */
  total: decimal('total', { precision: 15, scale: 2 }).notNull().default('0'),
  discountAmount: decimal('discount_amount', { precision: 15, scale: 2 }).notNull().default('0'),
  taxAmount: decimal('tax_amount', { precision: 15, scale: 2 }).notNull().default('0'),
  shippingAmount: decimal('shipping_amount', { precision: 15, scale: 2 }).notNull().default('0'),
  customsAmount: decimal('customs_amount', { precision: 15, scale: 2 }).notNull().default('0'),
  // Phase 1d: تثبيت عملة الاستلام (اختياري — NULL = غير محددة تاريخيًا).
  currencyCode: varchar('currency_code', { length: 3 }),
  baseCurrencyCode: varchar('base_currency_code', { length: 10 }),
  exchangeRate: decimal('exchange_rate', { precision: 20, scale: 6 }),
  /** المستودع الذي استُلمت فيه الأصناف (NULL = الافتراضي) */
  warehouseId: uuid('warehouse_id').references(() => warehouses.id),
  notes: text('notes'),
  createdBy: uuid('created_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const goodsReceiptLines = pgTable('goods_receipt_lines', {
  id: uuid('id').primaryKey().defaultRandom(),
  receiptId: uuid('receipt_id').references(() => goodsReceipts.id, { onDelete: 'cascade' }).notNull(),
  poLineId: uuid('po_line_id').references(() => purchaseOrderLines.id),
  itemType: varchar('item_type', { length: 20 }).notNull(),
  itemId: uuid('item_id').notNull(),
  unitId: uuid('unit_id'),
  quantity: decimal('quantity', { precision: 15, scale: 4 }).notNull().default('0'),
  unitPrice: decimal('unit_price', { precision: 15, scale: 4 }).notNull().default('0'),
  lineTotal: decimal('line_total', { precision: 15, scale: 2 }).notNull().default('0'),
  batchNumber: varchar('batch_number', { length: 100 }),
  expiryDate: date('expiry_date'),
  /** اللوت المنشأ من هذا السطر عند الاستلام (023) */
  lotId: uuid('lot_id'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const supplierAccountMovements = pgTable('supplier_account_movements', {
  id: uuid('id').primaryKey().defaultRandom(),
  supplierId: uuid('supplier_id').references(() => suppliers.id).notNull(),
  /** credit (يزيد ما لنا للمورد), debit (دفع) */
  movementType: varchar('movement_type', { length: 20 }).notNull(),
  amount: decimal('amount', { precision: 15, scale: 2 }).notNull(),
  balanceBefore: decimal('balance_before', { precision: 15, scale: 2 }).notNull(),
  balanceAfter: decimal('balance_after', { precision: 15, scale: 2 }).notNull(),
  referenceType: varchar('reference_type', { length: 50 }).notNull(),
  referenceId: uuid('reference_id').notNull(),
  description: text('description'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const supplierPayments = pgTable('supplier_payments', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  supplierId: uuid('supplier_id').references(() => suppliers.id).notNull(),
  amount: decimal('amount', { precision: 15, scale: 2 }).notNull(),
  paymentMethod: varchar('payment_method', { length: 30 }).notNull().default('cash'),
  paymentDate: timestamp('payment_date').defaultNow().notNull(),
  referenceNumber: varchar('reference_number', { length: 100 }),
  notes: text('notes'),
  createdBy: uuid('created_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================================
// مفاتيح منع التكرار (Idempotency) — D1
// ============================================================
// الضمان الحتمي على مستوى قاعدة البيانات: (scope, key) فريد.
// الاستخدام: beginIdempotent() يحجز المفتاح داخل المعاملة، فأي إعادة
// إرسال متزامنة تفشل على القيد الفريد بدل أن تُسجّل عملية مالية ثانية.

export const idempotencyKeys = pgTable(
  'idempotency_keys',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organizationId: uuid('organization_id').references(() => organizations.id, { onDelete: 'cascade' }),
    scope: text('scope').notNull(),
    key: text('key').notNull(),
    status: text('status').notNull().default('pending'),
    resultId: uuid('result_id'),
    requestHash: text('request_hash'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull().default(sql`now() + interval '7 days'`),
  },
  (t) => [
    uniqueIndex('idempotency_keys_scope_key_uidx').on(t.scope, t.key),
    index('idempotency_keys_expires_idx').on(t.expiresAt),
  ]
);

// ============================================================
// المحاسبة — شجرة الحسابات (المرحلة 1)
// ============================================================

export const accounts = pgTable(
  'accounts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organizationId: uuid('organization_id').references(() => organizations.id),
    parentId: uuid('parent_id'),
    code: varchar('code', { length: 20 }).notNull(),
    name: jsonb('name').$type<{ ar: string; en?: string }>().notNull(),
    type: varchar('type', { length: 20 }).notNull(),
    normalBalance: varchar('normal_balance', { length: 6 }).notNull(),
    isPostable: boolean('is_postable').default(true).notNull(),
    isSystem: boolean('is_system').default(false).notNull(),
    systemKey: varchar('system_key', { length: 40 }),
    categoryId: uuid('category_id').references(() => categories.id),
    sortOrder: integer('sort_order').default(0),
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex('accounts_code_uq').on(t.code),
    uniqueIndex('accounts_system_key_uq').on(t.systemKey).where(sql`system_key is not null`),
    index('accounts_parent_idx').on(t.parentId),
  ]
);

export const journalEntries = pgTable(
  'journal_entries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organizationId: uuid('organization_id').references(() => organizations.id),
    entryNumber: varchar('entry_number', { length: 50 }).notNull(),
    entryDate: timestamp('entry_date', { withTimezone: true }).defaultNow().notNull(),
    section: varchar('section', { length: 20 }),
    sourceType: varchar('source_type', { length: 40 }).notNull(),
    sourceId: uuid('source_id'),
    description: text('description'),
    status: varchar('status', { length: 20 }).default('posted').notNull(),
    reversesEntryId: uuid('reverses_entry_id'),
    totalDebit: decimal('total_debit', { precision: 15, scale: 2 }).notNull(),
    totalCredit: decimal('total_credit', { precision: 15, scale: 2 }).notNull(),
    createdBy: uuid('created_by').references(() => users.id),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex('je_number_uq').on(t.entryNumber),
    uniqueIndex('je_source_uq').on(t.sourceType, t.sourceId).where(sql`source_id is not null`),
    index('je_date_idx').on(t.entryDate),
  ]
);

export const journalLines = pgTable(
  'journal_lines',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    entryId: uuid('entry_id')
      .references(() => journalEntries.id, { onDelete: 'cascade' })
      .notNull(),
    lineNo: integer('line_no').notNull(),
    accountId: uuid('account_id')
      .references(() => accounts.id)
      .notNull(),
    debit: decimal('debit', { precision: 15, scale: 2 }).default('0').notNull(),
    credit: decimal('credit', { precision: 15, scale: 2 }).default('0').notNull(),
    partyType: varchar('party_type', { length: 20 }),
    partyId: uuid('party_id'),
    section: varchar('section', { length: 20 }),
    description: text('description'),
  },
  (t) => [
    index('jl_entry_idx').on(t.entryId),
    index('jl_account_idx').on(t.accountId),
    index('jl_party_idx').on(t.partyType, t.partyId),
  ]
);

// ============================================================
// مرتجعات المشتريات + الشيكات + ETA (هجرة 025)
// ============================================================

export const purchaseReturns = pgTable(
  'purchase_returns',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organizationId: uuid('organization_id').references(() => organizations.id),
    section: varchar('section', { length: 20 }),
    returnNumber: varchar('return_number', { length: 50 }).notNull(),
    receiptId: uuid('receipt_id').references(() => goodsReceipts.id).notNull(),
    supplierId: uuid('supplier_id').references(() => suppliers.id).notNull(),
    returnDate: timestamp('return_date').defaultNow().notNull(),
    /** posted, cancelled */
    status: varchar('status', { length: 20 }).notNull().default('posted'),
    /** balance (خصم من رصيد المورد والفائض نقدًا) | cash (استرداد نقدي) */
    refundMethod: varchar('refund_method', { length: 20 }).notNull().default('balance'),
    landedRecovered: boolean('landed_recovered').notNull().default(false),
    subtotal: decimal('subtotal', { precision: 15, scale: 2 }).notNull().default('0'),
    taxAmount: decimal('tax_amount', { precision: 15, scale: 2 }).notNull().default('0'),
    landedAmount: decimal('landed_amount', { precision: 15, scale: 2 }).notNull().default('0'),
    inventoryAmount: decimal('inventory_amount', { precision: 15, scale: 2 }).notNull().default('0'),
    total: decimal('total', { precision: 15, scale: 2 }).notNull().default('0'),
    balanceApplied: decimal('balance_applied', { precision: 15, scale: 2 }).notNull().default('0'),
    refundAmount: decimal('refund_amount', { precision: 15, scale: 2 }).notNull().default('0'),
    currencyCode: varchar('currency_code', { length: 3 }),
    baseCurrencyCode: varchar('base_currency_code', { length: 10 }),
    exchangeRate: decimal('exchange_rate', { precision: 20, scale: 6 }),
    warehouseId: uuid('warehouse_id').references(() => warehouses.id),
    reason: text('reason'),
    notes: text('notes'),
    createdBy: uuid('created_by').references(() => users.id),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex('purchase_returns_number_uq').on(t.returnNumber),
    index('purchase_returns_receipt_idx').on(t.receiptId, t.status),
    index('purchase_returns_supplier_idx').on(t.supplierId, t.returnDate),
    check('purchase_returns_status_chk', sql`${t.status} IN ('posted','cancelled')`),
    check('purchase_returns_refund_chk', sql`${t.refundMethod} IN ('balance','cash')`),
  ]
);

export const purchaseReturnLines = pgTable(
  'purchase_return_lines',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    returnId: uuid('return_id').references(() => purchaseReturns.id, { onDelete: 'cascade' }).notNull(),
    receiptLineId: uuid('receipt_line_id').references(() => goodsReceiptLines.id).notNull(),
    itemType: varchar('item_type', { length: 20 }).notNull(),
    itemId: uuid('item_id').notNull(),
    unitId: uuid('unit_id'),
    quantity: decimal('quantity', { precision: 15, scale: 4 }).notNull(),
    stockQuantity: decimal('stock_quantity', { precision: 15, scale: 4 }).notNull().default('0'),
    unitPrice: decimal('unit_price', { precision: 15, scale: 4 }).notNull().default('0'),
    lineTotal: decimal('line_total', { precision: 15, scale: 2 }).notNull().default('0'),
    payableAmount: decimal('payable_amount', { precision: 15, scale: 2 }).notNull().default('0'),
    taxAmount: decimal('tax_amount', { precision: 15, scale: 2 }).notNull().default('0'),
    batchNumber: varchar('batch_number', { length: 100 }),
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [
    index('purchase_return_lines_return_idx').on(t.returnId),
    index('purchase_return_lines_receipt_line_idx').on(t.receiptLineId),
    check('purchase_return_lines_qty_chk', sql`${t.quantity} > 0 AND ${t.stockQuantity} >= 0`),
  ]
);

export const cheques = pgTable(
  'cheques',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organizationId: uuid('organization_id').references(() => organizations.id),
    section: varchar('section', { length: 20 }),
    /** issued (صادر لمورد) | received (وارد من عميل) */
    direction: varchar('direction', { length: 20 }).notNull(),
    /** issued|received (قيد التحصيل) -> cleared | bounced | cancelled */
    status: varchar('status', { length: 20 }).notNull(),
    chequeNumber: varchar('cheque_number', { length: 50 }).notNull(),
    bankName: varchar('bank_name', { length: 100 }).notNull(),
    branchName: varchar('branch_name', { length: 100 }),
    amount: decimal('amount', { precision: 15, scale: 2 }).notNull(),
    currencyCode: varchar('currency_code', { length: 3 }),
    issueDate: date('issue_date').notNull().defaultNow(),
    dueDate: date('due_date').notNull(),
    supplierId: uuid('supplier_id').references(() => suppliers.id),
    customerId: uuid('customer_id').references(() => customers.id),
    partyName: varchar('party_name', { length: 255 }),
    referenceType: varchar('reference_type', { length: 50 }),
    referenceId: uuid('reference_id'),
    clearedDate: date('cleared_date'),
    bouncedDate: date('bounced_date'),
    bounceReason: text('bounce_reason'),
    cancelledDate: date('cancelled_date'),
    notes: text('notes'),
    createdBy: uuid('created_by').references(() => users.id),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex('cheques_number_uq').on(
      sql`coalesce(${t.organizationId}, '00000000-0000-0000-0000-000000000000'::uuid)`,
      t.direction,
      sql`lower(${t.bankName})`,
      t.chequeNumber
    ),
    index('cheques_status_due_idx').on(t.status, t.dueDate),
    index('cheques_supplier_idx').on(t.supplierId),
    index('cheques_customer_idx').on(t.customerId),
    check('cheques_direction_chk', sql`${t.direction} IN ('issued','received')`),
    check('cheques_amount_chk', sql`${t.amount} > 0`),
    check('cheques_dates_chk', sql`${t.dueDate} >= ${t.issueDate}`),
  ]
);

export const chequeEvents = pgTable(
  'cheque_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    chequeId: uuid('cheque_id').references(() => cheques.id, { onDelete: 'cascade' }).notNull(),
    fromStatus: varchar('from_status', { length: 20 }),
    toStatus: varchar('to_status', { length: 20 }).notNull(),
    eventDate: date('event_date').notNull().defaultNow(),
    reason: text('reason'),
    createdBy: uuid('created_by').references(() => users.id),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('cheque_events_cheque_idx').on(t.chequeId, t.createdAt)]
);

export const etaDocuments = pgTable(
  'eta_documents',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organizationId: uuid('organization_id').references(() => organizations.id),
    section: varchar('section', { length: 20 }),
    invoiceId: uuid('invoice_id').references(() => invoices.id),
    /** I فاتورة | C إشعار دائن | D إشعار مدين */
    documentType: varchar('document_type', { length: 5 }).notNull().default('I'),
    documentTypeVersion: varchar('document_type_version', { length: 10 }).notNull().default('1.0'),
    internalId: varchar('internal_id', { length: 100 }).notNull(),
    /** draft|ready الآن؛ submitted/accepted/rejected لمرحلة الإرسال لاحقًا */
    status: varchar('status', { length: 20 }).notNull().default('draft'),
    issuerTaxId: varchar('issuer_tax_id', { length: 20 }),
    receiverTaxId: varchar('receiver_tax_id', { length: 20 }),
    payload: jsonb('payload').notNull(),
    validationErrors: jsonb('validation_errors').notNull().default([]),
    validationWarnings: jsonb('validation_warnings').notNull().default([]),
    totalAmount: decimal('total_amount', { precision: 15, scale: 2 }),
    etaUuid: varchar('eta_uuid', { length: 100 }),
    etaLongId: varchar('eta_long_id', { length: 255 }),
    submittedAt: timestamp('submitted_at'),
    createdBy: uuid('created_by').references(() => users.id),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex('eta_documents_internal_uq').on(
      sql`coalesce(${t.organizationId}, '00000000-0000-0000-0000-000000000000'::uuid)`,
      t.documentType,
      t.internalId
    ),
    index('eta_documents_invoice_idx').on(t.invoiceId),
    index('eta_documents_status_idx').on(t.status, t.createdAt),
    check('eta_documents_type_chk', sql`${t.documentType} IN ('I','C','D')`),
    check(
      'eta_documents_status_chk',
      sql`${t.status} IN ('draft','ready','submitted','accepted','rejected','cancelled')`
    ),
  ]
);
