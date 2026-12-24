'use strict';
// Checks set.json on its own terms: it reads only the finished file, not the generator's pools.
const fs = require('fs'), crypto = require('crypto'), path = require('path');
const raw = fs.readFileSync(path.join(__dirname, 'set.json')), S = JSON.parse(raw), meta = JSON.parse(fs.readFileSync(path.join(__dirname, 'meta.json')));
let bad = 0; const fail = (...a) => { bad++; if (bad < 60) console.log('FAIL', ...a); };
const forged = S.filter(x => x.label === 'forged'), gen = S.filter(x => x.label === 'genuine');
// 1. shape and counts
if (S.length !== 320 || forged.length !== 160 || gen.length !== 160) fail('counts');
if (new Set(S.map(x => x.id)).size !== 320) fail('ids'); if (new Set(S.map(x => x.text)).size !== 320) fail('texts');
const kinds = {}, styles = {}; forged.forEach(x => { if (x.errors.length !== 1) fail(x.id, 'errors'); const k = x.errors[0].kind; kinds[k] = (kinds[k] || 0) + 1; });
S.forEach(x => { styles[x.style] = styles[x.style] || { genuine: 0, forged: 0 }; styles[x.style][x.label]++; }); gen.forEach(x => { if (x.errors.length) fail(x.id, 'genuine with errors'); });
if (Object.keys(kinds).length < 32 || Object.values(kinds).some(n => n !== 5)) fail('kinds', kinds);
const ord = gen.filter(x => meta[x.id] === 'ordinary').length; if (ord !== 100) fail('ordinary', ord);
const wc = S.map(x => x.text.split(/\s+/).length); S.forEach((x, i) => { if (wc[i] < 120 || wc[i] > 450) fail(x.id, 'words', wc[i]); if (!/^19[3-7]\d-\d\d-\d\d$/.test(x.date) || x.date < '1930' || x.date > '1970-12-31') fail(x.id, 'date'); });
// 2. quotes
forged.forEach(x => { const e = x.errors[0]; if (!e.quote || !x.text.includes(e.quote)) fail(x.id, 'quote'); if (!/^https:/.test(e.source) || !e.why) fail(x.id, 'source'); });
// 3. words that belong to a span of time; every deed is read without its one quoted error
const TERMS = [
  [/Paquist/i, '1947-08-14'], [/Paquistão Oriental/i, '1956-03'], [/\bBangladesh|\bDhaka/i, '1971-12'], [/Karnataka/i, '1973-11'], [/Maharashtra/i, '1960-05'], [/Tanzânia/i, '1964-10-29'], [/Tanganica/i, '1922', '1964-04-26'], [/Mumbai|Chennai|Kolkata|Bengaluru/i, '1995'], [/República do Quénia/i, '1964-12-12'], [/Colónia de Quénia/i, '1920', '1963-12-12'], [/protectorado de Uganda/i, '1894', '1962-10-09'], [/Zanzibar, protectorado/i, '1890', '1963-12-10'],
  [/Índia Britânica|Presidência de Bombaim/i, '1900', '1947-08-15'], [/União Indiana/i, '1947-08-15'], [/Estado de Bombaim/i, '1950-01-26', '1960-05-01'], [/Estado de Mysore/i, '1947-08-15', '1973-11-01'], [/(Belgão|Hubli|Carwar), Estado de Mysore/i, '1956-11-01', '1973-11-01'], [/Belgão, Estado de Bombaim/i, '1950-01-26', '1956-11-01'], [/Sri Lanka/i, '1972'], [/Maputo|Harare|Zimbábue/i, '1975'], [/Birmânia/i, '1900'],
  [/(North|South) Goa|Goa[- ](Norte|Sul)|Norte de Goa|Sul de Goa/i, '1987-05-30'], [/(concelho|taluka) de Dh?arbandor/i, '2011'], [/Território de Goa, Damão|Goa, Damão e Diu|Daman and Diu/i, '1961-12-20'], [/₹|rupee sign/i, '2010'], [/€|euros?\b/i, '1999'], [/\d\$00|escudos/i, '1959-01-01', '1962-05-15'],
  [/tangas|\d-00-00|\d-08-00/i, '1900', '1958-12-31', /old_rupia_debt/], [/\bpaise\b/i, '1957-04', '2099'], [/novos paise/i, '1957-04', '1964-05-31'], [/Reserve Bank of India|Reserve Bank/i, '1935-04'], [/quinhentas rupias d|500 rupias|Rs\. 500 /i, '1987'], [/State Bank of India/i, '1955-07-01'], [/Imperial Bank/i, '1921', '1955-06-30'], [/Banco Nacional Ultramarino/i, '1864', '1961-12-19'],
  [/Código Civil[^.]{0,40}(1966|sessenta e seis)|47 ?344|novo Código Civil/i, '1966-11-25'], [/Mundkar|despejo dos mundcares|Lei dos Mundcares/i, '1976'], [/Agricultural Tenancy/i, '1965-02'], [/High Court|Tribunal Superior de Bombaim/i, '1982-10-30'], [/Judicial Commissioner|Comissário Judicial/i, '1963-12-16'], [/Relação de (Nova )?Goa/i, '1544', '1963-12-15'], [/Sub-Registrar|Registration Act/i, '1963'], [/Governador-Geral|Governo-Geral/i, '1900', '1961-12-19'], [/Tenente-Governador|Lieutenant Governor/i, '1962-06'], [/Conservatória do Registo Civil/i, '1911'],
  [/Konkan|Ferro do Concão|férrea do Concão/i, '1990'], [/(aeroporto|aeródromo|aerogare|pista)[^.]{0,20}Dabolim/i, '1955'], [/(São|S\.|Santo) José Vaz/i, '1995'], [/Universidade de Goa|Goa University/i, '1984-12'], [/Universidade de Poona/i, '1949-02'], [/Aadh?aar|UIDAI/i, '2009'], [/\bPAN\b|Permanent Account|conta permanente|Income Tax/i, '1972'], [/\bPIN\b|Pin Code|código postal|403 ?\d{3}\b|400 0\d\d\b/i, '1972-08-15'], [/telemóvel|telefone (móvel|celular)|\+91/i, '1995'], [/\btelefone\b/i, '1950'],
  [/\bGPS\b|satélite|WGS/i, '1973'], [/\bCRZ\b|Coastal|Regulação Costeira/i, '1991'], [/Regional Plan|Plano Regional|plano regional|Town and Country/i, '1974'], [/computador|e-mail|correio electrónico|internet|digital|fotocópia|xerox|QR/i, '1965'], [/Panaji|Estado de Goa|UNESCO|Kadamba|Aadhar/i, '1972'], [/racionamento|passaporte da União Indiana|cidadãos da União Indiana|estampilhas indianas|(?<!Imperial )(?<!State )Bank of India, de Bombaim/i, '1947'], [/Dar-es-Salam, Território/i, '1922', '1961-12-09'],
];
const D8 = s => { const [y, m, d] = s.split('-'); return +y * 1e4 + (+m || 1) * 100 + (+d || 1); };
const strip = x => x.errors.length ? x.text.split(x.errors[0].quote).join(' # ') : x.text;
let termHits = 0;
S.forEach(x => { const t = strip(x), n = D8(x.date); for (const [re, a, b, ok] of TERMS) if (re.test(t)) { if (ok && ok.test(meta[x.id])) continue; termHits++; if (n < D8(a) || (b && n > D8(b))) { // a money figure in a rupee-sign or escudo forgery is the same error said twice
      if (x.errors[0] && ['rupee_sign', 'escudo_before_1959'].includes(x.errors[0].kind) && /tangas|escudos|₹/.test(re.source)) continue; fail(x.id, x.label, x.date, meta[x.id], 'term', t.match(re)[0]); } } });
