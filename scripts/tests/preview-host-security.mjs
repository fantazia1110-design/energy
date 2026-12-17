/** Local smoke test of a proxied host. A login creates a session in a disposable database. */
import assert from 'node:assert/strict';
const base = new URL(process.env.PREVIEW_TEST_BASE_URL || 'http://127.0.0.1:5000');
if (!['127.0.0.1','localhost'].includes(base.hostname) || base.protocol !== 'http:' || process.env.ALLOW_PREVIEW_TEST_WRITES !== '1') throw new Error('Use a disposable local preview and explicit consent');
const host = process.env.PREVIEW_TEST_HOST, email = process.env.PREVIEW_TEST_EMAIL, password = process.env.PREVIEW_TEST_PASSWORD;
if (!host || !/^[a-z0-9.-]+\.e2b\.app$/.test(host) || !email || !password) throw new Error('Provide preview host and disposable test credentials');
const headers = { host, 'x-forwarded-proto':'https' };
const fetchLocal = (path,opts={}) => fetch(new URL(path,base),{redirect:'manual',...opts});
const root = await fetchLocal('/',{headers});
assert.equal(root.status,307);
assert.match(root.headers.get('location') ?? '', /^\/login\?/);
assert.equal((await fetchLocal('/api/raw-materials',{headers})).status,401);
const login = await fetchLocal('/api/auth/login',{method:'POST',headers:{...headers,origin:`https://${host}`,'content-type':'application/json'},body:JSON.stringify({email,password})});
assert.equal(login.status,200);
const cookie=login.headers.get('set-cookie')?.split(';')[0]; assert(cookie);
const materials = await fetchLocal('/api/raw-materials?section=detergents',{headers:{...headers,cookie}});
assert.equal(materials.status,200);
const body = await materials.json(); assert(Array.isArray(body.data) && body.data.length > 0);
console.log('Preview host redirect, login, session and data checks passed');
