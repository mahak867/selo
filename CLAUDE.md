# Selo: working brief

Goal: get team **Zero Trust Issues** through Round 1 of Goa Buildathon '27.
Round 1 is an idea deck on Unstop, due **31 Dec 2026, 12:59 PM IST**; aim to finish 29 Dec. Mahak submits it.

## The rule that shapes everything
Finale code **and designs** must be made during the 36 hours (goabuilds.com FAQ data and /coc). This repo is a
Round 1 concept prototype. It is evidence and learning, never something to carry into the finale.

## Commands
- `npm test`: engine and tour tests
- `python -m http.server 8123`: run locally, then open http://localhost:8123/?tour=1
- Pushing `main` deploys https://selo-chi.vercel.app

## Decisions
- Rules decide verdicts. OCR or a model may only read and explain, and must show when unsure.
- A finding means "does not fit its date", never "forged". Each has a source, a confidence and exceptions (`SOURCES` in engine.js).
- Weak evidence (rupias, place names) is medium or low and cannot hold a deed alone.
- Goa's DSLR portal already sends mutation alerts. Never claim to be first. Our case: forensics, hold, proof.
- Merkle logs are not our novelty (dolil-check has one). Ours is what is sealed (page scans) and who outside keeps the heads.
- Database: Neon with row-level security. Do not touch the hotscan or guidewise Supabase projects.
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
