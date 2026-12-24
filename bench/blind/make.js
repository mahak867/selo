'use strict';
// Seeded, deterministic generator of the blind deed set. Node only, no packages.
// node make.js  -> set.json (the test set) and meta.json (sub-type of every deed, for later analysis)
const fs = require('fs'), path = require('path');
const SEED = 19611219;
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rnd = mulberry(SEED);
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = a => a[int(0, a.length - 1)];
const chance = p => rnd() < p;
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- numbers, dates ----------
const UN = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'catorze', 'quinze', 'dezasseis', 'dezassete', 'dezoito', 'dezanove'];
const DE = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
const CE = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
function w3(n, f) {
  if (n === 100) return 'cem';
  const out = [], c = Math.floor(n / 100), r = n % 100;
  if (c) out.push(f && c > 1 ? CE[c].replace(/os$/, 'as') : CE[c]);
  if (r) { if (r < 20) out.push(f && r === 1 ? 'uma' : f && r === 2 ? 'duas' : UN[r]); else { out.push(DE[Math.floor(r / 10)]); const u = r % 10; if (u) out.push(f && u === 1 ? 'uma' : f && u === 2 ? 'duas' : UN[u]); } }
  return out.join(' e ');
}
function words(n, f) {
  if (!n) return 'zero';
  const m = Math.floor(n / 1000), r = n % 1000; let s = '';
  if (m) s = m === 1 ? 'mil' : w3(m, f) + ' mil';
  if (r) s += (s ? (r < 100 || r % 100 === 0 ? ' e ' : ' ') : '') + w3(r, f);
  return s;
}
const dots = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const MES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const D = (y, m, d) => ({ y, m, d });
const num = x => x.y * 372 + (x.m - 1) * 31 + x.d;
const toJ = x => Date.UTC(x.y, x.m - 1, x.d) / 864e5;
const fromJ = j => { const t = new Date(j * 864e5); return D(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); };
const parse = s => { const [y, m, d] = s.split('-').map(Number); return D(y, m || 1, d || 1); };
const iso = x => `${x.y}-${String(x.m).padStart(2, '0')}-${String(x.d).padStart(2, '0')}`;
const addD = (x, n) => fromJ(toJ(x) + n);
const between = (a, b) => fromJ(int(toJ(a), toJ(b)));
const dayW = d => d === 1 ? 'um' : words(d);
function dt(x, st) {
  if (st === 'w') return `${dayW(x.d)} de ${MES[x.m - 1]} de ${words(x.y)}`;
  if (st === 'b') return `${x.d} (${dayW(x.d)}) de ${MES[x.m - 1]} de ${x.y}`;
  if (st === 's') return `${x.d}-${x.m}-${x.y}`;
  return `${x.d} de ${MES[x.m - 1]} de ${x.y}`;
}

// ---------- invented people, real places ----------
const MC = ['Caetano', 'Francisco Xavier', 'José', 'António', 'Inácio', 'Sebastião', 'Pedro', 'Joaquim', 'Roque', 'Domingos', 'Salvador', 'Luís', 'Minguel', 'Agostinho', 'Bernardo', 'Tomás', 'Aleixo', 'Zeferino', 'Vicente', 'Custódio'];
const MC2 = ['', '', 'João', 'do Rosário', 'da Piedade', 'Filipe', 'Mariano', 'Santana', 'Manuel', 'Lourenço', 'Diogo'];
const FC = ['Maria', 'Ana', 'Rosalina', 'Ermelinda', 'Quitéria', 'Luísa', 'Esperança', 'Joaquina', 'Etelvina', 'Leopoldina', 'Clementina', 'Umbelina', 'Aurora', 'Carlota'];
const FC2 = ['', 'da Conceição', 'da Piedade', 'Aurélia', 'Francisca', 'do Carmo', 'Filomena', 'Santana'];
const SC = ['Fernandes', 'Rodrigues', 'Pereira', 'Dias', 'Meneses', 'Mascarenhas', 'Noronha', 'Colaço', 'Furtado', 'Rebelo', 'Lobo', 'Pinto', 'Gracias', 'Barreto', 'Carvalho', 'Cota', 'Vás', 'Travasso', 'Falcão', 'Viegas', 'Quadros', 'Afonso', 'Cardoso', 'Miranda'];
const MH = ['Vitol', 'Rama', 'Naraina', 'Sadassiva', 'Ganexa', 'Xembu', 'Purxotoma', 'Datatraia', 'Bablo', 'Vassudeva', 'Govinda', 'Pandurónga', 'Atmarama', 'Sacarama', 'Crisna', 'Manguexa'];
const FH = ['Laximim', 'Radabai', 'Sitabai', 'Saraspati', 'Parvatibai', 'Gopicabai', 'Rucminim', 'Ianodabai'];
const SH = ['Porobo', 'Sinai Quencró', 'Naique', 'Camotim', 'Sinai Borcar', 'Poi Raicar', 'Gauncar', 'Xete Verencar', 'Desai', 'Cuncoliencar', 'Sinai Bobó', 'Porobo Moni'];
const VIL = {
  'Ilhas': ['Taleigão', 'Santa Cruz', 'Mercês', 'Goa Velha', 'Agaçaim', 'Siridão', 'Curcá', 'Batim', 'Chorão', 'Carambolim', 'Neurá', 'Azossim', 'Bambolim', 'Chimbel', 'Ribandar', 'Corlim', 'Calapur'],
  'Salsete': ['Benaulim', 'Colvá', 'Betalbatim', 'Majordá', 'Loutolim', 'Raia', 'Curtorim', 'Chandor', 'Chinchinim', 'Assolnã', 'Velim', 'Carmonã', 'Cavelossim', 'Varcá', 'Orlim', 'Navelim', 'Nuvém', 'Verná', 'Macazana', 'Guirdolim', 'Cuncolim'],
  'Bardez': ['Aldoná', 'Assagão', 'Anjuna', 'Calangute', 'Candolim', 'Nerul', 'Pilerne', 'Saligão', 'Parrá', 'Guirim', 'Moirá', 'Nachinolá', 'Ucassaim', 'Olaulim', 'Pomburpá', 'Siolim', 'Assonorá', 'Tivim', 'Colvale', 'Revorá', 'Sirsaim'],
  'Mormugão': ['Cortalim', 'Sancoale', 'Dabolim', 'Chicalim', 'Cansaulim', 'Velsão', 'Arossim', 'Quelossim'],
  'Pondá': ['Bandorá', 'Queulá', 'Marcaim', 'Querim', 'Priol', 'Cundaim', 'Betqui', 'Candolá', 'Borim', 'Sirodá', 'Usgão', 'Curti', 'Panchavadi'],
  'Bicholim': ['Maém', 'Sanquelim', 'Carapur', 'Naroá', 'Velguém', 'Cudném', 'Sirigão', 'Mulgão', 'Latambarcém'],
  'Satari': ['Valpoi', 'Nagargão', 'Morlém', 'Pissurlém', 'Birondém'],
  'Sanguém': ['Sanvordém', 'Rivona', 'Colém', 'Molém', 'Darbandorá', 'Sancordém', 'Netorlim'],
  'Quepém': ['Xeldém', 'Assoldá', 'Curchorém', 'Cacorá', 'Paroda', 'Balli', 'Fatorpá'],
  'Canácona': ['Chaudi', 'Poinguinim', 'Loliém', 'Agondá', 'Colá', 'Nagorcém'],
  'Perném': ['Morgim', 'Mandrém', 'Corgão', 'Alorna', 'Parcém', 'Paliém', 'Agarvaddó'],
};
const COAST = { 'Bardez': ['Calangute', 'Candolim', 'Anjuna'], 'Salsete': ['Colvá', 'Benaulim', 'Varcá', 'Cavelossim', 'Majordá'], 'Perném': ['Morgim', 'Mandrém'], 'Canácona': ['Agondá', 'Colá'] };
const RAIL = { 'Salsete': ['Majordá', 'Navelim', 'Chandor', 'Chinchinim'], 'Bardez': ['Tivim', 'Assonorá'], 'Ilhas': ['Carambolim', 'Neurá'], 'Canácona': ['Chaudi', 'Loliém'], 'Perném': ['Paliém', 'Corgão'] };
const WIPR = ['Salsete:Majordá', 'Salsete:Chandor', 'Mormugão:Dabolim', 'Mormugão:Cansaulim', 'Sanguém:Sanvordém', 'Sanguém:Colém', 'Quepém:Curchorém', 'Salsete:Navelim'];
const DARB = ['Darbandorá', 'Molém', 'Colém', 'Sancordém'];
const OFF = {
  'Ilhas': [['Nova Goa', 1930, 1952], ['Pangim', 1940, 1970], ['Ilhas de Goa', 1930, 1970]], 'Salsete': [['Margão', 1930, 1970], ['Salsete', 1930, 1970], ['Margão', 1930, 1970]],
  'Bardez': [['Mapuçá', 1930, 1970], ['Bardez', 1930, 1970]], 'Mormugão': [['Vasco da Gama', 1930, 1970], ['Margão', 1930, 1970]], 'Pondá': [['Pondá', 1930, 1970]],
  'Bicholim': [['Bicholim', 1930, 1970]], 'Satari': [['Bicholim', 1930, 1970]], 'Sanguém': [['Quepém', 1930, 1970]], 'Quepém': [['Quepém', 1930, 1970]], 'Canácona': [['Quepém', 1930, 1970]], 'Perném': [['Mapuçá', 1930, 1970]],
};
const COMARCA = { 'Ilhas': 'das Ilhas de Goa', 'Salsete': 'de Salsete', 'Mormugão': 'de Salsete', 'Bardez': 'de Bardez', 'Perném': 'de Bardez', 'Pondá': 'das Ilhas de Goa', 'Bicholim': 'de Bicholim', 'Satari': 'de Bicholim', 'Sanguém': 'de Quepém', 'Quepém': 'de Quepém', 'Canácona': 'de Quepém' };
const POSTA = { 'Salsete': 'Margão', 'Mormugão': 'Margão', 'Sanguém': 'Margão', 'Quepém': 'Margão', 'Canácona': 'Margão', 'Bardez': 'Mapuçá', 'Perném': 'Mapuçá', 'Bicholim': 'Mapuçá', 'Satari': 'Pondá', 'Pondá': 'Pondá' };
const concDe = c => c === 'Ilhas' ? 'das Ilhas' : 'de ' + c;
const PNAME = ['Gallum', 'Sorvonem', 'Xettbata', 'Igorjechem-Bata', 'Zorivaddó', 'Tolleabata', 'Moddlem-Bata', 'Cazrebaga', 'Damnem', 'Uddelem-Xet', 'Mordacho-Vaddó', 'Vodlem-Bata', 'Cumbiabata', 'Bamnabata', 'Voilem-Galvar', 'Marlem', 'Queriachi-Aguiar', 'Oitavo Lanço de Coconem', 'Ambeachem-Gallum', 'Dongrim', 'Capxem', 'Tembi'];
const PKIND = [['o palmar', 'palmar', 'o'], ['a várzea', 'várzea', 'a'], ['o prédio rústico', 'prédio rústico', 'o'], ['a horta', 'horta', 'a'], ['o prédio misto, composto de casa de moradia e palmar,', 'prédio misto, composto de casa de moradia e palmar', 'o'], ['o terreno de cajual', 'terreno de cajual', 'o'], ['o arecal', 'arecal', 'o'], ['a propriedade', 'propriedade', 'a']];

const two = a => { const x = pick(a); let y; do { y = pick(a); } while (y === x); return [x, y]; };
const aos = d => d === 1 ? 'ao primeiro' : `aos ${words(d)}`;
function man(hindu) { const [m1, m2] = two(MH), [s1, s2] = two(SC); return hindu ? { n: `${m1} ${m2} ${pick(SH)}`, f: false, h: true } : { n: [pick(MC), pick(MC2), s1, chance(.35) ? (chance(.5) ? 'e ' : '') + s2 : ''].filter(Boolean).join(' '), f: false, h: false }; }
function woman(hindu) { return hindu ? { n: `${pick(FH)} ${pick(SH)}`, f: true, h: true } : { n: [pick(FC), pick(FC2), pick(SC)].filter(Boolean).join(' '), f: true, h: false }; }

