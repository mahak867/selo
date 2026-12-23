# The signed seal log and its witness

The log keeps one fingerprint for every scanned archive page. Once a day it signs a **head**: the number of pages and
one fingerprint of the whole list. The checking page calls a head a "seal". Every page and seal today is synthetic.

A signature shows who spoke. It does not show that the past is unchanged, because an insider with the signing key can
rewrite an old page and sign everything again. Only an old head kept by someone else can show that. So a witness, with
its own key on separate computers, stores every head it sees and refuses one that does not continue the last.

## What this can and cannot show

| It shows | It does not show |
|---|---|
| Who signed a head, and when they say they did | That a page was genuine when it was first scanned |
| That a page is in the log | That two different scans mean a swap: scanning the same sheet twice also gives two fingerprints |
| That a page changed or removed after a witnessed head | A change to a page added since the last visit (the witness calls once a day) |
| To anyone, from two signed heads and the served pages, that a rewrite happened | Which page was changed. The witness keeps heads, not a copy of the pages |

**The witness is separate, not yet independent.** It has its own key, code and hosting, but the same team runs both.
It becomes independent when another organisation, such as a university or a bar association, runs one.

The checking page comes from the same website as the log. Someone who controls the site could change both. The stronger
check is `node witness.js --check` from a copy of the witness repository. It needs no key.

## The bytes

Signed heads follow three C2SP specifications, so other tools can read them.

```
selo-chi.vercel.app/page-seals-v1                 the log's name (its "origin")
125                                               number of pages, in decimal
EfTy/AXVULoxVjUTFi9bbuEWRjzEWba3opYV9dY9Fl0=      RFC 6962 Merkle root, base64
                                                  empty line
— selo-chi.vercel.app/page-seals-v1 <base64>      signature by the log
— github.com/mahak867/selo-witness <base64>       signature by the witness, in the copy it stores
```

- The base64 in a signature line is: key id (4 bytes), time in Unix seconds (8 bytes, big-endian), Ed25519 signature (64).
- What is signed is `cosignature/v1`, newline, `time <seconds>`, newline, then the first three lines. The `v1` is the
  format's version, and because the time is signed it cannot be changed later.
- A key id is the first 4 bytes of SHA-256(name, newline, `0x04`, public key). A public key is written
  `name+id+base64(0x04, public key)`.
- One page is the UTF-8 text `day|office|livro|folio|sha256 of the scan`. No field may contain `|`. A leaf is
  SHA-256(`0x00`, that text), the same as in `engine.js`, and a test checks that both give the same root.
- If the page text ever changes, the log needs a new name ending in `-v2`.

The log and the witness both sign with `cosignature/v1`. The specification allows a log to do this, and the older plain
log signature carries no time. C2SP recommends ML-DSA-44 for new logs because it resists quantum computers. We use
Ed25519 because browsers can check it today (Chrome and Edge 137, Firefox 129, Safari 17).

## The API: `GET /api/log`

| Query | Answer |
|---|---|
| none | `{ origin, size, root, time, head, heads, keys }`: the newest head as signed text, how many heads exist, and the public keys |
| `?get=heads&start=0&end=50` | `{ start, count, heads }`, oldest first, at most 100 |
| `?get=pages&start=0&end=500` | `{ start, size, pages }`, the exact text that is hashed, at most 500 |
| `?get=inclusion&index=62&size=125` | `{ index, size, proof }`, hashes in hex |
| `?get=consistency&from=94&to=125` | `{ from, to, proof }`, hashes in hex |
| none, with `Authorization: Bearer <CRON_SECRET>` | Signs a new head: `{ sealed, note }` or `{ sealed: false, reason }` |

Errors are `{ error }`: 400 for a bad number, 401 for a wrong secret, 405 for another method, 409 when the stored pages
no longer match the last head (nothing is signed), 500 when storage fails. When there is no key, no database or no head
yet, the answer is 503 with `{ error, offline: true }`. The log never signs with a demo key.

A proof reads every page up to that size, which is fine for thousands of pages. Millions would need stored subtree hashes.

## Keys

`node tools/keys/make.js log | witness | cron` writes a secret to a file in your home folder and prints only the public part.

