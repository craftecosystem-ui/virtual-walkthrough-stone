"""
Creepers that climb: for the square posts round the pool, and for the pilasters of the Star Chamber, the Colossus, the Reliefs and the Morning, which people pass an arm's length away.
Drawn here with the tools of the pond at night (pond.py), after the door frames of old temples in kind; no work is copied and no scan lies under it.
  python scripts/world/climb.py <out folder> [points to a side, default 1024] [only these, 75,76]
75 two broad ones, 0.48 x 1.60 m each: a stem that sends out a roll to either side, tier on tier; two stems that cross and cross again, a lotus, a lily or a goose in every eye they leave.
76 four narrow ones, 0.20 x 1.60 m each: a stem in waves with a roll in every hollow, each with leaves and flowers of its own.
Each goes on into itself upwards without end. Large forms are low, 15 to 30 mm, as the stone of a post allows.
"""
import os, sys
import numpy as np
from pond import Field, OVER, TAU, UP, curve, dressed, rot, ss, write
T, M = 1.60, .22
class Strip(Field):
    def lay(s, lo, hi, shape, edge=.0026): # what only touches the edge of the strip with one row of points leaves no trace there
        if min(s.h, hi[1] + .016) - max(0, lo[1] - .016) > 4 * s.my and min(s.w, hi[0] + .016) - max(0, lo[0] - .016) > 4 * s.mx: super().lay(lo, hi, shape, edge)
class Plant:
    """What grows on one strip, w wide and T high: first everything is named, then cut from the lowest to what lies over it, once in its place and once more a length above and below."""
    def __init__(s, w, seed, size): s.w, s.seed, s.k, s.todo, s.r = w, seed, size, [], np.random.default_rng(seed)
    def stem(s, lay, q, w): s.todo.append((lay, 'stem', np.asarray(q, float), w))
    def leaf(s, lay, p, a, l, w, bend, inner=False, veins=6): s.todo.append((lay, 'leaf', np.asarray(p, float), a, l, w, bend, inner, veins))
    def eye(s, p, a, what, z, seed, to=1): s.todo.append((5, 'eye', np.asarray(p, float), a, what, z, seed, to))
    def roll(s, root, way, c, R, turn, what, kind, seed):
        """A shoot from `root`, setting out the way `way`, that rolls up round c. `turn`: 1 against the clock. `kind`: which leaves it bears."""
        r, k = s.r, R / .10; n = 150; u = np.linspace(0, 1, n); a0 = np.arctan2(root[1] - c[1], root[0] - c[0]) + turn * .95; an = a0 + turn * u * 1.42 * TAU * .86; rad = R * ((1 - u) ** .62 * .62 + .38); q = c + np.stack([np.cos(an), np.sin(an)], 1) * rad[:, None]
        q = np.vstack([curve(root, root + rot(way) * R * .42 + (q[0] - root) * .18, q[0], n=36)[:-1], q]); W = np.interp(np.linspace(0, 1, len(q)), [0, .25, 1], [.0165, .0150, .0075]) * k; f_ = np.linspace(0, 1, len(q)); W = W * (1 + sum(.34 * np.exp(-((f_ - g) / .020) ** 2) for g in (.10, .20, .31, .43, .55))); s.stem(2, q, W); D = np.gradient(q, axis=0); head = np.arctan2(D[:, 1], D[:, 0])
        long, wide = ((1., .52), (.86, .60), (1.12, .40))[kind]
        for i, f in enumerate((.10, .20, .31, .43, .55)): j = int(f * len(q)); l = (.066, .080, .078, .066, .052)[i] * k * r.uniform(.92, 1.10) * long; s.leaf(1 if i % 2 else 2, q[j], head[j] - turn * r.uniform(.50, .80), l, l * wide, turn * r.uniform(.7, 1.25), i % 3 == 1, 5 + i % 2)
        for i, f in enumerate((.26, .40, .53, .66, .78)): j = int(f * len(q)); l = (.040, .043, .038, .032, .026)[i] * k * long; s.leaf(3, q[j], head[j] + turn * r.uniform(.55, .85), l, l * (wide + .04), -turn * .9, i % 2 == 0, 4)
        s.leaf(4, q[2], head[4] + turn * .12, .056 * k, .026 * k, -turn * .5, False, 4); s.eye(c, r.uniform(.9, 2.2), what, R * .62, seed)
    def cut(s, nx, ny):
        pad = round(M / T * ny); f = Strip(s.w, T + 2 * M, nx, ny + 2 * pad, s.seed); f.deep = .50; f.chip = .45; flat = min(1., s.k)
        for e in sorted(s.todo, key=lambda e: e[0]):
            for go in (-T, 0, T):
                o = np.array([0, M + go]); f.up = (.0015 + .0022 * e[0]) * flat
                if e[1] == 'stem':
                    q = e[2] + o
                    if q[:, 1].max() > -.1 and q[:, 1].min() < f.h + .1: f.stem(q, e[3], .80)
                    continue
                p = e[2] + o
                if not -.12 < p[1] < f.h + .12: continue
                if e[1] == 'leaf': _, _, _, a, l, w, bend, inner, veins = e; f.blade(p, a, l, w, bend, .0135 * flat, inner=inner, veins=veins, full=.42, tip=1.25); f.tips += [(p + rot(a + bend * .6) * l * .92, .05)]; continue
                _, _, _, a, what, z, seed, to = e
                if what == 'open': f.flower(p, a, z, 78, 1., .0100 * flat, seed)
                elif what == 'half': f.flower(p - rot(a) * z * .30, a, z * 1.18, 34, .75, .0100 * flat, seed)
                elif what == 'lotus': f.flower(p - rot(a) * z * .34, a, z * 1.05, 30, .62, .0105 * flat, seed, True)
                elif what == 'bud': f.flower(p - rot(a) * z * .50, a, z * 1.20, 6, .05, .0115 * flat, seed, True)
                elif what == 'goose': f.goose(p - np.array([0, z * .55]), z, to, ('up', 'back')[seed % 2], bud=seed % 2 == 0, seed=seed)
                else:
                    for i in (-2, 2, -1, 1, 0): f.blade(p - rot(a) * z * .40, a + i * .52, z * (1.15 - .15 * abs(i)), z * .50, -i * .25, (.0125 + .002 * (2 - abs(i))) * flat, inner=False, veins=5, full=.48, tip=1.2)
        H = dressed(f, s.seed + 1); out = H[pad:pad + ny].copy(); m = pad // 2; g = ss(0, 1, (np.arange(m) + .5) / m)[:, None]; out[ny - m:] = out[ny - m:] * (1 - g) + H[pad - m:pad] * g; return out # its top runs into its foot