// ---------- genuine pools: [from, to, text|fn, tag?]. A tagged entry looks suspicious but is right for its date ----------
const g = (c, a, b) => (c.p && c.p.f) ? b : a;
const POOL = {
  res: [
    ['1930', '1971', c => `em ${c.vill()}, concelho ${concDe(c.P.conc)}`], ['1930', '1971', c => `em ${c.vill()}, concelho ${concDe(c.P.conc)}`],
    ['1930', '1971', c => `na aldeia de ${c.vill()}`], ['1930', '1971', () => 'em Margão'], ['1930', '1971', () => 'em Mapuçá'], ['1930', '1971', () => 'em Vasco da Gama'],
    ['1930', '1947-07', () => 'em Bombaim, Índia Britânica'], ['1930', '1947-07', () => 'em Poona, Índia Britânica'], ['1930', '1947-07', () => 'em Belgão, Presidência de Bombaim'], ['1930', '1947-07', () => 'em Carachi, Índia Britânica'],
    ['1950-02', '1956-10', () => 'em Belgão, Estado de Bombaim, União Indiana'], ['1950-02', '1960-04', () => 'em Poona, Estado de Bombaim, União Indiana'], ['1956-11', '1971', () => 'em Carwar, Estado de Mysore, União Indiana'], ['1956-11', '1971', () => 'em Hubli, Estado de Mysore'],
    ['1930', '1971', () => 'na cidade de Bombaim, em Dobitaláo'], ['1930', '1971', () => 'em Mazagão, Bombaim'], ['1930', '1971', () => 'em Colombo, Ceilão'], ['1937-05', '1971', () => 'em Rangum, Birmânia'],
    ['1930', '1963-11', () => 'em Nairobi, Colónia de Quénia'], ['1930', '1961-11', () => 'em Dar-es-Salam, Território de Tanganica'], ['1930', '1963-11', () => 'em Zanzibar, protectorado britânico'], ['1930', '1962-09', () => 'em Kampala, protectorado de Uganda'],
    ['1930', '1971', () => 'em Lourenço Marques, Moçambique'], ['1930', '1971', () => 'na cidade da Beira, Moçambique'],
    ['1947-10', '1971', () => pick(['em Carachi, Paquistão', 'em Carachi, no Paquistão', 'na cidade de Lahore, Paquistão']), 'karachi_after_1947'],
    ['1956-06', '1971', () => pick(['em Daca, Paquistão Oriental', 'em Chittagong, Paquistão Oriental']), 'east_pakistan_after_1956'],
    ['1960-06', '1971', () => pick(['em Poona, Estado de Maharashtra, União Indiana', 'em Kolhapur, Estado de Maharashtra', 'em Ratnagiri, Estado de Maharashtra']), 'maharashtra_after_1960'],
    ['1964-12', '1971', () => pick(['em Dar-es-Salam, Tanzânia', 'em Zanzibar, República Unida da Tanzânia', 'em Tanga, Tanzânia']), 'tanzania_after_1964'],
    ['1965-01', '1971', () => pick(['em Nairobi, República do Quénia', 'em Mombaça, República do Quénia']), 'kenya_republic_after_1964'],
  ],
  loc: [
    ['1930', '1971', c => `na aldeia de ${c.P.vill}, concelho ${concDe(c.P.conc)}`], ['1930', '1971', c => `na freguesia de ${c.P.vill}, concelho ${concDe(c.P.conc)}, distrito de Goa`],
    ['1930', '1971', c => `em ${c.P.vill}, da comarca ${COMARCA[c.P.conc]}, distrito de Goa`], ['1930', '1961-11', c => `na aldeia de ${c.P.vill}, concelho ${concDe(c.P.conc)}, distrito de Goa, Estado da Índia`],
    ['1962-07', '1971', c => `na aldeia de ${c.P.vill}, concelho ${concDe(c.P.conc)}, distrito de Goa, Território de Goa, Damão e Diu`],
  ],
  manner: [
    ['1930', '1961-11', () => 'em notas do Banco Nacional Ultramarino'], ['1930', '1971', () => 'em dinheiro de contado'], ['1930', '1961-11', () => 'em moeda corrente neste Estado'], ['1930', '1958', () => 'em prata e notas correntes'],
    ['1930', '1961-11', c => `por cheque sobre o Banco Nacional Ultramarino, filial de ${c.d.y < 1945 ? 'Nova Goa' : 'Pangim'}`], ['1930', '1955-05', () => 'por letra sacada sobre o Imperial Bank of India, agência de Belgão'], ['1930', '1955-05', () => 'por cheque do Imperial Bank of India, de Bombaim'],
    ['1930', '1961-11', () => 'em notas de cinquenta e cem do Banco Nacional Ultramarino'],
    ['1962-07', '1971', () => 'em moeda corrente na União Indiana'], ['1962-07', '1971', () => 'em notas do Reserve Bank of India'], ['1963', '1971', () => 'por cheque sobre o Bank of India, de Bombaim'],
    ['1963', '1971', () => pick(['por cheque sobre o State Bank of India, agência de Pangim', 'por cheque visado do State Bank of India', 'por depósito no State Bank of India, agência de Margão']), 'sbi_after_1955'],
    ['1962-07', '1971', () => pick(['em notas de cem rupias do Reserve Bank of India', 'em notas de dez e de cem rupias do Reserve Bank of India']), 'rbi_hundred_notes'],
  ],
  law: [
    ['1930', '1971', () => 'Em tudo o que aqui não vai previsto se regerão as partes pelas disposições do Código Civil Português de 1867.'], ['1930', '1971', () => 'A este acto são aplicáveis as disposições do Código Civil de 1 de Julho de 1867, que os outorgantes declararam conhecer.'],
    ['1930', '1971', () => 'Os outorgantes invocam, no que lhes for aplicável, os usos e costumes ressalvados pelo Decreto de 16 de Dezembro de 1880.'], ['1930', '1971', c => `Para as questões emergentes deste acto fica escolhido o foro da comarca ${COMARCA[c.P.conc]}, com renúncia de qualquer outro.`],
    ['1930', '1971', () => 'Ficam ressalvados, segundo o costume da aldeia, os direitos dos mundcares que têm casa no prédio.'], ['1930', '1971', () => 'No prédio há uma casa de mundcar, coberta de olas, cujo morador continuará a prestar os serviços do costume.'],
    ['1930', '1971', () => 'Foram as partes advertidas da obrigação de levar este acto a registo na Conservatória do Registo Predial.'],
    ['1966', '1971', () => pick(['O rendeiro da várzea conserva os direitos que lhe dá a Goa, Daman and Diu Agricultural Tenancy Act, de 1964.', 'Declararam as partes que o prédio não está sujeito a arrendamento para os efeitos do Agricultural Tenancy Act de 1964, em vigor neste Território.']), 'tenancy_act_after_1965'],
  ],
  court: [
    ['1930', '1961-11', c => `O direito ao prédio foi reconhecido por sentença do juízo de direito da comarca ${COMARCA[c.P.conc]}, de ${c.past(2, 9)}, confirmada pela Relação de Nova Goa.`], ['1930', '1961-11', c => `Sobre a posse do prédio correu acção, julgada a final por acórdão do Tribunal da Relação de Goa de ${c.past(1, 8)}.`],
    ['1930', '1961-11', c => `A transmissão foi autorizada por despacho do Governador-Geral do Estado da Índia de ${c.past(0, 1)}, por ser o prédio foreiro à Fazenda.`],
    ['1930', '1971', c => `O prédio está descrito na Conservatória do Registo Predial da comarca ${COMARCA[c.P.conc]} sob o n.º ${dots(int(812, 39000))}, a fls. ${int(2, 199)} do livro B-${int(3, 88)}.`], ['1930', '1971', c => `O prédio acha-se inscrito na matriz predial da Repartição de Fazenda do concelho ${concDe(c.P.conc)} sob o n.º ${int(12, 987)}.`],
    ['1930', '1971', c => `A inscrição de propriedade foi feita na Conservatória da comarca em ${c.past(1, 12)}, sob o n.º ${dots(int(900, 29000))}.`],
    ['1964-06', '1971', c => pick([`A sentença da comarca foi confirmada pelo Judicial Commissioner's Court, em Pangim, por decisão de ${c.pastFrom('1964-02')}.`, `Sobre o prédio decidiu o Tribunal do Comissário Judicial de Goa, Damão e Diu, em ${c.pastFrom('1964-02')}.`]), 'judicial_commissioner_after_1963'],
    ['1963', '1971', c => pick([`A venda de terrenos foreiros foi autorizada por despacho do Tenente-Governador de Goa, Damão e Diu de ${c.pastFrom('1962-08')}.`, `O aforamento foi confirmado por ordem do Lieutenant Governor do Território, dada em Pangim a ${c.pastFrom('1962-08')}.`]), 'lieutenant_governor_after_1962'],
    ['1930', '1971', c => pick([`A contribuição predial está paga, como mostra o conhecimento n.º 40${int(1, 3)}.${int(500, 899)}, da Repartição de Fazenda.`, `Foi apresentado o conhecimento n.º 1.2${int(10, 99)}.${int(100, 999)}, comprovativo do pagamento da contribuição predial.`, `Foi exibido o conhecimento n.º 4${int(100, 999)}${int(1000, 9999)}, passado pela Recebedoria do concelho.`]), 'big_number_receipt'],
  ],
  bound: [
    ['1930', '1971', () => 'a estrada pública'], ['1930', '1971', c => `o caminho que vai para a igreja de ${c.P.vill}`], ['1930', '1971', c => `a várzea da Comunidade de ${c.P.vill}`], ['1930', '1971', () => 'o ribeiro que corre para a várzea'], ['1930', '1971', () => 'a capela de São Sebastião'], ['1930', '1971', () => 'a capela de Nossa Senhora da Piedade'],
    ['1930', '1971', () => 'o oiteiro da Comunidade'], ['1930', '1971', () => 'o valado que o separa da casana'], ['1930', '1971', () => 'a cruz erigida à memória do Padre José Vaz', null, c => ['Mormugão', 'Salsete', 'Ilhas'].includes(c.P.conc)],
    ['1930', '1971', () => 'a linha férrea de Mormugão', null, c => WIPR.includes(c.P.conc + ':' + c.P.vill)], ['1930', '1961-11', () => 'a linha do Caminho de Ferro da Índia Portuguesa', null, c => WIPR.includes(c.P.conc + ':' + c.P.vill)], ['1930', '1971', () => 'a estrada que conduz ao porto de Mormugão', null, c => c.P.conc === 'Mormugão'],
    ['1956-01', '1971', () => pick(['a estrada que conduz ao aeroporto de Dabolim', 'o terreno do aeroporto de Dabolim', 'a vedação do aeródromo de Dabolim']), 'dabolim_airport_after_1955', c => c.P.conc === 'Mormugão'],
  ],
  prof: [
    ['1930', '1971', c => g(c, 'proprietário', 'proprietária')], ['1930', '1971', c => g(c, 'negociante', 'doméstica')], ['1930', '1971', c => g(c, 'agricultor', 'doméstica')], ['1930', '1971', c => g(c, 'funcionário público', 'professora de ensino primário')], ['1930', '1971', c => g(c, 'médico pela Escola Médico-Cirúrgica de Goa', 'parteira pela Escola Médico-Cirúrgica de Goa')],
    ['1930', '1971', c => g(c, 'advogado provisionário', 'proprietária')], ['1930', '1971', c => g(c, 'bacharel em Direito pela Universidade de Coimbra', 'proprietária')], ['1930', '1971', c => g(c, 'engenheiro diplomado pela Universidade de Bombaim', 'diplomada pela Universidade de Bombaim')], ['1930', '1971', c => g(c, 'professor do Liceu', 'professora')],
    ['1950', '1971', c => g(c, 'licenciado em Ciências pela Universidade de Poona', 'licenciada em Letras pela Universidade de Poona'), null, c => c.d.y >= 1953 && c.p.b.y >= 1926], ['1930', '1971', c => g(c, 'marítimo', 'costureira')],
  ],
  id: [
    ['1930', '1961-11', c => `${g(c, 'portador', 'portadora')} do bilhete de identidade n.º 000${int(100, 999)}, passado pelo Arquivo de Identificação`], ['1930', '1971', () => 'pessoa do meu conhecimento, do que dou fé', null, c => !c.first], ['1930', '1971', () => 'cuja identidade reconheci por declaração das testemunhas adiante nomeadas', null, c => !c.first],
    ['1930', '1971', c => `${g(c, 'inscrito', 'inscrita')} como contribuinte do concelho sob o n.º 00${int(10, 99)}`], ['1930', '1961-11', c => `${g(c, 'portador', 'portadora')} da cédula pessoal n.º 000${int(10, 99)}, da Conservatória do Registo Civil`],
    ['1962-09', '1971', c => `${g(c, 'titular', 'titular')} do cartão de racionamento n.º 000${int(10, 99)}`], ['1962-09', '1971', c => `${g(c, 'portador', 'portadora')} do passaporte da União Indiana n.º 0000${int(10, 99)}`],
  ],
  contact: [
    ['1930', '1971', c => `Para receber quaisquer avisos, indicam as partes a casa n.º ${int(3, 260)} do bairro ${pick(PNAME)}, em ${c.P.vill}.`], ['1930', '1971', c => `Os avisos serão dirigidos ao escritório do Dr. ${man(false).n}, em Margão, caixa postal n.º ${int(2, 60)}.`], ['1930', '1971', c => `Toda a correspondência será enviada em carta registada para ${c.P.vill}, pela posta de ${POSTA[c.P.conc] || c.city()}.`],
    ['1930', '1971', () => `Para as comunicações entre as partes serve o endereço telegráfico «${pick(['Palmeira', 'Aurora', 'Copra', 'Mandovi'])}».`],
    ['1955', '1971', c => pick([`Para os avisos fica indicada a casa comercial de ${man(true).n}, em Margão, telefone n.º ${int(12, 389)}.`, `Os avisos podem ser enviados para Girgaum, Bombaim 4, ou pelo telefone n.º ${int(40100, 79990)} da mesma cidade.`, `A correspondência será dirigida a ${man(false).n}, Rua do Forno, Bombaim 2.`]), 'telephone_and_city_zone_number'],
  ],
  note: [
    ['1930', '1971', c => `O prédio foi medido pelo agrimensor ${man(chance(.5)).n}, cuja planta, na escala de 1:1000, acompanha o título.`], ['1930', '1971', () => 'Os limites acham-se assinalados por marcos de pedra lavrada, com as iniciais do proprietário.'], ['1930', '1971', () => `O prédio está sujeito à servidão de passagem de pé e carro, com a largura de ${pick(['dois', 'três'])} metros, a favor dos vizinhos.`],
    ['1930', '1971', c => `A Câmara Municipal ${c.P.conc === 'Ilhas' ? 'das Ilhas' : 'de ' + c.P.conc} concedeu licença para a vedação do terreno por alvará de ${c.past(0, 6)}.`], ['1930', '1971', c => `O prédio paga o foro anual do costume à Comunidade de ${c.P.vill}, que está satisfeito até ao último ano.`],
    ['1930', '1961-11', () => 'A faixa do terreno junto à praia fica sujeita à fiscalização da Capitania dos Portos.', null, c => (COAST[c.P.conc] || []).includes(c.P.vill)], ['1930', '1971', () => 'Do croquis junto, levantado à cadeia pelo agrimensor, constam as medidas e a orientação magnética do terreno.'],
    ['1959-08', '1971', c => { const o = between(D(1928, 1, 5), D(1938, 12, 20)), q = int(4, 19) * 100; return pick([`Sobre o prédio pesou a hipoteca de ${words(q, true)} rupias, moeda que então corria no Estado da Índia, constante da escritura de ${dt(o, 'f')}, hoje cancelada.`, `O prédio respondeu por uma dívida de Rps. ${dots(q)}-08-00, contraída por escritura de ${dt(o, 'f')} e já distratada.`]); }, 'old_rupia_debt_recited'],
    ['1930', '1971', c => { const s = D(c.d.y - int(1, 6), 1, 1), n = 99; return pick([`O prédio está dado de arrendamento por noventa e nove anos, contados de 1 de Janeiro de ${s.y}, que terminarão em 31 de Dezembro de ${s.y + 98}.`, `Uma parcela junto à estrada está aforada até 31 de Dezembro de ${s.y + 98}, segundo o contrato de ${s.y}.`]); }, 'long_lease_ending_later'],
  ],
  birth: [
    ['1930', '1971', c => `${g(c, 'nascido', 'nascida')} a ${dt(c.p.b, c.ds)}`], ['1930', '1971', c => `${g(c, 'nascido', 'nascida')} em ${dt(c.p.b, 'f')}`], ['1930', '1971', c => `${g(c, 'baptizado', 'baptizada')} a ${dt(addD(c.p.b, int(5, 14)), 'f')} na igreja de ${c.vill()}`, null, c => !c.p.h],
    ['1930', '1971', c => { const ys = [1868, 1872, 1876, 1880, 1884, 1888, 1892, 1896, 1904, 1908, 1912, 1916, 1920, 1924, 1928, 1932, 1936].filter(y => c.d.y - y > (c.style === 'doacao' && c.p === c.own ? 50 : 28) && c.d.y - y < 72); c.p.b = D(pick(ys), 2, 29); return `${g(c, 'nascido', 'nascida')} a ${dt(c.p.b, pick(['f', 'w']))}`; }, 'leap_day_birth'],
  ],
  marr: [
    ['1930', '1971', c => { const x = c.wed(); return `${g(c, 'casado', 'casada')} com ${c.p.s.n}, como consta da certidão de casamento de ${dt(x, c.ds)}`; }], ['1930', '1971', c => { const x = c.wed(); return `${g(c, 'casado', 'casada')} em ${dt(x, 'f')} com ${c.p.s.n}, segundo o costume do país`; }],
    ['1930', '1971', c => { const x = c.wed(); return `${g(c, 'casado', 'casada')} com ${c.p.s.n}, no regime da comunhão de bens, por casamento registado a ${dt(x, 'f')}`; }],
  ],
  poa: [
    ['1930', '1971', c => `por seu bastante procurador ${man(c.p.h).n}, com procuração outorgada a ${c.past(0, 2)}`], ['1930', '1971', c => `por seu procurador ${man(c.p.h).n}, nos termos da procuração de ${c.past(0, 2)}, que foi exibida`], ['1930', '1971', c => `por ${man(c.p.h).n}, advogado, a quem conferiu poderes por procuração passada em ${c.past(0, 3)}`],
  ],
  title: [
    ['1930', '1971', c => `por escritura de ${c.owned(2, 24)}, lavrada a fls. ${int(2, 98)} do livro n.º ${int(100, 400)} ${c.same()}`], ['1930', '1971', c => `por carta de arrematação passada em ${c.owned(2, 24)}`], ['1930', '1971', c => `por partilha no inventário de seu pai, homologada por sentença de ${c.owned(2, 24)}`], ['1930', '1971', c => `por doação de sua tia, conforme a escritura de ${c.owned(2, 20)}`], ['1930', '1971', c => `por compra feita a ${man(chance(.5)).n}, em ${c.owned(2, 20)}`],
    ['1930', '1971', () => pick([`por sucessão de seu pai, a quem coubera pelo testamento do avô, aprovado em ${dt(between(D(1861, 1, 2), D(1889, 12, 28)), 'f')}`, `por herança de seus maiores, que o tinham por aforamento concedido no reinado de D. Luís, por carta de ${dt(between(D(1863, 1, 2), D(1888, 12, 28)), 'f')}`, `por herança de seus maiores, que o compraram por escritura feita em Nova Goa a ${dt(between(D(1866, 1, 2), D(1899, 12, 28)), 'w')}`]), 'nineteenth_century_title'],
    ['1962-07', '1971', () => { const o = between(D(1919, 2, 1), D(1939, 11, 30)); return pick([`por herança de seu pai, que o comprara por escritura lavrada em Nova Goa, Estado da Índia, a ${dt(o, 'f')}`, `por sucessão de seu pai, a quem fora dado por título da Fazenda do Estado da Índia, passado em Nova Goa a ${dt(o, 'w')}`]); }, 'old_place_names_recited'],
  ],
};

