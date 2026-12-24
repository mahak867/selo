'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { Readable } = require('node:stream');
const handler = require('../api/read.js');
const sharp = require('sharp');
const { readScan, close } = require('../read/ocr.js');

test.after(close);
handler.limits.READ_MS = 110000; // the live limit suits Vercel, not a busy laptop
test.beforeEach(() => handler.limits.reset());

const JPEG = { 'content-type': 'image/jpeg' };
const blank = (width, height, format = 'png') => sharp({ create: { width, height, channels: 3, background: '#fff' } })[format]().toBuffer();
async function call(method, headers, body) {
  const req = Object.assign(body instanceof Readable ? body : Readable.from(body ? [body] : []), { method, headers });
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
  const r = await call('POST', JPEG, Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.from('not a picture')]));
  assert.equal(r.code, 422);
  assert.deepEqual(Object.keys(r.body), ['error']);
  assert.equal(r.body.error, 'Selo could not read this image.');
});

test('one address cannot loop forever, and others are not affected', async (t) => {
  const from = (ip) => call('POST', { ...JPEG, 'x-real-ip': ip }, Buffer.from('x'));
  for (let i = 0; i < handler.limits.PER_VISITOR; i++) assert.equal((await from('10.0.0.1')).code, 415);
  const r = await from('10.0.0.1');
  assert.equal(r.code, 429);
  assert.ok(r.headers['Retry-After']);
  assert.equal((await from('10.0.0.2')).code, 415);
  const now = Date.now;
  t.after(() => { Date.now = now; });
  Date.now = () => now() + handler.limits.WINDOW_MS + 1;
  assert.equal((await from('10.0.0.1')).code, 415, 'and may come back after ten minutes');
});

test('a scan comes back with the words, their places and a verdict', { timeout: 120000 }, async () => {
  const r = await call('POST', { ...JPEG, 'sec-fetch-site': 'same-origin' }, fs.readFileSync(path.join(__dirname, '../samples/forged-clean.jpg')));
  assert.equal(r.code, 200);
  assert.equal(r.headers['Cache-Control'], 'no-store');
  assert.ok(r.body.read.spans.length > 80);
  assert.ok(['Hold', 'Review'].includes(r.body.result.verdict));
});

test('the bytes decide what a file is, not its label', async () => {
  const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000"/>');
  for (const body of [svg, await blank(800, 1000, 'gif'), await blank(800, 1000, 'tiff'), await blank(800, 1000, 'avif')]) {
    assert.equal((await call('POST', { 'content-type': 'image/png' }, body)).code, 415);
  }
});

test('a page no paper could have is refused, and the reader still works after it', { timeout: 120000 }, async () => {
  for (const [w, h] of [[100, 40000], [1240, 19000], [3000, 500], [150, 200]]) {
    const r = await call('POST', { 'content-type': 'image/png' }, await blank(w, h));
    assert.equal(r.code, 422, w + 'x' + h);
    assert.match(r.body.error, /one upright page|too small/);
  }
  assert.equal((await call('POST', { 'content-type': 'image/png' }, await blank(300, 400))).code, 200);
});

test('a page that takes too long is dropped, and the next one is read', { timeout: 120000 }, async () => {
  const slow = fs.readFileSync(path.join(__dirname, '../samples/genuine-worn.jpg')), quick = await blank(300, 400);
  const both = await Promise.allSettled([readScan(slow, { limit: 30 }), readScan(quick)]);
  assert.match(both[0].reason.message, /took too long/);
  assert.equal(both[1].status, 'fulfilled');
  await assert.rejects(readScan(quick, { startBy: Date.now() - 1 }), /reading other scans/);
});

test('stalled uploads do not take a place in the queue, and are cut off', { timeout: 120000 }, async (t) => {
  const usual = handler.limits.UPLOAD_MS;
  t.after(() => { handler.limits.UPLOAD_MS = usual; });
  handler.limits.UPLOAD_MS = 4000;
  const stall = () => { const r = new Readable({ read() {} }); r.push(Buffer.from([0xff, 0xd8])); return r; };
  const stuck = Array.from({ length: handler.limits.MAX_WAITING + 2 }, () => call('POST', JPEG, stall()));
  assert.equal((await call('POST', { 'content-type': 'image/png' }, await blank(300, 400))).code, 200);
  for (const r of await Promise.all(stuck)) assert.equal(r.code, 408);
});

test('when the queue is full the next sender is told to come back', { timeout: 120000 }, async () => {
  const png = await blank(300, 400), send = () => call('POST', { 'content-type': 'image/png' }, png);
  const codes = (await Promise.all(Array.from({ length: handler.limits.MAX_WAITING + 1 }, send))).map((r) => r.code).sort();
  assert.deepEqual(codes, [200, 200, 200, 503]);
  assert.equal((await send()).code, 200, 'and the queue empties again');
});
