"""
Coloured stones let into white marble, as at Agra: every petal of several pieces, each piece with a shade and a grain of its own, fine gold between. Drawn here, after no picture.
  python scripts/world/inlay.py <out folder> [points to a side, default 1024] [only these, 32,33]
Writes relief-<k>.png and a flat relief-<k>.u16 beside the sheets of carving, for they travel together. These hold no heights: red, green and blue are the square root of the stone's
colour, and alpha how far a point lies from the marble, .5 on the edge itself and EDGE metres more or less at one and nought, so that the edge stays sharp however near one comes (shaders.ts).
32 three borders to run along a line: flowers on a winding stem, a lesser one, and a chain; 33 the spray in the upper left corner over an arch, u from the corner to the arch's middle,
v from its foot to the top; 34 two flowering plants, a lily and an iris.
"""
import sys, os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
EDGE = .005; TAU = 2 * np.pi
STONE = dict(carnelian=(.330, .040, .013), flame=(.400, .092, .028), jasper=(.19, .027, .018), lapis=(.020, .042, .205), sky=(.065, .125, .36), jade=(.080, .165, .080), leaf=(.165, .270, .140), moss=(.032, .080, .048),
             onyx=(.013, .013, .015), agate=(.50, .300, .085), brown=(.21, .105, .042), turquoise=(.065, .270, .260), violet=(.135, .055, .215), rose=(.42, .165, .125), gold=(.84, .520, .130))
