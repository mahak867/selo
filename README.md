# Selo: a guard for Goa's land records

Concept prototype by team **Zero Trust Issues** (Chennai Institute of Technology) for **Goa Buildathon '27**.

Selo watches Goa's land records for owners who can't watch them, checks Portuguese-era deeds the way an expert would, and seals archive pages in a public log so a swapped page shows. **Selo flags, holds and explains. People decide title.**

> Every person, firm, deed, notice and record in this repository is fictional and synthetic. Village and taluka names are real places in Goa. Selo is not used by the Government of Goa; it is built to plug into the state's own mutation notice feed.

## What it does

| Part | What it does |
|---|---|
| **Watch** | Reads public mutation notices (Form XIII) and matches them to an owner's watchlist, using ULPIN where it exists and village plus survey number otherwise. Messages the owner with the notice and hearing date. |
| **Verify** | Checks a deed's Portuguese original and certified translation: archive book index, seal ledger, civil death records, Goa's currency history, place names, laws and offices, and land revenue code forms (published 1969, in effect from 1 March 1971). Every finding points to the words it is about and shows its source, confidence and possible innocent explanations. |
| **Desk** | Officer queue sorted by risk with a Hold, Review or Proceed verdict. Holding is one click; releasing a held mutation needs a second, different officer. Every action is logged. |
| **Seal ledger** | Append-only Merkle log (RFC 6962 shapes) of archive page fingerprints, a signed tree head per sealing day, inclusion proofs per page and consistency proofs between heads. |
| **Objection** | Drafts the owner's objection to the Mamlatdar with the medium and high findings and their evidence, ready for the owner to sign and file. |

## Demo scenario

Lydia Menezes lives in Lisbon. Sunvista Realty LLP files a mutation on her plot in Benaulim, Salcete, relying on a 1960 deed in Livro 77, folio 33. Selo alerts her, finds 7 problems in the deed (the index lists a different deed at that folio, the page first appears in 2024 although Livro 77 was sealed in 2019, a death is recorded in the seller's name in 1952, money is stated in rupias after the escudo switch, the capital is called Panaji, it cites Forms I and XIV years before the land code existed, and the translation enlarges the area tenfold). The officer holds the mutation, an insider's attempt to rewrite the 2019 seal fails the consistency check, and Lydia's objection is drafted.

## Run it

```sh
npm test                 # engine and tour tests, Node 18+
python3 -m http.server   # then open http://localhost:8000
```

Vercel runs `npm run build`: every test must pass, then only the files listed in `tools/build.js` are published. A new page or script needs one line in that list. `engine.js` and `data.js` run in the browser and in Node. The site is plain DOM with hash routes and a strict Content Security Policy (`vercel.json`).

## Prototype limits

- Tree heads are signed with HMAC and a published test key. Production would use an Ed25519 key in a hardware module and independent witnesses.
- Deed fields are typed in by hand. Selo does not read scans yet.
- Officer sign-in is simulated and holds are lost on reload.
- A finding means "does not fit its date", not "forged". A careful forger can pass these checks.
- Page "content" stands in for scanned image bytes.
- The production stack is Python FastAPI and PostgreSQL behind the same checks.
