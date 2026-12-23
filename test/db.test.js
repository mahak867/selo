/*
 * The Desk's database and API. By default this runs on PGlite: real Postgres inside Node, one connection.
 * To run the same tests, plus the race between two connections, against a real local server:
 *   SELO_TEST_SERVER=postgres://postgres:...@localhost:5432/postgres node --test test/db.test.js
 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { Readable } = require('node:stream');
const { openLocal } = require('../db/local.js');
const { migrate } = require('../db/migrate.js');
const db = require('../api/_lib/db.js');
const session = require('../api/_lib/session.js');
const seed = require('../api/_lib/seed.js');
const handler = require('../api/desk.js');
const Selo = require('../engine.js');
const data = require('../data.js');

const SERVER = process.env.SELO_TEST_SERVER;
const TABLES = ['workspaces', 'officers', 'parcels', 'notices', 'cases', 'audit_log'];
const NO = 'MUT-SAL-1187';
process.env.SESSION_SECRET = crypto.randomBytes(32).toString('hex');

// The same shape as openLocal, on a throwaway database of a real server.
async function openServer(url) {
  const { Client, Pool } = require('pg');
  assert.match(new URL(url).hostname, /^(localhost|127\.0\.0\.1)$/, 'tests only ever run against a local server');
  const name = 'selo_test_' + crypto.randomBytes(4).toString('hex'), password = crypto.randomBytes(24).toString('base64url');
  const root = new Client({ connectionString: url });
  await root.connect();
  await root.query('DO $$ BEGIN CREATE ROLE neon_like_admin CREATEROLE CREATEDB BYPASSRLS; EXCEPTION WHEN duplicate_object THEN NULL; END $$');
  await root.query(`ALTER ROLE neon_like_admin LOGIN PASSWORD '${password}'`);
  await root.query(`CREATE DATABASE ${name} OWNER neon_like_admin`);
  const as = (user) => new Pool({ connectionString: Object.assign(new URL(url), { username: user, password, pathname: '/' + name }).href });
  const admin = as('neon_like_admin'), pool = as('selo_api');
  const c = await admin.connect();
  await migrate(c, password);
  c.release();
  return {
    pool, admin: (text, params) => admin.query(text, params), connect: () => admin.connect(),
    close: async () => { await pool.end(); await admin.end(); await root.query(`DROP DATABASE ${name}`); await root.end(); }
  };
}

let local, a, b;
const start = (who) => db.transaction({}, async (q) => (await q('SELECT selo.start_workspace($1, $2) AS id', [who, seed])).rows[0].id);
const act = (workspace, officer, action, no = NO) => db.transaction({ workspace, officer }, (q) => q('SELECT selo.act($1, $2, $3)', [no, action, '']));
const look = async (workspace, sql) => (await db.transaction({ workspace }, (q) => q(sql))).rows;
const status = async (workspace) => (await look(workspace, `SELECT status FROM selo.cases WHERE mutation_no = '${NO}'`))[0].status;

test.before(async () => {
  local = await (SERVER ? openServer(SERVER) : openLocal());
  db.use(local.pool);
  await local.admin('GRANT selo_api TO neon_like_admin'); // lets attempt() below step down to selo_api
});
test.after(() => local.close());
test.beforeEach(async () => { a = await start(crypto.randomUUID()); b = await start(crypto.randomUUID()); });

/*
 * Makes one attempt as selo_api and undoes it. `without` is SQL that removes a protection first.
 * Each important test makes the attempt twice: as shipped it must fail, and without the protection it
 * must succeed. If the second did not hold, the first would prove nothing.
 */
async function attempt(tryIt, { without = '', workspace = a, officer = 'OFF-1', role = 'selo_api' } = {}) {
  const c = await local.connect('neon_like_admin');
  try {
    await c.query('BEGIN');
    if (without) await c.query(without);
    await c.query(`SET LOCAL ROLE ${role}`);
    await c.query("SELECT set_config('selo.workspace', $1, true), set_config('selo.officer', $2, true)", [workspace, officer]);
    const got = await tryIt((text, params) => c.query(text, params));
    return got.rows.length ? got.rows : 'worked, no rows';
  } catch (e) {
    return 'refused: ' + e.message;
  } finally {
    await c.query('ROLLBACK');
    c.release();
  }
}
const refused = /^refused: /;

