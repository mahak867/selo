# Selo: working brief

Goal: get team **Zero Trust Issues** through Round 1 of Goa Buildathon '27.
Round 1 is an idea deck on Unstop, due **31 Dec 2026, 12:59 PM IST**; aim to finish 29 Dec. Mahak submits it.

## The rule that shapes everything
Finale code **and designs** must be made during the 36 hours (goabuilds.com FAQ data and /coc). This repo is a
Round 1 concept prototype. It is evidence and learning, never something to carry into the finale.

## Commands
- `npm test`: engine, tour, reader and API tests
- `npm run dev`: site and API on http://localhost:8124 with production headers. `SELO_API_DOWN=1` shows the fallback.
- `node tools/scans/make.js` then `node tools/scans/record.js`: redraw the samples and their labelled recordings
- Pushing `main` deploys https://selo-chi.vercel.app

## Decisions
- Rules decide verdicts. OCR or a model may only read and explain, and must show when unsure.
- A finding means "does not fit its date", never "forged". Each has a source, a confidence and exceptions (`SOURCES` in engine.js).
- Only a check with high confidence can hold a deed; a test enforces it. A wrongly held genuine deed is the worst error.
- Goa's DSLR portal already sends mutation alerts. Never claim to be first. Our case: forensics, hold, proof.
- Merkle logs are not our novelty (dolil-check has one). Ours is what is sealed (page scans) and who outside keeps the heads.
- Database: Neon with row-level security. Do not touch the hotscan or guidewise Supabase projects.
- OCR runs on the server (Tesseract.js, `api/read.js`); findings need clear words that a second reading confirms.
  Anything else is listed as unread, never as a finding or a clean result. A person can confirm a doubtful field.
- `bench/deeds.js` is the development set, used for tuning. Quote numbers only from the held-out set.
- Demo dates are relative to today, so hearings never look past.

## Rules for anyone working here, person or agent
- Say the plan in a line or two, then work. Prove it by running it, and look at screenshots at 375px and 1366px.
- Every statistic or date needs a source someone opened; see docs/SOURCES.md. Label synthetic data.
- Never imply government use. Konkani and Marathi need a native check.
- Mahak is sole author: no Co-Authored-By, Claude or "Generated with" lines. Small commits, one PR per change.
- No secrets in the repo. Free tiers only. Do not submit to Unstop or contact anyone.
- Stop only for keys, spending, publishing or destructive steps.

## Status
- [x] Rule corrections, moving dates, phone Desk, honest insider demo, team name
- [ ] Deed reading from scans, benchmark, backend, signed ledger and witness, interface pass, deck
