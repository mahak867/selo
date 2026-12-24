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
  { placeholder: { options: { name: 'title', type: 'title', x: M, y: 1.0, w: 5.2, h: 1.15, fontSize: 80, bold: true, color: WHITE, margin: 0, align: 'left', valign: 'middle' }, text: '' } },
  { placeholder: { options: { name: 'sub', type: 'body', x: M, y: 2.2, w: 5.2, h: 0.55, fontSize: 26, color: LINE, margin: 0, align: 'left', valign: 'top' }, text: '' } },
] });
pres.defineSlideMaster({ title: 'CONTENT', background: { color: WHITE }, objects: [
  { image: { path: A('a_tile.png'), x: M, y: 0.42, w: 0.32, h: 0.32 } },
  { placeholder: { options: { name: 'section', type: 'body', x: M + 0.45, y: 0.42, w: 8, h: 0.32, fontSize: 14, bold: true, color: COBALT, margin: 0, valign: 'middle' }, text: '' } },
  { placeholder: { options: { name: 'title', type: 'title', x: M, y: 0.82, w: W, h: 0.72, fontSize: 36, bold: true, color: INK, margin: 0, align: 'left', valign: 'middle' }, text: '' } },
  { placeholder: { options: { name: 'source', type: 'body', x: M, y: 6.92, w: 10.9, h: 0.34, fontSize: 10.5, color: MUTE, margin: 0, valign: 'middle' }, text: '' } },
  { text: { text: 'Selo  |  Zero Trust Issues', options: { x: 10.1, y: 0.42, w: 2.633, h: 0.32, fontSize: 11, color: MUTE, align: 'right', valign: 'middle', margin: 0 } } },
], slideNumber: { x: 12.233, y: 6.92, w: 0.5, h: 0.34, fontSize: 11, color: MUTE, align: 'right' } });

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
  T(s, 'Selo reads an old Portuguese-era deed, finds what does not fit its date, and tells the officer before the land changes hands.', { x: M, y: 3.05, w: 4.95, h: 1.35, fontSize: 20, color: WHITE });
  T(s, [{ text: 'Zero Trust Issues', options: { bold: true, fontSize: 18, color: WHITE, breakLine: true } },
    { text: 'Mahak Fahad Koradan (lead), Annika Meril,', options: { fontSize: 14, color: LINE, breakLine: true } },
    { text: 'Roshini Ramkrishnan, Kanish Karthikeyan', options: { fontSize: 14, color: LINE, breakLine: true } },
    { text: 'Chennai Institute of Technology', options: { fontSize: 14, color: LINE, breakLine: true } },
    { text: "Round 1 concept for Goa Buildathon '27", options: { fontSize: 14, color: LINE } }], { x: M, y: 5.35, w: 5.2, h: 1.4 });
  const px = 6.35, pw = 6.38;
  deed(s, px, 0.72, pw, { shadow: { type: 'outer', color: '000000', opacity: 0.4, blur: 14, offset: 4, angle: 90 } });
  const f = [['1', RED, 'Page belongs to another deed'], ['2', AMBER, 'City name is not the Portuguese one'], ['3', AMBER, "Seller's name in death records"], ['4', RED, 'Forms that did not exist yet'], ['5', AMBER, 'Goa had moved to escudos']];
  f.forEach(([k, c, t], i) => { const x = px + (i % 2) * 3.02, y = 5.32 + (i >> 1) * 0.4; chip(s, k, x, y, 0.32, c, { fs: 13, h: 0.32 }); T(s, t, { x: x + 0.42, y, w: i % 2 ? 2.95 : 2.58, h: 0.32, fontSize: 14, color: WHITE, valign: 'middle' }); });
  T(s, 'Red can hold a file; amber asks for a look. Real output of our prototype on a fictional deed.', { x: px, y: 6.55, w: pw, h: 0.28, fontSize: 11, color: LINE, valign: 'middle' });
  s.addNotes("Selo is Portuguese for seal. The picture is the prototype's own reading of a synthetic worn deed. The boxes are its findings; the numbers are added for this slide.");
}

