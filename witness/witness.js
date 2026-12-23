#!/usr/bin/env node
/*
 * The Selo witness. It remembers every signed head it has seen, and will not sign a head that breaks with its memory.
 * One file, no packages, Node 20 or newer. It shares no code with the log it watches.
 *
 *   node witness.js            check the newest head, co-sign it and store it in heads/
 *   node witness.js --first    the same, when heads/ is empty and there is nothing to compare with yet
 *   node witness.js --check    check only: needs no key, so anyone with a copy of this folder can run it
 *
 * Exit code 0: all is well. 1: ALARM, the log broke its promise and what it showed is in evidence/. 2: could not check.
 * Every visit with a key also rewrites last-visit.txt, so a witness that has stopped can be noticed.
 */
'use strict';
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

class Alarm extends Error { constructor(kind, message) { super(message); this.kind = kind; } }
class CannotCheck extends Error {}

// The log is not trusted, so neither is the size or the speed of its answers. All visits end well inside the 5 minutes
// that the scheduled job allows: two short answers of 30 seconds at most, then the pages in 2 minutes.
const LIMITS = { answerBytes: 256 * 1024, answerMs: 30000, pagesBytes: 64 * 1024 * 1024, pagesMs: 120000 };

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
    return { line, name, id: bytes.subarray(0, 4).toString('hex'), time: bytes.length === 76 ? Number(bytes.readBigUInt64BE(4)) : null, signature: bytes.subarray(12) };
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

// What the witness stores: the signed text, one checked signature for each log key, and its own signature. Any other line
// the log added is left out, because a false line in this witness's name would make its own memory look damaged.
function cosign(head, logKeys, signer, time) {
  const kept = logKeys.map((k) => head.signatures.filter((s) => s.name === k.name && s.id === k.id).sort((x, y) => x.time - y.time)[0]).filter(Boolean);
  const stamp = Buffer.alloc(8);
  stamp.writeBigUInt64BE(BigInt(time));
  const own = Buffer.concat([Buffer.from(signer.id, 'hex'), stamp, crypto.sign(null, signedBytes(head.text, time), signer.key)]);
  return head.text + '\n' + kept.map((s) => s.line + '\n').join('') + '\u2014 ' + signer.name + ' ' + own.toString('base64') + '\n';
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
async function readJson(fetch, url, maxBytes, ms) {
  let status, body;
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(Math.max(1, Math.ceil(ms))), redirect: 'error' });
    const chunks = [];
    let size = 0;
    for await (const chunk of r.body) {
      if ((size += chunk.length) > maxBytes) throw new Error('too large'); // leaving the loop also closes the connection
      chunks.push(chunk);
    }
    status = r.status;
    body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch { throw new CannotCheck('The log did not give a readable answer in time: ' + url); }
  if (status !== 200) throw new CannotCheck('The log answered ' + status + (body && body.error ? ': ' + String(body.error).slice(0, 300) : ''));
  if (!body || typeof body !== 'object') throw new CannotCheck('The log did not give a readable answer: ' + url);
  return body;
}

// What the log itself serves today, as far as the limits allow.
async function collectPages(fetch, config, oldHead, newHead, limits) {
  const pages = [], deadline = Date.now() + limits.pagesMs;
  let bytes = 0;
  try {
    while (pages.length < newHead.size) {
      const url = config.log + '?get=pages&start=' + pages.length + '&end=' + Math.min(newHead.size, pages.length + 500);
      const part = (await readJson(fetch, url, limits.pagesBytes - bytes, Math.min(limits.answerMs, deadline - Date.now()))).pages;
      if (!Array.isArray(part) || !part.length) break;
      for (const page of part) { pages.push(String(page)); bytes += Buffer.byteLength(pages[pages.length - 1]) + 3; }
    }
  } catch { /* keep what we have */ }
  const gives = (head) => pages.length >= head.size && treeRoot(pages.slice(0, head.size).map(leaf)).equals(head.root);
  return { pages, pagesGiveNewHead: gives(newHead), pagesGiveOldHead: oldHead ? gives(oldHead) : null };
}

