'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { number, fields, vote } = require('../read/extract.js');
const data = require('../data.js');
const Selo = require('../engine.js');
const ctx = Selo.context(data);

const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const asWords = (t, confidence = 95) => t.split(/\s+/).map((text, i) => ({ text, confidence, box: [i, 0, i + 1, 1] }));

test('Portuguese number words become numbers', () => {
  assert.equal(number('mil novecentos e sessenta'), 1960);
  assert.equal(number('mil novecentos e cinquenta e cinco'), 1955);
  assert.equal(number('vinte e um'), 21);
  assert.equal(number('mil novecentos e sessanta'), null, 'a misread word is not guessed');
});

test('every demo deed yields the fields that used to be typed in by hand', () => {
  for (const d of Object.values(data.deeds)) {
    const f = fields(asWords(d.original));
    assert.equal(f.livro.value, d.livro, d.id);
    assert.equal(f.folio.value, d.folio, d.id);
    assert.equal(f.date.value, d.date, d.id);
    assert.equal(f.survey.value, d.surveyOriginal, d.id);
    assert.equal(f.office.value, d.office.toLowerCase(), d.id);
    assert.deepEqual(f.people.map((p) => plain(p.value)).sort(), [...d.signers].sort(), d.id);
  }
});

test('a field is sure only when readings agree, few disagree and the words are clear', () => {
  const say = (livro, confidence) => fields(asWords('Livro ' + livro + ', folha 33.', confidence));
  const sure = (...readings) => vote(readings).livro.sure;
  assert.equal(sure(say(77), say(77), say(77), say(77)), true);
  assert.equal(sure(say(77), say(77), say(771), say('Tl')), true, 'one odd reading is outvoted');
  assert.equal(sure(say(771), say(77), say(77), say(77)), false, 'the clearest reading can be the wrong one');
  assert.equal(sure(say(77), say(77), say(771), say(71)), false, 'two disagree');
  assert.equal(sure(say(77), say('Tl'), say('Tl'), say('Tl')), false, 'nobody agrees');
  assert.equal(sure(say(77, 30), say(77, 40)), false, 'too faint');
  assert.equal(vote([say(771), say(77)]).folio.sure, true);
});

test('impossible dates are refused', () => {
  assert.equal(fields(asWords('Aos trinta e um dias do mês de Fevereiro de mil novecentos e sessenta, na cidade')).date.value, null);
});

test('an unread date never turns into a clean result, and a person can supply it', () => {
  const one = fields(asWords('Cartório Notarial de Salcete, Livro 41, folha 12. compareceram Pedro Gomes e João Gomes. na cidade de Panaji'));
  const read = { ...vote([one, one]), others: [one.text] };
  assert.equal(Selo.checkScan(read, ctx).verdict, 'Unread');
  const fixed = Selo.checkScan(read, ctx, { date: '1955-06-21' });
  assert.deepEqual(fixed.findings.map((f) => f.id), ['place']);
});

test('a problem only one reading shows is listed as unread, not as a finding', () => {
  const line = 'Aos vinte e um dias do mês de Junho de mil novecentos e cinquenta e cinco, na cidade de ';
  const a = fields(asWords(line + 'Panaji.')), b = fields(asWords(line + 'Pangim.'));
  const r = Selo.checkScan({ ...vote([a, b]), others: [b.text] }, ctx);
  assert.equal(r.findings.length, 0);
  assert.equal(r.unread.length, 1);
  assert.equal(r.verdict, 'Unread');
});

test('a page from a book the demo does not hold is not called missing', () => {
  const one = fields(asWords('Cartório Notarial de Salcete, Livro 99, folha 12. Aos vinte e um dias do mês de Junho de mil novecentos e cinquenta e cinco, na vila'));
  const r = Selo.checkScan({ ...vote([one, one]), others: [one.text] }, ctx);
  assert.equal(r.findings.length, 0);
  assert.ok(r.skipped.some((s) => /does not hold/.test(s.why) && !s.blocks));
});