// ---------- the forged kinds ----------
const W = 'https://en.wikipedia.org/wiki/';
const F = (t, q) => ({ t, q: q || t });
const fut = (c, a, b) => addD(c.outer, int(a, b)); // a date after the deed's own date
const BAD = c => { const y = c.d.y - int(2, 14); const y2 = y % 4 === 0 ? y - 1 : y; return pick([D(y, 6, 31), D(y, 4, 31), D(y, 9, 31), D(y, 11, 31), D(y, 2, 30), D(y2, 2, 29)]); };
const KINDS = [
  // countries, states, cities
  { id: 'pakistan_before_1947', slot: 'res', from: '1931-03', to: '1945-12', src: W + 'Pakistan', when: '14 August 1947', why: 'Pakistan came into being on 14 August 1947', v: [() => F('em Carachi, Paquistão'), () => F('na cidade de Lahore, Paquistão', 'Lahore, Paquistão'), () => F('em Carachi, no Paquistão'), () => F('em Quetta, Paquistão'), () => F('em Carachi, no bairro de Sadar, Paquistão')] },
  { id: 'karnataka_before_1973', slot: 'res', from: '1933', to: '1970-12', src: W + 'Karnataka', when: '1 November 1973', why: 'Mysore State was renamed Karnataka on 1 November 1973', v: [() => F('em Carwar, Estado de Karnataka'), () => F('em Belgão, Karnataka'), () => F('em Hubli, Estado de Karnataka, União Indiana', 'Estado de Karnataka'), () => F('em Dharwar, Karnataka'), () => F('em Ancolá, distrito de Canará do Norte, Karnataka', 'Karnataka')] },
  { id: 'maharashtra_before_1960', slot: 'res', from: '1932', to: '1958-12', src: W + 'Maharashtra', when: '1 May 1960', why: 'the State of Maharashtra was created on 1 May 1960', v: [() => F('em Poona, Estado de Maharashtra'), () => F('em Kolhapur, no Estado de Maharashtra', 'Estado de Maharashtra'), () => F('em Ratnagiri, Estado de Maharashtra'), () => F('em Vengurlá, Estado de Maharashtra'), () => F('em Bombaim, capital do Estado de Maharashtra', 'capital do Estado de Maharashtra')] },
  { id: 'tanzania_before_1964', slot: 'res', from: '1932', to: '1962-12', src: W + 'Tanzania', when: '29 October 1964', why: 'the name Tanzania was adopted on 29 October 1964', v: [() => F('em Dar-es-Salam, Tanzânia'), () => F('em Zanzibar, República Unida da Tanzânia', 'República Unida da Tanzânia'), () => F('em Tanga, Tanzânia'), () => F('em Arusha, Tanzânia'), () => F('na cidade de Dar-es-Salam, na Tanzânia', 'na Tanzânia')] },
  { id: 'mumbai_before_1995', slot: 'res', from: '1933', to: '1970-12', src: W + 'Mumbai', when: 'November 1995', why: 'Bombay was officially renamed Mumbai in November 1995', v: [() => F('em Dadar, Mumbai'), () => F('na cidade de Mumbai, antiga Bombaim', 'Mumbai, antiga Bombaim'), () => F('em Mazagão, Mumbai'), () => F('em Bandra, Mumbai (antiga Bombaim)', 'Mumbai (antiga Bombaim)'), () => F('na cidade de Mumbai, em Girgaum', 'cidade de Mumbai')] },
  { id: 'north_south_goa_district', slot: 'loc', from: '1932', to: '1970-12', src: W + 'North_Goa_district', when: '30 May 1987', why: 'Goa was one district until it was split into North Goa and South Goa on 30 May 1987', v: [
    c => { const s = ns(c); return F(`na aldeia de ${c.P.vill}, concelho ${concDe(c.P.conc)}, distrito de Goa ${s}`, `distrito de Goa ${s}`); }, c => { const s = ns(c); return F(`na freguesia de ${c.P.vill}, distrito de ${s === 'Norte' ? 'North' : 'South'} Goa`, `distrito de ${s === 'Norte' ? 'North' : 'South'} Goa`); }, c => { const s = ns(c); return F(`em ${c.P.vill}, da comarca ${COMARCA[c.P.conc]}, distrito de Goa ${s}`, `distrito de Goa ${s}`); },
    c => { const s = ns(c); return F(`na aldeia de ${c.P.vill}, concelho ${concDe(c.P.conc)}, no distrito do ${s} de Goa, um dos dois em que se divide Goa`, `distrito do ${s} de Goa, um dos dois em que se divide Goa`); }, c => { const s = ns(c); return F(`em ${c.P.vill}, concelho ${concDe(c.P.conc)}, distrito de Goa-${s}`, `distrito de Goa-${s}`); }] },
  { id: 'dharbandora_taluka', slot: 'loc', from: '1932', to: '1970-12', src: W + 'Dharbandora_taluka', when: '4 April 2011', why: 'Dharbandora became a taluka of its own on 4 April 2011; before that these villages were in Sanguem', conc: { 'Sanguém': DARB }, v: [
    c => F(`na aldeia de ${c.P.vill}, concelho de Darbandorá`, 'concelho de Darbandorá'), c => F(`na freguesia de ${c.P.vill}, taluka de Dharbandora, distrito de Goa`, 'taluka de Dharbandora'), c => F(`em ${c.P.vill}, do concelho de Dharbandorá, distrito de Goa`, 'concelho de Dharbandorá'), c => F(`na aldeia de ${c.P.vill}, concelho de Darbandorá, distrito de Goa`, 'concelho de Darbandorá'), c => F(`na aldeia de ${c.P.vill}, do novo concelho de Darbandorá`, 'novo concelho de Darbandorá')] },
  // money
  { id: 'rupee_sign', slot: 'money', from: '1933', to: '1970-12', skip: ['1958-12', '1962-06'], src: W + 'Indian_rupee_sign', when: '2010', why: 'the rupee sign was adopted in 2010', cur: 'sign', v: [0, 0, 0, 0, 0] },
  { id: 'escudo_before_1959', slot: 'money', from: '1932', to: '1956-12', src: W + 'Portuguese_Indian_escudo', when: '1 January 1959', why: 'the money of Portuguese India was the rupia until the escudo replaced it on 1 January 1959', cur: 'escudo', v: [0, 0, 0, 0, 0] },
  { id: 'rbi_500_note', slot: 'manner', from: '1962-08', to: '1970-12', src: W + 'Indian_500-rupee_note', when: '1987', why: 'the 500-rupee note was introduced in 1987', big: true, v: [() => F('em notas de quinhentas rupias do Reserve Bank of India', 'notas de quinhentas rupias do Reserve Bank of India'), () => F('em notas de 500 rupias do Reserve Bank of India', 'notas de 500 rupias do Reserve Bank of India'), () => F('em notas de cem e de quinhentas rupias do Reserve Bank of India', 'de quinhentas rupias do Reserve Bank of India'), () => F('inteiramente em notas de Rs. 500 do Reserve Bank of India', 'notas de Rs. 500 do Reserve Bank of India'), () => F('em notas indianas de quinhentas rupias, do Reserve Bank', 'notas indianas de quinhentas rupias')] },
  { id: 'sbi_before_1955', slot: 'manner', from: '1932', to: '1954-12', src: W + 'State_Bank_of_India', when: '1 July 1955', why: 'the Imperial Bank of India became the State Bank of India on 1 July 1955', v: [() => F('por cheque sobre o State Bank of India, agência de Belgão', 'State Bank of India'), () => F('por letra sacada sobre o State Bank of India, de Bombaim', 'State Bank of India, de Bombaim'), () => F('por cheque do State Bank of India, agência de Carwar', 'State Bank of India, agência de Carwar'), () => F('por ordem de pagamento do State Bank of India, de Poona', 'State Bank of India, de Poona'), () => F('por cheque visado do State Bank of India', 'cheque visado do State Bank of India')] },
  // laws, courts, offices
  { id: 'civil_code_1966_early', slot: 'law', from: '1932', to: '1965-12', src: W + 'Portuguese_Civil_Code', when: 'approved November 1966, in force 1 June 1967', why: 'the new Portuguese Civil Code was approved in November 1966 and came into force on 1 June 1967', v: [
    () => F('Em tudo o que aqui não vai previsto se regerão as partes pelas disposições do Código Civil de 1966.', 'Código Civil de 1966'), () => F('A este acto são aplicáveis as disposições do Código Civil aprovado pelo Decreto-Lei n.º 47 344, que os outorgantes declararam conhecer.', 'Código Civil aprovado pelo Decreto-Lei n.º 47 344'), () => F('No omisso regula o Código Civil Português aprovado em 25 de Novembro de 1966.', 'Código Civil Português aprovado em 25 de Novembro de 1966'),
    () => F('Ficam as partes sujeitas às regras do Decreto-Lei n.º 47344, que aprovou o novo Código Civil, em substituição do de 1867.', 'Decreto-Lei n.º 47344, que aprovou o novo Código Civil'), () => F('Os outorgantes invocam os preceitos do Código Civil de mil novecentos e sessenta e seis, com renúncia de quaisquer outros.', 'Código Civil de mil novecentos e sessenta e seis')] },
  { id: 'mundkar_act_1975', slot: 'law', from: '1934', to: '1970-12', src: 'https://www.casemine.com/act/in/5a9ccc5b4a9326534781217b', when: 'Act of 1975, in force 12 March 1976', why: 'the Mundkars (Protection from Eviction) Act is of 1975, in force from 12 March 1976', v: [
    () => F('Ficam ressalvados os direitos dos mundcares nos termos do Mundkars (Protection from Eviction) Act.', 'Mundkars (Protection from Eviction) Act'), () => F('No prédio há uma casa de mundcar, cujo morador goza da protecção do Mundkar Act de 1975.', 'Mundkar Act de 1975'), () => F('Declararam as partes que nenhum mundcar requereu a compra da sua casa ao abrigo da Lei dos Mundcares de 1975.', 'Lei dos Mundcares de 1975'),
    () => F('Do prédio não faz parte a casa do mundcar, já registada em nome deste segundo o Goa, Daman and Diu Mundkars Act.', 'Goa, Daman and Diu Mundkars Act'), () => F('Não há mundcares no prédio para os efeitos da lei de protecção contra o despejo dos mundcares, de 1975.', 'lei de protecção contra o despejo dos mundcares, de 1975')] },
  { id: 'bombay_high_court_goa_bench', slot: 'court', from: '1934', to: '1970-12', src: W + 'Bombay_High_Court', when: '30 October 1982', why: 'the Bombay High Court has had a bench at Panaji only since 30 October 1982', v: [
    c => F(`O direito ao prédio foi reconhecido por sentença da comarca, confirmada pelo High Court of Bombay at Goa em ${c.past(1, 6)}.`, 'High Court of Bombay at Goa'), c => F(`Sobre a posse do prédio correu acção, julgada a final pelo Tribunal Superior de Bombaim, secção de Goa, em ${c.past(1, 6)}.`, 'Tribunal Superior de Bombaim, secção de Goa'), c => F(`A sentença de ${c.past(1, 6)} passou em julgado no Tribunal Superior de Bombaim, com sede em Pangim para os feitos de Goa.`, 'Tribunal Superior de Bombaim, com sede em Pangim para os feitos de Goa'),
    c => F(`O litígio com os vizinhos findou por acórdão da Bancada de Pangim do High Court de Bombaim, de ${c.past(1, 6)}.`, 'Bancada de Pangim do High Court de Bombaim'), c => F(`O prédio está livre de pleitos, como mostra a certidão da secretaria do Bombay High Court, Goa Bench, de ${c.past(0, 1)}.`, 'Bombay High Court, Goa Bench')] },
  { id: 'indian_sub_registrar_before_1961', slot: 'court', from: '1932', to: '1960-12', src: 'https://indiacode.nic.in/bitstream/123456789/18876/1/a1908-16.pdf', when: 'Regulation 11 of 1963', why: 'the Indian Registration Act was extended to Goa only by Regulation 11 of 1963; under Portuguese rule Goa had no Indian Sub-Registrar', v: [
    c => F(`O prédio está registado no Sub-Registrar Office ${c.P.conc === 'Ilhas' ? 'das Ilhas' : 'de ' + c.P.conc} sob o n.º ${int(12, 987)}.`, 'Sub-Registrar Office'), c => F(`A inscrição de propriedade foi feita, segundo o Indian Registration Act, perante o Sub-Registrar do concelho, em ${c.past(1, 9)}.`, 'segundo o Indian Registration Act, perante o Sub-Registrar do concelho'), c => F(`O título anterior foi apresentado ao Sub-Registrar ${concDe(c.P.conc)} e registado no Book I, sob o n.º ${int(12, 987)}.`, 'Sub-Registrar ' + concDe(c.P.conc)),
    c => F(`O prédio acha-se livre de encargos, conforme o certificado passado neste concelho pelo Civil Registrar-cum-Sub-Registrar em ${c.past(0, 1)}.`, 'Civil Registrar-cum-Sub-Registrar'), c => F(`A transmissão está registada neste concelho nos termos do Indian Registration Act de 1908, sob o n.º ${int(12, 987)}.`, 'registada neste concelho nos termos do Indian Registration Act de 1908')] },
  { id: 'governor_general_after_1961', slot: 'court', from: '1963-06', to: '1970-12', src: W + 'List_of_governors_of_Portuguese_India', when: 'office abolished 19 December 1961', why: 'the office of Governor-General of the Estado da Índia ended on 19 December 1961', v: [
    c => F(`A transmissão foi autorizada por despacho do Governador-Geral do Estado da Índia de ${c.pastFrom('1962-09', 'f')}, por ser o prédio foreiro à Fazenda.`, 'despacho do Governador-Geral do Estado da Índia'), c => F(`O aforamento foi concedido por portaria do actual Governador-Geral do Estado da Índia, de ${c.pastFrom('1962-09', 'f')}.`, 'actual Governador-Geral do Estado da Índia'), c => F(`Sua Excelência o Governador-Geral do Estado da Índia deu o seu consentimento à venda por ofício de ${c.pastFrom('1962-09', 'f')}.`, 'Governador-Geral do Estado da Índia deu o seu consentimento'),
    c => F(`O foro foi remido por alvará do Governo-Geral do Estado da Índia, passado em Pangim a ${c.pastFrom('1962-09', 'f')}.`, 'alvará do Governo-Geral do Estado da Índia'), c => F(`A dispensa de hasta pública foi dada pelo Governador-Geral, em conselho, por despacho de ${c.pastFrom('1962-09', 'f')}.`, 'dada pelo Governador-Geral, em conselho')] },
  // institutions, companies, works
  { id: 'konkan_railway', slot: 'bound', from: '1932', to: '1970-12', src: W + 'Guntakal%E2%80%93Vasco_da_Gama_section', when: 'corporation 19 July 1990; line opened 1998', why: 'the Konkan Railway dates from 1990 and its line through Goa opened in the later 1990s', conc: RAIL, v: [() => F('a linha férrea do Concão, da Konkan Railway', 'linha férrea do Concão, da Konkan Railway'), () => F('a linha do Konkan Railway'), () => F('o terreno expropriado para o Caminho de Ferro do Concão', 'Caminho de Ferro do Concão'), () => F('a via férrea da Konkan Railway Corporation', 'Konkan Railway Corporation'), () => F('a linha férrea do Concão, de Bombaim a Mangalor', 'linha férrea do Concão, de Bombaim a Mangalor')] },
  { id: 'dabolim_airport_before_1955', slot: 'bound', from: '1932', to: '1952-12', src: W + 'Dabolim_Airport', when: '1955', why: 'Dabolim airport was built in 1955', conc: { 'Mormugão': ['Dabolim', 'Chicalim', 'Sancoale'] }, v: [() => F('a estrada que conduz ao aeroporto de Dabolim', 'aeroporto de Dabolim'), () => F('o terreno do aeroporto de Dabolim', 'aeroporto de Dabolim'), () => F('a vedação do aeródromo de Dabolim', 'aeródromo de Dabolim'), () => F('a pista de aterragem de Dabolim', 'pista de aterragem de Dabolim'), () => F('o caminho que vai para a aerogare de Dabolim', 'aerogare de Dabolim')] },
  { id: 'saint_joseph_vaz', slot: 'bound', from: '1932', to: '1970-12', src: W + 'Joseph_Vaz', when: 'beatified 1995, canonised 14 January 2015', why: 'Joseph Vaz was beatified in 1995 and canonised on 14 January 2015', conc: { 'Mormugão': ['Sancoale', 'Cortalim', 'Velsão'], 'Salsete': ['Benaulim', 'Raia', 'Verná'], 'Ilhas': ['Batim', 'Goa Velha'] }, v: [() => F('a capela de São José Vaz'), () => F('o adro da igreja de São José Vaz', 'igreja de São José Vaz'), () => F('a ermida de S. José Vaz', 'S. José Vaz'), () => F('o caminho do santuário de São José Vaz', 'santuário de São José Vaz'), () => F('o terreno da capela do Santo José Vaz', 'Santo José Vaz')] },
  { id: 'goa_university', slot: 'prof', from: '1933', to: '1970-12', src: W + 'Goa_University', when: 'law signed 1 December 1984, opened 1985', why: 'Goa University was set up in 1984-85', v: [c => F(g(c, 'licenciado em Direito pela Universidade de Goa', 'licenciada em Direito pela Universidade de Goa'), 'Universidade de Goa'), c => F(g(c, 'professor da Universidade de Goa', 'professora da Universidade de Goa'), 'Universidade de Goa'), c => F(g(c, 'engenheiro diplomado pela Goa University', 'diplomada pela Goa University'), 'Goa University'), c => F(g(c, 'bacharel em Comércio pela Universidade de Goa', 'bacharel em Comércio pela Universidade de Goa'), 'bacharel em Comércio pela Universidade de Goa'), c => F(g(c, 'funcionário da Universidade de Goa', 'funcionária da Universidade de Goa'), 'Universidade de Goa')] },
  // identity papers, codes, numbers
  { id: 'aadhaar', slot: 'id', from: '1934', to: '1970-12', src: W + 'Aadhaar', when: 'first number September 2010', why: 'the first Aadhaar number was issued in September 2010', v: [c => F(`${g(c, 'portador', 'portadora')} do cartão Aadhaar n.º 0000 1111 ${int(1000, 9999)}`, 'cartão Aadhaar'), c => F(`com o número Aadhaar 0000-0000-${int(1000, 9999)}`, 'número Aadhaar'), c => F(`cuja identidade verifiquei pelo Aadhaar n.º 000011112${int(100, 999)}`, 'Aadhaar'), c => F(`${g(c, 'titular', 'titular')} do cartão de identidade da UIDAI n.º 0000 0000 ${int(1000, 9999)}`, 'cartão de identidade da UIDAI'), c => F(`${g(c, 'identificado', 'identificada')} pelo cartão Aadhar 1111 0000 ${int(1000, 9999)}`, 'cartão Aadhar')] },
  { id: 'pan', slot: 'id', from: '1934', to: '1970-12', src: W + 'Permanent_account_number', when: '1972', why: 'the Permanent Account Number was first issued in 1972', v: [() => F('com o PAN n.º XXXXX0000X', 'PAN n.º XXXXX0000X'), c => F(`${g(c, 'portador', 'portadora')} do cartão PAN ZZZZZ0000Z`, 'cartão PAN ZZZZZ0000Z'), c => F(`contribuinte com o Permanent Account Number XXXXX0001X`, 'Permanent Account Number'), c => F(`${g(c, 'inscrito', 'inscrita')} no Income Tax Department com o PAN ZZZZZ0002Z`, 'Income Tax Department com o PAN ZZZZZ0002Z'), c => F(`com o número de conta permanente (PAN) XXXXX0003X`, 'número de conta permanente (PAN)')] },
  { id: 'pin_code', slot: 'contact', from: '1934', to: '1970-12', src: W + 'Postal_Index_Number', when: '15 August 1972', why: 'the six-digit postal PIN code was introduced on 15 August 1972', v: [
    c => { const n = int(501, 899); return F(`Para receber quaisquer avisos, indicam as partes a casa n.º ${int(3, 260)}, em ${c.P.vill}, PIN 403${n}.`, 'PIN 403' + n); }, c => F(`Os avisos serão dirigidos ao escritório do Dr. ${man(false).n}, em Margão, código postal 403 601.`, 'código postal 403 601'), c => { const n = int(501, 899); return F(`Toda a correspondência será enviada em carta registada para ${c.P.vill}, Goa - 403 ${n}.`, 'Goa - 403 ' + n); }, c => F(`A correspondência será dirigida a ${man(false).n}, Rua do Forno, Bombaim 400 002.`, 'Bombaim 400 002'), c => F(`Para os avisos fica indicada a casa comercial de ${man(true).n}, em Mapuçá, Pin Code 403507.`, 'Pin Code 403507')] },
  // technology
  { id: 'mobile_phone', slot: 'contact', from: '1934', to: '1970-12', src: W + 'Telecommunications_in_India', when: '15 August 1995', why: 'mobile telephone service began in India on 15 August 1995', v: [
    () => F(`Os avisos entre as partes poderão ser feitos pelo telemóvel n.º 00000 ${int(10000, 99999)}.`, 'telemóvel'), c => F(`Para os avisos fica indicada a casa comercial de ${man(true).n}, em Margão, telemóvel +91 00000 ${int(10000, 99999)}.`, 'telemóvel +91'), () => F(`Para receber quaisquer avisos, indicou o primeiro outorgante o seu número de telefone móvel, 0000${int(100000, 999999)}.`, 'telefone móvel'), c => F(`Os avisos serão dirigidos ao escritório do Dr. ${man(false).n}, em Margão, ou por mensagem para o seu telemóvel.`, 'por mensagem para o seu telemóvel'), () => F(`Para as comunicações entre as partes serve o telefone celular n.º 00000-${int(10000, 99999)}.`, 'telefone celular')] },
  { id: 'gps_coordinates', slot: 'note', from: '1934', to: '1970-12', src: W + 'Global_Positioning_System', when: 'project 1973, civilian use 1988', why: 'the GPS project began in 1973 and was opened to civilians in 1988', v: [
    c => F(`O prédio foi medido pelo agrimensor ${man(chance(.5)).n}, que lhe tomou as coordenadas GPS, juntas à planta.`, 'coordenadas GPS'), () => F(`Os limites acham-se assinalados por marcos, levantados por GPS nas posições 15,${int(3000, 6000)} N e 73,${int(8000, 9900)} E.`, 'levantados por GPS'), () => F('Da planta junta, na escala de 1:1000, constam as coordenadas dos marcos obtidas por satélite.', 'coordenadas dos marcos obtidas por satélite'), () => F(`Do croquis junto constam as medidas do terreno e os seus vértices no sistema WGS 84.`, 'sistema WGS 84'), c => F(`O agrimensor ${man(chance(.5)).n} confirmou as extremas com aparelho de GPS, em presença dos vizinhos.`, 'aparelho de GPS')] },
  // land-record and planning terms
  { id: 'coastal_regulation_zone', slot: 'note', from: '1934', to: '1970-12', src: W + 'Coastal_Regulation_Zone', when: 'February 1991', why: 'Coastal Regulation Zones were first notified in February 1991', conc: COAST, v: [() => F('A faixa do terreno junto à praia fica sujeita às restrições da zona CRZ-III.', 'zona CRZ-III'), () => F('Uma parte do prédio cai na Coastal Regulation Zone, onde não é permitido construir.', 'Coastal Regulation Zone'), () => F('O prédio dista mais de duzentos metros da preamar, ficando fora da zona CRZ.', 'zona CRZ'), () => F('Foram as partes advertidas de que o terreno está abrangido pela Zona de Regulação Costeira (CRZ).', 'Zona de Regulação Costeira (CRZ)'), () => F('A vedação junto ao mar carece de licença da Goa Coastal Zone Management Authority.', 'Goa Coastal Zone Management Authority')] },
  { id: 'regional_plan', slot: 'note', from: '1934', to: '1970-12', src: 'https://www.rgplan.com/articles/Regional%20Plan%20of%20GOA%202001%20A.D..pdf', when: 'under the 1974 Act, in force December 1986', why: 'the first Regional Plan for Goa was made under the 1974 planning Act and applied from December 1986', v: [() => F('O prédio está incluído na zona de povoação S-2 do Plano Regional de Goa.', 'Plano Regional de Goa'), () => F('No Regional Plan for Goa 2001 o terreno figura como zona de pomar.', 'Regional Plan for Goa 2001'), () => F('O terreno está classificado como de povoação no Plano Regional de Goa 2021.', 'Plano Regional de Goa 2021'), () => F('A repartição de Town and Country Planning certificou que o terreno é zona de povoação segundo o plano regional em vigor.', 'Town and Country Planning certificou que o terreno é zona de povoação segundo o plano regional'), () => F('A conversão do terreno para construção foi concedida de harmonia com o Regional Plan de Goa.', 'Regional Plan de Goa')] },
  // dates that contradict each other
  { id: 'birth_after_deed', slot: 'birth', from: '1932', to: '1970-12', src: W + 'Birth_certificate', when: 'any', why: 'the party is said to have been born after the date of the deed', v: [0, 1, 2, 3, 4].map(i => c => { const x = fut(c, 200, 365 * [2, 6, 12, 4, 9][i]), s = dt(x, i % 2 ? 'w' : 'f'); return i === 3 && !c.p.h ? F(`${g(c, 'baptizado', 'baptizada')} a ${s} na igreja de ${c.vill()}`, s) : F(`${g(c, 'nascido', 'nascida')} ${i === 1 ? 'em' : 'a'} ${s}`); }) },
  { id: 'marriage_after_deed', slot: 'marr', from: '1932', to: '1970-12', src: W + 'Marriage_certificate', when: 'any', why: 'the deed cites a marriage that took place after the date of the deed', v: [0, 1, 2, 3, 4].map(i => c => { const x = fut(c, 60, 365 * [1, 3, 8, 5, 2][i]), s = dt(x, i % 2 ? 'w' : 'f'), a = g(c, 'casado', 'casada'); return F([`${a} com ${c.p.s.n}, como consta da certidão de casamento de ${s}`, `${a} em ${s} com ${c.p.s.n}, segundo o costume do país`, `${a} com ${c.p.s.n}, no regime da comunhão de bens, por casamento registado a ${s}`, `${a} com ${c.p.s.n}, como consta do assento de casamento de ${s}`, `${a} com ${c.p.s.n} desde ${s}`][i], s); }) },
  { id: 'title_after_deed', slot: 'title', from: '1932', to: '1970-12', src: W + 'Nemo_dat_quod_non_habet', when: 'any', why: 'the title by which the owner holds the land is dated after the deed that disposes of it', v: [0, 1, 2, 3, 4].map(i => c => { const x = fut(c, 90, 365 * [2, 5, 10, 1, 7][i]), s = dt(x, i % 2 ? 'w' : 'f'); return F([`por escritura de ${s}, lavrada a fls. ${int(2, 98)} do livro n.º ${int(100, 400)} ${c.same()}`, `por carta de arrematação passada em ${s}`, `por partilha no inventário de seu pai, homologada por sentença de ${s}`, `por doação de sua tia, conforme a escritura de ${s}`, `por compra feita a ${man(chance(.5)).n}, em ${s}`][i], s); }) },
  { id: 'power_after_deed', slot: 'poa', from: '1932', to: '1970-12', src: W + 'Power_of_attorney', when: 'any', why: 'the agent acts under a power of attorney dated after the deed', v: [0, 1, 2, 3, 4].map(i => c => { const x = fut(c, 20, [90, 400, 900, 200, 1500][i]), s = dt(x, i % 2 ? 'w' : 'f'), m = man(c.p.h).n; return F([`por seu bastante procurador ${m}, com procuração outorgada a ${s}`, `por seu procurador ${m}, nos termos da procuração de ${s}, que foi exibida`, `por ${m}, advogado, a quem conferiu poderes por procuração passada em ${s}`, `por seu bastante procurador ${m}, com procuração outorgada a ${s}`, `por ${m}, seu irmão, segundo a procuração feita em ${s}`][i], s); }) },
  { id: 'impossible_day', slot: ['title', 'marr', 'poa', 'title', 'court'], from: '1934', to: '1970-12', src: W + 'Gregorian_calendar', when: 'any', why: 'the calendar has no such day', v: [
    c => { const s = dt(BAD(c), 'f'); return F(`por escritura de ${s}, lavrada a fls. ${int(2, 98)} do livro n.º ${int(100, 400)} ${c.same()}`, s); }, c => { const s = dt(BAD(c), 'w'); return F(`${g(c, 'casado', 'casada')} com ${c.p.s.n}, como consta da certidão de casamento de ${s}`, s); }, c => { const x = BAD(c); x.y = c.d.y - 1; if (x.m === 2) x.d = 30; const s = dt(x, 'f'); return F(`por seu bastante procurador ${man(c.p.h).n}, com procuração outorgada a ${s}`, s); },
    c => { const s = dt(BAD(c), 'w'); return F(`por carta de arrematação passada em ${s}`, s); }, c => { const s = dt(BAD(c), 'f'); return F(`A inscrição de propriedade foi feita na Conservatória da comarca em ${s}, sob o n.º ${dots(int(900, 29000))}.`, s); }] },
];
function ns(c) { return ['Ilhas', 'Bardez', 'Perném', 'Bicholim', 'Satari', 'Pondá'].includes(c.P.conc) ? 'Norte' : 'Sul'; }

