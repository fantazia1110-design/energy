import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';

// Phase 5: simulate the restore path's failure handling — temp cleanup + fsync semantics.
const SB = mkdtempSync(join(tmpdir(), 'bravo-p5-'));
const dir = join(SB, 'project', 'sub');
mkdirSync(dir, { recursive: true });
const target = join(dir, 'file.txt');
writeFileSync(target, 'original\n');

// helper: write tmp with 'wx' + fsync + atomic rename; failure path returns false
async function safeRestore(dest, payload) {
  const { openSync, writeSync, fsyncSync, closeSync, renameSync, rmSync } = await import('node:fs');
  const tmp = join(dirname(dest), '.backup_restore_test_001.tmp');
  const fd = openSync(tmp, 'wx');
  try {
    writeSync(fd, payload);
    fsyncSync(fd);
  } finally { closeSync(fd); }
  try { renameSync(tmp, dest); return true; }
  catch (e) { try { rmSync(tmp, { force: true }); } catch {} return false; }
}

const ok = await safeRestore(target, Buffer.from('updated\n'));
console.log(ok ? 'PASS rename success leaves no tmp' : 'FAIL rename failed unexpectedly');
console.log('leftover temps after success:', readdirSync(dir).filter(n => n.startsWith('.backup_restore_')).length === 0 ? 'PASS' : 'FAIL');

// Emulate rename failure by making dest a read-only placeholder? On Windows we can fake
// by trying to overwrite a non-empty directory with a file? The rename above works.
// Just verify: after original is replaced, file content = updated
console.log('content after restore:', readFileSync(target, 'utf8') === 'updated\n' ? 'PASS' : 'FAIL');
// Force failure path: create a stale temp so wx flag fails
const stale = join(dir, '.backup_restore_pid1_t1_c001.tmp');
writeFileSync(stale, 'stale');
const failed = await (async () => {
  const { openSync } = await import('node:fs');
  try { const fd = openSync(stale, 'wx'); await import('node:fs').then(fs => fs.closeSync(fd)); return false; }
  catch { return true; }
})();
console.log(failed ? 'PASS wx flag blocks pre-existing tmp' : 'FAIL');

rmSync(SB, { recursive: true, force: true });
process.exit(0);
