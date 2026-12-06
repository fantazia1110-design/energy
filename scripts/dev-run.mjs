/**
 * مُشغّل التطوير — نقطة واحدة بتضمن إن كل حاجة جاهزة قبل Next:
 *   1. القاعدة شغّالة (ويتعشّى لو مكسورة)
 *   2. حارس القاعدة شغّال في الخلفية (بيعيد تشغيلها لو وقعت)
 *   3. next dev في الـ foreground
 *
 *   node scripts/dev-run.cjs [--port 3000] [أي args تانية]
 *
 * عشان كده `npm run dev` بقى شغّال لوحده من غير ما تفتح طرفية تانية.
 */
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'path';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';

function run(script, args) {
  return new Promise((resolve, reject) => {
    const p = spawn(process.execPath, [path.join(HERE, script), ...args], { stdio: 'inherit' });
    p.on('close', (c) => resolve(c));
    p.on('error', reject);
  });
}

/* حارس واحد بس — لو شغّال خلاص متحاولش تاني */
function startWatchdog() {
  const p = spawn(process.execPath, [path.join(HERE, 'db-watch.cjs')], {
    stdio: 'ignore',
    detached: true,
    windowsHide: true,
  });
  p.unref();
}

/* تسخين routes الأقسام في الخلفية بعد ما السيرفر يجوز يرد —
   يخفي أول ترجمة عند التنقل بين الأقسام. --no-warmup يطيّره */
function startWarmup(port) {
  const p = spawn(process.execPath, [path.join(HERE, 'dev-warmup.mjs'), '--port', String(port)], {
    stdio: 'ignore',
    detached: true,
    windowsHide: true,
  });
  p.unref();
}

const rawArgs = process.argv.slice(2);

/* نستخرج --port و --no-warmup ومرة مبنعرضهمش على next dev */
let port = 3000;
let warmup = true;
const nextArgs = [];
for (let i = 0; i < rawArgs.length; i++) {
  const a = rawArgs[i];
  if (a === '--port' && rawArgs[i + 1] && !rawArgs[i + 1].startsWith('--')) {
    port = Number(rawArgs[++i]);
  } else if (a === '--no-warmup') {
    warmup = false;
  } else {
    nextArgs.push(a);
  }
}

const rc = await run('dev-db.cjs', ['start']);
if (rc !== 0) {
  console.error('[dev-run] database failed to start — aborting.');
  process.exit(rc);
}

startWatchdog();

const child = spawn(npmCmd, ['run', 'dev:next', '--', ...nextArgs], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});
if (warmup) startWarmup(port);
child.on('close', (c) => process.exit(c ?? 0));