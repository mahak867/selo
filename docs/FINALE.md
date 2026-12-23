# Finale plan: Selo in 36 hours

Written 23 Dec 2026 for team Zero Trust Issues. Every link was opened that day. Anything without a link is our judgement.
This file holds knowledge and order of work. It holds no code, no schema and no designs, because all of those must be made at the event.

- **[NOTES]** marks a part that is only usable at the venue if the organisers allow notes. We found no rule on notes. Mahak is asking.
  **If the answer is no:** leave this file at home, learn it before we travel, and write the plan again from memory in the first 20 minutes.
- **[RESULT NEEDED]** marks a number that the backend, ledger or benchmark work must supply. Do not guess it.
- Whatever the answer on notes, nobody opens the Round 1 repository at the venue.

## 0. What the organisers' pages say

| Point | What the page says | Link |
|---|---|---|
| Fresh work | All code **and designs** must be made during the sprint. Public libraries, starter kits and design systems are fine. Core logic must be new. | [FAQ, Q7](https://goabuilds.com/faq) |
| Penalty | Existing full-scale apps entered as fresh builds are disqualified. So are false commits or false authorship. | [Code of conduct](https://goabuilds.com/coc) |
| Live checks | Confirmed: judges will look at live cloud logs or database entries during the 3-minute demo. | [Judging](https://goabuilds.com/judging) |
| Red flags | Confirmed: fixed JSON shown as AI output, and an old repository with one bulk commit. | [Judging](https://goabuilds.com/judging) |
| Code freeze | 1:00 PM on day 2. Submit the repository, live link, **2-minute video** and track. Submit 20 minutes early. No sign-in wall on the live link. | [Timeline, stage 7](https://goabuilds.com/#timeline) |
| Demo | 3:30 PM. **Only the top qualifying teams go on stage.** 3 minutes, then 2 minutes of questions. The microphone is cut at 3:00. | [Timeline, stage 8](https://goabuilds.com/#timeline), [Judging](https://goabuilds.com/judging) |

The timeline is marked tentative.

**Contradictions. Ask, and plan for both.**

| Point | One source | Another source |
|---|---|---|
| Dates | Fri 15 Jan 9:00 AM to Sat 16 Jan 9:00 PM: page data and countdown on [goabuilds.com](https://goabuilds.com/) | Sat 16 Jan 9:00 AM to Sun 17 Jan 4:25 PM: [Unstop](https://unstop.com/hackathons/goa-buildathon-27-goa-buildathon-1789849). [VybeDriven](https://www.vybedriven.in/opportunities/goa-buildathon-2027) says not announced. |
| Weights | Technical 25, idea 20, impact 20, demo 20, UX 15: [Judging](https://goabuilds.com/judging) and home page | Technical 30, UX 25, originality 25, demo 20, **no impact**: [FAQ, Q9](https://goabuilds.com/faq) |
| Building time | "36 hours" everywhere | The [timeline](https://goabuilds.com/#timeline) starts the clock at 10:30 AM, asks for first commits by 1:00 PM, and freezes at 1:00 PM next day. That is **26.5 hours at most, 24 at worst.** |
| Place | North Goa: [contact page](https://goabuilds.com/contact) | South Goa: [Unstop](https://unstop.com/hackathons/goa-buildathon-27-goa-buildathon-1789849) |

**Ask the organisers (Mahak only):** May we bring written notes? When may the first commit be made? Which dates are right? Does rebuilding our own
Round 1 idea from an empty repository count as fresh? Are AI coding tools allowed, and must we say so? How are the stage teams picked?
The [timeline](https://goabuilds.com/#timeline) says the rubric is shown at the 10:30 keynote. Write it down there and adjust section 1.

## 1. What wins, by criterion

Technical work and the demo are worth 45 to 50 points in both sets of weights. UX is worth 15 or 25, so it cannot be left to the last hour.
What judges look at comes from [Judging](https://goabuilds.com/judging), in our words.

| Criterion | What judges look at | What we show | Proof they can check themselves |
|---|---|---|---|
| Technical, 25 or 30 | A hard problem, not joined-up APIs. Real backend, clean history, errors handled, public site. | A page read several times, with the readings voting. A release rule the database itself enforces. A log watched from outside. | They upload a page. They see the row. They try to break the release rule. They read our commits. |
| Idea, 20 or 25 | One fresh insight about a real person's problem. | "A forger must get every word right for its date, and a swapped page cannot match the day it was sealed." | Each finding points at the words on the page and links its source. |
| Impact, 20 or 0 | Who uses it on Monday. Legal and cost limits faced. | A lawyer, or a family abroad, checking a deed before a hearing. This needs no office to adopt anything. | They use it on their own phone with no account. |
| Demo, 20 | Live software, calm answers, no long background. | Section 7. | The judge does the key steps, not us. |
| UX, 15 or 25 | Works on a phone, readable, fast feedback, own look. | One clear path: page, finding, hold. | A stranger finishes it without help. |

The [about page](https://goabuilds.com/about) also says winners have real tests. Ours must run on every merge, where judges can see them.
We say an office *could* use the desk. We never suggest that one does.

## 2. The smallest version that wins [NOTES]

Hours use the organisers' clock, where 9:00 AM check-in is hour 0. **Code freeze is hour 28.**

One story carries everything: *a deed page goes in, the server reads it, rules find what does not fit, an officer holds it, one person alone cannot
release it, and nobody can quietly rewrite the record.*

| Hour | Clock | What must work on the live site | What we could demo if we stopped here |
|---|---|---|---|
| 6 | 3:00 PM | Upload a page. The server reads its words. A row is saved. | "This server really reads a deed, and here is the row." |
| 12 | 9:00 PM | Book, folio, date and names read with voting. Two high-confidence rules, each with a source. Hold saves a row. | "It found this problem, here is why, and I am holding it." |
| 18 | 3:00 AM | The database refuses a release by one officer. Sealed log with signed heads. The witness refuses a rewritten log. | The whole story, plain but true. **No new features after this.** |
| 24 | 9:00 AM | Phone layout, clear errors, "could not read" states, our own look. Fallback clip recorded. | The full demo, on a stranger's phone. |
| 28 | 1:00 PM | Frozen. Submitted by 12:40 PM. | The site must explain itself, because the first cut may happen without us in the room. |

**If we miss a checkpoint by an hour, cut from the top of this list. Do not argue.**

1. Second and third alert languages. They also need a native check.
2. Guided tour and extra animation.
3. A public page for browsing the log.
4. The owner's alert.
5. The objection letter.
6. Medium and low confidence rules beyond two.
7. Compact log proofs. The witness can download the whole small log and recompute it.
8. Timed witness visits. A person starts the witness by hand.
9. Boxes drawn on the scan. Quote the words instead.

**Never cut:** real reading on the server, one sourced high-confidence rule, the hold row, the refused release, and "could not read".

**How long each part takes to rebuild.** These are our estimates from reading the Round 1 code. Replace them with drill times.

| Part | Person-hours | Where the time goes |
|---|---|---|
| Reading and voting | 8 to 10 | Getting the reader and its language files to run on the free server |
| Period and archive rules | 4 to 5 | Quotes that match real, badly read text |
| Desk and two-officer release | 5 to 6 | Two approvals at the same moment |
| Signed log and witness | 9 to 12 | Exact signing format and proof edge cases |
| Screens | 8 to 12 | Phone layout and marks on the page |
| Alert and letter | 2 to 3 | Wording |
| Sample deeds, tests, deployment, video, submission | 8 to 11 | Left too late |
| **Total** | **44 to 59** | |

Four people have about 106 person-hours at most before the freeze. After sleep, meals, mentors and joining work we expect about 50. So the cut list will be used.

## 3. Hour by hour [NOTES]

We do not know who is strongest at what, so **these are roles, not guesses about people.** Mahak takes role A because Mahak is the lead.
Annika, Roshini and Kanish each take B, C or D after the January drills. Write the names in here.

- **A, lead and joiner: Mahak Fahad Koradan.** Repository, deployment, merges, the clock, the cut list, the witness, the submission.
- **B, reader: ________.** Page to words, words to fields, voting, rules.
- **C, records: ________.** Database, hold and release, sealed log. C must not run the witness, because an insider must not control it.
- **D, screens and story: ________.** Interface, phone, sample deeds, video, the demo laptop.

Each role has a backup who has practised it: A and C cover each other, and so do B and D.

| Clock (hour) | A | B | C | D |
|---|---|---|---|---|
| 9:00 (0) | Check in with photo ID. Take seats near power. **No code yet.** | Same | Same | Same |
| 10:30 (1.5) | Keynote. Write down the real rubric. Confirm when code may start. | Same | Same | Same |
| Clock starts | Public repository. README says what is new and links Round 1. Empty page live. | Reader starts on the live server | Database made, first row | Page frame on a phone |
| **13:00 (4) join** | Live page shows a database row. Lunch. | | | |
| 13:00 | Tests on every merge. Logs readable. | One page read on the live site | Save page, result and hold | Upload screen |
| **15:00 (6) join** | Checkpoint 1 | | | |
| 15:00 | Rule wording and sources | Fields and voting | Two-officer rule in the database | New sample deeds, result screen |
| 18:00 (9) | Mentors. Show it running. Ask about the hardest open problem. | Same | Same | Same |
| 18:30 | Witness, under A's own account | Two high-confidence rules | Sealed log and signed heads | Findings shown on the page |
| **21:00 (12) join** | Checkpoint 2. First cut decision. | | | |
| 21:00 | Witness against the real log | Wrong and missing readings | Log, then refused release on the live site | Phone path end to end |
| 23:00 (14) | Works | **Sleeps to 3:30** | Works | **Sleeps to 3:30** |
| **3:00 (18) join** | Checkpoint 3. Feature lock. A and C hand over to B and D at 3:30. | | | |
| 3:30 | **Sleeps to 8:00** | Strange uploads, reading time | **Sleeps to 8:00** | Look, type, contrast, phone |
| **9:00 (24) join** | Checkpoint 4. Second cut decision. | | | |
| 9:30 | Submission text | Speed. No new rules. | Runs the accuracy check on pages B has never seen | Final polish, 60-second fallback clip |
| 11:00 | Three full rehearsals together. Record the 2-minute video. | Same | Same | Same |
| 12:15 (27.25) | **Last merge was 12:00. Hands off.** Check the live site on two phones. | | | |
| 12:30 | Submit. Second person checks every link. Done by 12:40. | | | |
| 13:00 (28) | Freeze. Speaker sleeps one hour. | Keeps the site awake | Watches the logs | Sets up the demo laptop |
| 14:30 | Two rehearsals. Site warm. Fresh uploads made. | Same | Same | Same |
| 15:30 (30.5) | Demos | | | |

**Commits.** Each person commits their own work from their own account every 20 to 40 minutes, with a plain message. Do not squash.
False authorship is a [disqualifying offence](https://goabuilds.com/coc), so one person must not push everyone's work.
Our Round 1 rule of a single author does not carry over.

**Deployments.** The free plan allows [100 a day and one build at a time](https://vercel.com/docs/git). Four busy people can pass that. Deploy only from `main`.

**The demo.** D holds the demo laptop and drives. From 9:00 AM on day 2 nobody codes on it. Mahak speaks by default, as lead. Drill 7 decides who really speaks. B is the backup speaker.
