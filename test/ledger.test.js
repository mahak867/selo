'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Module = require('node:module');
const Selo = require('../engine.js');
const data = require('../data.js');
const F = require('../ledger/format.js');
const keys = require('../ledger/keys.js');
const log = require('../ledger/log.js');
const { memoryStore, postgresStore } = require('../ledger/store.js');
const { seedSql } = require('../ledger/seed.js');
const { createHandler } = require('../api/log.js');
const makeSecret = require('../tools/keys/make.js').main;
const witness = require('../witness/witness.js');

const hex = (h) => Buffer.from(h, 'hex');
const DAY = 86400, START = Date.UTC(2026, 11, 24, 20, 30) / 1000;

// Every key here is made when the tests run, except the published ones from RFC 8032 and the C2SP libraries.
const ORIGIN = 'log.test/seals-v1', WITNESS = 'witness.test/w1';
const logSecret = keys.makeKey(ORIGIN), witnessSecret = keys.makeKey(WITNESS), otherSecret = keys.makeKey(ORIGIN);
const logKey = keys.readSecret(logSecret.secretLine);
const pages = log.archivePages(data);

// ---------- Known vectors ----------
test('Ed25519 matches the RFC 8032 test vectors', () => {
  for (const [seed, pub, msg, sig] of [
    ['9d61b19deffd5a60ba844af492ec2cc44449c5697b326919703bac031cae7f60', 'd75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a', '', 'e5564300c360ac729086e2cc806e828a84877f1eb8e5d974d873e065224901555fb8821590a33bacc61e39701cf9b46bd25bf5f0595bbe24655141438e7a100b'],
    ['4ccd089b28ff96da9db6c346ec114e0f5b8a319f35aba624da8cf6ed4fb8a6fb', '3d4017c3e843895a92b70aa74d1b7ebc9c982ccf2ec4968cc0cd55f12af4660c', '72', '92a009a9f0d4cab8720e820b5f642540a2b27b5416503f8fb3762223ebdb69da085ac1e43e15996e458f3613d0f11d8c387b2eaeb4302aeeb00d291612bb0c00'],
    ['c5aa8df43f9f837bedb7442f31dcb7b166d38535076f094b85ce3a2e0b4458f7', 'fc51cd8e6218a1a38da47ed00230f0580816ed13ba3303ac5deb911548908025', 'af82', '6291d657deec24024827e69c3abe01a30ce548a284743a445e3680d7db5ac3ac18ff9b538d16f290ae67f760984dc6594a7c15e9716ed28dc027beceea1ec40a']
  ]) {
    assert.equal(keys.fromSeed('rfc', hex(seed)).signRaw(hex(msg)).toString('hex'), sig);
    assert.equal(keys.verify(hex(pub), hex(sig), hex(msg)), true);
  }
});

test('key ids and signature lines match the Go signed-note library and transparency-dev', () => {
  const goKey = Buffer.from('ARpc2QcUPDhMQegwxbzhKqiBfsVkmqq/LDE4izWy10TW', 'base64');
  assert.equal(F.keyId('PeterNeumann', goKey), 'c74f20a3');
  const line = Buffer.from('x08go/ZJkuBS9UG/SffcvIAQxVBtiFupLLr8pAcElZInNIuGUgYN1FFYC2pZSNXgKvqfqdngotpRZb6KE6RyyBwJnAM=', 'base64');
  assert.equal(line.subarray(0, 4).toString('hex'), 'c74f20a3');
  assert.ok(keys.verify(goKey.subarray(1), line.subarray(4), Buffer.from('If you think cryptography is the answer to your problem,\nthen you don\'t know what your problem is.\n')));
  assert.equal(F.readPublicKey('remora.n621.de+da77ade7+BOvN63jn/bLvkieywe8R6UYAtVtNbZpXh34x7onlmtw2').id, 'da77ade7');
});

