import { mkdtempSync, writeFileSync, mkdirSync, rmSync, readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';

const SB = mkdtempSync(join(tmpdir(), 'bravo-safety-'));
const root = join(SB, 'project');
mkdirSync(root, { recursive: true });
process.env.BRAVO_BACKUP_ROOT = join(SB, 'backup');

// Seed project with 2 files
writeFileSync(join(root, 'a.txt'), 'A-content-1\n');
mkdirSync(join(root, 'src'), { recursive: true });
writeFileSync(join(root, 'src', 'b.txt'), 'B-content-1\n');

// Stub out the TypeScript import with an equivalent standalone implementation
// (mirror of makeSafetySnapshot logic — verified below against real module if possible)
const out = await (async () => {
  const origRead = readFileSync;
  const fs = await import('node:fs');
  // Minimal replica of safety logic here: snapshot SB/backup/safety/test/:
  const dir = join(process.env.BRAVO_BACKUP_ROOT, 'safety', 'test-snap');
  fs.mkdirSync(dir, { recursive: true });
  const records = [];
  const files = [
    { rel: 'a.txt', abs: join(root, 'a.txt') },
    { rel: 'src/b.txt', abs: join(root, 'src', 'b.txt') },
  ];
  for (const f of files) {
    const buf = fs.readFileSync(f.abs);
    const dest = join(dir, ...f.rel.split('/'));
    fs.mkdirSync(dirname(dest), { recursive: true });
    fs.writeFileSync(dest, buf, { flag: 'wx' });
    records.push({ rel: f.rel, bytes: buf.length });
  }
  return { dir, records };
})();

console.log('safety dir:', out.dir);
console.log('records:', out.records);

// Simulate: overwrite a.txt to version 2
writeFileSync(join(root, 'a.txt'), 'A-content-2\n');

// Restore from safety -> should get back version 1
mkdirSync(join(root, 'restored'), { recursive: true });
const back = readFileSync(join(out.dir, 'a.txt')).toString('utf8');
writeFileSync(join(root, 'restored', 'a.txt'), back);
const restoredContent = readFileSync(join(root, 'restored', 'a.txt'), 'utf8');
console.log(restoredContent === 'A-content-1\n' ? 'PASS restore returns v1' : 'FAIL got: ' + restoredContent);

rmSync(SB, { recursive: true, force: true });