// ---------- Roles and row-level security ----------

test('the website logs in as a role with no special powers, which can only read', async () => {
  const [who] = await look(a, 'SELECT session_user::text AS name, rolsuper, rolbypassrls, rolcreaterole FROM pg_roles WHERE rolname = session_user');
  assert.deepEqual(who, { name: 'selo_api', rolsuper: false, rolbypassrls: false, rolcreaterole: false });
  const { rows } = await local.admin(`SELECT c.relname::text, c.relrowsecurity AND c.relforcerowsecurity AS guarded, pg_get_userbyid(c.relowner)::text AS owner,
    has_table_privilege('selo_api', c.oid, 'INSERT, UPDATE, DELETE, TRUNCATE') AS writable
    FROM pg_class c WHERE c.relnamespace = 'selo'::regnamespace AND c.relkind = 'r' ORDER BY 1`);
  assert.deepEqual(rows, [...TABLES].sort().map((relname) => ({ relname, guarded: true, owner: 'selo_owner', writable: false })));
});

test('running the migrations again changes nothing', async () => {
  const c = await local.connect('neon_like_admin');
  try { assert.deepEqual(await migrate(c), []); } finally { c.release(); }
});

test('a website role with extra rights stops the migration', async () => {
  await local.admin('ALTER ROLE selo_api CREATEDB');
  const c = await local.connect('neon_like_admin');
  try { await assert.rejects(migrate(c), /selo_api has more rights/); } finally { c.release(); await local.admin('ALTER ROLE selo_api NOCREATEDB'); }
});

test('without a workspace there are no rows, in any table', async () => {
  await act(b, 'OFF-1', 'hold'); // so the log is not empty
  for (const t of TABLES) {
    const count = (q) => q(`SELECT count(*)::int AS n FROM selo.${t}`);
    assert.deepEqual(await attempt(count, { workspace: '' }), [{ n: 0 }], t);
    const [{ n }] = await attempt(count, { workspace: '', without: `ALTER TABLE selo.${t} DISABLE ROW LEVEL SECURITY` });
    assert.ok(n > 0, t + ' should be readable once its protection is gone');
  }
});

test('another workspace is invisible', async () => {
  await act(b, 'OFF-1', 'hold');
  for (const t of TABLES) {
    const peek = (q) => q(`SELECT count(*)::int AS n FROM selo.${t} WHERE ${t === 'workspaces' ? 'id' : 'workspace_id'} = '${b}'`);
    assert.deepEqual(await attempt(peek), [{ n: 0 }], t);
    const [{ n }] = await attempt(peek, { without: `ALTER TABLE selo.${t} DISABLE ROW LEVEL SECURITY` });
    assert.ok(n > 0, t);
  }
});

test('another workspace cannot be written to, even if the write rights were granted by mistake', async () => {
  const GRANT = 'GRANT INSERT, UPDATE, DELETE ON selo.officers TO selo_api;';
  const rename = (q) => q(`UPDATE selo.officers SET name = 'X' WHERE workspace_id = '${b}' RETURNING id`);
  const add = (q) => q(`INSERT INTO selo.officers VALUES ('${b}', 'OFF-9', 'X', 'X') RETURNING id`);
  assert.match(await attempt(rename), refused);
  assert.equal(await attempt(rename, { without: GRANT }), 'worked, no rows');
  assert.match(await attempt(add, { without: GRANT }), /row-level security/);
  const off = GRANT + 'ALTER TABLE selo.officers DISABLE ROW LEVEL SECURITY';
  assert.equal((await attempt(rename, { without: off })).length, 3);
  assert.equal((await attempt(add, { without: off })).length, 1);
});

test('an action reaches only the visitor\'s own copy of a mutation', async () => {
  await act(a, 'OFF-1', 'hold');
  assert.equal(await status(a), 'Held');
  assert.equal(await status(b), 'Pending');
});

