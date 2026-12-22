'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const Selo = require('../engine.js');
const data = require('../data.js');

const ledger = Selo.buildLedger(data);
const ctx = Selo.context(data, ledger);
const forged = data.deeds['DEED-ILH-77-33'];

test('sha256 matches node:crypto', () => {
  for (const s of ['', 'abc', 'Selo seals Livro 77', 'x'.repeat(1000), 'Assinaram vendedor, comprador e testemunhas. ²']) {
    assert.equal(Selo.sha256(s), crypto.createHash('sha256').update(s).digest('hex'));
  }
});

test('hmac matches node:crypto', () => {
  assert.equal(Selo.hmac('key', 'message'), crypto.createHmac('sha256', 'key').update('message').digest('hex'));
  const longKey = 'k'.repeat(100);
  assert.equal(Selo.hmac(longKey, 'm'), crypto.createHmac('sha256', longKey).update('m').digest('hex'));
});

test('merkle root of one leaf is its leaf hash', () => {
  assert.equal(Selo.merkleRoot(['a']), Selo.leafHash('a'));
});

test('inclusion proofs verify for every leaf of odd and even trees', () => {
  for (const n of [1, 2, 3, 5, 8, 13]) {
    const d = Array.from({ length: n }, (_, i) => 'page-' + i);
    const root = Selo.merkleRoot(d);
    for (let i = 0; i < n; i++) assert.ok(Selo.verifyInclusionProof(d[i], i, n, Selo.inclusionProof(d, i), root), `n=${n} i=${i}`);
  }
});

test('inclusion proof fails for altered page', () => {
  const d = ['a', 'b', 'c', 'd', 'e'];
  const root = Selo.merkleRoot(d);
  assert.equal(Selo.verifyInclusionProof('X', 2, 5, Selo.inclusionProof(d, 2), root), false);
});

test('consistency proofs verify for all prefix sizes', () => {
  const d = Array.from({ length: 11 }, (_, i) => 'p' + i);
  for (let m = 1; m <= 11; m++) {
    for (let n = m; n <= 11; n++) {
      const p = Selo.consistencyProof(d, m, n);
      assert.ok(Selo.verifyConsistencyProof(m, n, Selo.merkleRoot(d.slice(0, m)), Selo.merkleRoot(d.slice(0, n)), p), `m=${m} n=${n}`);
    }
  }
});

test('consistency fails when an old leaf is rewritten', () => {
  const d = Array.from({ length: 9 }, (_, i) => 'p' + i);
  const oldRoot = Selo.merkleRoot(d.slice(0, 4));
  const t = d.slice(); t[1] = 'forged';
  const p = Selo.consistencyProof(t, 4, 9);
  assert.equal(Selo.verifyConsistencyProof(4, 9, oldRoot, Selo.merkleRoot(t), p), false);
});

test('ledger publishes one signed head per sealing day', () => {
  const days = ledger.heads.map((h) => h.day);
  assert.deepEqual(days, ['2019-03-02', '2019-07-18', '2021-05-10', '2024-02-12']);
  for (const h of ledger.heads) assert.ok(Selo.verifyHeadSignature(h, data.demoKey));
  assert.equal(Selo.latestHead(ledger).size, ledger.entries.length);
});

test('a forged head signature is rejected', () => {
  const h = Object.assign({}, Selo.latestHead(ledger), { root: '00'.repeat(32) });
  assert.equal(Selo.verifyHeadSignature(h, data.demoKey), false);
});

test('genuine page verifies as sealed with a valid inclusion proof', () => {
  const r = Selo.verifyInclusion(ledger, { office: 'Cartorio Notarial de Salcete', livro: 41, folio: 12, content: data.pageContent('Cartorio Notarial de Salcete', 41, 12) });
  assert.equal(r.verdict, 'sealed');
  assert.equal(r.sealedOn, '2019-03-02');
  assert.ok(r.proofValid);
});

test('forged Livro 77 folio 33 is caught as replaced after 2019 sealing', () => {
  const fp = data.forgedPage;
  const r = Selo.verifyInclusion(ledger, fp);
  assert.equal(r.verdict, 'replaced');
  assert.equal(r.bookDigitisedOn, '2019-07-18');
  assert.equal(r.sealedOn, '2024-02-12');
  assert.equal(r.earlierSeal.day, '2019-07-18');
  assert.ok(r.proofValid);
});

test('unsealed page is unknown', () => {
  const r = Selo.verifyInclusion(ledger, { office: 'Cartorio Notarial das Ilhas', livro: 500, folio: 1, content: 'nothing' });
  assert.equal(r.verdict, 'unknown');
  assert.equal(r.included, false);
});

test('published heads are consistent with each other', () => {
  const h = ledger.heads;
  for (let i = 0; i < h.length - 1; i++) assert.ok(Selo.verifyConsistency(ledger, h[i], h[h.length - 1]).ok);
});

