// Builds the Round 1 deck.
// npm install --no-save pptxgenjs@4 && node tools/deck/build.js  ->  tools/deck/Selo_Round1_ZeroTrustIssues.pptx
// assets/ holds screens from the live prototype, taken 23 Dec 2026, and Lucide icons (ISC licence).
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

// 1 Cover -------------------------------------------------------------------------------------
{
  pres.addSection({ title: 'Cover' });
  const s = pres.addSlide({ masterName: 'COVER', sectionTitle: 'Cover' });
  s.addText('Selo', { placeholder: 'title' });
  s.addText("A guard for Goa's land records", { placeholder: 'sub' });
  T(s, 'Selo reads an old Portuguese-era deed, finds what does not fit its date, and holds the land transfer until two officers agree.', { x: M, y: 3.05, w: 4.95, h: 1.3, fontSize: 20, color: WHITE });
  T(s, [{ text: 'Zero Trust Issues', options: { bold: true, fontSize: 18, color: WHITE, breakLine: true } },
    { text: 'Mahak Fahad Koradan (lead), Annika Meril,', options: { fontSize: 14, color: LINE, breakLine: true } },
    { text: 'Roshini Ramkrishnan, Kanish Karthikeyan', options: { fontSize: 14, color: LINE, breakLine: true } },
    { text: 'Chennai Institute of Technology', options: { fontSize: 14, color: LINE, breakLine: true } },
    { text: "Round 1 concept for Goa Buildathon '27", options: { fontSize: 14, color: LINE } }], { x: M, y: 5.35, w: 5.2, h: 1.4 });
  const px = 6.35, pw = 6.38, ph = pw * 882 / 1279;
  img(s, 'a_deed_page.png', px, 0.72, pw, ph, 'Synthetic Portuguese deed read by the Selo prototype, with the words that do not fit boxed', { shadow: { type: 'outer', color: '000000', opacity: 0.4, blur: 14, offset: 4, angle: 90 } });
  const f = [['1', RED, 'The archive index lists a different deed on this page'], ['2', AMBER, "The seller's death is on record eight years earlier"], ['3', AMBER, 'Priced in rupias after Goa had moved to escudos']];
  f.forEach(([k, c, t], i) => { const y = 5.35 + i * 0.44; chip(s, k, px, y, 0.32, c, { fs: 13, h: 0.32 }); T(s, t, { x: px + 0.46, y, w: 5.9, h: 0.32, fontSize: 15, color: WHITE, valign: 'middle' }); });
  T(s, 'Real output of our concept prototype. The deed and every person in it are fictional.', { x: px, y: 6.72, w: pw, h: 0.28, fontSize: 11, color: LINE, valign: 'middle' });
  s.addNotes("Selo is Portuguese for seal. The picture is the prototype's own reading of a synthetic worn deed; the boxes and numbers are its findings.");
}

