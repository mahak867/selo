# Selo: a guard for Goa's land records

Concept prototype by team **Zero Trust Issues** (Chennai Institute of Technology) for **Goa Buildathon '27**.

Selo watches Goa's land records for owners who can't watch them, checks Portuguese-era deeds the way an expert would, and seals archive pages in a public log so a swapped page shows. **Selo flags, holds and explains. People decide title.**

> Every person, firm, deed, notice and record in this repository is fictional and synthetic. Village and taluka names are real places in Goa. Selo is not used by the Government of Goa; it is built to plug into the state's own mutation notice feed.

## What it does

| Part | What it does |
|---|---|
| **Watch** | Reads public mutation notices (Form XIII) and matches them to an owner's watchlist, using ULPIN where it exists and village plus survey number otherwise. Messages the owner with the notice and hearing date. |
| **Verify** | Reads a picture of a typed Portuguese deed, then checks it against the archive and its date. For the sample case it checks a deed's Portuguese original and certified translation: archive book index, seal ledger, civil death records, Goa's currency history, place names, laws and offices, and land revenue code forms (published 1969, in effect from 1 March 1971). Every finding points to the words it is about and shows its source, confidence and possible innocent explanations. |
| **Desk** | Officer queue sorted by risk with a Hold, Review or Proceed verdict. Holding is one click; releasing a held mutation needs a second, different officer. Every action is logged. |
| **Seal ledger** | Append-only Merkle log (RFC 6962 shapes) of archive page fingerprints, a signed tree head per sealing day, inclusion proofs per page and consistency proofs between heads. |
| **Objection** | Drafts the owner's objection to the Mamlatdar with the medium and high findings and their evidence, ready for the owner to sign and file. |

## Demo scenario

Lydia Menezes lives in Lisbon. Sunvista Realty LLP files a mutation on her plot in Benaulim, Salcete, relying on a 1960 deed in Livro 77, folio 33. Selo alerts her, finds 7 problems in the deed (the index lists a different deed at that folio, the page first appears in 2024 although Livro 77 was sealed in 2019, a death is recorded in the seller's name in 1952, money is stated in rupias after the escudo switch, the capital is called Panaji, it cites Forms I and XIV years before the land code existed, and the translation enlarges the area tenfold). The officer holds the mutation, an insider's attempt to rewrite the 2019 seal fails the consistency check, and Lydia's objection is drafted.

## Run it

```sh
npm ci         # Tesseract.js, Portuguese language data, sharp; Node 22 or later
npm test       # engine, tour, scan reading and API tests
npm run dev    # local server with the scan reading API
```

Vercel runs `npm run build`: every test must pass, then only the files listed in `tools/build.js` are published. A new page or script needs one line in that list. `engine.js` and `data.js` run in the browser and in Node with no dependencies; `api/read.js` reads scans on the server. The site is plain DOM with hash routes and a strict Content Security Policy (`vercel.json`).

## Prototype limits

- Tree heads are signed with HMAC and a published test key. Production would use an Ed25519 key in a hardware module and independent witnesses.
- Scan reading works on typed pages only. Handwriting is not supported, and there is no accuracy figure for real scans yet. As drawn, aged pictures of 320 unseen made-up deeds, Selo flagged 56 of 160 with an error (26 of 40 on clean pages) and held none of 160 genuine ones. On the same 320 deeds, text only, Selo flagged 100 of 160 with an error and held none of 160 genuine ones, but sent 13 genuine ones for a look and could not judge 99; see `docs/BENCHMARK.md`.
- Alerts are drafted on screen and not sent.
- Officer sign-in is simulated and holds are lost on reload.
- A finding means "does not fit its date", not "forged". A careful forger can pass these checks.
- Page "content" stands in for scanned image bytes.
- Planned for the finale, built from an empty repository: Postgres on Neon, Ed25519 seals, an outside witness and live alerts.

## Round 1 deck

`tools/deck/build.js` builds the deck. `docs/SOURCES.md` lists the source for each fact and `docs/RIVALS.md` the projects it is compared with.
