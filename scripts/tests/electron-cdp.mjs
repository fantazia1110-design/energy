/**
 * Playwright Electron binary bridge — يفتح dist-desktop/win-unpacked/BRAVO.exe مع CDP مفعّل،
 * يتحقق فقط أن الصفحة تحمل الـ shell و/أو قسم القائمة الجانبية عبر http://127.0.0.1:61277،
 * ثم يُغلق الاتصال (لا يلمس إجراءات الكتابة).
 */
import { chromium } from 'playwright';

const endpoint = 'http://127.0.0.1:61277';
let browser;
try {
  const resp = await fetch(endpoint + '/json');
  const targets = await resp.json();
  console.log(JSON.stringify({ targets: targets.map(t => ({ type: t.type, title: t.title, url: t.url })) }));
  if (!targets || targets.length === 0) {
    console.log('result: NOT TESTED (no CDP pages)');
    process.exit(2);
  }
  const pageTarget = targets.find(t => t.type === 'page') || targets[0];
  browser = await chromium.connectOverCDP(endpoint);
  const context = browser.contexts()[0];
  const pages = context.pages();
  const page = pages[0] || (await context.newPage());
  await page.waitForLoadState('domcontentloaded', { timeout: 30_000 }).catch(() => {});
  const facts = await page.evaluate(() => ({
    title: document.title,
    readyState: document.readyState,
    hasHeader: !!document.querySelector('header, .app-shell, .sidebar, [data-section]'),
    dir: document.documentElement.getAttribute('dir'),
    lang: document.documentElement.getAttribute('lang'),
    h1: Array.from(document.querySelectorAll('h1')).map(h => h.textContent.trim()).slice(0, 5),
    buttons: Array.from(document.querySelectorAll('button')).slice(0, 10).map(b => (b.textContent || '').trim()).filter(Boolean),
    scrollW: document.documentElement.scrollWidth,
    clientW: document.documentElement.clientWidth,
  }));
  console.log(JSON.stringify(facts, null, 2));
  console.log('result: Electron shell reachable, content renders:', facts.hasHeader);
} catch (e) {
  console.log('ERR', String(e.stack || e));
  process.exit(1);
} finally {
  try { await browser?.close(); } catch {}
}
