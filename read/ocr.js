/*
 * Read a scanned page with Tesseract (Portuguese). Each page is read four times, cleaned lightly and
 * strongly at two sizes, and the readings vote on every field. The clearest reading is the one shown.
 */
'use strict';
const path = require('node:path');
const sharp = require('sharp');
const { createWorker, OEM } = require('tesseract.js');
const { fields, vote } = require('./extract.js');

const LANG = path.join(__dirname, '..', 'node_modules', '@tesseract.js-data', 'por', '4.0.0_best_int');
const MAX_PIXELS = 24e6, WIDTH = 1240, LARGER = 1.3;
const PASSES = [
  { name: 'light denoise', median: 3, scale: 1 },
  { name: 'strong denoise', median: 5, scale: 1 },
  { name: 'light denoise, larger', median: 3, scale: LARGER },
  { name: 'strong denoise, larger', median: 5, scale: LARGER }
];

let worker = null;
function getWorker() {
  if (!worker) worker = createWorker('por', OEM.LSTM_ONLY, { langPath: LANG, cacheMethod: 'none', gzip: true }).catch((e) => { worker = null; throw e; });
  return worker;
}
async function close() { if (worker) { const w = await worker; worker = null; await w.terminate(); } }

async function readScan(bytes) {
  const started = Date.now();
  // Re-encode first: this drops metadata and refuses anything that is not a real image.
  const base = await sharp(bytes, { limitInputPixels: MAX_PIXELS }).rotate().resize({ width: WIDTH, withoutEnlargement: true }).grayscale().png().toBuffer();
  const { width, height } = await sharp(base).metadata();
  const w = await getWorker();
  const passes = [];
  for (const { name, median, scale } of PASSES) {
    const cleaned = await sharp(base).median(median).normalise().resize({ width: Math.round(width * scale) }).png().toBuffer();
    const { data } = await w.recognize(cleaned, {}, { text: true, blocks: true });
    const words = (data.blocks || []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines.flatMap((l) => l.words)))
      .map((x) => ({ text: x.text, confidence: x.confidence, box: [x.bbox.x0, x.bbox.y0, x.bbox.x1, x.bbox.y1].map((n) => Math.round(n / scale)) }));
    passes.push({ name, confidence: data.confidence, fields: fields(words) });
  }
  passes.sort((a, b) => b.confidence - a.confidence);
  return { width, height, ms: Date.now() - started, cleanUp: passes[0].name, confidence: passes[0].confidence, ...vote(passes.map((p) => p.fields)), others: passes.slice(1).map((p) => p.fields.text) };
}

module.exports = { readScan, close };