// ---------- Cases found by an outside review of the scan reader ----------
// Four identical, clear readings of a page, unless `others` says what the other readings saw.
function page(text, others) {
  const all = [text, ...(others || [text, text, text])].map((t) => fields(asWords(t)));
  return { ...vote(all), others: all.slice(1).map((f) => f.body) };
}
const PARTIES = 'compareceram como vendedor Pedro Gomes, casado, proprietário, e como comprador João Gomes, solteiro, lavrador. ';
const REST = 'Pelo vendedor foi dito que é senhor do prédio sito em Colva, com a área de oitocentos metros quadrados (800 m²), número 45/7, e que o vende pelo preço de duas mil rupias, que declara ter recebido. Assinaram vendedor, comprador e testemunhas.';
const OPEN = 'Cartório Notarial de Salcete, Livro 41, folha 12. Aos vinte e um dias do mês de Junho de mil novecentos e cinquenta e cinco, na vila de Margão, ';
const GENUINE = OPEN + PARTIES + REST;
const check = (text, others, confirmed) => Selo.checkScan(page(text, others), ctx, confirmed);
const ids = (c) => c.findings.map((f) => f.id + ':' + f.severity);

test('the plain genuine page comes back clean, so the cases below mean something', () => {
  const c = check(GENUINE);
  assert.equal(c.verdict, 'Proceed');
  assert.deepEqual([c.findings, c.unread, c.skipped], [[], [], []]);
});

const INNOCENT = {
  'parties in capitals with addresses': GENUINE.replace('Pedro Gomes, casado', 'PEDRO GOMES, da Rua Direita').replace('João Gomes, solteiro', 'JOÃO GOMES, de Nova Goa'),
  'parties in capitals and two witnesses': GENUINE.replace('Pedro Gomes', 'PEDRO GOMES').replace('João Gomes', 'JOÃO GOMES').replace('lavrador. ', 'lavrador, e as testemunhas Rui Colaço e Luís Dias. '),
  'fuller names than the index': GENUINE.replace('Pedro Gomes', 'Pedro António Gomes').replace('João Gomes', 'João Caetano Gomes'),
  'its own date written another way, and an older deed recited': GENUINE.replace('Aos vinte e um dias do mês de Junho', 'No dia vinte e um de Junho').replace('Assinaram', 'Houve-o por escritura lavrada aos dez dias do mês de Maio de mil novecentos e trinta. Assinaram'),
  'a comma inside the year': GENUINE.replace('mil novecentos e cinquenta', 'mil novecentos, cinquenta'),
  'another deed cited by book and folio': GENUINE.replace('Assinaram', 'Houve-o por escritura do Livro 77, folha 33. Assinaram'),
  'a father named like someone on record as dead': GENUINE.replace('Pedro Gomes, casado', 'Pedro Gomes, filho de Francisco Xavier Menezes')
};
for (const [name, text] of Object.entries(INNOCENT)) test('a genuine deed is not flagged for ' + name, () => {
  const c = check(text);
  assert.deepEqual(ids(c).filter((x) => !/:low$/.test(x)), []);
  assert.ok(['Proceed', 'Unread'].includes(c.verdict));
});

test('words that a later stamp could carry never hold a scanned deed', () => {
  for (const stamp of ['Certified true copy. Government of Goa, Daman and Diu.', 'PIN 403001', 'Form I & XIV attached', 'ULPIN', 'Decreto n.º 42.565']) {
    const c = check(GENUINE + ' ' + stamp);
    assert.equal(c.verdict, 'Review', stamp);
    assert.match(c.findings[0].explanation, /stamp or note added later/);
  }
  assert.equal(check(GENUINE.replace('45/7', '45/7 nos Formulários I e XIV')).verdict, 'Hold', 'the same words inside a Portuguese sentence still do');
});

test('one odd sign against the archive index asks for a look; two together hold', () => {
  const buyer = GENUINE.replace('João Gomes', 'Rui Colaço'), date = GENUINE.replace('Junho', 'Agosto');
  assert.deepEqual(ids(check(buyer)), ['index:medium']);
  assert.match(check(buyer).findings[0].explanation, /names Joao Gomes\. The page names Rui Colaço instead/);
  assert.deepEqual(ids(check(date)), ['index:medium']);
  assert.deepEqual(ids(check(buyer.replace('Junho', 'Agosto'))), ['index:high']);
});

test('a name the readings garble is unread, not missing', () => {
  const c = check(GENUINE.replace('João Gomes', 'Jcqo Gnmcs'));
  assert.deepEqual(ids(c), []);
  assert.equal(c.verdict, 'Unread');
});

