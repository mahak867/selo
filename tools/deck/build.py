import qrcode
import os; os.chdir(os.path.dirname(os.path.abspath(__file__)))
from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR

BG = RGBColor(0xF6, 0xF8, 0xFB); INK = RGBColor(0x14, 0x21, 0x3D); COB = RGBColor(0x1F, 0x4F, 0xA3)
LAT = RGBColor(0xA6, 0x3D, 0x2A); MOSS = RGBColor(0x2F, 0x7D, 0x5B); AMB = RGBColor(0xC9, 0x8A, 0x1B)
MUTED = RGBColor(0x4A, 0x56, 0x70); WHITE = RGBColor(0xFF, 0xFF, 0xFF); LINE = RGBColor(0xD5, 0xDC, 0xE8)
PALE = RGBColor(0xE8, 0xEE, 0xF8)
HEAD = 'Cambria'; BODY = 'Calibri'
URL = 'https://selo-chi.vercel.app/?tour=1'
TOTAL = 9

prs = Presentation()
prs.slide_width = Inches(13.333); prs.slide_height = Inches(7.5)
BLANK = prs.slide_layouts[6]


def rect(s, x, y, w, h, fill=None, line=None, shape=MSO_SHAPE.RECTANGLE, lw=1):
    r = s.shapes.add_shape(shape, Inches(x), Inches(y), Inches(w), Inches(h))
    if fill is None: r.fill.background()
    else: r.fill.solid(); r.fill.fore_color.rgb = fill
    if line is None: r.line.fill.background()
    else: r.line.color.rgb = line; r.line.width = Pt(lw)
    r.shadow.inherit = False
    if shape == MSO_SHAPE.ROUNDED_RECTANGLE: r.adjustments[0] = 0.08
    return r


def text(s, x, y, w, h, runs, size=16, color=INK, font=BODY, bold=False, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP, spacing=1.1):
    tb = s.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame; tf.word_wrap = True
    tf.margin_left = tf.margin_right = Inches(0.04); tf.margin_top = tf.margin_bottom = Inches(0.02)
    tf.vertical_anchor = anchor
    paras = runs if isinstance(runs, list) else [runs]
    for i, p in enumerate(paras):
        para = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        para.alignment = align; para.line_spacing = spacing
        items = p if isinstance(p, tuple) and isinstance(p[0], tuple) else (p,)
        for it in items:
            if isinstance(it, str): it = (it, {})
            t, o = it
            r = para.add_run(); r.text = t
            f = r.font; f.name = o.get('font', font); f.size = Pt(o.get('size', size)); f.bold = o.get('bold', bold)
            f.italic = o.get('italic', False); f.color.rgb = o.get('color', color)
    return tb


def tile(s, x, y, size, color=COB):
    rect(s, x, y, size, size, fill=WHITE, line=color, lw=0.75)
    d = size * 0.62
    rect(s, x + (size - d) / 2, y + (size - d) / 2, d, d, fill=None, line=color, shape=MSO_SHAPE.DIAMOND, lw=1)
    c = size * 0.26
    rect(s, x + (size - c) / 2, y + (size - c) / 2, c, c, fill=color, shape=MSO_SHAPE.OVAL)
    q = size * 0.18
    for cx, cy in [(x, y), (x + size - q, y), (x, y + size - q), (x + size - q, y + size - q)]:
        rect(s, cx, cy, q, q, fill=PALE, shape=MSO_SHAPE.RECTANGLE)


def frame(s, n, title):
    s.background.fill.solid(); s.background.fill.fore_color.rgb = BG
    rect(s, 0, 0, 0.32, 7.5, fill=COB)
    for i in range(15):
        rect(s, 0.1, 0.18 + i * 0.5, 0.12, 0.12, fill=WHITE, shape=MSO_SHAPE.DIAMOND)
    text(s, 0.65, 0.3, 9, 0.3, 'SELO  ·  GOA BUILDATHON \'27  ·  TEAM ZERO TRUST ISSUES', size=10.5, color=COB, bold=True)
    text(s, 12.1, 0.3, 0.9, 0.3, str(n) + ' / ' + str(TOTAL), size=10.5, color=MUTED, align=PP_ALIGN.RIGHT)
    if title:
        text(s, 0.65, 0.62, 12.2, 0.95, title, size=30, font=HEAD, bold=True, color=INK)


