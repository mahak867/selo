'use strict';
// Seeded generator of invented Goan land deeds. All people are invented. Same output on every run.
const fs = require('fs'), path = require('path');
let s0 = 0x5e10d3ed;
const rnd = () => { s0 |= 0; s0 = s0 + 0x6D2B79F5 | 0; let t = Math.imul(s0 ^ s0 >>> 15, 1 | s0); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = a => a[int(0, a.length - 1)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

// ---------- numbers and dates in words ----------
const U = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'catorze', 'quinze', 'dezasseis', 'dezassete', 'dezoito', 'dezanove'];
const T = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
const H = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
function words(n, fem) {
  const f = s => fem ? s.replace(/^um$/, 'uma').replace(/^dois$/, 'duas').replace(/entos$/, 'entas') : s;
  const lt100 = n => n < 20 ? f(U[n]) : T[Math.floor(n / 10)] + (n % 10 ? ' e ' + f(U[n % 10]) : '');
  const lt1000 = n => n === 100 ? 'cem' : n < 100 ? lt100(n) : f(H[Math.floor(n / 100)]) + (n % 100 ? ' e ' + lt100(n % 100) : '');
  if (n < 1000) return lt1000(n);
  const th = Math.floor(n / 1000), r = n % 1000;
  return (th === 1 ? 'mil' : lt1000(th) + ' mil') + (r ? (r < 100 || r % 100 === 0 ? ' e ' : ' ') + lt1000(r) : '');
}
const fig = n => n >= 1000 ? Math.floor(n / 1000) + '.' + String(n % 1000).padStart(3, '0') : String(n);
const MES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const ROM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const dim = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const mk = (y, m, d) => ({ y, m, d });
const iso = d => `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`;
const dayW = d => d === 1 ? 'um' : words(d);
const dt = (d, form) => [
  () => `${dayW(d.d)} de ${MES[d.m - 1]} de ${words(d.y)}`,
  () => `${d.d} de ${MES[d.m - 1]} de ${d.y}`,
  () => `${d.d}-${d.m}-${d.y}`,
  () => `${d.d}/${d.m}/${d.y}`,
  () => `${d.d}-${ROM[d.m - 1]}-${d.y}`,
  () => `${dayW(d.d)} de ${MES[d.m - 1]} de ${d.y}`,
  () => `${d.d} de ${MES[d.m - 1]} de ${words(d.y)}`,
  () => `${d.d} de ${MES[d.m - 1]} de ${d.y} (${words(d.y)})`,
][form]();
const other = d => dt(d, pick([1, 1, 1, 2, 0, 5, 4]));
const randDay = y => { const m = int(1, 12); return mk(y, m, int(1, dim(y, m))); };
function workDay(y0, y1) { // not a Sunday, and not in the unsettled months around December 1961
  for (;;) {
    const d = randDay(int(y0, y1)), k = iso(d);
    if (k > '1961-11-30' && k < '1962-09-01') continue;
    if (k > '1958-12-15' && k < '1959-01-15') continue;
    if (new Date(k + 'T00:00:00Z').getUTCDay() === 0 || /-(01-01|12-25)$/.test(k)) continue;
    return d;
  }
}
// ---------- spelling before 1 January 1946 (differential circumflex) ----------
const OLD = { este: 'êste', estes: 'êstes', deste: 'dêste', destes: 'dêstes', neste: 'nêste', esse: 'êsse', desse: 'dêsse', nesse: 'nêsse', ele: 'êle', eles: 'êles', dele: 'dêle', deles: 'dêles', nele: 'nêle', aquele: 'aquêle', daquele: 'daquêle', sobre: 'sôbre', toda: 'tôda', todas: 'tôdas', acordo: 'acôrdo', cerca: 'cêrca', foro: 'fôro', governo: 'govêrno', porto: 'pôrto', força: 'fôrça' };
const oldSpell = t => t.replace(/\p{L}+/gu, w => { const l = w.toLowerCase(); return !OLD[l] ? w : w === l ? OLD[l] : w === cap(l) ? cap(OLD[l]) : w; });

// ---------- people and places ----------
const CM = ['Caetano', 'Francisco', 'Sebastião', 'Inácio', 'Roque', 'Pascoal', 'Joaquim', 'Damião', 'Lourenço', 'Menino', 'Agostinho', 'Bernardo', 'Vicente', 'Filipe', 'Avelino', 'Remígio', 'Piedade', 'Xavier', 'Alcântara', 'Aleixo'];
const CM2 = ['António', 'Xavier', 'Salvador', 'José', 'Mariano', 'Santana', 'do Rosário', 'Conceição', 'Luís', 'Tomás', 'Francisco', 'Minguel'];
const CF = ['Maria', 'Ana', 'Rosa', 'Esperança', 'Quitéria', 'Joaquina', 'Leopoldina', 'Ermelinda', 'Conceição', 'Luísa', 'Carolina', 'Severina', 'Ângela', 'Felicidade'];
const CF2 = ['Piedade', 'Santana', 'Francisca', 'Filomena', 'da Purificação', 'Rita', 'Antónia', 'Eufémia', 'do Carmo', 'Isabel'];
const CS = ['Fernandes', 'Rodrigues', 'Dias', 'de Sousa', 'Pereira', 'Gomes', 'Barreto', 'Mascarenhas', 'Furtado', 'Colaço', 'Menezes', 'Pinto', 'Lobo', 'Noronha', 'Vás', 'Rebelo', 'Cardoso', 'Viegas', 'Araújo', 'Faleiro', 'Monteiro', 'Fonseca', 'Quadros', 'Gracias', 'Baptista', 'Afonso'];
const HM = ['Ramachondra', 'Vitol', 'Pandurónga', 'Vassudeva', 'Naraina', 'Gopala', 'Sadassiva', 'Datarama', 'Loximona', 'Xencora', 'Purxotoma', 'Babli', 'Esvonta', 'Ananta', 'Crisna', 'Gonesh', 'Atmarama', 'Balcrisna'];
const HF = ['Lacximibai', 'Saraspotibai', 'Gangabai', 'Rucminibai', 'Sitabai', 'Radabai', 'Parvotibai', 'Anandibai'];
const HS = ['Sinai Dempo', 'Naique', 'Camotim', 'Gaunencar', 'Sirodcar', 'Prabhu', 'Dessai', 'Porobo', 'Quenim', 'Borcar', 'Sinai Cundó', 'Bandodcar', 'Hegdó', 'Poi Raicar', 'Xete Verencar', 'Gaitondo', 'Sauntó', 'Lotlicar', 'Pernencar', 'Navelcar'];
let used = new Set();
function kin(p) { // a man of the same family: same community and surname
  for (;;) {
    const sur = (p.hindu ? HS : CS).find(x => p.n.endsWith(' ' + x)), n = p.hindu ? `${pick(HM)} ${pick(HM)} ${sur}` : `${pick(CM)} ${pick(CM2)} ${sur}`;
    if (used.has(n) || new Set(n.split(' ')).size < n.split(' ').length) continue; used.add(n); return n;
  }
}
function person(g) {
  g = g || (rnd() < .68 ? 'm' : 'f');
  for (;;) {
    const hindu = rnd() < .42;
    const n = hindu ? (g === 'm' ? `${pick(HM)} ${rnd() < .5 ? pick(HM) + ' ' : ''}${pick(HS)}` : `${pick(HF)} ${pick(HS)}`)
      : (g === 'm' ? `${pick(CM)} ${rnd() < .7 ? pick(CM2) + ' ' : ''}${pick(CS)}` : `${pick(CF)} ${rnd() < .75 ? pick(CF2) + ' ' : ''}${pick(CS)}`);
    const w = n.split(' '); if (new Set(w).size < w.length) continue;
    if (used.has(n)) continue; used.add(n);
    return { n, g, hindu };
  }
}
const CON = [
  ['Salcete', 'Margão', ['Benaulim', 'Colvá', 'Varcá', 'Raia', 'Curtorim', 'Loutulim', 'Chinchinim', 'Navelim', 'Betalbatim', 'Majordá'], 5, '403 601'],
  ['Bardez', 'Mapuçá', ['Assagão', 'Siolim', 'Aldoná', 'Saligão', 'Candolim', 'Calangute', 'Moirá', 'Parrá', 'Anjuna', 'Tivim'], 5, '403 507'],
  ['Ilhas', 'Pangim', ['Santo Estêvão', 'Chorão', 'Divar', 'Goa Velha', 'Talegão', 'Santa Cruz', 'Batim', 'Agaçaim'], 4, '403 001'],
  ['Pondá', 'Pondá', ['Queulá', 'Bandorá', 'Velinga', 'Borim', 'Marcela'], 2, '403 401'],
  ['Bicholim', 'Bicholim', ['Sanquelim', 'Maém', 'Naroá', 'Lamgão'], 2, '403 504'],
  ['Quepém', 'Quepém', ['Balli', 'Curchorém', 'Xeldém', 'Avedém'], 2, '403 705'],
  ['Mormugão', 'Vasco da Gama', ['Cortalim', 'Sancoale', 'Velção', 'Chicalim', 'Cansaulim'], 2, '403 802'],
  ['Damão', 'Damão', ['Damão Grande', 'Damão Pequeno', 'Varacunda'], 1, '396 210'],
  ['Diu', 'Diu', ['Nagoa', 'Bucharvará', 'Fudam'], 1, '362 520'],
];
const PROP = ['Bandorbata', 'Gallum', 'Cumbiachem Bata', 'Vodlem Xet', 'Sorvonem', 'Tembxetta', 'Murdém', 'Ambeachem Mol', 'Daclem Bata', 'Dongorvaddo', 'Novém Xet', 'Tolleachem Bata', 'Firguembata', 'Mollá', 'Consuém', 'Godinchem Xet', 'Manos', 'Palmar Grande', 'Santeriachem Bata', 'Ravonfond', 'Olecar', 'Bainxetta', 'Chinchechem Tembi', 'Portachem Gallum'];
const JOBM = ['proprietário', 'negociante', 'lavrador', 'empregado do comércio', 'advogado', 'professor primário', 'carpinteiro', 'marítimo', 'farmacêutico', 'ourives', 'alfaiate', 'escrivão'];
const JOBF = ['proprietária', 'doméstica', 'costureira', 'professora primária'];

function context(date, con) {
  used = new Set();
  const Y = date.y, pool = [];
  for (const c of CON) if (!con || con.includes(c[0])) for (let i = 0; i < c[3]; i++) pool.push(c);
  const K = pick(pool), V = pick(K[2]);
  const c = { Y, date, con: K[0], C: K[0], S: K[1], V, pin: K[4], V2: pick(K[2].filter(v => v !== V)) };
  if (K[0] === 'Ilhas' && Y < 1950 && rnd() < .5) c.S = 'Nova Goa';
  c.goa = K[0] !== 'Damão' && K[0] !== 'Diu';
  c.cd = c.C === 'Ilhas' ? 'concelho das Ilhas' : `concelho de ${c.C}`;
  for (const k of ['A', 'B']) {
    const p = person(), m = p.g === 'm';
    p.age = int(26, 71); p.st = pick(['casad', 'casad', 'casad', 'solteir', 'viúv']); p.showAge = rnd() < .6; p.job = pick(m ? JOBM : JOBF);
    c['p' + k] = p; c[k] = p.n; c['o' + k] = m ? 'o' : 'a'; c['O' + k] = m ? 'O' : 'A'; c['x' + k] = c['o' + k]; c['e' + k] = m ? '' : 'a'; c['do' + k] = m ? 'do' : 'da'; c['ao' + k] = m ? 'ao' : 'à';
    c['age' + k] = words(p.age); c['le' + k] = m ? 'ele' : 'ela'; c['vA' + k] = p.st;
  }
  c.W1 = person('m').n; c.W2 = person('m').n; c.N = person('m').n; c.D = kin(c.pA); c.F = kin(c.pA); c.X = person('m').n; c.G = person().n;
  c.P = pick(PROP); c.P2 = pick(PROP.filter(p => p !== c.P));
  const urban = c.urban = rnd() < .3;
  c.area = fig(urban ? int(12, 90) * 10 : int(8, 95) * 100);
  const nb = () => rnd() < .22 ? pick(['a estrada pública', 'o caminho vicinal', 'o rego de água', 'a várzea ' + (c.goa ? 'da comunidade' : 'da Fazenda'), 'a ladeira do outeiro']) : pick(['o prédio de ', 'terras de ', 'os herdeiros de ']) + person().n;
  const b = [nb(), nb(), nb(), nb()];
  for (let i = 1; i < 4; i++) while (b.slice(0, i).includes(b[i])) b[i] = 'terras de ' + person().n;
  c.short = rnd() < .3;
  c.bounds = c.short ? pick(['tem as confrontações que constam dos títulos', `confina a nascente com ${b[0]} e pelos outros lados com terras do mesmo dono`, `parte do norte com ${b[0]} e do sul com ${b[1]}`]) : pick([
    () => `confronta do nascente com ${b[0]}, do poente com ${b[1]}, do norte com ${b[2]} e do sul com ${b[3]}`,
    () => `parte do norte com ${b[0]}, do sul com ${b[1]}, do nascente com ${b[2]} e do poente com ${b[3]}`,
    () => `tem por confrontações: ao norte, ${b[0]}; ao sul, ${b[1]}; a leste, ${b[2]}; a oeste, ${b[3]}`])();
  c.desc = (urban ? pick(['casa de moradia coberta de telha, com seu quintal', 'prédio urbano de um só piso, com logradouro', 'casa sobradada com pátio e poço'])
    : pick(['prédio rústico', 'palmar', 'prédio de coqueiros e mangueiras', 'terreno de várzea', 'prédio misto, com casa térrea e coqueiral'])) + '~denominad@ «' + c.P + '»';
  c.desc = c.desc.replace('~', /,/.test(c.desc) ? ', ' : ' ');
  c.desc = c.desc.replace('denominad@', /^casa/.test(c.desc) ? 'denominada' : 'denominado');
  c.um = /^casa/.test(c.desc) ? 'uma ' : 'um '; c.oP = /^casa/.test(c.desc) ? 'a ' : 'o '; c.doP = /^casa/.test(c.desc) ? 'da ' : 'do ';
  c.sitoP = /^casa/.test(c.desc) ? 'sita' : 'sito';
  c.propFull = `${c.desc}, ${c.sitoP} em ${V}, ${c.cd}, com a área de ${c.area} metros quadrados, que ${c.bounds}`;
  c.r = {}; for (const k of ['a', 'b', 'c', 'd']) c['n' + k] = String(int(101, 9899)); c.fl = String(int(3, 96)); c.lv = String(int(11, 180));
  // money in force on that day
  c.unit = Y <= 1958 ? 'rupias' : Y <= 1961 ? 'escudos' : 'rupias';
  const base = Y <= 1945 ? int(6, 60) * 50 : Y <= 1958 ? int(16, 120) * 50 : Y <= 1961 ? int(15, 110) * 300 : int(20, 160) * 100;
  c.amt = base; c.price = money(c, base);
  c.small = money(c, Y > 1958 && Y < 1962 ? int(6, 40) * 6 : int(8, 48));
  const back = (a, b) => { for (;;) { const d = randDay(Y - int(a, b)), k = iso(d); if (new Date(k + 'T00:00:00Z').getUTCDay() && !/-(01-01|12-25)$/.test(k)) return d; } };
  c.d1 = other(back(2, 9)); c.d2 = other(back(10, 25)); c.d3 = other(back(1, 3)); c.yPrev = Y - 1; c.yOld = Y - int(5, 24);
  c.later = other(randDay(Y + int(3, 11))); c.yLater = Y + int(3, 9);
  c.endLease = other(mk(Y + int(3, 9), pick([3, 5, 12]), 31));
  return c;
}
function money(c, n) {
  if (c.Y >= 1959 && c.Y <= 1961) return pick([`${fig(n)}$00 (${words(n)} escudos)`, `${words(n)} escudos (${fig(n)}$00)`, `${fig(n)} escudos`]);
  const q = c.Y >= 1962 && rnd() < .3 ? ' indianas' : '';
  return pick([`${fig(n)} rupias${q} (${words(n, true)} rupias)`, `${words(n, true)} rupias${q}`, `${fig(n)} rupias${q}`, `Rps. ${fig(n)}, ou seja, ${words(n, true)} rupias${q}`]);
}
const fill = (t, c) => t.replace(/\{(\w+)\}/g, (_, k) => { if (c[k] === undefined) throw new Error('token ' + k + ' in ' + t); return c[k]; });
function who(c, k) {
  const p = c['p' + k], g = c['x' + k], bits = [p.n, p.st + g];
  if (p.showAge) bits.push(`de ${words(p.age)} anos de idade`);
  bits.push(p.job);
  if (!c['res' + k]) c['res' + k] = pick([`natural de ${c.V} e residente em ${c.V2}`, `residente em ${c.V}`, `morador${c['e' + k]} em ${c.V2}, ${c.cd}`, `natural e morador${c['e' + k]} em ${c.V}`]);
  bits.push(c['res' + k]);
  return bits.join(', ');
}
// ---------- document styles: intro (starts in lower case), prop, money, close ----------
const cart = c => pick([`no Cartório Notarial de ${c.S}, perante mim, ${c.N}, notário,`, `nesta ${/Pangim|Nova Goa/.test(c.S) ? 'cidade' : 'localidade'} de ${c.S} e cartório a meu cargo, perante mim, notário ${c.N},`, `em ${c.V}, casa de ${c.A}, onde eu, ${c.N}, notário em ${c.S}, vim a chamado das partes,`]);
const pubClose = c => pick([
  `Assim o disseram e outorgaram, sendo testemunhas ${c.W1} e ${c.W2}, que assinam com as partes depois de lida esta em voz alta.`,
  `Foram testemunhas presentes ${c.W1} e ${c.W2}, maiores e idóneos, que assinam comigo, notário.`,
  `Li esta às partes, que a ratificaram, e vai assinada por elas, pelas testemunhas ${c.W1} e ${c.W2} e por mim.`]);
const privClose = c => pick([
  `Por ser verdade, assino com as testemunhas ${c.W1} e ${c.W2}.`,
  `E para constar se fez o presente em duplicado, assinado pelos interessados e pelas testemunhas ${c.W1} e ${c.W2}.`,
  `Vai este papel assinado na presença de ${c.W1} e ${c.W2}, que também assinam.`]);
const ST = {
  escritura_compra_venda: c => ({
    head: ['ESCRITURA DE COMPRA E VENDA', 'Compra e venda', 'Escritura pública de venda de prédio'],
    intro: pick([`${cart(c)} compareceram: como vendedor${c.eA}, ${who(c, 'A')}; e, como comprador${c.eB}, ${who(c, 'B')}, pessoas cuja identidade reconheço.`,
      `${cart(c)} compareceram ${who(c, 'A')}, primeir${c.xA} outorgante, e ${who(c, 'B')}, segund${c.xB} outorgante.`]),
    prop: pick([`Por ${c.A} foi dito que é don${c.xA} e legítim${c.xA} possuidor${c.eA} de ${c.um}${c.propFull}.`, `Disse ${c.A} que lhe pertence, livre de hipotecas, ${c.oP}${c.propFull}.`]),
    money: m => pick([`Que vende o dito prédio a ${c.B} pelo preço de ${m}, que já recebeu e de que dá plena quitação.`, `O prédio passa desde já para ${c.B} pelo preço ajustado de ${m}, pago neste acto e na minha presença.`]),
    close: pubClose(c), pub: 1 }),
  escrito_particular: c => ({
    head: ['Escrito particular de venda', 'PAPEL DE VENDA', ''],
    intro: `eu, ${who(c, 'A')}, declaro que vendi a ${who(c, 'B')}, e a seus herdeiros, o prédio que adiante se descreve.`,
    prop: `Trata-se ${c.doP}${c.propFull}.`,
    money: m => pick([`O preço foi de ${m}, que me foi contado em casa e de que passo quitação.`, `Recebi pelo prédio ${m}, e nada mais tenho a haver d${c.xB} comprador${c.eB}.`]),
    close: privClose(c) }),
  procuracao: c => ({
    head: ['PROCURAÇÃO', 'Procuração com poderes especiais', ''],
    intro: pick([`${cart(c)} compareceu ${who(c, 'A')}, e disse que constitui ${c.eB ? 'sua' : 'seu'} bastante procurador${c.eB} a ${who(c, 'B')}.`, `eu, ${who(c, 'A')}, constituo ${c.eB ? 'minha' : 'meu'} bastante procurador${c.eB} a ${who(c, 'B')}, com os poderes que seguem.`]),
    prop: `Os poderes são para administrar, arrendar, vender e registar ${c.oP}${c.propFull}.`,
    money: m => pick([`Não poderá, porém, aceitar preço inferior a ${m}, de que dará recibo em nome d${c.xA} constituinte.`, `Fica autorizad${c.xB} a receber o preço, nunca menor de ${m}, e a dar quitação.`]),
    close: pick([`Assim o disse, com as testemunhas ${c.W1} e ${c.W2}, que assinam.`, `Foram testemunhas ${c.W1} e ${c.W2}, que conhecem ${c.oA} constituinte e com ${c.leA} assinam.`]) }),
  partilha: c => ({
    head: ['ESCRITURA DE PARTILHAS', 'Auto de partilha amigável', 'Partilha entre herdeiros'],
    intro: `${cart(c)} compareceram os únicos herdeiros de ${c.D}, falecido em ${c.d1}, a saber: ${who(c, 'A')}; e ${who(c, 'B')}.`,
    prop: pick([`Procedem à partilha dos bens da herança, ficando a pertencer a ${c.A} ${c.oP}${c.propFull}.`, `Declararam que dividem entre si a herança e que a ${c.A} é adjudicad${c.oP.trim()} ${c.oP}${c.propFull}.`]),
    money: m => `A ${c.B} cabem o prédio menor «${c.P2}», na mesma aldeia, e as tornas de ${m}, que lhe foram entregues neste acto.`,
    close: pubClose(c), pub: 1 }),
  arrendamento: c => ({
    head: ['CONTRATO DE ARRENDAMENTO', 'Arrendamento', ''],
    intro: pick([`entre ${who(c, 'A')}, senhori${c.xA}, e ${who(c, 'B')}, rendeir${c.xB}, foi ajustado o arrendamento seguinte.`, `${cart(c)} compareceram ${who(c, 'A')}, como senhori${c.xA}, e ${who(c, 'B')}, como rendeir${c.xB}.`]),
    prop: `${c.A} dá de arrendamento a ${c.B} ${c.oP}${c.propFull}, até ${c.endLease}.`,
    money: m => `A renda anual é de ${m}, paga em casa d${c.xA} senhori${c.xA} depois da colheita, sob pena de despejo.`,
    close: privClose(c).replace('assino com as testemunhas', 'assinam com as testemunhas') }),
  aforamento: c => ({
    goa: 1, head: ['AFORAMENTO', 'Título de aforamento', 'Escritura de aforamento perpétuo'],
    intro: `${cart(c).replace(`casa de ${c.A}`, 'casa das sessões da comunidade')} compareceram ${who(c, 'A')}, como procurador${c.eA} da comunidade de ${c.V}, e ${who(c, 'B')}, como foreir${c.xB}.`,
    prop: `Pela comunidade é dad${c.oP.trim()} de aforamento perpétuo a ${c.B} ${c.oP}${c.propFull}.`,
    money: m => `O foro anual e a jóia de entrada foram fixados, ao todo, em ${m}, que o cofre da comunidade recebeu por esta vez.`,
    close: pubClose(c), pub: 1 }),
  doacao: c => ({
    head: ['ESCRITURA DE DOAÇÃO', 'Doação entre vivos', ''],
    intro: pick([`${cart(c)} compareceu ${who(c, 'A')}, e disse que, por muita estima e bons serviços recebidos, faz doação a ${who(c, 'B')}.`, `eu, ${who(c, 'A')}, faço doação pura e irrevogável a ${who(c, 'B')}, que a aceita.`]),
    prop: `A doação compreende ${c.oP}${c.propFull}.`,
    money: m => `Para efeitos de selo e sisa atribui-se ao prédio o valor de ${m}, reservando ${c.oA} doador${c.eA} o usufruto em sua vida.`,
    close: pick([`${c.OB} donatári${c.xB} aceitou a doação. Foram testemunhas ${c.W1} e ${c.W2}, que assinam.`, `Presentes as testemunhas ${c.W1} e ${c.W2}, todos assinam depois de lido.`]) }),
  extracto_testamento: c => ({
    head: ['CERTIDÃO DE TESTAMENTO', 'Extracto de testamento', 'Verba testamentária'],
    intro: `eu, ${c.N}, notário em ${c.S}, certifico que a folhas ${c.fl} do livro de testamentos número ${c.lv} se encontra o que ${who(c, 'A')}, ditou em ${c.d3}.`,
    prop: `Consta dele que ${c.oA} testador${c.eA} deixa a ${who(c, 'B')}, ${c.oP}${c.propFull}.`,
    money: m => `${c.OB} legatári${c.xB} fica obrigad${c.xB} a mandar dizer missas ou preces segundo o costume da família, e o legado vai hoje avaliado em ${m}.`,
    close: pick([`É quanto consta da verba, que fiz copiar e conferi com o original. Testemunharam a entrega ${c.W1} e ${c.W2}.`, `O referido é verdade e ao livro me reporto. Conferiu comigo ${c.W1}.`]) }),
  certidao_registo: c => ({
    head: ['CERTIDÃO', 'Certidão do registo predial', 'Conservatória do Registo Predial'],
    intro: `eu, ${c.N}, conservador do registo predial em ${c.S}, certifico, a requerimento de ${who(c, 'B')}, o que consta dos livros.`,
    prop: `Sob o número ${c.na}, a folhas ${c.fl} do livro B-${c.lv}, está descrit${c.oP.trim()} ${c.oP}${c.propFull}. Acha-se inscrit${c.oP.trim()} a favor de ${who(c, 'A')}, por título registado em ${c.d1}.`,
    money: m => `O valor hoje atribuído ao prédio, para efeito de emolumentos, é de ${m}, e não há hipoteca em vigor.`,
    close: pick([`Nada mais consta com respeito ao pedido. Revista e consertada por mim, vai selada com o selo desta repartição.`, `É o que consta dos livros, a que me reporto. Conferida por ${c.W1}, ajudante.`]) }),
  recibo_sinal: c => ({
    head: ['RECIBO', 'Declaração e recibo de sinal', ''],
    intro: `eu abaixo assinad${c.xA}, ${who(c, 'A')}, declaro que prometi vender a ${who(c, 'B')}, o prédio aqui descrito.`,
    prop: `É ${c.oP}${c.propFull}.`,
    money: m => `Recebi como sinal e princípio de pagamento ${m}, que perderei em dobro se faltar à promessa sem justa causa.`,
    close: privClose(c) }),
  permuta: c => ({
    head: ['ESCRITURA DE PERMUTA', 'Troca de prédios', ''],
    intro: `${cart(c)} compareceram ${who(c, 'A')}, e ${who(c, 'B')}, para fazerem troca de prédios entre si.`,
    prop: `${c.A} cede ${c.oP}${c.propFull}. ${c.B} dá em troca o terreno «${c.P2}», da mesma aldeia, com título de ${c.d3}.`,
    money: m => `Para igualar os valores, ${c.B} entrega de tornas ${m}, e cada qual toma posse do que lhe fica a pertencer.`,
    close: pubClose(c), pub: 1 }),
  hipoteca: c => ({
    head: ['CONFISSÃO DE DÍVIDA COM HIPOTECA', 'Hipoteca', ''],
    intro: pick([`${cart(c)} compareceram ${who(c, 'A')}, devedor${c.eA}, e ${who(c, 'B')}, credor${c.eB}.`, `eu, ${who(c, 'A')}, confesso-me devedor${c.eA} a ${who(c, 'B')}, da quantia abaixo declarada.`]),
    prop: `Em garantia da dívida fica hipotecad${c.oP.trim()} ${c.oP}${c.propFull}.`,
    money: m => `A dívida é de ${m}, com o juro de seis por cento ao ano, pagável até ${c.endLease}.`,
    close: privClose(c).replace('assino', 'assinam os interessados') }),
};
const STYLES = Object.keys(ST);

// ---------- the deed's own date ----------
function ownDate(c, style) {
  const d = c.date, place = pick(['open', 'open', 'middle', 'end', 'end']), one = /procuracao|doacao|recibo/.test(style);
  const cert = /certidao|extracto/.test(style);
  const long = `aos ${words(d.d)} dias do mês de ${MES[d.m - 1]} do ano de ${words(d.y)}`.replace('aos um dias', 'ao primeiro dia');
  if (place === 'open') return { place, form: 'open', s: pick([
    () => cap(long) + ', ', () => `No dia ${dt(d, 0)}, `, () => `Em ${dt(d, pick([1, 2, 4, 5, 6, 7]))}, `,
    () => `No ano de ${words(d.y)}, a ${dayW(d.d)} de ${MES[d.m - 1]}, `, () => `${c.S}, ${dt(d, pick([1, 2, 3, 4]))}. — `,
    () => cert ? `Hoje, ${dt(d, pick([0, 1, 5]))}, ` : `Saibam quantos este virem que, em ${dt(d, pick([0, 0, 1, 5]))}, `])() };
  if (place === 'middle') { const x = dt(d, pick([0, 1, 1, 2, 4, 5, 6])); return { place, s: cert
    ? pick([`Passo a presente hoje, ${x}, a pedido verbal de pessoa interessada.`, `Esta certidão é passada hoje, ${x}, e vale para todos os efeitos legais.`])
    : pick([`${one ? 'O presente' : 'Este documento'} é feito e assinado hoje, ${x}, e desde agora produz os seus efeitos.`, one ? `Este papel escreve-se e assina-se hoje, ${x}.` : `As partes puseram-se de acordo hoje, ${x}, data em que este papel se escreve e assina.`, `Feito hoje, ${x}, começa o presente a valer desde esta data.`]) }; }
  return { place, s: pick([() => `${c.S}, ${dt(d, pick([1, 1, 2, 3, 4, 5, 6, 7]))}.`, () => `Feito em ${c.V}, ${long}.`, () => `${c.V}, ${dt(d, pick([0, 1, 5]))}.`, () => `${cert ? 'Passada' : 'Escrito e assinado'} em ${c.S}, a ${dt(d, pick([0, 1, 6]))}.`])() };
}

// ---------- ordinary sentences, each true for the years given ----------
const F = (slot, t, min = 1930, max = 1970, o = {}) => ({ slot, t, min, max, ...o });
const FILL = [
  F('prop', 'Tem o prédio um poço de água potável e dá, em ano regular, duas mil nozes de coco.'),
  F('prop', 'Está inscrito na matriz predial sob o número {na} e descrito na Conservatória sob o número {nb}.', 1930, 1970, { not: ['certidao_registo'] }),
  F('prop', 'A água da nascente que ali corre é repartida com os vizinhos segundo o costume antigo.'),
  F('prop', 'O caminho de pé posto que o atravessa continuará livre ao uso dos moradores.'),
  F('prop', 'O prédio veio à posse de {A} por escritura de {d2}, lavrada nas notas do notário {X}.', 1930, 1970, { not: ['partilha', 'aforamento'] }),
  F('prop', 'Houve-o {A} por herança de seu pai, {F}, falecido em {d2}.', 1930, 1970, { not: ['partilha', 'aforamento'] }),
  F('prop', 'A posse foi confirmada por sentença de {d2}, do juiz de direito da comarca.'),
  F('prop', 'O muro do lado do caminho foi levantado em {yOld} à custa de ambos os confinantes.'),
  F('prop', 'O prédio paga à comunidade de {V} o foro anual de {small}.', 1930, 1970, { goaOnly: 1, not: ['aforamento'] }),
  F('prop', 'Há no prédio uma casa de mundcar, com serventia pelo lado do poente.', 1930, 1970, { goaOnly: 1 }),
  F('prop', 'Os limites estão marcados por quatro marcos de pedra laterite, conforme a planta de {yOld}.'),
  F('party', '{B} apresentou a certidão do seu assento de nascimento, extraída em {d1}.'),
  F('party', '{A} não sabe assinar e põe a sua impressão digital, assinando a seu rogo {G}.', 1930, 1970, { not: ['certidao_registo', 'extracto_testamento'] }),
  F('party', '{A} age também em nome de seu irmão {F}, por procuração de {d1}.'),
  F('party', '{B} tem um filho em África, empregado do comércio em Lourenço Marques.'),
  F('party', '{B} viveu alguns anos em Bombaim, onde foi empregad{xB} numa casa inglesa.', 1930, 1970),
  F('party', '{B} é parente em quarto grau de {A}, o que se declara para os devidos efeitos.'),
  F('law', 'A contribuição predial do ano de {yPrev} está paga, conforme o conhecimento número {nc}.'),
  F('law', 'Se houver dúvida, será resolvida por árbitros escolhidos em {S}.', 1930, 1970, { not: ['certidao_registo', 'extracto_testamento'] }),
  F('law', 'Os títulos anteriores, em número de quatro, foram entregues a {B} e ficam em seu poder.', 1930, 1970, { not: ['certidao_registo', 'arrendamento'] }),
  F('law', 'As despesas de selo, papel e registo correm por conta de {B}.'),
  F('law', 'O registo provisório tem a data de {d1} e será agora convertido em definitivo.', 1930, 1970, { not: ['certidao_registo'] }),
  F('law', 'Não correm sobre o prédio penhora nem acção alguma, segundo declarou {A}.', 1930, 1970, { not: ['certidao_registo', 'hipoteca'] }),
  F('law', 'Este acto não prejudica a servidão constituída em {d2} a favor do prédio vizinho.'),
];

// ---------- 32 kinds of planted error, five wordings each ----------
const GOA = ['Salcete', 'Bardez', 'Ilhas', 'Pondá', 'Bicholim', 'Quepém', 'Mormugão'];
const E = (slot, t, o = {}) => ({ slot, t, ...o });
const KINDS = {
  union_territory: { min: 1930, max: 1958, items: [
    E('prop', 'Fica o prédio, para todos os efeitos de registo, no [[Território da União de Goa, Damão e Diu]].'),
    E('party', '{B} é funcionári{xB} da [[Administração da União Territorial de Goa, Damão e Diu]], com licença para este acto.'),
    E('law', 'Os impostos que recaírem sobre o prédio serão pagos na [[tesouraria do Território de Goa, Damão e Diu, administrado pela União Indiana]].'),
    E('law', 'O presente será apresentado ao [[Tenente-Governador de Goa, Damão e Diu]], para os fins de direito.'),
    E('party', '{A} exibiu licença passada pelo [[Governo do Território da União de Goa, Damão e Diu]].')] },
  state_of_goa: { min: 1930, max: 1970, con: GOA, items: [
    E('law', 'As partes sujeitam-se às leis aprovadas pela [[Assembleia Legislativa do Estado de Goa]].'),
    E('party', '{B} serve como escriturári{xB} na secretaria do [[Governo do Estado de Goa]], em Pangim.'),
    E('prop', 'O prédio pagava menos contribuição antes de [[Goa ser elevada a Estado da União Indiana]].'),
    E('law', 'Renunciam a qualquer outro foro e aceitam os tribunais do [[Estado de Goa, vigésimo quinto da União Indiana]].'),
    E('prop', 'A estrada que o serve foi alargada pela repartição de obras do [[Estado de Goa, cuja capital é Pangim]].')] },
  bangladesh: { min: 1930, max: 1968, items: [
    E('party', '{B} tem um irmão estabelecido em [[Daca, capital do Bangladesh]].'),
    E('prop', 'Os fardos de juta guardados no armazém do prédio vieram do [[Bangladesh]] e não entram neste acto.'),
    E('party', '{A} esteve ausente dois anos no [[Bangladesh]], onde serviu numa casa exportadora.'),
    E('law', 'O co-interessado ausente deu o seu consentimento em papel visado no [[consulado do Bangladesh]].'),
    E('law', 'As cartas para o parente ausente seguirão para [[Chittagong, República Popular do Bangladesh]].')] },
  pakistan: { min: 1930, max: 1944, items: [
    E('party', '{B} tem casa de comércio aberta em [[Carachi, no Paquistão]].'),
    E('law', 'O irmão de {A}, ausente em [[Lahore, Paquistão]], deu o seu consentimento por carta.'),
    E('party', '{A} viajou com passaporte visado pelas [[autoridades do Paquistão]].'),
    E('prop', 'As madeiras do telhado foram pagas com dinheiro ganho no [[Paquistão Ocidental]].'),
    E('party', 'A mãe de {B} vive em [[Carachi, cidade que pertence hoje ao Paquistão]].')] },
  maharashtra: { min: 1930, max: 1957, items: [
    E('party', '{B} tem parentes em Vengurla, no [[Estado de Maharashtra]].'),
    E('prop', 'A madeira de teca da casa do feitor veio de Savantvadi, [[Estado do Maharashtra]].'),
    E('party', '{A} consultou um advogado de Bombaim, [[capital do Maharashtra]].'),
    E('law', 'A procuração junta foi reconhecida por funcionário do [[Governo do Estado de Maharashtra]].'),
    E('party', 'O sogro de {B} negociava em sal para lá da [[fronteira do Estado do Maharashtra]].')] },
  karnataka: { min: 1930, max: 1970, items: [
    E('party', '{B} tem família em Karwar, no [[Estado de Karnataka]].'),
    E('prop', 'As duas juntas de bois do prédio foram compradas em Hubli, [[Estado do Karnataka]], e ficam de fora.'),
    E('law', 'Junta-se um atestado do [[Governo do Estado de Karnataka]], com a respectiva tradução.'),
    E('party', '{A} foi empregad{xA} em Mangalor, porto do [[Estado de Karnataka]].'),
    E('party', 'Um dos filhos de {A} estuda em Bangalor, [[capital do Karnataka]].')] },
  mumbai: { min: 1930, max: 1970, items: [
    E('party', '{B} tem quarto alugado em [[Mumbai]], onde trabalha a maior parte do ano.'),
    E('law', 'A letra que garantia o negócio foi descontada numa praça bancária de [[Mumbai]].'),
    E('party', '{A} nasceu em [[Mumbai (antiga Bombaim)]], de pais goeses.'),
    E('law', 'A tradução dos papéis ingleses foi feita e jurada em [[Mumbai]].'),
    E('prop', 'As telhas da casa vieram de barco do [[porto de Mumbai]].')] },
  republic_of_india: { min: 1930, max: 1947, items: [
    E('party', '{B} declara ser cidad{cidB} da [[República da Índia]].'),
    E('law', 'O consentimento do co-herdeiro foi legalizado por agente da [[República da Índia]].'),
    E('party', '{A} esteve ao serviço do [[Presidente da República da Índia]], em Deli, como cozinheir{xA}.'),
    E('law', 'As partes ressalvam os direitos que lhes dá a [[Constituição da República da Índia]].'),
    E('party', '{B} mostrou passaporte passado em nome da [[República da Índia]].')] },
  state_bank: { min: 1930, max: 1952, items: [
    E('law', 'Uma caução foi depositada na agência de Belgão do [[State Bank of India]].'),
    E('party', '{B} é guarda-livros do [[State Bank of India]].'),
    E('law', 'Junta-se um cheque visado, sacado sobre o [[State Bank of India, de Bombaim]].'),
    E('prop', 'O prédio serviu em tempo de garantia a um empréstimo do [[State Bank of India]], já pago.'),
    E('party', '{A} tem uma conta de economias no [[State Bank of India]], onde cobrará o que lhe é devido.')] },
  reserve_bank: { min: 1930, max: 1932, items: [
    E('law', 'Parte do dinheiro foi contada em notas garantidas pelo [[Reserve Bank of India]].'),
    E('party', '{B} foi empregad{xB} da repartição de emissão do [[Reserve Bank of India]], em Bombaim.'),
    E('law', 'O câmbio das rupias inglesas será o fixado pelo [[Banco de Reserva da Índia (Reserve Bank of India)]].'),
    E('party', '{A} mostrou um aviso do [[Reserve Bank of India]] sobre as suas economias em Bombaim.'),
    E('law', 'Uma letra redescontada no [[Reserve Bank of India]] fica junta como garantia.')] },
  high_court_bench: { min: 1930, max: 1970, con: GOA, items: [
    E('law', 'Dos litígios haverá recurso para o [[Tribunal Superior de Bombaim, secção de Goa]].'),
    E('prop', 'A posse foi reconhecida por acórdão da [[secção de Pangim do Tribunal Superior de Bombaim]].'),
    E('party', '{B} é representad{xB} por advogado inscrito no [[High Court of Bombay at Goa]].'),
    E('law', 'A questão das águas ficou decidida pela [[Panaji Bench do High Court de Bombaim]].'),
    E('law', 'Aguarda-se despacho dos juízes que o [[High Court de Bombaim tem de assento permanente em Goa]].')] },
  ministerio_ultramar: { min: 1930, max: 1948, items: [
    E('law', 'Aplica-se ao caso a última portaria do [[Ministério do Ultramar]] sobre terrenos.'),
    E('party', '{B} é funcionári{xB} aposentad{xB} do [[Ministério do Ultramar]].'),
    E('prop', 'Uma faixa do terreno foi pedida para obras, com autorização do actual [[Ministro do Ultramar]].'),
    E('law', 'O requerimento de isenção de sisa segue para Lisboa, para despacho do [[Ministro do Ultramar]].'),
    E('party', '{A} recebe pensão paga pelo [[Ministério do Ultramar]], em Lisboa.')] },
  governor_after_end: { min: 1964, max: 1970, items: [
    E('law', 'A licença foi dada neste mês por despacho do [[Governador-Geral do Estado da Índia]].'),
    E('law', 'O selo devido foi hoje pago na Fazenda do [[Estado Português da Índia]].'),
    E('party', '{B} é actualmente amanuense da [[secretaria do Governo-Geral do Estado da Índia]].'),
    E('prop', 'O terreno confina com um quartel hoje ocupado pela [[guarnição portuguesa do Estado da Índia]].'),
    E('law', 'O presente vai ser publicado no próximo número do [[Boletim Oficial do Estado da Índia]].')] },
  tenancy_act: { min: 1930, max: 1960, items: [
    E('law', 'Ficam ressalvados os direitos do rendeiro segundo a [[Lei do Arrendamento Agrícola de 1964]].'),
    E('prop', 'O cultivador da várzea está inscrito nos termos do [[Goa, Daman and Diu Agricultural Tenancy Act, 1964]].'),
    E('law', 'A renda da terra não passará da que consente a [[Lei n.º 7 de 1964, sobre arrendamento agrícola]].'),
    E('prop', 'Trabalha a terra um rendeiro protegido contra o despejo pela [[lei agrária de Goa, Damão e Diu de 1964]].'),
    E('law', 'Dispensa-se a audiência do rendeiro, que manda fazer a [[Lei do Inquilinato Agrícola de 1964]].')] },
  mundkar_act: { min: 1930, max: 1970, con: GOA, items: [
    E('prop', 'Vive no prédio um mundcar, a quem assiste a [[Lei dos Mundcares de 1975]].'),
    E('law', 'Ficam salvos os direitos que o morador tenha pelo [[Mundkars (Protection from Eviction) Act, 1975]].'),
    E('law', 'O mundcar poderá comprar o chão da casa nos termos da [[lei de 1975 que protege os mundcares do despejo]].'),
    E('prop', 'A casa do feitor está registada no [[registo de mundcares aberto pela Lei de 1975]].'),
    E('law', 'Nenhum mundcar requereu até hoje o que lhe permite a [[Lei de Protecção dos Mundcares, de 1975]].')] },
  land_revenue_code: { min: 1930, max: 1966, items: [
    E('law', 'A mudança de nome far-se-á conforme o [[Land Revenue Code de 1968]].'),
    E('law', 'O uso da terra para habitação depende da licença exigida pelo [[Código da Receita Fundiária de 1968]].'),
    E('prop', 'A parcela foi medida segundo as regras do [[Goa, Daman and Diu Land Revenue Code, 1968]].'),
    E('law', 'A renda da terra será a do [[Código das Contribuições Territoriais de Goa, Damão e Diu, de 1968]].'),
    E('prop', 'Dos encargos da terra responde o ocupante, como dispõe o [[código fundiário de 1968]].')] },
  comunidades_code_1961: { min: 1930, max: 1958, con: GOA, items: [
    E('law', 'Observou-se o que dispõe o [[Código das Comunidades aprovado pelo Diploma Legislativo n.º 2070]].'),
    E('law', 'Foi ouvida a comunidade de {V}, nos termos do [[Código das Comunidades de 1961]].'),
    E('prop', 'O chão pertenceu à comunidade e saiu dela segundo o [[Diploma Legislativo n.º 2070, de 15 de Abril de 1961]].'),
    E('law', 'O administrador das comunidades deu parecer favorável, como manda o [[Diploma n.º 2070, de 1961]].'),
    E('party', '{B} é gancar de {V} e figura no rol feito em execução do [[Código das Comunidades de Abril de 1961]].')] },
  goa_escudo_early: { min: 1930, max: 1956, items: [
    E('money', '[[{n6} escudos, moeda corrente neste Estado da Índia]]'),
    E('money', '[[{n6} escudos em notas do Banco Nacional Ultramarino emitidas para a Índia Portuguesa]]'),
    E('money', '{n6} escudos, [[ao câmbio legal de seis escudos por cada rupia que saiu da circulação]]'),
    E('money', '[[{n6}$00, em escudos da Índia Portuguesa]]'),
    E('money', '[[{n6} escudos, moeda que neste Estado da Índia substituiu a rupia]]')] },
  portuguese_money_late: { min: 1964, max: 1970, items: [
    E('money', '[[{n6} escudos em notas do Banco Nacional Ultramarino, que têm curso legal em Goa]]'),
    E('money', '[[{n6}$00, em escudos, moeda corrente nesta terra]]'),
    E('money', '[[{n1} rupias e oito tangas, em moeda portuguesa hoje em circulação]]'),
    E('money', '[[{n6} escudos do Estado da Índia, contados em notas e moedas do uso corrente]]'),
    E('money', '{nw6} escudos, [[única moeda com curso legal em Goa, Damão e Diu]]')] },
  naye_paise: { min: 1930, max: 1954, items: [
    E('money', '{n1} rupias e [[cinquenta novos paisas]]'),
    E('money', '{n1} rupias e [[75 naye paise]]'),
    E('money', '{n1} rupias, [[de cem novos paisas cada uma]]'),
    E('money', '{nw1} rupias e [[vinte e cinco novos paisas, da moeda decimal indiana]]'),
    E('money', '{n1} rupias e [[40 n.P. (novos paisas)]]')] },
  postal_pin: { min: 1930, max: 1970, items: [
    E('party', 'A correspondência para {B} será dirigida a {V}, [[PIN {pin}]].'),
    E('law', 'Os avisos serão mandados por carta registada para {S}, [[código postal {pin}]].'),
    E('prop', 'O prédio fica na área do correio de {S}, [[índice postal (PIN) {pin}]].'),
    E('party', '{A} indica para avisos a sua casa em {V2}, [[código PIN {pin}]].'),
    E('law', 'Qualquer aviso só vale quando no sobrescrito for posto o [[número de código postal de seis algarismos, {pin}]].')] },
  voter_photo_card: { min: 1930, max: 1970, items: [
    E('party', '{B} provou a identidade pelo [[cartão de eleitor com fotografia (EPIC) número XXX0000000]].'),
    E('party', '{A} foi identificad{xA} pelo [[bilhete fotográfico de eleitor da Comissão Eleitoral da Índia]].'),
    E('law', 'Ficam arquivadas cópias dos [[cartões EPIC de eleitor]] dos interessados.'),
    E('party', '{B} exibiu o seu [[Electors Photo Identity Card, número XXX0000000]].'),
    E('law', 'As testemunhas foram conhecidas pelos seus [[cartões fotográficos de eleitor, EPIC XXX0000000 e XXX0000001]].')] },
  xerox: { min: 1930, max: 1946, items: [
    E('law', 'Junta-se [[fotocópia Xerox]] do título anterior.'),
    E('law', 'O original fica com {A} e entrega-se a {B} uma [[cópia xerográfica]].'),
    E('prop', 'Da planta do prédio foram tiradas três [[cópias em máquina Xerox]].'),
    E('law', 'Foi conferida com o original a [[xerocópia]] do título antigo.'),
    E('party', '{B} entregou [[fotocópia em papel comum, tirada em máquina Xerox]], da certidão do seu baptismo ou nascimento.')] },
  gps: { min: 1930, max: 1956, items: [
    E('prop', 'O marco do canto norte tem as [[coordenadas GPS {gN} N e {gE} E]].'),
    E('prop', 'As estremas foram verificadas por agrimensor com [[aparelho GPS]].'),
    E('prop', 'A medição foi feita pelo [[Sistema de Posicionamento Global]] e confere com a planta.'),
    E('prop', 'Os quatro cantos foram fixados por [[sinais de satélite]], com erro menor de um metro.'),
    E('law', 'Junta-se planta com os marcos levantados por [[receptor GPS]].')] },
  dabolim_airport: { min: 1930, max: 1950, items: [
    E('prop', 'Passa junto dele a estrada que vai para o [[aeroporto de Dabolim]].', { con: ['Mormugão'] }),
    E('party', '{B} é guarda no [[aeroporto de Dabolim]].'),
    E('prop', 'Uma tira do terreno foi tomada para a [[pista do aeroporto de Dabolim]].', { con: ['Mormugão'] }),
    E('party', '{A} chegou de Lisboa por via aérea, desembarcando no [[aeroporto de Dabolim]].'),
    E('law', 'O portador dos papéis segue de avião, a partir do [[Aeroporto de Dabolim]], para tratar do registo.')] },
  mandovi_bridge: { min: 1930, max: 1967, items: [
    E('prop', 'A estrada que o serve conduz à [[ponte sobre o rio Mandovi, entre Pangim e Betim]].', { con: ['Bardez', 'Ilhas'] }),
    E('party', '{B} cobra a portagem na [[ponte do Mandovi, em Pangim]].'),
    E('prop', 'O prédio valorizou-se desde que se passa de carro para Pangim pela [[ponte do Mandovi]].', { con: ['Bardez'] }),
    E('law', 'As partes encontraram-se em Pangim, junto da [[ponte Nehru, sobre o Mandovi]].'),
    E('party', '{A} vem todos os dias de Betim a Pangim pela [[nova ponte de betão sobre o Mandovi]].')] },
  modern_spelling: { min: 1947, max: 1970, items: [
    E('law', 'Não corre sobre o prédio qualquer [[ação judicial]].'),
    E('prop', 'A planta foi aprovada pela [[Direção das Obras Públicas]].', { max: 1960 }),
    E('party', 'A [[atual proprietária]] do terreno vizinho, {W3}, deu o seu acordo verbal.'),
    E('law', 'O [[objeto deste contrato]] fica livre de penhora, segundo afirmou {A}.', { not: ['procuracao', 'extracto_testamento', 'certidao_registo'] }),
    E('law', 'Vão incluídas as árvores e benfeitorias, [[exceto]] as que pertencem ao vizinho.')] },
  impossible_day: { min: 1932, max: 1970, items: [
    E('prop', 'O prédio veio à posse de {A} por escritura de [[31 de Abril de {yB}]], lavrada em {S}.', { not: ['partilha', 'aforamento', 'certidao_registo'] }),
    E('law', 'O registo anterior foi feito em [[30 de Fevereiro de {yB}]] e ainda vigora.'),
    E('prop', 'Os marcos foram cravados em [[31-11-{yB}]], na presença dos confinantes.'),
    E('party', '{A} age também por seu irmão {F}, com procuração de [[trinta e um de Junho de {yBw}]].'),
    E('law', 'A contribuição predial foi paga em [[29 de Fevereiro de {yN}]], conforme o conhecimento número {nc}.')] },
  later_record: { min: 1930, max: 1967, items: [
    E('prop', 'Este prédio foi comprado por {A} por escritura lavrada em [[{later}]], nas notas do notário {X}.', { not: ['partilha', 'aforamento', 'certidao_registo'] }),
    E('law', 'A contribuição predial está paga, como mostra o conhecimento número {nc}, [[passado em {later}]].'),
    E('prop', 'As estremas foram fixadas por sentença do juiz da comarca, [[proferida em {later}]] e já transitada.'),
    E('law', 'O registo a favor de {A} [[foi feito em {later}]], sob o número {nd}.', { not: ['partilha', 'aforamento', 'certidao_registo'] }),
    E('prop', 'A planta junta [[foi levantada em {yLater}]] pelo agrimensor {X}.')] },
  later_family_event: { min: 1930, max: 1967, items: [
    E('prop', 'O prédio tinha pertencido a {F}, que [[morreu em {later}]] sem deixar testamento.', { not: ['aforamento'] }),
    E('party', '{A} [[enviuvou em {later}]] e não voltou a casar.', { st: ['A', 'viúv'] }),
    E('party', '{B} [[casou em {later}]] na sua aldeia, segundo o regime da comunhão de bens.', { st: ['B', 'casad'] }),
    E('law', 'Os irmãos de {A} desistiram da sua parte na herança do pai, [[aberta por óbito deste em {later}]].'),
    E('party', '{A} cumpre assim a última vontade de seu tio {F}, [[que faleceu em {later}]].')] },
  later_public_event: { min: 1930, max: 1961, items: [
    E('prop', 'A casa do feitor ficou por acabar por falta de ferro [[durante a Segunda Guerra Mundial, que terminou em 1945]].', { max: 1937 }),
    E('party', '{B} regressou de Bombaim [[depois da independência da Índia, em Agosto de 1947]].', { max: 1944 }),
    E('law', 'O registo atrasou-se [[quando os satiagrahis entraram em Goa em Agosto de 1955]].', { max: 1952 }),
    E('prop', 'O muro caiu [[quando as tropas indianas tomaram Goa, em Dezembro de 1961]], e foi refeito.', { max: 1957 }),
    E('law', 'As repartições estiveram fechadas [[por morte do Primeiro-Ministro Nehru, em Maio de 1964]], o que demorou este papel.', { max: 1961 })] },
  age_birth_mismatch: { min: 1930, max: 1970, items: [
    E('party', '[[{B}, que tem {ageB} anos feitos, nasceu em {birthBadB}]], conforme a certidão junta.', { young: 'B' }),
    E('party', '[[{A} conta {ageA} anos de idade e foi registad{xA} como nascid{xA} em {birthBadA}]].', { young: 'A' }),
    E('law', 'Viu-se o assento de [[{B}, de {ageB} anos de idade, nascid{xB} em {birthBadB}]].', { young: 'B' }),
    E('party', 'Pelos papéis que apresentou, [[{A} nasceu no ano de {birthYearBadA} e tem hoje {ageA} anos]].', { young: 'A' }),
    E('law', 'Fica junta a certidão pela qual se vê que [[{B}, com {ageB} anos completos, veio ao mundo em {birthBadB}]].', { young: 'B' })] },
};

// ---------- 12 sorts of genuine deeds that look odd but are right, five each ----------
const TRICKY = {
  old_name_estado_da_india: [
    E('law', 'O selo foi pago na Fazenda do Estado da Índia.', { max: 1961 }), E('party', '{B} é funcionári{xB} do Governo-Geral do Estado da Índia.', { max: 1961 }),
    E('law', 'O aviso saiu no Boletim Oficial do Estado da Índia de {d1}.', { max: 1961 }), E('prop', 'O outeiro vizinho pertence à Fazenda do Estado Português da Índia.', { max: 1961 }),
    E('prop', 'O título antigo foi passado, ainda no tempo dos portugueses, em nome do extinto Estado da Índia.', { min: 1963 })],
  far_future_end_date: [
    E('prop', 'Corre sobre parte do prédio um arrendamento que só acabará em 31 de Dezembro de 1987.', { max: 1961 }), E('law', 'A servidão de passagem durará cinquenta anos e há-de findar em {plus50}.'),
    E('prop', 'O aforamento temporário de uma leira, por noventa e nove anos, terminará no ano de {plus99}.'), E('law', 'O direito de apanhar coco fica reservado a {G} até 31 de Março de {plus25}.'),
    E('law', 'A dívida antiga será paga em prestações, vencendo-se a última em 30 de Junho de {plus20}.')],
  person_named_like_place: [
    E('law', 'Assistiu também Gonesh Karnataki, negociante, que conhece as partes.'), E('prop', 'A leira do fundo é cultivada por Salvador Lisboa e seus filhos.'),
    E('party', '{A} foi criad{xA} em casa de Vinaica Punekar, seu tutor.'), E('law', 'Serviu de intérprete Teresa Coimbra, professora, que prestou o devido compromisso.'),
    E('prop', 'O muro do lado do poço é comum com o vizinho Vitorino Macau.')],
  indian_institution_in_its_time: [
    E('prop', 'Fica o prédio no Território da União de Goa, Damão e Diu.', { min: 1963 }), E('party', '{B} tem família em Vengurla, no Estado de Maharashtra.', { min: 1963 }),
    E('law', 'Uma caução foi depositada no State Bank of India.', { min: 1963 }), E('law', 'Ficam salvos os direitos do rendeiro pela lei do arrendamento agrícola de 1964.', { min: 1967 }),
    E('party', '{B} declara ser cidad{cidB} da República da Índia.', { min: 1963 })],
  older_institution_than_expected: [
    E('party', '{B} tem um irmão formado pela Escola Médico-Cirúrgica de Goa.', { max: 1960 }), E('law', 'Da sentença houve recurso para o Tribunal da Relação de Goa, que a confirmou em {d1}.', { max: 1960 }),
    E('party', '{B} foi empregad{xB} do Reserve Bank of India, em Bombaim.', { min: 1939 }), E('prop', 'Passa a pouca distância o caminho de ferro de Mormugão, aberto no século passado.', { con: ['Mormugão', 'Salcete', 'Quepém'] }),
    E('law', 'Uma caução foi depositada em Bombaim, no Imperial Bank of India.', { max: 1953 })],
  very_old_title: [
    E('prop', 'O título mais antigo é uma carta de 1768, que fala do foro de doze xerafins.'), E('prop', 'Guarda-se a «escriptura» original, feita no «anno de 1874», cuja letra mal se lê.'),
    E('law', 'Os papéis mais antigos são de 1791 e estão roídos do salitre.'), E('prop', 'Em 1859 valia o prédio trezentos xerafins, segundo o inventário da casa.'),
    E('prop', 'A divisa velha vem descrita num tombo de 1595, de que há traslado feito em 1823.')],
  very_old_person: [
    E('party', 'Foi ouvida a avó materna de {B}, Lacximibai, de noventa e quatro anos, nascida em {born94}.', { hinduB: true, maxAgeB: 50, late: 1 }), E('party', 'Deu o seu acordo o tio de {A}, padre {CMn}, nascido em {born91}, que conta noventa e um anos.', { hinduA: false, late: 1 }),
    E('law', 'O feitor {X}, de oitenta e oito anos, nascido em {born88}, confirmou as estremas.', { late: 1 }), E('prop', 'O prédio foi plantado pelo bisavô de {A}, nascido em 1809 e falecido em 1893.', { min: 1945 }),
    E('prop', 'Quem melhor conhece as divisas é {X}, que nasceu em {born90} e fez noventa anos.', { late: 1 })],
  leap_day: [
    E('prop', 'O prédio veio à posse de {A} por escritura de 29 de Fevereiro de {leap}.', { not: ['partilha', 'aforamento', 'certidao_registo'] }), E('law', 'O registo anterior tem a data de 29-2-{leap}.'),
    E('law', 'A contribuição predial foi paga em vinte e nove de Fevereiro de {leapw}.'), E('party', '{A} age também por seu irmão {F}, com procuração de 29-II-{leap}.'),
    E('prop', 'O muro de vedação ficou pronto em 29 de Fevereiro de {leap}.')],
  country_names_of_the_time: [
    E('party', '{B} tem casa de comércio em Carachi, no Paquistão.', { min: 1950 }), E('party', '{A} trabalhou em Colombo, na ilha de Ceilão.'),
    E('party', 'Um irmão de {B} vive em Daca, no Paquistão Oriental.', { min: 1958, max: 1970 }), E('law', 'A procuração junta foi reconhecida em Karwar, na Índia Britânica.', { max: 1945 }),
    E('party', '{B} tem família em Vengurla, no Estado de Bombaim.', { min: 1951, max: 1959 })],
  change_of_money: [
    E('prop', 'Em {yRup} fora o prédio avaliado em {n1} rupias, antes de o escudo tomar o lugar da rupia.', { min: 1960, max: 1961 }), E('law', 'O foro antigo, de doze rupias, paga-se agora por setenta e dois escudos.', { min: 1960, max: 1961 }),
    E('prop', 'Em 1960 fora o prédio avaliado em {n6} escudos, moeda que já não corre.', { min: 1963 }), E('law', 'Os emolumentos importaram em quatro rupias e cinquenta novos paisas.', { min: 1962, max: 1963 }),
    E('law', 'Os emolumentos importaram em três rupias e doze tangas.', { max: 1957 })],
  public_event_rightly_past: [
    E('party', '{B} regressou de Bombaim depois da independência da Índia, em Agosto de 1947.', { min: 1950 }), E('prop', 'A casa do feitor ficou por acabar por falta de ferro durante a Segunda Guerra Mundial.', { min: 1948 }),
    E('prop', 'O muro caiu em Dezembro de 1961, quando as tropas indianas tomaram Goa, e foi refeito.', { min: 1963 }), E('law', 'As repartições fecharam por morte do Primeiro-Ministro Nehru, em Maio de 1964, o que demorou este papel.', { min: 1964, max: 1964, late: 6 }),
    E('party', '{A} serviu a bordo de um navio inglês na Grande Guerra de 1914 a 1918.', { max: 1950, elder: 'A' })],
  office_or_law_in_its_time: [
    E('law', 'Aplica-se ao caso uma portaria do Ministério das Colónias, de {d1}.', { max: 1950 }), E('party', '{B} é funcionári{xB} do Ministério do Ultramar.', { min: 1953, max: 1961 }),
    E('law', 'Regula a sucessão o Código Civil de 1867, que continua a aplicar-se em Goa.', { min: 1963 }), E('party', '{B} é guarda no aeroporto de Dabolim.', { min: 1957, max: 1961 }),
    E('law', 'Seguiram-se os usos e costumes dos hindus de Goa, ressalvados pelo decreto de 1880.', { hinduA: true })],
};

// ---------- assembling ----------
const leapY = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
function extra(c, it) {
  const Y = c.Y, n6 = int(5, 90) * 60;
  c.n6 = fig(n6); c.nw6 = words(n6); const n1 = int(6, 80) * 50; c.n1 = fig(n1); c.nw1 = words(n1, true);
  c.cidB = c.pB.g === 'm' ? 'ão' : 'ã';
  c.yB = Y - int(3, 15); c.yBw = words(c.yB); let y = Y - int(3, 14); while (leapY(y)) y--; c.yN = y;
  y = Y - int(3, 20); while (!leapY(y) || y === 1920 || y === 1948) y--; c.leap = y; // 29 February was a Sunday in 1920 and 1948
  c.leapw = words(y);
  c.plus50 = Y + 50; c.plus99 = Y + 99; c.plus25 = Y + 25; c.plus20 = Y + 20;
  for (const a of [88, 90, 91, 94]) c['born' + a] = dt(mk(Y - a, 1, int(2, 5)), 1); // birthday early in January
  c.born90 = String(Y - 90); c.CMn = pick(CM) + ' ' + pick(CS); c.yRup = Y - int(4, 9);
  c.gN = `15,${int(3000, 6200)}`; c.gE = `73,${int(8000, 9900)}`;
  for (const k of ['A', 'B']) { const by = Y - c['p' + k].age - int(17, 28); c['birthYearBad' + k] = by; c['birthBad' + k] = other(randDay(by)); }
}
// in a will extract the testator is dead; a register certificate has no remarks on the parties
const fits = (it, style) => !(it.not || []).includes(style) && !(style === 'extracto_testamento' && /\{(A|xA|ageA)\}/.test(it.t)) && !(style === 'certidao_registo' && it.slot === 'party') && !(style === 'partilha' && /irmão/.test(it.t)) && !(/partilha|certidao/.test(style) && /\{d1\}/.test(it.t)) && !(style === 'aforamento' && /bisavô/.test(it.t));
const unfit = it => STYLES.filter(s => !fits(it, s));
function build(spec) { // spec: {label, kind, item, min, max, style}
  const it = spec.item || {};
  for (let tries = 0; tries < 4000; tries++) {
    const min = Math.max(spec.min, it.min || 1930), max = Math.min(spec.max, it.max || 1970);
    const date = workDay(min, max);
    if (it.late && date.m <= it.late) continue;
    const con = it.con || spec.con, c = context(date, con);
    const style = spec.style;
    if (ST[style](c).goa && !c.goa) continue;
    if (it.hinduB !== undefined && c.pB.hindu !== it.hinduB) continue;
    if (it.hinduA !== undefined && c.pA.hindu !== it.hinduA) continue;
    if (style === 'aforamento' && c.pA.g !== 'm') continue;
    if (style === 'partilha' && c.pA.hindu !== c.pB.hindu) continue;
    if (it.maxAgeB && c.pB.age > it.maxAgeB) continue;
    if (it.st) c['p' + it.st[0]].st = it.st[1];
    if (it.young) { c['p' + it.young].age = int(24, 45); c['age' + it.young] = words(c['p' + it.young].age); }
    if (it.elder) { const p = c['p' + it.elder]; if (p.g !== 'm') continue; p.age = Math.max(date.y - 1897, 36); if (p.age > 75) continue; c['age' + it.elder] = words(p.age); }
    extra(c);
    const S = ST[style](c), own = ownDate(c, style), slots = { party: [], prop: [], law: [] };
    let m = c.price;
    if (spec.item) { const t = it.t; if (it.slot === 'money') m = t; else slots[it.slot].push(t); }
    c.W3 = person('f').n;
    const nf = c.short ? pick([0, 1, 1]) : pick([1, 1, 2, 2, 3]);
    for (const f of shuffle(FILL)) {
      if (slots.party.length + slots.prop.length + slots.law.length >= nf) break;
      if (date.y < f.min || date.y > f.max || (f.goaOnly && !c.goa) || !fits(f, style) || (/parente em/.test(f.t) && c.pA.hindu !== c.pB.hindu) || slots[f.slot].length >= 2) continue;
      if (f.t.includes('contribuição predial') && Object.values(slots).flat().some(x => x.includes('contribuição predial'))) continue;
      if (['{d1}', '{d2}'].some(d => f.t.includes(d) && Object.values(slots).flat().some(x => x.includes(d)))) continue;
      if (/acção/.test(f.t) && spec.kind === 'modern_spelling') continue;
      if (/\{X\}/.test(f.t) && Object.values(slots).flat().some(x => /\{X\}/.test(x))) continue;
      if (/\{F\}/.test(f.t) && Object.values(slots).flat().some(x => /\{F\}/.test(x))) continue;
      if (/Houve-o|veio à posse/.test(f.t) && Object.values(slots).flat().some(x => /Houve-o|posse de|comprado por/.test(x))) continue;
      if (/Bombaim/.test(f.t) && Object.values(slots).flat().some(x => /Bombaim|Mumbai/.test(x))) continue;
      slots[f.slot][rnd() < .5 ? 'push' : 'unshift'](f.t);
    }
    const J = a => a.map(x => fill(x, c));
    let intro = S.intro; if (own.place === 'open') intro = /— $/.test(own.s) ? own.s + cap(intro) : own.s + intro; else intro = cap(intro);
    const sep = rnd() < .5 ? ' ' : '\n';
    const head = pick(S.head);
    const will = style === 'extracto_testamento', ps = J(slots.party);
    const parts = [[intro, ...(will ? [] : ps)].join(' '), [cap(S.prop), ...J(slots.prop), ...(will ? ps : [])].join(' '), S.money(fill(m, c)), own.place === 'middle' ? own.s : '', J(slots.law).join(' '), S.close, own.place === 'end' ? own.s : ''].filter(Boolean);
    let text = (head ? head + (sep === '\n' ? '\n' : '. ') : '') + parts.join(sep);
    if (date.y < 1946) text = oldSpell(text);
    text = text.replace(/ ,/g, ',').replace(/,\./g, '.').replace(/ de o /g, ' do ').replace(/ a o /g, ' ao ').replace(/ a a /g, ' à ');
    const errors = []; for (const x of text.matchAll(/\[\[(.+?)\]\]/g)) errors.push({ kind: spec.kind, quote: x[1] });
    text = text.replace(/\[\[|\]\]/g, '');
    const w = text.split(/\s+/).length; if (w < 92 || w > 218) continue;
    return { rec: { id: '', label: spec.label, date: iso(date), style, text, errors: spec.label === 'forged' ? errors : [] }, kind: spec.kind };
  }
  throw new Error('no deed for ' + JSON.stringify(spec));
}
// a style list that cycles evenly and, for each kind, gives different styles
let ring = []; const nextStyle = bad => { for (;;) { if (!ring.some(s => !bad.has(s))) ring = ring.concat(shuffle(STYLES)); const i = ring.findIndex(s => !bad.has(s)); return ring.splice(i, 1)[0]; } };
const out = [];
for (const [kind, K] of Object.entries(KINDS)) {
  const seen = new Set();
  K.items.forEach(item => { const bad = new Set([...seen, ...unfit(item)]); const style = nextStyle(bad); seen.add(style); out.push(build({ label: 'forged', kind, item, min: K.min, max: K.max, con: K.con, style })); });
}
for (const [kind, items] of Object.entries(TRICKY)) {
  const seen = new Set();
  items.forEach(item => { const style = nextStyle(new Set([...seen, ...unfit(item)])); seen.add(style); out.push(build({ label: 'genuine', kind, item, min: 1930, max: 1970, style })); });
}
for (let i = 0; i < 100; i++) { const y = 1930 + (41 * Math.pow(i / 100, 1.35) | 0); out.push(build({ label: 'genuine', kind: 'ordinary', min: y === 1962 ? 1963 : y, max: y === 1962 ? 1963 : y, style: nextStyle(new Set()) })); }
const all = shuffle(out), meta = {};
all.forEach((o, i) => { o.rec.id = 'c' + String(i + 1).padStart(3, '0'); meta[o.rec.id] = o.kind; });
fs.writeFileSync(path.join(__dirname, 'set.json'), JSON.stringify(all.map(o => o.rec), null, 1) + '\n');
fs.writeFileSync(path.join(__dirname, 'meta.json'), JSON.stringify(meta, null, 1) + '\n');
console.log('wrote', all.length);
