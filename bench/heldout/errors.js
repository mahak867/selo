/*
 * How each kind of period error is planted. Every entry runs twice: with `bad` for the forged deed, and
 * without it for the genuine twin, where the same slot holds what a notary of that day would have put.
 * `slot` says which part of the deed it uses, so that two errors never collide.
 */
'use strict';
const { number, dotted, dateWords, dateMixed, iso, parse, daysIn, MONTHS } = require('./words.js');
const W = require('./world.js');

const india = (date) => (date >= '1961-12-19' ? '' : date < '1947-08-15' ? ', Índia Inglesa' : ', União Indiana');
const E = {};

// Someone who lives abroad: the agent, a relative or an absent heir.
const away = (kind, bad, good) => ({
  slot: 'abroad',
  apply(c, r, isBad) {
    const wrong = r.pick(bad), right = good(c.date, r);
    c.abroad = isBad ? c.plantText(kind, wrong) : right;
    const use = r.int(0, 2), kin = W.person(r, c.faith, 'm').name;
    c.named.push(kin);
    if (use === 1) c.abroadUse = (x) => `Mais declararam que as despesas foram pagas com dinheiro remetido por seu irmão ${kin}, residente em ${x.abroad}.`;
    if (use === 2) c.abroadUse = (x) => `Declararam ainda que nada têm a opor a esta escritura os parentes ausentes, designadamente ${kin}, empregado em ${x.abroad}, cuja carta fica arquivada.`;
  }
});
E['place-pakistan'] = away('place-pakistan', ['Karachi, Paquistão', 'Karachi, no Paquistão', 'Lahore, Paquistão'], () => 'Karachi, Índia Inglesa');
E['place-union-of-india'] = away('place-union-of-india', ['Bombaim, União Indiana', 'Belgão, União Indiana', 'Poona, na União Indiana'], (d, r) => r.pick(['Bombaim, Índia Inglesa', 'Belgão, Índia Inglesa']));
E['place-tanzania'] = away('place-tanzania', ['Dar-es-Salam, Tanzânia', 'Tanga, Tanzânia', 'Dar-es-Salam, República Unida da Tanzânia'], (d) => `Dar-es-Salam, ${d < '1961-12-09' ? 'Território de Tanganica' : 'Tanganica'}`);
E['place-kenya-republic'] = away('place-kenya-republic', ['Nairobi, República do Quénia', 'Mombaça, República do Quénia'], () => 'Nairobi, Colónia do Quénia');
E['place-maharashtra'] = away('place-maharashtra', ['Poona, Estado de Maharashtra', 'Bombaim, Estado de Maharashtra', 'Ratnagiri, no Estado de Maharashtra'], (d) => `Poona${india(d)}`);
E['place-karnataka'] = away('place-karnataka', ['Belgão, Estado de Karnataka', 'Carvar, Karnataka', 'Bangalore, no Estado de Karnataka'], (d) => `Belgão${india(d)}`);
E['place-mumbai'] = { slot: 'abroad', apply(c, r, bad) { away('place-mumbai', [`Mumbai${india(c.date)}`], () => `Bombaim${india(c.date)}`).apply(c, r, bad); } };
E['place-maputo'] = away('place-maputo', ['Maputo, Moçambique', 'Maputo'], (d) => `Lourenço Marques, ${d < '1951-06-11' ? 'Colónia' : 'Província'} de Moçambique`);

// The price.
const priced = (kind, make, twin) => ({
  slot: 'price',
  apply(c, r, bad) {
    const part = c.part || r.int(1, 15), p = make(c, r, part);
    if (bad) { c.price = p; c.plantText(kind, p.mark || p.words); } else if (twin) twin(c, part);
  }
});
E['cur-escudo-early'] = priced('cur-escudo-early', (c) => W.money(c.worth, 0, 'escudo', c.moneyStyle));
E['cur-escudo-late'] = priced('cur-escudo-late', (c) => W.money(c.worth, 0, 'escudo', c.moneyStyle));
E['cur-paise-early'] = priced('cur-paise-early', (c, r) => W.money(c.worth, r.pick([25, 50, 75]), r.chance(0.5) ? 'naye' : 'paise', 0), (c, part) => { c.part = part; });
E['cur-rupia-late'] = priced('cur-rupia-late', (c, r, part) => W.money(c.worth, part, 'rupia', c.moneyStyle));
E['cur-rupee-sign'] = priced('cur-rupee-sign', (c, r) => {
  const f = `₹ ${dotted(c.worth)}${r.chance(0.5) ? ',00' : '/-'}`;
  return { words: `${number(c.worth, true)} rupias (${f})`, mark: f };
}, (c) => { c.price = { words: `${number(c.worth, true)} rupias (Rps. ${dotted(c.worth)})` }; });

