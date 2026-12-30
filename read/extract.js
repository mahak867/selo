/*
 * Turn OCR words into deed fields. Pure and deterministic: no model, no network.
 * Every field keeps the words it came from, so a finding can be drawn on the scan.
 *
 * A deed must state its day, month, year, place and office, and write numbers in words (Código do Notariado,
 * docs/SOURCES.md), but notaries phrased this in many ways. So this looks for each part, not for one sentence.
 * Deeds also quote other deeds. Only a value given before the parties appear is taken as the deed's own.
 */
'use strict';

const SURE = 50; // OCR word confidence below this is "could not read"

const NUMBERS = {
  um: 1, uma: 1, primeiro: 1, dois: 2, duas: 2, tres: 3, trez: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10,
  onze: 11, doze: 12, treze: 13, catorze: 14, quatorze: 14, quinze: 15, dezasseis: 16, dezesseis: 16, dezaseis: 16, dezeseis: 16,
  dezassete: 17, dezessete: 17, dezasete: 17, dezesete: 17, dezoito: 18, dezanove: 19, dezenove: 19,
  vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, cincoenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90, cem: 100, cento: 100,
  duzentos: 200, trezentos: 300, quatrocentos: 400, quinhentos: 500, seiscentos: 600, setecentos: 700, oitocentos: 800, novecentos: 900
};
const MONTHS = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const isNumber = (w) => w === 'mil' || w in NUMBERS;

// "mil novecentos e sessenta" -> 1960. Returns null if any word is not a number word.
function number(words) {
  let total = 0, seen = false;
  for (const w of plain(words).split(/[\s,]+/)) {
    if (w === 'e' || w === '') continue;
    if (!isNumber(w)) return null;
    if (w === 'mil') total = (total || 1) * 1000; else total += NUMBERS[w];
    seen = true;
  }
  return seen ? total : null;
}

// Join OCR words into one text and remember which word each character came from.
// A word split at the end of a line ("Pana-" "ji") is joined again.
function layout(words) {
  let text = '';
  const spans = words.map((w, i) => {
    const before = i && words[i - 1].text, t = w.text.normalize('NFC');
    if (before && /\p{L}-$/u.test(before) && /^\p{Ll}/u.test(t)) text = text.slice(0, -1); else if (text) text += ' ';
    const start = text.length;
    text += t;
    return { start, end: text.length, confidence: w.confidence, box: w.box };
  });
  for (let i = 1; i < spans.length; i++) if (spans[i - 1].end > spans[i].start) spans[i - 1].end = spans[i].start;
  return { text, spans };
}

function wordsAt(spans, start, end) { return spans.filter((s) => s.start < end && s.end > start); }

function at(doc, start, end, value) {
  const ws = wordsAt(doc.spans, start, end);
  const confidence = ws.length ? Math.min(...ws.map((w) => w.confidence)) : 0;
  return { value, quote: doc.text.slice(start, end), start, end, confidence, boxes: ws.map((w) => w.box) };
}

const all = (text, re) => [...text.matchAll(re)];

// The number that starts at `from`: figures ("77", "77-B") or words ("setenta e sete").
// `cut` means the words stop in the middle ("mil novecentos e ..."), so the number cannot be trusted.
function numberFrom(text, from) {
  const rest = text.slice(from), fig = /^(\d{1,3}(?:\.\d{3})+|\d{1,5})(?![\d/]|[.,]\d)(?:\s?-\s?(\p{Lu})(?!\p{L}))?/u.exec(rest);
  if (fig) { const n = +fig[1].replace(/\./g, ''); return { value: fig[2] ? n + '-' + fig[2] : n, end: from + fig[0].length, cut: false }; }
  const run = [], re = /[\s,]*(\p{L}+)/uy;
  let end = 0, next = null;
  for (let m; (m = re.exec(rest));) {
    const w = plain(m[1]);
    // A word after a comma, or "diante de mim", is not a misread number.
    if (w !== 'e' && !isNumber(w)) { if (!m[0].includes(',') && w !== 'diante') next = w; break; }
    // "mil novecentos e trinta, e desde agora": the comma ends the number.
    if (w === 'e' && run.length && m[0].includes(',')) break;
    run.push(w);
    if (w !== 'e') end = re.lastIndex;
  }
  if (!end || run[0] === 'e') return null;
  return { value: number(run.join(' ')), end: from + end, cut: run[run.length - 1] === 'e' || (next && next.length > 4 && Object.keys(NUMBERS).some((k) => k.length > 4 && apart(k, next) <= 2)) };
}