test('two readings must show the same words, not just the same kind of problem', () => {
  const c = check(GENUINE + ' pin 403 100', [GENUINE + ' Goa 403 100', GENUINE, GENUINE]);
  assert.deepEqual(ids(c), []);
  assert.equal(c.unread.length, 1);
  assert.equal(c.verdict, 'Unread');
});

test('the numeral I read as a bar is still Form I', () => {
  assert.equal(check(GENUINE.replace('45/7', '45/7 nos Formulários | e XIV')).verdict, 'Hold');
  const lost = check(GENUINE.replace('45/7', '45/7 nos Formulários Te XN'));
  assert.equal(lost.verdict, 'Unread');
  assert.match(lost.unread[0].title, /number was not readable/);
  assert.equal(check(GENUINE.replace('45/7', '45/7 no Formulário X')).verdict, 'Proceed', 'other forms existed');
});

test('a page that is mostly unread is never called clean', () => {
  const c = check(OPEN);
  assert.equal(c.verdict, 'Unread');
  assert.deepEqual(c.skipped.filter((s) => s.blocks).map((s) => s.check), ['Names', 'The whole page', 'Archive index']);
  const names = check(GENUINE.replace('Pedro Gomes', 'P#dr').replace('João Gomes', 'J#').replace('Livro 41', 'Livro 99'));
  assert.equal(names.verdict, 'Unread');
  const faint = page(GENUINE);
  faint.spans.forEach((s, i) => { if (i % 2) s.confidence = 20; });
  assert.equal(Selo.checkScan(faint, ctx).verdict, 'Unread');
});

test('a page that shows only part of its book and folio is not called clean', () => {
  const c = check(GENUINE.replace('Livro 41, ', ''));
  assert.deepEqual([c.verdict, c.skipped.map((s) => s.why)], ['Unread', ['the office, book or folio was not read clearly']]);
  const none = check(GENUINE.replace('Livro 41, folha 12. ', ''));
  assert.deepEqual([none.verdict, none.skipped.map((s) => s.why)], ['Proceed', ['no book or folio was found on the page']]);
});

test('a weak finding beside something unread is not a clean result', () => {
  const low = GENUINE.replace('na vila de Margão', 'na cidade de Nova Goa'), also = low + ' nos Formulários I e XIV';
  const c = check(low, [also, also, low]);
  assert.deepEqual(ids(c), ['place:low']);
  assert.equal(c.verdict, 'Unread');
});

test('one faint word in a clear phrase counts only when two other readings agree', () => {
  const run = (others, faint) => {
    const p = page(GENUINE.replace('45/7', '45/7 nos Formulários 1 e XIV'));
    p.spans.filter((s) => faint.includes(p.text.slice(s.start, s.end)) && s.start >= p.text.indexOf('Formul')).forEach((s) => { s.confidence = 40; });
    const say = (yes) => yes ? p.text : p.text.replace('Formulários 1 e XIV', 'Formulários');
    p.others = others.map(say);
    const c = Selo.checkScan(p, ctx);
    return [c.findings.some((f) => f.id === 'forms'), c.unread.length];
  };
  assert.deepEqual(run([true, true, false], ['1']), [true, 0]);
  assert.deepEqual(run([true, false, false], ['1']), [false, 1], 'one other reading is not enough');
  assert.deepEqual(run([true, true, true], ['1', 'Formulários']), [false, 1], 'two faint words are too many');
});

test('faint words are never evidence', () => {
  const p = page(GENUINE + ' na cidade de Panaji');
  assert.equal(Selo.checkScan(p, ctx).verdict, 'Review');
  p.spans[p.spans.length - 1].confidence = 49;
  const c = Selo.checkScan(p, ctx);
  assert.deepEqual([c.findings.length, c.unread.length, c.verdict], [0, 1, 'Unread']);
});

test('a word split at the end of a line is read whole', () => {
  assert.deepEqual(ids(check(GENUINE + ' na cidade de Pana- ji')), ['place:medium']);
  const f = fields(asWords('nos Formu- lários I e XIV'));
  assert.equal(f.text, 'nos Formulários I e XIV');
  assert.deepEqual(f.spans.slice(1, 3).map((s) => f.text.slice(s.start, s.end)), ['Formu', 'lários']);
});

test('the dead are matched to those who sign, not to their relatives or namesakes', () => {
  const as = (who) => ids(check(GENUINE.replace('Livro 41', 'Livro 99').replace('Pedro Gomes', who)));
  assert.deepEqual(as('Francisco Xavier Menezes'), ['civil:medium']);
  assert.deepEqual(as('Ana Gomes, viúva de Francisco Xavier Menezes'), []);
  assert.deepEqual(as('Francisca Xavier Menezes'), []);
});

