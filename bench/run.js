/*
 * Runs Selo's rules over the held-out deeds, as text and as pictures, and writes one result file.
 * What the numbers mean, and when a run counts as a result, is set out in docs/BENCHMARK.md.
 *
 *   npm run bench                 the real run. It can be stopped and started again.
 *   npm run bench -- --jobs 3     fewer reading processes at once
 *   npm run bench -- --text-only  no pictures            (not a result)
 *   npm run bench -- --limit 20   only the first pages   (not a result)
 *   npm run bench -- --quick      small text check for CI, on other deeds  (not a result)
 *   npm run bench -- --stub       a made-up checker, to test this runner   (not a result)
 */
'use strict';
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), crypto = require('node:crypto');
const { fork, execFileSync } = require('node:child_process');
const { build, SEED, TRIAL_SEED, FULL, QUICK } = require('./heldout/set.js');
const { pageName } = require('./heldout/wear.js');
const { summarise, partTable, scoreFields, blame, wilson, isFlagged } = require('./heldout/metrics.js');

const ROOT = path.join(__dirname, '..'), HOME = path.join(__dirname, 'heldout'), WORK = path.join(HOME, '.work'), RESULTS = path.join(HOME, 'results');
const HISTORY = path.join(RESULTS, 'history.jsonl');
// The rules were frozen at this commit before any held-out deed was judged. A run that measures other rules is
// not a result. To freeze new rules, change this line in a commit of its own, so that the change can be seen.
const FROZEN = 'ae70fc68f69260341e97ffa4025d2027ff3ad999';
const PATIENCE = 10 * 60e3; // A page that takes longer than this is given to a fresh process, once.

const sha = (data) => crypto.createHash('sha256').update(data).digest('hex');
const hashFiles = (...files) => sha(files.map((f) => sha(fs.readFileSync(path.join(ROOT, f)))).join()).slice(0, 16);
const git = (...args) => { try { return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim(); } catch { return null; } };

// Every file of ours that the checker loads, whatever its name, and the reader. Tools of others are left out.
function ruleFiles() {
  const loaded = Object.keys(require.cache).map((f) => path.relative(ROOT, f).split(path.sep).join('/')).filter((f) => !f.startsWith('..') && !/^(bench|test|node_modules)\//.test(f));
  return [...new Set(['engine.js', 'data.js', 'read/extract.js', 'read/ocr.js', ...loaded])].sort();
}
function rulesUsed(files) {
  const same = (() => { try { execFileSync('git', ['diff', '--quiet', FROZEN, 'HEAD', '--', ...files], { cwd: ROOT, stdio: 'ignore' }); return true; } catch { return false; } })();
  return { hash: hashFiles(...files), commit: git('log', '-1', '--format=%H', 'HEAD', '--', ...files), frozenAt: FROZEN, asFrozen: same, files };
}

function options(argv) {
  const o = { jobs: Math.max(1, Math.min(6, os.cpus().length - 2)), limit: null, quick: false, textOnly: false, stub: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], count = () => { const n = Number(argv[++i]); if (!Number.isInteger(n) || n < 1) throw new Error(`${a} needs a whole number above 0`); return n; };
    if (a === '--quick') o.quick = true; else if (a === '--text-only') o.textOnly = true; else if (a === '--stub') o.stub = true;
    else if (a === '--jobs') o.jobs = Math.min(count(), os.cpus().length); else if (a === '--limit') o.limit = count();
    else throw new Error(`Unknown option ${a}. See the top of bench/run.js.`);
  }
  if (o.quick) o.textOnly = true;
  return o;
}

// A made-up checker. It knows no rule: the verdict comes from a hash of the text.
function stubChecker(read) {
  const n = parseInt(sha(read.text || '').slice(0, 6), 16) % 10, verdict = n < 2 ? 'Hold' : n < 4 ? 'Review' : n < 9 ? 'Proceed' : 'Unread';
  return { verdict, findings: n < 4 ? [{ id: `stub-${n}`, severity: 'none', title: 'Made up' }] : [], unread: [], skipped: [] };
}
function realChecker() {
  const Selo = require('../engine.js'), ctx = Selo.context(require('../data.js'));
  return (read) => Selo.checkScan(read, ctx);
}