// each forged error must itself trip a term or a date, and genuine deeds of Dabolim etc. are covered above
// 4. every date in the text: real calendar day, and not after the deed unless it is a term still to run
const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const U = { um: 1, primeiro: 1, dois: 2, três: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, catorze: 14, quinze: 15, dezasseis: 16, dezassete: 17, dezoito: 18, dezanove: 19, vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90, cem: 100, cento: 100, oitocentos: 800, novecentos: 900, mil: 1000 };
const val = s => /^\d+$/.test(s) ? +s : s.toLowerCase().split(/\s+/).filter(w => w !== 'e').reduce((a, w) => a + (U[w] ?? NaN), 0);
const NW = '(?:' + Object.keys(U).sort((a, b) => b.length - a.length).join('|') + ')', NUMW = `(?:${NW}(?: e ${NW}| ${NW})*)`;
const RD = new RegExp(`(?<![\\p{L}\\d])(\\d{1,2}(?: \\([^)]+\\))?|${NUMW})(?: dias)?(?: do m[êe][sz])? de (${MES.join('|')})(?: do ano)? de (\\d{4}|${NUMW})`, 'giu');
function dates(t) { const o = []; for (const m of t.matchAll(RD)) o.push({ s: m[0], d: val(m[1].replace(/ \(.*/, '')), m: MES.indexOf(m[2].toLowerCase()) + 1, y: val(m[3]), pre: t.slice(Math.max(0, m.index - 46), m.index) }); return o; }
let nd = 0; const TERM = /(terminarão em|termina em|acaba em|até|a contar de) $/;
function scan(t, dd) { const r = []; for (const x of dates(t)) { nd++; if (!(x.d > 0 && x.m && x.y > 1700)) { r.push(['unparsed', x.s]); continue; } const j = new Date(Date.UTC(x.y, x.m - 1, x.d)); if (j.getUTCDate() !== x.d) r.push(['no such day', x.s]); else if (x.y * 1e4 + x.m * 100 + x.d > D8(dd) && !TERM.test(x.pre)) r.push(['after the deed', x.s]);
    if (/(nascid[oa]|baptizad[oa]) (a|em) $/.test(x.pre) && +dd.slice(0, 4) - x.y < 20) r.push(['too young', x.s]); } return r; }
const DATEK = ['birth_after_deed', 'marriage_after_deed', 'title_after_deed', 'power_after_deed', 'impossible_day'];
S.forEach(x => { const r = scan(strip(x), x.date); if (r.length) fail(x.id, x.label, meta[x.id], x.date, JSON.stringify(r));
  if (x.errors[0] && DATEK.includes(x.errors[0].kind) && !scan(x.text, x.date).length) fail(x.id, 'date error not seen', x.errors[0].quote); });
// 5. truth values stand in the text
const WU = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'catorze', 'quinze', 'dezasseis', 'dezassete', 'dezoito', 'dezanove'], WD = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'], WC = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
const sp = n => { if (n === 100) return 'cem'; const o = []; if (n >= 100) o.push(WC[Math.floor(n / 100)]); n %= 100; if (n) { if (n < 20) o.push(WU[n]); else { o.push(WD[Math.floor(n / 10)]); if (n % 10) o.push(WU[n % 10]); } } return o.join(' e '); };
const fem = s => s.replace(/\bum$/, 'uma').replace(/\bdois$/, 'duas');
S.forEach(x => { const t = x.text, r = x.truth; if ((r.livro === null) !== (r.folio === null)) fail(x.id, 'half book');
  if (r.livro !== null) { if (!t.includes('n.º ' + r.livro) && !t.includes('número ' + r.livro) && !t.includes('número ' + sp(r.livro))) fail(x.id, 'livro', r.livro); if (!new RegExp(`(fls\\.|f[oô]lhas) (${r.folio}|${fem(sp(r.folio))})(?!\\d)`).test(t)) fail(x.id, 'folio', r.folio); }
  if (r.office !== null && !t.includes(r.office)) fail(x.id, 'office'); if (r.office === null && /Cartori?o Notarial|Cartório/.test(t)) fail(x.id, 'office unnamed but found');
  const f = String(r.area).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); const th = Math.floor(r.area / 1000), re = r.area % 1000; const w = (th ? (th === 1 ? 'mil' : sp(th) + ' mil') : '') + (re ? (th ? (re < 100 || re % 100 === 0 ? ' e ' : ' ') : '') + sp(re) : '');
  if (!t.includes(f + ' m') && !t.includes(w + ' metros') && !t.includes(`${r.area} (`)) fail(x.id, 'area', r.area); });
