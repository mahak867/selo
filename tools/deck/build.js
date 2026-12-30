// Builds the Round 1 deck.
// npm install --no-save pptxgenjs@4 && node tools/deck/build.js  ->  tools/deck/Selo_Round1_ZeroTrustIssues.pptx
// assets/ holds screens from the live prototype, taken 23 Dec 2026, a screen of hotscan.in from 24 Dec 2026, and Lucide icons (ISC licence).
const fs = require('fs');
const path = require('path');
const pptxgen = require('pptxgenjs');
const JSZip = require('jszip');
const OUT = path.join(__dirname, 'Selo_Round1_ZeroTrustIssues.pptx');
const A = (f) => path.join(__dirname, 'assets', f);

const THEME = { name: 'Selo', headFontFace: 'Cambria', bodyFontFace: 'Calibri', colors: {
  dk1: '14213D', lt1: 'FFFFFF', dk2: '1F4FA3', lt2: 'EEF3FB', accent1: '1F4FA3', accent2: 'A63D2A',
  accent3: '2F7D5B', accent4: '8A5A00', accent5: '55617C', accent6: 'C9D6EE', hlink: '1F4FA3', folHlink: '55617C' } };

const pres = new pptxgen();
pres.layout = 'LAYOUT_WIDE';
pres.title = "Selo: a guard for Goa's land records";
pres.author = 'Zero Trust Issues';
pres.company = 'Zero Trust Issues';
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;
const INK = C.text1, WHITE = C.background1, COBALT = C.accent1, TINT = C.background2, RED = C.accent2,
  GREEN = C.accent3, AMBER = C.accent4, MUTE = C.accent5, LINE = C.accent6;
const M = 0.6, W = 13.333 - 2 * M;

pres.defineSlideMaster({ title: 'COVER', background: { color: INK }, objects: [
  { placeholder: { options: { name: 'title', type: 'title', x: M, y: 0.6, w: 5.2, h: 1.15, fontSize: 80, bold: true, color: WHITE, margin: 0, align: 'left', valign: 'middle' }, text: '' } },
  { placeholder: { options: { name: 'sub', type: 'body', x: M, y: 1.75, w: 5.2, h: 0.5, fontSize: 24, color: LINE, margin: 0, align: 'left', valign: 'top' }, text: '' } },
] });
pres.defineSlideMaster({ title: 'CONTENT', background: { color: WHITE }, objects: [
  { image: { path: A('a_tile.png'), x: M, y: 0.42, w: 0.32, h: 0.32 } },
  { placeholder: { options: { name: 'section', type: 'body', x: M + 0.45, y: 0.42, w: 8, h: 0.32, fontSize: 14, bold: true, color: COBALT, margin: 0, valign: 'middle' }, text: '' } },
  { placeholder: { options: { name: 'title', type: 'title', x: M, y: 0.82, w: W, h: 0.72, fontSize: 36, bold: true, color: INK, margin: 0, align: 'left', valign: 'middle' }, text: '' } },
  { placeholder: { options: { name: 'source', type: 'body', x: M, y: 6.92, w: 10.9, h: 0.34, fontSize: 10.5, color: MUTE, margin: 0, valign: 'middle' }, text: '' } },
  { text: { text: 'Selo  |  Zero Trust Issues', options: { x: 10.1, y: 0.42, w: 2.633, h: 0.32, fontSize: 11, color: MUTE, align: 'right', valign: 'middle', margin: 0 } } },
], slideNumber: { x: 12.233, y: 6.92, w: 0.5, h: 0.34, fontSize: 11, color: MUTE, align: 'right' } });

const JADHAV = 'https://static.goavidhansabha.gov.in/goalpub/docs/papers_laid/file_efae03b4-aa1e-462f-b13f-b69087ca399c.pdf';
const JADHAV2 = 'https://static.goavidhansabha.gov.in/goalpub/docs/papers_laid/file_f03a98fc-33a6-4cd9-a22e-3a4d6427cebc.pdf';
let n = 0;
function content(section, title, source, notes) {
  pres.addSection({ title: section });
  const s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: section });
  s.addText(section, { placeholder: 'section' });
  s.addText(title, { placeholder: 'title' });
  s.addText(source, { placeholder: 'source' });
  if (notes) s.addNotes(notes);
  return s;
}
const T = (s, text, o) => s.addText(text, { isTextBox: true, margin: 0, color: INK, fontSize: 14, valign: 'top', objectName: `Text ${++n}`, ...o });
const box = (s, x, y, w, h, fill, o = {}) => s.addShape(pres.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.08, fill: { color: fill }, line: o.line ? { color: o.line, width: o.lw || 1, dashType: o.dash } : { type: 'none' }, objectName: `Panel ${++n}`, shadow: o.shadow ? { type: 'outer', color: '14213D', opacity: 0.16, blur: 8, offset: 2, angle: 90 } : undefined });
const chip = (s, t, x, y, w, fill, o = {}) => s.addText(t, { shape: pres.ShapeType.roundRect, rectRadius: 0.06, x, y, w, h: o.h || 0.3, fill: { color: fill }, line: o.line ? { color: o.line, width: 1 } : { type: 'none' }, color: o.color || WHITE, bold: true, fontSize: o.fs || 11, align: 'center', valign: 'middle', margin: 0, objectName: `Label ${++n}` });
const img = (s, f, x, y, w, h, alt, o = {}) => s.addImage({ path: A(f), x, y, w, h, altText: alt, objectName: `Picture ${++n}`, ...o });
const icon = (s, name, x, y, d, fill, alt) => { s.addShape(pres.ShapeType.ellipse, { x, y, w: d, h: d, fill: { color: fill }, line: { type: 'none' }, objectName: `Icon ground ${++n}` }); img(s, `i_${name}.png`, x + d * 0.24, y + d * 0.24, d * 0.52, d * 0.52, alt); };
const arrow = (s, x1, y1, x2, y2, o = {}) => s.addShape(pres.ShapeType.line, { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1), flipH: x2 < x1, flipV: y2 < y1, line: { color: o.color || MUTE, width: 1.75, endArrowType: 'triangle', dashType: o.dash }, objectName: `Arrow ${++n}` });