// 2 Problem -----------------------------------------------------------------------------------
{
  const jadhav = 'https://static.goavidhansabha.gov.in/goalpub/docs/papers_laid/file_efae03b4-aa1e-462f-b13f-b69087ca399c.pdf';
  const s = content('Problem statement', 'Police say forged old deeds took land in Goa', [
    { text: 'Sources: ' }, { text: 'ThePrint, 29 Dec 2025', options: { hyperlink: { url: 'https://theprint.in/the-fineprint/rs-1500-crore-counting-how-ancestral-lands-were-grabbed-in-goa-one-fake-heir-at-a-time/2809717' } } },
    { text: ' (figures and Dubai case); ' }, { text: 'Jadhav Commission report', options: { hyperlink: { url: jadhav } } }, { text: ", evidence of witness 1, laid in the Goa Assembly. All are allegations, not court findings." }],
    'Figures are as reported by ThePrint on 29 Dec 2025 from the Enforcement Directorate and the police Special Investigation Team, and may have moved since. The three steps are what a practising advocate said on oath about her own village; they are her evidence, not findings of the commission.');
  const st = [['179', 'plots with old papers one accused allegedly admitted altering'], ['Rs 1,500 crore+', 'of property attached by the Enforcement Directorate'], ['51 FIRs', 'by the police investigation team, with 100+ people charged']];
  const cw = (W - 0.6) / 3;
  st.forEach(([a, b], i) => { const x = M + i * (cw + 0.3); T(s, a, { x, y: 1.74, w: cw, h: 0.75, fontSize: 40, bold: true, color: i === 1 ? RED : COBALT, valign: 'middle' }); T(s, b, { x, y: 2.5, w: cw - 0.2, h: 0.6, fontSize: 15 }); });
  T(s, 'How it is done, as one lawyer told a state inquiry on oath', { x: M, y: 3.38, w: W, h: 0.36, fontSize: 18, bold: true });
  const st2 = [['LuStamp', 'Forge', 'A man who died in April 1951 "signs" a sale deed in November 1951.'], ['LuArchive', 'Plant', 'The false pages are tied into the archive book with loose string.'], ['LuBell', 'Transfer', 'Notices go to unknown addresses, with no proof that anyone got them.']];
  st2.forEach(([ic, a, b], i) => { const x = M + i * (cw + 0.3);
    box(s, x, 3.9, cw, 1.72, TINT);
    icon(s, ic, x + 0.2, 4.08, 0.46, COBALT, a);
    T(s, a, { x: x + 0.8, y: 4.08, w: cw - 1, h: 0.46, fontSize: 20, bold: true, valign: 'middle' });
    T(s, b, { x: x + 0.2, y: 4.68, w: cw - 0.4, h: 0.85, fontSize: 16 });
    if (i < 2) arrow(s, x + cw + 0.04, 4.76, x + cw + 0.27, 4.76, { color: COBALT }); });
  s.addText([{ text: 'Another reported case: ', options: { bold: true } }, { text: "a Dubai owner's mother died in 1988. A 1996 sale deed allegedly moved her plot." }], { shape: pres.ShapeType.roundRect, rectRadius: 0.08, x: M, y: 5.92, w: W, h: 0.68, fill: { color: INK }, line: { type: 'none' }, color: WHITE, fontSize: 17, margin: [14, 14, 4, 4], valign: 'middle', objectName: 'Case callout' });
}

// 3 Solution ----------------------------------------------------------------------------------
{
  const s = content('Proposed solution', 'Selo checks the deed before the land record changes', 'Screens are from our prototype, with fictional people and records. The alert is drafted on screen today; sending it is planned for the finale.',
    'Selo flags, holds and explains. People decide title. A seal cannot tell whether a page was already false when it was sealed; it protects the page from that day on.');
  const cw = (W - 0.3) / 2, ch = 2.02;
  const c = [['LuBell', 'Watch', 'Tells the owner, wherever they live, when a transfer is filed.', 'a_alert_line.png', 1158 / 252, 'Alert drafted for a fictional owner abroad'],
    ['LuScanSearch', 'Check', "Marks each word that does not fit the deed's date, and says why.", 'a_check_lines.png', 590 / 147, 'Deed lines with the words that do not fit boxed'],
    ['LuHand', 'Hold', 'One officer can hold a file. Releasing it takes a second officer.', 'a_desk_row.png', 462 / 132, 'Officer desk with one file on hold'],
    ['LuStamp', 'Seal', 'Fingerprints each archive page, and protects it from the day it is sealed.', null, 0, '']];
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
    else { T(s, [{ text: 'Book 77, page 33', options: { bold: true, fontSize: 16, breakLine: true } }, { text: 'Sealed in 2019', options: { fontSize: 14, color: GREEN, bold: true } }], { x: ix + 0.2, y: y + 0.36, w: iw - 0.4, h: 0.65 }); chip(s, 'Changed after sealing', ix + 0.2, y + 1.24, 2.1, RED, { fs: 13, h: 0.36 }); } });
  s.addText([{ text: 'People decide title, not Selo. ', options: { bold: true } }, { text: 'A finding means "does not fit its date", never "forged".' }], { shape: pres.ShapeType.roundRect, rectRadius: 0.08, x: M, y: 6.26, w: W, h: 0.5, fill: { color: INK }, line: { type: 'none' }, color: WHITE, fontSize: 16, margin: [14, 14, 4, 4], valign: 'middle', objectName: 'Principle' });
}

