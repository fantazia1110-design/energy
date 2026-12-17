#!/usr/bin/env node
/** Explicit local snapshot of working-tree source plus two PostgreSQL databases.
 * The original is plaintext; optional encryption creates a separate copy, not off-site. */
import { spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { sealSnapshot } from './backup-seal.mjs';

const { BACKUP_COMPANY_DATABASE_URL, BACKUP_CENTRAL_DATABASE_URL, PG_DUMP_BIN } = process.env;
const encrypt = process.env.BRAVO_BACKUP_ENCRYPT === '1';
const rawKey = process.env.BRAVO_BACKUP_KEY_HEX;
if ((process.env.BRAVO_BACKUP_ENCRYPT && !['0', '1'].includes(process.env.BRAVO_BACKUP_ENCRYPT)) ||
    (encrypt && !/^[0-9a-f]{64}$/i.test(rawKey ?? ''))) {
  console.error('Encrypted backups require BRAVO_BACKUP_ENCRYPT=1 and a valid 32-byte key in BRAVO_BACKUP_KEY_HEX'); process.exit(1);
}
const encryptionKey = encrypt ? Buffer.from(rawKey, 'hex') : null;
const safeChildEnv = () => Object.fromEntries(Object.entries(process.env).filter(([key]) =>
  !['BRAVO_BACKUP_KEY_HEX', 'BACKUP_COMPANY_DATABASE_URL', 'BACKUP_CENTRAL_DATABASE_URL'].includes(key)));
if (!BACKUP_COMPANY_DATABASE_URL || !BACKUP_CENTRAL_DATABASE_URL || !PG_DUMP_BIN) {
  console.error('BACKUP_COMPANY_DATABASE_URL, BACKUP_CENTRAL_DATABASE_URL and PG_DUMP_BIN are required'); process.exit(1);
}
function parseConnection(connection) {
  const url = new URL(connection);
  const keys = [...url.searchParams.keys()];
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname || !url.username || url.pathname === '/' ||
      keys.some((key) => !['sslmode', 'host'].includes(key)) || new Set(keys).size !== keys.length) {
    throw new Error('Invalid or unsupported PostgreSQL backup connection');
  }
  const host = url.searchParams.get('host') ?? url.hostname;
  if (!host || (url.searchParams.has('host') && !host.startsWith('/')) || host.includes('\0')) {
    throw new Error('Invalid PostgreSQL backup host');
  }
  const database = decodeURIComponent(url.pathname.slice(1));
  if (!database || database.includes('\0')) throw new Error('Invalid PostgreSQL backup database');
  return { host, port: url.port || '5432', user: decodeURIComponent(url.username), password: decodeURIComponent(url.password),
    database, sslmode: url.searchParams.get('sslmode') };
}
let company, central;
try {
  company = parseConnection(BACKUP_COMPANY_DATABASE_URL);
  central = parseConnection(BACKUP_CENTRAL_DATABASE_URL);
  // Different logins do not make the same database distinct.
  if (company.host === central.host && company.port === central.port && company.database === central.database) {
    throw new Error('Company and central databases must be distinct');
  }
} catch (error) {
  console.error(error.message === 'Company and central databases must be distinct' ? error.message : 'Invalid or unsupported PostgreSQL backup connection');
  process.exit(1);
}
const root = resolve('storage/backups');
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const dir = join(root, `snapshot-${stamp}-${randomBytes(3).toString('hex')}`);
mkdirSync(root, { recursive: true, mode: 0o700 });
mkdirSync(dir, { mode: 0o700 });
function run(command, args, options = {}) {
  const result = spawnSync(command, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, env: safeChildEnv(), ...options });
  if (result.error || result.status !== 0) throw new Error(`Backup step failed: ${command === PG_DUMP_BIN ? 'pg_dump' : command}`);
  return result.stdout;
}
try {
  // Credentials are passed as environment, never command line or manifest.
  for (const [file, connection] of [['company.sql', company], ['central.sql', central]]) {
    const env = Object.fromEntries(Object.entries(safeChildEnv()).filter(([key]) => !key.startsWith('PG')));
    Object.assign(env, { PGHOST: connection.host, PGPORT: connection.port, PGUSER: connection.user,
      PGPASSWORD: connection.password, PGDATABASE: connection.database });
    if (connection.sslmode !== null) env.PGSSLMODE = connection.sslmode;
    run(PG_DUMP_BIN, ['--no-owner', '--no-privileges', '--inserts', '--column-inserts', '-f', join(dir, file)], { env });
    chmodSync(join(dir, file), 0o600);
  }
  const files = run('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z']);
  run('tar', ['--null', '-T', '-', '-czf', join(dir, 'project-files.tar.gz')], { input: files });
  chmodSync(join(dir, 'project-files.tar.gz'), 0o600);
  const names = ['company.sql', 'central.sql', 'project-files.tar.gz'];
  const manifest = { createdAt: new Date().toISOString(), files: Object.fromEntries(names.map((name) => [name, createHash('sha256').update(readFileSync(join(dir, name))).digest('hex')])),
    warning: 'Not encrypted or off-site. Source includes current tracked and untracked non-ignored files; ignored secrets, storage and dependencies are excluded. Each database is captured separately.' };
  writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', { mode: 0o600 });
  console.log(`Local backup saved: ${dir}`);
} catch (error) {
  // Preserve partial files for inspection but make failure unmistakable.
  writeFileSync(join(dir, 'INCOMPLETE'), 'Backup failed. Do not use this snapshot.\n', { mode: 0o600 });
  console.error(error.message); process.exitCode = 1;
}
// Keep the verified plaintext snapshot for recovery even if sealing fails. Encryption
// is an additional copy, not deletion or encryption of the original snapshot.
if (!process.exitCode && encryptionKey) {
  try {
    await sealSnapshot(dir, `${dir}.sealed`, encryptionKey);
    console.log(`Encrypted copy saved: ${dir}.sealed (plaintext snapshot remains)`);
  } catch {
    console.error('Encrypted copy failed; the plaintext snapshot remains.');
    process.exitCode = 1;
  } finally { encryptionKey.fill(0); }
}
