/*
 * Turn OCR words into deed fields. Pure and deterministic: no model, no network.
 * Every field keeps the words it came from, so a finding can be drawn on the scan.
 */
'use strict';

const SURE = 50; // OCR word confidence below this is "could not read"

const UNITS = { um: 1, uma: 1, primeiro: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, catorze: 14, quatorze: 14, quinze: 15, dezasseis: 16, dezesseis: 16, dezassete: 17, dezessete: 17, dezoito: 18, dezanove: 19, dezenove: 19, vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, cincoenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90, cem: 100, cento: 100, novecentos: 900, oitocentos: 800 };
const MONTHS = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// "mil novecentos e sessenta" -> 1960. Returns null if any word is not a number word.
function number(words) {
  let total = 0, seen = false;
  for (const w of plain(words).split(/\s+/)) {
    if (w === 'e' || w === '') continue;
    if (w === 'mil') { total = (total || 1) * 1000; seen = true; continue; }
    if (!(w in UNITS)) return null;
    total += UNITS[w]; seen = true;
  }
  return seen ? total : null;
}

// Join OCR words into one text and remember which word each character came from.
function layout(words) {
  let text = '';
  const spans = words.map((w) => {
    if (text) text += ' ';
    const start = text.length;
    text += w.text.normalize('NFC');
    return { start, end: text.length, confidence: w.confidence, box: w.box };
  });
  return { text, spans };
}

function wordsAt(spans, start, end) { return spans.filter((s) => s.start < end && s.end > start); }

function at(doc, start, end, value) {
  const ws = wordsAt(doc.spans, start, end);
  const confidence = ws.length ? Math.min(...ws.map((w) => w.confidence)) : 0;
  return { value, quote: doc.text.slice(start, end), start, end, confidence, boxes: ws.map((w) => w.box) };
}

function match(doc, re, value) {
  const m = re.exec(doc.text);
  if (!m) return null;
  return at(doc, m.index, m.index + m[0].length, value(m));
}

function date(doc) {
  return match(doc, /\bAos?\s+([\p{L}\s]+?)\s+dias?\s+do\s+m[êe]s\s+de\s+(\p{L}+)\s+de\s+(mil\s+[\p{L}\s]+?)(?=[,.;]|\s+n[ao]\s)/iu, (m) => {
    const day = number(m[1]), month = MONTHS.indexOf(plain(m[2])) + 1, year = number(m[3]);
    if (!day || day > 31 || !month || !year) return null;
    const iso = [year, String(month).padStart(2, '0'), String(day).padStart(2, '0')].join('-');
    return new Date(iso + 'T00:00:00Z').toISOString().slice(0, 10) === iso ? iso : null;
  });
}

// People named between "compareceram" and the start of the sale or the property.
function people(doc) {
  const from = /compareceram/i.exec(doc.text);
  if (!from) return [];
  const start = from.index + from[0].length;
  const stop = /\.\s|\bPelo\s|\bO prédio\b/.exec(doc.text.slice(start));
  const part = doc.text.slice(start, stop ? start + stop.index : undefined);
  const out = [], re = /(?<![\p{L}])\p{Lu}\p{Ll}+(?:\s+(?:d[aeo]s?\s+)?\p{Lu}\p{Ll}+)+/gu;
  for (let m; (m = re.exec(part));) out.push(at(doc, start + m.index, start + m.index + m[0].length, m[0]));
  return out;
}

function fields(words) {
  const doc = layout(words);
  return {
    text: doc.text,
    spans: doc.spans,
    office: match(doc, /Cart[óo]rio\s+Notarial\s+d[aeo]s?\s+\p{Lu}\p{L}+/u, (m) => plain(m[0]).replace(/\s+/g, ' ')),
    livro: match(doc, /\bLivro\s+(\d{1,4})\b/i, (m) => +m[1]),
    folio: match(doc, /\bfolha\s+(\d{1,4})\b/i, (m) => +m[1]),
    date: date(doc),
    survey: match(doc, /\bn[úu]mero\s+(\d+\/\d+)/i, (m) => m[1]),
    area: match(doc, /\(([\d.,]+)\s*m\S{0,3}\)/i, (m) => parseFloat(m[1].replace(/\./g, '').replace(',', '.'))),
    people: people(doc)
  };
}

// OCR can be confidently wrong ("Livro 771"), so the readings vote. A field is sure only if two agree,
// at most one says something else, and one of those that agree saw the words clearly.
// Chosen on the development pages in bench/: 95% of fields read, none wrong.
function vote(readings) {
  const [best, ...rest] = readings, out = { ...best };
  for (const k of ['office', 'livro', 'folio', 'date', 'survey', 'area']) {
    const f = best[k];
    if (!f) continue;
    const said = readings.map((r) => r[k]).filter((g) => g && g.value !== null), same = said.filter((g) => g.value === f.value);
    out[k] = { ...f, sure: f.value !== null && same.length >= 2 && said.length - same.length <= 1 && Math.max(...same.map((g) => g.confidence)) >= SURE };
  }
  out.people = best.people.map((p) => ({ ...p, sure: p.confidence >= SURE && rest.some((r) => r.people.some((q) => plain(q.value) === plain(p.value))) }));
  return out;
}

module.exports = { SURE, number, layout, wordsAt, fields, vote };