// A head of the public Sigsum log "seasalp", fetched on 23 Dec 2026 from https://seasalp.glasklar.is/get-tree-head,
// with the signatures of three witnesses run by three organisations. Their keys are in Sigsum's published policy.
test('real cosignatures from three outside witnesses verify with our code and with the witness code', async () => {
  const seasalp = crypto.createHash('sha256').update(hex('0ec7e16843119b120377a73913ac6acbc2d03d82432e2c36b841b09a95841f25')).digest('hex');
  const text = F.headText({ origin: 'sigsum.org/v1/tree/' + seasalp, size: 96089, root: 'c6f8804a578741e630f6dd5f3867d591c0527ee959fcd24ba807e36afb9e9b1e' });
  const real = [
    ['witness.glasklar.is', 'b2106db9065ec97f25e09c18839216751a6e26d8ed8b41e485a563d3d1498536', '063f99b972ca8a7ec9c461ca632f5a74e2df9de1d976cde0282b01b0771870c4630fdef1eb3eb22163e8d05f7c30203df124f56c3af2cb48f9bf64f6d20f0602'],
    ['witness.mullvad.net', '15d6d0141543247b74bab3c1076372d9c894f619c376d64b29aa312cc00f61ad', '2f8bdf085b5261fc5c3264c4c252c4657fc7d5397a795b9cc33f5ff1de7d5d9948a589a59779163f5996d151a0962fe53627cd2734b8acf4c8a6d4d27162f004'],
    ['tillitis.se/tillitis-witness-1', '076be8c9ee7ea60916f0df3608c945d7730082ecb37749dad2c9ed339fea770c', '652b72c9765223a75a81cbf606dd7f31d0fc12f7641e1f27410d61be7e492a1b7e391cc01faba07a7ac99ebe7f3f0c12b320749ef5e65ffd44d8321e81e7790c']
  ];
  const lines = real.map(([name, key]) => F.publicKeyLine(name, hex(key)));
  const note = text + '\n' + real.map(([name, , sig], i) => F.signatureLine(name, F.readPublicKey(lines[i]).id, 1797989948, hex(sig))).join('');
  assert.deepEqual((await F.checkSignatures(F.readHead(note), lines, keys.verify)).map((s) => s.time), [1797989948, 1797989948, 1797989948]);
  for (const line of lines) assert.equal(witness.signedAt(witness.readHead(note), [witness.readPublicKey(line)]), 1797989948);
});

test('tree roots match the transparency-dev reference vectors, in both implementations', () => {
  const leaves = ['', '00', '10', '2021', '3031', '40414243', '5051525354555657', '606162636465666768696a6b6c6d6e6f'].map(hex);
  ['e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', '6e340b9cffb37a989ca544e6bb780a2c78901d3fb33738768511a30617afa01d',
    'fac54203e7cc696cf0dfcb42c92a1d9dbaf70ad9e621f4bd8d98662f00e3c125', 'aeb6bcfe274b70a14fb067a5e5578264db0fa9b51af5e0ba159158f329e06e77',
    'd37ee418976dd95753c1c73862b9398fa2a2cf9b4ff0fdfe8b30cd95209614b7', '4e3bbb1f7b478dcfe71fb631631519a3bca12c9aefca1612bfce4c13a86264d4',
    '76e67dadbcdf1e10e1b74ddc608abd2f98dfb16fbce75277b5232a127f2087ef', 'ddb89be403809e325750d3d263cd78929c2942b7942a34b77e122c9594a74c8c',
    '5dc9da79a70659a9ad559cb701ded9a2ab9d823aad2f4960cfe370eff4604328'].forEach((root, n) => {
    assert.equal(Selo.merkleRoot(leaves.slice(0, n)), root, 'engine, ' + n + ' leaves');
    assert.equal(witness.treeRoot(leaves.slice(0, n).map(witness.leaf)).toString('hex'), root, 'witness, ' + n + ' leaves');
  });
});

// ---------- Every tree size from 1 to 70 ----------
const N = 70, sample = Array.from({ length: N }, (_, i) => 'page ' + i), roots = Array.from({ length: N + 1 }, (_, n) => Selo.merkleRoot(sample.slice(0, n)));

test('inclusion holds for every page of every size, and fails for another page, place or size', () => {
  for (let n = 1; n <= N; n++) {
    for (let i = 0; i < n; i++) {
      const proof = Selo.inclusionProof(sample.slice(0, n), i);
      assert.ok(Selo.verifyInclusionProof(sample[i], i, n, proof, roots[n]), i + ' of ' + n);
      assert.equal(Selo.verifyInclusionProof('forged', i, n, proof, roots[n]), false);
      if (n > 1) assert.equal(Selo.verifyInclusionProof(sample[i], (i + 1) % n, n, proof, roots[n]), false);
      if (n < N) assert.equal(Selo.verifyInclusionProof(sample[i], i, n, proof, roots[n + 1]), false);
    }
  }
});

test('consistency holds for every pair of sizes in both implementations, and never for a changed past', () => {
  for (let n = 1; n <= N; n++) {
    for (let m = 1; m <= n; m++) {
      const proof = Selo.consistencyProof(sample.slice(0, n), m, n);
      assert.ok(Selo.verifyConsistencyProof(m, n, roots[m], roots[n], proof), m + ' to ' + n);
      assert.ok(witness.isConsistent(m, n, hex(roots[m]), hex(roots[n]), proof.map(hex)), 'witness ' + m + ' to ' + n);
      const wrong = [[roots[m - 1], roots[n], proof], [roots[m], roots[n - 1], proof], [roots[m], roots[n], [...proof, roots[1]]]];
      if (proof.length) wrong.push([roots[m], roots[n], proof.slice(1)], [roots[m], roots[n], proof.slice(0, -1)]);
      for (const [r1, r2, p] of wrong) {
        assert.equal(Selo.verifyConsistencyProof(m, n, r1, r2, p), false);
        assert.equal(witness.isConsistent(m, n, hex(r1), hex(r2), p.map(hex)), false);
      }
    }
  }
});

