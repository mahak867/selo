/*
 * The held-out set: which deeds there are, and which of them become pictures. The same seed always gives
 * the same set. The published numbers use SEED and FULL; anything else is only a trial.
 */
'use strict';
const crypto = require('node:crypto');
const { stream } = require('./rng.js');
const { iso, parse, daysIn } = require('./words.js');
const { draft, ACTS } = require('./deeds.js');
const { KINDS } = require('./facts.js');
const { ERRORS } = require('./errors.js');
const { HARD } = require('./hard.js');

const SEED = 'selo-held-out-1', TRIAL_SEED = 'selo-trial-1';
const WEARS = ['clean', 'aged', 'worn', 'phone'];

// How many deeds of each sort: `text` in all, of which `pages` are also read as pictures.
const FULL = {
  plain: { text: 160, pages: 72 },
  hard: { text: 8, pages: 4 },      // for each of the hard traits
  strong: { text: 6, pages: 3 },    // for each strong kind, one error in each deed
  weak: { text: 9, pages: 3 },      // for each weak kind
  several: { text: 36, pages: 15 }, // two or three errors in one deed
  careful: { text: 60, pages: 20 }  // forged, with no period error at all
};
const QUICK = { plain: { text: 24, pages: 0 }, hard: { text: 1, pages: 0 }, strong: { text: 1, pages: 0 }, weak: { text: 1, pages: 0 }, several: { text: 4, pages: 0 }, careful: { text: 6, pages: 0 } };

const day = (iso8601) => Math.floor(Date.parse(iso8601) / 864e5);
const date = (n) => new Date(n * 864e5).toISOString().slice(0, 10);
const between = (r, [lo, hi]) => date(r.int(day(lo), day(hi)));

// A third of the errors sit within three years of the true date, where they are hardest to see.
function dateFor(kind, r) {
  const k = KINDS[kind], [lo, hi] = k.years;
  if (r.chance(0.35)) {
    if (k.from && day(k.from) - day(hi) < 730) { const near = date(Math.max(day(lo), day(k.from) - 1095)); return between(r, [near, hi]); }
    if (k.until) return between(r, [lo, date(Math.min(day(hi), day(k.until) + 1095))]);
  }
  for (let i = 0; i < 50; i++) { const d = between(r, [lo, hi]); if (!k.skip || d < k.skip[0] || d > k.skip[1]) return d; }
  throw new Error(`no date for ${kind}`);
}

const PERIODS = [[['1930-06-01', '1944-12-31'], 0.26], [['1945-01-01', '1958-12-31'], 0.36], [['1959-01-01', '1961-12-10'], 0.12], [['1962-06-01', '1970-12-31'], 0.26]];
function anyDate(r) { let x = r.next(); for (const [range, p] of PERIODS) { if ((x -= p) < 0) return between(r, range); } return between(r, PERIODS[0][0]); }

const PRICED = new Set(['cur-escudo-early', 'cur-escudo-late', 'cur-paise-early', 'cur-rupia-late', 'cur-rupee-sign', 'old-small-money', 'portuguese-after-1961']);
function actFor(names, i) {
  const fixed = names.map((n) => HARD[n] && HARD[n].act).find(Boolean);
  if (fixed) return fixed;
  const acts = Object.keys(ACTS).filter((a) => a !== 'lease' || !names.some((n) => PRICED.has(n)));
  return acts[i % acts.length];
}

// Two or three errors that use different parts of the deed and fit one date.
function mixture(r) {
  const strong = Object.keys(KINDS).filter((k) => !KINDS[k].weak), want = r.chance(0.35) ? 3 : 2;
  for (;;) {
    const picked = [], slots = new Set(); let lo = '1930-06-01', hi = '1970-12-31', placed = false;
    for (const k of r.shuffle(strong)) {
      const K = KINDS[k], E = ERRORS[k];
      if (slots.has(E.slot) || (E.place && placed) || K.skip) continue;
      const a = K.years[0] > lo ? K.years[0] : lo, b = K.years[1] < hi ? K.years[1] : hi;
      if (day(b) - day(a) < 365) continue;
      picked.push(k); slots.add(E.slot); lo = a; hi = b; placed = placed || !!E.place;
      if (picked.length === want) return { errors: picked, date: between(r, [lo, hi]) };
    }
  }
}

// Ordinary deeds use the same slots as the forged ones (a court, a law, a licence, a relative abroad), rightly filled.
function benign(r, when) {
  const fit = Object.keys(KINDS).filter((k) => !PRICED.has(k) && when >= KINDS[k].years[0] && when <= KINDS[k].years[1]);
  const first = r.pick(fit), rest = fit.filter((k) => ERRORS[k].slot !== ERRORS[first].slot && !(ERRORS[k].place && ERRORS[first].place));
  return r.chance(0.3) ? [] : r.chance(0.35) ? [first, r.pick(rest)] : [first];
}

function specs(seed, sizes) {
  const out = [], r = (name) => stream(seed, 'set', name);
  const ordinary = (s, i) => { const when = anyDate(s); return { date: when, act: actFor([], i), benign: benign(s, when) }; };
  const add = (group, label, n, pages, name, make) => { const s = r(`${group} ${name}`); for (let i = 0; i < n; i++) out.push({ key: `${group}/${name}/${i}`, group, label, page: i < pages, ...make(s, i) }); };
  add('plain', 'genuine', sizes.plain.text, sizes.plain.pages, '', ordinary);
  Object.keys(HARD).forEach((h, k) => add('hard', 'genuine', sizes.hard.text, sizes.hard.pages, h, (s, i) => ({ date: between(s, HARD[h].years), act: actFor([h], i + k), hard: [h] })));
  Object.keys(KINDS).forEach((e, k) => { const g = KINDS[e].weak ? 'weak' : 'strong'; add(g, 'forged', sizes[g].text, sizes[g].pages, e, (s, i) => ({ date: dateFor(e, s), act: actFor([e], i + k), errors: [e] })); });
  add('several', 'forged', sizes.several.text, sizes.several.pages, '', (s, i) => { const m = mixture(s); return { ...m, act: actFor(m.errors, i) }; });
  add('careful', 'forged', sizes.careful.text, sizes.careful.pages, '', ordinary);
  return out;
}

function build(seed, sizes) {
  const order = stream(seed, 'order'), list = order.shuffle(specs(seed, sizes));
  // Wear is dealt evenly over genuine and forged pages, separately, so no level is all one or the other.
  const deal = { genuine: 0, forged: 0 };
  const deeds = [], twins = {};
  list.forEach((s, i) => {
    const spec = { ...s, seed, id: `d${String(i + 1).padStart(4, '0')}` };
    const d = draft(spec);
    if (s.page) d.wear = WEARS[deal[s.label]++ % WEARS.length];
    deeds.push(d);
    if (spec.errors) twins[d.id] = draft({ ...spec, plant: false, label: 'genuine', group: 'twin' });
  });
  const fingerprint = crypto.createHash('sha256').update(JSON.stringify(deeds.map((d) => [d.id, d.label, d.group, d.errors, d.hard, d.truth, d.text, d.wear || '']))).digest('hex').slice(0, 16);
  return { seed, deeds, twins, fingerprint };
}

module.exports = { build, SEED, TRIAL_SEED, FULL, QUICK, WEARS };
