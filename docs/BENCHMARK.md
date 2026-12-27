# The held-out benchmark

How often does Selo flag a deed that does not fit its date, how often does it trouble a genuine one, and how
often does it misread the page? This file fixes what every number means. It was committed before the real
rules were run on any of these deeds.

Everything here is synthetic. The people, holdings, prices and book numbers are invented; the villages and
offices are real places. No page is a copy of a real deed, and each picture says so in its file name and
metadata.

## Latest result: a second unseen set, 27 Dec 2026

The first blind set below was opened after its run and used to repair the reader: a cleaner way of preparing faded
pages, dates that were misread because "diante" looks like "vinte", and death or marriage dates taken for the day of
the deed. So its deeds count as development deeds now, and a new set was needed.

`bench/blind2/` was written by another AI agent that had not opened the rules, the reader or any other deed in this
repository: 160 forged deeds (32 kinds, 5 each) and 160 genuine ones, of which 60 only look suspicious. The rules and
the reader were committed first (`450de34`). Then the set was read **once** as text and **once** as pictures.
Its sha256 is `720f9659c3194e473d9c1ec4038f1b4e39ad90e8eea89d4af147e2f4127d718e`.

| 320 deeds | As text | As pictures | Clean scan | Aged | Worn | Phone |
|---|---|---|---|---|---|---|
@@ROWS@@

For comparison, the rules from before the repair flag 83 of these 160 forged deeds as text, hold none and also send
2 genuine ones for a look. So the repair helped the text a little. The score is lower than on the first blind set (100 of 160) because this
set asks for other kinds of error. Selo missed every one that rests on photocopies, a governor named after 1961, the
Ministério do Ultramar before 1951, an age that does not fit the birth date, or modern spelling.

Read it with these limits:

- **Made-up deeds on drawn pages, in one typeface.** No real scan and no genuine archive deed has been tested yet.
- Planted errors mostly sit in a sentence of their own, which is easier to spot than a clever forgery.
- "Flagged" is Hold or Review. A period error alone asks an officer to look; it never holds.
- The set has now been seen. Rules changed after `450de34` need another new set.

`SET=blind2 node bench/blind/score.js` prints the text numbers again. Sources are in `bench/blind2/README.md`.

## The first blind set, 24 Dec 2026

The 720 deeds below were scored as text on 23 Dec and showed the field reader missing most errors (38 of 270). The
reader and rules were then widened with those deeds open, so they count as development deeds from that day on.

`bench/blind/` is a new set written by an AI agent that had not opened the rules, the field reader or any other deed
in this repository. 320 invented deeds in 16 styles: 160 with one clear error (32 kinds, 5 each) and 160 genuine, of
which 60 only look suspicious. The rules were committed first (`39eff0e`) and then run on it **once**.

| Exact text only | Before (`4610a0b`) | After (`39eff0e`) |
|---|---|---|
| Forged deeds flagged for a closer look | 14 of 160, 8.8% (5.3 to 14.2) | **100 of 160, 62.5%** (54.8 to 69.6) |
| Flagged on the planted words themselves | 11 of 160, 6.9% (3.9 to 11.9) | 89 of 160, 55.6% (47.9 to 63.1) |
| Genuine deeds wrongly held | 0 of 160 (0 to 2.3) | **0 of 160** (0 to 2.3) |
| Genuine deeds sent for a look for nothing | 4 of 160, 2.5% (1.0 to 6.3) | 13 of 160, 8.1% (4.8 to 13.4) |
| Could not judge, forged | 130 of 160 | 46 of 160 |
| Could not judge, genuine | 142 of 160 | 99 of 160 |

Read it with these limits:

- **Made-up deeds, exact text.** No scan noise, no stamps, no handwriting. A real scan will do worse.
- "Flagged" is Hold or Review. All 100 were Review: a period error alone asks an officer to look, it never holds.
- Selo still could not judge 99 of the 160 genuine deeds, mostly because the office, book
  or folio was not clear enough to look up. It says so instead of calling the deed clean.
- The kinds of error are ones a careful reader could date. A forger who avoids them all is not caught by these rules.
- The set has now been seen. Rules changed after `39eff0e` need another new set.

### The same deeds as pictures, 24 Dec 2026

`bench/blind/pictures.js` types each blind deed on a sheet, ages it and reads it with the real OCR. The drawing and the
scoring were committed first (`7777a9e`), then every page was read **once**. The rules differ from the text run by one
change (`ab671db`), made without looking at these pictures.

