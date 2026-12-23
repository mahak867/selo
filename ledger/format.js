/*
 * The bytes Selo signs, and how to read them back. Runs in the browser and in Node, and holds no keys.
 *
 * A signed head is a C2SP signed note (c2sp.org/signed-note) whose text is a C2SP checkpoint
 * (c2sp.org/tlog-checkpoint). Every signature, from the log and from a witness, is an Ed25519
 * "cosignature/v1" (c2sp.org/tlog-cosignature), so the time of signing is signed too.
 * docs/LEDGER.md shows an example.
 */
(function (root) {
  'use strict';
  const inNode = typeof module !== 'undefined' && module.exports;
  const Selo = inNode ? require('../engine.js') : root.Selo;

  const COSIGNATURE = 4; // signature type byte for an Ed25519 cosignature/v1
  const DASH = '\u2014 ';
  const MAX_NOTE = 16384, MAX_SIGNATURES = 16;

  const utf8 = (s) => new TextEncoder().encode(s);
  const toHex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  const fromHex = (hex) => Uint8Array.from(hex.match(/../g) || [], (h) => parseInt(h, 16));
  const toBase64 = (bytes) => btoa(String.fromCharCode(...bytes));
  function fromBase64(text) {
    let bytes;
    try { bytes = Uint8Array.from(atob(text), (c) => c.charCodeAt(0)); } catch { bytes = null; }
    if (!bytes || toBase64(bytes) !== text) throw new Error('Part of this seal is not valid base64.');
    return bytes;
  }

  // First four bytes of SHA-256(name, newline, type byte and public key), as hex.
  function keyId(name, typeAndKey) {
    return Selo.sha256(Uint8Array.from([...utf8(name + '\n'), ...typeAndKey])).slice(0, 8);
  }

  // A public key travels as one line: name+id+base64(type byte, 32-byte key).
  function publicKeyLine(name, publicKey) {
    const material = [COSIGNATURE, ...publicKey];
    return name + '+' + keyId(name, material) + '+' + toBase64(material);
  }
  function readPublicKey(line) {
    const m = /^([^\s+]+)\+([0-9a-f]{8})\+(\S+)$/.exec(line);
    if (!m) throw new Error('This is not a public key line. It should look like name+1a2b3c4d+BASE64.');
    const material = fromBase64(m[3]);
    if (material[0] !== COSIGNATURE || material.length !== 33) throw new Error('This public key is of a kind Selo does not use.');
    if (keyId(m[1], material) !== m[2]) throw new Error('This public key does not match its own id, so part of it was changed or cut off.');
    return { name: m[1], id: m[2], publicKey: material.slice(1) };
  }

  // head: { origin, size, root } with root as hex
  function headText(head) { return head.origin + '\n' + head.size + '\n' + toBase64(fromHex(head.root)) + '\n'; }

  function signedBytes(text, time) { return utf8('cosignature/v1\ntime ' + time + '\n' + text); }

  function signatureLine(name, id, time, signature) {
    const stamp = new Uint8Array(8);
    new DataView(stamp.buffer).setBigUint64(0, BigInt(time));
    return DASH + name + ' ' + toBase64([...fromHex(id), ...stamp, ...signature]) + '\n';
  }

  // Reads a signed head strictly. It checks no signature: see checkSignatures.
  function readHead(note) {
    const bad = (why) => { throw new Error('This is not a complete seal. ' + why); };
    if (typeof note !== 'string' || note.length > MAX_NOTE) bad('It is too long.');
    if (/[\u0000-\u0009\u000b-\u001f]/.test(note)) bad('It contains hidden control characters.');
    const split = note.lastIndexOf('\n\n');
    if (split < 0 || !note.endsWith('\n')) bad('The signature lines are missing.');
    const text = note.slice(0, split + 1);
    const lines = text.split('\n').slice(0, -1);
    if (lines.length !== 3) bad('It should start with three lines: the log\'s name, the number of pages and a fingerprint.');
    const [origin, size, rootText] = lines;
    if (!/^[^\s+]+$/.test(origin)) bad('The log\'s name is wrong.');
    if (!/^(0|[1-9]\d{0,14})$/.test(size)) bad('The number of pages is wrong.');
    const rootBytes = fromBase64(rootText);
    if (rootBytes.length !== 32) bad('The fingerprint has the wrong length.');
    const signatures = note.slice(split + 2).split('\n').slice(0, -1).map((line) => {
      const m = /^\u2014 ([^\s+]+) (\S+)$/.exec(line);
      const bytes = m ? fromBase64(m[2]) : bad('A signature line is wrong.');
      if (bytes.length < 5) bad('A signature line is too short.');
      // Key id (4 bytes), then for our kind of signature: time (8 bytes) and Ed25519 signature (64 bytes).
      const ours = bytes.length === 76;
      return {
        name: m[1], id: toHex(bytes.slice(0, 4)),
        time: ours ? Number(new DataView(bytes.buffer).getBigUint64(4)) : null, signature: ours ? bytes.slice(12) : null
      };
    });
    if (!signatures.length || signatures.length > MAX_SIGNATURES) bad('It has no signatures, or too many.');
    if (new Set(signatures.map((s) => s.name + '+' + s.id)).size !== signatures.length) bad('The same key signed twice.');
    return { text, origin, size: +size, root: toHex(rootBytes), signatures };
  }

  // Checks every signature made by one of these public key lines, and ignores all others.
  // verify(publicKey, signature, bytes) does the Ed25519 step and may return a promise.
  async function checkSignatures(head, keyLines, verify) {
    const keys = keyLines.map(readPublicKey), good = [];
    for (const s of head.signatures) {
      const key = keys.find((k) => k.name === s.name && k.id === s.id);
      if (!key) continue;
      if (!s.signature || !(await verify(key.publicKey, s.signature, signedBytes(head.text, s.time)))) {
        throw new Error('The signature by ' + s.name + ' does not match. Something in this seal was changed after it was signed.');
      }
      good.push({ name: s.name, id: s.id, time: s.time });
    }
    return good;
  }

  // One archive page as the log stores it. These are the bytes engine.js hashes into a leaf.
  // No field may hold the separator, so two different pages can never give the same text.
  const PAGE = /^(\d{4}-\d{2}-\d{2})\|([^|\u0000-\u001f]{1,200})\|([1-9]\d{0,6})\|([1-9]\d{0,6})\|([0-9a-f]{64})$/;
  function readPage(text) {
    const m = PAGE.exec(text);
    if (!m) throw new Error('A page in the log is not in the agreed form.');
    return { day: m[1], office: m[2], livro: +m[3], folio: +m[4], pageHash: m[5] };
  }
  function pageText(p) {
    const text = [p.day, p.office, p.livro, p.folio, p.pageHash].join('|');
    readPage(text);
    return text;
  }

  const api = { COSIGNATURE, keyId, publicKeyLine, readPublicKey, headText, signedBytes, signatureLine, readHead, checkSignatures, readPage, pageText, toHex, fromHex, toBase64, fromBase64 };
  if (inNode) module.exports = api;
  else root.SealFormat = api;
})(typeof self !== 'undefined' ? self : this);
