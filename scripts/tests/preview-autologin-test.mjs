import assert from 'node:assert/strict';
import {previewAutoLoginAllowed} from '../../src/saas/preview-autologin.mjs';
const env={NODE_ENV:'development',E2B_SANDBOX:'test',BRAVO_PREVIEW_RUNTIME:'1',BRAVO_DEMO_NO_LOGIN:'1',BRAVO_PREVIEW_AUTOLOGIN:'1',BRAVO_PREVIEW_SESSION_TOKEN:'a'.repeat(43)};
assert.equal(previewAutoLoginAllowed(env),true);
for(const [k,v] of [['NODE_ENV','production'],['E2B_SANDBOX',''],['BRAVO_PREVIEW_RUNTIME','0'],['BRAVO_DEMO_NO_LOGIN','0'],['BRAVO_PREVIEW_AUTOLOGIN','0'],['BRAVO_LOCAL_CLIENT_MODE','1'],['BRAVO_SAAS_MODE','1'],['BRAVO_TENANT_ROUTING_REQUIRED','1'],['BRAVO_PREVIEW_SESSION_TOKEN','bad']])assert.equal(previewAutoLoginAllowed({...env,[k]:v}),false,k);
console.log('Preview auto-login is blocked outside explicit disposable sandbox development mode');