test('a connection carries nothing over to the next visitor, even after an error', async () => {
  const count = async (setFirst) => {
    const c = await local.pool.connect();
    try {
      if (setFirst) await c.query("SELECT set_config('selo.workspace', $1, false)", [a]);
      const n = (await c.query('SELECT count(*)::int AS n FROM selo.cases')).rows[0].n;
      if (setFirst) await c.query("SELECT set_config('selo.workspace', '', false)");
      return n;
    } finally { c.release(); }
  };
  await act(a, 'OFF-1', 'hold');
  assert.equal(await count(), 0);
  await assert.rejects(act(a, 'OFF-1', 'hold'));
  assert.equal(await count(), 0);
  // Had the API set the visitor for the session and not the transaction, the next one would see these rows.
  assert.equal(await count(true), 4);
});

// ---------- Two officers ----------

test('the officer who asked for a release cannot approve it', async () => {
  await act(a, 'OFF-1', 'hold');
  await act(a, 'OFF-1', 'request-release');
  const approve = (q) => q(`SELECT selo.act('${NO}', 'approve-release', '')`);
  assert.match(await attempt(approve), /a different officer must approve/);
  assert.match(await attempt((q) => q("UPDATE selo.cases SET status = 'Released', released_by = 'OFF-1'")), /permission denied/);

  // Take the check out of the function: the constraint on the table still refuses.
  const { rows: [{ src }] } = await local.admin("SELECT pg_get_functiondef('selo.act'::regproc) AS src");
  const careless = src.replace('IF c.release_requested_by = me THEN', 'IF false THEN');
  assert.notEqual(careless, src);
  assert.match(await attempt(approve, { without: careless }), /release_needs_a_second_officer/);
  // Take both away and it goes through, so these two are what stops it.
  const both = careless + '; ALTER TABLE selo.cases DROP CONSTRAINT release_needs_a_second_officer';
  assert.doesNotMatch(String(await attempt(approve, { without: both })), refused);

  await act(a, 'OFF-2', 'approve-release');
  assert.deepEqual(await look(a, `SELECT status, held_by, release_requested_by, released_by FROM selo.cases WHERE mutation_no = '${NO}'`),
    [{ status: 'Released', held_by: 'OFF-1', release_requested_by: 'OFF-1', released_by: 'OFF-2' }]);
});

test('steps cannot be skipped, repeated or taken by nobody', async () => {
  await assert.rejects(act(a, 'OFF-1', 'request-release'), { code: 'SE409' });
  await assert.rejects(act(a, 'OFF-1', 'approve-release'), { code: 'SE409' });
  await assert.rejects(act(a, '', 'hold'), { code: 'SE401' });
  await assert.rejects(act(a, 'OFF-99', 'hold'), { code: 'SE401' });
  await assert.rejects(act(a, 'OFF-1', 'hold', 'MUT-NONE'), { code: 'SE404' });
  await act(a, 'OFF-1', 'hold');
  await assert.rejects(act(a, 'OFF-2', 'hold'), { code: 'SE409' });

  // The trigger refuses an illegal step even from the role that owns the tables.
  const jump = (q) => q(`UPDATE selo.cases SET status = 'Pending', held_by = NULL WHERE mutation_no = '${NO}'`);
  assert.match(await attempt(jump, { role: 'selo_owner' }), /cannot go from Held to Pending/);
  assert.equal(await attempt(jump, { role: 'selo_owner', without: 'DROP TRIGGER record_step ON selo.cases' }), 'worked, no rows');
});

test('two approvals sent together give one release and one line in the log', async () => {
  await act(a, 'OFF-1', 'hold');
  await act(a, 'OFF-1', 'request-release');
  const results = await Promise.allSettled([act(a, 'OFF-2', 'approve-release'), act(a, 'OFF-3', 'approve-release')]);
  assert.deepEqual(results.map((r) => r.status).sort(), ['fulfilled', 'rejected']);
  assert.equal(results.find((r) => r.status === 'rejected').reason.code, 'SE409');
  assert.equal((await look(a, "SELECT id FROM selo.audit_log WHERE action = 'approve-release'")).length, 1);
});