// The numbers on the pictured deed are drawn here, top to bottom. The boxes are the prototype's own output.
const DEED = [1279, 882], MARKS = [['1', RED, 150], ['2', AMBER, 226], ['3', AMBER, 306], ['4', RED, 590], ['5', AMBER, 666]];
function deed(s, x, y, w, o) {
  const k = w / DEED[0], d = w > 6 ? 0.3 : 0.25;
  img(s, 'a_deed_page.png', x, y, w, k * DEED[1], 'Synthetic Portuguese deed read by the Selo prototype, with the words that do not fit boxed', o);
  MARKS.forEach(([t, c, my]) => chip(s, t, x + 62 * k - d / 2, y + my * k - d / 2, d, c, { fs: 13, h: d }));
  return k * DEED[1];
}

// 1 Cover -------------------------------------------------------------------------------------
{
  pres.addSection({ title: 'Cover' });
  const s = pres.addSlide({ masterName: 'COVER', sectionTitle: 'Cover' });
  s.addText('Selo', { placeholder: 'title' });
  s.addText("A guard for Goa's land records", { placeholder: 'sub' });
  T(s, [{ text: "A witness told Goa's land inquiry, on oath:", options: { fontSize: 16, color: LINE, breakLine: true } },
    { text: 'On paper, a man sold land seven months after he died.', options: { bold: true, fontSize: 24, color: WHITE } }], { x: M, y: 2.55, w: 5.2, h: 1.15 });
  T(s, 'Selo finds what does not fit an old deed, and tells the officer before the land record changes.', { x: M, y: 3.85, w: 5.2, h: 0.72, fontSize: 18, color: WHITE });
  T(s, [{ text: 'Watch the 72 second film', options: { bold: true, fontSize: 16, color: WHITE, hyperlink: { url: 'https://selo-chi.vercel.app/film' }, breakLine: true } },
    { text: 'selo-chi.vercel.app/film', options: { fontSize: 14, color: LINE, hyperlink: { url: 'https://selo-chi.vercel.app/film' } } }], { x: M, y: 4.68, w: 4.95, h: 0.58, valign: 'middle' });
  T(s, [{ text: 'Zero Trust Issues', options: { bold: true, fontSize: 18, color: WHITE, breakLine: true } },
    { text: 'Mahak Fahad Koradan (lead), Annika Meril,', options: { fontSize: 14, color: LINE, breakLine: true } },
    { text: 'Roshini Ramkrishnan, Kanish Karthikeyan', options: { fontSize: 14, color: LINE, breakLine: true } },
    { text: 'Chennai Institute of Technology', options: { fontSize: 14, color: LINE, breakLine: true } },
    { text: "Round 1 concept for Goa Buildathon '27", options: { fontSize: 14, color: LINE } }], { x: M, y: 5.5, w: 5.2, h: 1.4 });
  const px = 6.35, pw = 6.38;
  deed(s, px, 0.72, pw, { shadow: { type: 'outer', color: '000000', opacity: 0.4, blur: 14, offset: 4, angle: 90 } });
  const f = [['1', RED, 'Page belongs to another deed'], ['2', AMBER, 'City name is not the Portuguese one'], ['3', AMBER, "Seller's name in death records"], ['4', RED, 'Forms that did not exist yet'], ['5', AMBER, 'Goa had moved to escudos']];
  f.forEach(([k, c, t], i) => { const x = px + (i % 2) * 3.02, y = 5.32 + (i >> 1) * 0.4; chip(s, k, x, y, 0.32, c, { fs: 13, h: 0.32 }); T(s, t, { x: x + 0.42, y, w: i % 2 ? 2.95 : 2.58, h: 0.32, fontSize: 14, color: WHITE, valign: 'middle' }); });
  T(s, 'Red can hold a file; amber asks for a look. Real output of our prototype on a fictional deed.', { x: px, y: 6.55, w: pw, h: 0.28, fontSize: 11, color: LINE, valign: 'middle' });
  s.addNotes("The opening is one witness's evidence to the Jadhav Commission (paragraph 22b): the seller died on 5 April 1951 and the sale deed is dated 26 November 1951. It is an allegation, not a finding. Selo is Portuguese for seal. The picture is the prototype's own reading of a synthetic worn deed. The boxes are its findings; the numbers are added for this slide.");
}

// 2 Problem -----------------------------------------------------------------------------------
{
  const s = content('Problem statement', 'A dead man "signed" a land sale, Goa\'s inquiry heard', [
    { text: 'Sources: ' }, { text: 'ThePrint, 29 Dec 2025', options: { hyperlink: { url: 'https://theprint.in/the-fineprint/rs-1500-crore-counting-how-ancestral-lands-were-grabbed-in-goa-one-fake-heir-at-a-time/2809717' } } },
    { text: ' (figures); ' }, { text: 'Jadhav Commission report', options: { hyperlink: { url: JADHAV } } }, { text: ", evidence of witness 1, laid in the Goa Assembly. The forgery claims are allegations, not court findings." }],
    'Figures are as reported by ThePrint on 29 Dec 2025 from the Enforcement Directorate and the police Special Investigation Team, and may have moved since. The three steps are what witness 1, who said she spoke as a whistle-blower and not as an advocate, told the commission on oath; they are her evidence, not findings of the commission. The attachments and FIRs are official actions; guilt is alleged. ThePrint also reports a Dubai owner whose mother died in 1988, while a 1996 sale deed allegedly moved her plot.');
  const cw = (W - 0.6) / 3;
  T(s, 'How it is done, as one witness told the inquiry on oath', { x: M, y: 1.7, w: W, h: 0.36, fontSize: 18, bold: true, valign: 'middle' });
  const st2 = [['LuStamp', 'Forge', 'He died on 5 April 1951. The sale deed he "signed" is dated 26 November 1951.', 'checks date and death records'], ['LuArchive', 'Plant', 'False pages are tied into the archive book with loose string.', 'checks index and page seal'], ['LuBell', 'Transfer', 'Notices go to unknown addresses, with no proof that anyone got them.', 'drafts an alert for the owner']];
  st2.forEach(([ic, a, b, does], i) => { const x = M + i * (cw + 0.3);
    box(s, x, 2.2, cw, 2.5, TINT);
    icon(s, ic, x + 0.2, 2.36, 0.46, COBALT, a);
    T(s, a, { x: x + 0.8, y: 2.36, w: cw - 1, h: 0.46, fontSize: 20, bold: true, valign: 'middle' });
    T(s, b, { x: x + 0.2, y: 2.94, w: cw - 0.4, h: 0.85, fontSize: 16 });
    s.addText([{ text: 'Selo ', options: { bold: true } }, { text: does }], { shape: pres.ShapeType.roundRect, rectRadius: 0.06, x: x + 0.2, y: 3.96, w: cw - 0.4, h: 0.56, fill: { color: INK }, line: { type: 'none' }, color: WHITE, fontSize: 15, margin: [8, 8, 2, 2], valign: 'middle', objectName: `Selo answer ${i + 1}` });
    if (i < 2) arrow(s, x + cw + 0.04, 3.4, x + cw + 0.27, 3.4, { color: COBALT }); });
  T(s, 'Investigators say it is not one case', { x: M, y: 4.98, w: W, h: 0.36, fontSize: 18, bold: true, valign: 'middle' });
  const st = [['179', 'plots whose old papers one accused allegedly admitted altering'], ['Rs 1,500 crore+', 'of property attached by the Enforcement Directorate'], ['51 FIRs', 'by the police investigation team, with 100+ people charged']];
  st.forEach(([a, b], i) => { const x = M + i * (cw + 0.3); T(s, a, { x, y: 5.4, w: cw, h: 0.72, fontSize: 40, bold: true, color: i === 1 ? RED : COBALT, valign: 'middle' }); T(s, b, { x, y: 6.14, w: cw - 0.2, h: 0.6, fontSize: 15 }); });
}

