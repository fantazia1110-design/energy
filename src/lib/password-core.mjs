import * as crypto from 'node:crypto';

/**
 * Phase 0.2 — نواة Scrypt المشتركة (JavaScript نقي)
 * مصدر وحيد للخوارزمية — لا تكرار في password.ts ولا في CLI.
 * الصيغة: scrypt$N=32768;r=8;p=1$<saltHex>$<hashHex>
 * الثوابت: N=32768, r=8, p=1, keylen=32, salt=16B, maxmem=64MiB
 */

export const SCRYPT_N = 32768;
export const SCRYPT_R = 8;
export const SCRYPT_P = 1;
export const SCRYPT_KEYLEN = 32;
export const SCRYPT_SALT_BYTES = 16;
export const SCRYPT_MAXMEM = 64 * 1024 * 1024; // 64 MiB

const PREFIX = 'scrypt';

export function formatStoredHash(salt, hash) {
  return `${PREFIX}$N=${SCRYPT_N};r=${SCRYPT_R};p=${SCRYPT_P}$${salt.toString('hex')}$${hash.toString('hex')}`;
}

export function parseStoredHash(stored) {
  const parts = stored.split('$');
  if (parts.length !== 4 || parts[0] !== PREFIX) return null;
  const paramsMatch = parts[1].match(/^N=(\d+);r=(\d+);p=(\d+)$/);
  if (!paramsMatch) return null;
  const n = Number(paramsMatch[1]);
  const r = Number(paramsMatch[2]);
  const p = Number(paramsMatch[3]);
  const salt = Buffer.from(parts[2], 'hex');
  const hash = Buffer.from(parts[3], 'hex');
  if (!salt.length || !hash.length) return null;
  return { salt, hash, n, r, p };
}

function scryptAsync(password, salt, keylen, opts) {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, keylen, opts, (err, derived) => {
      if (err) reject(err);
      else resolve(derived);
    });
  });
}

export class SemaphoreFullError extends Error {
  constructor() {
    super('server busy');
    this.name = 'SemaphoreFullError';
  }
}

const MAX_CONCURRENT_SCRYPT = 2;
let activeScrypt = 0;

async function withScryptPermit(fn) {
  if (activeScrypt >= MAX_CONCURRENT_SCRYPT) throw new SemaphoreFullError();
  activeScrypt++;
  try {
    return await fn();
  } finally {
    activeScrypt--;
  }
}

export function getActiveScryptCount() {
  return activeScrypt;
}

export async function hashPassword(password) {
  const salt = crypto.randomBytes(SCRYPT_SALT_BYTES);
  return withScryptPermit(async () => {
    const hash = await scryptAsync(Buffer.from(password, 'utf8'), salt, SCRYPT_KEYLEN, {
      N: SCRYPT_N,
      r: SCRYPT_R,
      p: SCRYPT_P,
      maxmem: SCRYPT_MAXMEM,
    });
    return formatStoredHash(salt, hash);
  });
}

export async function verifyPassword(password, stored) {
  const parsed = parseStoredHash(stored);
  if (!parsed) return false;
  try {
    return await withScryptPermit(async () => {
      const candidate = await scryptAsync(
        Buffer.from(password, 'utf8'),
        parsed.salt,
        parsed.hash.length,
        { N: parsed.n, r: parsed.r, p: parsed.p, maxmem: SCRYPT_MAXMEM }
      );
      if (candidate.length !== parsed.hash.length) return false;
      return crypto.timingSafeEqual(candidate, parsed.hash);
    });
  } catch (err) {
    if (err instanceof SemaphoreFullError) throw err;
    return false;
  }
}