// 2 Problem -----------------------------------------------------------------------------------
{
  const s = content('Problem statement', 'Police say forged old deeds took land in Goa', [
    { text: 'Sources: ' }, { text: 'ThePrint, 29 Dec 2025', options: { hyperlink: { url: 'https://theprint.in/the-fineprint/rs-1500-crore-counting-how-ancestral-lands-were-grabbed-in-goa-one-fake-heir-at-a-time/2809717' } } },
    { text: ', reporting ED and SIT case records; ' }, { text: 'The Goan, 22 Dec 2024', options: { hyperlink: { url: 'https://www.thegoan.net/goa-news/land-grabbing-probe-report-pointed-to-a-criminal-nexus/123619.html' } } }, { text: '. These are allegations, not court findings.' }],
    'Figures are as reported by ThePrint on 29 Dec 2025 from the Enforcement Directorate and the Special Investigation Team. They are allegations and may have moved since.');
  const st = [['179', 'plots whose Portuguese-era papers an accused allegedly admitted tampering with'], ['Rs 1,500 crore+', 'of property attached by the Enforcement Directorate (ED)'], ['51 FIRs', 'by the police Special Investigation Team, with 100+ people charged']];
  const cw = (W - 0.6) / 3;
  st.forEach(([a, b], i) => { const x = M + i * (cw + 0.3); T(s, a, { x, y: 1.78, w: cw, h: 0.75, fontSize: 40, bold: true, color: i === 1 ? RED : COBALT, valign: 'middle' }); T(s, b, { x, y: 2.55, w: cw - 0.2, h: 0.6, fontSize: 15, color: INK }); });
  T(s, 'How the grab reportedly works, and the trace each step leaves', { x: M, y: 3.42, w: W, h: 0.35, fontSize: 18, bold: true });
  const st2 = [['Forge', 'An old deed is made up in Portuguese.', 'Its words may not fit its date.'], ['Plant', 'The sheet is slipped into the archive book.', 'The page no longer matches the index.'], ['Mutate', "The land record moves to the forger's name.", 'An owner abroad may never see the notice.'], ['Resell', 'A new buyer trusts the clean record.', 'The family finds out last.']];
  const bw = (W - 0.9) / 4;
  st2.forEach(([a, b, c], i) => { const x = M + i * (bw + 0.3);
    box(s, x, 3.92, bw, 1.72, TINT);
    chip(s, String(i + 1), x + 0.18, 4.08, 0.32, COBALT, { fs: 13, h: 0.32 });
    T(s, a, { x: x + 0.6, y: 4.08, w: bw - 0.7, h: 0.32, fontSize: 17, bold: true, valign: 'middle' });
    T(s, b, { x: x + 0.18, y: 4.5, w: bw - 0.32, h: 0.5, fontSize: 14 });
    T(s, c, { x: x + 0.18, y: 5.05, w: bw - 0.32, h: 0.5, fontSize: 14, bold: true, color: RED });
    if (i < 3) arrow(s, x + bw + 0.04, 4.78, x + bw + 0.27, 4.78, { color: COBALT }); });
  s.addText([{ text: 'One reported case: ', options: { bold: true } }, { text: "a Dubai owner's mother died in 1988. Her plot was allegedly transferred by a 1996 sale deed." }], { shape: pres.ShapeType.roundRect, rectRadius: 0.08, x: M, y: 5.92, w: W, h: 0.68, fill: { color: INK }, line: { type: 'none' }, color: WHITE, fontSize: 17, margin: [14, 14, 4, 4], valign: 'middle', objectName: 'Case callout' });
}

