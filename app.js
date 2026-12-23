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
  function home() {
    var steps = [
      ['1', 'Watch', 'A mutation notice is posted for Lydia Menezes\'s land in Benaulim. She lives in Lisbon and would never see it. Selo matches it by ULPIN and prepares her alert with the hearing date.', '#/watch'],
      ['2', 'Verify', 'The mutation rests on a 1960 Portuguese deed. Selo checks the original against its translation and finds 7 problems, each pointing to the exact words.', '#/verify'],
      ['3', 'Desk', 'The Deputy Mamlatdar sees it at the top of the queue with a Hold verdict. One click holds it. Releasing it would need a second officer.', '#/desk'],
      ['4', 'Seal ledger', 'Livro 77 was sealed in 2019. Folio 33 first appears in 2024. The log shows the page changed after sealing, and a rewrite of the log is caught.', '#/ledger'],
      ['5', 'Objection', 'Selo drafts Lydia\'s objection to the Mamlatdar with the findings, ready for her to sign and file.', '#/objection']
    ];
    return [
      h('section', { class: 'hero', 'data-tour': 'hero' }, [
        h('h1', { text: 'A guard for Goa\'s land records' }),
        h('p', { class: 'lede', text: 'Goa\'s land-grab cases ran on forged Portuguese-era deeds, pages slipped into archive books and owners who lived abroad and never saw the notice. Selo watches for owners who can\'t, checks old deeds the way an expert would, and seals archive pages in a public log so a swapped page shows.' }),
        h('p', { class: 'principle', text: 'Selo flags, holds and explains. People decide title.' }),
        h('p', { class: 'hero-cta' }, [h('button', { type: 'button', class: 'btn big', 'data-tour-start': '', text: 'Start the guided demo' }), h('button', { type: 'button', class: 'btn big ghost', 'data-tour-start': 'auto', text: 'Play it for me' }), h('span', { class: 'sd', text: ' About two and a half minutes, fourteen steps.' })])
      ]),
      h('ol', { class: 'steps' }, steps.map(function (s) {
        return h('li', null, h('a', { href: s[3], class: 'step' }, [h('span', { class: 'num', text: s[0] }), h('span', { class: 'st', text: s[1] }), h('span', { class: 'sd', text: s[2] })]));
      })),
      section('Three agents and a ledger', null, [
        h('ul', { class: 'plain' }, [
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
        h('div', { class: 'scroll' }, h('table', null, [
          h('thead', null, h('tr', null, ['Mutation', 'Village, taluka', 'Survey', 'Applicant', 'Hearing', 'Watched owner'].map(function (t) { return h('th', { scope: 'col', text: t }); }))),
          h('tbody', null, D.notices.map(function (n) {
            return h('tr', { class: matched[n.mutationNo] ? 'hit' : '', 'data-tour': matched[n.mutationNo] === 'Lydia Menezes' ? 'watch-row' : null }, [
              h('td', { text: n.mutationNo }), h('td', { text: n.village + ', ' + n.taluka }), h('td', { text: n.survey }),
              h('td', { text: n.applicant }), h('td', { text: n.hearingOn }), h('td', { text: matched[n.mutationNo] || '—' })
            ]);
          }))
        ]))
      ]),
      formX(lydia.notice),
      section('The message Lydia gets in Lisbon', 'Matched by ' + lydia.matchedBy + '. Survey 112/4 next door is not matched.', [
        phone(lydia),
        next('#/verify', 'See what Selo found in the deed')
      ])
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
        h('div', { class: 'verdict', 'data-tour': 'verdict' }, [badge(r.verdict), h('span', { text: ' Risk ' + r.risk + ' of 100 · ' + r.findings.length + ' finding' + (r.findings.length === 1 ? '' : 's') + ' · ' + deed.office.replace('Cartorio', 'Cartório') + ', Livro ' + deed.livro + ', folha ' + deed.folio })]),
        h('div', { class: 'docs' }, [
          h('article', { class: 'doc' }, [h('h3', { text: 'Portuguese original' }), h('p', { lang: 'pt' }, highlighted(deed.original, 'original', r.findings))]),
          h('article', { class: 'doc' }, [h('h3', { text: 'Certified translation' }), h('p', null, highlighted(deed.translation, 'translation', r.findings))])
        ])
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
      ])
    ];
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
            if (st.status === 'Pending') action = h('button', { type: 'button', 'data-key': 'act-' + q.mutationNo, class: 'btn small' + (q.verdict === 'Hold' ? ' danger' : ''), onclick: function () { act(function () { desk.hold(q.mutationNo, actingOfficer, q.result.findings.length + ' findings'); }); }, text: 'Place hold', 'data-tour': lydiaRow ? 'desk-action' : null });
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
        desk.log.length ? h('div', { 'data-tour': 'audit' }, [h('h3', { text: 'Audit trail' }), h('ul', { class: 'plain log' }, desk.log.map(function (l) {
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

  var routes = { '': home, 'watch': watch, 'verify': verify, 'desk': desk_, 'ledger': ledgerView, 'objection': objection };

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

  window.addEventListener('hashchange', function () { if (parse().route === 'verify') activeFinding = null; render(); });
  render();
})();
