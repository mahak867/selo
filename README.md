# Selo: a guard for Goa's land records

Selo reads a Portuguese-era deed, finds what does not fit its date, and tells the owner and the officer before the land changes hands. It also seals archive pages in a log, so a page swapped later shows.

[![Tests](https://github.com/mahak867/selo/actions/workflows/ci.yml/badge.svg)](https://github.com/mahak867/selo/actions/workflows/ci.yml)

**[Take the guided tour](https://selo-chi.vercel.app/?tour=1)** (fourteen steps, about two and a half minutes, no sign-in) · **[Watch the 72 second film](https://selo-chi.vercel.app/film)** (captions, no sound)

[![A made-up deed dated 1960 with three words marked that do not belong to that year. Opens the film.](docs/film.jpg)](https://selo-chi.vercel.app/film)

**Selo flags, holds and explains. People decide title.**

> **This is the Round 1 prototype** by team Zero Trust Issues (Chennai Institute of Technology) for Goa Buildathon '27. It shows the idea works. Our finale code and designs will start from an empty repository at the event, as the rules ask.

> Every person, firm, deed, notice and record in this repository is fictional and synthetic. Village and taluka names are real places in Goa. Selo is not used by the Government of Goa; it is built to plug into the state's own mutation notice feed.

## Try it in two minutes

1. **[Change the year](https://selo-chi.vercel.app/#/years).** Move one deed from 1900 to 2010 and see which words stop fitting. Then play the forger and mend them.
2. **[Read a worn page](https://selo-chi.vercel.app/#/scan).** Pick "Forged deed, worn page". Selo reads the picture on the server and marks each phrase it objects to.
3. **[Try to rewrite the archive](https://selo-chi.vercel.app/#/ledger).** Press "Try the rewrite" as an insider who holds the signing key, and see the old seal give it away.

![The Selo home page: a made-up 1960 deed with five phrases marked and a Hold verdict beside the reasons](docs/home.png)

## How it fits together

```mermaid
flowchart LR
  N[Public mutation notice] --> W[Watch: is this owner's land watched?]
  W --> M[Message to the owner]
  D[Typed deed, as a picture or text] --> V[Verify: do the words fit the date?]
  A[(Book index, page seals, death records)] --> V
  V --> Q[Desk: hold, review or proceed]
  W --> Q
  Q --> O[Draft objection for the owner to sign]
```

The checks are dated rules, each with a source, not a trained model's guess. The same rules run in the browser and on the server.

## What it does

| Part | What it does |
|---|---|
| **Watch** | Reads public mutation notices (Form XIII) and matches them to an owner's watchlist, using ULPIN where it exists and village plus survey number otherwise. Messages the owner with the notice and hearing date. |
| **Verify** | Reads a picture of a typed Portuguese deed, then checks it against the archive and its date. For the sample case it checks a deed's Portuguese original and certified translation: archive book index, seal ledger, civil death records, Goa's currency history, place names, laws and offices, and land revenue code forms (published 1969, in effect from 1 March 1971). Every finding points to the words it is about and shows its source, confidence and possible innocent explanations. |
| **Try a year** | Shows one deed against every year from 1900 to 2010, with the words that do not belong to each, and lets a visitor mend them as a forger would. |
| **Desk** | Officer queue sorted by risk with a Hold, Review or Proceed verdict. Holding is one click; releasing a held mutation needs a second, different officer. Every action is logged. |
| **Seal ledger** | Append-only Merkle log (RFC 6962 shapes) of archive page fingerprints, a signed tree head per sealing day, inclusion proofs per page and consistency proofs between heads. |
| **Objection** | Drafts the owner's objection to the Mamlatdar with the medium and high findings and their evidence, ready for the owner to sign and file. |

## Demo scenario

Lydia Menezes lives in Lisbon. Sunvista Realty LLP files a mutation on her plot in Benaulim, Salcete, relying on a 1960 deed in Livro 77, folio 33. Selo drafts an alert for her, finds 7 problems in the deed (the index lists a different deed at that folio, the page first appears in 2024 although Livro 77 was sealed in 2019, a death is recorded in the seller's name in 1952, money is stated in rupias after the escudo switch, the capital is called Panaji, it cites Forms I and XIV years before the land code existed, and the translation enlarges the area tenfold). The officer holds the mutation, an insider's attempt to rewrite the 2019 seal fails the consistency check, and Lydia's objection is drafted.

## How it was tested

- More than 160 automated tests cover the rules, the guided tour, the scan reader and the API. Every one must pass before a change goes live.
- We ran Selo on 320 made-up deeds it had never seen, half of them with a planted error. An AI agent wrote them without seeing the rules. This is the third such set, read once on 28 Dec 2026; each set is used for one test and then for repairs.

| 320 unseen deeds | Forged ones flagged | Same deeds, rules of 24 Dec | Genuine ones held by mistake |
|---|---|---|---|
| As text | 73 of 160 | 42 of 160 | 0 of 160 |
| As aged pictures | 50 of 160 | 28 of 160 | 0 of 160 |

Here a flag asks an officer to look; this run held no deed at all. Words alone miss most forgeries, so Selo also checks the book index, death records and page seals, which this test could not include.

[docs/BENCHMARK.md](docs/BENCHMARK.md) has the method, the misses and the earlier, weaker results. No real deeds have been tested yet.

## Run it

```sh
npm ci         # Tesseract.js, Portuguese language data, sharp; Node 22 or later
npm test       # engine, tour, scan reading and API tests
npm run dev    # local server with the scan reading API
```

Vercel runs `npm run build`: every test must pass, then only the files listed in `tools/build.js` are published. A new page or script needs one line in that list. `engine.js` and `data.js` run in the browser and in Node with no dependencies; `api/read.js` reads scans on the server. The site is plain DOM with hash routes and a strict Content Security Policy (`vercel.json`).

## Prototype limits

- Tree heads are signed with HMAC and a published test key. Production would use an Ed25519 key in a hardware module and independent witnesses.
- Scan reading works on typed pages only. Handwriting is not supported. On nine genuine typed deeds from Brazil, read once on 30 Dec 2026, it pinned no date correctly and so could not judge eight of them. After a repair it read 4 of 8 new ones right and none wrong, but so did the earlier reader, so no gain is shown; see `docs/REAL_PAPER.md`. No genuine Goa deed has been tested. On the unseen set above, Selo sent 7 genuine deeds for a look from text and could not judge 27; from pictures it could not judge 69 of the genuine ones; see `docs/BENCHMARK.md`.
- Alerts are drafted on screen and not sent.
- Officer sign-in is simulated and holds are lost on reload.
- A finding means "does not fit its date", not "forged". A careful forger can pass these checks.
- Page "content" stands in for scanned image bytes.
- Planned for the finale, built from an empty repository: Postgres on Neon, Ed25519 seals, an outside witness and live alerts.

## Sources and credits

[docs/SOURCES.md](docs/SOURCES.md) lists where each fact comes from, and [docs/CREDITS.md](docs/CREDITS.md) the open-source parts and their licences. `tools/deck/build.js` builds the Round 1 deck and `tools/video/build.py` the film.
