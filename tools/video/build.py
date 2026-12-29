"""Builds the short Selo film from recordings of the live site.

  python3 tools/video/build.py out.mp4 [--at SECONDS out.png]

Every screen in frames/ is a picture of https://selo-chi.vercel.app taken on 29 December 2026.
The film only pans, cuts and captions them. Needs Pillow and ffmpeg. The film has no sound.
"""
import subprocess, sys
from functools import lru_cache
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
FRAMES = Path(__file__).parent / 'frames'
W, H, FPS, FADE = 1920, 1080, 30, 0.35
NAVY, PAPER, GOLD, RED, MUTED = (20, 33, 61), (246, 247, 251), (240, 178, 62), (168, 58, 42), (176, 187, 208)
BOX = (160, 56, 1600, 800)  # where the picture sits: x, y, width, height

SERIF = '/usr/share/fonts/truetype/crosextra/Caladea-Bold.ttf'
SANS = '/usr/share/fonts/opentype/inter/Inter-Medium.otf'


@lru_cache(None)
def font(path, size):
    return ImageFont.truetype(path, size)


@lru_cache(None)
def picture(name):
    path = ROOT / 'samples/forged-worn.jpg' if name == 'page' else FRAMES / f'{name}.webp'
    return Image.open(path).convert('RGB')


@lru_cache(None)
def corner_mask():
    big = Image.new('L', (BOX[2] * 2, BOX[3] * 2), 0)
    ImageDraw.Draw(big).rounded_rectangle((0, 0, BOX[2] * 2 - 1, BOX[3] * 2 - 1), 36, fill=255)
    return big.resize((BOX[2], BOX[3]), Image.LANCZOS)


