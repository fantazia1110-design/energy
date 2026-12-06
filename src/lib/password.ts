/**
 * Phase 0.1 — واجهة TypeScript للنافذة المركزية في password-core.mjs
 * (الخوارزمية في مكان واحد — لا تكرار)
 */

export {
  SCRYPT_N,
  SCRYPT_R,
  SCRYPT_P,
  SCRYPT_KEYLEN,
  SCRYPT_SALT_BYTES,
  SCRYPT_MAXMEM,
} from './password-core.mjs';
export {
  formatStoredHash,
  getActiveScryptCount,
  hashPassword,
  SemaphoreFullError,
  verifyPassword,
} from './password-core.mjs';
export type { ParsedStoredHash } from './password-core.mjs';
