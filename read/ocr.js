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
const TALLEST = 2, WIDEST = 5; // legal paper is 1.65 times as tall as it is wide; a photo of a few lines is wide
const SMALLEST = 200; // pixels on the shorter side
const PASSES = [
  { name: 'light denoise', median: 3, scale: 1 },
  { name: 'strong denoise', median: 5, scale: 1 },
  { name: 'light denoise, larger', median: 3, scale: LARGER },
  { name: 'strong denoise, larger', median: 5, scale: LARGER }
];

// A problem the sender can understand and fix. Anything else is reported without details.
class Refused extends Error { constructor(code, message) { super(message); this.code = code; } }

let worker = null;
function getWorker() {
  // Without an errorHandler, tesseract.js throws outside any promise and takes the whole server down.
  if (!worker) worker = createWorker('por', OEM.LSTM_ONLY, { langPath: LANG, cacheMethod: 'none', gzip: true, errorHandler: () => {} }).catch((e) => { worker = null; throw e; });
  return worker;
}
async function close() {
  const w = worker;
  worker = null;
  // Stop the thread itself. The library's own terminate() makes a reading still under way throw where nothing can catch it.
  if (w) await w.then((x) => x.worker.terminate(), () => {});
}

// Look at the first bytes, not at what the sender says. An SVG can be a program, so it must never reach the decoder.
function kindOf(b) {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
  if (b.length > 8 && b.toString('latin1', 0, 8) === '\x89PNG\r\n\x1a\n') return 'png';
  if (b.length > 12 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}

async function prepare(bytes) {
  if (!kindOf(bytes)) throw new Refused(415, 'Send a JPEG, PNG or WebP image.');
  const { width, height, orientation } = await sharp(bytes, { limitInputPixels: MAX_PIXELS }).metadata();
  const [w, h] = orientation >= 5 ? [height, width] : [width, height];
  if (Math.min(w, h) < SMALLEST) throw new Refused(422, 'This picture is too small to read.');
  if (h > w * TALLEST || w > h * WIDEST) throw new Refused(422, 'This does not look like one upright page. Turn the picture so the writing reads across, and send one page at a time.');
  // Re-encode: this drops metadata and refuses anything that is not a real image.
  return sharp(bytes, { limitInputPixels: MAX_PIXELS }).rotate().resize({ width: WIDTH, withoutEnlargement: true }).grayscale().png().toBuffer();
}

async function read(base) {
  const started = Date.now(), { width, height } = await sharp(base).metadata();
  const w = await getWorker(), passes = [];
  for (const { name, median, scale } of PASSES) {
    const cleaned = await sharp(base).median(median).normalise().resize({ width: Math.round(width * scale) }).png().toBuffer();
    const { data } = await w.recognize(cleaned, {}, { text: true, blocks: true });
    const words = (data.blocks || []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines.flatMap((l) => l.words)))
      .map((x) => ({ text: x.text, confidence: x.confidence, box: [x.bbox.x0, x.bbox.y0, x.bbox.x1, x.bbox.y1].map((n) => Math.round(n / scale)) }));
    passes.push({ name, confidence: data.confidence, fields: fields(words) });
  }
  passes.sort((a, b) => b.confidence - a.confidence);
  return { width, height, ms: Date.now() - started, cleanUp: passes[0].name, confidence: passes[0].confidence, ...vote(passes.map((p) => p.fields)), others: passes.slice(1).map((p) => p.fields.body) };
}

// Pages are read one at a time, in the order they came. `startBy` and `limit` keep one slow page from blocking the rest.
let last = Promise.resolve();
async function readScan(bytes, { startBy = Infinity, limit = 120000 } = {}) {
  const base = await prepare(bytes);
  const turn = last.then(async () => {
    if (Date.now() > startBy) throw new Refused(503, 'Selo is reading other scans. Please try again in a few seconds.');
    let timer;
    const late = new Promise((_, reject) => { timer = setTimeout(() => reject(new Refused(422, 'This page took too long to read. Try a clearer or smaller picture.')), limit); });
    try { return await Promise.race([read(base), late]); }
    catch (e) { await close(); throw e; } // a stopped or broken worker is never used again
    finally { clearTimeout(timer); }
  });
  last = turn.catch(() => {});
  return turn;
}

module.exports = { readScan, close, Refused };