// 4 Working proof -----------------------------------------------------------------------------
{
  const s = content('Working prototype', 'It already reads a worn deed and explains the hold', 'Everything pictured is synthetic. Red can hold a file; amber asks for a look. Trial, 24 Dec 2026: 13 genuine deeds flagged from text, 9 from pictures.',
    'Open https://selo-chi.vercel.app/?tour=1 for the guided demo. The pictured deed takes about 14 seconds and all seven fields are read. In the trial, every flag asked an officer to look and none held a deed by itself. The same 320 deeds were read twice: as typed text, and as pictures we drew and aged ourselves (clean, yellowed, worn and phone-style, 80 of each). On pictures Selo flagged 26 of 40 clean forged pages and 30 of the other 120. When a page is too faint it says it cannot judge, which it did for 96 forged and 128 genuine pictures. Reading worn pages better is the first job of the finale plan.');
  const pw = 4.95; deed(s, M, 1.74, pw);
  const x = 5.95, w = 13.333 - M - x;
  chip(s, 'HOLD', x, 1.74, 0.95, RED, { fs: 14, h: 0.36 });
  T(s, 'each problem found, with its reason', { x: x + 1.1, y: 1.74, w: w - 1.1, h: 0.36, fontSize: 17, bold: true, valign: 'middle' });
  const f = [['1', RED, 'Page belongs to another deed', 'The archive index lists a lease. The page also differs from its 2019 seal.'], ['2', AMBER, 'Wrong city name', 'In Portuguese the city was Pangim, not Panaji.'], ['3', AMBER, "Seller's name in a 1952 death record", 'The deed says he signed it in 1960.'], ['4', RED, 'Forms I and XIV did not exist yet', 'They belong to the land code of 1969.'], ['5', AMBER, 'Wrong currency', 'Goa counted in escudos, not rupias, from 1 January 1959.']];
  f.forEach(([k, c, h, t], i) => { const y = 2.24 + i * 0.6; chip(s, k, x, y + 0.06, 0.34, c, { fs: 13, h: 0.34 }); T(s, [{ text: h, options: { bold: true, fontSize: 15.5, breakLine: true } }, { text: t, options: { fontSize: 14 } }], { x: x + 0.5, y, w: w - 0.5, h: 0.55 }); });
  const y2 = 5.4, h2 = 1.36, lw = 7.75;
  box(s, M, y2, lw, h2, INK);
  T(s, 'Blind trial on 320 made-up deeds the rules had never seen', { x: M + 0.3, y: y2 + 0.1, w: lw - 0.6, h: 0.3, fontSize: 14, bold: true, color: LINE, valign: 'middle' });
  [['100 of 160', 'forged flagged, typed text', 0, 2.5], ['56 of 160', 'as pictures; 26 of 40 if clean', 2.52, 2.8], ['0 of 160', 'genuine held, both ways', 5.36, 2.2]].forEach(([a, b, dx, bw]) => { const xx = M + 0.3 + dx; T(s, a, { x: xx, y: y2 + 0.42, w: bw, h: 0.5, fontSize: 28, bold: true, color: WHITE, valign: 'middle' }); T(s, b, { x: xx, y: y2 + 0.93, w: bw, h: 0.32, fontSize: 14, color: C.accent6, valign: 'middle' }); });
  const qx = M + lw + 0.3, qw = W - lw - 0.3;
  box(s, qx, y2, qw, h2, TINT);
  img(s, 'a_qr.png', qx + 0.12, y2 + 0.12, 1.12, 1.12, 'QR code to the guided demo');
  T(s, [{ text: 'Try the guided demo', options: { bold: true, fontSize: 16, breakLine: true } }, { text: 'selo-chi.vercel.app/?tour=1', options: { fontSize: 14, color: COBALT, hyperlink: { url: 'https://selo-chi.vercel.app/?tour=1' }, breakLine: true } }, { text: 'Typed pages, not handwriting', options: { fontSize: 14, bold: true } }], { x: qx + 1.38, y: y2, w: qw - 1.45, h: h2, valign: 'middle' });
}

