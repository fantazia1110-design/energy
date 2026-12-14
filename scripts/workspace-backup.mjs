/** Local, read-only application backup. Never writes to the source database. */
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, chmodSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import pg from 'pg';

const root = process.cwd();
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
if (git('status', '--porcelain')) throw new Error('Commit all changes before taking a linked backup.');
const commit = git('rev-parse', 'HEAD');
const branch = git('branch', '--show-current');
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const name = `energy-${stamp}-${commit.slice(0, 7)}`;
const dir = resolve('backups', name);
mkdirSync(dir, { recursive: true, mode: 0o700 });
chmodSync(dir, 0o700);
execFileSync('git', ['archive', '--format=tar.gz', `--output=${join(dir, 'source.tar.gz')}`, 'HEAD'], { cwd: root });
execFileSync('git', ['bundle', 'create', join(dir, 'repository.bundle'), 'HEAD'], { cwd: root, stdio: 'pipe' });
execFileSync('git', ['bundle', 'verify', join(dir, 'repository.bundle')], { cwd: root, stdio: 'pipe' });

// Explicitly local by default; credentials are never written to the archive.
const client = new pg.Client(process.env.BACKUP_DATABASE_URL
  ? { connectionString: process.env.BACKUP_DATABASE_URL }
  : { host: '127.0.0.1', port: Number(process.env.DEV_DB_PORT || 55432), user: 'postgres', password: 'postgres', database: 'app_db' });
const quote = name => `"${name.replaceAll('"', '""')}"`;
let summary;
try {
  await client.connect();
  await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
  const info = (await client.query('SELECT current_database() AS database, version() AS version, current_timestamp AS captured_at')).rows[0];
  const tables = (await client.query("SELECT schemaname, tablename FROM pg_tables WHERE schemaname NOT IN ('pg_catalog','information_schema') AND schemaname NOT LIKE 'pg_toast%' ORDER BY schemaname,tablename")).rows;
  const data = [];
  for (const table of tables) {
    // Keep PostgreSQL's raw JSON text to avoid JS precision loss on numeric/bigint.
    const rows = (await client.query(`SELECT row_to_json(t)::text AS json FROM ${quote(table.schemaname)}.${quote(table.tablename)} t`)).rows.map(row => row.json);
    data.push({ schema: table.schemaname, table: table.tablename, rows });
  }
  const catalog = {};
  const queries = {
    columns: "SELECT * FROM information_schema.columns WHERE table_schema NOT IN ('pg_catalog','information_schema') ORDER BY table_schema,table_name,ordinal_position",
    enums: "SELECT n.nspname AS schema,t.typname,e.enumlabel,e.enumsortorder FROM pg_type t JOIN pg_namespace n ON n.oid=t.typnamespace JOIN pg_enum e ON e.enumtypid=t.oid WHERE n.nspname NOT IN ('pg_catalog','information_schema') ORDER BY n.nspname,t.typname,e.enumsortorder",
    constraints: "SELECT n.nspname AS schema,c.relname AS table,p.conname,pg_get_constraintdef(p.oid,true) AS definition FROM pg_constraint p JOIN pg_class c ON c.oid=p.conrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname NOT IN ('pg_catalog','information_schema')",
    indexes: "SELECT * FROM pg_indexes WHERE schemaname NOT IN ('pg_catalog','information_schema')",
    views: "SELECT schemaname,viewname,definition FROM pg_views WHERE schemaname NOT IN ('pg_catalog','information_schema')",
    functions: "SELECT n.nspname AS schema,p.proname,pg_get_functiondef(p.oid) AS definition FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND p.prokind IN ('f','p')",
    triggers: "SELECT n.nspname AS schema,c.relname AS table,pg_get_triggerdef(t.oid,true) AS definition FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE NOT t.tgisinternal AND n.nspname NOT IN ('pg_catalog','information_schema')",
    sequences: "SELECT * FROM pg_sequences WHERE schemaname NOT IN ('pg_catalog','information_schema')",
  };
  for (const [key, sql] of Object.entries(queries)) catalog[key] = (await client.query(sql)).rows;
  await client.query('COMMIT');
  const snapshot = { format: 'energy-logical-data-snapshot-v1', commit, branch, info, catalog, data };
  writeFileSync(join(dir, 'database.json.gz'), gzipSync(JSON.stringify(snapshot)), { mode: 0o600 });
  summary = { tables: data.length, rows: data.reduce((sum, table) => sum + table.rows.length, 0) };
  const checked = JSON.parse((await import('node:zlib')).gunzipSync(readFileSync(join(dir, 'database.json.gz'))));
  if (checked.data.length !== summary.tables) throw new Error('Database archive verification failed.');
} finally { await client.end(); }
const manifest = { createdAt: new Date().toISOString(), commit, branch, database: summary, files: {} };
for (const file of ['source.tar.gz', 'repository.bundle', 'database.json.gz']) {
  chmodSync(join(dir, file), 0o600);
  manifest.files[file] = createHash('sha256').update(readFileSync(join(dir, file))).digest('hex');
}
writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2));
writeFileSync(join(dir, 'README.txt'), `ENERGY LOCAL BACKUP\nCommit: ${commit}\nBranch: ${branch}\n\nsource.tar.gz: tracked source files, no .env/cache/runtime.\nrepository.bundle: verified Git history reachable from this commit.\nRestore code to a NEW directory with: git clone repository.bundle recovered-energy\n\ndatabase.json.gz: transaction-consistent logical export of ${summary.tables} user tables (${summary.rows} rows), plus live schema metadata. Raw row JSON is stored as strings to preserve exact numeric precision. This is NOT a pg_dump archive and is not directly accepted by pg_restore. Restore the database in a separate PostgreSQL instance using the included source schema/migrations plus catalog metadata and a reviewed data-import procedure. No database restore was performed or is automatic.\n\nKeep this backup private: database rows can contain customer details and authentication hashes. Runtime database passwords, .env, browser caches and local credentials are NOT included. Reconfigure environment variables separately. This archive is not encrypted. Download an off-device copy; local sandbox backups are not an off-site service.\n`);
const archive = resolve('backups', `${name}.tar.gz`);
execFileSync('tar', ['-czf', archive, '-C', resolve('backups'), name]);
chmodSync(archive, 0o600);
console.log(JSON.stringify({ archive, commit: commit.slice(0, 7), ...summary, verifiedGitBundle: true, verifiedDatabaseGzip: true }));
