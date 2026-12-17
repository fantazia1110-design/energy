import assert from 'node:assert/strict';
import {generateKeyPairSync} from 'node:crypto';
import {parseTrustedKeys} from '../../src/local-license/trusted-keys.mjs';
const pair=generateKeyPairSync('ed25519');const pub=pair.publicKey.export({type:'spki',format:'pem'});const privatePem=pair.privateKey.export({type:'pkcs8',format:'pem'});
assert.equal(parseTrustedKeys(JSON.stringify({owner1:pub})).owner1,pub);
for(const x of [undefined,'',null,'{}','[]','null',JSON.stringify({owner:privatePem}),JSON.stringify({'not valid':pub}), JSON.stringify({owner:'-----BEGIN PUBLIC KEY-----\nnot_a_key\n-----END PUBLIC KEY-----'})]) assert.throws(()=>parseTrustedKeys(x));
const rsa=generateKeyPairSync('rsa',{modulusLength:2048}).publicKey.export({type:'spki',format:'pem'});assert.throws(()=>parseTrustedKeys(JSON.stringify({owner:rsa})));
console.log('Server key registry accepts only configured Ed25519 public keys');
