/*
 * Selo demo data. Every person, firm, deed, notice and record here is
 * fictional and synthetic. Village and taluka names are real places in Goa,
 * used only so the scenario reads true. Nothing here comes from a real
 * government record.
 */
(function (root) {
  'use strict';

  // Demo dates move with the day the page is opened, so a hearing is always still ahead.
  function day(offset) { return new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10); }

  // Owners who asked Selo to watch their land (absentee owners first).
  var watchlist = [
    {
      id: 'OWN-001',
      name: 'Lydia Menezes',
      livesIn: 'Lisbon, Portugal',
      contact: 'WhatsApp +351 9xx xxx 214 (fictional)',
      parcels: [
        { ulpin: 'GA22SL07B1123Q', taluka: 'Salcete', village: 'Benaulim', survey: '112/3', name: 'Bata Bhat' }
      ]
    },
    {
      id: 'OWN-002',
      name: 'Maria Fernandes',
      livesIn: 'Doha, Qatar',
      contact: 'Email (fictional)',
      parcels: [
        { ulpin: null, taluka: 'Bardez', village: 'Assagao', survey: '210/2', name: 'Morod' }
      ]
    },
    {
      id: 'OWN-003',
      name: 'Anil Kamat',
      livesIn: 'Pune, Maharashtra',
      contact: 'SMS (fictional)',
      parcels: [
        { ulpin: 'GA22SL09C0451K', taluka: 'Salcete', village: 'Colva', survey: '45/1', name: 'Kamat Bhat' }
      ]
    }
  ];

  // Mutation notices as they appear on the public notice page (synthetic).
  var notices = [
    {
      mutationNo: 'MUT-SAL-1187', form: 'Form XIII', taluka: 'Salcete', village: 'Benaulim',
      survey: '112/3', ulpin: 'GA22SL07B1123Q', applicant: 'Sunvista Realty LLP',
      respondent: 'Heirs of Francisco Xavier Menezes', nature: 'Sale',
      postedOn: day(-10), hearingOn: day(14), office: 'Mamlatdar of Salcete, Margao',
      // The Mamlatdar's notice to interested persons, laid out after Form X (rule 10 of the
      // Goa, Daman and Diu Land Revenue (Record of Rights and Register of Cultivators) Rules, 1969).
      // Wording is illustrative; every name and number is fictional.
      formX: {
        noticeNo: 'MAM/SAL/MUT/1187', issuedOn: day(-10), register: 'Form IX, entry 1187',
        hearingAt: '11:00', hearingPlace: 'Mamlatdar\'s Office, Margao',
        to: ['Heirs of Francisco Xavier Menezes, H. No. 214, Benaulim, Salcete (address in the record of rights)', 'All other persons interested in the land'],
        servedBy: ['One copy displayed on the Mamlatdar\'s notice board', 'Registered Post AD to each address in the record of rights'],
        signedBy: 'Mamlatdar of Salcete'
      }
    },
    {
      mutationNo: 'MUT-SAL-1188', form: 'Form XIII', taluka: 'Salcete', village: 'Benaulim',
      survey: '112/4', ulpin: 'GA22SL07B1124R', applicant: 'Rui Colaco',
      respondent: 'Agnelo Colaco', nature: 'Inheritance',
      postedOn: day(-10), hearingOn: day(15), office: 'Mamlatdar of Salcete, Margao'
    },
    {
      mutationNo: 'MUT-BAR-0442', form: 'Form XIII', taluka: 'Bardez', village: 'Assagao',
      survey: '210/2', ulpin: null, applicant: 'Rhea DSouza',
      respondent: 'Maria Fernandes', nature: 'Inheritance',
      postedOn: day(-7), hearingOn: day(21), office: 'Mamlatdar of Bardez, Mapusa'
    },
    {
      mutationNo: 'MUT-SAL-1192', form: 'Form XIII', taluka: 'Salcete', village: 'Colva',
      survey: '45/7', ulpin: 'GA22SL09C0457P', applicant: 'Savio Gomes',
      respondent: 'Joao Gomes', nature: 'Sale',
      postedOn: day(-6), hearingOn: day(22), office: 'Mamlatdar of Salcete, Margao'
    },
    {
      mutationNo: 'MUT-TIS-0310', form: 'Form XIII', taluka: 'Tiswadi', village: 'Taleigao',
      survey: '18/2', ulpin: 'GA22TS02A0182M', applicant: 'Neha Naik',
      respondent: 'Sunil Naik', nature: 'Partition',
      postedOn: day(-5), hearingOn: day(24), office: 'Mamlatdar of Tiswadi, Panaji'
    }
  ];

  // Deeds offered in support of each mutation: Portuguese original and certified translation.
  var deeds = {
    'DEED-ILH-77-33': {
      id: 'DEED-ILH-77-33',
      office: 'Cartorio Notarial das Ilhas',
      livro: 77, folio: 33,
      date: '1960-03-14',
      signers: ['Francisco Xavier Menezes', 'Jose Agostinho Rodrigues'],
      currencyWord: 'rupias',
      original:
        'Escritura de compra e venda. Cartório Notarial das Ilhas, Livro 77, folha 33. ' +
        'Aos catorze dias do mês de Março de mil novecentos e sessenta, na cidade de Panaji, perante mim notário, compareceram: ' +
        'como vendedor, Francisco Xavier Menezes, viúvo, proprietário, morador em Benaulim; e como comprador, ' +
        'José Agostinho Rodrigues, casado, negociante, morador em Margão. Pelo vendedor foi dito que é senhor e possuidor ' +
        'do prédio denominado Bata Bhat, sito em Benaulim, concelho de Salcete, com a área de mil e duzentos metros quadrados (1.200 m²), ' +
        'inscrito sob o número 112/3 nos Formulários I e XIV, e que o vende ao comprador pelo preço de quatro mil e quinhentas rupias (Rs. 4.500), ' +
        'que declara ter recebido. Assinaram vendedor, comprador e testemunhas.',
      translation:
        'Deed of Sale. Notarial Office of Ilhas, Book 77, folio 33. ' +
        'On the fourteenth day of March, nineteen hundred and sixty, in the city of Panaji, before me, notary, appeared: ' +
        'as seller, Francisco Xavier Menezes, widower, landowner, resident of Benaulim; and as buyer, ' +
        'Jose Agostinho Rodrigues, married, merchant, resident of Margao. The seller declared that he is the owner and possessor ' +
        'of the property known as Bata Bhat, situated at Benaulim, Salcete taluka, admeasuring twelve thousand square metres (12,000 sq m), ' +
        'recorded under number 112/3 in Forms I and XIV, and that he sells it to the buyer for four thousand five hundred rupees (Rs. 4,500), ' +
        'receipt of which he acknowledges. Signed by the seller, the buyer and the witnesses.',
      areaOriginal: '1.200 m²', areaTranslation: '12,000 sq m',
      surveyOriginal: '112/3', surveyTranslation: '112/3',
      pageHash: null // filled from the archive page content below
    },
    'DEED-SAL-41-12': {
      id: 'DEED-SAL-41-12',
      office: 'Cartorio Notarial de Salcete',
      livro: 41, folio: 12,
      date: '1955-06-21',
      signers: ['Joao Gomes', 'Pedro Gomes'],
      currencyWord: 'rupias',
      original:
        'Escritura de compra e venda. Cartório Notarial de Salcete, Livro 41, folha 12. ' +
        'Aos vinte e um dias do mês de Junho de mil novecentos e cinquenta e cinco, na vila de Margão, compareceram ' +
        'como vendedor Pedro Gomes e como comprador João Gomes. O prédio sito em Colva, com a área de oitocentos metros quadrados (800 m²), ' +
        'número 45/7, é vendido pelo preço de duas mil rupias (Rs. 2.000).',
      translation:
        'Deed of Sale. Notarial Office of Salcete, Book 41, folio 12. ' +
        'On the twenty-first day of June, nineteen hundred and fifty-five, in the town of Margao, appeared ' +
        'as seller Pedro Gomes and as buyer Joao Gomes. The property at Colva, admeasuring eight hundred square metres (800 sq m), ' +
        'number 45/7, is sold for two thousand rupees (Rs. 2,000).',
      areaOriginal: '800 m²', areaTranslation: '800 sq m',
      surveyOriginal: '45/7', surveyTranslation: '45/7'
    },
    'DEED-BAR-90-07': {
      id: 'DEED-BAR-90-07',
      office: 'Cartorio Notarial de Bardez',
      livro: 90, folio: 7,
      date: '1961-03-09',
      signers: ['Maria Fernandes', 'Caetano Fernandes'],
      currencyWord: 'escudos',
      original:
        'Escritura de partilha. Cartório Notarial de Bardez, Livro 90, folha 7. ' +
        'Aos nove dias do mês de Março de mil novecentos e sessenta e um, na vila de Mapuçá, compareceram ' +
        'Caetano Fernandes e Maria Fernandes. O prédio denominado Morod, sito em Assagão, número 210/2, ' +
        'com a área de seiscentos metros quadrados (600 m²), fica a pertencer a Maria Fernandes, pelo valor de nove mil escudos (9.000$00).',
      translation:
        'Deed of Partition. Notarial Office of Bardez, Book 90, folio 7. ' +
        'On the ninth day of March, nineteen hundred and sixty-one, in the town of Mapusa, appeared ' +
        'Caetano Fernandes and Maria Fernandes. The property known as Morod, situated at Assagao, number 201/2, ' +
        'admeasuring six hundred square metres (600 sq m), shall belong to Maria Fernandes, valued at nine thousand escudos (9,000$00).',
      areaOriginal: '600 m²', areaTranslation: '600 sq m',
      surveyOriginal: '210/2', surveyTranslation: '201/2'
    },
    'DEED-ILH-12-04': {
      id: 'DEED-ILH-12-04',
      office: 'Cartorio Notarial das Ilhas',
      livro: 12, folio: 4,
      date: '1957-10-02',
      signers: ['Sunil Naik', 'Ganesh Naik'],
      currencyWord: 'rupias',
      original:
        'Escritura de doação. Cartório Notarial das Ilhas, Livro 12, folha 4. ' +
        'Aos dois dias do mês de Outubro de mil novecentos e cinquenta e sete, na cidade de Pangim, compareceram ' +
        'Ganesh Naik e Sunil Naik. O prédio sito em Taleigão, número 18/2, com a área de quinhentos metros quadrados (500 m²), ' +
        'é doado, com o valor declarado de mil rupias (Rs. 1.000).',
      translation:
        'Deed of Gift. Notarial Office of Ilhas, Book 12, folio 4. ' +
        'On the second day of October, nineteen hundred and fifty-seven, in the city of Pangim, appeared ' +
        'Ganesh Naik and Sunil Naik. The property at Taleigao, number 18/2, admeasuring five hundred square metres (500 sq m), ' +
        'is gifted, with a declared value of one thousand rupees (Rs. 1,000).',
      areaOriginal: '500 m²', areaTranslation: '500 sq m',
      surveyOriginal: '18/2', surveyTranslation: '18/2'
    }
  };

  // Archive book index (what the Livro's own index says each folio holds).
  var archiveIndex = {
    'Cartorio Notarial das Ilhas|77|33': { kind: 'Escritura de aforamento (lease deed)', parties: ['Caetano Pereira', 'Rosa Gomes'], date: '1958-11-02' },
    'Cartorio Notarial das Ilhas|12|4': { kind: 'Escritura de doacao', parties: ['Ganesh Naik', 'Sunil Naik'], date: '1957-10-02' },
    'Cartorio Notarial de Salcete|41|12': { kind: 'Escritura de compra e venda', parties: ['Pedro Gomes', 'Joao Gomes'], date: '1955-06-21' },
    'Cartorio Notarial de Bardez|90|7': { kind: 'Escritura de partilha', parties: ['Caetano Fernandes', 'Maria Fernandes'], date: '1961-03-09' }
  };

  // Civil death records (synthetic Conservatoria do Registo Civil entries).
  var civilDeaths = [
    { name: 'Francisco Xavier Menezes', died: '1952-08-03', place: 'Benaulim', record: 'Obito no. 412/1952, Conservatoria do Registo Civil de Salcete' },
    { name: 'Caetano Pereira', died: '1971-01-19', place: 'Panaji', record: 'Obito no. 88/1971, Ilhas' }
  ];

  // Archive pages and when each book was digitised and sealed.
  // The content of each page stands in for the scanned image bytes.
  function pageContent(office, livro, folio, variant) {
    return office + '|Livro ' + livro + '|folha ' + folio + '|' + (variant || 'original scan');
  }

  var digitisation = [
    { day: '2019-03-02', office: 'Cartorio Notarial de Salcete', livro: 41, folios: 30 },
    { day: '2019-07-18', office: 'Cartorio Notarial das Ilhas', livro: 77, folios: 48 },
    { day: '2019-07-18', office: 'Cartorio Notarial das Ilhas', livro: 12, folios: 16 },
    { day: '2021-05-10', office: 'Cartorio Notarial de Bardez', livro: 90, folios: 20 },
    { day: '2024-02-12', office: 'Cartorio Notarial das Ilhas', livro: 102, folios: 10 }
  ];

  // The forged page: a replacement folio 33 slipped into Livro 77 and scanned with the 2024 batch.
  var forgedPage = {
    day: '2024-02-12', office: 'Cartorio Notarial das Ilhas', livro: 77, folio: 33,
    content: pageContent('Cartorio Notarial das Ilhas', 77, 33, 'replacement sheet: compra e venda Menezes to Rodrigues 1960')
  };

  // Desk: mutations waiting for an officer, each linked to its supporting deed.
  var cases = [
    { mutationNo: 'MUT-SAL-1187', deedId: 'DEED-ILH-77-33', owner: 'OWN-001' },
    { mutationNo: 'MUT-BAR-0442', deedId: 'DEED-BAR-90-07', owner: 'OWN-002' },
    { mutationNo: 'MUT-SAL-1192', deedId: 'DEED-SAL-41-12', owner: null },
    { mutationNo: 'MUT-TIS-0310', deedId: 'DEED-ILH-12-04', owner: null }
  ];

  var officers = [
    { id: 'OFF-1', name: 'A. Fernandes', role: 'Deputy Mamlatdar, Salcete' },
    { id: 'OFF-2', name: 'P. Naik', role: 'Mamlatdar of Salcete' },
    { id: 'OFF-3', name: 'R. Dessai', role: 'Circle Inspector, Salcete' }
  ];

  var SeloData = {
    watchlist: watchlist,
    notices: notices,
    deeds: deeds,
    archiveIndex: archiveIndex,
    civilDeaths: civilDeaths,
    digitisation: digitisation,
    forgedPage: forgedPage,
    pageContent: pageContent,
    cases: cases,
    officers: officers,
    demoKey: 'selo-demo-signing-key-not-secret'
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = SeloData;
  else root.SeloData = SeloData;
})(typeof self !== 'undefined' ? self : this);
