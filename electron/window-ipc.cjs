'use strict';

/**
 * BRAVO — معالجـات IPC لإدارة النافذة (المرحلة أ)
 *
 * مبادئ أمنية:
 *  - كل معالج يتحقّق من نوع المدخلات ويقصي أي قيمة غير صالحة.
 *  - لا يُعاد أي كائن من Electron إلى الواجهة (بل كائنات عادية JSON).
 *  - كل قناة تُسجَّل مرة واحدة فقط، وترفض إن لم تكن النافذة موجودة.
 *  - الحفظ throttled كي لا تُكتب ملفات عند كل بكسل من السحب.
 */

const { ipcMain, screen } = require('electron');
const { readState, writeState, VALID_MODES } = require('./window-state.cjs');

const MIN_W = 960;
const MIN_H = 600;

const CH = {
  getScreenInfo: 'bravo:window:get-screen-info',
  getWindowState: 'bravo:window:get-state',
  setWindowSize: 'bravo:window:set-size',
  setMode: 'bravo:window:set-mode',
  minimize: 'bravo:window:minimize',
  restore: 'bravo:window:restore',
  close: 'bravo:window:close',
  toggleDevTools: 'bravo:window:toggle-devtools',
};

const EV = {
  stateChanged: 'bravo:window:state-changed',
  modeChanged: 'bravo:window:mode-changed',
};

const clampInt = (v, min, max, fallback) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
};

/** يبني وصف الشاشات ككائنات عادية (بدون كائنات Electron) */
function describeDisplays() {
  const primary = screen.getPrimaryDisplay();
  return screen.getAllDisplays().map((d) => ({
    id: d.id,
    bounds: { x: d.bounds.x, y: d.bounds.y, width: d.bounds.width, height: d.bounds.height },
    workArea: { x: d.workArea.x, y: d.workArea.y, width: d.workArea.width, height: d.workArea.height },
    scaleFactor: d.scaleFactor,
    isPrimary: d.id === primary.id,
  }));
}

/** الحالة الحالية للنافذة ككائن عادي */
function describeWindow(win) {
  if (!win || win.isDestroyed()) return null;
  const b = win.getBounds();
  let mode = 'windowed';
  if (win.isFullScreen()) mode = 'fullscreen';
  else if (win.isMaximized()) mode = 'maximized';
  let displayId = null;
  try {
    displayId = screen.getDisplayMatching(b).id;
  } catch {
    displayId = null;
  }
  return { mode, width: b.width, height: b.height, x: b.x, y: b.y, displayId, isMinimized: win.isMinimized() };
}

/**
 * @param {object} deps
 * @param {() => import('electron').BrowserWindow|null} deps.getWindow
 * @param {() => string|null} deps.getUserDataPath
 */
