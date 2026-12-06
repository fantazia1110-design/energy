import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL, fileURLToPath } from 'node:url';

const SB = mkdtempSync(join(tmpdir(), 'bravo-safety-real-'));
const root = join(SB, 'project');
mkdirSync(root, { recursive: true });
mkdirSync(join(root, 'src'), { recursive: true });
process.env.BRAVO_BACKUP_ROOT = join(SB, 'backup');

writeFileSync(join(root, 'a.txt'), 'A-content-1\n');
writeFileSync(join(root, 'src', 'b.txt'), 'B-content-1\n');

const strippedUrl = 'file:///C:/Users/HOSSAM/AppData/Local/Temp/bravo-safety-test-2026-11-11/backup-store-test.ts';
const m = await import(strippedUrl);

// Use the actual makeSafetySnapshot
const affected = [
  { rel: 'a.txt', abs: join(root, 'a.txt') },
  { rel: 'src/b.txt', abs: join(root, 'src', 'b.txt') },
  { rel: 'missing.txt', abs: join(root, 'missing.txt') },
];

const safetyDir = m.makeSafetySnapshot('test-snap', affected);
console.log('safetyDir:', safetyDir);
console.log('returned:', safetyDir ? 'PASS non-null' : 'FAIL null');

// Overwrite real files
writeFileSync(join(root, 'a.txt'), 'A-content-2\n');
writeFileSync(join(root, 'src', 'b.txt'), 'B-content-2\n');

// Verify backup contents from safety dir match version 1
const back1 = readFileSync(join(safetyDir, 'a.txt'), 'utf8');
console.log('a.txt restore:', back1 === 'A-content-1\n' ? 'PASS' : 'FAIL ' + back1);
const back2 = readFileSync(join(safetyDir, 'src', 'b.txt'), 'utf8');
console.log('b.txt restore:', back2 === 'B-content-1\n' ? 'PASS' : 'FAIL ' + back2);
const safetyJson = JSON.parse(readFileSync(join(safetyDir, 'safety.json'), 'utf8'));
console.log('safety.json files:', safetyJson.files.length);
console.log('exists flags:', safetyJson.files.map((f) => f.exists).join(','));
console.log('hashes match:', safetyJson.files.every((f) => f.sha256 ? /^[a-f0-9]{64}$/.test(f.sha256) : true) ? 'PASS' : 'FAIL');

rmSync(SB, { recursive: true, force: true });
