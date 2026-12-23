#!/usr/bin/env node
/*
 * The Selo witness. It remembers every signed head it has seen, and will not sign a head that breaks with its memory.
 * One file, no packages, Node 20 or newer. It shares no code with the log it watches.
 *
 *   node witness.js            check the newest head, co-sign it and store it in heads/
 *   node witness.js --first    the same, when heads/ is empty and there is nothing to compare with yet
 *   node witness.js --check    check only: needs no key, so anyone with a copy of this folder can run it
 *
 * Exit code 0: all is well. 1: ALARM, the log broke its promise and the proof is in evidence/. 2: could not check.
 */
'use strict';
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

class Alarm extends Error { constructor(kind, message) { super(message); this.kind = kind; } }
class CannotCheck extends Error {}

// ---------- Bytes: C2SP signed-note, tlog-checkpoint and tlog-cosignature (Ed25519 cosignature/v1) ----------
const sha256 = (...parts) => parts.reduce((h, p) => h.update(p), crypto.createHash('sha256')).digest();
const keyId = (name, material) => sha256(name + '\n', material).subarray(0, 4).toString('hex');

function base64(text) {
  const bytes = Buffer.from(text, 'base64');
  if (bytes.toString('base64') !== text) throw new Error('bad base64');
  return bytes;
}

// name+id+base64(4, public key)
function readPublicKey(line) {
  const [, name, id, rest] = /^([^\s+]+)\+([0-9a-f]{8})\+(\S+)$/.exec(line) || [];
  const material = name ? base64(rest) : Buffer.alloc(0);
  if (material.length !== 33 || material[0] !== 4 || keyId(name, material) !== id) throw new CannotCheck('A public key in config.json is wrong or incomplete.');
  const key = crypto.createPublicKey({ key: Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), material.subarray(1)]), format: 'der', type: 'spki' });
  return { name, id, key, line };
}

// PRIVATE+KEY+name+id+base64(4, seed). Error messages never repeat the key.
function readPrivateKey(line) {
  const [, name, id, rest] = /^PRIVATE\+KEY\+([^\s+]+)\+([0-9a-f]{8})\+(\S+)$/.exec(String(line || '').trim()) || [];
  const material = Buffer.from(rest || '', 'base64');
  if (material.length !== 33 || material[0] !== 4) throw new CannotCheck('WITNESS_PRIVATE_KEY is missing or not in the right form.');
  const key = crypto.createPrivateKey({ key: Buffer.concat([Buffer.from('302e020100300506032b657004220420', 'hex'), material.subarray(1)]), format: 'der', type: 'pkcs8' });
  const pub = Buffer.concat([Buffer.from([4]), crypto.createPublicKey(key).export({ format: 'der', type: 'spki' }).subarray(-32)]);
  if (keyId(name, pub) !== id) throw new CannotCheck('WITNESS_PRIVATE_KEY is damaged.');
  return { name, id, key, line: name + '+' + id + '+' + pub.toString('base64') };
}

const signedBytes = (text, time) => Buffer.from('cosignature/v1\ntime ' + time + '\n' + text);

function readHead(note) {
  const text = String(note);
  const m = /^(([^\s+]+)\n([1-9]\d{0,14})\n(\S{44})\n)\n((?:\u2014 [^\s+]+ \S+\n){1,16})$/.exec(text);
  if (!m) throw new Error('not a signed head');
  const signatures = m[5].split('\n').slice(0, -1).map((line) => {
    const [, name, data] = line.split(' '), bytes = base64(data);
    return { name, id: bytes.subarray(0, 4).toString('hex'), time: bytes.length === 76 ? Number(bytes.readBigUInt64BE(4)) : null, signature: bytes.subarray(12) };
  });
  const root = base64(m[4]);
  if (root.length !== 32) throw new Error('not a signed head');
  return { note: text, text: m[1], origin: m[2], size: Number(m[3]), root, signatures };
}

// The time at which one of these keys signed the head, or null if none of them did.
function signedAt(head, keys) {
  let time = null;
  for (const s of head.signatures) {
    const known = keys.find((k) => k.name === s.name && k.id === s.id);
    if (!known) continue;
    if (s.time === null || !crypto.verify(null, signedBytes(head.text, s.time), known.key, s.signature)) return null;
    time = time === null ? s.time : Math.min(time, s.time);
  }
  return time;
}

function cosign(head, signer, time) {
  const stamp = Buffer.alloc(8);
  stamp.writeBigUInt64BE(BigInt(time));
  const line = Buffer.concat([Buffer.from(signer.id, 'hex'), stamp, crypto.sign(null, signedBytes(head.text, time), signer.key)]);
  return head.note + '\u2014 ' + signer.name + ' ' + line.toString('base64') + '\n';
}

