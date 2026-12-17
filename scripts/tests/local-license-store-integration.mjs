// Requires a deliberately disposable PostgreSQL database. The test creates tables.
import assert from 'node:assert/strict';
import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import pg from 'pg';
import { ensureLocalInstallation, importLocalLicense, readLocalLicense } from '../../src/local-license/local-store.mjs';
import { issueForActivation } from '../../tools/owner/issue-for-request.mjs';
import { signLocalLicense } from '../../tools/owner/sign-local-license.mjs';
const url=process.env.LOCAL_LICENSE_TEST_DATABASE_URL;
if (process.env.ALLOW_LOCAL_LICENSE_TEST_WRITES!=='1' || !/^postgresql:\/\/user@127\.0\.0\.1:55449\/bravo_license_store_test(?:_[a-z0-9]+)?$/.test(url || '')) throw new Error('Explicit disposable test database required');
const pool=new pg.Pool({connectionString:url,max:12});
try {
 await pool.query(await readFile('scripts/migrations/020_local_license_state.sql','utf8'));
 const requests=await Promise.all(Array.from({length:8},()=>ensureLocalInstallation(pool)));
 assert.equal(new Set(requests.map(r=>r.installationId)).size,1);
 const id=requests[0].installationId;
 const {privateKey,publicKey}=generateKeyPairSync('ed25519');
 const key=privateKey.export({type:'pkcs8',format:'pem'}),publicPem=publicKey.export({type:'spki',format:'pem'});
 const options={trustedKeys:{main:publicPem},today:'2026-03-01'};
 assert.equal(await readLocalLicense(pool,options),null);
 const base={contract:'bravo-local-license',version:1,licenseId:randomUUID(),installationId:id,keyId:'main',plan:'monthly',seats:3,issuedAt:'2026-02-01',startsAt:'2026-02-01',subscriptionEndsAt:'2026-03-31',supportEndsAt:'2026-03-31'};
 const first=issueForActivation(requests[0], {keyId:base.keyId,plan:base.plan,seats:base.seats,issuedAt:base.issuedAt,startsAt:base.startsAt,subscriptionEndsAt:base.subscriptionEndsAt,supportEndsAt:base.supportEndsAt},key);
 base.licenseId=first.payload.licenseId;
 await assert.rejects(importLocalLicense(pool,{...first,payload:{...base,seats:99}},options));
 await assert.rejects(importLocalLicense(pool,signLocalLicense({...base,installationId:randomUUID()},key),options));
 await assert.rejects(importLocalLicense(pool,signLocalLicense({...base,startsAt:'2026-04-01',subscriptionEndsAt:'2026-04-30',supportEndsAt:'2026-04-30'},key),options));
 await assert.rejects(importLocalLicense(pool,signLocalLicense({...base,issuedAt:'2026-03-02'},key),options));
 assert.equal((await importLocalLicense(pool,first,options)).status,'active');
 assert.equal((await readLocalLicense(pool,options)).payload.licenseId,base.licenseId);
 await assert.rejects(importLocalLicense(pool,first,options));
 const renewal={...base,licenseId:randomUUID(),issuedAt:'2026-02-20',subscriptionEndsAt:'2026-04-30',supportEndsAt:'2026-04-30'};
 const signed=signLocalLicense(renewal,key);
 const race=await Promise.allSettled([importLocalLicense(pool,signed,options),importLocalLicense(pool,signed,options)]);
 assert.equal(race.filter(x=>x.status==='fulfilled').length,1);
 assert.equal(race.filter(x=>x.status==='rejected').length,1);
 assert.equal((await readLocalLicense(pool,options)).payload.licenseId,renewal.licenseId);
 await assert.rejects(importLocalLicense(pool,signLocalLicense({...base,licenseId:randomUUID(),issuedAt:'2026-02-21'},key),options));
 assert.equal((await readLocalLicense(pool,{...options,today:'2026-05-01'})).status,'expired');
 assert.equal((await pool.query('SELECT count(*)::int n FROM bravo_local_licenses')).rows[0].n,2);
 const restarted=new pg.Pool({connectionString:url});try {assert.equal((await readLocalLicense(restarted,options)).payload.licenseId,renewal.licenseId)} finally {await restarted.end()}
 const lifetime={...renewal,licenseId:randomUUID(),issuedAt:'2026-02-22',plan:'perpetual',subscriptionEndsAt:null};
 await importLocalLicense(pool,signLocalLicense(lifetime,key),options);
 assert.equal((await readLocalLicense(pool,{...options,today:'2027-01-01'})).status,'active');
 assert.equal((await readLocalLicense(pool,{...options,today:'2027-01-01'})).supportActive,false);
 await assert.rejects(importLocalLicense(pool,signLocalLicense({...renewal,licenseId:randomUUID(),issuedAt:'2026-02-23'},key),options));
 await pool.query("UPDATE bravo_local_licenses SET payload=jsonb_set(payload,'{seats}','50'::jsonb) WHERE license_id=$1",[lifetime.licenseId]);
 await assert.rejects(readLocalLicense(pool,options));
 console.log('Disposable PostgreSQL: stable identity, signatures, rollback guard, renewal race and tamper checks passed');
} finally {await pool.end()}
