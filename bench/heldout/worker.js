/* One reading process: ages a typed page, then reads it. run.js starts several of these. */
'use strict';
const fs = require('node:fs');
require('sharp').concurrency(1); // One processor for each job, so --jobs means what it says.
const { wearPage } = require('./wear.js');

// Written under another name first, so a stopped run never leaves half a file behind.
function save(file, data) { const part = `${file}.${process.pid}.part`; fs.writeFileSync(part, data); fs.renameSync(part, file); }

// Only what survives being written to a file and read back.
const plain = (x) => x == null || typeof x !== 'object' ? typeof x !== 'function' : Array.isArray(x) || Object.getPrototypeOf(x) === Object.prototype ? Object.values(x).every(plain) : false;

let reader = null;
process.on('disconnect', () => process.exit(0)); // Never outlive the run.
process.on('message', async (job) => {
  if (job === 'stop') { if (reader) await reader.close(); process.exit(0); }
  try {
    const started = Date.now(), before = process.cpuUsage();
    if (job.ink) save(job.page, await wearPage(Buffer.from(job.ink, 'base64'), job.seed, job.id, job.wear));
    reader = reader || require('../../read/ocr.js');
    const read = await reader.readScan(fs.readFileSync(job.page));
    if (!plain(read)) throw new Error('The reading holds something JSON would lose, so it cannot be kept for later');
    save(job.read, JSON.stringify(read));
    const used = process.cpuUsage(before);
    process.send({ id: job.id, ms: Date.now() - started, cpuMs: (used.user + used.system) / 1000 });
  } catch (e) { process.send({ id: job.id, error: e.stack || String(e) }); }
});
