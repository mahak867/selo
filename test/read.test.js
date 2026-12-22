'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { number, fields, confirm } = require('../read/extract.js');
const { readScan, close } = require('../read/ocr.js');
const data = require('../data.js');

const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const asWords = (t, confidence = 95) => t.split(/\s+/).map((text, i) => ({ text, confidence, box: [i, 0, i + 1, 1] }));
test.after(close);

test('Portuguese number words become numbers', () => {
  assert.equal(number('mil novecentos e sessenta'), 1960);
  assert.equal(number('mil novecentos e cinquenta e cinco'), 1955);
  assert.equal(number('vinte e um'), 21);
  assert.equal(number('mil novecentos e sessanta'), null, 'a misread word is not guessed');
});

test('every demo deed yields the fields that used to be typed in by hand', () => {
  for (const d of Object.values(data.deeds)) {
    const f = fields(asWords(d.original));
    assert.equal(f.livro.value, d.livro, d.id);
    assert.equal(f.folio.value, d.folio, d.id);
    assert.equal(f.date.value, d.date, d.id);
    assert.equal(f.survey.value, d.surveyOriginal, d.id);
    assert.equal(f.office.value, d.office.toLowerCase(), d.id);
    assert.deepEqual(f.people.map((p) => plain(p.value)).sort(), [...d.signers].sort(), d.id);
  }
});

test('a faint word or two passes that disagree means "could not read"', () => {
  assert.equal(fields(asWords('Livro 77, folha 33.', 60)).livro.sure, false);
  const a = fields(asWords('Livro 771, folha 33.')), b = fields(asWords('Livro 77, folha 33.'));
  const c = confirm(a, b);
  assert.equal(c.livro.sure, false);
  assert.equal(c.folio.sure, true);
});

test('impossible dates are refused', () => {
  assert.equal(fields(asWords('Aos trinta e um dias do mês de Fevereiro de mil novecentos e sessenta, na cidade')).date.value, null);
});

for (const level of ['clean', 'worn', 'bad']) {
  test('reads the ' + level + ' scan and never claims a wrong field', { timeout: 120000 }, async () => {
    const d = data.deeds['DEED-ILH-77-33'];
    const r = await readScan(fs.readFileSync(path.join(__dirname, 'scans', level + '.jpg')));
    const want = { livro: d.livro, folio: d.folio, date: d.date, survey: d.surveyOriginal, area: 1200 };
    const got = Object.fromEntries(Object.keys(want).map((k) => [k, r[k] && { value: r[k].value, sure: r[k].sure }]));
    console.log(level, r.cleanUp, r.ms + 'ms', JSON.stringify(got), r.people.map((p) => p.value + (p.sure ? '' : '?')).join(', '));
    for (const k of Object.keys(want)) if (r[k] && r[k].sure) assert.equal(r[k].value, want[k], k);
    if (level === 'clean') for (const k of ['date', 'survey']) assert.ok(r[k].sure, k);
    for (const b of r.survey ? r.survey.boxes : []) assert.ok(b[0] >= 0 && b[2] <= r.width && b[3] <= r.height);
  });
}