test('folio before book is marked in one piece', () => {
  const c = check(GENUINE.replace('Livro 41, folha 12', 'folha 33 do Livro 77').replace('de Salcete', 'das Ilhas'));
  const f = c.findings.find((x) => x.id === 'ledger');
  assert.equal(f.evidence[0].quote, 'folha 33 do Livro 77');
  assert.ok(f.evidence[0].boxes.length);
});

test('a value a person enters by hand is used, and says so', () => {
  const none = GENUINE.replace('Livro 41, folha 12. ', '').replace('de Salcete', 'das Ilhas');
  const c = check(none, null, { livro: 77, folio: 33 });
  assert.match(c.findings.find((x) => x.id === 'ledger').evidence[0].quote, /entered by hand/);
});

// Openings a notary could have used. Written from the notarial rules, not from the benchmark.
const WORDINGS = [
  ['No dia vinte e um de Junho de mil novecentos e cinquenta e cinco, no Cartório Notarial da Comarca de Salcete, perante mim, o notário, ', { office: 'cartorio notarial de salcete' }],
  ['Aos vinte e um dias do mês de Junho do ano de mil novecentos e cinquenta e cinco, nesta vila de Margão, ', {}],
  ['Saibam quantos esta escritura virem que, no ano do Nascimento de Nosso Senhor Jesus Cristo de mil novecentos e cinquenta e cinco, aos vinte e um dias do mês de Junho, ', {}],
  ['Certifico que a folhas trinta e três, verso, do livro de notas número setenta e sete se acha a escritura do teor seguinte: Em vinte e um de Junho de mil novecentos e cinquenta e cinco, ', { livro: 77, folio: 33 }],
  ['Livro de notas para escrituras diversas n.º 77-B, fls. 33 v. Aos 21 de Junho de 1955, ', { livro: '77-B', folio: 33 }]
];
test('dates, books, folios and offices are read in many wordings', () => {
  for (const [open, want] of WORDINGS) {
    const p = page(open + PARTIES + REST);
    for (const [k, v] of Object.entries({ date: '1955-06-21', ...want })) assert.deepEqual([p[k].value, p[k].sure], [v, true], open + k);
    assert.deepEqual(p.people.map((x) => x.value), ['Pedro Gomes', 'João Gomes'], open);
  }
});

test('a date with a missing or misread part is not guessed', () => {
  for (const year of ['mil novecentos', 'mil novecentos e', 'mil novecentos e cinquenta e s###', 'mil novecentos e ###enta', 'mil novecentos e trinta P— AA']) {
    const p = page(OPEN.replace('mil novecentos e cinquenta e cinco', year) + PARTIES + REST);
    assert.ok(!p.date.sure, year);
  }
});

test('when a deed cites another before the parties appear, a person must say which is its own', () => {
  const p = page('Livro 41, folha 12. Averbado no Livro 77, folha 33. ' + OPEN.slice(OPEN.indexOf('Aos')) + PARTIES + REST);
  assert.deepEqual([p.livro.sure, p.folio.sure, p.date.sure], [false, false, true]);
});