// 3 Solution ----------------------------------------------------------------------------------
{
  const s = content('Proposed solution', 'Selo checks the deed before the land record changes', 'Screens are from our concept prototype with fictional people and records. The alert is drafted on screen today; sending it is planned for the finale.',
    'Selo flags, holds and explains. People decide title. The four steps map one to one onto the four gaps on the problem slide.');
  const cw = (W - 0.9) / 4, iy = 3.98, ih = (cw - 0.3) / 1.6;
  const c = [['LuBell', 'Watch', 'A transfer notice on a watched plot alerts the owner, wherever they live, with the hearing date.', 'a_alert.png', 'Alert drafted for a fictional owner abroad'],
    ['LuScanSearch', 'Check', 'Selo reads the deed and marks each word that does not fit its date, with the source.', 'a_check.png', 'Deed with mismatched words boxed'],
    ['LuHand', 'Hold', 'The officer holds the file in one click. Releasing it takes a second, different officer.', 'a_desk.png', 'Officer desk refusing a release by the same officer'],
    ['LuStamp', 'Seal', 'Every archive page gets a fingerprint. If a page is swapped later, the seal no longer matches.', null, '']];
  c.forEach(([ic, h, t, im, alt], i) => { const x = M + i * (cw + 0.3);
    box(s, x, 1.82, cw, 4.12, WHITE, { line: LINE, shadow: true });
    icon(s, ic, x + 0.18, 2.0, 0.5, COBALT, h);
    T(s, h, { x: x + 0.82, y: 2.0, w: cw - 1, h: 0.5, fontSize: 22, bold: true, valign: 'middle' });
    T(s, t, { x: x + 0.18, y: 2.66, w: cw - 0.34, h: 1.22, fontSize: 14.5 });
    if (im) img(s, im, x + 0.15, iy, cw - 0.3, ih, alt);
    else {
      box(s, x + 0.15, iy, cw - 0.3, ih, TINT);
      T(s, [{ text: 'Book 77, page 33', options: { bold: true, fontSize: 13, breakLine: true } }, { text: 'Sealed 2019', options: { fontSize: 12, color: GREEN, bold: true } }, { text: '  6203412681ec', options: { fontSize: 11, fontFace: 'Courier New', breakLine: true } }, { text: 'Page now  ', options: { fontSize: 12, color: RED, bold: true } }, { text: '  d5ea0c095133', options: { fontSize: 11, fontFace: 'Courier New' } }], { x: x + 0.28, y: iy + 0.14, w: cw - 0.5, h: 0.85, paraSpaceAfter: 3 });
      chip(s, 'Changed after sealing', x + 0.28, iy + 1.1, 1.9, RED, { fs: 12 });
    } });
  s.addText([{ text: 'Selo flags, holds and explains. People decide title. ', options: { bold: true } }, { text: 'A finding means "does not fit its date", never "forged".' }], { shape: pres.ShapeType.roundRect, rectRadius: 0.08, x: M, y: 6.18, w: W, h: 0.58, fill: { color: INK }, line: { type: 'none' }, color: WHITE, fontSize: 16, margin: [14, 14, 4, 4], valign: 'middle', objectName: 'Principle' });
}

// 4 Working proof -----------------------------------------------------------------------------
{
  const s = content('Working prototype', 'It already reads a worn deed and explains the hold', 'Live test on 23 Dec 2026: about 15 seconds, all seven fields read. The deed, index, death record and seals are synthetic. Escudo and city name: Wikipedia; RBI confirms the escudo year.',
    'Open https://selo-chi.vercel.app/?tour=1 for the guided demo. We quote no accuracy figure. A first text-only trial on unseen synthetic deeds shows the rules and reader still miss many errors, and a full measurement is part of the finale plan.');
  const pw = 6.3, ph = pw * 889 / 1351;
  img(s, 'a_deed.png', M, 1.8, pw, ph, 'Synthetic worn deed with five numbered findings marked by the prototype');
  T(s, [{ text: 'What it could not read, it says. ', options: { bold: true } }, { text: 'Here Selo listed one more possible problem as "too faint to rely on" and did not count it.' }], { x: M + 0.32, y: 6.08, w: pw - 0.32, h: 0.6, fontSize: 14.5 });
  const x = 7.3, w = 13.333 - M - x;
  chip(s, 'HOLD', x, 1.82, 0.95, RED, { fs: 14, h: 0.36 });
  T(s, 'five findings, two strong enough to hold', { x: x + 1.1, y: 1.82, w: w - 1.1, h: 0.36, fontSize: 16, bold: true, valign: 'middle' });
  const f = [['1', RED, 'Wrong deed on this page', 'The archive index lists a lease between other people here.'], ['2', RED, 'Page changed after sealing', 'It matches only a 2024 seal; the book was sealed in 2019.'], ['3', AMBER, 'Seller already dead', 'A death in that name is recorded in 1952. The deed is from 1960.'], ['4', AMBER, 'Wrong currency', 'Portuguese India counted in escudos from 1 January 1959.'], ['5', AMBER, 'Wrong city name', 'In Portuguese the city was Pangim, not Panaji.']];
  f.forEach(([k, c, h, t], i) => { const y = 2.36 + i * 0.56; chip(s, k, x, y + 0.04, 0.34, c, { fs: 13, h: 0.34 }); T(s, [{ text: h, options: { bold: true, fontSize: 15, breakLine: true } }, { text: t, options: { fontSize: 13 } }], { x: x + 0.48, y, w: w - 0.48, h: 0.52 }); });
  box(s, x, 5.3, w, 1.4, TINT);
  img(s, 'a_qr.png', x + 0.12, 5.42, 1.16, 1.16, 'QR code to the guided demo');
  T(s, [{ text: 'Try it: the guided demo', options: { bold: true, fontSize: 16, breakLine: true } }, { text: 'selo-chi.vercel.app/?tour=1', options: { fontSize: 15, color: COBALT, hyperlink: { url: 'https://selo-chi.vercel.app/?tour=1' }, breakLine: true } }, { text: 'Typed pages only; handwriting is not supported.', options: { fontSize: 13, color: MUTE } }], { x: x + 1.45, y: 5.42, w: w - 1.55, h: 1.16, valign: 'middle' });
}