def knots(y, d, at, wide=.016):
    """Where something grows from a stem it is thicker: 1 there, `at` of every length d, and nothing a finger further on."""
    return np.exp(-(((y / d - at + .5) % 1 - .5) * d / wide) ** 2)
def tiers(seed):
    """One stem in the middle, and from it a roll to either side, seven times, the right one a little after the left."""
    s = Plant(.48, seed, 1.); y = np.linspace(0, T, 400); X = lambda v: .24 + .010 * np.sin(TAU * v / T * 7 + .6); n = 7; d = T / n; s.stem(3, np.stack([X(y), y], 1), .0225 * (1 + .38 * knots(y, d, .05) + .20 * knots(y, d, .60)))
    eyes = [('open', 'bud'), ('leaf', 'half'), ('lotus', 'open'), ('half', 'leaf'), ('bud', 'lotus'), ('open', 'half'), ('leaf', 'bud')]
    for i in range(n):
        for side in (-1, 1): y0 = (i + (.10 if side > 0 else 0)) * d; R = s.r.uniform(.094, .100); c = np.array([.24 + side * .118, y0 + d * .60 + s.r.uniform(-.004, .004)]); s.roll(np.array([X(y0), y0]), UP - side * .55, c, R, side, eyes[i][side > 0], (i + (side > 0)) % 3, 3 + i * 2 + (side > 0))
        yk = (i + .06) * d; s.leaf(4, (X(yk), yk - .012), UP + .42, .066, .030, .5, True, 5); s.leaf(4, (X(yk), yk - .012), UP - .42, .066, .030, -.5, False, 5)
        for side in (-1, 1): s.leaf(1, (.24 + side * .16, (i + (.10 if side > 0 else 0)) * d + .012), UP - side * 1.05, .078, .040, side * .5, side > 0, 6)
    return s