// 5 Innovation --------------------------------------------------------------------------------
{
  const s = content('Innovation', "Selo knows which words do not fit a deed's year", [{ text: 'Compared on 23 Dec 2026: ' }, { text: "Goa's DSLR alert service", options: { hyperlink: { url: 'https://dslr.goa.gov.in/PublicNotice_Form10_subscription.aspx' } } }, { text: ' and the public code of 8 student and open-source projects. "None found" means only in those. Dates are sourced in the prototype.' }],
    'Projects read: SecureLand-Maharashtra, NIRVIVAAD, BhoomiProof-AI, BhuSatya, KhataGuard AI, PropertyCheck, dolil-check, mutationguard. Goa already alerts owners by email and SMS; Selo adds the reasons and a drafted objection. Merkle logs are known technology (RFC 9162) and dolil-check already uses one. A forger who avoids every dated word will pass this check, which is why the index, death records and seals sit beside it.');
  // timeline: the deed says 1960, and each later word gives it away
  box(s, M, 1.76, W, 2.3, TINT);
  const ax = M + 0.4, aw = W - 0.8, ay = 2.98, X = (yr) => ax + aw * (yr - 1950) / 50;
  s.addShape(pres.ShapeType.line, { x: ax, y: ay, w: aw, h: 0, line: { color: MUTE, width: 2 }, objectName: 'Timeline' });
  s.addText('This deed says 1960', { shape: pres.ShapeType.roundRect, rectRadius: 0.06, x: X(1960) - 1.05, y: 1.94, w: 2.1, h: 0.4, fill: { color: COBALT }, line: { type: 'none' }, color: WHITE, bold: true, fontSize: 15, align: 'center', valign: 'middle', margin: 0, objectName: 'Deed date' });
  s.addShape(pres.ShapeType.line, { x: X(1960), y: 2.34, w: 0, h: ay - 2.34, line: { color: COBALT, width: 2 }, objectName: 'Deed date pointer' });
  s.addShape(pres.ShapeType.ellipse, { x: X(1960) - 0.1, y: ay - 0.1, w: 0.2, h: 0.2, fill: { color: COBALT }, line: { type: 'none' }, objectName: 'Deed date dot' });
  T(s, 'Words from after its date give it away', { x: X(1965) + 0.15, y: 1.94, w: 4.6, h: 0.4, fontSize: 17, bold: true, color: RED, valign: 'middle' });
  [[1969, 'Land code forms', 'Forms I and XIV, as in our sample'], [1987, '"State of Goa"', 'a union territory until then'], [1995, '"Mumbai"', 'the city was Bombay before']].forEach(([yr, a, b], i) => { const w = 2.6, cx = X(yr); s.addShape(pres.ShapeType.ellipse, { x: cx - 0.1, y: ay - 0.1, w: 0.2, h: 0.2, fill: { color: RED }, line: { type: 'none' }, objectName: `Year ${yr}` });
    T(s, [{ text: `${yr}  `, options: { bold: true, color: RED, fontSize: 15 } }, { text: a, options: { bold: true, fontSize: 15, breakLine: true } }, { text: b, options: { fontSize: 14 } }], { x: Math.min(cx - w / 2, ax + aw - w), y: i === 2 ? ay - 0.76 : ay + 0.2, w, h: 0.6, align: 'center' }); });
  T(s, [{ text: 'Over 60 dated rules,', options: { bold: true, fontSize: 15, breakLine: true } }, { text: 'each with its source', options: { fontSize: 14 } }], { x: ax, y: ay + 0.2, w: 2.3, h: 0.6 });
  const hd = (t, o = {}) => ({ text: t, options: { bold: true, fontSize: 15, color: o.c || INK, fill: { color: o.f || WHITE }, align: 'left', valign: 'middle', border: [{ type: 'none' }, { type: 'none' }, { type: 'solid', pt: 1.5, color: INK }, { type: 'none' }] } });
  const bd = [{ type: 'none' }, { type: 'none' }, { type: 'solid', pt: 0.75, color: LINE }, { type: 'none' }];
  const cell = (t, o = {}) => ({ text: t, options: { fontSize: 15, color: o.c || INK, bold: !!o.b, fill: { color: o.f || WHITE }, valign: 'middle', border: bd } });
  const rows = [["Tests the words against the deed's year", 'No', 'None found', 'Works today'], ['Shows that a sealed page was changed', 'No', 'Log kept by one operator', 'Sample seals now, outside witness planned'], ['Needs two officers to release a hold', 'No', 'None found', 'Works in the demo']];
  s.addTable([[hd(''), hd("Goa's own alerts"), hd('8 similar projects'), hd('Selo', { c: WHITE, f: COBALT })],
    ...rows.map((r) => [cell(r[0], { b: true }), cell(r[1], { c: MUTE }), cell(r[2], { c: MUTE }), cell(r[3], { b: true, f: TINT })])],
    { x: M, y: 4.46, w: W, colW: [4.1, 1.9, 2.8, 3.333], rowH: [0.46, 0.58, 0.58, 0.58], margin: [0.04, 0.1, 0.04, 0.1], objectName: 'Comparison table' });
}

