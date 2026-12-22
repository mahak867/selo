'use strict';
const { readScan } = require('../read/ocr.js');

const MAX_BYTES = 4 * 1024 * 1024; // Vercel refuses bodies above 4.5 MB

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'Send the scan with POST.' }); }
  if (!/^image\/(jpeg|png|webp)$/.test(req.headers['content-type'] || '')) return res.status(415).json({ error: 'Send a JPEG, PNG or WebP image.' });
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > MAX_BYTES) return res.status(413).json({ error: 'The image must be under 4 MB.' });
    chunks.push(c);
  }
  try {
    return res.status(200).json(await readScan(Buffer.concat(chunks)));
  } catch (e) {
    console.error('read failed', e && e.message);
    return res.status(422).json({ error: 'Selo could not read this image.' });
  }
};
