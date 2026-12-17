#!/usr/bin/env node
// Isolated test: no live databases or repository backup files are touched.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { openSealedSnapshot } from '../backup-seal.mjs';

const script = resolve('scripts/backup-local.mjs');
const dir = mkdtempSync(join(tmpdir(), 'bravo-backup-test-'));
try {
  assert.equal(spawnSync('git', ['init', '-q'], { cwd: dir }).status, 0);
  writeFileSync(join(dir, 'data.txt'), 'test');
  writeFileSync(join(dir, '.gitignore'), 'storage/\n');
  const fake = join(dir, 'fake-dump');
  writeFileSync(fake, '#!/bin/sh\n[ -z "$BRAVO_BACKUP_KEY_HEX$BACKUP_COMPANY_DATABASE_URL$BACKUP_CENTRAL_DATABASE_URL" ] || exit 42\nprintf "%s|%s|%s" "$PGHOST" "$PGPORT" "$PGDATABASE" > "$6"\n');
  chmodSync(fake, 0o700);
  const env = { ...process.env, PG_DUMP_BIN: fake,
    BACKUP_COMPANY_DATABASE_URL: 'postgresql://test:s3cur3_test_pass@localhost:55433/company?host=%2Ftmp',
    BACKUP_CENTRAL_DATABASE_URL: 'postgresql://test:s3cur3_test_pass@localhost:55433/central?host=%2Ftmp' };
  const run = (overrides = {}) => spawnSync(process.execPath, [script], { cwd: dir, env: { ...env, ...overrides }, encoding: 'utf8' });
  const ok = run(); assert.equal(ok.status, 0, ok.stderr);
  const backups = join(dir, 'storage', 'backups');
  const snapshot = join(backups, readdirSync(backups)[0]);
  assert.equal(readFileSync(join(snapshot, 'company.sql'), 'utf8'), '/tmp|55433|company');
  assert.equal(readFileSync(join(snapshot, 'central.sql'), 'utf8'), '/tmp|55433|central');
  assert.ok(!readFileSync(join(snapshot, 'manifest.json'), 'utf8').includes('s3cur3_test_pass'));
  const invalidKey = run({ BRAVO_BACKUP_ENCRYPT: '1', BRAVO_BACKUP_KEY_HEX: 'bad' });
  assert.notEqual(invalidKey.status, 0); assert.equal(readdirSync(backups).length, 1);
  const key = 'ab'.repeat(32);
  const encrypted = run({ BRAVO_BACKUP_ENCRYPT: '1', BRAVO_BACKUP_KEY_HEX: key });
  assert.equal(encrypted.status, 0, encrypted.stderr); assert(!encrypted.stdout.includes(key));
  const sealedName = readdirSync(backups).find(name => name.endsWith('.sealed'));
  assert.ok(sealedName);
  const archive = join(dir, 'opened.tar.gz');
  await openSealedSnapshot(join(backups, sealedName), archive, Buffer.from(key, 'hex'));
  const extracted = spawnSync('tar', ['-xOzf', archive, 'company.sql'], { encoding: 'utf8' });
  assert.equal(extracted.status, 0); assert.equal(extracted.stdout, '/tmp|55433|company');
  assert.ok(readdirSync(backups).includes(sealedName.slice(0, -7)), 'plaintext snapshot must remain');
  const bin = join(dir, 'bin'); mkdirSync(bin);
  const realTar = spawnSync('which', ['tar'], { encoding: 'utf8' }).stdout.trim();
  assert.ok(realTar.startsWith('/'));
  const wrapper = join(bin, 'tar');
  writeFileSync(wrapper, `#!/bin/sh\n[ "$1" = '-czf' ] && exit 42\nexec '${realTar}' "$@"\n`); chmodSync(wrapper, 0o700);
  const before = new Set(readdirSync(backups));
  const sealFailure = run({ BRAVO_BACKUP_ENCRYPT: '1', BRAVO_BACKUP_KEY_HEX: key, PATH: `${bin}:${process.env.PATH}` });
  assert.notEqual(sealFailure.status, 0); assert.match(sealFailure.stderr, /plaintext snapshot remains/);
  const newItems = readdirSync(backups).filter(name => !before.has(name));
  assert.equal(newItems.length, 1); assert.ok(!newItems[0].endsWith('.sealed'));
  assert.equal(spawnSync(process.execPath, [resolve('scripts/verify-local-backup.mjs'), join(backups,newItems[0])]).status, 0);
  const same = run({ BACKUP_CENTRAL_DATABASE_URL: 'postgresql://another:s3cur3_test_pass@localhost:55433/company?host=%2Ftmp' });
  assert.notEqual(same.status, 0); assert.match(same.stderr, /distinct/);
  for (const query of ['?host=relative', '?host=%2Ftmp&host=%2Fother', '?unsupported=yes']) {
    const invalid = run({ BACKUP_CENTRAL_DATABASE_URL: `postgresql://test:s3cur3_test_pass@localhost:55433/central${query}` });
    assert.notEqual(invalid.status, 0); assert.ok(!invalid.stderr.includes('s3cur3_test_pass'));
  }
  const failure = run({ PG_DUMP_BIN: '/nonexistent/pg_dump' });
  assert.notEqual(failure.status, 0);
  assert.ok(readdirSync(backups).some((name) => { try { return readFileSync(join(backups, name, 'INCOMPLETE'), 'utf8').includes('failed'); } catch { return false; } }));
  console.log('Local backup URL and failure tests passed');
} finally { rmSync(dir, { recursive: true, force: true }); }
