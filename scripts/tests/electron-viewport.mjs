/**
 * Electron viewport matrix — ينفّذ عبر CDP emulation على BRAVO المفتوح على :61299.
 * يختبر أن صفحة واحدة لا تنتج scrollWidth > clientWidth على 320..1920.
 */
import { chromium } from 'playwright';

const ENDPOINT = 'http://127.0.0.1:61299';
const browser = await chromium.connectOverCDP(ENDPOINT);
const context = browser.contexts()[0];
const page = context.pages()[0];
const widths = [320, 360, 480, 600, 768, 1024, 1280, 1440, 1920];
const out = [];
for (const w of widths) {
  await page.setViewportSize({ width: w, height: 900 }).catch(async () => {
    // Electron may reject size emulation — fall back to CDP Emulation directly.
    const client = await context.newCDPSession(page);
    await client.send('Emulation.setDeviceMetricsOverride', { width: w, height: 900, deviceScaleFactor: 1, mobile: w < 768 });
  });
  await page.waitForTimeout(400);
  const dims = await page.evaluate(() => {
    const el = document.documentElement;
    const main = document.querySelector('.main-content');
    const m = main ? main.getBoundingClientRect().width : null;
    return { scrollW: el.scrollWidth, clientW: el.clientWidth, overflow: el.scrollWidth - el.clientWidth, mainW: m };
  });
  out.push({ width: w, ...dims });
  console.log(w, JSON.stringify(dims));
}
await browser.close();
console.log('__SUMMARY__');
console.log(JSON.stringify(out, null, 2));
