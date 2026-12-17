import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
let cacheControl='';
const listeners={}, stores=new Map([['bravo-images-v1',new Map([['sensitive','legacy']])]]), calls=[];
const caches={async open(name){if(!stores.has(name))stores.set(name,new Map());let store=stores.get(name);return {match:async url=>store.get(url),put:async(url,res)=>store.set(url,res)}}};
const self={location:{origin:'https://bravo.local'},clients:{claim:async()=>{}},skipWaiting:async()=>{},addEventListener:(name,handler)=>listeners[name]=handler};
const fetch=async(url,options)=>{calls.push([url,options]);return new Response('public icon',{status:200,headers:{'content-type':'image/png','cache-control':cacheControl}})};
vm.runInNewContext(await readFile('public/sw.js','utf8'),{self,caches,fetch,URL,Set,Promise,Response});
let waiting;listeners.activate({waitUntil:p=>waiting=p});await waiting;assert(stores.get('bravo-images-v1').has('sensitive'),'legacy cache untouched');
async function check(url,method='GET'){let result;listeners.fetch({request:{url,method},respondWith:p=>{result=p}});return result?await result:undefined}
for(const url of ['https://bravo.local/api/attachments/secret.png','https://bravo.local/_next/image?url=%2Fapi%2Ffile','https://bravo.local/uploads/client.jpg','https://evil.invalid/pwa-icons/bravo-192.png','https://bravo.local/pwa-icons/bravo-192.png?token=secret']) assert.equal(await check(url),undefined,url);
assert.equal(await check('https://bravo.local/pwa-icons/bravo-192.png','POST'),undefined);
let good=await check('https://bravo.local/pwa-icons/bravo-192.png');assert.equal(good.status,200);assert.equal(calls.length,1);assert.equal(calls[0][1].credentials,'omit');assert(stores.get('bravo-public-icons-v2').has('https://bravo.local/pwa-icons/bravo-192.png'));
assert.equal((await check('https://bravo.local/pwa-icons/bravo-192.png')).status,200);assert.equal(calls.length,1);
listeners.message({data:{type:'bravo-images-warm',urls:['https://bravo.local/api/private.png','https://evil.invalid/pwa-icons/bravo-512.png','https://bravo.local/pwa-icons/bravo-512.png']},waitUntil:p=>waiting=p});await waiting;assert.equal(calls.length,2);assert(calls[1][0].endsWith('/pwa-icons/bravo-512.png'));
cacheControl='private, no-store';await check('https://bravo.local/pwa-icons/bravo-180.png');assert(!stores.get('bravo-public-icons-v2').has('https://bravo.local/pwa-icons/bravo-180.png'),'private/no-store must not be cached');
listeners.message({data:{type:'bravo-images-offline',enabled:false}});assert.equal(await check('https://bravo.local/pwa-icons/bravo-180.png'),undefined);
console.log('Public-only icon cache, cross-origin, private paths and retained legacy cache passed');
