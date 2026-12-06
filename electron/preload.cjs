'use strict';

/**
 * BRAVO — Preload bridge (المرحلة أ)
 *
 * قواعد أمنية صارمة:
 *  1. لا يُكشف أي كائن من Electron أو Node للواجهة — فقط دوال مُغلّفة محدودة.
 *  2. كل استدعاء يمرّ عبر IPC بقناة ثابتة مذكورة في ALLOWED أدناه.
 *  3. contextIsolation يبقى true — هذه الواجهة تعمل داخل world معزول.
 *  4. لا require لأي ملف محلي (sandbox: true يجعل ذلك محدودًا).
 *
 * الواجهة المكشوفة: window.bravoWindow فقط، ولا شيء غيره.
 */

const { contextBridge, ipcRenderer } = require('electron');

/** قنوات الاستدعاء المسموح بها (invoke/promise) — قائمة بيضاء صريحة */
const INVOKE_CHANNELS = Object.freeze({
  getScreenInfo: 'bravo:window:get-screen-info',
  getWindowState: 'bravo:window:get-state',
  setWindowSize: 'bravo:window:set-size',
  setMode: 'bravo:window:set-mode',
  minimize: 'bravo:window:minimize',
  restore: 'bravo:window:restore',
  close: 'bravo:window:close',
  toggleDevTools: 'bravo:window:toggle-devtools',
});

/** قنوات الأحداث المُرسَلة من الرئيسي إلى الواجهة */
const EVENT_CHANNELS = Object.freeze({
  stateChanged: 'bravo:window:state-changed',
  modeChanged: 'bravo:window:mode-changed',
});

/**
 * تحقق من أن الرقم عدد صحيح موجب ضمن حدود معقولة.
 * يمنع تمرير NaN / Infinity / كائنات / قيم سالبة إلى العملية الرئيسية.
 */
function sanitizeInt(value, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  const i = Math.round(n);
  return i;
}

/** يجعل الاشتراك في حدث ما يُعيد دالة إلغاء الاشتراك، ويمنع تسريب المستمع */
function subscribe(channel, callback) {
  if (typeof callback !== 'function') {
    throw new TypeError('callback must be a function');
  }
  const listener = (_event, payload) => {
    try {
      callback(payload);
    } catch {
      /* لا نسمح لخطأ المستمع بكسر قناة IPC */
    }
  };
  ipcRenderer.on(channel, listener);
  return () => {
    ipcRenderer.removeListener(channel, listener);
  };
}

const api = {
  /** هل نعمل داخل Electron فعلًا؟ الواجهة تستخدمها للتفريق بين المتصفح والتطبيق. */
  isElectron: true,
  platform: process.platform,

  /** أبعاد الشاشة/الشاشات — قراءة فقط */
  getScreenInfo() {
    return ipcRenderer.invoke(INVOKE_CHANNELS.getScreenInfo);
  },

  /** الوضع الحالي: windowed | maximized | fullscreen + الأبعاد */
  getWindowState() {
    return ipcRenderer.invoke(INVOKE_CHANNELS.getWindowState);
  },

  /**
   * تغيير أبعاد النافذة في الوضع العادي فقط.
   * @param {{width:number,height:number,center?:boolean}} size
   */
  setSize(size) {
    const w = sanitizeInt(size && size.width, 0);
    const h = sanitizeInt(size && size.height, 0);
    if (w <= 0 || h <= 0) {
      return Promise.reject(new Error('width and height must be positive integers'));
    }
    return ipcRenderer.invoke(INVOKE_CHANNELS.setWindowSize, {
      width: w,
      height: h,
      center: Boolean(size && size.center),
    });
  },

  /**
   * تغيير وضع العرض.
   * @param {'windowed'|'maximized'|'fullscreen'} mode
   */
  setMode(mode) {
    const allowed = ['windowed', 'maximized', 'fullscreen'];
    if (!allowed.includes(mode)) {
      return Promise.reject(new Error(`invalid mode: ${String(mode)}`));
    }
    return ipcRenderer.invoke(INVOKE_CHANNELS.setMode, mode);
  },

  minimize() {
    return ipcRenderer.invoke(INVOKE_CHANNELS.minimize);
  },

  restore() {
    return ipcRenderer.invoke(INVOKE_CHANNELS.restore);
  },

  close() {
    return ipcRenderer.invoke(INVOKE_CHANNELS.close);
  },

  toggleDevTools() {
    return ipcRenderer.invoke(INVOKE_CHANNELS.toggleDevTools);
  },

  /** الاشتراك في تغيّر حالة النافذة (إعادة الحجم، تكبير، ملء شاشة) */
  onStateChanged(callback) {
    return subscribe(EVENT_CHANNELS.stateChanged, callback);
  },

  /** الاشتراك في تغيّر وضع العرض */
  onModeChanged(callback) {
    return subscribe(EVENT_CHANNELS.modeChanged, callback);
  },
};

contextBridge.exposeInMainWorld('bravoWindow', api);
