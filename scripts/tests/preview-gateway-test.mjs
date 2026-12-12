import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import { createPreviewGateway } from '../preview-gateway.mjs';
const listen = (server, port = 0) => new Promise(resolve => server.listen(port, '127.0.0.1', () => resolve(server.address().port)));
const close = server => new Promise(resolve => { server.close(resolve); server.closeAllConnections?.(); });

test('gateway keeps listener available while backend restarts, preserving headers', async () => {
  const backend = http.createServer((req,res) => { res.setHeader('Set-Cookie','demo=value; HttpOnly'); res.end(req.headers.host); });
  const backendPort = await listen(backend);
  await close(backend);
  const gateway = createPreviewGateway({ backendPort, retryWindowMs: 2000, retryDelayMs: 20 });
  const port = await listen(gateway);
  let restart;
  try {
    restart = setTimeout(() => backend.listen(backendPort,'127.0.0.1'), 150);
    const res = await fetch(`http://127.0.0.1:${port}/`);
    assert.equal(res.status, 200);
    assert.equal(await res.text(), `127.0.0.1:${port}`);
    assert.match(res.headers.get('set-cookie'), /demo=value/);
  } finally { clearTimeout(restart); await close(gateway); await close(backend); }
});

test('unavailable backend returns bounded honest 503, never synthetic success', async () => {
  const probe = net.createServer(); const backendPort = await listen(probe); await close(probe);
  const gateway = createPreviewGateway({ backendPort, retryWindowMs: 80, retryDelayMs: 20 });
  const port = await listen(gateway);
  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/example`);
    assert.equal(res.status,503); assert.equal(res.headers.get('retry-after'),'5');
    assert.equal((await res.json()).success,false);
  } finally { await close(gateway); }
});

test('writes are forwarded exactly once even if backend resets after receiving body', async () => {
  let calls=0; let body='';
  const backend=http.createServer((req) => { calls++;req.on('data',chunk=>body+=chunk);req.on('end',()=>req.socket.destroy()); });
  const backendPort=await listen(backend);
  const gateway=createPreviewGateway({backendPort,retryWindowMs:500,retryDelayMs:20});
  const port=await listen(gateway);
  try {
    const res=await fetch(`http://127.0.0.1:${port}/api/sale`,{method:'POST',body:'test-payload'});
    assert.equal(res.status,503);assert.equal(calls,1);assert.equal(body,'test-payload');
    assert.match((await res.json()).error,/تحقق/);
  } finally { await close(gateway);await close(backend); }
});

test('application errors pass through rather than being hidden or retried', async () => {
  let calls=0;
  const backend=http.createServer((req,res)=>{calls++;res.writeHead(500);res.end('application error');});
  const backendPort=await listen(backend);const gateway=createPreviewGateway({backendPort});const port=await listen(gateway);
  try { const res=await fetch(`http://127.0.0.1:${port}/`);assert.equal(res.status,500);assert.equal(await res.text(),'application error');assert.equal(calls,1); }
  finally { await close(gateway);await close(backend); }
});

test('health distinguishes available gateway from stopped backend', async () => {
  const backend=http.createServer((req,res)=>res.end('ok'));
  const backendPort=await listen(backend);const gateway=createPreviewGateway({backendPort});const port=await listen(gateway);
  try {
    let response=await fetch(`http://127.0.0.1:${port}/__preview/health`);
    assert.equal(response.status,200);assert.equal((await response.json()).backend,'listening');
    await close(backend);
    response=await fetch(`http://127.0.0.1:${port}/__preview/health`);
    assert.equal(response.status,503);assert.equal((await response.json()).gateway,'ready');
  } finally { await close(gateway); }
});

test('hung backend returns 503 within header deadline', async () => {
  const backend=http.createServer(()=>{});
  const backendPort=await listen(backend);const gateway=createPreviewGateway({backendPort,upstreamTimeoutMs:100});const port=await listen(gateway);
  try {const response=await fetch(`http://127.0.0.1:${port}/api/hung`);assert.equal(response.status,503);}
  finally {await close(gateway);await close(backend);}
});

test('blue/green switch keeps the public listener and in-flight response alive', async () => {
  let finishOld;
  const old = http.createServer((req, res) => { finishOld = () => res.end('old'); });
  const next = http.createServer((req, res) => res.end('new'));
  const oldPort = await listen(old);
  const newPort = await listen(next);
  let active = oldPort;
  const gateway = createPreviewGateway({ backendPort: () => active });
  const port = await listen(gateway);
  try {
    const pending = fetch(`http://127.0.0.1:${port}/`);
    while (!finishOld) await new Promise(done => setTimeout(done, 5));
    active = newPort;
    const fresh = await fetch(`http://127.0.0.1:${port}/`);
    assert.equal(await fresh.text(), 'new');
    finishOld();
    assert.equal(await (await pending).text(), 'old');
    assert.equal(gateway.address().port, port);
  } finally { await close(gateway); await close(old); await close(next); }
});
