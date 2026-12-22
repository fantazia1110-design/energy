/**
 * إعدادات: عملات/وحدات — اختبارات العيوب الخمسة:
 * 1) إعادة معايرة أسعار العملات عند تغيير الأساسية (ذهابًا وعودة).
 * 2) عملة افتراضية محذوفة لا ترجع عند التحميل، ووحدات محذوفة كلها لا ترجع.
 * 3) تعيين وحدة أساسية جديدة/منقولة بمعاملها مقابل الأساسية الحالية.
 * 4) منع الحفظ قبل التحميل في الشاشات الثلاث (فحص ثابت للحرّاس).
 * 5) فشل المزامنة (حتى الجزئي failed[]) لا يمر صامتًا.
 * Run: node scripts/tests/settings-currency-unit-test.mjs
 */
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL } from 'node:url';

const SRC = path.join(process.cwd(), 'src', 'lib');
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'bravo-settings-'));
for (const f of ['currency-code.ts', 'number-format.ts', 'currencies.ts', 'measurement-units.ts']) {
  const code = fs.readFileSync(path.join(SRC, f), 'utf8');
  const js = ts
    .transpileModule(code, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    })
    .outputText.replace(/(from\s+['"])(\.[^'"]*?)(['"])/g, (m, a, spec, b) => a + spec + '.js' + b)
    .replace(/(from\s+['"])@\/lib\/([^'"]+)(['"])/g, (m, a, spec, b) => a + './' + spec + '.js' + b);
  fs.writeFileSync(path.join(OUT, f.replace(/\.ts$/, '.js')), js, 'utf8');
}
fs.writeFileSync(path.join(OUT, 'settings-sync.js'), 'export function pushLocalSetting() {}\n', 'utf8');
fs.writeFileSync(path.join(OUT, 'client-csrf.js'), 'export async function getCsrfToken() { return "csrf"; }\n', 'utf8');

/* بيئة متصفح وهمية */
const store = new Map();
globalThis.window = {
  localStorage: {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  },
  dispatchEvent: () => true,
};
globalThis.localStorage = globalThis.window.localStorage;
globalThis.Event = class Event { constructor(type) { this.type = type; } };
let fetchReply = { ok: true, json: async () => ({ success: true, data: [] }) };
globalThis.fetch = async () => fetchReply;

let pass = 0;
let fail = 0;
const check = (name, cond, extra = '') => {
  if (cond) { pass += 1; console.log('  ok', name); }
  else { fail += 1; console.log('  FAIL', name, extra); }
};
const near = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps * Math.max(1, Math.abs(b));

const CUR = await import(pathToFileURL(path.join(OUT, 'currencies.js')).href);
const UNITS = await import(pathToFileURL(path.join(OUT, 'measurement-units.js')).href);

/* 2) حذف عملة افتراضية لا يرجع */
store.clear();
const withoutUsd = CUR.DEFAULT_CURRENCIES.filter((c) => c.code !== 'USD');
CUR.saveCurrencies(withoutUsd);
check('deleted default USD stays deleted', !CUR.refresh().some((c) => c.code === 'USD'));
check('stored list respected as-is', CUR.refresh().length === withoutUsd.length);
store.clear();
check('no stored list seeds defaults', CUR.refresh().length === CUR.DEFAULT_CURRENCIES.length);

/* 1) إعادة المعايرة EGP -> SAR -> EGP */
CUR.saveCurrencies(CUR.DEFAULT_CURRENCIES.map((c) => ({ ...c })));
CUR.setProgramCurrencyCode('EGP');
const sar = CUR.setBaseCurrency('SAR');
const egpAfter = sar.find((c) => c.code === 'EGP');
const usdAfter = sar.find((c) => c.code === 'USD');
check('SAR becomes base rate 1', sar.find((c) => c.code === 'SAR').rate === '1');
check('EGP recalibrated 1/13.8114', near(Number(egpAfter.rate), 1 / 13.8114), egpAfter.rate);
check('USD recalibrated 51.8269/13.8114', near(Number(usdAfter.rate), 51.8269 / 13.8114), usdAfter.rate);
check('convert 138.114 EGP = 10 SAR', near(CUR.convertCurrency(138.114, 'EGP', 'SAR'), 10, 1e-6));
check('convert same currency validates amount', (() => { try { CUR.convertCurrency('x', 'EGP', 'EGP'); return false; } catch { return true; } })());
const back = CUR.setBaseCurrency('EGP');
check('back to EGP restores USD rate', near(Number(back.find((c) => c.code === 'USD').rate), 51.8269, 1e-9));
check('back to EGP restores SAR rate', near(Number(back.find((c) => c.code === 'SAR').rate), 13.8114, 1e-9));