test('a rewrite of any page at any size gives no usable proof', () => {
  for (const n of [2, 3, 7, 8, 33, N]) {
    for (let m = 1; m <= n; m++) {
      const changed = sample.slice(0, n);
      changed[m - 1] = 'forged';
      const proof = Selo.consistencyProof(changed, m, n).map(hex);
      assert.equal(witness.isConsistent(m, n, hex(roots[m]), hex(Selo.merkleRoot(changed)), proof), false, m + ' to ' + n);
    }
  }
});

// ---------- Signed heads ----------
function signed(list, time, key) {
  const text = F.headText({ origin: ORIGIN, size: list.length, root: Selo.merkleRoot(list) });
  return text + '\n' + (key || logKey).signLine(text, time);
}
const accepted = (note, line) => F.checkSignatures(F.readHead(note), [line || logSecret.publicLine], keys.verify);

test('a signed head has the documented bytes and verifies', async () => {
  const note = signed(['a', 'b'], START);
  assert.match(note, /^log\.test\/seals-v1\n2\n[A-Za-z0-9+/]{43}=\n\n\u2014 log\.test\/seals-v1 [A-Za-z0-9+/]+=*\n$/);
  assert.equal(new TextDecoder().decode(F.signedBytes('x\n1\ny\n', 5)), 'cosignature/v1\ntime 5\nx\n1\ny\n');
  assert.deepEqual(await accepted(note), [{ name: ORIGIN, id: logKey.id, time: START }]);
});

test('changing the time, the size, the root or the name breaks the signature', async () => {
  const head = F.readHead(signed(['a', 'b'], START)), sig = head.signatures[0];
  const withText = (text) => text + '\n' + F.signatureLine(ORIGIN, sig.id, sig.time, sig.signature);
  await assert.rejects(accepted(head.text + '\n' + F.signatureLine(ORIGIN, sig.id, START + 1, sig.signature)), /changed after it was signed/);
  await assert.rejects(accepted(withText(head.text.replace('\n2\n', '\n3\n'))), /changed after/);
  await assert.rejects(accepted(withText(F.headText({ origin: ORIGIN, size: 2, root: Selo.merkleRoot(['a', 'c']) }))), /changed after/);
  await assert.rejects(accepted(withText(head.text.replace('log.test', 'other.test'))), /changed after/);
});

test('a head signed by an unknown key counts as unsigned', async () => {
  assert.deepEqual(await accepted(signed(['a'], START), otherSecret.publicLine), []);
});

test('damaged heads and keys are refused, not guessed at', () => {
  const note = signed(['a', 'b'], START);
  for (const bad of ['', 'hello', note.trimEnd(), note.replace('\n\n', '\n'), note.replace('\n2\n', '\n02\n'), note.replace('\n2\n', '\n2\nextra\n'),
    note.replace('\n2\n', '\n2\r\n'), note + note.split('\n\n')[1], 'x'.repeat(20000)]) assert.throws(() => F.readHead(bad));
  for (const bad of ['', 'a+b', logSecret.publicLine.replace(/\+[0-9a-f]{8}\+/, '+00000000+'), logSecret.publicLine.slice(0, -4)]) assert.throws(() => F.readPublicKey(bad));
});

test('an error about a private key never repeats it', () => {
  const secret = logSecret.secretLine, body = secret.split('+').slice(4).join('+');
  for (const bad of [secret.slice(0, -6), secret.replace(/\+[0-9a-f]{8}\+/, '+00000000+'), secret.replace('PRIVATE', 'PUBLIC'), body]) {
    assert.throws(() => keys.readSecret(bad), (e) => !e.message.includes(body.slice(0, 12)));
  }
});

// ---------- The log ----------
test('the log holds the same pages, and gives the same fingerprint, as the ledger in engine.js', () => {
  const ledger = Selo.buildLedger(data);
  assert.equal(pages.length, 125);
  assert.equal(Selo.merkleRoot(pages), Selo.latestHead(ledger).root);
  assert.deepEqual(F.readPage(pages[0]), { day: '2019-03-02', office: 'Cartorio Notarial de Salcete', livro: 41, folio: 1, pageHash: ledger.entries[0].pageHash });
  assert.throws(() => F.pageText({ ...F.readPage(pages[0]), office: 'A|B' }), 'a separator inside a field could make two pages look alike');
});

test('sealing twice in a day signs once, and a changed past is never signed', async () => {
  const store = memoryStore(pages.slice(0, 94));
  const first = await log.seal(store, logKey, START * 1000);
  assert.ok(first.sealed);
  assert.equal((await log.seal(store, logKey, (START + 60) * 1000)).sealed, false);
  await store.addPages(pages.slice(94, 98));
  assert.ok((await log.seal(store, logKey, (START + 120) * 1000)).sealed, 'new pages are sealed at once');
  assert.ok((await log.seal(store, logKey, (START + 120 + DAY) * 1000)).sealed, 'a new day gets a fresh time');
  assert.ok((await log.seal(store, keys.readSecret(otherSecret.secretLine), (START + 180 + DAY) * 1000)).sealed, 'a new key signs at once');

  const changed = pages.slice(0, 94);
  changed[3] = changed[3].replace(/.$/, (c) => (c === '0' ? '1' : '0'));
  const r = await log.seal(memoryStore(changed, [first.note]), logKey, (START + DAY) * 1000);
  assert.equal(r.sealed, false);
  assert.ok(r.changed);
});