// The name of the territory, beside the village.
const region = (kind, bad) => ({ slot: 'region', apply(c, r, isBad) { const x = r.pick(bad); c.region = isBad ? c.plantText(kind, x) : `deste ${W.realm(c.date)}`; } });
E['admin-union-territory'] = region('admin-union-territory', ['Território da União de Goa, Damão e Diu', 'do Território da União de Goa']);
E['admin-state-of-goa'] = region('admin-state-of-goa', ['Estado de Goa', 'do Estado de Goa']);
E['admin-province-early'] = region('admin-province-early', ['desta província ultramarina do Estado da Índia', 'província ultramarina da Índia']);
E['admin-north-south'] = { slot: 'region', apply(c, r, bad) { c.region = bad ? c.plantText('admin-north-south', `distrito de Goa ${/Salcete|Quepém/.test(c.comarca) ? 'Sul' : 'Norte'}`) : 'distrito de Goa'; } };
E['admin-dharbandora'] = {
  slot: 'region', place: () => ({ comarca: 'Quepém', concelho: 'Sanguém', village: 'Dharbandorá' }),
  apply(c, r, bad) { if (bad) { c.concelho = 'Dharbandora'; c.concelhoWord = 'taluka'; c.plantText('admin-dharbandora', 'taluka de Dharbandora'); } }
};
E['admin-tiswadi'] = {
  slot: 'region', place: () => ({ comarca: 'Ilhas', concelho: 'Ilhas de Goa' }),
  apply(c, r, bad) { if (bad) { c.concelho = 'Tiswadi'; c.concelhoWord = 'taluka'; c.plantText('admin-tiswadi', 'taluka de Tiswadi'); } }
};

// Extra clauses: licences, courts and laws.
const clause = (kind, slot, bad, good) => ({ slot, apply(c, r, isBad) { const wrong = bad(c, r), right = good(c, r); c.clauses.push(isBad ? c.plantText(kind, wrong) : right); } });
E['admin-panchayat'] = clause('admin-panchayat', 'licence', (c, r) => r.pick([`Que há licença do Village Panchayat de ${c.village}, sob o n.º ${r.int(4, 90)}.`, `Que as taxas ao Panchayat de ${c.village} se acham pagas.`]), (c, r) => `Que há licença da Câmara Municipal do concelho, sob o n.º ${r.int(4, 90)}.`);
E['admin-portuguese-late'] = clause('admin-portuguese-late', 'licence', (c) => `Que esta transmissão foi autorizada por despacho de Sua Excelência o Governador-Geral do Estado da Índia, de ${dateMixed(iso(parse(c.date)[0], parse(c.date)[1], 1))}.`, () => 'Que esta transmissão não carece de autorização especial.');
E['admin-mamlatdar'] = clause('admin-mamlatdar', 'licence', (c, r) => r.pick([`Que o prédio não tem ónus, conforme certidão do Mamlatdar de ${c.concelho}.`, 'Que a mutação será pedida ao Mamlatdar respectivo.']), () => 'Que o prédio não tem ónus, conforme certidão da administração do concelho.');
const judged = (court, r) => `Que o seu direito foi reconhecido por acórdão do ${court}, no processo n.º ${r.int(12, 480)}.`;
E['court-bombay-bench'] = clause('court-bombay-bench', 'court', (c, r) => judged(r.pick(['Tribunal Superior de Bombaim, secção de Panaji', 'Tribunal Superior de Bombaim em Goa']), r), (c, r) => judged(c.date < '1963-12-01' ? 'Tribunal da Relação de Goa' : 'Tribunal do Comissário Judicial', r));
E['court-commissioner'] = clause('court-commissioner', 'court', (c, r) => judged(r.pick(['Tribunal do Comissário Judicial', 'Tribunal do Comissário Judicial (Judicial Commissioner)']), r), (c, r) => judged('Tribunal da Relação de Goa', r));
const under = (law) => `Que esta escritura se rege pelo disposto ${law}.`;
const oldLaw = (c, r) => under(r.pick(['no Código Civil Português', 'no Código Civil de 1867', 'na lei civil em vigor']));
E['law-code-1966'] = clause('law-code-1966', 'law', (c, r) => under(r.pick(['no Código Civil de 1966', 'no Código Civil aprovado pelo Decreto-Lei n.º 47.344, de 25 de Novembro de 1966', 'no Código Civil de mil novecentos e sessenta e seis'])), oldLaw);
E['law-indian-acts'] = clause('law-indian-acts', 'law', (c, r) => r.pick([under('no Transfer of Property Act, 1882, em vigor neste território'), 'Que será registada nos termos do Indian Registration Act, 1908.', under('no Transfer of Property Act')]), oldLaw);
E['law-revenue-code'] = clause('law-revenue-code', 'law', (c, r) => under(r.pick(['no Land Revenue Code de 1968', 'no Goa, Daman and Diu Land Revenue Code, 1968'])), oldLaw);
E['law-comunidades-1961'] = clause('law-comunidades-1961', 'law', (c, r) => `Que o foro devido à Comunidade se acha pago, nos termos do Código das Comunidades, ${r.pick(['aprovado pelo Diploma Legislativo n.º 2070, de 15 de Abril de 1961', 'Diploma Legislativo n.º 2.070'])}.`, () => 'Que o foro devido à Comunidade se acha pago, nos termos do Código das Comunidades.');
E['law-tenancy-1964'] = clause('law-tenancy-1964', 'law', (c, r) => `Que não há rendeiro com direitos ao abrigo do ${r.pick(['Agricultural Tenancy Act, 1964', 'Goa, Daman and Diu Agricultural Tenancy Act'])}.`, () => 'Que não há rendeiro ou arrendatário com direitos sobre o prédio.');
const status = (kind, wrong, right, line) => ({ slot: 'married', apply(c, r, bad) { const x = r.pick(wrong); c.ids.push(line(bad ? c.plantText(kind, x) : right)); } });
E['law-concordat'] = status('law-concordat', ['nos termos da Concordata de 7 de Maio de 1940', 'canonicamente ao abrigo da Concordata'], 'canonicamente, segundo o costume do reino', (x) => `Os outorgantes que são casados declararam sê-lo ${x}.`);
E['law-majority-18'] = status('law-majority-18', ['maiores por terem completado dezoito anos'], 'maiores por terem completado vinte e um anos', (x) => `Os outorgantes declararam ser ${x}.`);