// 3 Solution ----------------------------------------------------------------------------------
{
  const s = content('Proposed solution', 'Selo checks the deed before the land record changes', 'Prototype screens, fictional people and records. Sending alerts is planned. The two-officer hold needs a government order. Step: Goa Record of Rights Rules 1969, rules 10 and 13.',
    'Selo flags, holds and explains. People decide title. The step it joins is rule 10 of the Goa, Daman and Diu Land Revenue (Record of Rights and Register of Cultivators) Rules, 1969: the Mamlatdar scrutinises the report within seven days and issues notice in Form X; objections are decided under rule 11 and the entry is certified under rule 13. Until an order says otherwise, Selo only advises that officer. Today the Mamlatdar alone examines a mutation and decides objections, so the two-officer hold would need a government order. A seal cannot tell whether a page was already false when it was sealed; it protects the page from that day on.');
  const cw = (W - 0.3) / 2, ch = 2.02;
  const c = [['LuBell', 'Watch', 'Drafts an alert to the owner, wherever they live, when a transfer is filed.', 'a_alert_line.png', 1158 / 252, 'Alert drafted for a fictional owner abroad'],
    ['LuScanSearch', 'Check', "Marks words our dated rules find out of place, and says why.", 'a_check_lines.png', 590 / 147, 'Deed lines with the words that do not fit boxed'],
    ['LuHand', 'Hold', 'We propose that one officer can hold a file and two must release it.', 'a_desk_row.png', 462 / 132, 'Officer desk with one file on hold'],
    ['LuStamp', 'Seal', 'Fingerprints each stored scan. It cannot vouch for a page faked before.', null, 0, '']];
  c.forEach(([ic, h, t, im, r, alt], i) => { const x = M + (i % 2) * (cw + 0.3), y = 1.78 + (i >> 1) * (ch + 0.22);
    box(s, x, y, cw, ch, WHITE, { line: LINE, shadow: true });
    icon(s, ic, x + 0.2, y + 0.2, 0.46, COBALT, h);
    T(s, h, { x: x + 0.8, y: y + 0.2, w: 1.5, h: 0.46, fontSize: 22, bold: true, valign: 'middle' });
    T(s, t, { x: x + 0.2, y: y + 0.82, w: 2.2, h: 1.1, fontSize: 15 });
    const ix = x + 2.5, iw = cw - 2.68, bh = ch - 0.4, desk = im === 'a_desk_row.png';
    box(s, ix, y + 0.2, iw, bh, TINT);
    if (im) { const w = Math.min(iw - 0.24, (bh - 0.2 - (desk ? 0.4 : 0)) * r), hh = w / r; if (ic === 'LuBell') box(s, ix + (iw - w) / 2, y + 0.2 + (bh - hh) / 2, w, hh + 0.12, WHITE);
      img(s, im, ix + (iw - w) / 2, y + 0.2 + (desk ? 0.12 : (bh - hh) / 2), w, hh, alt);
      if (desk) T(s, 'Release needs a second officer', { x: ix + 0.12, y: y + 0.2 + bh - 0.48, w: iw - 0.24, h: 0.4, fontSize: 13, bold: true, color: RED, valign: 'middle' }); }
    else { T(s, [{ text: 'Book 77, page 33', options: { bold: true, fontSize: 16, breakLine: true } }, { text: 'Sealed in 2019 (sample)', options: { fontSize: 14, color: GREEN, bold: true } }], { x: ix + 0.2, y: y + 0.36, w: iw - 0.4, h: 0.65 }); chip(s, 'Changed after sealing', ix + 0.2, y + 1.24, 2.1, RED, { fs: 13, h: 0.36 }); } });
  s.addText([{ text: 'Where it fits: ', options: { bold: true } }, { text: "in the Mamlatdar's seven-day scrutiny, before the change of owner is certified.", options: { breakLine: true } }, { text: 'People decide title, not Selo. ', options: { bold: true } }, { text: 'A finding means "does not fit", never "forged".' }], { shape: pres.ShapeType.roundRect, rectRadius: 0.08, x: M, y: 6.2, w: W, h: 0.68, fill: { color: INK }, line: { type: 'none' }, color: WHITE, fontSize: 16, margin: [14, 14, 4, 4], valign: 'middle', objectName: 'Principle' });
}