// ---------- The API ----------
const publicKeys = { origin: ORIGIN, log: [logSecret.publicLine], witness: [witnessSecret.publicLine], witnessPage: '' };
const ENV = { SELO_LOG_PRIVATE_KEY: logSecret.secretLine, CRON_SECRET: 'throwaway-' + crypto.randomUUID() };
async function ask(handler, url, headers, method) {
  const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } };
  await handler({ method: method || 'GET', url, headers: headers || {} }, res);
  return res;
}
const api = (store, env, now) => createHandler({ openStore: () => store, env: env || ENV, keys: publicKeys, now: () => (now || START) * 1000 });
const quiet = async (t, fn) => { t.mock.method(console, 'error', () => {}); return fn(); };

test('without a key or a head the log says it is offline, and signs nothing', async (t) => {
  const cron = { authorization: 'Bearer ' + ENV.CRON_SECRET };
  const store = memoryStore(pages);
  for (const [handler, headers] of [[api(null, {}), {}], [api(store, {}), {}], [api(store), {}], [api(null), cron], [api(store, { CRON_SECRET: ENV.CRON_SECRET }), cron],
    [api(store, { ...ENV, SELO_LOG_PRIVATE_KEY: otherSecret.secretLine }), cron], [api(store, { ...ENV, SELO_LOG_PRIVATE_KEY: 'rubbish' }), cron]]) {
    const r = await quiet(t, () => ask(handler, '/api/log', headers));
    assert.equal(r.code, 503);
    assert.equal(r.body.offline, true);
    assert.deepEqual(Object.keys(r.body), ['error', 'offline']);
  }
  assert.equal(await store.lastHead(), null);
});

test('only the right secret can make the log sign', async () => {
  const store = memoryStore(pages);
  for (const authorization of ['', 'Bearer ', 'Bearer wrong', ENV.CRON_SECRET, 'Bearer ' + ENV.CRON_SECRET + 'x']) assert.equal((await ask(api(store), '/api/log', { authorization })).code, 401);
  assert.equal((await ask(api(store, { ...ENV, CRON_SECRET: '' }), '/api/log', { authorization: 'Bearer ' })).code, 401);
  assert.equal(await store.lastHead(), null);
  const r = await ask(api(store), '/api/log', { authorization: 'Bearer ' + ENV.CRON_SECRET });
  assert.equal(r.code, 200);
  assert.equal(r.body.sealed, true);
  assert.ok(!JSON.stringify(r.body).includes('PRIVATE'));
});

test('proofs from the API check out, and bad questions get a plain 400', async () => {
  const store = memoryStore(pages.slice(0, 78));
  await log.seal(store, logKey, START * 1000);
  await store.addPages(pages.slice(78));
  await log.seal(store, logKey, (START + DAY) * 1000);
  await store.addPages([pages[0].replace('2019-03-02', '2026-12-26')]); // stored but not sealed yet, so not shown
  const h = api(store);

  const now = (await ask(h, '/api/log')).body;
  assert.equal(now.size, 125);
  assert.equal(now.heads, 2);
  assert.equal((await accepted(now.head))[0].time, now.time);
  const past = (await ask(h, '/api/log?get=heads&start=0&end=50')).body;
  assert.deepEqual(past.heads.map((x) => F.readHead(x).size), [78, 125]);
  const old = F.readHead(past.heads[0]);
  const grew = (await ask(h, '/api/log?get=consistency&from=78&to=125')).body;
  assert.ok(Selo.verifyConsistencyProof(78, 125, old.root, now.root, grew.proof));
  const list = (await ask(h, '/api/log?get=pages&start=0&end=500')).body.pages;
  assert.equal(list.length, 125);
  const inc = (await ask(h, '/api/log?get=inclusion&index=62&size=125')).body;
  assert.ok(Selo.verifyInclusionProof(list[62], 62, 125, inc.proof, now.root));

  for (const q of ['get=inclusion&index=125&size=125', 'get=inclusion&index=-1&size=125', 'get=inclusion&index=1.5&size=125', 'get=inclusion&index=1', 'get=inclusion&index=0&size=126',
    'get=consistency&from=0&to=125', 'get=consistency&from=100&to=99', 'get=consistency&from=1&to=126', 'get=consistency&from=1e2&to=125', 'get=pages&start=0&end=501', 'get=pages&start=125&end=126',
    'get=pages', 'get=heads&start=2&end=3', 'get=heads&start=0&end=101', 'get=', 'get=constructor']) {
    const r = await ask(h, '/api/log?' + q);
    assert.equal(r.code, 400, q);
    assert.deepEqual(Object.keys(r.body), ['error']);
  }
  assert.equal((await ask(h, '/api/log', {}, 'POST')).code, 405);
});

