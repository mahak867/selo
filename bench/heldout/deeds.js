/*
 * One deed from one description. The description names the act, the day, and what is unusual about the
 * deed; everything else comes from named random streams. With `plant: false` the same description gives
 * the genuine twin: the same deed with the period detail put right.
 */
'use strict';
const { stream } = require('./rng.js');
const { number, dotted, dateWords, dateMixed, dateFigures, speller, daysIn, iso, parse } = require('./words.js');
const W = require('./world.js');
const { ERRORS } = require('./errors.js');
const { HARD } = require('./hard.js');

const ACTS = {
  sale: ['Escritura de venda', 'Escritura de compra e venda'],
  gift: ['Escritura de doação', 'Escritura de doação entre vivos'],
  partition: ['Escritura de partilha', 'Escritura de partilha amigável'],
  exchange: ['Escritura de permuta', 'Escritura de troca de prédios'],
  lease: ['Escritura de aforamento', 'Escritura de emprazamento perpétuo'],
  quittance: ['Escritura de quitação', 'Escritura de quitação e distrate']
};

const of = (name) => (/^Ilhas/.test(name) ? `das ${name}` : `de ${name}`);
const shift = (date, years, r) => { const [y] = parse(date); const m = r.int(1, 12); return iso(y + years, m, r.int(1, daysIn(y + years, m))); };
const norm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

// Books of notes are numbered on from year to year, so a later deed never sits in an earlier book.
const BOOKS = { Salcete: [210, 13], Bardez: [180, 11], Ilhas: [260, 14], Bicholim: [60, 5], 'Quepém': [70, 5] };
const bookOn = (comarca, date) => { const [first, perYear] = BOOKS[comarca]; return first + Math.floor(((Date.parse(date) - Date.parse('1930-01-01')) / 31557600000) * perYear); };

// When an earlier loan was made: before this deed, and in the same money.
function loanDate(date, kind, close, r) {
  const same = (d) => W.era(d) === W.era(date) && (kind !== 'paise' || d >= '1964-06-01');
  for (const years of close ? [1] : r.shuffle([1, 2, 3, 4, 5, 6])) { const d = shift(date, -years, r); if (same(d)) return d; }
  for (let days = r.int(60, 240); days > 20; days = Math.floor(days / 2)) { const d = new Date(Date.parse(date) - days * 864e5).toISOString().slice(0, 10); if (same(d)) return d; }
  return new Date(Date.parse(date) - 20 * 864e5).toISOString().slice(0, 10);
}

// Number and gender of a group of parties, so the clauses agree.
function gram(group) {
  const pl = group.length > 1, f = group.every((p) => p.sex === 'f'), e = pl ? (f ? 'as' : 'os') : f ? 'a' : 'o';
  return { pl, f, e, the: e, by: `pel${e}`, to: pl ? (f ? 'às' : 'aos') : f ? 'à' : 'ao', of: `d${e}`, v: (one, many) => (pl ? many : one), outorgante: pl ? 'outorgantes' : 'outorgante', owner: `don${e}`, lawful: `legítim${e} possuidor${pl ? (f ? 'as' : 'es') : f ? 'a' : ''}` };
}
const ORD = { 1: 'primeir', 2: 'segund' };
const who = (g, n) => `${ORD[n]}${g.e} ${g.outorgante}`;

function makeParty(r, c, faith, village) {
  const sex = r.chance(0.72) ? 'm' : 'f', head = W.person(r, faith, sex), job = r.pick(W.JOBS);
  const people = [head]; let text;
  const place = `morador${sex === 'f' ? 'a' : ''} na aldeia de ${village}`;
  const show = (p) => (c.caps ? p.name.toUpperCase() : p.name);
  const birth = '%BIRTH%';
  if (sex === 'm' && r.chance(0.62)) {
    const wife = W.person(r, faith, 'f', head.sur.split(' e ').pop().replace(/^de /, '')); people.push(wife);
    text = `${show(head)}, ${job[0]},${birth} e sua mulher ${faith === 'c' && r.chance(0.6) ? 'Dona ' : ''}${show(wife)}, ${job[1]}, %MARRIED%, moradores na aldeia de ${village}`;
  } else if (sex === 'f' && r.chance(0.6)) {
    const late = W.person(r, faith, 'm', head.sur.split(' e ').pop().replace(/^de /, ''));
    text = `${faith === 'c' ? 'Dona ' : ''}${show(head)},${birth} viúva de ${late.name}, ${job[1]}, ${place}`; c.named.push(late.name);
  } else {
    text = `${sex === 'f' && faith === 'c' ? 'Dona ' : ''}${show(head)},${birth} ${sex === 'f' ? 'solteira' : 'solteiro'}, ${sex === 'f' ? 'maior, ' + job[1] : 'maior, ' + job[0]}, natural e ${place}`;
  }
  return { people, text, village, faith };
}