// Two officers approve on two connections, and the first has not committed when the second asks.
async function race() {
  const ws = await start(crypto.randomUUID());
  await act(ws, 'OFF-1', 'hold');
  await act(ws, 'OFF-1', 'request-release');
  const first = await local.pool.connect(), second = await local.pool.connect();
  const begin = async (c, officer) => {
    await c.query('BEGIN');
    await c.query("SELECT set_config('selo.workspace', $1, true), set_config('selo.officer', $2, true)", [ws, officer]);
    return (await c.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
  };
  const approve = (c) => c.query("SELECT selo.act($1, 'approve-release', '')", [NO]);
  try {
    await begin(first, 'OFF-2');
    const pid = await begin(second, 'OFF-3');
    await approve(first);
    const waiting = approve(second).then(() => 'released twice', (e) => e.code);
    for (let blocked = 0; !blocked;) blocked = (await local.admin('SELECT cardinality(pg_blocking_pids($1)) AS n', [pid])).rows[0].n;
    await first.query('COMMIT');
    const outcome = await waiting;
    await second.query(outcome === 'released twice' ? 'COMMIT' : 'ROLLBACK');
    const [{ released_by }] = await look(ws, `SELECT released_by FROM selo.cases WHERE mutation_no = '${NO}'`);
    return [outcome, released_by];
  } finally { first.release(); second.release(); }
}

test('on two real connections, the second approval waits for the first and is then refused', { skip: !SERVER && 'PGlite has one connection. Set SELO_TEST_SERVER to run this.', timeout: 30000 }, async () => {
  assert.deepEqual(await race(), ['SE409', 'OFF-2']);
  // Without the lock the trigger still refuses. Without both, the second officer overwrites the first.
  const { rows: [{ src }] } = await local.admin("SELECT pg_get_functiondef('selo.act'::regproc) AS src");
  const unlocked = src.replace(' FOR UPDATE', '');
  assert.notEqual(unlocked, src);
  try {
    await local.admin(unlocked);
    assert.deepEqual(await race(), ['SE409', 'OFF-2']);
    await local.admin('ALTER TABLE selo.cases DISABLE TRIGGER record_step');
    assert.deepEqual(await race(), ['released twice', 'OFF-3']);
  } finally {
    await local.admin(src);
    await local.admin('ALTER TABLE selo.cases ENABLE TRIGGER record_step');
  }
});

// ---------- The audit log ----------

test('nobody can change or remove a line of the audit log', async () => {
  await act(a, 'OFF-1', 'hold');
  const GRANT = 'GRANT UPDATE, DELETE, TRUNCATE ON selo.audit_log TO selo_api;';
  const UNGUARDED = GRANT + 'DROP TRIGGER keep_log ON selo.audit_log; DROP TRIGGER keep_log_whole ON selo.audit_log';
  for (const sql of ["UPDATE selo.audit_log SET officer_id = 'OFF-3' RETURNING id", 'DELETE FROM selo.audit_log RETURNING id', 'TRUNCATE selo.audit_log']) {
    const change = (q) => q(sql);
    assert.match(await attempt(change), /permission denied/, sql);
    assert.match(await attempt(change, { without: GRANT }), /can only be added to/, sql);
    assert.match(await attempt(change, { role: 'neon_like_admin' }), /can only be added to/, sql + ' by the admin');
    assert.doesNotMatch(String(await attempt(change, { without: UNGUARDED })), refused, sql);
  }
  const invent = (q) => q(`INSERT INTO selo.audit_log (workspace_id, mutation_no, action, officer_id, reason) VALUES ('${a}', '${NO}', 'hold', 'OFF-2', '')`);
  assert.match(await attempt(invent), /permission denied/);
});

test('a change and its line in the log happen together or not at all', async () => {
  const hold = async (q) => { await q(`SELECT selo.act('${NO}', 'hold', 'seven findings')`); return q('SELECT mutation_no, action, officer_id, reason FROM selo.audit_log'); };
  assert.deepEqual(await attempt(hold), [{ mutation_no: NO, action: 'hold', officer_id: 'OFF-1', reason: 'seven findings' }]);
  await local.admin('ALTER TABLE selo.audit_log ADD CONSTRAINT full_disk CHECK (false) NOT VALID');
  try { await assert.rejects(act(a, 'OFF-1', 'hold'), /full_disk/); } finally { await local.admin('ALTER TABLE selo.audit_log DROP CONSTRAINT full_disk'); }
  assert.equal(await status(a), 'Pending');
});

// ---------- Workspaces ----------

test('risk and verdict in the rows are what the rules say, and every row is marked synthetic', async () => {
  const rows = await look(a, 'SELECT mutation_no, risk, verdict, jsonb_array_length(findings) AS findings, synthetic FROM selo.cases ORDER BY risk DESC, mutation_no');
  assert.deepEqual(rows, Selo.deskQueue(data).map((q) => ({ mutation_no: q.mutationNo, risk: q.risk, verdict: q.verdict, findings: q.result.findings.length, synthetic: true })));
  assert.match((await look(a, 'SELECT note FROM selo.workspaces'))[0].note, /^Synthetic/);
});

test('an expired workspace goes with its log when the next visitor arrives; a live one stays', async () => {
  await act(a, 'OFF-1', 'hold');
  await act(b, 'OFF-1', 'hold');
  await local.admin("UPDATE selo.workspaces SET expires_at = now() - interval '1 minute' WHERE id = $1", [a]);
  await start('next');
  const left = async (id) => (await local.admin(`SELECT (SELECT count(*)::int FROM selo.workspaces WHERE id = $1) AS spaces,
    (SELECT count(*)::int FROM selo.cases WHERE workspace_id = $1) AS cases, (SELECT count(*)::int FROM selo.audit_log WHERE workspace_id = $1) AS lines`, [id])).rows[0];
  assert.deepEqual(await left(a), { spaces: 0, cases: 0, lines: 0 });
  assert.deepEqual(await left(b), { spaces: 1, cases: 4, lines: 1 });
});

test('one address cannot open workspaces without end, and others are not affected', async () => {
  for (let i = 0; i < 60; i++) await start('looping');
  await assert.rejects(start('looping'), { code: 'SE429' });
  await start('someone else');
});

// ---------- The API ----------

// A browser with a cookie jar. `jar` can be edited to play a forger.
function browser(ip = crypto.randomUUID()) {
  const jar = {};
  async function send(method, body, headers) {
    const text = body === undefined ? [] : [typeof body === 'string' ? body : JSON.stringify(body)];
    const req = Object.assign(Readable.from(text), { method, headers: { 'x-real-ip': ip, cookie: Object.entries(jar).map(([k, v]) => k + '=' + v).join('; '), ...headers } });
    const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(c) { this.code = c; return this; }, json(x) { this.body = x; return this; } };
    await handler(req, res);
    for (const c of res.headers['Set-Cookie'] || []) { const [, k, v] = /^([^=]+)=([^;]*)/.exec(c); if (v) jar[k] = v; else delete jar[k]; }
    return res;
  }
  return { jar, send, get: () => send('GET'), post: (body, headers) => send('POST', body, { 'content-type': 'application/json', 'sec-fetch-site': 'same-origin', ...headers }) };
}
const row = (r, no = NO) => r.body.cases.find((c) => c.mutationNo === no);

