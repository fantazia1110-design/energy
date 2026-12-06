const { app, BrowserWindow } = require('electron');
const { spawn } = require('child_process');
const net = require('net');
const path = require('path');
const fs = require('fs');
const { startDatabase, stopDatabase } = require('./pg-manager.cjs');
const { registerWindowIpc } = require('./window-ipc.cjs');
const { readState } = require('./window-state.cjs');

let serverProc = null;
let mainWindow = null;
let databaseUrl = null;

const BRAVO_PORT = 17249;

async function getPort() {
  for (let port = BRAVO_PORT; port < BRAVO_PORT + 10; port += 1) {
    // eslint-disable-next-line no-await-in-loop
    const free = await new Promise((resolve) => {
      const srv = net.createServer();
      srv.unref();
      srv.on('error', () => resolve(false));
      srv.listen(port, '127.0.0.1', () => {
        srv.close(() => resolve(true));
      });
    });
    if (free) return port;
  }
  throw new Error(`No free BRAVO port in range ${BRAVO_PORT}-${BRAVO_PORT + 9}`);
}

function waitForServer(port, timeoutMs = 60000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const probe = () => {
      const socket = net.connect({ host: '127.0.0.1', port });
      socket.setTimeout(3000);
      socket.once('connect', () => {
        socket.destroy();
        resolve();
      });
      socket.once('timeout', () => socket.destroy());
      socket.once('error', () => {
        socket.destroy();
        if (Date.now() - start > timeoutMs) {
          reject(new Error('timeout waiting for local server'));
        } else {
          setTimeout(probe, 400);
        }
      });
    };
    probe();
  });
}

function startLocalServer(port, logKey) {
  const resourcesNode = path.join(process.resourcesPath, 'node', 'node.exe');
  const packagedServer = path.join(process.resourcesPath, 'server');

  let nodeExe;
  let serverDir;
  if (fs.existsSync(resourcesNode)) {
    nodeExe = resourcesNode;
    serverDir = packagedServer;
  } else {
    nodeExe = 'node';
    serverDir = path.join(__dirname, '..', '.next', 'standalone');
  }

  const outLog = path.join(app.getPath('userData'), `${logKey}.out.log`);
  const errLog = path.join(app.getPath('userData'), `${logKey}.err.log`);

  serverProc = spawn(nodeExe, ['server.js'], {
    cwd: serverDir,
    env: {
      ...process.env,
      PORT: String(port),
      HOSTNAME: '127.0.0.1',
      NODE_ENV: 'production',
      DATABASE_URL: databaseUrl,
    },
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  serverProc.stdout.on('data', (d) => {
    try { fs.appendFileSync(outLog, d); } catch {}
  });
  serverProc.stderr.on('data', (d) => {
    try { fs.appendFileSync(errLog, d); } catch {}
  });
  serverProc.on('exit', (code) => {
    serverProc = null;
    if (!app.isQuitting && mainWindow) {
      mainWindow.webContents.executeJavaScript(
        "document.body.innerHTML='<div style=\"direction:rtl;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;font-weight:700;color:#374151\">تم إغلاق الخادم المحلي بشكل غير متوقع</div>'",
      );
    }
  });

  return serverProc;
}

function stopLocalServer() {
  if (serverProc) {
    try { serverProc.kill(); } catch {}
    serverProc = null;
  }
}

async function createWindow() {
  try {
    databaseUrl = await startDatabase();
    console.log('Database is ready:', databaseUrl);
  } catch (err) {
    console.error('Failed to start embedded database:', err);
  }

  const port = await getPort();
  startLocalServer(port, 'bravo');

  try {
    await waitForServer(port);
  } catch (err) {
    console.error('Server did not start:', err);
  }

  if (mainWindow) return;

  /* --- المرحلة أ: استعادة حالة النافذة المحفوظة (بأمان) --- */
  const savedState = readState(app.getPath('userData'));
  const { screen } = require('electron');
  const primary = screen.getPrimaryDisplay();
  let targetDisplay = primary;
  if (savedState.displayId != null) {
    const found = screen.getAllDisplays().find((d) => d.id === savedState.displayId);
    if (found) targetDisplay = found; // إن اختفت الشاشة المخزّنة نرجع للأساسية
  }
  const work = targetDisplay.workArea;
  const restoredW = Math.max(960, Math.min(savedState.width || 1280, work.width));
  const restoredH = Math.max(600, Math.min(savedState.height || 800, work.height));

  // الموضع: نستخدمه فقط إن كان داخل حدود شاشة موجودة
  let restoredX;
  let restoredY;
  if (savedState.x != null && savedState.y != null) {
    const onScreen = screen.getAllDisplays().some((d) => {
      const a = d.workArea;
      return savedState.x >= a.x && savedState.y >= a.y
        && savedState.x < a.x + a.width && savedState.y < a.y + a.height;
    });
    if (onScreen) {
      restoredX = Math.min(Math.max(savedState.x, work.x), work.x + work.width - restoredW);
      restoredY = Math.min(Math.max(savedState.y, work.y), work.y + work.height - restoredH);
    }
  }

  mainWindow = new BrowserWindow({
    width: restoredW,
    height: restoredH,
    ...(restoredX != null ? { x: restoredX, y: restoredY } : {}),
    minWidth: 960,
    minHeight: 600,
    backgroundColor: '#f8fafc',
    title: 'BRAVO',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  /* --- المرحلة أ: تسجيل IPC + ربط أحداث النافذة --- */
  const windowIpc = registerWindowIpc({
    getWindow: () => mainWindow,
    getUserDataPath: () => app.getPath('userData'),
  });
  windowIpc.attachToWindow(mainWindow);

  // استعادة وضع العرض المحفوظ بعد جاهزية المحتوى
  mainWindow.webContents.once('did-finish-load', () => {
    if (savedState.mode === 'maximized') mainWindow.maximize();
    else if (savedState.mode === 'fullscreen') mainWindow.setFullScreen(true);
  });

  mainWindow.loadURL(`http://127.0.0.1:${port}/cosmetics/formulas`);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  let quitting = false;
  app.on('before-quit', (event) => {
    app.isQuitting = true;
    stopLocalServer();
    if (quitting) return;
    event.preventDefault();
    quitting = true;
    Promise.resolve()
      .then(async () => stopDatabase())
      .catch(() => {})
      .finally(() => app.exit());
  });

  app.on('window-all-closed', () => {
    app.isQuitting = true;
    stopLocalServer();
    app.quit();
  });
}