| 320 pictures | All | Clean scan | Aged | Worn | Phone |
|---|---|---|---|---|---|
| Forged deeds flagged | **56 of 160, 35.0%** (28.0 to 42.7) | 26 of 40 | 14 of 40 | 6 of 40 | 10 of 40 |
| Flagged on the planted words | 47 of 160 | 22 of 40 | 11 of 40 | 5 of 40 | 9 of 40 |
| Genuine deeds wrongly held | **0 of 160** (0 to 2.3) | 0 of 40 | 0 of 40 | 0 of 40 | 0 of 40 |
| Genuine deeds sent for a look | 9 of 160 | 4 of 40 | 2 of 40 | 1 of 40 | 2 of 40 |
| Could not judge, forged | 96 of 160 | 12 of 40 | 22 of 40 | 34 of 40 | 28 of 40 |
| Could not judge, genuine | 128 of 160 | 27 of 40 | 30 of 40 | 38 of 40 | 33 of 40 |

The pages are drawn, not real scans, and use one typeface. Selo was sure of a date that differs from the set's own on 34 of 320 pictures
(56 of 320 as text), so a sure date still needs an officer's eye. The full figures are in `bench/blind/pictures.json`.

`node bench/blind/score.js` prints the numbers again. Its sources are in `bench/blind/README.md`.

## Why it is separate

`bench/deeds.js` is the development set: the rules were tuned on it, so its scores prove nothing. The deeds in
`bench/heldout/` were written apart from it, by an AI agent that had not opened the rules, their sources, the
development deeds or the tests. It worked from its own research into what changed in Goa and when, and did not run
the real rules on these deeds.

The list of planted errors, with the date of each change and the sources opened, is in
`bench/heldout/facts.js`. **Do not read it, or the by-kind table, while the rules can still change.** Once
someone tunes the rules to this set it becomes a second development set, and a new one is needed.

## The 720 development deeds

| Group | Text | Also as pictures | What it is |
|---|---|---|---|
| Genuine, plain | 160 | 72 | Ordinary deeds, 1930 to 1970 |
| Genuine, looks wrong | 176 | 88 | 22 unusual but correct details, 8 deeds each |
| One clear error | 234 | 117 | 39 kinds of period error, 6 deeds each |
| Several errors | 36 | 15 | Two or three clear errors in one deed |
| Weak error | 54 | 18 | 6 kinds the author considers weak or disputed |
| Careful forgery | 60 | 20 | Forged, with no period error at all |
| **Total** | **720** | **330** | |

- Six acts: sale, gift, partition, exchange, perpetual lease and quittance. Openings, order, abbreviations,
  spelling, witnesses, proxies, boundaries, money and layout vary.
- About a third of the clear errors sit within three years of the change, where they are hardest to see.
- Ordinary genuine deeds also name courts, laws, licences and relatives abroad, correctly for their date, so a
  mention alone gives nothing away.
- Every deed with a planted error has a **genuine twin**: the same names, land and wording with that one detail
  put right. Twins are used only to find out why a deed was flagged. They are not counted as genuine deeds.
- Each picture has one of four levels of wear, dealt evenly within the genuine and within the forged pages:
  **clean** (a flatbed scan), **aged** (yellowed, folded, fading ribbon), **worn** (damp rings, deep folds, faint
  ink, print showing through, sometimes a torn corner or a hard photocopy) and **phone** (tilted, curled, shaded,
  often compressed twice).

## Two parts, never mixed

- **Text**: the deed's exact words go through Selo's own field reader and rules. This measures the rules.
- **Pictures**: the page goes through the real OCR, then the same rules. This measures what a user would get.
  The same 330 deeds are also scored as text, so the loss from reading can be told apart from the loss from the rules.

## What each word means

Selo gives one of four verdicts: Hold, Review, Proceed (nothing found) or Unread (could not judge).

| Term | Definition |
|---|---|
| Flagged | Verdict Hold or Review. |
| Clear error | A deed from the groups "one clear error" and "several errors". |
| **Recall** | Clear-error deeds that were flagged, out of all clear-error deeds. **Unread counts as missed.** |
| Flagged for the right reason | Flagged, and at least one finding has an id that appears more often on the forged deed than on its genuine twin, both read as text. On pictures the same ids are used, so a finding caused only by a misreading does not count. |
| **Precision** | Flagged deeds with a planted error (clear or weak), out of those plus all flagged genuine deeds. Careful forgeries are left out of both, since a flag on one is luck. |
| **False alarm, Hold** | A genuine deed given Hold, out of all genuine deeds. The worst error Selo can make. |
| **False alarm, Review** | A genuine deed given Review, out of all genuine deeds. Reported apart from Hold and never added in silently. |
| **Could not judge** | Verdict Unread. On a genuine deed it is not a false alarm; on a forged deed it is a miss. Shown separately for both. |
| Weak errors | Reported on their own line. They count in precision and not in recall. |
| Careful forgeries | Reported on their own line. No period rule can catch them, so they are **misses**, and they count in "all forgeries of every sort". |
| Several errors | Flagged once is caught. Whether each error was found is not measured. |

Precision depends on how many forged deeds are in the pile, and this pile has far more than an office would
see. The table therefore also works out precision for a pile where 1 deed in 20, 100 or 1000 has a clear error:
`recall x rate / (recall x rate + false alarms x (1 - rate))`, with Hold and Review together.

