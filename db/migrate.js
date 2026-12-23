/*
 * Sets up the Desk database: node --env-file=<file outside the repo> db/migrate.js
 * Safe to run again. docs/BACKEND.md has the steps.
 *
 * DATABASE_ADMIN_URL  the Neon owner. Only this script uses it.
 * DATABASE_URL        what the website will use. Its user must be selo_api, and its password
 *                     becomes that role's password, so the two can never disagree.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const DIR = path.join(__dirname, 'migrations');

// `client` needs query(text, params), like pg. Everything happens in one transaction: all of it, or none.
async function migrate(client, password) {
  const done = [];
  await client.query('BEGIN');
  try {
    await client.query('SELECT pg_advisory_xact_lock(1186)'); // two people running this at once take turns
    await client.query('CREATE TABLE IF NOT EXISTS public.selo_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
    for (const name of fs.readdirSync(DIR).filter((f) => f.endsWith('.sql')).sort()) {
      const { rows } = await client.query('SELECT 1 FROM public.selo_migrations WHERE name = $1', [name]);
      if (rows.length) continue;
      await client.query(fs.readFileSync(path.join(DIR, name), 'utf8'));
      await client.query('INSERT INTO public.selo_migrations (name) VALUES ($1)', [name]);
      done.push(name);
    }
    // ALTER ROLE takes no parameters, so the password is quoted by Postgres itself first.
    if (password) {
      const { rows } = await client.query("SELECT format('ALTER ROLE selo_api PASSWORD %L', $1::text) AS sql", [password]);
      await client.query(rows[0].sql);
    }
    await checkRoles(client);
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  }
  return done;
}

// If either role could bypass row security, every other rule here would be decoration.
async function checkRoles(client) {
  const { rows } = await client.query(`
    SELECT rolname FROM pg_roles r WHERE rolname IN ('selo_api', 'selo_owner')
      AND (rolsuper OR rolbypassrls OR rolcreaterole OR rolcreatedb OR rolreplication OR (rolname = 'selo_owner' AND rolcanlogin)
        OR EXISTS (SELECT FROM pg_auth_members m WHERE m.member = r.oid))`);
  if (rows.length) throw new Error(`Role ${rows.map((r) => r.rolname).join(' and ')} has more rights than it should. Nothing was changed.`);
}

async function main() {
  const { Client } = require('pg');
  const { DATABASE_ADMIN_URL: admin, DATABASE_URL: api } = process.env;
  if (!admin || !api) throw new Error('Set DATABASE_ADMIN_URL and DATABASE_URL first. See docs/BACKEND.md.');
  const { username, password } = new URL(api);
  if (username !== 'selo_api') throw new Error('The user in DATABASE_URL must be selo_api, not the database owner.');
  if (password.length < 24) throw new Error('The password in DATABASE_URL must have at least 24 characters.');

  let client = new Client({ connectionString: admin });
  await client.connect();
  try {
    const done = await migrate(client, decodeURIComponent(password));
    console.log(done.length ? 'Applied ' + done.join(', ') : 'Already up to date');
  } finally { await client.end(); }

  // Prove that the address the website will use works, and that it sees nothing without a visitor.
  client = new Client({ connectionString: api });
  await client.connect();
  try {
    const { rows } = await client.query('SELECT current_user AS who, (SELECT count(*)::int FROM selo.cases) AS seen');
    if (rows[0].who !== 'selo_api' || rows[0].seen !== 0) throw new Error('The website login can see rows it should not.');
    console.log('selo_api can connect, and sees no rows without a visitor');
  } finally { await client.end(); }
}

// Only the message is printed: a full error object could carry the statement, and so the password.
if (require.main === module) main().catch((e) => { console.error('Migration failed:', e.code || '', e.message); process.exitCode = 1; });

module.exports = { migrate };