NAMES = list(STONE); COLOUR = np.array([STONE[k] for k in NAMES]); GOLD = NAMES.index('gold')
rot = lambda a: np.array([np.cos(a), np.sin(a)])
class Sheet:
    """A sheet w x h metres, x to the right and y up. Pieces laid later cover those before."""
    def __init__(s, n, w, h, seed, over=2, wrap=False):
        s.n, s.w, s.h, s.N, s.wrap = n, w, h, n * over, wrap; s.r = np.random.default_rng(seed); s.im = Image.new('I', (s.N, s.N), 0); s.d = ImageDraw.Draw(s.im); s.kind = [0]; s.shade = [1.]; s.turn = [0.]
    def piece(s, pts, stone, shade=1., turn=None):
        pts = np.asarray(pts, float); s.kind.append(NAMES.index(stone)); s.shade.append(shade * s.r.uniform(.80, 1.20)); s.turn.append(s.r.uniform(0, TAU) if turn is None else turn); k = len(s.kind) - 1
        for dx in ((-s.w, 0, s.w) if s.wrap else (0,)):
            q = np.stack([(pts[:, 0] + dx) / s.w * s.N, (1 - pts[:, 1] / s.h) * s.N], 1)
            if q[:, 0].max() >= 0 and q[:, 0].min() < s.N: s.d.polygon([tuple(p) for p in q], fill=k)
    def disc(s, p, r, stone, shade=1., n=28): a = np.linspace(0, TAU, n, endpoint=False); s.piece(np.asarray(p) + r * np.stack([np.cos(a), np.sin(a)], 1), stone, shade)
    def line(s, path, wide, stone, piece=0.):
        """A slip along a path, `wide` metres broad (a number or one for every point), cut into pieces of a length where one is given."""
        p = np.asarray(path, float); w = np.broadcast_to(np.asarray(wide, float), len(p)); t = np.gradient(p, axis=0); t /= np.maximum(1e-9, np.hypot(*t.T))[:, None]; m = np.stack([-t[:, 1], t[:, 0]], 1); a, b = p + m * w[:, None] / 2, p - m * w[:, None] / 2
        far = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; cuts = [0, len(p) - 1] if not piece else sorted({int(np.argmin(abs(far - v))) for v in np.linspace(0, far[-1], max(2, int(round(far[-1] / piece)) + 1))})
        for i, j in zip(cuts, cuts[1:]):
            if j > i: s.piece(np.r_[a[i:j + 1], b[i:j + 1][::-1]], stone, turn=float(np.arctan2(t[i, 1], t[i, 0])))
    def petal(s, base, ang, long, wide, stones, bend=0., tip=1., full=.55, parts=(3, 4), wave=0., vein=False, light=0.):
        """One petal, laid of parts[0] pieces along and parts[1] across: darker in the throat and at one side, the last pieces lightest. stones: from the throat to the edge."""
        T = np.linspace(0, 1, 61); a = ang + bend * T; q = np.asarray(base) + np.r_[[[0, 0]], np.cumsum(np.stack([np.cos(a), np.sin(a)], 1)[:-1] * long / 60, 0)]; m = np.stack([-np.sin(a), np.cos(a)], 1)
        f = np.sin(np.pi * T ** (np.log(.5) / np.log(full))) ** .8 * (1 - (1 - tip) * T); f = np.maximum(f, .09 * (1 - T)) * wide / 2; f = f * (1 + wave * np.sin(T * 23 + s.r.uniform(0, 6)))
        L, A = parts; el = [0] + [int(round(60 * v)) for v in (np.arange(1, L) / L) ** .85] + [60]; side = np.sign(np.sin(ang - .9 + light)) or 1
        for i in range(L):
            for j in range(A):
                u0, u1 = -1 + 2 * j / A, -1 + 2 * (j + 1) / A; k = np.arange(el[i], el[i + 1] + 1)
                lo = lambda u, K: q[K] + m[K] * (f[K] * u)[:, None]; mid = (u0 + u1) / 2; e = min(1., (i + .55) / L + .18 * (1 - abs(mid)) - .10 * abs(mid)); g = stones[min(len(stones) - 1, int(e * len(stones)))]
                s.piece(np.r_[lo(u0, k), lo(u1, k)[::-1]], g, (.70 + .42 * (i + .5) / L) * (1 + .15 * mid * side), turn=float(ang))
        if vein: s.line(q[2:int(60 * .86)], np.linspace(.0011, .0005, int(60 * .86) - 2), 'gold')
        return q[-1]
    def leaf(s, base, ang, long, wide, bend=.5, dark=False): return s.petal(base, ang, long, wide, ['moss', 'jade', 'jade'] if dark else ['jade', 'leaf', 'leaf'], bend, full=.42, parts=(3, 2), vein=True)
    # ---- flowers, size: how far they reach from their base; ang: the way they look
    def iris(s, p, ang, z, c=('lapis', 'sky')):
        p = np.asarray(p, float); a, b = c
        for o, l in ((.42, .74), (-.42, .74), (0, .86)): s.petal(p, ang + o, z * l, z * .40, [a, b, b], -o * .9, full=.60, parts=(3, 4), vein=o == 0)
        for o in (1.25, -1.25): s.petal(p, ang + o, z * .80, z * .34, [a, a, b], o * .95, full=.62, parts=(4, 4)); s.petal(p + rot(ang + o) * z * .03, ang + o, z * .36, z * .085, ['agate', 'agate', 'flame'], o * .5, parts=(2, 2))
        s.petal(p, ang + np.pi + .12, z * .62, z * .42, [a, b, b], .25, full=.60, parts=(4, 5)); s.petal(p, ang + np.pi + .1, z * .33, z * .10, ['agate', 'flame'], .1, parts=(2, 2)); s.disc(p, z * .045, 'gold')
    def poppy(s, p, ang, z, c=('jasper', 'carnelian', 'flame')):
        p = np.asarray(p, float)
        for o, l, w in ((.0, .92, .74), (.95, .84, .70), (-.95, .84, .70)): s.petal(p, ang + o, z * l, z * w, c, o * .30, full=.66, parts=(4, 6), wave=.035)
        for o, l, w in ((.48, .66, .58), (-.48, .66, .58)): s.petal(p, ang + o, z * l, z * w, c, o * .5, full=.64, parts=(3, 5), wave=.04)
        for o in np.linspace(-.8, .8, 7): s.line([p + rot(ang + o) * z * .06, p + rot(ang + o) * z * .27], .0010, 'gold'); s.disc(p + rot(ang + o) * z * .28, z * .020, 'gold', n=10)
        for o in (2.35, -2.35, np.pi): s.petal(p, ang + o, z * .24, z * .11, ['moss', 'jade'], 0, parts=(2, 2))
        s.disc(p, z * .070, 'onyx'); s.disc(p, z * .030, 'agate')
    def lily(s, p, ang, z, c=('carnelian', 'flame', 'rose')):
        p = np.asarray(p, float)
        for o, l in ((.40, .90), (-.40, .90), (1.05, .86), (-1.05, .86), (0, 1.)): s.petal(p, ang + o * .8, z * l, z * .25, c, o * 1.15, full=.55, parts=(4, 4), vein=True)
        for o in (-.55, -.2, .2, .55): e = p + rot(ang + o) * z * .56; s.line([p + rot(ang + o) * z * .12, (p + e) / 2 + rot(ang + o + 1.57 * np.sign(o)) * z * .015, e], .0011, 'gold'); s.petal(e, ang + o + 1.3 * np.sign(o), z * .075, z * .030, ['brown'], 0, parts=(1, 1))
        s.petal(p - rot(ang) * z * .10, ang, z * .24, z * .13, ['jade', 'leaf'], 0, parts=(2, 2))
    def rosette(s, p, z, c=('violet', 'sky', 'sky'), n=8, ang=.3):
        p = np.asarray(p, float)
        for ring, l, w in ((0, 1., .56), (1, .66, .42)):
            for k in range(n): s.petal(p, ang + (k + ring / 2) * TAU / n, z * l, z * w * 5 / n * 1.25, c if not ring else c[::-1], 0, full=.60, parts=(3, 4) if not ring else (2, 2))
        s.disc(p, z * .20, 'gold'); s.disc(p, z * .165, 'agate')
        for k in range(8): s.disc(p + rot(k * TAU / 8) * z * .11, z * .026, 'jasper', n=10)
    def star(s, p, z, c=('turquoise', 'turquoise'), n=5, ang=.2):
        for k in range(n): s.petal(p, ang + k * TAU / n, z, z * .74, c, 0, full=.62, parts=(2, 2))
        s.disc(p, z * .24, 'gold'); s.disc(p, z * .15, 'carnelian')
    def bud(s, p, ang, z, c=('jasper', 'carnelian')):
        for o in (.22, -.22, 0): s.petal(p, ang + o, z, z * .42, c, -o * 1.6, parts=(2, 2))
        for o in (.35, -.35): s.petal(p, ang + o, z * .55, z * .22, ['moss', 'jade'], -o, parts=(2, 2))
    def stem(s, path, wide=.0030): s.line(path, np.linspace(wide, wide * .7, len(path)), 'moss', .045)
    # ---- out of pieces a picture
    def save(s, out, k):
        I = np.asarray(s.im).astype('int32'); N, n = s.N, s.n; mx, my = s.w / N, s.h / N; kind = np.array(s.kind); shade = np.array(s.shade); turn = np.array(s.turn); on = I > 0; pad = N // 8; W = (lambda a: np.pad(a, ((pad, pad), (pad, pad)), mode='edge') if not s.wrap else np.pad(np.pad(a, ((0, 0), (pad, pad)), mode='wrap'), ((pad, pad), (0, 0)), mode='edge'))
        J = W(I); inside = nd.distance_transform_edt(J > 0, sampling=(my, mx)); outside, near = nd.distance_transform_edt(J == 0, sampling=(my, mx), return_indices=True); J = J[tuple(near)]; cut = lambda a: a[pad:-pad, pad:-pad]; d = cut(inside - outside); J = cut(J) # beyond the edge the colour goes on
        q = np.random.default_rng(7 + k); tile = sum(nd.zoom(np.pad(q.random((c, c)), 3, mode='wrap'), 512 / c, order=1, mode='grid-wrap', grid_mode=True)[int(3 * 512 / c):int(3 * 512 / c) + 512, int(3 * 512 / c):int(3 * 512 / c) + 512] * a for c, a in ((16, .5), (32, .3), (64, .2)))
        Y, X = np.mgrid[0:N, 0:N].astype('float32'); X *= mx; Y *= -my; t = turn[J]; a, b = X * np.cos(t) + Y * np.sin(t), -X * np.sin(t) + Y * np.cos(t); g = tile[((b * 5200 + J * 37) % 512).astype(int), ((a * 1300 + J * 91) % 512).astype(int)] # the grain of each piece lies along it
        c = COLOUR[kind[J]] * (shade[J] * (.62 + .76 * g))[..., None]; gold = kind[J] == GOLD; c[gold] = COLOUR[GOLD] * (.94 + .12 * g[gold])[:, None]
        joint = np.zeros((N, N), bool) # where two pieces meet the joint is a hair, filled with a dark putty
        for ax in (0, 1): e = np.roll(J, 1, ax) != J; e &= ~(gold | np.roll(gold, 1, ax)); joint |= e
        c *= (1 - .42 * joint)[..., None]; f = N // n; down = lambda a: a.reshape(n, f, n, f, *a.shape[2:]).mean((1, 3)); c = np.sqrt(np.clip(down(c), 0, 1)); al = np.clip(.5 + down(d) / (2 * EDGE), 0, 1)
        Image.fromarray((np.dstack([c, al]) * 255 + .5).astype('uint8')).save(os.path.join(out, f'relief-{k}.png'), compress_level=3); np.full((512, 512), round(.12 / .18 * 65535), '<u2').tofile(os.path.join(out, f'relief-{k}.u16')); print(k, 'inlaid', len(s.kind) - 1, 'pieces', round(float(on.mean()), 3), 'of the marble', flush=True)

