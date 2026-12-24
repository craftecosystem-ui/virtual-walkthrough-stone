"""
The White Gallery's own creeper, leaves and irises, in low relief as the marble cutters of Agra had it: flat ground, upright edges, every leaf with its veins, every petal hollowed. Drawn for
this museum after Mughal work, from no scan and no one building: no scan we may use shows such a border finer than a finger, and one stands with one's nose at it.
  python scripts/world/scroll.py <out folder> [points to a side, default 1024] [only these, 37,41,42]
Writes relief-37.png and relief-37.u16, and 41, as cuts.py does, on the same scale of heights. 37 two bands of creeper, one above the other; either goes on where the other ends (surface.mjs takes them by turns).
41 a row of cut leaves, and over it irises and poppies: the borders round the frames and under the vault.
42 six plants of a Mughal garden, each whole in a field of its own: iris, lily, poppy; over them tulip, narcissus, crown imperial. Drawn a quarter as large as they stand, and half as deep for that.
"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
LOW, HIGH = -.12, .06; TAU = 2 * np.pi; W, T = .50, .332; OVER = 3
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); rot = lambda a: np.array([np.cos(a), np.sin(a)])
class Band:
    """W x T/2 metres, going round from right to left. What is cut later lies over what was there; round it the ground is taken down a little, as the chisel leaves it."""
    def __init__(s, w, h, seed, wide=W, tall=T / 2): s.w, s.h = w, h; s.m = wide / w; s.k = tall / h; s.H = np.zeros((h, w), 'float32'); s.r = np.random.default_rng(seed)
    def lay(s, box, shape):
        """shape(X, Y) -> (height, how far inside the edge, both in metres) on the points of the box."""
        x0, y0, x1, y1 = box; i0, i1 = int(np.floor(x0 / s.m)), int(np.ceil(x1 / s.m)); j0, j1 = max(0, int(y0 / s.k)), min(s.h, int(np.ceil(y1 / s.k)) + 1)
        if j1 <= j0: return
        I = np.arange(i0, i1 + 1); X, Y = np.meshgrid((I + .5) * s.m, (np.arange(j0, j1) + .5) * s.k); z, d = shape(X, Y); at = np.ix_(np.arange(j0, j1), I % s.w); old = s.H[at]
        side = ss(-.0003, .0005, d) # an edge half a millimetre wide, a hair from upright
        under = old - .0016 * ss(.0030, .0, -d) * (d < 0) * (old > .002) # what lies beneath is cut back along the edge, so that each leaf stands free
        s.H[at] = under * (1 - side) + np.maximum(z, under * .35) * side
    def blade(s, base, ang, long, wide, bend=0., high=.0085, lobes=0, veins=7, hollow=.5, tip=.0, full=.45, curl=0.):
        """A leaf or a petal along a bent line: its edge whole or in lobes, a sunk vein along the middle, finer ones slanting off it, hollowed between vein and edge; `curl`: the tip rises and rolls."""
        # no two alike, as a hand makes them: a little longer or broader, more or less bent, its lobes cut deeper or hardly at all
        long, wide, bend, high = long * s.r.normal(1, .055), wide * s.r.normal(1, .07), bend + s.r.normal(0, .10), high * s.r.normal(1, .05); ang += s.r.normal(0, .045); slip = s.r.uniform(); cut_ = s.r.uniform(.20, .34); lobes = lobes and lobes + int(s.r.integers(-1, 2)); veins = veins and veins + int(s.r.integers(-1, 2))
        n = 240; t = np.linspace(0, 1, n); a = ang + bend * t; q = np.asarray(base) + np.r_[[[0, 0]], np.cumsum(np.stack([np.cos(a), np.sin(a)], 1)[:-1] * long / (n - 1), 0)]; pad = wide * .75
        def shape(X, Y):
            from scipy.spatial import cKDTree
            P = np.stack([X.ravel(), Y.ravel()], 1); far, k = cKDTree(q).query(P, distance_upper_bound=pad); ok = np.isfinite(far); z = np.zeros(len(P)); d = np.full(len(P), -1.)
            k = k[ok]; p = P[ok] - q[k]; ta = np.stack([np.cos(a[k]), np.sin(a[k])], 1); along = (p * ta).sum(1); u = p[:, 1] * ta[:, 0] - p[:, 0] * ta[:, 1]; v = np.clip(t[k] + along / long, -.2, 1.2); c = np.clip(v, 0, 1)
            f = np.maximum(0, np.sin(np.pi * np.clip(c, 1e-6, 1) ** (np.log(.5) / np.log(full)))) ** .8 * wide / 2 * (1 - tip * c)
            if lobes: w = (c * lobes + .25 * slip) % 1; f = f * (.74 + cut_ * np.sin(np.pi * w) ** .6)
            f = np.maximum(f, .0016 * (1 - c)); e = f - np.abs(u) - np.maximum(0, np.maximum(-v, v - 1)) * long; g = np.abs(u) / np.maximum(f, 1e-4)
            y = high * (.62 + .38 * np.sin(np.pi * np.clip(g, 0, 1) ** .8) * hollow * 2 * .5 + .22 * g ** 3) * (.55 + .45 * ss(0, .30, c)) + curl * ss(.55, 1, c)
            y -= .0024 * np.exp(-(u / .0009) ** 2) * ss(1.02, .8, c) # the middle vein
            if veins: r = (c * veins - g * .9 + slip) % 1; r = np.minimum(r, 1 - r) / veins * long; y -= .0010 * np.exp(-(r / .0006) ** 2) * ss(.26, .48, g) * ss(1., .82, g)
            y = np.minimum(y, .45 * high + 2.2 * np.maximum(e, 0)); z[ok] = y; d[ok] = e; return z.reshape(X.shape), d.reshape(X.shape)
        s.lay((q[:, 0].min() - pad, q[:, 1].min() - pad, q[:, 0].max() + pad, q[:, 1].max() + pad), shape); return q[-1], a[-1]
    def stem(s, path, w0, w1, high=.0095):
        """Round, thinner to its end, with two threads cut along it."""
        q = np.asarray(path, float); f = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; g = np.linspace(0, f[-1], max(2, int(f[-1] / .00012))); q = np.stack([np.interp(g, f, q[:, 0]), np.interp(g, f, q[:, 1])], 1); n = len(q); pad = w0 # a point every eighth of a millimetre, or the stem would be a string of beads
        def shape(X, Y):
            from scipy.spatial import cKDTree
            far, k = cKDTree(q).query(np.stack([X.ravel(), Y.ravel()], 1), distance_upper_bound=pad); ok = np.isfinite(far); w = np.full(len(far), w1); w[ok] = w0 + (w1 - w0) * k[ok] / (n - 1); g = np.where(ok, far, pad) / (w / 2); z = high * (.45 + .55 * np.sqrt(np.clip(1 - g * g, 0, 1))) - .0012 * np.exp(-((g - .55) * w / 2 / .0005) ** 2); return z.reshape(X.shape), (w / 2 * (1 - g)).reshape(X.shape)
        s.lay((q[:, 0].min() - pad, q[:, 1].min() - pad, q[:, 0].max() + pad, q[:, 1].max() + pad), shape)
    def boss(s, p, r, high=.011, beads=0):
        def shape(X, Y):
            g = np.hypot(X - p[0], Y - p[1]) / r; z = high * (.6 + .4 * np.sqrt(np.clip(1 - g * g, 0, 1)))
            if beads: a = np.arctan2(Y - p[1], X - p[0]); z -= .0016 * ss(.45, .6, g) * np.cos(a * beads / 2) ** 8 + .0014 * np.exp(-((g - .5) * r / .0006) ** 2)
            return z, r * (1 - g)
        s.lay((p[0] - r, p[1] - r, p[0] + r, p[1] + r), shape)
    # ---- the flowers a shoot curls round
    def rosette(s, p, z, n=6, a=.2):
        for k in range(n): s.blade(p, a + (k + .5) * TAU / n, z, z * 4.4 / n, high=.0075, veins=0, full=.62, hollow=.6)
        for k in range(n): s.blade(p, a + k * TAU / n, z * .86, z * 3.9 / n, high=.0105, veins=5, full=.62, hollow=.7)
        s.boss(p, z * .24, .0125, 10)
    def lily(s, p, a, z):
        for o, l, h in ((1.15, .82, .0075), (-1.15, .82, .0075), (.0, .98, .0085), (.58, .95, .0105), (-.58, .95, .0105)): s.blade(p - rot(a) * z * .32, a + o * .8, z * l * 1.25, z * .40, o * .95, high=h, veins=6, full=.50, hollow=.7, curl=.0015)
        for o in (-.3, 0, .3): e = p + rot(a + o) * z * .52; s.stem(np.linspace(p - rot(a) * z * .1, e, 30), .0022, .0016, .0115); s.boss(e, .0024, .0128)
        s.blade(p - rot(a) * z * .52, a, z * .42, z * .30, high=.0115, veins=0, full=.5)
    def poppy(s, p, a, z):
        for o, l, w, h in ((1.5, .72, .62, .0070), (-1.5, .72, .62, .0070), (0, .98, .82, .0080), (.78, .86, .70, .0100), (-.78, .86, .70, .0100)): s.blade(p - rot(a) * z * .22, a + o, z * l * 1.12, z * w, o * .22, high=h, lobes=0, veins=9, full=.66, hollow=.7, curl=.001)
        s.boss(p, z * .20, .0125, 12)
    def bud(s, p, a, z):
        open_ = s.r.choice([.24, .32, .50]) # shut, or opening
        for o in (open_, -open_, 0): s.blade(p, a + o, z, z * .46, -o * (1.6 if open_ < .4 else .7), high=.009 + .002 * (o == 0), veins=4, hollow=.6)
        for o in (.55, -.55): s.blade(p, a + o, z * .5, z * .22, -o, high=.0115, veins=0)
def creeper(w, h, seed, flowers):
    """A stem that swings from edge to edge; in each bay it throws a shoot that curls back round a flower, with broad leaves where they part and small ones to fill the corners."""
    s = Band(w, h, seed); H = T / 2; m = H / 2; L = W / 2; amp = .036; way = lambda x: m + amp * np.sin(TAU * x / L); slope = lambda x: np.arctan(amp * TAU / L * np.cos(TAU * x / L)); r = s.r; bays = [(L * (k / 2 + .25), 1 if k % 2 == 0 else -1) for k in range(4)]
    for k, (x, up) in enumerate(bays): # the corners first: they lie lowest
        for o in (-1, 1): b = x + o * .030; s.blade((b, way(b) + up * .001), np.pi / 2 * up - o * up * .55 + r.uniform(-.06, .06), .036, .019, o * up * -.9, high=.0062, lobes=4, veins=6)
    for k, (x, up) in enumerate(bays): # over each crest a bud between two leaves fills the corner
        b = x - .0005 * k; e = (b, way(b) + up * .002); q = np.stack([b + r.uniform(-.006, .006) * np.sin(np.linspace(0, 3, 30)), e[1] + up * np.linspace(0, r.uniform(.011, .017), 30)], 1); s.stem(q, .0034, .0028, .0075)
        for o in (-1, 1): s.blade(q[12], np.pi / 2 * up - o * up * 1.0, .026, .013, o * up * -.7, high=.0066, lobes=3, veins=5)
        s.bud(q[-1], np.pi / 2 * up + r.uniform(-.28, .28), r.uniform(.020, .026))
    for u in (0, W / 2): X = np.linspace(u - .001, u + W / 2 + .001, 500); s.stem(np.stack([X, way(X)], 1), .0088, .0088) # in two lengths, so that neither meets its own end
    for k, (x, up) in enumerate(bays):
        c = np.array([x + .004 + r.normal(0, .0016), m - up * (.024 + r.normal(0, .0012))]); b = x - .070; t0 = slope(b); R0 = .046; th = np.linspace(0, 1, 260); a0 = np.arctan2(way(b) - c[1], b - c[0]); turn = up * -1.0 # the shoot leaves the stem and winds in round the flower
        far = np.hypot(b - c[0], way(b) - c[1]); a = a0 - turn * th * r.uniform(4.6, 5.15); R = R0 + (far - R0) * (1 - ss(0, .28, th)) - .013 * th; q = c + np.stack([R * np.cos(a), R * np.sin(a)], 1); q[:, 1] = np.clip(q[:, 1], .0065, H - .0065); s.stem(q, .0068, .0038)
        d = lambda i: float(np.arctan2(*(q[min(259, i + 3)] - q[max(0, i - 3)])[::-1]))
        for i, o, l, wide in ((36, 1, .036, .020), (78, 1, .034, .019), (112, 1, .031, .018), (146, 1, .029, .017), (180, 1, .026, .015), (212, 1, .023, .013)): i += int(r.integers(-7, 8)); e = -turn * o; l, wide = np.array([l, wide]) * r.uniform(.82, 1.10); s.blade(q[i], d(i) - e * r.uniform(.42, .74), l, wide, e * 1.0, high=.0080 + .0006 * (i % 3), lobes=5, veins=7, curl=.0012 * (r.uniform() < .3)) # outward, lying back along the shoot
        f, z = flowers[k]; z *= 1.16; a = r.uniform(-.25, .25) + np.pi / 2 * up; p = c + rot(a) * -.002; e = q[232]; g = np.linspace(0, 1, 40)[:, None]; s.stem(e * (1 - g) ** 2 + 2 * g * (1 - g) * (e + rot(d(232)) * .012) + g ** 2 * c, .0036, .0030, .0085) # its stalk
        s.blade(q[-1], d(255), .017, .010, -turn * 1.3, high=.0100, veins=4)
        s.blade((b - .006, way(b - .006)), t0, .050, .022, -up * .6, high=.0112, lobes=6, veins=9, curl=.001) # the sheath the shoot comes out of
        if f == 'rosette': s.rosette(c, z, 6, r.uniform(0, 1))
        elif f == 'lily': s.lily(p, a, z)
        elif f == 'poppy': s.poppy(p, a, z)
        else: s.bud(p - rot(a) * .018, a, z * 1.1)
    y = (np.arange(h) + .5) * s.k; s.H *= (ss(0, .0030, y) * ss(H, H - .0030, y))[:, None]; return s.H
def leafage(w, h, seed, n=5):
    """A row of broad cut leaves standing side by side, their tips turned over, between them on thin stalks a bud and a small flower by turns."""
    s = Band(w, h, seed); H = T / 2; L = W / n; r = s.r; up = np.pi / 2
    for k in range(n):
        x = (k + .5) * L; e = np.array([x + r.uniform(-.003, .003), .100 + r.uniform(-.004, .004)]); g = np.linspace(0, 1, 60)
        for o in (-1, 1): s.blade((x, .003), up - o * .30, .070, .017, -o * .55, high=.0058, veins=7, full=.55) # behind: a tuft, and the stalk that grows from it
        s.stem(np.stack([x + (e[0] - x) * g + .002 * np.sin(g * 5 + k), .002 + (e[1] + .010 * (k % 2) - .002) * g], 1), .0046, .0034, .0088)
        for o in (-1, 1): s.blade((x + .001 * o, .076 - .004 * o), up - o * .85, .033, .014, o * .75, high=.0078, lobes=3, veins=5)
        if k % 2: s.rosette(e + (0, .024), .0225, 6, r.uniform(0, 1))
        else: s.bud(e, up + r.uniform(-.12, .12), .047)
    for k in range(n): # before them the great leaf, opened like a hand: five blades from one foot, the outer ones rolled over
        x = k * L; lean = r.uniform(-.05, .05); f = np.array([x, .010])
        for o in (-1, 1): s.blade(f, up - o * 1.12 - lean, .056, .026, o * 1.15, high=.0078, lobes=4, veins=7, full=.62, hollow=.8, curl=.0022)
        for o in (-1, 1): s.blade(f + (0, .006), up - o * .56 - lean, .092, .034, o * .80, high=.0094, lobes=6, veins=9, full=.62, hollow=.8, curl=.0026)
        s.blade(f + (0, .008), up - lean, .134, .043, r.choice([-1, 1]) * .16, high=.0112, lobes=8, veins=11, full=.52, hollow=.8, curl=.0030)
        for o in (-1, 1): s.blade((x, .001), up - o * .95, .030, .015, o * .8, high=.0122, veins=4, curl=.001) # the sheath at its foot
        s.blade((x, .001), up, .030, .015, 0, high=.0130, veins=4)
    y = (np.arange(h) + .5) * s.k; s.H *= (ss(0, .0030, y) * ss(H, H - .0030, y))[:, None]; return s.H
def irises(w, h, seed, n=4):
    """Irises and poppies by turns, each from its own tuft of leaves, a shut bud between two of them."""
    s = Band(w, h, seed); H = T / 2; L = W / n; r = s.r; up = np.pi / 2
    for k in range(n): # the buds between, lowest
        x = (k + .5) * L
        for o, l in ((-1, .072), (1, .064), (-.45, .092), (.5, .084)): s.blade((x + o * .003, .003), up - o * .34, l, .0105, -o * .30 - o * .25, high=.0058, veins=0, full=.40)
        q = np.linspace(0, 1, 60)[:, None]; e = np.array([x + r.uniform(-.006, .006), .108 + r.uniform(-.006, .006)]); b = np.array([x, .004]); s.stem(b + (e - b) * q + np.array([.004, 0]) * np.sin(q * np.pi) * r.choice([-1, 1]), .0042, .0032, .0080); s.bud(e, up + r.uniform(-.22, .22), .034)
        s.blade((x, .058), up - .7 * (1 if k % 2 else -1), .034, .011, .3 * (1 if k % 2 else -1), high=.0072, veins=4)
    for k in range(n):
        x = k * L + r.uniform(-.002, .002); side = 1 if r.uniform() < .5 else -1; e = np.array([x + side * .003, .098]); q = np.linspace(0, 1, 80)[:, None]; b = np.array([x, .002])
        for o, l, z in ((-1.25, .078, .0125), (1.25, .074, .0125), (-.8, .098, .0135), (.75, .104, .0135)): s.blade((x + o * .004, .002), up - o * .30, l, z, -o * .62, high=.0078, veins=0, full=.38) # long leaves, bent over at their ends
        top = e + (0, .018 * (k % 2)); s.stem(b + (top - b) * q + np.array([.004 * side, 0]) * np.sin(q * np.pi), .0052, .0040, .0100)
        if k % 2 == 0: # an iris: three petals fall, three stand up
            c = e + (0, .012)
            for o in (-1, 1): s.blade(c, up - o * 1.10, .046, .024, -o * 1.15, high=.0088, veins=7, full=.68, hollow=.8, curl=.0012)
            for o in (-1, 1): s.blade(c + (0, .003), up - o * .46, .047, .022, o * -.42, high=.0100, veins=6, full=.60, hollow=.7)
            s.blade(c + (0, .004), up, .049, .024, 0, high=.0112, veins=7, full=.58, hollow=.7)
            s.blade(c + (0, .006), -up, .036, .023, .10 * side, high=.0122, veins=7, full=.70, hollow=.8, curl=.0014)
            for o in (-.35, 0, .35): a = -up + o; s.stem(np.stack([c[0] + np.cos(a) * np.linspace(0, .013, 20), c[1] + .004 + np.sin(a) * np.linspace(0, .013, 20)], 1), .0020, .0012, .0136)
        else: s.poppy(e + (0, .022), up + r.uniform(-.15, .15), .037)
        for o in (-1, 1): s.blade((x + o * .001, .001), up - o * .75, .030, .012, o * .8, high=.0112, veins=3)
        s.blade((x + side * .004, .052), up - side * .8, .036, .012, side * .5, high=.0098, veins=5, curl=.001)
    y = (np.arange(h) + .5) * s.k; s.H *= (ss(0, .0030, y) * ss(H, H - .0030, y))[:, None]; return s.H
PW, PT, LESS = .7125, .3575, 4 # three fields of 95 by 143 centimetres side by side, a quarter as large
def stalk(s, p, a, long, bend, w0, w1, high=.0095):
    """A stem that leaves p at the angle a and bends on its way; gives back its points and the way it goes at each."""
    t = np.linspace(0, 1, 160); a = a + bend * t; q = np.asarray(p, float) + np.r_[[[0, 0]], np.cumsum(np.stack([np.cos(a), np.sin(a)], 1)[:-1] * long / 159, 0)]; s.stem(q, w0, w1, high); return q, a
def plants(w, h, seed, kinds):
    s = Band(w, h, seed, PW, PT); r = s.r; up = np.pi / 2; L = PW / 3
    for k, kind in enumerate(kinds):
        x = (k + .5) * L; f = np.array([x, .020]); sd = 1 if r.uniform() < .5 else -1
        for o, z in ((-.030, .016), (.032, .015), (-.012, .021), (.014, .020)): s.boss((x + o, .003), z, .0065) # the handful of earth it grows from
        if kind == 'iris':
            for o, l, wd in ((-1.5, .125, .015), (1.45, .130, .015), (-1.0, .175, .016), (1.05, .168, .016), (-.5, .150, .015), (.55, .158, .015)): s.blade(f + (o * .006, -.004), up - o * .20, l, wd, -o * .52, high=.0078, veins=0, full=.36)
            for o, l, z in ((-1, .165, .86), (1, .185, .92), (0, .235, 1.12)):
                q, a = stalk(s, f + (o * .003, 0), up - o * .22, l, o * .16 + (0 if o else .10 * sd), .0062, .0044); c = q[-1]; b = a[-1]
                s.blade(q[95], b + sd * .5, .040 * z, .012, -sd * .5, high=.0092, veins=3) # the sheath under the flower
                for e in (-1, 1): s.blade(c, b - e * 1.10, .046 * z, .026 * z, -e * 1.15, high=.0088, veins=7, full=.68, hollow=.8, curl=.0012)
                for e in (-1, 1): s.blade(c + rot(b) * .003, b - e * .46, .047 * z, .022 * z, e * -.42, high=.0100, veins=6, full=.60, hollow=.7)
                s.blade(c + rot(b) * .004, b, .049 * z, .024 * z, 0, high=.0112, veins=7, full=.58, hollow=.7); s.blade(c + rot(b) * .006, b + np.pi, .038 * z, .025 * z, .10 * sd, high=.0122, veins=7, full=.70, hollow=.8, curl=.0014)
        elif kind == 'lily':
            q, a = stalk(s, f, up - .06 * sd, .215, .14 * sd, .0074, .0052)
            for i in range(14, 128, 9): # narrow leaves in pairs, smaller towards the top
                for o in (-1, 1): z = 1 - .5 * i / 128; s.blade(q[i + (2 if o > 0 else 0)], a[i] - o * 1.02, .070 * z, .0135 * z, o * .75, high=.0074, veins=3, full=.42)
            for o, l, i in ((-1, .058, 120), (1, .066, 132)): e, b = stalk(s, q[i], a[i] - o * .75, l, o * -.35, .0044, .0034); s.lily(e[-1] + rot(b[-1]) * .014, b[-1] - o * .30, .040)
            s.lily(q[-1] + rot(a[-1]) * .016, a[-1], .048)
            e, b = stalk(s, q[100], a[100] - sd * .9, .040, sd * .5, .0036, .0028); s.bud(e[-1], b[-1], .030)
        elif kind == 'poppy':
            for o, l in ((-1.35, .105), (1.3, .112), (-.75, .125), (.8, .118)): s.blade(f + (o * .005, -.002), up - o * .62, l, .040, o * .55, high=.0082, lobes=7, veins=8, full=.52, hollow=.7, curl=.0012)
            for o, l, z in ((-1, .175, .036), (1, .150, .033), (0, .235, .044)):
                q, a = stalk(s, f + (o * .003, 0), up - o * .30, l, o * .30 + (0 if o else -.16 * sd), .0052, .0038); s.blade(q[60], a[60] + (o or sd) * .7, .046, .020, (o or sd) * -.6, high=.0086, lobes=4, veins=5); s.poppy(q[-1] + rot(a[-1]) * .010, a[-1], z)
            q, a = stalk(s, f + (.002, 0), up - sd * .16, .185, -sd * .1, .0042, .0032); e, b = stalk(s, q[-1], a[-1], .038, -sd * 2.3, .0032, .0028); s.bud(e[-1], b[-1], .027) # one still hangs its head
        elif kind == 'tulip':
            for o, l, wd in ((-1.2, .150, .034), (1.15, .158, .034), (-.45, .185, .030), (.5, .176, .030)): s.blade(f + (o * .005, -.004), up - o * .30, l, wd, -o * .46, high=.0082, veins=9, full=.38, hollow=.8, curl=.0014)
            for o, l, z in ((-1, .185, .92), (1, .165, .86), (0, .240, 1.08)):
                q, a = stalk(s, f + (o * .003, 0), up - o * .24, l, o * .12 + (0 if o else .12 * sd), .0062, .0050); c = q[-1]; b = a[-1]
                for e in (-1, 1): s.blade(c, b - e * .62, .060 * z, .026 * z, e * .62, high=.0084, veins=6, full=.50, hollow=.7, curl=.0012)
                for e in (-1, 1): s.blade(c, b - e * .26, .064 * z, .029 * z, e * .24, high=.0100, veins=6, full=.50, hollow=.7)
                s.blade(c, b, .060 * z, .032 * z, 0, high=.0116, veins=7, full=.48, hollow=.8)
        elif kind == 'narcissus':
            for o, l in ((-1.5, .150), (1.5, .142), (-.95, .195), (1.0, .205), (-.35, .170), (.45, .178)): s.blade(f + (o * .005, -.004), up - o * .17, l, .0125, -o * .42, high=.0076, veins=0, full=.34)
            for o, l in ((-.55, .195), (.6, .225)):
                q, a = stalk(s, f + (o * .004, 0), up - o * .16, l, -o * .10, .0062, .0050); s.blade(q[-1] - rot(a[-1]) * .006, a[-1] - o * .9, .032, .012, o * .5, high=.0090, veins=3)
                for i, (d, m) in enumerate(((-1.15, .030), (1.1, .030), (-.42, .044), (.46, .046)) if o > 0 else ((-1.0, .028), (.95, .030), (0, .042))): # a head of small flowers, each with its cup
                    e, b = stalk(s, q[-1], a[-1] + d, m, -d * .35, .0030, .0026, .0085); s.rosette(e[-1], .0205, 6, r.uniform(0, 1)); s.boss(e[-1], .0074, .0148, 8)
        else: # crown imperial: a ring of bells under a tuft of leaves
            for o, l in ((-1.3, .092), (1.25, .096), (-.6, .112), (.65, .108)): s.blade(f + (o * .004, -.002), up - o * .58, l, .021, o * .60, high=.0080, veins=5, full=.42, hollow=.7, curl=.0012)
            q, a = stalk(s, f, up + .04 * sd, .232, -.08 * sd, .0084, .0064)
            for i, z in ((44, 1.), (66, .92), (86, .80)):
                for o in (-1, 1): s.blade(q[i], a[i] - o * .95, .068 * z, .016 * z, o * .85, high=.0082, veins=3, full=.42)
            for o in (-1.25, 1.25, -.72, .72, -.25, .25): s.blade(q[-1] - rot(a[-1]) * .004, a[-1] - o * .95, .062, .0135, o * .55, high=.0080 + .001 * (abs(o) < .5), veins=3, full=.42)
            for o in (-1.5, 1.5, -.62, .62): # the bells
                e, b = stalk(s, q[-1] - rot(a[-1]) * .006, a[-1] - o * .95, .028 + .012 * abs(o) / 1.5, -o * 1.05, .0034, .0030, .0100); c = e[-1]; g = -up + (0.16 * np.sign(o) if abs(o) > 1 else .05 * np.sign(o))
                for d in (-1, 1): s.blade(c, g + d * .42, .046, .022, d * -.34, high=.0104, veins=5, full=.60, hollow=.7, curl=.0014)
                s.blade(c, g, .046, .024, 0, high=.0122, veins=6, full=.60, hollow=.8, curl=.0016); s.boss(c, .0050, .0128)
    y = (np.arange(h) + .5) * s.k; X = ((np.arange(w) + .5) * s.m) % L; s.H *= (ss(0, .004, y) * ss(PT, PT - .004, y))[:, None] * (ss(0, .004, X) * ss(L, L - .004, X))[None]; return s.H * LESS / 2
def sheet(n, k=37):
    if k == 42:
        N = n * OVER; F = np.vstack([plants(N, N // 2, 421, ('iris', 'lily', 'poppy')), plants(N, N // 2, 422, ('tulip', 'narcissus', 'crown'))])[::-1]; mx, my = PW * LESS / N, 2 * PT * LESS / N; g = nd.gaussian_filter(np.random.default_rng(k).standard_normal((N, N)), (.007 / my, .005 / mx), mode='wrap'); F = F + .00022 * g / g.std() * ss(.012, .0, F); return nd.gaussian_filter(F, (.0009 / my, .0009 / mx), mode=('nearest', 'wrap')).astype('float32')
    N = n * OVER; h = N // 2; H = np.vstack([leafage(N, h, 381), irises(N, h, 382)])[::-1] if k == 41 else np.vstack([creeper(N, h, 371, [('rosette', .029), ('lily', .032), ('poppy', .032), ('lily', .032)]), creeper(N, h, 372, [('poppy', .032), ('rosette', .028), ('lily', .032), ('rosette', .029)])])[::-1] # the first lies at the foot
    mx, my = W / N, T / N; r = np.random.default_rng(k); ground = nd.gaussian_filter(r.standard_normal((N, N)), (.0016 / my, .0010 / mx), mode='wrap'); ground /= ground.std(); H = H + .00005 * ground * ss(.004, .0, H) # the flat ground keeps the last strokes of a small chisel
    H = nd.gaussian_filter(H, (.00022 / my, .00022 / mx), mode=('nearest', 'wrap')); return H.astype('float32') # the ways its points face are reckoned from this, three times as fine as the sheet, and their mean taken: an edge that runs aslant shows no steps
def write(out, n, k):
    F = sheet(n, k); mean = lambda a: a.reshape(n, OVER, n, OVER).mean((1, 3)); H = mean(F); mx, my = (PW * LESS / n, 2 * PT * LESS / n) if k == 42 else (W / n, T / n); a = np.zeros_like(H)
    for d in range(12):
        t = np.zeros_like(H); c, s = np.cos(d * TAU / 12), np.sin(d * TAU / 12)
        for m in np.array((.001, .002, .004, .007, .012, .020)) * (3 if k == 42 else 1): t = np.maximum(t, (np.roll(H, (int(round(s * m / my)), int(round(c * m / mx))), (0, 1)) - H) / m)
        a += 1 - np.sin(np.arctan(t))
    ao = nd.gaussian_filter(a / 12, .6); gx = (np.roll(F, -1, 1) - np.roll(F, 1, 1)) / (2 * mx / OVER); gy = -(np.roll(F, -1, 0) - np.roll(F, 1, 0)) / (2 * my / OVER); gy[[0, -1]] = 0; f = np.sqrt(1 + gx * gx + gy * gy); nx, ny, nz = mean(gx / f), mean(gy / f), mean(1 / f); gx, gy = nx / nz, ny / nz; l = np.sqrt(1 + gx * gx + gy * gy); v = np.clip((H - LOW) / (HIGH - LOW), 0, 1)
    Image.fromarray((np.stack([-gx / l * .5 + .5, -gy / l * .5 + .5, v, np.clip(ao, 0, 1)], -1) * 255 + .5).astype('uint8')).save(os.path.join(out, f'relief-{k}.png'), compress_level=3)
    (v.reshape(512, n // 512, 512, n // 512).mean((1, 3)) * 65535 + .5).astype('<u2').tofile(os.path.join(out, f'relief-{k}.u16')); print(k, 'heights', H.min().round(4), H.max().round(4), 'sky', ao.min().round(2), ao.mean().round(2), flush=True)
if __name__ == '__main__':
    os.makedirs(sys.argv[1], exist_ok=True)
    for k in [int(v) for v in sys.argv[3].split(',')] if len(sys.argv) > 3 else (37, 41, 42): write(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 1024, k)
