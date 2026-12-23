/*
 * Types a deed onto a transparent sheet in Edge or Chrome: one keystroke at a time, on an invented machine
 * with its own crooked letters, clogged type and tired ribbon. wear.js then puts the ink on paper.
 */
'use strict';
const { stream } = require('./rng.js');

const WIDTH = 1500, HEIGHT = 2330; // Foolscap at about 180 dots to the inch.

const FACES = [
  { name: 'Courier New', size: 30.2, bold: 0.9, share: 0.42 },
  { name: 'Courier New', size: 27, bold: 0.8, share: 0.12 },
  { name: 'Lucida Sans Typewriter', size: 25.5, bold: 0, share: 0.14 },
  { name: 'Consolas', size: 29, bold: 0.2, share: 0.08 },
  { name: 'Bookman Old Style', size: 28, bold: 0, share: 0.12 },
  { name: 'Century', size: 29, bold: 0, share: 0.12 }
];
const HANDS = ['Segoe Script', 'Ink Free', 'Mistral', 'Brush Script MT', 'French Script MT'];

// Ribbon strength for each level of wear: [weakest, strongest].
const RIBBON = { clean: [0.86, 1], aged: [0.7, 0.92], worn: [0.46, 0.7], phone: [0.72, 0.95] };

function machine(seed, deed) {
  const r = stream(seed, 'ink', deed.id);
  let x = r.next(), face = FACES[0];
  for (const f of FACES) { if ((x -= f.share) < 0) { face = f; break; } }
  const [lo, hi] = RIBBON[deed.wear];
  return {
    width: WIDTH, height: HEIGHT, face, hand: r.pick(HANDS), hand2: r.pick(HANDS), seed: r.int(1, 2 ** 31 - 1),
    ribbon: r.real(lo, hi), colour: r.pick(['28,28,30', '28,28,30', '24,26,38', '34,30,28', r.chance(0.4) ? '66,44,104' : '30,34,60']),
    crooked: r.real(0.3, 1.5), dirt: r.chance(0.35) ? r.real(0.2, 0.6) : 0, hyphens: r.chance(0.3), dashes: r.chance(0.3),
    left: r.int(150, 230), right: r.int(70, 120), top: r.int(110, 190), lead: r.real(1.25, 1.75), seal: r.chance(0.5),
    paragraphs: deed.paragraphs, signers: deed.truth.people.slice(0, 3)
  };
}

