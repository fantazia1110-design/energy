import assert from 'node:assert/strict';
import { localClientMode, localClientConflict, localClientBlockedPath } from '../../src/saas/local-client-policy.mjs';
assert.equal(localClientMode({}),false);assert.equal(localClientMode({BRAVO_LOCAL_CLIENT_MODE:'1'}),true);
for(const key of ['BRAVO_SAAS_MODE','BRAVO_TENANT_ROUTING_REQUIRED','BRAVO_TENANT_PILOT_API','BRAVO_PLATFORM_API','BRAVO_PREVIEW','BRAVO_PREVIEW_RUNTIME','BRAVO_DEMO_NO_LOGIN']) {
 assert.equal(localClientConflict({BRAVO_LOCAL_CLIENT_MODE:'1',[key]:'1'}),true,key);
 assert.equal(localClientConflict({[key]:'1'}),false,key);
}
assert.equal(localClientConflict({BRAVO_LOCAL_CLIENT_MODE:'1'}),false);
for(const path of ['/platform','/platform/login','/api/platform','/api/platform/tenants','/api/tenant-pilot/raw-materials','/%70latform/login','/api%2fplatform/login','/foo\\bar','/bad%zz']) assert(localClientBlockedPath(path),path);
for(const path of ['/login','/api/customers','/perfumes','/api/platformer','/platforms','/']) assert.equal(localClientBlockedPath(path),false,path);
console.log('Local client owner path and conflicting mode guards passed');