test('rewrite attempt fails consistency against the published 2019 head', () => {
  const r = Selo.rewriteDemo(ledger, data);
  assert.equal(r.rewrittenDay, '2019-07-18');
  assert.equal(r.consistencyOk, false);
  assert.equal(r.signatureOk, true, 'the insider holds the key, so only the old head catches the rewrite');
  assert.ok(r.attackerRootDiffers);
});

test('watch matches Lydia by ULPIN and Maria by village and survey', () => {
  const alerts = Selo.matchNotices(data.notices, data.watchlist);
  const lydia = alerts.find((a) => a.owner === 'Lydia Menezes');
  const maria = alerts.find((a) => a.owner === 'Maria Fernandes');
  assert.equal(lydia.notice.mutationNo, 'MUT-SAL-1187');
  assert.equal(lydia.matchedBy, 'ULPIN');
  assert.equal(maria.matchedBy, 'village and survey number');
  assert.ok(lydia.message.includes('hearing on ' + lydia.notice.hearingOn));
});

test('watch does not match a neighbouring survey number', () => {
  const alerts = Selo.matchNotices(data.notices, data.watchlist);
  assert.equal(alerts.filter((a) => a.notice.survey === '112/4').length, 0);
  assert.equal(alerts.filter((a) => a.owner === 'Anil Kamat').length, 0);
  assert.equal(alerts.length, 2);
});

test('ULPIN mismatch beats a matching survey number', () => {
  const wl = [{ id: 'X', name: 'Test', livesIn: '-', parcels: [{ ulpin: 'GA00XXXX', taluka: 'Salcete', village: 'Benaulim', survey: '112/3', name: 'T' }] }];
  assert.equal(Selo.matchNotices(data.notices, wl).length, 0);
});

test('anachronisms flag rupias in 1960, Panaji and Forms I and XIV', () => {
  const ids = Selo.anachronisms(forged).map((f) => f.id).sort();
  assert.deepEqual(ids, ['currency', 'forms', 'place']);
});

test('currency rule respects the 1 January 1959 escudo switch', () => {
  const base = { original: 'pelo preço de mil rupias', translation: '' };
  assert.equal(Selo.anachronisms(Object.assign({}, base, { date: '1958-12-31' })).length, 0);
  assert.equal(Selo.anachronisms(Object.assign({}, base, { date: '1959-01-01' }))[0].id, 'currency');
  const esc = { original: 'nove mil escudos', translation: '' };
  assert.equal(Selo.anachronisms(Object.assign({}, esc, { date: '1957-05-01' }))[0].id, 'currency');
  assert.equal(Selo.anachronisms(Object.assign({}, esc, { date: '1961-03-09' })).length, 0);
});

test('forged deed returns seven findings and a Hold', () => {
  const r = Selo.checkDeed(forged, ctx);
  assert.equal(r.findings.length, 7);
  assert.equal(r.verdict, 'Hold');
  assert.equal(r.risk, 100);
  assert.deepEqual(r.findings.map((f) => f.id).sort(), ['civil', 'currency', 'forms', 'index', 'ledger', 'place', 'translation-area']);
});

test('every finding points to words that exist in the cited document', () => {
  const r = Selo.checkDeed(forged, ctx);
  for (const f of r.findings) {
    assert.ok(f.evidence.length > 0, f.id);
    for (const e of f.evidence) {
      if (e.doc === 'original' || e.doc === 'translation') {
        const text = e.doc === 'original' ? forged.original : forged.translation;
        assert.ok(e.start >= 0, `${f.id} quote missing: ${e.quote}`);
        assert.equal(text.slice(e.start, e.end), e.quote);
      }
    }
  }
});

test('genuine deeds proceed and the survey slip goes to review', () => {
  assert.equal(Selo.checkDeed(data.deeds['DEED-SAL-41-12'], ctx).verdict, 'Proceed');
  assert.equal(Selo.checkDeed(data.deeds['DEED-ILH-12-04'], ctx).verdict, 'Proceed');
  const r = Selo.checkDeed(data.deeds['DEED-BAR-90-07'], ctx);
  assert.equal(r.verdict, 'Review');
  assert.deepEqual(r.findings.map((f) => f.id), ['translation-survey']);
});