// 5 Innovation --------------------------------------------------------------------------------
{
  const s = content('Innovation', 'Others check the file. Selo checks its history', [{ text: 'Compared on 23 Dec 2026 from public pages: ' }, { text: "Goa DSLR's alert service", options: { hyperlink: { url: 'https://dslr.goa.gov.in/PublicNotice_Form10_subscription.aspx' } } }, { text: ' and the READMEs and code of 8 public student and open-source projects. "None found" means only that.' }],
    'Projects read: SecureLand-Maharashtra, NIRVIVAAD, BhoomiProof-AI, BhuSatya, KhataGuard AI, PropertyCheck, dolil-check, mutationguard. Merkle logs are known technology (RFC 9162) and dolil-check already uses one; our part is what gets sealed and who outside keeps the record.');
  const hd = (t, o = {}) => ({ text: t, options: { bold: true, fontSize: 15, color: o.c || INK, fill: { color: o.f || WHITE }, align: o.a || 'left', valign: 'middle', border: [{ type: 'none' }, { type: 'none' }, { type: 'solid', pt: 1.5, color: INK }, { type: 'none' }] } });
  const rows = [['Owner is told a transfer was filed', 'Yes, by email or SMS', 'Some', 'Yes, with reasons and a drafted objection'],
    ['Reads the deed from a picture', 'Not its job', 'Yes, modern documents', 'Yes, typed Portuguese'],
    ['Tests the words against the law, money and names of that year', 'Not its job', 'None found', 'Yes, each rule with its source'],
    ['Shows a page was swapped, even if an insider re-signs', 'Not its job', 'Hashes kept by the same operator', 'Yes; the outside witness is finale work'],
    ['One officer cannot release a hold alone', 'Not its job', 'None found', 'Yes, a second officer must approve']];
  const bd = [{ type: 'none' }, { type: 'none' }, { type: 'solid', pt: 0.75, color: LINE }, { type: 'none' }];
  const cell = (t, o = {}) => ({ text: t, options: { fontSize: 14.5, color: o.c || INK, bold: !!o.b, fill: { color: o.f || WHITE }, valign: 'middle', border: bd } });
  s.addTable([[hd(''), hd("Goa's own alerts"), hd('AI land-record tools'), hd('Selo', { c: WHITE, f: COBALT })],
    ...rows.map((r) => [cell(r[0], { b: true }), cell(r[1], { c: MUTE }), cell(r[2], { c: MUTE }), cell(r[3], { b: true, f: TINT })])],
    { x: M, y: 1.8, w: W, colW: [4.2, 2.35, 2.55, 3.033], rowH: [0.42, 0.56, 0.5, 0.62, 0.62, 0.56], margin: [0.04, 0.1, 0.04, 0.1], objectName: 'Comparison table' });
  const cw = (W - 0.6) / 3;
  [['Period forensics', "We found no other tool that tests Portuguese-era deeds this way."], ['Rules decide, AI only reads', 'Every finding shows its source and its known exceptions.'], ['Trust kept outside', 'Old seals kept by others expose a swap, even by the key holder.']].forEach(([h, t], i) => { const x = M + i * (cw + 0.3);
    box(s, x, 5.6, cw, 1.08, TINT); T(s, [{ text: h, options: { bold: true, fontSize: 17, color: COBALT, breakLine: true } }, { text: t, options: { fontSize: 14 } }], { x: x + 0.2, y: 5.6, w: cw - 0.35, h: 1.08, valign: 'middle' }); });
}

