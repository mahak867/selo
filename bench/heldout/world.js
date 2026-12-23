/* Invented people and invented holdings in real villages, with the offices, places and money of each year. */
'use strict';
const { number, dotted } = require('./words.js');

const MEN = ['Agostinho', 'Aleixo', 'Alvito', 'Antonino', 'Bernardino', 'Caetano', 'Casimiro', 'Constâncio', 'Diogo', 'Domingos', 'Estêvão', 'Filipe', 'Francisco Xavier', 'Honorato', 'Inácio', 'Jerónimo', 'João Baptista', 'Joaquim', 'Lourenço', 'Luís Caetano', 'Marcelino', 'Miguel', 'Pascoal', 'Pedro Paulo', 'Piedade', 'Roque', 'Salvador', 'Santana', 'Sebastião', 'Simão', 'Tomás', 'Vicente'];
const WOMEN = ['Ana Rita', 'Angélica', 'Arminda', 'Aurora', 'Benedita', 'Carlota', 'Conceição', 'Delfina', 'Ermelinda', 'Esperança', 'Eufémia', 'Filomena', 'Guilhermina', 'Hermínia', 'Isabel', 'Joaquina', 'Leopoldina', 'Lucinda', 'Margarida', 'Maria Clara', 'Matilde', 'Natividade', 'Otília', 'Perpétua', 'Quitéria', 'Rosalina', 'Sebastiana', 'Severina', 'Teodora', 'Umbelina'];
const MIDDLE = ['da Conceição', 'do Rosário', 'da Piedade', 'de Santana', 'dos Milagres', 'das Dores', 'de Jesus', 'Xavier', 'do Carmo', '', '', ''];
const SURNAMES = ['Abreu', 'Afonso', 'Almeida', 'Alvares', 'Andrade', 'Araújo', 'Barbosa', 'Barreto', 'Borges', 'Botelho', 'Braganza', 'Cardoso', 'Carvalho', 'Colaço', 'Cordeiro', 'Correia', 'Costa', 'Coutinho', 'Crasto', 'Cunha', 'Dias', 'Dourado', 'Estibeiro', 'Falcão', 'Fernandes', 'Ferrão', 'Figueiredo', 'Fonseca', 'Furtado', 'Gomes', 'Gonsalves', 'Gracias', 'Lobo', 'Mascarenhas', 'Mendonça', 'Menezes', 'Miranda', 'Monteiro', 'Nazaré', 'Noronha', 'Nunes', 'Pacheco', 'Pereira', 'Pimenta', 'Pinto', 'Quadros', 'Rebelo', 'Rodrigues', 'Saldanha', 'Sequeira', 'Silveira', 'Soares', 'Souza', 'Távora', 'Teles', 'Vaz', 'Viegas'];
const HMEN = ['Ananta', 'Babuló', 'Bablo', 'Datarama', 'Esvonta', 'Ganexa', 'Govinda', 'Jaganata', 'Loximona', 'Madeva', 'Narana', 'Panduronga', 'Porxotoma', 'Quexova', 'Ramachondra', 'Rogunata', 'Sadassiva', 'Sitarama', 'Vaman', 'Vassudeva', 'Vencatexa', 'Vinaeca', 'Vitol', 'Xamba', 'Xencora'];
const HWOMEN = ['Ambicabai', 'Anandibai', 'Durgabai', 'Gangabai', 'Jankibai', 'Laximibai', 'Manecabai', 'Parvotibai', 'Radabai', 'Rucminibai', 'Saraspatibai', 'Satiabamabai', 'Sitabai', 'Xantabai'];
const HNAMES = ['Bandari', 'Borcar', 'Camotim', 'Chodancar', 'Dessai', 'Dumó', 'Gaunço', 'Gauncar', 'Naique', 'Palondicar', 'Parcar', 'Porobo', 'Quencró', 'Raicar', 'Sinai Bobó', 'Sinai Cundó', 'Sinai Quirtonim', 'Sirvoicar', 'Tilvó', 'Xete', 'Zambaulicar'];

const JOBS = [['proprietário', 'proprietária'], ['proprietário', 'doméstica'], ['lavrador', 'doméstica'], ['negociante', 'doméstica'], ['empregado comercial', 'doméstica'], ['funcionário público', 'doméstica'], ['alfaiate', 'costureira'], ['carpinteiro', 'doméstica'], ['agricultor', 'doméstica'], ['escriturário', 'professora do ensino primário']];

// comarca -> the office's own name, its seat, and the concelhos and villages it served.
const COMARCAS = {
  Salcete: { seat: 'Margão', town: 'vila', concelhos: { Salcete: ['Benaulim', 'Betalbatim', 'Carmoná', 'Chinchinim', 'Colvá', 'Curtorim', 'Loutulim', 'Macasana', 'Majordá', 'Navelim', 'Nuvém', 'Orlim', 'Raia', 'Seraulim', 'Varcá', 'Assolná'], 'Mormugão': ['Chicalim', 'Cortalim', 'Quelossim', 'Sancoale', 'Velsão'] } },
  Bardez: { seat: 'Mapuçá', town: 'vila', concelhos: { Bardez: ['Aldoná', 'Anjuna', 'Assagão', 'Calangute', 'Candolim', 'Guirim', 'Moirá', 'Nagoá', 'Nerul', 'Parrá', 'Pilerne', 'Pomburpá', 'Saligão', 'Sangoldá', 'Siolim', 'Socorro', 'Tivim', 'Ucassaim'] } },
  Ilhas: { seat: 'Pangim', town: 'cidade', concelhos: { 'Ilhas de Goa': ['Azossim', 'Bambolim', 'Calapor', 'Carambolim', 'Chorão', 'Curca', 'Goa Velha', 'Mandur', 'Mercês', 'Neurá', 'Piedade', 'Ribandar', 'Siridão', 'Talaulim', 'Taleigão'], 'Pondá': ['Bandorá', 'Betqui', 'Borim', 'Candolá', 'Priol', 'Queulá', 'Querim', 'Sirodá'] } },
  Bicholim: { seat: 'Bicholim', town: 'vila', concelhos: { Bicholim: ['Amoná', 'Cudnem', 'Maem', 'Naroá', 'Pale', 'Sirigão'], 'Pernem': ['Arambol', 'Corgão', 'Mandrem', 'Morgim'], Satari: ['Gululem', 'Honda', 'Valpoi'] } },
  'Quepém': { seat: 'Quepém', town: 'vila', concelhos: { 'Quepém': ['Cacorá', 'Curchorem', 'Molcornem', 'Xeldém'], 'Sanguém': ['Colém', 'Rivoná', 'Sanvordém', 'Dharbandorá'], 'Canácona': ['Cola', 'Loliém', 'Poinguinim'] } }
};

