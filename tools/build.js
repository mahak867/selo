/*
 * The build Vercel runs for every deployment: npm run build.
 * All tests must pass; then only the files listed in PUBLIC are copied to public/, which is all the site serves.
 */
'use strict';
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

// Everything a visitor may fetch. To publish a new page, script or sample, add a line here.
const PUBLIC = [
  'index.html',
  'styles.css',
  'favicon.svg',
  'data.js',
  'engine.js',
  'years.js',
  'app.js',
  'tour.js',
  'film.html',
  'film.css',
  'media/poster.jpg',
  'media/selo-film.mp4',
  'check-log.html',
  'check-log.css',
  'check-log.js',
  'ledger/format.js',
  'samples/forged-clean.jpg',
  'samples/forged-worn.jpg',
  'samples/forged-bad.jpg',
  'samples/genuine-worn.jpg',
  'samples/thumb-forged-clean.jpg',
  'samples/thumb-forged-worn.jpg',
  'samples/thumb-forged-bad.jpg',
  'samples/thumb-genuine-worn.jpg',
  'samples/recorded.json'
];

// Vercel gives a build the project's secrets. Tests get only these, so none can reach a real database or print a key.
const SAFE_ENV = /^(path|pathext|home|userprofile|appdata|localappdata|temp|tmp|tmpdir|systemroot|windir|comspec|lang|lc_all|tz|ci|ld_library_path)$/i;
const safeEnv = (env) => Object.fromEntries(Object.entries(env).filter(([name]) => SAFE_ENV.test(name)));

function copyPublic(from, to, files = PUBLIC) {
  for (const file of files) {
    fs.mkdirSync(path.dirname(path.join(to, file)), { recursive: true });
    fs.copyFileSync(path.join(from, file), path.join(to, file)); // a listed file that is missing stops the build
  }
}

// Node's test runner calls it a pass when it finds no tests, so a build without them must stop here.
function needTests(dir) {
  if (!fs.existsSync(dir) || !fs.readdirSync(dir).some((f) => f.endsWith('.test.js'))) throw new Error('No tests found in ' + dir + ', so nothing is published.');
}

function build() {
  const root = path.join(__dirname, '..'), out = path.join(root, 'public');
  needTests(path.join(root, 'test'));
  fs.rmSync(out, { recursive: true, force: true });
  const tests = spawnSync('npm test', { cwd: root, env: safeEnv(process.env), stdio: 'inherit', shell: true });
  if (tests.status !== 0) { console.error('Tests failed, so nothing is published.'); process.exit(1); }
  copyPublic(root, out);
  console.log('Tests passed. ' + PUBLIC.length + ' files are ready in public/.');
}

module.exports = { PUBLIC, copyPublic, safeEnv, needTests };
if (require.main === module) build();
