import { execSync } from 'child_process';
import { watch } from 'fs';
import { join } from 'path';

const ROOT = process.cwd();
const WATCH_DIRS = ['src', 'scripts', 'package.json', 'tailwind.config.ts', 'next.config.ts', 'drizzle.config.ts', 'kilo.json', 'AGENTS.md'];
const DEBOUNCE_MS = 2000;

let timer = null;
let lastCommit = 0;

function run(cmd, opts = {}) {
  try {
    return execSync(cmd, { cwd: ROOT, stdio: 'pipe', encoding: 'utf8', ...opts }).trim();
  } catch (e) {
    return '';
  }
}

function hasChanges() {
  const status = run('git status --porcelain');
  return status.length > 0;
}

function ensureGitIdentity() {
  const name = run('git config user.name');
  const email = run('git config user.email');
  if (!name) run('git config user.name "BRAVO Auto"');
  if (!email) run('git config user.email "bravo-auto@local"');
}

function commit() {
  ensureGitIdentity();
  if (!hasChanges()) return;
  run('git add -A');
  const now = new Date().toLocaleString('ar-EG', { timeZone: 'Africa/Cairo' });
  const msg = 'Auto-save: تحديث تلقائي — ' + now;
  run('git commit -m "' + msg + '"');
  lastCommit = Date.now();
  console.log('[' + new Date().toLocaleTimeString('ar-EG') + '] تم الكوميت التلقائي: ' + msg);
}

function scheduleCommit() {
  if (timer) clearTimeout(timer);
  timer = setTimeout(function () {
    commit();
    timer = null;
  }, DEBOUNCE_MS);
}

function startWatcher() {
  console.log('مراقب التلقائي يعمل — مراقبة src/ وملفات الإعداد للكوميت التلقائي...');
  WATCH_DIRS.forEach(function (dir) {
    const full = join(ROOT, dir);
    try {
      watch(full, { recursive: true }, function (eventType, filename) {
        if (!filename) return;
        const name = String(filename);
        if (name.includes('.next') || name.includes('node_modules') || name.includes('.git')) return;
        if (timer) clearTimeout(timer);
        if (Date.now() - lastCommit < 1000) return;
        console.log('[' + new Date().toLocaleTimeString('ar-EG') + '] تغيير تم اكتشافه: ' + name);
        scheduleCommit();
      });
    } catch (e) {
      console.log('لا يمكن مراقبة ' + dir + ': ' + e.message);
    }
  });
}

commit();
startWatcher();

process.on('SIGINT', function () {
  console.log('\nإيقاف المراقب التلقائي...');
  if (timer) clearTimeout(timer);
  process.exit(0);
});
