/*
 * The Desk. GET returns the visitor's desk; POST does one thing and returns the desk after it.
 * docs/BACKEND.md lists every action. The rules live in the database (db/migrations), not here.
 */
'use strict';
const db = require('./_lib/db.js');
const seed = require('./_lib/seed.js');
const { WORKSPACE, officerCookie, secret, read, setCookie, clearCookie, visitor } = require('./_lib/session.js');

const MAX_BYTES = 2000;
const HOUR = 3600 * 1000;
const SEATS = [1, 2]; // two officers can be signed in at once, each with their own session
const STEPS = ['hold', 'request-release', 'approve-release'];

class Refusal extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

// There is no "WHERE workspace_id" here on purpose: row security is what limits every one of these.
const STATE = `SELECT json_build_object(
  'workspace', (SELECT json_build_object('note', note, 'expiresAt', expires_at) FROM selo.workspaces),
  'officers', (SELECT json_agg(json_build_object('id', id, 'name', name, 'role', role) ORDER BY id) FROM selo.officers),
  'cases', (SELECT json_agg(json_build_object(
      'mutationNo', c.mutation_no, 'deedId', c.deed_id, 'risk', c.risk, 'verdict', c.verdict, 'findings', c.findings,
      'status', c.status, 'heldBy', c.held_by, 'releaseRequestedBy', c.release_requested_by, 'releasedBy', c.released_by,
      'watchedFor', p.owner_name,
      'notice', json_build_object('mutationNo', n.mutation_no, 'form', n.form, 'taluka', n.taluka, 'village', n.village,
        'survey', n.survey, 'ulpin', n.ulpin, 'applicant', n.applicant, 'respondent', n.respondent, 'nature', n.nature,
        'office', n.office, 'postedOn', n.posted_on, 'hearingOn', n.hearing_on)
    ) ORDER BY c.risk DESC, c.mutation_no)
    FROM selo.cases c JOIN selo.notices n USING (workspace_id, mutation_no)
    LEFT JOIN selo.parcels p USING (workspace_id, taluka, village, survey)),
  'log', (SELECT coalesce(json_agg(json_build_object('at', to_char(at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
      'mutationNo', mutation_no, 'action', action, 'officer', officer_id, 'reason', reason) ORDER BY id), '[]') FROM selo.audit_log)
) AS desk`;

async function readBody(req) {
  if (!/^application\/json\b/.test(req.headers['content-type'] || '')) throw new Refusal(415, 'Send JSON.');
  if (+req.headers['content-length'] > MAX_BYTES) throw new Refusal(413, 'That request is too long.');
  let body;
  try {
    body = req.body; // Vercel has parsed it already, and throws here if it was not JSON
    if (body === undefined) {
      let text = '';
      for await (const chunk of req) if ((text += chunk).length > MAX_BYTES) throw new Refusal(413, 'That request is too long.');
      body = JSON.parse(text);
    }
  } catch (e) {
    throw e instanceof Refusal ? e : new Refusal(400, 'That is not valid JSON.');
  }
  if (!body || typeof body !== 'object') throw new Refusal(400, 'That is not valid JSON.');
  return body;
}

const field = (value, pattern, message) => {
  if (typeof value !== 'string' || !pattern.test(value)) throw new Refusal(400, message);
  return value;
};

// Who is in each seat, according to the signed cookies. A session from an older workspace does not count.
function whoIsHere(req) {
  const workspace = read(req, WORKSPACE);
  const seats = {};
  for (const seat of SEATS) {
    const s = read(req, officerCookie(seat));
    seats[seat] = s && workspace && s.workspace === workspace.id ? s.officer : null;
  }
  return { workspace: workspace && workspace.id, until: workspace && workspace.until, seats };
}

const load = (who) => db.transaction(who, async (q) => (await q(STATE)).rows[0].desk);

