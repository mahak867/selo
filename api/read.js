'use strict';
const { readScan, Refused } = require('../read/ocr.js');
const data = require('../data.js');
const Selo = require('../engine.js');

const MAX_BYTES = 4 * 1024 * 1024; // Vercel refuses bodies above 4.5 MB
const PER_VISITOR = 30, WINDOW_MS = 10 * 60 * 1000; // a judging room can share one address, so this is generous
const MAX_WAITING = 3, MAX_UPLOADS = 20; // pages are read one at a time
const UPLOAD_MS = 20000, START_MS = 28000, READ_MS = 28000; // together these stay close to the 60 seconds Vercel allows

const ctx = Selo.context(data);
const visits = new Map();
let waiting = 0, uploading = 0;

// Counts live in this server instance only: enough to stop a loop, not a determined attacker.
// Vercel sets x-real-ip itself, so a visitor cannot choose it there.
function tooMany(who, now) {
  for (const [k, v] of visits) if (now - v.since > WINDOW_MS) visits.delete(k);
  const v = visits.get(who) || { since: now, n: 0 };
  visits.set(who, v);
  return ++v.n > PER_VISITOR;
}

// The whole upload, or a refusal if it is too big or too slow.
function receive(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    const done = (f, x) => { clearTimeout(timer); req.off('data', more); f(x); };
    const timer = setTimeout(() => done(reject, new Refused(408, 'The upload took too long. Please try again.')), module.exports.limits.UPLOAD_MS);
    function more(c) {
      size += c.length;
      if (size > MAX_BYTES) return done(reject, new Refused(413, 'The image must be under 4 MB.'));
      chunks.push(c);
    }
    req.on('data', more);
    req.once('end', () => done(resolve, Buffer.concat(chunks)));
    req.once('error', (e) => done(reject, e));
    req.once('close', () => done(reject, new Error('upload stopped')));
  });
}

module.exports = async function handler(req, res) {
  const fail = (code, error, headers) => { for (const k in headers || {}) res.setHeader(k, headers[k]); return res.status(code).json({ error }); };
  const busy = () => fail(503, 'Selo is reading other scans. Please try again in a few seconds.', { 'Retry-After': '15' });
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return fail(405, 'Send the scan with POST.', { Allow: 'POST' });
  const site = req.headers['sec-fetch-site'];
  if (site && site !== 'same-origin') return fail(403, 'Scans can only be sent from Selo itself.');
  if (!/^image\/(jpeg|png|webp)$/.test(req.headers['content-type'] || '')) return fail(415, 'Send a JPEG, PNG or WebP image.');
  if (+req.headers['content-length'] > MAX_BYTES) return fail(413, 'The image must be under 4 MB.');
  if (tooMany(String(req.headers['x-real-ip'] || 'unknown'), Date.now())) return fail(429, 'That is a lot of scans. Please wait ten minutes.', { 'Retry-After': '600' });
  if (uploading >= MAX_UPLOADS || waiting >= MAX_WAITING) return busy();
  const arrived = Date.now();
  try {
    uploading++;
    let bytes;
    try { bytes = await receive(req); } finally { uploading--; }
    // A page takes its place in the queue only once it is all here, so a stalled upload blocks nobody.
    if (waiting >= MAX_WAITING) return busy();
    waiting++;
    try {
      const read = await readScan(bytes, { startBy: arrived + START_MS, limit: module.exports.limits.READ_MS });
      return res.status(200).json({ read, result: Selo.checkScan(read, ctx) });
    } finally { waiting--; }
  } catch (e) {
    if (e instanceof Refused) return fail(e.code, e.message, e.code === 503 ? { 'Retry-After': '15' } : e.code === 408 ? { Connection: 'close' } : {});
    console.error('read failed', e && e.message);
    return fail(422, 'Selo could not read this image.');
  }
};
module.exports.limits = { MAX_BYTES, PER_VISITOR, WINDOW_MS, MAX_WAITING, UPLOAD_MS, READ_MS, reset: () => visits.clear() };