// ---------- the deed context ----------
const lo = s => num(parse(s.length === 4 ? s + '-01-01' : s + '-01'));
const hi = s => num(s.length === 4 ? D(+s, 12, 31) : D(...s.split('-').map(Number), 31));
class Ctx {
  constructor(o) { Object.assign(this, o); this.outer = this.outer || this.d; this.err = null; this.used = false; this.ds = pick(['f', 'f', 'w', 'b']); this.mf = int(0, 3); this.af = int(0, 3); }
  get era() { const n = num(this.d); return n < num(D(1959, 1, 1)) ? 'R' : n < num(D(1961, 12, 19)) ? 'E' : 'I'; }
  vill() { return pick(VIL[this.P.conc].filter(v => v !== 'Darbandorá')); }
  past(a, b) { let x = addD(this.d, -int(a * 365 + 12, b * 365 + 200)); if (this.titleD && num(x) <= num(this.titleD)) { const u = addD(this.titleD, 4), v = addD(this.d, -3); x = num(u) < num(v) ? between(u, v) : v; } return dt(x, this.ds); }
  // date of an earlier title: before the deed (or the earlier act it recites), when the owner was of age
  owned(a, b) { const end = this.before || this.d; let x = addD(end, -int(a * 365 + 12, b * 365 + 200)); const o = this.own; if (o && num(x) < num(D(o.b.y + 21, 12, 31))) x = between(D(o.b.y + 21, 12, 31), addD(end, -40)); this.titleD = x; return dt(x, this.ds); }
  same() { return this.off ? 'do mesmo cartório' : 'do cartório da comarca'; }
  city() { return this.d.y < 1945 ? 'Nova Goa' : 'Pangim'; }
  x(t) { return this.brief ? '' : t; } // a passage of common form that shorter deeds leave out
  round(v) { const k = this.big ? 500 : this.era === 'I' ? 100 : 50; return Math.max(k === 50 ? 100 : k, Math.ceil(v / k) * k); }
  pastFrom(s, st) { const a = parse(s + '-05'), b = addD(this.d, -9); return dt(between(a, b), st || 'f'); }
  wed() { const p = this.p, a = D(p.b.y + 21, 3, 1), z = addD(this.d, -400), b = D(p.b.y + 34, 11, 1); return between(a, num(b) < num(z) ? b : z); }
  // one slot: the forged or the marked filler goes in once, everything else is drawn from the pool that fits the date
  slot(name) {
    if (this.focus === name && !this.used) {
      this.used = true;
      if (this.kind) { const r = this.kind.v[this.vi](this); this.err = { q: r.q }; return r.t; }
      if (this.tag) { const e = POOL[name].find(x => x[3] === this.tag); return e[2](this); }
    }
    const n = num(this.d), n2 = num(this.outer), ok = POOL[name].filter(e => !e[3] && lo(e[0]) <= n && n2 <= hi(e[1]) && (!e[4] || e[4](this)));
    // no filler twice in one deed
    const fresh = ok.filter(e => !this.seen.has(e)); const e = pick(fresh.length ? fresh : ok); this.seen.add(e);
    return e[2](this);
  }
  has(name, p = .4) { return (this.focus === name && !this.used) || (name !== this.focus && chance(this.brief ? p / 6 : this.long ? p * 1.9 : p)); }
  opt(name, p) { return this.has(name, p) ? this.slot(name) + ' ' : ''; }
  money(v, form) { // form: 0 words, 1 figures, 2 both
    const cur = this.focus === 'money' && this.kind ? this.kind.cur : null;
    if (form === undefined) form = this.mf === 3 ? 2 : this.mf;
    if (cur === 'sign') form = form === 0 ? 2 : form;
    let fig, wd; const era = cur === 'escudo' ? 'E' : this.era;
    if (era === 'E') { const x = cur ? v * 6 : v; fig = `${dots(x)}$00`; wd = `${words(x)} escudos`; }
    else if (era === 'R') { const t = v % 7 === 0 ? 8 : 0; fig = `${cur === 'sign' ? '₹' : this.rs} ${dots(v)}-${String(t).padStart(2, '0')}-00`; wd = `${words(v, true)} rupias${t ? ' e oito tangas' : ''}`; }
    else { const t = this.tag === 'indian_rupees_and_paise' ? pick([25, 50, 75]) : 0, np = num(this.d) < num(D(1964, 6, 1)) ? 'novos paise' : 'paise'; fig = `${cur === 'sign' ? '₹' : 'Rs.'} ${dots(v)},${String(t).padStart(2, '0')}`; wd = `${words(v, true)} rupias${t ? ` e ${words(t)} ${np}` : ''}`; if (t && form === 1) form = 2; }
    let s = form === 0 ? wd : form === 1 ? fig + (era === 'E' ? '' : '') : `${fig} (${wd})`;
    if (era === 'E' && form !== 1 && !this.used && this.focus === 'money') s += ', moeda corrente neste Estado da Índia,';
    if (this.focus === 'money' && !this.used) { this.used = true; if (this.kind) this.err = { q: cur === 'sign' ? `₹ ${dots(v)}` : s.replace(/,$/, '') }; }
    return s;
  }
  area(v, form) { if (form === undefined) form = this.af; return [`${dots(v)} metros quadrados`, `${words(v)} metros quadrados`, `${dots(v)} m²`, `${v} (${words(v)}) metros quadrados`][form]; }
  mkPerson(hindu, f) { const p = f ? woman(hindu) : man(hindu); p.b = between(D(this.d.y - 68, 1, 3), D(this.d.y - 30, 12, 20)); p.s = f ? man(hindu) : woman(hindu); return p; }
  // describe a party; ord says which facts this style of notary gives, and in what order
  desc(p, ord) {
    this.p = p; const o = [];
    const special = this.focus === 'birth' && !this.used && ord.includes('birth') && (this.kind || this.tag); // no dated marriage beside a special birth date
    for (const k of ord) {
      if (k === 'marr') { if (!special && this.has('marr', .35)) o.push(this.slot('marr')); else o.push(pick([g(this, 'casado', 'casada'), g(this, 'viúvo', 'viúva'), `${g(this, 'casado', 'casada')} com ${p.s.n}`])); }
      else if (k === 'birth') { if (this.has('birth', .4)) o.push(this.slot('birth')); else if (chance(this.brief ? .15 : .6)) o.push(`de ${words(this.d.y - p.b.y - 1)} anos de idade`.replace(/^de um anos/, 'de um ano')); }
      else if (k === 'prof') { if (!this.brief || this.has('prof', 3)) o.push(this.slot('prof')); }
      else if (k === 'res') o.push(`${pick([g(this, 'morador', 'moradora'), 'residente'])} ${this.slot('res')}`);
      else if (k === 'nat') o.push(`natural de ${this.vill()}`);
      else if (k === 'id') { if (this.has('id', .3)) o.push(this.slot('id')); }
      else if (k === 'poa') { if (this.has('poa', .2)) o.push(`aqui ${g(this, 'representado', 'representada')} ${this.slot('poa')}`); }
    }
    return `${p.n}, ${o.join(', ')}`;
  }
  // two parties described in random order, so that the special filler can fall on either
  two(p1, p2, ord1, ord2) { let a, b; if (chance(.5)) { a = this.desc(p1, ord1); b = this.desc(p2, ord2 || ord1); } else { b = this.desc(p2, ord2 || ord1); a = this.desc(p1, ord1); } return [a, b]; }
  owner(p) { this.own = p; return this; }
  nb() { return pick([() => `o prédio de ${man(chance(.5)).n}`, () => `a propriedade de ${woman(chance(.4)).n}`, () => `os herdeiros de ${man(chance(.5)).n}`, () => `a várzea de ${man(chance(.5)).n}`])(); }
  bounds(st) {
    if (this.brief && chance(.45)) { const u = this.slot('bound'), v = this.nb(); return pick([`que confina de um lado com ${u} e do outro com ${v}`, `confrontando de um lado com ${v}, do outro com ${u} e com os mais confinantes conhecidos`]); }
    const x = [this.slot('bound'), this.nb(), this.nb(), chance(.4) ? this.slot('bound') : this.nb()], s = shuffle(x);
    return [() => `confrontando pelo nascente com ${s[0]}, pelo poente com ${s[1]}, pelo norte com ${s[2]} e pelo sul com ${s[3]}`, () => `que parte do nascente com ${s[0]}, do poente com ${s[1]}, do norte com ${s[2]} e do sul com ${s[3]}`,
      () => `limitado a norte por ${s[2]}; a sul por ${s[3]}; a leste por ${s[0]}; e a oeste por ${s[1]}`.replace(/por (o|a|os|as) /g, (m, w) => ({ o: 'pelo ', a: 'pela ', os: 'pelos ', as: 'pelas ' })[w]), () => `cujas confrontações são: ao nascente, ${s[0]}; ao poente, ${s[1]}; ao norte, ${s[2]}; ao sul, ${s[3]}`][st]();
  }
  sign(n) { return Array.from({ length: n }, () => man(chance(.35)).n); }
}