// 6 Users and impact --------------------------------------------------------------------------
{
  const s = content('Target users and impact', 'Built for families abroad and the officers who sign', 'The pilot and its targets are our proposal, not results. No government office has agreed to it, and Selo is not used by the Government of Goa.',
    'The four targets are our own proposals, not results. Weeks 1 and 2 record the current figures so that the review compares like with like.');
  const u = [['LuPlane', 'Families who live away', 'Hear about a transfer in time to object, with the objection already drafted.'], ['LuLandmark', 'Mamlatdar offices', 'See risky files first, with reasons to check. No one officer can release a hold.'], ['LuArchive', 'State archives', 'Can show what a page looked like on the day it was sealed.'], ['LuScale', 'Buyers, banks and lawyers', 'Learn that a title rests on a held deed before money moves.']];
  u.forEach(([ic, h, t], i) => { const y = 1.86 + i * 1.2; icon(s, ic, M, y, 0.62, COBALT, h); T(s, [{ text: h, options: { bold: true, fontSize: 18, breakLine: true } }, { text: t, options: { fontSize: 15 } }], { x: M + 0.85, y: y - 0.04, w: 4.75, h: 0.95 }); });
  const x = 6.75, w = 13.333 - M - x;
  box(s, x, 1.82, w, 4.86, INK);
  T(s, 'How we would prove it: one taluka, 90 days', { x: x + 0.3, y: 2.0, w: w - 0.6, h: 0.4, fontSize: 20, bold: true, color: WHITE, valign: 'middle' });
  const ph = [['Weeks 1-2', 'Set up'], ['3-6', 'Watch notices'], ['7-10', 'Desk alongside staff'], ['11-13', 'Review']], ws = [2, 4, 4, 3], tw = w - 0.6; let cx = x + 0.3;
  ph.forEach(([a, b], i) => { const pw = tw * ws[i] / 13; s.addText([{ text: a, options: { bold: true, fontSize: 12, breakLine: true } }, { text: b, options: { fontSize: 11.5 } }], { shape: pres.ShapeType.rect, x: cx, y: 2.58, w: pw - 0.05, h: 0.66, fill: { color: i % 2 ? COBALT : C.accent5 }, line: { type: 'none' }, color: WHITE, align: 'center', valign: 'middle', margin: 0, objectName: `Pilot phase ${i + 1}` }); cx += pw; });
  T(s, 'Targets we would hold ourselves to', { x: x + 0.3, y: 3.5, w: w - 0.6, h: 0.32, fontSize: 16, bold: true, color: LINE });
  const m = [['Reach', '9 in 10 owners told before the hearing'], ['Speed', 'alert within 24 hours of the notice'], ['False holds', 'under 1 in 20 held files found genuine'], ['Officer time', 'under 5 minutes to review a flagged file']];
  m.forEach(([a, b], i) => { const y = 3.92 + i * 0.44; T(s, a, { x: x + 0.3, y, w: 1.45, h: 0.36, fontSize: 15, bold: true, color: WHITE, valign: 'middle' }); T(s, b, { x: x + 1.8, y, w: w - 2.05, h: 0.36, fontSize: 15, color: WHITE, valign: 'middle' }); });
  T(s, [{ text: 'Then: ', options: { bold: true } }, { text: 'other talukas, then Daman and Diu, also under Portugal until 1961. New places need new rules, not a new system.' }], { x: x + 0.3, y: 5.78, w: w - 0.6, h: 0.75, fontSize: 14, color: LINE });
}

