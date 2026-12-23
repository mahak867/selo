/*
 * Where the log keeps its pages and signed heads. Both only ever grow: a store has no way to change or remove one.
 * Pages are kept as the exact text that is hashed (see pageText in format.js), heads as the exact signed note.
 */
'use strict';
const F = require('./format.js');

function memoryStore(pages, heads) {
  const p = [], h = (heads || []).slice();
  const store = {
    countPages: async () => p.length,
    pages: async (start, end) => p.slice(start, end),
    addPages: async (list) => { list.forEach(F.readPage); p.push(...list); },
    countHeads: async () => h.length,
    heads: async (start, end) => h.slice(start, end),
    lastHead: async () => h[h.length - 1] || null,
    addHead: async (note) => { h.push(note); }
  };
  (pages || []).forEach((text) => { F.readPage(text); p.push(text); });
  return store;
}

// query(sql, params) resolves to the rows, or to an object holding them in .rows. The tables are in schema.sql.
function postgresStore(query) {
  const rows = async (sql, params) => { const r = await query(sql, params || []); return Array.isArray(r) ? r : r.rows; };
  return {
    countPages: async () => Number((await rows('select count(*) as n from seal_pages'))[0].n),
    pages: async (start, end) => (await rows('select page from seal_pages where idx >= $1 and idx < $2 order by idx', [start, end])).map((r) => r.page),
    addPages: async (list) => {
      list.forEach(F.readPage);
      await rows('insert into seal_pages (idx, page) select (select count(*) from seal_pages) + t.at - 1, t.page ' +
        'from jsonb_array_elements_text($1::jsonb) with ordinality as t(page, at) order by t.at', [JSON.stringify(list)]);
    },
    countHeads: async () => Number((await rows('select count(*) as n from seal_heads'))[0].n),
    heads: async (start, end) => (await rows('select note from seal_heads where n >= $1 and n < $2 order by n', [start, end])).map((r) => r.note),
    lastHead: async () => { const r = await rows('select note from seal_heads order by n desc limit 1'); return r.length ? r[0].note : null; },
    addHead: async (note) => {
      const head = F.readHead(note);
      await rows('insert into seal_heads (n, size, signed_at, note) select count(*), $1, $2, $3 from seal_heads', [head.size, head.signatures[0].time, note]);
    }
  };
}

module.exports = { memoryStore, postgresStore };