def card(s, x, y, w, h, fill=WHITE, accent=None):
    r = rect(s, x, y, w, h, fill=fill, line=LINE, shape=MSO_SHAPE.ROUNDED_RECTANGLE, lw=0.75)
    if accent is not None:
        rect(s, x, y + 0.12, 0.07, h - 0.24, fill=accent)
    return r


# ---------- 1. Title ----------
s = prs.slides.add_slide(BLANK)
s.background.fill.solid(); s.background.fill.fore_color.rgb = BG
rect(s, 0, 0, 0.32, 7.5, fill=COB)
for i in range(15):
    rect(s, 0.1, 0.18 + i * 0.5, 0.12, 0.12, fill=WHITE, shape=MSO_SHAPE.DIAMOND)
for r in range(4):
    for c in range(4):
        tile(s, 8.75 + c * 1.02, 1.15 + r * 1.02, 1.02, COB if (r + c) % 2 == 0 else INK)
text(s, 0.85, 1.0, 7.5, 0.4, 'GOA BUILDATHON \'27  ·  IDEA SUBMISSION', size=13, color=COB, bold=True)
text(s, 0.85, 1.45, 7.5, 1.5, 'Selo', size=88, font=HEAD, bold=True, color=COB)
text(s, 0.85, 2.95, 7.6, 0.7, 'A guard for Goa\'s land records', size=30, font=HEAD, color=INK)
text(s, 0.85, 3.8, 7.3, 1.3, 'Selo watches land records for owners who can\'t, checks Portuguese-era deeds the way an expert would, and seals archive pages in a public log so a swapped page shows.', size=17, color=MUTED, spacing=1.15)
rect(s, 0.85, 5.25, 0.06, 1.15, fill=COB)
text(s, 1.05, 5.2, 7.4, 1.3, [
    (('Team Zero Trust Issues', {'bold': True, 'size': 17}),),
    'Chennai Institute of Technology, Chennai',
    'Mahak Fahad Koradan (lead)  ·  Annika Meril  ·  Roshini Ramkrishnan  ·  Kanish Karthikeyan'
], size=14, color=INK, spacing=1.2)
text(s, 8.75, 5.45, 4.1, 0.9, 'Concept prototype. The demo uses fictional people and synthetic records; village names are real.', size=11.5, color=MUTED)

# ---------- 2. Problem ----------
s = prs.slides.add_slide(BLANK)
frame(s, 2, 'Goa\'s land grabs ran on forged deeds and absent owners')
stats = [
    ('₹1,500 cr+', 'of property attached by the Enforcement Directorate in Goa land-grab cases', 'ThePrint, 29 Dec 2025'),
    ('51 FIRs', 'lodged by the Goa SIT, with more than 100 people charged and 15 charge sheets filed', 'ThePrint, 29 Dec 2025'),
    ('622 pages', 'in the Justice V.K. Jadhav Commission report, accepted by the Goa Cabinet in January 2024', 'The Goan, 22 Dec 2024'),
]
for i, (big, small, src) in enumerate(stats):
    x = 0.65 + i * 4.13
    card(s, x, 1.65, 3.93, 2.05)
    text(s, x + 0.25, 1.8, 3.5, 0.75, big, size=36, font=HEAD, bold=True, color=COB)
    text(s, x + 0.25, 2.58, 3.5, 0.8, small, size=13.5, color=INK, spacing=1.08)
    text(s, x + 0.25, 3.35, 3.5, 0.3, src, size=10.5, color=MUTED)
text(s, 0.65, 3.95, 6, 0.4, 'How it worked', size=17, font=HEAD, bold=True, color=INK)
bul = [
    'Forged Portuguese-era notarial deeds were slipped into the records of the Department of Archives, with the alleged help of officials (Jadhav Commission findings, as reported).',
    'Targets were properties "not looked after by the original owners": emigrants and owners living outside Goa (SIT findings, as reported).',
    'Ownership changed on Forms I and XIV; many owners found out years later, some only through RTI requests.',
]
text(s, 0.65, 4.4, 7.3, 2.4, [(('•  ', {'color': LAT, 'bold': True}), (b, {})) for b in bul], size=13.5, spacing=1.12)
card(s, 8.3, 4.05, 4.65, 2.55, fill=INK)
text(s, 8.6, 4.25, 4.1, 2.2, [
    (('The gap', {'bold': True, 'size': 17, 'color': WHITE, 'font': HEAD}),),
    (('No one watches the mutation notice for the owner abroad. No one checks a 1960 deed against what was possible in 1960. No one can prove an archive page was not swapped.', {'color': WHITE}),)
], size=14, spacing=1.15)
text(s, 0.65, 6.95, 12.3, 0.4, 'Sources: ThePrint, "Rs 1,500 crore & counting: How ancestral lands were grabbed in Goa", 29 Dec 2025. The Goan, "Land grabbing probe report pointed to a criminal nexus", 22 Dec 2024.', size=9.5, color=MUTED)