| Secret | The only place it lives |
|---|---|
| `SELO_LOG_PRIVATE_KEY` | Vercel, Production, marked Sensitive |
| `CRON_SECRET` | Vercel, Production, marked Sensitive |
| `WITNESS_PRIVATE_KEY` | The `selo-witness` repository's Actions secrets. Never in Vercel |

**To replace the log key:** make a new one. Put its public line first in `log` in `ledger/public-keys.json` and first in
`logKeys` in the witness's `config.json`. Keep the old line in the first file for good, so old heads can still be checked.
Replace the secret in Vercel and deploy, then sign at once (below), because the page expects the newest key on the newest
head. Once the witness has co-signed a head by the new key, remove the old one from `logKeys`. A stolen log key can sign
a false head, but the witness still will not accept a changed past.

**To sign without waiting for the night**, in PowerShell, while the file from `make.js cron` still exists:

```
Invoke-RestMethod https://selo-chi.vercel.app/api/log -Headers @{ Authorization = "Bearer $((Get-Content ~/SECRET-selo-cron.txt).Trim())" }
```

## Storage

`ledger/schema.sql` has two tables that only grow. Triggers refuse any change or removal, pages out of order, and a head
that is older or smaller than the last. Row-level security has no rule that allows a change. The database owner can still
remove all of this, which is why the witness exists. `node ledger/seed.js` prints the SQL for the synthetic pages.

The daily call may arrive twice or not at all ([Vercel's words](https://vercel.com/docs/schedules/cron-jobs/manage-cron-jobs)),
so a repeat within 12 hours signs nothing new, and the witness complains only when a head is over 60 hours old.
Vercel now calls Cron Jobs a legacy feature that will move to Schedules. We found no end date.

## Try it now, without real keys

`node tools/keys/try.js` runs the log, the checking page and the witness on this computer, with keys that vanish when it
stops. Press `r` to play the insider and `w` to send the witness.

## Tests

`node --test test/ledger.test.js` uses no network. It checks the RFC 8032 and transparency-dev vectors, real signatures
by three outside witnesses of the public Sigsum log, and every tree size from 1 to 70, in both Merkle implementations.
Then an insider with the real key rewrites, removes, forks, rolls back and replays, and the witness must refuse each time.
One test deletes the witness's consistency check and shows that the forged log is then co-signed.
Eight more give the insider the tricks our own review found: wrong or withheld proofs, slow and endless answers, false
signature lines, wrong dates and misleading file names. Each of those tests failed on the first version of the witness.
The Postgres test runs only when `@electric-sql/pglite` is installed.

## Sources, opened 23 Dec 2026

[signed-note](https://c2sp.org/signed-note) ·
[tlog-checkpoint](https://c2sp.org/tlog-checkpoint) ·
[tlog-cosignature](https://c2sp.org/tlog-cosignature) ·
[tlog-witness](https://c2sp.org/tlog-witness) (all four read in the [C2SP repository](https://github.com/C2SP/C2SP)) ·
[RFC 6962, section 2.1](https://www.rfc-editor.org/rfc/rfc6962#section-2.1) ·
[RFC 8032, section 7.1](https://www.rfc-editor.org/rfc/rfc8032#section-7.1) ·
[RFC 8410](https://www.rfc-editor.org/rfc/rfc8410) ·
[Go signed-note example](https://pkg.go.dev/golang.org/x/mod/sumdb/note) ·
[transparency-dev Merkle vectors](https://github.com/transparency-dev/merkle/blob/main/testonly/constants.go) ·
[transparency-dev cosignature tests](https://github.com/transparency-dev/formats/blob/main/note/note_cosigv1_test.go) ·
[Sigsum trust policy](https://git.glasklar.is/sigsum/core/sigsum-go/-/blob/main/pkg/policy/builtin/sigsum-generic-2025-1.builtin-policy) ·
[browser support for Ed25519](https://github.com/mdn/browser-compat-data/blob/main/api/SubtleCrypto.json) ·
[Vercel cron limits](https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing) ·
[GitHub schedule event](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows) ·
[GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)