test('a visitor can hold a mutation, and a second officer can release it', async () => {
  const v = browser();
  assert.equal((await v.get()).code, 401);
  let r = await v.post({ action: 'open' });
  assert.equal(r.code, 200);
  assert.equal(r.headers['Cache-Control'], 'no-store');
  assert.deepEqual(r.body.cases.map((c) => c.mutationNo), Selo.deskQueue(data).map((q) => q.mutationNo));
  assert.equal(row(r).watchedFor, 'Lydia Menezes');
  assert.equal(row(r).notice.hearingOn, data.notices[0].hearingOn);
  assert.equal((await v.post({ action: 'hold', seat: 1, mutationNo: NO })).code, 401);

  r = await v.post({ action: 'sign-in', seat: 1, officer: 'OFF-1' });
  assert.match(r.headers['Set-Cookie'][0], /^selo_officer_1=.+; Path=\/api\/desk; HttpOnly; Secure; SameSite=Strict; Max-Age=\d+$/);
  await v.post({ action: 'sign-in', seat: 2, officer: 'OFF-2' });
  // A name in the request changes nothing: the signed session says who this is.
  r = await v.post({ action: 'hold', seat: 1, mutationNo: NO, reason: '7 findings', officer: 'OFF-3', heldBy: 'OFF-3' });
  assert.deepEqual([row(r).status, row(r).heldBy], ['Held', 'OFF-1']);
  await v.post({ action: 'request-release', seat: 1, mutationNo: NO });
  r = await v.post({ action: 'approve-release', seat: 1, mutationNo: NO });
  assert.equal(r.code, 409);
  assert.match(r.body.error, /different officer/);
  r = await v.post({ action: 'approve-release', seat: 2, mutationNo: NO });
  assert.deepEqual([row(r).status, row(r).releasedBy], ['Released', 'OFF-2']);
  assert.deepEqual(r.body.log.map((l) => [l.action, l.officer, l.reason]), [['hold', 'OFF-1', '7 findings'], ['request-release', 'OFF-1', ''], ['approve-release', 'OFF-2', '']]);
  assert.match(r.body.log[0].at, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/);

  // Reloading keeps it. Another visitor sees none of it. Starting afresh signs everyone out.
  r = await v.post({ action: 'open' });
  assert.deepEqual([row(r).status, r.body.seats], ['Released', { 1: 'OFF-1', 2: 'OFF-2' }]);
  assert.equal(row(await browser().post({ action: 'open' })).status, 'Pending');
  r = await v.post({ action: 'sign-out', seat: 2 });
  assert.deepEqual(r.body.seats, { 1: 'OFF-1', 2: null });
  r = await v.post({ action: 'open', fresh: true });
  assert.deepEqual([row(r).status, r.body.seats, r.body.log], ['Pending', { 1: null, 2: null }, []]);
});