// ---------- book and folio, in several hands ----------
function book(c) {
  if (c.noBook) return ['', '', ''];
  const l = c.livro, f = c.folio, v = chance(.3);
  return pick([
    [`a folhas ${words(f, true)}${v ? ' verso' : ''} do livro de notas número ${words(l)}`], [`a fls. ${f}${v ? ' v.' : ''} do livro de notas n.º ${l}`], [`no livro n.º ${l}, de fls. ${f}${v ? ' v.' : ''} a ${f + 2}`], [`no livro de notas número ${words(l)}, folhas ${words(f, true)}`], [`de folhas ${f} a folhas ${f + 1} verso do livro número ${l}`],
  ]);
}
const cap = s => s[0].toUpperCase() + s.slice(1);

// ---------- the styles ----------
const ALLP = ['res', 'prof', 'birth', 'marr', 'id', 'poa'];
const T = {};
T.venda_saibam = { sup: ['res', 'loc', 'manner', 'money', 'law', 'court', 'bound', 'prof', 'id', 'note', 'birth', 'marr', 'poa', 'title'], f(c) {
  const h = chance(.4), a = c.mkPerson(h), b = c.mkPerson(chance(.4)), [A, B] = c.owner(a).two(a, b, ['marr', 'prof', 'birth', 'res', 'poa'], ['marr', 'prof', 'birth', 'res', 'id']), bk = book(c)[0], w = c.sign(2);
  return `Saibam quantos esta escritura de venda e quitação virem que, no ano do Nascimento de Nosso Senhor Jesus Cristo de ${words(c.d.y)}, ${c.d.d === 1 ? 'ao primeiro dia' : `aos ${words(c.d.d)} dias`} do mês de ${MES[c.d.m - 1]}, ${c.offTxt('neste')}, perante mim, ${c.not}, notário, e as testemunhas no fim nomeadas, compareceram: de uma parte, como vendedor, ${A}; e da outra parte, como comprador, ${B}.\n` +
    `E pelo vendedor foi dito: que é senhor e legítimo possuidor ${c.P.g === 'a' ? 'da' : 'do'} ${c.P.kind} denominad${c.P.g} «${c.P.name}», sit${c.P.g} ${c.slot('loc')}, com a área de ${c.area(c.P.area)}, ${c.bounds(c.P.g === 'a' ? pick([0, 1, 3]) : int(0, 3))}. Que o houve ${c.slot('title')}. ${c.opt('court', .45)}${c.opt('note', .4)}\n` +
    `Que, pela presente escritura, vende o referido prédio ao segundo outorgante, livre de qualquer encargo, pelo preço de ${c.money(c.P.price)}, que neste acto recebeu ${c.slot('manner')}, e de que lhe dá plena quitação${c.x(`, transferindo-lhe todo o domínio, direito, acção e posse que nele tinha`)}.\n` +
    `E pelo comprador foi dito que aceita esta venda nos termos exarados. ${c.opt('law', .5)}${c.f.sisa()}\nAssim o disseram e outorgaram, sendo testemunhas presentes ${w[0]} e ${w[1]}${c.x(`, ambos maiores, que assinam com as partes depois de esta lhes ser lida em voz alta por mim, notário`)}.${bk ? ` Fica lavrada ${bk}.` : ''}`;
} };
T.venda_moderna = { sup: ['res', 'loc', 'manner', 'money', 'law', 'court', 'bound', 'prof', 'id', 'note', 'contact', 'birth', 'marr', 'poa', 'title'], f(c) {
  const a = c.mkPerson(chance(.4), chance(.3)), b = c.mkPerson(chance(.4)), [A, B] = c.owner(a).two(a, b, ['marr', 'birth', 'prof', 'nat', 'res', 'id', 'poa'], ['marr', 'birth', 'prof', 'res', 'id']), bk = book(c)[0];
  return `COMPRA E VENDA\n${bk ? cap(bk) + '.\n' : ''}No dia ${dt(c.d, c.ds)}, ${c.offTxt('no')}, perante mim, ${c.not}, notário do mesmo, compareceram como outorgantes:\nPRIMEIRO: ${A}.\nSEGUNDO: ${B}.\n` +
    `${c.x(`Verifiquei a identidade e a capacidade dos outorgantes. `)}E pelo primeiro foi declarado:\nQue vende ao segundo, pelo preço de ${c.money(c.P.price)}, já recebido ${c.slot('manner')}, ${c.P.gg} ${c.P.kind} «${c.P.name}», situad${c.P.g} ${c.slot('loc')}, que mede ${c.area(c.P.area)}, ${c.bounds(c.P.g === 'a' ? 3 : pick([2, 3]))}.\nQue o prédio veio à sua posse ${c.slot('title')}. ${c.opt('court', .5)}\n` +
    `Declarou o segundo outorgante que aceita o contrato${c.x(` e que entra desde hoje na posse do prédio, correndo por sua conta as contribuições futuras`)}. ${c.opt('note', .45)}${c.opt('contact', .35)}${c.opt('law', .35)}\n${c.f.sisa()} Esta escritura foi lida aos outorgantes, que a acharam conforme e a vão assinar comigo, notário.`;
} };
T.venda_apos_1961 = { from: '1962-07', sup: ['res', 'loc', 'manner', 'money', 'law', 'court', 'bound', 'prof', 'id', 'note', 'contact', 'birth', 'marr', 'poa', 'title'], f(c) {
  const a = c.mkPerson(chance(.5)), b = c.mkPerson(chance(.5)), [A, B] = c.owner(a).two(a, b, ['prof', 'marr', 'birth', 'res', 'id', 'poa'], ['prof', 'marr', 'birth', 'res', 'id']), bk = book(c)[0], w = c.sign(2);
  return `TERRITÓRIO DE GOA, DAMÃO E DIU\nEscritura de venda por ${c.money(c.P.price, c.focus === 'money' ? undefined : 1)}\nEm ${c.d.d} de ${MES[c.d.m - 1]} de ${c.d.y}, ${c.offTxt('no')}, diante de mim, ${c.not}, notário ex-officio, estiveram presentes ${A}, daqui em diante chamado vendedor; e ${B}, daqui em diante chamado comprador${c.x(`; todos cidadãos da União Indiana`)}.\n` +
    `Disse o vendedor que ${c.P.gg} ${c.P.kind} conhecid${c.P.g} por «${c.P.name}», ${c.slot('loc')}, com a superfície de ${c.area(c.P.area)}, lhe pertence ${c.slot('title')}, e ${c.P.g === 'a' ? 'que a mesma' : 'que o mesmo'} se acha livre de hipoteca, penhora ou outro ónus. ${c.bounds(3).replace('cujas confrontações são', 'As confrontações do prédio são').replace(/^que confina/, 'O prédio confina').replace(/^confrontando/, 'O prédio confronta')}.\n` +
    `Mais disse que o vende ao comprador pela quantia acima indicada, paga ${c.slot('manner')}${c.x(`, da qual dá quitação, obrigando-se a fazer a venda boa e de paz em todo o tempo`)}. ${c.opt('court', .5)}${c.opt('law', .5)}${c.opt('note', .4)}${c.opt('contact', .35)}\nO comprador aceitou. Foram testemunhas ${w[0]}, empregado comercial, e ${w[1]}, escrevente, que assinam depois das partes.${bk ? `\nRegistada ${bk}.` : ''}`;
} };
T.doacao = { sup: ['res', 'loc', 'money', 'law', 'court', 'bound', 'prof', 'id', 'note', 'birth', 'marr', 'poa', 'title'], f(c) {
  const h = chance(.35), a = c.mkPerson(h, chance(.45)), b = c.mkPerson(h, chance(.4)); a.b = between(D(c.d.y - 70, 1, 1), D(c.d.y - 52, 12, 1)); b.b = between(D(c.d.y - 40, 1, 1), D(c.d.y - 30, 12, 1)); const [A, B] = c.owner(a).two(a, b, ['marr', 'prof', 'birth', 'res', 'poa'], ['marr', 'birth', 'prof', 'res', 'id']), bk = book(c)[0], rel = b.f ? 'sobrinha' : 'sobrinho', w = c.sign(2);
  return `${bk ? cap(bk) + ', ' : ''}${c.offTxt(bk ? 'do' : 'No')}, consta a seguinte escritura de doação, feita em ${dt(c.d, c.ds)}:\nPerante mim, ${c.not}, notário, compareceram ${A}, como ${a.f ? 'doadora' : 'doador'}, e ${B}, ${rel} ${a.f ? 'da primeira' : 'do primeiro'}, como ${b.f ? 'donatária' : 'donatário'}.\n` +
    `Por ${a.f ? 'ela doadora' : 'ele doador'} foi dito que${c.x(`, movid${a.f ? 'a' : 'o'} pela muita amizade que tem a${b.f ? ' sua sobrinha' : ' seu sobrinho'} e em paga dos bons serviços que deste parente tem recebido,`)} lhe doa, por esta escritura e sem reserva alguma, ${c.P.gg} ${c.P.kind} de nome «${c.P.name}», sit${c.P.g} ${c.slot('loc')}, ${c.bounds(pick([0, 1, 3]))}, medindo ${c.area(c.P.area)}.\n` +
    `Que a coisa doada lhe adveio ${c.slot('title')}, e que lhe atribui, para os efeitos fiscais, o valor de ${c.money(c.P.price)}. ${c.opt('court', .45)}${c.opt('note', .45)}\n${b.f ? 'Pela donatária' : 'Pelo donatário'} foi aceite a doação, com reconhecimento. ${c.opt('law', .5)}\nTestemunhas: ${w[0]} e ${w[1]}${c.x(`, moradores na mesma aldeia. Li esta escritura em voz alta e todos a acharam conforme`)}.`;
} };
T.hipoteca = { sup: ['res', 'loc', 'manner', 'money', 'law', 'court', 'bound', 'prof', 'id', 'note', 'contact', 'birth', 'marr', 'poa', 'title'], f(c) {
  const a = c.mkPerson(chance(.4)), b = c.mkPerson(chance(.6)), [A, B] = c.owner(a).two(a, b, ['prof', 'birth', 'marr', 'res', 'id'], ['marr', 'prof', 'res', 'poa']), bk = book(c)[0], n = pick([3, 4, 5]), e = D(c.d.y + n, c.d.m, Math.min(c.d.d, 28)), j = pick([6, 7, 8]);
  return `Mútuo com hipoteca.\nEm ${dt(c.d, 'f')}, ${c.offTxt('no')}${bk ? ', ' + bk : ''}, lavro esta escritura, em que são partes:\nDevedor - ${A};\nCredor - ${B}.\nO devedor confessou-se devedor ao credor da quantia de ${c.money(c.P.price)}, que dele recebeu hoje, a título de empréstimo, ${c.slot('manner')}.\n` +
    `As condições são as seguintes:\n1.ª - O capital vence o juro de ${words(j)} por cento ao ano, pago em duas prestações.\n2.ª - A dívida será paga no prazo de ${words(n)} anos, que termina em ${dt(e, 'f')}.\n3.ª - Em garantia do capital, juros e custas, o devedor hipoteca ${c.P.gg} ${c.P.kind} «${c.P.name}», que possui ${c.slot('loc')}, com ${c.area(c.P.area)}, ${c.bounds(pick([0, 1, 3]))}.\n4.ª - Este prédio pertence ao devedor ${c.slot('title')}. ${c.opt('court', .55)}${c.opt('note', .4)}\n` +
    `5.ª - Na falta de pagamento, poderá o credor executar a hipoteca sem mais aviso. ${c.opt('law', .45)}${c.opt('contact', .45)}\nO credor aceitou a confissão e a hipoteca. Conheço os outorgantes. Assinam comigo, ${c.not}, notário.`;
} };
T.partilha = { sup: ['res', 'loc', 'manner', 'money', 'law', 'court', 'bound', 'prof', 'id', 'note', 'birth', 'marr', 'poa', 'title'], f(c) {
  const h = chance(.4), sur = pick(h ? SH : SC), a = c.mkPerson(h), b = c.mkPerson(h); a.n = (h ? pick(MH) + ' ' + pick(MH) : pick(MC)) + ' ' + sur; do { b.n = (h ? pick(MH) + ' ' + pick(MH) : pick(MC)) + ' ' + sur; } while (a.n === b.n);
  const [A, B] = c.two(a, b, ['marr', 'birth', 'prof', 'res', 'poa'], ['marr', 'prof', 'birth', 'res', 'id']), bk = book(c)[0], tot = c.P.area, x = Math.round(tot * pick([.4, .45, .55]) / 10) * 10, tor = c.round(c.P.price / 8);
  return `ESCRITURA DE PARTILHA AMIGÁVEL\n${cap(c.offTxt('no'))}, ${aos(c.d.d)} de ${MES[c.d.m - 1]} do ano de ${words(c.d.y)}, vieram os irmãos ${A}, e ${B}, e disseram a mim, ${c.not}, notário:\nQue por falecimento de seus pais ficou por dividir ${c.P.gg} ${c.P.kind} «${c.P.name}», ${c.slot('loc')}, com a área total de ${c.area(tot)}, ${c.bounds(pick([0, 1, 3]))}.\nQue a herança tinha o dito prédio ${c.slot('title')}. ${c.opt('court', .5)}\n` +
    `Que, estando de acordo, o dividem em dois lotes: o lote A, do lado do nascente, com ${c.area(x, c.af === 1 ? 1 : 0)}, que fica pertencendo ao primeiro; e o lote B, do lado do poente, com ${c.area(tot - x, c.af === 1 ? 1 : 0)}, que fica pertencendo ao segundo.\n` +
    `Que, para igualar os quinhões, o primeiro dá ao segundo, de tornas, ${c.money(tor)}, já pagas ${c.slot('manner')}.${c.x(` O poço fica comum aos dois lotes.`)} ${c.opt('note', .4)}${c.opt('law', .55)}\n${c.x(`Cada um se dá por inteirado do que lhe cabe e promete não vir contra esta partilha. `)}Lida e achada conforme, vai ser assinada por todos.${bk ? `\n(${cap(bk)}.)` : ''}`;
} };
T.arrendamento = { sup: ['res', 'loc', 'money', 'law', 'court', 'bound', 'prof', 'id', 'note', 'contact', 'birth', 'marr', 'poa', 'title'], f(c) {
  const a = c.mkPerson(chance(.4), chance(.3)), b = c.mkPerson(chance(.6)), [A, B] = c.owner(a).two(a, b, ['marr', 'prof', 'res', 'birth', 'poa'], ['prof', 'marr', 'birth', 'res', 'id']), bk = book(c)[0], n = pick([3, 5, 6, 9]), s = D(c.d.y + 1, 1, 1), rent = Math.max(60, Math.round(c.P.price / 20 / 10) * 10);
  return `Escritura de arrendamento${bk ? ', lavrada ' + bk : ''}.\n${cap(c.offTxt('no'))}, hoje, ${dt(c.d, c.ds)}, ajustaram perante mim, ${c.not}, o contrato que segue. Senhori${a.f ? 'a' : 'o'}: ${A}. Rendeiro: ${B}.\n` +
    `Primeiro. ${a.f ? 'A senhoria' : 'O senhorio'} dá de arrendamento ao rendeiro ${c.P.gg} ${c.P.kind} «${c.P.name}», ${c.slot('loc')}, que tem ${c.area(c.P.area)}, ${c.bounds(pick([0, 1, 3]))}, e que é ${a.f ? 'dela' : 'dele'} ${c.slot('title')}.\nSegundo. O arrendamento é por ${words(n)} anos, a contar de 1 de Janeiro de ${s.y}, e acaba em 31 de Dezembro de ${s.y + n - 1}.\nTerceiro. A renda anual é de ${c.money(rent)}, paga adiantadamente em casa ${a.f ? 'da senhoria' : 'do senhorio'}, até ao dia dez de Janeiro de cada ano.\n` +
    `Quarto. O rendeiro não poderá cortar árvores de fruto nem sublocar, e terá sempre limpos os valados e as sargetas. ${c.opt('note', .45)}${c.x(`\nQuinto. As benfeitorias ficam para o prédio, sem direito a indemnização.`)} ${c.opt('law', .5)}${c.opt('court', .4)}${c.opt('contact', .45)}\nAssim o quiseram e aceitaram, do que dou fé, e assinam comigo com as testemunhas ${c.sign(1)[0]} e ${c.sign(1)[0]}.`;
} };
T.troca = { sup: ['res', 'loc', 'manner', 'money', 'law', 'court', 'bound', 'prof', 'id', 'note', 'birth', 'marr', 'poa', 'title'], f(c) {
  const a = c.mkPerson(chance(.4)), b = c.mkPerson(chance(.4)), [A, B] = c.owner(a).two(a, b, ['marr', 'prof', 'birth', 'res', 'id', 'poa']), bk = book(c)[0], tor = c.round(c.P.price / 6), v2 = c.vill(), n2 = pick(PNAME.filter(x => x !== c.P.name));
  return `Troca de prédios que entre si fazem ${a.n} e ${b.n}.\nData: ${dt(c.d, c.ds)}. ${c.off ? `Lugar: ${c.offTxt('')}. ` : ''}${bk ? `Assento: ${bk}.` : ''}\nOutorgantes: ${A}; e ${B}.${c.x(` São os próprios, segundo me afirmaram as testemunhas abaixo assinadas, que conheço.`)}\nO primeiro cede ao segundo ${c.P.gg} ${c.P.kind} «${c.P.name}», ${c.slot('loc')}, com a área de ${c.area(c.P.area)}, ${c.bounds(pick([0, 1, 3]))}, ${c.P.g} qual lhe pertence ${c.slot('title')}.\n` +
    `O segundo dá em troca ao primeiro um pedaço de várzea chamado «${n2}», na aldeia de ${v2}, que produz ${words(int(6, 28))} candis de bate${c.x(`, e que traz em sua posse há mais de trinta anos, mansa e pacificamente, por herança de seus maiores`)}.\nComo o primeiro prédio vale mais, o segundo outorgante voltou ao primeiro a diferença de ${c.money(tor)}, ${c.slot('manner')}, de que este dá quitação. ${c.opt('court', .5)}${c.opt('note', .45)}\n` +
    `${c.x(`Cada um toma desde já posse do que recebe e responde ao outro pela evicção. `)}${c.opt('law', .5)}\nEu, ${c.not}, notário, a escrevi e assino em público e raso.`;
} };
T.testamento = { sup: ['res', 'loc', 'law', 'court', 'bound', 'prof', 'id', 'note', 'birth', 'marr', 'title'], f(c) {
  const h = false, f = chance(.4), a = c.mkPerson(h, f), A = c.owner(a).desc(a, ['marr', 'prof', 'birth', 'res', 'id']), bk = book(c)[0], w = c.sign(3), s = pick(SC), k = [`${pick(MC)} ${s}`, `${pick(FC)} ${s}`], x = f ? 'testadora' : 'testador';
  return `Testamento público de ${a.n}\nEm nome de Deus, amen. ${c.d.d === 1 ? 'Ao primeiro dia' : `Aos ${words(c.d.d)} dias`} de ${MES[c.d.m - 1]} de ${words(c.d.y)}, na casa de residência d${f ? 'a' : 'o'} ${x}, aonde vim a seu chamado, eu, ${c.not}, notário ${c.off ? 'd' + c.offTxt('o') : 'público'}, encontrei ${A}, em seu perfeito juízo e livre de toda a coacção, como a mim e às testemunhas pareceu; e por ${f ? 'ela' : 'ele'} me foi ditado o seu testamento, na forma seguinte:\n` +
    `${c.x(`Que é católic${f ? 'a' : 'o'} e quer ser sepultad${f ? 'a' : 'o'} no cemitério da sua freguesia, com missa de corpo presente e esmola aos pobres.\n`)}Que deixa a seu sobrinho ${k[0]} ${c.P.gg} ${c.P.kind} «${c.P.name}», sit${c.P.g} ${c.slot('loc')}, com ${c.area(c.P.area)}, ${c.bounds(pick([0, 1, 3]))}, que ${f ? 'a testadora' : 'o testador'} houve ${c.slot('title')}. ${c.opt('note', .45)}${c.opt('court', .4)}\n` +
    `${c.x(`Que deixa a sua afilhada ${k[1]} todo o ouro e mobília da casa.\n`)}Que nomeia testamenteiro o dito sobrinho e revoga qualquer outro testamento. ${c.opt('law', .4)}\nForam testemunhas ${w[0]}, ${w[1]} e ${w[2]}, que assinam comigo depois d${f ? 'a' : 'o'} ${x}.${bk ? ` Exarado ${bk}.` : ''}`;
} };
T.procuracao = { sup: ['res', 'loc', 'law', 'court', 'bound', 'prof', 'id', 'note', 'contact', 'birth', 'marr', 'title'], f(c) {
  const h = chance(.4), f = chance(.35), a = c.mkPerson(h, f), b = c.mkPerson(h), [A, B] = c.owner(a).two(a, b, ['marr', 'birth', 'prof', 'res', 'id'], ['prof', 'marr', 'res']), bk = book(c)[0];
  return `PROCURAÇÃO\nEu, abaixo assinad${f ? 'a' : 'o'}, ${A}, constituo meu bastante procurador ${B}, a quem dou os poderes necessários para, em meu nome, administrar, arrendar, vender ou por qualquer modo alhear ${c.P.gg} ${c.P.kind} «${c.P.name}», que me pertence ${c.slot('title')}, e que fica ${c.slot('loc')}, com a área de ${c.area(c.P.area)}, ${c.bounds(pick([0, 1, 3]))}.\n` +
    `Poderá o dito procurador ajustar o preço, recebê-lo e dar quitação, assinar as escrituras precisas${c.x(`, requerer registos e averbamentos, pagar as contribuições, representar-me em juízo e fora dele, e substabelecer estes poderes em pessoa da sua confiança`)}. ${c.opt('court', .5)}${c.opt('note', .5)}${c.opt('contact', .5)}${c.opt('law', .4)}\n` +
    `Por ser verdade, faço a presente, que assino em ${dt(c.d, c.ds)}.\na) ${a.n}\nReconheço a assinatura supra, feita na minha presença pel${f ? 'a própria' : 'o próprio'}, de cuja identidade me certifiquei. ${c.off ? cap(c.offTxt('')) + ', d' : 'D'}ata supra. O notário, ${c.not}.${bk ? `\nRegistada ${bk}.` : ''}`;
} };
T.habilitacao = { sup: ['res', 'loc', 'law', 'court', 'bound', 'prof', 'id', 'note', 'birth', 'marr', 'title'], f(c) {
  const h = chance(.45), a = c.mkPerson(h, chance(.35)), dec = man(h), decs = woman(h), dd = addD(c.d, -int(60, 900)), _ = (c.before = dd), A = c.desc(a, ['marr', 'birth', 'prof', 'res', 'id']), bk = book(c)[0], w = c.sign(3), sons = [man(h).n, woman(h).n];
  return `Declaração para habilitação de herdeiros${bk ? `\n${cap(bk)}` : ''}\n${cap(c.offTxt('no'))}, no dia ${c.d.d === 1 ? 'primeiro' : words(c.d.d)} do mês de ${MES[c.d.m - 1]} de ${words(c.d.y)}, diante de mim, ${c.not}, notário, compareceu ${A}, e declarou, sob sua honra, o seguinte:\na) que em ${dt(dd, 'f')} faleceu na sua casa ${dec.n}, sem testamento, no estado de casado com ${decs.n};\nb) que lhe ficaram, como únicos herdeiros, a viúva e os filhos ${sons[0]} e ${sons[1]}, todos maiores;\n` +
    `c) que do casal faz parte ${c.P.gg} ${c.P.kind} «${c.P.name}», ${c.slot('loc')}, de ${c.area(c.P.area)}, ${c.bounds(pick([0, 1, 3]))};\nd) que esse prédio entrou no casal ${c.slot('title')}. ${c.opt('court', .55)}${c.opt('note', .5)}${c.x(`\nNão há outras pessoas que, segundo a lei, prefiram aos indicados ou com eles concorram.`)} ${c.opt('law', .5)}\n` +
    `Estas declarações foram confirmadas por ${w[0]}, ${w[1]} e ${w[2]}, vizinhos do falecido${c.x(`, que não são parentes dos herdeiros nem interessados na herança. A todos adverti das penas em que incorrem os que prestam falsas declarações`)}. Lida, vai assinada.`;
} };
T.certidao_teor = { inner: true, sup: ['res', 'loc', 'manner', 'money', 'law', 'court', 'bound', 'prof', 'id', 'note', 'birth', 'marr', 'poa', 'title'], f(c) {
  const a = c.mkPerson(chance(.4)), b = c.mkPerson(chance(.4)), [A, B] = c.owner(a).two(a, b, ['marr', 'prof', 'birth', 'res', 'poa'], ['prof', 'marr', 'res', 'id']), bk = book(c)[0], w = c.sign(2);
  return `CERTIDÃO\n${c.not}, notário ${c.off ? 'd' + c.offTxt('o') : 'público'}:\nCertifico, a requerimento verbal de ${man(chance(.5)).n}, que ${bk ? bk + ' deste cartório' : 'nas notas deste cartório'} se acha a escritura cujo teor é o seguinte:\n«Em ${dt(c.d, c.ds)} compareceram ${A}, e ${B}. Pelo primeiro foi dito que vende ao segundo, por ${c.money(c.P.price)}, que recebeu ${c.slot('manner')}, ${c.P.gg} ${c.P.kind} «${c.P.name}», sit${c.P.g} ${c.slot('loc')}, com a área de ${c.area(c.P.area)}, ${c.bounds(pick([0, 1, 3]))}.\n` +
    `Que o vendido lhe pertencia ${c.slot('title')}. ${c.opt('court', .5)}${c.opt('note', .4)}${c.opt('law', .45)}O segundo aceitou a venda e tomou posse. Foram testemunhas ${w[0]} e ${w[1]}. Seguem-se as assinaturas.»\nÉ quanto consta da dita escritura, a que me reporto.${c.x(` À margem não há averbamento algum que a altere ou revogue.`)}\n` +
    `${c.x(`Vai esta certidão escrita em duas meias folhas de papel selado, por mim rubricadas, e conferida com o original. `)}Passada em ${dt(c.outer, c.ds)}.\nO notário, ${c.not}`;
} };
T.publica_forma = { inner: true, sup: ['res', 'loc', 'money', 'law', 'court', 'bound', 'prof', 'note', 'contact', 'marr', 'birth', 'title'], f(c) {
  const h = chance(.4), a = c.mkPerson(h, chance(.3)), b = c.mkPerson(chance(.4)), [A, B] = c.owner(a).two(a, b, ['marr', 'prof', 'birth', 'res']), bk = book(c)[0];
  return `PÚBLICA-FORMA\nCópia fiel de um papel particular que me foi apresentado e que restituí ao apresentante, do teor seguinte:\n«Nós abaixo assinados, ${A}, e ${B}, declaramos que entre nós está ajustada a venda d${c.P.g} ${c.P.kind} «${c.P.name}», ${c.slot('loc')}, ${c.bounds(pick([0, 1, 3]))}, medindo ao todo ${c.area(c.P.area)}. O preço é de ${c.money(c.P.price)}, a pagar no acto da escritura, que se fará dentro de seis meses.\n` +
    `O prédio é ${a.f ? 'da primeira' : 'do primeiro'} ${c.slot('title')}. ${c.opt('court', .5)}${c.opt('note', .5)}${c.opt('contact', .45)}${c.opt('law', .45)}Quem faltar ao prometido perderá o sinal. Feito em duplicado, em ${dt(c.d, 'f')}. (Seguem as assinaturas.)»\n` +
    `Está conforme o original${c.x(`, que não tem emendas, rasuras nem entrelinhas, salvo a palavra «ajustada», que se lê sobre outra`)}. ${c.off ? cap(c.offTxt('')) + ', ' : ''}${dt(c.outer, c.ds)}. Eu, ${c.not}, notário, a fiz extrair, conferi e assino.${bk ? `\nAnotada ${bk}.` : ''}`;
} };
T.quitacao = { sup: ['res', 'loc', 'manner', 'money', 'law', 'court', 'bound', 'prof', 'id', 'note', 'marr', 'poa', 'birth', 'title'], f(c) {
  const a = c.mkPerson(chance(.6), chance(.25)), b = c.mkPerson(chance(.4)), [A, B] = c.owner(b).two(a, b, ['prof', 'marr', 'birth', 'res', 'poa'], ['marr', 'birth', 'prof', 'res', 'id']), bk = book(c)[0], o = addD(c.d, -int(400, 2200));
  let od = o; // the old debt stays inside the same currency period
  if (c.era === 'E' && num(od) < num(D(1959, 7, 1))) od = D(1959, 7, int(2, 28)); if (c.era === 'I' && num(od) < num(D(1962, 4, 1))) od = D(1962, 4, int(2, 28)); if (num(od) > num(c.d)) od = addD(c.d, -30); c.before = od;
  return `Distrate e quitação de hipoteca\nNesta escritura, que faço ${c.offTxt('no')}${bk ? ', ' + bk : ''}, com a data de ${dt(c.d, c.ds)}, intervêm ${A}, na qualidade de credor${a.f ? 'a' : ''}; e ${B}, na de devedor.\nDisse ${a.f ? 'a credora' : 'o credor'} que por escritura de ${dt(od, 'f')} emprestara ao devedor ${c.money(c.P.price)}, com hipoteca d${c.P.g} ${c.P.kind} «${c.P.name}», ${c.slot('loc')}, que mede ${c.area(c.P.area)}, ${c.bounds(pick([0, 1, 3]))}.\n` +
    `Que o devedor lhe entregou hoje o capital e os juros vencidos, ${c.slot('manner')}${c.x(`; pelo que lhe dá plena e irrevogável quitação, há por extinta a hipoteca e autoriza o seu cancelamento no registo`)}.\nDisse o devedor que continua dono do prédio, que é seu ${c.slot('title')}${c.x(`, e que recebeu de volta o título da dívida`)}. ${c.opt('court', .5)}${c.opt('note', .45)}${c.opt('law', .4)}\n` +
    `Assim o disseram na presença das testemunhas ${c.sign(1)[0]}, alfaiate, e ${c.sign(1)[0]}, barbeiro, que sabem escrever. Eu, ${c.not}, notário, a subscrevi.`;
} };
T.promessa_particular = { priv: true, sup: ['res', 'loc', 'manner', 'money', 'law', 'court', 'bound', 'prof', 'id', 'note', 'contact', 'marr', 'birth', 'title', 'poa'], f(c) {
  const a = c.mkPerson(chance(.4)), b = c.mkPerson(chance(.4)), [A, B] = c.owner(a).two(a, b, ['marr', 'prof', 'birth', 'res', 'poa'], ['prof', 'marr', 'birth', 'res', 'id']), sin = c.round(c.P.price / 5), w = c.sign(2);
  return `${c.P.vill}, ${dt(c.d, 'f')}.\nEntre ${A}, e ${B}, fica combinado, por este escrito particular, o seguinte:\nO primeiro promete vender e o segundo promete comprar, por ${c.money(c.P.price)}, ${c.P.gg} ${c.P.kind} que tem o nome de «${c.P.name}», ${c.slot('loc')}. Tem o terreno ${c.area(c.P.area)}, ${c.bounds(pick([0, 1, 3]))}. O vendedor tem-no como seu ${c.slot('title')}.\n` +
    `Por conta do preço recebeu o vendedor, neste momento, um sinal de ${c.money(sin, c.focus === 'money' ? undefined : 0)}, ${c.slot('manner')}. O resto será pago no dia da escritura, que se há-de fazer antes da próxima monção. ${c.opt('note', .5)}${c.opt('court', .45)}${c.opt('contact', .5)}${c.x(`\nSe o comprador se arrepender, perde o sinal; se o arrependido for o vendedor, restitui-o em dobro.`)} ${c.opt('law', .4)}${c.x(`\nAté à escritura, os cocos e mais frutos são do vendedor, que pagará também o foro e as contribuições do ano corrente.`)} E por assim estarem contratados, fizeram dois exemplares iguais, assinados por ambos e pelas testemunhas ${w[0]} e ${w[1]}.`;
} };