test('a storage failure is reported without details', async (t) => {
  const r = await quiet(t, () => ask(api({ lastHead: async () => { throw new Error('password=hunter2'); } }), '/api/log'));
  assert.equal(r.code, 500);
  assert.ok(!r.body.error.includes('hunter2'));
});

// ---------- The witness ----------
// The witness runs in a real folder, but its fetch goes straight to the API function: nothing touches the network.
const fetchFrom = (store) => async (url) => {
  const r = await ask(api(store), url.replace('https://log.test', ''));
  return new Response(JSON.stringify(r.body), { status: r.code });
};
function witnessFolder(t, config) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'selo-witness-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.writeFileSync(path.join(dir, 'config.json'), JSON.stringify({ log: 'https://log.test/api/log', origin: ORIGIN, logKeys: [logSecret.publicLine], witnessKeys: [witnessSecret.publicLine], maxAgeHours: 60, ...config }));
  const list = (d) => (fs.existsSync(path.join(dir, d)) ? fs.readdirSync(path.join(dir, d)).sort() : []);
  return {
    dir,
    heads: () => list('heads'),
    evidence: () => list('evidence').map((f) => JSON.parse(fs.readFileSync(path.join(dir, 'evidence', f), 'utf8'))),
    last: () => fs.readFileSync(path.join(dir, 'last-visit.txt'), 'utf8'),
    async visit(store, now, args, code, options) {
      const said = [];
      const env = args && args.includes('--check') ? {} : { WITNESS_PRIVATE_KEY: witnessSecret.secretLine };
      const exit = await (code || witness).run({ dir, args: args || [], env, fetch: fetchFrom(store), now, say: (s) => said.push(s), ...options });
      return { exit, said: said.join('\n') };
    }
  };
}
const logOf = (list, time, key) => memoryStore(list, [signed(list, time, key)]);
function forgedList(n) {
  const c = pages.slice(0, n);
  c[62] = F.pageText({ ...F.readPage(c[62]), pageHash: Selo.sha256(data.forgedPage.content) });
  return c;
}

async function afterTwoGoodVisits(t) {
  const w = witnessFolder(t);
  assert.equal((await w.visit(logOf(pages.slice(0, 78), START), START + 3600, ['--first'])).exit, 0);
  assert.equal((await w.visit(logOf(pages.slice(0, 114), START + DAY), START + DAY + 3600)).exit, 0);
  assert.equal(w.heads().length, 2);
  return w;
}

test('the witness follows an honest log and stores heads that anyone can check', async (t) => {
  const w = await afterTwoGoodVisits(t);
  const note = fs.readFileSync(path.join(w.dir, 'heads', w.heads()[1]), 'utf8');
  const both = await F.checkSignatures(F.readHead(note), [logSecret.publicLine, witnessSecret.publicLine], keys.verify);
  assert.deepEqual(both, [{ name: ORIGIN, id: logKey.id, time: START + DAY }, { name: WITNESS, id: F.readPublicKey(witnessSecret.publicLine).id, time: START + DAY + 3600 }]);
  assert.equal((await w.visit(logOf(pages.slice(0, 114), START + DAY), START + DAY + 7200)).exit, 0);
  assert.equal(w.heads().length, 2, 'the same head is not stored twice');
  assert.equal((await w.visit(logOf(pages.slice(0, 114), START + 2 * DAY), START + 2 * DAY + 60)).exit, 0, 'a quiet day still gets a fresh head');
  assert.equal(w.heads().length, 3);
});

// Each attacker below holds the REAL log key, so every head is validly signed unless the test says otherwise.
async function caught(t, store, time, kind) {
  const w = await afterTwoGoodVisits(t), before = w.heads();
  const r = await w.visit(store, time + 60);
  assert.equal(r.exit, 1, r.said);
  assert.match(r.said, /^ALARM/);
  assert.deepEqual(w.heads(), before, 'nothing is co-signed');
  const [e] = w.evidence();
  assert.equal(e.alarm, kind);
  assert.equal(F.readHead(e.lastHeadThisWitnessSigned).size, 114);
  assert.ok(!JSON.stringify(e).includes('PRIVATE') && !r.said.includes('PRIVATE'));
  return { ...e, said: r.said };
}
const later = START + 2 * DAY;

test('an insider with the real key rewrites Livro 77 folio 33: the witness refuses and keeps the proof', async (t) => {
  assert.deepEqual([F.readPage(pages[62]).livro, F.readPage(pages[62]).folio], [77, 33]);
  const store = logOf(forgedList(125), later);
  assert.equal((await accepted(await store.lastHead())).length, 1, 'the signature is perfectly valid');
  const e = await caught(t, store, later, 'rewritten');

  // Anyone can repeat this from the evidence file alone: both heads carry the log's own signature,
  // and the pages the log serves give the new root but not the old one.
  assert.equal((await accepted(e.lastHeadThisWitnessSigned)).length, 1);
  assert.equal((await accepted(e.headTheLogShowsNow)).length, 1);
  assert.equal(Selo.merkleRoot(e.pages), F.readHead(e.headTheLogShowsNow).root);
  assert.notEqual(Selo.merkleRoot(e.pages.slice(0, 114)), F.readHead(e.lastHeadThisWitnessSigned).root);
  assert.deepEqual([e.pagesGiveNewHead, e.pagesGiveOldHead], [true, false]);
  assert.match(e.said, /pages the log serves today confirm it/);
});