// Land records.
E['land-survey-form'] = {
  slot: 'record',
  apply(c, r, bad) {
    const n = `${r.int(12, 380)}/${r.int(1, 14)}`, x = r.pick([`inscrito no Form I & XIV sob o Survey n.º ${n}`, `com o Survey No. ${n} da aldeia`, `registado sob o Survey n.º ${n} no Form I e XIV`]);
    if (bad) { c.survey = n; c.land.matriz = c.plantText('land-survey-form', x); }
  }
};
E['land-chalta'] = {
  slot: 'record',
  apply(c, r, bad) { const x = r.pick([`com a Chalta n.º ${r.int(3, 210)} da P. T. Sheet n.º ${r.int(2, 160)}`, `correspondente à Chalta No. ${r.int(3, 210)}, P. T. Sheet No. ${r.int(2, 160)}`]); if (bad) c.land.matriz = c.plantText('land-chalta', x); }
};

// Codes and identity papers. The numbers are invented; the Aadhaar ones start with 1, which no real one does.
const PIN = { Salcete: '403601', Bardez: '403507', Ilhas: '403001', Bicholim: '403504', 'Quepém': '403705' };
E['id-pin'] = { slot: 'address', apply(c, r, bad) { c.street = c.street || 'Rua do Comércio'; const p = PIN[c.comarca], x = `${c.seat} ${r.chance(0.5) ? p : p.slice(0, 3) + ' ' + p.slice(3)}`; if (bad) c.postal = c.plantText('id-pin', x); } };
const card = (kind, make) => ({ slot: 'identity', apply(c, r, bad) { const wrong = make(r), right = `bilhete de identidade n.º ${dotted(r.int(1200, 98000))}`; c.ids.push(`Verifiquei a identidade de ${c.B.people[0].name} pelo ${bad ? c.plantText(kind, wrong) : right}, que me foi exibido.`); } });
const letter = (r) => r.pick('BCDFGHJKLMNPQRSTVWXZ'.split(''));
E['id-pan'] = card('id-pan', (r) => `cartão PAN n.º ZZ${letter(r)}P${letter(r)}${r.int(1000, 9999)}${letter(r)}`);
E['id-aadhaar'] = card('id-aadhaar', (r) => `cartão Aadhaar n.º 1${r.int(100, 999)} ${r.int(1000, 9999)} ${r.int(1000, 9999)}`);
E['id-citizen-card'] = card('id-citizen-card', (r) => `cartão de cidadão n.º ${r.int(10000000, 15999999)} ${r.int(0, 9)} Z${letter(r)}${r.int(0, 9)}`);

