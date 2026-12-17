import assert from 'node:assert/strict';
import { randomUUID, randomBytes } from 'node:crypto';
import { mkdtemp, mkdir, chmod, rm, symlink, writeFile, readFile, copyFile, readdir, link } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createTenantObjectStore } from '../../src/saas/tenant-object-store.mjs';

const sandbox = await mkdtemp(join(tmpdir(), 'bravo-object-test-'));
try {
  const root=join(sandbox,'private'); await mkdir(root,{mode:0o700});
  const master=randomBytes(32);
  await assert.rejects(createTenantObjectStore(root),/INVALID_STORAGE_KEY/);
  await assert.rejects(createTenantObjectStore(root,Buffer.alloc(31)),/INVALID_STORAGE_KEY/);
  const store=await createTenantObjectStore(root,master);
  const a=randomUUID(), b=randomUUID();
  const objects=await Promise.all(Array.from({length:20},(_,i)=>store.put(a,Buffer.from(`content-${i}`))));
  assert.equal(new Set(objects.map(x=>x.objectId)).size,20);
  for (let i=0;i<objects.length;i++) assert.equal((await store.get(a,objects[i].objectId)).toString(),`content-${i}`);
  const mutableKey=Buffer.from(master); const reopened=await createTenantObjectStore(root,mutableKey); mutableKey.fill(0);
  assert.equal((await reopened.get(a.toUpperCase(),objects[0].objectId.toUpperCase())).toString(),'content-0');
  const disk=await readFile(join(root,a,objects[0].objectId)); assert(!disk.includes(Buffer.from('content-0')));
  const wrongKey=await createTenantObjectStore(root,randomBytes(32));
  await assert.rejects(wrongKey.get(a,objects[0].objectId),/INVALID_OBJECT/);
  await store.put(b,Buffer.from('other'));
  await assert.rejects(store.get(b,objects[0].objectId));
  await copyFile(join(root,a,objects[0].objectId),join(root,b,objects[0].objectId));
  await assert.rejects(store.get(b,objects[0].objectId),/INVALID_OBJECT/);
  const copiedId=randomUUID(); await copyFile(join(root,a,objects[0].objectId),join(root,a,copiedId));
  await assert.rejects(store.get(a,copiedId),/INVALID_OBJECT/);
  const tampered=Buffer.from(await readFile(join(root,a,objects[2].objectId))); tampered[tampered.length-1]^=1;
  await writeFile(join(root,a,objects[2].objectId),tampered); await assert.rejects(store.get(a,objects[2].objectId),/INVALID_OBJECT/);
  for (const id of ['../other','a/b','',randomUUID()+'/..']) {
    await assert.rejects(store.put(id,Buffer.from('x')),/INVALID_OBJECT_IDENTITY/);
    await assert.rejects(store.get(a,id),/INVALID_OBJECT_IDENTITY/);
  }
  await assert.rejects(store.put(a,Buffer.alloc(0)),/INVALID_OBJECT_SIZE/);
  await assert.rejects(store.put(a,Buffer.alloc(10*1024*1024+1)),/INVALID_OBJECT_SIZE/);
  await assert.rejects(store.put(a,'not a buffer'),/INVALID_OBJECT_SIZE/);
  assert(!(await readdir(join(root,a))).some(x=>x.startsWith('.pending-')));
  const outside=join(sandbox,'outside'); await mkdir(outside,{mode:0o700});
  const c=randomUUID(); await symlink(outside,join(root,c));
  await assert.rejects(store.put(c,Buffer.from('no')));
  const symlinkObject=randomUUID(); await writeFile(join(outside,'secret'),'secret',{mode:0o600});
  await symlink(join(outside,'secret'),join(root,a,symlinkObject));
  await assert.rejects(store.get(a,symlinkObject));
  const hardlinked=randomUUID(); await link(join(root,a,objects[0].objectId),join(root,a,hardlinked));
  await assert.rejects(store.get(a,hardlinked),/UNSAFE_OBJECT/);
  await chmod(join(root,a,objects[1].objectId),0o644); await assert.rejects(store.get(a,objects[1].objectId),/UNSAFE_OBJECT/);
  const rootLink=join(sandbox,'link'); await symlink(root,rootLink); await assert.rejects(createTenantObjectStore(rootLink,master));
  await chmod(root,0o755); await assert.rejects(createTenantObjectStore(root,master),/UNSAFE_STORAGE_DIRECTORY/);
  console.log('Tenant object storage isolation and safety tests passed');
} finally { await rm(sandbox,{recursive:true,force:true}); }