// 6 Users and impact --------------------------------------------------------------------------
{
  const s = content('Target users and impact', 'Built for families abroad and the officers who sign', [{ text: 'Sources: ' }, { text: 'Herald Goa', options: { hyperlink: { url: 'https://www.heraldgoa.in/goa/goa/goa-land-grab-probe-exposes-deep-systemic-rot-as-victims-await-justice-and-land-reversion/425911' } } }, { text: ' (complaints, arrests); ' }, { text: 'The Goan, 16 Jul 2025', options: { hyperlink: { url: 'https://www.thegoan.net/goa-news/govt-begins-digitising-land-records-to-curb-manipulation/133277.html' } } }, { text: ' (archives). The pilot is our proposal: no office has agreed to it, and Goa does not use Selo.' }],
    'The three targets are our own proposals, not results. Weeks 1 and 2 record the current figures so that the review compares like with like. Selo can check the words on a photo of a typed deed with no office data. The archive index, death records and seals need an office to share them.');
  const u = [['LuPlane', '787', "complaints reached Goa's land-grab police team", 'Families, many living away, hear in time to object.'], ['LuLandmark', '6', 'government officials among 75 people arrested', 'Taluka land officers see the reasons, and no one can release a hold alone.'], ['LuArchive', '10%', 'of archive land records digitised by July 2025', 'Selo can seal each page as the state scans the rest.']];
  u.forEach(([ic, k, h, t], i) => { const y = 1.8 + i * 1.66; icon(s, ic, M, y + 0.1, 0.6, COBALT, h);
    T(s, k, { x: M + 0.8, y, w: 1.35, h: 0.8, fontSize: 40, bold: true, color: i === 1 ? RED : COBALT, valign: 'middle' });
    T(s, h, { x: M + 2.15, y, w: 3.55, h: 0.8, fontSize: 16, bold: true, valign: 'middle' });
    T(s, t, { x: M + 0.8, y: y + 0.84, w: 4.9, h: 0.6, fontSize: 15 }); });
  const x = 6.75, w = 13.333 - M - x;
  box(s, x, 1.78, w, 4.92, INK);
  T(s, 'How we would prove it: one taluka, 90 days', { x: x + 0.3, y: 1.96, w: w - 0.6, h: 0.4, fontSize: 20, bold: true, color: WHITE, valign: 'middle' });
  [['With only a photo', 'catches words from the wrong time'], ['With death records', 'catches sellers who had died'], ['With index and seals', 'catches planted or changed pages']].forEach(([a, b], i) => { const y = 2.46 + i * 0.36; T(s, a, { x: x + 0.3, y, w: 2.05, h: 0.32, fontSize: 15, bold: true, color: LINE, valign: 'middle' }); T(s, b, { x: x + 2.4, y, w: w - 2.6, h: 0.32, fontSize: 15, color: WHITE, valign: 'middle' }); });
  const ph = [['Weeks 1-2', 'Set up'], ['3-6', 'Watch notices'], ['7-10', 'Officers try it'], ['11-13', 'Review']], ws = [2.4, 3.6, 4, 3], tw = w - 0.6; let cx = x + 0.3;
  ph.forEach(([a, b], i) => { const pw = tw * ws[i] / 13; s.addText([{ text: a, options: { bold: true, fontSize: 13, breakLine: true } }, { text: b, options: { fontSize: 12 } }], { shape: pres.ShapeType.rect, x: cx, y: 3.74, w: pw - 0.05, h: 0.66, fill: { color: i % 2 ? COBALT : C.accent5 }, line: { type: 'none' }, color: WHITE, align: 'center', valign: 'middle', margin: 0, objectName: `Pilot phase ${i + 1}` }); cx += pw; });
  T(s, 'Targets we would hold ourselves to', { x: x + 0.3, y: 4.62, w: w - 0.6, h: 0.32, fontSize: 16, bold: true, color: LINE });
  const m = [['Reach', '9 in 10 owners told in time to object'], ['Fair holds', 'at least 19 in 20 holds are justified'], ['Officer time', 'under 5 minutes for each flagged file']];
  m.forEach(([a, b], i) => { const y = 5.04 + i * 0.48; T(s, a, { x: x + 0.3, y, w: 1.45, h: 0.4, fontSize: 16, bold: true, color: WHITE, valign: 'middle' }); T(s, b, { x: x + 1.8, y, w: w - 2.05, h: 0.4, fontSize: 16, color: WHITE, valign: 'middle' }); });
}

