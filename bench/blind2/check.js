'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const raw = fs.readFileSync(path.join(__dirname, 'set.json')), set = JSON.parse(raw), meta = JSON.parse(fs.readFileSync(path.join(__dirname, 'meta.json')));
const bad = []; const no = (r, m) => bad.push(`${r.id} ${r.date}: ${m}`);
// pattern, first day it is right, last day it is right (whole text of genuine deeds; forged deeds outside their planted quote)
const FACT = [
  [/Territ[óo]ri[oa]l? d[ae] União|União Territorial|Território de Goa, Damão|Tenente-Governador/, '1961-12-20', '9999'], [/Estado de Goa|elevada a Estado/, '1987-05-30', '9999'],
  [/Bangladesh/, '1971-03-26', '9999'], [/Paquistão/, '1947-08-14', '9999'], [/Paquistão Oriental/, '1956-01-01', '1971-12-16'], [/Maharashtra/, '1960-05-01', '9999'], [/Estado de Bombaim/, '1950-01-26', '1960-04-30'],
  [/Karnataka\b/, '1973-11-01', '9999'], [/Mumbai/, '1995-11-01', '9999'], [/República da Índia/, '1950-01-26', '9999'], [/State Bank/, '1955-07-01', '9999'], [/Reserve Bank|Banco de Reserva/, '1935-04-01', '9999'], [/Imperial Bank/, '1921-01-27', '1955-06-30'],
  [/High Court|Tribunal Superior de Bombaim|Panaji/, '1982-10-30', '9999'], [/Ministério do Ultramar|Ministro do Ultramar/, '1951-06-11', '1974-04-25'], [/Ministério das Colónias/, '1911-08-23', '1951-06-11'], [/Relação de Goa/, '1554-01-01', '1963-12-16'],
  [/Governador-Geral|Governo-Geral|Boletim Oficial do Estado|Fazenda do Estado|guarnição portuguesa|Estado Português da Índia/, '1505-01-01', '1961-12-19'], [/1964, s[oô]bre|agrícola de 1964|Tenancy Act|agrária/i, '1964-12-16', '9999'], [/Mundkars|Mundcares|mundcares/, '1976-03-12', '9999'],
  [/Revenue Code|fundiári|Contribuições Territoriais|Receita Fundiária/i, '1969-07-31', '9999'], [/2070|Comunidades de 1961|Abril de 1961/, '1961-04-15', '9999'], [/novos paisas|naye paise|n\.P\./, '1957-04-01', '1964-05-31'],
  [/PIN|código postal|índice postal/, '1972-08-15', '9999'], [/EPIC|eleitor|Photo Identity/, '1993-01-01', '9999'], [/xerox|xerogr|xeroc|fotocópia/i, '1949-01-01', '9999'], [/GPS|satélite|Posicionamento Global/, '1978-02-22', '9999'],
  [/aeroporto de Dabolim/i, '1955-01-01', '9999'], [/ponte[^.]*Mandovi/, '1971-07-01', '9999'], [/(?<!\p{L})(ação|ações|ato|atual\w*|direção|objeto|exceto|fração|respetiv\w*|projeto|aspeto|fato|eletr\w+|ótimo|Direção)(?!\p{L})/u, '2009-01-01', '9999'],
  [/Segunda Guerra/, '1939-09-01', '9999'], [/independência da Índia/, '1947-08-15', '9999'], [/tropas indianas/, '1961-12-19', '9999'], [/Nehru/, '1964-05-27', '9999'], [/satiagrahi/, '1955-08-15', '9999'], [/Índia Britânica/, '1858-01-01', '1947-08-14'],
];
const M = { janeiro: 1, fevereiro: 2, março: 3, abril: 4, maio: 5, junho: 6, julho: 7, agosto: 8, setembro: 9, outubro: 10, novembro: 11, dezembro: 12 }, ROM = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10, XI: 11, XII: 12 };
const dim = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
function dates(t) { const o = []; for (const m of t.matchAll(/(\d{1,2}) de (\p{L}+) de (\d{4})/gu)) if (M[m[2].toLowerCase()]) o.push([+m[3], M[m[2].toLowerCase()], +m[1]]);
  for (const m of t.matchAll(/\b(\d{1,2})[-\/](\d{1,2}|[IVX]+)[-\/](\d{4})\b/g)) o.push([+m[3], ROM[m[2]] || +m[2], +m[1]]); return o; }