// 4 Working proof -----------------------------------------------------------------------------
{
  const s = content('Working prototype', 'It marks what does not fit, and says why', 'Synthetic sample. Red can hold; amber asks for a look. Trial read once, 28 Dec 2026, no office records. Real deeds: 1 date misread, 8 unsure. No Goa deed tested yet.',
    'Open https://selo-chi.vercel.app/?tour=1 for the guided demo. The pictured deed takes about 14 seconds and all seven fields are read. In the trial only the word and date checks could work, because invented deeds have no matching book index, death record or seal. Every flag asked an officer to look and none held a deed by itself. The 320 deeds were written by an AI agent that never saw the rules, then read once as typed text and once as pictures we drew and aged ourselves (clean, yellowed, worn and phone-style, 80 of each). It is the third such set: each is used for one test, then for repairs. Our version of 24 Dec caught 42 of the same forged deeds from text. When a page is too faint Selo says it cannot judge, which it did for 64 forged and 69 genuine pictures. On 17 of 320 pictures it was sure of a wrong date, mostly on worn pages. On 30 Dec 2026 Selo also read nine genuine typed deeds from Sao Paulo, dated 1940 to 1992, scanned and published by the state assembly and the notaries association. The list and the rules for counting were fixed first, each page was read once and nothing was changed afterwards. It was confident of about three words in four, but it pinned no date correctly: eight were unsure and one, a deed of 1957, was read as 1953 with confidence. So eight pages came back as not judged. One was sent for a look by a spelling rule that is about Portugal and Goa, not Brazil. None was held. Without a date the word rules can hardly run, so this says little about false alarms and nothing about forgeries caught. No usable genuine Goa deed was found online. The list is in docs/REAL_PAPER.md. Reading the date on real pages is the first job of the finale plan.');
  const pw = 4.6; deed(s, M, 1.7, pw);
  const x = 5.6, w = 13.333 - M - x;
  chip(s, 'HOLD', x, 1.7, 0.95, RED, { fs: 14, h: 0.36 });
  T(s, 'on our sample deed and sample office records', { x: x + 1.1, y: 1.7, w: w - 1.1, h: 0.36, fontSize: 17, bold: true, valign: 'middle' });
  const f = [['1', RED, 'Page belongs to another deed', 'Our sample index lists a lease here, and the page differs from its sample seal.'], ['2', AMBER, 'Wrong city name', 'Portuguese papers of the time wrote Pangim, not Panaji.'], ['3', AMBER, "Seller's name in a 1952 death record", 'He signs here in 1960. Namesakes exist, so an officer looks.'], ['4', RED, 'Forms I and XIV did not exist yet', "They came with Goa's Land Revenue Code and its 1969 rules."], ['5', AMBER, 'Wrong currency', 'Goa counted in escudos, not rupias, from 1 January 1959.']];
  f.forEach(([k, c, h, t], i) => { const y = 2.14 + i * 0.56; chip(s, k, x, y + 0.06, 0.34, c, { fs: 13, h: 0.34 }); T(s, [{ text: h, options: { bold: true, fontSize: 15.5, breakLine: true } }, { text: t, options: { fontSize: 14 } }], { x: x + 0.5, y, w: w - 0.5, h: 0.55 }); });
  const y2 = 4.98, h2 = 1.38, lw = 7.75;
  box(s, M, y2, lw, h2, INK);
  // [forged sent for a look, genuine sent for a look], each out of 160; neither run held any deed; from docs/BENCHMARK.md
  const TRIAL = { text: ['73', '7'], picture: ['50', '7'] };
  const num = (v, c) => ({ text: [{ text: v, options: { bold: true, fontSize: 20, color: c || WHITE } }, { text: ' of 160', options: { fontSize: 13, color: C.accent6 } }], options: { align: 'left', valign: 'middle' } });
  const hd = (t) => ({ text: t, options: { fontSize: 13, bold: true, color: LINE, valign: 'middle' } });
  const rw = (t) => ({ text: t, options: { fontSize: 15, bold: true, color: WHITE, valign: 'middle' } });
  s.addTable([[hd('Words alone, 320 made-up deeds'), hd('Forged, sent for a look'), hd('Genuine, sent for a look')],
    [rw('From typed text'), ...TRIAL.text.map((v) => num(v))], [rw('From pictures'), ...TRIAL.picture.map((v) => num(v))]],
  { x: M + 0.2, y: y2 + 0.06, w: lw - 0.4, colW: [2.75, 2.3, 2.3], rowH: [0.28, 0.35, 0.35], margin: [0, 0.08, 0, 0.08], objectName: 'Trial results' });
  T(s, 'No deed was held: that takes a finding like 1 or 4. Words miss most, so Selo checks records too.', { x: M + 0.28, y: y2 + 1.06, w: lw - 0.4, h: 0.28, fontSize: 13.5, bold: true, color: WHITE, valign: 'middle' });
  const qx = M + lw + 0.3, qw = W - lw - 0.3;
  box(s, qx, y2, qw, h2, TINT);
  img(s, 'a_qr.png', qx + 0.12, y2 + 0.13, 1.12, 1.12, 'QR code to the guided demo');
  T(s, [{ text: 'Try the guided demo', options: { bold: true, fontSize: 16, breakLine: true } }, { text: 'selo-chi.vercel.app/?tour=1', options: { fontSize: 14, color: COBALT, hyperlink: { url: 'https://selo-chi.vercel.app/?tour=1' }, breakLine: true } }, { text: 'Watch the 72 second film', options: { fontSize: 14, color: COBALT, bold: true, hyperlink: { url: 'https://selo-chi.vercel.app/film' }, breakLine: true } }, { text: 'Typed pages only so far', options: { fontSize: 14 } }], { x: qx + 1.38, y: y2, w: qw - 1.45, h: h2, valign: 'middle' });
  // from docs/REAL_PAPER.md
  box(s, M, 6.44, W, 0.4, WHITE, { line: COBALT });
  T(s, [{ text: 'Real paper: ', options: { bold: true, color: COBALT } }, { text: 'on 9 genuine typed deeds from S\u00E3o Paulo, Selo held none and sent 1 for a look. ' }, { text: 'It read no date right, so 8 were not judged.', options: { bold: true } }], { x: M + 0.2, y: 6.44, w: W - 0.4, h: 0.4, fontSize: 15, valign: 'middle' });
}

