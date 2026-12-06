/**
 * نسخ المخطط من app_db إلى قاعدة الاختبار عبر SQL خالص (بلا pg_dump).
 * app_db يُقرأ فقط — لا كتابة إطلاقًا.
 *
 * الاستراتيجية: قراءة أعمدة information_schema + القيود، ثم توليد DDL.
 * يكفي لاختبارات idempotency (لا حاجة لدوال/triggers/view معقّدة).
 */
const path = require('path');
const PG = path.join(__dirname, '..', '..', 'desktop-resources', 'pg', 'node_modules');
const { Client } = require(path.join(PG, 'pg'));

const TEST_DB = process.env.TEST_DB_NAME || 'bravo_idem_test';
if (TEST_DB === 'app_db') { console.error('REFUSING: app_db is protected'); process.exit(1); }
const base = { host: '127.0.0.1', port: Number(process.env.DEV_DB_PORT || 55432), user: 'postgres', password: 'postgres' };

(async () => {
  const src = new Client({ ...base, database: 'app_db' });
  await src.connect();

  const cols = await src.query(`
    SELECT c.table_name, c.column_name, c.data_type, c.udt_name,
           c.character_maximum_length, c.numeric_precision, c.numeric_scale,
           c.is_nullable, c.column_default, c.ordinal_position
    FROM information_schema.columns c
    JOIN information_schema.tables t
      ON t.table_schema = c.table_schema AND t.table_name = c.table_name
    WHERE c.table_schema = 'public' AND t.table_type = 'BASE TABLE'
    ORDER BY c.table_name, c.ordinal_position`);

  const pks = await src.query(`
    SELECT tc.table_name, kcu.column_name
    FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu
      ON kcu.constraint_name = tc.constraint_name AND kcu.table_schema = tc.table_schema
    WHERE tc.constraint_type = 'PRIMARY KEY' AND tc.table_schema = 'public'
    ORDER BY tc.table_name, kcu.ordinal_position`);

  const uniques = await src.query(`
    SELECT tc.table_name, tc.constraint_name, kcu.column_name
    FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu
      ON kcu.constraint_name = tc.constraint_name AND kcu.table_schema = tc.table_schema
    WHERE tc.constraint_type = 'UNIQUE' AND tc.table_schema = 'public'`);

  const enums = await src.query(`
    SELECT t.typname, e.enumlabel
    FROM pg_type t
    JOIN pg_enum e ON e.enumtypid = t.oid
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public'
    ORDER BY t.typname, e.enumsortorder`);

  await src.end();

  const byTable = new Map();
  for (const r of cols.rows) {
    if (!byTable.has(r.table_name)) byTable.set(r.table_name, []);
    byTable.get(r.table_name).push(r);
  }
  const pkMap = new Map();
  for (const r of pks.rows) {
    if (!pkMap.has(r.table_name)) pkMap.set(r.table_name, []);
    pkMap.get(r.table_name).push(r.column_name);
  }
  const uqMap = new Map();
  for (const r of uniques.rows) {
    if (!uqMap.has(r.table_name)) uqMap.set(r.table_name, new Map());
    const m = uqMap.get(r.table_name);
    if (!m.has(r.constraint_name)) m.set(r.constraint_name, []);
    m.get(r.constraint_name).push(r.column_name);
  }
  const enumMap = new Map();
  for (const r of enums.rows) {
    if (!enumMap.has(r.typname)) enumMap.set(r.typname, []);
    enumMap.get(r.typname).push(r.enumlabel);
  }

  const stmts = [];
  for (const [name, labels] of enumMap) {
    stmts.push(`DO $$ BEGIN CREATE TYPE "${name}" AS ENUM (${labels.map((l) => `'${l.replace(/'/g, "''")}'`).join(', ')}); EXCEPTION WHEN duplicate_object THEN NULL; END $$;`);
  }
  for (const [table, list] of byTable) {
    const defs = list.map((c) => {
      let type;
      if (enumMap.has(c.udt_name)) type = `"${c.udt_name}"`;
      else if (c.data_type === 'character varying') type = `varchar(${c.character_maximum_length})`;
      else if (c.data_type === 'numeric') type = `numeric(${c.numeric_precision},${c.numeric_scale})`;
      else if (c.data_type === 'ARRAY') type = `${c.udt_name.replace(/^_/, '')}[]`;
      else type = c.data_type === 'USER-DEFINED' ? `"${c.udt_name}"` : c.data_type;
      const dflt = c.column_default ? ` DEFAULT ${c.column_default}` : '';
      const nul = c.is_nullable === 'YES' ? '' : ' NOT NULL';
      return `  "${c.column_name}" ${type}${dflt}${nul}`;
    });
    const pk = pkMap.get(table);
    if (pk) defs.push(`  PRIMARY KEY (${pk.map((c) => `"${c}"`).join(', ')})`);
    for (const [cname, cs] of uqMap.get(table) || []) defs.push(`  CONSTRAINT "${cname}" UNIQUE (${cs.map((c) => `"${c}"`).join(', ')})`);
    stmts.push(`CREATE TABLE IF NOT EXISTS "${table}" (\n${defs.join(',\n')}\n);`);
  }

  const dst = new Client({ ...base, database: TEST_DB });
  await dst.connect();
  const { rows: chk } = await dst.query('select current_database() as db');
  if (chk[0].db !== TEST_DB) { console.error('wrong db', chk[0].db); process.exit(1); }
  await dst.query('BEGIN');
  for (const s of stmts) await dst.query(s);
  await dst.query('COMMIT');
  console.log('tables cloned:', byTable.size, '| enums:', enumMap.size, '| into', chk[0].db);
  await dst.end();
})().catch((e) => { console.error('FATAL:', e.message); process.exit(1); });
