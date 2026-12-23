/*
 * Development set: seeded synthetic Portuguese deeds, genuine and forged, with the right answers.
 * Used to tune reading and rules. Reported numbers must come from the held-out set, never from here.
 * Every name and number is invented.
 */
'use strict';

function random(seed) {
  let s = (seed * 48271 + 11) % 2147483647;
  const next = () => (s = (s * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 5; i++) next();
  return { next, int: (a, b) => a + Math.floor(next() * (b - a + 1)), pick: (list) => list[Math.floor(next() * list.length)], chance: (p) => next() < p };
}

const ONES = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'catorze', 'quinze', 'dezasseis', 'dezassete', 'dezoito', 'dezanove'];
const TENS = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
const HUNDREDS = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
function words(n) {
  if (n >= 1000) {
    const t = Math.floor(n / 1000), r = n % 1000;
    return (t === 1 ? 'mil' : words(t) + ' mil') + (r ? (r < 100 || r % 100 === 0 ? ' e ' : ' ') + words(r) : '');
  }
  if (n === 100) return 'cem';
  if (n > 100) return HUNDREDS[Math.floor(n / 100)] + (n % 100 ? ' e ' + words(n % 100) : '');
  if (n >= 20) return TENS[Math.floor(n / 10)] + (n % 10 ? ' e ' + ONES[n % 10] : '');
  return ONES[n];
}

const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const FIRST = ['Francisco', 'Caetano', 'Rosa', 'Maria', 'João', 'José', 'António', 'Pedro', 'Ana', 'Luís', 'Joaquim', 'Conceição', 'Sebastião', 'Agostinho', 'Inácio', 'Filomena'];
const LAST = ['Menezes', 'Pereira', 'Gomes', 'Fernandes', 'Rodrigues', 'Colaço', 'Naik', 'Kamat', 'Dias', 'Lobo', 'Barreto', 'Costa', 'Mascarenhas', 'Quadros', 'Bragança', 'Furtado'];
const OFFICES = ['das Ilhas', 'de Salcete', 'de Bardez', 'de Mormugão'];
const VILLAGES = ['Benaulim', 'Colva', 'Assagão', 'Taleigão', 'Curtorim', 'Aldona', 'Saligão', 'Chinchinim'];
const group = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');

// What can be wrong with a forged deed, and the finding it should raise. null means no period rule can see it.
const FORGERIES = {
  forms: { from: 1930, to: 1968, find: 'forms', add: (d) => { d.record = 'inscrito sob o número ' + d.survey + ' nos Formulários I e XIV'; } },
  panaji: { from: 1930, to: 1960, find: 'place', add: (d) => { d.city = 'na cidade de Panaji'; } },
  rupias: { from: 1959, to: 1960, find: 'currency', add: (d) => { d.money = 'rupias'; } },
  escudos: { from: 1930, to: 1958, find: 'currency', add: (d) => { d.money = 'escudos'; } },
  pin: { from: 1930, to: 1970, find: 'pin', add: (d) => { d.extra = 'O comprador reside em ' + d.village + ', Goa 403 ' + d.r.int(101, 806) + '.'; } },
  state: { from: 1930, to: 1960, find: 'indianState', add: (d) => { d.extra = 'Foi paga a taxa devida ao Governo de Goa, Damão e Diu.'; } },
  decree: { from: 1945, to: 1958, find: 'decree', add: (d) => { d.extra = 'Nos termos do Decreto n.º 42.565.'; } },
  careful: { from: 1930, to: 1960, find: null, add: () => {} }
};

// Genuine deeds with details that look odd but are not.
const ODDITIES = {
  plain: () => {},
  bigArea: (d) => { d.extra = 'O prédio confronta com terreno de 403 100 metros quadrados.'; },
  lisbon: (d) => { d.extra = 'O vendedor tem a receber em Lisboa mil escudos de outra dívida.'; },
  otherForm: (d) => { d.extra = 'Foi apresentado o Formulário X da repartição.'; }
};

function deed(seed) {
  const r = random(seed), forged = r.chance(0.5);
  const kind = r.pick(Object.keys(forged ? FORGERIES : ODDITIES));
  const span = forged ? FORGERIES[kind] : { from: 1930, to: 1960 };
  const year = r.int(span.from, span.to), month = r.int(1, 12), day = r.int(1, 28);
  const name = () => [r.pick(FIRST), r.chance(0.4) ? r.pick(FIRST) : null, r.pick(LAST)].filter(Boolean).join(' ');
  const seller = name();
  let buyer = name();
  while (buyer === seller) buyer = name();
  const area = r.int(3, 90) * 50, price = r.int(5, 90) * 100;
  const d = {
    r, office: r.pick(OFFICES), livro: r.int(3, 240), folio: r.int(1, 98), village: r.pick(VILLAGES), survey: r.int(1, 320) + '/' + r.int(1, 9), extra: '',
    city: year < 1947 ? 'na cidade de Nova Goa' : r.pick(['na cidade de Pangim', 'na vila de Margão', 'na vila de Mapuçá']),
    money: year >= 1959 && year <= 1961 ? 'escudos' : 'rupias'
  };
  d.record = 'inscrito sob o número ' + d.survey;
  (forged ? FORGERIES[kind].add : ODDITIES[kind])(d);
  const text = 'Escritura de compra e venda. Cartório Notarial ' + d.office + ', Livro ' + d.livro + ', folha ' + d.folio + '. ' +
    (day === 1 ? 'Ao primeiro dia' : 'Aos ' + words(day) + ' dias') + ' do mês de ' + MONTHS[month - 1] + ' de ' + words(year) + ', ' + d.city + ', perante mim notário, compareceram: ' +
    'como vendedor, ' + seller + ', ' + r.pick(['viúvo', 'casado', 'solteiro']) + ', proprietário, morador em ' + d.village + '; e como comprador, ' + buyer + ', ' + r.pick(['negociante', 'lavrador', 'empregado']) + ', morador em ' + r.pick(VILLAGES) + '. ' +
    'Pelo vendedor foi dito que é senhor do prédio sito em ' + d.village + ', com a área de ' + words(area) + ' metros quadrados (' + group(area) + ' m²), ' + d.record + ', e que o vende ao comprador pelo preço de ' + group(price) + ' ' + d.money + ', que declara ter recebido. ' +
    (d.extra ? d.extra + ' ' : '') + 'Assinaram vendedor, comprador e testemunhas.';
  return {
    seed, forged, kind, expect: forged ? FORGERIES[kind].find : null, text,
    truth: { office: ('cartorio notarial ' + d.office).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), livro: d.livro, folio: d.folio, date: [year, String(month).padStart(2, '0'), String(day).padStart(2, '0')].join('-'), survey: d.survey, area, people: [seller, buyer] },
    look: { font: r.pick(['"Courier New"', '"Courier New"', '"Times New Roman"', 'Georgia', '"Book Antiqua"']), size: r.int(24, 30), rot: +(r.next() * 4 - 2).toFixed(2), blur: +(r.next() * 1.1).toFixed(2), noise: +(r.next() * 0.22).toFixed(3), ink: r.pick(['#1c1a17', '#3b342b', '#5d5141', '#2a2f45']), paper: r.pick(['#fbf7ec', '#eadfc4', '#d9c79f', '#e6e2d8']) }
  };
}

module.exports = { deed, words, random, FORGERIES, ODDITIES };
