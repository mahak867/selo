'use strict';
const { readScan } = require('../read/ocr.js');
const data = require('../data.js');
const Selo = require('../engine.js');

const MAX_BYTES = 4 * 1024 * 1024; // Vercel refuses bodies above 4.5 MB
const PER_VISITOR = 30, WINDOW_MS = 10 * 60 * 1000; // a judging room can share one address, so this is generous
const MAX_WAITING = 3; // pages are read one at a time

const ctx = Selo.context(data);
const visits = new Map();
let waiting = 0;

// Counts live in this server instance only: enough to stop a loop, not a determined attacker.
function tooMany(who, now) {
  for (const [k, v] of visits) if (now - v.since > WINDOW_MS) visits.delete(k);
  const v = visits.get(who) || { since: now, n: 0 };
  visits.set(who, v);
  return ++v.n > PER_VISITOR;
}

module.exports = async function handler(req, res) {
  const fail = (code, error, headers) => { for (const k in headers || {}) res.setHeader(k, headers[k]); return res.status(code).json({ error }); };
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return fail(405, 'Send the scan with POST.', { Allow: 'POST' });
  const site = req.headers['sec-fetch-site'];
  if (site && site !== 'same-origin') return fail(403, 'Scans can only be sent from Selo itself.');
  if (!/^image\/(jpeg|png|webp)$/.test(req.headers['content-type'] || '')) return fail(415, 'Send a JPEG, PNG or WebP image.');
  if (+req.headers['content-length'] > MAX_BYTES) return fail(413, 'The image must be under 4 MB.');
  if (tooMany(String(req.headers['x-real-ip'] || 'unknown'), Date.now())) return fail(429, 'That is a lot of scans. Please wait ten minutes.', { 'Retry-After': '600' });
  if (waiting >= MAX_WAITING) return fail(503, 'Selo is reading other scans. Please try again in a few seconds.', { 'Retry-After': '15' });
  waiting++;
  try {
    const chunks = [];
    let size = 0;
    for await (const c of req) {
      size += c.length;
      if (size > MAX_BYTES) return fail(413, 'The image must be under 4 MB.');
      chunks.push(c);
    }
    const read = await readScan(Buffer.concat(chunks));
    return res.status(200).json({ read, result: Selo.checkScan(read, ctx) });
  } catch (e) {
    console.error('read failed', e && e.message);
    return fail(422, 'Selo could not read this image.');
  } finally {
    waiting--;
  }
};
module.exports.limits = { MAX_BYTES, PER_VISITOR, WINDOW_MS, MAX_WAITING, reset: () => visits.clear() };
