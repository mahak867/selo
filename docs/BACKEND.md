# The Desk's backend

The Desk keeps its holds and its audit log in Postgres (Neon). `api/desk.js` is the only way in from the website.
Every row is synthetic demo data and is marked so. Selo is not used by any government office.

## What it guarantees, and where

| Promise | What enforces it |
|---|---|
| Visitors never see or change each other's desks | Row-level security, enabled and forced on all six tables. The visitor is set for one transaction only. |
| Nobody releases a hold alone | `selo.act()` checks it, and the constraint `release_needs_a_second_officer` holds even if that check is wrong. |
| Two approvals at once give one release | A row lock in `selo.act()`, and a trigger that refuses any step not on the path. |
| Every change is in the log | A trigger writes the line in the same transaction, so it cannot be skipped. |
| The log cannot be edited | The website's login has no right to write to it, and a trigger stops the owner and the admin too. |
| An officer cannot be faked in a request | The officer comes from a signed cookie. A name in the request is ignored. |

The path is `Pending -> Held -> Release requested -> Released`. Holding takes one officer. The officer who approves a
release must not be the one who asked for it.

## What it does not guarantee

- **Sign-in has no password.** Anyone may sit down as any demo officer. The session proves which officer was chosen, not
  who the person is. A real Desk would use the state's own officer login.
- **Whoever holds `DATABASE_URL` can claim to be any officer or visitor**, because the database trusts the website to say
  who is asking. They still cannot release alone under one name, skip a step or edit the log.
- **The admin can drop a trigger or delete a whole workspace.** The database makes tampering deliberate, not impossible. Proof against an insider
  needs a copy of the log's head kept outside, which is the seal ledger's job.
- **The limits slow a loop, not a determined attacker.** One address can open 60 desks an hour and 3000 can exist at once.
  Past that, the page falls back to its in-browser demo.

## Set up Neon and Vercel

Needs the owner's accounts. About 15 minutes, once.

1. **Make the database.** On neon.com create a project called `selo`, on the free plan, in region **AWS US East 1
   (N. Virginia)**. Vercel runs functions there unless told otherwise, and every request makes several trips to the database.
   Do not use Vercel's own "Neon" integration: it gives the website the owner's login, which ignores row-level security.
   (If that happens anyway, Selo notices and stays offline.)
2. **Make two secrets.** Run this and keep the window open. The first line is the website's database password, the second is
   the session secret.
   ```sh
   node -e "for (let i = 0; i < 2; i++) console.log(require('crypto').randomBytes(32).toString('base64url'))"
   ```
3. **Write them down outside the repo**, for example in `C:\Users\Mahak\selo-keys.env`:
   ```
   DATABASE_ADMIN_URL=postgresql://neondb_owner:...@ep-....aws.neon.tech/neondb?sslmode=verify-full
   DATABASE_URL=postgresql://selo_api:FIRST_SECRET@ep-...-pooler....aws.neon.tech/neondb?sslmode=verify-full
   SESSION_SECRET=SECOND_SECRET
   ```
   - `DATABASE_ADMIN_URL`: in Neon click **Connect**, turn **Connection pooling off**, and copy the address.
   - `DATABASE_URL`: turn **Connection pooling on** and copy the address again, so the host contains `-pooler`. Then change
     the user to `selo_api` and the password to the first secret.
   - In both, replace everything after the `?` with `sslmode=verify-full`.
4. **Set up the tables and the restricted login:**
   ```sh
   node --env-file=C:\Users\Mahak\selo-keys.env db/migrate.js
   ```
   It must print these two lines. It is safe to run again, and it gives `selo_api` the password in `DATABASE_URL`.
   ```
   Applied 001_desk.sql
   selo_api can connect, and sees no rows without a visitor
   ```
5. **Tell Vercel.** In the `selo` project open **Settings, Environment Variables** and add `DATABASE_URL` and
   `SESSION_SECRET`, type **Secret**, for Production. **Never add `DATABASE_ADMIN_URL`.**
6. **Redeploy**, then open `https://selo-chi.vercel.app/api/desk`. "This desk is not open" means it works. "The shared desk
   is offline" means a setting is missing or wrong; the function's log in Vercel says which.
7. Move `selo-keys.env` into a password manager and delete the file.

