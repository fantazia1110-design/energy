#!/usr/bin/env node
// Encrypt a verified local snapshot or decrypt it to an archive. Never extracts it.
// Operator provides the 32-byte key in BRAVO_BACKUP_KEY_HEX via a secret manager.
import { spawn, spawnSync } from 'node:child_process';
import { createCipheriv, createDecipheriv, randomBytes, randomUUID } from 'node:crypto';
import { constants, createReadStream, createWriteStream } from 'node:fs';
import { open, link, unlink, realpath, lstat } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

const MAGIC=Buffer.from('BRVBKP01'), HEADER_SIZE=20, TAG_SIZE=16, MAX_SIZE=10*1024*1024*1024;
const verifyScript=fileURLToPath(new URL('./verify-local-backup.mjs',import.meta.url));
const goodKey = key => Buffer.isBuffer(key) && key.length===32;
// Subprocesses do not need encryption keys or database connection strings.
const childEnvironment = () => Object.fromEntries(Object.entries(process.env).filter(([name]) =>
  name !== 'BRAVO_BACKUP_KEY_HEX' && name !== 'BACKUP_COMPANY_DATABASE_URL' && name !== 'BACKUP_CENTRAL_DATABASE_URL'));
async function safeOutput(path) {
  const target=resolve(path), parent=dirname(target);
  const stat=await lstat(parent);
  if (!stat.isDirectory() || stat.isSymbolicLink() || await realpath(parent)!==parent) throw Error('UNSAFE_OUTPUT_DIRECTORY');
  return {target,temporary:join(parent,`.bravo-backup-${randomUUID()}.partial`)};
}
async function publish(file, temporary, target) {
  await file.sync(); await file.close();
  // link refuses an existing destination, without an overwrite race.
  await link(temporary,target);
  await unlink(temporary);
}

export async function sealSnapshot(snapshotDir, outputPath, key) {
  if (!goodKey(key)) throw Error('INVALID_KEY');
  const snapshot=resolve(snapshotDir);
  const verification=spawnSync(process.execPath,[verifyScript,snapshot],{stdio:'ignore',env:childEnvironment()});
  if (verification.error || verification.status!==0) throw Error('INVALID_SNAPSHOT');
  const {target,temporary}=await safeOutput(outputPath);
  let file, child;
  try {
    file=await open(temporary,constants.O_WRONLY|constants.O_CREAT|constants.O_EXCL|constants.O_NOFOLLOW,0o600);
    const nonce=randomBytes(12), header=Buffer.concat([MAGIC,nonce]);
    await file.writeFile(header);
    const cipher=createCipheriv('aes-256-gcm',key,nonce); cipher.setAAD(header);
    child=spawn('tar',['-czf','-','-C',snapshot,'--','company.sql','central.sql','project-files.tar.gz','manifest.json'],{stdio:['ignore','pipe','ignore'],env:childEnvironment()});
    const exit=new Promise((done,reject)=>{ child.once('error',reject); child.once('close',code=>code===0?done():reject(Error('ARCHIVE_FAILED'))); });
    const output=createWriteStream(temporary,{fd:file.fd,autoClose:false,start:HEADER_SIZE});
    await Promise.all([pipeline(child.stdout,cipher,output),exit]);
    if (HEADER_SIZE + output.bytesWritten + TAG_SIZE > MAX_SIZE) throw Error('ARCHIVE_TOO_LARGE');
    await file.write(cipher.getAuthTag(),0,TAG_SIZE,HEADER_SIZE+output.bytesWritten);
    await publish(file,temporary,target); file=undefined;
  } catch(error) {
    child?.kill(); await file?.close().catch(()=>{}); await unlink(temporary).catch(()=>{}); throw error;
  }
}

export async function openSealedSnapshot(inputPath, outputPath, key) {
  if (!goodKey(key)) throw Error('INVALID_KEY');
  const {target,temporary}=await safeOutput(outputPath);
  let input,output;
  try {
    input=await open(resolve(inputPath),constants.O_RDONLY|constants.O_NOFOLLOW);
    const info=await input.stat();
    if (!info.isFile() || info.size<=HEADER_SIZE+TAG_SIZE || info.size>MAX_SIZE) throw Error('INVALID_ARCHIVE');
    const header=Buffer.alloc(HEADER_SIZE),tag=Buffer.alloc(TAG_SIZE);
    if ((await input.read(header,0,HEADER_SIZE,0)).bytesRead!==HEADER_SIZE || !header.subarray(0,8).equals(MAGIC) ||
        (await input.read(tag,0,TAG_SIZE,info.size-TAG_SIZE)).bytesRead!==TAG_SIZE) throw Error('INVALID_ARCHIVE');
    output=await open(temporary,constants.O_WRONLY|constants.O_CREAT|constants.O_EXCL|constants.O_NOFOLLOW,0o600);
    const decipher=createDecipheriv('aes-256-gcm',key,header.subarray(8)); decipher.setAAD(header); decipher.setAuthTag(tag);
    await pipeline(createReadStream(null,{fd:input.fd,autoClose:false,start:HEADER_SIZE,end:info.size-TAG_SIZE-1}),decipher,
      createWriteStream(temporary,{fd:output.fd,autoClose:false}));
    await input.close(); input=undefined;
    await publish(output,temporary,target); output=undefined;
  } catch(error) {
    await input?.close().catch(()=>{}); await output?.close().catch(()=>{}); await unlink(temporary).catch(()=>{});
    throw error;
  }
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const [, , mode, input, output]=process.argv;
  const raw=process.env.BRAVO_BACKUP_KEY_HEX;
  if (!['seal','open'].includes(mode) || !input || !output || process.argv.length!==5 || !/^[0-9a-f]{64}$/i.test(raw??'')) {
    console.error('Set BRAVO_BACKUP_KEY_HEX securely in the environment (64 hex characters). Usage: node scripts/backup-seal.mjs seal|open INPUT OUTPUT'); process.exitCode=1;
  } else {
    try {
      const key=Buffer.from(raw,'hex');
      if(mode==='seal') await sealSnapshot(input,output,key); else await openSealedSnapshot(input,output,key);
      console.log(mode==='seal'?'Encrypted snapshot created.':'Authenticated archive created; it was not extracted or restored.');
    } catch { console.error('Backup operation failed. Inspect the destination and private temporary files before retrying.'); process.exitCode=1; }
  }
}
