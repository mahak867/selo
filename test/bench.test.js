'use strict';
// The held-out deeds and the arithmetic behind their scores. Nothing here runs Selo's real rules.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
const { build, SEED, TRIAL_SEED, FULL, QUICK, WEARS } = require('../bench/heldout/set.js');
const { KINDS, SOURCES } = require('../bench/heldout/facts.js'), { ERRORS } = require('../bench/heldout/errors.js'), { HARD } = require('../bench/heldout/hard.js');
const { norm } = require('../bench/heldout/deeds.js'), { number, dotted, dateWords, parse } = require('../bench/heldout/words.js');
const { wilson, blame, scoreFields, verdicts, summarise, precisionAt } = require('../bench/heldout/metrics.js');
const { pageName } = require('../bench/heldout/wear.js'), { options } = require('../bench/run.js');

const full = build(SEED, FULL), quick = build(TRIAL_SEED, QUICK);
const whole = (text) => new RegExp(`(^|[^A-Za-zÀ-ÿ0-9])${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^A-Za-zÀ-ÿ0-9]|$)`);

test('the same seed gives the same deeds, and another seed gives others', () => {
  assert.equal(build(TRIAL_SEED, QUICK).fingerprint, quick.fingerprint);
  assert.notEqual(build('another', QUICK).fingerprint, quick.fingerprint);
  assert.ok(!quick.deeds.some((d) => full.deeds.some((x) => x.text === d.text)), 'the CI deeds are not the held-out ones');
});

test('the set has the size and the balance the document promises', () => {
  // The deeds were fixed before the first real run. If this changes, it is a new set and old numbers do not carry over.
  assert.equal(full.fingerprint, '03f36c2a198cb64b');
  const count = (group, paged) => full.deeds.filter((d) => d.group === group && (!paged || d.wear)).length;
  assert.deepEqual(['plain', 'hard', 'strong', 'several', 'weak', 'careful'].map((g) => [count(g), count(g, true)]), [[160, 72], [176, 88], [234, 117], [36, 15], [54, 18], [60, 20]]);
  assert.equal(new Set(full.deeds.map((d) => d.id)).size, 720);
  for (const label of ['genuine', 'forged']) {
    const per = WEARS.map((w) => full.deeds.filter((d) => d.label === label && d.wear === w).length);
    assert.ok(Math.max(...per) - Math.min(...per) <= 1, `${label} pages are dealt evenly over the wear levels: ${per}`);
  }
  assert.equal(new Set(full.deeds.map((d) => d.act)).size, 6);
});

test('every planted error is in its deed and absent from its genuine twin', () => {
  for (const d of [...full.deeds, ...quick.deeds].filter((x) => x.errors.length)) {
    const twin = (full.deeds.includes(d) ? full : quick).twins[d.id];
    assert.deepEqual(d.planted.map((p) => p.kind).sort(), [...d.errors].sort(), d.id);
    for (const p of d.planted) { assert.ok(d.text.includes(p.text), `${d.id} holds what its label says`); assert.ok(!whole(p.text).test(twin.text), `${d.id}: the twin does not`); }
    assert.equal(twin.planted.length, 0); assert.equal(twin.date, d.date); assert.deepEqual(twin.truth.people, d.truth.people);
  }
});

test('genuine deeds and careful forgeries hold no planted error and no telltale out of its time', () => {
  const clean = [...full.deeds.filter((d) => !d.errors.length), ...Object.values(full.twins)];
  for (const d of clean) {
    assert.equal(d.planted.length, 0);
    for (const [id, k] of Object.entries(KINDS)) {
      const wrongTime = (k.from && d.date < k.from) || (k.until && d.date >= k.until), allowed = d.hard.some((h) => (HARD[h].exempt || []).includes(id));
      if (k.seen && wrongTime && !allowed) assert.ok(!k.seen.test(d.text), `${d.id} (${d.date}) holds a detail from another time`);
    }
    if (d.title) assert.ok(d.title < d.date, `${d.id} rests on an earlier title`);
  }
});

test('the labels used to score reading are what the deed says', () => {
  for (const d of full.deeds) {
    const text = norm(d.text), t = d.truth;
    assert.ok(text.includes(norm(number(parse(t.date)[0]))), `${d.id}: year`);
    assert.ok(t.office.some((o) => text.includes(o)), `${d.id}: office`);
    assert.ok(text.includes(String(t.livro)) || text.includes(norm(number(t.livro))), `${d.id}: book`);
    assert.ok(whole(String(t.folio)).test(text) || text.includes(norm(number(t.folio))), `${d.id}: folio`);
    for (const p of t.people) assert.ok(text.includes(norm(p)), `${d.id}: ${p}`);
    for (const a of t.area || []) assert.ok(text.includes(dotted(a)) || text.includes(norm(number(a))), `${d.id}: area`);
    if (t.survey) assert.ok(text.includes(t.survey), `${d.id}: survey`);
  }
});

test('every fact and every unusual detail names a source, and every kind can be planted', () => {
  for (const [id, x] of [...Object.entries(KINDS), ...Object.entries(HARD)]) { assert.ok(x.src.length, id); for (const s of x.src) assert.match(SOURCES[s].url, s === 'calendar' ? /^$/ : /^https:/, `${id}: ${s}`); }
  assert.deepEqual(Object.keys(KINDS).sort(), Object.keys(ERRORS).sort());
});

