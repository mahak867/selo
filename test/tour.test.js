'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const Tour = require('../tour.js');
const D = require('../data.js');
const S = require('../engine.js');

const appSrc = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
const routes = ['#/', '#/watch', '#/verify', '#/desk', '#/ledger', '#/objection'];
const tag = (sel) => (sel.match(/data-tour="([a-z-]+)"/) || [])[1];

test('tour walks the whole Lydia case in route order with readable captions', () => {
  assert.ok(Tour.steps.length >= 10);
  let last = -1;
  for (const s of Tour.steps) {
    const r = routes.indexOf(s.route);
    assert.ok(r >= 0, 'unknown route ' + s.route);
    assert.ok(r >= last, 'steps go back to an earlier page at ' + s.title);
    last = r;
    assert.ok(s.title.length > 0 && s.title.length <= 40, s.title);
    assert.ok(s.text.length > 0 && s.text.length <= 170, s.title + ' caption is too long');
    assert.ok(!/[–—]/.test(s.title + s.text), 'no dashes in captions');
  }
  assert.deepStrictEqual(routes.filter((r) => !Tour.steps.some((s) => s.route === r)), [], 'every page is visited');
});

test('every element the tour points at or presses is tagged in the app', () => {
  for (const s of Tour.steps) {
    for (const sel of s.target.concat(s.press ? [s.press] : [], s.pressUnless ? [s.pressUnless] : [])) {
      const t = tag(sel);
      assert.ok(t, 'selector must use data-tour: ' + sel);
      if (t.startsWith('finding-')) continue;
      assert.ok(appSrc.includes("'" + t + "'"), 'app.js never tags ' + t);
    }
  }
});

test('the findings the tour names really come up on the forged deed', () => {
  const ledger = S.buildLedger(D);
  const r = S.checkDeed(D.deeds['DEED-ILH-77-33'], S.context(D, ledger));
  const ids = r.findings.map((f) => f.id);
  for (const s of Tour.steps) for (const sel of s.target) {
    const t = tag(sel);
    if (t.startsWith('finding-')) assert.ok(ids.includes(t.slice(8)), t + ' is not a finding on the forged deed');
  }
  assert.ok(appSrc.includes("'data-tour': 'finding-' + f.id"));
});

test('caption card always stays inside the screen, on desktop and phone', () => {
  const screens = [[1280, 800], [390, 844], [360, 640]];
  for (const [vw, vh] of screens) {
    for (const ch of [180, 260]) {
      for (const top of [10, 150, vh / 2, vh - 120, vh - 30]) {
        for (const [left, width] of [[8, 120], [vw / 2 - 100, 200], [vw - 130, 120], [8, vw - 16]]) {
          for (const height of [40, 200, vh * 0.9]) {
            const rect = { top, bottom: Math.min(top + height, vh - 4), left, width };
            const p = Tour.place(rect, vw, vh, ch);
            assert.ok(p.left >= 12 && p.left + p.width <= vw - 12, `x off screen at ${vw}x${vh}`);
            assert.ok(p.top >= 0 && p.top + ch <= vh, `y off screen at ${vw}x${vh}`);
            if (p.side === 'below') assert.ok(p.top >= rect.bottom, 'card covers the target');
            if (p.side === 'above') assert.ok(p.top + ch <= rect.top, 'card covers the target');
            if (p.side === 'right') assert.ok(p.left >= rect.left + rect.width, 'card covers the target');
            if (p.side === 'left') assert.ok(p.left + p.width <= rect.left, 'card covers the target');
            if (p.arrow) assert.ok(p.arrow.x >= p.left && p.arrow.x <= p.left + p.width, 'arrow leaves the card');
          }
        }
      }
    }
  }
});

test('arrow points up from a card below the target and down from a card above it', () => {
  const below = Tour.place({ top: 100, bottom: 160, left: 100, width: 300 }, 1280, 800, 200);
  assert.strictEqual(below.side, 'below');
  assert.strictEqual(below.arrow.dir, 'up');
  const above = Tour.place({ top: 600, bottom: 760, left: 100, width: 300 }, 1280, 800, 200);
  assert.strictEqual(above.side, 'above');
  assert.strictEqual(above.arrow.dir, 'down');
  const dock = Tour.place({ top: 40, bottom: 790, left: 10, width: 1260 }, 1280, 800, 200);
  assert.strictEqual(dock.side, 'dock');
  const side = Tour.place({ top: 70, bottom: 700, left: 112, width: 660 }, 1280, 720, 220);
  assert.strictEqual(side.side, 'right', 'a tall narrow target gets its card beside it');
  assert.ok(side.left >= 772 && side.left + side.width <= 1268);
});

test('auto-play stays long enough to read each caption and finishes in under three minutes', () => {
  let total = 0;
  for (const s of Tour.steps) {
    const ms = Tour.dwell(s);
    assert.ok(ms >= 5000 && ms <= 12000, s.title);
    assert.ok(ms >= s.text.split(/\s+/).length * 250, s.title + ' is shown for less than 250 ms a word');
    total += ms;
  }
  assert.ok(total < 180000, 'auto-play takes ' + total + ' ms');
  assert.match(appSrc, /'data-tour-start': 'auto'/);
});