To change the database password, edit `DATABASE_URL` in that file, run step 4 again, then update Vercel. To sign everyone
out, change `SESSION_SECRET`.

To look at live rows, open **Tables** or the **SQL Editor** in Neon and choose the `selo` schema. The Neon owner sees every
workspace; the website never does. To see what the website sees:

```sql
BEGIN;
GRANT selo_api TO CURRENT_USER;
SET LOCAL ROLE selo_api;
SELECT count(*) FROM selo.cases;                                             -- 0: no visitor
SELECT set_config('selo.workspace', 'A-WORKSPACE-ID', true);
SELECT mutation_no, status, held_by, risk FROM selo.cases;                   -- that visitor's four
UPDATE selo.audit_log SET officer_id = 'OFF-2';                              -- permission denied
ROLLBACK;
```

## The API

One address, `/api/desk`. Every success returns the whole desk, so the page can redraw from any answer.

| Request | What it does |
|---|---|
| `GET` | The desk, or 401 if none is open. |
| `POST {"action":"open"}` | Opens this visitor's desk, or returns the one they have. `"fresh":true` starts a new one. |
| `POST {"action":"sign-in","seat":1,"officer":"OFF-1"}` | Signs an officer in at seat 1 or 2. Each seat has its own signed session. |
| `POST {"action":"sign-out","seat":1}` | Ends that session. |
| `POST {"action":"hold","seat":1,"mutationNo":"MUT-SAL-1187","reason":"7 findings"}` | `Pending` to `Held`. |
| `POST {"action":"request-release","seat":1,"mutationNo":"...","reason":"..."}` | `Held` to `Release requested`. |
| `POST {"action":"approve-release","seat":2,"mutationNo":"..."}` | `Release requested` to `Released`. |

`seat` says which of the visitor's own sessions to use. It is not an identity: the officer is whoever signed in there.
`reason` is optional, one line, at most 200 characters.

```json
{
  "workspace": { "note": "Synthetic demo data. No real person, deed or notice.", "expiresAt": "2026-12-24T07:00:00.000000+00:00" },
  "seats": { "1": "OFF-1", "2": null },
  "officers": [{ "id": "OFF-1", "name": "A. Fernandes", "role": "Deputy Mamlatdar, Salcete" }],
  "cases": [{
    "mutationNo": "MUT-SAL-1187", "deedId": "DEED-ILH-77-33", "risk": 100, "verdict": "Hold",
    "findings": [{ "id": "index", "check": "archive index", "severity": "high", "title": "..." }],
    "status": "Held", "heldBy": "OFF-1", "releaseRequestedBy": null, "releasedBy": null, "watchedFor": "Lydia Menezes",
    "notice": { "mutationNo": "MUT-SAL-1187", "form": "Form XIII", "taluka": "Salcete", "village": "Benaulim", "survey": "112/3",
      "ulpin": "GA22SL07B1123Q", "applicant": "...", "respondent": "...", "nature": "Sale", "office": "...",
      "postedOn": "2026-12-13", "hearingOn": "2027-01-06" }
  }],
  "log": [{ "at": "2026-12-23T07:01:02.345Z", "mutationNo": "MUT-SAL-1187", "action": "hold", "officer": "OFF-1", "reason": "7 findings" }]
}
```

Failures are `{ "error": "a sentence to show" }` with 400 (bad request), 401 (no desk, or nobody signed in), 403 (not from
Selo's own page), 404, 405, 409 (step not open, or same officer), 413, 415, 429 (too many new desks) or 500.
**503 also has `"offline": true`: use the in-browser demo.**

## Try it without Neon

`db/local.js` runs the same Postgres rules inside Node (PGlite):

```js
const { openLocal } = require('./db/local.js');
process.env.SESSION_SECRET ||= require('node:crypto').randomBytes(32).toString('hex');
require('./api/_lib/db.js').use((await openLocal()).pool);  // openLocal('some/folder') keeps the data
```

`node --test test/db.test.js` runs the tests that way. Each important one also removes its protection and checks that the
attack then works. PGlite has a single connection, so it cannot show two officers racing, the `pg` driver, Neon's pooler or
network failures. With `SELO_TEST_SERVER` set to a local Postgres the same tests use real connections and the race runs too.
