/*
 * The public seal log.
 *   GET /api/log                                      newest signed head and the public keys
 *   GET /api/log?get=heads&start=0&end=50             past signed heads, oldest first
 *   GET /api/log?get=pages&start=0&end=500            pages in the log, as the exact text that is hashed
 *   GET /api/log?get=inclusion&index=4&size=125       proof that one page is under the head of that size
 *   GET /api/log?get=consistency&from=78&to=125       proof that the log only grew between two sizes
 *   GET /api/log with "Authorization: Bearer <CRON_SECRET>"   sign a new head (the daily scheduled call)
 */
'use strict';
const crypto = require('node:crypto');
const F = require('../ledger/format.js');
const { readSecret } = require('../ledger/keys.js');
const log = require('../ledger/log.js');
const publicKeys = require('../ledger/public-keys.json');

const MAX_HEADS = 100, MAX_PAGES = 500;

// The database is not connected yet. When it is: return postgresStore(query) from ../ledger/store.js.
function openStore() { return null; }

class Refusal extends Error {
  constructor(code, message, offline) { super(message); this.code = code; this.offline = offline; }
}

function sameSecret(given, expected) {
  const hash = (s) => crypto.createHash('sha256').update(s).digest();
  return crypto.timingSafeEqual(hash(given), hash(expected));
}

function wholeNumber(params, name, low, high) {
  const text = params.get(name);
  const n = /^(0|[1-9]\d{0,9})$/.test(text || '') ? Number(text) : NaN;
  if (!(n >= low && n <= high)) throw new Refusal(400, name + ' must be a whole number from ' + low + ' to ' + high + '.');
  return n;
}

function createHandler(options) {
  const { env, keys, now } = { env: process.env, keys: publicKeys, now: Date.now, ...options };
  const connect = (options && options.openStore) || openStore;

  function signer() {
    if (!env.SELO_LOG_PRIVATE_KEY) throw new Refusal(503, 'The seal log is not switched on yet. Its signing key has not been set, and Selo does not sign with a demo key.', true);
    let key;
    try { key = readSecret(env.SELO_LOG_PRIVATE_KEY); } catch (e) { console.error('seal log key:', e.message); }
    // The newest published key comes first. Signing with any other would give heads nobody can check.
    if (!key || key.name !== keys.origin || key.publicLine !== keys.log[0]) throw new Refusal(503, 'The seal log is not signing. Its key is not the one published in ledger/public-keys.json.', true);
    return key;
  }

  async function answer(req) {
    const store = connect();
    if ('authorization' in req.headers) {
      if (!env.CRON_SECRET || !sameSecret(String(req.headers.authorization), 'Bearer ' + env.CRON_SECRET)) throw new Refusal(401, 'Not allowed.');
      const key = signer();
      if (!store) throw new Refusal(503, 'The seal log has no database to write to yet.', true);
      const result = await log.seal(store, key, now());
      if (result.changed) { console.error('seal log:', result.reason); throw new Refusal(409, result.reason); }
      return result;
    }

    const params = new URL(req.url, 'http://localhost').searchParams;
    const get = params.get('get');
    const newest = store && await store.lastHead();
    if (!newest) {
      signer(); // says so if the reason is a missing key
      throw new Refusal(503, 'The seal log is not switched on yet. No head has been signed.', true);
    }
    const head = F.readHead(newest);
    if (get === null) return { origin: head.origin, size: head.size, root: head.root, time: head.signatures[0].time, head: newest, heads: await store.countHeads(), keys };
    if (get === 'heads') {
      const count = await store.countHeads();
      const start = wholeNumber(params, 'start', 0, count - 1), end = wholeNumber(params, 'end', start + 1, start + MAX_HEADS);
      return { start, count, heads: await store.heads(start, Math.min(end, count)) };
    }
    if (get === 'pages') {
      const start = wholeNumber(params, 'start', 0, head.size - 1), end = wholeNumber(params, 'end', start + 1, start + MAX_PAGES);
      return { start, size: head.size, pages: await store.pages(start, Math.min(end, head.size)) };
    }
    if (get === 'inclusion') {
      const size = wholeNumber(params, 'size', 1, head.size), index = wholeNumber(params, 'index', 0, size - 1);
      return { index, size, proof: await log.inclusionProof(store, index, size) };
    }
    if (get === 'consistency') {
      const to = wholeNumber(params, 'to', 1, head.size), from = wholeNumber(params, 'from', 1, to);
      return { from, to, proof: await log.consistencyProof(store, from, to) };
    }
    throw new Refusal(400, 'get must be heads, pages, inclusion or consistency.');
  }

  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).json({ error: 'Read the log with GET.' }); }
    try {
      return res.status(200).json(await answer(req));
    } catch (e) {
      if (e instanceof Refusal) return res.status(e.code).json(e.offline ? { error: e.message, offline: true } : { error: e.message });
      console.error('seal log failed:', e && e.message);
      return res.status(500).json({ error: 'The seal log could not answer. Please try again.' });
    }
  };
}

module.exports = createHandler();
module.exports.createHandler = createHandler;
