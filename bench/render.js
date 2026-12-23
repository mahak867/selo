/* Draw a synthetic deed as a worn page. The grain is seeded, so the same deed always gives the same page. */
'use strict';
const { chromium } = require('playwright-core');

const open = () => chromium.launch({ channel: 'msedge' }).catch(() => chromium.launch({ channel: 'chrome' })).catch(() => chromium.launch());

const html = (l) => `<style>body{margin:0}#p{width:1240px;background:${l.paper};position:relative;overflow:hidden}
#t{padding:90px 120px 110px;font:${l.size}px/1.75 ${l.font};color:${l.ink};transform:rotate(${l.rot}deg);filter:blur(${l.blur}px)}canvas{position:absolute;left:0;top:0}</style><div id=p><div id=t></div><canvas></canvas></div>`;

function grain([text, noise, seed]) {
  document.getElementById('t').textContent = text;
  const p = document.getElementById('p'), c = document.querySelector('canvas');
  c.width = p.offsetWidth; c.height = p.offsetHeight;
  const x = c.getContext('2d'), im = x.createImageData(c.width, c.height);
  let s = seed * 131 + 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < im.data.length; i += 4) { im.data[i] = im.data[i + 1] = im.data[i + 2] = r() * 255; im.data[i + 3] = r() < noise ? 150 * r() : 0; }
  x.putImageData(im, 0, 0);
}

async function render(tab, d) {
  await tab.setContent(html(d.look));
  await tab.evaluate(grain, [d.text, d.look.noise, d.seed]);
  return tab.locator('#p').screenshot({ type: 'jpeg', quality: 75 });
}

module.exports = { open, render };
