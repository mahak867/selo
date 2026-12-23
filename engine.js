/*
 * Selo engine: watch, verify, desk, seal ledger and objection drafting.
 * Plain JavaScript, no dependencies, runs in the browser and in Node.
 * Selo flags, holds and explains. People decide title.
 */
(function (root) {
  'use strict';

  // ---------- SHA-256 and HMAC (synchronous, so proofs work everywhere) ----------
  var K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ]);

  function utf8(s) { return new TextEncoder().encode(s); }

  function concat() {
    var len = 0, i;
    for (i = 0; i < arguments.length; i++) len += arguments[i].length;
    var out = new Uint8Array(len), off = 0;
    for (i = 0; i < arguments.length; i++) { out.set(arguments[i], off); off += arguments[i].length; }
    return out;
  }

  function sha256(msg) {
    if (typeof msg === 'string') msg = utf8(msg);
    var h = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
    var l = msg.length, bitLen = l * 8;
    var padLen = ((l + 9 + 63) >> 6) << 6;
    var buf = new Uint8Array(padLen);
    buf.set(msg); buf[l] = 0x80;
    var dv = new DataView(buf.buffer);
    dv.setUint32(padLen - 4, bitLen >>> 0);
    dv.setUint32(padLen - 8, Math.floor(bitLen / 0x100000000));
    var w = new Uint32Array(64);
    for (var off = 0; off < padLen; off += 64) {
      for (var t = 0; t < 16; t++) w[t] = dv.getUint32(off + t * 4);
      for (t = 16; t < 64; t++) {
        var x = w[t - 15], y = w[t - 2];
        var s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
        var s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
      }
      var a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], hh = h[7];
      for (t = 0; t < 64; t++) {
        var S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        var ch = (e & f) ^ (~e & g);
        var t1 = (hh + S1 + ch + K[t] + w[t]) >>> 0;
        var S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var t2 = (S0 + maj) >>> 0;
        hh = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      h[0] = (h[0] + a) >>> 0; h[1] = (h[1] + b) >>> 0; h[2] = (h[2] + c) >>> 0; h[3] = (h[3] + d) >>> 0;
      h[4] = (h[4] + e) >>> 0; h[5] = (h[5] + f) >>> 0; h[6] = (h[6] + g) >>> 0; h[7] = (h[7] + hh) >>> 0;
    }
    var out = new Uint8Array(32), odv = new DataView(out.buffer);
    for (var i = 0; i < 8; i++) odv.setUint32(i * 4, h[i]);
    return out;
  }

  function hex(bytes) {
    var s = '';
    for (var i = 0; i < bytes.length; i++) s += (bytes[i] < 16 ? '0' : '') + bytes[i].toString(16);
    return s;
  }

  function fromHex(s) {
    var out = new Uint8Array(s.length / 2);
    for (var i = 0; i < out.length; i++) out[i] = parseInt(s.substr(i * 2, 2), 16);
    return out;
  }

  function hmacSha256(key, msg) {
    var k = typeof key === 'string' ? utf8(key) : key;
    if (k.length > 64) k = sha256(k);
    var block = new Uint8Array(64); block.set(k);
    var ipad = new Uint8Array(64), opad = new Uint8Array(64);
    for (var i = 0; i < 64; i++) { ipad[i] = block[i] ^ 0x36; opad[i] = block[i] ^ 0x5c; }
    var m = typeof msg === 'string' ? utf8(msg) : msg;
    return sha256(concat(opad, sha256(concat(ipad, m))));
  }

  // ---------- Merkle log (RFC 6962 / RFC 9162 shapes) ----------
  var LEAF = new Uint8Array([0]), NODE = new Uint8Array([1]);
  function leafHash(data) { return sha256(concat(LEAF, typeof data === 'string' ? utf8(data) : data)); }
  function nodeHash(l, r) { return sha256(concat(NODE, l, r)); }
  function largestPow2Below(n) { var k = 1; while (k * 2 < n) k *= 2; return k; }
  function eq(a, b) { if (a.length !== b.length) return false; for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; }

  // hashes: array of leaf hashes (Uint8Array)
  function mth(hashes, lo, hi) {
    var n = hi - lo;
    if (n === 0) return sha256(new Uint8Array(0));
    if (n === 1) return hashes[lo];
    var k = largestPow2Below(n);
    return nodeHash(mth(hashes, lo, lo + k), mth(hashes, lo + k, hi));
  }

  function inclusionPath(hashes, m, lo, hi) {
    var n = hi - lo;
    if (n <= 1) return [];
    var k = largestPow2Below(n);
    if (m < k) return inclusionPath(hashes, m, lo, lo + k).concat([mth(hashes, lo + k, hi)]);
    return inclusionPath(hashes, m - k, lo + k, hi).concat([mth(hashes, lo, lo + k)]);
  }

  function verifyInclusionProof(leaf, index, size, proof, root) {
    if (index >= size) return false;
    var fn = index, sn = size - 1, r = leaf;
    for (var i = 0; i < proof.length; i++) {
      var p = proof[i];
      if (sn === 0) return false;
      if ((fn & 1) === 1 || fn === sn) {
        r = nodeHash(p, r);
        if ((fn & 1) === 0) { while ((fn & 1) === 0 && fn !== 0) { fn >>= 1; sn >>= 1; } }
      } else {
        r = nodeHash(r, p);
      }
      fn >>= 1; sn >>= 1;
    }
    return sn === 0 && eq(r, root);
  }

  function subproof(hashes, m, lo, hi, b) {
    var n = hi - lo;
    if (m === n) return b ? [] : [mth(hashes, lo, hi)];
    var k = largestPow2Below(n);
    if (m <= k) return subproof(hashes, m, lo, lo + k, b).concat([mth(hashes, lo + k, hi)]);
    return subproof(hashes, m - k, lo + k, hi, false).concat([mth(hashes, lo, lo + k)]);
  }

  function consistencyProof(hashes, first, second) {
    if (first === 0 || first > second) throw new Error('bad sizes');
    if (first === second) return [];
    return subproof(hashes, first, 0, second, true);
  }

  function isPow2(n) { return n > 0 && (n & (n - 1)) === 0; }

  function verifyConsistencyProof(first, second, firstRoot, secondRoot, proof) {
    if (first === second) return proof.length === 0 && eq(firstRoot, secondRoot);
    if (first === 0 || first > second || proof.length === 0 && !isPow2(first)) return false;
    var path = proof.slice();
    if (isPow2(first)) path.unshift(firstRoot);
    var fn = first - 1, sn = second - 1;
    if ((fn & 1) === 1) { while ((fn & 1) === 1) { fn >>= 1; sn >>= 1; } }
    var fr = path[0], sr = path[0];
    for (var i = 1; i < path.length; i++) {
      var c = path[i];
      if (sn === 0) return false;
      if ((fn & 1) === 1 || fn === sn) {
        fr = nodeHash(c, fr); sr = nodeHash(c, sr);
        if ((fn & 1) === 0) { while ((fn & 1) === 0 && fn !== 0) { fn >>= 1; sn >>= 1; } }
      } else {
        sr = nodeHash(sr, c);
      }
      fn >>= 1; sn >>= 1;
    }
    return eq(fr, firstRoot) && eq(sr, secondRoot) && sn === 0;
  }

  // ---------- Seal ledger ----------
  function pageKey(office, livro, folio) { return office + '|' + livro + '|' + folio; }

  function leafData(entry) {
    return [entry.day, entry.office, entry.livro, entry.folio, entry.pageHash].join('|');
  }

  function signHead(head, key) {
    return hex(hmacSha256(key, 'selo-tree-head|' + head.day + '|' + head.size + '|' + head.root));
  }

  function verifyHeadSignature(head, key) {
    return signHead(head, key) === head.signature;
  }

  function headsFor(entries, key) {
    var hashes = entries.map(function (e) { return leafHash(leafData(e)); });
    var heads = [], i;
    for (i = 0; i < entries.length; i++) {
      var last = i === entries.length - 1 || entries[i + 1].day !== entries[i].day;
      if (last) {
        var head = { day: entries[i].day, size: i + 1, root: hex(mth(hashes, 0, i + 1)) };
        head.signature = signHead(head, key);
        heads.push(head);
      }
    }
    return { hashes: hashes, heads: heads };
  }

  function buildLedger(data) {
    var entries = [];
    var batches = data.digitisation.slice().sort(function (a, b) { return a.day < b.day ? -1 : a.day > b.day ? 1 : 0; });
    batches.forEach(function (b) {
      for (var f = 1; f <= b.folios; f++) {
        entries.push({ day: b.day, office: b.office, livro: b.livro, folio: f, pageHash: hex(sha256(data.pageContent(b.office, b.livro, f))) });
      }
      if (data.forgedPage && data.forgedPage.day === b.day && b === lastOfDay(batches, b.day)) {
        var fp = data.forgedPage;
        entries.push({ day: fp.day, office: fp.office, livro: fp.livro, folio: fp.folio, pageHash: hex(sha256(fp.content)) });
      }
    });
    entries.forEach(function (e, i) { e.index = i; });
    var built = headsFor(entries, data.demoKey);
    return { entries: entries, hashes: built.hashes, heads: built.heads, key: data.demoKey };
  }

  function lastOfDay(batches, day) {
    var last = null;
    batches.forEach(function (b) { if (b.day === day) last = b; });
    return last;
  }

  function latestHead(ledger) { return ledger.heads[ledger.heads.length - 1]; }

  // Is this archive page the one that was sealed? content stands in for the page scan bytes.
  function verifyInclusion(ledger, page) {
    var pageHash = hex(sha256(page.content));
    var key = pageKey(page.office, page.livro, page.folio);
    var same = ledger.entries.filter(function (e) { return pageKey(e.office, e.livro, e.folio) === key; });
    var bookFirst = ledger.entries.filter(function (e) { return e.office === page.office && e.livro === page.livro; })[0];
    var match = same.filter(function (e) { return e.pageHash === pageHash; })[0] || null;
    var head = latestHead(ledger);
    var result = {
      pageHash: pageHash,
      bookDigitisedOn: bookFirst ? bookFirst.day : null,
      included: !!match,
      leafIndex: match ? match.index : null,
      sealedOn: match ? match.day : null,
      head: head,
      proof: [],
      proofValid: false,
      earlierSeal: null,
      verdict: 'unknown'
    };
    if (match) {
      var proof = inclusionPath(ledger.hashes, match.index, 0, head.size);
      result.proof = proof.map(hex);
      result.proofValid = verifyInclusionProof(ledger.hashes[match.index], match.index, head.size, proof, fromHex(head.root));
    }
    var earlier = same.filter(function (e) { return e.pageHash !== pageHash && (!match || e.index < match.index); })[0];
    if (earlier) result.earlierSeal = { day: earlier.day, pageHash: earlier.pageHash, leafIndex: earlier.index };
    if (match && !earlier) result.verdict = 'sealed';
    else if (earlier) result.verdict = 'replaced';
    return result;
  }

  // Check that the log only grew between two published heads.
  function verifyConsistency(ledger, oldHead, newHead, hashesOverride) {
    var hashes = hashesOverride || ledger.hashes;
    var proof = consistencyProof(hashes, oldHead.size, newHead.size);
    var ok = verifyConsistencyProof(oldHead.size, newHead.size, fromHex(oldHead.root), fromHex(newHead.root), proof);
    return { ok: ok, proof: proof.map(hex), oldSize: oldHead.size, newSize: newHead.size };
  }

  // An insider who also holds the signing key rewrites the 2019 seal of Livro 77 folio 33
  // to match the forged sheet. The new head is validly signed, so only an older head kept
  // by someone else exposes the rewrite.
  function rewriteDemo(ledger, data) {
    var fp = data.forgedPage;
    var key = pageKey(fp.office, fp.livro, fp.folio);
    var target = ledger.entries.filter(function (e) { return pageKey(e.office, e.livro, e.folio) === key; })[0];
    var forgedHash = hex(sha256(fp.content));
    var tampered = ledger.entries.map(function (e) {
      var c = {}; for (var k in e) c[k] = e[k];
      if (e.index === target.index) c.pageHash = forgedHash;
      return c;
    });
    var rebuilt = headsFor(tampered, ledger.key);
    var published = ledger.heads.filter(function (h) { return h.day === target.day; })[0];
    var latestPublished = latestHead(ledger);
    var attackerLatest = rebuilt.heads[rebuilt.heads.length - 1];
    var proof = consistencyProof(rebuilt.hashes, published.size, attackerLatest.size);
    var consistent = verifyConsistencyProof(published.size, attackerLatest.size, fromHex(published.root), fromHex(attackerLatest.root), proof);
    return {
      rewrittenLeaf: target.index,
      rewrittenDay: target.day,
      publishedHead: published,
      attackerHead: attackerLatest,
      attackerRootDiffers: attackerLatest.root !== latestPublished.root,
      consistencyOk: consistent,
      signatureOk: verifyHeadSignature(attackerLatest, ledger.key),
      explanation: consistent ? 'Rewrite went unnoticed.' :
        'The rewritten log does not extend the tree head published on ' + published.day + '. Anyone who kept that head can prove the past was changed, even though the new signature is valid.'
    };
  }

  // ---------- Watch: match public mutation notices to owners ----------
  function norm(s) { return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim(); }
  function normSurvey(s) { return String(s || '').replace(/\s+/g, '').replace(/^0+/, ''); }

  function matchNotices(notices, watchlist) {
    var alerts = [];
    notices.forEach(function (n) {
      watchlist.forEach(function (owner) {
        owner.parcels.forEach(function (p) {
          var by = null;
          if (p.ulpin && n.ulpin) { if (p.ulpin === n.ulpin) by = 'ULPIN'; }
          else if (norm(p.taluka) === norm(n.taluka) && norm(p.village) === norm(n.village) && normSurvey(p.survey) === normSurvey(n.survey)) by = 'village and survey number';
          if (!by) return;
          var ownerIsParty = norm(n.applicant).indexOf(norm(owner.name)) !== -1;
          alerts.push({
            ownerId: owner.id, owner: owner.name, livesIn: owner.livesIn, parcel: p, notice: n, matchedBy: by,
            ownerIsApplicant: ownerIsParty,
            message: 'Selo alert for ' + owner.name + ': a ' + n.nature.toLowerCase() + ' mutation (' + n.mutationNo + ') was filed on your land ' +
              p.name + ', survey ' + n.survey + ', ' + n.village + ', ' + n.taluka + '. Applicant: ' + n.applicant +
              '. Objections can be raised at the hearing on ' + n.hearingOn + ' before the ' + n.office + '. Reply HOLD and Selo drafts your objection.'
          });
        });
      });
    });
    return alerts;
  }

  // Alert text in the owner's language. Konkani and Marathi are drafts for a native speaker to check.
  // Person and firm names stay in Latin script, as they appear on the notice.
  var PLACES = {
    'Benaulim': { gom: 'बाणावली', mr: 'बाणावली' }, 'Salcete': { gom: 'सासश्टी', mr: 'सासष्टी' },
    'Margao': { gom: 'मडगांव', mr: 'मडगाव' }, 'Bardez': { gom: 'बार्देस', mr: 'बार्देश' },
    'Mapusa': { gom: 'म्हापशें', mr: 'म्हापसा' }, 'Assagao': { gom: 'आसगांव', mr: 'आसगाव' },
    'Colva': { gom: 'कोलवा', mr: 'कोलवा' }, 'Tiswadi': { gom: 'तिसवाडी', mr: 'तिसवाडी' },
    'Panaji': { gom: 'पणजी', mr: 'पणजी' }, 'Taleigao': { gom: 'ताळगांव', mr: 'ताळगाव' }
  };
  var NATURES = {
    'Sale': { gom: 'विक्री', mr: 'विक्री' }, 'Inheritance': { gom: 'वारसो', mr: 'वारसा' },
    'Partition': { gom: 'वांटणी', mr: 'वाटणी' }
  };
  var ALERT_LANGS = [
    { code: 'en', label: 'English' }, { code: 'gom', label: 'कोंकणी' }, { code: 'mr', label: 'मराठी' }
  ];
  function place(name, lang) { return (PLACES[name] && PLACES[name][lang]) || name; }

  function alertMessage(a, lang) {
    var n = a.notice, p = a.parcel;
    if (!lang || lang === 'en') return a.message;
    var city = (String(n.office).split(',')[1] || '').trim();
    var nature = (NATURES[n.nature] && NATURES[n.nature][lang]) || n.nature;
    var where = p.name + ', ' + (lang === 'mr' ? 'सर्व्हे क्र. ' : 'सर्वे क्र. ') + n.survey + ', ' + place(n.village, lang) + ', ' + place(n.taluka, lang);
    if (lang === 'mr') {
      return 'सेलो सूचना (' + a.owner + '): तुमच्या जमिनीवर (' + where + ') फेरफार अर्ज ' + n.mutationNo + ' दाखल झाला आहे. प्रकार: ' + nature +
        '. अर्जदार: ' + n.applicant + '. ' + n.hearingOn + ' रोजी मामलेदार, ' + place(n.taluka, lang) + ' (' + place(city, lang) + ') यांच्यासमोर होणाऱ्या सुनावणीत तुम्ही हरकत घेऊ शकता. HOLD असे उत्तर दिल्यास सेलो तुमची हरकत तयार करेल.';
    }
    if (lang === 'gom') {
      return 'सेलो सुचोवणी (' + a.owner + '): तुमच्या जमनीचेर (' + where + ') फेरफाराचो अर्ज ' + n.mutationNo + ' दाखल जाला. प्रकार: ' + nature +
        '. अर्जदार: ' + n.applicant + '. ' + n.hearingOn + ' तारखेर ' + place(n.taluka, lang) + ' मामलेदार (' + place(city, lang) + ') हांचे मुखार जावपी सुनावणेंत तुमी हरकत घेवंक शकतात. HOLD अशी जाप दिल्यार सेलो तुमची हरकत तयार करतलो.';
    }
    return a.message;
  }

  // ---------- Verify: deed forensics ----------
  // Every period rule carries its date, a source that was opened, how sure we are and what could
  // legitimately explain a match. A finding means "does not fit its date", never "forged".
  var RULES = {
    escudoFrom: '1959-01-01',
    escudoWithdrawn: '1962-05-15',
    rupeeReturned: '1961-12-29',
    novaGoaRenamed: '1947-05-22',
    liberation: '1961-12-20',
    decree42565: '1959-10-08',
    registrationAct: '1965-11-01',
    landRevenueCodePublished: '1969-09-04',
    landRevenueFormsFrom: '1971-03-01',
    pinCode: '1972-08-15',
    ulpin: '2020-10-01',
    republic: '1910-10-05'
  };

  var LRC = 'https://cdnbbsr.s3waas.gov.in/s371e09b16e21f7b6919bbfc43f6a5b2f0/uploads/2022/08/2022082326.pdf';
  var SOURCES = {
    index: { confidence: 'high', exceptions: 'An indexing mistake in the book itself. Compare the full index page.' },
    ledger: { confidence: 'high', exceptions: 'A documented re-scan or repair of the page. Sealing cannot show a swap made before the first scan.' },
    civil: { confidence: 'medium', exceptions: 'A namesake. Compare parents, spouse and address before relying on this.' },
    rupias: { date: RULES.escudoFrom, source: 'https://en.wikipedia.org/wiki/Portuguese_Indian_escudo', confidence: 'medium', exceptions: 'Deeds may recite older debts, rents or prices in rupias, and no cut-off date for the rupia was found. The Indian rupee was legal tender from 29 December 1961.' },
    escudos: { date: RULES.escudoFrom, source: 'https://en.wikipedia.org/wiki/Portuguese_Indian_escudo', confidence: 'medium', exceptions: 'Sums owed or paid in metropolitan Portugal, or later deeds that recite an older price.' },
    panaji: { source: 'https://pt.wikipedia.org/wiki/Pangim', confidence: 'medium', exceptions: 'Later notes, stamps or translations. The order that made the name official was not found.' },
    novaGoa: { date: RULES.novaGoaRenamed, source: 'https://goatourism.gov.in/wp-content/uploads/2019/09/Goapuri-Goa-Velha.pdf', confidence: 'low', exceptions: 'Habit. Sources disagree on when the name ended, and the 1947 order was not found.' },
    forms: { date: RULES.landRevenueCodePublished, source: LRC, confidence: 'high', exceptions: 'A later annex or stamp added to an older deed.' },
    formsEarly: { date: RULES.landRevenueFormsFrom, source: LRC, confidence: 'medium', exceptions: 'The Code was already published, so someone may have used its form numbers early.' },
    pin: { date: RULES.pinCode, source: 'https://en.wikipedia.org/wiki/Postal_Index_Number', confidence: 'high', exceptions: 'A later cover note or stamp.' },
    ulpin: { date: RULES.ulpin, source: 'https://en.wikipedia.org/wiki/Unique_Land_Parcel_Identification_Number', confidence: 'high', exceptions: 'A later annex.' },
    registration: { date: RULES.registrationAct, source: 'https://www.casemine.com/judgement/in/56e669b5607dba6b534351ba', confidence: 'medium', exceptions: 'A power of attorney or deed registered in Bombay or elsewhere in India, or later re-registration.' },
    decree: { date: RULES.decree42565, source: 'https://www.casemine.com/judgement/in/56e669b5607dba6b534351ba', confidence: 'high', exceptions: 'None known for a deed dated before the decree.' },
    indianState: { date: RULES.liberation, source: 'https://api.sci.gov.in/supremecourt/2008/32704/32704_2008_13_1501_16758_Judgement_13-Sep-2019.pdf', confidence: 'high', exceptions: 'A later endorsement.' },
    mamlatdar: { date: '1966-11-21', source: 'https://www.latestlaws.com/wp-content/uploads/2015/07/Goa-Daman-and-Diu-Mamlatdars-Court-Act-1966.pdf', confidence: 'low', exceptions: 'The office or word may be older than the 1966 Act.' },
    monarchy: { date: RULES.republic, source: 'https://en.wikipedia.org/wiki/5_October_1910_revolution', confidence: 'medium', exceptions: 'Recitals of older deeds, old stationery, or news arriving late.' },
    translation: { confidence: 'high', exceptions: 'A typing slip in the translation. The original governs.' }
  };

  function locate(doc, text, phrase) {
    var i = text.indexOf(phrase);
    return { doc: doc, quote: phrase, start: i, end: i === -1 ? -1 : i + phrase.length };
  }

  // Find a name in a text whatever accents either side uses, and return it as the text spells it.
  function plain(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function locateName(doc, text, name) {
    var map = [], flat = '';
    for (var i = 0; i < text.length; i++) { var p = plain(text[i]); for (var j = 0; j < p.length; j++) { flat += p[j]; map.push(i); } }
    var target = plain(name), at = flat.indexOf(target);
    if (at === -1) return { doc: doc, quote: name, start: -1, end: -1 };
    var start = map[at], end = map[at + target.length - 1] + 1;
    return { doc: doc, quote: text.slice(start, end), start: start, end: end };
  }

  function finding(id, check, severity, title, explanation, evidence, basis) {
    return { id: id, check: check, severity: severity, title: title, explanation: explanation, evidence: evidence, basis: SOURCES[basis || id] || null };
  }

  function sameName(a, b) { return plain(a).replace(/\s+/g, ' ').trim() === plain(b).replace(/\s+/g, ' ').trim(); }

  // A six-digit number is only a PIN code when it follows a place in Goa and is not a quantity.
  var PIN = /\b(?:PIN(?:\s+code)?|Goa|Pangim|Panaji|Marg[ãa]o|Mapu[çs][áa]|Vasco(?:\s+da\s+Gama)?|Pond[áa]|Salcete|Bardez|Ilhas|Tiswadi|Benaulim|Colv[áa])[\s,.:–-]{1,3}403\s?\d{3}\b(?!\s*(?:m\b|m²|metros|rupias|escudos|r[ée]is))/i;

  // Words that did not exist yet on the deed's own date. Checked in the Portuguese original only.
  var TOO_EARLY = [
    { id: 'pin', check: 'postal codes', severity: 'high', before: RULES.pinCode, re: PIN, title: 'Uses a PIN code before PIN codes existed', why: 'PIN codes began on 15 August 1972.' },
    { id: 'ulpin', check: 'parcel numbers', severity: 'high', before: RULES.ulpin, re: /\bULPIN\b/, title: 'Cites a ULPIN before ULPINs existed', why: 'The Unique Land Parcel Identification Number was announced in October 2020.' },
    { id: 'registration', check: 'laws and offices', severity: 'medium', before: RULES.registrationAct, re: /Sub-?Registrar|Sub-?Registador|Indian Registration Act/i, title: 'Names Indian registration before it applied in Goa', why: 'The Registration Act came into force in Goa on 1 November 1965, although it already applied in Bombay and the rest of India.' },
    { id: 'decree', check: 'laws and offices', severity: 'high', before: RULES.decree42565, re: /Decreto(?:-Lei)?\s+n\.?\s?[ºo°]\s?42[.\s]?565/i, title: 'Cites Decree 42565 before it was issued', why: 'The land registration decree is dated 8 October 1959.' },
    { id: 'indianState', check: 'laws and offices', severity: 'high', before: RULES.liberation, re: /Government of Goa, Daman|Governo de Goa, Dam[ãa]o e Diu|Territ[óo]rio da Uni[ãa]o de Goa/i, title: 'Names the Indian administration before it existed', why: 'Portuguese rule in Goa ended in December 1961.' },
    { id: 'mamlatdar', check: 'laws and offices', severity: 'low', before: '1961-12-20', re: /\bMamlatdar\b/i, title: 'Names a Mamlatdar in a Portuguese-era original', why: 'Portuguese deeds normally name the administrador do concelho. The Mamlatdar\'s Court Act dates from 1966.' }
  ];

  function anachronisms(deed) {
    var out = [];
    var d = deed.date, o = deed.original, t = deed.translation, year = d.slice(0, 4);
    var rupia = /\brupias\b/i.exec(o), escudo = /\bescudos\b/i.exec(o);
    if (rupia && d >= RULES.escudoFrom && d < RULES.rupeeReturned) {
      out.push(finding('currency', 'currency', 'medium', 'Priced in rupias after the escudo took over',
        'The deed is dated ' + d + ' but states money in rupias. Portuguese India counted in escudos from 1 January 1959.',
        [locate('original', o, rupia[0])], 'rupias'));
    }
    // A sum paid in Portugal could be in escudos at any date, but the price of the land itself is worth a look.
    var before = escudo ? o.slice(Math.max(0, escudo.index - 90), escudo.index) : '', near = escudo ? before + o.slice(escudo.index, escudo.index + 60) : '';
    var isPrice = /pre[çc]o\s+de\s(?:(?!\.\s|;|rupias).)*$/i.test(before);
    var abroad = /\b(?:metr[óo]pole|continental|Lisboa|Porto|Coimbra|Braga)\b/i.test(near) && !isPrice;
    if (escudo && !abroad && (d < RULES.escudoFrom || d >= RULES.escudoWithdrawn)) {
      out.push(finding('currency', 'currency', 'medium', 'Escudos outside the years Goa used them',
        'The deed is dated ' + d + ' but states money in escudos. Goa counted in escudos from 1959, and they were withdrawn in May 1962.',
        [locate('original', o, escudo[0])], 'escudos'));
    }
    var panaji = /\bPanaji\b/i.exec(o), novaGoa = /\bNova\s+Goa\b/i.exec(o);
    if (d < RULES.liberation && panaji) {
      out.push(finding('place', 'place names', 'medium', 'Capital named Panaji in a Portuguese-era original',
        'Portuguese documents called the city Pangim, or Nova Goa in earlier decades. "Panaji" came into official use later.',
        [locate('original', o, panaji[0])], 'panaji'));
    }
    if (d >= RULES.novaGoaRenamed && novaGoa) {
      out.push(finding('place', 'place names', 'low', 'Nova Goa named after 1947',
        'Two sources say the capital stopped being called Nova Goa in May 1947; others give a later date.',
        [locate('original', o, novaGoa[0])], 'novaGoa'));
    }
    var form = /\bFormul[áa]rios?\s+[I1l]\s+e\s+(?:Formul[áa]rio\s+)?X[I1l]V\b/i.exec(o);
    if (form && d < RULES.landRevenueFormsFrom) {
      var ev = [locate('original', o, form[0])];
      if (t.indexOf('Forms I and XIV') !== -1) ev.push(locate('translation', t, 'Forms I and XIV'));
      var published = d >= RULES.landRevenueCodePublished;
      out.push(finding('forms', 'land code forms', published ? 'medium' : 'high', published ? 'Cites Forms I and XIV before they were in use' : 'Cites Forms I and XIV before they existed',
        'These forms belong to the Goa land revenue code, published on 4 September 1969, whose main sections took effect on 1 March 1971. The deed is dated ' + d + '.', ev, published ? 'formsEarly' : 'forms'));
    }
    var crown = /Reino de Portugal|Sua Majestade (?:El-Rei|o Rei)/i.exec(o);
    if (crown && d > RULES.republic) {
      out.push(finding('monarchy', 'laws and offices', 'medium', 'Names the monarchy after the Republic',
        'Portugal became a republic on 5 October 1910, but this ' + year + ' deed refers to the crown.', [locate('original', o, crown[0])]));
    }
    TOO_EARLY.forEach(function (r) {
      var m = d < r.before ? r.re.exec(o) : null;
      if (m) out.push(finding(r.id, r.check, r.severity, r.title, r.why + ' The deed is dated ' + d + '.', [locate('original', o, m[0])]));
    });
    return out;
  }

  function parseArea(s, locale) {
    var num = /[\d.,]+/.exec(s);
    if (!num) return null;
    var raw = num[0];
    raw = locale === 'pt' ? raw.replace(/\./g, '').replace(',', '.') : raw.replace(/,/g, '');
    return parseFloat(raw);
  }

  function translationChecks(deed) {
    var out = [];
    var a1 = parseArea(deed.areaOriginal, 'pt'), a2 = parseArea(deed.areaTranslation, 'en');
    if (a1 !== null && a2 !== null && a1 !== a2) {
      out.push(finding('translation-area', 'original vs translation', 'medium', 'Translation changes the area',
        'The Portuguese original says ' + a1.toLocaleString('en-IN') + ' square metres; the certified translation says ' + a2.toLocaleString('en-IN') + ' square metres. A translation that enlarges the plot tenfold widens what the mutation would hand over.',
        [locate('original', deed.original, deed.areaOriginal), locate('translation', deed.translation, deed.areaTranslation)], 'translation'));
    }
    if (normSurvey(deed.surveyOriginal) !== normSurvey(deed.surveyTranslation)) {
      out.push(finding('translation-survey', 'original vs translation', 'medium', 'Translation gives a different survey number',
        'The original names survey ' + deed.surveyOriginal + '; the translation says ' + deed.surveyTranslation + '. This may be a typing slip, but the mutation must follow the original.',
        [locate('original', deed.original, deed.surveyOriginal), locate('translation', deed.translation, deed.surveyTranslation)], 'translation'));
    }
    return out;
  }

  function context(data, ledger) {
    return {
      archiveIndex: data.archiveIndex,
      civilDeaths: data.civilDeaths,
      ledger: ledger || buildLedger(data),
      archivePage: function (office, livro, folio) {
        var fp = data.forgedPage;
        if (fp && fp.office === office && fp.livro === livro && fp.folio === folio) return fp.content;
        return data.pageContent(office, livro, folio);
      }
    };
  }

  var WEIGHT = { high: 40, medium: 15, low: 5 };

  function indexMismatch(deed, idx, cite) {
    return finding('index', 'archive index', 'high', 'Book index lists a different deed at this folio',
      'The index of Livro ' + deed.livro + ', folha ' + deed.folio + ' records an ' + idx.kind + ' between ' + idx.parties.join(' and ') + ' dated ' + idx.date +
      ', not a deed ' + (deed.signers.length ? 'between ' + deed.signers.join(' and ') : 'like this one') + (deed.date ? ' dated ' + deed.date : '') + '.',
      [cite, { doc: 'index', quote: idx.kind + ': ' + idx.parties.join(' / ') + ', ' + idx.date, start: -1, end: -1 }]);
  }

  function sealReplaced(deed, inc, cite) {
    return finding('ledger', 'seal ledger', 'high', 'Page first appears in ' + inc.sealedOn.slice(0, 4) + ', ' + (parseInt(inc.sealedOn, 10) - parseInt(inc.bookDigitisedOn, 10)) + ' years after its book was sealed',
      'Livro ' + deed.livro + ' was digitised and sealed on ' + inc.bookDigitisedOn + '. The page now in the archive matches only a seal made on ' + inc.sealedOn +
      '; the ' + inc.earlierSeal.day + ' seal of this folio has a different fingerprint, so the page image changed after it was sealed.',
      [cite, { doc: 'ledger', quote: 'sealed ' + inc.earlierSeal.day + ': ' + inc.earlierSeal.pageHash.slice(0, 16) + '…  now: ' + inc.pageHash.slice(0, 16) + '…', start: -1, end: -1 }]);
  }

  function civilFinding(name, date, ctx, where) {
    var death = ctx.civilDeaths.filter(function (r) { return sameName(r.name, name); })[0];
    if (!death || death.died >= date) return null;
    var years = parseInt(date.slice(0, 4), 10) - parseInt(death.died.slice(0, 4), 10);
    return finding('civil', 'civil death records', 'medium', name + ' signed ' + years + ' years after a recorded death in that name',
      death.record + ' records the death of ' + death.name + ' at ' + death.place + ' on ' + death.died + '. The deed has someone of that name appearing before the notary on ' + date + '.',
      [where, { doc: 'civil', quote: death.record + ', died ' + death.died, start: -1, end: -1 }]);
  }

  function sum(findings) {
    var has = function (sev) { return findings.some(function (f) { return f.severity === sev; }); };
    return {
      risk: Math.min(100, findings.reduce(function (n, f) { return n + WEIGHT[f.severity]; }, 0)),
      verdict: has('high') ? 'Hold' : has('medium') ? 'Review' : 'Proceed'
    };
  }

  function checkDeed(input, ctx) {
    var findings = [], deed = {};
    Object.keys(input).forEach(function (k) { deed[k] = typeof input[k] === 'string' ? input[k].normalize('NFC') : input[k]; });
    var o = deed.original;
    var cite = 'Livro ' + deed.livro + ', folha ' + deed.folio;

    // 1. Deed against the archive book's own index
    var idx = ctx.archiveIndex[pageKey(deed.office, deed.livro, deed.folio)];
    if (!idx) {
      findings.push(finding('index', 'archive index', 'high', 'Folio not in the book index',
        'The index of ' + cite + ' has no entry for this folio.', [locate('original', o, cite)]));
    } else {
      var partiesMatch = deed.signers.every(function (s) { return idx.parties.some(function (p) { return sameName(p, s); }); });
      if (!partiesMatch || idx.date !== deed.date) {
        findings.push(indexMismatch(deed, idx, locate('original', o, cite)));
      }
    }

    // 2. The page against the seal ledger
    var inc = verifyInclusion(ctx.ledger, { office: deed.office, livro: deed.livro, folio: deed.folio, content: ctx.archivePage(deed.office, deed.livro, deed.folio) });
    if (inc.verdict === 'replaced') {
      findings.push(sealReplaced(deed, inc, locate('original', o, cite)));
    } else if (inc.verdict === 'unknown') {
      findings.push(finding('ledger', 'seal ledger', 'medium', 'Page was never sealed',
        'No seal exists for this page, so it cannot be shown to predate the dispute.', [locate('original', o, cite)]));
    }

    // 3. Signers against civil death records
    deed.signers.forEach(function (s) {
      var f = civilFinding(s, deed.date, ctx, locateName('original', o, s));
      if (f) findings.push(f);
    });

    // 4 and 5. Currency, place names and land code forms; then the translation
    findings = findings.concat(anachronisms(deed), translationChecks(deed));

    var s = sum(findings);
    return { deedId: deed.id, findings: findings, risk: s.risk, verdict: s.verdict, inclusion: inc };
  }

  // ---------- Verify a scan ----------
  // `read` is what OCR returned: the text, the place of every word and the fields, each marked sure or not.
  // Words must be clear, and a second reading must show the same problem, before it counts as a finding.
  // Whatever fails that is listed as unread. It never becomes a finding, and never a clean result.
  var CLEAR = 50;

  // OCR can drop or swap a letter in a long name, so near spellings count as the same person.
  function nearName(a, b) {
    a = plain(a); b = plain(b);
    var row = [], i, j;
    for (j = 0; j <= b.length; j++) row[j] = j;
    for (i = 1; i <= a.length; i++) {
      var prev = row[0]; row[0] = i;
      for (j = 1; j <= b.length; j++) { var up = row[j]; row[j] = Math.min(up + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = up; }
    }
    return row[b.length] <= Math.max(1, Math.floor(b.length / 8));
  }

  // `confirmed` holds values a person checked against the scan, such as { date: '1960-03-14' }.
  function checkScan(read, ctx, confirmed) {
    confirmed = confirmed || {};
    var findings = [], unread = [], skipped = [];
    function val(k) { return confirmed[k] !== undefined ? confirmed[k] : read[k] && read[k].sure ? read[k].value : null; }
    function mark(start, end) {
      var words = read.spans.filter(function (w) { return w.start < end && w.end > start; });
      return { doc: 'scan', quote: read.text.slice(start, end), start: start, end: end, boxes: words.map(function (w) { return w.box; }), clear: words.length > 0 && words.every(function (w) { return w.confidence >= CLEAR; }) };
    }
    var date = val('date'), office = val('office'), livro = val('livro'), folio = val('folio');
    var people = read.people.filter(function (p) { return p.sure; });

    // The archive's index and seals, only for a book this demo holds
    var keys = office && livro ? Object.keys(ctx.archiveIndex).filter(function (k) { var p = k.split('|'); return plain(p[0]) === plain(office) && +p[1] === livro; }) : [];
    var key = keys.filter(function (k) { return +k.split('|')[2] === folio; })[0];
    if (!office || !livro || !folio) skipped.push({ check: 'Archive index and seal ledger', why: 'the office, book or folio was not read clearly' });
    else if (!key) skipped.push({ check: 'Archive index and seal ledger', why: 'the demo archive does not hold this page' });
    else {
      var idx = ctx.archiveIndex[key], deed = { office: key.split('|')[0], livro: livro, folio: folio, date: date, signers: people.map(function (p) { return p.value; }) };
      var cite = mark((read.livro || read.folio || { start: 0 }).start, (read.folio || read.livro || { end: 0 }).end);
      var known = people.some(function (p) { return idx.parties.some(function (q) { return nearName(p.value, q); }); });
      if (date && idx.date !== date || people.length >= 2 && !known) findings.push(indexMismatch(deed, idx, cite));
      else if (!date && people.length < 2) skipped.push({ check: 'Archive index', why: 'neither the date nor the names were read clearly' });
      var inc = verifyInclusion(ctx.ledger, { office: deed.office, livro: livro, folio: folio, content: ctx.archivePage(deed.office, livro, folio) });
      if (inc.verdict === 'replaced') findings.push(sealReplaced(deed, inc, cite));
    }

    if (!date) skipped.push({ check: 'Period words and death records', why: 'the date was not read clearly' });
    else {
      people.forEach(function (p) { var f = civilFinding(p.value, date, ctx, mark(p.start, p.end)); if (f) findings.push(f); });
      var again = {};
      read.others.forEach(function (t) { anachronisms({ date: date, original: t, translation: '' }).forEach(function (f) { (again[f.id] = again[f.id] || []).push(f); }); });
      var seen = anachronisms({ date: date, original: read.text, translation: '' });
      seen.forEach(function (f) {
        f.evidence = f.evidence.map(function (e) { return mark(e.start, e.end); });
        if (f.evidence[0].clear && again[f.id]) findings.push(f); else unread.push({ title: f.title, evidence: f.evidence });
      });
      // Two other readings agree on a problem the clearest one missed: say so, but do not count it.
      Object.keys(again).forEach(function (id) {
        if (again[id].length >= 2 && !seen.some(function (g) { return g.id === id; })) unread.push({ title: again[id][0].title, evidence: [] });
      });
    }
    var s = sum(findings);
    return { findings: findings, unread: unread, skipped: skipped, risk: s.risk, verdict: findings.length ? s.verdict : !date || unread.length ? 'Unread' : 'Proceed' };
  }

  // ---------- Desk ----------
  function deskQueue(data, ctx) {
    ctx = ctx || context(data);
    return data.cases.map(function (c) {
      var notice = data.notices.filter(function (n) { return n.mutationNo === c.mutationNo; })[0];
      var result = checkDeed(data.deeds[c.deedId], ctx);
      return { mutationNo: c.mutationNo, notice: notice, deedId: c.deedId, owner: c.owner, risk: result.risk, verdict: result.verdict, result: result, status: 'Pending' };
    }).sort(function (a, b) { return b.risk - a.risk || (a.mutationNo < b.mutationNo ? -1 : 1); });
  }

  // Holding takes one officer. Releasing a held mutation takes a second, different officer.
  function createDesk(queue, now) {
    var clock = now || function () { return new Date().toISOString(); };
    var items = {}, log = [];
    queue.forEach(function (q) { items[q.mutationNo] = { status: 'Pending', heldBy: null, releaseRequestedBy: null }; });
    function get(no) { if (!items[no]) throw new Error('Unknown mutation ' + no); return items[no]; }
    return {
      state: function (no) { return get(no); },
      log: log,
      hold: function (no, officer, reason) {
        var it = get(no);
        it.status = 'Held'; it.heldBy = officer; it.releaseRequestedBy = null;
        log.push({ at: clock(), mutationNo: no, action: 'hold', officer: officer, reason: reason || '' });
        return it;
      },
      requestRelease: function (no, officer, reason) {
        var it = get(no);
        if (it.status !== 'Held') throw new Error('Only a held mutation can be released');
        it.status = 'Release requested'; it.releaseRequestedBy = officer;
        log.push({ at: clock(), mutationNo: no, action: 'request-release', officer: officer, reason: reason || '' });
        return it;
      },
      approveRelease: function (no, officer) {
        var it = get(no);
        if (it.status !== 'Release requested') throw new Error('No release has been requested');
        if (officer === it.releaseRequestedBy) throw new Error('A second officer must approve the release');
        it.status = 'Released'; it.releasedBy = [it.releaseRequestedBy, officer];
        log.push({ at: clock(), mutationNo: no, action: 'approve-release', officer: officer });
        return it;
      }
    };
  }

  // ---------- Objection drafting ----------
  function draftObjection(owner, notice, result, opts) {
    opts = opts || {};
    var now = new Date(), two = function (n) { return (n < 10 ? '0' : '') + n; };
    var date = opts.date || now.getFullYear() + '-' + two(now.getMonth() + 1) + '-' + two(now.getDate());
    var reasons = result.findings.filter(function (f) { return f.severity !== 'low'; });
    var parcel = owner.parcels.filter(function (p) { return p.survey === notice.survey; })[0] || owner.parcels[0];
    var lines = [];
    lines.push('To,');
    lines.push('The ' + notice.office);
    lines.push('');
    lines.push('Subject: Objection to mutation ' + notice.mutationNo + ', survey ' + notice.survey + ', village ' + notice.village + ', taluka ' + notice.taluka);
    lines.push('');
    lines.push('Respected Sir or Madam,');
    lines.push('');
    lines.push('I, ' + owner.name + ', am the owner of the property known as ' + parcel.name + ', survey ' + parcel.survey + ', ' + parcel.village +
      (parcel.ulpin ? ' (ULPIN ' + parcel.ulpin + ')' : '') + '. I live in ' + owner.livesIn + '. I object to mutation ' + notice.mutationNo +
      ' applied for by ' + notice.applicant + ', listed for hearing on ' + notice.hearingOn + ', for these reasons:');
    lines.push('');
    reasons.forEach(function (f, i) {
      var quote = f.evidence.map(function (e) { return '"' + e.quote + '" (' + e.doc + ')'; }).join('; ');
      lines.push((i + 1) + '. ' + f.title + '. ' + f.explanation + ' Evidence: ' + quote + '.');
    });
    lines.push('');
    lines.push('Each point shows where the deed does not fit its date, its translation or the archive. Some may have an innocent explanation, so I ask your office to compare the original.');
    lines.push('');
    lines.push('I request that the mutation be kept on hold, that the supporting deed (' + result.deedId.replace('DEED-', '') + ') be sent for forensic examination of its ink and paper, and that I be heard before any order is passed.');
    lines.push('');
    lines.push('Place: ' + (opts.place || '__________'));
    lines.push('Date: ' + date);
    lines.push('');
    lines.push('Signature: __________________');
    lines.push(owner.name);
    return { to: notice.office, subject: 'Objection to mutation ' + notice.mutationNo, body: lines.join('\n'), findings: reasons.length };
  }

  var Selo = {
    sha256: function (s) { return hex(sha256(s)); },
    hmac: function (k, m) { return hex(hmacSha256(k, m)); },
    leafHash: function (d) { return hex(leafHash(d)); },
    merkleRoot: function (datas) { var h = datas.map(function (d) { return leafHash(d); }); return hex(mth(h, 0, h.length)); },
    inclusionProof: function (datas, i) { var h = datas.map(function (d) { return leafHash(d); }); return inclusionPath(h, i, 0, h.length).map(hex); },
    verifyInclusionProof: function (data, i, size, proofHex, rootHex) { return verifyInclusionProof(leafHash(data), i, size, proofHex.map(fromHex), fromHex(rootHex)); },
    consistencyProof: function (datas, m, n) { var h = datas.map(function (d) { return leafHash(d); }); return consistencyProof(h, m, n).map(hex); },
    verifyConsistencyProof: function (m, n, r1, r2, proofHex) { return verifyConsistencyProof(m, n, fromHex(r1), fromHex(r2), proofHex.map(fromHex)); },
    RULES: RULES, SOURCES: SOURCES,
    anachronisms: anachronisms,
    matchNotices: matchNotices, alertMessage: alertMessage, alertLangs: ALERT_LANGS,
    context: context,
    checkDeed: checkDeed,
    checkScan: checkScan,
    deskQueue: deskQueue,
    createDesk: createDesk,
    buildLedger: buildLedger,
    latestHead: latestHead,
    verifyHeadSignature: verifyHeadSignature,
    verifyInclusion: verifyInclusion,
    verifyConsistency: verifyConsistency,
    rewriteDemo: rewriteDemo,
    draftObjection: draftObjection
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = Selo;
  else root.Selo = Selo;
})(typeof self !== 'undefined' ? self : this);