test('numbers and dates in words', () => {
  assert.equal(number(21000, true), 'vinte e uma mil'); assert.equal(number(1952), 'mil novecentos e cinquenta e dois'); assert.equal(number(100), 'cem');
  assert.equal(dateWords('1938-07-12'), 'doze de Julho de mil novecentos e trinta e oito');
});

test('Wilson intervals match published values', () => {
  const near = (w, lo, hi) => { assert.ok(Math.abs(w.lo - lo) < 5e-4 && Math.abs(w.hi - hi) < 5e-4, `${w.lo} ${w.hi}`); };
  near(wilson(0, 10), 0, 0.2775); near(wilson(10, 10), 0.7225, 1); near(wilson(8, 10), 0.4902, 0.9433); near(wilson(1, 100), 0.0018, 0.0545);
  assert.equal(wilson(0, 0).p, null);
});

const row = (label, group, verdict, more) => ({ label, group, verdict, findings: [], errors: [], hard: [], because: false, ...more });
test('Unread counts as a miss, careful forgeries stay out of precision, and Hold is kept apart from Review', () => {
  const v = verdicts([
    row('forged', 'strong', 'Hold', { because: true }), row('forged', 'strong', 'Review'), row('forged', 'strong', 'Unread'), row('forged', 'several', 'Proceed'),
    row('forged', 'weak', 'Review', { because: true }), row('forged', 'careful', 'Hold'), row('forged', 'careful', 'Proceed'),
    row('genuine', 'plain', 'Hold'), row('genuine', 'plain', 'Proceed'), row('genuine', 'hard', 'Review'), row('genuine', 'hard', 'Unread')
  ]);
  const kn = (w) => [w.k, w.n];
  assert.deepEqual(kn(v.recall.caught), [2, 4]); assert.deepEqual(kn(v.recall.rightReason), [1, 4]); assert.deepEqual(kn(v.recall.unread), [1, 4]);
  assert.deepEqual(kn(v.precision), [3, 5], 'two clear and one weak, against two false alarms'); assert.deepEqual(kn(v.precisionHold), [1, 2]);
  assert.deepEqual(kn(v.genuine.hold), [1, 4]); assert.deepEqual(kn(v.genuine.review), [1, 4]); assert.deepEqual(kn(v.genuine.unread), [1, 4]);
  assert.deepEqual(kn(v.careful.caught), [1, 2]); assert.deepEqual(kn(v.allForgeries.caught), [4, 7]);
});

test('precision falls when forgeries are rare', () => {
  assert.ok(Math.abs(precisionAt(0.01, 0.9, 0.05) - 0.009 / (0.009 + 0.0495)) < 1e-12);
  assert.equal(precisionAt(0.01, null, 0.1), null); assert.equal(precisionAt(0.01, 0, 0), null);
});

test('a finding is put down to the planted error only if the twin has it less often', () => {
  assert.deepEqual(blame(['a', 'b', 'b'], ['a', 'b']), ['b']); assert.deepEqual(blame(['a'], ['a', 'a']), []);
});

test('reading is right, wrong while sure, not sure, or sure of something the deed never says', () => {
  const deed = { truth: { date: '1950-02-03', livro: 12, folio: 7, office: ['salcete', 'margao'], survey: null, area: [350, 90], people: ['Inácio de Távora', 'Rosalina Távora'] }, named: ['Inácio de Távora', 'Rosalina Távora', 'Roque Dias'] };
  const s = scoreFields({ date: { value: '1950-02-03', sure: true }, livro: { value: 13, sure: true }, folio: { value: 7, sure: false }, office: { value: 'cartorio notarial de salcete', sure: true }, area: { value: 90, sure: true }, survey: { value: '1/2', sure: true }, people: [{ value: 'INACIO DE TAVORA', sure: true }, { value: 'Rosalina Tavora', sure: false }, { value: 'Roque Dias', sure: true }, { value: 'Roque Dins', sure: true }] }, deed);
  assert.deepEqual(s.fields, { date: 'right', office: 'right', livro: 'wrong', folio: 'unsure', area: 'right', survey: 'invented' });
  assert.deepEqual(s.people, { found: 1, wanted: 2, strangers: 1, sure: 3 });
  assert.equal(scoreFields({}, deed).fields.survey, 'empty');
  const r = summarise([{ ...row('genuine', 'plain', 'Proceed'), ...s }]).reading;
  assert.deepEqual([r.all.right.k, r.all.wrong.k, r.all.unsure.k, r.all.right.n], [3, 1, 1, 5]); assert.equal(r.survey.invented.k, 1);
});

test('pages are labelled synthetic, and unknown options are refused', () => {
  assert.match(pageName('d0001', 'worn'), /^synthetic-heldout-/);
  assert.throws(() => options(['--fast'])); assert.throws(() => options(['--jobs', '0'])); assert.equal(options(['--quick']).textOnly, true);
});

test('a stub run cannot be taken for a result', () => {
  const root = path.join(__dirname, '..'), out = execFileSync(process.execPath, ['bench/run.js', '--quick', '--stub'], { cwd: root, encoding: 'utf8' });
  assert.match(out, /NOT A RESULT: STUB, QUICK/);
  const file = out.match(/Written to (\S+)\.json/)[1], saved = JSON.parse(fs.readFileSync(path.join(root, `${file}.json`), 'utf8'));
  assert.match(path.basename(file), /^NOT-A-RESULT-STUB-QUICK/);
  assert.equal(saved.official, false); assert.equal(saved.scores, undefined); assert.match(saved.warning, /Do not quote/); assert.match(fs.readFileSync(path.join(root, `${file}.md`), 'utf8'), /^# NOT A RESULT/);
});
