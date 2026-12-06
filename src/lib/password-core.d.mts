export declare const SCRYPT_N: number;
export declare const SCRYPT_R: number;
export declare const SCRYPT_P: number;
export declare const SCRYPT_KEYLEN: number;
export declare const SCRYPT_SALT_BYTES: number;
export declare const SCRYPT_MAXMEM: number;
export declare function formatStoredHash(salt: Buffer, hash: Buffer): string;
export interface ParsedStoredHash {
  salt: Buffer;
  hash: Buffer;
  n: number;
  r: number;
  p: number;
}
export declare function parseStoredHash(stored: string): ParsedStoredHash | null;
export declare class SemaphoreFullError extends Error {}
export declare function getActiveScryptCount(): number;
export declare function hashPassword(password: string): Promise<string>;
export declare function verifyPassword(password: string, stored: string): Promise<boolean>;
