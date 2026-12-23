/* Run the site and its API locally with the same headers as production: npm run dev */
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const { headers } = require('../vercel.json');
const { PUBLIC } = require('./build.js');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.json': 'application/json' };

http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  for (const h of headers[0].headers) if (h.key !== 'Strict-Transport-Security') res.setHeader(h.key, h.value);
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (body) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body)); };
  if (pathname === '/api/read' && !process.env.SELO_API_DOWN) {
    const read = require('../api/read.js');
    read.limits.READ_MS = 55000; // a laptop is slower than Vercel
    return read(req, res);
  }
  const file = pathname === '/' ? '/index.html' : pathname;
  if (!PUBLIC.includes(file.slice(1)) || !fs.existsSync(root + file)) return res.status(404).json({ error: 'Not found' });
  res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream');
  res.setHeader('Cache-Control', 'no-store');
  fs.createReadStream(root + file).pipe(res);
}).listen(process.env.PORT || 8124, '127.0.0.1', function () { console.log('Selo on http://localhost:' + this.address().port); });
