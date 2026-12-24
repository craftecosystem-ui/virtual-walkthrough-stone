"""
The creeper on the walls beside the great stair of the Descent, seen from a step away: a thick stem in waves, from every wave a shoot that rolls up, along it leaves with their veins, in its eye a
flower, a bud or a leaf, no two rolls alike. Cut deep, with a clear ground between. Drawn here, with the tools of the pond at night (pond.py), after the foliage bands of the queen's stepwell at
Patan in kind; no work is copied and no scan lies under it.
  python scripts/world/stair.py <out folder> [points to a side, default 1024] [only these, 45]
45 two bands, 1.60 x 0.39 m each, one over the other: the lower for one side of the stair, the upper for the other. Each goes on without end.
"""
import os, sys
import numpy as np
from pond import Field, OVER, TAU, UP, curve, dressed, rot, ss, write
L, B, M = 1.60, .40, .34
def band(nx, ny, seed, turn, eyes, way):
    """One band, L long and B high. `eyes`: what sits in each of its four rolls; `turn`: whether the first roll hangs or stands; `way`: 1 grows to the right, -1 to the left."""
    pad = round(M / L * nx); s = Field(L + 2 * M, B, nx + 2 * pad, ny, seed); r = np.random.default_rng(seed); mid = B / 2; todo = []; X = lambda x: x if way > 0 else L - x; A = lambda a: a if way > 0 else np.pi - a
    P = lambda p: np.array([X(p[0]), p[1]]); step = L / 4
    def leaf(lay, p, a, l, w, bend, inner=False, veins=6): todo.append((lay, 'leaf', p, a, l, w, bend, inner, veins))
    # the stem: a wave whose turns are not all as wide or as high
    high = r.uniform(.088, .112, 4); t = np.linspace(0, 1, 480); side = np.array([(1 if (k + turn) % 2 else -1) for k in range(4)]); x = t * L; k4 = np.minimum(3, (t * 4).astype(int)); wave = mid + side[k4] * high[k4] * np.sin(np.pi * (t * 4 - k4)) ** .9; todo.append((1, 'stem', np.stack([x, wave], 1), .026 + .005 * np.sin(TAU * t * 3 + seed)))
    for k in range(4):
        # the shoot leaves the stem before the wave's top and rolls up in its hollow
        up = side[k]; c = np.array([(k + .53) * step + r.uniform(-.012, .012), mid - up * r.uniform(.030, .042)]); R = r.uniform(.128, .140); n = 150; u = np.linspace(0, 1, n); an = np.pi * (.80 if up > 0 else -.80) * -1 + (1 if up > 0 else -1) * u * 1.62 * TAU * .80; rad = R * (1 - u) ** .62 * .80 + .046; q = c + np.stack([np.cos(an), np.sin(an) * .92], 1) * rad[:, None]
        root = np.array([(k - .02) * step, mid]); q = np.vstack([curve(root, root * .45 + q[0] * .55 + np.array([-.012, -up * .012]), q[0], n=36)[:-1], q]); w = np.interp(np.linspace(0, 1, len(q)), [0, .25, 1], [.022, .021, .011]); todo.append((2, 'stem', q, w)); D = np.gradient(q, axis=0); head = np.arctan2(D[:, 1], D[:, 0]); s_ = 1 if up > 0 else -1
        for i, f in enumerate((.16, .27, .38, .50, .62)): # leaves outward along it, larger ones first
            j = int(f * len(q)); leaf(1 if i % 2 else 2, q[j], head[j] - s_ * r.uniform(.55, .85), (.112, .128, .118, .100, .080)[i] * r.uniform(.92, 1.1), (.060, .068, .062, .052, .042)[i], s_ * r.uniform(.7, 1.25), i % 3 == 1)
        for i, f in enumerate((.24, .36, .48, .59, .70, .80)): j = int(f * len(q)); leaf(2, q[j], head[j] + s_ * r.uniform(.6, .9), (.062, .070, .064, .058, .048, .040)[i], (.034, .038, .034, .031, .027, .022)[i], -s_ * .9, i % 2 == 0, 5)
        # a sheath where the shoot leaves, and leaves into the corners that are left over
        leaf(3, q[2], head[4] + s_ * .10, .092, .042, -s_ * .5); far = np.array([(k + 1.0) * step, mid + up * .125]); leaf(1, np.array([(k + .80) * step, mid + up * .080]), s_ * .62, .150, .076, -s_ * .95, True, 7); leaf(1, np.array([(k + .84) * step, mid + up * .070]), s_ * 1.35, .112, .058, s_ * .7); leaf(1, np.array([(k + .20) * step, mid + up * .070]), np.pi - s_ * .75, .118, .062, s_ * .8, k % 2 == 0)
        for f, a, l in ((.36, 2.5, .098), (.44, .75, .108), (.60, 2.3, .088), (.66, .55, .100)): leaf(1, np.array([(k + f) * step, mid + up * (high[k] + .004)]), up * a, l, l * .50, up * (.8 if a < 1.5 else -.8), f > .5) # over the wave's back
        todo.append((4, 'eye', c, eyes[k], k))
    s.deep = .9; s.chip = .55
    for e in sorted(todo, key=lambda e: e[0]):
        for go in (-L, 0, L):
            o = np.array([M + go, 0]); s.up = .003 + .0035 * e[0]
            if e[1] == 'stem': q = np.stack([X(e[2][:, 0]), e[2][:, 1]], 1) + o; s.stem(q, e[3], .85)
            elif e[1] == 'leaf':
                _, _, p, a, l, w, bend, inner, veins = e; p = P(p) + o
                if -.2 < p[0] < s.w + .2: s.blade(p, A(a), l, w, bend * way, .021, inner=inner, veins=veins, full=.42, tip=1.25); s.tips += [(p + rot(A(a) + bend * way * .6) * l * .92, .10)]
            else:
                _, _, c, what, k = e; p = P(c) + o
                if not -.2 < p[0] < s.w + .2: continue
                a = A([1.2, 2.2, .7, 1.8][k] * side[k])
                if what == 'open': s.flower(p, a, .088, 78, 1., .019, 5 + k)
                elif what == 'half': s.flower(p - rot(a) * .026, a, .104, 34, .75, .020, 9 + k)
                elif what == 'bud': s.flower(p - rot(a) * .048, a, .108, 6, .05, .021, 3 + k, True)
                else:
                    for i in (-2, 2, -1, 1, 0): s.blade(p - rot(a) * .034, a + i * .52, .104 - .014 * abs(i), .046, -i * .25 * way, .018 + .003 * (2 - abs(i)), inner=False, veins=5, full=.48, tip=1.2)
    H = dressed(s, seed + 1); out = H[:, pad:pad + nx].copy(); m = pad // 2; f = ss(0, 1, (np.arange(m) + .5) / m); out[:, nx - m:] = out[:, nx - m:] * (1 - f) + H[:, pad - m:pad] * f; return out # its end runs into its beginning
def sheet(n):
    N = n * OVER; H = np.vstack([band(N, N // 2, 451, 0, ('open', 'bud', 'half', 'leaf'), 1), band(N, N // 2, 467, 1, ('half', 'leaf', 'bud', 'open'), -1)]); return H.reshape(n, OVER, n, OVER).mean((1, 3))[::-1].astype('float32'), L / n, 2 * B / n
if __name__ == '__main__': os.makedirs(sys.argv[1], exist_ok=True); write(sys.argv[1], 45, *sheet(int(sys.argv[2]) if len(sys.argv) > 2 else 1024))
