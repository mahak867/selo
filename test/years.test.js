'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const Y = require('../years.js');
const D = require('../data.js');
const S = require('../engine.js');

const sample = Y.sample(D.deeds['DEED-ILH-77-33']);
const all = { place: true, money: true, forms: true };

test('the sample leaves out its own date and keeps the three words the page talks about', () => {
  assert.ok(!/sessenta/.test(sample));
  for (const s of Y.SWAPS) assert.ok(sample.includes(s.from), s.from);
});

test('the same words raise findings in 1960 and none from 1971', () => {
  assert.strictEqual(Y.at(sample, 1960).length, 3);
  assert.deepStrictEqual(Y.quiet(Y.strip(sample)), [[1971, 2010]]);
});

test('each mended word clears its own finding in 1960, and all three leave 1959 to 1961', () => {
  for (const s of Y.SWAPS) assert.strictEqual(Y.at(Y.swap(sample, { [s.id]: true }), 1960).length, 2, s.id);
  assert.deepStrictEqual(Y.quiet(Y.strip(Y.swap(sample, all))), [[1959, 1961]]);
});

test('with every word mended the forged deed is still held for the reasons the page gives', () => {
  const deed = D.deeds['DEED-ILH-77-33'], ctx = S.context(D, S.buildLedger(D));
  const ids = S.checkDeed(Object.assign({}, deed, { original: Y.swap(deed.original, all) }), ctx).findings.map((f) => f.id);
  for (const id of ['index', 'civil']) assert.ok(ids.includes(id), id);
  assert.ok(ids.some((id) => /seal|ledger/.test(id)), ids.join());
  for (const id of ['place', 'currency']) assert.ok(!ids.includes(id), id);
});

test('marks point at the words themselves', () => {
  for (const f of Y.at(sample, 1960)) for (const e of f.evidence) assert.strictEqual(sample.slice(e.start, e.end), e.quote);
});

test('the summary line reads well for no words, mended words and words that never fit', () => {
  assert.match(Y.quietLine(Y.strip('')), /in any year from 1900 to 2010/);
  assert.match(Y.quietLine(Y.strip(Y.swap(sample, { money: true }))), /in every year/);
  assert.match(Y.quietLine(Y.strip(Y.swap(sample, all))), /1959 to 1961\.$/);
});

test('the page ships its script', () => {
  const root = path.join(__dirname, '..');
  assert.match(fs.readFileSync(path.join(root, 'index.html'), 'utf8'), /years\.js"><\/script>\s*<script src="app\.js/);
  assert.match(fs.readFileSync(path.join(root, 'tools', 'build.js'), 'utf8'), /'years\.js'/);
});