async function visit({ config, last, fetch, now, limits }) {
  const logKeys = config.logKeys.map(readPublicKey);
  if (!logKeys.length) throw new CannotCheck('config.json has no log key yet.');
  const answer = await readJson(fetch, config.log, limits.answerBytes, limits.answerMs);
  const found = { note: String(answer.head), proof: null };
  try {
    let head;
    try { head = readHead(answer.head); } catch { throw new Alarm('unreadable', 'The log published something that is not a signed head.'); }
    if (head.origin !== config.origin) throw new Alarm('other-log', 'This head belongs to another log: ' + head.origin);
    const time = signedAt(head, logKeys);
    if (time === null) throw new Alarm('bad-signature', 'The newest head is not signed with the log key this witness knows. If the key was replaced on purpose, update logKeys in config.json.');
    found.head = head; // from here on the log cannot deny it

    // History first. A wrong date must never be a way to hide a broken history.
    if (last) {
      const lastTime = signedAt(last, logKeys);
      if (head.size < last.size) {
        throw lastTime !== null && time <= lastTime ? new Alarm('replayed', 'The log is showing an old head of ' + head.size + ' pages. This witness has already seen ' + last.size + '.')
          : new Alarm('shrunk', 'The log went from ' + last.size + ' pages to ' + head.size + '. Sealed pages were removed.');
      }
      if (head.size === last.size && !head.root.equals(last.root)) throw new Alarm('forked', 'The log signed two different histories of the same ' + head.size + ' pages.');
      if (lastTime !== null && time < lastTime) throw new Alarm('replayed', 'The log is showing a head that is older than the last one this witness saw.');
      if (head.size > last.size) {
        const unproven = 'does not show that the new head of ' + head.size + ' pages continues the head of ' + last.size + ' that the log signed before';
        let reply;
        try { reply = await readJson(fetch, config.log + '?get=consistency&from=' + last.size + '&to=' + head.size, limits.answerBytes, limits.answerMs); } catch (e) {
          e.message = 'The log signed a new head but ' + unproven + '. ' + e.message;
          e.keep = true;
          throw e;
        }
        found.proof = reply.proof === undefined ? null : reply.proof;
        const proof = (Array.isArray(reply.proof) ? reply.proof : ['']).map((h) => Buffer.from(/^[0-9a-f]{64}$/.test(h) ? h : '', 'hex'));
        // This is the check the whole witness exists for.
        const proven = isConsistent(last.size, head.size, last.root, head.root, proof);
        if (!proven) throw new Alarm('unproven', 'The proof the log gave ' + unproven + '.');
      }
    }
    if (time > now + 300) throw new CannotCheck('The newest head is dated in the future. Check the clock on this computer.');
    if (now - time > config.maxAgeHours * 3600) throw new CannotCheck('The newest head is ' + Math.floor((now - time) / 3600) + ' hours old. The log has stopped signing.');
    return { head, time };
  } catch (e) {
    e.found = found;
    throw e;
  }
}

// ---------- Files ----------
// Every stored head must still carry this witness's signature. The newest is the one with the most pages, and of those
// the one signed last. File names decide nothing.
function lastStored(dir, config) {
  const names = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.txt')) : [];
  const ownKeys = config.witnessKeys.map(readPublicKey);
  let last = null;
  for (const name of names) {
    let head, seen = null;
    try { head = readHead(fs.readFileSync(path.join(dir, name), 'utf8').replace(/\r\n/g, '\n')); seen = signedAt(head, ownKeys); } catch { /* reported below */ }
    if (seen === null || head.origin !== config.origin) {
      throw new CannotCheck('The stored head ' + name + ' was changed: this witness did not sign it as it stands. Restore it from the git history.');
    }
    if (!last || head.size > last.head.size || (head.size === last.head.size && seen > last.seen)) last = { head, seen };
  }
  return last && last.head;
}

const stamp = (seconds) => new Date(seconds * 1000).toISOString().slice(0, 19).replace(/:/g, '-') + 'Z';

// Some of these words come from the log. On one plain line they cannot pose as a command to the job that runs this file.
const plain = (text) => text.replace(/[^\x20-\x7e]+/g, ' ');

async function run(options) {
  const { dir, args, now, say } = options;
  const lines = [];
  const code = await check({ ...options, limits: { ...LIMITS, ...options.limits }, say: (text) => { lines.push(plain(text)); say(plain(text)); } });
  if (!args.includes('--check')) fs.writeFileSync(path.join(dir, 'last-visit.txt'), new Date(now * 1000).toISOString() + ' exit code ' + code + '\n' + lines.join('\n') + '\n');
  return code;
}