test('desk queue is sorted by risk and holding needs one click, release needs two officers', () => {
  const q = Selo.deskQueue(data, ctx);
  assert.equal(q[0].mutationNo, 'MUT-SAL-1187');
  assert.deepEqual(q.map((x) => x.verdict), ['Hold', 'Review', 'Proceed', 'Proceed']);
  const desk = Selo.createDesk(q, () => '2026-12-12T10:00:00Z');
  desk.hold('MUT-SAL-1187', 'OFF-1', 'Seven findings');
  assert.equal(desk.state('MUT-SAL-1187').status, 'Held');
  desk.requestRelease('MUT-SAL-1187', 'OFF-1');
  assert.throws(() => desk.approveRelease('MUT-SAL-1187', 'OFF-1'), /second officer/);
  desk.approveRelease('MUT-SAL-1187', 'OFF-2');
  assert.equal(desk.state('MUT-SAL-1187').status, 'Released');
  assert.equal(desk.log.length, 3);
  assert.throws(() => desk.requestRelease('MUT-SAL-1192', 'OFF-1'), /held/);
});

test('objection draft cites the mutation, every finding and leaves the signature blank', () => {
  const owner = data.watchlist[0];
  const notice = data.notices[0];
  const r = Selo.checkDeed(forged, ctx);
  const o = Selo.draftObjection(owner, notice, r, { date: '2026-12-12' });
  assert.match(o.body, /MUT-SAL-1187/);
  assert.match(o.body, /Mamlatdar of Salcete/);
  assert.equal(o.findings, 7);
  for (let i = 1; i <= 7; i++) assert.match(o.body, new RegExp('\\n' + i + '\\. '));
  assert.match(o.body, /Signature: _+/);
});

test('alerts read in Konkani and Marathi with the same facts', () => {
  const a = Selo.matchNotices(data.notices, data.watchlist).find((x) => x.owner === 'Lydia Menezes');
  assert.equal(Selo.alertMessage(a, 'en'), a.message);
  assert.deepStrictEqual(Selo.alertLangs.map((l) => l.code), ['en', 'gom', 'mr']);
  for (const lang of ['gom', 'mr']) {
    const m = Selo.alertMessage(a, lang);
    assert.match(m, /[ऀ-ॿ]/, lang + ' has Devanagari');
    for (const fact of ['MUT-SAL-1187', a.notice.hearingOn, '112/3', 'Sunvista Realty LLP', 'HOLD', 'बाणावली', 'मामलेदार']) assert.ok(m.includes(fact), lang + ' misses ' + fact);
    assert.ok(!/Benaulim|Salcete|Margao/.test(m), lang + ' leaves a place name untranslated');
  }
  assert.ok(Selo.alertMessage(a, 'gom').includes('मडगांव') && Selo.alertMessage(a, 'mr').includes('मडगाव'));
});

test('the Form X notice for Lydia\'s mutation names who was served and how', () => {
  const n = data.notices[0];
  assert.equal(n.mutationNo, 'MUT-SAL-1187');
  assert.ok(n.formX && n.formX.noticeNo.includes('1187'));
  assert.ok(n.formX.issuedOn <= n.hearingOn);
  assert.ok(n.formX.servedBy.some((s) => /notice board/.test(s)) && n.formX.servedBy.some((s) => /Registered Post AD/.test(s)));
  assert.ok(n.formX.to.some((t) => /Benaulim/.test(t)), 'the posted copy goes to Goa, not Lisbon');
});

test('every hearing is still ahead whenever the demo is opened', () => {
  const today = new Date().toISOString().slice(0, 10);
  for (const n of data.notices) assert.ok(n.postedOn < today && n.hearingOn > today, n.mutationNo);
});

test('forms are flagged up to the day the land code took effect', () => {
  const d = { original: 'nos Formulários I e XIV', translation: '' };
  assert.equal(Selo.anachronisms({ ...d, date: '1969-09-03' })[0].severity, 'high');
  assert.equal(Selo.anachronisms({ ...d, date: '1969-09-04' })[0].severity, 'medium', 'the Code was published but not yet in force');
  assert.equal(Selo.anachronisms({ ...d, date: '1971-02-28' })[0].id, 'forms');
  assert.equal(Selo.anachronisms({ ...d, date: '1971-03-01' }).length, 0);
});

test('weak evidence never holds a deed on its own', () => {
  const sev = (original, date) => Selo.anachronisms({ original, translation: '', date }).map((f) => f.severity);
  assert.deepEqual(sev('uma dívida antiga de mil rupias', '1960-05-01'), ['medium']);
  assert.deepEqual(sev('na cidade de Nova Goa', '1955-05-01'), ['low']);
  assert.deepEqual(sev('na cidade de Nova Goa', '1940-05-01'), []);
  assert.deepEqual(sev('na cidade de Pangim', '1960-05-01'), []);
  assert.deepEqual(sev('na cidade de Panaji', '1960-05-01'), ['medium']);
});

