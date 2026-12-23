# Finale plan: Selo in 36 hours

Written 23 Dec 2026 for team Zero Trust Issues. Every link was opened that day. Anything without a link is our judgement.
This file holds knowledge and order of work. It holds no code, no schema and no designs, because all of those must be made at the event.

- **[NOTES]** marks a part that is only usable at the venue if the organisers allow notes. We found no rule on notes. Mahak is asking.
  **If the answer is no:** leave this file at home, learn it before we travel, and write the plan again from memory in the first 20 minutes. Sections 5 and 8 happen before the event, so they still apply.
- **[RESULT NEEDED]** marks a number that the backend, ledger or benchmark work must supply. Do not guess it.
- Whatever the answer on notes, nobody opens the Round 1 repository at the venue.

## 0. What the organisers' pages say

| Point | What the page says | Link |
|---|---|---|
| Fresh work | All code **and designs** must be made during the sprint. Public libraries, starter kits and design systems are fine. Core logic must be new. | [FAQ, Q7](https://goabuilds.com/faq) |
| Penalty | Existing full-scale apps entered as fresh builds are disqualified. So are false commits or false authorship. | [Code of conduct](https://goabuilds.com/coc) |
| Checks | Confirmed: judges look at live logs or database entries during the demo. They mark down fixed JSON shown as AI output, and old repositories with one bulk commit. | [Judging](https://goabuilds.com/judging) |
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

Technical work and the demo are worth 45 or 50 points. UX is worth 15 or 25, so it cannot wait for the last hour. The second column restates [Judging](https://goabuilds.com/judging).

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

We enter Open Innovation. Sponsor challenges are [optional extras](https://goabuilds.com/tracks). Take one only if it needs no new part.

**Never cut:** real reading on the server, one sourced high-confidence rule, the hold row, the refused release, and "could not read".

**Rebuild time, in person-hours.** Our estimates from reading the Round 1 code. Replace them with drill times.

| Part | Hours | Main risk |
|---|---|---|
| Reading and voting | 8 to 10 | The reader's language files on the free server |
| Rules | 4 to 5 | Matching badly read words |
| Desk and release | 5 to 6 | Two approvals at the same moment |
| Signed log and witness | 9 to 12 | Exact signing format |
| Screens | 8 to 12 | Phone layout |
| Alert and letter | 2 to 3 | First to be cut |
| Samples, tests, deployment, video, submission | 8 to 11 | Left too late |
| **Total** | **44 to 59** | |

Four people have 106 person-hours at most before the freeze. After sleep, meals and joining work we expect about 50. The cut list will be used.

## 3. Hour by hour [NOTES]

We do not know who is strongest at what, so **these are roles, not guesses about people.** Mahak takes role A because Mahak is the lead.
Annika, Roshini and Kanish each take B, C or D after the January drills. Write the names in here.

- **A, lead and joiner: Mahak Fahad Koradan.** Repository, deployment, merges, the clock, the cut list, the witness, the submission.
- **B, reader: ________.** Page to words, words to fields, voting, rules.
- **C, records: ________.** Database, hold and release, sealed log. C must not run the witness, because an insider must not control it.
- **D, screens and story: ________.** Interface, phone, sample deeds, video, the demo laptop.

Backups: A and D cover each other, and so do B and C. One of each pair is awake at all times. Nobody ever controls both the log and the witness.

| Clock (hour) | A | B | C | D |
|---|---|---|---|---|
| 9:00 (0) | Check in with photo ID. Take seats near power. **No code yet.** | Same | Same | Same |
| 10:30 (1.5) | Keynote. Write down the real rubric. Confirm when code may start. | Same | Same | Same |
| Clock starts | Public repository. README says what is new and links Round 1. Empty page live. | Reader starts on the live server | Database made, first row | Page frame on a phone |
| **13:00 (4) join** | **All:** live page shows a database row. Lunch. | | | |
| 13:00 | Tests on every merge. Logs readable. | One page read on the live site | Save page, result and hold | Upload screen |
| **15:00 (6) join** | **All:** checkpoint 1 | | | |
| 15:00 | Rule wording and sources | Fields and voting | Two-officer rule in the database | New sample deeds, result screen |
| 18:00 (9) | Mentors. Show it running. Ask about the hardest open problem. | Same | Same | Same |
| 18:30 | Witness, under A's own account | Two high-confidence rules | Sealed log and signed heads | Findings shown on the page |
| **21:00 (12) join** | **All:** checkpoint 2. First cut decision. | | | |
| 21:00 | Witness against the real log | Wrong and missing readings | Log, then refused release on the live site | Phone path end to end |
| 23:00 (14) | Works | **Sleeps to 3:30** | Works | **Sleeps to 3:30** |
| **3:00 (18) join** | **A and C:** checkpoint 3, feature lock. Hand over to B and D at 3:30. | | | |
| 3:30 | **Sleeps to 8:00** | Strange uploads, reading time | **Sleeps to 8:00** | Look, type, contrast, phone |
| **9:00 (24) join** | **All:** checkpoint 4. Second cut decision. | | | |
| 9:30 | Submission text | Speed. No new rules. | Runs the accuracy check on pages B has never seen | Final polish, 60-second fallback clip |
| 11:00 | Three full rehearsals together. Record the 2-minute video. | Same | Same | Same |
| 12:00 (27) | **All:** last merge. Hands off. Check the live site on two phones. | | | |
| 12:20 | Submits. Done by 12:40. | Checks every link signed out | | |
| 13:00 (28) | Freeze. Speaker sleeps one hour. | Keeps the site awake | Watches the logs | Sets up the demo laptop |
| 14:30 | Two rehearsals. Site warm. Fresh uploads made. | Same | Same | Same |
| 15:30 (30.5) | **All:** demos, if chosen | | | |

**Commits.** Each person commits their own work from their own account every 20 to 40 minutes, with a plain message. Do not squash.
False authorship is a [disqualifying offence](https://goabuilds.com/coc), so one person must not push everyone's work.
Our Round 1 rule of a single author does not carry over.

**Deployments.** The free plan allows [100 a day and one build at a time](https://vercel.com/docs/git). Four busy people can pass that. Deploy only from `main`. A merges, and D merges while A sleeps.

**The demo.** D holds the demo laptop and drives. From 9:00 AM on day 2 nobody codes on it. Mahak speaks by default, as lead. Drill 7 decides who really speaks. B is the backup speaker.

## 4. Settled decisions [NOTES]

Do not reopen these at 3 AM.

| Decision | Why | Round 1 result |
|---|---|---|
| The server reads the page, not the phone | One place to fix, log and show to a judge | [RESULT NEEDED: seconds per page on the free server] |
| Several readings vote on each field | In Round 1 the reader was sometimes sure and wrong, such as an extra digit on a book number | [RESULT NEEDED: held-out fields right, wrong and unread] |
| Unclear means "could not read". Never a finding, never a clean result | Silence would look like approval | [RESULT NEEDED: genuine deeds wrongly held, held-out set] |
| Rules decide. A model may only read or explain | A judge can check a rule and its source | |
| Only high-confidence rules can hold | Holding a genuine deed is our worst error | Same number as above |
| We say "does not fit its date", never "forged" | A careful forger can pass, and an honest deed can be odd | |
| The database enforces two different officers | A rule on the screen can be bypassed | [RESULT NEEDED: backend test, including two approvals at once] |
| The log's witness lives outside, under another person's account | Database guards do not stop the database's owner | [RESULT NEEDED: ledger test with the real key stolen] |
| Server and database both in Singapore | [Neon has no region in India](https://neon.com/docs/introduction/regions), and Vercel [runs in Washington unless changed](https://vercel.com/docs/regions) | [RESULT NEEDED: time to save a hold] |
| Shrink photos before sending | Vercel [refuses bodies over 4.5 MB](https://vercel.com/docs/functions/limitations) | |

**Round 1 numbers describe Round 1 code.** The finale code is new, so measure it again at the event, on new pages, before quoting anything.

**Claims.** Goa's land records office [already offers email and SMS notices](https://dslr.goa.gov.in/PublicNotice_Form10_subscription.aspx), so we do not claim alerts are new.
Public logs of this kind exist too (see [RIVALS.md](RIVALS.md)). Say "we found none that does this", never "first".

## 5. Rehearse before we travel

Use throwaway repositories and delete them. Nothing from practice comes to the venue.
We found no shortlist date, and the finale may be 15 days after the 31 December deadline. Start on 2 January without waiting for the result.

| Drill | Time limit | Passes when |
|---|---|---|
| 1. Empty repository to live page | 60 minutes | A stranger's phone shows a row from the database |
| 2. First page read on the free server | 2.5 hours | The live link, not a laptop, returns the words. Write down the seconds. |
| 3. Fields, voting and one rule | 3 hours | On 10 new pages: no wrong finding, and every doubt is listed as unread |
| 4. Two-officer release | 90 minutes | The same officer is refused when asking the database directly. Two approvals sent together count once. |
| 5. Log and witness | 3 hours | A person with full database rights changes an old entry, and the witness refuses |
| 6. Screens from a blank page | 3 hours | A stranger goes from upload to hold on a small phone in 60 seconds, reading time aside, with no help |
| 7. The demo, 10 times | 2:55 each | Three clean runs in a row: one with Wi-Fi off, one with the backup speaker |
| 8. Questions | 2 minutes | 15 hard questions. No answer over 20 seconds. No claim beyond our evidence. |
| 9. Swap roles | 15 minutes | The backup makes and deploys a small change |

Choose roles after drills 1 to 6. Then run one 12-hour rehearsal with a real night shift, at least three days before we travel.

## 6. When things go wrong [NOTES]

| Problem | What we do |
|---|---|
| No internet | Hotspots from two phones on different networks. From hour 24 a full local copy, with its own database, runs on the demo laptop. Say it is local. |
| Vercel or Neon down | Switch to the local copy. Never fake a live response. |
| Database asleep | Neon free [sleeps after 5 minutes, and this cannot be turned off](https://neon.com/docs/introduction/plans). From 3:00 PM, B opens a page that reads the database every 3 minutes. |
| Logs empty | Vercel free [keeps logs for 1 hour](https://vercel.com/docs/logs/runtime). Make fresh uploads at 2:30 PM and just before we go up. |
| Free computing time used up | Vercel free includes [4 processor-hours a month](https://vercel.com/docs/plans/hobby). The Round 1 site uses the same allowance if it shares an account. Test reading on a laptop. Check usage at hours 12 and 24. |
| Reading too slow | Our [stored Round 1 samples](../samples/recorded.json) took 14 to 29 seconds each on our machine. Start the read first and talk over it. Then use fewer readings, but never fewer than two, and re-check accuracy. |
| Teammate ill | The backup takes the role. Drop the next two items on the cut list at once. |
| Judge uploads something strange | Blank, sideways, a selfie, a PDF, another language: a calm "could not read this" and no verdict. Rehearse all five. |
| Judge offers a real deed | Decline politely, because it holds personal data. Offer our synthetic pages. |
| Rival with the same idea | Do not attack it. Show what we saw in none of the [projects we read](RIVALS.md): Portuguese-era checks, two officers needed for a release, sealed page scans. |
| Live demo fails | Reload once. Then the fallback clip, clearly called a recording, with its time. Judges [mark down teams who only play a video](https://goabuilds.com/judging). |
| Our prototype counts as an existing project | Ask what would be acceptable and change scope. Do not guess and do not hide it. |

## 7. The 3-minute demo [NOTES]

The organisers advise [architecture in the first 30 seconds, and little time on the problem](https://goabuilds.com/#timeline).

| Time | On screen | Say, in our own words on the day |
|---|---|---|
| 0:00 | Six printed pages on the table | Who this is for and the one insight. A judge picks a page. |
| 0:12 | **The read starts** | Architecture while it runs: readings vote, rules decide, database enforces, outsider watches. All built since yesterday. |
| 0:45 | Findings on the page | One finding, its source, one innocent explanation, one thing it could not read. |
| 1:15 | **Judge holds it on their own phone** | They type any word as the reason. That word appears in the database row and the live log. |
| 1:45 | **Same officer tries to release it** | Refused on the site, then refused again in the database itself. A second officer releases it. |
| 2:10 | **C rewrites an old sealed page with full rights** | A runs the witness. It refuses and keeps the evidence. |
| 2:40 | The phone view | Who opens this on Monday. What it cannot do. |
| 2:55 | Stop | The microphone is cut at 3:00. |

If the read is not back by 0:50, do the hold on an earlier page that was read today, say so, and come back.
Start the witness by hand. GitHub says timed runs [can be delayed or dropped](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows).

Prepare for these questions: How often are you wrong? What if the first scan was already forged? Who pays? What did you build before this weekend?
Did AI write this? Could one person pick both officers? Answer each one plainly and truthfully. On the last: yes, in the demo, because the organisers want no sign-in wall.
The rule we prove is that one account cannot do both steps. A real office would add its own sign-in.

## 8. Accounts to have ready

Set these up before travelling. **Create the projects, databases and keys at the event.** Never write a secret in the repository, a chat or this file.

| Account | Who | Check beforehand |
|---|---|---|
| GitHub, four accounts | Everyone | Two-step sign-in works offline. Commit email matches the account. |
| GitHub, witness repository | A, with D as backup | Actions are [free for public repositories](https://docs.github.com/en/billing/concepts/product-billing/github-actions) |
| Vercel, free | One owner, chosen now | The free plan has [no team features](https://vercel.com/docs/plans/hobby), so the demo laptop signs in as the owner to show logs. Keep the repository public: teammates' commits to a private one [do not deploy](https://vercel.com/docs/git). |
| Neon, free | C, with B as second owner. Not A, who runs the witness. | Region choice. [Limits](https://neon.com/docs/introduction/plans): 1 GB and 100 compute-hours per project. |
| Video host | D | An unlisted link opens when signed out |
| Unstop and organisers' chat | Mahak | Team of four is confirmed |
| Password manager | Everyone | Shared vault works on all laptops |

**Secrets we will need, by name only:** database connection, log signing key (C), witness signing key (A, never C or B).
We need no paid service and no AI key for the core story.

**Bring:** government photo ID, power strips and chargers ([home page FAQ](https://goabuilds.com/)), two phones with data, a mat and an eye mask.