// 5 Innovation --------------------------------------------------------------------------------
{
  const s = content('Innovation', "Selo tests a deed's words against its year", [{ text: 'Code of 8 projects, read 27 Dec 2026; ' }, { text: "Goa's DSLR alert service", options: { hyperlink: { url: 'https://dslr.goa.gov.in/PublicNotice_Form10_subscription.aspx' } } }, { text: ', read 23 Dec. "None found" means only in those. Map: ' }, { text: 'Jadhav Commission report', options: { hyperlink: { url: JADHAV } } }, { text: ', a witness, para 81.' }],
    'Projects read: SecureLand-Maharashtra, NIRVIVAAD, BhoomiProof-AI, BhuSatya, KhataGuard AI, PropertyCheck, dolil-check, mutationguard. Goa already alerts owners by email and SMS; Selo adds the reasons and a drafted objection. Merkle logs are known technology (RFC 9162) and dolil-check already uses one. The outside witness for the seals is planned for the finale. A forger who avoids every dated word will pass this check, which is why the index, death records and seals sit beside it.');
  // timeline: the deed says 1960, and each later word gives it away
  box(s, M, 1.76, W, 2.3, TINT);
  const ax = M + 0.4, aw = W - 0.8, ay = 2.98, X = (yr) => ax + aw * (yr - 1950) / 50;
  s.addShape(pres.ShapeType.line, { x: ax, y: ay, w: aw, h: 0, line: { color: MUTE, width: 2 }, objectName: 'Timeline' });
  s.addText('This deed says 1960', { shape: pres.ShapeType.roundRect, rectRadius: 0.06, x: X(1960) - 1.05, y: 1.94, w: 2.1, h: 0.4, fill: { color: COBALT }, line: { type: 'none' }, color: WHITE, bold: true, fontSize: 15, align: 'center', valign: 'middle', margin: 0, objectName: 'Deed date' });
  s.addShape(pres.ShapeType.line, { x: X(1960), y: 2.34, w: 0, h: ay - 2.34, line: { color: COBALT, width: 2 }, objectName: 'Deed date pointer' });
  s.addShape(pres.ShapeType.ellipse, { x: X(1960) - 0.1, y: ay - 0.1, w: 0.2, h: 0.2, fill: { color: COBALT }, line: { type: 'none' }, objectName: 'Deed date dot' });
  T(s, 'Words from after its date do not fit', { x: X(1965) + 0.15, y: 1.94, w: 4.6, h: 0.4, fontSize: 17, bold: true, color: RED, valign: 'middle' });
  [[1969, 'Land code forms', 'Forms I and XIV, as in our sample'], [1987, '"State of Goa"', 'Goa became a state that year'], [1995, '"Mumbai"', 'the city was Bombay before']].forEach(([yr, a, b], i) => { const w = 2.6, cx = X(yr); s.addShape(pres.ShapeType.ellipse, { x: cx - 0.1, y: ay - 0.1, w: 0.2, h: 0.2, fill: { color: RED }, line: { type: 'none' }, objectName: `Year ${yr}` });
    T(s, [{ text: `${yr}  `, options: { bold: true, color: RED, fontSize: 15 } }, { text: a, options: { bold: true, fontSize: 15, breakLine: true } }, { text: b, options: { fontSize: 14 } }], { x: Math.min(cx - w / 2, ax + aw - w), y: i === 2 ? ay - 0.76 : ay + 0.2, w, h: 0.6, align: 'center' }); });
  T(s, [{ text: 'Over 60 dated rules,', options: { bold: true, fontSize: 15, breakLine: true } }, { text: 'each with its source', options: { fontSize: 14 } }], { x: ax, y: ay + 0.2, w: 2.3, h: 0.6 });
  const hd = (t, o = {}) => ({ text: t, options: { bold: true, fontSize: 15, color: o.c || INK, fill: { color: o.f || WHITE }, align: 'left', valign: 'middle', border: [{ type: 'none' }, { type: 'none' }, { type: 'solid', pt: 1.5, color: INK }, { type: 'none' }] } });
  const bd = [{ type: 'none' }, { type: 'none' }, { type: 'solid', pt: 0.75, color: LINE }, { type: 'none' }];
  const cell = (t, o = {}) => ({ text: t, options: { fontSize: 15, color: o.c || INK, bold: !!o.b, fill: { color: o.f || WHITE }, valign: 'middle', border: bd } });
  const rows = [['Tells the owner a transfer was filed', 'Yes, if you subscribe', 'Some', 'Drafted; sending is planned'], ["Tests the words against the deed's year", 'No', 'None found', 'Works on typed samples'], ['Shows that a sealed page was changed', 'No', 'Some', 'Works on sample pages'], ['Needs two officers to release a hold', 'No', 'None found', 'Works in the demo']];
  s.addTable([[hd(''), hd("Goa's own alerts"), hd('8 similar projects'), hd('Selo', { c: WHITE, f: COBALT })],
    ...rows.map((r) => [cell(r[0], { b: true }), cell(r[1], { c: MUTE }), cell(r[2], { c: MUTE }), cell(r[3], { b: true, f: TINT })])],
    { x: M, y: 4.2, w: W, colW: [4.1, 2.3, 2.6, 3.133], rowH: [0.38, 0.38, 0.38, 0.38, 0.38], margin: [0.02, 0.1, 0.02, 0.1], objectName: 'Comparison table' });
  T(s, [{ text: 'A careful forger avoids late words. ', options: { bold: true } }, { text: 'So Selo also checks the book index, death records and page seals.' }], { x: M, y: 6.5, w: 8.9, h: 0.32, fontSize: 15, valign: 'middle' });
  T(s, [{ text: 'The same logic, by eye: ', options: { bold: true, color: RED } }, { text: 'a witness doubted two 1996 deeds over a map style seen only after 2010. Selo does it for words.' }], { x: M, y: 6.17, w: W, h: 0.32, fontSize: 15, valign: 'middle' });
  T(s, [{ text: 'Try a year: ', options: { bold: true } }, { text: 'selo-chi.vercel.app/#/years', options: { color: COBALT, hyperlink: { url: 'https://selo-chi.vercel.app/#/years' } } }], { x: M + 8.9, y: 6.5, w: W - 8.9, h: 0.32, fontSize: 14, align: 'right', valign: 'middle' });
}