/* Runs inside the browser. Everything it needs comes in `m`. */
function type(m) {
  let a = m.seed;
  const next = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const real = (lo, hi) => lo + next() * (hi - lo);
  const canvas = document.createElement('canvas'); canvas.width = m.width; canvas.height = m.height;
  const g = canvas.getContext('2d'), wide = m.width - m.left - m.right;
  let size = m.face.size;
  const setFont = () => { g.font = `${size}px "${m.face.name}", "Segoe UI"`; };

  // Break lines as a typist would, sometimes splitting a word between a vowel and a consonant.
  const split = (word, room) => {
    if (!m.hyphens || !/^[a-zà-ÿ]{6,}[.,;:]?$/.test(word)) return null;
    for (let i = Math.min(word.length - 3, 14); i >= 2; i--) if (/[aeiouáéíóúâêôãõ]/.test(word[i - 1]) && /[bcdfgjlmnprstvz]/.test(word[i]) && /[aeiouáéíóúâêôãõ]/.test(word[i + 1]) && g.measureText(word.slice(0, i) + '-').width <= room) return [word.slice(0, i) + '-', word.slice(i)];
    return null;
  };
  const layout = () => {
    setFont();
    const lines = [], space = g.measureText(' ').width;
    for (const p of m.paragraphs) {
      const words = p.text.split(' '), indent = p.align === 'j' ? space * 4 : 0;
      let line = [], x = indent;
      const flush = (last) => { lines.push({ text: line.join(' '), x: line.first || 0, align: p.align, last }); line = []; x = 0; };
      line.first = indent;
      while (words.length) {
        const w = words.shift(), size1 = g.measureText(w).width;
        if (x + size1 <= wide || !line.length) { line.push(w); x += size1 + space; continue; }
        const parts = split(w, wide - x);
        if (parts) { line.push(parts[0]); words.unshift(parts[1]); } else words.unshift(w);
        flush(false);
      }
      flush(true);
    }
    return lines;
  };
  let lines = layout();
  const foot = 330, room = m.height - m.top - foot;
  while (lines.length * size * 1.12 > room) { size *= 0.97; lines = layout(); }
  const lead = Math.min(size * m.lead, room / lines.length);

  // Each letter on this machine has its own height, lean and weak side.
  const slugs = {};
  const slug = (c) => slugs[c] || (slugs[c] = { dy: real(-1, 1) * m.crooked, dx: real(-0.6, 0.6) * m.crooked, lean: real(-0.012, 0.012) * m.crooked, weak: next() < 0.25 ? real(0.45, 0.8) : 1, top: next() < 0.5 });
  const ink = (alpha) => `rgba(${m.colour},${Math.max(0.05, Math.min(1, alpha))})`;
  g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  let y = m.top + size, wave = real(0, 6.28);
  for (const line of lines) {
    let text = line.text, x = m.left + line.x;
    const w = g.measureText(text).width;
    if (line.align === 'c') x = m.left + (wide - w) / 2;
    else if (line.align === 'r') x = m.left + wide - w;
    else if (line.last && m.dashes && w < wide * 0.85) text += ' ' + '-'.repeat(Math.max(0, Math.floor((wide - w - line.x) / g.measureText('-').width) - 2));
    const drop = real(-1.2, 1.2) * m.crooked;
    for (const c of text) {
      const s = slug(c), step = g.measureText(c).width;
      if (c !== ' ') {
        wave += 0.021;
        const power = m.ribbon * (0.88 + 0.12 * Math.sin(wave)) * real(0.8, 1.06) * (next() < 0.02 ? 0.55 : 1);
        g.save(); g.translate(x + s.dx + real(-0.4, 0.4), y + drop + s.dy + real(-0.4, 0.4)); g.rotate(s.lean);
        const strike = (alpha) => { g.fillStyle = g.strokeStyle = ink(alpha); g.fillText(c, 0, 0); if (m.face.bold) { g.lineWidth = m.face.bold; g.strokeText(c, 0, 0); } };
        if (s.weak < 1) {
          strike(power * s.weak);
          g.beginPath(); g.rect(-4, s.top ? -size * 1.1 : -size * 0.3, step + 8, s.top ? size * 0.8 : size * 0.7); g.clip(); strike(power * 0.5);
        } else strike(power);
        if (m.dirt && 'eaogd'.includes(c) && next() < m.dirt) { g.fillStyle = ink(power * 0.45); g.beginPath(); g.arc(step / 2, -size * 0.2, size * 0.08, 0, 7); g.fill(); }
        g.restore();
      }
      x += step;
    }
    y += lead;
  }

  // Signatures, and an office seal pressed too lightly to read.
  let sy = Math.min(y + 30, m.height - 250);
  m.signers.forEach((name, i) => {
    const family = i % 2 ? m.hand2 : m.hand;
    g.save(); g.translate(m.left + real(0, 320), sy); g.rotate(real(-0.05, 0.02)); g.font = `${real(34, 46)}px "${family}"`; g.fillStyle = `rgba(${next() < 0.6 ? '26,34,92' : '30,28,34'},${real(0.65, 0.9)})`; g.fillText(name, 0, 0); g.restore();
    sy += real(52, 66);
  });
  if (m.seal) {
    g.save(); g.translate(m.width - m.right - real(150, 330), Math.min(sy - 40, m.height - 160)); g.rotate(real(-0.5, 0.5)); g.strokeStyle = g.fillStyle = `rgba(${next() < 0.5 ? '92,50,130' : '40,60,130'},${real(0.22, 0.42)})`;
    for (const [rad, lw] of [[104, 4], [96, 1.5], [62, 1.5]]) { g.lineWidth = lw; g.beginPath(); g.arc(0, 0, rad, real(0, 1), real(5.4, 6.28)); g.stroke(); }
    for (let i = 0; i < 34; i++) { g.save(); g.rotate(i * 0.185); if (next() > 0.2) g.fillRect(-4, -88, real(5, 9), real(12, 18)); g.restore(); }
    g.beginPath(); g.moveTo(-26, 30); g.lineTo(-26, -12); g.lineTo(0, -38); g.lineTo(26, -12); g.lineTo(26, 30); g.closePath(); g.stroke();
    g.restore();
  }
  return canvas.toDataURL('image/png').slice(22);
}

// One browser for the whole run. Edge first, then Chrome.
async function openTypist() {
  const { chromium } = require('playwright-core');
  let browser = null, failure = null;
  for (const channel of ['msedge', 'chrome']) { try { browser = await chromium.launch({ channel, headless: true }); break; } catch (e) { failure = e; } }
  if (!browser) throw new Error(`Neither Edge nor Chrome could start: ${failure && failure.message.split('\n')[0]}`);
  const page = await browser.newPage();
  return {
    version: browser.version(),
    async type(seed, deed) { return Buffer.from(await page.evaluate(type, machine(seed, deed)), 'base64'); },
    close: () => browser.close()
  };
}

module.exports = { openTypist, machine, WIDTH, HEIGHT };
