#!/usr/bin/env node
// Read-only integrity check. Never restores or extracts snapshot contents.
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, lstatSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const names = ['company.sql', 'central.sql', 'project-files.tar.gz'];
async function verify(dir) {
  const root = resolve(dir);
  if (!lstatSync(root).isDirectory() || lstatSync(root).isSymbolicLink()) throw new Error('Snapshot must be a directory, not a symlink');
  if (existsSync(join(root, 'INCOMPLETE'))) throw new Error('Snapshot is marked INCOMPLETE');
  function regular(name) {
    const path = join(root, name);
    const stat = lstatSync(path);
    if (!stat.isFile() || stat.isSymbolicLink()) throw new Error(`Not a regular file: ${name}`);
    return path;
  }
  const manifest = JSON.parse(readFileSync(regular('manifest.json'), 'utf8'));
  if (!manifest || !manifest.files || typeof manifest.files !== 'object' || Array.isArray(manifest.files) ||
      Object.keys(manifest.files).sort().join('\0') !== [...names].sort().join('\0')) throw new Error('Invalid manifest files');
  for (const name of names) {
    if (!/^[a-f0-9]{64}$/.test(manifest.files[name])) throw new Error(`Invalid hash: ${name}`);
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(regular(name))) hash.update(chunk);
    if (hash.digest('hex') !== manifest.files[name]) throw new Error(`Checksum mismatch: ${name}`);
  }
  // Listing checks the gzip/tar structure without extracting untrusted paths or links.
  const tar = spawnSync('tar', ['-tzf', regular('project-files.tar.gz')], { stdio: 'ignore' });
  if (tar.error || tar.status !== 0) throw new Error('Invalid project archive or tar unavailable');
}
if (process.argv.length !== 3) {
  console.error('Usage: node scripts/verify-local-backup.mjs SNAPSHOT_DIRECTORY');
  process.exitCode = 1;
} else {
  try {
    await verify(process.argv[2]);
    console.log('Snapshot checksums and archive structure verified. Database restoration was not tested.');
  } catch (error) {
    console.error(`Snapshot verification failed: ${error.message}`);
    process.exitCode = 1;
  }
}
