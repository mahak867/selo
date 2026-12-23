/*
 * Genuine deeds that look wrong and are not. Each trait says why it is fine, with sources from facts.js.
 * `exempt` lists the kinds whose telltale words may appear here for a good reason.
 */
'use strict';
const { number, dotted, dateWords, dateMixed, iso, daysIn } = require('./words.js');
const W = require('./world.js');

const H = {};
const some = (r, lo, hi) => { const y = r.int(lo, hi), m = r.int(1, 12); return iso(y, m, r.int(1, daysIn(y, m))); };
const bought = (c, date) => { c.title.how = 'bought'; c.title.date = date; c.title.words = dateWords(date); };

H['old-small-money'] = {
  years: ['1930-06-01', '1958-12-31'], src: ['rupia'], why: 'Rupias, tangas and réis were the money of Portuguese India until the end of 1958.',
  apply(c, r) { const t = r.int(1, 15), re = r.int(2, 59); c.price = { words: `${number(c.worth, true)} rupias, ${number(t, true)} tanga${t > 1 ? 's' : ''} e ${number(re)} réis`, figs: `Rps. ${dotted(c.worth)}-${t}-${re}` }; }
};
H['old-debt-converted'] = {
  years: ['1959-07-01', '1961-11-30'], act: 'quittance', src: ['escudo'], why: 'A debt made in rupias before 1959 was repaid in escudos at six for one.',
  apply(c, r) { const n = r.int(4, 60) * 25; c.debt = W.money(n, 0, 'rupia', 0); c.loanDate = some(r, 1952, 1958); c.price = { words: `${number(n * 6)} escudos, à razão de seis escudos por rupia`, figs: `${dotted(n * 6)}$00` }; }
};
H['first-escudos'] = { years: ['1959-01-02', '1959-05-31'], src: ['escudo'], why: 'The escudo was the unit of account from 1 January 1959, before its notes and coins arrived.', apply() {} };
H['last-escudos'] = { years: ['1962-01-02', '1962-05-12'], src: ['escudo', 'annexation'], why: 'Escudos stayed legal beside the rupee until 15 May 1962.', apply(c) { c.pay = 'em moeda ainda em curso neste território'; } };
H['portuguese-after-1961'] = {
  years: ['1962-06-01', '1970-12-31'], src: ['gazette62', 'rupee'], why: 'Notaries went on writing in Portuguese after 1961, with Indian money; the 1962 gazette shows the same mixture.',
  apply(c, r) { c.region = 'deste território de Goa, Damão e Diu'; c.price = W.money(c.worth, r.pick([25, 50, 75]), c.date < '1964-06-01' ? 'naye' : 'paise', 0); }
};
H['xerafins-title'] = {
  years: ['1930-06-01', '1961-06-30'], src: ['rupia'], why: 'The deed recites a nineteenth-century title in the money of that time.',
  apply(c, r) { bought(c, some(r, 1861, 1899)); c.titleNote = r.pick([`, pelo preço de ${number(r.int(2, 9) * 100)} xerafins`, `, pela quantia de ${number(r.int(20, 90))} mil réis, no tempo do Reino`]); }
};
H['nova-goa'] = {
  years: ['1930-06-01', '1948-12-31'], src: ['territory'], place: () => ({ comarca: 'Ilhas', concelho: 'Ilhas de Goa' }), why: 'Nova Goa and Pangim were two names for one city.',
  apply(c) { c.nova = true; c.clauses.push('Que para os efeitos deste acto escolhem domicílio no bairro das Fontainhas, em Pangim.'); }
};
H['old-spelling'] = {
  years: ['1930-06-01', '1945-12-31'], src: ['spelling'], why: 'Before the 1945 convention these circumflexes were correct.',
  apply(c) { c.oldSpelling = true; c.clauses.push('Que esta escritura faz fé em juízo e fora dele, sobre tudo o que nela se contém, e que toda a despesa é de quem adquire.'); }
};
H['british-india'] = { years: ['1930-06-01', '1947-07-31'], src: ['dominion'], why: 'Before August 1947 Karachi and Bombay were both in British India.', apply(c, r) { c.abroad = r.pick(['Karachi, Índia Inglesa', 'Bombaim, Índia Britânica', 'Quetta, Índia Inglesa']); } };
H['new-neighbours'] = { years: ['1947-09-01', '1952-12-31'], src: ['pakistan', 'dominion'], why: 'Pakistan and the Indian Union existed from August 1947.', apply(c, r) { c.abroad = r.pick(['Karachi, Paquistão', 'Karachi, Domínio do Paquistão', 'Bombaim, União Indiana']); } };
H['east-africa'] = { years: ['1930-06-01', '1961-11-30'], src: ['tanzania', 'kenya'], why: 'These were the territories where Goans worked, named as they were at the time.', apply(c, r) { c.abroad = r.pick(['Dar-es-Salam, Território de Tanganica', 'Nairobi, Colónia do Quénia', 'Zanzibar']); } };
H['mozambique'] = { years: ['1935-01-01', '1970-12-31'], src: ['revision', 'maputo'], why: 'Colony until 1951, province after it.', apply(c) { c.abroad = `Lourenço Marques, ${c.date < '1951-06-11' ? 'Colónia' : 'Província'} de Moçambique`; } };
H['lookalike-names'] = {
  years: ['1930-06-01', '1970-12-31'], src: ['mumbai'], why: 'Family and field names can contain a word that would be wrong as a place, coin or office.',
  apply(c, r) {
    const n = r.int(0, 2), whose = `${r.pick(['Vitoba', 'Ganexa', 'Rama'])} ${r.pick(['Naraina', 'Sitarama'])} Mumbaicar`;
    if (n === 0) { c.land.bounds[0] = `o prédio de ${whose}`; c.named.push(whose); } else c.land.name = n === 1 ? 'Escudeiro' : 'Panchaitichem Bhat';
  }
};
H['older-place'] = {
  years: ['1930-06-01', '1970-12-31'], src: ['dharbandora', 'dabolim'], why: 'The village is far older than the taluka or the airport that took its name.',
  place: (r) => r.pick([{ comarca: 'Quepém', concelho: 'Sanguém', village: 'Dharbandorá' }, { comarca: 'Salcete', concelho: 'Mormugão', village: 'Dabolim' }]), apply() {}
};
H['code-like-number'] = {
  years: ['1930-06-01', '1970-12-31'], src: ['pin'], exempt: ['id-pin'], why: 'A receipt number of six digits is not a postal code.',
  apply(c, r) { c.clauses.push(`Que a contribuição se acha paga, como consta do conhecimento n.º 403${r.int(100, 799)} da Repartição de Fazenda.`); if (r.chance(0.5)) c.land.matriz = `inscrito na matriz predial sob o n.º ${r.int(20, 400)}/${r.int(1, 9)}`; }
};
H['emancipated'] = {
  years: ['1930-06-01', '1970-12-31'], src: ['noronha', 'majority'], why: 'Majority came later, but a person of eighteen could be emancipated and act alone.',
  apply(c, r) { const n = W.person(r, c.faith, 'f').name; c.named.push(n); c.clauses.push(`Que intervém também ${n}, de dezoito anos, emancipada por alvará, que nada tem a opor.`); }
};
H['later-note'] = {
  years: ['1940-01-01', '1957-12-31'], src: ['escudo', 'gazette62'], exempt: ['cur-escudo-early', 'cur-paise-early', 'law-code-1966'], why: 'Notaries added dated notes at the foot of a deed years later, in the money of the later day.',
  apply(c, r) {
    const d = some(r, 1960, 1969), k = W.era(d), n = r.int(2, 9), paid = k === 'escudo' ? W.money(n, 0, 'escudo', 0) : W.money(n, 50, d < '1964-06-01' ? 'naye' : 'paise', 0);
    c.foot.push({ align: 'j', text: () => `Averbamento n.º 1. Em ${dateMixed(d)} foi averbado o pagamento do selo em falta, na importância de ${paid.words}. O Ajudante, ${c.clerk}.` });
  }
};
H['certified-copy'] = {
  years: ['1932-01-01', '1960-06-30'], src: ['gazette62'], exempt: ['law-code-1966'], why: 'A certified copy typed in the 1960s carries its own later date and the later name of the territory.',
  apply(c, r) {
    const d = some(r, 1962, 1970);
    c.head = [{ align: 'c', text: () => 'CERTIDÃO' }, { align: 'j', text: (x, fol) => `${x.clerk}, ajudante do Cartório Notarial da comarca ${/^Ilhas/.test(x.comarca) ? 'das' : 'de'} ${x.comarca}, Goa, Damão e Diu: Certifico que no livro de notas n.º ${x.livro}, a fls. ${fol}, se acha lavrada a escritura do teor seguinte:` }];
    c.foot.push({ align: 'j', text: () => `Está conforme ao original. ${c.seat}, ${dateMixed(d)}. O Ajudante, ${c.clerk}.` });
  }
};
H['then-state-of-india'] = { years: ['1962-06-01', '1970-12-31'], src: ['annexation'], why: 'A deed of the 1960s may name the former administration when it recites an older act.', apply(c, r) { bought(c, some(r, 1938, 1958)); c.titleNote = ', no tempo do então Estado da Índia'; } };
H['portuguese-law-after-1961'] = {
  years: ['1962-06-01', '1970-12-31'], src: ['noronha', 'comunidades'], why: 'Portuguese civil law stayed in force after 1961 until each Indian Act replaced it.',
  apply(c, r) { c.clauses.push(r.pick(['Que esta escritura se rege pelo Código Civil Português, ainda em vigor neste território.', 'Que se observa o Código das Comunidades, aprovado pelo Diploma Legislativo n.º 2070, de 15 de Abril de 1961.'])); }
};
H['cadastral-plot'] = {
  years: ['1935-01-01', '1968-12-31'], act: 'lease', src: ['gazette66'], why: 'Plots of public and village land had surveyed plan numbers before the survey of the 1970s; the 1966 gazette lists one.',
  apply(c, r) { const n = String(r.int(12, 480)); c.survey = n; c.land.matriz = r.pick([`demarcado na planta cadastral sob o n.º ${n}`, `com o número cadastral ${n} da planta respectiva`]); }
};
H['state-bank-after-1961'] = { years: ['1963-01-01', '1970-12-31'], src: ['gazette66', 'extended'], why: 'The State Bank of India worked in Goa in the 1960s; the 1966 gazette names it.', apply(c) { c.pay = 'por cheque do State Bank of India'; } };

module.exports = { HARD: H };
