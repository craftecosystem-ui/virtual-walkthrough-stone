"""
The hall's carving, modelled as heights in metres and worn, from which the mesh takes the masses and the picture the chisel's last inch.
  python scripts/world/relief.py <out folder> [points to a side, default 1024] [only these, 0,3,5]
Writes relief-<k>.png (which way the stone leans, how proud it stands, how much sky a hollow sees) and relief-<k>.u16 (heights, 512 to a side).
0-2 the three faces of a pillar's foot: a pot of plenty, a wheel of lotus petals, a bell on its chain, each in a cusped niche; 3-4 a quarter of the
eight-sided shaft: half lotuses with a jewelled band, and a flowering creeper; 5 a quarter of the round shaft: garlands, tassels and petals;
6 a ceiling's lotus; 7 a moulding of petals, creeper and billets. The forms are common to many temples and copy no one building.
"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
out = sys.argv[1]; n = int(sys.argv[2]) if len(sys.argv) > 2 else 1024; only = [int(k) for k in sys.argv[3].split(',')] if len(sys.argv) > 3 else range(8)
LOW, HIGH = -.12, .06                                                           # what black and white stand for, in metres
SIZE = [(1.84, 2.60)] * 3 + [(1.38, 2.30)] * 2 + [(1.30, 2.25), (4.40, 4.60), (2.40, .80)]
pi = np.pi; clip = np.clip; hyp = np.hypot
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(clip((x - a) / (b - a), 0, 1))
def noise(f, seed, octaves=5):
    r = np.random.default_rng(seed); o = np.zeros((n, n), 'float32'); a = 1; t = 0
    for k in range(octaves):
        c = f * 2 ** k
        if c > n // 2: break
        g = r.random((c, c)).astype('float32'); q = nd.zoom(np.pad(g, 3, mode='wrap'), n / c, order=3, mode='grid-wrap', grid_mode=True); p = int(round(3 * n / c)); o += a * q[p:p + n, p:p + n]; t += a; a *= .5
    return o / t

class Sheet:
    """x runs to the right from the middle, y up from the foot, both in metres; the sheet repeats sideways."""
    def __init__(s, W, H, ground=0.):
        s.W, s.H = W, H; yy, xx = np.mgrid[0:n, 0:n].astype('float32'); s.x = ((xx + .5) / n - .5) * W; s.y = (1 - (yy + .5) / n) * H; s.h = np.full((n, n), ground, 'float32')
    def near(s, cx, cy, R):
        """the parts of the sheet within R of a point, also where it comes round the edge"""
        got = []
        for w in (-s.W, 0, s.W):
            i0 = max(0, int((cx + w - R + s.W / 2) / s.W * n)); i1 = min(n, int((cx + w + R + s.W / 2) / s.W * n) + 2); j0 = max(0, int((1 - (cy + R) / s.H) * n)); j1 = min(n, int((1 - (cy - R) / s.H) * n) + 2)
            if i0 >= i1 or j0 >= j1: continue
            q = object.__new__(Sheet); q.W, q.H = s.W, s.H; q.root = s; q.at = (slice(j0, j1), slice(i0, i1)); q.x = s.x[q.at]; q.y = s.y[q.at]; q.h = s.h[q.at]; got.append(q)
        return got
    def dx(s, c): d = s.x - c; return d - np.round(d / s.W) * s.W
    def up(s, f, k=.004): s.h[...] = np.logaddexp(s.h / k, np.maximum(f, s.h - .2) / k) * k; return s   # lays a form on the stone, its foot softened
    def cut(s, f, k=.003): s.h = -np.logaddexp(-s.h / k, -np.minimum(f, s.h + .2) / k) * k; return s
    def bed(s, mask, d, soft=.004):                                             # sinks a field; mask is metres inside its edge
        t = ss(-soft, soft, mask); s.h = s.h * (1 - t) + d * t; return s
    def boss(z, cx, cy, r, h, base=0., sq=1.):
        for s in z.near(cx, cy, r * 1.2 / min(1, sq)): s._boss(cx, cy, r, h, base, sq)
        return z
    def _boss(s, cx, cy, r, h, base, sq): d = hyp(s.dx(cx), (s.y - cy) * sq) / r; return s.up(np.where(d < 1.15, base + h * (1 - d ** 2.2), -9), .003)
    def ridge(s, d, r, h, base=0.): return s.up(np.where(np.abs(d) < r * 1.15, base + h * (1 - np.abs(d / r) ** 2.2), -9), .003)
    def bar(s, y0, y1, h, r=.012): d = np.minimum(s.y - y0, y1 - s.y); return s.up(np.where(d > -.002, h - r * (1 - clip(d / r, 0, 1)) ** 2, -9), .002)
    def torus(s, y, r, h): return s.ridge(s.y - y, r, h)
    def beads(s, y, r, count, h): p = s.W / count; q = s.x - (np.floor(s.x / p) + .5) * p; d = hyp(q, s.y - y) / r; return s.up(np.where(d < 1.1, h * (1 - d ** 2.2), -9), .002)
    def petals(s, y0, y1, count, h, up=True, base=0., rows=2):
        """a row of lotus petals, the back row first: hollowed, with a raised lip and a rib"""
        for k in range(rows):
            p = s.W / count; q = (s.y - y0) / (y1 - y0); q = q if up else 1 - q; u = s.x / p + .5 * k; u = (u - np.floor(u) - .5) * 2; w = np.sqrt(clip(1 - clip(q, 0, 1) ** 3.2, 0, 1)) * (.70 if k == 0 and rows > 1 else .93); e = np.abs(u) / np.maximum(w, 1e-3)
            f = h * (.45 + .55 * np.sin(clip(q, 0, 1) * 1.9)) * (1 - e ** 6) - .30 * h * np.exp(-((e - .45) / .30) ** 2) + .16 * h * np.exp(-(e / .10) ** 2); s.up(np.where((q > -.02) & (q < 1) & (e < 1), base - .004 * (rows - 1 - k) + f, -9), .002)
        return s
    def leaf(z, cx, cy, a, L, w, h, base=0., bend=0.):
        for s in z.near(cx, cy, L * 1.3): s._leaf(cx, cy, a, L, w, h, base, bend)
        return z
    def _leaf(s, cx, cy, a, L, w, h, base, bend):
        """one leaf from its stalk at (cx, cy) pointing along a: a rib, veins, a wavy edge, the tip curling"""
        X = s.dx(cx); Y = s.y - cy; near = hyp(X, Y) < L * 1.25; t = clip((X * np.cos(a) + Y * np.sin(a)) / L, -.1, 1.1); o = (-X * np.sin(a) + Y * np.cos(a)) - bend * L * t * t
        W = w * np.sqrt(clip(t * 1.0, 0, 1)) * np.sqrt(clip(1 - t, 0, 1)) * 2.0 * (1 + .10 * np.cos(t * 26)); e = np.abs(o) / np.maximum(W, 1e-4)
        f = h * (1 - e ** 2.6) * (.55 + .45 * t) + .22 * h * np.exp(-(o / (w * .09)) ** 2) - .10 * h * np.cos((t * 9 - e * 1.6) * 2 * pi) * (e > .16); return s.up(np.where(near & (e < 1) & (t > 0) & (t < 1), base + f, -9), .002)
    def lotus(z, cx, cy, R, h, base=0., rows=((.60, 1., 16), (.32, .68, 12), (.14, .40, 8)), a0=0.):
        for s in z.near(cx, cy, R * 1.1): s._lotus(cx, cy, R, h, base, rows, a0)
        return z
    def _lotus(s, cx, cy, R, h, base, rows, a0):
        X = s.dx(cx); Y = s.y - cy; r = hyp(X, Y) / R; t = np.arctan2(Y, X) + a0
        if not (r < 1.12).any(): return s
        for k, (r0, r1, p) in enumerate(rows):
            u = t * p / (2 * pi) + .5 * (k % 2); u = np.abs(u - np.round(u)) * 2; q = clip((r - r0) / (r1 - r0), -.4, 1.2); w = np.sqrt(clip(1 - clip(q, 0, 1) ** 2.8, 0, 1)) * .96; e = u / np.maximum(w, 1e-3)
            f = h * (.62 + .22 * k) * (1 - e ** 5) * (.80 + .20 * np.sin(clip(q, 0, 1) * pi)) - .24 * h * np.exp(-((e - .48) / .28) ** 2) + .16 * h * np.exp(-(e / .09) ** 2) - .22 * h * clip(q, 0, 1) ** 4 - .9 * h * clip(-q / .3, 0, 1) ** 1.5; s.up(np.where((q > -.3) & (q < 1) & (e < 1), base + f, -9), .0022)
        c = rows[-1][0] * 1.25; s.up(np.where(r < c, base + h * 1.02 * (1 - (r / c) ** 4), -9), .002); g = c * R / 4.2; gx = X / g; gy = Y / g; seeds = hyp(gx - np.round(gx), gy - np.round(gy)); s.h -= np.where(r < c * .8, .10 * h * np.exp(-(seeds / .28) ** 2), 0); return s
    def scroll(s, y0, y1, waves, h, base=0., seed=0):
        """a creeper: its stem swings from edge to edge and throws a curling shoot, leaves and a flower into every bay"""
        m = (y0 + y1) / 2; A = (y1 - y0) / 2; w = 2 * pi * waves / s.W; c = m + A * .62 * np.sin(s.x * w); s.ridge((s.y - c) / np.sqrt(1 + (A * .62 * w * np.cos(s.x * w)) ** 2), A * .085, h * .7, base)
        for k in range(waves * 2):
            cx = (k + .5) * s.W / (2 * waves) - s.W / 2; sg = np.sign(np.sin(cx * w)) or 1; cy = m - sg * A * .26
            for q in s.near(cx, cy, A * .8): X = q.dx(cx); Y = q.y - cy; r = hyp(X, Y); t = np.arctan2(Y * -sg, X); q.ridge(np.where(r < A * .72, r - A * .60 * np.exp(-.105 * ((t + pi) % (2 * pi))), 9), A * .07, h * .6, base); s.lotus(cx, cy, A * .33, h * 1.1, base, rows=((.42, 1., 8), (.2, .6, 6)))
            for b in range(5): a = -sg * (.35 + b * .62) + (pi if b % 2 else 0) * 0; s.leaf(cx + np.cos(a) * A * .52, cy + np.sin(a) * A * .52, a + .55 * sg, A * .42, A * .13, h * .75, base, .25)
        return s
    def turned(z, cx, prof, h, base=0.):
        y0, y1 = prof[0][0], prof[-1][0]
        for s in z.near(cx, (y0 + y1) / 2, max((y1 - y0) / 2, max(p[1] for p in prof)) + .01): s._turned(cx, prof, h, base)
        return z
    def _turned(s, cx, prof, h, base):
        """something round standing half out of the wall: prof is (height, radius) from the foot up; returns nothing outside it"""
        ys, rs = zip(*prof); R = np.interp(s.y, ys, rs, left=0, right=0); X = s.dx(cx); f = np.sqrt(clip(R * R - X * X, 0, None)); return s.up(np.where((np.abs(X) < R) & (s.y > ys[0]) & (s.y < ys[-1]), base + f * h, -9), .002)

def arch(s, half, foot, spring, foils=7):
    """metres inside a cusped opening (positive within)"""
    X = s.x; Y = s.y - spring; a = np.arctan2(np.maximum(Y, 0), X); r = hyp(X, Y); R = half * (1 - .17 * (1 - np.abs(np.sin(a * foils)) ** .75)) * (1 + .12 * np.exp(-((a - pi / 2) / .16) ** 2)); up = R - r; side = half * .985 - np.abs(X); return np.where(Y > 0, up, np.minimum(side, s.y - foot))
def foot(k):
    s = Sheet(1.84, 2.60); e = .92 - np.abs(s.x)                                 # distance from the pillar's own corner
    s.petals(.02, .20, 8, .030, True); s.bar(.205, .235, .030); s.beads(.262, .017, 40, .022); s.bar(.286, .306, .024)
    s.bed(np.minimum(np.minimum(s.y - .33, 1.985 - s.y), e - .055), -.018)       # the field between the corner posts
    for x in (-.70, .70):                                                       # two half columns carry the arch
        X = np.abs(s.dx(x)); y = s.y; prof = [(.335, .105), (.40, .105), (.405, .085), (.455, .100), (.50, .072), (.55, .066), (.56, .078), (.60, .078), (.61, .060), (1.28, .056), (1.29, .072), (1.33, .072), (1.34, .058), (1.40, .092), (1.47, .076), (1.48, .108), (1.54, .108)]
        s.turned(x, prof, .82, -.018); m = (X < .056) & (y > .64) & (y < 1.26); s.h -= np.where(m, .006 * np.abs(np.sin((y - .64) * 2 * pi / .078 + np.sign(s.dx(x)) * X * 38)), 0)
    a = arch(s, .50, .36, 1.12); s.ridge(a + .045, .042, .040, -.018); s.ridge(a + .098, .010, .018, -.018); s.bed(a, -.092, .010)
    for q in (-1, 1): s.lotus(q * .435, 1.70, .135, .030, -.018, rows=((.55, 1., 10), (.25, .65, 7))); s.leaf(q * .30, 1.80, pi / 2 + q * .9, .17, .035, .022, -.018, q * .2); s.leaf(q * .575, 1.60, -pi / 2 + q * .55, .15, .032, .022, -.018, q * .2)
    s.boss(0, 1.755, .062, .050, -.018); s.petals(1.90, 1.975, 26, .014, False, -.018, 1)
    B = -.092
    if k == 0:                                                                  # a pot of plenty
        s.turned(0, [(.36, .15), (.385, .15), (.39, .10), (.42, .075), (.44, .11), (.50, .195), (.57, .235), (.64, .240), (.70, .215), (.75, .150), (.775, .105), (.80, .098), (.81, .135), (.835, .150), (.85, .130)], .42, B)
        for x in np.linspace(-.16, .16, 7): s.leaf(x * .9, .50, pi / 2 + x * 1.2, .19, .022, .012, B + .42 * np.sqrt(max(.235 ** 2 - (x * 1.1) ** 2, 0)) - .004)
        s.ridge(np.where(np.abs(s.x) < .20, s.y - .715 - .02 * np.cos(s.x * 9), 9), .010, .016, B + .085)
        for q in (-1, 1):
            for a, L, w, b in ((1.30, .40, .070, .35), (.95, .37, .070, .55), (.55, .34, .062, .85), (.12, .29, .054, 1.05)): s.leaf(q * .05, .845, pi / 2 - q * (pi / 2 - a), L, w, .046, B + .01, -q * b)
        s.lotus(0, 1.33, .115, .062, B, rows=((.45, 1., 9), (.2, .6, 6)))
        for q in (-1, 1): s.boss(q * .16, 1.22, .035, .035, B); s.boss(q * .30, 1.03, .026, .030, B)
    if k == 1:                                                                  # a wheel of petals
        s.lotus(0, .98, .36, .066, B, rows=((.66, 1., 20), (.42, .74, 16), (.20, .50, 10))); r = hyp(s.x, s.y - .98); s.ridge(r - .405, .018, .034, B); t = np.arctan2(s.y - .98, s.x); u = t * 44 / (2 * pi); s.up(np.where(np.abs(r - .435) < .012, B + .020 * (1 - hyp((u - np.round(u)) * .062, r - .435) ** 2 / .012 ** 2), -9), .002)
        for q in (-1, 1): s.leaf(q * .10, .40, pi / 2 - q * 1.05, .30, .045, .030, B, q * .35); s.leaf(q * .05, .39, pi / 2 - q * .35, .17, .034, .028, B, q * .2)
    if k == 2:                                                                  # a bell on its chain
        s.lotus(0, 1.42, .12, .050, B, rows=((.5, 1., 10), (.2, .6, 7)))
        for i in range(7):
          y = 1.285 - i * .052
          for z in s.near(0, y, .06): X = z.x; Y = z.y - y; z.ridge(np.where(hyp(X, Y) < .05, hyp(X / (.70 if i % 2 else 1.), Y) - .024, 9), .0085, .024, B)
        s.turned(0, [(.40, .02), (.415, .045), (.47, .050), (.49, .030), (.50, .205), (.53, .215), (.55, .190), (.62, .165), (.72, .148), (.80, .128), (.86, .085), (.885, .045), (.90, .040), (.905, .062), (.93, .055), (.945, .02)], .50, B)
        for y in (.585, .755): s.ridge(np.where(np.abs(s.x) < .16, s.y - y - .025 * s.x ** 2 * 12, 9), .008, .010, B + .50 * np.sqrt(clip(.165 ** 2 - s.x ** 2, 0, 1)))
        for q in (-1, 1):
            for i in range(9): s.boss(q * (.10 + .245 * np.sin(i / 8 * pi / 2)), 1.36 - .62 * (i / 8) ** 1.5, .017, .024, B)
            s.leaf(q * .345, .72, -pi / 2 - q * .1, .22, .045, .036, B); s.leaf(q * .345, .70, -pi / 2 + q * .45, .16, .034, .030, B)
    s.bar(1.99, 2.03, .026); s.beads(2.052, .015, 46, .020); s.bed(np.minimum(s.y - 2.078, 2.375 - s.y), -.026, .003); s.scroll(2.085, 2.368, 3, .034, -.026); s.bar(2.378, 2.405, .028); s.petals(2.41, 2.53, 12, .026, False); s.bar(2.54, 2.598, .030); return s
def octagon(k):
    s = Sheet(1.38, 2.30); F = .69; X = s.x / F; X = (X - np.floor(X) - .5) * F; e = F / 2 - np.abs(X)   # two faces, each with its own frame
    s.bed(np.minimum(np.minimum(s.y - .10, 2.20 - s.y), e - .040), -.014)
    s.bar(.0, .035, .022); s.beads(.060, .016, 30, .020); s.bar(2.262, 2.298, .022); s.beads(2.236, .016, 30, .020)
    for c in (-F / 2, F / 2):
        s.lotus(c, .10, .285, .030, -.014, rows=((.66, 1., 18), (.38, .74, 14), (.16, .46, 8))); s.lotus(c, 2.20, .285, .030, -.014, rows=((.66, 1., 18), (.38, .74, 14), (.16, .46, 8)))
        if k == 0:
            s.lotus(c, 1.15, .215, .034, -.014, rows=((.60, 1., 14), (.30, .68, 10)))
            for q in (-1, 1):
                for v in (-1, 1): s.leaf(c + q * .16, 1.15 + v * .245, v * pi / 2 - q * v * .75, .24, .040, .024, -.014, q * v * .5); s.boss(c + q * .265, 1.15 + v * .30, .024, .022, -.014)
            for v in (-1, 1): s.leaf(c, 1.15 + v * .23, v * pi / 2, .27, .045, .026, -.014)
        else:
            y = clip(s.y, .40, 1.90); sw = .115 * np.sin((y - .40) / 1.50 * 3 * pi); d = np.abs(s.dx(c) - sw); s.ridge(np.where((s.y > .38) & (s.y < 1.92), d, 9), .013, .020, -.014)
            for i in range(6): v = .40 + (i + .5) * .25; q = 1 if np.sin((v - .4) / 1.5 * 3 * pi) > 0 else -1; x0 = c + .115 * np.sin((v - .4) / 1.5 * 3 * pi); s.leaf(x0, v, pi / 2 - q * 1.25, .19, .040, .024, -.014, q * .4); s.leaf(x0, v + .03, pi / 2 + q * 1.0, .17, .036, .022, -.014, -q * .4)
            for v in (.65, 1.15, 1.65): x0 = c - (1 if v != 1.15 else -1) * .15; s.lotus(x0, v, .075, .026, -.014, rows=((.42, 1., 8), (.2, .6, 6)))
    return s
def shaft():
    s = Sheet(1.30, 2.25); s.petals(.02, .26, 9, .032, True); s.bar(.27, .295, .020); s.beads(.322, .017, 30, .020); s.bar(.345, .365, .018)
    fl = np.minimum(s.y - .42, 1.05 - s.y); p = s.W / 12; u = s.x / p; u = (u - np.floor(u) - .5) * 2; s.h -= np.where(fl > -.03, .017 * np.sqrt(clip(1 - (u / .86) ** 2, 0, 1)) * ss(-.03, .03, fl), 0)   # flutes, their ends rounded
    s.bar(1.115, 1.135, .018); s.beads(2.215, .016, 30, .020); s.bar(2.165, 2.19, .020); s.bed(np.minimum(s.y - 1.14, 2.16 - s.y), -.008, .003)
    p = s.W / 3
    for i in range(3):
        c = (i + .5) * p - s.W / 2; X = s.dx(c)
        for dy, r in ((0, .026), (.075, .018)): d = s.y - (1.62 - dy * 1.2 + 1.35 * X * X * (1.6 + dy * 3)); st = 1 / np.sqrt(1 + (2.7 * X * 1.6) ** 2); s.ridge(np.where(np.abs(X) < p / 2, d * st, 9), r, .030 if dy == 0 else .020, -.008); s.h -= np.where((np.abs(X) < p / 2) & (np.abs(d * st) < r), .0045 * np.abs(np.sin(X * 120 + d * 60)), 0)
        s.lotus(c - p / 2, 1.90, .092, .036, -.008, rows=((.45, 1., 10), (.2, .6, 7))); s.lotus(c, 1.93, .10, .030, -.008, rows=((.5, 1., 12), (.2, .6, 8)))
        for j in range(5): s.boss(c - p / 2, 1.775 - j * .034, .015, .022, -.008)
        s.turned(c - p / 2, [(1.36, .012), (1.375, .030), (1.39, .012), (1.395, .058), (1.42, .062), (1.50, .044), (1.56, .030), (1.59, .012)], .55, -.008); s.leaf(c, 1.46, -pi / 2, .20, .050, .026, -.008); s.leaf(c - .05, 1.47, -pi / 2 - .5, .15, .034, .022, -.008, -.2); s.leaf(c + .05, 1.47, -pi / 2 + .5, .15, .034, .022, -.008, .2)
    s.petals(2.03, 2.15, 18, .020, False, -.008, 1); return s
def ceiling():
    s = Sheet(4.40, 4.60); c = 2.30; r = hyp(s.x, s.y - c); s.bed(2.02 - r, -.05, .012); s.ridge(r - 2.06, .050, .045); s.lotus(0, c, 1.98, .085, -.05, rows=((.76, 1., 32), (.54, .82, 24), (.30, .60, 16))); s.ridge(r - .60, .030, .05, .0)
    t = np.arctan2(s.y - c, s.x); u = t * 72 / (2 * pi); s.up(np.where(np.abs(r - 2.155) < .045, .030 * (1 - hyp((u - np.round(u)) * 2 * pi * 2.155 / 72, r - 2.155) ** 2 / .042 ** 2), -9), .003); s.lotus(0, c, .55, .055, -.02, rows=((.6, 1., 16), (.3, .7, 12), (.12, .42, 8))); s.boss(0, c, .10, .025, .025)
    for a in (-1, 1):
        for b in (-1, 1): s.lotus(a * 1.86, c + b * 1.95, .23, .045, 0., rows=((.5, 1., 12), (.2, .6, 8))); s.leaf(a * 1.55, c + b * 2.10, pi if a > 0 else 0, .5, .07, .03); s.leaf(a * 2.02, c + b * 1.62, -b * pi / 2, .5, .07, .03)
    return s
def moulding():
    s = Sheet(2.40, .80); s.petals(.015, .165, 15, .026, True); s.bar(.17, .195, .024); s.beads(.222, .016, 60, .020); s.bar(.246, .266, .022); s.bed(np.minimum(s.y - .275, .585 - s.y), -.022, .003); s.scroll(.28, .58, 4, .032, -.022); s.bar(.592, .615, .024)
    p = s.W / 30; u = s.x / p; u = np.abs(u - np.floor(u) - .5) * p; d = np.minimum(np.minimum(s.y - .628, .715 - s.y), .026 - u); s.up(np.where(d > 0, .026 - .008 * (1 - clip(d / .008, 0, 1)) ** 2, -9), .002); s.bar(.73, .798, .030); return s

def sheet(k):
    s = [lambda: foot(0), lambda: foot(1), lambda: foot(2), lambda: octagon(0), lambda: octagon(1), shaft, ceiling, moulding][k](); H = s.h; mx, my = s.W / n, s.H / n; blur = lambda a, m: nd.gaussian_filter(a, (m / my, m / mx), mode=('nearest', 'wrap'))
    # eight hundred years of hands, bats and damp: edges go first, here and there a face has worn nearly smooth, and what stood proud has been knocked
    wear = noise(4, 5 + k); chip = noise(22, 9 + k, 3); fine = noise(48, 3 + k); H = blur(H, .0016); old = blur(H, .0065); w = ss(.50, .72, wear) * .85; H = H * (1 - w) + old * w; proud = clip(H - blur(H, .010), 0, 1); H = H - proud * (.30 + .8 * ss(.52, .78, chip)); H = H - .007 * ss(.66, .90, chip) * ss(-.03, .01, H) + (fine - .5) * .0034
    # how much of the sky a point sees: the highest thing in eight directions
    a = np.zeros_like(H)
    for d in range(8):
        t = np.full_like(H, 0.)
        for m in (.004, .008, .016, .030, .055, .095): i = int(round(np.cos(d * pi / 4) * m / mx)); j = int(round(np.sin(d * pi / 4) * m / my)); q = np.roll(H, (j, i), (0, 1)); t = np.maximum(t, (q - H) / m)
        a += 1 - np.sin(np.arctan(t)) ** 1.0
    ao = blur(a / 8, .0025)
    gx = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) / (2 * mx); gy = -(np.roll(H, -1, 0) - np.roll(H, 1, 0)) / (2 * my); gy[[0, -1]] = 0; l = np.sqrt(1 + gx * gx + gy * gy); v = clip((H - LOW) / (HIGH - LOW), 0, 1)
    im = np.stack([-gx / l * .5 + .5, -gy / l * .5 + .5, v, clip(ao, 0, 1)], -1); Image.fromarray((im * 255 + .5).astype('uint8')).save(os.path.join(out, f'relief-{k}.png'), compress_level=3)
    q = v.reshape(512, n // 512, 512, n // 512).mean((1, 3)); (q * 65535 + .5).astype('<u2').tofile(os.path.join(out, f'relief-{k}.u16')); print(k, 'heights', H.min().round(3), H.max().round(3), 'sky', ao.min().round(2), ao.mean().round(2), flush=True)
os.makedirs(out, exist_ok=True)
for k in only: sheet(k)