// 6 Users and impact --------------------------------------------------------------------------
{
  const s = content('Target users and impact', 'Built for families abroad and the officers who sign', [{ text: 'Cases: Jadhav Commission report ' }, { text: '1', options: { hyperlink: { url: JADHAV } } }, { text: ', ' }, { text: '2', options: { hyperlink: { url: JADHAV2 } } }, { text: ', ' }, { text: 'ThePrint', options: { hyperlink: { url: 'https://theprint.in/the-fineprint/rs-1500-crore-counting-how-ancestral-lands-were-grabbed-in-goa-one-fake-heir-at-a-time/2809717' } } }, { text: ', ' }, { text: 'Hindustan Times', options: { hyperlink: { url: 'https://www.pressreader.com/india/hindustan-times-bathinda/20220702/281599539193921' } } }, { text: ', ' }, { text: 'O Heraldo', options: { hyperlink: { url: 'https://www.heraldgoa.in/goa/seraulim-sisters-expose-fraudulent-transfer-of-ancestral-land/377759' } } }, { text: '. Also ' }, { text: 'Herald Goa', options: { hyperlink: { url: 'https://www.heraldgoa.in/goa/goa/goa-land-grab-probe-exposes-deep-systemic-rot-as-victims-await-justice-and-land-reversion/425911' } } }, { text: ', ' }, { text: 'The Goan', options: { hyperlink: { url: 'https://www.thegoan.net/goa-news/govt-begins-digitising-land-records-to-curb-manipulation/133277.html' } } }, { text: '. Allegations. The pilot is our proposal; no office has agreed yet.' }],
    'The 15 cases are listed one by one in docs/REAL_CASES.md in the public code, with the check that would raise each. They are allegations in published reports; for two of them the commission itself called the deed false and forged. We compared what the report says is wrong with what each Selo check does. That is a paper exercise, not a test on real deeds. The dated-word check cannot be judged from these reports, because none quotes the words of a deed. The quote is from a press conference reported by O Heraldo. The family has filed a civil suit and a police complaint; it is their allegation, not a finding. We have not spoken to them. The three targets are our own proposals, not results. Weeks 1 and 2 test Selo on genuine Goa deeds, set when it may ask for a hold, and record the current figures so that the review compares like with like. Hearing in time is measured by the alert date against the hearing date; justified holds by the final decision of the officer; minutes by the desk log. The Herald Goa report says 676 of the 787 complaints were disposed of and 12 cases charge-sheeted; ThePrint on 29 Dec 2025 counted 15 charge sheets. In the Seraulim case the family says a false death record was used, which Selo does not catch today. It checks whether a seller signs after a recorded death; asking an officer to look when two records give one person different death dates is planned. Selo has not been run on that case. Selo can check the words on a photo of a typed deed with no office data. The archive index, death records and seals need an office to share them.');
  const lw = 5.95;
  box(s, M, 1.78, lw, 2.92, TINT);
  T(s, '15 alleged forgeries, checked on paper', { x: M + 0.2, y: 1.9, w: lw - 0.4, h: 0.36, fontSize: 18, bold: true, valign: 'middle' });
  [['6', GREEN, 'Selo would hold', 'the archive has no such deed, or a different one'], ['5', AMBER, 'Selo would ask for a look', 'the seller was already dead'], ['4', RED, 'Selo would miss', "a child buyer, an invented heir, a wrong father's name, a false death record"]].forEach(([k, c, h, t], i) => { const y = 2.3 + i * 0.58;
    T(s, k, { x: M + 0.2, y, w: 0.6, h: 0.56, fontSize: 34, bold: true, color: c, valign: 'middle' });
    T(s, [{ text: h + ': ', options: { bold: true, fontSize: 15 } }, { text: t, options: { fontSize: 14 } }], { x: M + 0.85, y, w: lw - 1.05, h: 0.56, valign: 'middle' }); });
  T(s, 'Judged from published reports, not run. Needs shared archive and death records. The reports quote no late words, so our word check is untested here.', { x: M + 0.2, y: 4.06, w: lw - 0.4, h: 0.58, fontSize: 12, color: MUTE, valign: 'middle' });
  [['LuPlane', '787', "complaints to Goa's land-grab police team"], ['LuArchive', '10%', 'of archive land records digitised by July 2025']].forEach(([ic, k, h], i) => { const x = M + i * 3.05; icon(s, ic, x, 4.94, 0.46, COBALT, h);
    T(s, k, { x: x + 0.58, y: 4.86, w: 1.6, h: 0.6, fontSize: 32, bold: true, color: COBALT, valign: 'middle' });
    T(s, h, { x, y: 5.46, w: 2.85, h: 0.5, fontSize: 14 }); });
  T(s, [{ text: '\u201CI was shocked to note that my aunts died twice in 1973 and 1987.\u201D', options: { fontSize: 15, bold: true, italic: true, breakLine: true } },
    { text: 'Carmelina Da Cunha, on land in Seraulim. We miss this one today.', options: { fontSize: 14 } }], { x: M, y: 6.08, w: lw, h: 0.72, valign: 'middle' });
  const x = 6.9, w = 13.333 - M - x;
  box(s, x, 1.78, w, 4.92, INK);
  T(s, '90-day pilot: one Mamlatdar office', { x: x + 0.3, y: 2.0, w: w - 0.6, h: 0.42, fontSize: 22, bold: true, color: WHITE, valign: 'middle' });
  const ph = [['Weeks 1-2', 'Goa deeds'], ['3-6', 'Watch notices'], ['7-10', 'Officers try it'], ['11-13', 'Review']], ws = [2.4, 3.6, 4, 3], tw = w - 0.6; let cx = x + 0.3;
  ph.forEach(([a, b], i) => { const pw = tw * ws[i] / 13; s.addText([{ text: a, options: { bold: true, fontSize: 14, breakLine: true } }, { text: b, options: { fontSize: 13 } }], { shape: pres.ShapeType.rect, x: cx, y: 2.66, w: pw - 0.05, h: 0.8, fill: { color: i % 2 ? COBALT : C.accent5 }, line: { type: 'none' }, color: WHITE, align: 'center', valign: 'middle', margin: 0, objectName: `Pilot phase ${i + 1}` }); cx += pw; });
  T(s, "Pass marks we chose, not results yet.", { x: x + 0.3, y: 3.8, w: w - 0.6, h: 0.34, fontSize: 16, bold: true, color: LINE, valign: 'middle' });
  const m = [['9 in 10', 'owners hear in time to object'], ['19 in 20', 'holds turn out to be justified'], ['5 minutes', 'or less for an officer to review a flagged typed deed']];
  m.forEach(([a, b], i) => { const y = 4.26 + i * 0.76; T(s, a, { x: x + 0.3, y, w: 1.95, h: 0.62, fontSize: 26, bold: true, color: WHITE, valign: 'middle' }); T(s, b, { x: x + 2.35, y, w: w - 2.6, h: 0.62, fontSize: 16, color: WHITE, valign: 'middle' }); });
}