function registerWindowIpc(deps) {
  const { getWindow, getUserDataPath } = deps;

  let saveTimer = null;
  const persistSoon = (win) => {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveTimer = null;
      const userData = getUserDataPath();
      const st = describeWindow(win);
      if (!userData || !st) return;
      if (st.mode === 'fullscreen' || st.mode === 'maximized') {
        // نحفظ الوضع فقط، ونُبقي آخر أبعاد نافذة معروفة
        const prev = readPrevBounds(win);
        writeState(userData, { ...st, width: prev.width, height: prev.height, x: prev.x, y: prev.y });
      } else {
        writeState(userData, st);
      }
    }, 250);
  };
  // آخر أبعاد قبل التكبير/ملء الشاشة — نحتفظ بها في الذاكرة
  const lastNormalBounds = new WeakMap();
  function rememberNormal(win) {
    if (!win || win.isDestroyed()) return;
    if (!win.isMaximized() && !win.isFullScreen()) {
      lastNormalBounds.set(win, win.getBounds());
    }
  }
  function readPrevBounds(win) {
    const b = lastNormalBounds.get(win);
    if (b) return b;
    const cur = win && !win.isDestroyed() ? win.getBounds() : { width: 1280, height: 800, x: null, y: null };
    return cur;
  }

  // استيراد محلي لتفادي التحميل الدائري
  void readState;

  function safeWindow() {
    const win = getWindow();
    if (!win || win.isDestroyed()) return null;
    return win;
  }

  function broadcast(win) {
    const st = describeWindow(win);
    if (!st || !win.webContents || win.webContents.isDestroyed()) return;
    try {
      win.webContents.send(EV.stateChanged, st);
    } catch {
      /* تجاهل */
    }
  }

  function setModeInternal(win, mode) {
    if (mode === 'fullscreen') {
      if (!win.isFullScreen()) win.setFullScreen(true);
      return;
    }
    if (win.isFullScreen()) win.setFullScreen(false);

    if (mode === 'maximized') {
      if (!win.isMaximized()) win.maximize();
      return;
    }
    // windowed
    if (win.isMaximized()) win.unmaximize();
    const b = readPrevBounds(win);
    if (b && b.width > 0 && b.height > 0) {
      win.setBounds({ x: b.x != null ? b.x : win.getBounds().x, y: b.y != null ? b.y : win.getBounds().y, width: b.width, height: b.height });
    }
  }

  ipcMain.handle(CH.getScreenInfo, () => ({
    displays: describeDisplays(),
    primaryDisplayId: screen.getPrimaryDisplay().id,
  }));

  ipcMain.handle(CH.getWindowState, () => {
    const win = safeWindow();
    return describeWindow(win);
  });

  ipcMain.handle(CH.setWindowSize, (event, payload) => {
    const win = safeWindow();
    if (!win) return { ok: false, error: 'no-window' };
    if (!payload || typeof payload !== 'object') return { ok: false, error: 'bad-payload' };

    // لا نسمح بتغيير الحجم أثناء التكبير/ملء الشاشة
    if (win.isMaximized() || win.isFullScreen()) return { ok: false, error: 'not-windowed' };

    const display = screen.getDisplayMatching(win.getBounds());
    const availW = display.workArea.width;
    const availH = display.workArea.height;

    const width = clampInt(payload.width, MIN_W, availW, MIN_W);
    const height = clampInt(payload.height, MIN_H, availH, MIN_H);

    rememberNormal(win);
    const cur = win.getBounds();
    const next = { width, height, x: cur.x, y: cur.y };

    if (payload.center) {
      next.x = Math.round(display.workArea.x + (availW - width) / 2);
      next.y = Math.round(display.workArea.y + (availH - height) / 2);
    } else {
      // عند القصّ فقط (طلب المستخدم أكبر من المتاح) نوسّط بدل الانحشار في الزاوية
      const wasClamped = width !== Math.round(Number(payload.width)) || height !== Math.round(Number(payload.height));
      if (wasClamped) {
        next.x = Math.round(display.workArea.x + (availW - width) / 2);
        next.y = Math.round(display.workArea.y + (availH - height) / 2);
      }
    }

    // تأكيد عدم الخروج عن مساحة العمل
    next.x = Math.min(Math.max(next.x, display.workArea.x), display.workArea.x + availW - width);
    next.y = Math.min(Math.max(next.y, display.workArea.y), display.workArea.y + availH - height);

    win.setBounds(next);
    lastNormalBounds.set(win, win.getBounds());
    persistSoon(win);
    broadcast(win);
    return { ok: true, applied: describeWindow(win), clamped: { width, height, availW, availH } };
  });

  ipcMain.handle(CH.setMode, (event, mode) => {
    const win = safeWindow();
    if (!win) return { ok: false, error: 'no-window' };
    if (!VALID_MODES.has(mode)) return { ok: false, error: 'bad-mode' };
    rememberNormal(win);
    setModeInternal(win, mode);
    persistSoon(win);
    broadcast(win);
    return { ok: true, applied: describeWindow(win) };
  });

  ipcMain.handle(CH.minimize, () => {
    const win = safeWindow();
    if (!win) return { ok: false };
    win.minimize();
    return { ok: true };
  });

  ipcMain.handle(CH.restore, () => {
    const win = safeWindow();
    if (!win) return { ok: false };
    if (win.isMinimized()) win.restore();
    win.focus();
    return { ok: true, applied: describeWindow(win) };
  });

  ipcMain.handle(CH.close, () => {
    const win = safeWindow();
    if (!win) return { ok: false };
    win.close();
    return { ok: true };
  });

  ipcMain.handle(CH.toggleDevTools, () => {
    const win = safeWindow();
    if (!win) return { ok: false };
    win.webContents.toggleDevTools();
    return { ok: true };
  });

  /** يرتبط بأحداث النافذة الحقيقية ليبثّ التغييرات للواجهة ويحفظ الحالة */
  function attachToWindow(win) {
    if (!win) return;
    const onChange = () => {
      if (!win.isMaximized() && !win.isFullScreen()) rememberNormal(win);
      broadcast(win);
      persistSoon(win);
    };
    win.on('resize', onChange);
    win.on('move', onChange);
    win.on('maximize', () => {
      onChange();
      try { win.webContents.send(EV.modeChanged, 'maximized'); } catch { /* ignore */ }
    });
    win.on('unmaximize', () => {
      onChange();
      try { win.webContents.send(EV.modeChanged, 'windowed'); } catch { /* ignore */ }
    });
    win.on('enter-full-screen', () => {
      onChange();
      try { win.webContents.send(EV.modeChanged, 'fullscreen'); } catch { /* ignore */ }
    });
    win.on('leave-full-screen', () => {
      onChange();
      try { win.webContents.send(EV.modeChanged, 'windowed'); } catch { /* ignore */ }
    });
    rememberNormal(win);
  }

  return { attachToWindow, describeDisplays, describeWindow, CH, EV };
}

module.exports = { registerWindowIpc, MIN_W, MIN_H, CH, EV };