# ---------- 3. Solution ----------
s = prs.slides.add_slide(BLANK)
frame(s, 3, 'Selo: three agents and a seal ledger')
steps = [
    ('Watch', 'Reads public mutation notices (Form XIII), matches them to an owner\'s watchlist by ULPIN, and messages the owner with the hearing date.'),
    ('Verify', 'Reads the Portuguese deed and its certified translation and runs period checks. Every finding points to the exact words.'),
    ('Desk', 'Gives the Mamlatdar\'s office a queue sorted by risk: Hold, Review or Proceed. Holding is one click; release needs two officers.'),
    ('Objection', 'Drafts the owner\'s objection to the Mamlatdar with every finding and its evidence, ready to sign and file.'),
]
for i, (t, d) in enumerate(steps):
    x = 0.65 + i * 3.12
    card(s, x, 1.75, 2.85, 3.05)
    rect(s, x + 0.25, 1.98, 0.5, 0.5, fill=COB, shape=MSO_SHAPE.OVAL)
    text(s, x + 0.25, 1.98, 0.5, 0.5, str(i + 1), size=16, bold=True, color=WHITE, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    text(s, x + 0.25, 2.62, 2.4, 0.5, t, size=21, font=HEAD, bold=True, color=INK)
    text(s, x + 0.25, 3.15, 2.45, 1.6, d, size=13, color=MUTED, spacing=1.1)
    if i < 3:
        a = rect(s, x + 2.88, 3.1, 0.22, 0.32, fill=COB, shape=MSO_SHAPE.RIGHT_ARROW)
card(s, 0.65, 5.0, 12.2, 1.05, fill=PALE)
text(s, 0.95, 5.1, 11.7, 0.9, [
    (('Seal ledger  ', {'bold': True, 'font': HEAD, 'size': 18, 'color': COB}), ('Every scanned archive page gets a fingerprint in an append-only Merkle log with a signed tree head each day. Verify checks deeds against it, and anyone can audit it.', {})),
], size=14, anchor=MSO_ANCHOR.MIDDLE)
rect(s, 0.65, 6.3, 0.07, 0.5, fill=COB)
text(s, 0.85, 6.28, 12, 0.55, [(('Selo flags, holds and explains. People decide title. ', {'bold': True}), ('It is built to plug into the state\'s own notice feed; it never decides ownership.', {'color': MUTED}))], size=15, anchor=MSO_ANCHOR.MIDDLE)

# ---------- 4. Innovation ----------
s = prs.slides.add_slide(BLANK)
frame(s, 4, 'The alert is not new. The forensics, the hold and the proof are.')
card(s, 0.65, 1.7, 3.5, 5.0, fill=PALE)
text(s, 0.9, 1.9, 3.05, 4.6, [
    (('What exists', {'bold': True, 'font': HEAD, 'size': 19}),),
    (('Land record portals and alert services can tell an owner that a mutation was filed. That warns the owner. It does not catch the forgery, stop the mutation or prove the archive was tampered with.', {'color': MUTED}),),
    ' ',
    (('Alerts alone are common, so Selo competes on what comes after the alert.', {'color': INK, 'italic': True}),),
], size=14, spacing=1.15)
inn = [
    ('Deed forensics pinned to the words', 'Six checks: archive index, seal ledger, civil death records, currency, place names and land code forms. Example: rupias in a 1960 deed, though the escudo replaced the rupia on 1 Jan 1959.', LAT),
    ('A hold that one person cannot undo', 'Holding a risky mutation is one click. Releasing it needs a second officer, and every action is logged.', COB),
    ('Objection drafted with the evidence', 'The owner abroad gets a letter to the Mamlatdar citing each finding, ready to sign before the hearing.', COB),
    ('Tamper evidence anyone can check', 'Signed daily tree heads over archive page fingerprints. A swapped page, or a rewritten log, fails a public check.', COB),
]
for i, (t, d, col) in enumerate(inn):
    x = 4.4 + (i % 2) * 4.3; y = 1.7 + (i // 2) * 2.55
    card(s, x, y, 4.1, 2.35, accent=col)
    text(s, x + 0.3, y + 0.18, 3.65, 0.7, t, size=17, font=HEAD, bold=True, color=col if col == LAT else INK)
    text(s, x + 0.3, y + 0.9, 3.65, 1.4, d, size=13, color=MUTED, spacing=1.1)

# ---------- 5. Users and impact ----------
s = prs.slides.add_slide(BLANK)
frame(s, 5, 'For the owner who isn\'t there and the officer who decides')
users = [
    ('Absentee owners', 'Goans abroad and owners living outside Goa, the group the SIT says was targeted.'),
    ('Mamlatdar offices', 'Deputy Mamlatdars and Mamlatdars who hear objections and certify mutations.'),
    ('Archives and Archaeology', 'The custodian of Portuguese-era notarial books that were tampered with.'),
    ('Investigators and lawyers', 'SIT officers and advocates who need findings tied to evidence.'),
]
text(s, 0.65, 1.65, 6, 0.4, 'Who uses it', size=17, font=HEAD, bold=True)
for i, (t, d) in enumerate(users):
    x = 0.65 + (i % 2) * 3.15; y = 2.1 + (i // 2) * 2.05
    card(s, x, y, 3.0, 1.85)
    text(s, x + 0.22, y + 0.15, 2.6, 0.45, t, size=15.5, bold=True, color=COB)
    text(s, x + 0.22, y + 0.62, 2.6, 1.2, d, size=12.5, color=MUTED, spacing=1.08)
text(s, 7.2, 1.65, 6, 0.4, 'What changes', size=17, font=HEAD, bold=True)
imp = [
    ('Before the hearing, not years later', 'The owner learns of a mutation on their land while there is still time to object.'),
    ('Held at the desk, not turned into title', 'A forged deed stops at the officer with its findings attached.'),
    ('Provable, not arguable', 'A swapped archive page shows up against a seal anyone can verify.'),
]
for i, (t, d) in enumerate(imp):
    y = 2.1 + i * 1.12
    rect(s, 7.2, y + 0.08, 0.36, 0.36, fill=MOSS, shape=MSO_SHAPE.OVAL)
    text(s, 7.75, y, 5.1, 1.05, [((t, {'bold': True, 'color': INK}),), ((d, {'color': MUTED, 'size': 12.5}),)], size=14.5, spacing=1.08)
card(s, 7.2, 5.55, 5.65, 0.95, fill=INK)
text(s, 7.45, 5.6, 5.2, 0.85, [(('In the demo: ', {'bold': True, 'color': WHITE}), ('7 findings on the forged deed, none on the genuine deeds, and the rewrite of the log is rejected.', {'color': WHITE}))], size=13.5, anchor=MSO_ANCHOR.MIDDLE)

# ---------- 6. Tech stack ----------
s = prs.slides.add_slide(BLANK)
frame(s, 6, 'Tech stack')
cols = [
    ('Prototype, live now', MOSS, [
        ('Engine', 'Plain JavaScript, no dependencies, 24 automated tests'),
        ('Seal ledger', 'SHA-256 Merkle log in the RFC 6962 shape, inclusion and consistency proofs'),
        ('Interface', 'Hash-routed single page in plain DOM, works on phones'),
        ('Hosting', 'Vercel static site with a strict Content Security Policy'),
    ]),
    ('Production plan', COB, [
        ('Services', 'Python FastAPI for watch, verify and desk'),
        ('Data', 'PostgreSQL for watchlists, cases and the audit log'),
        ('Inputs', 'The state\'s mutation notice feed, ULPIN as the key, OCR plus certified translation for deeds'),
        ('Trust', 'Ed25519-signed tree heads in a hardware module, mirrored to independent witnesses'),
        ('Alerts', 'WhatsApp, SMS and email to the owner'),
    ]),
]
for ci, (title, col, rows) in enumerate(cols):
    x = 0.65 + ci * 6.2
    card(s, x, 1.65, 6.0, 5.0)
    rect(s, x, 1.65, 6.0, 0.6, fill=col, shape=MSO_SHAPE.ROUNDED_RECTANGLE).adjustments[0] = 0.25
    rect(s, x, 2.0, 6.0, 0.25, fill=col)
    text(s, x + 0.3, 1.7, 5.4, 0.5, title, size=17, bold=True, color=WHITE, font=HEAD, anchor=MSO_ANCHOR.MIDDLE)
    for ri, (k, v) in enumerate(rows):
        y = 2.5 + ri * (0.83 if ci == 1 else 1.0)
        text(s, x + 0.3, y, 1.5, 0.8, k, size=13.5, bold=True, color=col)
        text(s, x + 1.85, y, 3.95, 0.85, v, size=13.5, color=INK, spacing=1.05)
text(s, 0.65, 6.85, 12.2, 0.4, 'The prototype runs on synthetic records; a real deployment takes the official notice feed.', size=11.5, color=MUTED)

# ---------- 7. Implementation plan ----------
s = prs.slides.add_slide(BLANK)
frame(s, 7, 'Implementation plan')
phases = [
    ('Now', 'Prototype', 'Engine, checks, desk, seal ledger and objection drafting, with 32 tests, a live demo and a guided tour.', MOSS, 'Done'),
    ('Months 1-3', 'Watch pilot', 'One taluka. Owners register parcels by ULPIN; Selo reads the notice feed and sends alerts.', COB, 'Planned'),
    ('Months 3-6', 'Seal the archive', 'Fingerprint pages already digitised and publish a signed tree head every day.', COB, 'Planned'),
    ('Months 6-12', 'Desk and verify', 'Risk queue and two-officer release in Mamlatdar offices; forensic referrals for held deeds.', COB, 'Planned'),
]
rect(s, 0.9, 2.72, 11.8, 0.06, fill=LINE)
for i, (when, t, d, col, st) in enumerate(phases):
    x = 0.65 + i * 3.1
    rect(s, x + 0.2, 2.55, 0.4, 0.4, fill=col, shape=MSO_SHAPE.OVAL)
    text(s, x + 0.2, 1.75, 2.8, 0.4, when, size=14, bold=True, color=col)
    text(s, x + 0.8, 2.55, 2.0, 0.4, st, size=11, color=MUTED, anchor=MSO_ANCHOR.MIDDLE)
    card(s, x, 3.2, 2.9, 2.2)
    text(s, x + 0.22, 3.35, 2.5, 0.5, t, size=18, font=HEAD, bold=True)
    text(s, x + 0.22, 3.9, 2.5, 1.45, d, size=12.5, color=MUTED, spacing=1.1)
card(s, 0.65, 5.7, 12.2, 1.0, fill=PALE)
text(s, 0.95, 5.75, 11.7, 0.9, [(('What we need from the state: ', {'bold': True, 'color': COB}), ('the mutation notice feed, read access to archive scans, and one Mamlatdar office willing to pilot the desk. Officers keep every decision.', {}))], size=14, anchor=MSO_ANCHOR.MIDDLE)

# ---------- 8. Pilot ----------
s = prs.slides.add_slide(BLANK)
frame(s, 8, 'Pilot: one taluka, 90 days, officers decide')
text(s, 0.65, 1.55, 12.2, 0.6, [(('Goa already publishes mutation notices online and offers SMS alerts. ', {'bold': True, 'color': COB}), ('Selo builds on that feed: it matches notices to owners abroad by ULPIN, checks the deed behind each claim and seals archive pages.', {}))], size=14.5)
weeks = [
    ('Weeks 1-2', 'Set up', 'Data-sharing letter with the land records directorate. Agree the notice feed format and where Selo is hosted.'),
    ('Weeks 3-6', 'Watch goes live', 'Owners abroad register parcels through NRI groups. Alerts in English, Konkani and Marathi.'),
    ('Weeks 7-10', 'Desk in shadow mode', 'One Mamlatdar office sees Selo\'s verdicts next to its normal files. Officers decide as they do today.'),
    ('Weeks 11-13', 'Review', 'Compare Selo\'s flags with officers\' outcomes. Publish the results and decide on more talukas.'),
]
for i, (when, t, d) in enumerate(weeks):
    x = 0.65 + i * 3.1
    card(s, x, 2.35, 2.9, 2.35, accent=COB)
    text(s, x + 0.25, 2.47, 2.5, 0.35, when, size=12.5, bold=True, color=COB)
    text(s, x + 0.25, 2.82, 2.5, 0.45, t, size=17, font=HEAD, bold=True)
    text(s, x + 0.25, 3.3, 2.5, 1.35, d, size=12, color=MUTED, spacing=1.08)
card(s, 0.65, 4.95, 6.0, 1.95, fill=WHITE)
text(s, 0.9, 5.05, 5.6, 0.4, 'How we measure it', size=15, bold=True, color=COB)
text(s, 0.9, 5.45, 5.6, 1.4, [
    (('·  ', {'bold': True, 'color': COB}), ('Share of registered owners alerted before their hearing', {})),
    (('·  ', {'bold': True, 'color': COB}), ('Hours from a notice going up to the owner\'s alert', {})),
    (('·  ', {'bold': True, 'color': COB}), ('Held files later cleared by officers (false alarms)', {})),
    (('·  ', {'bold': True, 'color': COB}), ('Officer time per mutation file, before and after', {})),
], size=12.5, spacing=1.15)
card(s, 6.85, 4.95, 6.0, 1.95, fill=PALE)
text(s, 7.1, 5.05, 5.6, 0.4, 'Safeguards', size=15, bold=True, color=COB)
text(s, 7.1, 5.45, 5.6, 1.4, [
    (('·  ', {'bold': True, 'color': COB}), ('Selo never decides title; it flags, holds and explains', {})),
    (('·  ', {'bold': True, 'color': COB}), ('Releasing a hold needs a second officer', {})),
    (('·  ', {'bold': True, 'color': COB}), ('Data stays on state servers; owners opt in', {})),
    (('·  ', {'bold': True, 'color': COB}), ('Every action is in a signed, public audit log', {})),
], size=12.5, spacing=1.15)
text(s, 0.65, 7.0, 12.2, 0.35, 'A proposal. No government office has agreed to a pilot.', size=10, color=MUTED)

# ---------- 9. Prototype ----------
s = prs.slides.add_slide(BLANK)
frame(s, 9, 'Working prototype')
s.shapes.add_picture('verify.png', Inches(0.65), Inches(1.65), width=Inches(7.6))
rect(s, 0.65, 1.65, 7.6, 4.75, fill=None, line=LINE, lw=0.75)
text(s, 0.65, 6.5, 7.6, 0.5, 'Verify: the forged 1960 deed, with each finding marked in the Portuguese original and the translation.', size=11.5, color=MUTED)
qr = qrcode.QRCode(border=1, box_size=10, error_correction=qrcode.constants.ERROR_CORRECT_M)
qr.add_data(URL); qr.make(fit=True)
qr.make_image(fill_color='#14213D', back_color='white').save('qr.png')
card(s, 8.55, 1.65, 4.3, 5.3)
s.shapes.add_picture('qr.png', Inches(9.55), Inches(1.85), width=Inches(2.3))
text(s, 8.7, 4.12, 4.0, 0.3, 'Scan for the guided demo', size=12.5, color=MUTED, align=PP_ALIGN.CENTER)
text(s, 8.7, 4.4, 4.0, 0.4, 'selo-chi.vercel.app/?tour=1', size=15.5, bold=True, color=COB, align=PP_ALIGN.CENTER)
flow = ['Watch: Lydia in Lisbon is alerted', 'Verify: 7 findings in the deed', 'Desk: officer places a hold', 'Seal ledger: swapped page caught', 'Objection: drafted, ready to sign']
text(s, 8.85, 4.9, 3.8, 2.0, [((str(i + 1) + '  ', {'bold': True, 'color': COB}), (f, {})) for i, f in enumerate(flow)], size=12.5, spacing=1.15)
text(s, 0.65, 7.0, 12.2, 0.35, 'Concept prototype. Every person, firm and record in the demo is fictional; Selo is not used by the Government of Goa.', size=10, color=MUTED)

prs.save('Selo_ZeroTrustIssues_GoaBuildathon27.pptx')
print('saved')