// ---------- Merkle tree: RFC 6962 section 2.1 ----------
const leaf = (page) => sha256(Buffer.from([0]), page);
const node = (left, right) => sha256(Buffer.from([1]), left, right);
function split(n) { let k = 1; while (k * 2 < n) k *= 2; return k; }

function treeRoot(leaves) {
  if (leaves.length === 0) return sha256('');
  if (leaves.length === 1) return leaves[0];
  const k = split(leaves.length);
  return node(treeRoot(leaves.slice(0, k)), treeRoot(leaves.slice(k)));
}

// Rebuilds both roots from the proof, following SUBPROOF in RFC 6962 section 2.1.2 from its last hash backwards.
function isConsistent(oldSize, newSize, oldRoot, newRoot, proof) {
  if (oldSize === newSize) return proof.length === 0 && oldRoot.equals(newRoot);
  const left = proof.slice();
  const take = () => { if (!left.length) throw new Error('short proof'); return left.pop(); };
  function rebuild(m, n, whole) {
    if (m === n) { const h = whole ? oldRoot : take(); return [h, h]; }
    const k = split(n), side = take();
    if (m <= k) { const [o, w] = rebuild(m, k, whole); return [o, node(w, side)]; }
    const [o, w] = rebuild(m - k, n - k, false);
    return [node(side, o), node(side, w)];
  }
  try {
    const [o, w] = rebuild(oldSize, newSize, true);
    return left.length === 0 && o.equals(oldRoot) && w.equals(newRoot);
  } catch { return false; }
}

// ---------- One visit ----------
async function readJson(fetch, url) {
  let r, body;
  try {
    r = await fetch(url, { signal: AbortSignal.timeout(30000), redirect: 'error' });
    body = await r.json();
  } catch { throw new CannotCheck('The log did not give a readable answer: ' + url); }
  if (r.status !== 200) throw new CannotCheck('The log answered ' + r.status + (body && body.error ? ': ' + String(body.error).slice(0, 300) : ''));
  return body;
}

// What the log itself serves today. If these pages give the new root but not the old one, the two signed
// heads and this list prove to anyone that a signed page was changed.
async function collectPages(fetch, config, oldHead, newHead) {
  const pages = [];
  try {
    while (pages.length < newHead.size) {
      const part = (await readJson(fetch, config.log + '?get=pages&start=' + pages.length + '&end=' + Math.min(newHead.size, pages.length + 500))).pages;
      if (!Array.isArray(part) || !part.length) break;
      pages.push(...part.map(String));
    }
  } catch { /* keep what we have */ }
  const gives = (head) => pages.length >= head.size && treeRoot(pages.slice(0, head.size).map(leaf)).equals(head.root);
  return { pages, pagesGiveNewHead: gives(newHead), pagesGiveOldHead: oldHead ? gives(oldHead) : null };
}

async function visit({ config, last, fetch, now }) {
  const logKeys = config.logKeys.map(readPublicKey);
  if (!logKeys.length) throw new CannotCheck('config.json has no log key yet.');
  const answer = await readJson(fetch, config.log);
  const found = { note: String(answer.head).slice(0, 16384), proof: null };
  try {
    let head;
    try { head = found.head = readHead(answer.head); } catch { throw new Alarm('unreadable', 'The log published something that is not a signed head.'); }
    if (head.origin !== config.origin) throw new Alarm('other-log', 'This head belongs to another log: ' + head.origin);
    const time = signedAt(head, logKeys);
    if (time === null) throw new Alarm('bad-signature', 'The newest head is not signed with the log key this witness knows. If the key was replaced on purpose, update logKeys in config.json.');
    if (time > now + 300) throw new CannotCheck('The newest head is dated in the future. Check the clock on this computer.');

    if (last) {
      const lastTime = signedAt(last, logKeys);
      if (head.size < last.size) {
        throw lastTime !== null && time <= lastTime ? new Alarm('replayed', 'The log is showing an old head of ' + head.size + ' pages. This witness has already seen ' + last.size + '.')
          : new Alarm('shrunk', 'The log went from ' + last.size + ' pages to ' + head.size + '. Sealed pages were removed.');
      }
      if (head.size === last.size && !head.root.equals(last.root)) throw new Alarm('forked', 'The log signed two different histories of the same ' + head.size + ' pages.');
      if (lastTime !== null && time < lastTime) throw new Alarm('replayed', 'The log is showing a head that is older than the last one this witness saw.');
      const reply = await readJson(fetch, config.log + '?get=consistency&from=' + last.size + '&to=' + head.size);
      found.proof = reply.proof;
      const proof = (Array.isArray(reply.proof) ? reply.proof : ['']).map((h) => Buffer.from(/^[0-9a-f]{64}$/.test(h) ? h : '', 'hex'));
      // This is the check the whole witness exists for.
      if (!isConsistent(last.size, head.size, last.root, head.root, proof)) throw new Alarm('rewritten', 'The new head does not continue the head of ' + last.size + ' pages that the log signed before. A sealed page was changed.');
    }
    if (now - time > config.maxAgeHours * 3600) throw new CannotCheck('The newest head is ' + Math.floor((now - time) / 3600) + ' hours old. The log has stopped signing.');
    return { head, time };
  } catch (e) {
    e.found = found;
    throw e;
  }
}