function makeLand(r, c, village, named) {
  const kind = r.pick(['rústico', 'rústico', 'urbano', 'misto']);
  const desc = kind === 'rústico' ? r.pick(['composto de terreno de semeadura de arroz', `composto de palmar com ${number(r.int(12, 90))} coqueiros`, 'composto de terreno de arequal com sua nora', 'composto de terreno de cajual e mangueiras', 'composto de várzea que se cultiva duas vezes ao ano'])
    : kind === 'urbano' ? r.pick(['composto de casa de morada coberta de telha, com seu quintal', 'composto de casa térrea e quintal murado', 'composto de casa de sobrado com pátio e poço'])
      : r.pick(['composto de casa de morada e palmar anexo', 'composto de casa coberta de telha e terreno de cultura']);
  const m2 = r.pick([r.int(120, 990), r.int(100, 480) * 5, r.int(20, 140) * 50]);
  const area = r.chance(0.1) ? null : m2;
  const areaText = area == null ? 'sem área determinada na descrição' : r.pick([`com a área de ${number(area)} metros quadrados`, `com a área de ${dotted(area)} metros quadrados`, `que mede ${dotted(area)} m2`, `com a superfície de ${number(area)} metros quadrados (${dotted(area)} m2)`]);
  const near = () => { const p = W.person(r, r.chance(0.7) ? c.faith : c.faith === 'c' ? 'h' : 'c', r.chance(0.8) ? 'm' : 'f'); named.push(p.name); return r.pick([`o prédio de ${p.name}`, `propriedade de ${p.name}`, `herdeiros de ${p.name}`]); };
  const thing = () => r.pick(['o caminho público', 'a estrada municipal', 'a várzea da Comunidade', 'o oiteiro da Comunidade', 'o regato', 'a valada do rio', 'o prédio da Fábrica da igreja']);
  const bounds = [near(), thing(), near(), r.chance(0.5) ? thing() : near()];
  const book = r.int(4, 60), num = r.int(400, 38000);
  return {
    kind, name: r.pick(W.FIELDS), village, desc, area, areaText, bounds: r.shuffle(bounds),
    register: r.pick([`descrito na Conservatória do Registo Predial desta comarca sob o número ${dotted(num)}, a folhas ${r.int(2, 198)} do livro B ${book}`, `descrito na Conservatória desta comarca sob o n.º ${dotted(num)} do livro B-${book}`, `ainda não descrito na Conservatória do Registo Predial, como declararam`]),
    matriz: r.pick([`inscrito na matriz predial sob o número ${r.int(12, 1900)}`, `inscrito na respectiva matriz sob o artigo n.º ${r.int(12, 1900)}`, `inscrito no rol da contribuição predial sob o n.º ${r.int(12, 1900)}`]),
    points: r.pick([['a Nascente', 'a Poente', 'ao Norte', 'ao Sul'], ['a Leste', 'a Oeste', 'pelo Norte', 'pelo Sul'], ['do Nascente', 'do Poente', 'do Norte', 'do Sul']])
  };
}

function landText(c, l, article) {
  const b = l.points.map((p, i) => `${p} com ${l.bounds[i]}`);
  return `${article} prédio ${l.kind} denominado «${l.name}», sito na aldeia de ${l.village}, ${c.concelhoWord} ${of(c.concelho)}${c.region ? `, ${c.region}` : ''}, ${l.desc}, ${l.areaText}, que confronta ${b[0]}, ${b[1]}, ${b[2]} e ${b[3]}; ${l.register}${/declararam$/.test(l.register) ? ',' : ''} e ${l.matriz}`;
}