/* 5) فشل مزامنة العملات الجزئي والكلي */
fetchReply = { ok: true, json: async () => ({ success: true, failed: [{ code: 'USD', error: 'x' }] }) };
check('currency partial sync failure reported', (await CUR.syncCurrenciesToDb(back)) === false);
fetchReply = { ok: false, json: async () => ({ success: false }) };
check('currency sync HTTP failure reported', (await CUR.syncCurrenciesToDb(back)) === false);
fetchReply = { ok: true, json: async () => ({ success: true, data: [] }) };
check('currency sync success reported', (await CUR.syncCurrenciesToDb(back)) === true);

/* 2/3) الوحدات */
store.set('bravo_measurement_units_v1', '[]');
check('all units deleted stays empty', UNITS.initUnits().length === 0);
store.clear();
UNITS.initUnits();
const withNewBase = UNITS.saveUnits([
  ...UNITS.getUnits().map((u) => ({ ...u, isBase: u.category === 'weight' ? false : u.isBase })),
  { id: 'ratl', name: 'رطل', symbol: 'رطل', category: 'weight', isBase: true, factor: 0.5 },
]);
const kg = withNewBase.find((u) => u.id === 'kg');
const g = withNewBase.find((u) => u.id === 'g');
check('new base ratl factor 1', withNewBase.find((u) => u.id === 'ratl').factor === 1);
check('kg recalibrated to 2 ratl', near(kg.factor, 2), String(kg.factor));
check('g recalibrated to 0.002 ratl', near(g.factor, 0.002), String(g.factor));

/* نقل وحدة لفئة أخرى كأساسية بمعاملها الواصل (لا معامل فئتها القديمة) */
const moved = UNITS.saveUnits(
  UNITS.getUnits().map((u) => {
    if (u.id === 'ratl') return { ...u, category: 'volume', isBase: true, factor: 2 };
    if (u.category === 'volume') return { ...u, isBase: false };
    if (u.id === 'kg') return { ...u, isBase: true };
    return u;
  }),
);
const liter = moved.find((u) => u.id === 'l');
check('moved base: liter recalibrated 0.5', near(liter.factor, 0.5), String(liter.factor));
check('moved base: ratl factor 1 in volume', moved.find((u) => u.id === 'ratl').factor === 1);

/* 5) فشل مزامنة الوحدات الجزئي */
fetchReply = { ok: true, json: async () => ({ success: true, failed: [{ symbol: 'كجم', error: 'x' }] }) };
check('unit partial sync failure reported', (await UNITS.syncUnitsToDb(moved)) === null);
fetchReply = { ok: true, json: async () => ({ success: true, data: [] }) };
check('unit sync success reported', (await UNITS.syncUnitsToDb(moved)) !== null);

/* 4) حرّاس الحفظ قبل التحميل + تنبيه المزامنة في الشاشات (فحص ثابت) */
const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
const cmr = read('src/components/settings/CurrenciesManagerView.tsx');
const um = read('src/components/settings/UnitsManagerView.tsx');
const stv = read('src/components/settings/SettingsView.tsx');
check('currencies view guards save-before-load', cmr.includes('guardLoaded') && cmr.includes('disabled={!loaded}'));
check('units view guards save-before-load', um.includes('guardLoaded') && um.includes('disabled={!loaded}'));
check('settings view guards save-before-load', stv.includes('guardSettingsLoaded') && stv.includes('disabled={savingOrg || !settingsLoaded}'));
check('settings view distinguishes read failure', stv.includes('settingsLoadFailed'));
check('currencies view warns on sync failure', cmr.includes('syncOrWarn') && !/void syncCurrenciesToDb\([^)]*\);/.test(cmr.replace(/void syncCurrenciesToDb\(list, deleteMissing\)\.then/, '')));
check('units view warns on sync failure', um.includes('syncOrWarn'));
check('units view requires base factor for new base', um.includes('needsBaseFactor'));
check('units view blocks demoting current base', um.includes('لا يمكن إلغاء الأساسية الحالية'));
check('currency table shows stored rate (no inverse flip)', !cmr.includes('programRate / cRate'));

