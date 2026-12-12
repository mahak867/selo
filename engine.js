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

  // An insider rewrites the 2019 seal of Livro 77 folio 33 to match the forged sheet.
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
    var rebuilt = headsFor(tampered, 'attacker-has-no-key');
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
        'The rewritten log no longer extends the tree head published on ' + published.day + ', so every auditor holding that head rejects it.'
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
  var RULES = {
    escudoFrom: '1959-01-01',        // escudo replaced the rupia (1 rupia = 6 escudos) for accounting from 1 Jan 1959
    liberation: '1961-12-19',
    escudoWithdrawn: '1962-05-15',   // escudo withdrawn from circulation from 15 May 1962
    landRevenueFormsFrom: '1969-01-01' // Forms I and XIV belong to the post-1968 Land Revenue Code record of rights
  };

  function locate(doc, text, phrase) {
    var i = text.indexOf(phrase);
    return { doc: doc, quote: phrase, start: i, end: i === -1 ? -1 : i + phrase.length };
  }

  function finding(id, check, severity, title, explanation, evidence) {
    return { id: id, check: check, severity: severity, title: title, explanation: explanation, evidence: evidence };
  }

  function anachronisms(deed) {
    var out = [];
    var d = deed.date, o = deed.original, t = deed.translation;
    var rupia = /rupias/.exec(o), escudo = /escudos/.exec(o);
    if (rupia && d >= RULES.escudoFrom && d < RULES.escudoWithdrawn) {
      out.push(finding('currency', 'currency', 'high', 'Paid in rupias after the escudo replaced them',
        'The deed is dated ' + d + ' but prices the land in rupias. Portuguese India moved its accounts from the rupia to the escudo on 1 January 1959, so a notary writing in 1959 to 1961 would state escudos.',
        [locate('original', o, rupia[0])]));
    }
    if (escudo && (d < RULES.escudoFrom || d >= RULES.escudoWithdrawn)) {
      out.push(finding('currency', 'currency', 'high', 'Escudos outside the years they were legal money',
        'The deed is dated ' + d + ' but prices the land in escudos, which were used in Goa only from 1959 until May 1962.',
        [locate('original', o, escudo[0])]));
    }
    if (d < RULES.liberation && o.indexOf('Panaji') !== -1) {
      out.push(finding('place', 'place names', 'medium', 'Capital named Panaji in a Portuguese-era deed',
        'A Portuguese notary in ' + d.slice(0, 4) + ' would write Nova Goa or Pangim. Panaji is the name used after 1961.',
        [locate('original', o, 'Panaji')]));
    }
    if (d >= RULES.escudoWithdrawn && o.indexOf('Nova Goa') !== -1) {
      out.push(finding('place', 'place names', 'medium', 'Nova Goa named in a post-1961 deed',
        'The capital stopped being called Nova Goa after 1961.', [locate('original', o, 'Nova Goa')]));
    }
    var formPt = o.indexOf('Formulários I e XIV') !== -1 ? 'Formulários I e XIV' : null;
    if (formPt && d < RULES.landRevenueFormsFrom) {
      var ev = [locate('original', o, formPt)];
      if (t.indexOf('Forms I and XIV') !== -1) ev.push(locate('translation', t, 'Forms I and XIV'));
      out.push(finding('forms', 'land code forms', 'high', 'Cites Forms I and XIV before they existed',
        'Forms I and XIV are the record of rights under the Goa Land Revenue Code of 1968, which applied from 1969. A ' + d.slice(0, 4) + ' deed cannot refer to them.',
        ev));
    }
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
        [locate('original', deed.original, deed.areaOriginal), locate('translation', deed.translation, deed.areaTranslation)]));
    }
    if (normSurvey(deed.surveyOriginal) !== normSurvey(deed.surveyTranslation)) {
      out.push(finding('translation-survey', 'original vs translation', 'medium', 'Translation gives a different survey number',
        'The original names survey ' + deed.surveyOriginal + '; the translation says ' + deed.surveyTranslation + '. This may be a typing slip, but the mutation must follow the original.',
        [locate('original', deed.original, deed.surveyOriginal), locate('translation', deed.translation, deed.surveyTranslation)]));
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
      var partiesMatch = deed.signers.every(function (s) { return idx.parties.indexOf(s) !== -1; });
      if (!partiesMatch || idx.date !== deed.date) {
        findings.push(finding('index', 'archive index', 'high', 'Book index lists a different deed at this folio',
          'The index of ' + cite + ' records an ' + idx.kind + ' between ' + idx.parties.join(' and ') + ' dated ' + idx.date +
          ', not a deed between ' + deed.signers.join(' and ') + ' dated ' + deed.date + '.',
          [locate('original', o, cite), { doc: 'index', quote: idx.kind + ': ' + idx.parties.join(' / ') + ', ' + idx.date, start: -1, end: -1 }]));
      }
    }

    // 2. The page against the seal ledger
    var inc = verifyInclusion(ctx.ledger, { office: deed.office, livro: deed.livro, folio: deed.folio, content: ctx.archivePage(deed.office, deed.livro, deed.folio) });
    if (inc.verdict === 'replaced') {
      findings.push(finding('ledger', 'seal ledger', 'high', 'Page first appears in ' + inc.sealedOn.slice(0, 4) + ', ' + (parseInt(inc.sealedOn, 10) - parseInt(inc.bookDigitisedOn, 10)) + ' years after its book was sealed',
        'Livro ' + deed.livro + ' was digitised and sealed on ' + inc.bookDigitisedOn + '. The page now in the archive matches only a seal made on ' + inc.sealedOn +
        '; the ' + inc.earlierSeal.day + ' seal of this folio has a different fingerprint. The sheet was swapped after sealing.',
        [locate('original', o, cite), { doc: 'ledger', quote: 'sealed ' + inc.earlierSeal.day + ': ' + inc.earlierSeal.pageHash.slice(0, 16) + '…  now: ' + inc.pageHash.slice(0, 16) + '…', start: -1, end: -1 }]));
    } else if (inc.verdict === 'unknown') {
      findings.push(finding('ledger', 'seal ledger', 'medium', 'Page was never sealed',
        'No seal exists for this page, so it cannot be shown to predate the dispute.', [locate('original', o, cite)]));
    }

    // 3. Signers against civil death records
    deed.signers.forEach(function (s) {
      var death = ctx.civilDeaths.filter(function (r) { return r.name === s; })[0];
      if (death && death.died < deed.date) {
        var years = parseInt(deed.date.slice(0, 4), 10) - parseInt(death.died.slice(0, 4), 10);
        var nameInDeed = o.indexOf(s) !== -1 ? s : s.replace('Jose', 'José');
        findings.push(finding('civil', 'civil death records', 'high', s + ' signed ' + years + ' years after his recorded death',
          death.record + ' records the death of ' + s + ' at ' + death.place + ' on ' + death.died + '. The deed has him appearing before the notary on ' + deed.date + '.',
          [locate('original', o, nameInDeed), { doc: 'civil', quote: death.record + ', died ' + death.died, start: -1, end: -1 }]));
      }
    });

    // 4 and 5. Currency, place names and land code forms; then the translation
    findings = findings.concat(anachronisms(deed), translationChecks(deed));

    var risk = Math.min(100, findings.reduce(function (sum, f) { return sum + WEIGHT[f.severity]; }, 0));
    var verdict = findings.some(function (f) { return f.severity === 'high'; }) ? 'Hold' :
      findings.some(function (f) { return f.severity === 'medium'; }) ? 'Review' : 'Proceed';
    return { deedId: deed.id, findings: findings, risk: risk, verdict: verdict, inclusion: inc };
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
    var date = opts.date || new Date().toISOString().slice(0, 10);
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
    result.findings.forEach(function (f, i) {
      var quote = f.evidence.map(function (e) { return '"' + e.quote + '" (' + e.doc + ')'; }).join('; ');
      lines.push((i + 1) + '. ' + f.title + '. ' + f.explanation + ' Evidence: ' + quote + '.');
    });
    lines.push('');
    lines.push('I request that the mutation be kept on hold, that the supporting deed (' + result.deedId.replace('DEED-', '') + ') be sent for forensic examination of its ink and paper, and that I be heard before any order is passed.');
    lines.push('');
    lines.push('Place: ' + (opts.place || '__________'));
    lines.push('Date: ' + date);
    lines.push('');
    lines.push('Signature: __________________');
    lines.push(owner.name);
    return { to: notice.office, subject: 'Objection to mutation ' + notice.mutationNo, body: lines.join('\n'), findings: result.findings.length };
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
    RULES: RULES,
    anachronisms: anachronisms,
    matchNotices: matchNotices, alertMessage: alertMessage, alertLangs: ALERT_LANGS,
    context: context,
    checkDeed: checkDeed,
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
