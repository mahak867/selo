/*
 * Puts typed ink on paper and ages it: yellowing, foxing, folds, damp rings, print showing through, torn
 * corners, a photocopy, a scanner or a hand-held phone. Damage belongs to the sheet and the camera, so it is
 * patchy and follows the page; it is not grain laid evenly on top.
 */
'use strict';
const sharp = require('sharp');
const { stream } = require('./rng.js');

const LEVELS = {
  clean: { age: [0.02, 0.2], folds: [0, 1], fold: [0.05, 0.12], stains: [0, 0], spots: [0, 6], back: [0, 0.03], patch: [0.05, 0.15], tilt: 0.5, curl: [0, 2], blur: [0.3, 0.6], quality: [84, 92] },
  aged: { age: [0.35, 0.7], folds: [1, 2], fold: [0.12, 0.28], stains: [0, 1], spots: [15, 60], back: [0.04, 0.1], patch: [0.15, 0.3], tilt: 1.2, curl: [2, 6], blur: [0.5, 0.8], quality: [68, 82] },
  worn: { age: [0.6, 1], folds: [2, 4], fold: [0.25, 0.5], stains: [2, 4], spots: [40, 140], back: [0.09, 0.2], patch: [0.25, 0.5], tilt: 2, curl: [4, 10], blur: [0.6, 1.0], quality: [50, 70] },
  phone: { age: [0.2, 0.6], folds: [1, 3], fold: [0.12, 0.3], stains: [0, 1], spots: [5, 40], back: [0.03, 0.09], patch: [0.1, 0.3], tilt: 2.5, curl: [6, 16], blur: [0.7, 1.2], quality: [48, 66] }
};

const clamp = (x) => (x < 0 ? 0 : x > 255 ? 255 : x);

// Smooth random patches between 0 and 1, about `cell` pixels across.
function patches(w, h, cell, r) {
  const cols = Math.ceil(w / cell) + 2, rows = Math.ceil(h / cell) + 2, grid = Float32Array.from({ length: cols * rows }, () => r.next()), out = new Float32Array(w * h);
  const xs = new Int32Array(w), fx = new Float32Array(w);
  for (let x = 0; x < w; x++) { const t = x / cell; xs[x] = t | 0; const f = t - xs[x]; fx[x] = f * f * (3 - 2 * f); }
  for (let y = 0, i = 0; y < h; y++) {
    const t = y / cell, row = t | 0, f = t - row, fy = f * f * (3 - 2 * f), a = row * cols, b = a + cols;
    for (let x = 0; x < w; x++, i++) { const c = xs[x], u = fx[x]; out[i] = (grid[a + c] * (1 - u) + grid[a + c + 1] * u) * (1 - fy) + (grid[b + c] * (1 - u) + grid[b + c + 1] * u) * fy; }
  }
  return out;
}

// The eight numbers that carry the corners of one four-sided shape onto another.
function homography(from, to) {
  const m = [];
  from.forEach(([x, y], i) => { const [u, v] = to[i]; m.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]); });
  for (let c = 0; c < 8; c++) {
    let p = c; for (let i = c + 1; i < 8; i++) if (Math.abs(m[i][c]) > Math.abs(m[p][c])) p = i;
    [m[c], m[p]] = [m[p], m[c]];
    for (let i = 0; i < 8; i++) if (i !== c) { const f = m[i][c] / m[c][c]; for (let j = c; j < 9; j++) m[i][j] -= f * m[c][j]; }
  }
  return m.map((row, i) => row[8] / row[i]);
}

