import { mkdtempSync, writeFileSync, readFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { resolveContained, validateManifest, isValidSha256 } from './backup-guard.mjs';

const SB = mkdtempSync(join(tmpdir(), 'bravo-e2e-'));
console.log('sandbox root:', SB);

// Seed a mini project
writeFileSync(join(SB, 'legit.ts'), 'export const x = 1;\n');
mkdirSync(join(SB, 'src', 'nested'), { recursive: true });
writeFileSync(join(SB, 'src', 'nested', 'ok.ts'), 'export const y = 2;\n');
console.log('seeded');

// 1) Valid manifest passes and paths resolve
const goodManifest = {
  id: 'snap-1',
  createdAt: new Date().toISOString(),
  files: [
    { path: 'legit.ts', sha256: 'a'.repeat(64), bytes: 20, mtimeMs: 1 },
    { path: 'src/nested/ok.ts', sha256: 'b'.repeat(64), bytes: 21, mtimeMs: 1 },
  ],
};
const okRes = validateManifest(goodManifest, SB);
console.log(okRes.ok ? 'PASS good manifest accepted' : 'FAIL: ' + okRes.error);

// 2) Traversal manifest rejected
const evilManifest = {
  id: 'snap-2',
  files: [{ path: '../../evil.txt', sha256: 'c'.repeat(64), bytes: 1, mtimeMs: 1 }],
};
const badRes = validateManifest(evilManifest, SB);
console.log(!badRes.ok ? 'PASS traversal manifest rejected' : 'FAIL: ' + JSON.stringify(badRes));

// 3) Absolute path rejected
const absManifest = {
  id: 'snap-3',
  files: [{ path: 'C:\\\\Windows\\\\system.ini', sha256: 'd'.repeat(64), bytes: 10, mtimeMs: 1 }],
};
const absRes = validateManifest(absManifest, SB);
console.log(!absRes.ok ? 'PASS absolute manifest rejected' : 'FAIL: ' + JSON.stringify(absRes));

// 4) Bad sha rejected
const badShaManifest = {
  id: 'snap-4',
  files: [{ path: 'ok.txt', sha256: 'NOT-A-SHA', bytes: 1, mtimeMs: 1 }],
};
const badShaRes = validateManifest(badShaManifest, SB);
console.log(!badShaRes.ok ? 'PASS bad sha rejected' : 'FAIL: ' + JSON.stringify(badShaRes));

// 5) Duplicate path rejected
const dupManifest = {
  id: 'snap-5',
  files: [
    { path: 'a.ts', sha256: 'e'.repeat(64), bytes: 1, mtimeMs: 1 },
    { path: './a.ts', sha256: 'e'.repeat(64), bytes: 1, mtimeMs: 1 },
  ],
};
const dupRes = validateManifest(dupManifest, SB);
console.log(!dupRes.ok ? 'PASS duplicate paths rejected (combined)' : 'FAIL: same-rel duplicates may slip through');

console.log('cleanup: ' + SB);
rmSync(SB, { recursive: true, force: true });