T.extracto_registo = { sup: ['res', 'loc', 'manner', 'money', 'law', 'court', 'bound', 'prof', 'id', 'note', 'marr', 'birth', 'title', 'poa'], f(c) {
  const a = c.mkPerson(chance(.4)), b = c.mkPerson(chance(.4)), [A, B] = c.owner(a).two(a, b, ['prof', 'res', 'poa', 'marr', 'birth'], ['res', 'prof', 'marr', 'id']), bk = book(c)[0];
  return `EXTRACTO DE ESCRITURA, PARA O REGISTO PREDIAL\nActo: venda. Data: ${dt(c.d, c.ds)}. ${c.off ? 'Lugar: ' + c.offTxt('') + '. ' : ''}${bk ? 'Notas: ' + bk + '.' : ''}\nTransmitente: ${A}.\nAdquirente: ${B}.\nPrédio: ${c.P.kind} «${c.P.name}», ${c.slot('loc')}; área, ${c.area(c.P.area)}; ${c.bounds(pick([0, 1, 3]))}.${c.has('title', 2.4) ? `\nTítulo anterior: o transmitente houve o prédio ${c.slot('title')}.` : ''}\nPreço: ${c.money(c.P.price)}, que o transmitente recebeu ${c.slot('manner')}.\n${(o => o ? 'Observações: ' + o : '')(c.opt('court', 1.8) + c.opt('note', 1.5) + c.opt('law', .6))}\nEstá conforme. O notário, ${c.not}.`;
} };

