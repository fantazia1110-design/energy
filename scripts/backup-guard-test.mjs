import { sep } from 'node:path';
import { resolveContained, isAbsoluteOrUNC, isValidSha256, validateManifest, verifyFileSha256 } from './backup-guard.mjs';

const ROOT = process.cwd();
console.log('root =', ROOT);

const cases = [
  ['valid-nested', 'src/app/page.tsx', true],
  ['valid-with-dots-inside', 'src/./app/page.tsx', true],
  ['parent-escape', '../evil.txt', false],
  ['double-parent-escape', 'src/../../evil.txt', false],
  ['absolute-win', 'C:\\\\Windows\\\\System32\\\\x.dll', false],
  ['absolute-posix', '/etc/passwd', false],
  ['drive-only', 'D:/evil.txt', false],
  ['unc', '\\\\server\\\\share\\\\x.txt', false],
  ['unc2', '//server/share/x.txt', false],
  ['nul', 'src/\x00ss/evil.txt', false],
  ['control', 'src/\t\nevil.txt', false],
  ['triple-slash', 'src///app/page.tsx', true],
  ['backslashes', 'src\\app\\page.tsx', true],
  ['empty', '', false],
  ['only-slashes', '////', false],
  ['dot-dot-only', '..', false],
  ['mixed', 'a\\b\\..\\..\\evil.txt', false],
  ['deep-escape', 'src/app/../../../evil.txt', false],
  ['trailing-dot-slash-ok', 'src/app/./page.tsx', true],
  ['utf8-units', 'src/components/შრ帛細/البَعد.tsx', true],
];

let pass = 0, fail = 0;
for (const [name, input, expectContained] of cases) {
  const r = resolveContained(ROOT, input);
  const ok = !!r === expectContained;
  console.log(ok ? 'PASS' : 'FAIL', '-', name, '->', r ? r.abs : 'REJECTED');
  if (ok) pass++; else fail++;
}

console.log('UNC tests…');
console.log(isAbsoluteOrUNC('\\\\server\\share\\x') === true ? 'PASS' : 'FAIL', '- UNC detection');
console.log(isAbsoluteOrUNC('C:\\x') === true ? 'PASS' : 'FAIL', '- drive letter detection');
console.log(isAbsoluteOrUNC('/x') === true ? 'PASS' : 'FAIL', '- absolute posix detection');
console.log(isAbsoluteOrUNC('src/x') === false ? 'PASS' : 'FAIL', '- relative allowed');

console.log('sha256…');
console.log(isValidSha256('7d81ebefe97341d38918af9bafe9f6d7d9b2c4fd281df0e2ec8a8bd6ce76e857') ? 'PASS' : 'FAIL', '- valid sha');
console.log(!isValidSha256('7d81ebefe97341d38918af9bafe9f6d7d9b2c4fd281df0e2ec8a8bd6ce76e85') ? 'PASS' : 'FAIL', '- short sha rejected');
console.log(!isValidSha256('../../../../../../../etc/passwd1' + '0'.repeat(24)) ? 'PASS' : 'FAIL', '- injection rejected');

console.log('manifests…');
const bad1 = validateManifest({ id: 'snap', files: [{ path: '../evil.txt', sha256: 'a'.repeat(64), bytes: 5 }] }, ROOT);
console.log(!bad1.ok ? 'PASS' : 'FAIL', '- traversal manifest rejected', bad1.error);
const bad2 = validateManifest({ id: 'snap', files: [{ path: 'src/x.ts', sha256: 'g'.repeat(64), bytes: 5 }] }, ROOT);
console.log(!bad2.ok ? 'PASS' : 'FAIL', '- bad sha rejected', bad2.error);
const ok3 = validateManifest({ id: 'snap', files: [{ path: 'src/x.ts', sha256: 'a'.repeat(64), bytes: 5 }] }, ROOT);
console.log(ok3.ok ? 'PASS' : 'FAIL', '- valid manifest accepted');

process.exit(fail === 0 ? 0 : 1);
