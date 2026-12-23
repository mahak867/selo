/*
 * A real Postgres inside Node (PGlite), for tests and for running the site before Neon exists.
 * Never used in production: PGlite is a development dependency.
 */
'use strict';
const { PGlite } = require('@electric-sql/pglite');
const { migrate } = require('./migrate.js');

// Gives back `admin`, and a `pool` shaped like pg's that runs every statement as selo_api.
// `dir` keeps the data on disk; without it the database lives in memory.
async function openLocal(dir) {
  const pg = await PGlite.create(dir);
  // Neon's owner is not a superuser, so the migration must work without being one.
  await pg.exec(`
    DO $$ BEGIN CREATE ROLE neon_like_admin LOGIN CREATEROLE CREATEDB BYPASSRLS; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
    GRANT CREATE ON DATABASE postgres TO neon_like_admin; GRANT CREATE ON SCHEMA public TO neon_like_admin;`);
  // PGlite takes parameters and several statements through different calls; pg takes both through query().
  const query = async (text, params) => (params ? pg.query(text, params) : { rows: (await pg.exec(text)).at(-1)?.rows || [] });
  const as = (role) => pg.exec(`RESET SESSION AUTHORIZATION; SET SESSION AUTHORIZATION ${role}`);

  // There is only one connection, so callers take turns.
  let last = Promise.resolve();
  async function connect(role) {
    const before = last;
    let release;
    last = new Promise((r) => { release = r; });
    await before;
    await as(role);
    return { query, release };
  }
  const admin = async (text, params) => {
    const c = await connect('neon_like_admin');
    try { return await c.query(text, params); } finally { c.release(); }
  };
  const c = await connect('neon_like_admin');
  try { await migrate(c); } finally { c.release(); }
  return { admin, connect, pool: { connect: () => connect('selo_api') }, close: () => pg.close() };
}

module.exports = { openLocal };