// 7 Tech --------------------------------------------------------------------------------------
{
  const s = content('Tech stack', 'Fixed rules give the verdict. AI only reads the page', 'Open-source parts in the prototype: Tesseract.js 7 (Apache-2.0), Portuguese language data (MIT), sharp (Apache-2.0). The page log follows RFC 9162.',
    'In the prototype, seals are signed with a published test key and the case state lives in the browser. The finale build replaces both.');
  chip(s, 'Works in the prototype', M, 1.76, 2.1, GREEN, { fs: 12 }); chip(s, 'Planned for the finale', M + 2.25, 1.76, 2.1, WHITE, { fs: 12, color: RED, line: RED });
  const node = (x, y, w, h, a, b, live) => { box(s, x, y, w, h, WHITE, { line: live ? GREEN : RED, lw: 1.75, dash: live ? undefined : 'dash' }); T(s, [{ text: a, options: { bold: true, fontSize: 16, breakLine: true } }, { text: b, options: { fontSize: 14 } }], { x: x + 0.12, y, w: w - 0.2, h, valign: 'middle' }); };
  const nw = 2.13, g = 0.37, y1 = 2.3, h1 = 1.12, X = (i) => M + i * (nw + g);
  node(X(0), y1, nw, h1, 'Deed picture', 'A photo or scan, typed text', true);
  node(X(1), y1, nw, h1, 'Reader', 'Reads the page four times and compares', true);
  node(X(2), y1, nw, h1, 'Rules engine', 'Same deed, same verdict, every time', true);
  node(X(3), y1, nw, h1, 'Officer desk', 'Second officer must release', true);
  node(X(4), y1, nw, h1, 'Owner', 'Alert and objection, drafted', true);
  for (let i = 0; i < 4; i++) arrow(s, X(i) + nw + 0.04, y1 + h1 / 2, X(i + 1) - 0.04, y1 + h1 / 2, { color: COBALT });
  const y2 = 3.98, h2 = 1.0;
  node(X(0), y2, nw, h2, 'Outside witness', 'Keeps old seals and raises the alarm', false);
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
  box(s, M, 5.42, W, 1.22, TINT);
  st.forEach(([a, b], i) => T(s, [{ text: a, options: { bold: true, fontSize: 15, color: COBALT, breakLine: true } }, { text: b, options: { fontSize: 15 } }], { x: X(i) + 0.15, y: 5.42, w: nw - 0.1, h: 1.22, valign: 'middle' }));
}

