/*
 * Read a scanned page with Tesseract (Portuguese). Worn paper needs denoising and clean paper is
 * harmed by it, so try several and keep the pass Tesseract is most confident in.
 */
'use strict';
const path = require('node:path');
const sharp = require('sharp');
const { createWorker, OEM } = require('tesseract.js');
const { fields, confirm } = require('./extract.js');

const LANG = path.join(__dirname, '..', 'node_modules', '@tesseract.js-data', 'por', '4.0.0_best_int');
const MAX_PIXELS = 24e6, WIDTH = 1240;
const PASSES = [
  ['as scanned', (s) => s],
  ['light denoise', (s) => s.median(3).normalise()],
  ['strong denoise', (s) => s.median(5).normalise()]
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
  for (const [name, clean] of PASSES) {
    const { data } = await w.recognize(await clean(sharp(base)).png().toBuffer(), {}, { text: true, blocks: true });
    const words = (data.blocks || []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines.flatMap((l) => l.words)))
      .map((x) => ({ text: x.text, confidence: x.confidence, box: [x.bbox.x0, x.bbox.y0, x.bbox.x1, x.bbox.y1] }));
    passes.push({ name, confidence: data.confidence, words });
  }
  passes.sort((a, b) => b.confidence - a.confidence);
  return {
    width, height, ms: Date.now() - started, cleanUp: passes[0].name, confidence: passes[0].confidence,
    ...confirm(fields(passes[0].words), fields(passes[1].words))
  };
}

module.exports = { readScan, close };
