/* Portuguese numbers, dates and spelling as a notary's typist would have written them. */
'use strict';

const UNITS = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'catorze', 'quinze', 'dezasseis', 'dezassete', 'dezoito', 'dezanove'];
const TENS = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
const HUNDREDS = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

const female = (w) => w.replace(/^um$/, 'uma').replace(/^dois$/, 'duas').replace(/entos$/, 'entas').replace(/^quinhentos$/, 'quinhentas');

function below1000(n, fem) {
  const g = (w) => (fem ? female(w) : w);
  if (n === 100) return 'cem';
  const parts = [];
  if (n >= 100) { parts.push(g(HUNDREDS[Math.floor(n / 100)])); n %= 100; }
  if (n >= 20) { parts.push(TENS[Math.floor(n / 10)]); n %= 10; }
  if (n > 0) parts.push(g(UNITS[n]));
  return parts.join(' e ');
}

// Whole numbers up to 999 999. "mil novecentos e trinta", but "mil e trinta" and "mil e cem".
function number(n, fem) {
  if (n === 0) return 'zero';
  const thousands = Math.floor(n / 1000), rest = n % 1000;
  if (!thousands) return below1000(rest, fem);
  const head = thousands === 1 ? 'mil' : below1000(thousands, fem) + ' mil';
  if (!rest) return head;
  return head + (rest < 100 || rest % 100 === 0 ? ' e ' : ' ') + below1000(rest, fem);
}

const dotted = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
const parse = (iso) => iso.split('-').map(Number);
const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const daysIn = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();

// "vinte e três de Março de mil novecentos e cinquenta e dois"
function dateWords(date) { const [y, m, d] = parse(date); return `${d === 1 ? 'um' : number(d)} de ${MONTHS[m - 1]} de ${number(y)}`; }
// "23 de Março de 1952"
function dateMixed(date) { const [y, m, d] = parse(date); return `${d} de ${MONTHS[m - 1]} de ${y}`; }
function dateFigures(date) { const [y, m, d] = parse(date); return `${d}-${m}-${y}`; }

/*
 * Spelling. Before the 1945 convention Portuguese used differential circumflexes (êste, sôbre, fôro);
 * grave accents on adverbs (sòmente) lasted until 1973.
 */
const CIRCUMFLEX = [['este', 'êste'], ['estes', 'êstes'], ['esse', 'êsse'], ['ele', 'êle'], ['eles', 'êles'], ['deste', 'dêste'], ['destes', 'dêstes'], ['neste', 'nêste'], ['nestes', 'nêstes'], ['dele', 'dêle'], ['deles', 'dêles'], ['aquele', 'aquêle'], ['sobre', 'sôbre'], ['toda', 'tôda'], ['todas', 'tôdas'], ['foro', 'fôro'], ['acordo', 'acôrdo'], ['governo', 'govêrno'], ['força', 'fôrça']];
const GRAVE = [['somente', 'sòmente'], ['unicamente', 'ùnicamente'], ['legitimamente', 'legìtimamente'], ['pacificamente', 'pacìficamente'], ['publicamente', 'pùblicamente'], ['amigavelmente', 'amigàvelmente'], ['reciprocamente', 'recìprocamente']];
const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1);
function speller(old, grave) {
  const map = new Map();
  for (const [a, b] of [...(old ? CIRCUMFLEX : []), ...(grave ? GRAVE : [])]) { map.set(a, b); map.set(cap(a), cap(b)); map.set(a.toUpperCase(), b.toUpperCase()); }
  return (text) => text.replace(/[A-Za-zÀ-ÿ]+/g, (w) => map.get(w) || w);
}

module.exports = { number, dotted, dateWords, dateMixed, dateFigures, speller, MONTHS, daysIn, iso, parse };