// ---------- older spellings for some of the earlier deeds ----------
const L = '(?<![\\p{L}])', E2 = '(?![\\p{L}])';
const OLD1 = [['escritura', 'escriptura'], ['Escritura', 'Escriptura'], ['escrituras', 'escripturas'], ['notário', 'notario'], ['assinam', 'assignam'], ['assinar', 'assignar'], ['assinada', 'assignada'], ['assinatura', 'assignatura'], ['assinaturas', 'assignaturas'], ['assinados', 'assignados'], ['assinado', 'assignado'], ['assino', 'assigno'], ['mês', 'mez'], ['contrato', 'contracto'], ['aceita', 'acceita'], ['aceitou', 'acceitou'], ['distrito', 'districto'], ['prédio', 'predio'], ['proprietário', 'proprietario'], ['própria', 'propria'], ['herança', 'herança'], ['sítio', 'sitio'], ['quatorze', 'quatorze'], ['dita', 'dicta'], ['dito', 'dicto'], ['sul', 'sul'], ['ele', 'elle'], ['ela', 'ella'], ['cartório', 'cartorio'], ['Cartório', 'Cartorio']];
const OLD2 = [['este', 'êste'], ['deste', 'dêste'], ['neste', 'neste'], ['sobre', 'sôbre'], ['Sobre', 'Sôbre'], ['ele', 'êle'], ['dele', 'dêle'], ['nele', 'nêle'], ['folhas', 'fôlhas'], ['Folhas', 'Fôlhas'], ['outro', 'outro'], ['preço', 'prêço'], ['toda', 'tôda'], ['todo', 'todo'], ['acordo', 'acôrdo'], ['cor', 'côr'], ['foro', 'fôro']];
const respell = (s, tab) => tab.reduce((t, [a, b]) => t.replace(new RegExp(L + a + E2, 'gu'), b), s);