// ---------- Wider rules ----------
const FORMS = {
  'a notary deed': (y, x) => `Livro de notas n.º 31, folhas 44. Aos doze dias do mês de Março de mil novecentos e ${y[1]}, nesta cidade de Goa, no Cartório Notarial da Comarca de Ilhas, perante mim, Aleixo da Costa, notário, compareceram Caetano Vicente Fernandes, casado, e Maria Esperança de Sousa, viúva. E pelo primeiro foi dito que vende à segunda o prédio denominado Oitona, sito em Chorão. ${x} Assim o disseram e outorgaram, do que dou fé.`,
  'a private contract': (y, x) => `CONTRATO PARTICULAR. Entre Joaquim Piedade Lobo, casado, proprietário, como senhorio, e Inácio Rodrigues, solteiro, lavrador, como arrendatário, é celebrado o presente contrato. ${x} Margão, 12 de Março de ${y[0]}. Joaquim Piedade Lobo. Inácio Rodrigues.`,
  'a certified copy': (y, x) => `Certifico que a folhas 18 do livro de notas n.º 212 deste cartório se acha exarada uma escritura do teor seguinte: No dia doze de Março de mil novecentos e ${y[1]}, no Cartório Notarial de Salcete, compareceram Lourenço Mascarenhas e Pedro Paulo Viegas, ambos casados. ${x} Está conforme o original. Margão, 4 de Maio de 1974. O Notário.`
};
const Y53 = [1953, 'cinquenta e três'], Y67 = [1967, 'sessenta e sete'], Y60 = [1960, 'sessenta'];
const NORMAL = [
  [Y53, 'O prédio foi havido por escritura de 3 de Abril de 1931, a folhas 7 do livro 12.'],
  [Y53, 'O pagamento será feito em prestações, vencendo-se a última em 31 de Dezembro de 1958.'],
  [Y53, 'O filho menor, nascido em 4 de Junho de 1945, é representado por sua mãe.'],
  [Y53, 'O segundo outorgante possui prédios em Bombaim com Survey No. 41, Hissa No. 3.'],
  [Y53, 'Os prédios somam 1.965 metros quadrados e valem 1972 rupias.'],
  [Y53, 'Atravessa o rio Maputo a propriedade que possui em Lourenço Marques.'],
  [Y53, 'Averbamento: por escritura de 6 de Maio de 1971 o prédio foi vendido a Rama Naik, Survey No. 12/3, Panaji.'],
  [Y60, 'O preço de doze mil escudos foi pago neste acto; o prédio custara em 1940 a quantia de novecentas rupias.'],
  [Y67, 'O prédio foi adquirido por alvará do Governador-Geral do Estado da Índia de 1948.']
];
const WRONG = [
  [Y53, 'O prédio confronta com a sede do Village Panchayat.', 'early-a-village-panchayat'],
  [Y53, 'O prédio foi havido por escritura de 3 de Abril de 1961.', 'later'],
  [Y53, 'Conforme o censo de 1960.', 'later'],
  [Y53, 'A posse foi dada em 31 de Abril de 1952.', 'calendar'],
  [Y53, 'O outorgante nasceu em 4 de Junho de 1955.', 'birth'],
  [Y53, 'O cheque foi sacado sobre o State Bank of India.', 'early-the-State-Bank-of-India'.toLowerCase()],
  [Y53, 'O prédio tem o Survey No. 45/7 da aldeia.', 'early-an-indian-survey-number-or-record-of-rights'],
  [Y67, 'A venda foi autorizada pelo Governador-Geral do Estado da Índia, por despacho de 1 de Setembro de 1966.', 'governor']
];
for (const [form, write] of Object.entries(FORMS)) test('period and date rules work in ' + form, () => {
  for (const [y, x] of NORMAL) {
    const c = check(write(y, x));
    assert.deepEqual(ids(c).filter((i) => !/:low$/.test(i)), [], x);
  }
  for (const [y, x, want] of WRONG) {
    const c = check(write(y, x));
    assert.equal(c.verdict, 'Review', x);
    assert.ok(c.findings.some((f) => f.id === want), x + ' -> ' + ids(c));
  }
});

test('a later note is left out and the officer is told', () => {
  const c = check(FORMS['a notary deed'](Y53, 'Averbamento: por escritura de 6 de Maio de 1971 o prédio foi vendido a Rama Naik, Survey No. 12/3, Panaji.'));
  assert.ok(c.skipped.some((s) => s.check === 'Later notes' && /1971-05-06/.test(s.why)));
});