// Written at once, before anything slow, and again when there is more to say.
function evidenceFile(dir, now) {
  const folder = path.join(dir, 'evidence');
  fs.mkdirSync(folder, { recursive: true });
  let file, n = 1;
  do { file = path.join(folder, stamp(now) + (n > 1 ? '-' + n : '') + '.json'); n++; } while (fs.existsSync(file));
  return { name: path.relative(dir, file).replace(/\\/g, '/'), save(evidence) { fs.writeFileSync(file + '.part', JSON.stringify(evidence, null, 2) + '\n'); fs.renameSync(file + '.part', file); } };
}

async function check({ dir, args, env, fetch, now, say, limits }) {
  const headsDir = path.join(dir, 'heads');
  let config, last = null;
  try {
    config = JSON.parse(fs.readFileSync(path.join(dir, 'config.json'), 'utf8'));
    const checkOnly = args.includes('--check');
    const signer = checkOnly ? null : readPrivateKey(env.WITNESS_PRIVATE_KEY);
    if (signer && !config.witnessKeys.includes(signer.line)) throw new CannotCheck('WITNESS_PRIVATE_KEY does not belong to a key listed in witnessKeys in config.json.');
    last = lastStored(headsDir, config);
    if (!last && !args.includes('--first')) throw new CannotCheck('heads/ is empty, so there is nothing to compare with. If this really is the first run, add --first.');
    const { head, time } = await visit({ config, last, fetch, now, limits });
    const summary = head.size + ' pages, signed ' + stamp(time);
    if (checkOnly) { say('OK. ' + (last ? 'The log still continues the stored head of ' + last.size + ' pages. ' : 'The signature is good. ') + 'Newest head: ' + summary); return 0; }
    if (last && last.text === head.text && signedAt(last, config.logKeys.map(readPublicKey)) === time) { say('OK. No new head since the last visit: ' + summary); return 0; }
    fs.mkdirSync(headsDir, { recursive: true });
    const file = path.join(headsDir, stamp(time) + '-' + head.size + '-pages.txt');
    fs.writeFileSync(file, cosign(head, config.logKeys.map(readPublicKey), signer, now), { flag: 'wx' }); // never overwrites
    say('OK. Co-signed ' + summary + (last ? '. It continues the head of ' + last.size + ' pages.' : '. First head: nothing earlier to compare it with.'));
    return 0;
  } catch (e) {
    if (!(e instanceof Alarm) && !e.keep) {
      say('COULD NOT CHECK. ' + (e instanceof CannotCheck ? e.message : 'Unexpected error: ' + e.message) + ' Nothing was co-signed.');
      return 2;
    }
    const { found } = e, file = evidenceFile(dir, now);
    let alarm = e instanceof Alarm ? e.kind : null, message = e.message;
    const save = (more) => file.save({
      alarm, explanation: message, foundAt: new Date(now * 1000).toISOString(), log: config.log,
      lastHeadThisWitnessSigned: last && last.note, headTheLogShowsNow: found.note, consistencyProofTheLogGave: found.proof, ...more
    });
    save({});
    const served = found.head ? await collectPages(fetch, config, last, found.head, limits) : {};
    // Pages that give the new head but not the old one prove to anyone, with the two signed heads, that a sealed page
    // was changed or removed. Without them a missing or wrong proof shows only that the log could not back its new head.
    const confirmed = Boolean(last) && served.pagesGiveNewHead && served.pagesGiveOldHead === false && found.head.size >= last.size;
    if (alarm === 'unproven' || alarm === null) {
      if (confirmed) {
        alarm = 'rewritten';
        message = 'The new head does not continue the head of ' + last.size + ' pages that the log signed before. A sealed page was changed or removed.';
      } else if (served.pagesGiveNewHead && served.pagesGiveOldHead) {
        alarm = null;
        message += ' The pages it serves do give both heads, so no sealed page was changed. The fault is in the proof.';
      }
    }
    save(served);
    say((alarm ? 'ALARM: ' : 'COULD NOT CHECK. ') + message + (confirmed ? '\nThe pages the log serves today confirm it: they give the new head but not the old one.' : '') + '\nNothing was co-signed. Evidence saved in ' + file.name + '. Do not delete it.');
    return alarm ? 1 : 2;
  }
}

module.exports = { run, isConsistent, treeRoot, leaf, readHead, readPublicKey, signedAt };
if (require.main === module) {
  run({ dir: __dirname, args: process.argv.slice(2), env: process.env, fetch, now: Math.floor(Date.now() / 1000), say: console.log })
    .then((code) => { process.exitCode = code; });
}
