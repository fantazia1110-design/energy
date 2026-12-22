import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Client, Pool, type PoolClient } from "pg";
import { toDbSafe } from "@/lib/encoding";
import { assertLegacyDatabaseAllowed } from "@/saas/legacy-db-guard.mjs";

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
  __arenaNextJsPostgresqlDb?: NodePgDatabase;
  __arenaNextJsPostgresqlEncoding?: Promise<boolean>;
};

/**
 * قاعدة البيانات (Postgres) تُنشأ هنا مرة واحدة وتُعاد استخدامها.
 * الإنشاء مؤجَّل (lazy) حتى لا يُفتح اتصال أثناء البناء أو عند استيراد
 * الوحدات التي لا تحتاج قاعدة بيانات فعليًا.
 */
export function getPool(): Pool {
  // Isolation mode must fail closed even if a legacy pool was already cached.
  assertLegacyDatabaseAllowed();
  if (globalForDb.__arenaNextJsPostgresqlPool) {
    return globalForDb.__arenaNextJsPostgresqlPool;
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required");
  }

  const pool = new Pool({ connectionString: databaseUrl });
  installEncodingGuard(pool);
  globalForDb.__arenaNextJsPostgresqlPool = pool;
  return pool;
}

/* ══════════════════════════════════════════════════════════════════════
 *  حارس الترميز — تنظيف أي نص قبل إرساله لقاعدة البيانات
 * ══════════════════════════════════════════════════════════════════════
 *  بعض قواعد البيانات (بيئة التطوير هنا) بترميز windows-1256، وترفض
 *  Postgres أي محرف لا يمكن تمثيله فيه — مثل الأرقام العربية (٠١٢٣)
 *  والإيموجي — فيفشل الحفظ بخطأ 500 (untranslatable_character / 22P05).
 *
 *  الحل: نلفّ `query` على الـ pool وعلى كل عميل (client) فنمرّر معاملات
 *  النصوص عبر `toDbSafe` قبل الإرسال — فقط إذا كان ترميز القاعدة
 *  windows-1256، حتى لا نفقد رموزًا مشروعة على قاعدة UTF-8 (الإنتاج).
 *  الترميز يُفحص مرة واحدة (`SHOW server_encoding`) ويُخزَّن مؤقتًا.
 * ══════════════════════════════════════════════════════════════════════ */

type RawQuery = (...args: unknown[]) => Promise<unknown>;