// 7 Tech --------------------------------------------------------------------------------------
{
  const s = content('Tech stack', 'Fixed rules give the verdict. AI only reads the page', 'Prototype open-source parts: Tesseract.js 7 (Apache-2.0), Portuguese language data (MIT), sharp (Apache-2.0). Log design follows RFC 9162.',
    'In the prototype, seals are signed with a published test key and the case state lives in the browser. The finale build replaces both.');
  chip(s, 'Works in the prototype', M, 1.76, 2.1, GREEN, { fs: 12 }); chip(s, 'Planned for the finale', M + 2.25, 1.76, 2.1, WHITE, { fs: 12, color: RED, line: RED });
  const node = (x, y, w, h, a, b, live) => { box(s, x, y, w, h, WHITE, { line: live ? GREEN : RED, lw: 1.75, dash: live ? undefined : 'dash' }); T(s, [{ text: a, options: { bold: true, fontSize: 15, breakLine: true } }, { text: b, options: { fontSize: 12.5 } }], { x: x + 0.12, y, w: w - 0.24, h, valign: 'middle' }); };
  const nw = 2.13, g = 0.37, y1 = 2.3, h1 = 1.12, X = (i) => M + i * (nw + g);
  node(X(0), y1, nw, h1, 'Deed picture', 'Photo or scan, typed Portuguese', true);
  node(X(1), y1, nw, h1, 'Reader', 'Tesseract.js reads four ways and votes per field', true);
  node(X(2), y1, nw, h1, 'Rules engine', 'Same input, same verdict; each rule has a source', true);
  node(X(3), y1, nw, h1, 'Officer desk', 'Hold in one click, two officers to release', true);
  node(X(4), y1, nw, h1, 'Owner', 'Alert and drafted objection, preview only', true);
  for (let i = 0; i < 4; i++) arrow(s, X(i) + nw + 0.04, y1 + h1 / 2, X(i + 1) - 0.04, y1 + h1 / 2, { color: COBALT });
  const y2 = 3.98, h2 = 1.0;
  node(X(1), y2, nw, h2, 'Ed25519 seals', 'Real signing key replaces the test key', false);
  node(X(2), y2, nw, h2, 'Seal log', 'SHA-256 Merkle log of archive pages', true);
  node(X(3), y2, nw, h2, 'Postgres', 'Cases, roles and audit trail, enforced in the database', false);
  node(X(4), y2, nw, h2, 'Real alerts', 'Email first; WhatsApp and SMS later', false);
  node(X(0), y2, nw, h2, 'Outside witness', 'Another account keeps old seals, raises the alarm', false);
  arrow(s, X(2) + nw / 2, y2 - 0.04, X(2) + nw / 2, y1 + h1 + 0.04, { color: COBALT });
  arrow(s, X(3) + nw / 2, y1 + h1 + 0.04, X(3) + nw / 2, y2 - 0.04, { color: MUTE, dash: 'dash' });
  arrow(s, X(4) + nw / 2, y2 - 0.04, X(4) + nw / 2, y1 + h1 + 0.04, { color: MUTE, dash: 'dash' });
  arrow(s, X(2) - 0.04, y2 + h2 / 2, X(1) + nw + 0.04, y2 + h2 / 2, { color: MUTE, dash: 'dash' });
  arrow(s, X(1) - 0.04, y2 + h2 / 2, X(0) + nw + 0.04, y2 + h2 / 2, { color: MUTE, dash: 'dash' });
  const st = [['Front end', 'HTML, CSS, JavaScript'], ['API', 'Node.js on Vercel'], ['Reading', 'Tesseract.js, sharp'], ['Data', 'Neon Postgres'], ['Proof', 'SHA-256, Ed25519']];
  box(s, M, 5.42, W, 1.22, TINT);
  st.forEach(([a, b], i) => T(s, [{ text: a, options: { bold: true, fontSize: 14, color: COBALT, breakLine: true } }, { text: b, options: { fontSize: 14 } }], { x: X(i) + 0.15, y: 5.42, w: nw - 0.1, h: 1.22, valign: 'middle' }));
}