// ---------- one deed ----------
const NOTARIES = Array.from({ length: 26 }, () => man(chance(.15)).n);
function makeDeed({ style, kind, vi, focus, tag, from, to, skip, conc, big }) {
  const t = T[style], lo_ = parse(from.length === 4 ? from + '-01-05' : from + '-05'), z = to.split('-').map(Number), hi_ = D(z[0], z[1] || 12, 26);
  const gap = [['1961-12-01', '1962-06-30'], ['1958-12-20', '1959-06-30']]; if (skip) gap.push([skip[0] + '-01', skip[1] + '-30']);
  const bad = d => gap.some(([a, b]) => num(d) >= num(parse(a)) && num(d) <= num(parse(b)));
  let outer, d, n = 0; const eraOf = x => new Ctx({ d: x }).era;
  do { outer = between(t.from && num(parse(t.from + '-05')) > num(lo_) ? parse(t.from + '-05') : lo_, hi_); d = t.inner ? addD(outer, -int(40, 1400)) : outer; if (++n > 5000) throw new Error('no date ' + style + ' ' + from + ' ' + to); }
  while (bad(outer) || bad(d) || num(d) < num(lo_) || new Date(toJ(outer) * 864e5).getUTCDay() === 0 || new Date(toJ(d) * 864e5).getUTCDay() === 0 || eraOf(outer) !== eraOf(d));
  const cs = conc ? Object.keys(conc) : ['Ilhas', 'Ilhas', 'Salsete', 'Salsete', 'Salsete', 'Bardez', 'Bardez', 'Bardez', 'Mormugão', 'Pondá', 'Pondá', 'Bicholim', 'Satari', 'Sanguém', 'Quepém', 'Canácona', 'Perném'];
  const cc = pick(cs), vill = pick(conc ? conc[cc] : VIL[cc]), k = pick(PKIND), inWords = chance(.5);
  const P = { conc: cc, vill, kind: k[1], gg: k[2], g: k[2] === 'a' ? 'a' : 'o', name: pick(PNAME), area: pick([int(18, 98) * 10, int(100, 990) * 10, int(320, 9800), int(10, 48) * 100]), price: 0 };
  const c = new Ctx({ d, outer, P, kind, vi, tag, focus, seen: new Set(), rs: pick(['Rps.', 'Rs.', 'Rps.']), style, big, first: !!t.priv || ['procuracao', 'publica_forma'].includes(style), brief: chance(.45) || style === 'extracto_registo', long: chance(.4) });
  P.price = c.era === 'E' ? int(12, 240) * 500 : c.era === 'I' ? int(8, 120) * 100 : pick([int(4, 90) * 100, int(21, 180) * 50, int(400, 5200)]);
  if (big) P.price = int(3, 24) * 1000;
  c.not = pick(NOTARIES); c.livro = int(38, 940); c.folio = int(2, 96);
  c.noBook = !!t.priv || chance(['procuracao', 'publica_forma'].includes(style) ? .5 : .15);
  // the office, in several forms; some papers do not name one
  const offs = OFF[cc].filter(o => d.y >= o[1] && outer.y <= o[2]), op = pick(offs)[0], isCom = ['Ilhas de Goa', 'Salsete', 'Bardez'].includes(op);
  c.off = t.priv || (['procuracao', 'publica_forma', 'testamento', 'troca'].includes(style) && chance(.25)) ? null : op;
  const base = isCom ? pick([`Cartório Notarial da comarca ${op === 'Ilhas de Goa' ? 'das' : 'de'} ${op}`, `Cartório do Notário da comarca ${op === 'Ilhas de Goa' ? 'das' : 'de'} ${op}`]) : pick([`Cartório Notarial de ${op}`, `Cartório Notarial de ${op}`, `Primeiro Cartório de Notas de ${op}`, `Cartório a meu cargo, em ${op}`]);
  c.offTxt = pre => c.off ? (pre === 'o' ? 'o ' + base : pre ? pre + ' ' + base : base) : pre === 'No' ? 'Nas minhas notas' : 'nas minhas notas';
  c.f = { sisa: () => c.era === 'I' ? pick(['Foram apagados os selos devidos.', 'Foi pago o imposto do selo por estampilhas indianas.', '']) : pick([`Foi paga a sisa, como mostra o conhecimento n.º ${int(12, 980)}, de ${dt(addD(c.d, -int(1, 9)), 'f')}, que arquivo.`, 'A sisa foi paga, conforme o conhecimento que me foi exibido.', '']) };
  let text = t.f(c); text = text.replace(/ +/g, ' ').replace(/ \n/g, '\n').replace(/\n /g, '\n').replace(/\n{2,}/g, '\n').replace(/,, /g, ', ').replace(/,\./g, '.').replace(/,;/g, ';').trim();
  if (!c.used) throw new Error(`slot ${focus} not reached in ${style}`);
  let q = c.err && c.err.q, sp = null;
  if (d.y < 1945 && chance(.45)) { sp = d.y < 1936 ? OLD1 : OLD2; text = respell(text, sp); if (q) q = respell(q, sp); }
  if (kind && !text.includes(q)) throw new Error(`quote lost ${kind.id} ${style}: ${q}`);
  return { text, q, date: iso(outer), truth: { livro: c.noBook ? null : c.livro, folio: c.noBook ? null : c.folio, office: c.off, area: P.area } };
}

// ---------- the plan of the set ----------
const slotOf = (k, i) => Array.isArray(k.slot) ? k.slot[i] : k.slot;
const count = Object.fromEntries(Object.keys(T).map(s => [s, 0]));
function chooseStyle(slot, from, to) { // least-used style that has this slot and fits the dates
  const ok = Object.keys(T).filter(s => T[s].sup.includes(slot) && (!T[s].from || lo(T[s].from) + 200 < hi(to)) && !(T[s].inner && hi(to) - lo(from) < 372 * 4));
  const m = Math.min(...ok.map(s => count[s])); const s = pick(ok.filter(x => count[x] <= m + 1)); count[s]++; return s;
}
const words_ = s => s.split(/\s+/).filter(Boolean).length;
function build(o) { // a draw is taken again only when its length is out of the asked range, never for any other reason
  for (let i = 0; i < 60; i++) { const r = makeDeed(o), n = words_(r.text); if (n >= 120 && n <= 448) return r; } throw new Error('length ' + o.style);
}
const items = [];
KINDS.forEach(k => { for (let i = 0; i < 5; i++) { const slot = slotOf(k, i), style = chooseStyle(slot, k.from, k.to); const r = build({ style, kind: k, vi: i, focus: slot, from: k.from, to: k.to, skip: k.skip, conc: k.conc, big: k.big }); items.push({ label: 'forged', style, sub: k.id, r, k }); } });
// 100 ordinary genuine deeds: each shadows a forged kind (same slot, same span of dates, same villages) with right content
for (let i = 0; i < 100; i++) { const k = KINDS[(i * 7) % KINDS.length], slot = slotOf(k, i % 5), style = chooseStyle(slot, k.from, k.to); items.push({ label: 'genuine', style, sub: 'ordinary', r: build({ style, focus: slot, from: k.from, to: k.to, skip: k.skip, conc: k.conc }) }); }
// 60 genuine deeds that look suspicious: 20 sorts, 3 of each
const TAGS = [];
for (const s of Object.keys(POOL)) for (const e of POOL[s]) if (e[3]) TAGS.push([e[3], s, e[0], e[1]]);
TAGS.push(['indian_rupees_and_paise', 'money', '1962-07', '1970']);
TAGS.push(['escudo_after_1959', 'money', '1959-07', '1961-11']);
const TCONC = { dabolim_airport_after_1955: { 'Mormugão': ['Dabolim', 'Chicalim', 'Sancoale'] } };
if (TAGS.length !== 20) throw new Error('tags ' + TAGS.length);
for (const [tag, slot, a, b] of TAGS) for (let i = 0; i < 3; i++) {
  const from = tag === 'judicial_commissioner_after_1963' ? '1964-06' : a === '1930' ? '1931' : a, to = b.startsWith('1971') ? '1970-12' : b; const style = chooseStyle(slot, from, to);
  items.push({ label: 'genuine', style, sub: tag, r: build({ style, focus: slot, tag, from, to, conc: TCONC[tag] }) });
}
const out = shuffle(items).map((x, i) => ({
  id: 'b' + String(i + 1).padStart(3, '0'), label: x.label, date: x.r.date, style: x.style, text: x.r.text,
  errors: x.k ? [{ kind: x.k.id, quote: x.r.q, why: x.k.why, source: x.k.src }] : [], truth: x.r.truth, _s: x.sub }));
fs.writeFileSync(path.join(__dirname, 'meta.json'), JSON.stringify(Object.fromEntries(out.map(x => [x.id, x._s])), null, 1));
fs.writeFileSync(path.join(__dirname, 'set.json'), JSON.stringify(out.map(({ _s, ...x }) => x), null, 1));
module.exports = { KINDS };
if (require.main === module) console.log(out.length, 'deeds;', KINDS.length, 'kinds;', Object.keys(T).length, 'styles');