function dbNeedsSanitizing(): Promise<boolean> {
  if (!globalForDb.__arenaNextJsPostgresqlEncoding) {
    globalForDb.__arenaNextJsPostgresqlEncoding = (async () => {
      /* اتصال مستقل تمامًا — لا يمرّ عبر الحارس، فلا ينتظر نفسه */
      const client = new Client({ connectionString: process.env.DATABASE_URL });
      try {
        await client.connect();
        /* كل هجرة ذاتية في استعلام مستقل: فشل واحدة لا يُسقط الباقي بصمت،
           والفشل يُسجَّل باسمه بدل ابتلاعه — ابتلاعه كان يترك أعمدة ناقصة
           (مثل suppliers.tax_number) فينكسر تحميل الموردين في الرئيسية. */
        const applyMigration = async (name: string, sqlText: string): Promise<void> => {
          /* كل جملة لوحدها: مستخدم الإنتاج ليس مالك الجداول القديمة،
             فـ ALTER عليها يفشل — لو الدفعة كلها استعلام واحد تراجعت
             كلها وضاعت حتى CREATE TABLE للجداول الجديدة (شيكات/لوطات)
             والأعمدة القابلة للإضافة. الفشل يُسجَّل ولا يُسقط الباقي. */
          const statements: string[] = [];
          let current = '';
          let inDollar = false;
          for (const part of sqlText.split(/(?<=;)/)) {
            current += part;
            if ((part.match(/\$\$/g) ?? []).length % 2 === 1) inDollar = !inDollar;
            if (!inDollar && part.trimEnd().endsWith(';')) {
              statements.push(current);
              current = '';
            }
          }
          if (current.trim()) statements.push(current);
          for (const statement of statements) {
            if (!statement.trim()) continue;
            try {
              await client.query(statement);
            } catch (error) {
              console.error(`[bravo] self-apply migration ${name} statement failed:`, error instanceof Error ? error.message : error);
            }
          }
        };
        /* هجرة 020 ذاتية التطبيق: أعمدة landed cost وضريبة المرتجع —
           تُضاف مرة واحدة قبل أول استعلام حتى لا ينكسر الإنتاج قبل الهجرة اليدوية */
        await applyMigration('020', `
          ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS shipping_amount numeric(15,2) NOT NULL DEFAULT 0;
          ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS customs_amount numeric(15,2) NOT NULL DEFAULT 0;
          ALTER TABLE goods_receipts ADD COLUMN IF NOT EXISTS discount_amount numeric(15,2) NOT NULL DEFAULT 0;
          ALTER TABLE goods_receipts ADD COLUMN IF NOT EXISTS tax_amount numeric(15,2) NOT NULL DEFAULT 0;
          ALTER TABLE goods_receipts ADD COLUMN IF NOT EXISTS shipping_amount numeric(15,2) NOT NULL DEFAULT 0;
          ALTER TABLE goods_receipts ADD COLUMN IF NOT EXISTS customs_amount numeric(15,2) NOT NULL DEFAULT 0;
          ALTER TABLE sales_returns ADD COLUMN IF NOT EXISTS tax_amount numeric(15,2) NOT NULL DEFAULT 0;
        `);
        /* هجرة 021 ذاتية: دمج أرصدة مستودع مكررة + قيد فريد */
        await applyMigration('021', `
          WITH dup AS (SELECT warehouse_id, item_type, item_id, (array_agg(id ORDER BY created_at))[1] AS keep_id, sum(quantity) AS qty, sum(reserved_quantity) AS reserved FROM warehouse_stocks GROUP BY warehouse_id, item_type, item_id HAVING count(*) > 1)
          UPDATE warehouse_stocks w SET quantity = d.qty, reserved_quantity = d.reserved, updated_at = now() FROM dup d WHERE w.id = d.keep_id;
          DELETE FROM warehouse_stocks w USING (SELECT id, row_number() OVER (PARTITION BY warehouse_id, item_type, item_id ORDER BY created_at) AS rn FROM warehouse_stocks) ranked WHERE w.id = ranked.id AND ranked.rn > 1;
          CREATE UNIQUE INDEX IF NOT EXISTS warehouse_stocks_wh_item_uq ON warehouse_stocks (warehouse_id, item_type, item_id);
        `);
        /* هجرة 022 ذاتية: قوائم الأسعار + سعر جملة فعّال (إضافية فقط) */
        await applyMigration('022', `
          CREATE TABLE IF NOT EXISTS price_lists (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid REFERENCES organizations(id), section varchar(20), name jsonb NOT NULL, kind varchar(20) NOT NULL DEFAULT 'custom', is_default boolean NOT NULL DEFAULT false, is_active boolean NOT NULL DEFAULT true, effective_from timestamp, effective_to timestamp, notes text, created_at timestamp NOT NULL DEFAULT now(), updated_at timestamp NOT NULL DEFAULT now(), CONSTRAINT price_lists_kind_chk CHECK (kind IN ('retail','wholesale','custom')), CONSTRAINT price_lists_window_chk CHECK (effective_from IS NULL OR effective_to IS NULL OR effective_from <= effective_to));
          CREATE INDEX IF NOT EXISTS price_lists_kind_section_idx ON price_lists (kind, section, is_active);
          CREATE TABLE IF NOT EXISTS price_list_items (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), price_list_id uuid NOT NULL REFERENCES price_lists(id) ON DELETE CASCADE, product_id uuid NOT NULL REFERENCES products(id), min_quantity numeric(15,4) NOT NULL DEFAULT 1, unit_price numeric(15,4) NOT NULL, created_at timestamp NOT NULL DEFAULT now(), updated_at timestamp NOT NULL DEFAULT now(), CONSTRAINT price_list_items_price_chk CHECK (unit_price > 0), CONSTRAINT price_list_items_min_qty_chk CHECK (min_quantity >= 0));
          CREATE UNIQUE INDEX IF NOT EXISTS price_list_items_list_product_min_uq ON price_list_items (price_list_id, product_id, min_quantity);
          ALTER TABLE customers ADD COLUMN IF NOT EXISTS price_list_id uuid;
          ALTER TABLE invoices ADD COLUMN IF NOT EXISTS price_type varchar(20);
          ALTER TABLE invoices ADD COLUMN IF NOT EXISTS price_list_id uuid;
          ALTER TABLE invoice_items ADD COLUMN IF NOT EXISTS price_source varchar(30);
        `);
        /* هجرة 023 ذاتية: اللوتات والصلاحية وFEFO (إضافية فقط) */
        await applyMigration('023', `
          CREATE TABLE IF NOT EXISTS stock_lots (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid REFERENCES organizations(id), section varchar(20), item_type varchar(20) NOT NULL, item_id uuid NOT NULL, lot_number varchar(100), warehouse_id uuid REFERENCES warehouses(id), quantity numeric(15,4) NOT NULL DEFAULT 0, reserved_quantity numeric(15,4) NOT NULL DEFAULT 0, initial_quantity numeric(15,4) NOT NULL DEFAULT 0, unit_id uuid REFERENCES units(id), unit_cost numeric(15,6) NOT NULL DEFAULT 0, manufacture_date date, expiry_date date, received_at timestamp NOT NULL DEFAULT now(), supplier_id uuid REFERENCES suppliers(id), source_type varchar(50), source_id uuid, status varchar(20) NOT NULL DEFAULT 'active', notes text, created_by uuid REFERENCES users(id), created_at timestamp NOT NULL DEFAULT now(), updated_at timestamp NOT NULL DEFAULT now(), CONSTRAINT stock_lots_item_type_chk CHECK (item_type IN ('raw_material','product','packaging')), CONSTRAINT stock_lots_status_chk CHECK (status IN ('active','depleted','quarantined','disposed')), CONSTRAINT stock_lots_qty_chk CHECK (quantity >= 0 AND initial_quantity >= 0), CONSTRAINT stock_lots_reserved_chk CHECK (reserved_quantity >= 0 AND reserved_quantity <= quantity), CONSTRAINT stock_lots_dates_chk CHECK (manufacture_date IS NULL OR expiry_date IS NULL OR manufacture_date <= expiry_date));
          CREATE INDEX IF NOT EXISTS stock_lots_item_fefo_idx ON stock_lots (item_type, item_id, expiry_date, received_at);
          CREATE INDEX IF NOT EXISTS stock_lots_warehouse_item_idx ON stock_lots (warehouse_id, item_type, item_id);
          CREATE INDEX IF NOT EXISTS stock_lots_expiry_open_idx ON stock_lots (expiry_date) WHERE quantity > 0 AND expiry_date IS NOT NULL;
          CREATE INDEX IF NOT EXISTS stock_lots_org_expiry_idx ON stock_lots (organization_id, expiry_date);
          CREATE TABLE IF NOT EXISTS stock_lot_allocations (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid REFERENCES organizations(id), lot_id uuid NOT NULL REFERENCES stock_lots(id), item_type varchar(20) NOT NULL, item_id uuid NOT NULL, warehouse_id uuid REFERENCES warehouses(id), quantity numeric(15,4) NOT NULL, direction varchar(10) NOT NULL, movement_id uuid REFERENCES inventory_movements(id), reference_type varchar(50), reference_id uuid, unit_cost numeric(15,6), notes text, created_by uuid REFERENCES users(id), created_at timestamp NOT NULL DEFAULT now(), CONSTRAINT stock_lot_allocations_direction_chk CHECK (direction IN ('in','out','reserve','release')), CONSTRAINT stock_lot_allocations_qty_chk CHECK (quantity > 0), CONSTRAINT stock_lot_allocations_item_type_chk CHECK (item_type IN ('raw_material','product','packaging')));
          CREATE INDEX IF NOT EXISTS stock_lot_allocations_lot_idx ON stock_lot_allocations (lot_id, created_at);
          CREATE INDEX IF NOT EXISTS stock_lot_allocations_reference_idx ON stock_lot_allocations (reference_type, reference_id);
          CREATE INDEX IF NOT EXISTS stock_lot_allocations_movement_idx ON stock_lot_allocations (movement_id);
          ALTER TABLE inventory_movements ADD COLUMN IF NOT EXISTS lot_id uuid;
          ALTER TABLE goods_receipt_lines ADD COLUMN IF NOT EXISTS lot_id uuid;
          ALTER TABLE raw_materials ADD COLUMN IF NOT EXISTS shelf_life_days integer;
          ALTER TABLE products ADD COLUMN IF NOT EXISTS shelf_life_days integer;
          ALTER TABLE packaging_items ADD COLUMN IF NOT EXISTS shelf_life_days integer;
        `);
        /* هجرة 024 ذاتية: WIP والجودة وCOA — كانت غائبة من التطبيق الذاتي
           بينما قائمة الإنتاج تطلب أعمدتها صراحة (إضافية فقط) */
        await applyMigration('024', `
          ALTER TABLE production_batches ADD COLUMN IF NOT EXISTS wip_stage varchar(20) NOT NULL DEFAULT 'bulk';
          ALTER TABLE production_batches ADD COLUMN IF NOT EXISTS bulk_quantity numeric(15,4);
          ALTER TABLE production_batches ADD COLUMN IF NOT EXISTS quality_result varchar(20);
          ALTER TABLE production_batches ADD COLUMN IF NOT EXISTS coa_number varchar(80);
          ALTER TABLE production_batches ADD COLUMN IF NOT EXISTS quality_checked_by varchar(120);
          ALTER TABLE production_batches ADD COLUMN IF NOT EXISTS quality_checked_at timestamp;
          ALTER TABLE production_batches ADD COLUMN IF NOT EXISTS consumption_variance_cost numeric(15,4);
          ALTER TABLE production_consumption ADD COLUMN IF NOT EXISTS variance_quantity numeric(15,6);
          ALTER TABLE production_consumption ADD COLUMN IF NOT EXISTS variance_cost numeric(15,4);
          ALTER TABLE production_packaging_consumption ADD COLUMN IF NOT EXISTS planned_quantity numeric(15,4);
          ALTER TABLE production_packaging_consumption ADD COLUMN IF NOT EXISTS actual_quantity numeric(15,4);
          ALTER TABLE production_packaging_consumption ADD COLUMN IF NOT EXISTS variance_quantity numeric(15,4);
          ALTER TABLE production_packaging_consumption ADD COLUMN IF NOT EXISTS variance_cost numeric(15,4);
          DO $$ BEGIN
            IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'production_batches_wip_stage_chk') THEN
              ALTER TABLE production_batches ADD CONSTRAINT production_batches_wip_stage_chk CHECK (wip_stage IN ('bulk','filling','quality_check','finished'));
            END IF;
            IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'production_batches_quality_result_chk') THEN
              ALTER TABLE production_batches ADD CONSTRAINT production_batches_quality_result_chk CHECK (quality_result IS NULL OR quality_result IN ('passed','conditional','failed'));
            END IF;
            IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'production_batches_bulk_quantity_chk') THEN
              ALTER TABLE production_batches ADD CONSTRAINT production_batches_bulk_quantity_chk CHECK (bulk_quantity IS NULL OR bulk_quantity >= 0);
            END IF;
          END $$;
          CREATE INDEX IF NOT EXISTS idx_production_batches_wip_stage ON production_batches(wip_stage);
          CREATE INDEX IF NOT EXISTS idx_production_batches_quality_result ON production_batches(quality_result);
          CREATE INDEX IF NOT EXISTS idx_production_batches_coa_number ON production_batches (lower(trim(coa_number))) WHERE coa_number IS NOT NULL;
        `);
        /* هجرة 025 ذاتية: مرتجعات مشتريات + شيكات + ETA (إضافية فقط).
           الأعمدة أولًا في استعلام مستقل: قائمة الموردين في الرئيسية تطلب
           suppliers.tax_number، فلا يجوز أن يُسقطها فشل إنشاء جدول لاحق
           داخل نفس الدفعة (الدفعة الواحدة معاملة ضمنية تتراجع كلها). */
        await applyMigration('025-columns', `
          ALTER TABLE customers ADD COLUMN IF NOT EXISTS tax_number varchar(20);
          ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS tax_number varchar(20);
          ALTER TABLE products ADD COLUMN IF NOT EXISTS eta_item_code varchar(50);
          ALTER TABLE products ADD COLUMN IF NOT EXISTS eta_item_type varchar(10);
          ALTER TABLE products ADD COLUMN IF NOT EXISTS eta_unit_type varchar(10);
        `);
        await applyMigration('025', ` DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'products_eta_item_type_chk') THEN ALTER TABLE products ADD CONSTRAINT products_eta_item_type_chk CHECK (eta_item_type IS NULL OR eta_item_type IN ('GS1', 'EGS')); END IF; END $$; CREATE TABLE IF NOT EXISTS purchase_returns ( id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid REFERENCES organizations(id), section varchar(20), return_number varchar(50) NOT NULL, receipt_id uuid NOT NULL REFERENCES goods_receipts(id), supplier_id uuid NOT NULL REFERENCES suppliers(id), return_date timestamp NOT NULL DEFAULT now(), status varchar(20) NOT NULL DEFAULT 'posted', refund_method varchar(20) NOT NULL DEFAULT 'balance', landed_recovered boolean NOT NULL DEFAULT false, subtotal numeric(15,2) NOT NULL DEFAULT 0, tax_amount numeric(15,2) NOT NULL DEFAULT 0, landed_amount numeric(15,2) NOT NULL DEFAULT 0, inventory_amount numeric(15,2) NOT NULL DEFAULT 0, total numeric(15,2) NOT NULL DEFAULT 0, balance_applied numeric(15,2) NOT NULL DEFAULT 0, refund_amount numeric(15,2) NOT NULL DEFAULT 0, currency_code varchar(3), base_currency_code varchar(10), exchange_rate numeric(20,6), warehouse_id uuid REFERENCES warehouses(id), reason text, notes text, created_by uuid REFERENCES users(id), created_at timestamp NOT NULL DEFAULT now(), updated_at timestamp NOT NULL DEFAULT now(), CONSTRAINT purchase_returns_status_chk CHECK (status IN ('posted', 'cancelled')), CONSTRAINT purchase_returns_refund_chk CHECK (refund_method IN ('balance', 'cash')), CONSTRAINT purchase_returns_amounts_chk CHECK ( subtotal >= 0 AND tax_amount >= 0 AND landed_amount >= 0 AND inventory_amount >= 0 AND total >= 0 AND balance_applied >= 0 AND refund_amount >= 0 ) ); CREATE UNIQUE INDEX IF NOT EXISTS purchase_returns_number_uq ON purchase_returns (return_number); CREATE INDEX IF NOT EXISTS purchase_returns_receipt_idx ON purchase_returns (receipt_id, status); CREATE INDEX IF NOT EXISTS purchase_returns_supplier_idx ON purchase_returns (supplier_id, return_date); CREATE TABLE IF NOT EXISTS purchase_return_lines ( id uuid PRIMARY KEY DEFAULT gen_random_uuid(), return_id uuid NOT NULL REFERENCES purchase_returns(id) ON DELETE CASCADE, receipt_line_id uuid NOT NULL REFERENCES goods_receipt_lines(id), item_type varchar(20) NOT NULL, item_id uuid NOT NULL, unit_id uuid, quantity numeric(15,4) NOT NULL, stock_quantity numeric(15,4) NOT NULL DEFAULT 0, unit_price numeric(15,4) NOT NULL DEFAULT 0, line_total numeric(15,2) NOT NULL DEFAULT 0, payable_amount numeric(15,2) NOT NULL DEFAULT 0, tax_amount numeric(15,2) NOT NULL DEFAULT 0, batch_number varchar(100), notes text, created_at timestamp NOT NULL DEFAULT now(), CONSTRAINT purchase_return_lines_item_type_chk CHECK (item_type IN ('raw_material', 'packaging', 'product')), CONSTRAINT purchase_return_lines_qty_chk CHECK (quantity > 0 AND stock_quantity >= 0), CONSTRAINT purchase_return_lines_amounts_chk CHECK (line_total >= 0 AND payable_amount >= 0 AND tax_amount >= 0) ); CREATE INDEX IF NOT EXISTS purchase_return_lines_return_idx ON purchase_return_lines (return_id); CREATE INDEX IF NOT EXISTS purchase_return_lines_receipt_line_idx ON purchase_return_lines (receipt_line_id); CREATE TABLE IF NOT EXISTS cheques ( id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid REFERENCES organizations(id), section varchar(20), direction varchar(20) NOT NULL, status varchar(20) NOT NULL, cheque_number varchar(50) NOT NULL, bank_name varchar(100) NOT NULL, branch_name varchar(100), amount numeric(15,2) NOT NULL, currency_code varchar(3), issue_date date NOT NULL DEFAULT CURRENT_DATE, due_date date NOT NULL, supplier_id uuid REFERENCES suppliers(id), customer_id uuid REFERENCES customers(id), party_name varchar(255), reference_type varchar(50), reference_id uuid, cleared_date date, bounced_date date, bounce_reason text, cancelled_date date, notes text, created_by uuid REFERENCES users(id), created_at timestamp NOT NULL DEFAULT now(), updated_at timestamp NOT NULL DEFAULT now(), CONSTRAINT cheques_direction_chk CHECK (direction IN ('issued', 'received')), CONSTRAINT cheques_status_chk CHECK (status IN ('issued', 'received', 'cleared', 'bounced', 'cancelled')), CONSTRAINT cheques_status_direction_chk CHECK ( (direction = 'issued' AND status IN ('issued', 'cleared', 'bounced', 'cancelled')) OR (direction = 'received' AND status IN ('received', 'cleared', 'bounced', 'cancelled')) ), CONSTRAINT cheques_party_chk CHECK ( (direction = 'issued' AND supplier_id IS NOT NULL AND customer_id IS NULL) OR (direction = 'received' AND customer_id IS NOT NULL AND supplier_id IS NULL) ), CONSTRAINT cheques_amount_chk CHECK (amount > 0), CONSTRAINT cheques_dates_chk CHECK (due_date >= issue_date) ); CREATE UNIQUE INDEX IF NOT EXISTS cheques_number_uq ON cheques ( COALESCE(organization_id, '00000000-0000-0000-0000-000000000000'::uuid), direction, lower(bank_name), cheque_number ); CREATE INDEX IF NOT EXISTS cheques_status_due_idx ON cheques (status, due_date); CREATE INDEX IF NOT EXISTS cheques_supplier_idx ON cheques (supplier_id); CREATE INDEX IF NOT EXISTS cheques_customer_idx ON cheques (customer_id); CREATE TABLE IF NOT EXISTS cheque_events ( id uuid PRIMARY KEY DEFAULT gen_random_uuid(), cheque_id uuid NOT NULL REFERENCES cheques(id) ON DELETE CASCADE, from_status varchar(20), to_status varchar(20) NOT NULL, event_date date NOT NULL DEFAULT CURRENT_DATE, reason text, created_by uuid REFERENCES users(id), created_at timestamp NOT NULL DEFAULT now() ); CREATE INDEX IF NOT EXISTS cheque_events_cheque_idx ON cheque_events (cheque_id, created_at); CREATE TABLE IF NOT EXISTS eta_documents ( id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid REFERENCES organizations(id), section varchar(20), invoice_id uuid REFERENCES invoices(id), document_type varchar(5) NOT NULL DEFAULT 'I', document_type_version varchar(10) NOT NULL DEFAULT '1.0', internal_id varchar(100) NOT NULL, status varchar(20) NOT NULL DEFAULT 'draft', issuer_tax_id varchar(20), receiver_tax_id varchar(20), payload jsonb NOT NULL, validation_errors jsonb NOT NULL DEFAULT '[]'::jsonb, validation_warnings jsonb NOT NULL DEFAULT '[]'::jsonb, total_amount numeric(15,2), eta_uuid varchar(100), eta_long_id varchar(255), submitted_at timestamp, created_by uuid REFERENCES users(id), created_at timestamp NOT NULL DEFAULT now(), updated_at timestamp NOT NULL DEFAULT now(), CONSTRAINT eta_documents_type_chk CHECK (document_type IN ('I', 'C', 'D')), CONSTRAINT eta_documents_status_chk CHECK (status IN ('draft', 'ready', 'submitted', 'accepted', 'rejected', 'cancelled')) ); CREATE UNIQUE INDEX IF NOT EXISTS eta_documents_internal_uq ON eta_documents ( COALESCE(organization_id, '00000000-0000-0000-0000-000000000000'::uuid), document_type, internal_id ); CREATE INDEX IF NOT EXISTS eta_documents_invoice_idx ON eta_documents (invoice_id); CREATE INDEX IF NOT EXISTS eta_documents_status_idx ON eta_documents (status, created_at);`);
        const res = await client.query<{ server_encoding?: string }>("SHOW server_encoding");
        const enc = String(res.rows?.[0]?.server_encoding ?? "")
          .trim()
          .toUpperCase()
          .replace(/[-_]/g, "");
        /* WIN1256 / CP1256 / WIN1256C ... */
        return enc.startsWith("WIN1256") || enc.startsWith("CP1256");
      } finally {
        await client.end().catch(() => undefined);
      }
    })().catch(() => {
      /* فشل الفحص → نعيد المحاولة في الاستعلام التالي */
      globalForDb.__arenaNextJsPostgresqlEncoding = undefined;
      return false;
    });
  }
  return globalForDb.__arenaNextJsPostgresqlEncoding;
}

