/*
 * The arithmetic. Every word used here is defined in docs/BENCHMARK.md, which was written before any real run.
 * A row is one deed judged once: { id, verdict, findings: [ids], fields, people }.
 */
'use strict';
const { norm } = require('./deeds.js');
const { KINDS } = require('./facts.js');

const Z = 1.959963985;
// 95% Wilson interval for k out of n.
function wilson(k, n) {
  if (!n) return { k: 0, n: 0, p: null, lo: null, hi: null };
  const p = k / n, z2 = Z * Z, mid = (p + z2 / (2 * n)) / (1 + z2 / n), half = (Z / (1 + z2 / n)) * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n));
  return { k, n, p, lo: k === 0 ? 0 : Math.max(0, mid - half), hi: k === n ? 1 : Math.min(1, mid + half) };
}
const share = (rows, test) => wilson(rows.filter(test).length, rows.length);

const isHold = (r) => r.verdict === 'Hold', isReview = (r) => r.verdict === 'Review';
const isFlagged = (r) => isHold(r) || isReview(r), isUnread = (r) => r.verdict === 'Unread';

const tally = (ids) => ids.reduce((m, id) => { m[id] = (m[id] || 0) + 1; return m; }, {});
// Findings the forged deed has and its genuine twin does not: those the planted error caused.
function blame(forged, twin) { const a = tally(forged), b = tally(twin); return Object.keys(a).filter((id) => a[id] > (b[id] || 0)); }

/* ---------- reading ---------- */

const plainName = (s) => norm(s).replace(/^(dona|d\.|sr\.|senhor|senhora) /, '').replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
const FIELDS = ['date', 'office', 'livro', 'folio', 'area', 'survey'];
const matches = {
  date: (v, t) => v === t.date,
  office: (v, t) => t.office.some((name) => norm(v).includes(name)),
  livro: (v, t) => Number(v) === t.livro,
  folio: (v, t) => Number(v) === t.folio,
  area: (v, t) => t.area.some((a) => Math.abs(a - Number(v)) < 0.5),
  survey: (v, t) => norm(v).replace(/\s/g, '') === norm(t.survey).replace(/\s/g, '')
};

// 'right', 'wrong' (while marked sure), 'unsure'; or 'invented' / 'empty' when the deed does not state the field.
function scoreFields(read, deed) {
  const out = {};
  for (const f of FIELDS) {
    const got = read[f], sure = !!(got && got.sure && got.value != null);
    if (deed.truth[f] == null) out[f] = sure ? 'invented' : 'empty';
    else if (!sure) out[f] = 'unsure';
    else out[f] = matches[f](got.value, deed.truth) ? 'right' : 'wrong';
  }
  const sureNames = (read.people || []).filter((p) => p && p.sure && p.value).map((p) => plainName(p.value));
  const real = new Set(deed.named.map(plainName)), wanted = [...new Set(deed.truth.people.map(plainName))];
  return { fields: out, people: { found: wanted.filter((n) => sureNames.includes(n)).length, wanted: wanted.length, strangers: sureNames.filter((n) => !real.has(n)).length, sure: sureNames.length } };
}

function reading(rows) {
  const out = {};
  for (const f of FIELDS) {
    const got = rows.map((r) => r.fields[f]), stated = got.filter((x) => x === 'right' || x === 'wrong' || x === 'unsure'), silent = got.length - stated.length;
    const of = (x) => wilson(stated.filter((y) => y === x).length, stated.length);
    out[f] = { right: of('right'), wrong: of('wrong'), unsure: of('unsure'), invented: wilson(got.filter((x) => x === 'invented').length, silent) };
  }
  const sum = (key) => rows.reduce((s, r) => s + r.people[key], 0);
  out.people = { right: wilson(sum('found'), sum('wanted')), unsure: wilson(sum('wanted') - sum('found'), sum('wanted')), strangers: wilson(sum('strangers'), sum('sure')) };
  const all = FIELDS.flatMap((f) => rows.map((r) => r.fields[f])).filter((x) => x === 'right' || x === 'wrong' || x === 'unsure');
  out.all = { right: wilson(all.filter((x) => x === 'right').length, all.length), wrong: wilson(all.filter((x) => x === 'wrong').length, all.length), unsure: wilson(all.filter((x) => x === 'unsure').length, all.length) };
  return out;
}

