/** Disposable local demo only: login creates a session in the selected database. */
import assert from 'node:assert/strict';
const base = new URL(process.env.SAAS_TEST_BASE_URL || 'http://127.0.0.1:5000');
if (!['127.0.0.1', 'localhost'].includes(base.hostname) || base.protocol !== 'http:') throw new Error('Only a local disposable server is allowed');
const email = process.env.SAAS_TEST_EMAIL;
const password = process.env.SAAS_TEST_PASSWORD;
if (!email || !password || process.env.ALLOW_SAAS_TEST_WRITES !== '1') throw new Error('Provide test login and ALLOW_SAAS_TEST_WRITES=1');
const request = (path, opts = {}) => fetch(new URL(path, base), { redirect: 'manual', ...opts });
const anonymous = await request('/api/raw-materials');
assert.equal(anonymous.status, 401);
const invalid = await request('/api/raw-materials', { headers: { cookie: 'bravo_session=invalid' } });
assert.equal(invalid.status, 401);
const login = await request('/api/auth/login', { method: 'POST', headers: { origin: base.origin, 'content-type': 'application/json' }, body: JSON.stringify({ email, password }) });
assert.equal(login.status, 200);
const cookie = login.headers.get('set-cookie')?.split(';')[0];
assert(cookie);
const headers = { cookie };
assert.equal((await request('/api/raw-materials', { headers })).status, 200);
assert.equal((await request('/api/unknown-family', { headers })).status, 403);
assert.equal((await request('/api/raw-materials', { method: 'POST', headers: { ...headers, origin: base.origin, 'content-type': 'application/json' }, body: '{}' })).status, 403);
const csrf = await request('/api/auth/csrf', { headers });
assert.equal(csrf.status, 200);
const token = (await csrf.json()).data.csrfToken;
// Ask the authorization endpoint rather than performing a business mutation.
const can = await request('/api/auth/can?path=%2Fapi%2Fraw-materials&method=POST', { headers: { ...headers, origin: base.origin, 'x-csrf-token': token } });
assert.equal((await can.json()).allowed, true);
console.log('SaaS mode HTTP security smoke tests passed');
