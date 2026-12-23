/*
 * Try the seal log, its checking page and the witness on this computer, before any real key exists.
 *   node tools/keys/try.js     then open http://localhost:8130/check-log
 * Keys are made in memory and vanish when this stops. Type a letter and press Enter:
 *   w  the witness visits      r  an insider with the real key rewrites a page, or puts it back      q  stop
 */
'use strict';
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const Selo = require('../../engine.js');
const data = require('../../data.js');
const F = require('../../ledger/format.js');
const { makeKey, readSecret } = require('../../ledger/keys.js');
const { archivePages, seal } = require('../../ledger/log.js');
const { memoryStore } = require('../../ledger/store.js');
const { createHandler } = require('../../api/log.js');
const witness = require('../../witness/witness.js');
const { headers } = require('../../vercel.json');

const root = path.join(__dirname, '../..');
const FILES = { '/': 'index.html', '/check-log': 'check-log.html' };
const OPEN = /^\/(?:(?:app|data|engine|tour|check-log|ledger\/format)\.js|(?:styles|check-log)\.css|favicon\.svg)$/;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const PORT = process.env.PORT || 8130;

async function main() {
  const logKey = makeKey('localhost/page-seals-v1'), witnessKey = makeKey('localhost/witness');
  const signer = readSecret(logKey.secretLine), pages = archivePages(data), now = Date.now();
  const honest = memoryStore(pages.slice(0, 94));
  await seal(honest, signer, now - 86400000);
  await honest.addPages(pages.slice(94));

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'selo-try-'));
  fs.writeFileSync(path.join(dir, 'config.json'), JSON.stringify({ log: 'http://localhost:' + PORT + '/api/log', origin: signer.name, logKeys: [logKey.publicLine], witnessKeys: [witnessKey.publicLine], maxAgeHours: 60 }));
  let store = honest, visits = 0;
  const visit = () => witness.run({ dir, args: visits++ ? [] : ['--first'], env: { WITNESS_PRIVATE_KEY: witnessKey.secretLine }, fetch, now: Math.floor(Date.now() / 1000), say: (s) => console.log('Witness: ' + s) });

  const keys = { origin: signer.name, log: [logKey.publicLine], witness: [witnessKey.publicLine], witnessPage: '' };
  const api = createHandler({ openStore: () => store, env: { SELO_LOG_PRIVATE_KEY: process.env.SELO_API_DOWN ? '' : logKey.secretLine }, keys });
  const offline = createHandler({ openStore: () => null, env: {}, keys });
  const server = http.createServer((req, res) => {
    const { pathname } = new URL(req.url, 'http://localhost');
    for (const x of headers[0].headers) if (x.key !== 'Strict-Transport-Security') res.setHeader(x.key, x.value);
    res.status = (code) => { res.statusCode = code; return res; };
    res.json = (body) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body)); };
    if (pathname === '/api/log') return (process.env.SELO_API_DOWN ? offline : api)(req, res);
    const file = FILES[pathname] || (OPEN.test(pathname) ? pathname : null);
    if (!file) return res.status(404).json({ error: 'Not found' });
    res.setHeader('Content-Type', TYPES[path.extname(file)]);
    res.setHeader('Cache-Control', 'no-store');
    fs.createReadStream(path.join(root, file)).pipe(res);
  });
  await new Promise((ok) => server.listen(PORT, '127.0.0.1', ok));
  if (!process.env.SELO_API_DOWN) await visit();
  await seal(honest, signer, now);

  // The insider holds the real key: the rewritten log below is validly signed.
  const changed = pages.slice();
  changed[62] = F.pageText({ ...F.readPage(changed[62]), pageHash: Selo.sha256(data.forgedPage.content) });
  const evil = memoryStore(changed);
  await seal(evil, signer, now + 1000);

  console.log('Open http://localhost:' + PORT + '/check-log   (w = witness visits, r = insider rewrites or undoes, q = stop)');
  process.stdin.on('data', async (typed) => {
    for (const c of String(typed).trim()) {
      if (c === 'w') await visit();
      if (c === 'r') { store = store === honest ? evil : honest; console.log(store === evil ? 'Insider: Livro 77 folio 33 rewritten, and the whole log signed again with the real key.' : 'Insider: undone.'); }
      if (c === 'q') { fs.rmSync(dir, { recursive: true, force: true }); process.exit(0); }
    }
  });
}

main();
