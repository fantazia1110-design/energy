'use strict';

/**
 * BRAVO — حفظ واستعادة حالة النافذة (المرحلة أ)
 *
 * يحفظ في userData/window-state.json:
 *   { mode, width, height, x, y, displayId }
 *
 * قواعد السلامة عند الاستعادة:
 *  - إن كانت الشاشة المخزّنة لم تعد موجودة، نرجع للشاشة الأساسية.
 *  - إن خرجت الأبعاد عن مساحة العمل، نقصّها لتلائمها.
 *  - إن خرج الموضع عن حدود أي شاشة، نوسّط النافذة.
 *  - لا نثق أبدًا بالملف: كل حقل يُتحقّق منه ويُعامَل كمدخل غير موثوق.
 */

const fs = require('fs');
const path = require('path');

const STATE_FILE = 'window-state.json';
const VALID_MODES = new Set(['windowed', 'maximized', 'fullscreen']);

const DEFAULTS = Object.freeze({
  mode: 'windowed',
  width: 1280,
  height: 800,
  x: null,
  y: null,
  displayId: null,
});

function isFiniteInt(v) {
  return typeof v === 'number' && Number.isFinite(v) && Number.isInteger(v);
}

/** يقرأ الحالة من القرص بأمان: أي فشل => الافتراضي */
function readState(userDataPath) {
  try {
    const file = path.join(userDataPath, STATE_FILE);
    if (!fs.existsSync(file)) return { ...DEFAULTS };
    const raw = fs.readFileSync(file, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULTS };

    const mode = VALID_MODES.has(parsed.mode) ? parsed.mode : DEFAULTS.mode;
    const width = isFiniteInt(parsed.width) && parsed.width > 0 ? parsed.width : DEFAULTS.width;
    const height = isFiniteInt(parsed.height) && parsed.height > 0 ? parsed.height : DEFAULTS.height;
    const x = isFiniteInt(parsed.x) ? parsed.x : null;
    const y = isFiniteInt(parsed.y) ? parsed.y : null;
    const displayId = isFiniteInt(parsed.displayId) ? parsed.displayId : null;

    return { mode, width, height, x, y, displayId };
  } catch {
    return { ...DEFAULTS };
  }
}

/** يكتب الحالة بأمان: أي فشل لا يكسر التطبيق */
function writeState(userDataPath, state) {
  try {
    if (!userDataPath) return false;
    fs.mkdirSync(userDataPath, { recursive: true });
    const file = path.join(userDataPath, STATE_FILE);
    const payload = JSON.stringify(
      {
        mode: VALID_MODES.has(state.mode) ? state.mode : DEFAULTS.mode,
        width: isFiniteInt(state.width) ? state.width : DEFAULTS.width,
        height: isFiniteInt(state.height) ? state.height : DEFAULTS.height,
        x: isFiniteInt(state.x) ? state.x : null,
        y: isFiniteInt(state.y) ? state.y : null,
        displayId: isFiniteInt(state.displayId) ? state.displayId : null,
      },
      null,
      2,
    );
    const tmp = `${file}.tmp`;
    fs.writeFileSync(tmp, payload, 'utf8');
    fs.renameSync(tmp, file); // كتابة ذرّية: لا ملف نصف مكتوب
    return true;
  } catch {
    return false;
  }
}

module.exports = { readState, writeState, DEFAULTS, VALID_MODES, STATE_FILE };
