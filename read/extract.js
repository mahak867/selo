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
    if (w !== 'e' && !isNumber(w)) { next = w; break; }
    run.push(w);
    if (w !== 'e') end = re.lastIndex;
  }
  if (!end || run[0] === 'e') return null;
  return { value: number(run.join(' ')), end: from + end, cut: run[run.length - 1] === 'e' || (next && next.length > 4 && Object.keys(NUMBERS).some((k) => k.length > 4 && apart(k, next) <= 2)) };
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

// Every date on the page: day, month and year in either order, in words or figures.
function dates(doc) {
  const { text } = doc, out = [];
  for (const m of all(text, new RegExp('(?<!\\p{L})(?:' + MONTHS.join('|').replace('marco', 'mar[çc]o') + ')(?!\\p{L})', 'giu'))) {
    const month = MONTHS.indexOf(plain(m[0])) + 1;
    const glue = /(?:\s+dias?)?(?:\s*,)?(?:\s+d[eo]\s+(?:corrente\s+)?m[êeé]s)?(?:\s+d[eo])?\s*$/iu.exec(text.slice(0, m.index));
    const day = numberBefore(text, glue.index);
    if (!day) continue;
    let from = m.index + m[0].length, start = day.start;
    from += /^(?:\s*,)?(?:\s+d[eo]\s+ano)?(?:\s+da\s+gra[çc]a)?(?:\s+d[eo](?!\p{L}))?\s*/iu.exec(text.slice(from))[0].length;
    let year = numberFrom(text, from), end = year ? year.end : m.index + m[0].length;
    if (!year || year.value < 1000) {
      // "no ano do Nascimento ... de mil novecentos e cinquenta e cinco, aos vinte e um dias do mês de Junho"
      const earlier = all(text.slice(Math.max(0, day.start - 220), day.start), /(?<!\p{L})ano(?!\p{L})[^.]{0,80}?(?<!\p{L})(?=mil(?!\p{L})|1\.?\d{3}(?!\d))/giu).pop();
      if (!earlier) { year = null; end = m.index + m[0].length; } else {
        start = Math.max(0, day.start - 220) + earlier.index;
        year = numberFrom(text, start + earlier[0].length);
      }
    }
    // A year in words that ends at the century has probably lost its last words.
    const y = year && !year.cut && !(year.value % 100 === 0 && /\p{L}/u.test(text[year.end - 1])) ? year.value : 0;
    const lead = /(?<!\p{L})(?:aos?|no\s+dia|em|dia)\s*$/iu.exec(text.slice(0, start));
    out.push({ start: lead ? lead.index : start, end, value: day.value >= 1 && day.value <= 31 ? isoDate(y, month, day.value) : null, opens: !!lead || start !== day.start });
  }
  for (const m of all(text, /(?<![\d/.-])(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})(?![\d/-])/g)) out.push({ start: m.index, end: m.index + m[0].length, value: isoDate(+m[3], +m[2], +m[1]), opens: false });
  return out.sort((a, b) => a.start - b.start);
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
const books = (doc) => numbered(doc, /(?<!\p{L})livros?(?:\s+de\s+notas)?(?:\s+(?:para|de)\s+escrituras?(?:\s+diversas)?)?\s*[,:]?\s*/giu);
const folios = (doc) => numbered(doc, /(?<!\p{L})(?:folhas?|fls?\s?\.?|fol\.)\s*/giu);