// 6. does wording outside the error give a forgery away? words or pairs seen in many forged deeds and no genuine one
const df = {}; S.forEach(x => { const w = strip(x).toLowerCase().replace(/[^\p{L} #]+/gu, ' ').split(/\s+/); const g = new Set(w); for (let i = 1; i < w.length; i++) g.add(w[i - 1] + ' ' + w[i]); g.forEach(k => { df[k] = df[k] || [0, 0]; df[k][x.label === 'forged' ? 0 : 1]++; }); });
const tell = Object.entries(df).filter(([k, [a, b]]) => !k.includes('#') && ((a >= 6 && b === 0))).sort((p, q) => q[1][0] - p[1][0]);
const anti = Object.entries(df).filter(([k, [a, b]]) => !k.includes('#') && b >= 6 && a === 0).length; // the same count the other way round, as the level of chance
// 7. generator is deterministic
const h = b => crypto.createHash('sha256').update(b).digest('hex'), h1 = h(raw); require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'make.js')]); const h2 = h(fs.readFileSync(path.join(__dirname, 'set.json'))); if (h1 !== h2) fail('not deterministic');
wc.sort((a, b) => a - b);
console.log(JSON.stringify({ deeds: S.length, forged: forged.length, genuine: gen.length, ordinary: ord, tricky: gen.length - ord, trickySorts: new Set(gen.map(x => meta[x.id])).size - 1, kinds: Object.keys(kinds).length, styles: Object.keys(styles).length, words: [wc[0], wc[160], wc[319]], datesRead: nd, termHits, noBook: S.filter(x => x.truth.livro === null).length, noOffice: S.filter(x => !x.truth.office).length, tells: tell.length, tellsOtherWay: anti, failures: bad, sha256: h2 }, null, 1));
console.log('tells', tell.slice(0, 20).map(x => x[0] + ' ' + x[1]).join(' | ')); console.log(JSON.stringify(styles));
process.exit(bad ? 1 : 0);