The 176 "looks wrong" deeds are deliberately over-represented, so the combined false-alarm rate should be worse
than on ordinary deeds. Plain and unusual deeds are shown apart.

### Reading a field

For date, office, book, folio, area and survey number, when the deed states one:

- **Right**: marked sure, and correct. Office is correct if it contains the name of the comarca or its town. Area
  is correct if it is any area the deed states. A survey number counts only where the deed gives a survey or
  plan number, not a tax roll number.
- **Wrong while marked sure**: marked sure, and not correct. This is the harmful one.
- **Not sure**: missing, or not marked sure, whether or not the guess was right.
- **Sure of a value the deed does not state** is counted apart.

For the parties: each principal party (not witnesses or neighbours) is **right** if a sure name equals theirs,
ignoring accents, capitals and "Dona". Sure names that belong to nobody in the deed are counted as a share of
all sure names.

### Intervals

Every share is printed as a count, a percentage and a 95% Wilson interval. With 3 pictures or 6 texts of a kind,
the by-kind rows are only a guide to where to look; quote the totals. The intervals cover chance in drawing
these deeds, not the difference between synthetic and real ones.

## Running it

```
npm run bench                      the real run: everything, 30 to 80 minutes with 6 jobs
npm run bench -- --jobs 3          gentler on the computer; stop and start again freely
npm run bench -- --text-only       rules on exact text only, under a minute. Not a result.
npm run bench -- --quick           for CI: a small text set from a different seed, totals only. Not a result.
```

A run may be stopped at any time and started again; finished pages are kept in `bench/heldout/.work`. At 30
processor-seconds a page the 330 pictures take about 30 minutes with 6 jobs. The one page timed here took 89 on a
busy computer, which would make it about 80. The run prints the time left as it goes.

A real result is written to `bench/heldout/results/heldout.json` with a readable `heldout.md` beside it. That
happens only if all of these hold: the real rules and the real OCR, rules identical to those frozen at commit
`ae70fc6`, the fixed seed and the full set, every page read, and no uncommitted change to a tracked file. Anything else is written to `bench/heldout/.work` as
`NOT-A-RESULT-...`, starts with a warning, and keeps its numbers under `trialScores` instead of `scores`.

The result names the commit that last changed the rules and a fingerprint of every rule file the run loaded. Every
run of the real rules on these deeds, complete or not, adds a line to `bench/heldout/results/history.jsonl`, and the
table says how many came before it. Commit that file with the result. To measure newer rules, change `FROZEN` in
`bench/run.js` in a commit of its own and say so next to the number, or build a new set.

`node --test test/bench.test.js` checks the generator and the arithmetic without touching the rules. It also pins the
fingerprint of the deeds, so nobody can change the set without a test failing.

## Seen before the first real run

The runner was tried with a made-up checker on 720 trial deeds from another seed, and on five trial pages. With
exact text, Selo's field reader (as frozen) found no date, book number or folio in any trial deed, and it found none
in the first five pages read by OCR either. It did return other fields, and a book number for a simpler phrase, so
the runner is not the cause. The held-out deeds were already fixed by then and were not changed because of it.

**The reader was changed after this.** The rules first frozen at `129b358` were frozen again at `ae70fc6` on 23 Dec 2026,
after the field reader had been taught more ways of writing dates, books, folios and offices. The deeds are the same. Say
so next to any result.

## What this cannot show

- These are invented deeds. Real ones have handwriting, stamps over text, marginal notes and wording this
  generator does not have. We found no 1930 to 1970 Goan deed published online to compare with.
- The errors come from one person's research. The mix is ours, not a record of how real forgeries are made.
- The deeds were written by an AI agent. It worked apart from the rules, but may share blind spots with other AI
  help used on them.
- The Portuguese has not been checked by a native speaker or a notary.
- A period error means "does not fit its date". It does not prove a forgery, and a careful forgery has none.
- Selo may also compare a deed with its demo archive. The book and folio numbers here are invented, so a finding
  from that comparison on a genuine deed counts as a false alarm; the table lists the findings behind them.

## Style sources

Read for the form and content of a notarial deed. No passage was copied.

- [Código do Notariado](https://www.poderjudicial.pr/Documentos/EvaluacionFuncionNotarial/Republica-Portuguesa-Codigo-DO-NOTARIADO.pdf), articles 40 to 63, on what a deed must contain
- [A 1720 deed of sale, transcribed in Fragmenta Historica 8](https://ceh.fcsh.unl.pt/pdf/rev/2020/52_FH8-Miguel%20Portela-5.pdf)
- [A 1979 notarial certificate](https://vlex.pt/vid/31854148)
- [A guide to Goan escrituras](https://1acre.in/guides/goa/escrituras-publicas-goa)

The sources for each dated fact are listed in `bench/heldout/facts.js`.