function offices(doc) {
  const re = /(?<!\p{L})(?:Cart[óo]rio(?:\s+Notarial)?|CART[ÓO]RIO(?:\s+NOTARIAL)?)\s+(?:(?:d[aeo]|D[AEO])\s+(?:Comarca|Julgado(?:\s+Municipal)?|Concelho|COMARCA|JULGADO(?:\s+MUNICIPAL)?|CONCELHO)\s+)?(d[aeo]s?|D[AEO]S?)\s+(Nova\s+Goa|NOVA\s+GOA|\p{Lu}\p{L}+)/gu;
  return all(doc.text, re).map((m) => ({ start: m.index, end: m.index + m[0].length, value: plain('cartorio notarial ' + m[1] + ' ' + m[2]).replace(/\s+/g, ' ') }));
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
const NOT_PEOPLE = /^(?:rua|largo|avenida|travessa|bairro|estrada|praca|cartorio|conservatoria|comarca|concelho|freguesia|estado|republica|repartica?o|portugal|portuguesa?|india|goa|ilhas|nova|velha|banco|camara|municipal|comunidade|companhia|sociedade|igreja|notarial|notario|codigo|decreto|bilhete|identidade)$/;
function people(doc) {
  const from = /compar[ec]\p{L}{3,}/iu.exec(doc.text);
  if (!from) return [];
  const start = from.index + from[0].length, rest = doc.text.slice(start, start + 1400);
  const stop = /(?<!\p{L})(?:foi\s+dito|disser?am?|declar(?:ou|aram|am?)|pel[oa]s?\s+(?:vended|compra|primei|segund|outorg|doad|dit|mesm|referid)\p{L}*|e\s+por\s+el[ea]s?|o\s+prédio|cuja\s+identidade|verifiquei|reconhe[cç]\p{L}+)(?!\p{L})/iu.exec(rest);
  const part = stop ? rest.slice(0, stop.index) : rest, out = [];
  const WORD = "(?:\\p{Lu}['’])?\\p{Lu}\\p{L}+", re = new RegExp("(?<![\\p{L}'’])" + WORD + "(?:\\s+(?:(?:d[aeo]s?|D[AEO]S?)\\s+|[dD]['’])?" + WORD + ')+', 'gu');
  let relative = false, lastEnd = -1;
  for (const m of all(part, re)) {
    const before = plain(part.slice(Math.max(0, m.index - 40), m.index));
    const chained = relative && /^\s*e\s*$/.test(plain(part.slice(lastEnd, m.index)));
    relative = chained || /(?:filh|net|viuv|herdeir)[oa]s?\s+(?:legitim[oa]\s+)?d[aeo]s?\s*$/.test(before);
    lastEnd = m.index + m[0].length;
    if (chained || /(?:^|[^a-z])(?:d[aeo]s?|n[ao]s?|em|com|sobre)\s*$/.test(before)) continue;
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
function own(doc, found, opening) {
  if (!found.length) return null;
  const early = opening === null ? found : found.filter((f) => f.start < opening);
  let pool = early.length ? early : found;
  const opens = pool.filter((f) => f.opens);
  if (new Set(opens.map((f) => f.value)).size === 1) pool = opens;
  const f = pool[0];
  return { ...at(doc, f.start, f.end, f.value), alone: early.length > 0 && new Set(pool.map((x) => x.value)).size === 1 };
}

function fields(words) {
  const doc = layout(words);
  const appear = /compar[ec]\p{L}{3,}|(?<!\p{L})outorgantes?(?!\p{L})/iu.exec(doc.text);
  const opening = appear ? appear.index : Math.max(400, doc.text.length * 0.4);
  return {
    text: doc.text,
    spans: doc.spans,
    office: own(doc, offices(doc), opening),
    livro: own(doc, books(doc), opening),
    folio: own(doc, folios(doc), opening),
    date: own(doc, dates(doc), opening),
    survey: own(doc, surveys(doc), null),
    area: own(doc, areas(doc), null),
    people: people(doc)
  };
}

// OCR can be confidently wrong ("Livro 771"), so the readings vote. A field is sure only if two agree,
// at most one says something else, one of those that agree saw the words clearly, and it is plainly the deed's own.
function vote(readings) {
  const [best, ...rest] = readings, out = { ...best };
  for (const k of ['office', 'livro', 'folio', 'date', 'survey', 'area']) {
    const f = best[k];
    if (!f) continue;
    const said = readings.map((r) => r[k]).filter((g) => g && g.value !== null), same = said.filter((g) => g.value === f.value && g.alone);
    out[k] = { ...f, sure: f.value !== null && f.alone && same.length >= 2 && said.length - same.length <= 1 && Math.max(...same.map((g) => g.confidence)) >= SURE };
  }
  out.people = best.people.map((p) => ({ ...p, sure: p.confidence >= SURE && rest.some((r) => r.people.some((q) => plain(q.value) === plain(p.value))) }));
  return out;
}

module.exports = { SURE, number, layout, wordsAt, fields, vote };