test('newer things that a paper of 1953 cannot name', () => {
  const list = {
    'O outorgante trabalha nos Emirados Árabes Unidos.': 'the United Arab Emirates', 'O prédio fica no distrito do Sul de Goa.': 'the State of Goa',
    'Situado no concelho de Dharbandora.': 'Dharbandora', 'Conforme decisão da bancada de Goa do High Court.': 'High Court bench', 'Segundo o Plano Regional de Goa.': 'Regional Plan',
    'Está dentro da Coastal Regulation Zone.': 'Coastal Regulation', 'Nos termos do Código Civil de 1966.': '1966 Civil Code', 'Exibiu o seu cartão de eleitor.': 'voter card',
    'Titular de um cartão OCI.': 'Overseas Citizenship', 'O preço foi pago em notas de quinhentas rupias do Reserve Bank.': '500-rupee', 'Confronta com a aerogare de Dabolim.': 'Dabolim airport',
    'Confronta com a linha férrea do Konkan.': 'Konkan Railway', 'Confronta com a capela de São José Vaz.': 'Joseph Vaz', 'As coordenadas GPS constam da planta.': 'GPS', 'Residente em Bombaim, código postal 400 050.': 'PIN code'
  };
  for (const [x, want] of Object.entries(list)) {
    const c = check(FORMS['a notary deed'](Y53, x));
    assert.ok(c.findings.some((f) => (f.title + f.explanation).includes(want)), x + ' -> ' + c.findings.map((f) => f.title));
  }
  for (const x of ['Confronta com a capela de São José.', 'Pagou quinhentas rupias em notas do Banco Nacional Ultramarino.', 'Nos termos do Código Civil Português de 1867.', 'Confronta com o caminho de ferro de Mormugão.', 'Residente na costa do Concão.'])
    assert.deepEqual(ids(check(FORMS['a notary deed'](Y53, x))).filter((i) => !/:low$/.test(i)), [], x);
});

test('a page whose day is unread is still checked against the years it can belong to', () => {
  const say = (x, year) => FORMS['a notary deed']([0, year], x).replace('Aos doze dias', 'Aos dqze dias');
  const late = check(say('O prédio confronta com a Universidade de Goa.', 'cinquenta'));
  assert.equal(late.verdict, 'Review');
  assert.match(late.findings[0].explanation, /exact date was not read clearly, but it is no later than 1950-12-31/);
  assert.equal(check(say('Exibiu o seu bilhete de identidade.', 'cinquenta')).verdict, 'Unread', 'never called clean without its date');
  assert.equal(check(say('O outorgante reside no Paquistão.', 'quarenta e ###')).verdict, 'Unread', 'right for some of the years is not a finding');
});

test('the day a notary wrote the deed wins over a death or marriage it mentions', () => {
  const { dates, fields } = require('../read/extract.js');
  const page = (t) => fields(t.split(/\s+/).map((w) => ({ text: w, confidence: 99, box: [0, 0, 1, 1] })));
  // "diante" must not pass for a misread "vinte", and "mez" is the older spelling of "mês".
  assert.equal(dates({ text: 'no dia primeiro do mez de Agosto de mil novecentos e trinta e dois, diante de mim' })[0].value, '1932-08-01');
  const died = page('A folhas 81 do livro de notas n.º 283. No Cartório Notarial de Margão, no dia vinte e sete do mês de Agosto de mil novecentos e sessenta e nove, diante de mim, notário, compareceu Atmarama Borcar, e declarou: a) que em 29 de Abril de 1969 faleceu na sua casa Crisna Borcar, sem testamento.');
  assert.equal(died.date.value, '1969-08-27');
  const wed = page('No Cartório Notarial de Pondá, no dia dois do mês de Maio de mil novecentos e trinta e cinco, diante de mim, notário, compareceu Domingos Lourenço, casado em 7 de Janeiro de 1904 com Rosalina Vás.');
  assert.equal(wed.date.value, '1935-05-02');
});

test('a smudge read as a lone euro sign is not a finding', () => {
  const S = require('../engine.js'), { fields, vote } = require('../read/extract.js');
  const see = (t) => { const f = fields(t.split(/\s+/).map((w) => ({ text: w, confidence: 99, box: [0, 0, 1, 1] }))); return S.checkScan({ ...vote([f, f]), others: [f.text] }, S.context(require('../data.js'))).findings.map((x) => x.id); };
  const deed = (x) => 'Aos doze dias do mês de Maio de mil novecentos e cinquenta, em Margão, perante mim, notário, compareceram Roque Dias ' + x;
  assert.ok(!see(deed('€ Ana Dias.')).includes('early-the-euro'));
  assert.ok(see(deed('e pagou €500 no acto.')).includes('early-the-euro'));
});

