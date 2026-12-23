/*
 * Draw the synthetic sample scans in samples/. Every page is marked as a synthetic sample.
 * Needs Chrome or Edge on this machine: node tools/scans/make.js
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { deeds } = require('../../data.js');

const WEAR = {
  clean: { rot: 0, blur: 0, noise: 0, ink: '#1c1a17', paper: '#fbf7ec' },
  worn: { rot: 0.8, blur: 0.5, noise: 0.10, ink: '#3b342b', paper: '#eadfc4' },
  bad: { rot: -1.8, blur: 1.1, noise: 0.22, ink: '#5d5141', paper: '#d9c79f' }
};
const SAMPLES = [
  ['forged-clean', 'DEED-ILH-77-33', 'clean'], ['forged-worn', 'DEED-ILH-77-33', 'worn'], ['forged-bad', 'DEED-ILH-77-33', 'bad'],
  ['genuine-worn', 'DEED-SAL-41-12', 'worn']
];

const page = (w) => `<style>body{margin:0}#p{width:1240px;background:${w.paper};position:relative;overflow:hidden}
#t{padding:90px 120px 150px;font:27px/1.75 "Courier New",monospace;color:${w.ink};transform:rotate(${w.rot}deg);filter:blur(${w.blur}px)}
#s{position:absolute;left:0;right:0;bottom:34px;text-align:center;font:600 20px Arial;letter-spacing:.2em;color:#a63d2a}
canvas{position:absolute;left:0;top:0}</style><div id=p><div id=t></div><canvas></canvas><div id=s>SYNTHETIC SAMPLE</div></div>`;

function draw([text, noise]) {
  document.getElementById('t').textContent = text;
  const p = document.getElementById('p'), c = document.querySelector('canvas');
  c.width = p.offsetWidth; c.height = p.offsetHeight;
  const x = c.getContext('2d'), im = x.createImageData(c.width, c.height);
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647; // seeded, so a rerun draws the same page
  for (let i = 0; i < im.data.length; i += 4) {
    im.data[i] = im.data[i + 1] = im.data[i + 2] = r() * 255;
    im.data[i + 3] = r() < noise ? 150 * r() : 0;
  }
  x.putImageData(im, 0, 0);
}

(async () => {
  const browser = await chromium.launch({ channel: 'msedge' }).catch(() => chromium.launch({ channel: 'chrome' }));
  const tab = await browser.newPage({ viewport: { width: 1240, height: 1200 } });
  for (const [name, id, wear] of SAMPLES) {
    await tab.setContent(page(WEAR[wear]));
    await tab.evaluate(draw, [deeds[id].original, WEAR[wear].noise]);
    await tab.locator('#p').screenshot({ type: 'jpeg', quality: 70, path: path.join(__dirname, '../../samples', name + '.jpg') });
  }
  await browser.close();
  for (const f of fs.readdirSync(path.join(__dirname, '../../samples'))) console.log(f, Math.round(fs.statSync(path.join(__dirname, '../../samples', f)).size / 1024) + ' KB');
})();
