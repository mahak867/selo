/* Ed25519 through node:crypto. Error messages here never repeat a key. */
'use strict';
const crypto = require('node:crypto');
const F = require('./format.js');

// The fixed bytes that turn a raw 32-byte Ed25519 key into the form node:crypto reads (RFC 8410).
const PRIVATE_DER = Buffer.from('302e020100300506032b657004220420', 'hex');
const PUBLIC_DER = Buffer.from('302a300506032b6570032100', 'hex');
const SECRET = /^PRIVATE\+KEY\+([^\s+]+)\+([0-9a-f]{8})\+(\S+)$/;

function verify(publicKey, signature, bytes) {
  const key = crypto.createPublicKey({ key: Buffer.concat([PUBLIC_DER, publicKey]), format: 'der', type: 'spki' });
  return crypto.verify(null, bytes, key, signature);
}

function fromSeed(name, seed) {
  const key = crypto.createPrivateKey({ key: Buffer.concat([PRIVATE_DER, seed]), format: 'der', type: 'pkcs8' });
  const publicKey = crypto.createPublicKey(key).export({ format: 'der', type: 'spki' }).subarray(-32);
  const publicLine = F.publicKeyLine(name, publicKey);
  const { id } = F.readPublicKey(publicLine);
  return { name, id, publicLine, signRaw: (bytes) => crypto.sign(null, bytes, key), signLine: (text, time) => F.signatureLine(name, id, time, crypto.sign(null, F.signedBytes(text, time), key)) };
}

// The secret travels as one line: PRIVATE+KEY+name+id+base64(type byte, 32-byte seed).
function readSecret(line) {
  const m = SECRET.exec(String(line || '').trim());
  if (!m) throw new Error('The private key is not in the form that tools/keys/make.js writes.');
  const material = Buffer.from(m[3], 'base64');
  if (material.length !== 33 || material[0] !== F.COSIGNATURE) throw new Error('The private key is damaged or of the wrong kind.');
  const signer = fromSeed(m[1], material.subarray(1));
  if (signer.id !== m[2]) throw new Error('The private key does not match its own id, so part of it was changed or cut off.');
  return signer;
}

function makeKey(name) {
  if (!/^[^\s+]{1,255}$/.test(name)) throw new Error('A key name cannot contain spaces or plus signs.');
  const seed = crypto.randomBytes(32);
  const { publicLine, id } = fromSeed(name, seed);
  return { secretLine: 'PRIVATE+KEY+' + name + '+' + id + '+' + Buffer.concat([Buffer.from([F.COSIGNATURE]), seed]).toString('base64'), publicLine };
}

module.exports = { verify, fromSeed, readSecret, makeKey };
