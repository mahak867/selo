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
    pinLike: { date: RULES.pinCode, source: 'https://en.wikipedia.org/wiki/Postal_Index_Number', confidence: 'medium', exceptions: 'Another six-digit number, such as a register entry or a measure.' },
    ulpin: { date: RULES.ulpin, source: 'https://en.wikipedia.org/wiki/Unique_Land_Parcel_Identification_Number', confidence: 'high', exceptions: 'A later annex.' },
    registration: { date: RULES.registrationAct, source: 'https://www.casemine.com/judgement/in/56e669b5607dba6b534351ba', confidence: 'medium', exceptions: 'A power of attorney or deed registered in Bombay or elsewhere in India, or later re-registration.' },
    decree: { date: RULES.decree42565, source: 'https://www.casemine.com/judgement/in/56e669b5607dba6b534351ba', confidence: 'high', exceptions: 'None known for a deed dated before the decree.' },
    indianState: { date: RULES.liberation, source: 'https://api.sci.gov.in/supremecourt/2008/32704/32704_2008_13_1501_16758_Judgement_13-Sep-2019.pdf', confidence: 'high', exceptions: 'A later endorsement.' },
    indianStateLike: { date: RULES.liberation, source: 'https://api.sci.gov.in/supremecourt/2008/32704/32704_2008_13_1501_16758_Judgement_13-Sep-2019.pdf', confidence: 'medium', exceptions: 'A loose way of naming the three Portuguese territories together.' },
    mamlatdar: { date: '1966-11-21', source: 'https://www.latestlaws.com/wp-content/uploads/2015/07/Goa-Daman-and-Diu-Mamlatdars-Court-Act-1966.pdf', confidence: 'low', exceptions: 'The office or word may be older than the 1966 Act.' },
    monarchy: { date: RULES.republic, source: 'https://en.wikipedia.org/wiki/5_October_1910_revolution', confidence: 'medium', exceptions: 'Recitals of older deeds, old stationery, or news arriving late.' },
    calendar: { confidence: 'medium', exceptions: 'A slip by the clerk, or a date read wrongly.' },
    later: { confidence: 'medium', exceptions: 'A later note, stamp or copy, or a number that is not a year.' },
    spelling: { date: '2009-01-01', source: 'https://en.wikipedia.org/wiki/Reforms_of_Portuguese_orthography', confidence: 'medium', exceptions: 'Brazil dropped these letters earlier, and typists make mistakes.' },
    translation: { confidence: 'high', exceptions: 'A typing slip in the translation. The original governs.' }
  };

  // Rules match one plain copy of a text: no accents or capitals, single spaces, straight quotes.
  // Each plain character remembers where it came from, so a quote is always cut from the text as written.
  function flatten(text) {
    var flat = '', from = [], to = [], gap = true;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      var code = text.charCodeAt(i);
      if (code > 32 && code < 127 && code !== 96) { flat += code > 64 && code < 91 ? String.fromCharCode(code + 32) : c; from.push(i); to.push(i + 1); gap = false; continue; }
      if (/[\u0300-\u036f]/.test(c)) { if (to.length) to[to.length - 1] = i + 1; continue; }
      if (/\s/.test(c)) { if (!gap) { flat += ' '; from.push(i); to.push(i + 1); gap = true; } continue; }
      var p = c === '°' ? 'o' : /[’‘´`]/.test(c) ? "'" : /[–—‑]/.test(c) ? '-' : c.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      for (var j = 0; j < p.length; j++) { flat += p[j]; from.push(i); to.push(i + 1); gap = false; }
    }
    return { text: text, flat: flat, from: from, to: to };
  }

  function plain(s) { return flatten(String(s)).flat.trim(); }
  function evidence(doc, f, start, end) {
    var a = f.from[start], b = f.to[end - 1];
    return { doc: doc, quote: f.text.slice(a, b), start: a, end: b };
  }
  // Point at a phrase wherever it is, whatever accents, capitals or line breaks either side uses.
  function locate(doc, text, phrase) {
    var f = flatten(text), target = plain(phrase), at = f.flat.indexOf(target);
    return at === -1 ? { doc: doc, quote: phrase, start: -1, end: -1 } : evidence(doc, f, at, at + target.length);
  }

  // Only a check we are highly confident in may hold a deed. This is the one place that decides it.
  function finding(id, check, severity, title, explanation, ev, basis) {
    var b = SOURCES[basis || id] || null;
    if (severity === 'high' && !(b && b.confidence === 'high')) severity = 'medium';
    return { id: id, check: check, severity: severity, title: title, explanation: explanation, evidence: ev, basis: b };
  }

  // Clerks spelled one name many ways: Meneses or Menezes, D'Souza or DSouza. A letter or so apart is the same person.
  // Francisco and Francisca are not.
  function sameName(a, b) {
    a = plain(a).replace(/['.]/g, ''); b = plain(b).replace(/['.]/g, '');
    var x = a.split(' ')[0], y = b.split(' ')[0];
    if (x !== y && x.slice(0, -1) === y.slice(0, -1) && /[ao]$/.test(x) && /[ao]$/.test(y)) return false;
    return apart(a, b) <= Math.max(1, Math.floor(b.length / 8));
  }

  // How many letters apart two words are.
  function apart(a, b) {
    var row = [], i, j;
    for (j = 0; j <= b.length; j++) row[j] = j;
    for (i = 1; i <= a.length; i++) {
      var prev = row[0]; row[0] = i;
      for (j = 1; j <= b.length; j++) { var up = row[j]; row[j] = Math.min(up + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = up; }
    }
    return row[b.length];
  }

  // Is this person named anywhere in a page of OCR? 2: yes. 1: something like it, so do not say it is missing. 0: no.
  function namedIn(text, name) {
    var raw = text.replace(/['’]/g, '').split(/[^\p{L}\d]+/u), words = raw.map(plain), p = plain(name).replace(/'/g, '').split(' ');
    var first = p[0], last = p[p.length - 1], best = 0;
    // A loose match must at least look like a name, or "como" would pass for "João".
    function near(i, n) { var d = apart(words[i], n); return d <= (n.length > 3 ? 1 : 0) ? 2 : d <= Math.ceil(n.length / 3) && /^[\p{Lu}\d]/u.test(raw[i]) ? 1 : 0; }
    for (var i = 0; i < words.length && best < 2; i++) {
      var a = near(i, first);
      if (a) for (var j = i + 1; j < Math.min(words.length, i + 7); j++) best = Math.max(best, Math.min(a, near(j, last)));
    }
    return best;
  }

  // Words that did not exist yet on the deed's own date. Checked in the Portuguese original only.
  // Patterns see plain text, so they need no accents, capitals or line breaks.
  var PLACE = 'india|goa|pangim|panaji|margao|mapu[cs]a|vasco|gama|ponda|salcete|bardez|ilhas|tiswadi|mormugao|bicholim|sanguem|quepem|canacona|pernem|satari|benaulim|colva|assagao|taleigao|curtorim|aldona|saligao|chinchinim|calangute|candolim|anjuna|siolim|cortalim|sancoale|loutolim|raia|verna|majorda|betalbatim|navelim|cuncolim|assolna|velim|aquem|porvorim';
  var TOO_EARLY = [
    { id: 'pin', check: 'postal codes', severity: 'high', before: RULES.pinCode, re: /\bpin\b(?: code)?(?: ?n\.? ?o?\.?)?[ ,.:-]{0,3}[1-9]\d{2} ?\d{3}\b/, title: 'Uses a PIN code before PIN codes existed', why: 'PIN codes began on 15 August 1972.' },
    // Without the word PIN a six-digit number could be a measure or a register number, so this only asks for a look.
    { id: 'pin', basis: 'pinLike', check: 'postal codes', severity: 'medium', before: RULES.pinCode, re: new RegExp('\\b(?:' + PLACE + ')[ ,.:()-]{1,4}403 ?\\d{3}(?= ?(?:[.,;)](?!\\d)|$))'), title: 'Has what looks like a PIN code', why: 'PIN codes began on 15 August 1972, and Goa\'s start with 403.' },
    { id: 'pin', basis: 'pinLike', check: 'postal codes', severity: 'medium', before: RULES.pinCode, re: /\b(?:codigo|indice|numero de codigo) postal\b[^.;\d]{0,40}[1-9]\d{2} ?\d{3}\b|\b(?:bombaim|bombay)[ ,.:()-]{1,4}400 ?0\d{2}(?= ?(?:[.,;)](?!\d)|$))/, title: 'Has what looks like a PIN code', why: 'PIN codes began on 15 August 1972, and Bombay\'s start with 400.' },
    { id: 'ulpin', check: 'parcel numbers', severity: 'high', before: RULES.ulpin, re: /\bulpin\b/, title: 'Cites a ULPIN before ULPINs existed', why: 'The Unique Land Parcel Identification Number was announced in October 2020.' },
    { id: 'registration', check: 'laws and offices', severity: 'medium', before: RULES.registrationAct, re: /\bsub[ -]?registrar\b|\bsub[ -]?registador\b|\bindian registration act\b/, title: 'Names Indian registration before it applied in Goa', why: 'The Registration Act came into force in Goa on 1 November 1965, although it already applied in Bombay and the rest of India.' },
    { id: 'decree', check: 'laws and offices', severity: 'high', before: RULES.decree42565, re: /\bdecreto(?:[ -]lei)? (?:n[.o ]{0,3} ?)?42[. ]?565\b/, title: 'Cites Decree 42565 before it was issued', why: 'The land registration decree is dated 8 October 1959.' },
    { id: 'indianState', check: 'laws and offices', severity: 'high', before: RULES.liberation, re: /\bgovernment of goa,? daman\b|\bterritorio da uniao de goa\b/, title: 'Names the Indian administration before it existed', why: 'Portuguese rule in Goa ended in December 1961.' },
    // The three territories were also named together under Portuguese rule, so the Portuguese wording is weaker.
    { id: 'indianState', basis: 'indianStateLike', check: 'laws and offices', severity: 'medium', before: RULES.liberation, re: /\bgoverno de goa, ?damao e diu\b/, title: 'Names a government of Goa, Damão and Diu', why: 'The union territory of that name was created after Portuguese rule ended in December 1961.' },
    { id: 'mamlatdar', check: 'laws and offices', severity: 'low', before: RULES.liberation, re: /\bmamlatdar\b/, title: 'Names a Mamlatdar in a Portuguese-era original', why: 'Portuguese deeds normally name the administrador do concelho. The Mamlatdar\'s Court Act dates from 1966.' }
  ];

  // More words with a first day. Each row: first day, group, what it is, pattern, page opened for the date.
  // One word can have an innocent reason, so these only ask an officer to look. They never hold a deed alone.
  var W = 'https://en.wikipedia.org/wiki/', IN_GOA = '[^.;]{0,50}\\b(?:goa|pangim|panaji|panjim)\\b';
  var FIRST = [
    // Countries and states
    ['1947-08-14', 'place names', 'Pakistan', /\bpaquistao\b|\bpakistan\b/, W + 'Dominion_of_Pakistan'],
    ['1947-08-15', 'place names', 'the Indian Union', /\buniao indiana\b|\bindian union\b|\bunion of india\b|\buniao da india\b/, W + 'Dominion_of_India'],
    ['1950-01-26', 'place names', 'the Republic of India', /\brepublica da india\b|\brepublic of india\b|\bconstituicao da india\b|\bconstitution of india\b|\bpresidente da india\b/, W + 'Supreme_Court_of_India'],
    ['1971-01-01', 'place names', 'Bangladesh', /\bbangladesh\b/, W + 'Geographical_renaming'],
    ['1972-01-01', 'place names', 'Sri Lanka', /\bsri lanka\b/, W + 'Geographical_renaming'],
    ['1988-01-01', 'place names', 'Myanmar', /\bmyanmar\b|\bmianmar\b|\byangon\b/, W + 'Geographical_renaming'],
    ['1964-10-29', 'place names', 'Tanzania', /\btanzania\b/, W + 'Tanzania'],
    ['1964-12-12', 'place names', 'the Republic of Kenya', /\brepublica d[oe] (?:quenia|kenya)\b|\brepublic of kenya\b/, W + 'Kenya'],
    ['1964-01-01', 'place names', 'Zambia or Malawi', /\bzambia\b|\bmalawi\b|\bmalaui\b/, W + 'Geographical_renaming'],
    ['1979-01-01', 'place names', 'Zimbabwe', /\bzimbabwe\b|\bzimbabue\b|\bharare\b/, W + 'Geographical_renaming'],
    ['1957-01-01', 'place names', 'Ghana', /\bghana\b|\brepublica do gana\b/, W + 'Geographical_renaming'],
    ['1966-01-01', 'place names', 'Kinshasa', /\bkinshasa\b/, W + 'Geographical_renaming'],
    ['1975-01-01', 'place names', 'Ho Chi Minh City or Burkina Faso', /\bho chi minh\b|\bburkina faso\b/, W + 'Geographical_renaming'],
    ['1976-02-01', 'place names', 'Maputo', /\b(?<!\brio )(?<!\brio do )maputo\b/, W + 'Maputo'],
    ['1975-06-25', 'place names', 'an independent Mozambique or Angola', /\brepublica (?:popular )?de (?:mocambique|angola)\b/, W + 'Maputo'],
    ['1960-05-01', 'place names', 'Maharashtra or the State of Gujarat', /\bmaharashtra\b|\bmaarastra\b|\bestado d[eo] g[uj][uj]arat\b|\bstate of gujarat\b/, W + 'List_of_Indian_state_days'],
    ['1956-11-01', 'place names', 'the State of Kerala or Andhra Pradesh', /\bestado d[eo] kerala\b|\bstate of kerala\b|\bandhra pradesh\b/, W + 'List_of_Indian_state_days'],
    ['1973-11-01', 'place names', 'Karnataka', /\bkarnataka\b/, W + 'Karnataka'],
    ['1969-01-14', 'place names', 'Tamil Nadu', /\btamil ?nadu\b/, W + 'List_of_renamed_places_in_India'],
    ['1966-11-01', 'place names', 'the State of Haryana', /\bharyana\b/, W + 'List_of_Indian_state_days'],
    ['2014-01-01', 'place names', 'the State of Telangana', /\b(?:estado d[eo]|state of) telangana\b/, W + 'List_of_Indian_state_days'],
    ['1995-11-01', 'place names', 'Mumbai', /\bmumbai\b/, W + 'Mumbai'],
    ['1996-01-01', 'place names', 'Chennai', /\bchennai\b/, W + 'List_of_renamed_places_in_India'],
    ['2001-01-01', 'place names', 'Kolkata', /\bkolkata\b/, W + 'List_of_renamed_places_in_India'],
    ['2014-11-01', 'place names', 'Bengaluru', /\bbengaluru\b/, W + 'List_of_renamed_places_in_India'],
    ['1974-01-01', 'place names', 'Vadodara', /\bvadodara\b/, W + 'List_of_renamed_places_in_India'],
    ['1971-12-02', 'place names', 'the United Arab Emirates', /\bemir\w+ arabes unidos\b|\bunited arab emirates\b/, W + '1971_in_the_United_Arab_Emirates'],
    // Goa's own offices and districts
    ['1961-12-19', 'laws and offices', 'a union territory', /\bterritorio da uniao\b(?! indiana)|\bunion territory\b|\bterritorio d[aeo] uniao indiana de goa\b|\buniao territorial\b|\bterritorio (?:de|da) goa,? damao e diu\b|\bgoa,? damao e diu,? (?:administrad[oa] pel[ao]|territorio d[ae]) uniao\b/, W + 'Goa,_Daman_and_Diu'],
    ['1987-05-30', 'laws and offices', 'the State of Goa or its two districts', /\bestado de goa\b|\bstate of goa\b|\bgoa[ -](?:norte|sul)\b|\b(?:north|south) goa\b|\bdistrito do (?:norte|sul) de goa\b|\bgoa\b[^.;]{0,30}\b(?:elevad[oa]|elevacao|passou|passar) a (?:categoria de )?estado\b|\bgoa (?:ser|foi|fora|sendo) (?:elevad[oa] a|feit[oa]) (?:categoria de )?estado\b/, W + 'North_Goa_district'],
    ['2011-04-04', 'laws and offices', 'Dharbandora taluka', /\b(?:taluka|concelho|julgado) (?:de|of) dh?arbandor/, W + 'Dharbandora_taluka'],
    ['1961-12-19', 'laws and offices', 'a village panchayat', /\bpanchayats?\b|\bpanchaiat\b/, W + 'Comunidades_of_Goa'],
    ['1961-12-19', 'laws and offices', 'an Indian office for Goa', /\b(?:lieutenant|lt\.?|tenente)[ -]governador? (?:de|of) goa\b|\b(?:lieutenant|lt\.?) governor of goa\b|\bchief minister of goa\b|\bministro[ -]chefe de goa\b|\b(?:deputy )?collector of goa\b|\b(?:goa legislative assembly|assembleia legislativa de goa)\b|\badministra(?:tion|cao) (?:of|de) goa, dama[no] (?:and|e) diu\b/, W + 'Goa,_Daman_and_Diu'],
    ['1950-01-26', 'laws and offices', 'the Supreme Court of India', /\bsupreme court of india\b|\bsupremo tribunal (?:da|de) india\b/, W + 'Supreme_Court_of_India'],
    ['1982-10-30', 'laws and offices', 'a Bombay High Court bench in Goa', new RegExp('\\b(?:high court of bombay|bombay high court|high court (?:de|em) bombaim|(?:tribunal superior|supremo tribunal|alto tribunal) de bombaim)' + IN_GOA), W + 'Bombay_High_Court'],
    ['1982-10-30', 'laws and offices', 'a Bombay High Court bench in Goa', /\b(?:bancada|seccao|banco) (?:de|em) (?:goa|pangim|panaji) d[aeo] (?:high court|tribunal superior|alto tribunal)\b|\bhigh court,? (?:goa bench|bancada de (?:goa|pangim|panaji))\b|\b(?:goa|panaji|pangim|panjim) bench\b|\bbench (?:de|em|at|of) (?:goa|panaji|pangim|panjim)\b/, W + 'Bombay_High_Court'],
    ['1963-12-01', 'laws and offices', 'the Judicial Commissioner', /\bcomissario judicial\b|\bjudicial commissioner\b/, 'https://www.latestlaws.com/mobile/app/bare-acts/51283'],
    // The office was the Ministério das Colónias until 1951, and the Ministério da Marinha e Ultramar before 1911.
    ['1951-01-01', 'laws and offices', 'the Ministry for Overseas (Ultramar)', /\bminist(?:erio|ro) d[eo] ultramar\b/, 'https://pt.wikipedia.org/wiki/Ministério_do_Ultramar'],
    // Laws
    ['1963-01-26', 'laws and offices', 'the Transfer of Property Act', /\btransfer of property act\b|\blei d[ae] transferencia d[ae] propriedades?\b/, 'https://www.latestlaws.com/mobile/app/bare-acts/102986'],
    ['1969-09-04', 'laws and offices', 'the Land Revenue Code', /\bland revenue code\b|\bcodigo d[aeo]s? (?:receitas? prediai?s?|receitas? d[aeo]s? terras?|rendas? d[aeo]s? terras?|contribuicao predial de goa)\b/, LRC],
    ['1964-01-01', 'laws and offices', 'the Agricultural Tenancy Act', /\bagricultural tenancy\b|\btenancy act\b/, W + 'Comunidades_of_Goa'],
    ['1976-01-01', 'laws and offices', 'the Mundkars Act', /\bmundkars? (?:\(protection|protection|act)\b|\blei d[eo]s? mund[ck]ar(?:es|s)?\b/, 'https://www.casemine.com/act/in/5a9ccc5b4a9326534781217b'],
    ['1975-11-04', 'laws and offices', 'the Town and Country Planning Act', /\btown and country planning\b/, 'https://prsindia.org/files/bills_acts/acts_states/goa/1975/1975GOA21.pdf'],
    ['1986-12-01', 'laws and offices', 'the Regional Plan for Goa', /\bregional plan (?:for|of|de|para) goa\b|\bplano regional (?:de|para) goa\b/, 'https://www.rgplan.com/articles/Regional%20Plan%20of%20GOA%202001%20A.D..pdf'],
    ['1991-02-01', 'laws and offices', 'the Coastal Regulation Zone', /\bcoastal (?:regulation )?zone\b|\bzona (?:de )?regula\w+ costeir\w+\b|\bcrz\b/, W + 'Coastal_Regulation_Zone'],
    ['1966-11-26', 'laws and offices', 'the 1966 Civil Code', /\bdecreto[ -]lei (?:n\.? ?o?\.? ?)?47[. ]?344\b|\b(?:novo codigo civil|codigo civil de 1966)\b/, W + 'Portuguese_Civil_Code'],
    ['1940-05-07', 'laws and offices', 'marriage under the 1940 Concordat', /\b(?:casad|casament|canonic|matrimoni)[^.;]{0,120}\bconcordata\b(?! de 18)/, W + 'Concordat_of_1940'],
    ['1961-04-15', 'laws and offices', 'the 1961 Code of Comunidades', /\bdiploma legislativo (?:n\.? ?o?\.? ?)?2\.?070\b/, W + 'Comunidades_of_Goa'],
    // Land records
    ['1969-09-04', 'land code forms', 'a Chalta or P.T. Sheet number', /\bchalta\b|\bp\.? ?t\.? ?sheet\b/, LRC],
    ['1969-09-04', 'land code forms', 'an Indian survey number or record of rights', /\b(?:survey|sub-?division|record of rights)\b/, LRC, /\b(?:bombaim|bombay|belgaum|belgao|savantwadi|sawantwadi|savantvadi|vengurla|karwar|carwar|canara|ratnagiri|poona|india inglesa|british india)\b/],
    // Numbers and papers
    ['2009-01-01', 'identity papers', 'Aadhaar', /\baadh?aa?r\b|\badhar card\b|\buidai\b/, W + 'Aadhaar'],
    ['1972-01-01', 'identity papers', 'a PAN', /\bpan (?:card|n[.o]|no|numero|number)|\b(?:cartao|numero|n\.? ?o?) (?:de |do )?pan\b|\bpermanent account number\b|\b[a-z]{5}\d{4}[a-z]\b/, W + 'Permanent_account_number'],
    ['2006-06-01', 'identity papers', 'the citizen card', /\bcartao d[eo] cidadao\b/, W + 'Citizen_Card_(Portugal)'],
    ['1993-01-01', 'identity papers', 'a voter card', /\b(?:voter|elector)s?'?s?(?: photo)? (?:id|identity|card)\b|\b(?:cart(?:ao|oes)|bilhetes?)(?: [a-z]+){0,2} d[eo]s? eleitor(?:es)?\b|\belection commission\b|\bcomissao eleitoral d[ae] india\b|\bcart(?:ao|oes) epic\b|\bepic (?:n\.? ?o?\.? ?)?[a-z]{3}\d{7}\b/, 'https://theprint.in/india/thought-not-practicable-when-mooted-it-took-three-decades-for-voter-id-cards-to-become-reality/1997578/'],
    ['2005-08-01', 'identity papers', 'Overseas Citizenship of India', /\boverseas citizen(?:ship)?\b|\boci card\b|\bcartao oci\b/, 'https://mea.gov.in/overseas-citizenship-of-india-scheme.htm'],
    ['2016-03-25', 'laws and offices', 'the Real Estate Regulation Act', /\brera\b(?= (?:goa|registration|registo|n))|\breal estate \(?regulation\b/, W + 'Real_Estate_(Regulation_and_Development)_Act,_2016'],
    ['2017-07-01', 'identity papers', 'GST', /\bgst(?:in)?\b/, W + 'Goods_and_Services_Tax_(India)'],
    // Money and banks
    ['2010-07-15', 'currency', 'the rupee sign', /₹/, W + 'Indian_rupee_sign'],
    ['1987-01-01', 'currency', 'a 500-rupee note of the Reserve Bank', /\bnotas? de (?:rs\.? ?500|500 rupias|quinhentas rupias) (?:d[aeo]|emitidas? pel[ao]) (?:reserve bank|banco d[ea] reserva)\b|\bde quinhentas rupias do reserve bank\b/, W + 'Indian_500-rupee_note'],
    ['1957-04-01', 'currency', 'paise', /\bpaise\b|\bpaisas?\b/, W + 'History_of_the_rupee'],
    ['1999-01-01', 'currency', 'the euro', /\beuros?\b|€ ?[1-9]\d[\d.,]*(?!\S)|\d,\d\d ?€|\d{3} ?€/, W + 'Euro'],
    ['1935-04-01', 'currency', 'the Reserve Bank of India', /\breserve bank of india\b|\bbanco d[ea] reserva da india\b/, W + 'Reserve_Bank_of_India'],
    ['1955-07-01', 'institutions', 'the State Bank of India', /\bstate bank\b|\bbanco d[eo] estado da india\b/, W + 'State_Bank_of_India'],
    ['1956-09-01', 'institutions', 'the Life Insurance Corporation', /\blife insurance corporation\b/, W + 'Life_Insurance_Corporation'],
    ['1993-01-01', 'institutions', 'a bank founded in the 1990s', /\b(?:hdfc|icici|axis|indusind)(?: bank)?\b|\bbanco (?:hdfc|icici|axis)\b/, W + 'List_of_banks_in_India'],
    // Buildings and services in Goa
    ['1955-01-01', 'institutions', 'Dabolim airport', /\baeroporto d[eo] (?:dabolim|goa|mormugao)\b|\b(?:estrada|caminho|terrenos?|vedacao|pista|muro|limite) (?:d[aeo]s? |para o )(?:novo )?aeroporto\b|\bdabolim airport\b|\b(?:aerogare|aerodromo|pista de aterr\w+|campo de aviacao) d[eo] dabolim\b|\btransportes aereos da india portuguesa\b/, W + 'Dabolim_Airport'],
    ['1970-01-01', 'institutions', 'the Mandovi bridge', /\bponte\b(?! de (?:barcas|madeira|embarque))[^.;]{0,30}\b(?:sobre|do|no) (?:o )?(?:rio )?mandovi\b|\bmandovi bridge\b|\bponte nehru\b/, W + 'Mandovi_Bridge'],
    ['1983-01-01', 'institutions', 'the Zuari bridge', /\bponte (?:nova )?(?:sobre|do|no) (?:o )?(?:rio )?zuarim?\b|\bzuari bridge\b/, W + 'Timeline_of_Goan_history'],
    ['1984-12-01', 'institutions', 'Goa University', /\buniversidade de goa\b|\bgoa university\b/, W + 'Goa_University'],
    ['1980-01-01', 'institutions', 'Kadamba Transport', /\bkadamba transport\b/, W + 'Kadamba_Transport_Corporation'],
    ['1990-07-19', 'institutions', 'the Konkan Railway', /\bkonkan railway\b|\b(?:caminho de ferro|linha ferrea|ferrovia) d[eo] (?:konkan|concao|concan)\b/, W + 'Konkan_Railway_Corporation'],
    ['1995-01-21', 'institutions', 'Saint Joseph Vaz, who was beatified in 1995', /\b(?:sao|santo|s\.|beato|saint|st\.?|blessed) (?:jose|joseph) vaz\b/, W + 'Joseph_Vaz'],
    ['1970-02-01', 'institutions', 'Kala Academy', /\bkala academy\b|\bacademia kala\b/, W + 'Timeline_of_Goan_history'],
    ['1966-01-01', 'institutions', 'the National Institute of Oceanography', /\binstitut[eo] (?:of|nacional de) ocean/, W + 'Timeline_of_Goan_history'],
    // Technology
    ['1971-01-01', 'technology', 'an e-mail address', /\be-?mails?\b|\bcorreio eletronico\b|\bcorreio electronico\b|\b[\w.]+@[\w-]+\.[a-z]{2,}\b/, W + 'History_of_email'],
    ['1989-01-01', 'technology', 'the web', /\bwww\.|\bhttps?:|\bwebsite\b|\binternet\b/, W + 'History_of_the_World_Wide_Web'],
    ['1973-04-03', 'technology', 'a mobile phone', /\btelemovel\b|\btelefone movel\b|\btelefone celular\b|\bmobile (?:no|number|phone)\b/, W + 'Mobile_phone'],
    ['1973-01-01', 'technology', 'GPS', /\bg\.?p\.?s\b|\bwgs[ -]?84\b|\bglobal positioning\b|\bposicionamento (?:global|por satelites?)\b|\bsinais de satelites?\b|\b(?:coordenadas|medid[oa]s?|levantad[oa]s?|medicao|levantamento)[^.;]{0,40}\bsatelites?\b/, W + 'Global_Positioning_System'],
    ['1949-01-01', 'technology', 'a Xerox copy', /\bxerox\b|\bxero(?:copia|grafi)\w*/, W + 'Xerox_914'],
    ['1994-01-01', 'technology', 'a QR code', /\bqr\b|\bcodigo qr\b/, W + 'QR_code']
  ];

  // ---------- Dates that cannot be ----------
  var MONTHS = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var ROMAN = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii'];
  var UNITS = { um: 1, primeiro: 1, dois: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, catorze: 14, quatorze: 14, quinze: 15, dezasseis: 16, dezesseis: 16, dezassete: 17, dezessete: 17, dezoito: 18, dezanove: 19, dezenove: 19, vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, cincoenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90, cem: 100, cento: 100, duzentos: 200, trezentos: 300, quatrocentos: 400, quinhentos: 500, seiscentos: 600, setecentos: 700, oitocentos: 800, novecentos: 900, mil: 1000 };
  var NUM = '(?:' + Object.keys(UNITS).sort(function (a, b) { return b.length - a.length; }).join('|') + ')', NUMS = NUM + '(?:(?:,? e |,? )' + NUM + ')*';
  function count(s) {
    if (/^[\d.]+/.test(s)) return parseInt(s.replace(/\D/g, ''), 10);
    return s.split(/[ ,]+/).reduce(function (n, w) { return w === 'e' || !w ? n : w === 'mil' ? (n || 1) * 1000 : n + UNITS[w]; }, 0);
  }
  var DAY = '(\\d{1,2}\\.?o?|' + NUMS + ')(?: dias?)?,?(?: d[eo](?: corrente)? mes)?(?: d[eo])? ', YEAR = '(1\\.?[6-9]\\d{2}|20\\d{2}|mil (?:' + NUM + '(?:,? e |,? )?)+)';
  var FULL = new RegExp('\\b' + DAY + '(' + MONTHS.join('|') + ')\\b(?:,? d[eo](?: ano)?(?: d[eo])?|,)? ' + YEAR + '(?![\\d.]*\\d|\\w)', 'g');
  function days(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
  function iso(y, m, d) { return y + '-' + (m < 10 ? '0' : '') + m + '-' + (d < 10 ? '0' : '') + d; }
  // The start of the sentence, or the line of a list, that holds `at`.
  function lead(flat, at, far) { var t = flat.slice(Math.max(0, at - far), at), cut = 0; t.replace(/[;:] |(?:[a-z]{4,}|\d{2}|\))\. /g, function (m, i) { cut = i + m.length; return m; }); return t.slice(cut); }
  function tail(flat, at, far) { var t = flat.slice(at, at + far), m = /[;:] |(?:[a-z]{4,}|\d{2}|\))\. /.exec(t); return m ? t.slice(0, m.index + m[0].length) : t; }
  var AHEAD = /\b(?:prazo|venc\w*|ate|termin(?:a|ar|ara|ando|o)|expir\w*|valid\w*|pag(?:ar|avel|aveis|ara|arao|amento)\w*|prestac\w*|contar|a partir|futur\w*|proxim[oa]s?|comecar\w*|inici\w*|durante|entregar\w*|entrega|obrig\w*|devera\w*|sera[oe]?|renov\w*|resgat\w*|reembols\w*|restitu\w*|compromet\w*|promet\w*|arrend\w*|safra|colheita|amortiz\w*)\b/;

  function impossible(o, d) {
    var out = [], m, flat = o.flat, year = +d.slice(0, 4);
    function at(a, b) { return evidence('original', o, a, b); }
    function add(id, title, why, a, b, basis) { if (!out.some(function (f) { return f.id === id; })) out.push(finding(id, 'dates', 'medium', title, why, [at(a, b)], basis)); }
    // Dates in words, then dates in figures such as 6-9-1946 or 10-XI-1964.
    var found = [];
    for (FULL.lastIndex = 0; (m = FULL.exec(flat));) found.push([count(m[1]), MONTHS.indexOf(m[2]) + 1, count(m[3].trim()), m.index, m.index + m[0].trimEnd().length]);
    for (var figures = /(?<![\w\/.-])(\d{1,2})([-\/.])(\d{1,2}|[ivx]{1,4})\2(\d{4})(?![\w\/-])/g; (m = figures.exec(flat));) {
      var mm = /\d/.test(m[3]) ? +m[3] : ROMAN.indexOf(m[3]) + 1;
      if (mm >= 1 && mm <= 12) found.push([+m[1], mm, +m[4], m.index, m.index + m[0].length]);
    }
    found.sort(function (p, q) { return p[3] - q[3]; });
    for (var n = 0; n < found.length; n++) {
      var day = found[n][0], mon = found[n][1], y = found[n][2], a = found[n][3], b = found[n][4];
      if (y < 1700 || y > 2100 || !day) continue;
      if (day > days(y, mon) && day <= 31) { add('calendar', 'Gives a day that never existed', 'That month had only ' + days(y, mon) + ' days.', a, b, 'calendar'); continue; }
      if (day > 31) continue;
      var when = iso(y, mon, day), before = lead(flat, a, 160);
      var born = /\b(?:nascid[oa]s?|nasceu|veio ao mundo)\b[^,;]{0,60}$/.exec(before);
      if (born) {
        var age = (Date.parse(d) - Date.parse(when)) / 31557600000, says = /\b(?:de|com|tem|conta|completou) (?:hoje )?(\d{1,2}|[a-z]+(?: e [a-z]+)?) anos\b/.exec(before.slice(-120));
        if (age < 0) add('birth', 'Someone was born after the deed was signed', 'The deed is dated ' + d + ' but gives a birth on ' + when + '.', a, b, 'calendar');
        else if (age < 14 && !/\b(?:menor|menores|filh[oa]s?|neto|neta|representad\w*|tutor\w*|pupil\w*)\b/.test(before + tail(flat, b, 80))) add('birth', 'Someone who signed was a child on the day of the deed', 'Born on ' + when + ', that person was ' + Math.floor(age) + ' when the deed was made on ' + d + '.', a, b, 'calendar');
        else if (says && Math.abs((UNITS[says[1].split(' ')[0]] || +says[1] ? count(says[1]) : age) - age) > 2.5) add('birth', 'An age does not fit the date of birth', 'Born on ' + when + ', that person was ' + Math.floor(age) + ' on ' + d + ', not ' + count(says[1]) + '.', a, b, 'calendar');
        continue;
      }
      if (when > d && !AHEAD.test(before) && !AHEAD.test(tail(flat, b, 40))) add('later', 'Mentions something that had not happened yet', 'The deed is dated ' + d + ' but writes of ' + when + ' as something past.', a, b, 'later');
      var week = /\b(segunda|terca|quarta|quinta|sexta)[ -]feira,? (?:dia )?$|\b(sabado|domingo),? (?:dia )?$/.exec(flat.slice(Math.max(0, a - 30), a));
      if (week && when === d) {
        var is = new Date(when + 'T00:00:00Z').getUTCDay(), said = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'].indexOf(week[1] || week[2]);
        if (is !== said) add('calendar', 'Names the wrong day of the week', when + ' did not fall on that weekday.', a, b, 'calendar');
      }
    }
    // A law or a year on its own, such as "Decreto n.º 12.345, de 1968" or "Act, 1972".
    var law = new RegExp('\\b(?:act|code|regulation|rules|lei|decreto(?:[ -]lei)?|portaria|diploma(?: legislativo)?|codigo|regulamento)\\b[^.;:]{0,70}?(?:\\bde |\\bof |, ?|act |code )' + YEAR + '(?![\\d.]*\\d|\\w| ?(?:metros|m2|rupias|escudos|\\$))', 'g');
    var flat2 = flat.replace(/\b(n|no|art|num)\. ?/g, function (s) { return s.replace(/\./g, ' '); });
    while ((m = law.exec(flat2))) { var ly = count(m[1].trim()); if (ly > year && ly < 2100) { add('later', 'Mentions something that had not happened yet', 'The deed is dated ' + d + ' but cites a law of ' + ly + '.', m.index, m.index + m[0].trimEnd().length, 'later'); break; } }
    // A bare year, such as "o censo de 1960". A sum or a measure is not a year, and a plan for the future is no error.
    var bare = /\b(?:em|de|desde|ano|anos de|in|of|since) (1[89]\d{2}|20\d{2})\b(?![.,$:\/-]?\d)(?! ?(?:metros?|m2|m\b|ha\b|hectares?|rupias?|rs\b|escudos?|reis|tangas?|xerafins?|varas?|bracas?|palmos?|litros?|coqueiros?|pes\b|candis|curos?|kg|quilos?|arrobas?|\$))/g;
    while ((m = bare.exec(flat))) {
      if (+m[1] <= year || AHEAD.test(lead(flat, m.index, 160)) || AHEAD.test(tail(flat, m.index, 60))) continue;
      add('later', 'Mentions something that had not happened yet', 'The deed is dated ' + d + ' but writes of ' + m[1] + ' as past.', m.index, m.index + m[0].length, 'later');
      break;
    }
    return out;
  }

  // Spelling that arrived with the 1990 agreement, used from 2009. One word can be a slip, so two are needed.
  function newSpelling(o) {
    var now = /\b(?:atos?|acao|acoes|direcao|direcoes|objetos?|objetivo|diretos?|diretas?|diretor|atual|atuais|atualmente|efetiv[oa]s?|efetivamente|fracao|fracoes|reducao|exat[oa]s?|exatamente|respetiv[oa]s?|respetivamente|arquiteto|setor|projeto|coletiv[oa]|eletric[oa]|adocao|protecao|selecao|contrato direto|ativo|letivo|batismo|otim[oa]s?)\b/g;
    var old = /\b(?:actos?|accao|accoes|direccao|direccoes|objectos?|directos?|directas?|director|actual|actuais|actualmente|effectiv\w+|efectiv\w+|fraccao|fraccoes|exact[oa]s?|respectiv\w+|projecto|collectiv\w+|electric[oa]|baptismo|optim[oa]s?)\b/;
    if (old.test(o.flat)) return null;
    var first = null, words = {}, m;
    while ((m = now.exec(o.flat))) { first = first || m; words[m[0]] = 1; }
    return Object.keys(words).length >= 2 ? evidence('original', o, first.index, first.index + first[0].length) : null;
  }

  // Money paid in Portugal could be in escudos at any date. The price of the land itself is worth a look.
  function escudosHere(flat, at) {
    var before = flat.slice(Math.max(0, at - 120), at), cut = -1;
    before.replace(/[.;] (?!\d)/g, function (m, i) { cut = i + m.length; return m; });
    if (cut !== -1) before = before.slice(cut);
    var after = flat.slice(at, at + 60).split(/[.;] (?!\d)/)[0];
    if (/\b(?:preco|quantia|vende|vendid[oa]s?)\b/.test(before)) return true;
    return !/\b(?:em|no|na) (?:cidade d[eo] )?(?:lisboa|porto|coimbra|braga|portugal|metropole)\b/.test(before + after);
  }

  function anachronisms(deed) {
    var out = [], d = deed.date, year = d.slice(0, 4), o = flatten(deed.original), t = deed.translation || '';
    function at(m) { return evidence('original', o, m.index, m.index + m[0].length); }
    function see(re) { return re.exec(o.flat); }

    // A deed priced in escudos may still recall an old price in rupias.
    var rupia = d >= RULES.escudoFrom && d < RULES.rupeeReturned && !see(/\bescudos?\b|\d\$\d/) && see(/\brupias?\b|\brs\.? ?\d[\d.]*(?![\d.]*\$)/);
    if (rupia) {
      out.push(finding('currency', 'currency', 'medium', 'Priced in rupias after the escudo took over',
        'The deed is dated ' + d + ' but states money in rupias. Portuguese India counted in escudos from 1 January 1959.', [at(rupia)], 'rupias'));
    }
    if (d < RULES.escudoFrom || d >= RULES.escudoWithdrawn) {
      for (var re = /\bescudos?\b|\d\$\d\d\b(?! ?re[io]s)|\bcentavos\b/g, m; (m = re.exec(o.flat));) {
        if (!escudosHere(o.flat, m.index)) continue;
        out.push(finding('currency', 'currency', 'medium', 'Escudos outside the years Goa used them',
          'The deed is dated ' + d + ' but states money in escudos. Goa counted in escudos from 1959, and they were withdrawn in May 1962.', [at(m)], 'escudos'));
        break;
      }
    }
    var panaji = d < RULES.liberation && see(/\bpanaji\b/);
    if (panaji) {
      out.push(finding('place', 'place names', 'medium', 'Capital named Panaji in a Portuguese-era original',
        'Portuguese documents called the city Pangim, or Nova Goa in earlier decades. "Panaji" came into official use later.', [at(panaji)], 'panaji'));
    }
    var novaGoa = d >= RULES.novaGoaRenamed && see(/\bnova goa\b/);
    if (novaGoa) {
      out.push(finding('place', 'place names', 'low', 'Nova Goa named after 1947',
        'Two sources say the capital stopped being called Nova Goa in May 1947; others give a later date.', [at(novaGoa)], 'novaGoa'));
    }
    if (d < RULES.landRevenueFormsFrom) {
      // OCR often reads the numeral I as 1, l or |.
      var pair = see(/\bform(?:ularios?|s)?\.? (?:n[.os]{0,4} |numeros? )?[i1l|!] ?(?:e|&|and) (?:form(?:ulario)?\.? )?x[i1l|!]v\b/);
      var one = pair ? null : see(/\bformulario (?:n[.o]{0,3} )?x[i1l|!]v\b/);
      var published = d >= RULES.landRevenueCodePublished;
      if (pair || one) {
        var ev = [at(pair || one)], tr = pair ? locate('translation', t, 'Forms I and XIV') : null;
        if (tr && tr.start !== -1) ev.push(tr);
        out.push(finding('forms', 'land code forms', pair && !published ? 'high' : 'medium',
          pair ? (published ? 'Cites Forms I and XIV before they were in use' : 'Cites Forms I and XIV before they existed') : 'Cites a Form XIV before the land code form of that number',
          'These forms belong to the Goa land revenue code, published on 4 September 1969, whose main sections took effect on 1 March 1971. The deed is dated ' + d + '.', ev, published ? 'formsEarly' : 'forms'));
      }
    }
    var crown = d > RULES.republic && see(/\breino de portugal\b|\bsua majestade (?:el-? ?rei|o rei)\b/);
    if (crown) {
      out.push(finding('monarchy', 'laws and offices', 'medium', 'Names the monarchy after the Republic',
        'Portugal became a republic on 5 October 1910, but this ' + year + ' deed refers to the crown.', [at(crown)]));
    }
    var governor = d >= '1962-06-13' && see(/\b(?:governador|governo|secretaria do governo|encarregado do governo)(?:[ -]geral)? d[oe] estado (?:portugues )?da india\b|\bestado portugues da india\b|\bboletim oficial do estado da india\b|\b(?:guarnicao|tropa|autoridades?|administracao) portuguesas?\b[^.;]{0,30}\b(?:india|goa)\b/);
    // Recalling an old order of his is normal. An order of his dated after 1961 is not.
    var around = governor && lead(o.flat, governor.index, 160) + tail(o.flat, governor.index, 120);
    var late = governor && /\b19(?:6[2-9]|[7-9]\d)\b|\bnovecentos e (?:sessenta e (?!um\b)|setenta|oitenta|noventa)/.test(tail(o.flat, governor.index, 120));
    if (governor && (late || !/\b(?:entao|outrora|antig[oa]s?|extint[oa]s?|findo|finda|cessou|cessad[oa]|terminou|anterior\w*|ex-?|ate (?:1\.?9|dezembro)|tempo d[oae]|epoca|portaria|decreto|diploma|despacho|concedid\w*|alvara|em 1\.?\d{3}|de 1\.?\d{3}|mil \w+centos)\b/.test(around))) {
      out.push(finding('governor', 'laws and offices', 'medium', /governador/.test(governor[0]) ? 'Names the Portuguese governor after Portuguese rule ended' : 'Names an office of the Portuguese state after Portuguese rule ended',
        'Portuguese rule in Goa ended in December 1961. The deed is dated ' + d + '.', [at(governor)], 'indianStateLike'));
    }
    var spelt = d < '2008-07-21' && newSpelling(o);
    if (spelt) {
      out.push(finding('spelling', 'spelling', 'medium', 'Uses spelling from a much later reform',
        'Words such as "ato" and "direto" lost a letter in the spelling agreement used from 2009. In ' + year + ' they were written "acto" and "directo".', [spelt], 'spelling'));
    }
    out = out.concat(impossible(o, d));
    FIRST.forEach(function (r) {
      var hit = d < r[0] && see(r[3]);
      // Land outside Goa was surveyed much earlier.
      if (!hit || (r[5] && r[5].test(lead(o.flat, hit.index, 200) + hit[0] + tail(o.flat, hit.index, 160)))) return;
      var f = finding('early-' + r[2].replace(/[^a-z0-9]+/gi, '-').toLowerCase(), r[1], 'medium', 'Names ' + r[2] + ' too early', 'First day it fits: ' + r[0] + '. The deed is dated ' + d + '.', [at(hit)]);
      f.basis = { date: r[0], source: r[4], confidence: 'medium', exceptions: 'A later note, stamp or translation, or an older use of the same word.' };
      out.push(f);
    });
    TOO_EARLY.forEach(function (r) {
      var hit = d < r.before && !out.some(function (f) { return f.id === r.id; }) && see(r.re);
      if (hit) out.push(finding(r.id, r.check, r.severity, r.title, r.why + ' The deed is dated ' + d + '.', [at(hit)], r.basis));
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

  function checkDeed(deed, ctx) {
    var findings = [];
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
      var f = civilFinding(s, deed.date, ctx, locate('original', o, s));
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
  // One faint word in a longer clear phrase is allowed only when two other readings show the same problem.
  // Whatever fails that is listed as unread. It never becomes a finding, and never a clean result.
  var CLEAR = 50, ENOUGH = 0.6;
  var LATER = ' On a scan this could also be a stamp or note added later, so it only asks for a look.';

  // `confirmed` holds values a person checked against the scan, such as { date: '1960-03-14' }.
  function checkScan(read, ctx, confirmed) {
    confirmed = confirmed || {};
    var findings = [], unread = [], skipped = [];
    // `blocks` marks a check that failed because the page was unclear. Then the page is never called clean.
    function skip(check, why, blocks) { skipped.push({ check: check, why: why, blocks: !!blocks }); }
    function val(k) { return confirmed[k] !== undefined ? confirmed[k] : read[k] && read[k].sure ? read[k].value : null; }
    function mark(start, end) {
      var words = read.spans.filter(function (w) { return w.start < end && w.end > start; });
      var faint = words.filter(function (w) { return w.confidence < CLEAR; }).length;
      return { doc: 'scan', quote: read.text.slice(start, end), start: start, end: end, boxes: words.map(function (w) { return w.box; }), clear: words.length > 0 && !faint, oneFaint: words.length >= 3 && faint === 1 };
    }
    var date = val('date'), office = val('office'), livro = val('livro'), folio = val('folio');
    var people = read.people.filter(function (p) { return p.sure; });
    var texts = [read.text].concat(read.others);

    // A will, a declaration or a power of attorney can have one person in it. A sale cannot.
    var sides = /\b(?:comprador\w*|vendedor\w*|vende[mu]?|doador\w*|donatari\w*|outorgantes|permut\w*|arrendatari\w*|senhorio)\b/.test(plain(read.text));
    if (people.length < (sides || read.people.length > people.length ? 2 : 1)) skip('Names', 'fewer than two people were read clearly', true);
    var clear = read.spans.filter(function (w) { return w.confidence >= CLEAR; }).length;
    var most = Math.max.apply(null, texts.map(function (t) { return t.split(/\s+/).length; }));
    if (clear < 40 || clear < ENOUGH * most) skip('The whole page', 'only ' + clear + ' of about ' + most + ' words were clear', true);

    // The archive's index and seals, only for a book this demo holds
    function place(o) { return plain(o).replace(/^cartorio notarial d[aeo]s? /, ''); }
    var key = office && livro && folio ? Object.keys(ctx.archiveIndex).filter(function (k) { var p = k.split('|'); return place(p[0]) === place(office) && p[1] === String(livro) && p[2] === String(folio); })[0] : null;
    if (!office || !livro || !folio) {
      var cited = livro || folio || read.livro || read.folio;
      skip('Archive index and seal ledger', cited ? 'the office, book or folio was not read clearly' : 'no book or folio was found on the page', cited);
    } else if (!key) skip('Archive index and seal ledger', 'the demo archive does not hold this page');
    else {
      var idx = ctx.archiveIndex[key], deed = { office: key.split('|')[0], livro: livro, folio: folio, date: date, signers: people.map(function (p) { return p.value; }) };
      var where = [read.livro, read.folio].filter(Boolean);
      var cite = where.length ? mark(Math.min.apply(null, where.map(function (f) { return f.start; })), Math.max.apply(null, where.map(function (f) { return f.end; }))) : { doc: 'scan', quote: 'Livro ' + livro + ', folha ' + folio + ' (entered by hand)', start: -1, end: -1, boxes: [], clear: true };

      // OCR can misread a date or a name, so one difference asks for a look. Only both together say it is another deed.
      var seen = idx.parties.map(function (p) { return Math.max.apply(null, texts.map(function (t) { return namedIn(t, p); })); });
      var missing = idx.parties.filter(function (p, i) { return seen[i] === 0; });
      var strangers = people.filter(function (p) { return !idx.parties.some(function (q) { return namedIn(p.value, q); }); });
      var otherPeople = missing.length > 0 && strangers.length > 0, otherDate = !!date && idx.date !== date;
      if (otherPeople && otherDate) findings.push(indexMismatch(deed, idx, cite));
      else if (otherPeople) findings.push(finding('index', 'archive index', 'medium', 'Book index names someone this page does not',
        'The index of Livro ' + livro + ', folha ' + folio + ' names ' + missing.join(' and ') + '. The page names ' + strangers.map(function (p) { return p.value; }).join(' and ') + ' instead.',
        [mark(strangers[0].start, strangers[0].end), { doc: 'index', quote: idx.kind + ': ' + idx.parties.join(' / ') + ', ' + idx.date, start: -1, end: -1 }]));
      else if (otherDate) findings.push(finding('index', 'archive index', 'medium', 'Book index gives this page another date',
        'The index of Livro ' + livro + ', folha ' + folio + ' is dated ' + idx.date + '. The page was read as ' + date + '.',
        [read.date ? mark(read.date.start, read.date.end) : cite, { doc: 'index', quote: idx.kind + ': ' + idx.parties.join(' / ') + ', ' + idx.date, start: -1, end: -1 }]));
      else if (!date) skip('Archive index', 'the date was not read clearly', true);
      else if (seen.some(function (n) { return n < 2; })) skip('Archive index', 'a name in the index was not found clearly on the page', true);
      var inc = verifyInclusion(ctx.ledger, { office: deed.office, livro: livro, folio: folio, content: ctx.archivePage(deed.office, livro, folio) });
      if (inc.verdict === 'replaced') findings.push(sealReplaced(deed, inc, cite));
    }

    // The words are checked against the deed's day. Where that is not sure but its limits are, only what is wrong on both counts.
    var limits = !date && read.between, days = date ? [date] : limits ? [limits.from, limits.to] : [];
    function wrongWords(text) {
      var lists = days.map(function (d) { return anachronisms({ date: d, original: text, translation: '' }); });
      return lists.length < 2 ? lists[0] : lists[1].filter(function (f) { return f.id !== 'later' && lists[0].some(function (g) { return g.id === f.id; }); }).map(function (f) {
        if (f.severity === 'high') f.severity = 'medium';
        f.explanation = f.explanation.replace('The deed is dated ' + limits.to, 'The exact date was not read clearly, but it is no later than ' + limits.to);
        return f;
      });
    }
    if (!date) skip('Period words and death records', limits ? 'the exact date was not read clearly, so only words wrong for every date it could be were checked' : 'the date was not read clearly', true);
    if (days.length) {
      if (date) people.forEach(function (p) { var f = civilFinding(p.value, date, ctx, mark(p.start, p.end)); if (f) findings.push(f); });
      var again = {};
      read.others.forEach(function (t) { wrongWords(t).forEach(function (f) { (again[f.title] = again[f.title] || []).push(f); }); });
      // Notes that give a later date of their own are left out, and the officer is told.
      var notes = read.notes || [], body = notes.reduce(function (t, n) { return t.slice(0, n.start) + new Array(n.end - n.start + 1).join(' ') + t.slice(n.end); }, read.text);
      if (notes.length) skip('Later notes', 'a note dated ' + notes[0].date + ' was left out, because it is newer than the deed');
      var here = wrongWords(body);
      here.forEach(function (f) {
        f.evidence = f.evidence.map(function (e) { return mark(e.start, e.end); });
        // Portuguese form names sit in the deed's own sentences. Anything else may be a later stamp.
        if (f.severity === 'high' && !/^formulario/.test(plain(f.evidence[0].quote))) { f.severity = 'medium'; f.explanation += LATER; }
        var agree = (again[f.title] || []).length, e = f.evidence[0];
        if (e.clear ? agree >= 1 : e.oneFaint && agree >= 2) findings.push(f); else unread.push({ title: f.title, evidence: f.evidence });
      });
      // Two other readings agree on a problem the clearest one missed: say so, but do not count it.
      Object.keys(again).forEach(function (title) {
        if (again[title].length >= 2 && !here.some(function (g) { return g.id === again[title][0].id; })) unread.push({ title: title, evidence: [] });
      });
      // A form is named but its number was not readable.
      var form = days[days.length - 1] < RULES.landRevenueFormsFrom && !here.some(function (g) { return g.id === 'forms'; }) && !unread.length && /\bformul\w+/.exec(flatten(read.text).flat);
      if (form && !/^ (?:n[.o]{0,3} )?(?:[a-hj-km-z]|x|vi{0,3}|\d+)\b/.test(flatten(read.text).flat.slice(form.index + form[0].length))) {
        var ev = evidence('scan', flatten(read.text), form.index, form.index + form[0].length);
        unread.push({ title: 'Names a form whose number was not readable', evidence: [mark(ev.start, ev.end)] });
      }
    }
    var s = sum(findings), sure = !unread.length && !skipped.some(function (k) { return k.blocks; });
    return { findings: findings, unread: unread, skipped: skipped, risk: s.risk, verdict: s.verdict === 'Proceed' && !sure ? 'Unread' : s.verdict };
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
      ' applied for by ' + notice.applicant + ', listed for hearing on ' + notice.hearingOn + (reasons.length ? ', for these reasons:' : '.'));
    lines.push('');
    reasons.forEach(function (f, i) {
      var quote = f.evidence.map(function (e) { return '"' + e.quote + '" (' + e.doc + ')'; }).join('; ');
      lines.push((i + 1) + '. ' + f.title + '. ' + f.explanation + ' Evidence: ' + quote + '.');
    });
    lines.push('');
    if (reasons.length) lines.push('Each point shows where the deed does not fit its date, its translation or the archive. Some may have an innocent explanation, so I ask your office to compare the original.');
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
