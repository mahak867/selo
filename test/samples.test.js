'use strict';
// Real OCR on the sample pages. Slow, so it has its own file and runs beside the others.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { readScan, close } = require('../read/ocr.js');
const data = require('../data.js');
const Selo = require('../engine.js');
const ctx = Selo.context(data);
test.after(close);

const samples = { 'forged-clean': 'DEED-ILH-77-33', 'forged-worn': 'DEED-ILH-77-33', 'forged-bad': 'DEED-ILH-77-33', 'genuine-worn': 'DEED-SAL-41-12' };
for (const [file, id] of Object.entries(samples)) {
  test('reads ' + file + ' without claiming a wrong field or finding', { timeout: 180000 }, async () => {
    const d = data.deeds[id], forged = file.startsWith('forged');
    const r = await readScan(fs.readFileSync(path.join(__dirname, '../samples', file + '.jpg')));
    const want = { livro: d.livro, folio: d.folio, date: d.date, survey: d.surveyOriginal, area: forged ? 1200 : 800 };
    for (const k of Object.keys(want)) if (r[k] && r[k].sure) assert.equal(r[k].value, want[k], k);
    for (const b of r.spans.map((s) => s.box)) assert.ok(b[0] >= 0 && b[2] <= r.width + 1 && b[3] <= r.height + 1, 'boxes stay on the page');
    const c = Selo.checkScan(r, ctx);
    console.log(file, r.cleanUp, r.ms + 'ms', c.verdict, c.findings.map((f) => f.id).join(','), '| unread', c.unread.map((u) => u.title).join('; '), c.skipped.map((s) => s.check).join('; '));
    if (forged) assert.notEqual(c.verdict, 'Proceed');
    else assert.ok(['Proceed', 'Unread'].includes(c.verdict), 'a genuine deed is never held or sent to review');
    for (const f of c.findings) assert.ok(f.evidence[0].boxes.length, f.id + ' can be drawn on the page');
  });
}
