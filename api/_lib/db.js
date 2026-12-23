'use strict';
let pool = null;

function getPool() {
  if (pool || !process.env.DATABASE_URL) return pool;
  const { Pool } = require('pg');
  const { attachDatabasePool } = require('@vercel/functions');
  pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5, idleTimeoutMillis: 5000, connectionTimeoutMillis: 8000, query_timeout: 8000 });
  pool.on('error', (e) => console.error('idle database connection lost', e.code || e.message)); // unhandled, this would end the process
  attachDatabasePool(pool); // closes idle connections before Vercel pauses the function
  return pool;
}

/*
 * Runs `work` in one transaction as one visitor. The visitor and officer are set for this transaction
 * only (the `true`), so when the connection goes back to the pool nothing of them is left on it.
 */
async function transaction({ workspace, officer }, work) {
  const client = await getPool().connect();
  let broken;
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `SELECT set_config('selo.workspace', $1, true), set_config('selo.officer', $2, true),
              (SELECT rolsuper OR rolbypassrls FROM pg_roles WHERE rolname = current_user) AS unsafe`,
      [workspace || '', officer || '']);
    // Vercel's Neon integration fills DATABASE_URL with the owner, which ignores row security. Refuse to run like that.
    if (rows[0].unsafe) throw new Error('DATABASE_URL must use selo_api, not the database owner');
    const result = await work((text, params) => client.query(text, params));
    await client.query('COMMIT');
    return result;
  } catch (e) {
    await client.query('ROLLBACK').catch((lost) => { broken = lost; });
    throw e;
  } finally {
    client.release(broken); // a connection that could not roll back is thrown away, not reused
  }
}

module.exports = {
  transaction,
  ready: () => Boolean(getPool()),
  use: (other) => { pool = other; } // tests and local development pass in PGlite
};
