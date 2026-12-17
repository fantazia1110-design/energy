#!/usr/bin/env node
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, symlinkSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
const script = resolve('scripts/verify-local-backup.mjs');
const dir = mkdtempSync(join(tmpdir(), 'bravo-verify-'));
try {
  writeFileSync(join(dir, 'company.sql'), 'company');
  writeFileSync(join(dir, 'central.sql'), 'central');
  assert.equal(spawnSync('tar', ['-czf', join(dir, 'project-files.tar.gz'), '-C', dir, 'company.sql']).status, 0);
  const names = ['company.sql', 'central.sql', 'project-files.tar.gz'];
  const manifest = () => writeFileSync(join(dir, 'manifest.json'), JSON.stringify({ files: Object.fromEntries(names.map(n => [n, createHash('sha256').update(readFileSync(join(dir, n))).digest('hex')])) }));
  const run = () => spawnSync(process.execPath, [script, dir], { encoding: 'utf8' });
  manifest(); assert.equal(run().status, 0);
  writeFileSync(join(dir, 'company.sql'), 'modified'); assert.notEqual(run().status, 0);
  manifest(); writeFileSync(join(dir, 'INCOMPLETE'), 'failed'); assert.notEqual(run().status, 0);
  unlinkSync(join(dir, 'INCOMPLETE'));
  writeFileSync(join(dir, 'project-files.tar.gz'), 'not a tar'); manifest(); assert.notEqual(run().status, 0);
  unlinkSync(join(dir, 'company.sql')); symlinkSync(join(dir, 'central.sql'), join(dir, 'company.sql'));
  manifest(); assert.notEqual(run().status, 0);
  console.log('Snapshot verification tests passed');
} finally { rmSync(dir, { recursive: true, force: true }); }
