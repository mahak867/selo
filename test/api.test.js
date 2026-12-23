'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { Readable } = require('node:stream');
const handler = require('../api/read.js');
const { close } = require('../read/ocr.js');

test.after(close);
test.beforeEach(() => handler.limits.reset());

const JPEG = { 'content-type': 'image/jpeg' };
async function call(method, headers, body) {
  const req = Object.assign(Readable.from(body ? [body] : []), { method, headers });
  const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } };
  await handler(req, res);
  return res;
}

test('only a same-site POST of a picture is accepted', async () => {
  assert.equal((await call('GET', {})).code, 405);
  assert.equal((await call('POST', { 'content-type': 'text/html' })).code, 415);
  assert.equal((await call('POST', { 'content-type': 'image/svg+xml' })).code, 415);
  assert.equal((await call('POST', { ...JPEG, 'sec-fetch-site': 'cross-site' })).code, 403);
});

test('oversized pictures are refused, whatever length they claim', async () => {
  assert.equal((await call('POST', { ...JPEG, 'content-length': String(handler.limits.MAX_BYTES + 1) })).code, 413);
  assert.equal((await call('POST', { ...JPEG, 'content-length': '10' }, Buffer.alloc(handler.limits.MAX_BYTES + 1))).code, 413);
});

test('a file that is not a picture is refused without details', async () => {
  const r = await call('POST', JPEG, Buffer.from('not a picture'));
  assert.equal(r.code, 422);
  assert.deepEqual(Object.keys(r.body), ['error']);
});

test('one address cannot loop forever, and others are not affected', async () => {
  const from = (ip) => call('POST', { ...JPEG, 'x-real-ip': ip }, Buffer.from('x'));
  for (let i = 0; i < handler.limits.PER_VISITOR; i++) assert.equal((await from('10.0.0.1')).code, 422);
  const r = await from('10.0.0.1');
  assert.equal(r.code, 429);
  assert.ok(r.headers['Retry-After']);
  assert.equal((await from('10.0.0.2')).code, 422);
});

test('a scan comes back with the words, their places and a verdict', { timeout: 120000 }, async () => {
  const r = await call('POST', { ...JPEG, 'sec-fetch-site': 'same-origin' }, fs.readFileSync(path.join(__dirname, '../samples/forged-clean.jpg')));
  assert.equal(r.code, 200);
  assert.equal(r.headers['Cache-Control'], 'no-store');
  assert.ok(r.body.read.spans.length > 80);
  assert.ok(['Hold', 'Review'].includes(r.body.result.verdict));
});