// ---------- Files ----------
function lastStored(dir, config) {
  const names = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.txt')).sort() : [];
  if (!names.length) return null;
  const name = names[names.length - 1];
  let head;
  try { head = readHead(fs.readFileSync(path.join(dir, name), 'utf8').replace(/\r\n/g, '\n')); } catch { /* reported below */ }
  if (!head || head.origin !== config.origin || signedAt(head, config.witnessKeys.map(readPublicKey)) === null) {
    throw new CannotCheck('The stored head ' + name + ' was changed: this witness did not sign it as it stands. Restore it from the git history.');
  }
  return head;
}

const stamp = (seconds) => new Date(seconds * 1000).toISOString().slice(0, 19).replace(/:/g, '-') + 'Z';

async function run({ dir, args, env, fetch, now, say }) {
  const headsDir = path.join(dir, 'heads');
  let config, last = null;
  try {
    config = JSON.parse(fs.readFileSync(path.join(dir, 'config.json'), 'utf8'));
    const checkOnly = args.includes('--check');
    const signer = checkOnly ? null : readPrivateKey(env.WITNESS_PRIVATE_KEY);
    if (signer && !config.witnessKeys.includes(signer.line)) throw new CannotCheck('WITNESS_PRIVATE_KEY does not belong to a key listed in witnessKeys in config.json.');
    last = lastStored(headsDir, config);
    if (!last && !args.includes('--first')) throw new CannotCheck('heads/ is empty, so there is nothing to compare with. If this really is the first run, add --first.');
    const { head, time } = await visit({ config, last, fetch, now });
    const summary = head.size + ' pages, signed ' + stamp(time);
    if (checkOnly) { say('OK. ' + (last ? 'The log still continues the stored head of ' + last.size + ' pages. ' : 'The signature is good. ') + 'Newest head: ' + summary); return 0; }
    if (last && last.text === head.text && signedAt(last, config.logKeys.map(readPublicKey)) === time) { say('OK. No new head since the last visit: ' + summary); return 0; }
    fs.mkdirSync(headsDir, { recursive: true });
    const file = path.join(headsDir, stamp(time) + '-' + head.size + '-pages.txt');
    fs.writeFileSync(file, cosign(head, signer, now), { flag: 'wx' }); // never overwrites
    say('OK. Co-signed ' + summary + (last ? '. It continues the head of ' + last.size + ' pages.' : '. First head: nothing earlier to compare it with.'));
    return 0;
  } catch (e) {
    if (!(e instanceof Alarm)) {
      say('COULD NOT CHECK. ' + (e instanceof CannotCheck ? e.message : 'Unexpected error: ' + e.message) + ' Nothing was co-signed.');
      return 2;
    }
    const { found } = e;
    const evidence = {
      alarm: e.kind, explanation: e.message, foundAt: new Date(now * 1000).toISOString(), log: config.log,
      lastHeadThisWitnessSigned: last && last.note, headTheLogShowsNow: found.note, consistencyProofTheLogGave: found.proof,
      ...(found.head ? await collectPages(fetch, config, last, found.head) : {})
    };
    const file = path.join(dir, 'evidence', stamp(now) + '-' + e.kind + '.json');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(evidence, null, 2) + '\n', { flag: 'wx' });
    const confirmed = evidence.pagesGiveNewHead && evidence.pagesGiveOldHead === false && found.head.size >= last.size;
    say('ALARM: ' + e.message + (confirmed ? '\nThe pages the log serves today confirm it: they give the new head but not the old one.' : '') + '\nNothing was co-signed. Evidence saved in ' + path.relative(dir, file).replace(/\\/g, '/') + '. Do not delete it.');
    return 1;
  }
}

module.exports = { run, isConsistent, treeRoot, leaf, readHead, readPublicKey, signedAt };
if (require.main === module) {
  run({ dir: __dirname, args: process.argv.slice(2), env: process.env, fetch, now: Math.floor(Date.now() / 1000), say: console.log })
    .then((code) => { process.exitCode = code; });
}