/** ينظّف معاملات استعلام واحد بكل الأشكال التي يستخدمها pg/drizzle:
 *   query(text, values, cb)
 *   query(config, values, cb)   ← drizzle يستخدم هذا الشكل
 *   query(config)               ← config.values
 */
function sanitizeQueryArgs(args: unknown[]): unknown[] {
  const next = [...args];
  const first = next[0];

  /* القيم قد تكون في المعامل الثاني (drizzle) أو داخل config.values */
  if (Array.isArray(next[1])) {
    next[1] = (next[1] as unknown[]).map((v) => toDbSafe(v));
  }

  if (first && typeof first === "object" && !("submit" in first)) {
    const config = first as { values?: unknown };
    if (Array.isArray(config.values)) {
      next[0] = { ...config, values: (config.values as unknown[]).map((v) => toDbSafe(v)) };
    }
  }

  return next;
}

/** يلفّ دالة query لكائن (pool أو client) بحيث تُنظَّف النصوص قبل الإرسال */
function wrapQuery(target: { query: unknown }, encode: () => Promise<boolean>): void {
  const rawQuery = (target.query as RawQuery).bind(target);
  const patched = function patchedQuery(...input: unknown[]) {
    const args = [...input];
    /* نمط الـ callback: آخر معامل دالة */
    const callback =
      args.length > 0 && typeof args[args.length - 1] === "function"
        ? (args.pop() as (err: Error | null, res?: unknown) => void)
        : null;

    const run = async () => {
      const shouldSanitize = await encode();
      const finalArgs = shouldSanitize ? sanitizeQueryArgs(args) : args;
      return rawQuery(...finalArgs);
    };

    if (callback) {
      run().then(
        (res) => callback(null, res),
        (err: Error) => callback(err)
      );
      return undefined;
    }
    return run();
  };

  (target as { query: unknown }).query = patched;
}