// Institutions and works.
E['inst-university'] = { slot: 'witness', apply(c, r, bad) { const x = r.pick(['professor da Universidade de Goa', 'licenciado pela Universidade de Goa']); c.witnessJob = bad ? c.plantText('inst-university', x) : 'professor do Liceu'; } };
const beside = (kind, place, bad, good) => ({ slot: 'boundary', place, apply(c, r, isBad) { const i = r.int(0, 3), x = r.pick(bad); c.land.bounds[i] = isBad ? c.plantText(kind, x) : good; } });
E['inst-airport'] = beside('inst-airport', () => ({ comarca: 'Salcete', concelho: 'Mormugão', village: 'Chicalim' }), ['o aeroporto de Dabolim', 'a vedação do aeroporto', 'a estrada do aeroporto de Dabolim'], 'o oiteiro da Comunidade de Dabolim');
E['inst-bridge'] = beside('inst-bridge', (r) => r.pick([{ comarca: 'Ilhas', concelho: 'Ilhas de Goa', village: 'Ribandar' }, { comarca: 'Bardez', concelho: 'Bardez', village: 'Socorro' }]), ['a estrada da ponte sobre o rio Mandovi', 'a estrada que vai à ponte nova sobre o rio Mandovi'], 'a estrada que vai ao cais do rio Mandovi');
E['inst-state-bank'] = { slot: 'payment', apply(c, r, bad) { c.pay = `por cheque do ${bad ? c.plantText('inst-state-bank', 'State Bank of India') : 'Banco Nacional Ultramarino'}`; } };

// Spelling of the 1990 agreement in a deed of the period.
const NEW = [['actos', 'atos'], ['acto', 'ato'], ['acção', 'ação'], ['directo', 'direto'], ['objecto', 'objeto'], ['Acto', 'Ato'], ['respectivo', 'respetivo'], ['respectiva', 'respetiva']];
E['spell-1990'] = {
  slot: 'spelling',
  apply(c, r, bad) {
    c.clauses.push('Que este acto não prejudica qualquer acção pendente.');
    if (!bad) return;
    c.respellWords = NEW.map((p) => p[1]);
    c.respell = (text) => {
      for (const [a, b] of NEW) text = text.replace(new RegExp(`(^|[^A-Za-zÀ-ÿ])${a}(?![A-Za-zÀ-ÿ])`, 'g'), `$1${b}`);
      return text.replace(new RegExp(`\\b(${MONTHS.join('|')})\\b`, 'g'), (m) => m.toLowerCase());
    };
  }
};

// Dates that cannot be true together.
const titled = (c, date) => { c.title.how = 'bought'; c.title.date = date; c.title.words = dateWords(date); };
E['chron-later-title'] = {
  slot: 'title',
  apply(c, r, bad) {
    const [y] = parse(c.date), k = r.int(1, 9), m = r.int(1, 12), year = y + (bad ? k : -k);
    titled(c, iso(year, m, r.int(1, 28)));
    if (bad) c.plantText('chron-later-title', c.title.words);
  }
};
E['chron-birth'] = {
  slot: 'birth',
  apply(c, r, bad) {
    const [y] = parse(c.date), m = r.int(1, 12), d = r.int(1, 28), late = y + r.int(1, 6), right = y - r.int(26, 58);
    c.birth = `nascid${c.B.people[0].sex === 'f' ? 'a' : 'o'} em ${dateMixed(iso(bad ? late : right, m, d))}`;
    if (bad) c.plantText('chron-birth', c.birth);
  }
};
E['chron-impossible-day'] = {
  slot: 'title',
  apply(c, r, bad) {
    const y = parse(c.date)[0] - r.int(2, 18), [day, month] = r.pick([[31, 6], [31, 9], [31, 4], [31, 11], [30, 2]]);
    titled(c, iso(y, month, 12));
    if (bad) { c.title.words = `${number(day)} de ${MONTHS[month - 1]} de ${number(y)}`; c.plantText('chron-impossible-day', c.title.words); }
  }
};

module.exports = { ERRORS: E };
