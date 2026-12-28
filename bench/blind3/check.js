'use strict';
// node check.js : exits 1 if set.json breaks a rule. Facts are listed here on their own, not taken from make.js.
const set = require('./set.json'), meta = require('./meta.json');
const bad = []; const err = (d, m) => bad.push(`${d.id || '-'} [${d.id ? meta[d.id] : ''}] ${m}`);
const U = 'zero um dois três quatro cinco seis sete oito nove dez onze doze treze catorze quinze dezasseis dezassete dezoito dezanove'.split(' ');
const TT = ' - vinte trinta quarenta cinquenta sessenta setenta oitenta noventa'.trim().split(' '); TT.unshift('');
const H = ' cento duzentos trezentos quatrocentos quinhentos seiscentos setecentos oitocentos novecentos'.split(' ');
const num = n => n >= 1000 ? 'mil' + (n % 1000 ? (n % 1000 < 100 || n % 100 === 0 ? ' e ' : ' ') + num(n % 1000) : '') : n === 100 ? 'cem' : n > 100 ? H[Math.floor(n / 100)] + (n % 100 ? ' e ' + num(n % 100) : '') : n >= 20 ? TT[Math.floor(n / 10)] + (n % 10 ? ' e ' + U[n % 10] : '') : U[n];
const num2 = n => n < 2000 ? num(n) : 'dois ' + num(n - 1000);
const MES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'], ROM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const WD = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const yw = {}, sw = {}; for (let y = 1600; y <= 2080; y++) yw[num2(y)] = y; for (let i = 0; i <= 130; i++) sw[num(i)] = i;
const alt = o => Object.keys(o).sort((a, b) => b.length - a.length).join('|');
const dayW = alt(Object.fromEntries(Object.entries(sw).filter(e => e[1] >= 1 && e[1] <= 31)));
const Y = `(\\d{4}|${alt(yw)})`, M = `(${MES.join('|')})`, D = `(\\d{1,2}|${dayW})`;
const R1 = new RegExp(`(?<![\\p{L}\\d])${D}(?: dias)?(?: do mês)? de ${M}(?: do corrente ano)?(?: do ano)? de ${Y}`, 'giu');
const R2 = new RegExp(`(?:ano(?: do Nascimento de Nosso Senhor Jesus Cristo)? de) ${Y}, (?:aos|em|a|dia) ${D}(?: dias)?(?: do mês)? de ${M}`, 'giu');
const R3 = /(\d{1,2})[-.](X?(?:IX|IV|V?I{0,3}))[-.](\d{4})/g, R4 = /(?<!\d)(\d{1,2})\/(\d{1,2})\/(\d{4})/g, R5 = new RegExp(`(\\d{4}), ${M}, (\\d{1,2})`, 'gu');
const val = (s, o) => /^\d+$/.test(s) ? +s : o[s.toLowerCase()];
const mi = s => MES.findIndex(m => m.toLowerCase() === s.toLowerCase()) + 1;
function dates(t) {
  t = t.replace(/cinqüenta/g, 'cinquenta'); const r = [], add = (i, l, y, m, d) => r.push({ i, e: i + l, y, m, d });
  for (const m of t.matchAll(R1)) add(m.index, m[0].length, val(m[3], yw), mi(m[2]), val(m[1], sw));
  for (const m of t.matchAll(R2)) add(m.index, m[0].length, val(m[1], yw), mi(m[3]), val(m[2], sw));
  for (const m of t.matchAll(R3)) add(m.index, m[0].length, +m[3], ROM.indexOf(m[2]) + 1, +m[1]);
  for (const m of t.matchAll(R4)) add(m.index, m[0].length, +m[3], +m[2], +m[1]);
  for (const m of t.matchAll(R5)) add(m.index, m[0].length, +m[1], mi(m[2]), +m[3]);
  return r.sort((a, b) => a.i - b.i);
}
const n = o => o.y * 10000 + o.m * 100 + o.d, valid = o => { const x = new Date(Date.UTC(o.y, o.m - 1, o.d)); return x.getUTCMonth() + 1 === o.m && x.getUTCDate() === o.d; };
const age = (b, p) => p.y - b.y - (p.m * 100 + p.d < b.m * 100 + b.d ? 1 : 0);
const sent = t => t.split(/(?<=[.:])\s+(?=[A-ZÀ-Ú€])/u);
// [name, regex, first true date, last true date]
const FACTS = [
  ['euro', /(?<!\p{L})euros?(?!\p{L})|€/iu, 19990101], ['aadhaar', /aadhaar|uidai/i, 20090128], ['gps', /\bGPS\b|sat[eé]lite|posicionamento global/i, 19780201], ['mumbai', /mumbai/i, 19951101],
  ['estado-de-goa', /Estado de Goa|estadual|Goa (Norte|Sul)|Distrito (Norte|Sul)/i, 19870530], ['paquistao', /paquist/i, 19470814], ['emirados-arabes', /emirad/i, 19711202], ['maputo', /maputo/i, 19760201],
  ['state-bank-of-india', /State Bank|Banco do Estado da Índia/i, 19550701], ['pide', /\bPIDE\b|P\.I\.D\.E|Defesa do Estado/i, 19451022], ['ministerio-do-ultramar', /Ministr?[^ ]* d[oe] (Ultramar)|Ministério do Ultramar|ultramarina(?!\p{L})/iu, 19510611],
  ['colonias', /Ministério das Colónias|colónia/i, 0, 19510611], ['escudo-da-india-cedo', /escudos?(?!\p{L})|\d\$00/iu, 19590101, 19620515], ['annas-tarde', /(?<!\p{L})annas/iu, 0, 19570331], ['rupia-antiga', /tangas|(?<!\p{L})réis|Rps\./iu, 0, 19581231],
  ['autoridade-portuguesa-tarde', /Estado da Índia|Governador-Geral|Governo-Geral|administra[^ ]+ portugu[eê]s|nomeado por Lisboa|Fazenda Nacional portuguesa/i, 0, 19611219], ['nova-goa', /Nova Goa/, 0, 19611219],
  ['uniao-indiana', /União Indiana/, 19470815], ['india-britanica-tarde', /Índia (Inglesa|Britânica)|Império Britânico|Vice-Rei/i, 0, 19470815], ['nagar-aveli-tarde', /Nagar-Aveli|Dadrá|Silvassá/i, 0, 19540802],
  ['esferografica', /esferográfica|caneta de esfera/i, 19451029], ['propriedade-horizontal', /propriedade horizontal|fracç(ão|ões) autónoma|condomínio/i, 19551014], ['territorio-da-uniao-cedo', /Território (da União )?de Goa|neste Território|deste Território|Union Territory|Lieutenant Governor|Chief Minister|administração indiana/i, 19611219],
  ['sao-jose-vaz', /José Vaz/i, 19950121], ['concordata-cedo', /concordata/i, 19400507], ['aeroporto-de-dabolim-cedo', /Dabolim/i, 19550101], ['codigo-postal-indiano', /código postal|\bPIN\b|(?<!\d)403 ?\d{3}(?!\d)|indicação postal|código dos correios/i, 19720815],
  ['reserve-bank', /Reserve Bank/i, 19350401], ['imperial-bank', /Imperial Bank/i, 19210127, 19550630], ['sociedade-das-nacoes', /Sociedade das Nações/i, 19200110, 19460418], ['estado-de-bombaim', /Estado de Bombaim/i, 19470815, 19600430], ['mysore', /Mysore/i, 0, 19731031], ['ceilao', /Ceilão/i, 0, 19720521],
  ['lourenco-marques', /Lourenço Marques/i, 0, 19760201], ['tregua', /Estados da Trégua/i, 0, 19711201],
  ['grafia-1990', /(?<!\p{L})(aç(ão|ões)|atos?|atual\p{L}*|atuando|dire(tor|ção|to|ta)\p{L}*|objet[oi]v?o?s?|obje(ção|ções)|batismo|batizad\p{L}*|elétric\p{L}*|projetos?|efetiv\p{L}*|efetua\p{L}*|exat\p{L}*|frações|fração|contratual|respetiv\p{L}*|ótimo|receção|coletiv\p{L}*|setor|adoção|exceção)(?!\p{L})/iu, 19901216]];