// 7 Tech --------------------------------------------------------------------------------------
{
  const s = content('Tech stack', 'Fixed rules find the problem. AI only reads the page', 'Open-source parts in the prototype: Tesseract.js 7 (Apache-2.0), Portuguese language data (MIT), sharp (Apache-2.0). The page log is modelled on RFC 9162.',
    'In the prototype, seals are signed with a published test key and the case state lives in the browser. The finale build replaces both.');
  chip(s, 'Works in the prototype', M, 1.76, 2.1, GREEN, { fs: 12 }); chip(s, 'Planned for the finale', M + 2.25, 1.76, 2.1, WHITE, { fs: 12, color: RED, line: RED });
  const node = (x, y, w, h, a, b, live) => { box(s, x, y, w, h, WHITE, { line: live ? GREEN : RED, lw: 1.75, dash: live ? undefined : 'dash' }); T(s, [{ text: a, options: { bold: true, fontSize: 16, breakLine: true } }, { text: b, options: { fontSize: 14 } }], { x: x + 0.12, y, w: w - 0.2, h, valign: 'middle' }); };
  const nw = 2.13, g = 0.37, y1 = 2.3, h1 = 1.12, X = (i) => M + i * (nw + g);
  node(X(0), y1, nw, h1, 'Deed picture', 'A photo or scan, typed text', true);
  node(X(1), y1, nw, h1, 'Reader', 'Reads the page four times and compares', true);
  node(X(2), y1, nw, h1, 'Rules engine', 'Same deed, same findings, every time', true);
  node(X(3), y1, nw, h1, 'Officer desk', 'Second officer must release', true);
  node(X(4), y1, nw, h1, 'Owner', 'Alert and objection, drafted', true);
  for (let i = 0; i < 4; i++) arrow(s, X(i) + nw + 0.04, y1 + h1 / 2, X(i + 1) - 0.04, y1 + h1 / 2, { color: COBALT });
  const y2 = 3.98, h2 = 1.0;
  node(X(0), y2, nw, h2, 'Outside witness', 'A copy of the seals, kept outside the office', false);
  node(X(1), y2, nw, h2, 'Signed seals', 'Ed25519, with a private key', false);
  node(X(2), y2, nw, h2, 'Page log', 'Shows changes made after sealing', true);
  node(X(3), y2, nw, h2, 'Database', 'Cases, roles and an audit trail', false);
  node(X(4), y2, nw, h2, 'Real alerts', 'Email first, then WhatsApp', false);
  arrow(s, X(2) + nw / 2, y2 - 0.04, X(2) + nw / 2, y1 + h1 + 0.04, { color: COBALT });
  arrow(s, X(3) + nw / 2, y1 + h1 + 0.04, X(3) + nw / 2, y2 - 0.04, { color: MUTE, dash: 'dash' });
  arrow(s, X(4) + nw / 2, y2 - 0.04, X(4) + nw / 2, y1 + h1 + 0.04, { color: MUTE, dash: 'dash' });
  arrow(s, X(2) - 0.04, y2 + h2 / 2, X(1) + nw + 0.04, y2 + h2 / 2, { color: MUTE, dash: 'dash' });
  arrow(s, X(1) - 0.04, y2 + h2 / 2, X(0) + nw + 0.04, y2 + h2 / 2, { color: MUTE, dash: 'dash' });
  const st = [['Front end', 'HTML, CSS, JavaScript'], ['API', 'Node.js on Vercel'], ['Reading', 'Tesseract.js, sharp'], ['Seals', 'SHA-256 hash log'], ['Data (finale)', 'Neon Postgres']];
  st.forEach(([a, b], i) => T(s, [{ text: a, options: { bold: true, fontSize: 14, color: COBALT, breakLine: true } }, { text: b, options: { fontSize: 14 } }], { x: X(i), y: 5.12, w: nw + 0.2, h: 0.55, valign: 'middle' }));
  box(s, M, 5.82, W, 0.92, TINT);
  T(s, [{ text: 'Records it needs from offices: ', options: { bold: true } }, { text: 'archive index, death register, transfer notices, owner contacts. Sample data today.', options: { breakLine: true } },
    { text: 'Who sees what: ', options: { bold: true } }, { text: 'the land office runs it, owners see only their own plots, and seals hold no names.' }], { x: M + 0.2, y: 5.82, w: W - 0.4, h: 0.92, fontSize: 15, valign: 'middle' });
}

// 8 Plan --------------------------------------------------------------------------------------
{
  const s = content('Implementation plan', 'Working by hour 18. Then a judge tries to fool it', 'All finale code and designs start from an empty repository at the event, as the rules ask.',
    'Four lanes, one team member leading each. If build time runs short, WhatsApp drops first and picture reading second, since an officer can type a deed in; the hour-18 loop is the demo.');
  const lx = M + 2.05, tw = W - 2.05, H = (h) => lx + tw * h / 36, top = 2.02, rh = 0.46;
  [0, 8, 18, 28, 36].forEach((h, i) => { T(s, h === 0 ? 'Hour 0' : String(h), { x: H(h) - (i === 4 ? 0.8 : i === 0 ? 0 : 0.4), y: 1.68, w: 0.8, h: 0.28, fontSize: 14, bold: true, color: MUTE, align: i === 4 ? 'right' : i === 0 ? 'left' : 'center', valign: 'middle' }); });
  const L = [['Reading and rules', 'Dated rules', 'Read dates on real pages', 'Retest on real deeds'], ['Data and desk', 'Database, audit log', 'Two-officer release', 'Try to break access'], ['Seals and witness', 'Signed seals, page log', 'Outside witness', 'Try an insider swap'], ['Screens and story', 'Design, sample cases', 'Alert, objection, desk', 'Phone pass, script']];
  const seg = [[0, 8, COBALT], [8, 18, C.accent1], [18, 28, MUTE]];
  L.forEach((r, i) => { const y = top + i * (rh + 0.08); T(s, r[0], { x: M, y, w: 1.95, h: rh, fontSize: 15, bold: true, valign: 'middle' });
    seg.forEach(([a, b, c], j) => s.addText(r[j + 1], { shape: pres.ShapeType.roundRect, rectRadius: 0.05, x: H(a) + 0.03, y, w: H(b) - H(a) - 0.06, h: rh, fill: { color: j === 0 ? TINT : c }, line: { type: 'none' }, color: j === 0 ? INK : WHITE, fontSize: 14, align: 'center', valign: 'middle', margin: [0, 4, 0, 4], objectName: `Plan ${r[0]} ${j + 1}` })); });
  const gh = 4 * rh + 0.24;
  s.addText([{ text: 'Freeze', options: { bold: true, fontSize: 16, breakLine: true } }, { text: 'Fix, rehearse, record a backup demo', options: { fontSize: 14 } }], { shape: pres.ShapeType.roundRect, rectRadius: 0.05, x: H(28) + 0.03, y: top, w: H(36) - H(28) - 0.03, h: gh, fill: { color: INK }, line: { type: 'none' }, color: WHITE, align: 'center', valign: 'middle', margin: 6, objectName: 'Freeze block' });
  [[8, 'Typed deed flagged by rules'], [18, 'Full loop works: our demo'], [28, 'No new features']].forEach(([h, t]) => { const y = top + gh + 0.12; s.addShape(pres.ShapeType.diamond, { x: H(h) - 0.1, y, w: 0.2, h: 0.2, fill: { color: RED }, line: { type: 'none' }, objectName: `Milestone ${h}` }); T(s, t, { x: H(h) + 0.18, y: y - 0.05, w: h === 28 ? 2 : 2.6, h: 0.3, fontSize: 14, bold: true, color: RED, valign: 'middle' }); });
  box(s, M, 4.6, W, 1.52, INK);
  T(s, [{ text: 'Finale demo', options: { bold: true, fontSize: 20, color: WHITE, breakLine: true } }, { text: '3 minutes, judge at the keys', options: { fontSize: 14, color: LINE } }], { x: M + 0.25, y: 4.6, w: 2.0, h: 1.52, valign: 'middle' });
  const dw = (W - 2.75) / 3;
  [['Minute 1', 'The judge changes a sample deed: a year, a word or a page.'], ['Minute 2', 'Selo says what it finds, or that it finds nothing. A swapped page holds the file.'], ['Minute 3', 'The judge, as one officer, tries to release it alone. Selo refuses.']].forEach(([a, b], i) => { const x = M + 2.45 + i * (dw + 0.05);
    chip(s, a, x, 4.76, 1.05, COBALT, { fs: 13, h: 0.32 }); T(s, b, { x, y: 5.14, w: dw - 0.2, h: 0.9, fontSize: 15, color: WHITE }); });
  const cw = (W - 0.6) / 3;
  [['Faint or handwritten? ', 'An officer types it in.'], ['Genuine deed flagged? ', 'Two officers clear it.'], ['Late? ', 'We drop WhatsApp, then pictures.']].forEach(([h, t], i) => T(s, [{ text: h, options: { bold: true, color: COBALT } }, { text: t }], { x: M + i * (cw + 0.3), y: 6.3, w: cw + 0.2, h: 0.4, fontSize: 15, valign: 'middle' }));
}