def curve(pts, n=80):
    """A smooth line through points."""
    p = np.asarray(pts, float); t = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; from_ = np.linspace(0, t[-1], n)
    from scipy.interpolate import CubicSpline
    return CubicSpline(t, p, axis=0)(from_)
def edges(s, y0, y1, dark=False):
    """The lines a border runs between: gold alone beside flowers, onyx and gold beside the chain."""
    for y, e in ((y0, 1), (y1, -1)):
        x = np.linspace(-.02, s.w + .02, 3); s.line(np.stack([x, np.full(3, y + e * .0050)], 1), .0030 if dark else .0022, 'onyx' if dark else 'gold')
        if dark: s.line(np.stack([x, np.full(3, y + e * .0100)], 1), .0011, 'gold')
def borders(n):
    s = Sheet(n, .72, .36, 32, wrap=True); H = s.h
    # the great one: a stem that winds from flower to flower
    y0, y1 = .002, .470 * H; m = (y0 + y1) / 2; X = np.linspace(-.02, .74, 400); amp = .030; way = lambda x: m + amp * np.sin(TAU * x / .36); s.stem(np.stack([X, way(X)], 1), .0030)
    for k in range(4):
        x = .09 + k * .18; up = 1 if k % 2 else -1; a = up * np.pi / 2; b = x - .058; q = curve([(b, way(b)), (x - .030, way(b) + up * .004), (x, m - up * .016)], 24); s.stem(q, .0024) # each flower stands in a bay of the stem, turned to it
        for o, l in ((-.07, .062), (.066, .058)): p = (x + o, way(x + o)); s.leaf(p, a + (.65 if o < 0 else -.65), l, .017, (-.9 if o < 0 else .9) * up, k % 2 == 0); s.leaf(p, -a + (.75 if o > 0 else -.75) * up, l * .72, .014, .8 if o > 0 else -.8, k % 2 == 1)
        p = (x, m - up * .018); [lambda: s.iris((x, m + up * .000), a, .069), lambda: s.poppy(p, a, .074), lambda: s.lily(p, a, .080), lambda: s.iris((x, m + up * .000), a, .069, ('violet', 'rose'))][k]()
        p = (x + .090, way(x + .09) + up * .004); s.star((x + .090, m), .015, [('agate', 'flame'), ('turquoise', 'turquoise')][k % 2])
    edges(s, y0, y1)
    # the lesser: small flowers and pairs of leaves
    y0, y1 = .472 * H, .795 * H; m = (y0 + y1) / 2; way = lambda x: m + .021 * np.sin(TAU * x / .24); s.stem(np.stack([X, way(X)], 1), .0024)
    for k in range(6):
        x = .06 + k * .12; up = -1 if k % 2 == 0 else 1; p = (x, m - up * .002)
        for o in (-.040, .038): e = (x + o, way(x + o)); s.leaf(e, up * (np.pi / 2 + (.7 if o < 0 else -.7)), .043, .014, (-.8 if o < 0 else .8) * up, k % 3 == 0)
        s.line([(x, way(x)), p], .0020, 'moss'); [lambda: s.rosette(p, .031, ('jasper', 'carnelian', 'flame'), 6), lambda: s.star(p, .030, ('lapis', 'sky')), lambda: s.rosette(p, .031, ('violet', 'violet', 'rose'), 6)][k % 3]()
    edges(s, y0, y1)
    # the chain: lozenges of four stones, and flowers of four petals between
    y0, y1 = .797 * H, 1 * H - .002; m = (y0 + y1) / 2; r = .0215
    for k in range(8):
        x = .045 + k * .09; c = [('carnelian', 'jasper'), ('jade', 'moss')][k % 2]; P = [np.array([x + dx * .030, m + dy * r]) for dx, dy in ((1, 0), (0, 1), (-1, 0), (0, -1))]; o = np.array([x, m]); s.piece([o + (p - o) * 1.10 for p in P], 'gold')
        for i in range(4): s.piece([o, P[i], P[(i + 1) % 4]], c[i % 2], (1., .95, 1.04, .98)[(i + k) % 4]) # set level: quartered in two tones, not lit like the sides of a pyramid
        s.piece([o + (p - o) * .36 for p in P], 'gold'); s.piece([o + (p - o) * .28 for p in P], 'agate' if k % 2 else 'lapis'); s.star((x + .045, m), .0125, ('lapis', 'sky'), 4, 0)
        for dy in (-1, 1): s.piece([(x + .045 - .010, m + dy * .0235), (x + .045 + .010, m + dy * .0235), (x + .045, m + dy * .0145)], 'onyx')
    edges(s, y0, y1, True); return s
