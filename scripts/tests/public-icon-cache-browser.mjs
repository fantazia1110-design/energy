// Read-only browser test with fake data and an isolated temporary HTTP fixture.
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';
if (!process.env.BRAVO_TEST_CHROMIUM) throw new Error('Set BRAVO_TEST_CHROMIUM to an installed Chromium executable');
const sw=await readFile('public/sw.js'), icon=await readFile('public/pwa-icons/bravo-192.png');
const count={icons:0,private:0};
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/sw.js')return res.writeHead(200,{'Content-Type':'text/javascript','Cache-Control':'no-store'}).end(sw);
 if(url.pathname==='/pwa-icons/bravo-192.png'){count.icons++;return res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'public, max-age=0'}).end(icon)}
 if(url.pathname==='/api/private.png'){count.private++;return res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'no-store'}).end(icon)}
 return res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'}).end('<!doctype html><title>Local cache test</title>');
});
await new Promise(resolve=>server.listen(0,'0.0.0.0',resolve));
const port=server.address().port;
let browser;
try {
 browser=await chromium.launch({executablePath:process.env.BRAVO_TEST_CHROMIUM,args:['--no-sandbox','--single-process','--no-zygote'],headless:true});
 const page=await browser.newPage();await page.goto(`http://127.0.0.1:${port}/`);
 await page.evaluate(async()=>{const old=await caches.open('bravo-images-v1');await old.put('/legacy.png',new Response('old'));await navigator.serviceWorker.register('/sw.js');await navigator.serviceWorker.ready});
 await page.reload();await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await page.evaluate(async()=>{await fetch('/pwa-icons/bravo-192.png');await fetch('/pwa-icons/bravo-192.png');await fetch('/api/private.png');await fetch('/api/private.png')});
 const snapshot=await page.evaluate(async()=>{let fresh=await caches.open('bravo-public-icons-v2');let old=await caches.open('bravo-images-v1');return {icon:!!(await fresh.match('/pwa-icons/bravo-192.png')),private:!!(await fresh.match('/api/private.png')),legacy:!!(await old.match('/legacy.png'))}});
 assert.deepEqual(snapshot,{icon:true,private:false,legacy:true});assert.equal(count.icons,1);assert.equal(count.private,2);
 console.log('Real Chromium: public icon cached; private responses always fetched; old cache retained');
} finally {if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