/* ---------- verdicts ---------- */

const CLEAR = ['strong', 'several'];
const caught = (rows) => ({ caught: share(rows, isFlagged), held: share(rows, isHold), rightReason: share(rows, (r) => isFlagged(r) && r.because), unread: share(rows, isUnread) });
const alarms = (rows) => ({ hold: share(rows, isHold), review: share(rows, isReview), either: share(rows, isFlagged), unread: share(rows, isUnread) });

// How often a flag would be right if only `rate` of the deeds coming in had a clear period error.
const precisionAt = (rate, recall, alarm) => (recall == null || alarm == null || recall * rate + alarm * (1 - rate) === 0 ? null : (recall * rate) / (recall * rate + alarm * (1 - rate)));

function verdicts(rows) {
  const by = (...groups) => rows.filter((r) => groups.includes(r.group));
  const clear = by(...CLEAR), weak = by('weak'), genuine = rows.filter((r) => r.label === 'genuine'), dated = [...clear, ...weak];
  const rightly = dated.filter(isFlagged).length, wrongly = genuine.filter(isFlagged).length;
  const heldRightly = dated.filter(isHold).length, heldWrongly = genuine.filter(isHold).length;
  const recall = share(clear, isFlagged).p, alarm = share(genuine, isFlagged).p;
  return {
    precision: wilson(rightly, rightly + wrongly), precisionHold: wilson(heldRightly, heldRightly + heldWrongly), recall: caught(clear),
    genuine: alarms(genuine), genuinePlain: alarms(by('plain')), genuineHard: alarms(by('hard')),
    strong: caught(by('strong')), several: caught(by('several')), weak: caught(weak), careful: caught(by('careful')),
    allForgeries: caught(rows.filter((r) => r.label === 'forged')),
    precisionIf: { '1 in 20': precisionAt(0.05, recall, alarm), '1 in 100': precisionAt(0.01, recall, alarm), '1 in 1000': precisionAt(0.001, recall, alarm) }
  };
}

const groupBy = (rows, key) => rows.reduce((m, r) => { const k = key(r); if (k != null) (m[k] = m[k] || []).push(r); return m; }, {});
const mapValues = (o, f) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, f(o[k])]));

// Years between the deed and the change it gets wrong, for the kinds that have one.
function near(row) {
  const k = row.errors.length === 1 && KINDS[row.errors[0]], edge = k && (k.from || k.until);
  return edge ? (Math.abs(Date.parse(edge) - Date.parse(row.date)) < 3 * 31557600000 ? 'within three years' : 'more than three years') : null;
}

function summarise(rows) {
  const single = rows.filter((r) => r.group === 'strong' || r.group === 'weak');
  const falseIds = tally(rows.filter((r) => r.label === 'genuine' && isFlagged(r)).flatMap((r) => [...new Set(r.findings)]));
  return {
    deeds: rows.length, ...verdicts(rows), reading: reading(rows),
    byKind: mapValues(groupBy(single, (r) => r.errors[0]), caught), byFamily: mapValues(groupBy(single.filter((r) => r.group === 'strong'), (r) => KINDS[r.errors[0]].family), caught),
    byDistance: mapValues(groupBy(single.filter((r) => r.group === 'strong'), near), caught), byTrait: mapValues(groupBy(rows.filter((r) => r.group === 'hard'), (r) => r.hard[0]), alarms),
    byWear: mapValues(groupBy(rows.filter((r) => r.wear), (r) => r.wear), (x) => ({ ...verdicts(x), reading: reading(x) })),
    falseAlarmFindings: falseIds
  };
}

/* ---------- the readable table ---------- */

const pc = (x) => (x == null ? '-' : `${(100 * x).toFixed(1)}%`);
const cell = (w) => (w.n ? `${w.k}/${w.n} = ${pc(w.p)} (${pc(w.lo)} to ${pc(w.hi)})` : 'none');
const grid = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n');

