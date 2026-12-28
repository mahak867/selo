/*
 * The blind set again, this time as pictures: each deed is typed on a sheet, aged and read by the real OCR.
 * The level of wear is dealt evenly within the forged and within the genuine deeds: clean, aged, worn, phone.
 * usage: [SET=blind2] node bench/blind/pictures.js part <i> <n>|score
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), sharp = require('sharp');
sharp.concurrency(1);
const { wearPage } = require('../heldout/wear.js'), { wilson } = require('../heldout/metrics.js');
const SEED = 24122026, LEVELS = ['clean', 'aged', 'worn', 'phone'], DIR = path.join(__dirname, '..', process.env.SET || 'blind'), WORK = path.join(DIR, '.work');
const set = JSON.parse(fs.readFileSync(path.join(DIR, 'set.json')));
const seen = {}, deal = set.map((d) => { const i = seen[d.label] = (seen[d.label] ?? -1) + 1; return LEVELS[(i + (i >> 2)) % 4]; });

const COLS = 72, SIZE = 27, LEAD = 46, LEFT = 165, TOP = 150, STRENGTH = { clean: 0.95, aged: 0.82, worn: 0.6, phone: 0.85 };
function wrap(text) {
  return text.split('\n').flatMap((p) => { const out = ['']; for (const w of p.split(' ')) { const l = out[out.length - 1]; if (l && l.length + 1 + w.length > COLS) out.push(w); else out[out.length - 1] = l ? `${l} ${w}` : w; } return out; });
}
const safe = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
function ink(text, wear) {
  const lines = wrap(text), h = Math.max(2330, TOP * 2 + lines.length * LEAD);
  return sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="${h}"><g font-family="Liberation Mono" font-size="${SIZE}" fill="rgb(28,28,34)" fill-opacity="${STRENGTH[wear]}">${lines.map((l, i) => `<text x="${LEFT}" y="${TOP + i * LEAD}" xml:space="preserve">${safe(l)}</text>`).join('')}</g></svg>`)).png().toBuffer();
}
const page = async (text, id, wear) => wearPage(await ink(text, wear), SEED, id, wear);

async function part(i, n) {
  const { readScan, close } = require('../../read/ocr.js');
  fs.mkdirSync(WORK, { recursive: true });
  for (let k = i; k < set.length; k += n) {
    const file = path.join(WORK, `${set[k].id}.json`);
    if (fs.existsSync(file)) continue;
    let read; try { read = await readScan(await page(set[k].text, set[k].id, deal[k])); } catch (e) { read = { refused: String(e.message) }; }
    fs.writeFileSync(file + '.part', JSON.stringify(read)); fs.renameSync(file + '.part', file);
  }
  await close();
}

function score() {
  const S = require('../../engine.js'), ctx = S.context(require('../../data.js')), rows = [];
  const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ');
  set.forEach((d, k) => {
    const f = path.join(WORK, `${d.id}.json`); if (!fs.existsSync(f)) return;
    const r = JSON.parse(fs.readFileSync(f)), g = r.refused ? { verdict: 'Unread', findings: [] } : S.checkScan(r, ctx), q = d.label === 'forged' ? plain(d.errors[0].quote) : '';
    rows.push({ label: d.label, wear: deal[k], verdict: g.verdict, refused: !!r.refused, ids: g.findings.map((x) => x.id),
      right: !!q && g.findings.some((x) => x.evidence.some((e) => { const y = plain(e.quote); return y.length > 2 && (q.includes(y) || y.includes(q)); })),
      date: r.date && r.date.sure ? (r.date.value === d.date ? 'right' : 'wrong') : 'unsure' });
  });
  const show = (a) => { const F = a.filter((x) => x.label === 'forged'), G = a.filter((x) => x.label === 'genuine'), n = (l, t) => { const w = wilson(t.length, l.length); return `${t.length} of ${l.length} (${(100 * w.p).toFixed(1)}%, ${(100 * w.lo).toFixed(1)} to ${(100 * w.hi).toFixed(1)})`; }, v = (l, ...x) => l.filter((y) => x.includes(y.verdict));
    return { 'forged flagged': n(F, v(F, 'Hold', 'Review')), 'flagged on the planted words': n(F, F.filter((x) => x.right && x.verdict !== 'Unread')), 'forged held': n(F, v(F, 'Hold')), 'forged not judged': n(F, v(F, 'Unread')), 'genuine held': n(G, v(G, 'Hold')), 'genuine sent for a look': n(G, v(G, 'Review')), 'genuine not judged': n(G, v(G, 'Unread')), 'date sure but wrong': n(a, a.filter((x) => x.date === 'wrong')), 'pages refused': a.filter((x) => x.refused).length }; };
  console.log(JSON.stringify({ pages: rows.length, all: show(rows), ...Object.fromEntries(LEVELS.map((l) => [l, show(rows.filter((x) => x.wear === l))])) }, null, 1));
}
const [cmd, a, b] = process.argv.slice(2);
if (cmd === 'part') part(+a, +b); else if (cmd === 'score') score();
module.exports = { page, deal, LEVELS };
