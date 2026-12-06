import { mkdtempSync, writeFileSync, rmSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const SB = mkdtempSync(join(tmpdir(), 'bravo-integrity-'));
process.env.BRAVO_BACKUP_ROOT = SB;

// Re-import backup-core with the sandbox env in place
const m = await import('./backup-core.mjs');
m.ensureLayout();

// 1) Round-trip
const orig = join(SB, 'orig.txt');
writeFileSync(orig, 'BRAVO integrity test — محتوى يُفحص بصمته قبل الاستعادة\n');
const r = m.putBlob(orig);
console.log('putBlob:', JSON.stringify(r));
const restored = m.readBlob(r.sha);
const same = restored && Buffer.compare(restored, readFileSync(orig)) === 0;
console.log(same ? 'PASS round-trip equals' : 'FAIL round-trip mismatch');

// 2) Corrupted blob -> null
const blobPath = m.sha256ToBlobPath(r.sha);
const buf = readFileSync(blobPath);
buf[10] = buf[10] ^ 0xff;
// Write compressed bytes back (keeping brotli integrity is broken intentionally)
writeFileSync(blobPath, buf);
const corrupted = m.readBlob(r.sha);
console.log(corrupted === null ? 'PASS corrupt blob rejected' : 'FAIL corrupt blob accepted: ' + (corrupted && corrupted.length));

// 3) Wrong sha -> null
console.log(m.readBlob('f'.repeat(64)) === null ? 'PASS wrong sha rejected' : 'FAIL wrong sha');

// 4) verifyBlob catches corrupted blob
const ok4 = m.verifyBlob(r.sha);
console.log(ok4 === false ? 'PASS verifyBlob catches corruption' : 'FAIL verifyBlob blind');

rmSync(SB, { recursive: true, force: true });