async function wearPage(ink, seed, id, level) {
  const L = LEVELS[level], r = stream(seed, 'wear', id), span = (p) => r.real(p[0], p[1]);
  const { data: src, info } = await sharp(ink).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width, h = info.height, n = w * h, phone = level === 'phone';

  // Ink from the other side of the leaf shows through, back to front.
  const back = await sharp(ink).ensureAlpha().extractChannel(3).flop().blur(r.real(1.6, 2.6)).raw().toBuffer();
  const shiftX = r.int(-30, 30), shiftY = r.int(8, 34), through = span(L.back);

  // The sheet: colour, cloudiness, darker edges.
  const age = span(L.age), cloud = patches(w, h, r.int(240, 420), r), fine = patches(w, h, 9, r), fibre = patches(w, h, 3, r);
  const tint = [250 - 16 * age, 247 - 30 * age, 240 - 74 * age], shade = new Float32Array(n), loss = new Float32Array(n).fill(1);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const edge = Math.min(x, y, w - 1 - x, h - 1 - y);
    shade[i] = 1 - age * 0.13 * cloud[i] - 0.03 * fine[i] - 0.025 * fibre[i] - (edge < 90 ? age * 0.16 * (1 - edge / 90) * (0.4 + 0.6 * cloud[i]) : 0);
  }

  // Ink that never took evenly, or has rubbed away in places.
  const uneven = span(L.patch), rub = patches(w, h, r.int(110, 230), r);
  for (let i = 0; i < n; i++) loss[i] = 1 - uneven * rub[i];

  // Folds: a dark valley, a pale crest beside it, and broken letters along the crease.
  const folds = r.int(L.folds[0], L.folds[1]), strength = span(L.fold);
  for (let k = 0; k < folds; k++) {
    const across = k !== 1 || !r.chance(0.6), at = across ? h * ((k + 1) / (folds + 1)) + r.int(-90, 90) : w / 2 + r.int(-60, 60), slope = r.real(-0.012, 0.012), wide = r.real(2, 4.5), wob = patches(across ? w : h, 1, 40, r);
    for (let y = 0; y < h; y++) {
      if (across && Math.abs(y - at) > 60) continue;
      for (let x = across ? 0 : Math.max(0, (at | 0) - 60), end = across ? w : Math.min(w, (at | 0) + 60); x < end; x++) {
        const along = across ? x : y, d = (across ? y : x) - at - slope * (along - (across ? w : h) / 2) - 3 * wob[along], i = y * w + x, near = Math.exp(-(d * d) / (2 * wide * wide));
        shade[i] *= 1 - strength * near + strength * 0.35 * Math.exp(-((d - 3 * wide) ** 2) / (4 * wide * wide));
        loss[i] *= 1 - Math.min(0.95, strength * 1.6 * near * (0.4 + fine[i]));
      }
    }
  }

  // Damp rings with a dark rim, then small rust spots.
  const mark = new Float32Array(n);
  for (let k = r.int(L.stains[0], L.stains[1]); k > 0; k--) {
    const cx = r.int(0, w), cy = r.int(0, h), rad = r.int(120, 420), a = r.real(0, 6.28), depth = r.real(0.08, 0.2), waves = [3, 5, 8].map((q) => [q, r.real(0, 6.28), r.real(0.02, 0.08)]);
    for (let y = Math.max(0, cy - rad - 90); y < Math.min(h, cy + rad + 90); y++) for (let x = Math.max(0, cx - rad - 90); x < Math.min(w, cx + rad + 90); x++) {
      const th = Math.atan2(y - cy, x - cx) + a, edge = rad * (1 + waves.reduce((s, [q, p, z]) => s + z * Math.sin(q * th + p), 0)), d = Math.hypot(x - cx, y - cy) - edge;
      if (d < 14) mark[y * w + x] += depth * (d < 0 ? 0.45 : 0.45 * (1 - d / 14)) + depth * 1.1 * Math.exp(-(d * d) / 60);
    }
  }
  for (let k = r.int(L.spots[0], L.spots[1]); k > 0; k--) {
    const cx = r.int(0, w - 1), cy = r.int(0, h - 1), rad = r.real(1.5, r.chance(0.12) ? 16 : 6), depth = r.real(0.15, 0.5), R = Math.ceil(rad * 2);
    for (let y = Math.max(0, cy - R); y < Math.min(h, cy + R); y++) for (let x = Math.max(0, cx - R); x < Math.min(w, cx + R); x++) mark[y * w + x] += depth * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (rad * rad));
  }

  // Lay the ink on the sheet.
  const sheet = new Uint8Array(n * 3);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const bx = x + shiftX, by = y + shiftY, b = bx >= 0 && bx < w && by < h ? (back[by * w + bx] / 255) * through : 0;
    const a = (src[i * 4 + 3] / 255) * loss[i], m = mark[i], s = shade[i] * (1 - b);
    for (let c = 0; c < 3; c++) { const p = tint[c] * s * (1 - m * (c === 2 ? 1 : c === 1 ? 0.75 : 0.5)); sheet[i * 3 + c] = clamp(p * (1 - a) + src[i * 4 + c] * a * (0.75 + 0.25 * shade[i])); }
  }

  // Take the picture: where each point of the photograph falls on the sheet.
  const W = phone ? 1720 : 1540, H = phone ? 2560 : 2380, tilt = r.real(-L.tilt, L.tilt) * Math.PI / 180, pad = phone ? r.int(30, 110) : r.int(4, 24);
  const lean = phone ? r.real(0.01, 0.045) : 0, corners = [[pad, pad], [W - pad, pad], [W - pad, H - pad], [pad, H - pad]].map(([x, y]) => {
    const dx = x - W / 2, dy = y - H / 2;
    return [W / 2 + dx * Math.cos(tilt) - dy * Math.sin(tilt) + r.real(-1, 1) * lean * W, H / 2 + dx * Math.sin(tilt) + dy * Math.cos(tilt) + r.real(-1, 1) * lean * H * 0.6];
  });
  const q = homography(corners, [[0, 0], [w, 0], [w, h], [0, h]]), curl = span(L.curl), phase = r.real(0, 6.28), bend = r.real(0.6, 1.6);
  const torn = level === 'worn' && r.chance(0.6) ? r.int(60, 170) : 0, corner = r.int(0, 3), holes = level !== 'clean' && r.chance(0.4), rough = patches(w + h, 1, 12, r);
  const desk = phone ? r.pick([[92, 66, 46], [58, 60, 66], [150, 138, 122], [44, 74, 62]]) : r.pick([[236, 236, 234], [206, 206, 204], [30, 30, 32]]), grain = patches(W, H, phone ? 26 : 200, r);
  const light = phone ? { a: r.real(0, 6.28), k: r.real(0.12, 0.38), v: r.real(0.08, 0.25), warm: r.real(-0.05, 0.08) } : { a: 0, k: 0, v: 0, warm: 0 };
  const hand = phone && r.chance(0.55) ? { x: r.real(0, W), y: r.real(H * 0.4, H * 1.05), rx: r.real(300, 700), ry: r.real(260, 620), k: r.real(0.15, 0.4) } : null;
  const shot = new Uint8Array(W * H * 3);
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    const z = q[6] * x + q[7] * y + 1, u0 = (q[0] * x + q[1] * y + q[2]) / z, v0 = (q[3] * x + q[4] * y + q[5]) / z;
    const arc = Math.sin((u0 / w) * Math.PI * bend + phase), u = u0 + curl * 0.35 * Math.sin((v0 / h) * 6.28 + phase), v = v0 + curl * arc;
    let R = desk[0], G = desk[1], B = desk[2], k = 1 - 0.16 * grain[i];
    let on = u >= 0 && v >= 0 && u < w - 1 && v < h - 1;
    if (on && torn) { const du = corner % 2 ? w - u : u, dv = corner > 1 ? h - v : v; if (du + dv < torn + 26 * rough[(du + dv * 0.3 + h * 0.2) | 0]) on = false; }
    if (on && holes) for (const t of [0.42, 0.58]) if ((u - 46) ** 2 + (v - h * t) ** 2 < 260) on = false;
    if (on) {
      const ui = u | 0, vi = v | 0, fu = u - ui, fv = v - vi, p = (vi * w + ui) * 3, s = p + w * 3, aa = (1 - fu) * (1 - fv), bb = fu * (1 - fv), cc = (1 - fu) * fv, dd = fu * fv;
      R = sheet[p] * aa + sheet[p + 3] * bb + sheet[s] * cc + sheet[s + 3] * dd; G = sheet[p + 1] * aa + sheet[p + 4] * bb + sheet[s + 1] * cc + sheet[s + 4] * dd; B = sheet[p + 2] * aa + sheet[p + 5] * bb + sheet[s + 2] * cc + sheet[s + 5] * dd;
      k = 1 - (curl / 160) * (0.5 + 0.5 * Math.cos((u0 / w) * Math.PI * bend + phase));
    }
    if (phone) {
      const nx = x / W - 0.5, ny = y / H - 0.5;
      k *= 1.04 - light.k * (0.5 + nx * Math.cos(light.a) + ny * Math.sin(light.a)) - light.v * (nx * nx + ny * ny) * 2;
      if (hand) { const d = ((x - hand.x) / hand.rx) ** 2 + ((y - hand.y) / hand.ry) ** 2; k *= 1 - hand.k / (1 + Math.exp((d - 1) * 5)); }
      const noise = (r.next() + r.next() - 1) * 9;
      R = R * k * (1 + light.warm) + noise; G = G * k + noise * 0.8; B = B * k * (1 - light.warm) + noise;
    } else { R *= k; G *= k; B *= k; }
    shot[i * 3] = clamp(R); shot[i * 3 + 1] = clamp(G); shot[i * 3 + 2] = clamp(B);
  }

  let image = sharp(shot, { raw: { width: W, height: H, channels: 3 } }).blur(span(L.blur));
  // A third of the worn pages survive only as a grey, hard photocopy.
  const copy = level === 'worn' && r.chance(0.33);
  if (copy) image = image.grayscale().linear(r.real(1.35, 1.7), -r.real(60, 95));
  else if (level === 'clean' && r.chance(0.4)) image = image.grayscale();
  let bytes = await image.jpeg({ quality: Math.round(span(L.quality)) }).toBuffer();
  // Phone pictures are often sent on through a chat app, which shrinks and compresses them again.
  if (phone && r.chance(0.5)) bytes = await sharp(bytes).resize({ width: 1400 }).jpeg({ quality: r.int(50, 65) }).toBuffer();
  const note = `SYNTHETIC TEST PAGE, not a real deed. Selo held-out benchmark, ${id}, ${level}.`;
  return sharp(bytes).withExif({ IFD0: { ImageDescription: note, Software: 'bench/heldout' } }).jpeg({ quality: 90 }).toBuffer();
}

const pageName = (id, level) => `synthetic-heldout-${id}-${level}.jpg`;

module.exports = { wearPage, pageName, LEVELS };