function installEncodingGuard(pool: Pool): void {
  const encode = () => dbNeedsSanitizing();

  /* استعلامات الـ pool المباشرة (drizzle يستخدمها خارج المعاملات) */
  wrapQuery(pool, encode);

  /* كل عميل يُفتح من الـ pool — يغطي استعلامات المعاملات (tx) */
  pool.on("connect", (client: PoolClient) => {
    wrapQuery(client, encode);
  });
}

export function getDb(): NodePgDatabase {
  // Check on every access, not just when the singleton is first created.
  assertLegacyDatabaseAllowed();
  if (!globalForDb.__arenaNextJsPostgresqlDb) {
    globalForDb.__arenaNextJsPostgresqlDb = drizzle(getPool());
  }
  return globalForDb.__arenaNextJsPostgresqlDb;
}

/** وصول مؤجَّل: لا يُفتح اتصال بقاعدة البيانات إلا عند أول استعلام فعلي */
export const db = new Proxy({} as NodePgDatabase, {
  get(_target, prop, receiver) {
    return Reflect.get(getDb() as object, prop, receiver);
  },
});

/** نفس النمط لكائن الـ pool */
export const pool = new Proxy({} as Pool, {
  get(_target, prop, receiver) {
    return Reflect.get(getPool() as object, prop, receiver);
  },
});
