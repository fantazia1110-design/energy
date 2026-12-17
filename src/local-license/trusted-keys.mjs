import { createPublicKey } from 'node:crypto';
const KEY_ID = /^[a-zA-Z0-9_-]{1,64}$/;
// Server operator configuration only; never accept keys from a request or license file.
export function parseTrustedKeys(raw) {
  if (typeof raw !== 'string' || Buffer.byteLength(raw,'utf8') > 16384) throw new Error('Invalid trusted key configuration');
  let parsed;
  try { parsed=JSON.parse(raw); } catch { throw new Error('Invalid trusted key configuration'); }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Invalid trusted key configuration');
  const entries=Object.entries(parsed);
  if (!entries.length || entries.length > 8) throw new Error('Invalid trusted key configuration');
  const keys=Object.create(null);
  for (const [id,pem] of entries) {
    if (!KEY_ID.test(id) || typeof pem !== 'string' || pem.length>1024 || !/^-----BEGIN PUBLIC KEY-----\r?\n[A-Za-z0-9+/=\r\n]+-----END PUBLIC KEY-----\r?\n?$/.test(pem)) throw new Error('Invalid trusted key configuration');
    let key;
    try { key=createPublicKey(pem); } catch { throw new Error('Invalid trusted key configuration'); }
    if (key.asymmetricKeyType !== 'ed25519') throw new Error('Invalid trusted key configuration');
    keys[id]=pem;
  }
  return keys;
}