// 8 Plan --------------------------------------------------------------------------------------
{
  const s = content('Implementation plan', 'Scan to hold to release working by hour 18 of 36', 'All finale code and designs start from an empty repository at the event, as the rules ask. The prototype is our proof of concept, not a head start.',
    'Four lanes, one per team member. If build time runs short, live alerts drop first and the outside witness second; the hour-18 loop is the demo.');
  const lx = M + 2.05, tw = W - 2.05, H = (h) => lx + tw * h / 36, top = 2.18, rh = 0.62;
  [0, 8, 18, 28, 36].forEach((h, i) => { T(s, h === 0 ? 'Hour 0' : String(h), { x: H(h) - (i === 4 ? 0.8 : i === 0 ? 0 : 0.4), y: 1.78, w: 0.8, h: 0.28, fontSize: 13, bold: true, color: MUTE, align: i === 4 ? 'right' : i === 0 ? 'left' : 'center', valign: 'middle' }); });
  const L = [['Reading and rules', 'Dated rules with sources', 'Reader, boxes on the page', 'Accuracy on unseen deeds'], ['Data and desk', 'Postgres, API, audit log', 'Two-officer hold and release', 'Attack our own access rules'], ['Seals and witness', 'Page seals, Merkle log', 'Signed seals, outside witness', 'Insider rewrite test'], ['Screens and story', 'Design, sample cases', 'Alert, objection, desk', 'Phone pass, demo script']];
  const seg = [[0, 8, COBALT], [8, 18, C.accent1], [18, 28, MUTE]];
  L.forEach((r, i) => { const y = top + i * (rh + 0.1); T(s, r[0], { x: M, y, w: 1.95, h: rh, fontSize: 15, bold: true, valign: 'middle' });
    seg.forEach(([a, b, c], j) => s.addText(r[j + 1], { shape: pres.ShapeType.roundRect, rectRadius: 0.05, x: H(a) + 0.03, y, w: H(b) - H(a) - 0.06, h: rh, fill: { color: j === 0 ? TINT : c }, line: { type: 'none' }, color: j === 0 ? INK : WHITE, fontSize: 13, align: 'center', valign: 'middle', margin: [0, 4, 0, 4], objectName: `Plan ${r[0]} ${j + 1}` })); });
  const gh = 4 * rh + 0.3;
  s.addText([{ text: 'Freeze', options: { bold: true, fontSize: 15, breakLine: true } }, { text: 'Fix, rehearse, record a backup demo', options: { fontSize: 13 } }], { shape: pres.ShapeType.roundRect, rectRadius: 0.05, x: H(28) + 0.03, y: top, w: H(36) - H(28) - 0.03, h: gh, fill: { color: INK }, line: { type: 'none' }, color: WHITE, align: 'center', valign: 'middle', margin: 6, objectName: 'Freeze block' });
  [[8, 'One deed held, end to end'], [18, 'Full loop works: our demo'], [28, 'No new features']].forEach(([h, t], i) => { const y = top + gh + 0.12; s.addShape(pres.ShapeType.diamond, { x: H(h) - 0.1, y, w: 0.2, h: 0.2, fill: { color: RED }, line: { type: 'none' }, objectName: `Milestone ${h}` }); T(s, t, { x: H(h) + (i === 2 ? 0.18 : 0.18), y: y - 0.05, w: i === 2 ? 2 : 2.75, h: 0.3, fontSize: 13, bold: true, color: RED, valign: 'middle' }); });
  const cw = (W - 0.9) / 4;
  [['Page cannot be read?', 'An officer types the fields. Rules and seals still work.'], ['Real deed looks wrong?', 'Only strong findings can hold it, and two officers can clear it.'], ['No state data feed?', 'The demo runs on labelled samples. A pilot needs the office to share notices.'], ['Running late?', 'We drop live alerts, then the outside witness. The core loop stays.']].forEach(([h, t], i) => { const x = M + i * (cw + 0.3); box(s, x, 5.45, cw, 1.27, TINT); T(s, [{ text: h, options: { bold: true, fontSize: 16, color: COBALT, breakLine: true } }, { text: t, options: { fontSize: 14 } }], { x: x + 0.16, y: 5.45, w: cw - 0.24, h: 1.27, valign: 'middle' }); });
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
