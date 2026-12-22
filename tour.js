/* Selo guided demo: spotlight, arrow and captions over the live pages. Plain DOM, no innerHTML. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SeloTour = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Each step opens a page, may press one real button, then points at one element.
  var STEPS = [
    { route: '#/', target: ['[data-tour="hero"]'], title: 'One case, start to finish',
      text: 'Goa\'s land-grab cases ran on forged Portuguese-era deeds and owners who lived abroad. Follow one fictional owner, Lydia Menezes, through Selo.' },
    { route: '#/watch', target: ['[data-tour="watch-row"]'], title: 'A notice nobody abroad would see',
      text: 'Sunvista Realty LLP has applied to mutate survey 112/3 in Benaulim. Lydia owns it but lives in Lisbon, and the notice is only posted in Goa.' },
    { route: '#/watch', target: ['[data-tour="form-x"]'], title: 'The official notice went to Benaulim',
      text: 'The Mamlatdar\'s Form X notice was pinned on the office board and posted to an address in Benaulim. Lydia lives in Lisbon, so it never reaches her.' },
    { route: '#/watch', target: ['[data-tour="alert"]'], title: 'Watch: Lydia hears in time',
      text: 'Selo matched the notice to Lydia\'s parcel by its ULPIN and prepares an alert with the hearing date while there is still time to object.' },
    { route: '#/watch', press: '[data-tour="lang-gom"]', target: ['[data-tour="alert"]'], title: 'In Konkani or Marathi too',
      text: 'The same alert reads in Konkani or Marathi, so an owner\'s family in Goa can act on it as well.' },
    { route: '#/verify', target: ['[data-tour="verdict"]'], title: 'Verify: the deed behind the claim',
      text: 'Sunvista relies on a 1960 Portuguese deed. Selo checks the original and its certified translation and returns Hold: risk 100, 7 findings.' },
    { route: '#/verify', target: ['[data-tour="finding-index"]'], title: 'The archive tells another story',
      text: 'The Archives\' own index lists Livro 77, folio 33 as a 1958 lease deed between two other people. Every finding quotes its evidence.' },
    { route: '#/verify', target: ['[data-tour="finding-civil"]'], title: 'A death recorded eight years earlier',
      text: 'Civil records list a Francisco Xavier Menezes of Benaulim who died in 1952. Someone of that name signs this 1960 deed. It could be a namesake, so an officer checks.' },
    { route: '#/verify', target: ['[data-tour="finding-forms"]'], title: 'A form from eleven years later',
      text: 'The 1960 deed cites Forms I and XIV. They belong to a land code published in 1969 and in force from 1 March 1971.' },
    { route: '#/desk', target: ['[data-tour="desk-row"]'], title: 'Desk: top of the officer\'s queue',
      text: 'The Deputy Mamlatdar of Salcete sees Lydia\'s case first, with a Hold verdict and every finding attached.' },
    { route: '#/desk', press: '[data-tour="desk-action"]', target: ['[data-tour="desk-row"]'], title: 'One click holds it',
      text: 'Selo just placed the hold and wrote it to the audit trail. Releasing it needs a second officer, so no one person can wave the deed through.' },
    { route: '#/ledger', target: ['[data-tour="ledger-forged"]'], title: 'Seal ledger: the page that changed',
      text: 'Livro 77 was scanned and sealed in 2019. This folio only matches a seal from 2024, so the page changed after it was sealed.' },
    { route: '#/ledger', press: '[data-tour="rewrite-btn"]', pressUnless: '[data-tour="rewrite-result"]', target: ['[data-tour="rewrite-result"]', '[data-tour="rewrite-btn"]'], title: 'An insider tries to cover it up',
      text: 'The insider even holds the signing key. The new signature is valid, but the log no longer matches the head published in 2019, so the rewrite shows.' },
    { route: '#/objection', target: ['[data-tour="letter"]'], title: 'Objection, ready to sign',
      text: 'Selo drafts Lydia\'s objection with every finding. She signs and files it herself. Selo flags, holds and explains. People decide title.' }
  ];

  var GAP = 44, EDGE = 12, PAD = 8;

  // How long auto-play stays on a step: long enough to read the caption.
  function dwell(step) { return Math.max(5000, Math.min(12000, 3000 + 55 * step.text.length)); }

  // Where the caption card goes for a target rect in a viewport. Pure, so it can be tested.
  function place(rect, vw, vh, ch) {
    var cw = Math.min(380, vw - 2 * EDGE);
    var cx = rect.left + rect.width / 2;
    var left = Math.max(EDGE, Math.min(cx - cw / 2, vw - cw - EDGE));
    var below = vh - rect.bottom, above = rect.top;
    var side, top;
    if (below >= ch + GAP + EDGE) { side = 'below'; top = rect.bottom + GAP; }
    else if (above >= ch + GAP + EDGE) { side = 'above'; top = rect.top - GAP - ch; }
    else if (vw - (rect.left + rect.width) >= cw + 24 + EDGE || rect.left >= cw + 24 + EDGE) {
      // A tall target with room beside it: put the card next to it, so nothing in the target is covered.
      side = vw - (rect.left + rect.width) >= cw + 24 + EDGE ? 'right' : 'left';
      left = side === 'right' ? rect.left + rect.width + 24 : rect.left - 24 - cw;
      top = Math.max(EDGE, Math.min((rect.top + rect.bottom) / 2 - ch / 2, vh - ch - EDGE));
      return { left: left, top: top, width: cw, side: side, arrow: null };
    }
    else { side = 'dock'; top = vh - ch - EDGE; }
    var arrowX = Math.max(left + 22, Math.min(cx, left + cw - 22));
    var arrow = null;
    if (side === 'below') arrow = { x: arrowX, top: rect.bottom + 4, height: GAP - 8, dir: 'up' };
    else if (side === 'above') arrow = { x: arrowX, top: top + ch + 4, height: GAP - 8, dir: 'down' };
    else if (rect.bottom < top - 28) arrow = { x: arrowX, top: Math.max(rect.bottom + 4, top - 90), height: Math.min(86, top - rect.bottom - 8), dir: 'up' };
    return { left: left, top: top, width: cw, side: side, arrow: arrow };
  }

  // How far to scroll so the target and its caption fit together, target first.
  function scrollTargetTop(rectHeight, vh, ch) {
    var total = rectHeight + GAP + ch;
    return total <= vh - 2 * EDGE ? Math.max(EDGE + PAD, (vh - total) / 2) : EDGE + PAD + 56;
  }

  function mount(doc, win) {
    var reduced = win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var idx = -1, current = null, opener = null, frame = 0, token = 0, playing = false, timer = 0;
    var shade, spot, pointer, card, count, title, text, back, next, skip, play, progress, fill;

    function el(tag, cls, txt) { var e = doc.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; }
    function px(n) { return Math.round(n) + 'px'; }
    function pageParts() { return ['.banner', 'header.top', 'main', 'footer.foot'].map(function (s) { return doc.querySelector(s); }).filter(Boolean); }
    function setInert(on) { pageParts().forEach(function (p) { if (on) p.setAttribute('inert', ''); else p.removeAttribute('inert'); }); }

    function build() {
      shade = el('div', 'tour-shade'); shade.setAttribute('aria-hidden', 'true');
      spot = el('div', 'tour-spot'); spot.setAttribute('aria-hidden', 'true');
      pointer = el('div', 'tour-pointer'); pointer.setAttribute('aria-hidden', 'true');
      pointer.appendChild(el('span', 'head')); pointer.appendChild(el('span', 'stem'));
      card = el('div', 'tour-card');
      card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-labelledby', 'tour-title'); card.setAttribute('aria-describedby', 'tour-text');
      count = el('p', 'tour-count');
      title = el('h2', 'tour-title'); title.id = 'tour-title';
      text = el('p', 'tour-text'); text.id = 'tour-text'; text.setAttribute('aria-live', 'polite');
      progress = el('div', 'tour-progress'); progress.setAttribute('aria-hidden', 'true'); progress.hidden = true;
      fill = el('span'); progress.appendChild(fill);
      play = el('button', 'tour-play', 'Auto-play'); play.type = 'button'; play.setAttribute('aria-pressed', 'false');
      var bar = el('div', 'tour-bar');
      skip = el('button', 'tour-skip', 'Skip tour'); skip.type = 'button';
      back = el('button', 'btn ghost small', 'Back'); back.type = 'button';
      next = el('button', 'btn small', 'Next'); next.type = 'button';
      var navs = el('span', 'tour-navs'); navs.appendChild(play); navs.appendChild(back); navs.appendChild(next);
      bar.appendChild(skip); bar.appendChild(navs);
      [progress, count, title, text, bar].forEach(function (c) { card.appendChild(c); });
      play.addEventListener('click', function () { setPlaying(!playing); });
      skip.addEventListener('click', stop);
      back.addEventListener('click', function () { go(idx - 1); });
      next.addEventListener('click', function () { if (idx >= STEPS.length - 1) stop(); else go(idx + 1); });
      shade.addEventListener('click', function (e) { e.preventDefault(); });
    }

    function onKey(e) {
      if (idx < 0) return;
      if (e.key === 'Escape') { e.preventDefault(); stop(); }
      else if (e.key === 'ArrowRight' && !e.target.matches('select, input, textarea')) { e.preventDefault(); next.click(); }
      else if (e.key === 'ArrowLeft' && idx > 0) { e.preventDefault(); go(idx - 1); }
      else if (e.key === 'Tab') {
        var f = [skip, play, back, next].filter(function (b) { return !b.disabled; });
        var i = f.indexOf(doc.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    }

    function layout() {
      frame = 0;
      if (idx < 0 || !current || !current.isConnected) return;
      var r = current.getBoundingClientRect();
      var vw = doc.documentElement.clientWidth, vh = win.innerHeight;
      var t = Math.max(r.top - PAD, 4), b = Math.min(r.bottom + PAD, vh - 4);
      var l = Math.max(r.left - PAD, 4), rr = Math.min(r.right + PAD, vw - 4);
      if (b <= t) { b = t + 2; }
      spot.style.top = px(t); spot.style.left = px(l); spot.style.width = px(rr - l); spot.style.height = px(b - t);
      card.style.width = px(Math.min(380, vw - 2 * EDGE));
      var ch = card.offsetHeight;
      var p = place({ top: t, bottom: b, left: l, width: rr - l }, vw, vh, ch);
      card.style.left = px(p.left); card.style.top = px(p.top); card.setAttribute('data-side', p.side);
      if (p.arrow && p.arrow.height >= 18) {
        pointer.hidden = false;
        pointer.className = 'tour-pointer ' + p.arrow.dir;
        pointer.style.left = px(p.arrow.x); pointer.style.top = px(p.arrow.top); pointer.style.height = px(p.arrow.height);
      } else pointer.hidden = true;
    }
    function schedule() { if (!frame) frame = win.requestAnimationFrame(layout); }

    function disarm() {
      if (timer) { win.clearTimeout(timer); timer = 0; }
      if (fill) { fill.style.transition = 'none'; fill.style.width = '0'; }
    }
    function arm() {
      disarm();
      if (!playing || idx < 0) return;
      var ms = dwell(STEPS[idx]);
      if (!reduced) {
        void fill.offsetWidth;
        fill.style.transition = 'width ' + ms + 'ms linear';
        fill.style.width = '100%';
      }
      timer = win.setTimeout(function () {
        timer = 0;
        if (idx >= STEPS.length - 1) setPlaying(false);
        else go(idx + 1);
      }, ms);
    }
    function setPlaying(on) {
      playing = !!on;
      play.textContent = playing ? 'Pause' : 'Auto-play';
      play.setAttribute('aria-pressed', playing ? 'true' : 'false');
      progress.hidden = !playing;
      if (playing) arm(); else disarm();
    }

    function find(step) {
      for (var i = 0; i < step.target.length; i++) { var e = doc.querySelector(step.target[i]); if (e) return e; }
      return null;
    }

    function whenReady(step, my, tries, done) {
      if (my !== token) return;
      var t = find(step);
      if (t || tries <= 0) return done(t);
      win.requestAnimationFrame(function () { whenReady(step, my, tries - 1, done); });
    }

    function go(i) {
      if (i < 0 || i >= STEPS.length) return;
      idx = i;
      disarm();
      var my = ++token, step = STEPS[i];
      count.textContent = 'Step ' + (i + 1) + ' of ' + STEPS.length;
      title.textContent = step.title;
      text.textContent = step.text;
      back.disabled = i === 0;
      next.textContent = i === STEPS.length - 1 ? 'Finish' : 'Next';
      if (win.location.hash !== step.route && !(step.route === '#/' && (win.location.hash === '' || win.location.hash === '#'))) win.location.hash = step.route;
      whenReady({ target: step.press ? [step.press, step.pressUnless || step.press] : step.target }, my, 30, function () {
        if (step.press) {
          var skipPress = step.pressUnless && doc.querySelector(step.pressUnless);
          var btn = doc.querySelector(step.press);
          if (btn && !skipPress) { setInert(false); btn.click(); setInert(true); }
        }
        whenReady(step, my, 30, function (target) {
          current = target || doc.querySelector('main');
          var r = current.getBoundingClientRect();
          var ch = card.offsetHeight || 200;
          var y = win.scrollY + r.top - scrollTargetTop(r.height, win.innerHeight, ch);
          win.scrollTo({ top: Math.max(0, y), behavior: reduced ? 'auto' : 'smooth' });
          layout();
          win.setTimeout(function () { schedule(); if (my === token) arm(); }, reduced ? 0 : 450);
          next.focus({ preventScroll: true });
        });
      });
    }

    function start(from, auto) {
      if (!card) build();
      if (idx >= 0) return;
      playing = false;
      opener = from || doc.activeElement;
      doc.body.appendChild(shade); doc.body.appendChild(spot); doc.body.appendChild(pointer); doc.body.appendChild(card);
      doc.documentElement.classList.add('touring');
      setInert(true);
      doc.addEventListener('keydown', onKey, true);
      win.addEventListener('scroll', schedule, { passive: true });
      win.addEventListener('resize', schedule);
      setPlaying(!!auto);
      go(0);
    }

    function stop() {
      if (idx < 0) return;
      idx = -1; token++; current = null;
      playing = false; disarm();
      [shade, spot, pointer, card].forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
      doc.documentElement.classList.remove('touring');
      setInert(false);
      doc.removeEventListener('keydown', onKey, true);
      win.removeEventListener('scroll', schedule);
      win.removeEventListener('resize', schedule);
      if (opener && opener.isConnected && opener.focus) opener.focus();
    }

    doc.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-tour-start]');
      if (b) { e.preventDefault(); start(b, b.getAttribute('data-tour-start') === 'auto'); }
    });
    var q = win.location.search.match(/[?&]tour(?:=([^&]*))?/);
    if (q) win.setTimeout(function () { start(doc.querySelector('[data-tour-start]'), q[1] === 'auto'); }, 0);
    return { start: start, stop: stop };
  }

  var api = { steps: STEPS, place: place, scrollTargetTop: scrollTargetTop, dwell: dwell, mount: mount };
  if (typeof document !== 'undefined' && typeof window !== 'undefined') api.instance = mount(document, window);
  return api;
});