def spray(n):
    """p to the right of the corner, q down from it; the arch leaves about .88 at p .2, .5 at .5, .37 at .8, .2 at 1.1."""
    s = Sheet(n, 1.42, 1.60, 33); at = lambda p, q: np.array([p, s.h - q]); go = lambda *l: [at(*v) for v in l]; heart = at(.27, .30)
    top = curve(go((.27, .30), (.42, .20), (.56, .27), (.70, .22), (.80, .12), (.93, .16), (1.04, .10), (1.15, .115), (1.27, .06)), 160); side = curve(go((.27, .30), (.17, .43), (.27, .57), (.21, .72), (.10, .80), (.15, .93), (.085, 1.05), (.10, 1.17), (.05, 1.30)), 160)
    for w in (top, side): s.stem(w, .0075)
    s.stem(curve(go((.27, .30), (.42, .42), (.44, .56), (.36, .64)), 60), .006); s.stem(curve(go((.27, .30), (.12, .22), (.09, .10)), 40), .005); s.stem(curve(go((.27, .30), (.24, .13), (.12, .08)), 40), .005)
    tang = lambda w, i: float(np.arctan2(*(w[min(len(w) - 1, i + 2)] - w[max(0, i - 2)])[::-1]))
    for w, turn in ((top, 1), (side, -1)): # leaves to either hand, smaller as the branch thins
        for j, i in enumerate(range(22, 158, 11)): f = 1 - .62 * i / 160; e = 1 if j % 2 else -1; s.leaf(w[i], tang(w, i) + e * .75, .115 * f, .034 * f, -e * .9, j % 3 == 0)
    for w, l in ((top, [(52, 'iris'), (80, 'poppy'), (106, 'star'), (127, 'lily'), (148, 'star')]), (side, [(76, 'star'), (96, 'iris'), (122, 'poppy'), (146, 'star')])):
        for j, (i, f) in enumerate(l):
            e = -1 if (j % 2 == 0) == (w is top) else 1; z = .105 * (1 - .52 * i / 160); a = tang(w, i) + e * 1.25; p = w[i] + rot(a) * z * .62
            if min(p[0], s.h - p[1]) < z * (.6 if f == 'star' else 1.12): e = -e; a = tang(w, i) + e * 1.25; p = w[i] + rot(a) * z * .62 # none runs over the edge
            s.line([w[i], p], .0035, 'moss')
            if f == 'iris': s.iris(p, a, z)
            elif f == 'poppy': s.poppy(p, a, z * 1.02)
            elif f == 'lily': s.lily(p, a, z * 1.05)
            else: s.star(p, z * .46, [('turquoise', 'turquoise'), ('violet', 'rose')][j % 2], 6)
    s.bud(top[-1], tang(top, 157), .055); s.bud(side[-1], tang(side, 157), .055); s.poppy(at(.37, .655), -1.75, .100); s.star(at(.09, .10), .036, ('lapis', 'sky'), 6); s.star(at(.52, .10), .040, ('violet', 'rose'), 6); s.stem(curve(go((.42, .20), (.45, .12), (.52, .10)), 30), .0045)
    for o in np.arange(8) * TAU / 8 + .2: s.leaf(heart + rot(o) * .10, o, .105, .038, .25, True)
    s.rosette(heart, .150, ('jasper', 'carnelian', 'flame'), 10); return s
