/* Selo demo interface: hash routes, plain DOM, no innerHTML. */
(function () {
  'use strict';
  var D = window.SeloData, S = window.Selo;
  var ledger = S.buildLedger(D);
  var ctx = S.context(D, ledger);
  var queue = S.deskQueue(D, ctx);
  var desk = S.createDesk(queue);
  var actingOfficer = D.officers[0].id;
  var main = document.getElementById('main');

  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    });
    (Array.isArray(kids) ? kids : kids === undefined ? [] : [kids]).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
    });
    return el;
  }

  function officerName(id) { var o = D.officers.filter(function (x) { return x.id === id; })[0]; return o ? o.name + ', ' + o.role : id; }
  function owner(id) { return D.watchlist.filter(function (o) { return o.id === id; })[0]; }
  function badge(verdict) { return h('span', { class: 'badge v-' + verdict.toLowerCase(), text: verdict }); }
  function short(hx) { return hx.slice(0, 12) + '…' + hx.slice(-6); }
  function section(title, lede, kids) {
    return h('section', { class: 'card' }, [h('h2', { text: title }), lede ? h('p', { class: 'lede', text: lede }) : null].concat(kids));
  }
  function next(href, label) { return h('p', { class: 'next' }, h('a', { class: 'btn', href: href, text: label })); }

  // ---------- Home ----------
  // The forged deed as Selo sees it: its own findings, numbered where they stand in the text.
  var HERO_NOTES = {
    index: 'The book index lists another deed here, and this page changed after the book was sealed',
    place: 'The capital was not called Panaji in 1960',
    civil: 'A death is on record in the seller\'s name, in 1952',
    forms: 'Forms I and XIV did not exist yet',
    currency: 'Rupias, after the escudo took over'
  };
  function markedDeed() {
    var deed = D.deeds['DEED-ILH-77-33'], r = S.checkDeed(deed, ctx), seen = {}, spots = [];
    r.findings.forEach(function (f) {
      if (!HERO_NOTES[f.id]) return;
      var e = f.evidence.filter(function (x) { return x.doc === 'original' && x.start >= 0; })[0];
      if (e && !seen[e.start]) { seen[e.start] = true; spots.push({ s: e.start, e: e.end, id: f.id, sev: f.severity }); }
    });
    spots.sort(function (x, y) { return x.s - y.s; });
    var out = [], pos = 0;
    spots.forEach(function (x, i) {
      out.push(deed.original.slice(pos, x.s), h('mark', { class: 'ink sev-' + x.sev + ' at' + (i + 1) }, [deed.original.slice(x.s, x.e), h('sup', { text: String(i + 1) })]));
      pos = x.e;
    });
    out.push(deed.original.slice(pos));
    return h('figure', { class: 'exhibit' }, [
      h('div', { class: 'paper' }, [
        h('p', { lang: 'pt', class: 'typed' }, out),
        h('p', { class: 'stamp', role: 'img', 'aria-label': 'Selo\'s verdict: ' + r.verdict + ', risk ' + r.risk + ' of 100' }, [h('span', { class: 'stamp-word', text: r.verdict }), h('span', { class: 'stamp-risk', text: 'risk ' + r.risk + ' / 100' })])
      ]),
      h('figcaption', null, [
        h('ol', { class: 'margin' }, spots.map(function (x) { return h('li', { text: HERO_NOTES[x.id] }); })),
        h('a', { href: '#/verify', text: 'See all ' + r.findings.length + ' findings on this fictional deed' }),
        h('a', { href: '#/years', text: 'Change its year yourself' })
      ])
    ]);
  }
  function home() {
    var steps = [
      ['1', 'Watch', 'A mutation notice is posted for Lydia Menezes\'s land in Benaulim. She lives in Lisbon and would never see it. Selo matches it by ULPIN and prepares her alert with the hearing date.', '#/watch'],
      ['2', 'Verify', 'The mutation rests on a 1960 Portuguese deed. Selo checks the original against its translation and finds 7 problems, each pointing to the exact words.', '#/verify'],
      ['3', 'Desk', 'The Deputy Mamlatdar sees it at the top of the queue with a Hold verdict. One click holds it. Releasing it would need a second officer.', '#/desk'],
      ['4', 'Seal ledger', 'Livro 77 was sealed in 2019. Folio 33 first appears in 2024. The log shows the page changed after sealing, and a rewrite of the log is caught.', '#/ledger'],
      ['5', 'Objection', 'Selo drafts Lydia\'s objection to the Mamlatdar with the findings, ready for her to sign and file.', '#/objection']
    ];
    return [
      h('section', { class: 'hero', 'data-tour': 'hero' }, [h('div', { class: 'hero-words' }, [
        h('h1', null, ['A guard for Goa\'s ', h('span', { class: 'marker', text: 'land records' })]),
        h('p', { class: 'lede', text: 'Goa\'s land-grab cases ran on forged Portuguese-era deeds, swapped archive pages and owners abroad who never saw the notice. Selo watches for those owners, checks old deeds the way an expert would, and seals archive pages so a swap shows.' }),
        h('p', { class: 'principle', text: 'Selo flags, holds and explains. People decide title.' }),
        h('p', { class: 'hero-cta' }, [h('button', { type: 'button', class: 'btn big', 'data-tour-start': '', text: 'Start the guided demo' }), h('button', { type: 'button', class: 'btn big ghost', 'data-tour-start': 'auto', text: 'Play it for me' }), h('span', { class: 'sd', text: ' About two and a half minutes, fourteen steps.' })]),
        h('p', { class: 'hero-film' }, h('a', { href: '/film', text: 'Watch the 72 second film' }))
      ]), markedDeed()]),
      h('ol', { class: 'steps' }, steps.map(function (s) {
        return h('li', null, h('a', { href: s[3], class: 'step' }, [h('span', { class: 'num', text: s[0] }), h('span', { class: 'st', text: s[1] }), h('span', { class: 'sd', text: s[2] })]));
      })),
      section('Three agents and a ledger', null, [
        h('ul', { class: 'agents' }, [
          h('li', null, [h('strong', { text: 'Watch' }), ' reads public mutation notices and matches them to an owner\'s watchlist, using ULPIN where it exists.']),
          h('li', null, [h('strong', { text: 'Verify' }), ' checks a deed against the archive index, the seal ledger, civil death records, Goa\'s currency history, place names and land code forms.']),
          h('li', null, [h('strong', { text: 'Desk' }), ' gives officers a queue sorted by risk. Holding takes one officer; releasing takes two.']),
          h('li', null, [h('strong', { text: 'Seal ledger' }), ' is an append-only Merkle log of archive pages with signed daily tree heads anyone can audit.'])
        ])
      ])
    ];
  }

  // ---------- Watch ----------
  function watch() {
    var alerts = S.matchNotices(D.notices, D.watchlist);
    var matched = {};
    alerts.forEach(function (a) { matched[a.notice.mutationNo] = a.owner; });
    var lydia = alerts.filter(function (a) { return a.owner === 'Lydia Menezes'; })[0];
    return [
      section('Watch: notices nobody abroad would see', 'Selo reads the public mutation notices (Form XIII) posted for each taluka and checks every one against owners who asked to be watched. Goa\'s land records portal already offers alerts by survey number. It tells you a notice exists; Selo tells you why it is suspicious and what to file. This demo uses synthetic notices.', [
        h('div', { class: 'scroll' }, h('table', { class: 'notices' }, [
          h('thead', null, h('tr', null, ['Mutation', 'Village, taluka', 'Survey', 'Applicant', 'Hearing', 'Watched owner'].map(function (t) { return h('th', { scope: 'col', text: t }); }))),
          h('tbody', null, D.notices.map(function (n) {
            return h('tr', { class: matched[n.mutationNo] ? 'hit' : '', 'data-tour': matched[n.mutationNo] === 'Lydia Menezes' ? 'watch-row' : null }, [
              h('td', { text: n.mutationNo }), h('td', { text: n.village + ', ' + n.taluka }), h('td', { text: n.survey }),
              h('td', { text: n.applicant }), h('td', { text: n.hearingOn }), h('td', { text: matched[n.mutationNo] || '—' })
            ]);
          }))
        ]))
      ]),
      h('div', { class: 'pair' }, [formX(lydia.notice),
      section('The message Lydia gets in Lisbon', 'Matched by ' + lydia.matchedBy + '. Survey 112/4 next door is not matched.', [
        phone(lydia),
        next('#/verify', 'See what Selo found in the deed')
      ])])
    ];
  }

  // The Mamlatdar's own notice, laid out after Form X, with where its copies went.
  function formX(n) {
    var f = n.formX;
    var body = 'Whereas ' + n.applicant + ' has reported the acquisition of rights by ' + n.nature.toLowerCase() + ' in respect of the land known as Bata Bhat, ' +
      'survey No. ' + n.survey + ' of village ' + n.village + ', taluka ' + n.taluka + ', and the same has been entered in the Register of Mutations (' + f.register + ') ' +
      'as mutation ' + n.mutationNo + ', notice is hereby given to the persons named below and to all persons interested in the said land that ' +
      'any objection to this mutation may be made in person or in writing before the undersigned at the hearing fixed on ' + n.hearingOn + ' at ' + f.hearingAt + ' in the ' + f.hearingPlace + '.';
    return section('The notice itself: Form X', 'The registering office\'s Form XIII intimation starts the mutation. The Mamlatdar then sends a Form X notice to everyone with an interest in the land (rule 10 of the 1969 Record of Rights Rules). Lydia\'s copy went by post to an address in Benaulim.', [
      h('div', { class: 'formx', 'data-tour': 'form-x' }, [
        h('p', { class: 'fx-form', text: 'FORM X' }),
        h('p', { class: 'fx-rule', text: '(See rule 10)' }),
        h('p', { class: 'fx-office', text: 'Office of the ' + n.office }),
        h('p', { class: 'fx-head', text: 'Notice of mutation' }),
        h('p', { class: 'fx-meta' }, [h('span', { text: 'No. ' + f.noticeNo }), h('span', { text: 'Date: ' + f.issuedOn })]),
        h('p', { class: 'fx-body', text: body }),
        h('p', { class: 'fx-to-h', text: 'To:' }),
        h('ol', { class: 'fx-to' }, f.to.map(function (t) { return h('li', { text: t }); })),
        h('p', { class: 'fx-sign', text: f.signedBy }),
        h('p', { class: 'fx-served' }, ['Served: ' + f.servedBy.join('; ') + '. ', h('strong', { text: 'Lydia lives in Lisbon, so neither copy reaches her.' })])
      ]),
      h('p', { class: 'fine', text: 'Layout follows Form X of the 1969 Rules. The wording is illustrative and every name and number here is fictional.' })
    ]);
  }

  // The alert on Lydia's phone, in English, Konkani or Marathi.
  var alertLang = 'en';
  function phone(a) {
    var msg = h('p', { class: 'msg', text: S.alertMessage(a, alertLang), lang: alertLang === 'en' ? null : alertLang });
    var tabs = h('div', { class: 'langs', role: 'group', 'aria-label': 'Alert language' }, S.alertLangs.map(function (l) {
      return h('button', {
        type: 'button', class: 'lang' + (l.code === alertLang ? ' on' : ''), 'aria-pressed': l.code === alertLang ? 'true' : 'false',
        lang: l.code === 'en' ? null : l.code, 'data-tour': l.code === 'gom' ? 'lang-gom' : null, text: l.label,
        onclick: function () {
          alertLang = l.code;
          msg.textContent = S.alertMessage(a, l.code);
          if (l.code === 'en') msg.removeAttribute('lang'); else msg.setAttribute('lang', l.code);
          Array.prototype.forEach.call(tabs.children, function (b) { var on = b === this; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }, this);
        }
      });
    }));
    return h('div', { class: 'phone-wrap' }, [
      tabs,
      h('div', { class: 'phone', 'data-tour': 'alert' }, [h('p', { class: 'from', text: 'Selo' }), msg]),
      h('p', { class: 'fine', text: 'Konkani and Marathi texts are drafts for a native speaker to check before any real use.' })
    ]);
  }

  // ---------- Verify ----------
  var activeFinding = null;
  function highlighted(text, doc, findings) {
    var ranges = [];
    findings.forEach(function (f) {
      f.evidence.forEach(function (e) { if (e.doc === doc && e.start >= 0) ranges.push({ s: e.start, e: e.end, id: f.id, sev: f.severity }); });
    });
    ranges.sort(function (a, b) { return a.s - b.s; });
    var out = [], pos = 0;
    ranges.forEach(function (r) {
      if (r.s < pos) return;
      out.push(text.slice(pos, r.s));
      out.push(h('mark', { class: 'sev-' + r.sev + (activeFinding === r.id ? ' active' : ''), 'data-f': r.id, text: text.slice(r.s, r.e) }));
      pos = r.e;
    });
    out.push(text.slice(pos));
    return out;
  }

  function verify(params) {
    var id = params.deed || 'DEED-ILH-77-33';
    var deed = D.deeds[id];
    var r = S.checkDeed(deed, ctx);
    var picker = h('div', { class: 'chips', role: 'group', 'aria-label': 'Choose a deed' }, Object.keys(D.deeds).map(function (k) {
      var d = D.deeds[k];
      return h('a', { class: 'chip' + (k === id ? ' on' : ''), href: '#/verify?deed=' + k, 'aria-current': k === id ? 'true' : null, text: 'Livro ' + d.livro + ' f.' + d.folio + ' (' + d.date.slice(0, 4) + ')' });
    }));
    return [
      section('Verify: reading the deed like an expert', 'Selo checks the Portuguese original and its certified translation. Each finding points to the words it is about.', [
        picker,
        h('p', null, h('a', { href: '#/scan', text: 'Read a deed from a scan instead' })),
        h('div', { class: 'verdict', 'data-tour': 'verdict' }, [badge(r.verdict), h('span', { text: ' Risk ' + r.risk + ' of 100 · ' + r.findings.length + ' finding' + (r.findings.length === 1 ? '' : 's') + ' · ' + deed.office.replace('Cartorio', 'Cartório') + ', Livro ' + deed.livro + ', folha ' + deed.folio })])
      ]),
      h('div', { class: 'work' }, [
        h('section', { class: 'card docs', 'aria-label': 'The deed', tabindex: '0' }, [
          h('article', { class: 'doc' }, [h('h3', { text: 'Portuguese original' }), h('p', { lang: 'pt' }, highlighted(deed.original, 'original', r.findings))]),
          h('article', { class: 'doc' }, [h('h3', { text: 'Certified translation' }), h('p', null, highlighted(deed.translation, 'translation', r.findings))])
        ]),
      section('Findings', r.findings.length ? 'Select a finding to mark its words in the deed.' : 'No problems found. The deed matches the index, its page matches its first seal, and its dates, money and names fit the period.', [
        h('ol', { class: 'findings' }, r.findings.map(function (f) {
          return h('li', { class: 'finding sev-' + f.severity + (activeFinding === f.id ? ' active' : ''), 'data-tour': 'finding-' + f.id }, [
            h('button', { type: 'button', class: 'ftitle', 'data-key': 'find-' + f.id, 'aria-pressed': activeFinding === f.id ? 'true' : 'false', onclick: function () { activeFinding = activeFinding === f.id ? null : f.id; render(); }, text: f.title }),
            h('p', { class: 'fmeta', text: f.check + ' · ' + f.severity }),
            h('p', { text: f.explanation }),
            basis(f),
            h('ul', { class: 'ev' }, f.evidence.map(function (e) { return h('li', null, [h('span', { class: 'evdoc', text: e.doc }), ' ', h('q', { text: e.quote })]); }))
          ]);
        })),
        r.verdict === 'Hold' ? next('#/desk', 'Send to the officer\'s desk') : null
      ])])
    ];
  }

  // ---------- Read a scan ----------
  var SAMPLES = [
    { file: 'forged-clean', thumb: 'samples/thumb-forged-clean.jpg', label: 'Forged deed, clean page' },
    { file: 'forged-worn', thumb: 'samples/thumb-forged-worn.jpg', label: 'Forged deed, worn page' },
    { file: 'forged-bad', thumb: 'samples/thumb-forged-bad.jpg', label: 'Forged deed, badly worn' },
    { file: 'genuine-worn', thumb: 'samples/thumb-genuine-worn.jpg', label: 'Genuine deed, worn page' }
  ];
  var FIELDS = [['office', 'Office'], ['livro', 'Book'], ['folio', 'Folio'], ['date', 'Date'], ['survey', 'Survey number'], ['area', 'Area']];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var PAGE_WIDTH = 1240;
  var scan = { phase: 'idle' }, activeMark = null;

  function say(text) { document.getElementById('live').textContent = text; }
  function longDate(iso) { var p = iso.split('-'); return +p[2] + ' ' + MONTHS[p[1] - 1] + ' ' + p[0]; }
  function shown(key, value) {
    if (key === 'date') return longDate(value);
    if (key === 'area') return value.toLocaleString('en-IN') + ' m²';
    if (key === 'office') return value.replace(/^cartorio notarial/, 'Cartório Notarial').replace(/(^|\s)(d[aeo]s?)\s(\S)/, function (m, a, b, c) { return a + b + ' ' + c.toUpperCase(); });
    return String(value);
  }

  // Draw the picture upright and no wider than the reader needs, so a phone photo uploads quickly.
  async function toPage(blob) {
    var bmp;
    try { bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' }); }
    catch (e) { throw new Error('Selo could not open that file. Use a JPEG, PNG or WebP picture.'); }
    var canvas = document.createElement('canvas');
    canvas.width = Math.min(PAGE_WIDTH, bmp.width);
    canvas.height = Math.round(bmp.height * canvas.width / bmp.width);
    canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
    var small = /^image\/(jpeg|png|webp)$/.test(blob.type) && bmp.width <= PAGE_WIDTH && blob.size < 1.5e6;
    return { canvas: canvas, send: small ? blob : await new Promise(function (done) { canvas.toBlob(done, 'image/jpeg', 0.92); }) };
  }

  async function ask(blob) {
    var stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, 60000);
    try {
      var res = await fetch('/api/read', { method: 'POST', headers: { 'Content-Type': blob.type }, body: blob, signal: stop.signal });
      var body = await res.json().catch(function () { return {}; });
      if (!res.ok || !body.read) { var err = new Error(body.error || 'The reading service did not answer.'); err.final = res.status === 422 || res.status === 413; throw err; }
      return body.read;
    } catch (e) {
      if (e.name === 'AbortError' || e instanceof TypeError) throw new Error('The reading service did not answer.');
      throw e;
    } finally { clearTimeout(timer); }
  }

  async function readPage(getBlob, sample) {
    var mine = scan = { phase: 'reading', sample: sample, confirmed: {}, typed: {}, again: function () { readPage(getBlob, sample); } };
    activeMark = null;
    say('Reading the page. This can take up to half a minute.');
    render();
    try {
      var page = await toPage(await getBlob());
      if (scan !== mine) return;
      mine.canvas = page.canvas;
      render();
      try { mine.read = await ask(page.send); }
      catch (e) {
        if (!sample || e.final) throw e;
        // Only the built-in samples have a stored reading, and it is always labelled as one.
        var kept = await fetch('samples/recorded.json').then(function (r) { return r.json(); }).catch(function () { return null; });
        if (!kept || !kept.reads[sample]) throw e;
        mine.read = kept.reads[sample]; mine.recordedOn = kept.recordedOn;
      }
      if (scan !== mine) return;
      judge(mine);
    } catch (e) {
      if (scan !== mine) return;
      mine.phase = 'error'; mine.error = e instanceof TypeError ? 'Selo could not reach the server. Check your connection.' : e.message;
      say(mine.error);
    }
    render();
    // The button that started this was switched off meanwhile, so give the keyboard somewhere to go.
    var next = document.activeElement === document.body && main.querySelector('[data-key="outcome"]');
    if (next) next.focus({ preventScroll: true });
  }

  // The same rules run on the server and here, so a person's correction can be applied at once.
  function judge(s) {
    s.result = S.checkScan(s.read, ctx, s.confirmed);
    s.phase = 'done';
    var n = s.result.findings.length;
    say(SCAN_VERDICT[s.result.verdict][0] + '. ' + (n === 1 ? '1 finding.' : n + ' findings.'));
  }

  var SCAN_VERDICT = {
    Hold: ['Hold', 'At least one strong finding. An officer should look before this deed is relied on.'],
    Review: ['Review', 'Something does not fit. Each point may have an innocent explanation.'],
    Unread: ['Could not judge', 'Part of this page was not clear enough. The list below says which part. Fill it in from the page, or try a sharper scan.'],
    Proceed: ['Nothing found', 'No problem in the checks Selo could run on this page. That does not prove the deed is genuine.']
  };

  // One box for each line of a finding's words.
  function lineBoxes(boxes) {
    var out = [];
    boxes.forEach(function (b) {
      var last = out[out.length - 1];
      if (last && b[0] >= last[0] && Math.min(b[3], last[3]) - Math.max(b[1], last[1]) > (b[3] - b[1]) / 2) { last[2] = Math.max(last[2], b[2]); last[1] = Math.min(last[1], b[1]); last[3] = Math.max(last[3], b[3]); }
      else out.push(b.slice());
    });
    return out;
  }

  function pickMark(key) {
    activeMark = activeMark === key ? null : key;
    render();
    var el = activeMark && document.querySelector('.box.on');
    if (el) el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  function pageView(s) {
    var marks = [], tags = [];
    function add(key, label, cls, boxes) {
      lineBoxes(boxes).forEach(function (b, i) {
        var m = h('div', { class: 'box ' + cls + (activeMark === key ? ' on' : ''), onclick: function () { pickMark(key); } });
        if (label && i === 0) {
          var tag = h('div', { class: 'spot ' + cls + (activeMark === key ? ' on' : ''), text: label, onclick: function () { pickMark(key); } });
          tag.at = (b[1] + b[3]) / 2 / s.read.height;
          tags.push(tag);
        }
        var pad = 5, w = s.read.width, t = s.read.height;
        m.style.left = 100 * (b[0] - pad) / w + '%'; m.style.top = 100 * (b[1] - pad) / t + '%';
        m.style.width = 100 * (b[2] - b[0] + 2 * pad) / w + '%'; m.style.height = 100 * (b[3] - b[1] + 2 * pad) / t + '%';
        marks.push(m);
      });
    }
    if (s.phase === 'done') {
      FIELDS.forEach(function (f) { var v = s.read[f[0]]; if (v && !v.sure && s.confirmed[f[0]] === undefined) add('field-' + f[0], null, 'doubt', v.boxes); });
      // Strongest last, so a shared box takes its colour.
      s.result.findings.map(function (f, i) { return [f, i]; }).reverse().forEach(function (x) { add(x[0].id + x[1], String(x[1] + 1), 'sev-' + x[0].severity, x[0].evidence[0].boxes || []); });
    }
    if (s.canvas) { s.canvas.setAttribute('role', 'img'); s.canvas.setAttribute('aria-label', 'The scanned page'); }
    return h('div', { class: 'sheet' + (tags.length ? ' numbered' : '') }, [
      h('div', { class: 'gutter', 'aria-hidden': 'true' }, tags),
      h('div', { class: 'page' + (s.phase === 'reading' ? ' reading' : '') }, [s.canvas || h('div', { class: 'blank' }), h('div', { class: 'marks', 'aria-hidden': 'true' }, marks)])
    ]);
  }
  // Numbers sit beside the page, level with their line, and are moved down when two would touch.
  function placeTags() {
    var g = main.querySelector('.gutter'), next = 0;
    if (!g) return;
    Array.prototype.slice.call(g.children).sort(function (a, b) { return a.at - b.at || a.textContent - b.textContent; }).forEach(function (t) {
      var top = Math.max(next, t.at * g.offsetHeight - t.offsetHeight / 2);
      t.style.top = top + 'px';
      next = top + t.offsetHeight + 2;
    });
  }

  var OFFICES = Object.keys(D.archiveIndex).map(function (k) { return k.split('|')[0].toLowerCase(); }).filter(function (o, i, a) { return a.indexOf(o) === i; });
  function fixInput(s, key, value) {
    var el;
    if (key === 'office') el = h('select', { id: 'fix-' + key }, OFFICES.concat('another office').map(function (o) { return h('option', { value: o, text: shown('office', o) }); }));
    else if (key === 'date') el = h('input', { id: 'fix-' + key, type: 'date', required: true, min: '1800-01-01', max: '2099-12-31' });
    else el = h('input', { id: 'fix-' + key, type: 'text', inputmode: 'numeric', autocomplete: 'off', required: true, pattern: '[0-9]{1,4}(-[A-Z])?', title: 'A number, such as 77 or 77-B' });
    if (value !== null && value !== undefined) el.value = value;
    if (key === 'office' && el.selectedIndex === -1) el.value = 'another office';
    // What someone typed must survive the page being drawn again.
    el.addEventListener('input', function () { s.typed[key] = el.value; });
    return el;
  }

  // Any value can be corrected, also one Selo is sure of, because the reader can be wrong.
  function fieldRow(s, key, label) {
    var f = s.read[key], own = s.confirmed[key];
    var state = own !== undefined ? 'checked by you' : !f || f.value === null ? 'not read' : f.sure ? 'read clearly' : 'not sure';
    var value = own !== undefined ? own : f ? f.value : null;
    var form = null;
    if (key !== 'survey' && key !== 'area') {
      var doubt = /^not/.test(state), input = fixInput(s, key, s.typed[key] !== undefined ? s.typed[key] : value);
      form = h('form', { class: 'fix', onsubmit: function (e) {
        e.preventDefault();
        s.confirmed[key] = /^\d+$/.test(input.value) ? +input.value : input.value;
        delete s.typed[key];
        if (!doubt) { form.open = false; form.firstChild.focus(); }
        judge(s); render();
      } }, [
        h('label', { for: 'fix-' + key, text: 'Check it on the page' }), input, h('button', { class: 'btn small', type: 'submit', 'data-key': (doubt ? 'fix-' : 'save-') + key, text: 'Confirm' }),
        doubt && f ? h('button', { class: 'btn small ghost', type: 'button', 'data-key': 'show-' + key, onclick: function () { pickMark('field-' + key); }, text: 'Show me' }) : null
      ]);
      // Same key as the button it replaces, so keyboard focus stays on this row.
      if (!doubt) form = h('details', { class: 'change', 'data-key': 'change-' + key }, [h('summary', { 'data-key': 'fix-' + key }, ['Change', h('span', { class: 'vh', text: ' ' + label.toLowerCase() })]), form]);
    }
    return h('div', { class: 'row' }, [h('dt', { text: label }), h('dd', null, [h('span', { class: 'val', text: value === null ? '–' : shown(key, value) }), h('span', { class: 'state' + (/^not/.test(state) ? ' doubt' : ''), text: state }), form])]);
  }

  function scanResult(s) {
    var r = s.result, v = SCAN_VERDICT[r.verdict];
    return [
      s.recordedOn ? h('p', { class: 'recorded', text: 'Recorded run. The reading service did not answer, so this is what it returned for this sample on ' + longDate(s.recordedOn) + '.' }) : null,
      h('div', { class: 'verdict', tabindex: '-1', 'data-key': 'outcome' }, [h('span', { class: 'badge v-' + r.verdict.toLowerCase(), text: v[0] }), h('span', { text: v[1] })]),
      r.findings.length ? h('h3', { text: 'Findings' }) : null,
      h('ol', { class: 'findings' }, r.findings.map(function (f, i) {
        var key = f.id + i;
        return h('li', { class: 'finding sev-' + f.severity + (activeMark === key ? ' active' : '') }, [
          h('button', { type: 'button', class: 'ftitle', 'data-key': 'mark-' + key, 'aria-pressed': activeMark === key ? 'true' : 'false', onclick: function () { pickMark(key); }, text: (i + 1) + '. ' + f.title }),
          h('p', { text: f.explanation }),
          basis(f),
          h('ul', { class: 'ev' }, f.evidence.map(function (e) { return h('li', null, [h('span', { class: 'evdoc', text: e.doc }), ' ', h('q', { text: e.quote })]); }))
        ]);
      })),
      h('h3', { text: 'What Selo read' }),
      h('dl', { class: 'read' }, FIELDS.map(function (f) { return fieldRow(s, f[0], f[1]); }).concat(h('div', { class: 'row' }, [
        h('dt', { text: 'Names' }), h('dd', null, s.read.people.length ? s.read.people.map(function (p) { return h('div', null, [h('span', { class: 'val', text: p.value }), h('span', { class: 'state' + (p.sure ? '' : ' doubt'), text: p.sure ? 'read clearly' : 'not sure' })]); }) : h('span', { class: 'state doubt', text: 'not read' }))
      ]))),
      r.unread.length || r.skipped.length ? h('h3', { text: 'What Selo could not check' }) : null,
      h('ul', { class: 'plain' }, r.unread.map(function (u) { return h('li', { text: u.title + ': possible, but the words were too faint to rely on.' }); })
        .concat(r.skipped.map(function (k) { return h('li', { text: k.check + ': ' + k.why + '.' }); })))
    ];
  }

  function scanView() {
    var s = scan, busy = s.phase === 'reading';
    var file = h('input', { id: 'scan-file', type: 'file', accept: 'image/jpeg,image/png,image/webp', disabled: busy, onchange: function (e) { var f = e.target.files[0]; if (f) readPage(function () { return Promise.resolve(f); }); } });
    var drop = h('label', { class: 'drop' + (busy ? ' off' : ''), for: 'scan-file' }, [file, h('strong', { text: 'Choose a picture' }), h('span', { text: ' or drop one here. JPEG, PNG or WebP.' })]);
    drop.addEventListener('dragover', function (e) { e.preventDefault(); if (!busy) drop.classList.add('over'); });
    drop.addEventListener('dragleave', function () { drop.classList.remove('over'); });
    drop.addEventListener('drop', function (e) {
      e.preventDefault(); drop.classList.remove('over');
      var f = e.dataTransfer && e.dataTransfer.files[0];
      if (f && !busy) readPage(function () { return Promise.resolve(f); });
    });
    function sampleButton(x) {
      return h('button', { type: 'button', class: 'sample' + (s.sample === x.file ? ' on' : ''), disabled: busy, 'data-key': 'sample-' + x.file, 'aria-pressed': s.sample === x.file ? 'true' : 'false', onclick: function () {
        readPage(function () { return fetch('samples/' + x.file + '.jpg').then(function (r) { if (!r.ok) throw new TypeError(); return r.blob(); }); }, x.file);
      } }, [h('img', { src: x.thumb, alt: '', width: '320', height: '221' }), h('span', { text: x.label })]);
    }
    var body = null;
    if (busy) body = h('div', { class: 'scan' }, [pageView(s), h('div', null, h('p', { class: 'lede', text: 'Reading the page four times and comparing the results. This can take up to half a minute.' }))]);
    else if (s.phase === 'error') body = h('div', { class: 'proof bad' }, [h('h3', { text: 'That page was not read' }), h('p', { text: s.error }), h('button', { type: 'button', class: 'btn small', 'data-key': 'outcome', onclick: s.again, text: 'Try again' })]);
    else if (s.phase === 'done') body = h('div', { class: 'scan' }, [pageView(s), h('div', null, scanResult(s))]);
    return [
      section('Read a scan', 'Selo reads a typed Portuguese deed from a picture, then runs its rules on the words it read. If a word is unclear, Selo says so instead of guessing. Handwriting is not supported.', [
        h('div', { class: 'samples', role: 'group', 'aria-label': 'Try a synthetic deed' }, SAMPLES.map(sampleButton)),
        drop,
        h('p', { class: 'note', text: 'This is a prototype, so please do not send real documents. The picture is read on Selo\'s server and is not saved. The archive index, seals and death records it is compared with are fictional.' })
      ]),
      body ? h('section', { class: 'card', 'aria-busy': busy ? 'true' : null }, body) : null
    ].filter(Boolean);
  }

  // Why a rule can be trusted, and what else could explain the match.
  function basis(f) {
    var b = f.basis;
    if (!b) return null;
    return h('details', { class: 'basis', 'data-key': 'basis-' + f.id }, [
      h('summary', null, ['Source and exceptions', h('span', { class: 'vh', text: ': ' + f.title })]),
      h('p', { text: 'Confidence in this check: ' + b.confidence + '.' + (b.date ? ' Key date: ' + b.date + '.' : '') }),
      h('p', { text: 'Could also be explained by: ' + b.exceptions }),
      b.source ? h('p', null, h('a', { href: b.source, target: '_blank', rel: 'noopener noreferrer', text: 'Open the source' })) : null
    ]);
  }

  // ---------- Try a year ----------
  // One deed, any year: the visitor turns the dial and the engine's dated rules answer.
  function yearsView(params) {
    var Y = window.SeloYears, sample = Y.sample(D.deeds['DEED-ILH-77-33']);
    var asked = parseInt(params.y, 10), year = asked >= Y.FROM && asked <= Y.TO ? asked : 1960;
    var on = {}, text = sample, own = false, cells, drawn = null, timer = null, typing = null;

    var num = h('output', { class: 'yr-num', for: 'yr' });
    var tally = h('p', { class: 'yr-tally' });
    var said = h('p', { class: 'vh', role: 'status', 'aria-live': 'polite' });
    var range = h('input', { type: 'range', id: 'yr', min: Y.FROM, max: Y.TO, step: 1, value: year, 'aria-describedby': 'yr-quiet',
      oninput: function () { stop(); year = +range.value; show(); }, onchange: say });
    var bars = h('div', { class: 'yr-bars', 'aria-hidden': 'true' });
    var quiet = h('p', { class: 'yr-quiet', id: 'yr-quiet' });
    var play = h('button', { type: 'button', class: 'btn ghost small', onclick: function () { if (timer) stop(); else start(); }, text: 'Play 1945 to 1975' });
    var paper = h('p', { class: 'typed', lang: 'pt' });
    var list = h('div', { class: 'yr-list' });
    var chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Mend the words' }, Y.SWAPS.map(function (s) {
      return h('button', { type: 'button', class: 'chip', 'aria-pressed': 'false', 'data-swap': s.id, onclick: function () {
        stop(); on[s.id] = !on[s.id]; text = Y.swap(sample, on); box.value = text; fresh(); say();
      }, text: s.label + ' → ' + s.to });
    }));
    var box = h('textarea', { id: 'yr-text', rows: 7, maxlength: Y.MAX, lang: 'pt', spellcheck: 'false', 'aria-describedby': 'yr-text-note', oninput: function () {
      stop(); clearTimeout(typing);
      typing = setTimeout(function () { text = box.value; own = true; on = {}; fresh(); say(); }, 200);
    } });
    box.value = text;
    var back = h('button', { type: 'button', class: 'btn ghost small', onclick: function () { stop(); clearTimeout(typing); own = false; on = {}; text = sample; box.value = text; fresh(); say(); }, text: 'Put the sample back' });

    function stop() { if (timer) { clearInterval(timer); timer = null; play.textContent = 'Play 1945 to 1975'; say(); } }
    function start() {
      year = 1945; show(); play.textContent = 'Stop';
      timer = setInterval(function () {
        if (!document.body.contains(range)) { clearInterval(timer); timer = null; return; }
        if (year >= 1975) { stop(); return; }
        year += 1; show();
      }, 260);
    }
    function count(n) { return n === 0 ? 'nothing out of its time' : n === 1 ? '1 thing out of its time' : n + ' things out of their time'; }
    function say() { if (!timer) said.textContent = year + ': ' + (text.trim() ? count(cells[year - Y.FROM].count) : 'no words to check') + '.'; }
    function fresh() {
      cells = Y.strip(text); drawn = null;
      bars.replaceChildren.apply(bars, cells.map(function (c) { return h('i', { class: c.count ? 'n' + Math.min(c.count, 4) + ' w-' + c.worst : 'n0' }); }));
      Array.prototype.forEach.call(chips.children, function (b) {
        var is = !!on[b.getAttribute('data-swap')];
        b.classList.toggle('on', is); b.setAttribute('aria-pressed', is ? 'true' : 'false'); b.disabled = own;
      });
      back.hidden = !own;
      quiet.textContent = text.trim() ? Y.quietLine(cells) : 'Type some words from a deed, or put the sample back.';
      show();
    }
    function show() {
      var i = year - Y.FROM, c = cells[i], found = Y.at(text, year), key = found.map(function (f) { return f.id + f.title; }).join('|');
      range.value = year; num.textContent = year;
      range.setAttribute('aria-valuetext', year + ', ' + count(c.count));
      tally.textContent = text.trim() ? count(c.count) : 'no words to check';
      tally.className = 'yr-tally' + (c.count ? ' w-' + c.worst : '');
      Array.prototype.forEach.call(bars.children, function (b, n) { b.classList.toggle('now', n === i); });
      if (key !== drawn) {
        paper.replaceChildren.apply(paper, text.trim() ? highlighted(text, 'original', found) : ['(empty)']);
        drawn = key;
      }
      var open = Array.prototype.map.call(list.querySelectorAll('details[open]'), function (d) { return d.getAttribute('data-key'); });
      list.replaceChildren(found.length ? h('ul', { class: 'findings' }, found.map(function (f) {
        return h('li', { class: 'finding sev-' + f.severity }, [h('h3', { class: 'yr-t', text: f.title }), h('p', { class: 'fmeta', text: f.check + ' · ' + f.severity }), h('p', { text: f.explanation }), basis(f)]);
      })) : calm());
      list.querySelectorAll('details').forEach(function (d) { if (open.indexOf(d.getAttribute('data-key')) !== -1) d.open = true; });
    }
    function calm() {
      if (!text.trim()) return h('div', { class: 'yr-calm' }, h('p', { text: 'There are no words to check yet.' }));
      var mended = !own && Y.SWAPS.every(function (s) { return on[s.id]; });
      return h('div', { class: 'yr-calm' }, [
        h('p', null, h('strong', { text: mended ? 'The words now pass in ' + year + '. The forgery still does not.' : 'No dated rule objects in ' + year + '.' })),
        h('p', { text: mended ? 'The book index lists another deed on this page, the page changed after its book was sealed, and the seller has a death on record in 1952. Words are one of Selo\'s checks, not the only one.'
          : 'That does not make a deed genuine. Selo also checks the book index, the page seal and the death records.' }),
        own ? null : h('p', null, h('a', { href: '#/verify', text: 'See every check on this deed' }))
      ]);
    }

    fresh();
    return [
      section('Change the year and the same words turn suspicious', 'The deed below never changes. Move its year and Selo marks the words that do not belong to that time.', [
        h('div', { class: 'yr-dial' }, [
          h('div', { class: 'yr-head' }, [h('label', { for: 'yr', text: 'If this deed were dated' }), num, tally, play]),
          h('div', { class: 'yr-strip' }, [bars, range]),
          h('div', { class: 'yr-axis', 'aria-hidden': 'true' }, [1900, 1920, 1940, 1960, 1980, 2000].map(function (y) { return h('span', { class: 'y' + y, text: String(y) }); })),
          quiet, said,
          h('div', { class: 'yr-mend' }, [h('p', { class: 'fine', text: 'Now play the forger. Mend each word for 1960 and watch which years are left.' }), chips])
        ])
      ]),
      h('div', { class: 'yr-work' }, [
        h('section', { class: 'card', 'aria-label': 'The deed' }, [
          h('div', { class: 'paper yr-paper' }, paper),
          h('details', { class: 'basis' }, [
            h('summary', { text: 'Type your own words' }),
            h('label', { class: 'vh', for: 'yr-text', text: 'Deed text in Portuguese' }), box,
            h('p', { class: 'fine', id: 'yr-text-note', text: 'Up to ' + Y.MAX + ' characters. The rules read Portuguese deeds. What you type stays in this browser.' }), back
          ])
        ]),
        h('section', { class: 'card' }, [h('h2', { text: 'What Selo says' }), list])
      ]),
      h('p', { class: 'fine', text: 'Fictional deed. Each year is read as its 1 July. Only the dated word rules run on this page.' })
    ];
  }

  // ---------- Desk ----------
  function desk_() {
    var sel = h('select', { id: 'officer', 'data-key': 'officer', onchange: function (e) { actingOfficer = e.target.value; render(); } }, D.officers.map(function (o) {
      return h('option', { value: o.id, selected: o.id === actingOfficer ? true : null, text: o.name + ', ' + o.role });
    }));
    var msg = h('p', { class: 'status', role: 'status', 'aria-live': 'polite' });
    function act(fn) { try { fn(); render(); } catch (err) { msg.textContent = err.message + '.'; } }
    return [
      section('Desk: the officer\'s queue', 'Sorted by risk. Holding a mutation is one click. Releasing a held mutation needs a second officer, so no single person can wave a forged deed through.', [
        h('p', { class: 'field' }, [h('label', { for: 'officer', text: 'Acting as ' }), sel]),
        msg,
        h('div', { class: 'scroll' }, h('table', { class: 'desk' }, [
          h('thead', null, h('tr', null, ['Mutation', 'Applicant', 'Risk', 'Verdict', 'Status', 'Action'].map(function (t) { return h('th', { scope: 'col', text: t }); }))),
          h('tbody', null, queue.map(function (q) {
            var st = desk.state(q.mutationNo);
            var action;
            var lydiaRow = q.mutationNo === D.notices[0].mutationNo;
            if (st.status === 'Pending') action = h('button', { type: 'button', 'data-key': 'act-' + q.mutationNo, class: 'btn small' + (q.verdict === 'Hold' ? ' danger' : ' ghost'), onclick: function () { act(function () { desk.hold(q.mutationNo, actingOfficer, q.result.findings.length + ' findings'); }); }, text: 'Place hold', 'data-tour': lydiaRow ? 'desk-action' : null });
            else if (st.status === 'Held') action = h('button', { type: 'button', 'data-key': 'act-' + q.mutationNo, class: 'btn small ghost', onclick: function () { act(function () { desk.requestRelease(q.mutationNo, actingOfficer); }); }, text: 'Request release' });
            else if (st.status === 'Release requested') action = h('button', { type: 'button', 'data-key': 'act-' + q.mutationNo, class: 'btn small ghost', onclick: function () { act(function () { desk.approveRelease(q.mutationNo, actingOfficer); }); }, text: 'Approve release' });
            else action = h('span', { 'data-key': 'act-' + q.mutationNo, tabindex: '-1', text: 'Released' });
            return h('tr', { 'data-tour': lydiaRow ? 'desk-row' : null }, [
              h('td', null, [h('a', { href: '#/verify?deed=' + q.deedId, text: q.mutationNo }), h('div', { class: 'sub', text: q.notice.village + ', ' + q.notice.taluka + ' · ' + q.notice.nature })]),
              h('td', { text: q.notice.applicant }),
              h('td', { 'data-label': 'Risk' }, h('span', { class: 'risk', text: String(q.risk) })),
              h('td', { 'data-label': 'Verdict' }, badge(q.verdict)),
              h('td', { 'data-label': 'Status', text: st.status + (st.heldBy ? ' by ' + officerName(st.heldBy).split(',')[0] : '') }),
              h('td', null, action)
            ]);
          }))
        ])),
        desk.log.length ? h('div', { class: 'audit', 'data-tour': 'audit' }, [h('h3', { text: 'Audit trail' }), h('ul', { class: 'plain log' }, desk.log.map(function (l) {
          return h('li', { text: l.at.replace('T', ' ').slice(0, 19) + ' · ' + l.mutationNo + ' · ' + l.action.replace('-', ' ') + ' · ' + officerName(l.officer) });
        }))]) : null,
        next('#/ledger', 'See how the changed page was caught')
      ])
    ];
  }

  // ---------- Ledger ----------
  var rewrite = null;
  function ledgerView() {
    var forged = S.verifyInclusion(ledger, D.forgedPage);
    var genuine = S.verifyInclusion(ledger, { office: 'Cartorio Notarial das Ilhas', livro: 77, folio: 32, content: D.pageContent('Cartorio Notarial das Ilhas', 77, 32) });
    var heads = ledger.heads;
    function resultBox(title, r, ok) {
      return h('div', { class: 'proof ' + (ok ? 'ok' : 'bad'), 'data-tour': ok ? 'ledger-genuine' : 'ledger-forged' }, [
        h('h3', { text: title }),
        h('p', { text: ok ? 'Sealed on ' + r.sealedOn + '. Inclusion proof of ' + r.proof.length + ' hashes checks out against today\'s signed head.' :
          'Livro 77 was sealed on ' + r.bookDigitisedOn + '. This page matches only a seal from ' + r.sealedOn + '. The ' + r.earlierSeal.day + ' seal of folio 33 has a different fingerprint, so the page image changed after it was sealed.' }),
        h('p', { class: 'mono', text: 'page fingerprint ' + short(r.pageHash) + (r.earlierSeal ? '   ·   2019 seal ' + short(r.earlierSeal.pageHash) : '') })
      ]);
    }
    return [
      section('Seal ledger: pages that cannot be swapped quietly', 'Each scanned archive page gets a fingerprint in an append-only Merkle log. Every day the log publishes a signed tree head. Anyone holding an old head can check the log only grew.', [
        h('div', { class: 'scroll' }, h('table', null, [
          h('thead', null, h('tr', null, ['Day', 'Log size (pages)', 'Tree head', 'Signature'].map(function (t) { return h('th', { scope: 'col', text: t }); }))),
          h('tbody', null, heads.map(function (hd) {
            return h('tr', null, [h('td', { text: hd.day }), h('td', { text: String(hd.size) }), h('td', { class: 'mono', text: short(hd.root) }), h('td', { text: S.verifyHeadSignature(hd, ledger.key) ? 'valid' : 'invalid' })]);
          }))
        ])),
        h('p', { class: 'note', text: 'Demo signatures use HMAC with a published test key. Production would sign heads with an Ed25519 key held in a hardware module and mirror them to independent witnesses.' })
      ]),
      section('Checking two pages of Livro 77', null, [
        resultBox('Folio 32: genuine', genuine, true),
        resultBox('Folio 33: the deed Sunvista relies on', forged, false)
      ]),
      section('What if an insider rewrites the 2019 seal?', 'The insider holds the signing key, changes the 2019 fingerprint of folio 33 to match the forged sheet, and re-signs the whole log.', [
        h('button', { type: 'button', class: 'btn danger', 'data-key': 'rewrite', 'data-tour': 'rewrite-btn', onclick: function () { rewrite = S.rewriteDemo(ledger, D); render(); }, text: 'Try the rewrite' }),
        rewrite ? h('div', { class: 'proof bad', role: 'status', 'data-tour': 'rewrite-result' }, [
          h('h3', { text: 'Rewrite caught' }),
          h('p', { text: rewrite.explanation }),
          h('ul', { class: 'plain' }, [
            h('li', { text: 'Consistency with the ' + rewrite.publishedHead.day + ' head (' + rewrite.publishedHead.size + ' pages): ' + (rewrite.consistencyOk ? 'passes' : 'fails') }),
            h('li', { text: 'Signature on the rebuilt head: ' + (rewrite.signatureOk ? 'valid, because the insider holds the key. A signature alone would not catch this.' : 'invalid') }),
            h('li', { class: 'mono', text: 'published ' + short(rewrite.publishedHead.root) + '  vs  rebuilt ' + short(rewrite.attackerHead.root) })
          ])
        ]) : null,
        next('#/objection', 'Draft Lydia\'s objection')
      ])
    ];
  }

  // ---------- Objection ----------
  function objection() {
    var o = owner('OWN-001');
    var notice = D.notices[0];
    var r = S.checkDeed(D.deeds['DEED-ILH-77-33'], ctx);
    var draft = S.draftObjection(o, notice, r, { place: 'Lisbon' });
    var status = h('span', { class: 'status', role: 'status', 'aria-live': 'polite' });
    return [
      section('Objection, ready to sign and file', 'Selo drafts the owner\'s objection with the findings and their evidence. Lydia reads it, signs it and files it herself or through her lawyer. Selo never files on anyone\'s behalf.', [
        h('pre', { class: 'letter', tabindex: '0', 'data-tour': 'letter', text: draft.body }),
        h('p', null, [h('button', { type: 'button', class: 'btn', onclick: function () {
          if (navigator.clipboard) navigator.clipboard.writeText(draft.body).then(function () { status.textContent = ' Copied.'; }, function () { status.textContent = ' Copy failed. Select the text instead.'; });
        }, text: 'Copy the draft' }), status])
      ])
    ];
  }

  function notFound() { return [section('Page not found', null, [next('#/', 'Back to the start')])]; }

  var routes = { '': home, 'watch': watch, 'verify': verify, 'years': yearsView, 'scan': scanView, 'desk': desk_, 'ledger': ledgerView, 'objection': objection };

  function parse() {
    var raw = location.hash.replace(/^#\/?/, '');
    var parts = raw.split('?');
    var params = {};
    (parts[1] || '').split('&').forEach(function (kv) { if (!kv) return; var p = kv.split('='); params[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); });
    return { route: parts[0], params: params };
  }

  var lastRoute = null;
  function render() {
    var p = parse();
    var view = routes.hasOwnProperty(p.route) ? routes[p.route] : notFound;
    if (p.route !== 'verify' && p.route !== lastRoute) activeFinding = null;
    // Drawing again must not close an open panel or lose the reader's place.
    var same = p.route === lastRoute, focused = same && document.activeElement ? document.activeElement.getAttribute('data-key') : null;
    var open = same ? Array.prototype.map.call(main.querySelectorAll('details[open][data-key]'), function (d) { return d.getAttribute('data-key'); }) : [];
    var nodes = view(p.params);
    main.replaceChildren.apply(main, nodes);
    placeTags();
    var deedCard = main.querySelector('.work .docs'), marked = deedCard && deedCard.querySelector('mark.active');
    if (marked && deedCard.scrollHeight > deedCard.clientHeight) deedCard.scrollTop = Math.max(0, marked.getBoundingClientRect().top - deedCard.getBoundingClientRect().top - 80);
    main.querySelectorAll('[data-key]').forEach(function (el) {
      var k = el.getAttribute('data-key');
      if (open.indexOf(k) !== -1) el.open = true;
      if (focused && k === focused) el.focus({ preventScroll: true });
    });
    document.querySelectorAll('nav a').forEach(function (a) {
      if (a.getAttribute('href') === '#/' + p.route) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if (p.route !== lastRoute) { window.scrollTo(0, 0); if (lastRoute !== null) main.focus({ preventScroll: true }); }
    lastRoute = p.route;
  }

  window.addEventListener('resize', placeTags);
  window.addEventListener('hashchange', function () { if (parse().route === 'verify') activeFinding = null; render(); });
  render();
})();
