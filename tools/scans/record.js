/* Store what the reader returns for each sample, for the labelled fallback: node tools/scans/record.js */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { readScan, close } = require('../../read/ocr.js');
const dir = path.join(__dirname, '../../samples');

(async () => {
  const reads = {};
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.jpg') && !x.startsWith('thumb-'))) reads[f.replace('.jpg', '')] = await readScan(fs.readFileSync(path.join(dir, f)));
  await close();
  fs.writeFileSync(path.join(dir, 'recorded.json'), JSON.stringify({ note: 'Stored output of read/ocr.js for the synthetic samples. Shown only if the reading service is down, and labelled as recorded.', recordedOn: new Date().toISOString().slice(0, 10), reads }) + '\n');
  console.log(Object.keys(reads).join(', '));
})();