function partTable(name, s, brief) {
  const out = [`## ${name} (${s.deeds} deeds)`, '', grid(['Measure', 'Result, with 95% interval'], [
    ['Recall: clear period errors flagged (Hold or Review)', cell(s.recall.caught)],
    ['... flagged because of the planted error', cell(s.recall.rightReason)],
    ['... given Hold', cell(s.recall.held)],
    ['... could not judge (counts as missed)', cell(s.recall.unread)],
    ['Precision: flagged deeds that do have a period error', cell(s.precision)],
    ['Precision of Hold alone', cell(s.precisionHold)],
    ['False alarms, Hold on a genuine deed', cell(s.genuine.hold)],
    ['False alarms, Review on a genuine deed', cell(s.genuine.review)],
    ['Genuine deeds it could not judge', cell(s.genuine.unread)],
    ['Weak or disputed errors flagged', cell(s.weak.caught)],
    ['Careful forgeries flagged (no period error to find)', cell(s.careful.caught)],
    ['All forgeries of every sort flagged', cell(s.allForgeries.caught)]
  ])];
  if (brief) return out.join('\n');
  out.push('', `If 1 deed in 20 had a clear period error, ${pc(s.precisionIf['1 in 20'])} of flags would be right; at 1 in 100, ${pc(s.precisionIf['1 in 100'])}; at 1 in 1000, ${pc(s.precisionIf['1 in 1000'])}.`);
  const catchRow = ([k, v]) => [k, cell(v.caught), cell(v.rightReason), `${v.held.k}`, `${v.unread.k}`], catchHead = ['Flagged', 'For the right reason', 'Hold', 'Could not judge'];
  const alarmRow = ([k, v]) => [k, cell(v.hold), cell(v.review), `${v.unread.k}`], alarmHead = ['Hold', 'Review', 'Could not judge'];
  out.push('', '### Genuine deeds', '', grid(['Deeds', ...alarmHead], [['Plain', s.genuinePlain], ['Looks wrong, is right', s.genuineHard], ...Object.entries(s.byTrait).map(([k, v]) => [`- ${k}`, v])].map(alarmRow)));
  if (Object.keys(s.falseAlarmFindings).length) out.push('', `Findings behind the false alarms: ${Object.entries(s.falseAlarmFindings).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} (${n})`).join(', ')}.`);
  out.push('', '### Clear errors, by family and by distance from the change', '', grid(['Errors', ...catchHead], [...Object.entries(s.byFamily), ...Object.entries(s.byDistance), ['two or three errors', s.several]].map(catchRow)));
  out.push('', '### By error kind (weak ones are marked)', '', grid(['Kind', ...catchHead], Object.entries(s.byKind).map(([k, v]) => catchRow([KINDS[k].weak ? `${k} (weak)` : k, v]))));
  const R = s.reading;
  out.push('', '### Reading', '', grid(['Field', 'Right and sure', 'Wrong while marked sure', 'Not sure', 'Sure of a value the deed does not state'], [...FIELDS.map((f) => [f, cell(R[f].right), cell(R[f].wrong), cell(R[f].unsure), cell(R[f].invented)]), ['parties', cell(R.people.right), `sure names that nobody in the deed has: ${cell(R.people.strangers)}`, cell(R.people.unsure), '-'], ['all but parties', cell(R.all.right), cell(R.all.wrong), cell(R.all.unsure), '-']]));
  if (Object.keys(s.byWear).length) out.push('', '### By wear', '', grid(['Wear', 'Recall', 'Hold on genuine', 'Review on genuine', 'Could not judge, genuine', 'Could not judge, forged', 'Fields right', 'Fields wrong while sure'], Object.entries(s.byWear).map(([k, v]) => [k, cell(v.recall.caught), cell(v.genuine.hold), cell(v.genuine.review), cell(v.genuine.unread), cell(v.allForgeries.unread), cell(v.reading.all.right), cell(v.reading.all.wrong)])));
  return out.join('\n');
}

module.exports = { wilson, blame, scoreFields, reading, verdicts, summarise, partTable, precisionAt, isFlagged };