// 8 Plan --------------------------------------------------------------------------------------
{
  const s = content('Implementation plan', 'Scan to hold to release working by hour 18 of 36', 'All finale code and designs start from an empty repository at the event, as the rules ask. The prototype shows that the idea works; it is not a head start.',
    'Four lanes, one team member leading each. If build time runs short, live alerts drop first and the outside witness second; the hour-18 loop is the demo.');
  const lx = M + 2.05, tw = W - 2.05, H = (h) => lx + tw * h / 36, top = 2.18, rh = 0.62;
  [0, 8, 18, 28, 36].forEach((h, i) => { T(s, h === 0 ? 'Hour 0' : String(h), { x: H(h) - (i === 4 ? 0.8 : i === 0 ? 0 : 0.4), y: 1.78, w: 0.8, h: 0.28, fontSize: 14, bold: true, color: MUTE, align: i === 4 ? 'right' : i === 0 ? 'left' : 'center', valign: 'middle' }); });
  const L = [['Reading and rules', 'Dated rules', 'Reader marks the page', 'Test on unseen deeds'], ['Data and desk', 'Database, audit log', 'Two-officer release', 'Try to break access'], ['Seals and witness', 'Page seals and log', 'Outside witness', 'Try an insider swap'], ['Screens and story', 'Design, sample cases', 'Alert, objection, desk', 'Phone pass, script']];
  const seg = [[0, 8, COBALT], [8, 18, C.accent1], [18, 28, MUTE]];
  L.forEach((r, i) => { const y = top + i * (rh + 0.1); T(s, r[0], { x: M, y, w: 1.95, h: rh, fontSize: 15, bold: true, valign: 'middle' });
    seg.forEach(([a, b, c], j) => s.addText(r[j + 1], { shape: pres.ShapeType.roundRect, rectRadius: 0.05, x: H(a) + 0.03, y, w: H(b) - H(a) - 0.06, h: rh, fill: { color: j === 0 ? TINT : c }, line: { type: 'none' }, color: j === 0 ? INK : WHITE, fontSize: 14, align: 'center', valign: 'middle', margin: [0, 4, 0, 4], objectName: `Plan ${r[0]} ${j + 1}` })); });
  const gh = 4 * rh + 0.3;
  s.addText([{ text: 'Freeze', options: { bold: true, fontSize: 16, breakLine: true } }, { text: 'Fix, rehearse, record a backup demo', options: { fontSize: 14 } }], { shape: pres.ShapeType.roundRect, rectRadius: 0.05, x: H(28) + 0.03, y: top, w: H(36) - H(28) - 0.03, h: gh, fill: { color: INK }, line: { type: 'none' }, color: WHITE, align: 'center', valign: 'middle', margin: 6, objectName: 'Freeze block' });
  [[8, 'Typed deed held by rules'], [18, 'Full loop works: our demo'], [28, 'No new features']].forEach(([h, t]) => { const y = top + gh + 0.12; s.addShape(pres.ShapeType.diamond, { x: H(h) - 0.1, y, w: 0.2, h: 0.2, fill: { color: RED }, line: { type: 'none' }, objectName: `Milestone ${h}` }); T(s, t, { x: H(h) + 0.18, y: y - 0.05, w: h === 28 ? 2 : 2.6, h: 0.3, fontSize: 14, bold: true, color: RED, valign: 'middle' }); });
  const cw = (W - 0.6) / 3;
  [['Page cannot be read?', 'An officer types the fields. Rules and seals still work.'], ['Real deed looks wrong?', 'Only strong findings can hold it, and two officers can clear it.'], ['Running late?', 'We drop live alerts, then the outside witness. The core loop stays.']].forEach(([h, t], i) => { const x = M + i * (cw + 0.3); box(s, x, 5.5, cw, 1.2, TINT); T(s, [{ text: h, options: { bold: true, fontSize: 17, color: COBALT, breakLine: true } }, { text: t, options: { fontSize: 15 } }], { x: x + 0.2, y: 5.5, w: cw - 0.35, h: 1.2, valign: 'middle' }); });
}

