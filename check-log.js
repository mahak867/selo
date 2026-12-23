/*
 * Checks the seal log in the visitor's browser. The server only supplies data: signatures are checked here with
 * WebCrypto, and Merkle proofs with engine.js. Nothing the server says about a result is believed.
 */
(function () {
  'use strict';
  const S = window.Selo, F = window.SealFormat;
  const $ = (id) => document.getElementById(id);
  const KEPT = 'selo-kept-seal';
  let log = null; // today's signed head with its keys and pages, once its signature has passed
  let keptDisagrees = false; // the seal this browser remembers does not fit today's log: never overwrite it

  class Failed extends Error {}  // the check ran and the answer is no
  class Offline extends Error {}

  function h(tag, props, kids) {
    const el = document.createElement(tag);
    for (const k in props || {}) {
      if (k === 'text') el.textContent = props[k];
      else if (k === 'onclick') el.addEventListener('click', props[k]);
      else el.setAttribute(k, props[k]);
    }
    for (const kid of [].concat(kids || [])) if (kid) el.append(kid);
    return el;
  }
  function show(place, kind, title, kids) {
    place.replaceChildren(h('div', { class: 'proof ' + kind }, [h('h3', { text: title })].concat(kids || [])));
  }
  const p = (text) => h('p', { text });
  const facts = (list) => h('dl', { class: 'facts' }, list.flatMap(([k, v, mono]) => [h('dt', { text: k }), h('dd', { text: v, class: mono ? 'mono' : '' })]));
  const when = (seconds) => new Date(seconds * 1000).toLocaleString('en-IN', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Kolkata' }) + ' (India time)';
  const day = (iso) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-IN', { dateStyle: 'long', timeZone: 'UTC' });
  const count = (n) => n + (n === 1 ? ' page' : ' pages');

  async function get(query) {
    let r, body;
    try {
      r = await fetch('/api/log' + query, { headers: { Accept: 'application/json' } });
      body = await r.json();
    } catch { throw new Error('The log could not be reached. Check your connection and try again.'); }
    if (body.offline) throw new Offline(body.error);
    if (!r.ok) throw new Error(body.error || 'The log could not answer.');
    return body;
  }

  // ---------- Checks ----------
  class NoEd25519 extends Error {}
  async function ed25519(publicKey, signature, bytes) {
    let key;
    try { key = await crypto.subtle.importKey('raw', publicKey, { name: 'Ed25519' }, false, ['verify']); } catch {
      throw new NoEd25519('This browser cannot check signatures of this kind. Please use Chrome or Edge 137, Firefox 129, Safari 17, or anything newer.');
    }
    return crypto.subtle.verify({ name: 'Ed25519' }, key, signature, bytes);
  }
  // Returns the head and when one of these keys signed it, or throws Failed.
  async function readSigned(note, logKeys, otherKeys) {
    let head, good;
    try {
      head = F.readHead(note);
      good = await F.checkSignatures(head, logKeys.concat(otherKeys), ed25519);
    } catch (e) { throw e instanceof NoEd25519 ? e : new Failed(e.message); }
    const ids = logKeys.map((k) => F.readPublicKey(k).id);
    const byLog = good.find((s) => ids.includes(s.id));
    if (!byLog) throw new Failed('It is not signed with the log\'s key.');
    return { note, ...head, time: byLog.time, keyId: byLog.id, others: good.filter((s) => !ids.includes(s.id)) };
  }
  function hashes(proof) {
    if (!Array.isArray(proof) || proof.length > 64 || !proof.every((x) => /^[0-9a-f]{64}$/.test(x))) throw new Failed('The log gave a proof that makes no sense.');
    return proof;
  }

  // ---------- 1. Today's seal ----------
  async function loadSeal(ownKey) {
    const place = $('seal');
    lock(true);
    place.setAttribute('aria-busy', 'true');
    place.replaceChildren(h('p', { class: 'loading', text: 'Fetching the newest seal…' }));
    try {
      const now = await get('');
      if (ownKey) F.readPublicKey(ownKey);
      const keys = { ...now.keys, log: ownKey ? [ownKey] : now.keys.log };
      const head = await readSigned(now.head, keys.log.slice(0, 1), keys.witness); // the newest seal must use the newest key
      if (head.origin !== F.readPublicKey(keys.log[0]).name) throw new Failed('It belongs to a different log.');
      const pages = [];
      while (pages.length < head.size) {
        const part = (await get('?get=pages&start=' + pages.length + '&end=' + Math.min(head.size, pages.length + 500))).pages;
        if (!Array.isArray(part) || !part.length) throw new Failed('The log did not show all of its pages.');
        pages.push(...part.map((text) => ({ text, ...F.readPage(text) })));
      }
      log = { ...head, keys, pages };
      showSeal(place, !!ownKey);
      fillBooks();
      lock(false);
    } catch (e) {
      log = null;
      const again = h('p', null, h('button', { type: 'button', class: 'btn small', text: 'Try again', onclick: () => loadSeal() }));
      if (e instanceof Failed) show(place, 'bad', 'Failed: do not rely on today\'s seal', [p(e.message), again]);
      else if (e instanceof Offline) show(place, 'unsure', 'The log is offline', [p(e.message), p('Nothing on this page can be checked until it is switched on.')]);
      else show(place, 'unsure', 'Not checked', [p(e.message), again]);
    }
    place.setAttribute('aria-busy', 'false');
  }

  function showSeal(place, ownKey) {
    const age = Date.now() / 1000 - log.time;
    const said = h('span', { class: 'said', role: 'status' });
    const stale = age > 60 * 3600;
    show(place, stale ? 'unsure' : 'ok', stale ? 'Signed by the log, but old' : 'Passed: signed by the log', [
      p(stale ? 'The signature is good, but the log should be sealed every day and this seal is ' + Math.floor(age / 86400) + ' days old.'
        : 'Your browser checked the signature' + (ownKey ? ' with the key you gave' : '') + '. Nobody has altered this seal since it was signed. It does not show that the past is unchanged: step 3 does.'),
      facts([['Signed', when(log.time)], ['Covers', count(log.size)], ['Fingerprint of the list', log.root, true], ['Signed with key', log.keyId, true]]),
      h('p', null, [h('button', { type: 'button', class: 'btn small', text: 'Keep this seal', onclick: () => keep(said) }), ' ', said]),
      h('p', { class: 'note', text: 'Keep a copy today, and you can prove it later if anyone changes the past.' }),
      h('details', { class: 'basis' }, [h('summary', { text: 'Show the seal itself' }), h('pre', { class: 'raw', tabindex: '0', text: log.note })])
    ]);
    $('keys').replaceChildren(...log.keys.log.map((k) => h('li', { text: 'Log: ' + k })), ...log.keys.witness.map((k) => h('li', { text: 'Witness: ' + k })));
    if (/^https:\/\//.test(log.keys.witnessPage || '')) $('witness-link').replaceChildren(h('a', { href: log.keys.witnessPage, rel: 'noopener', text: 'the outside witness' }));
  }

  // Keeping a seal makes the visitor a small witness: next time, this browser compares it by itself.
  async function keep(said) {
    let stored = false, copied = false;
    if (!keptDisagrees) try { localStorage.setItem(KEPT, log.note); stored = true; } catch { /* private window */ }
    try { await navigator.clipboard.writeText(log.note); copied = true; } catch { /* not allowed */ }
    said.textContent = copied ? 'Copied. Save it in an email or a file.' + (stored ? ' This browser will remember it too.' : keptDisagrees ? ' This browser still remembers your earlier seal, because the two disagree.' : '')
      : stored ? 'This browser will remember it. To keep it elsewhere as well, open "Show the seal itself" and copy the text.'
        : 'Your browser did not allow it. Open "Show the seal itself" and copy the text.';
  }

  // ---------- 2. One page ----------
  const bookOf = (page) => page.office + ', Livro ' + page.livro;
  function fillBooks() {
    $('book').replaceChildren(...[...new Set(log.pages.map(bookOf))].sort().map((b) => h('option', { text: b })));
    fillFolios();
  }
  function fillFolios() {
    const folios = new Set(log.pages.filter((x) => bookOf(x) === $('book').value).map((x) => x.folio));
    $('folio').replaceChildren(...[...folios].sort((a, b) => a - b).map((f) => h('option', { text: String(f) })));
    $('page-result').replaceChildren();
  }
  async function checkPage() {
    const place = $('page-result'), book = $('book').value, folio = $('folio').value;
    const found = log.pages.map((page, index) => ({ ...page, index })).filter((x) => bookOf(x) === book && String(x.folio) === folio);
    await busy($('check-page'), place, async () => {
      for (const page of found) {
        const proof = hashes((await get('?get=inclusion&index=' + page.index + '&size=' + log.size)).proof);
        if (!S.verifyInclusionProof(page.text, page.index, log.size, proof, log.root)) throw new Failed('The log could not prove that this page is under today\'s seal.');
        page.steps = proof.length;
      }
      const differ = new Set(found.map((x) => x.pageHash)).size > 1;
      const list = found.map((x) => facts([['Scanned', day(x.day) + ' (synthetic date)'], ['Place in the log', 'number ' + (x.index + 1) + ' of ' + log.size], ['Fingerprint of the scan', x.pageHash, true], ['Proof', x.steps + ' steps, all checked in your browser']]));
      if (differ) show(place, 'unsure', 'In the log ' + found.length + ' times, with different scans', [p('Folio ' + folio + ' was first sealed on ' + day(found[0].day) + '. The later scan is not the same picture. It may be an innocent second scan of the same sheet, or a sheet that was swapped. An officer should compare the book with the first scan.')].concat(list));
      else show(place, 'ok', 'Passed: this page is in the log', [p('Compare this fingerprint with that of the scan you were given. If they differ, your copy is not the page that was sealed.')].concat(list));
    });
  }

  // ---------- 3. The past ----------
  async function checkPast(byItself) {
    const place = $('past-result');
    const note = $('old').value.replace(/\r/g, '').trim() + '\n';
    if (note === '\n') { show(place, 'unsure', 'Paste an old seal first', [p('It starts with ' + log.origin + ' and ends with a long signature.')]); $('old').focus(); return; }
    await busy($('check-past'), place, async () => {
      let old;
      try { old = await readSigned(note, log.keys.log, log.keys.witness); } catch (e) {
        if (!(e instanceof Failed)) throw e;
        show(place, 'unsure', 'This old seal cannot be used', [p(e.message), p('Copy the whole seal again, from its first line to the end of the last signature.')]);
        return;
      }
      if (old.origin !== log.origin) { show(place, 'unsure', 'This old seal cannot be used', [p('It belongs to a different log: ' + old.origin)]); return; }
      const about = facts([['Old seal', count(old.size) + ', signed ' + when(old.time)]]
        .concat(old.others.map((s) => ['Old seal also signed by', s.name + ', ' + when(s.time)]), [['Today\'s seal', count(log.size) + ', signed ' + when(log.time)]]));
      const caught = (why) => { if (byItself) keptDisagrees = true; show(place, 'bad', 'Failed: the past was changed', [p(why), p('Both seals carry the log\'s own signature. Keep both texts. Together with the pages the log shows today, they let anyone prove it.'), about, h('pre', { class: 'raw', tabindex: '0', text: old.note + '\n' + log.note })]); };
      if (old.size > log.size) return old.time > log.time ? show(place, 'unsure', 'Your seal is newer than this page', [p('Load this page again to fetch the newest seal.'), about])
        : caught('The log has fewer pages now than when your old seal was signed. Sealed pages were removed.');
      if (old.size === log.size && old.root !== log.root) return caught('The log signed two different lists of ' + count(log.size) + '.');
      const proof = hashes((await get('?get=consistency&from=' + old.size + '&to=' + log.size)).proof);
      if (!S.verifyConsistencyProof(old.size, log.size, old.root, log.root, proof)) return caught('Today\'s log does not continue your old seal. At least one page that was already sealed has been changed or removed.');
      show(place, 'ok', 'Passed: the past is unchanged', [
        p(old.size === log.size ? 'The log holds exactly the same pages as when your old seal was signed.'
          : 'All ' + count(old.size) + ' covered by your old seal are still there, unchanged and in the same order. ' + count(log.size - old.size) + ' were added after them.'), about]);
    });
  }

  async function firstSeal() {
    await busy($('first'), $('past-result'), async () => {
      $('old').value = (await get('?get=heads&start=0&end=1')).heads[0];
      $('past-result').replaceChildren(h('p', { class: 'loading', text: 'Filled in above. Now press "Compare with today\'s seal".' }));
    });
  }

  // ---------- Controls ----------
  function lock(on) { for (const id of ['book', 'folio', 'check-page', 'old', 'check-past', 'first']) $(id).disabled = on; }
  async function busy(button, place, work) {
    button.disabled = true;
    place.replaceChildren(h('p', { class: 'loading', text: 'Checking…' }));
    try { await work(); } catch (e) {
      if (e instanceof Failed) show(place, 'bad', 'Failed', [p(e.message)]);
      else show(place, 'unsure', 'Not checked', [p(e.message)]);
    }
    button.disabled = false;
  }

  $('book').addEventListener('change', fillFolios);
  $('folio').addEventListener('change', () => $('page-result').replaceChildren());
  $('check-page').addEventListener('click', checkPage);
  $('check-past').addEventListener('click', () => checkPast(false));
  $('first').addEventListener('click', firstSeal);
  $('use-key').addEventListener('click', () => loadSeal($('own-key').value.trim() || undefined).then(() => $('seal').scrollIntoView({ block: 'center' })));

  loadSeal().then(() => {
    let kept = null;
    try { kept = localStorage.getItem(KEPT); } catch { /* private window */ }
    if (log && kept) { $('old').value = kept; checkPast(true); }
  });
})();