def plants(n):
    s = Sheet(n, 1.00, 1.80, 34)
    for k, X in enumerate((.25, .75)):
        for e, l, b in ((-1, .46, .55), (1, .50, -.60), (-1, .30, .9), (1, .28, -1.0)): s.leaf((X + e * .006, .10), np.pi / 2 - e * (.16 if l > .4 else .55), l, .044, b, l < .4)
        main = curve([(X, .07), (X + .012, .45), (X - .014, .85), (X + .006, 1.42)], 160); s.stem(main, .0085); f = (lambda p, a, z: s.lily(p, a, z)) if k == 0 else (lambda p, a, z: s.iris(p, a, z)) # a low hill it grows from, as the masons drew it
        for y, e, z in ((.62, 1, .105), (.80, -1, .110), (.98, 1, .100), (1.16, -1, .088)):
            i = int(np.argmin(abs(main[:, 1] - y))); q = curve([main[i], main[i] + (e * .055, .065), main[i] + (e * .118, .110)], 30); s.stem(q, .0050); s.leaf(main[i], np.pi / 2 + e * .8, .115, .030, -e * .9, e > 0); s.leaf(q[14], np.pi / 2 - e * 1.3, .060, .018, e * .8); f(q[-1], np.pi / 2 - e * .45, z)
        for y, e in ((.52, -1), (.90, -1), (1.08, 1), (1.27, 1)): i = int(np.argmin(abs(main[:, 1] - y))); q = curve([main[i], main[i] + (e * .035, .045), main[i] + (e * .060, .105)], 20); s.stem(q, .0038); s.bud(q[-1], np.pi / 2 - e * .2, .048, ('jasper', 'carnelian') if k == 0 else ('lapis', 'violet'))
        f(main[-1], np.pi / 2, .160)
        for a, r, c in ((0, .055, 'leaf'), (-.06, .040, 'jade'), (.06, .042, 'moss')): t = np.linspace(0, np.pi, 20); s.piece(np.stack([X + a + 1.25 * r * np.cos(t), .045 + r * np.sin(t)], 1), c)
    return s
SHEETS = {32: borders, 33: spray, 34: plants}
if __name__ == '__main__':
    out = sys.argv[1]; n = int(sys.argv[2]) if len(sys.argv) > 2 else 1024; os.makedirs(out, exist_ok=True)
    for k in ([int(v) for v in sys.argv[3].split(',')] if len(sys.argv) > 3 else SHEETS): SHEETS[k](n).save(out, k)