test('sums owed in metropolitan Portugal may be in escudos before 1959', () => {
  assert.equal(Selo.anachronisms({ original: 'pagos em Lisboa mil escudos', translation: '', date: '1950-01-01' }).length, 0);
  assert.equal(Selo.anachronisms({ original: 'Pagos em Lisboa, Rua Augusta n. 5, mil escudos', translation: '', date: '1950-01-01' }).length, 0);
  assert.equal(Selo.anachronisms({ original: 'pelo preço de mil escudos', translation: '', date: '1950-01-01' })[0].severity, 'medium');
  assert.equal(Selo.anachronisms({ original: 'morador em Lisboa, vende pelo preço de mil escudos', translation: '', date: '1950-01-01' })[0].severity, 'medium');
});

test('later codes, offices and laws are flagged only before their dates', () => {
  const cases = [
    ['Pangim 403001', '1972-08-14', '1972-08-15', 'pin'], ['ULPIN', '2020-09-30', '2020-10-01', 'ulpin'],
    ['perante o Sub-Registrar', '1965-10-31', '1965-11-01', 'registration'], ['Decreto n.º 42.565', '1959-10-07', '1959-10-08', 'decree']
  ];
  for (const [original, before, from, id] of cases) {
    assert.deepEqual(Selo.anachronisms({ original, translation: '', date: before }).map((f) => f.id), [id]);
    assert.deepEqual(Selo.anachronisms({ original, translation: '', date: from }), []);
  }
});

test('every finding says how sure it is and what else could explain it', () => {
  for (const f of Selo.checkDeed(forged, ctx).findings) assert.ok(f.basis && f.basis.confidence && f.basis.exceptions, f.id);
});

// Each of these once turned a genuine 1955 deed into a Hold.
test('innocent details never hold a genuine deed', () => {
  const base = data.deeds['DEED-SAL-41-12'];
  const check = (extra, change, c) => Selo.checkDeed({ ...base, original: base.original + ' ' + extra, ...change }, c || ctx);
  for (const line of ['A área total é de 403 100 metros quadrados.', 'Conforme o Formulário X da repartição.', 'Recebeu mil escudos em Porto, Portugal continental.', 'Pagos em Lisboa, Rua Augusta n. 5, mil escudos.', 'Área em Goa 403 100 metros.']) {
    assert.equal(check(line).verdict, 'Proceed', line);
  }
  assert.equal(check('Procuração registada no Sub-Registrar de Bombaim.').verdict, 'Review');
  assert.equal(check('', { signers: ['João Gomes', 'Pedro Gomes'] }).verdict, 'Proceed', 'accents are not a mismatch');
  const namesake = { ...ctx, civilDeaths: [{ name: 'Pedro Gomes', died: '1950-01-01', place: 'Mapusa', record: 'Obito no. 1/1950' }] };
  assert.equal(check('', {}, namesake).verdict, 'Review', 'a death in the same name may be a namesake');
});

test('a finding can hold a deed only if the check behind it is high confidence', () => {
  const texts = ['mil rupias', 'mil escudos', 'Panaji', 'Nova Goa', 'Formulários I e XIV', 'Reino de Portugal', 'Goa 403001', 'ULPIN', 'Sub-Registrar', 'Decreto n.º 42.565', 'Governo de Goa, Damão e Diu', 'Mamlatdar'];
  const found = [...Selo.checkDeed(forged, ctx).findings];
  for (const date of ['1950-01-01', '1959-06-01', '1970-01-01']) for (const original of texts) found.push(...Selo.anachronisms({ original, translation: '', date }));
  assert.ok(found.length > 20);
  for (const f of found) if (f.severity === 'high') assert.equal(f.basis.confidence, 'high', f.id);
});

test('capitals, line breaks and split accents do not hide a word', () => {
  const ids = (original, date = '1960-05-01') => Selo.checkDeed({ ...data.deeds['DEED-SAL-41-12'], original, date }, ctx).findings.map((f) => f.id);
  assert.ok(ids('MIL RUPIAS').includes('currency'));
  assert.ok(ids('cidade de PANAJI').includes('place'));
  assert.ok(ids('nos Formulários\nI e XIV').includes('forms'));
  assert.ok(ids('nos Formulários I e XIV'.normalize('NFD')).includes('forms'));
});

test('rupees are normal again once India makes them legal tender', () => {
  const at = (date) => Selo.anachronisms({ original: 'mil rupias', translation: '', date }).length;
  assert.equal(at('1961-12-28'), 1);
  assert.equal(at('1961-12-29'), 0);
});

test('the letter leaves out weak findings and admits innocent explanations', () => {
  const r = Selo.checkDeed(forged, ctx);
  const weak = { ...r, findings: [...r.findings, { id: 'x', severity: 'low', title: 'Weak hint', explanation: '', evidence: [] }] };
  const o = Selo.draftObjection(data.watchlist[0], data.notices[0], weak);
  assert.equal(o.findings, 7);
  assert.ok(!o.body.includes('Weak hint'));
  assert.match(o.body, /innocent explanation/);
  assert.ok(!/swapped/.test(o.body));
});
