/** Stable preview listener. Retry only bodyless reads before response headers.
 * Never replay writes: a reset does not prove that a transaction was rolled back.
 */
import http from 'node:http';
import net from 'node:net';

export function createPreviewGateway({ backendPort, retryWindowMs = 30_000, retryDelayMs = 500, upstreamTimeoutMs = 25_000 }) {
  const currentBackendPort = () => typeof backendPort === 'function' ? backendPort() : backendPort;
  const server = http.createServer((req, res) => {
    if (req.method === 'GET' && req.url === '/__preview/health') {
      const probe = net.connect(currentBackendPort(), '127.0.0.1');
      let finished = false;
      const finish = (ready) => {
        if (finished) return;
        finished = true;
        probe.destroy();
        res.writeHead(ready ? 200 : 503, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({ gateway: 'ready', backend: ready ? 'listening' : 'unavailable' }));
      };
      probe.setTimeout(1500, () => finish(false));
      probe.on('connect', () => finish(true));
      probe.on('error', () => finish(false));
      res.on('close', () => probe.destroy());
      return;
    }
    const safeRead = (req.method === 'GET' || req.method === 'HEAD') && !req.headers['transfer-encoding'] && (!req.headers['content-length'] || req.headers['content-length'] === '0');
    const started = Date.now();
    const deadline = started + retryWindowMs;
    let headerDeadline;
    let upstream;
    let retryTimer;
    let cancelled = false;

    const unavailable = () => {
      if (res.destroyed || res.writableEnded) return;
      if (res.headersSent) { res.destroy(); return; }
      const json = req.url?.startsWith('/api/') || req.headers.accept?.includes('application/json');
      console.error(`[preview-gateway] ${req.method} unavailable after ${Date.now() - started}ms; safeRead=${safeRead}`);
      res.writeHead(503, { 'Content-Type': json ? 'application/json; charset=utf-8' : 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': '5' });
      res.end(json
        ? JSON.stringify({ success: false, error: safeRead ? 'الخادم يعيد التشغيل. حاول بعد لحظات.' : 'انقطع الاتصال بالخادم. تحقق من نتيجة العملية قبل إعادة إرسالها.' })
        : '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>الخادم غير متاح مؤقتًا</title><body style="font-family:system-ui;padding:2rem;max-width:40rem;margin:auto"><h1>الخادم غير متاح مؤقتًا</h1><p>قد يكون التطبيق قيد إعادة التشغيل. انتظر لحظات ثم حدّث الصفحة.</p><p>إذا كنت تحفظ عملية، تحقق من نتيجتها قبل المحاولة مرة أخرى لتجنب التكرار.</p></body></html>');
    };

    const attempt = () => {
      if (cancelled) return;
      upstream = http.request({ hostname: '127.0.0.1', port: currentBackendPort(), method: req.method, path: req.url, headers: req.headers }, (response) => {
        clearTimeout(headerDeadline);
        res.writeHead(response.statusCode ?? 503, response.headers);
        response.on('error', () => res.destroy());
        response.pipe(res);
      });
      upstream.setTimeout(upstreamTimeoutMs, () => upstream.destroy(new Error('Upstream timeout')));
      upstream.on('error', () => {
        if (cancelled) return;
        if (safeRead && !res.headersSent && Date.now() < deadline) {
          retryTimer = setTimeout(attempt, retryDelayMs);
        } else unavailable();
      });
      if (safeRead) upstream.end();
      else req.pipe(upstream);
    };
    headerDeadline = setTimeout(() => {
      if (res.headersSent || cancelled) return;
      cancelled = true;
      clearTimeout(retryTimer);
      upstream?.destroy();
      unavailable();
    }, upstreamTimeoutMs);
    res.on('close', () => { clearTimeout(headerDeadline); cancelled = true; clearTimeout(retryTimer); upstream?.destroy(); });
    req.on('error', () => { cancelled = true; clearTimeout(retryTimer); upstream?.destroy(); });
    attempt();
  });

  // Keep Next development HMR working through the public listener.
  server.on('upgrade', (req, socket, head) => {
    const upstream = net.connect(currentBackendPort(), '127.0.0.1');
    upstream.on('connect', () => {
      let headers = `${req.method} ${req.url} HTTP/${req.httpVersion}\r\n`;
      for (let i = 0; i < req.rawHeaders.length; i += 2) headers += `${req.rawHeaders[i]}: ${req.rawHeaders[i + 1]}\r\n`;
      upstream.write(`${headers}\r\n`);
      if (head.length) upstream.write(head);
      socket.pipe(upstream).pipe(socket);
    });
    upstream.on('error', () => socket.destroy());
    socket.on('error', () => upstream.destroy());
    socket.on('close', () => upstream.destroy());
    upstream.on('close', () => socket.destroy());
  });
  server.requestTimeout = 120_000;
  // Keep idle connections longer than the common 60s ingress idle timeout.
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 70_000;
  return server;
}