// The year in words that starts at `from`, where the page is worn: "de nil — novecentos e % cinquenta e três".
// Stray marks between the words are passed over, and a damaged word counts only when one number word is clearly nearest.
const HUNDREDS = ['setecentos', 'oitocentos', 'novecentos'], TENS = ['vinte', 'trinta', 'quarenta', 'cinquenta', 'cincoenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
const TEENS = Object.keys(NUMBERS).filter((k) => NUMBERS[k] >= 10 && NUMBERS[k] < 20), UNITS = ['um', 'dois', 'tres', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove'];
function nearest(word, list, far) {
  if (list.includes(word)) return word;
  const by = list.map((k) => ({ k, d: apart(k, word) })).sort((a, b) => a.d - b.d), first = by[0];
  const next = by.find((b) => NUMBERS[b.k] !== NUMBERS[first.k]);
  return first.d <= far(first.k) && next.d >= first.d + 2 ? first.k : null;
}
function wornYear(text, from) {
  const parts = all(text.slice(from, from + 110), /[^\s,]+|,/gu).map((m) => ({ w: plain(m[0]).replace(/[^a-z]/g, ''), comma: m[0] === ',', end: from + m.index + m[0].length }));
  let i = 0;
  const junk = (p) => !p.comma && p.w !== 'e' && p.w.length <= 2 && p.w !== 'um';
  const skip = (n) => { for (let k = 0; k < n && i < parts.length && junk(parts[i]); k++) i++; };
  skip(3);
  if (!parts[i] || !/^(?:mil|[a-z]?[mnh]?[iíl][l1i]|n?mil|mill?|rnil|anil|nil|mjl)$/.test(parts[i].w)) return null;
  i++; skip(4);
  let hundred = parts[i] && nearest(parts[i].w, HUNDREDS, () => 3);
  // "no ecentos": the word came apart.
  if (!hundred && parts[i]) hundred = nearest(parts[i - 1].w + parts[i].w, HUNDREDS, () => 2);
  if (!hundred) return null;
  let value = 1000 + NUMBERS[hundred], end = parts[i].end, cut = true;
  i++; skip(4);
  if (!parts[i] || parts[i].w !== 'e') return { value, end, cut };
  i++; skip(4);
  const teen = parts[i] && nearest(parts[i].w, TEENS.concat(TENS), (k) => k.length > 5 ? 2 : 1);
  if (!teen) return { value, end, cut };
  value += NUMBERS[teen]; end = parts[i].end; i++;
  if (TEENS.includes(teen)) return { value, end, cut: false };
  // After "cinquenta" the year either ends here or goes on with "e três".
  let marks = 0;
  while (i < parts.length && junk(parts[i]) && marks < 4) { i++; marks++; }
  if (!parts[i] || parts[i].w !== 'e') return { value, end, cut: marks > 0 && !!parts[i] && !parts[i].comma && parts[i].w.length > 0 && marks < 4 };
  i++;
  while (i < parts.length && (junk(parts[i]) || parts[i].w === 'e')) i++;
  const unit = parts[i] && nearest(parts[i].w, UNITS, (k) => k.length > 3 ? 1 : 0);
  return unit ? { value: value + NUMBERS[unit], end: parts[i].end, cut: false } : { value, end, cut: true };
}

// The number that ends just before `to`.
function numberBefore(text, to) {
  const words = all(text.slice(Math.max(0, to - 90), to), /[\p{L}\d.ºª°]+/gu), base = Math.max(0, to - 90);
  const last = words[words.length - 1];
  if (!last) return null;
  if (/^\d/.test(last[0])) { const f = /^(\d{1,3}(?:\.\d{3})+|\d+)\.?[ºª°]?$/.exec(last[0]); return f && { value: +f[1].replace(/\./g, ''), start: base + last.index }; }
  let i = words.length;
  while (i > 0 && (plain(words[i - 1][0]) === 'e' || isNumber(plain(words[i - 1][0])))) i--;
  while (i < words.length && plain(words[i][0]) === 'e') i++;
  if (i === words.length) return null;
  return { value: number(words.slice(i).map((w) => w[0]).join(' ')), start: base + words[i].index };
}

// How many letters apart two words are.
function apart(a, b) {
  let row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

function isoDate(year, month, day) {
  const iso = [year, String(month).padStart(2, '0'), String(day).padStart(2, '0')].join('-');
  return year >= 1700 && year < 2100 && !isNaN(Date.parse(iso)) && new Date(iso + 'T00:00:00Z').toISOString().slice(0, 10) === iso ? iso : null;
}

// Months and days that a worn page has damaged, put right: "vinte e cifico de Novesdoro", "a vinte À de Novembro",
// "Dezembrofdo ano". Only words beside a month are touched, and `map` says where each character was on the page.
function mend(text) {
  const words = all(text, /\S+/gu).map((m) => ({ t: m[0], w: plain(m[0]).replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, ''), at: m.index, end: m.index + m[0].length }));
  const DAYS = ['primeiro', 'um', 'dois', 'tres', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'vinte', 'trinta'].concat(TEENS), JOIN = /^(?:de?|do|mes|dias?|corrente)$/;
  const junk = (x) => x.w.length <= 1 && !/^[e\d]$/.test(x.w) && !/[,.;:]$/.test(x.t);
  const change = (x, to) => { if (x.w !== to) { x.t = to + (/[,.;:]$/.exec(x.t) || [''])[0]; x.w = to; } };
  words.forEach((x, i) => {
    let month = MONTHS.includes(x.w) ? x.w : null;
    if (!month) {
      const glued = MONTHS.find((m) => x.w.startsWith(m) && /^[a-z]{0,2}d[eo]$/.test(x.w.slice(m.length)));
      if (glued) { x.t = glued + ' ' + x.w.slice(-2); x.w = month = glued; }
    }
    if (!month) {
      const before = words.slice(Math.max(0, i - 3), i).map((b) => b.w).join(' ');
      const year = /^de (?:mil|1[89]\d\d)\b/.test(words.slice(i + 1, i + 3).map((b) => b.w).join(' '));
      if (x.w.length < 4 || !/ d[eo]$/.test(' ' + before) || !year && !new RegExp('(?:mes|\\d|' + DAYS.join('|') + ') d[eo]$').test(before)) return;
      const by = MONTHS.map((k) => ({ k, d: apart(k, x.w) })).sort((p, q) => p.d - q.d);
      if (by[0].d > (by[0].k.length > 6 ? 3 : by[0].k.length > 4 ? 2 : 1) || by[1].d < by[0].d + 2) return;
      change(x, month = by[0].k);
    }
    let seen = false;
    for (let j = i - 1; j >= 0 && j > i - 12; j--) {
      const y = words[j];
      if (y.gone) continue;
      if (junk(y)) {
        const past = words[j - 1];
        if (seen ? past && past.w === 'e' : past && (JOIN.test(past.w) || DAYS.includes(past.w) || /^\d{1,2}$/.test(past.w))) { y.gone = true; continue; }
        break;
      }
      if (y.w === 'e' ? seen : !seen && JOIN.test(y.w)) continue;
      if (/\d/.test(y.w)) break;
      const day = nearest(y.w, DAYS, (k) => k.length > 4 ? 2 : k.length > 3 ? 1 : 0);
      if (!day || (seen && words[j + 1].w !== 'e')) break;
      change(y, day); seen = true;
    }
  });
  let out = '';
  const map = [];
  words.forEach((x) => {
    if (x.gone) return;
    if (out) { map.push(x.at); out += ' '; }
    for (let k = 0; k < x.t.length; k++) map.push(Math.min(x.at + k, x.end - 1));
    out += x.t;
  });
  return { text: out, map };
}

// The formula that opens a notary's deed, as real deeds write it: "aos dez (10) dias do mês de Julho", with the year after
// it or before it, figures repeated in brackets, and stray marks and dots in between. The words and the figures check each
// other: where both can be read and they differ, that part is lost and the date goes to a person.
const LINK = /^(?:d[aeo]?|do|corrente|m[eao]s|mez|ano|anno|era|crista|graca|nascimento|nosso|senhor|jesus|cristo|presente|d[ao].{2,4}de)$/;
const links = (t) => LINK.test(t) || t.length === 3 && ['mes', 'mez', 'ano'].some((k) => apart(k, t) <= 1);
const realYear = (v) => v >= 1700 && v < 2100;
function formulas(text) {
  const w = all(text, /\p{L}+|\d+(?:\.\d{3})*/gu).map((m) => ({ t: plain(m[0]), at: m.index, end: m.index + m[0].length, figure: /^\d/.test(m[0]) ? +m[0].replace(/\./g, '') : null }));
  const far = (a, b) => w[b].at - w[a].end > 14, stray = (x) => x.figure === null && x.t.length <= 2 && x.t !== 'um' && x.t !== 'e';
  // Two readings of one number. `null` when neither was read, 0 when they disagree.
  const agree = (a, b) => a && b ? (a === b ? a : 0) : a || b || null;
  // The year in words from "mil". `cut` when a word of it is missing or damaged.
  const inWords = (from) => {
    let said = numberFrom(text, from);
    if (!said || said.cut || said.value % 100 === 0 || /^\W*(?:\S{1,2}\W+)?e\s/iu.test(text.slice(said.end))) {
      const worn = wornYear(text, from);
      // "mil | novecentos e quarenta (1940), aos dez": a bracket or a comma says that no word is missing.
      if (worn && worn.cut && worn.value % 100 && /^\s*(?:[^\s\p{L}]{1,2}\s+)?[(,]/u.test(text.slice(worn.end))) worn.cut = false;
      if (worn) said = worn; else if (said) said.cut = true;
    }
    return said && realYear(said.value) && said.value % 100 ? { ...said, cut: !!said.cut || broken(text, said) } : null;
  };
  // Words that broke off after "mil novecentos e cinquenta e" still have to fit the figures.
  const match = (said, figure) => !said ? figure : !said.cut ? agree(said.value, figure) : !figure ? 0 : said.value === figure - figure % 10 || said.value === figure ? figure : 0;
  const yearAt = (i) => {
    const x = w[i];
    if (!x) return null;
    if (x.figure !== null) {
      if (!realYear(x.figure) || x.figure < 1000) return null;
      const said = w[i + 1] && !far(i, i + 1) && w[i + 1].t === 'mil' ? inWords(w[i + 1].at) : null;
      return { value: match(said, x.figure), twice: !!said, end: said ? said.end : x.end, parts: [[x.at, x.end], said && !said.cut && [w[i + 1].at, said.end]] };
    }
    if (x.t !== 'mil') return null;
    const said = inWords(x.at);
    if (!said) return null;
    let j = i; while (w[j] && w[j].at < said.end) j++;
    let k = j; while (k < j + (said.cut ? 4 : 2) && w[k] && w[k].figure === null && !far(k - 1, k) && (said.cut ? w[k].t.length < 6 : stray(w[k]))) k++;
    const figure = w[k] && w[k].figure !== null && !far(k - 1, k) && realYear(w[k].figure) ? w[k].figure : null;
    return { value: match(said, figure), twice: !!figure, end: figure ? w[k].end : said.end, parts: [!said.cut && [x.at, said.end], figure && [w[k].at, w[k].end]] };
  };
  const out = [];
  w.forEach((x, k) => {
    if (!/^(?:dias?|dlas|dins)$/.test(x.t)) return;
    let m = k + 1, marks = 0;
    while (w[m] && m < k + 8 && !far(m - 1, m) && !MONTHS.includes(w[m].t) && (links(w[m].t) || w[m].t.length <= 4 && w[m - 1].t === 'do' && w[m + 1] && w[m + 1].t === 'de' || stray(w[m]) && ++marks <= 3)) m++;
    const month = w[m] ? MONTHS.indexOf(w[m].t) + 1 : 0;
    if (!month || m === k + 1) return;
    // The day, back from "dias".
    let i = k - 1, figure = null, said = null, first = k, skipped = 0, dayAt = [];
    for (; i >= 0 && i > k - 9 && !far(i, i + 1); i--) {
      const y = w[i];
      if (y.figure !== null) { if (figure !== null) break; figure = y.figure; first = i; if (figure >= 1 && figure <= 31) dayAt.push([y.at, y.end]); continue; }
      if (isNumber(y.t)) {
        if (said !== null) break;
        let j = i; while (j > 0 && !far(j - 1, j) && !/[,;.]/.test(text.slice(w[j - 1].end, w[j].at)) && (isNumber(w[j - 1].t) || w[j - 1].t === 'e' && j > 1 && isNumber(w[j - 2].t))) j--;
        said = number(w.slice(j, i + 1).map((z) => z.t).join(' ')) || 0; dayAt.push([w[j].at, w[i].end]); first = i = j; continue;
      }
      // "de zoito": the word came apart at the end of a line.
      const whole = i > 0 && said === null && figure === null && w[i - 1].t.length > 1 && TEENS.includes(w[i - 1].t + y.t) ? w[i - 1].t + y.t : null;
      if (whole) { said = NUMBERS[whole]; dayAt.push([w[i - 1].at, y.end]); first = --i; continue; }
      if (!stray(y) || /^(?:ao|no|em)$/.test(y.t) || ++skipped > 2) break;
    }
    const twice = said && said === figure;
    const real = (v) => v >= 1 && v <= 31 ? v : null, day = said === 0 || said > 31 ? 0 : agree(said, real(figure));
    // The year after the month, past "(02) do ano de", or else just before the day.
    let j = m + 1, end = w[m].end, year = null, start = w[first].at, clash = false;
    if (w[j] && w[j].figure !== null && w[j].figure <= 12 && !far(m, j) && /^\s*\(/.test(text.slice(w[m].end, w[j].at + 1))) { clash = w[j].figure !== month && w[j].figure > 0; j++; }
    marks = 0;
    while (w[j] && j < m + 14 && !far(j - 1, j) && w[j].t !== 'mil' && w[j].figure === null && (links(w[j].t) || stray(w[j]) && ++marks <= 3)) j++;
    if (w[j] && !far(j - 1, j)) year = yearAt(j);
    if (year) { end = Math.max(end, year.end); } else {
      for (let b = first - 1; b >= 0 && b > first - 16; b--) {
        const got = w[b].t === 'mil' || w[b].figure !== null && w[b].figure >= 1000 ? yearAt(b) : null;
        if (!got) continue;
        const gap = all(text.slice(got.end, start), /[\p{L}\d]+/gu).map((g) => g[0]);
        if (gap.length > 4 || gap.some((g) => g.length > 3 && !/^\d/.test(g))) break;
        // "(1956)" stands after its words, so the words may still come.
        if (w[b].figure !== null && w.slice(Math.max(0, b - 9), b).some((z) => z.t === 'mil')) continue;
        year = got;
        const ano = all(text.slice(Math.max(0, w[b].at - 110), w[b].at), /(?<!\p{L})ann?o(?!\p{L})/giu).pop();
        start = ano ? Math.max(0, w[b].at - 110) + ano.index : w[b].at;
        break;
      }
    }
    out.push({ start, end, month: w[m].at, parts: year && [dayAt, [[w[m].at, w[m].end]], year.parts.filter(Boolean)], value: year && year.value && day && !clash ? isoDate(year.value, month, day) : null, checked: !!(twice && year && year.twice), year: year && year.value ? year.value : 0, lost: day === 0 || clash || !!year && !year.value });
  });
  return out;
}

// A year that ends on a ten, with rubbish after it, may have lost its last word.
const broken = (text, year) => year.value % 10 === 0 && /\p{L}/u.test(text[year.end - 1]) && /^\s+(?!\p{L}{3}|\(|[ao]s?\s|e[mu]?\s|n[ao]\s|[àé]\s)\S/u.test(text.slice(year.end));

// Every date on the page: day, month and year in either order, in words or figures.
function dates(doc) {
  const { text, map } = mend(doc.text), out = [];
  for (const m of all(text, new RegExp('(?<!\\p{L})(?:' + MONTHS.join('|').replace('marco', 'mar[çc]o') + ')(?!\\p{L})', 'giu'))) {
    const month = MONTHS.indexOf(plain(m[0])) + 1;
    const glue = /(?:\s+dias?)?(?:\s*,)?(?:\s+d[eo]\s+(?:corrente\s+)?m[êeé][sz])?(?:\s+d[eo])?\s*$/iu.exec(text.slice(0, m.index));
    // "Aos dqze dias do mês de Março de ..." has lost its day, but its year still counts.
    let day = numberBefore(text, glue.index) || (/dias?(?!\p{L})/iu.test(glue[0]) ? { value: 0, start: glue.index } : null);
    // "em sbis de Agosto de mil novecentos e ...": the day is damaged, but the month and year still count.
    const lost = !day && /\sd[eo]\s*$/iu.test(glue[0]) && /(?<!\p{L})(?:em|aos|dia|hoje,?)\s+((?!fins|meados|princ|in[íi]cios|m[êe]s|festa)[^\s,.;]{2,9})$/iu.exec(text.slice(0, glue.index));
    if (lost) day = { value: 0, start: glue.index - lost[1].length };
    if (!day) continue;
    let from = m.index + m[0].length, start = day.start;
    from += /^(?:\s*,)?(?:\s+d[eo]\s+ano)?(?:\s+da\s+gra[çc]a)?(?:\s+d[eo](?:(?!\p{L})|(?=\p{L}1[89]\d\d)))?\s*(?:[^\s\d,.;](?=1[89]\d\d(?!\d)))?/iu.exec(text.slice(from))[0].length;
    // "de : 1965", "Novembro j de 1939"
    const marks = /^(?:(?!e\s)[^\s\d]{1,2}\s+){1,3}(?:de\s+)?(?=1[89]\d\d(?!\d))/iu.exec(text.slice(from));
    if (marks) from += marks[0].length;
    let year = numberFrom(text, from);
    // "de 0947", "de $947": the first figure of the year is damaged.
    const short = /^[^\s\d,.;]?0?(9\d\d)(?![\d/.,]\d|\d)/u.exec(text.slice(from));
    if (short && /d[eo]\s*$/iu.test(text.slice(0, from))) year = { value: 1000 + +short[1], end: from + short[0].length, cut: false };
    if (!year || year.value < 1700 || year.cut || year.value % 100 === 0) { const worn = wornYear(text, from); if (worn && (!worn.cut || !year || year.value < 1700)) year = worn; }
    let end = year ? year.end : m.index + m[0].length;
    if (!year || year.value < 1000) {
      // "no ano do Nascimento ... de mil novecentos e cinquenta e cinco, aos vinte e um dias do mês de Junho"
      const earlier = all(text.slice(Math.max(0, day.start - 220), day.start), /(?<!\p{L})ano(?!\p{L})[^.]{0,80}?(?<!\p{L})(?=mil(?!\p{L})|1\.?\d{3}(?!\d))/giu).pop();
      if (!earlier) { year = null; end = m.index + m[0].length; } else {
        start = Math.max(0, day.start - 220) + earlier.index;
        year = numberFrom(text, start + earlier[0].length);
      }
    }
    // "mil novecentos e trinta P— AA": what follows is not the end of a sentence, so the last word may be lost.
    if (year && !year.cut && broken(text, year)) year.cut = true;
    // A year in words that ends at the century has probably lost its last words.
    const y = year && realYear(year.value) && !year.cut && !(year.value % 100 === 0 && /\p{L}/u.test(text[year.end - 1])) ? year.value : 0;
    const lead = /(?<!\p{L})(?:aos?|no\s+dia|em|dia)\s*$/iu.exec(text.slice(0, start));
    const value = day.value >= 1 && day.value <= 31 ? isoDate(y, month, day.value) : null;
    // "mil novecentos e trinta e ..." still says the thirties.
    const ten = year && !y && year.value % 10 === 0 && year.value % 100 && year.value > 1700 && year.value < 2100 ? year.value : 0;
    out.push({ month: m.index, start: lead ? lead.index : start, end, value, opens: !!lead || start !== day.start, from: value || (y ? y + '-01-01' : ten ? ten + '-01-01' : null), to: value || (y ? y + '-12-31' : ten ? ten + 9 + '-12-31' : null) });
  }
  for (const f of formulas(text)) {
    const same = out.find((d) => d.month === f.month);
    if (same && same.value && same.value === f.value) { same.parts = f.parts; same.checked = f.checked; continue; }
    if (same && same.value && !f.value && !f.lost) continue;
    const lead = /(?<!\p{L})(?:aos?|no\s+dia|em|dia)[\s.,-]*$/iu.exec(text.slice(0, f.start)), y = f.year;
    const got = { month: f.month, checked: f.checked, parts: f.parts, start: lead ? lead.index : f.start, end: f.end, value: f.value, opens: true, from: f.value || (y ? y + '-01-01' : null), to: f.value || (y ? y + '-12-31' : null) };
    if (!same) out.push(got);
    else if (f.value || f.lost) Object.assign(same, f.value && same.value ? { ...got, value: null } : got);
  }
  // "15-X-1936": the month in Roman figures, as offices often wrote it.
  for (const m of all(text, /(?<![\p{L}\d/.-])(\d{1,2})\s?[/.-]\s?(VIII|VII|VI|IV|IX|V|XII|XI|X|III|II|I)\s?[/.-]\s?(\d{4})(?![\d/-])/gu)) {
    const value = isoDate(+m[3], ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'].indexOf(m[2]) + 1, +m[1]);
    out.push({ start: m.index, end: m.index + m[0].length, value, opens: false, from: value, to: value });
  }
  for (const m of all(text, /(?<![\d/.-])(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})(?![\d/-])/g)) { const value = isoDate(+m[3], +m[2], +m[1]); out.push({ start: m.index, end: m.index + m[0].length, value, opens: false, from: value, to: value }); }
  // "Hoje, 25 de lã de 1937": the month is lost, but the year still counts.
  for (const m of all(text, /(?<![\p{L}\d])hoje\s?,?\s(?:\d{1,2}|[\p{L}]+(?:\se\s[\p{L}]+)?)\sde\s(?:\S{1,10}\s)?de\s(1[89]\d\d)(?!\d)/giu)) {
    if (!out.some((d) => d.start < m.index + m[0].length && d.end > m.index)) out.push({ start: m.index + 5, end: m.index + m[0].length, value: null, opens: false, from: m[1] + '-01-01', to: m[1] + '-12-31' });
  }
  const home = ([a, b]) => [map[a], map[b - 1] + 1];
  return out.map((d) => ({ ...d, ...(d.parts && { parts: d.parts.map((p) => p.map(home)) }), start: map[d.start], end: map[d.end - 1] + 1 })).sort((a, b) => a.start - b.start);
}

const NUMBER_SIGN = /^(?:n[úu]mero|num\.|n\s?[.,]?\s?[ºo°*"'”]?\s?\.?)\s*(?=[\p{L}\d])/iu;
function numbered(doc, re) {
  const out = [];
  for (const m of all(doc.text, re)) {
    const from = m.index + m[0].length, sign = NUMBER_SIGN.exec(doc.text.slice(from));
    const n = numberFrom(doc.text, from) || (sign && numberFrom(doc.text, from + sign[0].length));
    if (n) out.push({ start: m.index, end: n.end, value: n.cut ? null : n.value });
  }
  return out;
}
const books = (doc) => numbered(doc, /(?<!\p{L})livros?(?:\s+de\s+(?:notas|testamentos|procura[çc][õo]es))?(?:\s+(?:para|de)\s+escrituras?(?:\s+diversas)?)?(?:\s+deste\s+cart[óo]rio)?\s*[,:]?\s*/giu);
const folios = (doc) => numbered(doc, /(?<!\p{L})(?:folhas?|fls?\s?\.?|fol\.)\s*/giu);

// One notary's office is named by its comarca or by the town it sits in, so both count as the same place.
const SEAT = { margao: 'salcete', mapuca: 'bardez', mapusa: 'bardez', pangim: 'ilhas', panjim: 'ilhas', panaji: 'ilhas', 'nova goa': 'ilhas' };
function offices(doc) {
  const re = /(?<!\p{L})(?:[Cc]art[óo]rio|CART[ÓO]RIO|[Ss]ecretaria|SECRETARIA|[Nn]otas\s+do\s+[Nn]ot[áa]rio|[Nn]ot[áa]rio(?:\s+[Pp][úu]blico)?(?=\s+d[ao]\s+[Cc]omarca))(?:\s+(?:[Nn]otarial|NOTARIAL|[Pp][úu]blic[oa]|do\s+[Nn]ot[áa]rio(?:\s+[Pp][úu]blico)?))?\s+(?:(?:d[aeo]|D[AEO]|n[ao])\s+(?:[Cc]omarca|[Jj]ulgado(?:\s+[Mm]unicipal)?|[Cc]oncelho|[Vv]ila|[Cc]idade|COMARCA|JULGADO(?:\s+MUNICIPAL)?|CONCELHO)\s+)?(d[aeo]s?|D[AEO]S?|em|EM)\s+(Nova\s+Goa|NOVA\s+GOA|\p{Lu}\p{L}+)/gu;
  return all(doc.text, re).map((m) => {
    const town = plain(m[2]).replace(/\s+/g, ' ');
    return { start: m.index, end: m.index + m[0].length, value: 'cartorio notarial ' + plain(m[1]) + ' ' + town, same: SEAT[town] || town };
  });
}

const surveys = (doc) => all(doc.text, /(?<!\p{L})(?:n[úu]meros?|n\s?[.,]?\s?[ºo°]\s?\.?)\s*(\d{1,4}\s?\/\s?\d{1,3}(?:-?\p{Lu}(?!\p{L}))?)(?![\d/])/giu)
  .map((m) => ({ start: m.index, end: m.index + m[0].length, value: m[1].replace(/\s/g, '') }));

function areas(doc) {
  return all(doc.text, /(?:([\d.,]*\d)\s*)?(?<!\p{L})(?:m\s?[²2](?!\d)|m\S{1,2}(?=\))|metros\s+quadrados)/giu).map((m) => {
    if (m[1]) return { start: m.index, end: m.index + m[0].length, value: parseFloat(m[1].replace(/\./g, '').replace(',', '.')) };
    const n = numberBefore(doc.text, m.index);
    return n && { start: n.start, end: m.index + m[0].length, value: n.value };
  }).filter(Boolean);
}

// Names of the people who appear before the notary. Someone named after "de", "em" or "com" is a relative or a place.
const TITLES = /^(?:senhor(?:es|as?)?|sr|sra|don?a|dom|doutora?|dr|dra|padre|reverendo|exm[oa]|excelentissim[oa]|primeir[oa]s?|segund[oa]s?|terceir[oa]s?|quart[oa]s?|outorgantes?|vendedor(?:es|as?)?|comprador(?:es|as?)?|doador(?:es|as?)?|donatari[oa]s?|como|e|os?|as?|ele|ela)$/;
const NOT_PEOPLE = /^(?:rua|largo|avenida|travessa|bairro|estrada|praca|cartorio|conservatoria|comarca|concelho|freguesia|estado|republica|repartica?o|portugal|portuguesa?|india|goa|ilhas|nova|velha|banco|camara|municipal|comunidade|companhia|sociedade|igreja|notarial|notario|codigo|decreto|bilhete|identidade|uniao|indiana|provincia|reino|mocambique|angola|lisboa|bombaim|lourenco|marques|ministerio|direccao|direcao|direccoes|fazenda|registo|predial|civil|tribunal|juizo|juiz|matriz|predio|sao|santo|santa|nosso|nossa|jesus|cristo|deus|livro|folhas?|escritura|testamento|procuracao|contrato|recibo|declaracao|certidao|governo|administracao|district[oa]|district|vila|cidade|aldeia|taluka|secretaria|janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)$/;
function people(doc) {
  // Where nobody "appears", as in a private contract, a will or a declaration, the parties are still named early on.
  const from = /compar[ec]\p{L}{3,}/iu.exec(doc.text);
  const start = from ? from.index + from[0].length : 0, rest = doc.text.slice(start, start + 1400);
  const stop = /(?<!\p{L})(?:foi\s+dito|disser?am?|declar(?:ou|aram|am?)|pel[oa]s?\s+(?:vended|compra|primei|segund|outorg|doad|dit|mesm|referid)\p{L}*|e\s+por\s+el[ea]s?|o\s+prédio|cuja\s+identidade|verifiquei|reconhe[cç]\p{L}+)(?!\p{L})/iu.exec(rest);
  const part = stop && (from || stop.index > 300) ? rest.slice(0, stop.index) : rest, out = [];
  const WORD = "(?:\\p{Lu}['’])?\\p{Lu}\\p{L}+", re = new RegExp("(?<![\\p{L}'’])" + WORD + "(?:\\s+(?:(?:d[aeo]s?|D[AEO]S?)\\s+|[dD]['’])?" + WORD + ')+' +
    // "Rosa Botelho e Vaz" is one person. "Rosa Botelho e João Vaz" is two.
    "(?:\\s+e\\s+" + WORD + "(?![\\p{L}'’])(?!\\s+(?:(?:d[aeo]s?|D[AEO]S?)\\s+|[dD]['’])?\\p{Lu}))?", 'gu');
  let relative = false, lastEnd = -1;
  for (const m of all(part, re)) {
    const before = plain(part.slice(Math.max(0, m.index - 40), m.index));
    const chained = relative && /^\s*e\s*$/.test(plain(part.slice(lastEnd, m.index)));
    relative = chained || /(?:filh|net|viuv|herdeir)[oa]s?\s+(?:legitim[oa]\s+)?d[aeo]s?\s*$/.test(before);
    lastEnd = m.index + m[0].length;
    if (chained || /(?:^|[^a-z])(?:d[aeo]s?|n[ao]s?|em|com|sobre)\s*$/.test(before)) continue;
    // The notary is not one of the parties.
    if (!from && /(?:notari[oa]|ajudante|escriva\w*)[,:]?\s*(?:\S+\s*)?$/.test(before)) continue;
    const ws = all(m[0], /[\p{L}'’]+/gu);
    while (ws.length && TITLES.test(plain(ws[0][0]))) ws.shift();
    while (ws.length && TITLES.test(plain(ws[ws.length - 1][0]))) ws.pop();
    if (ws.length < 2 || ws.some((w) => NOT_PEOPLE.test(plain(w[0])))) continue;
    const a = start + m.index + ws[0].index, b = start + m.index + ws[ws.length - 1].index + ws[ws.length - 1][0].length;
    out.push(at(doc, a, b, doc.text.slice(a, b)));
  }
  return out;
}

// Which of several values is this deed's own? `alone` is false when that is not certain, and then a person must say.
const pick = (doc, f, alone) => ({ ...at(doc, f.start, f.end, f.value), ...(f.parts && f.value && { confidence: clear(doc, f.parts), checked: !!f.checked }), alone });
// How clearly a date was read: the weakest of its day, month and year, not of the marks and pious words around them.
// Where a part is given in words and in figures that agree, the clearer of the two counts.
const clear = (doc, parts) => Math.min(...parts.map((p) => Math.max(...p.map(([a, b]) => Math.min(...wordsAt(doc.spans, a, b).filter((w) => w.end - w.start > 1 || /[\p{L}\d]/u.test(doc.text.slice(w.start, w.end))).map((w) => w.confidence))))));
const kinds = (found) => new Set(found.map((f) => f.same || f.value)).size;
function own(doc, found, opening) {
  if (!found.length) return null;
  const early = opening === null ? found : found.filter((f) => f.start < opening);
  if (early.length) return pick(doc, early[0], kinds(early) === 1);
  // Some deeds give their book and folio in the closing line: "Lavrada a folhas doze do livro de notas número quarenta".
  const closing = found.filter((f) => closes(doc.text, f.start));
  return closing.length ? pick(doc, closing[0], kinds(closing) === 1) : pick(doc, found[0], false);
}

// The words just before `at`, back to the start of its sentence. "n.º" and "fls." do not end one.
function clause(text, at, far) {
  const t = text.slice(Math.max(0, at - (far || 160)), at + 1);
  let cut = 0;
  for (const m of all(t, /[;:]\s|(?<!(?<!\p{L})n\.)(?<!(?<![\p{L}\d])(?:\p{L}|no|nos|na|art|arts|liv|fl|fls|fol|num|reg|desc|sr|sra|dr|dra|exmo|exma|esc|rs|pe|sto|sta|st|av|cx|tel|prof|eng|ob|cit))[.º]\.?\s+(?=[\p{Lu}"«“])/gu)) if (!/^º/.test(m[0]) || /^º\.?\s+\p{Lu}/u.test(m[0])) cut = m.index + m[0].length;
  return plain(t.slice(cut, -1));
}

// "This deed was drawn up at folio 12 ...", not "by the deed drawn up at folio 12 ...".
const RECITES = /\b(?:por|pela|segundo|conforme|mediante|da|na|uma|outra|dita|referida|citada|aquela) (?:\w+ ){0,2}(?:escritura|titulo|testamento|contrato|sentenca|certidao|procuracao|instrumento)|\b(?:descrit|inscrit|registad|averbad|havid|adquirid|houve|matriz|conservatoria|transcri)/;
function closes(text, start) {
  const c = clause(text, start, 220);
  return !RECITES.test(c) && /\b(?:lavrad[ao]|exarad[ao]|escrit[ao]|feit[ao]|outorgad[ao]|consta|fica|ficou|registo deste|presente|esta escritura)\b/.test(c);
}

// ---------- Which date is the deed's own ----------
const NOTE = /(?<!\p{L})(?:averbamento|averbad[oa]|[àa]\s+margem|nota\s+(?:marginal|posterior|[àa]\s+margem)|carimbo|apostila|anota[çc][ãa]o|cota\s+(?:marginal|posterior)|visto\s+em|apresentad[oa]\s+(?:em|no|na|ao)|certid[ãa]o\s+passada|extra[ií]d[ao]|fotoc[óo]pia|c[óo]pia\s+(?:passada|extra[ií]da|autenticada)|est[áa]\s+conforme|[ée]\s+(?:p[úu]blica-forma|c[óo]pia|certid[ãa]o)|certifico|certified|stamp|endorse\w*|registered)(?!\p{L})/giu;
// Words that say a date belongs to something else the deed mentions.
const OTHER = /\b(?:nascid\w*|nasceu|nascimento|falec\w*|obito|morte|baptiz\w*|batiz\w*|casad[oa]s? (?:em|no|aos?|desde)|casamento|decreto\w*|lei|publicad\w*|diario oficial|portaria|diploma|alvara|codigo|act|regulation|concordata|desde|ate|vencimento|vencer\w*|vencivel|prazo|termo|partir|contar|registad\w*|inscri\w*|descri\w*|averbad\w*|matriz|adquiri\w*|comprad\w*|comprou|havid\w*|houve\w*|herd\w*|sentenca|despacho|deliberacao|acta|bilhete|cedula|passaporte|emitid\w*|passad[oa] (?:em|pel\w)|datad[oa]|sessao|anterior\w*|ultim[oa]|prestac\w*|recibo de|carta de|planta|medicao|levantad\w*|falecid\w*|obras?|constru\w*|pagar\w*|entregar\w*|obrig\w*|venc\w*|posse|inventario|arquiv\w*|processo)\b/;
const AHEAD = /\b(?:ate|vencimento|vencer\w*|vencivel|prazo|termo|terminar\w*|findar\w*|pagar\w*|pagav\w*|entregar\w*|prestac\w*)\b/;
const THIS = /\b(?:hoje|nesta data|data de hoje|presente|esta (?:escritura|declaracao|procuracao)|este (?:contrato|recibo|testamento|instrumento|auto|documento|titulo))\b/;

const PUBLIC = /(?<!\p{L})sa[ií]bam(?!\p{L})|(?<!\p{L})quantos\s+(?:est[eao]|vir)/iu;
function ownDate(doc, found, opening) {
  if (!found.length) return null;
  const text = doc.text, notes = all(text, NOTE);
  // In a certified copy the deed starts after "do teor seguinte", and the day the copy was made comes before or after it.
  const teor = /teor\s+(?:é\s+o\s+)?seguinte|seguinte\s+teor|é\s+do\s+teor/iu.exec(text);
  const first = teor && found.find((f) => f.start > teor.index && f.value && !RECITES.test(clause(text, f.start, 200)));
  const front = found.find((f) => f.start < Math.max(400, text.length * 0.25));
  const scored = found.map((f) => {
    const c = clause(text, f.start, 200), after = plain(text.slice(f.end, f.end + 60));
    const note = first ? f !== first && f.value !== first.value && (f.start < teor.index || f.value > first.value)
      : notes.some((n) => n.index < f.start && f.start - n.index < 220 && (n.index > opening || !/[.;]\s+\p{Lu}/u.test(text.slice(n.index, f.start + 1))));
    let score = 0;
    // "que assinam. , - Tivim, 3 de Maio de 1948": marks on the paper stand before the place.
    const edge = f.start > text.length * 0.55 || f.start < text.length * 0.25;
    const tail = edge ? c.split(/[.;:\]]\s+/).pop().replace(/^(?:(?!(?:em|no|na|ao?s?|sao) )(?:\S{1,2}|[^a-z\d\s]+)\s+)+/, '').replace(/[^a-z\d\s,]/g, '').replace(/, ?[a-z]a ?$/, ', a') : c;
    // "Escrito e assinado em Margão, a 3 de Maio de 1950." and "Passada em Damão, a ..." close a deed or a certificate.
    const closes = !first && f.start > text.length * 0.5 && /^[\s.;,]/.test(text.slice(f.end) + ' ') &&
      /^(?:(?:esta |este |o presente |a presente )?(?:[a-z]+ )?(?:e |foi )?)?(?:escrit|feit|passad|lavrad|outorgad|celebrad|dad)[ao](?: e (?:assinad|passad|lavrad|outorgad)[ao])? (?:em |no |na |nesta |neste )[a-z]+(?: [a-z]+){0,4},? ?(?:ao?s?|em)? ?$/.test(tail);
    if (closes) score += 5;
    // "Aos vinte dias do mês de ..." opens a deed; "Margão, 3 de Maio de 1950" closes one.
    if (f.opens && !/\b(?:lavrad|exarad|escrit|outorgad|datad|celebrad|assinad)\w* $/.test(c + ' ')) score += 2;
    if (/^\s*$/.test(c)) score += 2;
    if (/^(?:feit[ao]|dad[ao]|passad[ao]|lavrad[ao]|escrit[ao]|assinad[ao]|outorgad[ao]|celebrad[ao])?\s*(?:em |no |na |nesta |neste )?(?:(?:vila|cidade|aldeia|freguesia|cartorio|comarca)\w* (?:notarial )?(?:d[aeo]s? )?)?[a-z]+(?: (?:d[aeo]s? )?[a-z]+){0,2},? ?(?:ao?s?|em)? ?$/.test(tail) && !OTHER.test(tail) && !(tail === c && RECITES.test(c))) score += 3;
    if (THIS.test(c)) score += 2;
    // The only date on the page, near the top or the end, with nothing to say that it belongs to something else.
    if (edge && kinds(found) === 1 && !/\b(?:morreu|titulo|ditou|recibo de|carta de)\b/.test(c) && !OTHER.test(c) && !RECITES.test(c)) score += 2;
    // "..., hoje, 27 de Novembro", "Data: 28 de Julho", "com a data de 6 de Novembro".
    if (/\b(?:hoje,?|data:?|com a data de)$/.test(c.trim()) && !RECITES.test(c)) score += 3;
    // Every deed gives its own date near the top, so the first date there counts for something unless it belongs to something else.
    if (f === front && !RECITES.test(c) && !OTHER.test(c)) score += 1;
    if (/^[,:.]? ?(?:nesta|neste|nesse|nessa|na cidade|na vila|na minha|no meu|no cartorio|no primeiro cartorio|no segundo cartorio|perante|diante de mim|compar|eu,|em casa|pelas|lugar)/.test(after)) score += 2;
    // "..., no dia 27 de Agosto de 1969, diante de mim" is the day of the deed; "em 29 de Abril faleceu" is a death.
    if (/^[,:.]? ?(?:diante|perante|ante) (?:de )?mim/.test(after) && f.opens) { score += 4; } else if (/^[,:.]? ?(?:faleceu|nasceu|casou|morreu)/.test(after) || /\b(?:casad|nascid|falecid)[oa]s? ?$|\b(?:morreu|faleceu|titulo de|ditou)(?: em)? ?$/.test(c)) score -= 4;
    if (RECITES.test(c) && !THIS.test(c)) score -= 4; else if (OTHER.test(c) && !THIS.test(c) && !closes) score -= 3;
    if (note) score -= 4;
    return { ...f, score, note, before: c };
  });
  const top = Math.max(...scored.map((f) => f.score));
  const best = scored.filter((f) => f.score === top), good = scored.filter((f) => f.score > 0);
  if (top <= 0) return pick(doc, best[0], false);
  const between = span(good.filter((f) => f.score >= top - 1), scored);
  // Two dates that both look like the deed's own, such as an opening and a closing that disagree, need a person.
  const rivals = good.filter((f) => f.value !== best[0].value && f.score >= (f.value === null ? top : top - 1));
  // "Saibam quantos esta escritura virem que, aos ...": such a deed gives its date before the parties appear. A date that
  // only turns up later is one the deed quotes, and its own could not be read.
  const lost = PUBLIC.test(text) && best[0].start > opening && !best[0].opens && !scored.some((f) => f.start < opening && f.value);
  return { ...pick(doc, best[0], !rivals.length && !lost), ...(lost ? {} : { between }) };
}

// The first and last day the deed can have, from every date that may be its own. A deed is newer than the past dates it
// quotes, so those can only move the last day later. Null when one of its own dates gives no year at all.
function span(own, every) {
  if (!own.length || own.some((f) => !f.to)) return null;
  const latest = every.filter((f) => f.to && !AHEAD.test(f.before)).map((f) => f.to);
  return { from: own.map((f) => f.from).sort()[0], to: [...own.map((f) => f.to), ...latest].sort().pop() };
}

// Notes added to a page years later, such as an averbamento, use the words of their own day.
// They are told apart by naming a later date themselves. An undated stamp is not excused.
function laterNotes(doc, found, date) {
  if (!date) return [];
  const out = [];
  for (const m of all(doc.text, NOTE)) {
    const d = found.find((f) => f.value && f.value > date && f.start >= m.index && f.start - m.index < 260);
    if (!d) continue;
    const stop = /[.;]\s+(?=[\p{Lu}"«“])/gu;
    stop.lastIndex = d.end;
    const e = stop.exec(doc.text);
    out.push({ start: m.index, end: e ? e.index + 1 : doc.text.length, date: d.value });
  }
  return out;
}
const blank = (text, notes) => notes.reduce((t, n) => t.slice(0, n.start) + ' '.repeat(n.end - n.start) + t.slice(n.end), text);

function fields(words) {
  const doc = layout(words);
  const appear = /compar[ec]\p{L}{3,}|(?<!\p{L})outorgantes?(?!\p{L})/iu.exec(doc.text);
  const opening = appear ? appear.index : Math.max(400, doc.text.length * 0.4);
  const found = dates(doc), date = ownDate(doc, found, opening);
  const notes = laterNotes(doc, found, date && date.alone && date.value);
  return {
    text: doc.text,
    spans: doc.spans,
    office: own(doc, offices(doc), opening),
    livro: own(doc, books(doc), opening),
    folio: own(doc, folios(doc), opening),
    date,
    survey: own(doc, surveys(doc), null),
    area: own(doc, areas(doc), null),
    people: people(doc),
    notes,
    body: blank(doc.text, notes)
  };
}

// OCR can be confidently wrong ("Livro 771"), so the readings vote. A field is sure only if two agree,
// at most one says something else, one of those that agree saw the words clearly, and it is plainly the deed's own.
function vote(readings) {
  const [best, ...rest] = readings, out = { ...best };
  delete out.body;
  for (const k of ['office', 'livro', 'folio', 'date', 'survey', 'area']) {
    const f = best[k];
    if (!f) continue;
    const said = readings.map((r) => r[k]).filter((g) => g && g.value !== null), same = said.filter((g) => g.value === f.value && g.alone);
    out[k] = { ...f, sure: f.value !== null && f.alone && same.length >= 2 && said.length - same.length <= 1 && Math.max(...same.map((g) => g.confidence)) >= SURE };
  }
  // The clearest reading can lose the date that the others all have.
  if (!out.date || !out.date.sure) {
    let said = readings.map((r) => r.date).filter((g) => g && g.value);
    // A day and a year each written in words and in figures that agree have checked themselves, so two such readings are
    // enough, however faint, against a date that a third took from elsewhere on the page and was not certain of.
    const proof = said.filter((g) => g.checked && g.alone), checked = proof.length >= 2 && proof.every((g) => g.value === proof[0].value);
    if (checked) said = said.filter((g) => g.alone);
    const top = said.map((g) => ({ g, same: said.filter((h) => h.value === g.value && h.alone) })).sort((a, b) => b.same.length - a.same.length)[0];
    if (top && top.same.length >= (best.date && best.date.value && !checked ? 3 : 2) && said.length - top.same.length <= (top.same.length > 2 ? 1 : 0) && (checked && top.g.value === proof[0].value || Math.max(...top.same.map((g) => g.confidence)) >= SURE)) {
      const boxes = top.g.boxes, on = best.spans.filter((w) => boxes.some((b) => touch(w.box, b)));
      const start = on.length ? on[0].start : 0, end = on.length ? on[on.length - 1].end : 0;
      out.date = { ...top.g, start, end, quote: best.text.slice(start, end) || top.g.quote, sure: true };
    }
  }
  // Where the exact day is not sure, two readings that place the deed between the same limits still say when it cannot be.
  const limits = readings.map((r) => r.date && r.date.between).filter(Boolean);
  if (limits.length >= 2) out.between = { from: limits.map((l) => l.from).sort()[0], to: limits.map((l) => l.to).sort().pop() };
  out.people = best.people.map((p) => ({ ...p, sure: p.confidence >= SURE && rest.some((r) => r.people.some((q) => plain(q.value) === plain(p.value))) }));
  return out;
}

const touch = (a, b) => a && b && a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

module.exports = { SURE, number, layout, wordsAt, dates, fields, vote };