def crossed(seed):
    """Two stems that cross five times; in the eyes between them flowers and geese, in the corners outside small rolls."""
    s = Plant(.48, seed, 1.); n = 5; d = T / n; y = np.linspace(0, T, 500); b = .140
    for side in (-1, 1): s.stem(3 if side > 0 else 2, np.stack([.24 + side * b * np.sin(np.pi * y / d), y], 1), .0190 * (1 + .34 * knots(y, d, .17, .014) + .22 * knots(y, d, .46, .012) + .22 * knots(y, d, .67, .012)))
    for i in range(n):
        m = (i + .5) * d; what = ('goose', 'lotus', 'open', 'goose', 'half')[i]; s.eye((.24, m - (.016 if what == 'goose' else 0)), UP + .12 * (-1) ** i, what, .132 if what == 'goose' else .108, 4 + i, (-1) ** (i // 2))
        for side in (-1, 1):
            y0 = i * d; s.roll(np.array([.24 + side * b * .52, y0 + d * .17]), UP - side * 1.5, np.array([.24 + side * .158, y0 + .004]), .076, -side, ('bud', 'open', 'leaf', 'half', 'open')[(i + (side > 0) * 2) % 5], (i + (side > 0)) % 3, 11 + i)
            for f, a, l in ((.37, .80, .078), (.47, .45, .090), (.58, .95, .090), (.67, .50, .078)): s.leaf(1, (.24 + side * b * np.sin(np.pi * f), y0 + f * d), UP - side * a, l, l * .50, side * .7, f > .5, 6)
            for f, a in ((.27, .5), (.80, 2.5)): s.leaf(3, (.24 + side * b * np.sin(np.pi * f), y0 + f * d), UP + side * a, .050, .026, -side * .6, f < .5, 5)
        s.leaf(4, (.24, y0 - .004), UP + .55, .060, .028, .5); s.leaf(4, (.24, y0 - .004), UP - .55, .060, .028, -.5); s.leaf(5, (.24, y0 - .006), UP, .052, .026, 0, True)
    return s
def waves(seed, n, eyes, kind):
    """One narrow strip: a stem in n waves, a roll in every hollow."""
    s = Plant(.20, seed, .80); y = np.linspace(0, T, 500); d = T / n; X = lambda v: .10 + .052 * np.sin(np.pi * v / d); s.stem(3, np.stack([X(y), y], 1), .0152 * (1 + .36 * knots(y, d, .04, .012) + .22 * knots(y, d, .42, .010) + .22 * knots(y, d, .78, .010)))
    for i in range(n):
        side = 1 if i % 2 == 0 else -1; y0 = i * d; R = min(.074, d * .40) * s.r.uniform(.96, 1.03); c = np.array([.10 - side * .026, y0 + d * .56]); s.roll(np.array([X(y0 + d * .06), y0 + d * .06]), UP + side * .25, c, R, -side, eyes[i % len(eyes)], (kind + i) % 3, seed + i)
        for f, a, l in ((.24, .60, .060), (.42, .30, .070), (.60, .62, .068), (.78, 1.0, .058), (.93, 1.5, .046)): s.leaf(1, (X(y0 + f * d), y0 + f * d), UP - side * a, l, l * .54, side * .6, f > .5, 6)
        s.leaf(4, (X(y0) + side * .002, y0 - .004), UP + side * .75, .044, .022, side * .6, i % 2 == 0, 4)
    return s
def sheet(k, n):
    N = n * OVER; parts = [tiers(751), crossed(757)] if k == 75 else [waves(761, 10, ('open', 'bud', 'leaf', 'half'), 0), waves(773, 8, ('lotus', 'open', 'bud'), 1), waves(787, 10, ('leaf', 'half', 'lotus', 'open', 'bud'), 2), waves(797, 8, ('half', 'bud', 'open', 'leaf'), 0)]
    H = np.hstack([p.cut(N // len(parts), N) for p in parts]); return H.reshape(n, OVER, n, OVER).mean((1, 3))[::-1].astype('float32'), sum(p.w for p in parts) / n, T / n
if __name__ == '__main__':
    os.makedirs(sys.argv[1], exist_ok=True)
    for k in (sys.argv[3].split(',') if len(sys.argv) > 3 else (75, 76)): write(sys.argv[1], int(k), *sheet(int(k), int(sys.argv[2]) if len(sys.argv) > 2 else 1024))