// 9 Team --------------------------------------------------------------------------------------
{
  const s = content('Team', 'Two hackathon wins, and Selo is already live', 'Links and repository count checked on 24 Dec 2026. Results are as stated by Mahak. Selo commits are for this Round 1 prototype; finale code starts fresh.',
    'Mahak and Roshini built Guidewise, HomeWard, ClaimBack and Hotscan. Mahak led Guidewise and wrote its backend and AI; Roshini did its frontend and design. Selo is the entry of all four team members.');
  const lw = 7.2, gap = 0.3, cw = (lw - gap) / 2, ph = cw / 2.2;
  [['a_guidewise.png', 'CodeNova India 2026', 'Guidewise', 'https://guidewise-kohl.vercel.app/', ' finds risky claims in adverts and cites the rule.', 'Guidewise flags a guaranteed exam result in a sample advert'],
    ['a_homeward.png', 'Operation Ward Zero', 'HomeWard', 'https://homeward-itmp.onrender.com/', ' watches patients at home and calls for help early.', 'HomeWard alerts carers that a sample patient has lost oxygen supply']].forEach(([pic, event, name, url, does, alt], i) => {
    const x = M + i * (cw + gap);
    img(s, pic, x, 1.74, cw, ph, alt);
    s.addShape(pres.ShapeType.rect, { x, y: 1.74, w: cw, h: ph, fill: { type: 'none' }, line: { color: LINE, width: 1 }, objectName: `${name} frame` });
    T(s, [{ text: '1st place', options: { bold: true, fontSize: 28, color: COBALT, breakLine: true } }, { text: event, options: { bold: true, fontSize: 16, breakLine: true } }, { text: name, options: { fontSize: 15, color: COBALT, hyperlink: { url } } }, { text: does, options: { fontSize: 15, breakLine: true } }, { text: 'By Mahak and Roshini', options: { fontSize: 14, color: MUTE } }], { x, y: 1.74 + ph + 0.12, w: cw, h: 1.7 });
  });
  [['ClaimBack', 'https://claimback-eight.vercel.app/', 'Checks insurance rejection letters against the rules and drafts the appeal.'], ['Hotscan', 'https://www.hotscan.in/', 'Prices a toy car in India from one photo.']].forEach(([a, url, b], i) => { const x = M + i * (cw + gap); box(s, x, 5.36, cw, 1.34, TINT); T(s, [{ text: 'Also live: ', options: { bold: true, fontSize: 16 } }, { text: a, options: { bold: true, fontSize: 16, color: COBALT, hyperlink: { url }, breakLine: true } }, { text: b, options: { fontSize: 14 } }], { x: x + 0.18, y: 5.36, w: cw - 0.3, h: 1.34, valign: 'middle' }); });
  const x = M + lw + 0.45, w = 13.333 - M - x;
  const r = [['2nd', 'PARALLAX 2026', 'Software track, 143 teams'], ['Top 10', 'Into The Void 2.0', 'Of 40 security finalists'], ['32', 'public repositories', 'github.com/mahak867', 'https://github.com/mahak867'], ['100+', 'commits on Selo', 'Since 12 December']];
  r.forEach(([k, a, b, url], i) => { const y = 1.74 + i * 0.86; T(s, k, { x, y, w: 1.55, h: 0.7, fontSize: 30, bold: true, color: COBALT, valign: 'middle' });
    T(s, [{ text: a, options: { bold: true, fontSize: 16, breakLine: true } }, { text: b, options: { fontSize: 14, ...(url ? { color: COBALT, hyperlink: { url } } : {}) } }], { x: x + 1.6, y, w: w - 1.6, h: 0.7, valign: 'middle' }); });
  box(s, x, 5.36, w, 1.34, INK);
  T(s, [{ text: 'Zero Trust Issues', options: { bold: true, fontSize: 17, color: WHITE, breakLine: true } }, { text: 'Mahak Fahad Koradan (lead), Roshini Ramkrishnan, Annika Meril, Kanish Karthikeyan', options: { fontSize: 14, color: WHITE, breakLine: true } }, { text: 'Chennai Institute of Technology', options: { fontSize: 14, color: LINE } }], { x: x + 0.2, y: 5.36, w: w - 0.35, h: 1.34, valign: 'middle' });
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