test('the same person in both seats is still one officer', async () => {
  const v = browser();
  await v.post({ action: 'open' });
  for (const seat of [1, 2]) await v.post({ action: 'sign-in', seat, officer: 'OFF-1' });
  await v.post({ action: 'hold', seat: 1, mutationNo: NO });
  await v.post({ action: 'request-release', seat: 1, mutationNo: NO });
  assert.equal((await v.post({ action: 'approve-release', seat: 2, mutationNo: NO })).code, 409);
});

test('a forged, altered, borrowed or expired session is refused', async () => {
  const v = browser(), other = browser(), name = 'selo_officer_1';
  for (const who of [v, other]) { await who.post({ action: 'open' }); await who.post({ action: 'sign-in', seat: 1, officer: 'OFF-1' }); }
  const good = { ...v.jar };
  const [body, mark] = good[name].split('.');
  const claims = JSON.parse(Buffer.from(body, 'base64url'));
  const encode = (c) => Buffer.from(JSON.stringify(c)).toString('base64url');
  const secret = process.env.SESSION_SECRET;
  process.env.SESSION_SECRET = 'x'.repeat(40);
  const foreign = session.sign(name, claims);
  process.env.SESSION_SECRET = secret;
  const bad = {
    'another name under the same signature': encode({ ...claims, officer: 'OFF-2' }) + '.' + mark,
    'no signature': body,
    'an empty signature': body + '.',
    'signed with another secret': foreign,
    'expired': session.sign(name, { ...claims, until: Date.now() - 1 }),
    'a cookie made for the other seat': session.sign('selo_officer_2', claims),
    'an officer of another visitor': other.jar[name],
    'nonsense': '%%%.***'
  };
  const hold = async () => (await v.post({ action: 'hold', seat: 1, mutationNo: NO })).code;
  for (const why in bad) { v.jar[name] = bad[why]; assert.equal(await hold(), 401, why); }
  Object.assign(v.jar, good, { selo_workspace: session.sign('selo_workspace', { id: claims.workspace, until: Date.now() - 1 }) });
  assert.equal(await hold(), 401, 'expired workspace');
  Object.assign(v.jar, good);
  assert.equal(await hold(), 200, 'the untouched session works, so the refusals above were about the session');
});

test('a desk that is gone from the database is reported as closed, and can be opened again', async () => {
  const v = browser();
  await v.post({ action: 'open' });
  await v.post({ action: 'sign-in', seat: 1, officer: 'OFF-1' });
  await v.post({ action: 'hold', seat: 1, mutationNo: NO });
  await local.admin('DELETE FROM selo.workspaces');
  assert.equal((await v.get()).code, 401);
  for (const body of [{ action: 'sign-in', officer: 'OFF-1' }, { action: 'sign-out' }, { action: 'request-release', mutationNo: NO }]) assert.equal((await v.post({ ...body, seat: 1 })).code, 401, body.action);
  const r = await v.post({ action: 'open' });
  assert.deepEqual([r.code, row(r).status, r.body.seats[1]], [200, 'Pending', null]);
});

