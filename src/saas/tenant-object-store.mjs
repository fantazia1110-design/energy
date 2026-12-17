// Experimental local object storage primitive. The caller MUST authenticate and authorize
// the tenant identity; these opaque IDs are not access tokens. Never use a public web root.
import { randomUUID, randomBytes, hkdfSync, createCipheriv, createDecipheriv } from 'node:crypto';
import { constants } from 'node:fs';
import { lstat, realpath, mkdir, open, link, unlink } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_BYTES = 10 * 1024 * 1024;
const MAGIC = Buffer.from('BRVOBJ01');
const OVERHEAD = MAGIC.length + 12 + 16;
const tenantKey = (master, tenant) => Buffer.from(hkdfSync('sha256', master, Buffer.from(tenant), Buffer.from('bravo-tenant-object-v1'), 32));
const associatedData = (tenant, objectId) => Buffer.from(`bravo-tenant-object-v1:${tenant}:${objectId}`);
const checkId = id => {
  if (typeof id !== 'string' || !UUID.test(id)) throw new Error('INVALID_OBJECT_IDENTITY');
  return id.toLowerCase();
};

async function checkDirectory(path) {
  const info = await lstat(path);
  if (!info.isDirectory() || info.isSymbolicLink() || (info.mode & 0o077) !== 0 ||
      (typeof process.getuid === 'function' && info.uid !== process.getuid()) || await realpath(path) !== path) {
    throw new Error('UNSAFE_STORAGE_DIRECTORY');
  }
}

/**
 * A private, pre-created root is mandatory. This prototype assumes no other local
 * process can modify that root. Use an isolated object service for hostile hosts or
 * multiple application users; filesystem path checks cannot replace OS isolation.
 */
export async function createTenantObjectStore(rootPath, masterKey) {
  if (typeof rootPath !== 'string' || !rootPath || !constants.O_NOFOLLOW) throw new Error('UNSUPPORTED_STORAGE_CONFIGURATION');
  if (!Buffer.isBuffer(masterKey) || masterKey.length !== 32) throw new Error('INVALID_STORAGE_KEY');
  // Keep a private copy; callers cannot silently mutate the active key.
  const key = Buffer.from(masterKey);
  const root = resolve(rootPath);
  await checkDirectory(root);
  async function tenantDirectory(tenantId, create) {
    const dir = join(root, checkId(tenantId));
    await checkDirectory(root);
    if (create) {
      try { await mkdir(dir, { mode: 0o700 }); } catch (error) { if (error.code !== 'EEXIST') throw error; }
    }
    await checkDirectory(dir);
    return dir;
  }
  return Object.freeze({
    async put(tenantId, bytes) {
      if (!Buffer.isBuffer(bytes) || bytes.length === 0 || bytes.length > MAX_BYTES) throw new Error('INVALID_OBJECT_SIZE');
      const tenant = checkId(tenantId);
      const dir = await tenantDirectory(tenant, true);
      const objectId = randomUUID();
      const nonce = randomBytes(12);
      const cipher = createCipheriv('aes-256-gcm', tenantKey(key, tenant), nonce);
      cipher.setAAD(associatedData(tenant, objectId));
      const encrypted = Buffer.concat([cipher.update(bytes), cipher.final()]);
      const envelope = Buffer.concat([MAGIC, nonce, cipher.getAuthTag(), encrypted]);
      const temporary = join(dir, `.pending-${randomUUID()}`);
      const target = join(dir, objectId);
      let file;
      try {
        file = await open(temporary, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW, 0o600);
        await file.writeFile(envelope);
        await file.sync();
        await file.close(); file = undefined;
        // link fails if the destination already exists; no overwrite is possible.
        await link(temporary, target);
        await unlink(temporary);
        return { objectId, size: bytes.length };
      } catch (error) {
        await file?.close().catch(() => {});
        await unlink(temporary).catch(() => {});
        throw error;
      }
    },
    async get(tenantId, objectId) {
      const tenant = checkId(tenantId);
      const id = checkId(objectId);
      const dir = await tenantDirectory(tenant, false);
      const file = await open(join(dir, id), constants.O_RDONLY | constants.O_NOFOLLOW);
      try {
        const info = await file.stat();
        if (!info.isFile() || info.nlink !== 1 || info.size <= OVERHEAD || info.size > MAX_BYTES + OVERHEAD || (info.mode & 0o077) !== 0 ||
            (typeof process.getuid === 'function' && info.uid !== process.getuid())) throw new Error('UNSAFE_OBJECT');
        // Bound memory even if another local process changes the file after stat.
        const buffer = Buffer.alloc(info.size + 1);
        let length = 0;
        while (length < buffer.length) {
          const { bytesRead } = await file.read(buffer, length, buffer.length - length, length);
          if (!bytesRead) break;
          length += bytesRead;
        }
        if (length !== info.size) throw new Error('INVALID_OBJECT');
        const envelope = buffer.subarray(0, length);
        if (!envelope.subarray(0, MAGIC.length).equals(MAGIC)) throw new Error('INVALID_OBJECT');
        const nonce = envelope.subarray(MAGIC.length, MAGIC.length + 12);
        const tag = envelope.subarray(MAGIC.length + 12, OVERHEAD);
        try {
          const decipher = createDecipheriv('aes-256-gcm', tenantKey(key, tenant), nonce);
          decipher.setAAD(associatedData(tenant, id));
          decipher.setAuthTag(tag);
          return Buffer.concat([decipher.update(envelope.subarray(OVERHEAD)), decipher.final()]);
        } catch { throw new Error('INVALID_OBJECT'); }
      } finally { await file.close(); }
    },
  });
}