// 9 Team --------------------------------------------------------------------------------------
{
  const s = content('Team', 'Two hackathon wins, and a lead for every part', 'Links and repository count checked on 27 Dec 2026. Selo commits are for this Round 1 prototype; finale code starts fresh.',
    'Each person leads one lane of the plan on slide 8. Mahak and Roshini built Guidewise, HomeWard, ClaimBack and Hotscan. Mahak led Guidewise and wrote its backend and AI; Roshini did its frontend and design. Annika also built HeatScape, a map of heat hotspots in Chennai from NASA data. Kanish also worked on household energy prediction in Python.');
  const lw = 7.5, gap = 0.3, cw = (lw - gap) / 2, pw = 2.75, ph = pw / 2.2;
  [['a_guidewise.png', 'CodeNova India 2026', 'Guidewise', 'https://guidewise-kohl.vercel.app/', ' finds risky claims in adverts and cites the rule.', 'Guidewise flags a guaranteed exam result in a sample advert'],
    ['a_homeward.png', 'Operation Ward Zero', 'HomeWard', 'https://homeward-itmp.onrender.com/', ' watches patients at home and calls for help early.', 'HomeWard alerts carers that a sample patient has lost oxygen supply']].forEach(([pic, event, name, url, does, alt], i) => {
    const x = M + i * (cw + gap);
    img(s, pic, x, 1.74, pw, ph, alt);
    s.addShape(pres.ShapeType.rect, { x, y: 1.74, w: pw, h: ph, fill: { type: 'none' }, line: { color: LINE, width: 1 }, objectName: `${name} frame` });
    T(s, [{ text: '1st place', options: { bold: true, fontSize: 26, color: COBALT, breakLine: true } }, { text: event, options: { bold: true, fontSize: 16, breakLine: true } }, { text: name, options: { fontSize: 15, color: COBALT, hyperlink: { url } } }, { text: does, options: { fontSize: 15 } }], { x, y: 1.74 + ph + 0.1, w: cw - 0.1, h: 1.36 });
  });
  const x = M + lw + 0.35, w = 13.333 - M - x;
  const r = [['2nd', 'PARALLAX 2026', 'Software track, 143 teams'], ['Top 10', 'Into The Void 2.0', 'Of 40 security finalists'], ['30+', 'public repositories', 'github.com/mahak867', 'https://github.com/mahak867'], ['100+', 'commits on Selo', 'github.com/mahak867/selo', 'https://github.com/mahak867/selo']];
  r.forEach(([k, a, b, url], i) => { const y = 1.7 + i * 0.75; T(s, k, { x, y, w: 1.45, h: 0.64, fontSize: 28, bold: true, color: COBALT, valign: 'middle' });
    T(s, [{ text: a, options: { bold: true, fontSize: 16, breakLine: true } }, { text: b, options: { fontSize: 14, ...(url ? { color: COBALT, hyperlink: { url } } : {}) } }], { x: x + 1.5, y, w: w - 1.5, h: 0.64, valign: 'middle' }); });
  const tw = (W - 3 * 0.2) / 4;
  [['Mahak Fahad Koradan', 'Team lead. Reading and rules', 'Led Guidewise and wrote its backend and AI. Also shipped ClaimBack and Hotscan, both live.'],
    ['Annika Meril', 'Seals and witness', 'Built CodeGuardian, which finds security holes in Java code and shows the line.'],
    ['Kanish Karthikeyan', 'Data and desk', 'Top 100 of nearly 1,000 entries at CreateX. Built a site for running an NGO with a team.'],
    ['Roshini Ramkrishnan', 'Screens and story', "Built Guidewise's screens. TaanaBaana Credit turns a weaver's records into proof for a loan."]].forEach(([a, b, c], i) => {
    const x = M + i * (tw + 0.2), dark = i === 0; box(s, x, 4.86, tw, 1.86, dark ? INK : TINT);
    T(s, [{ text: a, options: { bold: true, fontSize: 17, color: dark ? WHITE : INK, breakLine: true } }, { text: b, options: { bold: true, fontSize: 14, color: dark ? LINE : COBALT, breakLine: true } }, { text: c, options: { fontSize: 14, color: dark ? WHITE : INK } }], { x: x + 0.16, y: 4.98, w: tw - 0.28, h: 1.65 }); });
}

// pptxgenjs writes Office's stock colours into the theme, so put ours in their place
async function writeTheme(file) {
  const zip = await JSZip.loadAsync(fs.readFileSync(file));
  for (const name of Object.keys(zip.files).filter((f) => /^ppt\/theme\/theme\d+\.xml$/.test(f))) {
    let xml = await zip.file(name).async('string');
    for (const [key, hex] of Object.entries(THEME.colors)) {
      xml = xml.replace(new RegExp('<a:' + key + '>.*?</a:' + key + '>', 's'), `<a:${key}><a:srgbClr val="${hex}"/></a:${key}>`);
    }
    zip.file(name, xml);
  }
  for (const name of Object.keys(zip.files)) if (zip.files[name].dir) delete zip.files[name];
  fs.writeFileSync(file, await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
}

(async () => { await pres.writeFile({ fileName: OUT }); await writeTheme(OUT); console.log('Wrote ' + OUT); })();
