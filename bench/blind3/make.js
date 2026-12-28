'use strict';
// Seeded generator: node make.js -> set.json, meta.json
const fs = require('fs');
let seed = 20261228;
const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = a => a[Math.floor(rnd() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = ri(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const cap = s => s.replace(/^(\[\[)?(\p{L})/u, (m, a, b) => (a || '') + b.toUpperCase());

// ---------- numbers and dates ----------
const U = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'catorze', 'quinze', 'dezasseis', 'dezassete', 'dezoito', 'dezanove'];
const TT = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
const H = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
function num(n, f) {
  if (n >= 1000) { const q = Math.floor(n / 1000), r = n % 1000; const h = q === 1 ? 'mil' : num(q, f) + ' mil'; return r ? h + (r < 100 || r % 100 === 0 ? ' e ' : ' ') + num(r, f) : h; }
  if (n === 100) return 'cem';
  if (n > 100) { const h = H[Math.floor(n / 100)], r = n % 100; const hh = f ? h.replace(/tos$/, 'tas').replace(/hentos$/, 'hentas') : h; return r ? hh + ' e ' + num(r, f) : hh; }
  if (n >= 20) { const r = n % 10; return TT[Math.floor(n / 10)] + (r ? ' e ' + num(r, f) : ''); }
  if (f && n === 1) return 'uma'; if (f && n === 2) return 'duas'; return U[n];
}
const MES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const ROM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const WD = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const leap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const dim = (y, m) => [31, leap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
const weekday = o => new Date(Date.UTC(o.y, o.m - 1, o.d)).getUTCDay();
const ageAt = (b, p) => p.y - b.y - (p.m < b.m || (p.m === b.m && p.d < b.d) ? 1 : 0);
const dW = o => `${o.d === 1 ? 'um' : num(o.d)} de ${MES[o.m - 1]} de ${num(o.y)}`;
const dF = o => `${o.d} de ${MES[o.m - 1]} de ${o.y}`;
const dR = o => `${o.d}-${ROM[o.m - 1]}-${o.y}`;
const dS = o => `${o.d}/${o.m}/${o.y}`;
const dAny = o => { const r = rnd(); return r < .5 ? dF(o) : r < .75 ? dW(o) : r < .9 ? dR(o) : dS(o); };
const startF = [
  o => `Aos ${num(o.d)} dias do mês de ${MES[o.m - 1]} do ano de ${num(o.y)}`,
  o => `No ano de ${num(o.y)}, aos ${num(o.d)} dias do mês de ${MES[o.m - 1]}`,
  o => `Em ${o.d} de ${MES[o.m - 1]} de ${o.y}`,
  o => `No ano do Nascimento de Nosso Senhor Jesus Cristo de ${num(o.y)}, aos ${num(o.d)} de ${MES[o.m - 1]}`,
  o => `No dia ${num(o.d)} de ${MES[o.m - 1]} de ${num(o.y)}`,
  o => `No ano de ${o.y}, em ${o.d} de ${MES[o.m - 1]}`,
  o => `Aos ${o.d} dias de ${MES[o.m - 1]} de ${o.y}`];
const endF = [dF, dR, dS, dW, o => `aos ${o.d} de ${MES[o.m - 1]} de ${o.y}`, o => `${o.y}, ${MES[o.m - 1]}, ${o.d}`, o => `${o.d}.${ROM[o.m - 1]}.${o.y}`, o => `ano de ${o.y}, dia ${o.d} de ${MES[o.m - 1]}`];
const midF = [o => `hoje, ${dW(o)},`, o => `no dia de hoje, ${dF(o)},`, o => `nesta data de ${dR(o)},`, o => `neste ano de ${o.y}, a ${o.d} de ${MES[o.m - 1]},`, o => `aos ${num(o.d)} de ${MES[o.m - 1]} do corrente ano de ${num(o.y)},`];

// ---------- spelling before 1946 ----------
const OLD = { este: 'êste', estes: 'êstes', deste: 'dêste', destes: 'dêstes', neste: 'nêste', nestes: 'nêstes', esse: 'êsse', esses: 'êsses', desse: 'dêsse', nesse: 'nêsse', ele: 'êle', eles: 'êles', dele: 'dêle', deles: 'dêles', nele: 'nêle', neles: 'nêles', aquele: 'aquêle', daquele: 'daquêle', naquele: 'naquêle', sobre: 'sôbre', toda: 'tôda', todas: 'tôdas', acordo: 'acôrdo', termo: 'têrmo', termos: 'têrmos', foro: 'fôro', governo: 'govêrno', terço: 'têrço', cerca: 'cêrca', selo: 'sêlo', interesse: 'interêsse', cinquenta: 'cinqüenta' };
const oldSpell = s => s.replace(/\p{L}+/gu, w => { const l = w.toLowerCase(); if (!Object.hasOwn(OLD, l)) return w; const r = OLD[l]; return w[0] === l[0] ? r : r[0].toUpperCase() + r.slice(1); });

// ---------- people ----------
const FM = ['Caetano', 'Lourenço', 'Inácio', 'Sebastião', 'Custódio', 'Mariano', 'Agostinho', 'Bernardo', 'Domingos', 'Roque', 'Cipriano', 'Aleixo', 'Diogo', 'Salvador', 'Jacinto', 'Remígio', 'Tomé', 'Valentim'];
const FF = ['Esperança', 'Piedade', 'Conceição', 'Filomena', 'Quitéria', 'Ermelinda', 'Joaquina', 'Natividade', 'Severina', 'Escolástica', 'Anunciação', 'Leopoldina', 'Rosalina', 'Engrácia'];
const MID = ['Francisco', 'do Rosário', 'Xavier', 'Piedade', 'António', 'Vicente', 'da Cruz', 'Santana'];
const MIDF = ['Maria', 'do Rosário', 'Rita', 'Francisca', 'da Cruz', 'Santana'];
const SUR = ['Fernandes', 'Rodrigues', 'Pereira', 'Dias', 'Gomes', 'Lobo', 'Barreto', 'Colaço', 'Furtado', 'Cardozo', 'Pinto', 'Rebelo', 'Araújo', 'Falcão', 'Fialho', 'Travasso', 'Quadros', 'Viegas', 'Monteiro', 'Afonso'];
const HM = ['Vitol', 'Rama', 'Xantarama', 'Narana', 'Gopala', 'Sadassiva', 'Vassudeva', 'Mucunda', 'Govinda', 'Babuló'], HF = ['Xantabai', 'Laximibai', 'Sitabai', 'Parvotibai', 'Radabai', 'Ganganbai'];
const HS = ['Naique', 'Porobo', 'Camotim Mamai', 'Gauncar', 'Dessai', 'Xete Verencar', 'Poi Angló', 'Gauda', 'Sinai Borcar', 'Raiturcar'];
const GM = ['Jivanlal', 'Naranji', 'Premji', 'Ibraimo', 'Cassamo', 'Ranchorji', 'Maganlal'], GF = ['Jamnabai', 'Ratanbai', 'Fatmabai', 'Lilavanti'], GS = ['Tandel', 'Soni', 'Vania', 'Patel', 'Mansuri', 'Bandari'];
const PRO = ['proprietário|proprietária', 'lavrador|lavradora', 'negociante|negociante', 'professor|professora', 'alfaiate|costureira', 'carpinteiro|doméstica', 'marítimo|doméstica', 'ourives|doméstica', 'pescador|vendedeira', 'empregado do comércio|doméstica', 'pedreiro|doméstica'];
const CIV = ['casado|casada', 'solteiro, maior|solteira, maior', 'viúvo|viúva', 'casado|casada'];
const used = new Set();
function person(c, g, over = {}) {
  g = g || pick(['m', 'm', 'f']); const f = g === 'f'; let n = over.name;
  while (!n) {
    const r = rnd();
    if (c.com.guj && r < .6) n = `${pick(f ? GF : GM)} ${pick(['Naran', 'Gopal', 'Valabdás', 'Ismael', 'Ravji'])} ${pick(GS)}`;
    else if (r > .72) n = `${pick(f ? HF : HM)} ${pick(['Rogunata', 'Panduronga', 'Custam', 'Bicu', 'Loximona'])} ${pick(HS)}`;
    else { const s1 = pick(SUR), s2 = pick(SUR.filter(x => x !== s1)); n = `${pick(f ? FF : FM)} ${pick(f ? MIDF : MID)} ${s1}${rnd() < .35 ? ' e ' + s2 : ' ' + s2}`; }
    if (used.has(n)) n = null;
  }
  used.add(n);
  const sel = s => s.split('|')[f ? 1 : 0], p = { n, g, o: f ? 'a' : 'o', a_: f ? 'a' : '', do: f ? 'da' : 'do', ao: f ? 'à' : 'ao', pelo: f ? 'pela' : 'pelo', no: f ? 'na' : 'no' };
  const civ = sel(pick(CIV)), pro = sel(pick(PRO)), res = over.res || pick(c.com.v), mor = f ? 'moradora' : 'morador';
  const age = over.age ? '{AGE}' : '';
  p.f = pick([`${n}, ${civ}, ${pro}${age}, ${mor} em ${res}`, `${n}, ${pro}, ${civ}${age}, residente em ${res}`, `${n}${age}, ${civ}, natural de ${pick(c.com.v)} e ${mor} em ${res}, ${pro}`]);
  p.res = res; return p;
}

// ---------- places ----------
const COM = [
  { de: 'das Ilhas de Goa', conc: 'concelho das Ilhas de Goa', sede: y => y < 1962 ? pick(['cidade de Nova Goa', 'cidade de Pangim']) : 'cidade de Pangim', s: 'Pangim', v: ['Taleigão', 'Santa Cruz', 'Agaçaim', 'Chorão', 'Ribandar', 'Siridão', 'Goa Velha', 'Mercês'] },
  { de: 'de Salsete', conc: 'concelho de Salsete', sede: () => 'vila de Margão', s: 'Margão', v: ['Benaulim', 'Curtorim', 'Raia', 'Loutulim', 'Chinchinim', 'Assolnã', 'Colvá', 'Verna', 'Majordá', 'Navelim'] },
  { de: 'de Bardez', conc: 'concelho de Bardez', sede: () => 'vila de Mapuçá', s: 'Mapuçá', v: ['Aldoná', 'Saligão', 'Assagão', 'Siolim', 'Calangute', 'Parrá', 'Ucassaim', 'Moirá', 'Candolim', 'Nachinolá'] },
  { de: 'de Bicholim', conc: 'concelho de Bicholim', sede: () => 'vila de Bicholim', s: 'Bicholim', v: ['Sanquelim', 'Mulgão', 'Maem', 'Naroá', 'Piligão'] },
  { de: 'de Quepém', conc: 'concelho de Quepém', sede: () => 'vila de Quepém', s: 'Quepém', v: ['Xeldém', 'Curchorém', 'Assoldá', 'Ambaulim', 'Molcorném'] },
  { de: 'de Damão', conc: 'concelho de Damão', sede: () => 'cidade de Damão', s: 'Damão', guj: 1, v: ['Damão Pequeno', 'Damão Grande', 'Dabel', 'Dunetá', 'Varacunda', 'Cachigão'] },
  { de: 'de Diu', conc: 'concelho de Diu', sede: () => 'cidade de Diu', s: 'Diu', guj: 1, v: ['Brancavará', 'Bucharvará', 'Gogolá', 'Fudam', 'Nagoá'] }];
const PN = ['Bandeachem Batta', 'Dongrachem Molly', 'Tolleachem Bhatt', 'Oiteiro Pequeno', 'Palmar de Cima', 'Várzea Redonda', 'Mangueiral Velho', 'Sorvontacodil', 'Poço da Jaqueira', 'Ximpeamoroda', 'Cajual da Ladeira', 'Aforamento Novo', 'Canto da Levada', 'Vaddeacodil', 'Marinha do Meio', 'Tamarindo Grande', 'Horta do Tanque', 'Combecodil'];
function prop(c) {
  const v = pick(c.com.v), q = pick(PN), k = pick([['um prédio rústico', 'o'], ['um palmar', 'o'], ['uma várzea', 'a'], ['um terreno de cajual', 'o'], ['uma casa térrea coberta de telha com seu quintal', 'a'], ['um prédio misto, de casa e palmar', 'o'], ['uma courela de arrozal', 'a']]);
  const cf = shuffle(['com o caminho público', 'com a vala de esgoto', 'com o ribeiro', 'com a várzea da comunidade', 'com bens dos herdeiros de ' + person(c, 'm').n, 'com o prédio de ' + person(c).n, 'com o oiteiro']);
  const r = ri(0, 3), a = pick([ri(3, 31), ri(43, 90)]) * 50;
  return [
    `${k[0]} conhecid${k[1]} por "${q}", sit${k[1]} em ${v}, ${c.com.conc}, que confronta a nascente ${cf[0]}, a poente ${cf[1]}, a norte ${cf[2]} e a sul ${cf[3]}`,
    `${k[0]} denominad${k[1]} "${q}", na aldeia de ${v}, com a área de ${num(a)} metros quadrados, partindo do norte ${cf[0]} e do sul ${cf[1]}`,
    `${k[0]} em ${v}, ${c.com.conc}, a que chamam "${q}", descrit${k[1]} na Conservatória do Registo Predial sob o número ${ri(2100, 29000)} e inscrit${k[1]} na matriz sob o artigo ${ri(11, 890)}`,
    `${k[0]} de nome "${q}", situad${k[1]} em ${v}, com cerca de ${a} m2, limitad${k[1]} a norte e nascente ${cf[0]} e a sul e poente ${cf[1]}`][r];
}
function money(c) {
  const y = c.y;
  if (y < 1959) { const n = ri(6, 160) * 25; return pick([`${num(n, 1)} rupias`, `${num(n, 1)} rupias`, `${num(n, 1)} rupias e ${pick(['quatro', 'oito', 'doze'])} tangas`, `Rps. ${n}:00:00`]); }
  if (y < 1962) { const n = ri(4, 90) * 200; return pick([`${num(n)} escudos`, `${String(n).replace(/(\d)(\d{3})$/, '$1.$2')}$00`, `${num(n)} escudos, moeda corrente`]); }
  const n = ri(6, 160) * 50; return pick([`${num(n, 1)} rupias`, `Rs. ${String(n).replace(/(\d)(\d{3})$/, '$1.$2')},00`, `${num(n, 1)} rupias, moeda corrente da União Indiana`]);
}

// ---------- closings and fillers ----------
const cPub = [
  c => `Assim o disseram e outorgaram, sendo testemunhas ${c.T}, que assinam comigo, notário, depois de lida em voz alta.`,
  c => `De tudo dou fé. Foram testemunhas presentes ${c.T}. Lida e achada conforme, vai ser assinada por quem sabe escrever.`,
  c => `Este instrumento foi lido perante todos e das testemunhas ${c.T}, ratificado e assinado. Eu, ${c.nt}, notário, o subscrevi.`,
  c => `Em firmeza do que assim outorgaram, e na presença de ${c.T}, testemunhas idóneas, se lavrou o presente, que todos vão assinar.`,
  c => `Não havendo mais que declarar, encerrei o acto, a que assistiram ${c.T}. Os que não sabem escrever deixam a impressão digital.`,
  c => `E eu, ${c.nt}, a fiz escrever, conferi e assino em público e raso com as testemunhas ${c.T}.`];
const cPriv = [
  c => `Por ser verdade, assina perante ${c.T}, que também assinam.`,
  c => `Feito em duplicado e assinado na presença de ${c.T}.`,
  c => `Foram testemunhas ${c.T}.`,
  c => `E para constar se passou o presente, que vai por mim escrito e assinado, com as testemunhas ${c.T}.`,
  c => `Seguem as assinaturas, reconhecidas por semelhança, e as das testemunhas ${c.T}.`];
const fillPub = ['Adverti os interessados da obrigação de requererem o registo no prazo legal.', 'As despesas do acto, incluindo o selo e os emolumentos, ficam por conta de quem adquire o direito.', 'Verifiquei a identidade e a capacidade jurídica de quem outorga, por serem pessoas do meu conhecimento.', 'Exibiu-se o conhecimento da contribuição predial, que mostra não haver imposto em dívida.', 'Ressalva-se a servidão de águas a favor dos prédios inferiores, tal como sempre se praticou.', 'Fica arquivada no maço respectivo a planta do imóvel, rubricada em todas as folhas.', 'Interveio como intérprete da língua concani, por algum dos presentes não entender a portuguesa, pessoa idónea que prestou juramento.', 'Das árvores existentes se fez relação à parte, que se dá aqui por reproduzida.'];
const fillPriv = ['O selo devido foi pago por verba.', 'Qualquer questão que surja será resolvida, antes de mais, por dois louvados escolhidos entre os vizinhos.', 'Cada interessado fica com um exemplar de igual teor.', 'Os marcos de pedra existentes conservam-se no lugar em que estão.', 'O texto foi lido e explicado em concani a quem não percebe bem o português.', 'As árvores de fruto do lado do caminho entram nesta conta.', 'Nada mais há a exigir de parte a parte por causa das benfeitorias.', 'Este papel obriga igualmente os herdeiros de quem o assina.'];

const fillOld = ['Sobre este ajuste não há reserva alguma.', 'Todas as folhas deste documento vão rubricadas.', 'As partes ficaram cientes deste acordo e dos seus efeitos.', 'Neste termo não entram os bens móveis.', 'Deste papel se tirou uma cópia para quem a pediu.', 'Nenhum dos presentes tem interesse contrário ao que nele se escreve.', 'O selo está pago e este escrito não leva emendas.', 'Todas as dúvidas sobre os limites ficaram esclarecidas.'];
const hasOld = t => (t.match(/\p{L}+/gu) || []).some(w => Object.hasOwn(OLD, w.toLowerCase()));
// ---------- frames: style, pub, uses money ----------
const F = [];
const fr = (style, pub, m, f) => F.push({ style, pub, m, f });
fr('venda', 1, 1, c => `${c.DS}, nesta ${c.sede} e Cartório Notarial da comarca ${c.com.de}, perante mim, ${c.nt}, notário, compareceram: como primeir${c.A.o} outorgante, ${c.A.f}; e como segund${c.B.o}, ${c.B.f}. Disse ${c.A.o} primeir${c.A.o} que é don${c.A.o} e legítim${c.A.o} possuidor${c.A.a_} de ${c.P}. {1} Que, pela presente escritura e pelo preço de ${c.M}, já recebido, vende ${c.B.ao} segund${c.B.o} outorgante o referido imóvel, com todas as suas pertenças. {2} Respondeu ${c.B.o} segund${c.B.o} que aceita a venda nos termos exarados. {3} ${c.Z}`);
fr('venda', 1, 1, c => `ESCRITURA DE COMPRA E VENDA. Saibam quantos este público instrumento virem que, ${c.DM} no meu cartório da ${c.sede}, ${c.A.f}, vendeu a ${c.B.f}, ${c.P}. {1} A quantia ajustada foi de ${c.M}, contada e entregue à minha vista, de que se dá quitação. {2} A posse transfere-se desde já, sem dependência de outra formalidade. {3} ${c.Z}`);
fr('venda', 0, 1, c => `Eu, ${c.A.f}, declaro vender, como de facto vendo, a ${c.B.f}, ${c.P}, por ${c.M}. {1} Obrigo-me a fazer esta venda boa e de paz e a responder pela evicção. {2} O comprador entra hoje na posse e paga daqui em diante as contribuições. {3} ${c.Z} ${c.com.s}, ${c.DE}.`);
fr('doação', 1, 0, c => `Doação entre vivos que faz ${c.A.f}, a favor de ${c.B.f}. Compareceram ambos ${c.DM} perante mim, ${c.nt}, notário da comarca ${c.com.de}. Por livre vontade e em paga dos bons serviços recebidos, ${c.A.n} doa ${c.P}. {1} Reserva para si o usufruto enquanto viver, podendo colher os cocos e o arroz. {2} ${c.B.n} aceitou e agradeceu a liberalidade. {3} ${c.Z}`);
fr('doação', 1, 0, c => `${c.DS}, na residência ${c.A.do} doador${c.A.a_}, aonde vim a rogo, disse ${c.A.f}, que por este acto dá e doa, para sempre, a ${c.B.f}, ${c.P}. {1} A doação é feita por conta da quota disponível e com o encargo de uma esmola anual aos pobres da aldeia. {2} ${c.B.n}, presente, declarou aceitar. {3} ${c.Z}`);
fr('doação', 0, 0, c => `Pelo presente escrito quero que se saiba que dei a ${c.B.f}, ${c.P}. {1} Dou por gratidão e sem paga alguma, e ninguém de minha casa poderá pedir a restituição. {2} O encargo do foro passa para quem recebe. {3} ${c.Z} Escrito em ${c.A.res0}, ${c.DE}, por mim, ${c.A.f}.`);
fr('partilha', 1, 0, c => `Partilha amigável. ${c.DS}, no cartório da comarca ${c.com.de}, reuniram-se ${c.A.f}, e ${c.B.f}, únicos interessados na herança indivisa de ${c.H.n}. Os bens constam de ${c.P}, e de alguns móveis. {1} Acordaram em que o imóvel fique ${c.A.ao} primeir${c.A.o}, e que ${c.B.o} segund${c.B.o} receba os móveis e as jóias. {2} Nenhum deles tem mais que reclamar da herança. {3} ${c.Z}`);
fr('partilha', 1, 1, c => `Entre ${c.A.f}, e ${c.B.f}, foi dito perante mim, ${c.nt}, ${c.DM} que são co-herdeiros de ${c.H.n} e querem pôr fim à indivisão de ${c.P}. {1} Dividem o imóvel em duas metades por uma linha direita marcada com estacas. {2} Para igualar os quinhões paga ${c.A.o} primeir${c.A.o} ${c.B.ao} segund${c.B.o} tornas de ${c.M}. {3} ${c.Z}`);
fr('partilha', 0, 0, c => `Termo de partilhas em família. Nós, ${c.A.f}, e ${c.B.f}, repartimos por sorte o que ficou de ${c.H.n}, a saber: ${c.P}, bem como a louça e o gado. {1} A metade do lado do poço coube a ${c.A.n} e a outra a ${c.B.n}. {2} Os papéis antigos da casa ficam guardados com quem habita nela. {3} ${c.Z} ${c.com.s}, ${c.DE}.`);
fr('testamento', 1, 0, c => `TESTAMENTO PÚBLICO. ${c.DS}, em casa ${c.A.do} testador${c.A.a_}, onde eu, ${c.nt}, notário, me desloquei, ditou-me ${c.A.f}, em seu perfeito juízo, a sua última vontade. Deixa a ${c.B.n}, ${c.P}. {1} Quer enterro simples e doze missas ou esmolas por sua alma, conforme o uso da terra. {2} Nomeia testamenteiro ${c.H.n} e revoga qualquer testamento anterior. {3} ${c.Z}`);
fr('testamento', 0, 0, c => `Em nome de Deus. Eu, ${c.A.f}, estando são de entendimento, faço por minha mão este testamento cerrado. Lego a ${c.B.n}, que comigo vive, ${c.P}. {1} O remanescente será repartido igualmente pelos meus herdeiros legítimos. {2} Peço que não haja luto demorado nem despesas de vaidade. {3} ${c.Z} Feito em ${c.A.res0}, ${c.DE}.`);
fr('testamento', 1, 0, c => `Saibam os que este instrumento de última vontade virem que ${c.DM} me declarou ${c.A.f}, o seguinte: que institui por herdeir${c.B.o} universal ${c.B.n}, a quem deixa, entre outros bens, ${c.P}. {1} Que as dívidas da casa serão pagas antes de quaisquer legados. {2} Que recomenda aos seus que vivam em boa harmonia. {3} ${c.Z}`);
fr('arrendamento', 0, 1, c => `CONTRATO DE ARRENDAMENTO. Primeiro contraente, como senhorio: ${c.A.f}. Segundo contraente, como rendeiro: ${c.B.f}. Objecto: ${c.P}. {1} Renda anual: ${c.M}, a pagar depois da colheita. O rendeiro cuida das valas e não corta árvore alguma sem licença. {2} Faltando ao pagamento, pode o senhorio pedir o despejo. {3} ${c.Z} ${c.com.s}, ${c.DE}.`);
fr('arrendamento', 1, 1, c => `${c.DS}, compareceram no Cartório Notarial da comarca ${c.com.de} ${c.A.f}, e ${c.B.f}. Disse ${c.A.n} que dá de arrendamento a ${c.B.n}, ${c.P}, mediante a renda de ${c.M} por ano. {1} As benfeitorias úteis ficam pertencendo ao prédio, sem direito a indemnização. {2} É proibido subarrendar. {3} ${c.Z}`);
fr('arrendamento', 0, 1, c => `Entre os abaixo assinados, ${c.A.f}, e ${c.B.f}, ajustou-se ${c.DM} o seguinte. Um dá e o outro toma de renda ${c.P}. {1} Paga-se por ano ${c.M}, em duas prestações iguais, pelo Natal e pelo São João. {2} O gado não pode entrar no arrozal antes da ceifa. {3} ${c.Z}`);
fr('hipoteca', 1, 1, c => `Mútuo com hipoteca. ${c.DS}, perante mim, ${c.nt}, notário na ${c.sede}, ${c.A.f}, confessou-se devedor${c.A.a_} a ${c.B.f}, da quantia de ${c.M}, que recebeu de empréstimo ao juro de seis por cento ao ano. Em garantia hipoteca ${c.P}. {1} O pagamento antecipado é permitido com aviso de trinta dias. {2} ${c.B.n} aceita a dívida e a garantia. {3} ${c.Z}`);
fr('hipoteca', 1, 1, c => `Por esta escritura, lavrada ${c.DM} em ${c.com.s}, ${c.A.f}, para segurança do empréstimo de ${c.M} que lhe fez ${c.B.f}, constitui hipoteca sobre ${c.P}. {1} Vencida e não paga a dívida, poderá ${c.B.o} credor${c.B.a_} executar o imóvel. {2} O cancelamento do registo fica dependente de quitação em forma. {3} ${c.Z}`);
fr('procuração', 1, 0, c => `PROCURAÇÃO. ${c.DS}, no meu cartório da ${c.sede}, compareceu ${c.A.f}, que disse constituir seu bastante procurador${c.B.a_} ${c.B.f}, a quem dá poderes para administrar, arrendar ou vender ${c.P}. {1} Poderá receber rendas, passar recibos, assinar escrituras e requerer o que for preciso nas repartições. {2} Tudo o que fizer haverá por firme e valioso. {3} ${c.Z}`);
fr('procuração', 0, 0, c => `Eu, ${c.A.f}, dou por este meio poderes a ${c.B.f}, para me representar em tudo o que toque a ${c.P}. {1} Pode fazer composições com os vizinhos, pagar foros e contribuições, e nomear advogado se houver demanda. {2} Não pode, contudo, substabelecer. {3} ${c.Z} ${c.DE0}, em ${c.com.s}.`);
fr('procuração', 1, 0, c => `Compareceu perante mim ${c.DM} ${c.A.f}, e disse que, não podendo tratar em pessoa dos seus negócios, nomeia procurador${c.B.a_} ${c.B.f}. Os poderes respeitam somente a ${c.P}. {1} Entre eles está o de comparecer em juízo e na Repartição de Fazenda. {2} O mandato é gratuito e revogável a todo o tempo. {3} ${c.Z}`);
fr('recibo de quitação', 0, 1, c => `RECIBO. Recebi de ${c.B.f}, a quantia de ${c.M}, última parte do que me devia pela compra de ${c.P}. {1} Dou plena quitação e nada mais tenho a haver a este título. {2} Entrego nesta ocasião os papéis antigos que estavam em meu poder. {3} ${c.Z} ${c.com.s}, ${c.DE}. ${c.A.f}.`);
fr('recibo de quitação', 1, 1, c => `Quitação e distrate. ${c.DS}, disse perante mim, ${c.nt}, notário, ${c.A.f}, que recebeu de ${c.B.f}, a soma de ${c.M}, e que por isso dá por extinta a hipoteca que pesava sobre ${c.P}. {1} Autoriza o cancelamento do respectivo registo. {2} Os documentos da dívida foram inutilizados com um traço. {3} ${c.Z}`);
fr('recibo de quitação', 0, 1, c => `Declaro que ${c.DM} me foi entregue por ${c.B.f}, a renda vencida de ${c.M}, relativa a ${c.P}. {1} Fica assim em dia a conta do ano agrícola. {2} As reparações do valado serão descontadas na próxima renda. {3} ${c.Z} Assina como senhorio ${c.A.f}.`);
fr('declaração', 0, 0, c => `DECLARAÇÃO. Para os devidos efeitos, eu, ${c.A.f}, declaro sob minha honra que possuo, em meu nome e à vista de todos, ${c.P}. {1} Sempre ali colhi os frutos e paguei os encargos, sem oposição de ninguém. {2} Faço esta declaração por me ser pedida por ${c.B.f}, confinante. {3} ${c.Z} ${c.com.s}, ${c.DE}.`);
fr('declaração', 1, 0, c => `Auto de declarações. ${c.DS}, na ${c.sede}, apresentou-se ${c.A.f}, o qual, advertido de que devia falar verdade, disse o que segue sobre ${c.P}. {1} Que conhece o imóvel desde criança e nunca viu ali outro dono. {2} Que ${c.B.n} apenas ocupa uma barraca por favor. {3} ${c.Z}`.replace(', o qual, advertido', `, ${c.A.g === 'f' ? 'a qual, advertida' : 'o qual, advertido'}`));
fr('declaração', 0, 0, c => `A quem interessar. Declara ${c.A.f}, ${c.DM} que autorizou ${c.B.f}, a levantar um muro de pedra na estrema de ${c.P}. {1} O muro não passará de metro e meio de altura e terá uma cancela. {2} A autorização não importa cedência do terreno. {3} ${c.Z}`);
fr('permuta', 1, 0, c => `Escritura de troca. ${c.DS}, no Cartório Notarial da comarca ${c.com.de}, foi dito por ${c.A.f}, que é senhor${c.A.a_} de ${c.P}; e por ${c.B.f}, que possui um tracto de palmar contíguo. {1} Trocam entre si os dois imóveis, por serem de valor igual, sem torna. {2} Cada um entra logo na posse do que recebe. {3} ${c.Z}`);
fr('permuta', 0, 1, c => `Escrito particular de permuta. ${c.A.f}, cede a ${c.B.f}, ${c.P}, e recebe em troca uma casa no mesmo bairro. {1} Por ser de maior valor o que cede, recebe mais ${c.M}. {2} As duas partes darão uma à outra os títulos que possuem. {3} ${c.Z} Assim ajustado em ${c.com.s}, ${c.DE}.`);
fr('demarcação', 0, 0, c => `Acordo sobre extremas. Os vizinhos ${c.A.f}, e ${c.B.f}, juntaram-se ${c.DM} no lugar de ${c.P}. {1} Percorreram a linha divisória e assentaram seis marcos de laterite, contados do poço para o caminho. {2} Reconhecem essa linha como definitiva e desistem de qualquer pleito. {3} ${c.Z}`);
fr('demarcação', 1, 0, c => `AUTO DE DEMARCAÇÃO. ${c.DS}, em ${c.v2}, estando presentes ${c.A.f}, e ${c.B.f}, com os louvados por eles escolhidos, procedeu-se à medição e avivamento dos limites de ${c.P}. {1} Mediu-se a frente em ${num(c.k)} metros a partir do marco velho. {2} Ninguém protestou contra a operação. {3} ${c.Z}`);
fr('promessa de venda', 0, 1, c => `CONTRATO-PROMESSA. ${c.A.f}, promete vender, e ${c.B.f}, promete comprar, ${c.P}, por ${c.M}. {1} Como sinal foi entregue a décima parte do preço. Se faltar quem vende, restitui o sinal em dobro; se faltar quem compra, perde-o. {2} A escritura será feita logo que esteja pronta a certidão do registo. {3} ${c.Z} ${c.com.s}, ${c.DE}.`);
fr('promessa de venda', 0, 1, c => `Pelo presente, ajustado ${c.DM} obriga-se ${c.A.f}, a vender a ${c.B.f}, ${c.P}. {1} O preço combinado é de ${c.M}, pagável no acto da escritura. {2} Até lá os frutos pertencem a quem vende, que não poderá onerar o imóvel. {3} ${c.Z}`);
fr('aforamento', 1, 1, c => `CARTA DE AFORAMENTO. ${c.DS}, no cartório da ${c.sede}, ${c.A.f}, na qualidade de senhorio directo, deu de aforamento perpétuo a ${c.B.f}, ${c.P}. {1} O foro anual é de ${c.M}, pago de uma só vez. {2} O enfiteuta obriga-se a cultivar a terra e a pedir licença para a alienar. {3} ${c.Z}`);
fr('aforamento', 0, 1, c => `Renovação de aforamento. Reconhece ${c.B.f}, que traz de foro a ${c.A.f}, ${c.P}. {1} Continua a pagar ${c.M} por ano e mantém todas as obrigações antigas. {2} O domínio directo não se altera por esta renovação. {3} ${c.Z} ${c.com.s}, ${c.DE}.`);
fr('habilitação de herdeiros', 1, 0, c => `Habilitação. ${c.DS}, perante mim, ${c.nt}, notário, declararam três pessoas dignas de crédito que por óbito de ${c.H.n} ficaram por seus únicos herdeiros ${c.A.f}, e ${c.B.f}. Da herança faz parte ${c.P}. {1} Não há menores, ausentes nem interditos. {2} Não consta disposição de última vontade que altere a sucessão. {3} ${c.Z}`);
fr('habilitação de herdeiros', 1, 0, c => `Certifico e faço constar que, em escritura lavrada ${c.DM} no cartório da comarca ${c.com.de}, ${c.A.f}, justificou ser herdeir${c.A.o}, com ${c.B.n}, de ${c.H.n}. O espólio compreende ${c.P}. {1} Os declarantes confirmaram conhecer a família de longa data. {2} Fica assim provada a qualidade de herdeiros para efeito de averbamento. {3} ${c.Z}`);
fr('servidão', 0, 1, c => `Escrito de passagem. ${c.A.f}, don${c.A.o} de ${c.P}, concede a ${c.B.f}, passagem a pé e com carro de bois por uma faixa de dois metros. {1} Em paga recebe ${c.M}, por uma só vez. {2} A passagem não pode ser tapada nem alargada. {3} ${c.Z} ${c.com.s}, ${c.DE}.`);
fr('servidão', 1, 0, c => `${c.DS}, na ${c.sede}, constituiu-se por escritura uma servidão de águas. Outorgaram ${c.A.f}, e ${c.B.f}. A água nasce em ${c.P}, e correrá por rego aberto até ao arrozal vizinho. {1} O dono do prédio serviente não a poderá desviar nem sujar. {2} A limpeza do rego é feita a meias, antes das chuvas. {3} ${c.Z}`);
fr('cessão de quinhão', 1, 1, c => `Cessão de direitos hereditários. ${c.DS}, compareceu ${c.A.f}, e disse que lhe pertence um terço da herança de ${c.H.n}, onde se inclui ${c.P}. {1} Que cede esse quinhão a ${c.B.f}, por ${c.M}, já satisfeitos. {2} Que não responde pelas dívidas da herança que venham a aparecer. {3} ${c.Z}`);
fr('cessão de quinhão', 0, 1, c => `Nós abaixo assinados ajustamos ${c.DM} a cedência do quinhão que ${c.A.f}, tem em ${c.P}. {1} Quem o recebe é ${c.B.f}, que por ele deu ${c.M}. {2} Os demais co-proprietários foram avisados e não quiseram preferir. {3} ${c.Z}`);
const CERT = { style: 'certidão', pub: 1, m: 0 };

// ---------- context ----------
function ctx(date, o = {}) {
  const c = { y: date.y, date };
  c.com = o.com !== undefined ? COM[o.com] : (rnd() < .84 ? COM[pick([0, 1, 1, 2, 2, 3, 4])] : COM[pick([5, 6])]);
  c.sede = c.com.sede(c.y); c.v2 = pick(c.com.v);
  c.DS = pick(startF)(date); c.DE = pick(endF)(date); c.DE0 = pick([dF, dR, dW])(date); c.DE0 = cap(c.DE0); c.DM = pick(midF)(date);
  c.nm = g => person(c, g);
  c.H = c.nm(); c.nt = c.nm('m').n;
  const w1 = c.nm('m').n, w2 = c.nm('m').n, v = pick(c.com.v); c.T = pick([`${w1} e ${w2}, ambos de ${v}`, `${w1}, barbeiro, e ${w2}, marceneiro`, `${w1} e ${w2}, casados, vizinhos do lugar`, `${w1}, de ${v}, e ${w2}, desta localidade`]);
  c.k = ri(18, 95);
  const shift = (yy, sgn) => { const y = date.y + sgn * yy, m = ri(1, 12); return { y, m, d: ri(1, 28) }; };
  c.past = (a, b) => shift(ri(a, b), -1); c.fut = (a, b) => shift(ri(a, b), 1);
  c.d = dAny; c.vil = () => pick(c.com.v);
  return c;
}
function render(date, frame, o) {
  // o: {com, name, x(c)=>{t,topic}, s:bool, m, r}
  const c = ctx(date, o);
  const topicAge = o.noAge || rnd() > .2;
  c.A = person(c, o.g, { name: o.name, res: o.r, age: !topicAge });
  c.A.res0 = o.r ? pick(c.com.v) : c.A.res;
  c.B = person(c); c.P = prop(c); c.M = o.m ? o.m(c) : money(c);
  const X = o.x ? o.x(c) : null;
  let s = null, aged = !!X && /age|marriage/.test(X.topic);
  if (o.s) { const cand = SEC.filter(z => !(z.topic === 'term' && /testamento|habilitação|procuração|declaração/.test(frame.style)) && !(z.topic === 'age' && X && X.topic === 'marriage') && (!X || !X.topic || z.topic !== X.topic) && !(o.name && z.topic === 'age') && inWin(c.y, z.w)); const z = pick(cand); s = z.f(c); if (z.topic === 'age') aged = true; }
  c.Z = pick(frame.pub ? cPub : cPriv)(c);
  const ageTxt = aged ? '' : `, de ${ri(27, 66)} anos de idade`;
  let t = frame.f(c).replace(/\{AGE\}/g, ageTxt);
  const pos = shuffle(['{1}', '{2}', '{3}']);
  if (X) t = t.replace(pos[0], () => cap(X.t)); if (s) t = t.replace(pos[1], () => cap(s));
  const fill = shuffle(frame.pub ? fillPub : fillPriv); let i = 0;
  const target = ri(100, 150), wc = q => q.replace(/\{\d\}/g, '').split(/\s+/).filter(Boolean).length;
  if (c.y < 1946 ? !hasOld(t) : rnd() < .15) t = t.replace(pos[2], () => pick(fillOld));
  else if (wc(t) < target) t = t.replace(pos[2], () => fill[i++]);
  t = t.replace(/\{\d\}/g, '').replace(/ +/g, ' ').trim();
  t = t.replace(/, ,/g, ',').replace(/,\./g, '.').replace(/ ,/g, ',').replace(/somente/g, 'sòmente');
  if (c.y < 1946) t = oldSpell(t);
  return t;
}
const inWin = (y, w) => !w || (y >= w[0] && y <= w[1]);
const mul = (d, n) => ({ y: d.y + n, m: d.m, d: d.d });

// ---------- second-date sentences (true) ----------
const SEC = [
  { topic: 'origin', f: c => `O imóvel foi adquirido por escritura de ${c.d(c.past(3, 40))}, lavrada na mesma comarca.` },
  { topic: 'origin', f: c => `O título mais antigo que se conhece é uma carta de ${c.d(c.past(45, 90))}.` },
  { topic: 'origin', f: c => `Este direito vem de uma partilha julgada por sentença de ${c.d(c.past(3, 35))}.` },
  { topic: 'origin', f: c => `O antepossuidor, ${c.nm('m').n}, comprara a mesma terra em ${c.d(c.past(12, 50))}.` },
  { topic: 'reg', f: c => `A inscrição a favor da família data de ${c.d(c.past(2, 30))}.` },
  { topic: 'reg', f: c => `Existe um averbamento de ${c.d(c.past(2, 25))}, que em nada altera as confrontações.` },
  { topic: 'age', f: c => `${c.A.n} nasceu em ${c.d(c.past(30, 68))}, segundo a certidão que apresentou.` },
  { topic: 'age', f: c => { const b = c.past(28, 70); return `Tem ${c.A.n} ${num(ageAt(b, c.date))} anos, pois nasceu em ${c.d(b)}.`; } },
  { topic: 'term', f: c => `O que aqui se ajusta deve estar inteiramente cumprido até ${c.d(c.fut(1, 6))}.` },
  { topic: 'term', f: c => { const s = { y: c.y + 1, m: 1, d: 1 }, n = ri(3, 9); return `Um caseiro continua no terreno pelo prazo de ${num(n)} anos, a contar de ${dF(s)} e a findar em ${dF({ y: s.y + n - 1, m: 12, d: 31 })}.`; } },
  { topic: 'death', f: c => `Um dos antigos donos, ${c.nm('m').n}, faleceu em ${c.d(c.past(2, 30))}, sem deixar descendentes.` },
  { topic: 'event', f: c => `O muro do lado da rua foi refeito depois das chuvas grandes de ${c.past(2, 20).y}.` },
];

// ---------- ordinary true sentences ----------
const T = (topic, f, w) => ({ topic, f, w });
const TRUE_ = [
  T('age', c => { const b = c.past(26, 72); return `Declarou ${c.A.n} contar ${num(ageAt(b, c.date))} anos de idade, por ter nascido em ${c.d(b)}, na freguesia de sua residência.`; }),
  T('age', c => { const b = c.past(26, 72); return `Do assento de nascimento, de ${c.d(b)}, resulta que ${c.A.n} nasceu nesse dia e tem hoje ${ageAt(b, c.date)} anos.`; }),
  T('age', c => { const b = c.past(9, 17); return `Na casa vive ainda uma sobrinha, nascida em ${c.d(b)}, que tem portanto ${num(ageAt(b, c.date))} anos e está sob tutela do avô.`; }),
  T('weekday', c => { const d = c.past(1, 6); return `Os interessados visitaram o lugar n${weekday(d) % 6 ? 'a' : 'o'} ${WD[weekday(d)]}, ${dF(d)}, e nada encontraram fora do seu lugar.`; }),
  T('weekday', c => { const d = c.past(1, 9); return `O pregão correu à porta da igreja n${weekday(d) % 6 ? 'a' : 'o'} ${WD[weekday(d)]}, ${dW(d)}, sem aparecer quem se opusesse.`; }),
  T('weekday', c => `Acrescenta-se que o dia de hoje, ${WD[weekday(c.date)]}, foi escolhido por todos poderem comparecer.`),
  T('term', c => { const s = c.past(1, 2), n = ri(5, 12); return `O palmar contíguo anda arrendado a ${c.nm('m').n} pelo prazo de ${num(n)} anos, com princípio em ${dF(s)} e fim em ${dF(mul(s, n))}.`; }),
  T('term', c => { const n = ri(4, 20); return `Convencionou-se uma preferência a favor do vizinho do sul por ${num(n)} anos contados de hoje, isto é, até ${dF(mul(c.date, n))}.`; }),
  T('marriage', c => { const b = c.past(45, 70), m = { y: b.y + ri(20, 30), m: ri(1, 12), d: ri(1, 28) }; return `O antecessor na posse, ${c.nm('m').n}, nasceu em ${c.d(b)} e casou em ${c.d(m)}, tudo conforme os assentos juntos.`; }),
  T('marriage', c => { const m = c.past(2, 22); return `Está junta a certidão do casamento celebrado em ${c.d(m)} entre dois dos antigos donos.`; }),
  T('death', c => `Os bens vieram de ${c.nm().n}, que se finou em ${c.d(c.past(3, 35))} e jaz no cemitério da aldeia.`),
  T('death', c => `Uma irmã de ${c.A.n}, que chegou a habitar ali, faleceu em ${c.d(c.past(2, 25))}, solteira e sem testamento.`),
  T('reg', c => `Na Conservatória foi feita a descrição em ${c.d(c.past(2, 30))}, sob o número ${ri(2100, 26000)}, a folhas ${ri(5, 190)} do livro B-${ri(11, 69)}.`),
  T('reg', c => `Apresentou-se a caderneta da matriz, conferida em ${c.d(c.past(2, 12))} pelo escrivão da Fazenda.`),
  T('origin', c => `A terra foi arrematada em hasta pública em ${c.d(c.past(4, 40))}, como mostra o auto que se exibiu.`),
  T('origin', c => `Parte do chão foi desanexada em ${c.d(c.past(3, 28))} para se abrir o caminho da escola.`),
  T('event', c => `Um inventário orfanológico, encerrado em ${c.d(c.past(2, 30))}, já descrevia o imóvel com as mesmas confrontações.`),
  T('event', c => `Sobre a posse houve demanda, terminada por composição de ${c.d(c.past(2, 24))}.`),
  T('', c => `A medição foi feita à corda e à fita, na presença dos confinantes, por não haver planta.`),
  T('', c => `As assinaturas foram feitas a tinta preta com caneta de aparo, e as emendas vão ressalvadas no fim.`),
  T('', c => `O texto foi batido à máquina de escrever em duas folhas, sem rasuras.`),
  T('', c => `Do lado da rua há uma capelinha da invocação de Nossa Senhora da Piedade, que fica de fora deste ajuste.`),
  T('', c => `Num canto do terreno levanta-se uma cruz de pedra, que os donos têm obrigação de caiar todos os anos.`),
  T('', c => `A casa tem sobrado, e quem mora em cima serve-se da escada do quintal, como é costume antigo.`),
  T('', c => `Correspondência e avisos serão entregues por mão própria ou por carta registada na estação postal de ${c.com.s}.`),
  T('', c => `Um filho de ${c.A.n} trabalha embarcado numa companhia de navegação e deu por carta o seu consentimento.`),
  T('', c => `Metade dos rendimentos é mandada todos os anos a um irmão que vive em Bombaim, na Índia Inglesa, onde é cozinheiro.`, [1930, 1946]),
  T('', c => `Um dos filhos está em Carachi, na Índia Inglesa, e foi avisado por carta do que aqui se faz.`, [1930, 1946]),
  T('', c => `Um cunhado, empregado em Bombaim, na União Indiana, mandou por escrito a sua concordância.`, [1949, 1961]),
  T('', c => `Outro parente mora em Bombaim e não levanta objecção alguma.`, [1963, 1970]),
  T('', c => `O selo da taxa legal foi inutilizado com a data e a rubrica de quem escreveu.`),
  T('', c => `A contribuição predial está paga na Repartição de Fazenda do ${c.com.conc}.`),
  T('', c => `Correu pelo Governo-Geral do Estado da Índia o processo de licença para a vedação do terreno.`, [1930, 1961]),
  T('', c => `A licença para as obras foi pedida ao Governo do Território de Goa, Damão e Diu, em Pangim.`, [1963, 1970]),
  T('', c => `O expediente que estava pendente no Ministério das Colónias ficou arquivado e já não embaraça este acto.`, [1930, 1949]),
  T('', c => `Sobre a água do poço observa-se o costume: tira primeiro quem rega o arroz.`),
];

// ---------- helper for errors ----------
const x = (topic, f) => ({ x: f, topic });
const wrongAge = (b, c, k) => ageAt(b, c.date) + k;
const badYear = (c, a, b) => { let y; do y = c.y - ri(a, b); while (leap(y)); return y; };
const badWd = (d, k) => { const w = (weekday(d) + k) % 7; return { w: WD[w], art: w % 6 ? 'a' : 'o' }; };
// kind: {w:[from,to], why, com?, v:[5 variants]}
const K = {};
K['data-impossivel'] = { why: 'O calendário não tem esse dia nesse ano.', v: [
  x('origin', c => `A terra veio à posse de ${c.A.n} por escritura lavrada em [[29 de Fevereiro de ${badYear(c, 4, 30)}]], a folhas dezoito do livro respectivo.`),
  x('death', c => `Juntou-se o assento de óbito da avó de ${c.A.n}, ocorrido a [[trinta e um de Abril de ${num(c.y - ri(5, 30))}]].`),
  x('event', c => `A herança dos avós foi partilhada por sentença de [[31 de Setembro de ${c.y - ri(4, 30)}]], que passou em julgado.`),
  x('event', c => `Há entre os vizinhos um ajuste escrito, com data de [[30-II-${c.y - ri(3, 25)}]], que todos respeitam.`),
  x('event', c => `A última vistoria dos marcos fez-se no dia [[31 de Junho de ${c.y - ri(2, 12)}]], sem reclamação de ninguém.`)] };
K['idade-contra-nascimento'] = { noAge: 1, why: 'A idade declarada não bate com a data de nascimento e a data do papel.', v: [
  x('age', c => { const b = c.past(40, 60); return `Declarou ${c.A.n} [[contar ${num(wrongAge(b, c, -11))} anos de idade, por ter nascido em ${c.d(b)}]], na freguesia de sua residência.`; }),
  x('age', c => { const b = c.past(30, 50); return `Do assento de nascimento consta que ${c.A.n} [[nasceu em ${dF(b)} e tem hoje ${wrongAge(b, c, 9)} anos]].`; }),
  x('age', c => { const b = c.past(8, 12); return `Uma neta que ali vive, [[nascida em ${c.d(b)}, já é maior, por ter completado vinte e três anos]], e concorda com tudo.`; }),
  x('age', c => { const b = c.past(50, 65); return `É ${c.A.n} pessoa [[de ${num(wrongAge(b, c, 17))} anos, baptizada recém-nascida em ${dF(b)}]], e por isso dispensada de ir à repartição.`; }),
  x('age', c => { const b = c.past(33, 45); return `Confirma-se a maioridade pela cédula, [[que dá ${num(wrongAge(b, c, -6))} anos feitos a quem nasceu a ${dW(b)}]], como é o caso de ${c.A.n}.`; })] };
K['registo-posterior'] = { why: 'O registo é dado como já feito, mas tem data posterior ao papel.', v: [
  x('reg', c => `O imóvel [[acha-se registado na Conservatória desde ${c.d(c.fut(3, 14))}]], sob o número ${ri(2100, 26000)} do livro B-${ri(11, 69)}.`),
  x('reg', c => `Exibiu-se a certidão da matriz, [[passada em ${dF(c.fut(2, 9))} pelo escrivão da Fazenda]], que fica junta.`),
  x('reg', c => `Como mostra o averbamento número três, [[feito a ${c.d(c.fut(4, 20))}]], a propriedade já estava em nome de ${c.A.n}.`),
  x('origin', c => `${cap(c.A.o)} dito ${c.A.n} houve a terra por compra, [[titulada em escritura de ${dW(c.fut(5, 15))}]], que apresentou e lhe foi devolvida.`.replace('A dito', 'A dita')),
  x('reg', c => `Conferiu-se tudo com a inscrição G-${ri(200, 9000)}, [[lançada no livro das transmissões em ${c.fut(6, 18).y}]] e nunca cancelada.`)] };
K['dia-da-semana-errado'] = { why: 'Essa data não caiu nesse dia da semana.', v: [
  x('weekday', c => { const d = c.past(1, 6), w = badWd(d, 2); return `Os interessados visitaram o lugar [[n${w.art} ${w.w}, ${dF(d)}]], e nada encontraram fora do seu lugar.`; }),
  x('weekday', c => { const d = c.past(1, 9), w = badWd(d, 3); return `Os éditos foram afixados à porta da igreja [[n${w.art} ${w.w}, ${dW(d)}]], sem aparecer quem se opusesse.`; }),
  x('weekday', c => { const w = badWd(c.date, 4); return `Fica dito que o acto se faz [[n${w.art} ${w.w}, dia ${dF(c.date)}]], por ser quando todos podiam comparecer.`; }),
  x('weekday', c => { const d = c.past(2, 5), w = badWd(d, 5); return `A entrega das chaves tivera lugar em [[${dF(d)}, que foi ${w.art === 'a' ? 'uma' : 'um'} ${w.w}]], diante dos vizinhos.`; }),
  x('weekday', c => { const d = c.past(3, 12), w = badWd(d, 3); return `Lembram-se todos de que o antigo dono fechou o negócio [[n${w.art} ${w.w}, ${dR(d)}]], no adro.`; })] };
K['prazo-mal-contado'] = { why: 'O prazo em anos não corresponde às datas de começo e de fim.', v: [
  x('term', c => { const s = c.past(1, 2); return `O palmar contíguo anda arrendado a ${c.nm('m').n} [[pelo prazo de nove anos, com princípio em ${dF(s)} e fim em ${dF(mul(s, 14))}]].`; }),
  x('term', c => { const s = { y: c.y + 1, m: 1, d: 1 }; return `Fica salva a ocupação de um caseiro, [[por seis anos completos, de ${dF(s)} a 31 de Dezembro de ${c.y + 3}]].`; }),
  x('term', c => `Reconhece-se ao vizinho do sul uma preferência, [[válida por vinte anos contados de hoje, ou seja, até ${dF(mul(c.date, 12))}]].`),
  x('term', c => { const s = c.past(1, 3); return `Parte do cajual está cedida para pastagem [[desde ${dF(s)}, por cinco anos, terminando portanto em ${dF(mul(s, 9))}]].`; }),
  x('term', c => { const s = c.past(2, 4); return `Subsiste uma garantia dada [[em ${dF(s)} pelo tempo de quinze anos, que por isso caduca em ${dF(mul(s, 7))}]], sem aviso.`; })] };
K['morto-que-intervem'] = { why: 'A pessoa é dada como falecida antes do papel e, contudo, intervém nele.', v: [
  x('death', c => `Também assina, dando o seu consentimento em pessoa, [[${c.nm('m').n}, cujo enterro se fez em ${c.d(c.past(3, 15))}]].`),
  x('death', c => { const p = c.nm('m').n; return `Veio ao acto e declarou nada opor o confinante [[${p}, falecido em ${c.d(c.past(4, 20))}]], que rubricou as folhas.`; }),
  x('death', c => `Mostrou-se certidão de que [[${c.A.n}, que fala neste acto, morreu em ${c.d(c.past(4, 9))}]].`),
  x('death', c => `Serviu hoje de louvado e fez a avaliação de viva voz [[${c.nm('m').n}, que Deus levou em ${dF(c.past(5, 18))}]].`),
  x('death', c => { const p = c.nm('f').n; return `A madrinha ${p} [[ouviu ler este papel e aprovou-o, tendo já sido sepultada em ${c.d(c.past(3, 12))}]] no cemitério de ${c.vil()}.`; })] };
K['casamento-antes-do-nascimento'] = { noAge: 1, why: 'O casamento ou acto da vida adulta é anterior ao nascimento da mesma pessoa.', v: [
  x('marriage', c => { const b = c.past(30, 45); return `O antecessor na posse, ${c.nm('m').n}, [[nascido em ${dF(b)}, casara em ${dF({ y: b.y - 5, m: 5, d: 12 })}]] com uma senhora da mesma aldeia.`; }),
  x('marriage', c => { const b = c.past(58, 72); return `Prova-se pelos assentos que o avô de ${c.A.n} [[casou em ${b.y - 8}, tendo vindo ao mundo em ${dF(b)}]].`; }),
  x('marriage', c => { const b = c.past(35, 50); return `A primeira dona, ${c.nm('f').n}, [[veio à luz em ${dW(b)} e comprou o chão, já viúva, em ${b.y - 12}]].`; }),
  x('marriage', c => { const m = c.past(35, 42); return `Junta-se a certidão do matrimónio dos avós, [[contraído em ${dF(m)}, e a do nascimento do avô, em ${dF({ y: m.y + 6, m: 3, d: 9 })}]].`; }),
  x('marriage', c => { const b = c.past(30, 38); return `O caseiro ${c.nm('m').n} [[entrou ao serviço, homem feito, em ${b.y - 10}, e nasceu a ${dF(b)}]], segundo a sua cédula.`; })] };
K['facto-futuro-como-passado'] = { why: 'O acontecimento é contado como passado, mas a sua data é posterior ao papel.', v: [
  x('death', c => `Os bens vieram de ${c.nm().n}, que [[se finou em ${c.d(c.fut(3, 16))}]] e jaz no cemitério da aldeia.`),
  x('event', c => `Um inventário orfanológico, [[encerrado em ${dF(c.fut(2, 11))}]], já descrevia o imóvel com as mesmas confrontações.`),
  x('event', c => `Os vizinhos ainda recordam a cheia [[que derrubou o valado em ${MES[ri(5, 8)]} de ${c.y + ri(3, 9)}]] e o conserto que se lhe seguiu.`),
  x('event', c => `Sobre a posse houve demanda, [[que o tribunal decidiu por sentença de ${dW(c.fut(4, 13))}]], favorável a ${c.A.n}.`),
  x('marriage', c => `O dote foi entregue [[quando a filha casou, em ${c.d(c.fut(3, 10))}]], e desde então está pago.`)] };
K['euro'] = { why: 'O euro só existe como moeda desde 1 de Janeiro de 1999.', v: [
  { m: c => `[[${num(ri(12, 90) * 100)} euros]]` }, { m: c => `[[€ ${ri(11, 98)}00,00]]` }, { m: c => `[[${num(ri(3, 9) * 1000)} euros e cinquenta cêntimos]]` },
  x('', c => `Para cálculo do imposto, [[atribui-se ao imóvel o valor de ${num(ri(8, 40) * 1000)} euros]], que o louvado achou justo.`),
  x('', c => `As custas foram [[orçadas em 75 € e pagas em numerário]] por ${c.A.n}.`)] };
K['aadhaar'] = { why: 'O número Aadhaar foi criado em 2009 e emitido desde 2010.', v: [
  x('', c => `A identidade de ${c.A.n} foi provada pelo [[cartão Aadhaar número ${ri(2000, 9999)} ${ri(1000, 9999)} ${ri(1000, 9999)}]].`),
  x('', c => `Quem outorga exibiu documentos em ordem, entre eles o [[Aadhaar, cuja fotocópia fica arquivada]].`),
  x('', c => `Conferi o nome pelo [[número único de identificação emitido pela UIDAI]], sem encontrar divergência.`),
  x('', c => `Declarou ${c.A.n} ser titular do [[bilhete Aadhaar terminado em ${ri(1000, 9999)}]], onde figura a mesma morada.`),
  x('', c => `Por não trazer a cédula pessoal, identificou-se com a [[carta de inscrição no sistema Aadhaar do Governo da Índia]].`)] };
K['grafia-1990'] = { why: 'Grafia do Acordo Ortográfico de 1990; ao tempo escrevia-se com a consoante (acção, acto, director, baptismo, objecto).', v: [
  x('', c => `Quem ficar com a terra pode propor qualquer [[ação de despejo, atuando em nome próprio]], contra o ocupante sem título.`),
  x('', c => `O [[diretor da escola primária, por ofício, não fez objeção]] à passagem dos alunos pelo carreiro.`),
  x('', c => `Apresentou-se a [[certidão de batismo, extraída do livro atual da paróquia]], para prova da filiação.`),
  x('', c => `Quanto à [[instalação elétrica, o projeto e a sua execução]] ficam a cargo de ${c.A.n}.`),
  x('', c => `Os valores [[efetivamente recebidos foram objeto de conferência exata]] por ambas as partes.`)] };
K['codigo-postal-indiano'] = { w: [1930, 1969], why: 'Os códigos postais PIN indianos começaram em 15 de Agosto de 1972.', v: [
  { r: c => `[[Calangute, código postal 403516]]` }, { r: c => `[[Margão, PIN 403601]]` },
  x('', c => `Os avisos serão mandados para a casa de ${c.A.n}, [[com a indicação postal 403507]] no sobrescrito.`),
  x('', c => `Para efeito de correspondência escolhem os interessados o endereço do procurador em [[Pangim – 403001]].`),
  x('', c => `Cada carta deverá levar o [[número de código dos correios da Índia, que é o 403 110]], para não se extraviar.`)] };
K['gps'] = { why: 'O sistema GPS nasceu em 1973, com o primeiro satélite em 1978.', v: [
  x('', c => `Os cantos do terreno foram fixados por [[coordenadas GPS, com erro inferior a um metro]].`),
  x('', c => `A área foi tirada com [[aparelho receptor de satélite]], na presença dos confinantes.`),
  x('', c => `O marco do norte fica a [[15.4989 N, 73.8278 E, leitura de GPS]], junto à mangueira.`),
  x('', c => `Acompanha este papel um esboço feito a partir de [[pontos levantados pelo sistema de posicionamento global]].`),
  x('', c => `Em caso de dúvida prevalece sobre os marcos a [[medição por satélite feita pelo agrimensor]].`)] };
K['mumbai'] = { why: 'Bombaim só passou oficialmente a Mumbai em 1995.', v: [
  { r: c => `[[Mumbai, no bairro de Dhobitalao]]` }, { r: c => `[[Mumbai]]` },
  x('', c => `Um cunhado, [[empregado do comércio em Mumbai]], mandou por escrito a sua concordância.`),
  x('', c => `O dinheiro veio por vale [[expedido de Mumbai, onde trabalha]] o irmão de ${c.A.n}.`),
  x('', c => `Uma das herdeiras embarcou para [[a cidade de Mumbai no vapor da carreira]] e deixou procuração.`)] };
K['estado-de-goa'] = { goa: 1, why: 'Goa só é Estado, com os distritos de Goa Norte e Goa Sul, desde 30 de Maio de 1987.', v: [
  { r: c => `[[Sanguém, distrito de Goa Sul]]` }, { r: c => `[[Pernem, Estado de Goa]]` },
  x('', c => `O selo foi pago na tesouraria do [[Governo do Estado de Goa]], como consta da verba.`),
  x('', c => `Para qualquer pleito escolhem o [[tribunal do Distrito Norte de Goa]], com renúncia a outro.`),
  x('', c => `Segue-se nesta matéria a [[legislação estadual de Goa, votada pela sua Assembleia Legislativa do Estado]].`)] };
K['paquistao'] = { w: [1930, 1944], why: 'O Paquistão só existe como país desde 14 de Agosto de 1947.', v: [
  { r: c => `[[Carachi, Paquistão]]` }, { r: c => `[[Lahore, no Paquistão]]` },
  x('', c => `Um dos filhos está ao serviço de uma casa de chá [[em Carachi, capital do Paquistão]], e foi avisado por carta.`),
  x('', c => `Metade dos rendimentos segue todos os anos [[para o Paquistão, onde vive]] um irmão de ${c.A.n}.`),
  x('', c => `Juntou-se a autorização de um co-herdeiro, com a assinatura reconhecida [[pelo cônsul de Portugal no Paquistão]].`)] };
K['emirados-arabes'] = { w: [1930, 1969], why: 'Os Emirados Árabes Unidos formaram-se em 2 de Dezembro de 1971.', v: [
  { r: c => `[[Dubai, Emirados Árabes Unidos]]` }, { r: c => `[[Abu Dhabi, nos Emirados]]` },
  x('', c => `O dinheiro foi ganho por ${c.A.n} [[em contrato de trabalho nos Emirados Árabes Unidos]] e mandado à família.`),
  x('', c => `Um sobrinho, mecânico [[em Sharjah, na federação dos Emirados]], deu por carta o seu assentimento.`),
  x('', c => `A procuração do irmão ausente vem [[legalizada pela embaixada junto dos Emirados Árabes Unidos]].`)] };
K['maputo'] = { why: 'Lourenço Marques só passou a chamar-se Maputo em Fevereiro de 1976.', v: [
  { r: c => `[[Maputo, Moçambique]]` }, { r: c => `[[Maputo, na África Oriental]]` },
  x('', c => `O filho mais velho, [[enfermeiro em Maputo]], não pôde vir e mandou consentimento.`),
  x('', c => `Parte da soma foi junta com os ordenados que ${c.A.n} ganhou [[nos caminhos-de-ferro, em Maputo]].`),
  x('', c => `O documento da irmã foi [[reconhecido por um notário da cidade de Maputo]] e veio pelo correio marítimo.`)] };
K['state-bank-of-india'] = { w: [1930, 1952], why: 'O State Bank of India só existe com esse nome desde 1 de Julho de 1955 (antes, Imperial Bank of India).', v: [
  x('', c => `O dinheiro foi levantado de uma conta no [[State Bank of India, em Bombaim]], e trazido em notas.`),
  x('', c => `Os juros podem ser remetidos por [[cheque do Banco do Estado da Índia (State Bank)]], à escolha de quem recebe.`),
  x('', c => `Um depósito no [[State Bank of India]] serve de reforço ao que aqui se promete.`),
  x('', c => `Em Bombaim, os papéis originais estão guardados num [[cofre do State Bank of India, agência de Byculla]].`),
  x('', c => `As jóias da família saíram do penhor com [[letra sacada sobre o State Bank of India]].`)] };
K['pide'] = { w: [1930, 1942], why: 'A PIDE só foi criada em 1945; antes havia a PVDE (desde 1933).', v: [
  x('', c => `O passaporte de ${c.A.n} foi [[visado pela PIDE]], sem reparo.`),
  x('', c => `Nada consta contra quem outorga, segundo [[informação da Polícia Internacional e de Defesa do Estado]].`),
  x('', c => `Certos papéis da casa, [[apreendidos numa busca da P.I.D.E.]], foram já restituídos aos donos.`),
  x('', c => `Tirou-se licença de residência para o rendeiro, que é de fora, [[na delegação da PIDE]].`),
  x('', c => `Um dos vizinhos, [[agente da PIDE aposentado]], serviu de medianeiro neste ajuste.`)] };
K['ministerio-do-ultramar'] = { w: [1930, 1948], why: 'Até 1951 havia colónias e Ministério das Colónias; "Ministério do Ultramar" e "província ultramarina" vêm da revisão de 1951.', v: [
  x('', c => `A licença foi confirmada por [[despacho do Ministério do Ultramar]], de que se juntou cópia.`),
  x('', c => `Conforme [[portaria do senhor Ministro do Ultramar]], estes actos pagam metade da taxa.`),
  x('', c => `O recurso sobre o foro [[subiu ao Ministério do Ultramar, em Lisboa]], e foi desatendido.`),
  x('', c => `Paga-se o imposto nos termos do que rege [[nesta província ultramarina do Estado da Índia, por ordem do Ministério do Ultramar]].`),
  x('', c => `${c.A.n} recebe pensão [[abonada pelo Ministério do Ultramar]], e com ela faz face às despesas.`)] };
K['escudo-da-india-cedo'] = { w: [1930, 1956], why: 'O escudo só substituiu a rupia no Estado da Índia em 1 de Janeiro de 1959.', v: [
  { m: c => `[[${num(ri(12, 90) * 100)} escudos do Estado da Índia]]` }, { m: c => `[[${ri(2, 9)}.${ri(1, 9)}00$00, em notas de escudo correntes em Goa]]` }, { m: c => `[[${num(ri(12, 60) * 100)} escudos, moeda corrente neste Estado da Índia]]` },
  x('', c => `As contribuições em atraso foram [[pagas em escudos da Índia Portuguesa, à razão de seis por cada rupia antiga]].`),
  x('', c => `Convencionou-se uma multa de [[cem escudos, na moeda que neste Estado substituiu a rupia]].`)] };
K['annas-tarde'] = { w: [1963, 1970], why: 'As annas acabaram com a decimalização da rupia indiana em 1957; depois contava-se em paise.', v: [
  { m: c => `[[${num(ri(6, 90) * 50, 1)} rupias e doze annas]]` }, { m: c => `[[Rs. ${ri(110, 980)}-14-0, isto é, com catorze annas]]` },
  x('', c => `O selo colado neste papel custou [[três rupias e oito annas]] na tesouraria.`),
  x('', c => `Por cada dia de atraso paga-se [[uma multa de quatro annas, em moeda corrente]].`),
  x('', c => `Ao jornaleiro que guarda o terreno dão-se [[doze annas por dia, ao câmbio de hoje]].`)] };
K['autoridade-portuguesa-tarde'] = { w: [1964, 1970], goa: 1, why: 'A administração portuguesa em Goa, Damão e Diu acabou em 19 de Dezembro de 1961.', v: [
  x('', c => `A licença de vedação foi [[agora concedida pelo Governador-Geral do Estado da Índia, em exercício]].`),
  x('', c => `Pagou-se [[neste mês a contribuição à Fazenda Nacional portuguesa]], na repartição de ${c.com.s}.`),
  x('', c => `Este acto será [[publicado no próximo Boletim Oficial do Estado da Índia, por ordem do Governo português]].`),
  x('', c => `A rogo dos interessados, [[o administrador do concelho, nomeado por Lisboa, rubricou hoje]] a planta.`),
  x('', c => `O caso fica sujeito ao [[Governo-Geral do Estado da Índia Portuguesa, a quem se requererá]] a confirmação.`)] };
K['india-britanica-tarde'] = { w: [1950, 1961], why: 'O domínio britânico na Índia terminou em Agosto de 1947.', v: [
  { r: c => `[[Bombaim, Índia Inglesa]]` }, { r: c => `[[Poona, na Índia Britânica]]` },
  x('', c => `Um dos filhos está [[ao serviço do Governo da Índia Britânica, em Deli]], e foi avisado por carta.`),
  x('', c => `Para reconhecer a assinatura do ausente basta o [[selo do Vice-Rei da Índia Inglesa, hoje em funções]].`),
  x('', c => `O irmão de ${c.A.n}, residente em Belgão, é [[súbdito do Império Britânico da Índia e lá paga imposto ao Rei-Imperador]].`)] };
K['nagar-aveli-tarde'] = { w: [1957, 1961], com: 5, why: 'Dadrá e Nagar-Aveli saíram da administração portuguesa em Julho e Agosto de 1954.', v: [
  x('', c => `Outra parte dos bens fica [[em Silvassá, sob a jurisdição do administrador português de Nagar-Aveli]], que a visitou este mês.`),
  x('', c => `A licença de corte de teca foi passada [[há dias pela administração portuguesa de Nagar-Aveli]].`),
  x('', c => `Compareceu [[o chefe do posto português de Dadrá, vindo hoje do seu posto]], que confirmou os limites.`),
  x('', c => `Os dízimos continuam a pagar-se [[na Fazenda portuguesa de Nagar-Aveli, em Silvassá]].`),
  x('', c => `Servirá também em juízo [[na sub-comarca portuguesa de Nagar-Aveli, que se acha em pleno funcionamento]].`)] };
K['esferografica'] = { w: [1930, 1935], why: 'A esferográfica de Bíró foi patenteada em 1938 e só se vendeu com êxito desde 1945.', v: [
  x('', c => `As assinaturas foram feitas [[a esferográfica azul]], e as emendas vão ressalvadas no fim.`),
  x('', c => `Por falta de tinta serviu-se ${c.A.n} de [[uma caneta esferográfica]] que trazia no bolso.`),
  x('', c => `O esboço que acompanha está traçado a lápis e [[passado a esferográfica]].`),
  x('', c => `Ressalvo a entrelinha, [[escrita com caneta de esfera]], que diz "e seu quintal".`),
  x('', c => `As rubricas à margem, [[umas a esferográfica preta, outras a vermelha]], são de quem outorga.`)] };
K['propriedade-horizontal'] = { w: [1930, 1952], why: 'O regime da propriedade horizontal foi criado pelo Decreto-Lei 40.333, de 14 de Outubro de 1955.', v: [
  x('', c => `Do conjunto faz parte um [[primeiro andar constituído em propriedade horizontal]], com entrada pelo quintal.`),
  x('', c => `A casa grande está [[dividida em três fracções autónomas, segundo o título constitutivo da propriedade horizontal]].`),
  x('', c => `As despesas da escada pagam-se [[na permilagem fixada para cada fracção autónoma pela administração do condomínio]].`),
  x('', c => `Aplica-se à casa de sobrado o [[regime da propriedade horizontal, com as suas partes comuns]].`),
  x('', c => `Inclui-se a [[fracção autónoma designada pela letra B]] da casa que faz esquina.`)] };
K['territorio-da-uniao-cedo'] = { w: [1930, 1959], why: 'O Território da União de Goa, Damão e Diu só nasceu depois da anexação de 19 de Dezembro de 1961.', v: [
  x('', c => `O selo é o da tabela em vigor no [[Território da União de Goa, Damão e Diu]].`),
  x('', c => `A autorização foi dada pelo [[Lieutenant Governor de Goa, Damão e Diu]], a requerimento dos donos.`),
  x('', c => `Seguem-se os regulamentos da [[administração indiana de Goa, Damão e Diu]], que os interessados disseram conhecer.`),
  x('', c => `Requereu-se a vedação ao [[Chief Minister de Goa, Damão e Diu]], que a despachou.`),
  x('', c => `O imposto entrou no cofre do [[Governo do Union Territory, em Pangim]].`)] };
K['sao-jose-vaz'] = { why: 'José Vaz só foi beatificado em 21 de Janeiro de 1995 e canonizado em 14 de Janeiro de 2015.', v: [
  x('', c => `Do lado da rua há uma [[capela de São José Vaz]], que fica de fora deste ajuste.`),
  x('', c => `Manda-se dar todos os anos uma esmola à [[confraria do Beato José Vaz]].`),
  x('', c => `O caminho segue até à [[igreja de São José Vaz, padroeiro da freguesia]], e é de uso comum.`),
  x('', c => `Paga-se a renda [[no dia da festa de São José Vaz, em Janeiro]], ou na semana seguinte.`),
  x('', c => `No nicho do alpendre conserva-se [[a imagem de S. José Vaz, canonizado filho de Goa]], que não se pode retirar.`)] };
K['concordata-cedo'] = { w: [1930, 1937], why: 'A Concordata entre Portugal e a Santa Sé foi assinada em 7 de Maio de 1940.', v: [
  x('', c => `Os pais de ${c.A.n} são casados [[catolicamente, com os efeitos civis que lhes dá a Concordata]].`),
  x('', c => `O casamento da filha, celebrado na igreja, [[foi transcrito no registo civil ao abrigo da Concordata com a Santa Sé]].`),
  x('', c => `Não cabe divórcio entre os antigos donos, [[por o vedar a Concordata a quem casa pela Igreja]].`),
  x('', c => `O adro vizinho pertence à fábrica da igreja, [[que o recuperou em virtude da Concordata]], e não entra nesta conta.`),
  x('', c => `Os bens da paróquia confinante estão [[isentos de imposto pelo artigo da Concordata assinada por Salazar]].`)] };
K['aeroporto-de-dabolim-cedo'] = { w: [1930, 1952], goa: 1, why: 'O aeroporto de Dabolim só foi construído e aberto em 1955.', v: [
  x('', c => `Uma nesga do terreno foi cedida para a [[estrada do aeroporto de Dabolim]].`),
  x('', c => `O irmão de ${c.A.n} é [[fiel de armazém no Aeroporto de Dabolim]] e concorda com tudo.`),
  x('', c => `Uma das herdeiras [[desembarcou do avião em Dabolim]] na semana passada e quis estar presente.`),
  x('', c => `Os papéis do ausente vieram [[por mala aérea até ao aeroporto de Dabolim]], devidamente selados.`),
  x('', c => `Outro prédio, [[confinante com a pista de aviação de Dabolim]], fica fora deste ajuste.`)] };

// ---------- tricky genuine ----------
const TR = {};
TR['titulo-muito-antigo'] = [
  x('origin', c => `A posse funda-se numa carta de aforamento de ${dF({ y: ri(1700, 1790), m: 3, d: 11 })}, dada por quatrocentos xerafins.`),
  x('origin', c => `O primeiro título é um pergaminho de ${dW({ y: ri(1690, 1760), m: 8, d: 24 })}, roído nas margens mas legível.`),
  x('origin', c => `No tombo da comunidade, feito em ${ri(1740, 1798)}, já vem a mesma terra com o mesmo nome.`),
  x('origin', c => `Mostrou-se uma sentença do tempo de El-Rei D. José, de ${dF({ y: ri(1755, 1775), m: 11, d: 6 })}, que confirma a posse.`),
  x('origin', c => `Consta de escritura de ${dF({ y: ri(1831, 1868), m: 1, d: 29 })} que o chão custou noventa xerafins.`)];
TR['termo-distante'] = [
  x('term', c => `O palmar contíguo está dado de renda por noventa e nove anos contados de hoje, com fim em ${dF(mul(c.date, 99))}.`),
  x('term', c => `Fica proibido abrir outro poço antes de 31 de Dezembro de ${c.y + 60}, por acordo dos dois lados.`),
  x('term', c => { const s = c.past(1, 3); return `Uma faixa foi cedida para passagem por setenta e cinco anos, desde ${dF(s)} até ${dF(mul(s, 75))}.`; }),
  x('term', c => `O direito de colher os cocos do lado norte vigora por oitenta anos, a terminar em ${dF(mul(c.date, 80))}.`),
  x('term', c => `A preferência do vizinho durará cinquenta anos, extinguindo-se em ${c.y + 50}, salvo renúncia.`)];
const NMS = [['América Israel Lobo', 'f'], ['Israel Macau Pereira', 'm'], ['Germano Lisboa Rebelo', 'm'], ['Florença Damão Gomes', 'f'], ['Ventura Timor Colaço', 'm']];
TR['nome-parece-lugar'] = NMS.map(([n, g]) => ({ name: n, g }));
TR['moeda-antiga-citada'] = [[1964, 1970], [1963, 1970], [1964, 1970], [1960, 1961], [1965, 1970]].map((w, i) => Object.assign([
  x('origin', c => `Em ${dF({ y: ri(1931, 1950), m: 4, d: 17 })} o mesmo chão fora comprado por quatrocentas rupias e seis tangas, na moeda desse tempo.`),
  x('origin', c => `Pela escritura de ${dF({ y: pick([1959, 1960]), m: 10, d: 8 })} pagaram-se por ele quatro mil e oitocentos escudos, que então corriam.`),
  x('origin', c => `A dívida antiga, de ${dW({ y: ri(1925, 1948), m: 6, d: 2 })}, era de noventa rupias, oito tangas e quatro réis, e foi solvida.`),
  x('origin', c => `Fora adquirido em ${dF({ y: ri(1938, 1955), m: 2, d: 13 })} por seiscentas rupias, que hoje fazem três mil e seiscentos escudos.`),
  x('origin', c => `Um recibo de ${dF({ y: ri(1932, 1956), m: 12, d: 19 })}, de trinta rupias e doze tangas, prova o pagamento do foro velho.`)][i], { w }));
TR['nome-antigo-de-lugar'] = [
  { r: () => 'Lourenço Marques, Moçambique', w: [1932, 1970] }, { r: () => 'Colombo, na ilha de Ceilão', w: [1932, 1970] }, { r: () => 'Dubai, nos Estados da Trégua', w: [1958, 1969] },
  { ...x('', c => `Um cunhado, empregado em Mangalor, no Estado de Mysore, mandou por escrito a sua concordância.`), w: [1963, 1970] },
  { ...x('', c => `O dinheiro foi mandado de Bombaim, no Estado de Bombaim da União Indiana, onde trabalha o irmão de ${c.A.n}.`), w: [1951, 1958] }];
TR['estado-da-india-antes-de-1950'] = [
  x('', c => `O foro é devido à Fazenda do Estado da Índia, e não a particulares.`), x('', c => `Foi tudo feito segundo as leis em vigor no Estado da Índia, que as partes disseram conhecer.`),
  x('', c => `Um anúncio sobre esta terra saiu no Boletim Oficial do Estado da Índia, sem que surgisse oposição.`), x('', c => `O Governador-Geral do Estado da Índia concedera já a licença para a vedação.`), x('', c => `Os bens confinantes são do Estado da Índia e estão inscritos no respectivo tombo.`)].map(z => ({ ...z, w: [1930, 1948] }));
TR['instituicao-que-surpreende'] = [
  { ...x('', c => `O dinheiro foi levantado de uma conta no Imperial Bank of India, em Bombaim, e trazido em notas.`), w: [1931, 1950] },
  { ...x('', c => `Parte da soma veio em papel emitido pelo Reserve Bank of India, trocado depois em Nova Goa.`), w: [1938, 1956] },
  { ...x('', c => `Um primo de ${c.A.n}, amanuense em Genebra na Sociedade das Nações, deu por carta o seu consentimento.`), w: [1930, 1938] },
  { ...x('', c => `Uma nesga foi expropriada para o caminho de ferro de Mormugão, da companhia inglesa que o explora.`), w: [1930, 1950] },
  { ...x('', c => `Serve de reforço um depósito no Banco Nacional Ultramarino, na agência de Nova Goa.`), w: [1930, 1949] }];
TR['codigo-de-1867-tardio'] = [
  x('', c => `Regula-se este acto pelo Código Civil Português de 1867, que continua a aplicar-se neste Território.`), x('', c => `Na sucessão observa-se o velho Código de Seabra, ainda hoje lei em Goa, Damão e Diu.`),
  x('', c => `Os cônjuges são casados segundo o costume do reino, nos termos do Código Civil de 1867, aqui em vigor.`), x('', c => `As obrigações dos vizinhos são as do Código Civil aprovado em 1867, mantido depois da mudança de administração.`),
  x('', c => `Em tudo o que se não previu vale o Código Civil de 1 de Julho de 1867, que os tribunais deste Território seguem.`)].map(z => ({ ...z, w: [1964, 1970] }));
TR['dia-29-de-fevereiro'] = [
  { date: { y: 1936, m: 2, d: 29 } }, { date: { y: 1960, m: 2, d: 29 } },
  { ...x('age', c => `${c.A.n} nasceu em 29 de Fevereiro de 1904, e só nos anos bissextos festeja o dia.`), w: [1934, 1968] },
  { ...x('origin', c => `A terra foi comprada por escritura de vinte e nove de Fevereiro de mil oitocentos e noventa e seis.`), w: [1930, 1970] },
  { ...x('reg', c => `O registo foi feito em 29-II-1944, sob o número ${ri(2100, 26000)}.`), w: [1947, 1970] }];
TR['pessoa-muito-idosa'] = [
  x('age', c => { const b = c.past(96, 101); return `${c.A.n} tem ${num(ageAt(b, c.date))} anos, por ter nascido em ${dF(b)}, e está em seu perfeito juízo.`; }),
  x('age', c => { const b = c.past(94, 99); return `Ouviu-se a pessoa mais velha da aldeia, nascida em ${dW(b)}, que com ${num(ageAt(b, c.date))} anos se lembra dos primeiros donos.`; }),
  x('age', c => { const b = c.past(97, 103); return `A bisavó da casa, nascida em ${dF(b)}, assistiu a tudo com os seus ${num(ageAt(b, c.date))} anos.`; }),
  x('age', c => { const b = c.past(91, 95); return `Apesar dos ${num(ageAt(b, c.date))} anos, pois nasceu em ${dF(b)}, ${c.A.n} assina por sua mão.`; }),
  x('age', c => { const b = c.past(98, 102); return `Vive ainda o padrinho ${c.nm('m').n}, nascido em ${dF(b)} e hoje com ${num(ageAt(b, c.date))} anos, que confirmou os limites.`; })].map(z => ({ ...z, noAge: 1 }));
TR['certidao-de-titulo-antigo'] = [0, 1, 2, 3, 4].map(i => ({ cert: i, w: [1949, 1970] }));
TR['novidade-ja-existente'] = [
  { ...x('', c => `O dinheiro foi levantado de uma conta no State Bank of India, em Bombaim, e trazido em notas.`), w: [1963, 1970] },
  { ...x('', c => `Uma nesga do terreno foi cedida para a estrada do aeroporto de Dabolim.`), w: [1957, 1961], goa: 1 },
  { r: () => 'Carachi, Paquistão', w: [1949, 1956] },
  { ...x('', c => `A licença foi confirmada por despacho do Ministério do Ultramar, de que se juntou cópia.`), w: [1953, 1960] },
  { ...x('', c => `As assinaturas foram feitas a esferográfica azul, e as emendas vão ressalvadas no fim.`), w: [1964, 1970] }];

// certified copies: the paper is the copy, dated by the day it was issued
function certidao(date, i) {
  const c = ctx(date, { com: [0, 1, 2, 1, 2][i] }), b = { y: ri(1928, 1939), m: ri(1, 12), d: ri(2, 28) };
  const a = c.nm('m'), z = c.nm('f'), n = ri(12, 50) * 25, P = prop({ ...c, y: b.y });
  const inner = oldSpell(`${a.n} vende a ${z.n} ${P}, pelo preço de ${num(n, 1)} rupias e oito tangas, e se declara que este ajuste é feito de livre vontade e que sobre ele não há dúvida`);
  const D = [cap(dF(date)), dW(date), dF(date), dR(date), dF(date)][i];
  return [
    `CERTIDÃO. ${c.nt}, ajudante do Cartório Notarial da comarca ${c.com.de}, certifica que a folhas ${ri(4, 90)} do livro de notas número ${ri(40, 300)} se encontra uma escritura de ${dF(b)}, na qual ${inner}. É o que consta do original, a que me reporto. A presente cópia foi pedida por ${c.H.n}, por se ter perdido o traslado primitivo. Conferi, rubriquei todas as folhas e apus o selo do cartório. Não há à margem nota de distrate nem de revogação. ${c.sede.replace(/.* de /, '')}, ${D}.`,
    `Certifico, a requerimento de ${c.H.n}, que revendo o arquivo deste cartório ${c.com.de} achei a nota lavrada em ${dW(b)}, onde ${inner}. Nada mais se contém na parte pedida. As abreviaturas do original foram desenvolvidas e as palavras ilegíveis vão indicadas por pontos. Os emolumentos foram pagos por quem requereu. Passada em ${c.com.s}, aos ${D}, por mim, ${c.nt}, que assino.`,
    `Pública-forma. Aos ${D} apresentou-me ${c.H.n} um papel antigo, gasto nas dobras, para dele se tirar cópia autêntica. Tem a data de ${dF(b)} e reza assim na parte essencial: ${inner}. Conferida com o original, que restituí ao apresentante, está em tudo conforme, até na grafia. As margens têm manchas de humidade que não ofendem o texto. Dou fé e assino, ${c.nt}, notário na ${c.sede}.`,
    `Cópia autêntica extraída do livro ${ri(60, 200)} da comarca ${c.com.de}. No original, de ${dF(b)}, ${inner}. Declara-se que a ortografia e a moeda são as do tempo em que foi escrito. A cópia serve para instruir um inventário e foi conferida por dois empregados do cartório. Não se encontrou averbamento que lhe altere o sentido. O funcionário, ${c.nt}. Data da cópia: ${D}. Requerente: ${c.H.n}, com o interesse de herdeiro.`,
    `Eu, ${c.nt}, notário da comarca ${c.com.de}, faço saber que me foi pedido no dia ${D} por ${c.H.n} o traslado de uma escritura antiga. O texto, de ${dW(b)}, diz que ${inner}. Vai a cópia sem emenda nem entrelinha, e tem a mesma fé que o original guardado neste arquivo. Quem requereu declarou precisar dela para a apresentar na Conservatória do Registo Predial. Foram cobrados os emolumentos da tabela e lançada a verba no livro competente.`][i];
}

// ---------- build ----------
const okDate = o => { const k = o.y * 100 + o.m; return k < 196112 || k > 196208; };
function rndDate(a, b) { let o; do { const y = ri(a, b), m = ri(1, 12); o = { y, m, d: ri(2, dim(y, m)) }; if (m === 2 && o.d === 29) o.d = 27; } while (!okDate(o)); return o; }
const iso = o => `${o.y}-${String(o.m).padStart(2, '0')}-${String(o.d).padStart(2, '0')}`;
function build() {
  const docs = []; let fi = 0; let order = shuffle(F);
  const nextFrame = needM => { for (let tries = 0; ; tries++) { if (fi >= order.length) { order = shuffle(F); fi = 0; } const i = order.findIndex((f, j) => j >= fi && (!needM || f.m)); if (i < 0) { fi = order.length; continue; } [order[fi], order[i]] = [order[i], order[fi]]; return order[fi++]; } };
  const strata = [[1930, 1937], [1938, 1945], [1946, 1953], [1954, 1961], [1962, 1970]];
  const comFor = (k) => k.com !== undefined ? k.com : k.goa ? pick([0, 1, 1, 2, 2, 3, 4]) : undefined;
  const push = (label, make, date, style, meta, kind, why) => {
    let t, n; do { t = make(); n = t.replace(/\[\[|\]\]/g, '').split(/\s+/).length; } while (n < 90 || n > 230);
    const errors = [];
    if (label === 'forged') { const m = t.match(/\[\[(.+?)\]\]/); if (!m) throw new Error('no quote ' + kind); errors.push({ kind, quote: m[1], why }); t = t.replace('[[', '').replace(']]', ''); }
    docs.push({ label, date: iso(date), style, text: t, errors, meta });
  };
  const sBudget = () => rnd() < .55;
  for (const [kind, k] of Object.entries(K)) {
    const sh = shuffle(k.v);
    sh.forEach((v, i) => {
      let w = k.w; if (!w) w = strata[i]; else { const span = (w[1] - w[0] + 1) / 5; w = [Math.floor(w[0] + span * i), Math.max(Math.floor(w[0] + span * i), Math.floor(w[0] + span * (i + 1)) - 1)]; }
      const date = rndDate(w[0], w[1]), frame = nextFrame(!!v.m), mr = v.m || v.r;
      push('forged', () => render(date, frame, { com: comFor(k), noAge: k.noAge || v.topic === 'age', m: v.m, r: v.r && v.r(), s: v.x && v.topic ? rnd() < .25 : rnd() < .56,
        x: v.x ? c => ({ t: v.x(c), topic: v.topic }) : c => { const z = pick(TRUE_.filter(q => inWin(c.y, q.w))); return { t: z.f(c), topic: z.topic }; } }), date, frame.style, kind, kind, k.why);
    });
  }
  const bin = y => Math.floor((y - 1930) / 5); const want = Array(9).fill(0), have = Array(9).fill(0);
  docs.forEach(d => want[bin(+d.date.slice(0, 4))]++);
  let tn = 0;
  for (const [sort, arr] of Object.entries(TR)) arr.forEach((v, i) => {
    const date = v.date || rndDate(...(v.w || strata[(i + tn) % 5])); have[bin(date.y)]++;
    if (v.cert !== undefined) return push('genuine', () => certidao(date, v.cert), date, 'certidão', [sort, 'tricky']);
    const frame = nextFrame(false);
    push('genuine', () => render(date, frame, { com: comFor(v), name: v.name, g: v.g, noAge: v.noAge || v.topic === 'age', r: v.r && v.r(), s: v.topic ? rnd() < .25 : rnd() < .55,
      x: v.x ? c => ({ t: v.x(c), topic: v.topic }) : c => { const z = pick(TRUE_.filter(q => inWin(c.y, q.w))); return { t: z.f(c), topic: z.topic }; } }), date, frame.style, [sort, 'tricky']);
    if (i === 4) tn++;
  });
  const bins = []; for (let i = 0; i < 9; i++) for (let j = 0; j < want[i] - have[i]; j++) bins.push(i);
  while (bins.length < 100) bins.push(ri(0, 8));
  const use = shuffle(bins).slice(0, 100); let pool = shuffle(TRUE_);
  for (const b of use) {
    const date = rndDate(1930 + b * 5, Math.min(1970, 1934 + b * 5)), frame = nextFrame(false);
    let j = pool.findIndex(q => inWin(date.y, q.w)); if (j < 0) { pool = pool.concat(shuffle(TRUE_)); j = pool.findIndex(q => inWin(date.y, q.w)); }
    const z = pool.splice(j, 1)[0];
    push('genuine', () => render(date, frame, { noAge: z.topic === 'age' || z.topic === 'marriage', s: z.topic ? rnd() < .25 : rnd() < .6, x: c => ({ t: z.f(c), topic: z.topic }) }), date, frame.style, [frame.style, 'ordinary']);
  }
  const set = [], meta = {};
  shuffle(docs).forEach((d, i) => { const id = 'd' + String(i + 1).padStart(3, '0'); meta[id] = d.meta; set.push({ id, label: d.label, date: d.date, style: d.style, text: d.text, errors: d.errors }); });
  return { set, meta };
}
if (require.main === module) {
  const { set, meta } = build();
  fs.writeFileSync(__dirname + '/set.json', JSON.stringify(set, null, 1)); fs.writeFileSync(__dirname + '/meta.json', JSON.stringify(meta, null, 1));
  const n = k => set.filter(d => d.label === k).length; console.log(set.length, 'forged', n('forged'), 'genuine', n('genuine'));
}