def ease(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def crop(cx, cy, w):
    """A 2:1 view of a picture, by its centre and width."""
    return (cx - w / 2, cy - w / 4, cx + w / 2, cy + w / 4)


def caption(canvas, title, sub):
    d = ImageDraw.Draw(canvas)
    size = 58
    while d.textlength(title, font=font(SERIF, size)) > 1600:
        size -= 2
    d.text((W / 2, 926), title, font=font(SERIF, size), fill='white', anchor='mm')
    if sub:
        d.text((W / 2, 1002), sub, font=font(SANS, 31), fill=MUTED, anchor='mm')


def screen(name, title, sub='', view=None, to=None, marks=()):
    """One picture. `marks` are (start second, box in picture pixels, colour)."""
    view = view or crop(726.5, 413.5, 1453)
    to = to or view

    def draw(t, length):
        k = ease(t / max(length, 0.01))
        box = [a + (b - a) * k for a, b in zip(view, to)]
        pic = picture(name)
        dx = max(0, -box[0]) - max(0, box[2] - pic.width)
        dy = max(0, -box[1]) - max(0, box[3] - pic.height)
        box = [box[0] + dx, box[1] + dy, box[2] + dx, box[3] + dy]
        shown = pic.resize((BOX[2], BOX[3]), Image.BICUBIC, box=box)
        d, scale = ImageDraw.Draw(shown), BOX[2] / (box[2] - box[0])
        for start, (x0, y0, x1, y1), colour in marks:
            grow = ease((t - start) / 0.45)
            if grow > 0:
                a, b = (x0 - box[0]) * scale, (y0 - box[1]) * scale
                c, e = (x1 - box[0]) * scale, (y1 - box[1]) * scale
                d.rounded_rectangle((a, b, max(a + 12, a + (c - a) * grow), e), 8, outline=colour, width=6)
        canvas = Image.new('RGB', (W, H), NAVY)
        canvas.paste(shown, BOX[:2], corner_mask())
        caption(canvas, title, sub)
        return canvas
    return draw


def card(lines, qr=False):
    """A text card: (y, text, font path, size, colour)."""
    def draw(t, length):
        canvas = Image.new('RGB', (W, H), NAVY)
        d = ImageDraw.Draw(canvas)
        x, anchor = (150, 'lm') if qr else (W / 2, 'mm')
        for y, text, path, size, colour in lines:
            d.text((x, y), text, font=font(path, size), fill=colour, anchor=anchor)
        if qr:
            code = Image.open(ROOT / 'tools/deck/assets/a_qr.png').convert('RGB').resize((460, 460), Image.NEAREST)
            d.rounded_rectangle((1290, 300, 1790, 800), 28, fill='white')
            canvas.paste(code, (1310, 320))
        return canvas
    return draw


PAGE = crop(620, 427.5, 1240)
YEAR, PANAJI = (118, 183, 466, 226), (704, 192, 822, 232)
RUPIAS, FORMS = (503, 614, 610, 653), (114, 561, 444, 604)
TOP = crop(727, 306, 1225)
SWEEP = 'One deed. Only its year moves.'
SWEEP_SUB = 'Selo knows which words belong to which year.'


def sweep(name):
    return screen(name, SWEEP, SWEEP_SUB, TOP)


# (seconds, picture, fade in)
FILM = [
    (4.0, screen('page', 'This deed says it was signed in 1960.', 'A fictional forged sale of land in Benaulim, Goa.', PAGE, marks=[(1.0, YEAR, (31, 78, 163))]), 1),
    (3.4, screen('page', 'Panaji: Portuguese deeds called the city Pangim.', 'A later note could explain it, so Selo marks it medium.', PAGE, crop(700, 330, 900), [(0.3, PANAJI, RED)]), 1),
    (3.4, screen('page', 'Rupias: Portuguese Goa counted in escudos from 1959.', '', crop(700, 330, 900), crop(640, 600, 900), [(0.6, RUPIAS, RED)]), 1),
    (3.6, screen('page', 'Forms I and XIV: from a land code published in 1969.', 'Nine years after the date on the deed.', crop(640, 600, 900), crop(480, 590, 860), [(0.3, FORMS, RED)]), 1),
    (3.6, card([(480, 'Selo finds deeds that do not fit their date.', SERIF, 76, 'white'),
                (590, 'A guard for Goa\'s land records', SANS, 38, GOLD)]), 1),
    *[(1.6 if i == 0 else 0.42, sweep(y), i == 0) for i, y in enumerate(['y1946', 'y1948', 'y1951', 'y1952', 'y1954', 'y1956'])],
    (2.0, sweep('y1960'), 0), (0.42, sweep('y1961'), 0), (0.7, sweep('y1964'), 0), (0.7, sweep('y1969'), 0), (2.0, sweep('y1975'), 0),
    (1.6, screen('y1960', 'Now play the forger. Mend every word.', 'Anyone can try this on the live site.', TOP), 1),
    (1.1, screen('m1', 'Now play the forger. Mend every word.', 'Anyone can try this on the live site.', TOP), 0),
    (1.1, screen('m2', 'Now play the forger. Mend every word.', 'Anyone can try this on the live site.', TOP), 0),
    (1.1, screen('m3', 'Now play the forger. Mend every word.', 'Anyone can try this on the live site.', TOP), 0),
    (5.0, screen('m3', 'The words pass. The forgery still does not.', 'The index, the page seal and the death record disagree.', TOP, crop(1040, 650, 700)), 0),
    (2.6, screen('scan1', 'It also reads a picture of a typed page.', 'Four sample pages are ready to try.', crop(727, 463.5, 1300)), 1),
    (5.2, screen('scan2', 'Every finding points to the words it came from.', 'Open any finding to see its source and exceptions.', crop(727, 400, 1300), crop(727, 330, 1240)), 1),
    (4.0, screen('watch', 'Selo drafts an alert for the owner in Lisbon.', 'The paper notice goes to a house in Benaulim. Sending alerts is planned.', crop(727, 330, 1300), crop(1078, 330, 640)), 1),
    (4.4, screen('desk', 'One officer can hold a sale. Letting it go takes two.', 'Selo flags and explains. People decide.', crop(727, 480, 1300), crop(727, 500, 1200)), 1),
    (4.4, screen('seal', 'Swap a sealed page and the old seal gives it away.', 'Even when the insider holds the signing key.', crop(727, 370, 1260)), 1),
    (7.6, card([(210, 'What we measured', SANS, 38, GOLD),
                (320, '320 new made-up deeds, half of them forged', SERIF, 62, 'white'),
                (450, '73 of 160 forgeries flagged from text', SERIF, 50, 'white'),
                (535, '50 of 160 flagged from pictures', SERIF, 50, 'white'),
                (620, '7 of 160 genuine deeds sent for a second look, none held', SERIF, 50, 'white'),
                (770, 'Not yet tested on a real archive deed.', SANS, 38, GOLD),
                (830, 'That comes first in our 90-day pilot plan.', SANS, 34, MUTED)]), 1),
    (6.5, card([(330, 'Try it yourself', SERIF, 92, 'white'),
                (450, 'selo-chi.vercel.app/?tour=1', SANS, 46, GOLD),
                (600, 'Team Zero Trust Issues', SANS, 38, 'white'),
                (655, 'Goa Buildathon \'27, Round 1 prototype', SANS, 32, MUTED),
                (760, 'All people, firms and deeds are fictional.', SANS, 28, MUTED),
                (802, 'Not used by the Government of Goa.', SANS, 28, MUTED)], qr=True), 1),
]


def frame(t):
    start = 0
    for i, (length, draw, fade) in enumerate(FILM):
        if t < start + length or i == len(FILM) - 1:
            now = draw(t - start, length)
            if fade and t - start < FADE and i:
                last_len, last, _ = FILM[i - 1]
                return Image.blend(last(last_len, last_len), now, ease((t - start) / FADE))
            return now
        start += length


def main():
    total = sum(s[0] for s in FILM)
    if '--at' in sys.argv:
        i = sys.argv.index('--at')
        return frame(float(sys.argv[i + 1])).save(sys.argv[i + 2])
    out = sys.argv[1]
    pipe = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                             '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
    for n in range(round(total * FPS)):
        pipe.stdin.write(frame(n / FPS).tobytes())
    pipe.stdin.close()
    if pipe.wait():
        sys.exit('ffmpeg failed')
    print(f'{out}: {total:.1f} s')


if __name__ == '__main__':
    main()