const ids = new Set(), texts = new Set(), n = { forged: 0, genuine: 0 }, kinds = {}, styles = {};
for (const r of set) {
  n[r.label]++; const k = meta[r.id]; if (!k) no(r, 'no meta'); (kinds[r.label + ':' + k] = (kinds[r.label + ':' + k] || 0) + 1); styles[r.style] = (styles[r.style] || 0) + 1;
  if (ids.has(r.id)) no(r, 'id twice'); ids.add(r.id); if (texts.has(r.text)) no(r, 'text twice'); texts.add(r.text);
  const [y, m, d] = r.date.split('-').map(Number); if (!(y >= 1930 && y <= 1970 && m >= 1 && m <= 12 && d >= 1 && d <= dim(y, m))) no(r, 'bad date');
  const w = r.text.split(/\s+/).length; if (w < 90 || w > 220) no(r, 'words ' + w);
  if (/[{}]|\[\[|\]\]|undefined|  |\.\.|,,|~|@/.test(r.text)) no(r, 'template residue');
  let rest = r.text;
  if (r.label === 'forged') { if (r.errors.length !== 1) no(r, 'errors ' + r.errors.length); for (const e of r.errors) { if (e.kind !== k) no(r, 'kind'); if (r.text.split(e.quote).length !== 2) no(r, 'quote not found exactly once'); rest = rest.replace(e.quote, '#'); } }
  else { if (r.errors.length) no(r, 'genuine with errors'); for (const o of set) if (o.label === 'forged' && o.errors[0].quote.length > 5 && r.text.includes(o.errors[0].quote)) { const f = FACT.filter(f => f[0].test(o.errors[0].quote)); if (!f.length || f.some(f => r.date < f[1] || r.date > f[2])) no(r, 'leak of ' + o.errors[0].kind + ': ' + o.errors[0].quote); } }
  for (const [re, a, b] of FACT) if (re.test(rest) && (r.date < a || r.date > b)) no(r, 'anachronism ' + rest.match(re)[0]);
  if (r.label === 'forged' && !/impossible|later_|age_|goa_escudo|portuguese_money|governor/.test(k) && !FACT.some(([re, a, b]) => re.test(r.errors[0].quote + ' ') && (r.date < a || r.date > b))) no(r, 'planted error not recognised');
  if (/escudo|\d\$00/.test(rest) && (y < 1959 || y > 1961) && !/moeda que já não corre/.test(rest) && !/goa_escudo|portuguese_money/.test(k)) no(r, 'escudo');
  if (y >= 1959 && y <= 1961 && /rupia/.test(rest) && k !== 'change_of_money') no(r, 'rupia 1959-61');
  if (y >= 1962 && /tanga|xerafi/.test(rest) && k !== 'very_old_title') no(r, 'tanga');
  if (y < 1946 && /(?<!\p{L})(este|deste|neste|ele|dele|sobre|toda|acordo|foro|cerca|governo|porto|aquele)(?!\p{L})/iu.test(r.text)) no(r, 'spelling after 1945');
  if (y >= 1946 && /(?<!\p{L})(êste|dêste|nêste|êle|dêle|sôbre|tôda|acôrdo|fôro)(?!\p{L})/iu.test(r.text)) no(r, 'spelling before 1946');
  for (const [a, b, c] of dates(rest)) { if (b < 1 || b > 12 || c < 1 || c > dim(a, b)) no(r, 'impossible day'); const iso = `${a}-${String(b).padStart(2, '0')}-${String(c).padStart(2, '0')}`;
    if (iso > r.date && !/ até |acabará|findar|vencendo/.test(rest)) no(r, 'later date ' + iso); }
  for (const m of rest.matchAll(/(?<![\d.])(1[3-9]\d\d|20\d\d)(?![\d.]*\d)(?!\$)/g)) if (+m[1] > y && !/ até |acabará|findar|vencendo|terminará/.test(rest) && !/número (dos? \w+ )?$/.test(rest.slice(0, m.index)) && +m[1] < 2070) no(r, 'later year ' + m[1]);
}
if (set.length !== 320 || n.forged !== 160 || n.genuine !== 160) bad.push('counts ' + JSON.stringify(n));
for (const [k, v] of Object.entries(kinds)) if (k !== 'genuine:ordinary' ? v !== 5 : v !== 100) bad.push('count of ' + k + ' is ' + v);
if (bad.length) { console.log(bad.join('\n')); console.log('FAILED', bad.length); process.exitCode = 1; }
else { console.log('OK', JSON.stringify(n), 'forged kinds', Object.keys(kinds).filter(k => /^forged/.test(k)).length, 'tricky sorts', Object.keys(kinds).filter(k => /^genuine/.test(k)).length - 1, 'styles', JSON.stringify(styles)); }
console.log('sha256 set.json', crypto.createHash('sha256').update(raw).digest('hex'));
