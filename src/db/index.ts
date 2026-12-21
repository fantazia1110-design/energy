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
        /* هجرة 020 ذاتية التطبيق: أعمدة landed cost وضريبة المرتجع —
           تُضاف مرة واحدة قبل أول استعلام حتى لا ينكسر الإنتاج قبل الهجرة اليدوية */
        await client.query(`
          ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS shipping_amount numeric(15,2) NOT NULL DEFAULT 0;
          ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS customs_amount numeric(15,2) NOT NULL DEFAULT 0;
          ALTER TABLE goods_receipts ADD COLUMN IF NOT EXISTS discount_amount numeric(15,2) NOT NULL DEFAULT 0;
          ALTER TABLE goods_receipts ADD COLUMN IF NOT EXISTS tax_amount numeric(15,2) NOT NULL DEFAULT 0;
          ALTER TABLE goods_receipts ADD COLUMN IF NOT EXISTS shipping_amount numeric(15,2) NOT NULL DEFAULT 0;
          ALTER TABLE goods_receipts ADD COLUMN IF NOT EXISTS customs_amount numeric(15,2) NOT NULL DEFAULT 0;
          ALTER TABLE sales_returns ADD COLUMN IF NOT EXISTS tax_amount numeric(15,2) NOT NULL DEFAULT 0;
        `).catch(() => undefined);
        /* هجرة 021 ذاتية: دمج أرصدة مستودع مكررة + قيد فريد */
        await client.query(`
          WITH dup AS (SELECT warehouse_id, item_type, item_id, (array_agg(id ORDER BY created_at))[1] AS keep_id, sum(quantity) AS qty, sum(reserved_quantity) AS reserved FROM warehouse_stocks GROUP BY warehouse_id, item_type, item_id HAVING count(*) > 1)
          UPDATE warehouse_stocks w SET quantity = d.qty, reserved_quantity = d.reserved, updated_at = now() FROM dup d WHERE w.id = d.keep_id;
          DELETE FROM warehouse_stocks w USING (SELECT id, row_number() OVER (PARTITION BY warehouse_id, item_type, item_id ORDER BY created_at) AS rn FROM warehouse_stocks) ranked WHERE w.id = ranked.id AND ranked.rn > 1;
          CREATE UNIQUE INDEX IF NOT EXISTS warehouse_stocks_wh_item_uq ON warehouse_stocks (warehouse_id, item_type, item_id);
        `).catch(() => undefined);
        /* هجرة 022 ذاتية: قوائم الأسعار + سعر جملة فعّال (إضافية فقط) */
        await client.query(`
          CREATE TABLE IF NOT EXISTS price_lists (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid REFERENCES organizations(id), section varchar(20), name jsonb NOT NULL, kind varchar(20) NOT NULL DEFAULT 'custom', is_default boolean NOT NULL DEFAULT false, is_active boolean NOT NULL DEFAULT true, effective_from timestamp, effective_to timestamp, notes text, created_at timestamp NOT NULL DEFAULT now(), updated_at timestamp NOT NULL DEFAULT now(), CONSTRAINT price_lists_kind_chk CHECK (kind IN ('retail','wholesale','custom')), CONSTRAINT price_lists_window_chk CHECK (effective_from IS NULL OR effective_to IS NULL OR effective_from <= effective_to));
          CREATE INDEX IF NOT EXISTS price_lists_kind_section_idx ON price_lists (kind, section, is_active);
          CREATE TABLE IF NOT EXISTS price_list_items (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), price_list_id uuid NOT NULL REFERENCES price_lists(id) ON DELETE CASCADE, product_id uuid NOT NULL REFERENCES products(id), min_quantity numeric(15,4) NOT NULL DEFAULT 1, unit_price numeric(15,4) NOT NULL, created_at timestamp NOT NULL DEFAULT now(), updated_at timestamp NOT NULL DEFAULT now(), CONSTRAINT price_list_items_price_chk CHECK (unit_price > 0), CONSTRAINT price_list_items_min_qty_chk CHECK (min_quantity >= 0));
          CREATE UNIQUE INDEX IF NOT EXISTS price_list_items_list_product_min_uq ON price_list_items (price_list_id, product_id, min_quantity);
          ALTER TABLE customers ADD COLUMN IF NOT EXISTS price_list_id uuid;
          ALTER TABLE invoices ADD COLUMN IF NOT EXISTS price_type varchar(20);
          ALTER TABLE invoices ADD COLUMN IF NOT EXISTS price_list_id uuid;
          ALTER TABLE invoice_items ADD COLUMN IF NOT EXISTS price_source varchar(30);
        `).catch(() => undefined);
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