async function handle(req) {
  const here = whoIsHere(req);
  const cookies = [];
  const answer = (desk) => ({ cookies, body: { ...desk, seats: here.seats } });

  if (req.method === 'GET') {
    const desk = here.workspace && await load(here);
    if (!desk || !desk.workspace) throw new Refusal(401, 'This desk is not open. Open it first.');
    return answer(desk);
  }

  const body = await readBody(req);
  if (body.action === 'open') {
    const desk = here.workspace && body.fresh !== true && await load(here);
    if (desk && desk.workspace) return answer(desk);
    const who = visitor(String(req.headers['x-real-ip'] || 'unknown'));
    const fresh = await db.transaction({}, async (q) => {
      await q('SELECT selo.start_workspace($1, $2)', [who, seed]);
      // start_workspace has pointed this transaction at the new workspace, so it can be read straight away.
      const { rows } = await q('SELECT selo.workspace() AS id');
      return { id: rows[0].id, desk: (await q(STATE)).rows[0].desk };
    });
    cookies.push(setCookie(WORKSPACE, { id: fresh.id, until: Date.parse(fresh.desk.workspace.expiresAt) }));
    for (const seat of SEATS) { here.seats[seat] = null; cookies.push(clearCookie(officerCookie(seat))); }
    return answer(fresh.desk);
  }

  if (!here.workspace) throw new Refusal(401, 'This desk has expired. Open it again.');
  if (!SEATS.includes(body.seat)) throw new Refusal(400, 'Say which seat this is: 1 or 2.');

  if (body.action === 'sign-in' || body.action === 'sign-out') {
    const officer = body.action === 'sign-in' ? field(body.officer, /^[A-Z0-9-]{1,20}$/, 'Choose an officer.') : null;
    const desk = await load(here);
    if (!desk.workspace) throw new Refusal(401, 'This desk has expired. Open it again.');
    if (officer && !desk.officers.some((o) => o.id === officer)) throw new Refusal(404, 'There is no such officer.');
    here.seats[body.seat] = officer;
    const until = Math.min(here.until, Date.now() + 8 * HOUR); // one working day
    cookies.push(officer ? setCookie(officerCookie(body.seat), { workspace: here.workspace, officer, until }) : clearCookie(officerCookie(body.seat)));
    return answer(desk);
  }

  if (!STEPS.includes(body.action)) throw new Refusal(400, 'Selo does not know that action.');
  const mutationNo = field(body.mutationNo, /^[A-Z0-9-]{1,40}$/, 'Say which mutation.');
  const reason = field(body.reason === undefined ? '' : body.reason, /^[^\p{Cc}]{0,200}$/u, 'Keep the reason to one line of 200 characters.');
  const officer = here.seats[body.seat]; // from the signed cookie, whatever else the request says
  if (!officer) throw new Refusal(401, 'Sign in as an officer first.');
  return answer(await db.transaction({ workspace: here.workspace, officer }, async (q) => {
    await q('SELECT selo.act($1, $2, $3)', [mutationNo, body.action, reason]);
    return (await q(STATE)).rows[0].desk;
  }));
}

module.exports = async function handler(req, res) {
  const fail = (status, error, more) => res.status(status).json({ error, ...more });
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET' && req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return fail(405, 'Use GET or POST.'); }
  // Browsers always send this header and pages cannot fake it, so another site cannot act for a signed-in officer.
  if (req.method === 'POST' && req.headers['sec-fetch-site'] !== 'same-origin') return fail(403, 'The desk can only be used from Selo itself.');
  const OFFLINE = 'The shared desk is offline.';
  if (!secret() || !db.ready()) return fail(503, OFFLINE, { offline: true });
  try {
    const { cookies, body } = await handle(req);
    if (cookies.length) res.setHeader('Set-Cookie', cookies);
    return res.status(200).json(body);
  } catch (e) {
    if (e instanceof Refusal) return fail(e.status, e.message);
    const ours = /^SE(\d{3})$/.exec(e.code || ''); // raised by our own SQL, in words meant for people
    if (ours && ours[1] !== '503') return fail(+ours[1], e.message);
    console.error('desk failed', e.code || '', e.message);
    // Postgres sets a severity on its own errors. These codes mean it cannot serve us: login, quota, shutdown, not set up.
    const refused = e.severity && !/^(SE|08|28|3D|3F|53|57|42P01|42883)/.test(e.code);
    return refused ? fail(500, 'Something went wrong on our side. Nothing was changed.') : fail(503, OFFLINE, { offline: true });
  }
};
