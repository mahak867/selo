'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { PUBLIC, copyPublic, safeEnv, needTests } = require('../tools/build.js');

const root = path.join(__dirname, '..');
const pages = PUBLIC.filter((f) => /\.(html|css|js)$/.test(f));
const all = (text, pattern) => [...text.matchAll(pattern)].map((m) => m[1]);

// Local files a page, script or stylesheet asks for, as paths from the site root.
function refs(file, text) {
  const found = [
    ...all(text, /(?:href|src)["']?\s*[:=]\s*["']([^"']*)["']/g),
    ...all(text, /fetch\(\s*["']([^"']*)["']\s*[,)]/g),
    ...all(text, /url\(\s*["']?([^"')]+)["']?\s*\)/g),
    ...all(text, /["'`]([\w./-]+\.(?:html|js|css|svg|jpe?g|png|webp|gif|ico|json|webmanifest|woff2?|txt|pdf|wasm))(?:[?#][^"'`]*)?["'`]/g),
    ...all(text, /fetch\('([^']+)' \+ query,/g),
    ...(/fetch\('samples\/' \+ x\.file \+ '\.jpg'\)/.test(text) ? all(text, /\bfile: '([\w-]+)'/g).map((f) => 'samples/' + f + '.jpg') : [])
  ];
  return found.filter((r) => !/^(#|[a-z][a-z+.-]*:|\/\/)/i.test(r)).map((r) => {
    const to = path.posix.resolve('/', path.posix.dirname(file), r.replace(/[?#].*$/, '')).slice(1) || 'index.html';
    return path.posix.extname(to) || to.startsWith('api/') ? to : to + '.html'; // Vercel serves /about from about.html
  });
}

test('every local file the public pages ask for is published', () => {
  const asked = new Set(), missing = [];
  for (const file of pages) {
    for (const r of refs(file, fs.readFileSync(path.join(root, file), 'utf8'))) {
      asked.add(r);
      if (r.startsWith('api/') ? !fs.existsSync(path.join(root, r + '.js')) : !PUBLIC.includes(r)) missing.push(file + ' asks for ' + r);
    }
  }
  assert.deepEqual(missing, [], 'add these to PUBLIC in tools/build.js');
  for (const f of ['app.js', 'styles.css', 'favicon.svg', 'samples/forged-bad.jpg', 'samples/recorded.json', 'api/read']) assert.ok(asked.has(f), 'the check no longer sees ' + f);
});

test('a path built while the page runs is one this check knows how to follow', () => {
  for (const file of pages) {
    const built = all(fs.readFileSync(path.join(root, file), 'utf8'), /fetch\(\s*(?!["'][^"']*["']\s*[,)])([^\n]{0,40})/g);
    for (const b of built) assert.match(b, /^('samples\/' \+ x\.file \+ '\.jpg'\)|'\/api\/log' \+ query,)/, file + ' fetches a path refs() cannot read');
  }
});

test('the list holds only real files, and nothing meant to stay private', () => {
  assert.equal(new Set(PUBLIC).size, PUBLIC.length);
  for (const f of PUBLIC) {
    assert.ok(fs.statSync(path.join(root, f)).isFile(), f);
    assert.equal(path.posix.normalize(f), f);
    assert.doesNotMatch(f, /^(\.|\/|(api|bench|docs|node_modules|read|test|tools)\/|package|vercel\.json)|\.(md|sql|env|pem|key)$/, f);
  }
});

test('only listed files are copied, and a missing one stops the build', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'selo-build-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const from = path.join(dir, 'from'), to = path.join(dir, 'to');
  fs.mkdirSync(path.join(from, 'samples'), { recursive: true });
  for (const f of ['index.html', 'notes.txt', 'samples/a.jpg', 'samples/private.jpg']) fs.writeFileSync(path.join(from, f), f);
  copyPublic(from, to, ['index.html', 'samples/a.jpg']);
  assert.deepEqual(fs.readdirSync(to, { recursive: true }).map((f) => f.replaceAll('\\', '/')).sort(), ['index.html', 'samples', 'samples/a.jpg']);
  assert.throws(() => copyPublic(from, to, ['index.html', 'gone.js']), /ENOENT.*gone\.js/);
});

test('a build that cannot find its tests stops', () => {
  assert.throws(() => needTests(path.join(root, 'samples')), /No tests found/);
  assert.throws(() => needTests(path.join(root, 'no-such-folder')), /No tests found/);
  needTests(__dirname);
});

test('tests on Vercel never see the secrets of the live site', () => {
  assert.deepEqual(safeEnv({ PATH: '/bin', DATABASE_URL: 'x', SESSION_SECRET: 'x', SELO_LOG_PRIVATE_KEY: 'x', VERCEL_OIDC_TOKEN: 'x' }), { PATH: '/bin' });
});

test('Vercel is told to run this build and serve only its output', () => {
  const vercel = require('../vercel.json'), { scripts } = require('../package.json');
  assert.deepEqual([vercel.framework, vercel.buildCommand, vercel.outputDirectory], [null, 'npm run build', 'public']);
  assert.equal(scripts.build, 'node tools/build.js');
  assert.equal(scripts.test, 'node --test "test/*.test.js"');
});
