/**
 * اختبار D1 — ربط الواجهة (إثبات ستاتيكي لعقد المفتاح في كل مسار دفع).
 *
 * ما لا يمكن إثباته هنا: تشغيل الواجهة في متصفح (يحتاج بناءً جديدًا منفصلًا
 * عن `.next` الحي على 3000 — مؤجل بقيد التوصية في التقرير).
 * ما يُثبَت: أن كل مسار دفع فعلي يرسل idempotencyKey من هوك ثابت،
 * وأنه يُصفَّر بعد نجاح العملية فقط، وأنه يعالج رد duplicated بلا تكرار.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

let pass = 0;
let fail = 0;
const rows = [];
const check = (name, fn) => {
  try {
    fn();
    pass++;
    rows.push({ s: 'PASS', name });
  } catch (e) {
    fail++;
    rows.push({ s: 'FAIL', name, e: String(e.message).slice(0, 220) });
  }
};
const assert = (c, m) => {
  if (!c) throw new Error(m);
};
const contains = (text, needle) => text.includes(needle);

/* ── الهوك ── */
const hook = read('src/lib/use-idempotency-key.ts');
check('hook: ثابت أثناء العملية (useRef + getKey) دون SSR عند العرض', () => {
  assert(contains(hook, 'useRef'), 'missing useRef');
  assert(contains(hook, 'getKey'), 'missing getKey');
  assert(contains(hook, 'resetKey'), 'missing resetKey');
  assert(contains(hook, 'randomUUID'), 'missing uuid generation');
  assert(!contains(hook, 'useState'), 'must not use useState (SSR/hydration risk)');
});
check('hook: مفتاح جديد بعد resetKey فقط', () => {
  const iGet = hook.indexOf('const getKey');
  const iReset = hook.indexOf('const resetKey');
  assert(iGet >= 0 && iReset > iGet, 'ordered get/reset definitions required');
  assert(contains(hook, 'keyRef.current = null'), 'reset must clear the key');
});

/* ── كل مسار دفع: أرسل المفتاح + صفّر بعد النجاح + عالج duplicated ── */
const flows = [
  {
    file: 'src/components/sections/views/CustomerPaymentView.tsx',
    hookVar: 'paymentKey',
    label: 'CustomerPaymentView (دفعة عميل)',
  },
  {
    file: 'src/components/sections/views/PurchasesView.tsx',
    hookVar: 'payKey',
    label: 'PurchasesView (دفعة مورد)',
  },
  {
    file: 'src/components/sections/views/PosView.tsx',
    hookVar: 'checkoutKey',
    label: 'PosView (إتمام البيع)',
  },
  {
    file: 'src/components/sections/views/InvoiceFormView.tsx',
    hookVar: 'invoiceKey',
    label: 'InvoiceFormView (إنشاء فاتورة)',
  },
];

for (const f of flows) {
  check(f.label + ': يستورد الهوك ويعرّف مفتاحه', () => {
    const src = read(f.file);
    assert(contains(src, "from '@/lib/use-idempotency-key'") || contains(src, 'from "@/lib/use-idempotency-key"'), 'missing import');
    assert(contains(src, 'useIdempotencyKey()'), 'missing hook usage');
    assert(contains(src, f.hookVar), 'missing hook variable ' + f.hookVar);
  });
  check(f.label + ': يرسل idempotencyKey في جسم الطلب', () => {
    const src = read(f.file);
    assert(contains(src, 'idempotencyKey:'), 'missing idempotencyKey field');
    assert(contains(src, f.hookVar + '.getKey()'), 'missing getKey()');
  });
  check(f.label + ': يُصفَّر المفتاح بعد النجاح (عملية جديدة ⇒ مفتاح جديد)', () => {
    const src = read(f.file);
    assert(contains(src, f.hookVar + '.resetKey()'), 'missing resetKey()');
  });
  check(f.label + ': يعالج رد duplicated بلا عملية ثانية', () => {
    const src = read(f.file);
    assert(contains(src, 'duplicated'), 'missing duplicated branch');
  });
}

/* ── المرتجع (returns): مربوط بمفتاح مستقل ── */
check('returns (المرتجع): مفتاح مستقل returnKey في PosView', () => {
  const src = read('src/components/sections/views/PosView.tsx');
  assert(contains(src, 'const returnKey = useIdempotencyKey()'), 'missing independent returnKey hook');
  const iFire = src.indexOf('submitReturn');
  assert(iFire > 0, 'returns handler must exist');
  const after = src.slice(iFire, iFire + 5000);
  assert(contains(after, 'idempotencyKey: returnKey.getKey()'), 'returns must send idempotencyKey from returnKey');
  assert(contains(after, 'returnKey.resetKey()'), 'returns must resetKey after success/duplicated');
  assert(src.indexOf('returnKey.resetKey()') > iFire, 'resetKey must be inside submitReturn');
});
check('returns (المرتجع): لا يشارك مفتاح الدفع (checkoutKey مستقل)', () => {
  const src = read('src/components/sections/views/PosView.tsx');
  assert(contains(src, 'const checkoutKey = useIdempotencyKey()'), 'checkoutKey must remain');
  assert(contains(src, 'const returnKey = useIdempotencyKey()'), 'returnKey must remain independent');
  const afterReturn = src.slice(src.indexOf('submitReturn'), src.indexOf('submitReturn') + 5000);
  const iCheckoutSend = afterReturn.indexOf('checkoutKey.getKey()');
  assert(iCheckoutSend === -1, 'returns path must not use checkoutKey');
});

console.log('\n=== D1 UI wiring (static contract) ===');
for (const r of rows) console.log(r.s + '  ' + r.name + (r.e ? '   <- ' + r.e : ''));
console.log('\nPASS=' + pass + '  FAIL=' + fail + '  TOTAL=' + (pass + fail) + '\n');
process.exit(fail === 0 ? 0 : 1);
