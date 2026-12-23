'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { number, fields, vote } = require('../read/extract.js');
const { readScan, close } = require('../read/ocr.js');
const data = require('../data.js');
const Selo = require('../engine.js');
const ctx = Selo.context(data);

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

test('a field is sure only when readings agree, few disagree and the words are clear', () => {
  const say = (livro, confidence) => fields(asWords('Livro ' + livro + ', folha 33.', confidence));
  const sure = (...readings) => vote(readings).livro.sure;
  assert.equal(sure(say(77), say(77), say(77), say(77)), true);
  assert.equal(sure(say(77), say(77), say(771), say('Tl')), true, 'one odd reading is outvoted');
  assert.equal(sure(say(771), say(77), say(77), say(77)), false, 'the clearest reading can be the wrong one');
  assert.equal(sure(say(77), say(77), say(771), say(71)), false, 'two disagree');
  assert.equal(sure(say(77), say('Tl'), say('Tl'), say('Tl')), false, 'nobody agrees');
  assert.equal(sure(say(77, 30), say(77, 40)), false, 'too faint');
  assert.equal(vote([say(771), say(77)]).folio.sure, true);
});

test('impossible dates are refused', () => {
  assert.equal(fields(asWords('Aos trinta e um dias do mês de Fevereiro de mil novecentos e sessenta, na cidade')).date.value, null);
});

const samples = { 'forged-clean': 'DEED-ILH-77-33', 'forged-worn': 'DEED-ILH-77-33', 'forged-bad': 'DEED-ILH-77-33', 'genuine-worn': 'DEED-SAL-41-12' };
for (const [file, id] of Object.entries(samples)) {
  test('reads ' + file + ' without claiming a wrong field or finding', { timeout: 180000 }, async () => {
    const d = data.deeds[id], forged = file.startsWith('forged');
    const r = await readScan(fs.readFileSync(path.join(__dirname, '../samples', file + '.jpg')));
    const want = { livro: d.livro, folio: d.folio, date: d.date, survey: d.surveyOriginal, area: forged ? 1200 : 800 };
    for (const k of Object.keys(want)) if (r[k] && r[k].sure) assert.equal(r[k].value, want[k], k);
    for (const b of r.spans.map((s) => s.box)) assert.ok(b[0] >= 0 && b[2] <= r.width + 1 && b[3] <= r.height + 1, 'boxes stay on the page');
    const c = Selo.checkScan(r, ctx);
    console.log(file, r.cleanUp, r.ms + 'ms', c.verdict, c.findings.map((f) => f.id).join(','), '| unread', c.unread.map((u) => u.title).join('; '), c.skipped.map((s) => s.check).join('; '));
    if (forged) assert.notEqual(c.verdict, 'Proceed');
    else assert.ok(['Proceed', 'Unread'].includes(c.verdict), 'a genuine deed is never held or sent to review');
    for (const f of c.findings) assert.ok(f.evidence[0].boxes.length, f.id + ' can be drawn on the page');
  });
}

test('an unread date never turns into a clean result, and a person can supply it', () => {
  const one = fields(asWords('Cartório Notarial de Salcete, Livro 41, folha 12. compareceram Pedro Gomes e João Gomes. na cidade de Panaji'));
  const read = { ...vote([one, one]), others: [one.text] };
  assert.equal(Selo.checkScan(read, ctx).verdict, 'Unread');
  const fixed = Selo.checkScan(read, ctx, { date: '1955-06-21' });
  assert.deepEqual(fixed.findings.map((f) => f.id), ['place']);
});

test('a problem only one reading shows is listed as unread, not as a finding', () => {
  const line = 'Aos vinte e um dias do mês de Junho de mil novecentos e cinquenta e cinco, na cidade de ';
  const a = fields(asWords(line + 'Panaji.')), b = fields(asWords(line + 'Pangim.'));
  const r = Selo.checkScan({ ...vote([a, b]), others: [b.text] }, ctx);
  assert.equal(r.findings.length, 0);
  assert.equal(r.unread.length, 1);
  assert.equal(r.verdict, 'Unread');
});

test('a page from a book the demo does not hold is not called missing', () => {
  const one = fields(asWords('Cartório Notarial de Salcete, Livro 99, folha 12. Aos vinte e um dias do mês de Junho de mil novecentos e cinquenta e cinco, na vila'));
  const r = Selo.checkScan({ ...vote([one, one]), others: [one.text] }, ctx);
  assert.equal(r.findings.length, 0);
  assert.match(r.skipped[0].why, /does not hold/);
});