const FIELDS = ['Ambeachem Bhat', 'Aframento', 'Bandacodil', 'Cazan Voilo', 'Chimbelbhat', 'Culsabhat', 'Deulachem Xet', 'Dongorachem Bhat', 'Fondacho Mollo', 'Gallum', 'Gormollem', 'Igorjebhat', 'Khursabhat', 'Mandbhat', 'Modlem Bhat', 'Moroda', 'Novem Bhat', 'Oitalem', 'Pattantulem', 'Pequeno Oiteiro', 'Ponosabhat', 'Quegdivelem', 'Racnachem Bhat', 'Sorvodd', 'Tembim', 'Tolloi', 'Vagbhat', 'Voilem Gor', 'Xencrabhat', 'Zoriabhat'];

function person(r, faith, sex, family) {
  if (faith === 'h') {
    const sur = family || r.pick(HNAMES);
    if (sex === 'f') return { name: `${r.pick(HWOMEN)} ${sur}`, sex, sur };
    let a = r.pick(HMEN), b = r.pick(HMEN); if (a === b) b = 'Purso';
    return { name: `${a} ${b} ${sur}`, sex, sur };
  }
  const sur = family || (r.chance(0.35) ? `${r.pick(SURNAMES)} e ${r.pick(SURNAMES)}` : `${r.chance(0.3) ? 'de ' : ''}${r.pick(SURNAMES)}`);
  const parts = sur.split(' e '); if (parts.length === 2 && parts[0] === parts[1]) return person(r, faith, sex, family);
  const first = r.pick(sex === 'f' ? WOMEN : MEN), middle = r.pick(MIDDLE), twice = middle && first.includes(middle.split(' ').pop());
  return { name: [first, twice ? '' : middle, sur].filter(Boolean).join(' '), sex, sur };
}

const era = (date) => (date < '1959-01-01' ? 'rupia' : date < '1962-05-15' ? 'escudo' : 'rupee');

/* The same worth in the money of the day. `n` counts whole rupias; `part` is sixteenths or hundredths. */
function money(n, part, kind, style) {
  const s = style || 0;
  if (kind === 'rupia') {
    const t = part % 16, words = `${number(n, true)} rupias${t ? ` e ${number(t, true)} tanga${t > 1 ? 's' : ''}` : ''}`;
    return { words, figs: [`Rps. ${dotted(n)}-${t}-0`, `Rps. ${dotted(n)}:${String(t).padStart(2, '0')}:00`, `${dotted(n)} rupias${t ? ` e ${t} tanga${t > 1 ? 's' : ''}` : ''}`][s % 3] };
  }
  if (kind === 'escudo') { const v = Math.min(n * 6, 999000); return { words: `${number(v)} escudos`, figs: s % 2 ? `Esc. ${dotted(v)}$00` : `${dotted(v)}$00` }; }
  const p = part % 100;
  const paise = kind === 'naye' ? 'naye paise' : 'paise';
  return { words: `${number(n, true)} rupias${p ? ` e ${number(p)} ${paise}` : ''}`, figs: kind === 'naye' ? `Rps. ${dotted(n)}-${String(p).padStart(2, '0')} n. p.` : `Rps. ${dotted(n)}-${String(p).padStart(2, '0')}` };
}

// Where a relative or an agent might live, named as it was on that day.
function abroad(r, date) {
  const india = date < '1947-08-15' ? 'Índia Inglesa' : 'União Indiana';
  const goaIsIndian = date >= '1961-12-19';
  const list = [
    goaIsIndian ? 'Bombaim' : `Bombaim, ${india}`,
    goaIsIndian ? 'Belgão' : `Belgão, ${india}`,
    `Karachi, ${date < '1947-08-14' ? 'Índia Inglesa' : 'Paquistão'}`,
    `Nairobi, ${date < '1963-12-12' ? 'Colónia do Quénia' : 'Quénia'}`,
    `Dar-es-Salam, ${date < '1961-12-09' ? 'Território de Tanganica' : date < '1964-10-29' ? 'Tanganica' : 'Tanzânia'}`,
    `Lourenço Marques, ${date < '1951-06-11' ? 'Colónia' : 'Província'} de Moçambique`
  ];
  return r.pick(list);
}

const realm = (date) => (date < '1961-12-19' ? 'Estado da Índia' : 'território de Goa, Damão e Diu');

module.exports = { MEN, WOMEN, JOBS, COMARCAS, FIELDS, person, money, era, abroad, realm };