function draft(spec) {
  const plant = spec.plant !== false;
  const s = (name) => stream(spec.seed, spec.id, name);
  const r = s('body'), kinds = (spec.errors || []).map((k) => ({ id: k, ...ERRORS[k] })), traits = (spec.hard || []).map((h) => ({ id: h, ...HARD[h] })), right = (spec.benign || []).map((k) => ({ id: k, ...ERRORS[k] }));
  const forced = Object.assign({}, ...[...kinds, ...traits, ...right].map((x) => (x.place ? x.place(s('place'), spec) : {})));
  const comarca = forced.comarca || r.pick(['Salcete', 'Salcete', 'Bardez', 'Bardez', 'Ilhas', 'Bicholim', 'Quepém']);
  const office = W.COMARCAS[comarca], concelho = forced.concelho || r.pick(Object.keys(office.concelhos));
  const village = forced.village || r.pick(office.concelhos[concelho]);
  const c = {
    act: spec.act, date: spec.date, comarca, seat: office.seat, town: office.town, concelho, concelhoWord: 'concelho', village, plant,
    faith: r.chance(/Bicholim|Quepém/.test(comarca) || concelho === 'Pondá' ? 0.75 : 0.22) ? 'h' : 'c',
    region: r.chance(0.35) ? `deste ${W.realm(spec.date)}` : '', street: r.chance(0.3) ? r.pick(['Rua da Igreja', 'Rua do Comércio', 'Largo do Município', 'Rua Abade Faria']) : '',
    caps: r.chance(0.35), short: s('short').chance(0.25), named: [], planted: [], exempt: [], clauses: [], ids: [], head: [], foot: [], abroad: r.chance(0.2) ? W.abroad(s('abroad'), spec.date) : '',
    married: '', birth: '', pay: '', witnessJob: '', survey: null, debt: null, layout: r.pick(['livro', 'livro', 'corpo', 'minuta'])
  };
  c.plantText = (kind, text) => { if (plant) c.planted.push({ kind, text }); return text; };
  c.now = (words) => (/^Ilhas/.test(comarca) && c.nova ? 'Nova Goa' : words);

  c.A = makeParty(r, c, c.faith, village);
  const near = office.concelhos[concelho];
  c.B = makeParty(r, c, r.chance(0.85) ? c.faith : c.faith === 'c' ? 'h' : 'c', r.pick(near));
  c.land = makeLand(r, c, village, c.named);
  c.land2 = makeLand(r, c, r.pick(near), c.named);
  if (c.land2.name === c.land.name) c.land2.name = 'Bandacodil';
  c.notary = W.person(r, 'c', 'm').name; c.clerk = W.person(r, 'c', 'm').name;
  c.wit = [W.person(r, r.chance(0.7) ? 'c' : 'h', 'm').name, W.person(r, 'c', 'm').name];
  c.rogo = W.person(r, 'c', 'm').name;
  c.agent = W.person(r, c.B.faith, 'm').name; c.agent2 = c.A.people[0].sex === 'm' ? c.A.people[0].name : W.person(r, c.faith, 'm').name;
  c.livro = bookOn(comarca, spec.date); c.folio = r.int(1, 98); c.verso = r.chance(0.5);
  c.worth = r.pick([r.int(3, 40) * 50, r.int(8, 90) * 25, r.int(200, 4800)]); c.part = r.chance(0.4) ? r.int(1, 15) : 0;
  c.moneyKind = W.era(c.date) === 'rupee' ? (c.date < '1964-06-01' ? 'naye' : 'paise') : W.era(c.date);
  c.moneyStyle = r.int(0, 2);
  const seller = W.person(r, c.faith, 'm').name; c.named.push(seller);
  c.title = { how: r.chance(0.55) ? 'bought' : 'inherited', date: shift(c.date, -r.int(2, 24), r), from: seller, book: r.int(8, 600), folio: r.int(1, 98) };
  c.title.words = dateWords(c.title.date);
  c.price = null;

  // The unusual details, planted or put right. `benign` fills the same slots correctly in ordinary deeds.
  for (const x of traits) x.apply(c, s(`hard ${x.id}`));
  for (const x of kinds) x.apply(c, s(`error ${x.id}`), plant);
  for (const x of right) x.apply(c, s(`right ${x.id}`), false);
  const fixedTitle = !!c.titleNote || [...kinds, ...right].some((x) => x.slot === 'title');
  if (c.act === 'quittance') {
    const l = s('loan'); c.loanDate = c.loanDate || loanDate(c.date, c.moneyKind, fixedTitle, l);
    if (!fixedTitle && c.title.date >= c.loanDate) { c.title.date = shift(c.loanDate, -l.int(2, 20), l); c.title.words = dateWords(c.title.date); }
  }

  const amount = (n, part) => W.money(n, part, c.moneyKind, c.moneyStyle);
  const priced = c.price || amount(c.worth, c.part);
  const spell = speller(c.oldSpelling || (c.date < '1946-01-01' && s('spelling').chance(0.7)), s('grave').chance(0.7));
  const t = s('text');
  const cost = (p) => (p.figs && t.chance(0.75) ? `${p.words} (${p.figs})` : p.words);

  const paragraphs = [];
  const add = (text, align) => paragraphs.push({ text, align: align || 'j' });
  const title = t.pick(ACTS[c.act]);
  const fol = `${c.folio}${c.verso ? ' v.' : ''}`;
  const officeName = t.pick([`Cartório Notarial da comarca ${of(c.comarca)}`, `Cartório Notarial ${of(c.comarca)}`, `Cartório Notarial da comarca ${of(c.comarca)}, em ${c.now(c.seat)}`]);
  for (const h of c.head) add(h.text(c, fol), h.align);
  if (!c.head.length) {
    if (c.layout === 'livro') { add(`Livro n.º ${c.livro}   -   Fls. ${fol}`, 'r'); add(title.toUpperCase(), 'c'); }
    else if (c.layout === 'minuta') { add(officeName.toUpperCase(), 'c'); add(t.pick([`Livro de Notas n.º ${c.livro}, a fls. ${fol}`, `${title} lavrada a fls. ${fol} do livro n.º ${c.livro}`]), 'c'); }
    else add(`${title}${t.chance(0.5) ? `, em ${dateMixed(c.date)}` : ''}`, 'c');
  }

  const [y, m, d] = parse(c.date), day = d === 1 ? 'primeiro dia' : `${number(d)} dias`, month = dateWords(c.date).split(' de ').slice(-2, -1)[0];
  const seat = `nesta ${c.town} de ${c.now(c.seat)}`, street = c.street ? `, sito na ${c.street}${c.postal ? `, ${c.postal}` : ''},` : / em /.test(officeName) ? ',' : '';
  const known = t.pick(['pessoas cuja identidade reconheço', 'pessoas do meu conhecimento', 'cuja identidade foi abonada pelas testemunhas deste acto']);
  add(t.pick([
    `Saibam quantos esta pública ${title.toLowerCase()} virem que, no ano do Nascimento de Nosso Senhor Jesus Cristo de ${number(y)}, ${d === 1 ? 'ao' : 'aos'} ${day} do mês de ${month}, ${seat} e ${officeName}${street} perante mim, ${c.notary}, notário público da mesma comarca, e as testemunhas idóneas no fim nomeadas, compareceram:`,
    `${d === 1 ? 'Ao' : 'Aos'} ${day} do mês de ${month} do ano de ${number(y)}, ${seat}, no ${officeName}${street} a meu cargo, perante mim, ${c.notary}, notário, compareceram como outorgantes:`,
    `No dia ${d === 1 ? 'um' : number(d)} de ${month} de ${number(y)}, no ${officeName}${street} perante mim, ${c.clerk}, ajudante do notário ${c.notary}, em exercício no impedimento do titular, compareceram:`,
    `Em ${dateWords(c.date)}, na casa de morada ${c.A.people.length > 1 ? 'dos primeiros outorgantes' : 'da parte primeira'}, na aldeia de ${c.A.village}, aonde vim a chamado das partes, eu, ${c.notary}, notário do ${officeName}, presentes as testemunhas adiante nomeadas, compareceram:`
  ]));

  const A = gram(c.A.people), B0 = gram(c.B.people);
  const comunidade = c.act === 'lease' && t.chance(0.65) && !fixedTitle;
  if (comunidade) c.title.date = null;
  const fill = (party, married, birth) => party.text.replace('%MARRIED%', married).replace('%BIRTH%', birth);
  const usual = t.pick(['casados segundo o costume do reino', 'casados em comunhão geral de bens', 'casados']);
  const proxy = c.abroad && !c.abroadUse ? `, mas ora residente${B0.pl ? 's' : ''} em ${c.abroad}, e neste acto representad${B0.e} por seu procurador ${c.agent}, conforme a procuração que fica arquivada` : '';
  const firstText = comunidade ? `a Comunidade de ${c.village}, representada por seu procurador ${c.agent2}, devidamente autorizado` : fill(c.A, c.married || usual, '');
  const G = comunidade ? gram([{ sex: 'f' }]) : A;
  const A1 = who(G, 1), B1 = who(B0, 2);
  const secondText = fill(c.B, usual, c.birth ? ` ${c.birth},` : '') + proxy;
  if (t.chance(0.5)) { add(`Como ${A1}: ${firstText}; e`); add(`Como ${B1}: ${secondText}; ${known}.`); }
  else add(`De uma parte, como ${A1}, ${firstText}; e de outra parte, como ${B1}, ${secondText}; ${known}.`);
  if (c.ids.length) add(c.ids.join(' '));

  const same = t.chance(0.5) && c.title.book < c.livro;
  const how = comunidade ? 'desde tempo imemorial, como consta do tombo da mesma Comunidade' : c.title.how === 'bought'
    ? `por compra feita a ${c.title.from}, por escritura de ${c.title.words}, lavrada a folhas ${number(c.title.folio)} do livro de notas número ${number(c.title.book)}${same ? ' deste mesmo cartório' : ''}`
    : `por lhe${G.pl ? 's' : ''} haver cabido nas partilhas a que se procedeu por óbito de ${c.title.from}, julgadas por sentença de ${c.title.words}`;
  const titleText = c.titleNote ? `${how}${c.titleNote}` : how;
  const pay = c.pay ? `, ${c.pay},` : '';
  const received = t.pick([`que ${G.the} ${A1} declar${G.v('a', 'am')} ter recebido${pay} e de que ${G.v('dá', 'dão')} plena quitação`, `quantia que neste acto${pay} receb${G.v('eu', 'eram')}, cont${G.v('ou', 'aram')} e ach${G.v('ou', 'aram')} certa, dando quitação`]);
  const all = `com todas as suas pertenças, servidões e logradouros, ${c.act === 'exchange' ? 'livres' : 'livre'} de ónus e encargos`;
  const yields = `transferindo-lhe${B0.pl ? 's' : ''} desde já todo o domínio, direito, acção e posse, e obrigando-se pela evicção nos termos da lei`;
  const clause = c.clauses.length ? ` ${c.clauses.join(' ')}` : '';
  const say = (g, n) => t.pick([`E ${g.by} ${who(g, n)} foi dito:`, `Disse${g.pl ? 'ram' : ''} ${g.the} ${who(g, n)}:`, `Pel${g.e} ${who(g, n)} foi declarado:`]);
  const owner = `Que ${G.v('é', 'são')} ${G.owner} e ${G.lawful} ${landText(c, c.land, 'do')}`;
  const accept = `${say(B0, 2)} que aceita${B0.v('', 'm')} esta escritura nos termos exarados.`;

  if (c.act === 'sale') {
    add(`${say(G, 1)} ${owner}, o qual lhe${G.v('', 's')} pertence ${titleText}. Que pela presente escritura vende${G.v('', 'm')} ${B0.to} ${B1} o referido prédio, ${all}, pelo preço de ${cost(priced)}, ${received}; ${yields}.${clause}`);
    add(accept);
  } else if (c.act === 'gift') {
    const use = t.pick(['com reserva do usufruto enquanto viver', 'sem reserva alguma', 'com a obrigação de sufragar a sua alma']);
    add(`${say(G, 1)} ${owner}, havido ${titleText}. Que, de sua livre vontade e pela muita amizade que dedica${G.v('', 'm')} ${B0.to} ${B1}, lhe${B0.v('', 's')} faz${G.v('', 'em')} doação pura e irrevogável do mesmo prédio, ${G.pl ? use.replace('viver', 'viverem') : use}, ${all}; e que ${G.v('dá', 'dão')} a esta doação o valor de ${cost(priced)}${pay ? `, imposto pago${pay}` : ''} para os efeitos legais; ${yields}.${clause}`.replace(/,,/g, ','));
    add(accept.replace('esta escritura', 'esta doação, reconhecidamente,'));
  } else if (c.act === 'partition') {
    const dead = c.title.from;
    add(`Disseram os outorgantes: Que por falecimento de ${dead}, ocorrido em ${c.title.how === 'bought' ? 'data anterior, e tendo aquele adquirido os bens por escritura de ' + c.title.words : c.title.words}${c.titleNote || ''}, lhes ficaram pertencendo em comum os bens seguintes: Verba primeira: ${landText(c, c.land, 'o')}. Verba segunda: o prédio rústico «${c.land2.name}», sito na aldeia de ${c.land2.village}, ${c.land2.areaText}.`);
    add(`Que, não lhes convindo a indivisão, procedem amigavelmente à partilha pela forma seguinte: ${G.to} ${A1} fica pertencendo a verba primeira, e ${B0.to} ${B1} a verba segunda; e porque os quinhões não são iguais, ${G.the} ${A1} torna${G.v('', 'm')} ${B0.to} ${B1} a quantia de ${cost(priced)}, que ${B0.the} ${B1} receb${B0.v('eu', 'eram')}${pay || ''} e de que ${B0.v('dá', 'dão')} quitação.${clause}`.replace(/,,/g, ',').replace(/, e de/g, ' e de'));
  } else if (c.act === 'exchange') {
    const worth2 = cost(priced);
    add(`${say(G, 1)} ${owner}, havido ${titleText}.`);
    add(`${say(B0, 2)} Que ${B0.v('é', 'são')} ${B0.owner} e ${B0.lawful} do prédio rústico «${c.land2.name}», sito na aldeia de ${c.land2.village}, ${c.land2.areaText}.`);
    add(`Disseram uns e outros: Que trocam entre si os ditos prédios, ficando ${G.the} ${A1} com o segundo e ${B0.the} ${B1} com o primeiro, ${all}; e que, por haver diferença de valor, ${B0.the} ${B1} ${B0.v('repõe', 'repõem')} a quantia de ${worth2}, ${received}.${clause}`);
  } else if (c.act === 'lease') {
    const rent = c.price ? priced : amount(Math.max(4, Math.round(c.worth / 60)), c.part);
    add(`${say(G, 1)} Que lhe${G.v('', 's')} pertence ${landText(c, c.land, 'o')}, havido ${titleText}. Que, pela presente escritura, ${G.v('dá', 'dão')} de aforamento perpétuo ${B0.to} ${B1} o domínio útil do mesmo prédio, reservando para si o domínio directo, pelo foro anual de ${cost(rent)}, pago em ${t.pick(['Janeiro', 'Março', 'Maio', 'Dezembro'])} de cada ano${pay ? `,${pay.replace(/,/g, '')}` : ''}, com laudémio nos termos da lei.${clause}`);
    add(`${say(B0, 2)} que aceita${B0.v('', 'm')} o aforamento e se obriga${B0.v('', 'm')} a cultivar e demarcar o prédio, a pagar o foro no seu vencimento e a não o dividir nem alhear sem licença d${G.e} ${A1.replace(/ outorgantes?$/, '')}.`);
  } else {
    add(`${say(G, 1)} Que por escritura de ${dateWords(c.loanDate)}, deste cartório, ${B0.the} ${B1} se constitu${B0.v('iu', 'íram')} devedor${B0.pl ? (B0.f ? 'as' : 'es') : B0.f ? 'a' : ''} da quantia de ${cost(c.debt || priced)}, a juro de ${t.pick(['seis', 'oito', 'nove'])} por cento ao ano, com hipoteca ${landText(c, c.land, 'do')}, prédio que lhe${B0.v('', 's')} pertence ${titleText.replace(/^por lhes? haver/, 'por haver')}.`);
    add(`Que tendo ${G.the} ${A1} recebido${pay} todo o capital e juros${c.debt ? `, que ao presente somam ${cost(priced)}` : ''}, ${G.v('dá', 'dão')} plena e geral quitação e autoriza${G.v('', 'm')} o cancelamento da respectiva inscrição, renunciando a todo o direito e acção que sobre o dito prédio pudesse${G.v('', 'm')} ter.${clause}`);
    add(accept);
  }

  if (c.abroad && c.abroadUse) add(c.abroadUse(c));
  const j2 = c.witnessJob || t.pick(['escrivão', 'empregado público', 'solicitador', 'proprietário']);
  const w = t.shuffle([0, 1]);
  const lines = [
    `Assim o disseram, outorgaram e aceitaram, sendo testemunhas ${c.wit[w[0]]}, casado, ${j2}, e ${c.wit[w[1]]}, solteiro, maior, ${t.pick(['escriturário', 'proprietário', 'amanuense'])}, moradores nesta comarca, que vão assinar com os outorgantes e comigo, depois de lida esta em voz alta.`,
    `Foram testemunhas presentes ${c.wit[w[0]]}, ${j2}, e ${c.wit[w[1]]}, ${t.pick(['proprietário', 'amanuense'])}, ambos de maior idade e moradores em ${c.now(c.seat)}. Esta escritura foi lida em voz alta e na presença simultânea de todos.`,
    `De tudo dou fé e foram testemunhas ${c.wit[w[0]]}, ${j2}, e ${c.wit[w[1]]}, moradores em ${c.now(c.seat)}, que assinam com as partes depois de a todos ser lida e explicada.`
  ];
  let end = t.pick(lines);
  if (t.chance(0.3)) end += ` ${c.B.people[c.B.people.length - 1].name} não assina por declarar não saber escrever, fazendo-o a seu rogo ${c.rogo}.`;
  if (t.chance(0.35)) { const st = amount(t.int(1, 9), c.part); end += ` Leva selos no valor de ${st.words}.`; }
  if (c.layout === 'corpo' && !c.head.length) end += ` Lavrada a folhas ${t.chance(0.5) ? number(c.folio) + (c.verso ? ' verso' : '') : fol} do livro de notas número ${t.chance(0.5) ? number(c.livro) : c.livro}.`;
  if (t.chance(0.4)) end += ` Ressalvo ${t.pick(['a rasura que diz «prédio»', 'a entrelinha «dito»', 'a emenda «sul»'])}.`;
  add(end);
  add(t.pick([`O Notário, ${c.notary}`, `(assinado) ${c.notary}`, `O Notário da comarca, ${c.notary}.`]), 'r');
  for (const f of c.foot) add(f.text(c, amount), f.align);

  // Spelling last, on the text and on what was planted, so that the labels still match.
  const short = (x) => (c.short ? x.replace(/\bDona /g, 'D. ').replace(/folhas (?=\d)/g, 'fls. ').replace(/número (?=\d)/g, 'n.º ').replace(/Conservatória do Registo Predial/g, 'Cons. do Reg. Predial').replace(/metros quadrados \(/g, 'metros q. (') : x);
  const last = (x) => { let out = spell(short(x.replace(/\s+/g, ' ').trim())); if (c.respell) out = c.respell(out); return out; };
  for (const p of paragraphs) p.text = last(p.text);
  const text = paragraphs.map((p) => p.text).join('\n');
  if (plant && c.respell) { const w9 = c.respellWords.filter((x) => new RegExp(`(^|[^A-Za-zÀ-ÿ])${x}([^A-Za-zÀ-ÿ]|$)`).test(text)); c.planted.push({ kind: 'spell-1990', text: w9[0] }); }
  const areas = [c.land.area]; if (c.act === 'partition' || c.act === 'exchange') areas.push(c.land2.area);
  const people = (comunidade ? [{ name: c.agent2 }] : c.A.people).concat(c.B.people).map((p) => p.name);
  return {
    id: spec.id, act: c.act, date: c.date, label: spec.label, group: spec.group, errors: spec.errors || [], hard: spec.hard || [],
    title: c.title.date, planted: c.planted.map((p) => ({ kind: p.kind, text: c.respell ? p.text : last(p.text) })), exempt: c.exempt,
    truth: { date: c.date, livro: c.livro, folio: c.folio, office: [...new Set([c.comarca, c.seat, c.now(c.seat)].map(norm))], survey: c.survey, area: areas.every((a) => a == null) ? null : areas.filter((a) => a != null), people },
    named: [...people, ...c.named, c.notary, c.clerk, ...c.wit, c.rogo, c.agent], paragraphs, text
  };
}

module.exports = { draft, ACTS, norm, shift, of, dateFigures };