test('a removed page is caught, even when new pages hide the gap', async (t) => {
  await caught(t, logOf([...pages.slice(0, 62), ...pages.slice(63)], later), later, 'rewritten');
});
test('a forked log of the same size is caught', async (t) => { await caught(t, logOf(forgedList(114), later), later, 'forked'); });
test('a log rolled back to fewer pages is caught', async (t) => { await caught(t, logOf(pages.slice(0, 78), later), later, 'shrunk'); });
test('a replayed old head is caught', async (t) => { await caught(t, logOf(pages.slice(0, 78), START), START + DAY + 3600, 'replayed'); });
test('an older head of the same pages is caught too', async (t) => { await caught(t, logOf(pages.slice(0, 114), START + DAY - 60), later, 'replayed'); });
test('a head signed with the wrong key is caught', async (t) => { await caught(t, logOf(pages, later, keys.readSecret(otherSecret.secretLine)), later, 'bad-signature'); });
test('a changed timestamp is caught', async (t) => {
  const head = F.readHead(signed(pages, later)), s = head.signatures[0];
  await caught(t, memoryStore(pages, [head.text + '\n' + F.signatureLine(ORIGIN, s.id, later + 30, s.signature)]), later, 'bad-signature');
});

test('it is the consistency check that catches the rewrite: without it the forged log is co-signed', async (t) => {
  const file = path.join(__dirname, '../witness/witness.js'), source = fs.readFileSync(file, 'utf8');
  const broken = source.replace('const proven = isConsistent(last.size, head.size, last.root, head.root, proof)', 'const proven = true');
  assert.notEqual(broken, source, 'the line to remove must exist');
  const m = new Module(file);
  m._compile(broken.replace(/^#!.*/, ''), file);
  const w = await afterTwoGoodVisits(t);
  const r = await w.visit(logOf(forgedList(125), later), later + 60, [], m.exports);
  assert.equal(r.exit, 0);
  assert.equal(w.heads().length, 3, 'the witness without its check signs the forgery');
});

test('when it cannot check, the witness says so with its own exit code and signs nothing', async (t) => {
  const good = logOf(pages, later);
  const w = await afterTwoGoodVisits(t), before = w.heads();
  for (const [store, now, why] of [[null, later, /not switched on/], [good, later - DAY / 2, /dated in the future/], [good, later + 5 * DAY, /stopped signing/]]) {
    const r = await w.visit(store, now);
    assert.equal(r.exit, 2, r.said);
    assert.match(r.said, why);
  }
  assert.deepEqual(w.heads(), before);
  assert.deepEqual(w.evidence(), []);

  const file = path.join(w.dir, 'heads', before[1]);
  fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('\n114\n', '\n113\n'));
  assert.match((await w.visit(good, later + 60)).said, /stored head .* was changed/);
  assert.match((await witnessFolder(t).visit(good, later + 60)).said, /add --first/, 'deleting the memory does not reset the witness quietly');
  const stranger = witnessFolder(t, { witnessKeys: [keys.makeKey(WITNESS).publicLine] });
  assert.match((await stranger.visit(good, later + 60, ['--first'])).said, /does not belong/);
});

// ---------- An insider who fights back: every trick below once blinded the witness or hid what it found ----------
// Answers like the log, except where `change` returns something else for a question.
const tampered = (store, change) => async (url) => {
  const honest = await (await fetchFrom(store)(url)).json(), other = change(new URL(url).searchParams, honest);
  return other instanceof Response ? other : new Response(JSON.stringify(other || honest));
};
const failure = (status) => new Response(JSON.stringify({ error: 'busy' }), { status });

test('the newest stored head is the one with the most pages, whatever the files are called', async (t) => {
  const w = witnessFolder(t);
  assert.equal((await w.visit(logOf(pages.slice(0, 78), START), START + 60, ['--first'])).exit, 0);
  assert.equal((await w.visit(logOf(pages.slice(0, 114), START), START + 120)).exit, 0);
  assert.match(w.heads()[1], /78/, 'by name, the smaller head comes last');
  // Page 100 is changed: a witness that compares with 78 pages would sign this.
  const changed = pages.slice(0, 120);
  changed[99] = pages[62];
  const r = await w.visit(logOf(changed, later), later + 60);
  assert.equal(r.exit, 1, r.said);
  assert.equal(w.evidence()[0].alarm, 'rewritten');
  assert.equal(w.heads().length, 2);
});

test('a wrong proof from an honest log is not called a changed page', async (t) => {
  const w = await afterTwoGoodVisits(t);
  const r = await w.visit(null, later + 60, [], null, { fetch: tampered(logOf(pages, later), (q) => q.get('get') === 'consistency' && { proof: ['zz'] }) });
  assert.equal(r.exit, 2, r.said);
  assert.match(r.said, /no sealed page was changed/);
  assert.equal(w.evidence()[0].alarm, null);
  assert.equal(w.heads().length, 2, 'it is not co-signed either');
});

test('a wrong proof without the pages is an alarm that claims no more than it knows', async (t) => {
  const w = await afterTwoGoodVisits(t);
  const r = await w.visit(null, later + 60, [], null, { fetch: tampered(logOf(forgedList(125), later), (q) => q.get('get') === 'pages' && failure(500)) });
  assert.equal(r.exit, 1, r.said);
  const [e] = w.evidence();
  assert.deepEqual([e.alarm, e.pages, e.pagesGiveNewHead], ['unproven', [], false]);
  assert.ok(!/was changed/.test(r.said));
});

test('refusing the proof hides nothing: the signed head is kept, and the pages can still prove a rewrite', async (t) => {
  const w = await afterTwoGoodVisits(t), noProof = (q) => q.get('get') === 'consistency' && failure(500);
  const r = await w.visit(null, later + 60, [], null, { fetch: tampered(logOf(forgedList(125), later), noProof) });
  assert.equal(r.exit, 1, r.said);
  assert.equal(w.evidence()[0].alarm, 'rewritten');

  const silent = await afterTwoGoodVisits(t);
  const s = await silent.visit(null, later + 60, [], null, { fetch: tampered(logOf(forgedList(125), later), (q) => q.get('get') && failure(500)) });
  assert.equal(s.exit, 2, s.said);
  const [e] = silent.evidence();
  assert.equal(e.alarm, null);
  assert.equal((await accepted(e.headTheLogShowsNow)).length, 1, 'the log signed this and can no longer deny it');
  assert.equal(silent.heads().length, 2);
});

test('slow or endless pages cannot hold back the alarm or its evidence', { timeout: 20000 }, async (t) => {
  const forged = logOf(forgedList(125), later);
  // A real server and the real fetch, because only those show what a stalled connection does.
  const server = require('node:http').createServer(async (req, res) => {
    if (!req.url.includes('get=pages')) return res.end(await (await fetchFrom(forged)('https://log.test' + req.url)).text());
    res.write('{"pages":["');
    if (server.endless) { const flood = setInterval(() => res.write('x'.repeat(65536)), 1); res.on('close', () => clearInterval(flood)); }
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  t.after(() => { server.closeAllConnections(); server.close(); });
  const home = 'http://127.0.0.1:' + server.address().port;
  for (const [endless, limits] of [[false, { pagesMs: 300 }], [true, { pagesBytes: 1e6 }]]) {
    server.endless = endless;
    const w = await afterTwoGoodVisits(t);
    let early;
    const r = await w.visit(null, later + 60, [], null, { limits, fetch: (url, options) => {
      if (url.includes('get=pages')) early = w.evidence();
      return fetch(url.replace('https://log.test', home), options);
    } });
    assert.equal(r.exit, 1, r.said);
    assert.equal(early.length, 1, 'the evidence is on disk before the first page is asked for');
    assert.equal((await accepted(early[0].headTheLogShowsNow)).length, 1);
  }
});

test('an answer that is far too large is refused, not read to the end', async (t) => {
  const w = await afterTwoGoodVisits(t);
  let sent = 0;
  const endless = async () => new Response(new ReadableStream({ pull(c) { sent += 65536; if (sent > 1e8) c.close(); else c.enqueue(new Uint8Array(65536)); } }));
  assert.equal((await w.visit(null, later, [], null, { fetch: endless })).exit, 2);
  assert.ok(sent < 1e6, 'read ' + sent + ' bytes');
});

test('false signature lines in the log cannot damage the memory of the witness', async (t) => {
  const fake = '\u2014 ' + WITNESS + ' ' + Buffer.concat([hex(F.readPublicKey(witnessSecret.publicLine).id), Buffer.alloc(72)]).toString('base64') + '\n';
  const stranger = '\u2014 someone.test/x ' + Buffer.alloc(76).toString('base64') + '\n';
  for (const junk of [fake, stranger.repeat(15)]) {
    const w = witnessFolder(t);
    const first = await w.visit(null, START + 60, ['--first'], null, { fetch: tampered(logOf(pages.slice(0, 114), START), (q, honest) => ({ ...honest, head: honest.head + junk })) });
    assert.equal(first.exit, 0, first.said);
    const note = fs.readFileSync(path.join(w.dir, 'heads', w.heads()[0]), 'utf8');
    assert.equal(note.split('\u2014').length - 1, 2, 'only the checked signature of the log and its own');
    const r = await w.visit(logOf(forgedList(125), later), later + 60);
    assert.equal(r.exit, 1, r.said);
  }
});

test('a date in the future does not hide a fork', async (t) => {
  const w = await afterTwoGoodVisits(t);
  const r = await w.visit(logOf(forgedList(114), later + 10 * DAY), later);
  assert.equal(r.exit, 1, r.said);
  assert.equal(w.evidence()[0].alarm, 'forked');
});

test('every visit leaves a dated line, so a witness that has stopped can be noticed', async (t) => {
  const w = await afterTwoGoodVisits(t);
  assert.match(w.last(), /^2026-12-25T21:30:00\.000Z exit code 0\nOK\. /);
  const shout = async () => new Response(JSON.stringify({ error: 'x\n::error::y\u001b[2J' }), { status: 503 });
  const r = await w.visit(null, later, [], null, { fetch: shout });
  assert.match(w.last(), /exit code 2\nCOULD NOT CHECK/);
  assert.ok(!/[\n\u001b]/.test(r.said), 'words from the log stay on one plain line');
  const before = w.last();
  await w.visit(logOf(pages, later), later + 60, ['--check']);
  assert.equal(w.last(), before, 'a check without a key writes nothing');
});

test('anyone can run the check without a key', async (t) => {
  const w = await afterTwoGoodVisits(t);
  assert.equal((await w.visit(logOf(pages, later), later + 60, ['--check'])).exit, 0);
  assert.equal(w.heads().length, 2, 'it stores nothing');
  assert.equal((await w.visit(logOf(forgedList(125), later), later + 60, ['--check'])).exit, 1);
});

// ---------- Making keys ----------
test('the key maker keeps the secret off the screen and out of repositories', (t) => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'selo-keys-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  for (const [kind, file] of [['log', 'SECRET-selo-log-key.txt'], ['witness', 'SECRET-selo-witness-key.txt'], ['cron', 'SECRET-selo-cron.txt']]) {
    const [text, code] = makeSecret(kind, home);
    assert.equal(code, 0);
    const secret = fs.readFileSync(path.join(home, file), 'utf8').trim();
    assert.ok(!text.includes(secret) && !text.includes(secret.split('+').slice(4).join('+') || secret));
    if (kind === 'cron') assert.match(secret, /^[0-9a-f]{64}$/);
    else assert.ok(text.includes(keys.readSecret(secret).publicLine));
    assert.equal(makeSecret(kind, home)[1], 1, 'an existing secret is never overwritten');
  }
  assert.equal(makeSecret('log', __dirname)[1], 1, 'refuses to write inside a repository');
  assert.equal(makeSecret('constructor', home)[1], 1);
});

// ---------- Postgres ----------
let PGlite;
try { ({ PGlite } = require('@electric-sql/pglite')); } catch { /* optional: the test says it was skipped */ }
test('in Postgres the log only grows, and gives the same answers as in memory', { skip: !PGlite && 'needs @electric-sql/pglite' }, async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(fs.readFileSync(path.join(__dirname, '../ledger/schema.sql'), 'utf8'));
  const store = postgresStore((sql, params) => db.query(sql, params));
  await db.exec(seedSql(data, '2019-12-31'));
  assert.equal(await store.countPages(), 94);
  assert.ok((await log.seal(store, logKey, START * 1000)).sealed);
  await db.exec(seedSql(data));
  await db.exec(seedSql(data));
  assert.deepEqual(await store.pages(0, 500), pages);
  assert.ok((await log.seal(store, logKey, (START + DAY) * 1000)).sealed);
  const twin = memoryStore(pages, await store.heads(0, 10));
  for (const q of ['', '?get=heads&start=0&end=2', '?get=inclusion&index=62&size=125', '?get=consistency&from=94&to=125', '?get=pages&start=60&end=65']) {
    const r = await ask(api(store), '/api/log' + q);
    assert.equal(r.code, 200);
    assert.deepEqual(r.body, (await ask(api(twin), '/api/log' + q)).body);
  }
  await store.addPages([pages[0], pages[1]]);
  assert.equal(await store.countPages(), 127);

  for (const sql of ['update seal_pages set page = page', 'delete from seal_pages where idx = 126', 'truncate seal_pages', 'update seal_heads set note = note', 'delete from seal_heads', 'truncate seal_heads']) {
    await assert.rejects(db.query(sql), /append-only/, sql);
  }
  await assert.rejects(db.query('insert into seal_pages values (500, $1)', [pages[0]]), /at the end/);
  await assert.rejects(db.query('insert into seal_pages values (127, $1)', ['not a page']), /check constraint/);
  await assert.rejects(store.addHead(signed(pages.slice(0, 94), START + 2 * DAY)), /at least as many pages/);
  await assert.rejects(store.addHead(signed(pages, START)), /later than the last/);
  await assert.rejects(store.addHead(signed([...pages, ...pages.slice(0, 9)], START + 2 * DAY)), /not in the seal log/);

  // The site's own role can read and add. It cannot change anything, even without the triggers.
  await db.exec('create role site; grant select, insert on seal_pages, seal_heads to site; drop trigger seal_pages_keep on seal_pages; set role site');
  await store.addPages([pages[2]]);
  await assert.rejects(db.query('update seal_pages set page = page'), /permission denied/);
  await db.exec('reset role; grant update, delete on seal_pages to site; set role site');
  assert.equal((await db.query('delete from seal_pages')).affectedRows, 0, 'row-level security has no rule that allows it');
});
