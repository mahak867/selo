# Finale plan: Selo in 36 hours

Written 23 Dec 2026. Every link was opened that day. Anything without a link is our judgement.
This file holds knowledge and order of work. It holds no code, schema or designs, because those must be made at the event.

- **[NOTES]** marks a part we can use at the venue only if the organisers allow notes. We found no rule on notes. Mahak is asking.
  **If the answer is no:** learn this file before we travel, leave it at home, and rewrite the plan from memory in the first 20 minutes.
- **[RESULT NEEDED]** marks a number the backend, ledger or benchmark work must supply. Do not guess it.
- Either way, nobody opens the Round 1 repository at the venue.

## 0. What the organisers' pages say

| Point | What the page says | Link |
|---|---|---|
| Fresh work | All code **and designs** must be made during the sprint. Public libraries, starter kits and design systems are fine. | [FAQ, Q7](https://goabuilds.com/faq) |
| Penalty | Existing full-scale apps entered as fresh are disqualified. So is false authorship. | [Code of conduct](https://goabuilds.com/coc) |
| Checks | Confirmed: judges look at live logs or database entries during the demo. They mark down fixed JSON shown as AI output, and old repositories with one bulk commit. | [Judging](https://goabuilds.com/judging) |
| Freeze | 1:00 PM on day 2. Submit repository, live link, **2-minute video** and track, 20 minutes early. No sign-in wall. | [Timeline, stage 7](https://goabuilds.com/#timeline) |
| Demo | 3:30 PM. **Only top qualifying teams go on stage.** 3 minutes, then 2 of questions. | [Timeline, stage 8](https://goabuilds.com/#timeline) |

**Contradictions. Ask, and plan for both.** The timeline is also marked tentative.

| Point | One source | Another source |
|---|---|---|
| Dates | Fri 15 Jan 9 AM to Sat 16 Jan 9 PM: page data and countdown, [goabuilds.com](https://goabuilds.com/) | Sat 16 Jan 9 AM to Sun 17 Jan 4:25 PM: [Unstop](https://unstop.com/hackathons/goa-buildathon-27-goa-buildathon-1789849). Not announced: [VybeDriven](https://www.vybedriven.in/opportunities/goa-buildathon-2027) |
| Weights | Technical 25, idea 20, impact 20, demo 20, UX 15: [Judging](https://goabuilds.com/judging) | Technical 30, UX 25, originality 25, demo 20, **no impact**: [FAQ, Q9](https://goabuilds.com/faq) |
| Building time | "36 hours" | Clock starts 10:30 AM, first commits by 1:00 PM, freeze 1:00 PM next day: [timeline](https://goabuilds.com/#timeline). That is **24 to 26.5 hours.** |
| Place | North Goa: [contact page](https://goabuilds.com/contact) | South Goa: [Unstop](https://unstop.com/hackathons/goa-buildathon-27-goa-buildathon-1789849) |

**Mahak asks:** Are notes allowed? When may we first commit? Which dates? Is rebuilding our own Round 1 idea from an empty repository fresh?
Are AI coding tools allowed, and must we say so? How are stage teams picked?

## 1. What wins, by criterion

Technical work and the demo are worth 45 or 50 points together. UX is worth 15 or 25, so it cannot wait for the last hour.
The second column restates [Judging](https://goabuilds.com/judging). The rubric is [shown at the 10:30 keynote](https://goabuilds.com/#timeline), so check this table then.

| Criterion | Judges look at | We show | They can check |
|---|---|---|---|
| Technical, 25 or 30 | A hard problem, real backend, clean history | Several readings that vote. A release rule inside the database. A log watched from outside. | Upload a page, see the row, try to break the rule, read our commits |
| Idea, 20 or 25 | One fresh insight about a real problem | "A forger must get every word right for its date, and a swapped page cannot match the day it was sealed." | Each finding points at its words and links its source |
| Impact, 20 or 0 | Who uses it on Monday | A lawyer, or a family abroad, checking a deed before a hearing. No office has to adopt it. | It opens on their phone with no account |
| Demo, 20 | Live software, calm answers | Section 7 | The judge does the key steps |
| UX, 15 or 25 | Phone, contrast, speed, own look | One path: page, finding, hold | A stranger finishes it alone |

The [about page](https://goabuilds.com/about) says winners have real tests, so ours run on every merge.
We say an office *could* use the desk. We never suggest that one does.

## 2. The smallest version that wins [NOTES]

Hour 0 is check-in at 9:00 AM. **Freeze is hour 28.** One story carries everything: *a page goes in, the server reads it, rules find what does not fit,
an officer holds it, one person alone cannot release it, and nobody can quietly rewrite the record.*

| Hour | Must work on the live site | What we could demo if we stopped here |
|---|---|---|
| 6, 3 PM | Upload a page. The server reads it. A row is saved. | "This really reads a deed, and here is the row." |
| 12, 9 PM | Book, folio, date and names, with voting. Two high-confidence rules with sources. Hold saves a row. | "Here is the problem, here is why, and I am holding it." |
| 18, 3 AM | The database refuses a one-officer release. Signed, sealed log. The witness refuses a rewrite. | The whole story, plain but true. **No new features after this.** |
| 24, 9 AM | Phone layout, clear errors, "could not read", our own look. | The full demo, on a stranger's phone |
| 28, 1 PM | Frozen. Submitted by 12:40. | The site explains itself, because the first cut may happen without us |

**An hour late at a checkpoint? Cut from the top. Do not argue.**

1. Extra alert languages, which also need a native check
2. Guided tour and animation
3. Public page for browsing the log
4. The owner's alert
5. The objection letter
6. Rules below high confidence
7. Compact log proofs: the witness downloads the small log and recomputes it
8. Timed witness visits: start it by hand
9. Boxes on the scan: quote the words

**Never cut:** real reading on the server, one sourced high-confidence rule, the hold row, the refused release, "could not read".
Sponsor challenges are [optional](https://goabuilds.com/tracks). Enter one only if it needs no new part.

**Rebuild time in person-hours**, estimated from the Round 1 code. Replace with drill times. Reading and voting 8 to 10. Rules 4 to 5. Desk and release 5 to 6.
Log and witness 9 to 12. Screens 8 to 12. Alert and letter 2 to 3. Samples, tests, deployment, video and submission 8 to 11. **Total 44 to 59.**
Four people have 106 at most before the freeze. After sleep, meals and joining work we expect about 50. The cut list will be used.

## 3. Hour by hour [NOTES]

We do not know who is strongest at what, so **these are roles, not guesses.** Mahak takes A as lead. Annika, Roshini and Kanish take B, C and D after the drills.

- **A, lead and joiner: Mahak Fahad Koradan.** Repository, merges, clock, cut list, witness, submission.
- **B, reader: ________** (Annika Meril, Roshini Ramkrishnan or Kanish Karthikeyan). Page to words to fields, voting, rules.
- **C, records: ________.** Hosting account, database, hold and release, sealed log.
- **D, screens and story: ________.** Interface, sample deeds, video, demo laptop.

A and D back each other up, and so do B and C. One of each pair is always awake. The log's keys stay with B and C, and the witness's key with A and D. They never mix.

| Time | A | B | C | D |
|---|---|---|---|---|
| 9:00 | **All:** photo ID, seats near power, no code yet | | | |
| 10:30 | **All:** keynote. Note the rubric and when code may start. | | | |
| Clock starts | Public repository, README naming Round 1 | Reader starts on the live server | Empty page live, database, first row | Page frame on a phone |
| **13:00 join** | **All:** live page shows a database row | | | |
| 13:00 | Tests on every merge, readable logs | One page read live | Save page, result, hold | Upload screen |
| **15:00 join** | **All:** checkpoint, hour 6 | | | |
| 15:00 | Rule wording, sources | Fields, voting | Two-officer rule | New sample deeds, result screen |
| 18:00 | **All:** mentors. Show it running. Ask about the hardest open problem. | | | |
| 18:30 | Witness | Two rules | Sealed log, signed heads | Findings on the page |
| **21:00 join** | **All:** checkpoint, hour 12. First cut decision. | | | |
| 21:00 | Witness on the real log | Wrong and missing readings | Refused release, live | Phone path |
| 23:00 | Works | **Sleeps to 3:30** | Works | **Sleeps to 3:30** |
| **3:00 join** | **A and C:** checkpoint, hour 18. Feature lock. Hand over at 3:30. | | | |
| 3:30 | **Sleeps to 8:00** | Strange uploads, speed | **Sleeps to 8:00** | Look, contrast, phone |
| **9:00 join** | **All:** checkpoint, hour 24. Second cut decision. | | | |
| 9:30 | Submission text | Speed only, no new rules | Accuracy check on pages B has never seen | Polish, 60-second fallback clip |
| 11:00 | **All:** three rehearsals, then record the 2-minute video | | | |
| **12:00 join** | **All:** last merge. Hands off. Check two phones. | | | |
| 12:20 | Submits, done by 12:40 | Checks links signed out | | |
| 13:00 | Speaker sleeps an hour | Keeps the site awake | Watches logs | Prepares demo laptop |
| 14:30 | **All:** two rehearsals, fresh uploads. Demos at 15:30. | | | |

**Commits.** Everyone commits their own work from their own account every 20 to 40 minutes. Do not squash. One person must not push it all,
because false authorship is a [disqualifying offence](https://goabuilds.com/coc). Our single-author rule covers Round 1 only.

**Deployments.** The free plan allows [100 a day, one build at a time](https://vercel.com/docs/git). Deploy only from `main`. A merges, and D merges while A sleeps.

**Demo.** D holds the laptop and drives. After 9:00 AM nobody codes on it. C shows the database and logs from C's own laptop.
Mahak speaks by default, as lead, until drill 7 decides. B is the backup speaker.

## 4. Settled decisions [NOTES]

Do not reopen these at 3 AM.

| Decision | Why | Round 1 result |
|---|---|---|
| The server reads the page | One place to fix, log and show | [RESULT NEEDED: seconds per page on the free server] |
| Several readings vote | The reader was sometimes sure and wrong, such as an extra digit in a book number | [RESULT NEEDED: held-out fields right, wrong, unread] |
| Unclear means "could not read", never a finding and never clean | Silence would look like approval | |
| Rules decide. A model may only read or explain | A judge can check a rule and its source | |
| Only high-confidence rules can hold | Holding a genuine deed is our worst error | [RESULT NEEDED: held-out genuine deeds wrongly held] |
| "Does not fit its date", never "forged" | A careful forger can pass, and an honest deed can be odd | |
| The database enforces two different officers | A rule on the screen can be bypassed | [RESULT NEEDED: backend test, with two approvals at once] |
| The witness lives outside, in another person's account | Database guards do not stop its owner | [RESULT NEEDED: ledger test with the real key stolen] |
| Server and database both in Singapore | [Neon has no region in India](https://neon.com/docs/introduction/regions). Vercel [uses Washington unless changed](https://vercel.com/docs/regions). | [RESULT NEEDED: time to save a hold] |
| Shrink photos before sending | Vercel [refuses bodies over 4.5 MB](https://vercel.com/docs/functions/limitations) | |

**Round 1 numbers describe Round 1 code.** Measure the new code at the event, on new pages, before quoting anything.

**Claims.** Goa's land records office [already sends email and SMS notices](https://dslr.goa.gov.in/PublicNotice_Form10_subscription.aspx), and
[other projects](RIVALS.md) have public logs. Say "we found none that does this", never "first".

## 5. Rehearse before we travel

Use throwaway repositories and delete them. Nothing from practice comes to the venue. We found no shortlist date, and the finale may be 15 days
after the deadline, so start on 2 January without waiting.

| Drill | Limit | Passes when |
|---|---|---|
| 1. Empty repository to live page | 60 min | A stranger's phone shows a database row |
| 2. First page read on the free server | 2.5 h | The live link returns the words. Note the seconds. |
| 3. Fields, voting, one rule | 3 h | 10 new pages: no wrong finding, every doubt listed as unread |
| 4. Two-officer release | 90 min | The same officer is refused by the database directly. Two approvals sent together count once. |
| 5. Log and witness | 3 h | Someone with full database rights changes an old entry, and the witness refuses |
| 6. Screens from blank | 3 h | A stranger goes from upload to hold on a phone in 60 seconds, reading time aside |
| 7. The demo, 10 times | 2:55 | Three clean runs in a row, one without Wi-Fi, one with the backup speaker |
| 8. Questions | 2 min | 15 hard questions, none over 20 seconds, no claim beyond our evidence |
| 9. Swap roles | 15 min | The backup ships a small change |

Choose roles after drill 6. Then run one 12-hour rehearsal with a real night shift, at least three days before travel.

## 6. When things go wrong [NOTES]

| Problem | What we do |
|---|---|
| No internet | Hotspots from two phones on different networks. From hour 24 a full local copy with its own database is on the demo laptop. Say it is local. |
| Vercel or Neon down | Use the local copy. Never fake a live response. |
| Database asleep | Neon free [sleeps after 5 minutes and cannot be kept on](https://neon.com/docs/introduction/plans). From 3:00 PM, B opens a page that reads it every 3 minutes. |
| Logs empty | Vercel free [keeps logs for 1 hour](https://vercel.com/docs/logs/runtime). Upload fresh pages just before the demo. |
| Free computing used up | Vercel free gives [4 processor-hours a month](https://vercel.com/docs/plans/hobby), shared with the Round 1 site if the account is the same. Test reading on a laptop. |
| Reading too slow | [Stored Round 1 samples](../samples/recorded.json) took 14 to 29 seconds each on our machine. Start the read, then talk. Next, use fewer readings, never under two, and check accuracy again. |
| Teammate ill | The backup takes over. Drop the next two cuts at once. |
| Strange upload | Blank, sideways, selfie, PDF, other language: "could not read this", and no verdict. Rehearse all five. |
| Judge offers a real deed | Decline, because it holds personal data. Offer our synthetic pages. |
| Rival with the same idea | Do not attack it. Show what we saw in none of the [projects we read](RIVALS.md): Portuguese-era checks, two officers for a release, sealed page scans. |
| Live demo fails | Reload once. Then the fallback clip, clearly called a recording. Judges [mark down video in place of live use](https://goabuilds.com/judging). |
| Our prototype counts as an existing project | Ask what is acceptable and change scope. Do not hide it. |

## 7. The 3-minute demo [NOTES]

The organisers advise [architecture in the first 30 seconds, and little time on the problem](https://goabuilds.com/#timeline).

| Time | On screen | Point to make |
|---|---|---|
| 0:00 | Six printed synthetic pages | Who it is for, and the insight. A judge picks a page. |
| 0:12 | **The read starts** | Readings vote, rules decide, the database enforces, an outsider watches. All built since yesterday. |
| 0:45 | Findings on the page | One finding, its source, one innocent explanation, one thing not read |
| 1:15 | **The judge holds it on their own phone** | The word they type as a reason appears in the database row and the log |
| 1:45 | **The same officer tries to release it** | Refused on the site, then by the database itself. A second officer succeeds. |
| 2:10 | **C rewrites an old sealed page with full rights** | A runs the witness by hand. It refuses and keeps the evidence. |
| 2:40 | Phone view | Who opens this on Monday, and what it cannot do |
| 2:55 | Stop | The microphone is [cut at 3:00](https://goabuilds.com/judging) |

If the read is not back by 0:50, hold a page read earlier today, say so, and come back.
Do not rely on a timed witness run: GitHub says these [can be delayed or dropped](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows).

**Expect these questions, and answer truthfully.** How often are you wrong? What if the first scan was already forged? Who pays? What existed before this weekend? Did AI write this?
Could one person pick both officers? Yes, in the demo, because there is no sign-in wall. We prove that one account cannot do both steps. A real office would add its own sign-in.

## 8. Accounts to have ready

Open accounts before travelling. **Create projects, databases and keys at the event.** Never put a secret in the repository, a chat or this file.

| Account | Who | Check beforehand |
|---|---|---|
| GitHub | All four | Two-step sign-in works offline. Commit email matches. |
| GitHub, witness repository | A, backup D | Runs are [free for public repositories](https://docs.github.com/en/billing/concepts/product-billing/github-actions) |
| Vercel, free | C | It has [no team features](https://vercel.com/docs/plans/hobby), so finish every setting before C sleeps. Keep the repository public, or teammates' commits [do not deploy](https://vercel.com/docs/git). |
| Neon, free | C, backup B. Never A or D. | [Limits](https://neon.com/docs/introduction/plans): 1 GB, 100 compute-hours per project |
| Video host, password manager | D, all | Link opens signed out. Vault works on every laptop. |

**Secrets, by name only:** database connection and log signing key (C, B), witness signing key (A, D). The core story needs no paid service and no AI key.

**Bring** photo ID, chargers and power strips ([home page FAQ](https://goabuilds.com/)), two phones with data, a mat and an eye mask.