test('a damaged date is put right only where one number or month is clearly nearest', () => {
  const { dates } = require('../read/extract.js');
  const read = (t) => (dates({ text: t })[0] || {}).value;
  for (const [t, want] of [
    ['a vinte À de Novembro de mil novecentos e quarenta e sete.', '1947-11-20'],
    ['hoje, vinte e cifico de Novenbto de 1939, a pedido', '1939-11-25'],
    ['Aos doze dias do mês de Dezembrofdo ano de mil novecentos e quarenta e sete, eu', '1947-12-12'],
    ['a 3 de Maio de nil — nojecentos e % cinquenta e | dois, começa', '1952-05-03'],
    ['Aos 3 de Maio de mil no ecentos e setenta, eu', '1970-05-03'],
    ['dezassete de Novembro de 0947, começa', '1947-11-17'],
    ['12 de Fevereiro def1942.', '1942-02-12'],
    ['vinte e um de Julho de : 1965, nesta', '1965-07-21'],
    ['ditou em 15-X-1936. Consta', '1936-10-15']
  ]) assert.equal(read(t), want, t);
  // Too damaged to say which: the year or the day stays open.
  for (const t of ['a 3 de Maio de mil novecentos e ###enta e dois.', 'a 3 de Maio de mil novecentos e trinta e s##.', 'em sbis de Agosto de mil novecentos e trinta e um, eu']) assert.ok(!read(t), t);
  // Every date still points at its own words on the page.
  const t = 'Passada em Goa, a vinte À de Novembro de 1947. Fim', d = dates({ text: t })[0];
  assert.match(t.slice(d.start, d.end), /vinte À de Novembro de 1947$/);
});

test('three readings that agree on the date outvote the one that lost it', () => {
  const f = (t) => fields(asWords(t)), good = OPEN + PARTIES + REST;
  const lost = good.replace('mil novecentos e cinquenta e cinco', '#### ####');
  const p = vote([f(lost), f(good), f(good), f(good)]);
  assert.deepEqual([p.date.value, p.date.sure], ['1955-06-21', true]);
  const other = good.replace('cinquenta e cinco', 'cinquenta e dois');
  assert.ok(!vote([f(good), f(good), f(other), f(other)]).date.sure, 'two against two needs a person');
});

test('other wordings of things a paper of 1938 cannot name', () => {
  for (const [x, want] of [['Tirou uma cópia Xerox do título.', /Xerox/i], ['Requereu ao Ministério do Ultramar.', /Ultramar/], ['As coordenadas foram tiradas por posicionamento por satélite.', /GPS/]]) {
    const c = check(FORMS['a notary deed']([1938, 'trinta e oito'], x));
    assert.ok(c.findings.some((g) => want.test(g.title + g.explanation)), x + c.findings.map((g) => g.title));
  }
  for (const x of ['Requereu ao Ministério das Colónias.', 'Atravessa a ponte de barcas sobre o Mandovi.']) assert.deepEqual(check(FORMS['a notary deed']([1938, 'trinta e oito'], x)).findings.map((g) => g.id), [], x);
});

test('the opening a notary writes gives the date in words and in figures', () => {
  const { dates } = require('../read/extract.js');
  const own = (t) => (dates({ text: t })[0] || {});
  // The wordings of real deeds, with invented days.
  for (const [t, want] of [
    ['SAIBAM quantos esta escritura virem que, aos 17 (dezessete) dias do mês de maio de mil novecentos e cinquenta e um (1951), nesta cidade', '1951-05-17'],
    ['no ano do Nascimento de Nosso Senhor Jesus Cristo de mil novecentos e quarenta e quatro (1.944), aos nove (9) dias do mês de março, nesta cidade', '1944-03-09'],
    ['virem que, no ano de 1.956, aos 21 dias do mês de agosto, nesta cidade', '1956-08-21'],
    ['Aos oito dias do mes de julho do ano de mil novecentos e setenta e dois (8/7/1972), nesta cidade', '1972-07-08']
  ]) assert.equal(own(t).value, want, t);
  // Words and figures that disagree leave the date to a person.
  for (const t of ['virem que, aos 17 (dezoito) dias do mês de maio de mil novecentos e cinquenta e um (1951), nesta cidade', 'virem que, aos 17 (dezessete) dias do mês de maio de mil novecentos e cinquenta e um (1957), nesta cidade']) assert.ok(!own(t).value, t);
});

test('a deed whose own opening is unread is never dated by another date on the page', () => {
  const t = 'SAIBAM quantos esta escritura virem que, no ano de #### aos ## dias, nesta cidade, compareceram partes entre si, como outorgante Rui Vaz e como outorgada a Fazenda. Livro 12, folha 40. A lei foi publicada no Diario Oficial de 4 de junho de 1950. ' + REST;
  const f = fields(asWords(t));
  assert.ok(!f.date || !f.date.sure, JSON.stringify(f.date));
});