const ARITH = ['data-impossivel', 'idade-contra-nascimento', 'registo-posterior', 'dia-da-semana-errado', 'prazo-mal-contado', 'morto-que-intervem', 'casamento-antes-do-nascimento', 'facto-futuro-como-passado'];
const TERM = /renda por|proibido|cedid[ao]|vigora|extinguindo|prazo de|preferência|até|a findar/i;
const OLDW = /(?<!\p{L})[Êê]st[ea]s?(?!\p{L})|(?<!\p{L})([DdNn][êÊ]stes?|[êÊ]sses?|[êÊ]les?|[DdNn]êles?|aquêle|sôbre|Sôbre|[Tt]ôdas?|acôrdo|[Tt]êrmos?|fôro|Govêrno|govêrno|têrço|cêrca|sêlo|interêsse|cinqüenta)(?!\p{L})/u;
const NEWW = /(?<!\p{L})([Ee]stes?|[DdNn]estes?|[Ee]sses?|[DdNn]esse|[Ee]les?|[DdNn]eles?|aquele|[Ss]obre|[Tt]odas?|[Aa]cordo|[Tt]ermos?|[Ff]oro|[Gg]overno|terço|cerca|[Ss]elo|interesse|cinquenta)(?!\p{L})/u;

const cnt = { forged: 0, genuine: 0 }, kinds = {}, sorts = {}, styles = {}; let ord = 0, other = 0, certs = 0, withAge = 0; const quotes = new Set();
if (set.length !== 320) err({}, 'size');
set.forEach((d, i) => {
  if (d.id !== 'd' + String(i + 1).padStart(3, '0')) err(d, 'id');
  cnt[d.label]++; styles[d.style] = (styles[d.style] || 0) + 1;
  const p = { y: +d.date.slice(0, 4), m: +d.date.slice(5, 7), d: +d.date.slice(8) }, P = n(p);
  if (!valid(p) || P < 19300101 || P > 19701231 || (P >= 19611201 && P < 19620901)) err(d, 'paper date ' + d.date);
  const wc = d.text.split(/\s+/).length; if (wc < 90 || wc > 230) err(d, 'words ' + wc);
  if (/\{|\}|\[\[|\]\]|undefined|NaN|\[object|,\s*,|\.\.|  /.test(d.text)) err(d, 'template residue');
  const ds = dates(d.text), own = ds.filter(x => n(x) === P);
  if (!own.length) err(d, 'own date not found');
  if (ds.some(x => n(x) !== P)) other++;
  const cert = d.style === 'certidão'; if (cert) certs++;
  let clean = d.text, kind = null;
  if (d.label === 'forged') {
    kind = meta[d.id]; kinds[kind] = (kinds[kind] || 0) + 1;
    if (d.errors.length !== 1 || d.errors[0].kind !== kind || !d.errors[0].why) err(d, 'errors field');
    const q = d.errors[0].quote; if (d.text.split(q).length !== 2) err(d, 'quote not found once: ' + q);
    if (quotes.has(q)) err(d, 'same quote twice: ' + q); quotes.add(q); clean = d.text.replace(q, '');
    const f = FACTS.find(z => z[0] === kind);
    if (f) { if (!f[1].test(q)) err(d, 'quote lacks the fact: ' + q); const lo = f[2] && P < f[2] - 20000, hi = f[3] && P > f[3] + 20000; if (!lo && !hi) err(d, 'not 2 years clear'); }
    else if (!ARITH.includes(kind)) err(d, 'unknown kind');
    const qd = dates(q), future = qd.some(x => n(x) >= P + 20000) || [...q.matchAll(/\b(1[89]\d\d)\b/g)].some(m => +m[1] >= p.y + 2);
    if (kind === 'data-impossivel' ? !(qd.length === 1 && !valid(qd[0])) : qd.some(x => !valid(x))) err(d, 'calendar in quote');
    if (/registo-posterior|facto-futuro/.test(kind) && !future) err(d, 'date is not later than paper');
    if (kind === 'morto-que-intervem' && !(qd.length === 1 && n(qd[0]) <= P - 20000)) err(d, 'death date');
    if (kind === 'dia-da-semana-errado') { const w = WD.findIndex(w => q.includes(w)); if (new Date(Date.UTC(qd[0].y, qd[0].m - 1, qd[0].d)).getUTCDay() === w) err(d, 'weekday is right'); }
    if (kind === 'idade-contra-nascimento') { const a = age(qd[0], p), t2 = q.replace(/cinqüenta/g, 'cinquenta'), m = t2.match(new RegExp(`(\\d+|${alt(sw)}) anos`)); if (Math.abs(val(m[1], sw) - a) < 3) err(d, 'age is right'); }
    if (kind === 'prazo-mal-contado') { const s = qd.length > 1 ? qd[0] : p, e = qd[qd.length - 1], m = q.match(new RegExp(`(${alt(sw)}) anos`)); if (Math.abs((n(e) - n(s)) / 10000 - sw[m[1]]) < 2) err(d, 'term is right'); }
    if (kind === 'casamento-antes-do-nascimento') { const ys = [...qd.map(x => x.y), ...[...q.matchAll(/\b(1[89]\d\d)\b/g)].map(m => +m[1])]; if (Math.max(...ys) - Math.min(...ys) < 4) err(d, 'marriage order'); }
  } else {
    if (d.errors.length) err(d, 'genuine with errors'); const m = meta[d.id]; if (m[1] === 'ordinary') ord++; else sorts[m[0]] = (sorts[m[0]] || 0) + 1;
  }
  // facts, over genuine text and forged text outside the quote
  for (const s of sent(clean)) for (const [name, re, lo, hi] of FACTS) {
    if (!re.test(s)) continue;
    if (lo && P < lo) err(d, `too early: ${name}: ${s.slice(0, 90)}`);
    if (hi && P > hi) { // allowed only when the same sentence quotes an old dated paper
      const old = cert || dates(s).some(x => n(x) <= hi); if (!old) err(d, `too late: ${name}: ${s.slice(0, 90)}`); }
  }
  // money: pre-1959 no escudos (above); after Aug 1962 no "$00"
  if (P >= 19620901 && /\d\$00/.test(clean)) err(d, 'escudo after 1962');
  if (!cert && P >= 19590101 && P < 19620101) for (const s of sent(clean)) if (/rupias|Rs\./.test(s) && !dates(s).some(x => x.y < 1959)) err(d, 'rupias 1959-61: ' + s.slice(0, 80));
  // calendar arithmetic
  for (const s of sent(clean)) {
    const sd = dates(s);
    for (const x of sd) {
      if (!valid(x)) err(d, 'impossible date ' + JSON.stringify(x));
      if (n(x) > P && !TERM.test(s)) err(d, 'later date told as past: ' + s.slice(0, 120));
      const before = s.slice(0, x.i).match(new RegExp(`(${WD.join('|')}),? (?:dia )?$`)); if (before && WD[new Date(Date.UTC(x.y, x.m - 1, x.d)).getUTCDay()] !== before[1]) err(d, 'weekday ' + s);
    }
    const hw = s.match(/dia de hoje, (\S+),/); if (hw && WD.includes(hw[1]) && WD[new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay()] !== hw[1]) err(d, 'weekday today');
    for (const m of s.matchAll(/(?<![\d.])(1[6-9]\d\d|20[0-6]\d)(?![\d.])/g)) if (+m[1] > p.y && !TERM.test(s) && !/número|sob o|artigo|folhas/.test(s)) err(d, 'later year: ' + s.slice(0, 120));
    const s2 = s.replace(/cinqüenta/g, 'cinquenta'), an = [...s2.matchAll(new RegExp(`(?<!\\p{L})(\\d+|${alt(sw)}) anos`, 'giu'))].map(m => val(m[1], sw));
    const oth = sd.filter(x => n(x) !== P);
    if (/nasc(eu|id)/.test(s) && !/casou/.test(s) && oth.length === 1 && an.length) { if (!an.includes(age(oth[0], p))) err(d, `age: ${s}`); }
    if (/nasceu.*casou/.test(s) && oth.length === 2 && !(oth[1].y - oth[0].y >= 18)) err(d, 'marriage');
    if (/prazo de|contados de hoje|por setenta/.test(s) && an.length && sd.length) { const st = sd.length > 1 ? sd[0] : p, e = sd[sd.length - 1]; const y = e.m === 12 && e.d === 31 && st.m === 1 && st.d === 1 ? e.y - st.y + 1 : e.y - st.y; if (y !== an[0]) err(d, `term: ${s}`); }
  }
  // a party whose age is given must not also get a birth date elsewhere
  const ap = d.text.match(/((?:\p{Lu}\p{L}+ )(?:\p{L}+ )*\p{Lu}\p{L}+), (?:[\p{L} ]+, ){0,3}de \d+ anos de idade/u);
  if (ap) { withAge++; if (sent(d.text).some(s => s.includes(ap[1]) && /nasc(eu|id)|nascimento|baptiz|vindo ao mundo/.test(s))) err(d, 'party age given twice'); }
  // spelling
  const body = cert ? clean.replace(/vende a .*?não há dúvida/, '') : clean;
  if (P < 19460101) { if (NEWW.test(d.text)) err(d, 'modern form before 1946: ' + d.text.match(NEWW)[0]); if (!OLDW.test(d.text)) err(d, 'no form of the old spelling'); }
  else if (OLDW.test(body)) err(d, 'old form after 1946: ' + body.match(OLDW)[0]);
});
if (cnt.forged !== 160 || cnt.genuine !== 160) err({}, 'labels ' + JSON.stringify(cnt));
if (Object.keys(kinds).length !== 32 || Object.values(kinds).some(v => v !== 5)) err({}, 'kinds ' + JSON.stringify(kinds));
if (Object.keys(sorts).length !== 12 || Object.values(sorts).some(v => v !== 5) || ord !== 100) err({}, 'sorts ' + JSON.stringify(sorts) + ord);
if (Object.keys(styles).length < 12) err({}, 'styles'); if (certs > 5) err({}, 'certified copies ' + certs);
if (other < 200 || other > 240) err({}, 'papers with another date: ' + other);
if (new Set(set.map(d => d.text)).size !== 320) err({}, 'duplicate text');
const h = l => { const b = Array(9).fill(0); set.filter(d => d.label === l).forEach(d => b[Math.floor((d.date.slice(0, 4) - 1930) / 5)]++); return b.join(' '); };
console.log(JSON.stringify({ ...cnt, kinds: Object.keys(kinds).length, styles: Object.keys(styles).length, otherDate: other, certs, partyAge: withAge }));
console.log('per 5 years  forged:', h('forged'), '| genuine:', h('genuine'));
if (bad.length) { console.log(bad.length + ' problems'); console.log(bad.slice(0, +process.argv[2] || 40).join('\n')); process.exit(1); } console.log('OK');