test('writes must come from Selo\'s own page, as small valid JSON', async () => {
  const v = browser();
  for (const site of ['cross-site', 'same-site', 'none', undefined]) assert.equal((await v.post({ action: 'open' }, { 'sec-fetch-site': site })).code, 403, String(site));
  assert.equal((await v.send('PUT')).code, 405);
  assert.equal((await v.post({ action: 'open' }, { 'content-type': 'text/plain' })).code, 415);
  assert.equal((await v.post('{')).code, 400);
  assert.equal((await v.post('null')).code, 400);
  assert.equal((await v.post({ action: 'open', pad: 'x'.repeat(3000) })).code, 413);
  assert.deepEqual(v.jar, {});
  await v.post({ action: 'open' });
  await v.post({ action: 'sign-in', seat: 1, officer: 'OFF-1' });
  for (const [body, code] of [
    [{ action: 'drop' }, 400], [{ action: 'drop', seat: 1 }, 400], [{ action: 'hold', seat: 3, mutationNo: NO }, 400], [{ action: 'hold', seat: 1 }, 400],
    [{ action: 'hold', seat: 1, mutationNo: ['x'] }, 400], [{ action: 'hold', seat: 1, mutationNo: "'; --" }, 400], [{ action: 'hold', seat: 1, mutationNo: 'MUT-NONE' }, 404],
    [{ action: 'hold', seat: 1, mutationNo: NO, reason: 'a\u0000b' }, 400], [{ action: 'hold', seat: 1, mutationNo: NO, reason: 'x'.repeat(201) }, 400],
    [{ action: 'sign-in', seat: 1, officer: 'OFF-99' }, 404], [{ action: 'sign-in', seat: 1 }, 400]
  ]) {
    const r = await v.post(body);
    assert.equal(r.code, code, JSON.stringify(body));
    assert.deepEqual(Object.keys(r.body), ['error']);
  }
});

test('without settings, a database or the right login, the page is told to use its own demo', async (t) => {
  t.mock.method(console, 'error', () => {});
  const url = process.env.DATABASE_URL, secret = process.env.SESSION_SECRET;
  const offline = async (why) => {
    const r = await browser().post({ action: 'open' });
    assert.deepEqual([r.code, r.body], [503, { error: 'The shared desk is offline.', offline: true }], why);
  };
  try {
    delete process.env.DATABASE_URL;
    process.env.SESSION_SECRET = 'short';
    await offline('a weak secret');
    process.env.SESSION_SECRET = secret;
    db.use(null);
    await offline('no DATABASE_URL');
    db.use({ connect: async () => { throw Object.assign(new Error('connect ECONNREFUSED 10.1.2.3:5432'), { code: 'ECONNREFUSED' }); } });
    await offline('unreachable');
    db.use({ connect: () => local.connect('neon_like_admin') });
    await offline('the owner\'s login, which ignores row security');
  } finally {
    process.env.SESSION_SECRET = secret;
    if (url) process.env.DATABASE_URL = url;
    db.use(local.pool);
  }
});

test('holds are still there after the database is closed and opened again', { skip: SERVER && 'covered by PGlite on disk' }, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'selo-db-')), v = browser();
  let disk = await openLocal(dir);
  try {
    db.use(disk.pool);
    await v.post({ action: 'open' });
    await v.post({ action: 'sign-in', seat: 1, officer: 'OFF-1' });
    await v.post({ action: 'hold', seat: 1, mutationNo: NO });
    await disk.close();
    disk = await openLocal(dir);
    db.use(disk.pool);
    const r = await v.get();
    assert.deepEqual([row(r).status, row(r).heldBy, r.body.log.length], ['Held', 'OFF-1', 1]);
  } finally { db.use(local.pool); await disk.close(); fs.rmSync(dir, { recursive: true, force: true }); }
});