const VERDICTS = ['Hold', 'Review', 'Proceed', 'Unread'];
function judge(check, read, deed) {
  const got = check(read);
  if (!got || !VERDICTS.includes(got.verdict) || !Array.isArray(got.findings)) throw new Error(`The checker gave no usable verdict for ${deed.id}`);
  return { verdict: got.verdict, findings: got.findings.map((f) => f.id), ...scoreFields(read, deed) };
}
const about = (d) => ({ id: d.id, label: d.label, group: d.group, act: d.act, date: d.date, errors: d.errors, hard: d.hard });

// The deed's own words, handed to the field reader as if every one had been read perfectly.
function readText(text) {
  const { fields, vote } = require('../read/extract.js');
  const f = fields(text.split(/\s+/).map((word) => ({ text: word, confidence: 99, box: [0, 0, 1, 1] })));
  return { ...vote([f, f]), others: [f.text] };
}

/* ---------- pictures ---------- */

async function readPages(set, list, jobs) {
  const renderer = hashFiles('bench/heldout/ink.js', 'bench/heldout/wear.js', 'bench/heldout/rng.js'), reader = hashFiles('read/ocr.js', 'read/extract.js', 'package-lock.json');
  const dir = path.join(WORK, `${set.seed}-${set.fingerprint}-${renderer}`), pages = path.join(dir, 'pages'), reads = path.join(dir, `reads-${reader}`);
  fs.mkdirSync(pages, { recursive: true }); fs.mkdirSync(reads, { recursive: true });
  const files = (d) => ({ page: path.join(pages, pageName(d.id, d.wear)), read: path.join(reads, `${d.id}.json`) });
  const todo = list.filter((d) => { const f = files(d); return !fs.existsSync(f.page) || !fs.existsSync(f.read); });
  console.log(`Pictures: ${list.length} pages, ${list.length - todo.length} already read. ${todo.length ? `Reading with ${jobs} job${jobs > 1 ? 's' : ''}.` : ''}`);
  const failed = [], times = [];
  let typist = null;
  if (todo.some((d) => !fs.existsSync(files(d).page))) typist = await require('./heldout/ink.js').openTypist();
  const started = Date.now();
  let next = 0, done = 0, typing = Promise.resolve();
  const type = (d) => { const turn = typing.then(() => typist.type(set.seed, d)); typing = turn.catch(() => {}); return turn; };

  const start = () => { const child = fork(path.join(HOME, 'worker.js')); try { os.setPriority(child.pid, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch {} return child; };
  const ask = (child, job) => new Promise((resolve) => {
    const timer = setTimeout(() => finish({ id: job.id, error: 'Took too long', dead: true }), PATIENCE);
    const finish = (x) => { clearTimeout(timer); child.removeAllListeners('message'); child.removeAllListeners('exit'); resolve(x); };
    child.once('message', finish); child.once('exit', (code) => finish({ id: job.id, error: `The process stopped (${code})`, dead: true })); child.send(job);
  });
  await Promise.all(Array.from({ length: Math.min(jobs, todo.length) }, async () => {
    let child = start();
    while (next < todo.length) {
      const d = todo[next++], f = files(d);
      for (let attempt = 1; ; attempt++) {
        const ink = fs.existsSync(f.page) ? null : (await type(d)).toString('base64');
        const got = await ask(child, { id: d.id, seed: set.seed, wear: d.wear, ink, ...f });
        if (got.dead) { child.kill(); child = start(); }
        if (!got.error) { times.push(got); break; }
        if (attempt === 2) { failed.push({ id: d.id, error: got.error }); console.error(`${d.id} could not be read: ${got.error}`); break; }
      }
      done++;
      if (done % 10 === 0 || done === todo.length) { const per = (Date.now() - started) / done; console.log(`  ${done}/${todo.length} pages, about ${Math.ceil((per * (todo.length - done)) / 60e3)} min left`); }
    }
    child.send('stop');
  }));
  if (typist) await typist.close();
  const mean = (key) => (times.length ? +(times.reduce((s, t) => s + t[key], 0) / times.length / 1000).toFixed(1) : null);
  const ready = list.filter((d) => !failed.some((x) => x.id === d.id));
  return {
    reads: new Map(ready.map((d) => [d.id, () => JSON.parse(fs.readFileSync(files(d).read, 'utf8'))])), failed, dir: path.relative(ROOT, dir),
    pagesFingerprint: sha(ready.map((d) => sha(fs.readFileSync(files(d).page))).join()).slice(0, 16), renderer, reader,
    timing: { pagesReadNow: times.length, minutes: +((Date.now() - started) / 60e3).toFixed(1), meanSecondsAPage: mean('ms'), meanProcessorSecondsAPage: mean('cpuMs') }
  };
}

/* ---------- the run ---------- */

async function main() {
  const o = options(process.argv.slice(2)), trial = o.quick || o.stub, seed = trial ? TRIAL_SEED : SEED;
  const set = build(seed, o.quick ? QUICK : FULL), paged = set.deeds.filter((d) => d.wear), wanted = o.textOnly ? [] : paged.slice(0, o.limit || paged.length);
  const why = [];
  if (o.stub) why.push('STUB'); if (o.quick) why.push('QUICK'); if (o.textOnly && !o.quick) why.push('TEXT-ONLY'); if (!o.textOnly && wanted.length < paged.length) why.push('PARTIAL');
  const commit = git('rev-parse', 'HEAD'), changed = git('status', '--porcelain', '--untracked-files=no', '--', '.', ':!bench/heldout/results');
  if (commit == null || changed) why.push('UNCOMMITTED');
  if (!trial) console.log('This judges the held-out deeds with the real rules. Do it only when the rules are frozen; every such run is recorded.');
  const check = o.stub ? stubChecker : realChecker(), blamed = {}, twinRows = [];
  readText('ensaio'); // Loads the field reader, so that its files are counted among the rules.
  const rules = o.stub ? { hash: 'none (stub)', commit: null, frozenAt: FROZEN, asFrozen: false, files: [] } : rulesUsed(ruleFiles());
  if (!o.stub && !rules.asFrozen) { why.push('OTHER-RULES'); console.log(`The rules here are not those frozen at ${FROZEN.slice(0, 10)}. Bring that commit into this branch first.`); }
  if (why.length) console.log(`NOT A RESULT: ${why.join(', ')}`);

  const text = set.deeds.map((d) => {
    const row = { ...about(d), ...judge(check, readText(d.text), d) };
    if (set.twins[d.id]) { const twin = judge(check, readText(set.twins[d.id].text), set.twins[d.id]); twinRows.push(twin); blamed[d.id] = blame(row.findings, twin.findings); row.because = blamed[d.id].length > 0; }
    return row;
  });
  console.log(`Text: ${text.length} deeds judged.`);

  let pictures = [], reading = null;
  if (wanted.length) {
    reading = await readPages(set, wanted, o.jobs);
    if (reading.failed.length) why.push('PAGES-FAILED');
    pictures = wanted.filter((d) => reading.reads.has(d.id)).map((d) => { const row = { ...about(d), wear: d.wear, ...judge(check, reading.reads.get(d.id)(), d) }; if (blamed[d.id]) row.because = row.findings.some((id) => blamed[d.id].includes(id)); return row; });
  }

  const official = why.length === 0 && pictures.length === paged.length && text.length === set.deeds.length;
  if (!official && !why.length) why.push('INCOMPLETE');
  const inPictures = new Set(pictures.map((r) => r.id));
  const scores = { text: summarise(text), textOfTheSamePages: pictures.length ? summarise(text.filter((r) => inPictures.has(r.id))) : null, pictures: pictures.length ? summarise(pictures) : null, twinsFlagged: wilson(twinRows.filter(isFlagged).length, twinRows.length) };
  const when = new Date().toISOString();
  let past = [];
  if (!trial) {
    if (fs.existsSync(HISTORY)) past = fs.readFileSync(HISTORY, 'utf8').split('\n').filter(Boolean).map((x) => JSON.parse(x));
    fs.mkdirSync(RESULTS, { recursive: true });
    fs.appendFileSync(HISTORY, JSON.stringify({ when, official, why, commit, rules: rules.hash, rulesCommit: rules.commit, set: set.fingerprint }) + '\n');
  }
  const before = past.filter((x) => x.set === set.fingerprint), otherRules = new Set(before.map((x) => x.rules).filter((x) => x !== rules.hash)).size;
  const warning = official ? undefined : `NOT A RESULT (${why.join(', ')}). Do not quote these numbers.`;
  const result = {
    official, ...(warning ? { warning } : {}), when, commit, rules, seed, set: set.fingerprint,
    deeds: { text: text.length, twins: twinRows.length, pictures: pictures.length, picturesPlanned: o.quick ? 0 : paged.length },
    earlierRunsOnTheseDeeds: { all: before.length, withOtherRules: otherRules }, pages: reading && { fingerprint: reading.pagesFingerprint, renderer: reading.renderer, reader: reading.reader, failed: reading.failed, timing: reading.timing },
    [official ? 'scores' : 'trialScores']: scores, rows: o.quick ? undefined : { text, pictures }
  };
  const head = [official ? '# Held-out benchmark result' : `# NOT A RESULT: ${why.join(', ')}`, '', official ? 'Synthetic deeds. Every term is defined in docs/BENCHMARK.md.' : '**Do not quote these numbers.** This run used a stub, a part of the set, other deeds or uncommitted code.', '',
    `Run ${when} at commit ${commit ? commit.slice(0, 10) : 'unknown'}, deeds ${set.fingerprint}.`,
    o.stub ? 'Rules: none, a made-up checker.' : `Rules last changed at commit ${rules.commit ? rules.commit.slice(0, 10) : 'unknown'}, fingerprint ${rules.hash}, ${rules.asFrozen ? 'the same as' : '**not the same as**'} those frozen at ${FROZEN.slice(0, 10)}.`,
    trial ? 'These are trial deeds, not the held-out ones.' : before.length ? `Real rules have judged these deeds ${before.length} time${before.length > 1 ? 's' : ''} before${otherRules ? `, with ${otherRules} other version${otherRules > 1 ? 's' : ''} of the rules` : ', always with these rules'}.` : 'This is the first time real rules have judged these deeds.', ''];
  const body = o.quick ? [partTable('Text', scores.text, true)] : [
    ...(scores.pictures ? [partTable('Pictures, read by OCR', scores.pictures), '', partTable('The same deeds as exact text', scores.textOfTheSamePages, true), ''] : []), partTable('All deeds as exact text', scores.text), '', `Genuine twins flagged, as text (not counted above): ${scores.twinsFlagged.k}/${scores.twinsFlagged.n}.`];
  const table = [...head, ...body, ''].join('\n');
  const dir = official ? RESULTS : WORK, name = official ? 'heldout' : `NOT-A-RESULT-${why.join('-')}`;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${name}.json`), JSON.stringify(result, null, 1)); fs.writeFileSync(path.join(dir, `${name}.md`), table);
  console.log(`\n${o.quick ? table : [...head, ...(scores.pictures ? [partTable('Pictures, read by OCR', scores.pictures, true), ''] : []), partTable('All deeds as exact text', scores.text, true), ''].join('\n')}`);
  console.log(`Written to ${path.relative(ROOT, path.join(dir, name))}.json and .md`);
}

if (require.main === module) main().catch((e) => { console.error(e.stack || e); process.exit(1); });
module.exports = { options, stubChecker };
