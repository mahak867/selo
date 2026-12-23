/* The seal log itself: which pages it holds, signing a new head, and the two kinds of proof. */
'use strict';
const Selo = require('../engine.js');
const F = require('./format.js');

const REST_SECONDS = 12 * 3600; // a repeated daily call within this time signs nothing new

// The synthetic archive in data.js, in the order engine.js lays it out, so both give the same fingerprint.
function archivePages(data, untilDay) {
  return Selo.buildLedger(data).entries.filter((e) => !untilDay || e.day <= untilDay).map(F.pageText);
}

// Signs a head over everything stored so far. The scheduler may call this twice for one day, or miss a day.
async function seal(store, signer, now) {
  const size = await store.countPages();
  if (!size) return { sealed: false, reason: 'There are no pages to seal yet.' };
  const time = Math.floor(now / 1000);
  const pages = await store.pages(0, size);
  const lastNote = await store.lastHead();
  if (lastNote) {
    const last = F.readHead(lastNote), by = last.signatures[0];
    // Never sign over a changed past: the stored pages must still give the root signed last time.
    if (last.size > size || Selo.merkleRoot(pages.slice(0, last.size)) !== last.root) {
      return { sealed: false, changed: true, reason: 'The stored pages no longer match the last signed head, so nothing was signed.' };
    }
    if (time <= by.time || (last.size === size && by.id === signer.id && time - by.time < REST_SECONDS)) {
      return { sealed: false, reason: 'The newest head already covers every page.', note: lastNote };
    }
  }
  const text = F.headText({ origin: signer.name, size, root: Selo.merkleRoot(pages) });
  const note = text + '\n' + signer.signLine(text, time);
  await store.addHead(note);
  return { sealed: true, note };
}

async function inclusionProof(store, index, size) { return Selo.inclusionProof(await store.pages(0, size), index); }
async function consistencyProof(store, from, to) { return Selo.consistencyProof(await store.pages(0, to), from, to); }

module.exports = { archivePages, seal, inclusionProof, consistencyProof, REST_SECONDS };