/* حذف الأساسية نفسها: أول وحدة باقية تصبح أساسية وتُعاد معايرة الباقي عليها */
store.clear();
UNITS.initUnits();
const afterDeleteBase = UNITS.saveUnits(UNITS.getUnits().filter((u) => u.id !== 'kg'));
check('deleting kg makes g base', afterDeleteBase.find((u) => u.id === 'g').isBase === true);
check('ton recalibrated to 1000000 g', near(afterDeleteBase.find((u) => u.id === 'ton').factor, 1000000), String(afterDeleteBase.find((u) => u.id === 'ton').factor));
check('exactly one weight base after delete', afterDeleteBase.filter((u) => u.category === 'weight' && u.isBase).length === 1);

/* إعادة تعيين نفس الأساسية لا تغيّر الأسعار (لا معايرة مزدوجة) */
CUR.saveCurrencies(CUR.DEFAULT_CURRENCIES.map((c) => ({ ...c })));
CUR.setProgramCurrencyCode('EGP');
const sameBase = CUR.setBaseCurrency('EGP');
check('re-selecting same base keeps USD rate', near(Number(sameBase.find((c) => c.code === 'USD').rate), 51.8269));
check('unknown base currency rejected', CUR.setBaseCurrency('XXX') === null);

/* 4/5) بقية أقسام الإعدادات الخمسة عشر: حرّاس تحميل + صدق المزامنة (فحص ثابت) */
const tax = read('src/components/settings/TaxInvoiceSettingsSections.tsx');
const notif = read('src/components/settings/NotificationSettingsSection.tsx');
const users = read('src/components/settings/UsersRolesSections.tsx');
const acct = read('src/components/settings/AccountingModeSection.tsx');
const fx = read('src/design/control/FxStudio.tsx');
const curApi = read('src/app/api/currencies/sync/route.ts');
const unitApi = read('src/app/api/units/sync/route.ts');
check('tax/invoice guard save-before-load', tax.includes('useLoadedGuard') && tax.includes('disabled={!loaded || saving}'));
check('tax/invoice distinguish read failure', tax.includes('if (!ok) return'));
check('notifications guard save-before-load', notif.includes('loadedRef') && notif.includes('disabled={!loaded || saving}'));
check('roles enforce locked until load', users.includes('enforceLoaded') && users.includes('disabled={!enforceLoaded}'));
check('accounting mode locked on read failure', acct.includes('!json?.success') && acct.includes('json?.success) throw'));
check('fx studio reports sync failure honestly', fx.includes('const synced = await syncCurrenciesToDb(list)') && fx.includes('على هذا الجهاز فقط'));
check('fx studio uses fresh base currency', fx.includes('const baseCode = getProgramCurrencyCode()'));
check('currency sync deletes former default when new default saved', curApi.includes('row.isDefault && !defaultUpserted'));
check('currency sync reports invalid/duplicate items', curApi.includes('كود عملة مكرر') && curApi.includes('كود أو اسم العملة مفقود'));
check('unit sync last base wins like client', unitApi.includes('lastBaseIndex'));
check('unit sync clears stale bases of same type', unitApi.includes('baseUpserts') && unitApi.includes('ne(units.id, b.id)'));
check('unit sync reports invalid/duplicate items', unitApi.includes('رمز وحدة مكرر') && unitApi.includes('رمز أو اسم الوحدة مفقود'));

console.log(`\nsettings-currency-unit: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
